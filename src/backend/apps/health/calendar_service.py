import uuid
from calendar import monthrange
from datetime import UTC, date, datetime, time

from django.contrib.postgres.expressions import ArraySubquery
from django.db import transaction
from django.db.models import Exists, F, OuterRef, Q, Subquery
from django.db.models.functions import JSONObject
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework.exceptions import APIException, NotFound, ValidationError

from . import medications
from .appointment_dates import validated_zone
from .appointments import own_appointments, request_digest
from .calendar_schedules import (
    RULE_FIELDS,
    CalendarSlot,
    day_slots,
    decoded_rule,
    projected_days,
    rule_for_day,
    schedule_fields,
    utc_window,
)
from .models import (
    CalendarOperation,
    MedicationIntake,
    MedicationPeriod,
    MedicationSchedule,
)
from .treatments import lock_owner, normalized_name


class OverlappingPeriod(APIException):
    status_code = 409
    default_code = "period_overlap"


class IntakesOutsidePeriod(APIException):
    status_code = 409
    default_code = "intakes_outside_period"


class ArchivedPeriod(APIException):
    status_code = 409
    default_code = "period_archived"


class CalendarRefreshRequired(APIException):
    status_code = 409
    default_code = "calendar_refresh_required"


class ScheduleHasIntakes(APIException):
    status_code = 409
    default_code = "schedule_has_intakes"

    def __init__(self, last_recorded_date):
        self.last_recorded_date = last_recorded_date


class IntakeAlreadyRecorded(APIException):
    status_code = 409
    default_code = "intake_already_recorded"

    def __init__(self, local_date):
        self.local_date = local_date


def own_periods(owner):
    return MedicationPeriod.objects.filter(owner=owner).filter(
        Q(medication__isnull=True)
        | Q(medication__in=medications.own_medications(owner).values("pk"))
    )


def overlapping(query, start_date, end_date):
    query = query.filter(Q(end_date__isnull=True) | Q(end_date__gte=start_date))
    if end_date is not None:
        query = query.filter(start_date__lte=end_date)
    return query


def range_periods(owner, first, last, *, include_names=False, include_archived=True):
    records = MedicationIntake.objects.filter(period_id=OuterRef("pk"))
    civil = Q(local_date__range=(first, last))
    marks = records.filter(civil | Q(scheduled_at__range=utc_window(first, last)))
    rule_order = F("effective_date").asc(nulls_first=True)
    rules = MedicationSchedule.objects.filter(period_id=OuterRef("pk"))
    prior = (
        MedicationSchedule.objects.filter(period_id=OuterRef("period_id"))
        .filter(Q(effective_date__isnull=True) | Q(effective_date__lte=first))
        .order_by(F("effective_date").desc(nulls_last=True), "pk")
        .values("pk")[:1]
    )
    rules = rules.filter(
        Q(pk=Subquery(prior)) | Q(effective_date__gt=first, effective_date__lte=last)
    ).order_by(rule_order)
    active = Q(medication__isnull=False)
    visible = active | Exists(records.filter(civil)) if include_archived else active
    periods = (
        overlapping(own_periods(owner), first, last)
        .filter(visible)
        .annotate(
            calendar_rules=ArraySubquery(
                rules.annotate(
                    item=JSONObject(**{key: F(key) for key in RULE_FIELDS})
                ).values("item")
            ),
            calendar_marks=ArraySubquery(
                marks.annotate(
                    item=JSONObject(
                        local_date=F("local_date"),
                        local_time=F("local_time"),
                        scheduled_at=F("scheduled_at"),
                        utc_offset_seconds=F("utc_offset_seconds"),
                        recorded_at=F("recorded_at"),
                    )
                ).values("item")
            ),
        )
        .order_by("id")
    )
    return periods.select_related("medication__treatment") if include_names else periods


def marked_instants(period):
    return {
        datetime.fromisoformat(mark["scheduled_at"]).astimezone(UTC)
        for mark in period.calendar_marks
        if mark["scheduled_at"] is not None
    }


