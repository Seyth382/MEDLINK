"""Datos exclusivamente ficticios reutilizados por pruebas y ensayo aislado."""

import copy
import hashlib
import uuid
from io import BytesIO

from django.core.files.base import ContentFile
from django.utils import timezone
from reportlab.pdfgen.canvas import Canvas

from apps.documents.models import Document
from apps.documents.storage import private_storage
from apps.processing.models import Attempt, Draft, ProcessingState
from apps.processing.review import initial_review
from apps.processing.services import review_command
from apps.processing.tests.test_processing import proposal


def make_document(owner, category="otro", title="Laboratorio ficticio", doc_id=None):
    buffer = BytesIO()
    canvas = Canvas(buffer)
    canvas.drawString(40, 750, f"Laboratorio ficticio {uuid.uuid4()}")
    canvas.drawString(40, 725, "Analito ficticio: -0,80. Solo datos de prueba.")
    canvas.save()
    raw = buffer.getvalue()
    key = private_storage().save(f"{uuid.uuid4()}/original.pdf", ContentFile(raw))
    document = Document.objects.create(
        **({"id": doc_id} if doc_id else {}),
        owner=owner,
        digest=hashlib.sha256(raw).hexdigest(),
        state="saved",
        title=title,
        category=category,
        format="PDF",
        original_name="ficticio.pdf",
        size=len(raw),
        storage_key=key,
        uploaded_at=timezone.now(),
        document_date="2001-01-01",
    )
    return document


def make_draft(document, mode="extracted", value="2026-10-01"):
    source = proposal("date_conflict" if mode == "unresolved" else "readable")
    if mode == "extracted":
        source["emission_date"].update(state="present", text=value, normalized=value)
    data = initial_review(source)
    data["emission_date"] = {
        "mode": mode,
        "value": value if mode in {"extracted", "corrected"} else None,
        "page": 1 if mode == "corrected" else None,
        "location": "Encabezado ficticio" if mode == "corrected" else "",
    }
    data["rows"][0]["result"] = "Corrección ficticia"
    excluded = copy.deepcopy(data["rows"][0])
    excluded.update(id=str(uuid.uuid4()), source_id=None, included=False)
    data["rows"].append(excluded)
    attempt = Attempt.objects.create(
        document=document,
        operation_id=uuid.uuid4(),
        expires_at=timezone.now(),
        state="completed",
        proposal=source,
        source_digest=document.digest,
        artifact_prefix=f"{document.pk}/{uuid.uuid4()}/",
    )
    draft = Draft.objects.create(attempt=attempt, data=data)
    ProcessingState.objects.create(document=document, current_draft=draft)
    return draft


def confirm_draft(document, draft):
    review_command(
        document.owner,
        document.pk,
        "confirm",
        {
            "version": 0,
            "draft_id": draft.pk,
            "draft_version": 0,
            "attempt_id": draft.attempt_id,
            "operation_id": uuid.uuid4(),
            "data": copy.deepcopy(draft.data),
        },
    )


def make_confirmed(owner, mode="extracted", value="2026-10-01", **metadata):
    document = make_document(owner, **metadata)
    draft = make_draft(document, mode, value)
    confirm_draft(document, draft)
    return document
