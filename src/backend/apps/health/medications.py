import hashlib

from django.db import transaction
from django.db.models import Case, Exists, F, OuterRef, Q, Subquery, Value, When
from django.http import Http404
from django.shortcuts import get_object_or_404
from rest_framework.exceptions import APIException, ValidationError

from .models import (
    HealthSection,
    MedicationDeletion,
    MedicationIntake,
    MedicationPeriod,
    TreatmentMedication,
)
from .treatments import history_name_key, lock_owner, normalized_name, own_treatments


class MedicationVersionConflict(APIException):
    status_code = 409
    default_code = "version_conflict"


class MedicationOperationConflict(APIException):
    status_code = 409
    default_code = "operation_conflict"


class MedicationDeleted(APIException):
    status_code = 410
    default_code = "medication_deleted"


def own_medications(owner):
    return (
        TreatmentMedication.objects.filter(owner=owner)
        .filter(Q(treatment__isnull=True) | Q(treatment__owner=owner))
        .select_related("treatment")
    )


def check_creation_not_deleted(owner, operation_id):
    if MedicationDeletion.objects.filter(
        owner=owner, creation_id=operation_id
    ).exists():
        raise MedicationDeleted


@transaction.atomic
def recover_medication_creation(owner, operation_id):
    lock_owner(owner)
    check_creation_not_deleted(owner, operation_id)
    return get_object_or_404(own_medications(owner), creation_id=operation_id)


def medication_or_deletion(owner, medication_id):
    medication = own_medications(owner).filter(pk=medication_id).first()
    if medication is not None:
        return medication
    if MedicationDeletion.objects.filter(owner=owner, pk=medication_id).exists():
        return None
    raise Http404


@transaction.atomic
def read_medication_deletion(owner, medication_id):
    lock_owner(owner)
    return medication_or_deletion(owner, medication_id)


@transaction.atomic
def delete_medication(owner, medication_id, version):
    lock_owner(owner)
    medication = medication_or_deletion(owner, medication_id)
    if medication is None:
        return
    if medication.version != version:
        raise MedicationVersionConflict
    has_intakes = Exists(MedicationIntake.objects.filter(period_id=OuterRef("pk")))
    archived_name = Value(medication.name)
    archived_treatment = Value(
        medication.treatment.name if medication.treatment else ""
    )
    MedicationPeriod.objects.filter(owner=owner, medication=medication).update(
        medication=None,
        version=F("version") + 1,
        archived_name=Case(When(has_intakes, then=archived_name), default=Value("")),
        archived_treatment_name=Case(
            When(has_intakes, then=archived_treatment), default=Value("")
        ),
    )
    MedicationDeletion.objects.create(
        medication_id=medication_id, owner=owner, creation_id=medication.creation_id
    )
    medication.delete()


@transaction.atomic
def medication_summary(owner):
    lock_owner(owner)
    declared = HealthSection.objects.filter(owner=owner, kind="medications").first()
    state = declared.state if declared else "unanswered"
    declared_names = {}
    if state == "provided":
        for name in declared.entries.values_list("text", flat=True):
            key = history_name_key(name)
            if key:
                declared_names.setdefault(key, name)

    registered = own_medications(owner)
    keys = registered.order_by().values_list("name_key", flat=True).distinct()
    registered_count = keys.count()
    matches = set(keys.filter(name_key__in=declared_names))
    declared_only = [name for key, name in declared_names.items() if key not in matches]

    newest_per_name = (
        registered.order_by("name_key", "-created_at", "-id")
        .distinct("name_key")
        .values("pk")
    )
    newest_names = list(
        registered.filter(pk__in=Subquery(newest_per_name))
        .order_by("-created_at", "-id")
        .values_list("name", flat=True)[:3]
    )
    count = registered_count + len(declared_only)
    if count:
        state = "provided"
    elif state == "provided":
        state = "unanswered"
    return {
        "count": count,
        "names": newest_names + declared_only[: 3 - len(newest_names)],
        "state": state,
    }


def selected_treatment(owner, treatment_id):
    if treatment_id is None:
        return None
    treatment = own_treatments(owner).filter(pk=treatment_id).first()
    if treatment is None:
        raise ValidationError(
            {"treatment_id": ["Elige un tratamiento de tu historial."]}
        )
    return treatment


def validate_unique_name(query, treatment, name_key):
    if query.filter(treatment=treatment, name_key=name_key).exists():
        if treatment is None:
            raise ValidationError(
                {"name": ["Ya registraste este nombre sin tratamiento."]}
            )
        raise ValidationError(
            {"name": ["Ya registraste este nombre en el tratamiento."]}
        )


@transaction.atomic
def create_medication(owner, name, treatment_id, operation_id):
    name, name_key = normalized_name(name)
    digest = hashlib.sha256(f"{treatment_id or ''}\0{name}".encode()).hexdigest()
    lock_owner(owner)
    check_creation_not_deleted(owner, operation_id)
    medications = own_medications(owner)
    previous = medications.filter(creation_id=operation_id).first()
    if previous is not None:
        if previous.creation_digest != digest:
            raise MedicationOperationConflict
        return previous, False

    treatment = selected_treatment(owner, treatment_id)
    validate_unique_name(medications, treatment, name_key)
    return TreatmentMedication.objects.create(
        owner=owner,
        treatment=treatment,
        name=name,
        name_key=name_key,
        creation_id=operation_id,
        creation_digest=digest,
    ), True


@transaction.atomic
def edit_medication(owner, medication_id, name, treatment_id, version):
    name, name_key = normalized_name(name)
    lock_owner(owner)
    medications = own_medications(owner)
    medication = get_object_or_404(medications, pk=medication_id)
    if medication.version != version:
        raise MedicationVersionConflict
    if medication.treatment_id != treatment_id or medication.name != name:
        treatment = selected_treatment(owner, treatment_id)
        validate_unique_name(medications.exclude(pk=medication_id), treatment, name_key)
        medication.treatment = treatment
        medication.name = name
        medication.name_key = name_key
        medication.version += 1
        medication.save(update_fields=["treatment", "name", "name_key", "version"])
    return medication
