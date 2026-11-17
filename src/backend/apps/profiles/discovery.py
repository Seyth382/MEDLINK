"""Comandos propios y consultas limitadas entre cuentas autenticadas."""

import hashlib
import json

from django.db import IntegrityError, transaction
from django.utils import timezone
from rest_framework.exceptions import (
    APIException,
    NotFound,
    PermissionDenied,
    ValidationError,
)

from .models import ProfileUsername, UsernameRevision
from .normalization import canonical_username, normalize_name, username_fragment
from .services import VersionConflict, lock_owner, visible_health_projection


class UsernameUnavailable(APIException):
    status_code = 409
    default_code = "username_unavailable"
    default_detail = "Ese nombre de usuario no está disponible. Elige otro."


def require_actor(actor):
    if not actor.is_authenticated or not actor.is_active:
        raise PermissionDenied()


def read_username(owner):
    require_actor(owner)
    with transaction.atomic():
        lock_owner(owner)
        return username_snapshot(owner)


def username_snapshot(owner):
    row = UsernameRevision.objects.filter(owner=owner).first()
    return {
        "username": ProfileUsername.objects.filter(owner=owner, current=True)
        .values_list("username", flat=True)
        .first(),
        "version": row.version if row else 0,
        "operation_id": str(row.operation) if row and row.operation else None,
        "updated_at": row.updated_at.isoformat() if row and row.updated_at else None,
    }


def save_username(owner, version, operation_id, username):
    require_actor(owner)
    username = canonical_username(username) if username is not None else None
    digest = hashlib.sha256(json.dumps(username).encode()).hexdigest()
    try:
        with transaction.atomic():
            lock_owner(owner)
            row, _ = UsernameRevision.objects.get_or_create(owner=owner)
            if row.operation == operation_id:
                if row.request_digest != digest or version + 1 != row.version:
                    raise VersionConflict()
                return username_snapshot(owner)
            if row.version != version:
                raise VersionConflict()
            desired = ProfileUsername.objects.filter(username=username).first()
            if desired and desired.owner_id != owner.pk:
                raise UsernameUnavailable()
            ProfileUsername.objects.filter(owner=owner, current=True).update(
                current=False
            )
            if username is not None:
                if desired:
                    desired.current = True
                    desired.save(update_fields=["current"])
                else:
                    ProfileUsername.objects.create(owner=owner, username=username)
            row.version += 1
            row.operation = operation_id
            row.request_digest = digest
            row.updated_at = timezone.now()
            row.save()
            return username_snapshot(owner)
    except IntegrityError as exc:
        # Solo una colisión de nombre tiene esta interpretación; ya se hizo rollback.
        if (
            getattr(exc.__cause__, "diag", None)
            and exc.__cause__.diag.constraint_name
            == "profiles_profileusername_username_key"
        ):
            raise UsernameUnavailable() from exc
        raise


def candidate(row):
    profile = getattr(row.owner, "profile", None)
    return {
        "username": row.username,
        "display_name": profile.display_name if profile else "",
        "profession": profile.profession if profile else "",
    }


def search_profiles(actor, mode, criterion, page=1):
    require_actor(actor)
    if type(page) is not int or page < 1 or page > 2147483647:
        raise ValidationError({"page": "Elige una página positiva válida."})
    if not isinstance(criterion, str):
        raise ValidationError({"criterion": "Introduce un texto."})
    rows = ProfileUsername.objects.filter(current=True, owner__is_active=True)
    if mode == "username":
        criterion = canonical_username(criterion.removeprefix("@"))
        rows = rows.filter(username=criterion)
    elif mode == "username_partial":
        rows = rows.filter(username__contains=username_fragment(criterion))
    elif mode == "name":
        if len(criterion) > 80 or not normalize_name(criterion):
            raise ValidationError(
                {"criterion": "Introduce un nombre de hasta 80 caracteres."}
            )
        rows = rows.filter(
            owner__profile__search_name__contains=normalize_name(criterion)
        )
    else:
        raise ValidationError({"mode": "Elige usuario o nombre para mostrar."})
    count = rows.count()
    start = (page - 1) * 20
    results = rows.select_related("owner__profile").order_by("username")[
        start : start + 20
    ]
    return {
        "count": count,
        "page": page,
        "previous_page": page - 1 if page > 1 else None,
        "next_page": page + 1 if start + 20 < count else None,
        "results": [candidate(row) for row in results],
    }


@transaction.atomic
def read_visible_profile(actor, username):
    require_actor(actor)
    try:
        username = canonical_username(username)
    except ValidationError:
        raise NotFound() from None
    row = ProfileUsername.objects.filter(
        username=username, current=True, owner__is_active=True
    ).first()
    if row is None:
        raise NotFound()
    # Revalidar tras el bloqueo impide seguir nombres anteriores.
    owner = lock_owner(row.owner)
    if (
        not owner.is_active
        or not ProfileUsername.objects.filter(pk=row.pk, current=True).exists()
    ):
        raise NotFound()
    row.owner = owner
    return {**candidate(row), **visible_health_projection(owner)}


def sharing_identity(username):
    """Resolución limitada; el llamador coordina bloqueos y autorización."""
    try:
        username = canonical_username(username.removeprefix("@"))
    except (ValidationError, AttributeError):
        raise NotFound() from None
    row = (
        ProfileUsername.objects.select_related("owner__profile")
        .filter(username=username, current=True, owner__is_active=True)
        .first()
    )
    if row is None:
        raise NotFound()
    return row.owner, candidate(row)


def sharing_reference(owner):
    row = (
        ProfileUsername.objects.select_related("owner__profile")
        .filter(owner=owner, current=True)
        .first()
    )
    if row is None:
        raise NotFound()
    return candidate(row)
