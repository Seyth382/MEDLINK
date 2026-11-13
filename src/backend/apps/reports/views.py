import uuid

from django.http import Http404
from django.shortcuts import get_object_or_404
from rest_framework.exceptions import NotFound
from rest_framework.response import Response

from apps.health.views import HistoryPagination
from apps.sharing.serializers import VersionCommand
from apps.sharing.views import SharingView

from . import services
from .serializers import (
    ContentCommand,
    CreateCommand,
    OperationSerializer,
    ReportDetailSerializer,
    ReportSummarySerializer,
)


class ReportsView(SharingView):
    def handle_exception(self, exc):
        if isinstance(exc, (NotFound, Http404)):
            invalid_page = (
                isinstance(exc, NotFound) and exc.get_codes() == "invalid_page"
            )
            return Response(
                {
                    "code": "invalid_page" if invalid_page else "not_found",
                    "message": "Esta página de informes no existe."
                    if invalid_page
                    else "Informe no disponible.",
                },
                status=404,
            )
        if isinstance(exc, services.ReportConflict):
            return Response(
                {"code": exc.default_code, "message": str(exc.detail)}, status=409
            )
        return super().handle_exception(exc)


class ListView(ReportsView):
    received = False

    def get(self, request):
        query = (
            services.received_reports(request.user)
            if self.received
            else services.own_reports(request.user)
        )
        if "document" in request.query_params:
            try:
                document_id = uuid.UUID(request.query_params["document"])
            except ValueError:
                raise NotFound() from None
            # El filtro no concede acceso y conserva privacidad de conteos.
            query = query.filter(document_id=document_id)
        pagination = HistoryPagination()
        try:
            page = pagination.paginate_queryset(
                query.order_by("-updated_at", "-id").defer("content"), request
            )
        except NotFound:
            raise NotFound(code="invalid_page") from None
        return pagination.get_paginated_response(
            ReportSummarySerializer(
                [services.summary(report) for report in page], many=True
            ).data
        )

    def post(self, request):
        if self.received:
            return Response(status=405)
        return Response(
            OperationSerializer(
                services.create(request.user, self.values(CreateCommand))
            ).data
        )


class ReceivedListView(ListView):
    received = True


class DetailView(ReportsView):
    received = False

    def get(self, request, report_id):
        query = (
            services.received_reports(request.user)
            if self.received
            else services.own_reports(request.user)
        )
        return Response(
            ReportDetailSerializer(
                services.detail(get_object_or_404(query, pk=report_id))
            ).data
        )


class ReceivedDetailView(DetailView):
    received = True


class CommandView(ReportsView):
    action = "save"

    def post(self, request, report_id):
        serializer = (
            ContentCommand if self.action in ["save", "submit"] else VersionCommand
        )
        return Response(
            OperationSerializer(
                services.change(
                    request.user, report_id, self.action, self.values(serializer)
                )
            ).data
        )


class OperationView(ReportsView):
    def get(self, request, operation_id):
        return Response(
            OperationSerializer(services.recover(request.user, operation_id)).data
        )
