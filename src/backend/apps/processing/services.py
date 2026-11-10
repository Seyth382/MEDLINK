"""Coordinación: bloqueos cortos en orden cupo → documento → estado → borrador."""

import hashlib
import json
import uuid
from datetime import timedelta

from django.conf import settings
from django.db import transaction
from django.http import Http404
from django.utils import timezone

from apps.documents.models import Document
from apps.documents.storage import identity, private_storage
from apps.health.models import LaboratoryRecord

from . import artifacts, protocol
from .errors import ProcessingError, conflict
from .models import Attempt, Draft, ExecutionSlot, ProcessingOperation, ProcessingState
from .review import initial_review, projection, validate_review


def own_document(owner, document_id):
    try:
        return Document.objects.get(pk=document_id, owner=owner, state="saved")
    except (Document.DoesNotExist, ValueError):
        raise Http404() from None


def source_bytes(document):
    try:
        with private_storage().open(document.storage_key, "rb") as file:
            if identity(file) != (document.size, document.digest):
                raise ProcessingError(
                    "original_integrity",
                    "El original no supera la comprobación de integridad.",
                    503,
                )
            return file.read(document.size + 1)
    except (OSError, ValueError):
        raise ProcessingError(
            "original_unavailable", "El original no está disponible temporalmente.", 503
        ) from None


def source_status(document):
    try:
        source_bytes(document)
        return "available"
    except ProcessingError as exc:
        return str(exc.default_code)


def lock_state(owner, document_id):
    document = own_document(owner, document_id)
    # La fila singleton se crea en migración y nunca se elimina en producto.
    slot = ExecutionSlot.objects.select_for_update().get(pk=1)
    # Bloquear siempre documento antes de crear su estado opcional.
    document = Document.objects.select_for_update().get(pk=document.pk)
    state, _ = ProcessingState.objects.select_for_update().get_or_create(
        document=document
    )
    return document, state, slot


def expire_locked(slot):
    if slot.attempt_id:
        attempt = Attempt.objects.select_for_update().get(pk=slot.attempt_id)
        if attempt.state != "running" or attempt.expires_at <= timezone.now():
            if attempt.state == "running":
                attempt.state = "failed"
                attempt.error_code = "abandoned"
                attempt.finished_at = timezone.now()
                attempt.save(update_fields=["state", "error_code", "finished_at"])
                ProcessingState.objects.filter(document_id=attempt.document_id).update(
                    version=models_version_increment()
                )
            slot.attempt = None
            slot.save(update_fields=["attempt"])


def models_version_increment():
    from django.db.models import F

    return F("version") + 1


@transaction.atomic
def reconcile():
    slot = ExecutionSlot.objects.select_for_update().get(pk=1)
    expire_locked(slot)


def digest_request(command, values):
    return hashlib.sha256(
        json.dumps(
            {"command": command, **values},
            sort_keys=True,
            default=str,
            separators=(",", ":"),
        ).encode()
    ).hexdigest()


def repeated(owner, document, operation_id, command, digest):
    operation = ProcessingOperation.objects.filter(pk=operation_id).first()
    if operation:
        if (
            operation.document_id != document.pk
            or operation.actor_id != owner.pk
            or operation.command != command
            or operation.request_digest != digest
        ):
            raise conflict()
        return True
    return False


def record_operation(owner, document, state, operation_id, command, digest):
    ProcessingOperation.objects.create(
        id=operation_id,
        document=document,
        actor=owner,
        command=command,
        request_digest=digest,
        resulting_version=state.version,
    )


