import uuid

from django.conf import settings
from django.db import models


class ProcessingState(models.Model):
    document = models.OneToOneField(
        "documents.Document", on_delete=models.PROTECT, primary_key=True
    )
    version = models.PositiveIntegerField(default=0)
    current_draft = models.ForeignKey(
        "Draft", null=True, on_delete=models.PROTECT, related_name="+"
    )


class Attempt(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    document = models.ForeignKey("documents.Document", on_delete=models.PROTECT)
    token = models.UUIDField(default=uuid.uuid4)
    operation_id = models.UUIDField()
    expires_at = models.DateTimeField()
    started_at = models.DateTimeField(auto_now_add=True)
    finished_at = models.DateTimeField(null=True)
    state = models.CharField(max_length=20, default="running")
    error_code = models.CharField(max_length=40, blank=True)
    engine_identity = models.JSONField(default=dict)
    duration_seconds = models.FloatField(null=True)
    proposal = models.JSONField(null=True)
    manifest = models.JSONField(default=list)
    # Reservar las claves antes de E/S permite diagnosticar escrituras no publicadas.
    artifact_prefix = models.CharField(max_length=200)
    source_digest = models.CharField(max_length=64)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["document"],
                condition=models.Q(state="running"),
                name="one_running_extraction",
            ),
            models.CheckConstraint(
                condition=models.Q(state__in=["running", "completed", "failed"]),
                name="processing_attempt_state",
            ),
        ]


class ExecutionSlot(models.Model):
    id = models.PositiveSmallIntegerField(primary_key=True, default=1)
    attempt = models.OneToOneField(Attempt, null=True, on_delete=models.PROTECT)

    class Meta:
        constraints = [
            models.CheckConstraint(
                condition=models.Q(id=1), name="single_extractor_slot"
            )
        ]


class Draft(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    attempt = models.OneToOneField(Attempt, on_delete=models.PROTECT)
    version = models.PositiveIntegerField(default=0)
    state = models.CharField(max_length=12, default="pending")
    data = models.JSONField()
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        constraints = [
            models.CheckConstraint(
                condition=models.Q(state__in=["pending", "discarded", "confirmed"]),
                name="processing_draft_state",
            )
        ]


class ProcessingOperation(models.Model):
    id = models.UUIDField(primary_key=True)
    document = models.ForeignKey("documents.Document", on_delete=models.PROTECT)
    actor = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT)
    command = models.CharField(max_length=10)
    request_digest = models.CharField(max_length=64)
    created_at = models.DateTimeField(auto_now_add=True)
    resulting_version = models.PositiveIntegerField()
