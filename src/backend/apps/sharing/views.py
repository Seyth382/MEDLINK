import uuid

from django.db import transaction
from django.http import Http404
from django.shortcuts import get_object_or_404
from django.utils.decorators import method_decorator
from django.views.decorators.csrf import csrf_protect
from rest_framework.exceptions import NotFound
from rest_framework.pagination import PageNumberPagination
from rest_framework.response import Response

from apps.accounts.views import AccessView
from apps.documents.delivery import open_original, original_response
from apps.documents.errors import DocumentError
from apps.documents.models import Document

from . import services
from .models import DocumentAccess
from .serializers import (
    AccessSerializer,
    GrantCommand,
    OperationSerializer,
    ReceivedSerializer,
    SelectionCommand,
    SelectionSerializer,
    VersionCommand,
)


@method_decorator(csrf_protect, name="dispatch")
class SharingView(AccessView):
    def initial(self, request, *args, **kwargs):
        super().initial(request, *args, **kwargs)
        try:
            for value in kwargs.values():
                uuid.UUID(value)
        except (ValueError, TypeError, AttributeError):
            raise NotFound() from None

    def handle_exception(self, exc):
        if isinstance(exc, (NotFound, Http404)):
            return Response(
                {"code": "not_found", "message": "Documento no disponible."}, status=404
            )
        if isinstance(exc, (DocumentError, services.SharingConflict)):
            return Response(
                {"code": exc.default_code, "message": str(exc.detail)},
                status=exc.status_code,
            )
        return super().handle_exception(exc)

    def values(self, serializer):
        result = serializer(data=self.request.data)
        result.is_valid(raise_exception=True)
        return result.validated_data


class SharingPagination(PageNumberPagination):
    page_size = 20


def paginated(request, query, serializer):
    pagination = SharingPagination()
    page = pagination.paginate_queryset(query, request)
    return pagination.get_paginated_response(serializer(page, many=True).data)


class SelectionView(SharingView):
    def post(self, request, document_id):
        values = self.values(SelectionCommand)
        result = services.select_recipient(
            request.user, document_id, values["username"]
        )
        return Response(SelectionSerializer(result).data)


class AccessListView(SharingView):
    def get(self, request, document_id):
        document = services.own_document(request.user, document_id)
        return paginated(
            request,
            DocumentAccess.objects.filter(document=document).order_by(
                "-updated_at", "-id"
            ),
            AccessSerializer,
        )


class GrantView(SharingView):
    def post(self, request, document_id):
        result = services.grant(request.user, document_id, self.values(GrantCommand))
        return Response(OperationSerializer(result).data)


class RevokeView(SharingView):
    def post(self, request, access_id):
        result = services.revoke(request.user, access_id, self.values(VersionCommand))
        return Response(OperationSerializer(result).data)


class OperationView(SharingView):
    def get(self, request, operation_id):
        return Response(
            OperationSerializer(
                services.recover_operation(request.user, operation_id)
            ).data
        )


class ReceivedListView(SharingView):
    def get(self, request):
        return paginated(
            request,
            services.effective_accesses(request.user).order_by("-granted_at", "-id"),
            ReceivedSerializer,
        )


class ReceivedDetailView(SharingView):
    def get(self, request, access_id):
        access = get_object_or_404(
            services.effective_accesses(request.user), pk=access_id
        )
        return Response(ReceivedSerializer(access).data)


class ReceivedDownloadView(SharingView):
    def get(self, request, access_id):
        access = get_object_or_404(
            services.effective_accesses(request.user), pk=access_id
        )
        document = access.document
        file = open_original(document)  # E/S sin bloqueos ni transacción.
        try:
            with transaction.atomic():
                services.lock_accounts(document.owner_id, request.user.pk)
                current_document = get_object_or_404(
                    Document.objects.select_for_update(), pk=document.pk, state="saved"
                )
                current = get_object_or_404(
                    DocumentAccess.objects.select_for_update(), pk=access_id
                )
                if (
                    current.state != "granted"
                    or current.version != access.version
                    or current.recipient_id != request.user.pk
                    or (
                        current_document.storage_key,
                        current_document.size,
                        current_document.digest,
                    )
                    != (document.storage_key, document.size, document.digest)
                ):
                    raise NotFound()
            return original_response(document, file)
        except Exception:
            file.close()
            raise


class ContributionGrantView(SharingView):
    def post(self, request, access_id):
        return Response(
            OperationSerializer(
                services.change_contribution(
                    request.user, access_id, self.values(GrantCommand), enable=True
                )
            ).data
        )


class ContributionRevokeView(SharingView):
    def post(self, request, access_id):
        return Response(
            OperationSerializer(
                services.change_contribution(
                    request.user, access_id, self.values(VersionCommand), enable=False
                )
            ).data
        )