@transaction.atomic
def reserve(owner, document_id, values):
    document, state, slot = lock_state(owner, document_id)
    expire_locked(slot)
    state.refresh_from_db()
    digest = digest_request("start", values)
    if repeated(owner, document, values["operation_id"], "start", digest):
        return None
    if LaboratoryRecord.objects.filter(document=document).exists():
        raise ProcessingError(
            "confirmed", "Los datos confirmados se conservan sin reprocesamiento."
        )
    if state.version != values["version"]:
        raise conflict()
    if slot.attempt_id:
        raise ProcessingError(
            "extractor_busy",
            "Hay una extracción en curso. "
            "Consulta el estado antes de intentar de nuevo.",
        )
    draft = state.current_draft
    if draft and draft.state == "pending" and not values["replace_draft"]:
        raise ProcessingError(
            "replacement_required",
            "Confirma el reemplazo del borrador y sus correcciones.",
        )
    attempt_id = uuid.uuid4()
    attempt = Attempt.objects.create(
        id=attempt_id,
        document=document,
        operation_id=values["operation_id"],
        expires_at=timezone.now() + timedelta(seconds=120),
        source_digest=document.digest,
        artifact_prefix=f"{document.pk}/{attempt_id}/",
    )
    slot.attempt = attempt
    slot.save(update_fields=["attempt"])
    state.version += 1
    state.save(update_fields=["version"])
    record_operation(owner, document, state, values["operation_id"], "start", digest)
    return attempt


@transaction.atomic
def finish(attempt_id, token, *, proposal=None, reply=None, manifest=None, error=""):
    slot = ExecutionSlot.objects.select_for_update().get(pk=1)
    attempt = Attempt.objects.select_for_update().get(pk=attempt_id)
    state = ProcessingState.objects.select_for_update().get(
        document_id=attempt.document_id
    )
    if (
        slot.attempt_id != attempt_id
        or attempt.state != "running"
        or attempt.token != token
        or attempt.expires_at <= timezone.now()
        or LaboratoryRecord.objects.filter(document_id=attempt.document_id).exists()
    ):
        expire_locked(slot)
        return False
    attempt.finished_at = timezone.now()
    attempt.state = "failed" if error else "completed"
    attempt.error_code = error
    attempt.manifest = manifest or []
    if reply:
        attempt.engine_identity = reply.get("identity", {})
        attempt.duration_seconds = reply.get("duration_seconds")
    if proposal is not None:
        attempt.proposal = proposal
        if proposal["state"] in {"readable", "date_conflict"}:
            state.current_draft = Draft.objects.create(
                attempt=attempt, data=initial_review(proposal)
            )
    attempt.save()
    state.version += 1
    state.save()
    slot.attempt = None
    slot.save(update_fields=["attempt"])
    return True


def start(owner, document_id, values):
    # Verificar antes de reservar; una repetición admitida no vuelve a abrir fuente.
    document = own_document(owner, document_id)
    op = ProcessingOperation.objects.filter(pk=values["operation_id"]).first()
    if op:
        with transaction.atomic():
            repeated(
                owner,
                document,
                values["operation_id"],
                "start",
                digest_request("start", values),
            )
        return
    original = source_bytes(document)
    attempt = reserve(owner, document_id, values)
    if attempt is None:
        return
    try:
        reply, files = protocol.exchange(
            settings.LABORATORY_SOCKET,
            attempt.id,
            document.digest,
            document.format,
            original,
        )
        if reply["status"] != "completed":
            finish(attempt.id, attempt.token, reply=reply, error=reply["status"])
            return
        try:
            proposal = artifacts.validate_artifacts(reply, files)
        except (ValueError, KeyError, TypeError, AttributeError, RecursionError):
            finish(attempt.id, attempt.token, error="invalid_output")
            return
        manifest = artifacts.persist(attempt, files)
        finish(
            attempt.id, attempt.token, proposal=proposal, reply=reply, manifest=manifest
        )
    except protocol.ProtocolError:
        finish(attempt.id, attempt.token, error="invalid_output")
    except TimeoutError:
        finish(attempt.id, attempt.token, error="exchange_timeout")
    except OSError:
        finish(attempt.id, attempt.token, error="infrastructure")


