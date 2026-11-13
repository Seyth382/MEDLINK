import json
import math
from datetime import timedelta

from django.db import IntegrityError, transaction
from django.utils import timezone
from django.utils.crypto import salted_hmac

from .models import AccessQuota, User


class QuotaExceeded(Exception):
    def __init__(self, retry_after):
        self.retry_after = retry_after


def reserve_attempt(operation: str, email: str, ip: str) -> None:
    limits = (
        [("register_ip", [ip], 5, 3600)]
        if operation == "register"
        else [
            ("login_email_ip", [email, ip], 5, 900),
            ("login_ip", [ip], 30, 900),
        ]
    )
    # Orden estable para evitar interbloqueos al reservar varias cuotas.
    with transaction.atomic():
        rows = []
        for scope, origin, maximum, seconds in sorted(limits):
            key = salted_hmac(
                "accounts.access-quota", json.dumps(origin), algorithm="sha256"
            ).hexdigest()
            row, _ = AccessQuota.objects.select_for_update().get_or_create(
                scope=scope,
                origin=key,
                defaults={"expires_at": timezone.now() + timedelta(seconds=seconds)},
            )
            rows.append((row, maximum, seconds))
        now = timezone.now()
        waits = [
            math.ceil((row.expires_at - now).total_seconds())
            for row, maximum, _ in rows
            if row.expires_at > now and row.count >= maximum
        ]
        if waits:
            # El rollback evita incluso crear una cuota parcial al rechazar.
            raise QuotaExceeded(max(waits))
        for row, _, seconds in rows:
            if row.expires_at <= now:
                row.count = 0
                row.expires_at = now + timedelta(seconds=seconds)
            row.count += 1
            row.save(update_fields=["count", "expires_at"])


def create_account(email: str, password: str) -> User | None:
    try:
        with transaction.atomic():
            return User.objects.create_user(email=email, password=password)
    except IntegrityError:
        if User.objects.filter(email__iexact=email).exists():
            return None
        raise


def clean_expired_quotas(limit: int = 500) -> int:
    # Bloquear antes de borrar: una reserva concurrente no pierde un contador
    # que acaba de renovar. SKIP LOCKED mantiene la limpieza acotada.
    with transaction.atomic():
        ids = list(
            AccessQuota.objects.select_for_update(skip_locked=True)
            .filter(expires_at__lte=timezone.now())
            .order_by("pk")
            .values_list("pk", flat=True)[:limit]
        )
        return AccessQuota.objects.filter(pk__in=ids).delete()[0]


def lock_accounts(*ids):
    """Bloquear cuentas en orden común sin imponer actividad a la contraparte."""
    from rest_framework.exceptions import NotFound

    users = list(User.objects.select_for_update().filter(pk__in=ids).order_by("pk"))
    if len(users) != len(set(ids)):
        raise NotFound()
    return {user.pk: user for user in users}


def require_active(users, *ids):
    from rest_framework.exceptions import NotFound

    if any(not users[pk].is_active for pk in ids):
        raise NotFound()
