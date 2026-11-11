"""Proyección de confirmados propios; PostgreSQL resume y ordena antes de paginar."""

from django.db.models import Case, DateField, F, Func, IntegerField, Value, When
from django.db.models.fields.json import KT
from django.db.models.functions import Cast

from .models import LaboratoryRecord


def own_history(owner):
    included_rows = Func(
        F("content"),
        Value("$.rows[*] ? (@.included == true)"),
        function="jsonb_path_query_array",
    )
    return (
        LaboratoryRecord.objects.filter(document__owner=owner)
        .annotate(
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
        .order_by(
            F("emission_date").desc(nulls_last=True), "-confirmed_at", "-document_id"
        )
        .values(
            "document_id",
            "title",
            "emission_date",
            "date_mode",
            "result_count",
            "confirmed_at",
        )
    )
