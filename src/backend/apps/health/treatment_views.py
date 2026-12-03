import uuid

from django.core.paginator import Page, Paginator
from django.db.models import Count, Window
from django.http import Http404
from django.shortcuts import get_object_or_404
from django.utils.decorators import method_decorator
from django.views.decorators.csrf import csrf_protect
from rest_framework import serializers
from rest_framework.exceptions import NotFound
from rest_framework.response import Response

from apps.accounts.views import AccessView
from apps.profiles.serializers import (
    CandidateSerializer,
    StrictIntegerField,
    StrictTextField,
)
from apps.reports.history import own_accepted_reports

from . import treatments
from .calendar_access import check_calendar_account
from .models import TREATMENT_COLORS
from .serializers import StrictSerializer
from .views import HistoryPagination


class CreateCommand(StrictSerializer):
    name = StrictTextField(max_length=100)
    operation_id = serializers.UUIDField()
    color = serializers.ChoiceField(choices=TREATMENT_COLORS, default="neutral")

    def to_internal_value(self, data):
        if (
            isinstance(data, dict)
            and "operation_id" in data
            and not isinstance(data["operation_id"], str)
        ):
            raise serializers.ValidationError({"operation_id": ["Introduce un UUID."]})
        return super().to_internal_value(data)


class RenameCommand(StrictSerializer):
    name = StrictTextField(max_length=100)
    version = StrictIntegerField(min_value=1, max_value=2147483647)


class ColorCommand(StrictSerializer):
    color = serializers.ChoiceField(choices=TREATMENT_COLORS)
    version = StrictIntegerField(min_value=1, max_value=2147483647)


class MembershipCommand(StrictSerializer):
    included = serializers.BooleanField()
    version = StrictIntegerField(min_value=1, max_value=2147483647)

    def to_internal_value(self, data):
        if (
            isinstance(data, dict)
            and "included" in data
            and type(data["included"]) is not bool
        ):
            raise serializers.ValidationError(
                {"included": ["Indica verdadero o falso."]}
            )
        return super().to_internal_value(data)


class TreatmentReferenceSerializer(serializers.Serializer):
    id = serializers.UUIDField()
    name = serializers.CharField()


class TreatmentSerializer(TreatmentReferenceSerializer):
    version = serializers.IntegerField()
    color = serializers.ChoiceField(choices=TREATMENT_COLORS)


class TreatmentListSerializer(TreatmentSerializer):
    document_count = serializers.IntegerField()


class MembershipSerializer(TreatmentSerializer):
    included = serializers.BooleanField()


class DocumentSummarySerializer(serializers.Serializer):
    id = serializers.UUIDField()
    title = serializers.CharField()
    category = serializers.CharField()
    document_date = serializers.DateField(allow_null=True)
    confirmed = serializers.BooleanField()
    draft_state = serializers.CharField(allow_null=True)
    attempt_state = serializers.CharField(allow_null=True)
    attempt_content = serializers.CharField(allow_null=True)
    accepted_report_count = serializers.IntegerField()


class AcceptedSummarySerializer(serializers.Serializer):
    id = serializers.UUIDField()
    title = serializers.CharField()
    author_reference = CandidateSerializer()
    report_date = serializers.DateField(allow_null=True)


def paginated(request, query, serializer):
    pagination = HistoryPagination()
    number = pagination.get_page_number(request, None)
    if number > 2**53 - 1:
        raise NotFound(code="invalid_page")
    size = pagination.page_size
    offset = (number - 1) * size
    # La ventana cuenta sobre las mismas filas y la misma instantánea que LIMIT.
    rows = list(
        query.annotate(collection_count=Window(Count("*")))[offset : offset + size]
    )
    if number > 1 and not rows:
        raise NotFound(code="invalid_page")
    count = 0
    if rows:
        first = rows[0]
        count = (
            first["collection_count"]
            if isinstance(first, dict)
            else first.collection_count
        )
    pagination.request = request
    pagination.page = Page(rows, number, Paginator(range(count), size))
    return pagination.get_paginated_response(serializer(rows, many=True).data)


def document_page(request, query):
    return paginated(
        request,
        treatments.document_summaries(query, request.user),
        DocumentSummarySerializer,
    )


