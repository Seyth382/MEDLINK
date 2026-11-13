"""Ciclo de propuestas: bloquear cuentas, documento, acceso e informes en ese orden."""

from django.db import IntegrityError, transaction
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework.exceptions import APIException, ValidationError

from apps.accounts.services import lock_accounts, require_active
from apps.documents.models import Document
from apps.sharing.models import DocumentAccess
from apps.sharing.services import digest_request, effective_contribution

from .models import Report, ReportOperation
from .serializers import ContentCommand


class ReportConflict(APIException):
    status_code = 409
    default_code = "report_conflict"
    default_detail = (
        "El informe cambió. Recupera el estado guardado antes de continuar."
    )


def own_reports(actor):
    return Report.objects.filter(author=actor)


def received_reports(actor):
    return Report.objects.filter(document__owner=actor).exclude(state="draft")


def summary(report):
    return {
        "id": report.pk,
        "document_id": report.document_id,
        "access_id": report.access_id,
        "correction_of_id": report.correction_of_id,
        "document_title": report.document_title,
        "title": report.title,
        "report_date": report.report_date,
        "state": report.state,
        "version": report.version,
        "owner_reference": report.owner_reference,
        "author_reference": report.author_reference,
        "contribution_granted_at": report.contribution_granted_at,
        "created_at": report.created_at,
        "updated_at": report.updated_at,
        "submitted_at": report.submitted_at,
        "decided_at": report.decided_at,
        "decision_actor": ("author" if report.state == "withdrawn" else "owner")
        if report.decided_by_id
        else None,
    }


def detail(report):
    return {**summary(report), "content": report.content}


def operation_result(operation):
    return {
        "operation_id": operation.operation_id,
        "action": operation.action,
        "expected_version": operation.expected_version,
        "resulting_version": operation.resulting_version,
        "resulting_state": operation.resulting_state,
        "created_at": operation.created_at,
        "report": detail(Report.objects.get(pk=operation.report_id)),
    }


def prior_result(actor, operation_id, digest):
    prior = ReportOperation.objects.filter(
        actor=actor, operation_id=operation_id
    ).first()
    if prior is None:
        return None
    if prior.request_digest != digest:
        raise ReportConflict()
    return operation_result(prior)


def content_values(values, *, submitting):
    # Los casos de uso validan también a clientes internos, sin depender de la view.
    serializer = ContentCommand(
        data={
            k: values[k]
            for k in ["version", "operation_id", "title", "content", "report_date"]
            if k in values
        }
    )
    serializer.is_valid(raise_exception=True)
    content = {
        k: serializer.validated_data[k] for k in ["title", "content", "report_date"]
    }
    if submitting and (not content["title"] or not content["content"]):
        raise ValidationError(
            {"content": ["Indica título y contenido antes de enviar."]}
        )
    return content


def record(actor, report, action, values, digest):
    operation = ReportOperation.objects.create(
        actor=actor,
        operation_id=values["operation_id"],
        report=report,
        action=action,
        request_digest=digest,
        expected_version=values["version"],
        resulting_version=report.version,
        resulting_state=report.state,
        created_at=timezone.now(),
    )
    return operation_result(operation)


def submit(report, actor, access):
    effective_contribution(actor, access.pk)
    report.state = "pending"
    report.submitted_at = timezone.now()
    report.owner_reference = access.contribution_owner_reference
    report.author_reference = access.contribution_recipient_reference
    report.contribution_granted_at = access.contribution_granted_at


def create(actor, values):
    action = "create_" + values["action"]
    digest = digest_request(action, values["access_id"], values)
    try:
        with transaction.atomic():
            # Bloquear al actor permite recuperar una creación aun tras revocar
            # y antes de que el navegador conozca el UUID del informe.
            reference = get_object_or_404(
                DocumentAccess.objects.select_related("document"),
                pk=values["access_id"],
                recipient=actor,
            )
            users = lock_accounts(actor.pk, reference.document.owner_id)
            require_active(users, actor.pk)
            previous = prior_result(actor, values["operation_id"], digest)
            if previous:
                return previous
            require_active(users, reference.document.owner_id)
            document = get_object_or_404(
                Document.objects.select_for_update(),
                pk=reference.document_id,
                state="saved",
            )
            access = DocumentAccess.objects.select_for_update().get(pk=reference.pk)
            effective_contribution(actor, access.pk)
            if values["version"] != 0:
                raise ReportConflict()
            content = content_values(values, submitting=values["action"] == "submit")
            correction = None
            if values["correction_of"]:
                correction = get_object_or_404(
                    own_reports(actor).exclude(state="draft"),
                    pk=values["correction_of"],
                    document=document,
                )
            now = timezone.now()
            report = Report(
                document=document,
                access=access,
                author=actor,
                correction_of=correction,
                document_title=document.title,
                created_at=now,
                updated_at=now,
                owner_reference=access.contribution_owner_reference,
                author_reference=access.contribution_recipient_reference,
                contribution_granted_at=access.contribution_granted_at,
                **content,
            )
            if values["action"] == "submit":
                submit(report, actor, access)
            report.save(force_insert=True)
            return record(actor, report, action, values, digest)
    except IntegrityError as exc:
        raise ReportConflict() from exc


def change(actor, report_id, action, values):
    digest = digest_request(action, report_id, values)
    try:
        with transaction.atomic():
            query = (
                received_reports(actor)
                if action in ["accept", "reject"]
                else own_reports(actor)
            )
            reference = get_object_or_404(
                query.select_related("document"), pk=report_id
            )
            users = lock_accounts(reference.author_id, reference.document.owner_id)
            require_active(users, actor.pk)
            previous = prior_result(actor, values["operation_id"], digest)
            if previous:
                return previous
            Document.objects.select_for_update().get(pk=reference.document_id)
            access = DocumentAccess.objects.select_for_update().get(
                pk=reference.access_id
            )
            report = Report.objects.select_for_update().get(pk=reference.pk)
            if report.version != values["version"]:
                raise ReportConflict()
            if action in ["save", "submit"]:
                if report.state != "draft":
                    raise ReportConflict()
                for key, value in content_values(
                    values, submitting=action == "submit"
                ).items():
                    setattr(report, key, value)
                if action == "submit":
                    require_active(users, reference.document.owner_id)
                    submit(report, actor, access)
            else:
                if report.state != "pending":
                    raise ReportConflict()
                report.state = {
                    "accept": "accepted",
                    "reject": "rejected",
                    "withdraw": "withdrawn",
                }[action]
                report.decided_at = timezone.now()
                report.decided_by = actor
            report.version += 1
            report.updated_at = timezone.now()
            report.save()
            return record(actor, report, action, values, digest)
    except IntegrityError as exc:
        raise ReportConflict() from exc


@transaction.atomic
def recover(actor, operation_id):
    users = lock_accounts(actor.pk)
    require_active(users, actor.pk)
    return operation_result(
        get_object_or_404(ReportOperation, actor=actor, operation_id=operation_id)
    )
