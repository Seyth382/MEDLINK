import re

from django.core.paginator import EmptyPage, Paginator
from django.db.models import Q
from django.utils.decorators import method_decorator
from django.views.decorators.csrf import csrf_protect
from rest_framework import serializers
from rest_framework.exceptions import NotFound, ValidationError
from rest_framework.response import Response

from .administration import (
    ACCOUNT_REASONS,
    MAX_ACCOUNT_ID,
    AdministrationConflict,
    AdministrationRequired,
    account_details,
    available_actions,
    change_account,
    own_event,
)
from .expected_account import check_expected_account
from .models import AdministrativeEvent
from .roles import can_administer, with_staff_roles
from .views import AccessView


class StrictInput(serializers.Serializer):
    def to_internal_value(self, data):
        if not isinstance(data, dict):
            raise ValidationError(
                {"request": ["Indica un objeto con los campos requeridos."]}
            )
        unknown = set(data) - set(self.fields)
        if unknown:
            raise ValidationError(
                {"request": ["La solicitud contiene campos desconocidos."]}
            )
        if hasattr(data, "getlist") and any(
            len(data.getlist(key)) != 1 for key in data
        ):
            raise ValidationError({"request": ["Indica cada parámetro una sola vez."]})
        return super().to_internal_value(data)


class PageInput(StrictInput):
    page = serializers.IntegerField(default=1, min_value=1, max_value=2_147_483_647)


class SearchInput(PageInput):
    query = serializers.CharField(max_length=254)

    def validate_query(self, value):
        if not isinstance(self.initial_data["query"], str) or any(
            ord(character) < 32 or ord(character) == 127 for character in value
        ):
            raise ValidationError("Indica un correo o identificador válido.")
        return value


class AuditInput(PageInput):
    request_id = serializers.UUIDField(required=False)

    def validate(self, attrs):
        if "request_id" in attrs and "page" in self.initial_data:
            raise ValidationError(
                {"page": ["La búsqueda de una confirmación no usa páginas."]}
            )
        return attrs


class ActionInput(StrictInput):
    action = serializers.ChoiceField(choices=tuple(ACCOUNT_REASONS))
    reason = serializers.ChoiceField(
        choices=tuple(
            dict.fromkeys(
                reason for reasons in ACCOUNT_REASONS.values() for reason in reasons
            )
        )
    )
    revision = serializers.RegexField(r"\A(?:0|[1-9][0-9]{0,18})\Z", max_length=19)
    request_id = serializers.UUIDField()

    def validate_revision(self, value):
        if (
            not isinstance(self.initial_data["revision"], str)
            or int(value) > MAX_ACCOUNT_ID
        ):
            raise ValidationError("Indica una revisión de cuenta válida.")
        return int(value)

    def validate(self, attrs):
        if attrs["reason"] not in ACCOUNT_REASONS[attrs["action"]]:
            raise ValidationError(
                {"reason": ["Elige un motivo disponible para esta acción."]}
            )
        return attrs


def validated(serializer, data):
    values = serializer(data=data)
    values.is_valid(raise_exception=True)
    return values.validated_data


def positive_identifier(value):
    if re.fullmatch(r"[1-9][0-9]{0,18}", value) and int(value) <= MAX_ACCOUNT_ID:
        return int(value)
    raise NotFound


def account_row(account):
    if account.in_administration:
        role = "administrator"
    elif account.in_support:
        role = "support"
    else:
        role = "user"

    if account.is_active:
        status = "active"
    elif account.suspended_by_administration:
        status = "suspended"
    else:
        status = "inactive"

    return {
        "id": str(account.pk),
        "email": account.email,
        "role": role,
        "status": status,
    }


def event_row(event):
    return {
        "id": str(event.pk),
        "origin": event.origin,
        "actor": event.actor_identifier,
        "target": str(event.target_id),
        "action": event.action,
        "reason": event.reason,
        "occurred_at": event.occurred_at.isoformat(),
        "result": event.result,
    }


def page_response(queryset, number, serialize):
    try:
        page = Paginator(queryset, 25).page(number)
    except EmptyPage:
        raise NotFound from None
    return Response(
        {
            "page": page.number,
            "pages": page.paginator.num_pages,
            "items": [serialize(row) for row in page],
        }
    )


@method_decorator(csrf_protect, name="dispatch")
class AdministrationView(AccessView):
    def initial(self, request, *args, **kwargs):
        super().initial(request, *args, **kwargs)
        if not can_administer(request.user):
            raise AdministrationRequired
        check_expected_account(request, "X-Administration-Account", required=True)

    def handle_exception(self, exc):
        if isinstance(exc, (AdministrationRequired, AdministrationConflict)):
            return Response(
                {"code": exc.default_code, "message": str(exc.detail)},
                status=exc.status_code,
            )
        return super().handle_exception(exc)


class AccountsView(AdministrationView):
    def get(self, request):
        page = validated(PageInput, request.query_params)["page"]
        return page_response(with_staff_roles().order_by("pk"), page, account_row)


class AccountSearchView(AdministrationView):
    def post(self, request):
        if request.query_params:
            raise ValidationError(
                {"request": ["Envía la consulta en el cuerpo de la solicitud."]}
            )
        values = validated(SearchInput, request.data)
        query = values["query"]
        accounts = with_staff_roles().order_by("pk")
        if re.fullmatch(r"[0-9]+", query):
            try:
                account_id = positive_identifier(query)
            except NotFound:
                raise ValidationError(
                    {"query": ["Indica un identificador válido."]}
                ) from None
            accounts = accounts.filter(pk=account_id)
        else:
            accounts = accounts.filter(email__icontains=query)
        return page_response(accounts, values["page"], account_row)


class AccountView(AdministrationView):
    def get(self, request, account_id):
        if request.query_params:
            raise ValidationError({"request": ["La consulta no admite parámetros."]})
        account = account_details().filter(pk=positive_identifier(account_id)).first()
        if account is None:
            raise NotFound
        return Response(
            {
                **account_row(account),
                "revision": str(account.administration_revision),
                "actions": [
                    {
                        "code": action,
                        "reasons": [
                            {"code": reason, "label": reason.label}
                            for reason in ACCOUNT_REASONS[action]
                        ],
                    }
                    for action in available_actions(account)
                ],
            }
        )


class StaffView(AdministrationView):
    def get(self, request):
        page = validated(PageInput, request.query_params)["page"]
        accounts = with_staff_roles().filter(
            Q(in_support=True) | Q(in_administration=True)
        )
        return page_response(accounts.order_by("pk"), page, account_row)


class AccountActionView(AdministrationView):
    def post(self, request, account_id):
        if request.query_params:
            raise ValidationError(
                {"request": ["La operación no admite parámetros en la URL."]}
            )
        event, replayed = change_account(
            request,
            positive_identifier(account_id),
            **validated(ActionInput, request.data),
        )
        return Response({"event": event_row(event), "replayed": replayed})


class AuditView(AdministrationView):
    def get(self, request):
        values = validated(AuditInput, request.query_params)
        if "request_id" in values:
            event = own_event(request.user, values["request_id"])
            return Response({"event": event_row(event) if event is not None else None})

        return page_response(
            AdministrativeEvent.objects.order_by("-occurred_at", "-pk"),
            values["page"],
            event_row,
        )
