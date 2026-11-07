import uuid
from datetime import timedelta

from django.contrib.auth import get_user_model
from django.db import transaction
from django.utils import timezone

from .errors import DocumentError, unavailable
from .models import Document, UploadAttempt
from .storage import identity, intact, private_storage, same_bytes
from .validation import inspect_upload

RESERVATION_SECONDS = 300


def conflict():
    return DocumentError(
        "upload_in_progress",
        "Este archivo tiene una carga en curso. Consulta el listado antes de reenviar.",
        409,
    )


def reserve(owner, digest, size, kind, metadata, original_name):
    with transaction.atomic():
        get_user_model().objects.select_for_update().get(pk=owner.pk)
        document, _ = Document.objects.get_or_create(owner=owner, digest=digest)
        document = Document.objects.select_for_update().get(pk=document.pk)
        if document.state == "saved":
            return document, None
        if document.current_token:
            attempt = UploadAttempt.objects.get(pk=document.current_token)
            if attempt.state == "reserved":
                if attempt.expires_at > timezone.now():
                    raise conflict()
                return document, attempt
        token = uuid.uuid4()
        attempt = UploadAttempt.objects.create(
            id=token,
            document=document,
            expires_at=timezone.now() + timedelta(seconds=RESERVATION_SECONDS),
            planned_key=f"originals/{document.id}/{token}",
            title=metadata["title"],
            category=metadata["category"],
            document_date=metadata.get("document_date"),
            original_name=original_name,
            format=kind,
            size=size,
        )
        document.state = "reserved"
        document.current_token = token
        document.save(update_fields=["state", "current_token"])
        return document, attempt


def publish(attempt, key, *, expired=False):
    # La E/S se comprueba antes del bloqueo; el original de un intento es inmutable.
    with transaction.atomic():
        document = Document.objects.select_for_update().get(pk=attempt.document_id)
        current = UploadAttempt.objects.select_for_update().get(pk=attempt.pk)
        now = timezone.now()
        if (
            document.state == "saved"
            or document.current_token != current.pk
            or current.state != "reserved"
            or (current.expires_at <= now) != expired
        ):
            raise conflict()
        for field in [
            "title",
            "category",
            "document_date",
            "original_name",
            "format",
            "size",
        ]:
            setattr(document, field, getattr(current, field))
        document.state = "saved"
        document.storage_key = key
        document.uploaded_at = now
        document.save()
        current.state = "saved"
        current.storage_key = key
        current.save(update_fields=["state", "storage_key"])
        return document


def reconcile_attempt(attempt_id):
    attempt = UploadAttempt.objects.select_related("document").get(pk=attempt_id)
    if attempt.state != "reserved" or attempt.expires_at > timezone.now():
        return "unchanged"
    key = attempt.storage_key or attempt.planned_key
    if intact(key, attempt.size, attempt.document.digest):
        try:
            publish(attempt, key, expired=True)
            return "recovered"
        except DocumentError:
            return "unchanged"
    with transaction.atomic():
        document = Document.objects.select_for_update().get(pk=attempt.document_id)
        current = UploadAttempt.objects.select_for_update().get(pk=attempt.pk)
        if (
            document.state != "saved"
            and document.current_token == current.pk
            and current.state == "reserved"
            and current.expires_at <= timezone.now()
        ):
            current.state = "failed"
            current.save(update_fields=["state"])
            document.state = "failed"
            document.current_token = None
            document.save(update_fields=["state", "current_token"])
            return "released"
    return "unchanged"


def save_document(owner, upload, metadata):
    if not owner.is_authenticated or not owner.is_active:
        raise DocumentError("session_required", "Inicia sesión para continuar.", 403)
    size, digest = identity(upload)
    kind = inspect_upload(upload)
    document, attempt = reserve(owner, digest, size, kind, metadata, upload.name)
    if attempt and attempt.expires_at <= timezone.now():
        reconcile_attempt(attempt.pk)
        document, attempt = reserve(owner, digest, size, kind, metadata, upload.name)
    if attempt is None:
        try:
            equal = document.size == size and same_bytes(document.storage_key, upload)
        except OSError as exc:
            raise unavailable() from exc
        if not equal:
            raise DocumentError(
                "integrity_error",
                "No se pudo comprobar la integridad del original. Intenta más tarde.",
            )
        return document, False
    try:
        # La clave prevista ya está persistida antes de escribir. Si hay un corte,
        # diagnóstico/reconciliación pueden encontrar el archivo aunque no se publique.
        key = private_storage().save(attempt.planned_key, upload)
        UploadAttempt.objects.filter(pk=attempt.pk, state="reserved").update(
            storage_key=key
        )
        if not intact(key, size, digest):
            raise unavailable()
        return publish(attempt, key), True
    except OSError as exc:
        # Conservar la reserva: un resultado incierto requiere inspección posterior,
        # no liberar y permitir sobreescrituras mientras puede quedar una escritura.
        raise unavailable() from exc