def calendar_month(owner, first):
    last = first.replace(day=monthrange(first.year, first.month)[1])
    days = (first.replace(day=i) for i in range(1, last.day + 1))
    appointment_days = set(
        own_appointments(owner)
        .filter(local_date__range=(first, last))
        .values_list("local_date", flat=True)
        .distinct()
    )
    medication_days = set()
    for period in range_periods(owner, first, last):
        medication_days.update(
            day
            for mark in period.calendar_marks
            if first <= (day := date.fromisoformat(mark["local_date"])) <= last
        )
        if period.medication_id is None:
            continue
        rules = [decoded_rule(row) for row in period.calendar_rules]
        medication_days.update(
            projected_days(
                rules,
                max(period.start_date, first),
                min(period.end_date or last, last),
                validated_zone(period.time_zone) if period.time_zone else None,
                marked_instants(period),
            )
        )
    return {
        "month": first.isoformat()[:7],
        "days": [
            {
                "date": day,
                "has_appointments": day in appointment_days,
                "has_medications": day in medication_days,
            }
            for day in days
        ],
    }


def public_schedule(rule):
    mode = rule["mode"]
    result = {"mode": mode}
    if mode == "fixed":
        result["fixed_times"] = rule["fixed_times"]
    if mode == "interval":
        result.update(
            interval_hours=rule["interval_hours"],
            first_time=rule["first_time"].isoformat(timespec="minutes"),
            first_date=rule["first_date"],
        )
    return result


def slot_data(slot, status, recorded_at=None):
    return {
        "occurrence_key": slot.key,
        "local_time": slot.local_time,
        "scheduled_at": slot.scheduled_at,
        "utc_offset_seconds": slot.utc_offset_seconds,
        "status": status,
        "recorded_at": recorded_at,
    }


def daily_medication(period, day, viewer_zone, now):
    archived = period.medication_id is None
    zone = validated_zone(period.time_zone) if period.time_zone else viewer_zone
    today = now.astimezone(zone).date()
    status = "scheduled" if day > today else "unrecorded"
    if archived:
        name = period.archived_name
        treatment_name = period.archived_treatment_name or None
        rule = None
        projected = {}
    else:
        name = period.medication.name
        treatment = period.medication.treatment
        treatment_name = treatment.name if treatment else None
        rule = rule_for_day([decoded_rule(row) for row in period.calendar_rules], day)
        confirmed_instants = marked_instants(period)
        projected = {
            slot.key: slot_data(slot, status)
            for slot in day_slots(rule, day, zone)
            if slot.scheduled_at not in confirmed_instants
        }
    for mark in period.calendar_marks:
        if mark["local_date"] != day.isoformat():
            continue
        instant = mark["scheduled_at"]
        hour = mark["local_time"]
        slot = CalendarSlot(
            time.fromisoformat(hour) if hour is not None else None,
            datetime.fromisoformat(instant).astimezone(UTC)
            if instant is not None
            else None,
            mark["utc_offset_seconds"],
        )
        projected[slot.key] = slot_data(
            slot, "taken", datetime.fromisoformat(mark["recorded_at"])
        )
    return {
        "period_id": period.pk,
        "version": period.version,
        "name": name,
        "treatment_name": treatment_name,
        "start_date": period.start_date,
        "end_date": period.end_date,
        "archived": archived,
        "time_zone": period.time_zone,
        "today": today,
        "schedule": public_schedule(rule) if rule else None,
        # Fixed keys order by civil time and interval keys by their UTC instant.
        "intakes": sorted(
            projected.values(), key=lambda intake: intake["occurrence_key"]
        ),
    }


