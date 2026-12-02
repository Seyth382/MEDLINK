from dataclasses import dataclass
from datetime import UTC, date, datetime, time, timedelta

from rest_framework.exceptions import ValidationError

from .appointment_dates import schedule_limit

UTC_START = datetime.min.replace(tzinfo=UTC)
SECONDS_PER_DAY = 86400
MAX_UTC_SECONDS = date.max.toordinal() * SECONDS_PER_DAY - 1
RULE_FIELDS = (
    "effective_date",
    "mode",
    "fixed_times",
    "interval_hours",
    "anchor_utc",
    "first_date",
    "first_time",
)


@dataclass(frozen=True)
class CalendarSlot:
    local_time: time | None = None
    scheduled_at: datetime | None = None
    utc_offset_seconds: int | None = None

    @property
    def key(self):
        if self.scheduled_at is not None:
            return "interval:" + self.scheduled_at.isoformat(
                timespec="seconds"
            ).replace("+00:00", "Z")
        if self.local_time is not None:
            return "fixed:" + self.local_time.isoformat(timespec="minutes")
        return "untimed"

    @property
    def fields(self):
        return {
            "local_time": self.local_time,
            "scheduled_at": self.scheduled_at,
            "utc_offset_seconds": self.utc_offset_seconds,
        }


def utc_window(first, last):
    start = max(0, (first.toordinal() - 2) * SECONDS_PER_DAY)
    end = min(MAX_UTC_SECONDS, (last.toordinal() + 1) * SECONDS_PER_DAY - 1)
    return UTC_START + timedelta(seconds=start), UTC_START + timedelta(seconds=end)


def schedule_fields(schedule, first_date, time_zone):
    mode = schedule["mode"]
    if mode == "untimed":
        return {"mode": mode}, None
    if mode == "fixed":
        return {"mode": mode, "fixed_times": schedule["fixed_times"]}, None
    first_time = time.fromisoformat(schedule["first_time"])
    try:
        anchor, offset = schedule_limit(first_date, first_time, time_zone)
    except ValidationError as exc:
        message = exc.detail.get("local_time") or exc.detail.get("local_date")
        raise ValidationError(
            {"schedule": {"first_time": message or ["Revisa la hora inicial."]}}
        ) from exc
    return {
        "mode": mode,
        "interval_hours": schedule["interval_hours"],
        "anchor_utc": anchor,
        "first_date": first_date,
        "first_time": first_time,
    }, offset


def decoded_rule(raw):
    rule = dict(raw)
    for key in ("effective_date", "first_date"):
        if isinstance(rule[key], str):
            rule[key] = date.fromisoformat(rule[key])
    if isinstance(rule["anchor_utc"], str):
        rule["anchor_utc"] = datetime.fromisoformat(rule["anchor_utc"])
    if isinstance(rule["first_time"], str):
        rule["first_time"] = time.fromisoformat(rule["first_time"])
    return rule


def rule_for_day(rules, day):
    return next(
        rule
        for rule in reversed(rules)
        if rule["effective_date"] is None or rule["effective_date"] <= day
    )


def interval_slots(rule, first, last, zone):
    lower, upper = utc_window(first, last)
    anchor = rule["anchor_utc"]
    step = rule["interval_hours"] * 3600
    first_second = max(0, (lower - anchor) // timedelta(seconds=1))
    first_multiple = (first_second + step - 1) // step
    last_second = (upper - anchor) // timedelta(seconds=1)
    for second in range(first_multiple * step, last_second + 1, step):
        instant = anchor + timedelta(seconds=second)
        try:
            local = instant.astimezone(zone)
        except OverflowError:
            continue
        if first <= local.date() <= last:
            yield (
                local.date(),
                CalendarSlot(
                    local.time(), instant, int(local.utcoffset().total_seconds())
                ),
            )


def day_slots(rule, day, zone):
    if rule["mode"] == "untimed":
        return [CalendarSlot()]
    if rule["mode"] == "fixed":
        return [CalendarSlot(time.fromisoformat(hour)) for hour in rule["fixed_times"]]
    return [slot for _, slot in interval_slots(rule, day, day, zone)]


def projected_days(rules, first, last, zone, marked_instants):
    active = rule_for_day(rules, first)
    start = first.toordinal()
    changes = [
        (rule["effective_date"].toordinal(), rule)
        for rule in rules
        if rule["effective_date"] is not None and first < rule["effective_date"] <= last
    ]
    for stop, following in [*changes, (last.toordinal() + 1, None)]:
        if active["mode"] == "interval":
            for day, slot in interval_slots(
                active, date.fromordinal(start), date.fromordinal(stop - 1), zone
            ):
                if slot.scheduled_at not in marked_instants:
                    yield day
        else:
            for ordinal in range(start, stop):
                yield date.fromordinal(ordinal)
        start, active = stop, following
