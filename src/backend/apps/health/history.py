"""Proyección de confirmados propios; PostgreSQL resume y ordena antes de paginar."""

from django.db.models import (
    Case,
    CharField,
    DateField,
    F,
    Func,
    IntegerField,
    JSONField,
    Value,
    When,
)
from django.db.models.fields.json import KT
from django.db.models.functions import Cast

from apps.reports.history import COLUMNS, accepted_history

from .models import LaboratoryRecord


def own_history(owner):
    included_rows = Func(
        F("content"),
        Value("$.rows[*] ? (@.included == true)"),
        function="jsonb_path_query_array",
    )
    laboratory = (
        LaboratoryRecord.objects.filter(document__owner=owner)
        .annotate(
            entry_type=Value("laboratory", output_field=CharField()),
            entry_id=F("document_id"),
            author_reference=Value(None, output_field=JSONField()),
            title=F("document__title"),
            date_mode=KT("content__emission_date__mode"),
            emission_date=Case(
                When(
                    content__emission_date__mode__in=["extracted", "corrected"],
                    then=Cast(KT("content__emission_date__value"), DateField()),
                ),
                default=Value(None),
                output_field=DateField(),
            ),
            result_count=Func(
                included_rows,
                function="jsonb_array_length",
                output_field=IntegerField(),
            ),
        )
        .order_by()
        .values(*COLUMNS)
    )
    return laboratory.union(accepted_history(owner), all=True).order_by(
        F("emission_date").desc(nulls_last=True),
        "-confirmed_at",
        "-entry_type",
        "-entry_id",
    )
