from datetime import date, datetime, time, timedelta
from functools import lru_cache
from math import ceil

from django.utils import timezone

from .appointment_dates import utc_candidates, validated_zone
from .appointments import own_appointments
from .calendar_service import daily_medication, range_periods

REFRESH_INTERVAL = timedelta(minutes=1)
TICK = timedelta(microseconds=1)


def shift_date(day, days):
    return date.fromordinal(max(1, min(date.max.toordinal(), day.toordinal() + days)))


def transition_between(before, after, zone):
    old_offset = before.astimezone(zone).utcoffset()
    while after - before > TICK:
        middle = before + (after - before) // 2
        if middle.astimezone(zone).utcoffset() == old_offset:
            before = middle
        else:
            after = middle
    return after


@lru_cache(maxsize=512)
def wall_events(wall_time, zone):
    candidates = utc_candidates(wall_time, zone)
    matches = [
        instant
        for instant in candidates
        if instant.astimezone(zone).replace(tzinfo=None) == wall_time
    ]
    transition = transition_between(*candidates, zone) if len(candidates) == 2 else None
    return matches, transition


def first_wall_instant(day, hour, zone):
    matches, transition = wall_events(datetime.combine(day, hour), zone)
    return matches[0] if matches else transition


def next_date_change(now, deadline, zone):
    today = now.astimezone(zone).date()
    # Un retroceso alrededor de medianoche puede volver al día anterior.
    for day in (today, shift_date(today, 1)):
        matches, transition = wall_events(datetime.combine(day, time.min), zone)
        for instant in (*matches, transition):
            if instant is not None and now < instant < deadline:
                if (instant - TICK).astimezone(zone).date() != instant.astimezone(
                    zone
                ).date():
                    deadline = instant
    return deadline


def appointment_notifications(owner, now, deadline):
    appointments = (
        own_appointments(owner)
        .filter(
            upcoming_until__gt=now,
            local_date__range=(
                shift_date(now.date(), -1),
                shift_date(deadline.date(), 3),
            ),
        )
        .order_by("upcoming_until", "id")
    )
    visible = []
    for appointment in appointments:
        activation = first_wall_instant(
            shift_date(appointment.local_date, -2),
            time.min,
            validated_zone(appointment.time_zone),
        )
        if activation > now:
            deadline = min(deadline, activation)
        else:
            visible.append(appointment)
            deadline = min(deadline, appointment.upcoming_until)
    return visible, deadline


def medication_notifications(owner, viewer_zone, now, deadline):
    date_window = (shift_date(now.date(), -1), shift_date(deadline.date(), 1))
    periods = range_periods(
        owner, *date_window, include_names=True, include_archived=False
    )
    visible = []
    zones = set()
    for period in periods:
        zone = validated_zone(period.time_zone) if period.time_zone else viewer_zone
        zones.add(zone)
        day = now.astimezone(zone).date()
        if day < period.start_date or (
            period.end_date is not None and day > period.end_date
        ):
            continue
        medication = daily_medication(period, day, zone, now)
        for intake in medication["intakes"]:
            if intake["status"] != "unrecorded":
                continue
            hour = intake["local_time"]
            activation = intake["scheduled_at"] or first_wall_instant(
                day, hour or time.min, zone
            )
            if activation.astimezone(zone).date() != day:
                continue
            if activation > now:
                deadline = min(deadline, activation)
                continue
            visible.append(
                {
                    "activation": activation,
                    "period_id": period.pk,
                    "occurrence_key": intake["occurrence_key"],
                    "name": medication["name"],
                    "treatment_name": medication["treatment_name"],
                    "local_date": day,
                    "local_time": hour,
                    "time_zone": zone.key,
                    "utc_offset_seconds": intake["utc_offset_seconds"],
                }
            )
    for zone in zones:
        deadline = next_date_change(now, deadline, zone)
    visible.sort(
        key=lambda row: (
            row["activation"],
            row["local_date"],
            row["period_id"],
            row["occurrence_key"],
        )
    )
    return visible, deadline


def read_notifications(owner, viewer_zone):
    now = timezone.now()
    appointments, deadline = appointment_notifications(
        owner, now, now + REFRESH_INTERVAL
    )
    medications, deadline = medication_notifications(owner, viewer_zone, now, deadline)
    return {
        "appointments": appointments,
        "medications": medications,
        "refresh_after_ms": max(1, ceil((deadline - now).total_seconds() * 1000)),
    }
