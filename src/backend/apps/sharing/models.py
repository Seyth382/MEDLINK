import uuid

from django.conf import settings
from django.db import models


class DocumentAccess(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    document = models.ForeignKey("documents.Document", on_delete=models.PROTECT)
    recipient = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT)
    state = models.CharField(max_length=8, default="granted")
    version = models.PositiveIntegerField(default=1)
    granted_at = models.DateTimeField()
    revoked_at = models.DateTimeField(null=True)
    updated_at = models.DateTimeField()
    owner_reference = models.JSONField()
    recipient_reference = models.JSONField()

    contribution_enabled = models.BooleanField(default=False)
    contribution_granted_at = models.DateTimeField(null=True)
    contribution_revoked_at = models.DateTimeField(null=True)
    contribution_owner_reference = models.JSONField(null=True)
    contribution_recipient_reference = models.JSONField(null=True)

    class Meta:
        constraints = [
            models.CheckConstraint(
                condition=models.Q(contribution_enabled=False)
                | models.Q(
                    state="granted",
                    contribution_granted_at__isnull=False,
                    contribution_revoked_at__isnull=True,
                    contribution_owner_reference__isnull=False,
                    contribution_recipient_reference__isnull=False,
                ),
                name="sharing_contribution_effective",
            ),
            models.UniqueConstraint(
                fields=["document", "recipient"], name="sharing_pair"
            ),
            models.CheckConstraint(
                condition=models.Q(version__gt=0), name="sharing_version"
            ),
            models.CheckConstraint(
                condition=(
                    models.Q(state="granted", revoked_at__isnull=True)
                    | models.Q(state="revoked", revoked_at__isnull=False)
                ),
                name="sharing_state_dates",
            ),
            models.CheckConstraint(
                condition=models.Q(revoked_at__isnull=True)
                | models.Q(revoked_at__gte=models.F("granted_at")),
                name="sharing_date_order",
            ),
        ]
        indexes = [
            models.Index(
                fields=["recipient", "state", "-granted_at", "-id"],
                name="sharing_received",
            ),
            models.Index(
                fields=["document", "-updated_at", "-id"], name="sharing_management"
            ),
        ]


class AccessOperation(models.Model):
    actor = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT)
    operation_id = models.UUIDField()
    access = models.ForeignKey(
        DocumentAccess, on_delete=models.PROTECT, related_name="operations"
    )
    action = models.CharField(max_length=20)
    request_digest = models.CharField(max_length=64)
    expected_version = models.PositiveIntegerField()
    resulting_version = models.PositiveIntegerField()
    changed = models.BooleanField()
    created_at = models.DateTimeField()
    owner_reference = models.JSONField()
    recipient_reference = models.JSONField()

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["actor", "operation_id"], name="sharing_actor_operation"
            ),
            models.CheckConstraint(
                condition=models.Q(
                    action__in=[
                        "grant",
                        "revoke",
                        "contribution_grant",
                        "contribution_revoke",
                    ]
                ),
                name="sharing_operation_action",
            ),
            models.CheckConstraint(
                condition=(
                    models.Q(
                        changed=True, resulting_version=models.F("expected_version") + 1
                    )
                    | models.Q(
                        changed=False, resulting_version=models.F("expected_version")
                    )
                ),
                name="sharing_operation_versions",
            ),
        ]
