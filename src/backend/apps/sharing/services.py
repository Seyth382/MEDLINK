"""Permisos ligados a cuentas y comandos recuperables, sin efectos en salud."""

import hashlib
import json

from django.contrib.auth import get_user_model
from django.db import IntegrityError, transaction
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework.exceptions import APIException, NotFound

from apps.documents.models import Document
from apps.profiles.discovery import sharing_identity, sharing_reference

from .models import AccessOperation, DocumentAccess


class SharingConflict(APIException):
    status_code = 409
    default_code = "sharing_conflict"
    default_detail = (
        "El acceso o la selección cambiaron. "
        "Recupera el estado y revisa antes de confirmar."
    )


def lock_accounts(*ids):
    users = list(
        get_user_model().objects.select_for_update().filter(pk__in=ids).order_by("pk")
    )
    if len(users) != len(set(ids)) or any(not u.is_active for u in users):
        raise NotFound()
    return {u.pk: u for u in users}


def own_document(actor, document_id, *, lock=False):
    query = Document.objects
    if lock:
        query = query.select_for_update()
    return get_object_or_404(query, pk=document_id, owner=actor, state="saved")


def effective_accesses(actor):
    return DocumentAccess.objects.filter(
        recipient=actor,
        recipient__is_active=True,
        state="granted",
        document__state="saved",
        document__owner__is_active=True,
    ).select_related("document")


def access_snapshot(access):
    return {
        "id": str(access.pk),
        "document_id": str(access.document_id),
        "state": access.state,
        "version": access.version,
        "granted_at": access.granted_at,
        "revoked_at": access.revoked_at,
        "updated_at": access.updated_at,
        "owner_reference": access.owner_reference,
        "recipient_reference": access.recipient_reference,
    }


def operation_snapshot(operation, access):
    return {
        "operation_id": str(operation.operation_id),
        "action": operation.action,
        "changed": operation.changed,
        "expected_version": operation.expected_version,
        "resulting_version": operation.resulting_version,
        "created_at": operation.created_at,
        "access": access_snapshot(access),
    }


@transaction.atomic
def select_recipient(actor, document_id, username):
    recipient, _ = sharing_identity(username)
    if actor.pk == recipient.pk:
        raise NotFound()
    users = lock_accounts(actor.pk, recipient.pk)
    document = own_document(actor, document_id, lock=True)
    recipient, reference = sharing_identity(username)
    if recipient.pk not in users:
        raise NotFound()
    owner_reference = sharing_reference(users[actor.pk])
    access = DocumentAccess.objects.filter(
        document=document, recipient=recipient
    ).first()
    return {
        "document_id": str(document.pk),
        "owner_username": owner_reference["username"],
        "recipient": reference,
        "version": access.version if access else 0,
        "access": access_snapshot(access) if access else None,
    }


def digest_request(action, resource, values):
    return hashlib.sha256(
        json.dumps(
            [action, str(resource), values],
            sort_keys=True,
            default=str,
            separators=(",", ":"),
        ).encode()
    ).hexdigest()


def prior_result(actor, operation_id, digest):
    operation = AccessOperation.objects.filter(
        actor=actor, operation_id=operation_id
    ).first()
    if not operation:
        return None
    if operation.request_digest != digest:
        raise SharingConflict()
    return operation_snapshot(
        operation, DocumentAccess.objects.get(pk=operation.access_id)
    )


def record(actor, access, action, values, digest, changed):
    operation = AccessOperation.objects.create(
        actor=actor,
        access=access,
        action=action,
        operation_id=values["operation_id"],
        request_digest=digest,
        expected_version=values["version"],
        resulting_version=access.version,
        changed=changed,
        created_at=timezone.now(),
        owner_reference=access.owner_reference,
        recipient_reference=access.recipient_reference,
    )
    return operation_snapshot(operation, access)


def grant(actor, document_id, values):
    digest = digest_request("grant", document_id, values)
    try:
        with transaction.atomic():
            # El ID se resuelve incluso desde una reserva para recuperar operaciones
            # antiguas; solamente una concesión nueva exige el usuario vigente.
            from apps.profiles.models import ProfileUsername

            row = ProfileUsername.objects.filter(
                username=values["recipient_username"]
            ).first()
            if row is None or row.owner_id == actor.pk:
                raise NotFound()
            users = lock_accounts(actor.pk, row.owner_id)
            document = own_document(actor, document_id, lock=True)
            previous = prior_result(actor, values["operation_id"], digest)
            if previous:
                return previous
            try:
                recipient, reference = sharing_identity(values["recipient_username"])
                owner_reference = sharing_reference(users[actor.pk])
            except NotFound:
                raise SharingConflict() from None
            if (
                recipient.pk != row.owner_id
                or owner_reference["username"] != values["owner_username"]
            ):
                raise SharingConflict()
            access = (
                DocumentAccess.objects.select_for_update()
                .filter(document=document, recipient=recipient)
                .first()
            )
            if (access.version if access else 0) != values["version"]:
                raise SharingConflict()
            changed = access is None or access.state == "revoked"
            now = timezone.now()
            if access is None:
                access = DocumentAccess.objects.create(
                    document=document,
                    recipient=recipient,
                    granted_at=now,
                    updated_at=now,
                    owner_reference=owner_reference,
                    recipient_reference=reference,
                )
            elif changed:
                access.state = "granted"
                access.version += 1
                access.granted_at = access.updated_at = now
                access.revoked_at = None
                access.owner_reference, access.recipient_reference = (
                    owner_reference,
                    reference,
                )
                access.save()
            return record(actor, access, "grant", values, digest, changed)
    except IntegrityError as exc:
        raise SharingConflict() from exc


def revoke(actor, access_id, values):
    digest = digest_request("revoke", access_id, values)
    try:
        with transaction.atomic():
            reference = get_object_or_404(
                DocumentAccess, pk=access_id, document__owner=actor
            )
            # Revocar no exige actividad del destinatario ni usuarios vigentes.
            users = list(
                get_user_model()
                .objects.select_for_update()
                .filter(pk__in=[actor.pk, reference.recipient_id])
                .order_by("pk")
            )
            if not any(u.pk == actor.pk and u.is_active for u in users):
                raise NotFound()
            own_document(actor, reference.document_id, lock=True)
            access = DocumentAccess.objects.select_for_update().get(pk=access_id)
            previous = prior_result(actor, values["operation_id"], digest)
            if previous:
                return previous
            if access.version != values["version"]:
                raise SharingConflict()
            changed = access.state != "revoked"
            if changed:
                access.state = "revoked"
                access.version += 1
                access.revoked_at = access.updated_at = timezone.now()
                access.save()
            return record(actor, access, "revoke", values, digest, changed)
    except IntegrityError as exc:
        raise SharingConflict() from exc


@transaction.atomic
def recover_operation(actor, operation_id):
    # Serializa la recuperación con todo comando del mismo actor.
    lock_accounts(actor.pk)
    operation = get_object_or_404(
        AccessOperation, actor=actor, operation_id=operation_id
    )
    return operation_snapshot(
        operation, DocumentAccess.objects.get(pk=operation.access_id)
    )
