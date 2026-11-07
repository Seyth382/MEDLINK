import re
import uuid

from django.core.exceptions import RequestDataTooBig, TooManyFilesSent
from django.http import FileResponse, Http404
from django.shortcuts import get_object_or_404
from django.utils.decorators import method_decorator
from django.views.decorators.csrf import csrf_protect
from rest_framework import exceptions
from rest_framework.pagination import PageNumberPagination
from rest_framework.parsers import MultiPartParser
from rest_framework.response import Response

from apps.accounts.views import AccessView

from .errors import DocumentError, unavailable
from .models import Document
from .serializers import DocumentSerializer, UploadSerializer
from .services import save_document
from .storage import identity, private_storage


@method_decorator(csrf_protect, name="dispatch")
class DocumentView(AccessView):
    parser_classes = [MultiPartParser]

    def handle_exception(self, exc):
        if isinstance(exc, (OSError, RequestDataTooBig, TooManyFilesSent)):
            exc = unavailable()
        if isinstance(exc, DocumentError):
            return Response(
                {"code": exc.default_code, "message": str(exc.detail)},
                status=exc.status_code,
            )
        if isinstance(exc, (exceptions.NotFound, Http404)):
            return Response(
                {"code": "not_found", "message": "Documento no disponible."}, status=404
            )
        return super().handle_exception(exc)

    def own_documents(self):
        return Document.objects.filter(owner=self.request.user, state="saved")

    def own_document(self, document_id):
        try:
            value = uuid.UUID(document_id)
        except ValueError:
            raise exceptions.NotFound() from None
        return get_object_or_404(self.own_documents(), pk=value)


class DocumentPagination(PageNumberPagination):
    page_size = 20


class DocumentListView(DocumentView):
    def get(self, request):
        pagination = DocumentPagination()
        page = pagination.paginate_queryset(
            self.own_documents().order_by("-uploaded_at", "-id"), request
        )
        return pagination.get_paginated_response(
            DocumentSerializer(page, many=True).data
        )

    def post(self, request):
        data = request.data
        error = getattr(request._request, "document_upload_error", None)
        if error == "storage":
            raise unavailable()
        if error == "size":
            raise DocumentError("file_too_large", "El archivo supera los 10 MiB.", 413)
        if error:
            raise exceptions.ValidationError(
                {"file": ["Envía un solo archivo por carga."]}
            )
        serializer = UploadSerializer(data=data)
        serializer.is_valid(raise_exception=True)
        values = serializer.validated_data.copy()
        upload = values.pop("file")
        try:
            document, created = save_document(request.user, upload, values)
        finally:
            upload.close()
        return Response(
            {"document": DocumentSerializer(document).data, "reused": not created},
            status=201 if created else 200,
        )


class DocumentDetailView(DocumentView):
    def get(self, request, document_id):
        return Response(DocumentSerializer(self.own_document(document_id)).data)


class DocumentDownloadView(DocumentView):
    def get(self, request, document_id):
        document = self.own_document(document_id)
        file = None
        try:
            file = private_storage().open(document.storage_key, "rb")
            # Detectar archivos vacíos/truncados antes de emitir cabeceras de éxito.
            if identity(file) != (document.size, document.digest):
                raise OSError("integrity")
            name = re.sub(r"[\x00-\x1f\x7f/\\]", "_", document.original_name).strip(
                ". "
            )
            response = FileResponse(
                file,
                as_attachment=True,
                filename=name or f"documento.{document.format.lower()}",
                content_type={
                    "PDF": "application/pdf",
                    "JPEG": "image/jpeg",
                    "PNG": "image/png",
                }[document.format],
            )
            response["Content-Length"] = str(document.size)
            response["X-Content-Type-Options"] = "nosniff"
            return response
        except (OSError, ValueError) as exc:
            if file is not None:
                file.close()
            raise DocumentError(
                "original_unavailable",
                "El original no está disponible temporalmente. Vuelve a intentar.",
            ) from exc
