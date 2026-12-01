import hashlib
import json

from django.contrib.auth import get_user_model
from django.db import transaction
from django.utils import timezone
from rest_framework.exceptions import APIException, ValidationError

from apps.health.services import read_health, save_blood, save_section
from apps.health.visibility import read_visibility

from .models import (
    AVATARS,
    DECLARED_TREATMENT_STEPS,
    LEGACY_TREATMENTS_STEP,
    SECTIONS,
    STEPS,
    Profile,
    StepRevision,
)
from .normalization import normalize_name


class VersionConflict(APIException):
    status_code = 409
    default_code = "version_conflict"
    default_detail = (
        "El perfil cambió en otra vista. "
        "Recupera la versión vigente antes de continuar."
    )


def lock_owner(owner):
    # La cuenta existe antes de toda fila opcional: serializa también la inicialización.
    return get_user_model().objects.select_for_update().get(pk=owner.pk)


def revision_for_metadata(revisions, step):
    revision = revisions.get(step)
    if revision is None and step in DECLARED_TREATMENT_STEPS:
        return revisions.get(LEGACY_TREATMENTS_STEP)
    return revision


def snapshot(owner):
    profile = Profile.objects.filter(owner=owner).first()
    revisions = {
        revision.step: revision for revision in StepRevision.objects.filter(owner=owner)
    }
    health = read_health(owner)
    data = {
        "avatar": {"avatar": profile.avatar if profile else "default"},
        "profession": {"profession": profile.profession if profile else ""},
        "name": {"display_name": profile.display_name if profile else ""},
        "birth": {
            "birth_date": profile.birth_date.isoformat()
            if profile and profile.birth_date
            else None
        },
        "allergies": health["allergies"],
        "conditions": health["conditions"],
        "medications": health["medications"],
        "therapies": health["therapies"],
        "blood": health["blood"],
    }
    steps = {}
    for step in SECTIONS:
        revision = revisions.get(step)
        metadata = revision_for_metadata(revisions, step)
        steps[step] = {
            "data": data[step],
            "version": revision.version if revision else 0,
            "operation_id": str(revision.operation)
            if revision and revision.operation
            else None,
            "updated_at": metadata.updated_at.isoformat()
            if metadata and metadata.updated_at
            else None,
            "source": "self_declared" if metadata else None,
        }
    return {
        "initialized": profile is not None,
        "offered_at": profile.offered_at.isoformat()
        if profile and profile.offered_at
        else None,
        "offer_operation_id": str(profile.offer_operation)
        if profile and profile.offer_operation
        else None,
        "journey": {
            "status": profile.status if profile else "pending",
            "last_saved_step": profile.last_saved_step if profile else "",
            "version": profile.journey_version if profile else 0,
            "operation_id": str(profile.journey_operation)
            if profile and profile.journey_operation
            else None,
            "action": profile.journey_action if profile else "",
        },
        "steps": {step: steps[step] for step in STEPS},
        "profession": steps["profession"],
        "avatar": steps["avatar"],
    }


@transaction.atomic
def read_profile(owner):
    lock_owner(owner)
    return snapshot(owner)


@transaction.atomic
def read_visibility_preview(owner):
    lock_owner(owner)
    return visible_health_projection(owner)


def visible_health_projection(owner):
    # El llamador mantiene el bloqueo de la cuenta durante toda la proyección.
    selection = read_visibility(owner)["data"]
    health = read_health(owner)
    revisions = {row.step: row for row in StepRevision.objects.filter(owner=owner)}
    sections = {}
    for key, visible in selection.items():
        if not visible:
            continue
        revision = revision_for_metadata(revisions, key)
        content = health[key]
        sections[key] = {
            "state": content["state"],
            **(
                {"value": content["value"]}
                if key == "blood"
                else {"entries": [entry["text"] for entry in content["entries"]]}
            ),
            "source": "self_declared" if revision else None,
            "updated_at": revision.updated_at.isoformat()
            if revision and revision.updated_at
            else None,
        }
    return {"sections": sections}


@transaction.atomic
def offer_profile(owner, operation_id):
    lock_owner(owner)
    profile, _ = Profile.objects.get_or_create(owner=owner)
    granted = profile.offered_at is None
    if granted:
        profile.offered_at = timezone.now()
        profile.offer_operation = operation_id
        profile.save(update_fields=["offered_at", "offer_operation"])
    # Repetir un comando permite consultar, pero no concede otra presentación.
    return {"granted": granted, "profile": snapshot(owner)}


@transaction.atomic
def _save_section(owner, step, version, operation_id, data, *, advance_journey=True):
    lock_owner(owner)
    profile, _ = Profile.objects.get_or_create(owner=owner)
    revision, _ = StepRevision.objects.select_for_update().get_or_create(
        owner=owner, step=step
    )
    payload = data
    if step in DECLARED_TREATMENT_STEPS:
        payload = {"data": data, "advance_journey": advance_journey}
    digest = hashlib.sha256(
        json.dumps(payload, sort_keys=True, default=str).encode()
    ).hexdigest()
    if revision.operation == operation_id:
        if revision.request_digest != digest or version + 1 != revision.version:
            raise VersionConflict()
        return snapshot(owner)
    if revision.version != version:
        raise VersionConflict()
    if step == "avatar":
        profile.avatar = data["avatar"]
    elif step == "profession":
        profile.profession = data["profession"]
    elif step == "name":
        profile.display_name = data["display_name"]
        profile.search_name = normalize_name(profile.display_name)
    elif step == "birth":
        profile.birth_date = data["birth_date"]
    elif step in ("allergies", "conditions", *DECLARED_TREATMENT_STEPS):
        save_section(owner, step, data)
    elif step == "blood":
        save_blood(owner, data)
    revision.version += 1
    revision.operation = operation_id
    revision.request_digest = digest
    revision.updated_at = timezone.now()
    revision.save()
    if step in STEPS and advance_journey:
        if profile.status != "completed":
            profile.status = "in_progress"
        profile.last_saved_step = step
        profile.journey_version += 1
        profile.journey_operation = None
        profile.journey_action = ""
    if advance_journey:
        profile.save()
    return snapshot(owner)


def save_step(owner, step, version, operation_id, data, *, advance_journey=True):
    allowed_steps = STEPS if advance_journey else DECLARED_TREATMENT_STEPS
    if step not in allowed_steps:
        raise ValueError("Paso desconocido.")
    return _save_section(
        owner, step, version, operation_id, data, advance_journey=advance_journey
    )


def save_profession(owner, version, operation_id, data):
    return _save_section(owner, "profession", version, operation_id, data)


def save_avatar(owner, version, operation_id, data):
    if (
        not isinstance(data, dict)
        or set(data) != {"avatar"}
        or not isinstance(data["avatar"], str)
        or data["avatar"] not in AVATARS
    ):
        raise ValidationError({"avatar": "Elige un icono del catálogo."})
    return _save_section(owner, "avatar", version, operation_id, data)


@transaction.atomic
def change_journey(owner, version, operation_id, action):
    lock_owner(owner)
    profile, _ = Profile.objects.get_or_create(owner=owner)
    if profile.journey_operation == operation_id:
        if profile.journey_action != action or version + 1 != profile.journey_version:
            raise VersionConflict()
        return snapshot(owner)
    if profile.journey_version != version:
        raise VersionConflict()
    if action == "complete":
        profile.status = "completed"
    elif profile.status != "completed":
        profile.status = "omitted"
    profile.journey_version += 1
    profile.journey_operation = operation_id
    profile.journey_action = action
    profile.save()
    return snapshot(owner)
