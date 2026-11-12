"""Preferencias propias; no conceden acceso a recursos de otra cuenta."""

import hashlib
import json

from django.contrib.auth import get_user_model
from django.db import transaction
from django.utils import timezone
from rest_framework.exceptions import APIException

from .models import VISIBILITY_SECTIONS, HealthSummaryVisibility


class VisibilityConflict(APIException):
    status_code = 409
    default_code = "version_conflict"
    default_detail = "La visibilidad cambió en otra vista. Recupera la versión vigente."


def read_visibility(owner):
    row = HealthSummaryVisibility.objects.filter(owner=owner).first()
    return {
        "initialized": row is not None,
        "data": {
            key: getattr(row, key) if row else True for key in VISIBILITY_SECTIONS
        },
        "version": row.version if row else 0,
        "operation_id": str(row.operation) if row else None,
        "updated_at": row.updated_at.isoformat() if row else None,
    }


@transaction.atomic
def save_visibility(owner, version, operation_id, data):
    # La cuenta serializa también dos primeros guardados sin preferencias previas.
    get_user_model().objects.select_for_update().get(pk=owner.pk)
    row, _ = HealthSummaryVisibility.objects.get_or_create(owner=owner)
    digest = hashlib.sha256(json.dumps(data, sort_keys=True).encode()).hexdigest()
    if row.operation == operation_id:
        if row.request_digest != digest or version + 1 != row.version:
            raise VisibilityConflict()
        return read_visibility(owner)
    if row.version != version:
        raise VisibilityConflict()
    for key in VISIBILITY_SECTIONS:
        setattr(row, key, data[key])
    row.version += 1
    row.operation = operation_id
    row.request_digest = digest
    row.updated_at = timezone.now()
    row.save()
    return read_visibility(owner)
