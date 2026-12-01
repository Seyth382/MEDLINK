from django.contrib.postgres.expressions import ArraySubquery
from django.db.models import OuterRef
from django.db.models.functions import JSONObject

from .treatments import document_summaries, eligible_links, saved_documents


def own_exams(owner):
    links = (
        eligible_links(owner)
        .filter(document_id=OuterRef("pk"))
        .order_by("treatment__name_key", "treatment_id")
        .values(item=JSONObject(id="treatment_id", name="treatment__name"))
    )
    return (
        document_summaries(saved_documents(owner).filter(category="examen"), owner)
        .annotate(treatments=ArraySubquery(links))
        .order_by("-uploaded_at", "-id")
    )
