from django.contrib.postgres.expressions import ArraySubquery
from django.db.models import OuterRef
from django.db.models.functions import JSONObject

from .treatments import document_summaries, eligible_links, saved_documents

EXAM_ORDER = ("-uploaded_at", "-id")


def own_exam_documents(owner):
    return saved_documents(owner).filter(category="examen")


def recent_exams(owner):
    return (
        own_exam_documents(owner)
        .order_by(*EXAM_ORDER)
        .values("id", "title", "uploaded_at")[:3]
    )


def own_exams(owner):
    links = (
        eligible_links(owner)
        .filter(document_id=OuterRef("pk"))
        .order_by("treatment__name_key", "treatment_id")
        .values(item=JSONObject(id="treatment_id", name="treatment__name"))
    )
    return (
        document_summaries(own_exam_documents(owner), owner)
        .annotate(treatments=ArraySubquery(links))
        .order_by(*EXAM_ORDER)
    )