@method_decorator(csrf_protect, name="dispatch")
class TreatmentView(AccessView):
    def initial(self, request, *args, **kwargs):
        super().initial(request, *args, **kwargs)
        try:
            self.kwargs.update({key: uuid.UUID(value) for key, value in kwargs.items()})
        except ValueError:
            raise NotFound() from None

    def values(self, serializer):
        command = serializer(data=self.request.data)
        command.is_valid(raise_exception=True)
        return command.validated_data

    def handle_exception(self, exc):
        if isinstance(exc, (NotFound, Http404)):
            invalid_page = (
                isinstance(exc, NotFound) and exc.get_codes() == "invalid_page"
            )
            return Response(
                {
                    "code": "invalid_page" if invalid_page else "not_found",
                    "message": "Esta página no existe."
                    if invalid_page
                    else "El recurso no está disponible.",
                },
                status=404,
            )
        if isinstance(exc, treatments.TreatmentConflict):
            return Response(
                {
                    "code": "version_conflict",
                    "message": ("El tratamiento cambió. Consulta el estado guardado."),
                },
                status=409,
            )
        return super().handle_exception(exc)


class TreatmentListView(TreatmentView):
    def get(self, request):
        check_calendar_account(request)
        response = paginated(
            request, treatments.treatment_list(request.user), TreatmentListSerializer
        )
        response.data["unassigned_count"] = treatments.unassigned_documents(
            request.user
        ).count()
        return response

    def post(self, request):
        treatment, created = treatments.create_treatment(
            request.user, **self.values(CreateCommand)
        )
        return Response(
            TreatmentSerializer(treatment).data, status=201 if created else 200
        )


class CreationView(TreatmentView):
    def get(self, request, operation_id):
        treatment = get_object_or_404(
            treatments.own_treatments(request.user), creation_id=operation_id
        )
        return Response(TreatmentSerializer(treatment).data)


class TreatmentDetailView(TreatmentView):
    def get(self, request, treatment_id):
        groups = treatments.own_treatments(request.user)
        documents = treatments.treatment_documents(request.user, treatment_id)
        for _ in range(3):
            treatment = get_object_or_404(groups, pk=treatment_id)
            try:
                response = document_page(request, documents)
            except NotFound:
                if groups.filter(pk=treatment_id, version=treatment.version).exists():
                    raise
                continue
            # La versión crece si cambió nombre o pertenencia antes de leer la
            # página. La comprobación final vincula esa página con su versión.
            if groups.filter(pk=treatment_id, version=treatment.version).exists():
                response.data["treatment"] = TreatmentSerializer(treatment).data
                return response
        return Response(
            {
                "code": "unavailable",
                "message": "El tratamiento está cambiando. Consulta de nuevo.",
            },
            status=503,
        )

    def post(self, request, treatment_id):
        treatment = treatments.rename_treatment(
            request.user, treatment_id, **self.values(RenameCommand)
        )
        return Response(TreatmentSerializer(treatment).data)


class CandidatesView(TreatmentView):
    def get(self, request, treatment_id):
        get_object_or_404(treatments.own_treatments(request.user), pk=treatment_id)
        return document_page(
            request,
            treatments.treatment_documents(request.user, treatment_id, candidates=True),
        )


class ColorView(TreatmentView):
    http_method_names = ["post", "options"]

    def post(self, request, treatment_id):
        treatment = treatments.recolor_treatment(
            request.user, treatment_id, **self.values(ColorCommand)
        )
        return Response(TreatmentSerializer(treatment).data)


class MembershipView(TreatmentView):
    def get(self, request, treatment_id, document_id):
        treatment = treatments.get_membership(request.user, treatment_id, document_id)
        return Response(MembershipSerializer(treatment).data)

    def post(self, request, treatment_id, document_id):
        treatment = treatments.set_membership(
            request.user, treatment_id, document_id, **self.values(MembershipCommand)
        )
        return Response(MembershipSerializer(treatment).data)


class UnassignedView(TreatmentView):
    def get(self, request):
        return document_page(request, treatments.unassigned_documents(request.user))


class AcceptedReportsView(TreatmentView):
    def get(self, request, document_id):
        document = get_object_or_404(
            treatments.saved_documents(request.user), pk=document_id
        )
        reports = own_accepted_reports(request.user).filter(document_id=document.pk)
        return paginated(
            request,
            reports.order_by("-decided_at", "-id").values(
                "id", "title", "author_reference", "report_date"
            ),
            AcceptedSummarySerializer,
        )
