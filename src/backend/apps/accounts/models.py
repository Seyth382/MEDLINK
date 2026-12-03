from django.contrib.auth.base_user import AbstractBaseUser
from django.contrib.auth.models import PermissionsMixin
from django.db import models
from django.db.models.functions import Lower
from django.utils import timezone
from django.utils.crypto import salted_hmac

from .managers import UserManager


class User(AbstractBaseUser, PermissionsMixin):
    email = models.EmailField("correo electrónico", unique=True)
    is_active = models.BooleanField("activo", default=True)
    suspended_by_administration = models.BooleanField(default=False, db_default=False)
    session_generation = models.PositiveBigIntegerField(default=0, db_default=0)
    is_staff = models.BooleanField("personal técnico", default=False)
    date_joined = models.DateTimeField("fecha de alta", default=timezone.now)

    objects = UserManager()

    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = []

    def _get_session_auth_hash(self, secret=None):
        if self.session_generation == 0:
            return super()._get_session_auth_hash(secret=secret)
        return salted_hmac(
            "medlink.accounts.session-generation",
            f"{self.session_generation}:{self.password}",
            secret=secret,
            algorithm="sha256",
        ).hexdigest()

    class Meta:
        constraints = [
            models.UniqueConstraint(
                Lower("email"), name="accounts_user_email_lower_uniq"
            ),
            models.CheckConstraint(
                condition=~models.Q(email=""), name="accounts_user_email_not_empty"
            ),
            models.CheckConstraint(
                condition=models.Q(suspended_by_administration=False)
                | models.Q(is_active=False),
                name="accounts_suspended_requires_inactive",
            ),
        ]


class AccessQuota(models.Model):
    scope = models.CharField(max_length=32)
    origin = models.CharField(max_length=64)
    count = models.PositiveIntegerField(default=0)
    expires_at = models.DateTimeField(db_index=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["scope", "origin"], name="accounts_quota_scope_origin_uniq"
            )
        ]


class AdministrativeEvent(models.Model):
    class Origin(models.TextChoices):
        ACCOUNT = "account", "Cuenta"
        OPERATOR = "operator", "Operador"

    class Action(models.TextChoices):
        SUSPEND = "suspend", "Suspensión"
        REACTIVATE = "reactivate", "Reactivación"
        GRANT_SUPPORT = "grant_support", "Asignación de Soporte"
        REVOKE_SUPPORT = "revoke_support", "Retiro de Soporte"
        GRANT_ADMIN = "grant_admin", "Asignación de Administrador"
        REVOKE_ADMIN = "revoke_admin", "Retiro de Administrador"

    class Reason(models.TextChoices):
        SECURITY_REVIEW = "security_review", "Revisión de seguridad"
        OWNER_REQUEST = "owner_request", "Solicitud de la persona titular"
        INCIDENT_RESOLVED = "incident_resolved", "Incidencia resuelta"
        STAFF_CHANGE = "staff_change", "Cambio de funciones"
        OPERATIONAL_AUTHORIZATION = (
            "operational_authorization",
            "Autorización operativa",
        )

    class Result(models.TextChoices):
        APPLIED = "applied", "Aplicada"

    origin = models.CharField(max_length=8, choices=Origin.choices)
    actor_identifier = models.CharField(max_length=64)
    target_id = models.PositiveBigIntegerField()
    action = models.CharField(max_length=16, choices=Action.choices)
    reason = models.CharField(max_length=32, choices=Reason.choices)
    result = models.CharField(
        max_length=8, default=Result.APPLIED, choices=Result.choices
    )
    occurred_at = models.DateTimeField(default=timezone.now)
    request_id = models.UUIDField(null=True)
    expected_revision = models.PositiveBigIntegerField(null=True)
    authorization_reference = models.CharField(max_length=64, blank=True)

    class Meta:
        indexes = [
            models.Index(
                fields=["target_id", "-id"], name="accounts_admin_target_rev_idx"
            ),
            models.Index(
                fields=["-occurred_at", "-id"], name="accounts_admin_recent_idx"
            ),
        ]
        constraints = [
            models.UniqueConstraint(
                fields=["origin", "actor_identifier", "request_id"],
                condition=models.Q(request_id__isnull=False),
                name="accounts_admin_actor_request_uniq",
            ),
            models.UniqueConstraint(
                fields=["authorization_reference"],
                condition=~models.Q(authorization_reference=""),
                name="accounts_admin_reference_uniq",
            ),
            models.CheckConstraint(
                condition=(
                    models.Q(
                        origin="account",
                        request_id__isnull=False,
                        expected_revision__isnull=False,
                        authorization_reference="",
                    )
                    | (
                        models.Q(
                            origin="operator",
                            request_id__isnull=True,
                            expected_revision__isnull=True,
                        )
                        & ~models.Q(authorization_reference="")
                    )
                ),
                name="accounts_admin_event_origin_valid",
            ),
        ]
