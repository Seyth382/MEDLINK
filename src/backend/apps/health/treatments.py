import hashlib
import unicodedata

from django.db import transaction
from django.db.models import (
    Case,
    Count,
    Exists,
    F,
    IntegerField,
    OuterRef,
    Q,
    Subquery,
    Value,
    When,
)
from django.db.models.fields.json import KT
from django.db.models.functions import Coalesce
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework.exceptions import ValidationError

from apps.accounts.services import lock_accounts, require_active
from apps.documents.models import Document
from apps.processing.models import Attempt
from apps.reports.history import own_accepted_reports

from .models import (
    TREATMENT_COLORS,
    HistoryTreatment,
    LaboratoryRecord,
    TreatmentDocument,
)


class TreatmentConflict(Exception):
    pass


def own_treatments(owner):
    return HistoryTreatment.objects.filter(owner=owner)


def saved_documents(owner):
    return Document.objects.filter(owner=owner, state="saved")


def treatment_list(owner):
    return (
        own_treatments(owner)
        .annotate(
            document_count=Count(
                "document_links__document",
                distinct=True,
                filter=Q(
                    document_links__document__owner=owner,
                    document_links__document__state="saved",
                ),
            )
        )
        .order_by("name_key", "id")
    )


def eligible_links(owner):
    return TreatmentDocument.objects.filter(
        treatment__owner=owner, document__owner=owner
    )


def unassigned_documents(owner):
    return saved_documents(owner).filter(
        ~Exists(eligible_links(owner).filter(document_id=OuterRef("pk")))
    )


def treatment_documents(owner, treatment_id, *, candidates=False):
    linked = Exists(
        eligible_links(owner).filter(
            treatment_id=treatment_id, document_id=OuterRef("pk")
        )
    )
    return saved_documents(owner).filter(~linked if candidates else linked)


def document_summaries(query, owner):
    attempts = Attempt.objects.filter(document_id=OuterRef("pk")).order_by(
        "-started_at", "-id"
    )
    reports = (
        own_accepted_reports(owner)
        .filter(document_id=OuterRef("pk"))
        .order_by()
        .values("document_id")
        .annotate(total=Count("pk"))
        .values("total")
    )
    return (
        query.annotate(
            confirmed=Exists(
                LaboratoryRecord.objects.filter(document_id=OuterRef("pk"))
            ),
            draft_state=F("processingstate__current_draft__state"),
            attempt_state=Subquery(
                attempts.annotate(
                    summary=Case(
                        When(
                            state="running",
                            expires_at__lte=timezone.now(),
                            then=Value("unfinished"),
                        ),
                        default=F("state"),
                    )
                ).values("summary")[:1]
            ),
            attempt_content=Subquery(
                attempts.annotate(content_state=KT("proposal__state")).values(
                    "content_state"
                )[:1]
            ),
            accepted_report_count=Coalesce(
                Subquery(reports, output_field=IntegerField()), 0
            ),
        )
        .order_by(F("document_date").desc(nulls_last=True), "-uploaded_at", "-id")
        .values(
            "id",
            "title",
            "category",
            "document_date",
            "confirmed",
            "draft_state",
            "attempt_state",
            "attempt_content",
            "accepted_report_count",
        )
    )


def get_membership(owner, treatment_id, document_id):
    # La versión y el vínculo pertenecen a la misma instantánea SQL.
    return get_object_or_404(
        own_treatments(owner)
        .filter(Exists(saved_documents(owner).filter(pk=document_id)))
        .annotate(
            included=Exists(
                eligible_links(owner).filter(
                    treatment_id=OuterRef("pk"), document_id=document_id
                )
            )
        ),
        pk=treatment_id,
    )


def lock_owner(owner):
    require_active(lock_accounts(owner.pk), owner.pk)


def history_name_key(value):
    return unicodedata.normalize(
        "NFC", unicodedata.normalize("NFC", value.strip()).casefold()
    )


def normalized_name(value):
    if not isinstance(value, str):
        raise ValidationError({"name": ["Introduce un nombre."]})
    name = value.strip()
    if not 1 <= len(name) <= 100 or any(
        unicodedata.category(char) in {"Cc", "Cs"} for char in name
    ):
        raise ValidationError(
            {"name": ["Introduce un nombre válido de 1 a 100 caracteres."]}
        )
    return name, history_name_key(name)


def unique_name(query, key):
    if query.filter(name_key=key).exists():
        raise ValidationError({"name": ["Ya tienes un tratamiento con ese nombre."]})


def validate_color(color):
    if not isinstance(color, str) or color not in TREATMENT_COLORS:
        raise ValidationError({"color": ["Elige un color de la paleta."]})


@transaction.atomic
def create_treatment(owner, name, operation_id, color="neutral"):
    name, key = normalized_name(name)
    validate_color(color)
    # Conservar los reintentos legados. Un nombre válido nunca contiene NUL.
    payload = name if color == "neutral" else f"treatment-color-v1\0{color}\0{name}"
    digest = hashlib.sha256(payload.encode()).hexdigest()
    lock_owner(owner)
    groups = own_treatments(owner)
    previous = groups.filter(creation_id=operation_id).first()
    if previous:
        if previous.creation_digest != digest:
            raise TreatmentConflict
        return previous, False
    unique_name(groups, key)
    return HistoryTreatment.objects.create(
        owner=owner,
        name=name,
        name_key=key,
        color=color,
        creation_id=operation_id,
        creation_digest=digest,
    ), True


@transaction.atomic
def rename_treatment(owner, treatment_id, name, version):
    name, key = normalized_name(name)
    lock_owner(owner)
    groups = own_treatments(owner)
    treatment = get_object_or_404(groups, pk=treatment_id)
    if version != treatment.version:
        raise TreatmentConflict
    if name != treatment.name:
        unique_name(groups.exclude(pk=treatment_id), key)
        treatment.name = name
        treatment.name_key = key
        treatment.version += 1
        treatment.save(update_fields=["name", "name_key", "version"])
    return treatment


@transaction.atomic
def recolor_treatment(owner, treatment_id, color, version):
    validate_color(color)
    lock_owner(owner)
    treatment = get_object_or_404(own_treatments(owner), pk=treatment_id)
    if version != treatment.version:
        raise TreatmentConflict
    if color != treatment.color:
        treatment.color = color
        treatment.version += 1
        treatment.save(update_fields=["color", "version"])
    return treatment


@transaction.atomic
def set_membership(owner, treatment_id, document_id, included, version):
    lock_owner(owner)
    treatment = get_membership(owner, treatment_id, document_id)
    if version != treatment.version:
        raise TreatmentConflict
    if included != treatment.included:
        links = TreatmentDocument.objects.filter(
            treatment_id=treatment_id, document_id=document_id
        )
        if included:
            links.create(treatment_id=treatment_id, document_id=document_id)
        else:
            links.delete()
        treatment.included = included
        treatment.version += 1
        treatment.save(update_fields=["version"])
    return treatment
