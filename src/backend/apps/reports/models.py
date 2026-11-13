import uuid

from django.conf import settings
from django.db import models

STATES = ["draft", "pending", "accepted", "rejected", "withdrawn"]
ACTIONS = [
    "create_save",
    "create_submit",
    "save",
    "submit",
    "withdraw",
    "accept",
    "reject",
]


class Report(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    document = models.ForeignKey("documents.Document", on_delete=models.PROTECT)
    author = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT)
    access = models.ForeignKey("sharing.DocumentAccess", on_delete=models.PROTECT)
    correction_of = models.ForeignKey("self", null=True, on_delete=models.PROTECT)
    title = models.CharField(max_length=160, blank=True)
    content = models.TextField(blank=True)
    report_date = models.DateField(null=True)
    document_title = models.CharField(max_length=160)
    owner_reference = models.JSONField()
    author_reference = models.JSONField()
    contribution_granted_at = models.DateTimeField()
    state = models.CharField(max_length=10, default="draft")
    version = models.PositiveIntegerField(default=1)
    created_at = models.DateTimeField()
    updated_at = models.DateTimeField()
    submitted_at = models.DateTimeField(null=True)
    decided_at = models.DateTimeField(null=True)
    decided_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        on_delete=models.PROTECT,
        related_name="report_decisions",
    )

    class Meta:
        constraints = [
            models.CheckConstraint(
                condition=models.Q(version__gt=0), name="reports_version"
            ),
            models.CheckConstraint(
                condition=(
                    models.Q(
                        state="draft",
                        submitted_at__isnull=True,
                        decided_at__isnull=True,
                        decided_by__isnull=True,
                    )
                    | models.Q(
                        state="pending",
                        submitted_at__isnull=False,
                        decided_at__isnull=True,
                        decided_by__isnull=True,
                    )
                    | models.Q(
                        state__in=["accepted", "rejected", "withdrawn"],
                        submitted_at__isnull=False,
                        decided_at__isnull=False,
                        decided_by__isnull=False,
                    )
                ),
                name="reports_state_dates",
            ),
            models.CheckConstraint(
                condition=models.Q(submitted_at__isnull=True)
                | models.Q(submitted_at__gte=models.F("created_at")),
                name="reports_submit_order",
            ),
            models.CheckConstraint(
                condition=models.Q(decided_at__isnull=True)
                | models.Q(decided_at__gte=models.F("submitted_at")),
                name="reports_decision_order",
            ),
            models.CheckConstraint(
                condition=~models.Q(id=models.F("correction_of_id")),
                name="reports_not_self_correction",
            ),
        ]
        indexes = [
            models.Index(fields=["author", "-updated_at", "-id"], name="reports_own"),
            models.Index(
                fields=["document", "state", "-updated_at", "-id"],
                name="reports_received",
            ),
        ]


class ReportOperation(models.Model):
    actor = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT)
    operation_id = models.UUIDField()
    report = models.ForeignKey(Report, on_delete=models.PROTECT)
    action = models.CharField(max_length=13)
    request_digest = models.CharField(max_length=64)
    expected_version = models.PositiveIntegerField()
    resulting_version = models.PositiveIntegerField()
    resulting_state = models.CharField(max_length=10)
    created_at = models.DateTimeField()

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["actor", "operation_id"], name="reports_actor_operation"
            ),
            models.CheckConstraint(
                condition=models.Q(action__in=ACTIONS), name="reports_operation_action"
            ),
            models.CheckConstraint(
                condition=models.Q(resulting_state__in=STATES),
                name="reports_operation_state",
            ),
            models.CheckConstraint(
                condition=models.Q(resulting_version=models.F("expected_version") + 1),
                name="reports_operation_versions",
            ),
        ]