@transaction.atomic
def change_review(owner, document_id, command, values, verified_digest=None):
    document, state, slot = lock_state(owner, document_id)
    expire_locked(slot)
    state.refresh_from_db()
    digest = digest_request(command, values)
    if repeated(owner, document, values["operation_id"], command, digest):
        return
    if LaboratoryRecord.objects.filter(document=document).exists():
        raise ProcessingError(
            "confirmed", "Los datos confirmados son de solo consulta."
        )
    if (
        state.version != values["version"]
        or state.current_draft_id != values["draft_id"]
    ):
        raise conflict()
    draft = Draft.objects.select_for_update().get(pk=state.current_draft_id)
    if (
        draft.state != "pending"
        or draft.version != values["draft_version"]
        or draft.attempt_id != values["attempt_id"]
        or draft.attempt.document_id != document.pk
        or Attempt.objects.filter(document=document, state="running").exists()
    ):
        raise conflict()
    if command in {"save", "confirm"}:
        reviewed = validate_review(values["data"], draft.attempt.proposal, draft.data)
        if command == "confirm":
            if (
                verified_digest != document.digest
                or draft.attempt.source_digest != document.digest
            ):
                raise conflict()
            if not any(r["included"] for r in reviewed["rows"]):
                from rest_framework.exceptions import ValidationError

                raise ValidationError(
                    {"rows": ["Incluye al menos una fila para confirmar."]}
                )
            LaboratoryRecord.objects.create(
                document=document,
                attempt=draft.attempt,
                draft=draft,
                content=reviewed,
                confirmed_by=owner,
            )
            draft.state = "confirmed"
        draft.data = reviewed
    elif command == "discard":
        draft.state = "discarded"
    else:
        raise ValueError("command")
    draft.version += 1
    draft.save()
    state.version += 1
    state.save(update_fields=["version"])
    record_operation(owner, document, state, values["operation_id"], command, digest)


def review_command(owner, document_id, command, values):
    document = own_document(owner, document_id)
    verified = None
    if (
        command == "confirm"
        and not ProcessingOperation.objects.filter(pk=values["operation_id"]).exists()
    ):
        source_bytes(document)
        verified = document.digest
    change_review(owner, document_id, command, values, verified)


def snapshot(owner, document_id, draft_id=None):
    document = own_document(owner, document_id)
    reconcile()
    # Instantánea coherente; comprobar el archivo fuera de la transacción.
    availability = source_status(document)
    with transaction.atomic():
        # Mantener el orden de comandos al crear el estado opcional.
        document, state, _ = lock_state(owner, document_id)
        attempts = Attempt.objects.filter(document=document).order_by(
            "-started_at", "-id"
        )
        latest = attempts.first()
        draft = state.current_draft
        if draft_id:
            try:
                draft = Draft.objects.get(pk=draft_id, attempt__document=document)
            except (Draft.DoesNotExist, ValueError):
                raise Http404() from None
        confirmed = LaboratoryRecord.objects.filter(document=document).first()
        return {
            "document_id": str(document.pk),
            "version": state.version,
            "source_status": availability,
            "attempt": None
            if latest is None
            else {
                "id": str(latest.pk),
                "state": latest.state,
                "content_state": latest.proposal["state"] if latest.proposal else None,
                "error_code": latest.error_code,
                "started_at": latest.started_at.isoformat(),
                "expires_at": latest.expires_at.isoformat(),
                "duration_seconds": latest.duration_seconds,
            },
            "draft": None
            if draft is None
            else {
                "id": str(draft.pk),
                "attempt_id": str(draft.attempt_id),
                "version": draft.version,
                "state": draft.state,
                "current": draft.pk == state.current_draft_id,
                "data": draft.data,
                "proposal": projection(draft.attempt.proposal),
            },
            "confirmed": None
            if confirmed is None
            else {
                "content": confirmed.content,
                "document_id": str(document.pk),
                "attempt_id": str(confirmed.attempt_id),
                "draft_id": str(confirmed.draft_id),
                "confirmed_by": confirmed.confirmed_by_id,
                "confirmed_at": confirmed.confirmed_at.isoformat(),
            },
            "history": [
                {"id": str(d.pk), "attempt_id": str(d.attempt_id), "state": d.state}
                for d in Draft.objects.filter(attempt__document=document).order_by(
                    "-updated_at"
                )
            ],
        }
