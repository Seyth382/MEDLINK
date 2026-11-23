"""Proyección mínima de aceptados para combinar en Salud antes de paginar."""

from django.db.models import CharField, F, IntegerField, Value

from .models import Report

COLUMNS = (
    "entry_type",
    "entry_id",
    "document_id",
    "title",
    "emission_date",
    "date_mode",
    "result_count",
    "confirmed_at",
    "author_reference",
)


def own_accepted_reports(owner):
    return Report.objects.filter(document__owner=owner, state="accepted")


def accepted_history(owner):
    return (
        own_accepted_reports(owner)
        .order_by()
        .annotate(
            entry_type=Value("report", output_field=CharField()),
            entry_id=F("id"),
            emission_date=F("report_date"),
            date_mode=Value(None, output_field=CharField()),
            result_count=Value(None, output_field=IntegerField()),
            confirmed_at=F("decided_at"),
        )
        .values(*COLUMNS)
    )
