import hashlib
import json
from zoneinfo import ZoneInfo

from django.db import transaction
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework.exceptions import APIException, ValidationError

from .appointment_dates import schedule_limit
from .models import AppointmentOperation, PersonalAppointment
from .treatments import lock_owner


class AppointmentConflict(APIException):
    status_code = 409
    default_code = "version_conflict"


class AppointmentOperationConflict(APIException):
    status_code = 409
    default_code = "operation_conflict"


def own_appointments(owner):
    return PersonalAppointment.objects.filter(owner=owner, withdrawn_at__isnull=True)


def upcoming_appointments(owner):
    return (
        own_appointments(owner)
        .filter(upcoming_until__gt=timezone.now())
        .order_by("upcoming_until", "id")
    )


def own_operations(owner):
    return AppointmentOperation.objects.filter(owner=owner, appointment__owner=owner)


def request_digest(action, appointment_id, version, fields):
    canonical = json.dumps(
        [action, appointment_id, version, fields], sort_keys=True, default=str
    )
    return hashlib.sha256(canonical.encode()).hexdigest()


@transaction.atomic
def change_appointment(
    owner, action, operation_id, appointment_id=None, version=None, **fields
):
    digest = request_digest(action, appointment_id, version, fields)
    lock_owner(owner)
    appointment = (
        get_object_or_404(PersonalAppointment, owner=owner, pk=appointment_id)
        if appointment_id is not None
        else PersonalAppointment(owner=owner)
    )
    previous = own_operations(owner).filter(operation_id=operation_id).first()
    if previous is not None:
        if previous.request_digest != digest:
            raise AppointmentOperationConflict()
        return previous, False

    now = timezone.now()
    if appointment_id is not None:
        if (
            appointment.version != version
            or appointment.withdrawn_at is not None
            or appointment.upcoming_until <= now
        ):
            raise AppointmentConflict()
        appointment.version += 1

    offset = None
    if action == "withdraw":
        appointment.withdrawn_at = now
    else:
        zone = fields.get("time_zone", appointment.time_zone)
        deadline, offset = schedule_limit(
            fields["local_date"], fields["local_time"], zone
        )
        if deadline <= now:
            same_day = fields["local_date"] == now.astimezone(ZoneInfo(zone)).date()
            field = (
                "local_time"
                if fields["local_time"] is not None and same_day
                else "local_date"
            )
            raise ValidationError({field: ["Elige una fecha y hora próximas."]})
        for field, value in fields.items():
            setattr(appointment, field, value)
        appointment.upcoming_until = deadline

    appointment.save()
    operation = AppointmentOperation.objects.create(
        owner=owner,
        operation_id=operation_id,
        appointment=appointment,
        action=action,
        request_digest=digest,
        resulting_version=appointment.version,
        ambiguity_offset=offset,
    )
    return operation, True