def calendar_day(owner, day, time_zone, *, contract=1):
    zone = validated_zone(time_zone)
    now = timezone.now()
    today = now.astimezone(zone).date()
    appointments = (
        own_appointments(owner)
        .filter(local_date=day)
        .annotate(is_past=Q(upcoming_until__lte=now))
        .order_by(F("local_time").asc(nulls_last=True), "id")
    )
    periods = list(range_periods(owner, day, day, include_names=True))
    if contract == 1 and any(period.time_zone is not None for period in periods):
        raise CalendarRefreshRequired
    rows = [daily_medication(period, day, zone, now) for period in periods]
    if contract == 1:
        rows = [{**row, **row["intakes"][0]} for row in rows]
        rows.sort(
            key=lambda row: (
                row["recorded_at"] is None,
                row["recorded_at"],
                row["period_id"],
            )
        )
    return {
        "date": day,
        "today": today,
        "appointments": appointments,
        "medications": rows,
    }


def own_operations(owner):
    return CalendarOperation.objects.filter(owner=owner, period__in=own_periods(owner))


def validate_dates(periods, start_date, end_date):
    if end_date is not None and end_date < start_date:
        raise ValidationError(
            {"end_date": ["El término debe coincidir con el inicio o ser posterior."]}
        )
    if overlapping(periods, start_date, end_date).exists():
        raise OverlappingPeriod


def create_period(
    owner,
    start_date,
    end_date,
    medication_id=None,
    new_medication=None,
    schedule=None,
    time_zone=None,
):
    if time_zone is not None:
        validated_zone(time_zone)
    rule, offset = schedule_fields(
        schedule or {"mode": "untimed"}, start_date, time_zone
    )
    if medication_id is not None:
        medication = get_object_or_404(
            medications.own_medications(owner), pk=medication_id
        )
    else:
        try:
            medication, _ = medications.create_medication(
                owner, **new_medication, operation_id=uuid.uuid4()
            )
        except ValidationError as exc:
            raise ValidationError({"new_medication": exc.detail}) from exc
    periods = MedicationPeriod.objects.filter(owner=owner, medication=medication)
    validate_dates(periods, start_date, end_date)
    period = MedicationPeriod.objects.create(
        owner=owner,
        medication=medication,
        start_date=start_date,
        end_date=end_date,
        time_zone=time_zone,
    )
    period.schedules.create(**rule)
    return period, offset


def edit_period(period, start_date, end_date):
    if period.medication_id is None:
        raise ArchivedPeriod
    others = MedicationPeriod.objects.filter(
        owner_id=period.owner_id, medication_id=period.medication_id
    ).exclude(pk=period.pk)
    validate_dates(others, start_date, end_date)
    outside = Q(local_date__lt=start_date)
    if end_date is not None:
        outside |= Q(local_date__gt=end_date)
    if period.intakes.filter(outside).exists():
        raise IntakesOutsidePeriod
    if (period.start_date, period.end_date) != (start_date, end_date):
        period.start_date, period.end_date = start_date, end_date
        period.version += 1
        period.save(update_fields=["start_date", "end_date", "version"])


def change_schedule(period, effective_date, schedule, time_zone=None):
    if period.medication_id is None:
        raise ArchivedPeriod
    if period.time_zone is None:
        if time_zone is None:
            raise ValidationError({"time_zone": ["Indica la zona del periodo."]})
        period.time_zone = time_zone
    elif time_zone is not None:
        raise ValidationError({"time_zone": ["El periodo ya tiene una zona horaria."]})
    zone = validated_zone(period.time_zone)
    if (
        effective_date < max(period.start_date, timezone.now().astimezone(zone).date())
        or period.end_date is not None
        and effective_date > period.end_date
    ):
        raise ValidationError(
            {"effective_date": ["Elige hoy o una fecha posterior dentro del periodo."]}
        )
    latest = (
        period.intakes.filter(local_date__gte=effective_date)
        .order_by("-local_date")
        .values_list("local_date", flat=True)
        .first()
    )
    if latest is not None:
        raise ScheduleHasIntakes(latest)
    rule, offset = schedule_fields(schedule, effective_date, period.time_zone)
    period.schedules.filter(effective_date__gte=effective_date).delete()
    period.schedules.create(effective_date=effective_date, **rule)
    period.version += 1
    period.save(update_fields=["time_zone", "version"])
    return offset


