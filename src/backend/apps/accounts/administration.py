from django.contrib.auth import HASH_SESSION_KEY
from django.contrib.auth.models import Group
from django.db import transaction
from django.db.models import BigIntegerField, OuterRef, Subquery
from django.db.models.functions import Coalesce
from django.utils.crypto import constant_time_compare
from rest_framework.exceptions import APIException, NotAuthenticated

from .models import AdministrativeEvent, User
from .roles import (
    ADMINISTRATOR_GROUP,
    SUPPORT_GROUP,
    can_administer,
    is_technically_privileged,
    with_staff_roles,
    with_technical_privileges,
)
from .services import lock_accounts

Action = AdministrativeEvent.Action
Reason = AdministrativeEvent.Reason
Origin = AdministrativeEvent.Origin
ACCOUNT_REASONS = {
    Action.SUSPEND: (Reason.SECURITY_REVIEW, Reason.OWNER_REQUEST),
    Action.REACTIVATE: (Reason.INCIDENT_RESOLVED, Reason.OWNER_REQUEST),
    Action.GRANT_SUPPORT: (Reason.STAFF_CHANGE,),
    Action.REVOKE_SUPPORT: (Reason.STAFF_CHANGE,),
}
MAX_ACCOUNT_ID = (1 << 63) - 1


class AdministrationRequired(APIException):
    status_code = 403
    default_code = "administration_required"
    default_detail = "Tu cuenta no tiene acceso a Administración."


class AdministrationConflict(APIException):
    status_code = 409


class StaleAccount(AdministrationConflict):
    default_code = "account_revision_changed"
    default_detail = "La cuenta cambió. Revisa su estado antes de confirmar nuevamente."


class UnavailableAction(AdministrationConflict):
    default_code = "action_unavailable"
    default_detail = "La acción ya no está disponible para esta cuenta."


class ReusedConfirmation(AdministrationConflict):
    default_code = "confirmation_conflict"
    default_detail = "La confirmación ya corresponde a otra solicitud."


class OperationalChangeError(Exception):
    pass


def account_details():
    last_event = (
        AdministrativeEvent.objects.filter(target_id=OuterRef("pk"))
        .order_by("-pk")
        .values("pk")[:1]
    )

    return with_technical_privileges(with_staff_roles()).annotate(
        administration_revision=Coalesce(
            Subquery(last_event), 0, output_field=BigIntegerField()
        ),
    )


def available_actions(account: User):
    if account.in_administration or is_technically_privileged(account):
        return ()

    actions = []
    if account.is_active:
        actions.append(Action.SUSPEND)
    elif account.suspended_by_administration:
        actions.append(Action.REACTIVATE)

    if account.in_support:
        actions.append(Action.REVOKE_SUPPORT)
    elif account.is_active:
        actions.append(Action.GRANT_SUPPORT)

    return actions


def own_event(actor: User, request_id):
    return AdministrativeEvent.objects.filter(
        origin=Origin.ACCOUNT,
        actor_identifier=str(actor.pk),
        request_id=request_id,
    ).first()


@transaction.atomic
def change_account(request, target_id: int, *, action, reason, revision, request_id):
    accounts = lock_accounts(request.user.pk, target_id)
    actor = accounts[request.user.pk]
    if not actor.is_active or not constant_time_compare(
        request.session.get(HASH_SESSION_KEY, ""), actor.get_session_auth_hash()
    ):
        raise NotAuthenticated
    if not can_administer(actor):
        raise AdministrationRequired

    previous = own_event(actor, request_id)
    if previous is not None:
        original = (
            previous.target_id,
            previous.action,
            previous.reason,
            previous.expected_revision,
        )
        if original != (target_id, action, reason, revision):
            raise ReusedConfirmation
        return previous, True

    target = account_details().get(pk=target_id)
    if target.administration_revision != revision:
        raise StaleAccount
    if action not in available_actions(target):
        raise UnavailableAction

    if action == Action.SUSPEND:
        target.is_active = False
        target.suspended_by_administration = True
        target.session_generation += 1
        target.save(
            update_fields=[
                "is_active",
                "suspended_by_administration",
                "session_generation",
            ]
        )
    elif action == Action.REACTIVATE:
        target.is_active = True
        target.suspended_by_administration = False
        target.save(update_fields=["is_active", "suspended_by_administration"])
    else:
        support = Group.objects.get(name=SUPPORT_GROUP)
        if action == Action.GRANT_SUPPORT:
            target.groups.add(support)
        else:
            target.groups.remove(support)

    event = AdministrativeEvent.objects.create(
        origin=Origin.ACCOUNT,
        actor_identifier=str(actor.pk),
        target_id=target_id,
        action=action,
        reason=reason,
        request_id=request_id,
        expected_revision=revision,
    )
    return event, False


@transaction.atomic
def change_administrator(*, target_id, action, operator, reference):
    group = Group.objects.select_for_update().get(name=ADMINISTRATOR_GROUP)
    if not User.objects.select_for_update().filter(pk=target_id).exists():
        raise OperationalChangeError("No se encontró la cuenta autorizada.")
    if AdministrativeEvent.objects.filter(authorization_reference=reference).exists():
        raise OperationalChangeError("La referencia operativa ya se utilizó.")

    target = with_technical_privileges(with_staff_roles()).get(pk=target_id)
    if action == Action.GRANT_ADMIN:
        if (
            not target.is_active
            or not target.has_usable_password()
            or target.in_administration
            or target.in_support
            or is_technically_privileged(target)
        ):
            raise OperationalChangeError("La cuenta no es elegible para Administrador.")
        target.groups.add(group)
    else:
        if not target.in_administration:
            raise OperationalChangeError("La cuenta no tiene el rol Administrador.")
        alternatives = with_technical_privileges(
            User.objects.filter(
                groups=group, is_active=True, is_staff=False, is_superuser=False
            ).exclude(pk=target_id)
        ).filter(has_technical_group=False, has_direct_permission=False)
        if not any(
            account.has_usable_password() for account in alternatives.iterator()
        ):
            raise OperationalChangeError(
                "Habilita antes otro Administrador utilizable."
            )
        target.groups.remove(group)

    return AdministrativeEvent.objects.create(
        origin=Origin.OPERATOR,
        actor_identifier=operator,
        target_id=target_id,
        action=action,
        reason=Reason.OPERATIONAL_AUTHORIZATION,
        authorization_reference=reference,
    )
