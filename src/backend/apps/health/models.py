import uuid

from django.conf import settings
from django.db import models

KINDS = ("allergies", "conditions", "medications", "therapies")
STATES = ("unanswered", "unknown", "none", "provided")
BLOOD_VALUES = ("A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-")
VISIBILITY_SECTIONS = (*KINDS, "blood")


class HealthSummaryVisibility(models.Model):
    owner = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.PROTECT)
    allergies = models.BooleanField(default=True)
    conditions = models.BooleanField(default=True)
    medications = models.BooleanField(default=True)
    therapies = models.BooleanField(default=True)
    blood = models.BooleanField(default=True)
    version = models.PositiveIntegerField(default=0)
    operation = models.UUIDField(null=True)
    request_digest = models.CharField(max_length=64, blank=True)
    updated_at = models.DateTimeField(null=True)


class HealthSection(models.Model):
    owner = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT)
    kind = models.CharField(max_length=16)
    state = models.CharField(max_length=12, default="unanswered")

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["owner", "kind"], name="health_unique_owner_kind"
            ),
            models.CheckConstraint(
                condition=models.Q(kind__in=KINDS), name="health_valid_kind"
            ),
            models.CheckConstraint(
                condition=models.Q(state__in=STATES), name="health_valid_state"
            ),
        ]


class HealthEntry(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    section = models.ForeignKey(
        HealthSection, on_delete=models.PROTECT, related_name="entries"
    )
    text = models.CharField(max_length=200)
    position = models.PositiveSmallIntegerField()

    class Meta:
        ordering = ["position"]
        constraints = [
            models.UniqueConstraint(
                fields=["section", "position"],
                name="health_unique_entry_position",
                deferrable=models.Deferrable.DEFERRED,
            ),
            models.CheckConstraint(
                condition=models.Q(position__lt=20), name="health_entry_position_limit"
            ),
            models.CheckConstraint(
                condition=~models.Q(text=""), name="health_entry_not_empty"
            ),
        ]


class BloodGroup(models.Model):
    owner = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.PROTECT)
    state = models.CharField(max_length=12, default="unanswered")
    value = models.CharField(max_length=3, blank=True)

    class Meta:
        constraints = [
            models.CheckConstraint(
                condition=(
                    models.Q(state__in=["unanswered", "unknown"], value="")
                    | models.Q(state="provided", value__in=BLOOD_VALUES)
                ),
                name="health_valid_blood",
            ),
        ]


class LaboratoryRecord(models.Model):
    """Instantánea confirmada; no se modifica mediante comandos de producto."""

    document = models.OneToOneField(
        "documents.Document", on_delete=models.PROTECT, primary_key=True
    )
    attempt = models.OneToOneField("processing.Attempt", on_delete=models.PROTECT)
    draft = models.OneToOneField("processing.Draft", on_delete=models.PROTECT)
    content = models.JSONField()
    confirmed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="laboratory_confirmations",
    )
    confirmed_at = models.DateTimeField(auto_now_add=True)


TREATMENT_COLORS = ("neutral", "blue", "green", "yellow", "coral", "violet")


class HistoryTreatment(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    owner = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT)
    name = models.CharField(max_length=100)
    name_key = models.TextField(db_collation="C")
    color = models.CharField(
        max_length=7,
        choices=[(color, color) for color in TREATMENT_COLORS],
        default="neutral",
    )
    version = models.PositiveIntegerField(default=1)
    creation_id = models.UUIDField()
    creation_digest = models.CharField(max_length=64)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["owner", "name_key"], name="history_treatment_owner_name"
            ),
            models.UniqueConstraint(
                fields=["owner", "creation_id"], name="history_treatment_owner_creation"
            ),
            models.CheckConstraint(
                condition=models.Q(version__gte=1), name="history_treatment_version"
            ),
            models.CheckConstraint(
                condition=models.Q(color__in=TREATMENT_COLORS),
                name="history_treatment_color",
            ),
        ]


class TreatmentDocument(models.Model):
    treatment = models.ForeignKey(
        HistoryTreatment, on_delete=models.PROTECT, related_name="document_links"
    )
    document = models.ForeignKey("documents.Document", on_delete=models.PROTECT)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["treatment", "document"], name="history_treatment_document"
            )
        ]


class TreatmentMedication(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    owner = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT)
    treatment = models.ForeignKey(HistoryTreatment, on_delete=models.PROTECT, null=True)
    name = models.CharField(max_length=100)
    name_key = models.TextField(db_collation="C")
    created_at = models.DateTimeField(auto_now_add=True)
    version = models.PositiveIntegerField(default=1)
    creation_id = models.UUIDField()
    creation_digest = models.CharField(max_length=64)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["treatment", "name_key"], name="treatment_medication_name"
            ),
            models.UniqueConstraint(
                fields=["owner", "name_key"],
                condition=models.Q(treatment__isnull=True),
                name="unassigned_medication_name",
            ),
            models.UniqueConstraint(
                fields=["owner", "creation_id"], name="treatment_medication_creation"
            ),
            models.CheckConstraint(
                condition=models.Q(version__gte=1), name="treatment_medication_version"
            ),
        ]
        indexes = [
            models.Index(
                fields=["owner", "-created_at", "-id"],
                name="treatment_medication_recent",
            ),
        ]


class MedicationDeletion(models.Model):
    medication_id = models.UUIDField(primary_key=True, editable=False)
    owner = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT)
    creation_id = models.UUIDField()

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["owner", "creation_id"], name="medication_deleted_creation"
            )
        ]


class PersonalAppointment(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    owner = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT)
    title = models.CharField(max_length=160)
    local_date = models.DateField()
    local_time = models.TimeField(null=True)
    time_zone = models.CharField(max_length=128)
    upcoming_until = models.DateTimeField()
    professional = models.CharField(max_length=160, blank=True)
    location = models.CharField(max_length=160, blank=True)
    version = models.PositiveIntegerField(default=1)
    withdrawn_at = models.DateTimeField(null=True)

    class Meta:
        constraints = [
            models.CheckConstraint(
                condition=models.Q(version__gte=1), name="appointment_positive_version"
            ),
        ]
        indexes = [
            models.Index(
                fields=["owner", "upcoming_until", "id"],
                condition=models.Q(withdrawn_at__isnull=True),
                name="upcoming_appointment_owner",
            ),
        ]


class AppointmentOperation(models.Model):
    owner = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT)
    operation_id = models.UUIDField()
    appointment = models.ForeignKey(PersonalAppointment, on_delete=models.PROTECT)
    action = models.CharField(max_length=8)
    request_digest = models.CharField(max_length=64)
    resulting_version = models.PositiveIntegerField()
    ambiguity_offset = models.IntegerField(null=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["owner", "operation_id"], name="appointment_owner_operation"
            ),
        ]
