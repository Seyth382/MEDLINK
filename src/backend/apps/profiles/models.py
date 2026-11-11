from django.conf import settings
from django.db import models

STEPS = ("name", "birth", "allergies", "conditions", "treatments", "blood")
SECTIONS = (*STEPS, "profession")


class Profile(models.Model):
    owner = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.PROTECT)
    display_name = models.CharField(max_length=80, blank=True)
    profession = models.CharField(max_length=100, blank=True)
    birth_date = models.DateField(null=True)
    offered_at = models.DateTimeField(null=True)
    offer_operation = models.UUIDField(null=True)
    status = models.CharField(max_length=12, default="pending")
    last_saved_step = models.CharField(max_length=16, blank=True)
    journey_version = models.PositiveIntegerField(default=0)
    journey_operation = models.UUIDField(null=True)
    journey_action = models.CharField(max_length=8, blank=True)

    class Meta:
        constraints = [
            models.CheckConstraint(
                condition=models.Q(
                    status__in=["pending", "in_progress", "omitted", "completed"]
                ),
                name="profile_valid_status",
            ),
            models.CheckConstraint(
                condition=models.Q(last_saved_step__in=["", *STEPS]),
                name="profile_valid_last_step",
            ),
        ]


class StepRevision(models.Model):
    owner = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT)
    step = models.CharField(max_length=16)
    version = models.PositiveIntegerField(default=0)
    operation = models.UUIDField(null=True)
    request_digest = models.CharField(max_length=64, blank=True)
    updated_at = models.DateTimeField(null=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["owner", "step"], name="profile_unique_owner_step"
            ),
            models.CheckConstraint(
                condition=models.Q(step__in=SECTIONS), name="profile_valid_step"
            ),
        ]
