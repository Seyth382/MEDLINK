"""Entrega del original para llamadores que ya comprobaron autorización."""

import re

from django.http import FileResponse

from .errors import DocumentError
from .storage import identity, private_storage


def open_original(document):
    file = None
    try:
        file = private_storage().open(document.storage_key, "rb")
        if identity(file) != (document.size, document.digest):
            raise OSError("integrity")
        return file
    except (OSError, ValueError) as exc:
        if file is not None:
            file.close()
        raise DocumentError(
            "original_unavailable",
            "El original no está disponible temporalmente. Vuelve a intentar.",
        ) from exc


def original_response(document, file):
    try:
        name = re.sub(r"[\x00-\x1f\x7f/\\]", "_", document.original_name).strip(". ")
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
    except Exception:
        file.close()
        raise
