from django.db.models import F, Value

from apps.reports.history import own_accepted_reports

from .models import LaboratoryRecord
from .treatments import saved_documents

ACTIVITY_KINDS = ("document_saved", "results_confirmed", "report_accepted")
COLUMNS = ("kind", "resource_id", "title", "occurred_at")


def recent_activity(owner):
    documents = (
        saved_documents(owner)
        .annotate(
            kind=Value("document_saved"),
            resource_id=F("id"),
            occurred_at=F("uploaded_at"),
        )
        .values(*COLUMNS)
    )
    confirmations = (
        LaboratoryRecord.objects.filter(document__owner=owner, document__state="saved")
        .annotate(
            kind=Value("results_confirmed"),
            resource_id=F("document_id"),
            title=F("document__title"),
            occurred_at=F("confirmed_at"),
        )
        .values(*COLUMNS)
    )
    reports = (
        own_accepted_reports(owner)
        .annotate(
            kind=Value("report_accepted"),
            resource_id=F("id"),
            occurred_at=F("decided_at"),
        )
        .values(*COLUMNS)
    )
    return documents.union(confirmations, reports, all=True).order_by(
        "-occurred_at", "kind", "-resource_id"
    )[:5]