def stored_mark(period, local_date, occurrence_key):
    if occurrence_key.startswith("interval:"):
        instant = datetime.fromisoformat(occurrence_key.removeprefix("interval:"))
        return period.intakes.filter(scheduled_at=instant).first()
    hour = (
        None
        if occurrence_key == "untimed"
        else time.fromisoformat(occurrence_key.removeprefix("fixed:"))
    )
    return period.intakes.filter(
        local_date=local_date, local_time=hour, scheduled_at__isnull=True
    ).first()


def planned_slot(period, local_date, occurrence_key, zone):
    if period.medication_id is None:
        raise ArchivedPeriod
    rule = (
        period.schedules.filter(
            Q(effective_date__isnull=True) | Q(effective_date__lte=local_date)
        )
        .order_by(F("effective_date").desc(nulls_last=True))
        .values(*RULE_FIELDS)
        .first()
    )
    for slot in day_slots(rule, local_date, zone):
        if slot.key == occurrence_key:
            return slot
    raise NotFound


def set_intake(period, local_date, taken, time_zone, occurrence_key="untimed"):
    zone = validated_zone(period.time_zone or time_zone)
    if local_date < period.start_date or (
        period.end_date is not None and local_date > period.end_date
    ):
        raise ValidationError({"local_date": ["Elige un día dentro del periodo."]})
    mark = stored_mark(period, local_date, occurrence_key)
    if mark is not None and mark.local_date != local_date:
        if taken:
            raise IntakeAlreadyRecorded(mark.local_date)
        raise NotFound

    if taken:
        slot = planned_slot(period, local_date, occurrence_key, zone)
        if local_date > timezone.now().astimezone(zone).date():
            raise ValidationError({"local_date": ["Elige hoy o una fecha anterior."]})
        if mark is not None:
            return
        period.intakes.create(local_date=local_date, **slot.fields)
    elif mark is not None:
        mark.delete()
        if period.medication_id is None and not period.intakes.exists():
            period.archived_name = period.archived_treatment_name = ""
    else:
        planned_slot(period, local_date, occurrence_key, zone)
        return
    period.version += 1
    period.save(update_fields=["version", "archived_name", "archived_treatment_name"])


@transaction.atomic
def change_calendar(
    owner, action, operation_id, period_id=None, version=None, *, contract=1, **fields
):
    if "new_medication" in fields:
        item = fields["new_medication"]
        try:
            name, _ = normalized_name(item["name"])
        except ValidationError as exc:
            raise ValidationError({"new_medication": exc.detail}) from exc
        fields["new_medication"] = {**item, "name": name}
    digest = request_digest(action, period_id, version, fields)
    lock_owner(owner)
    previous = own_operations(owner).filter(operation_id=operation_id).first()
    if previous is not None:
        if previous.request_digest != digest:
            raise medications.MedicationOperationConflict
        return previous, False

    offset = None
    if action == "create":
        period, offset = create_period(owner, **fields)
    else:
        period = get_object_or_404(own_periods(owner), pk=period_id)
        if contract == 1 and period.time_zone is not None:
            raise CalendarRefreshRequired
        if period.version != version:
            raise medications.MedicationVersionConflict
        if action == "edit":
            edit_period(period, **fields)
        elif action == "schedule":
            offset = change_schedule(period, **fields)
        else:
            set_intake(period, **fields)
    return CalendarOperation.objects.create(
        owner=owner,
        operation_id=operation_id,
        period=period,
        action=action,
        request_digest=digest,
        resulting_version=period.version,
        local_date=fields.get("local_date") if "occurrence_key" in fields else None,
        occurrence_key=fields.get("occurrence_key"),
        ambiguity_offset=offset,
    ), True
