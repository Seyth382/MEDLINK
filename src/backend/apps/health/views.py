import re

from rest_framework import serializers
from rest_framework.exceptions import NotFound
from rest_framework.pagination import PageNumberPagination
from rest_framework.response import Response

from apps.accounts.views import AccessView

from .activity import ACTIVITY_KINDS, recent_activity
from .history import own_history
from .serializers import HistoryEntrySerializer


class HistoryPagination(PageNumberPagination):
    page_size = 20
    last_page_strings = ()

    def get_page_number(self, request, paginator):
        values = request.query_params.getlist(self.page_query_param)
        value = values[0] if values else "1"
        if len(values) > 1 or not re.fullmatch(r"[0-9]+", value):
            raise NotFound(code="invalid_page")
        try:
            number = int(value)
        except ValueError:
            raise NotFound(code="invalid_page") from None
        if number < 1:
            raise NotFound(code="invalid_page")
        return number


class HistoryListView(AccessView):
    http_method_names = ["get", "head", "options"]

    def handle_exception(self, exc):
        if isinstance(exc, NotFound):
            return Response(
                {
                    "code": "invalid_page",
                    "message": "Esta página del historial no existe.",
                },
                status=404,
            )
        return super().handle_exception(exc)

    def get(self, request):
        pagination = HistoryPagination()
        page = pagination.paginate_queryset(own_history(request.user), request)
        return pagination.get_paginated_response(
            HistoryEntrySerializer(page, many=True).data
        )


class ActivitySummarySerializer(serializers.Serializer):
    kind = serializers.ChoiceField(choices=ACTIVITY_KINDS)
    id = serializers.UUIDField(source="resource_id")
    title = serializers.CharField()
    occurred_at = serializers.DateTimeField()


class ActivitySummaryView(AccessView):
    http_method_names = ["get", "head", "options"]

    def get(self, request):
        items = recent_activity(request.user)
        return Response({"results": ActivitySummarySerializer(items, many=True).data})
