from django.http import Http404
from django.utils.decorators import method_decorator
from django.views.decorators.csrf import csrf_protect
from rest_framework import exceptions
from rest_framework.response import Response

from apps.accounts.views import AccessView

from .errors import ProcessingError
from .serializers import CommandSerializer, SaveSerializer, StartSerializer
from .services import own_document, review_command, snapshot, start


@method_decorator(csrf_protect, name="dispatch")
class ProcessingView(AccessView):
    def handle_exception(self, exc):
        if isinstance(exc, (Http404, exceptions.NotFound)):
            return Response(
                {"code": "not_found", "message": "Documento no disponible."}, status=404
            )
        if isinstance(exc, ProcessingError):
            return Response(
                {"code": exc.default_code, "message": str(exc.detail)},
                status=exc.status_code,
            )
        return super().handle_exception(exc)

    def get(self, request, document_id):
        return Response(
            snapshot(request.user, document_id, request.query_params.get("draft_id"))
        )


class ProcessingCommandView(ProcessingView):
    def post(self, request, document_id, command):
        own_document(request.user, document_id)
        if command not in {"start", "save", "discard", "confirm"}:
            raise Http404()
        serializer_class = (
            StartSerializer
            if command == "start"
            else CommandSerializer
            if command == "discard"
            else SaveSerializer
        )
        serializer = serializer_class(data=request.data)
        serializer.is_valid(raise_exception=True)
        if command == "start":
            start(request.user, document_id, serializer.validated_data)
        else:
            review_command(
                request.user, document_id, command, serializer.validated_data
            )
        return Response(snapshot(request.user, document_id))
