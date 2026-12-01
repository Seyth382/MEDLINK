from django.conf import settings
from django.db import models

DECLARED_TREATMENT_STEPS = ("medications", "therapies")
LEGACY_TREATMENTS_STEP = "treatments"
STEPS = ("name", "birth", "allergies", "conditions", *DECLARED_TREATMENT_STEPS, "blood")
SECTIONS = (*STEPS, "profession", "avatar")
AVATARS = ("default", "man", "woman", "doctor_man", "doctor_woman")


class Profile(models.Model):
    owner = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.PROTECT)
    display_name = models.CharField(max_length=80, blank=True)
    search_name = models.CharField(max_length=240, blank=True)
    profession = models.CharField(max_length=100, blank=True)
    avatar = models.CharField(max_length=16, default="default")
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
                condition=models.Q(avatar__in=AVATARS), name="profile_valid_avatar"
            ),
            models.CheckConstraint(
                condition=models.Q(
                    status__in=["pending", "in_progress", "omitted", "completed"]
                ),
                name="profile_valid_status",
            ),
            models.CheckConstraint(
                condition=models.Q(
                    last_saved_step__in=["", *STEPS, LEGACY_TREATMENTS_STEP]
                ),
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
                condition=models.Q(step__in=(*SECTIONS, LEGACY_TREATMENTS_STEP)),
                name="profile_valid_step",
            ),
        ]


class ProfileUsername(models.Model):
    owner = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT)
    username = models.CharField(max_length=30, unique=True)
    current = models.BooleanField(default=True)

    class Meta:
        constraints = [
            models.CheckConstraint(
                condition=models.Q(username__regex=r"^[a-z0-9_]{3,30}$"),
                name="profile_username_canonical",
            ),
            models.UniqueConstraint(
                fields=["owner"],
                condition=models.Q(current=True),
                name="profile_one_current_username",
            ),
        ]


class UsernameRevision(models.Model):
    owner = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.PROTECT)
    version = models.PositiveIntegerField(default=0)
    operation = models.UUIDField(null=True)
    request_digest = models.CharField(max_length=64, blank=True)
    updated_at = models.DateTimeField(null=True)
