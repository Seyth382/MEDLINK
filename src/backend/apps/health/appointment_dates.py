from datetime import UTC, datetime, time, timedelta
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

from rest_framework.exceptions import ValidationError


def utc_candidates(wall_time, zone):
    return sorted(
        {wall_time.replace(tzinfo=zone, fold=fold).astimezone(UTC) for fold in (0, 1)}
    )


def last_day_boundary(day, zone):
    midnight = datetime.combine(day, time.min)
    first, *later = utc_candidates(midnight, zone)
    if not later:
        return first

    last = later[0]
    tick = timedelta(microseconds=1)
    if first.astimezone(zone).replace(tzinfo=None) == midnight:
        # Un retroceso puede repetir medianoche o devolver el reloj al día anterior.
        return last if (last - tick).astimezone(zone).date() < day else first

    # La medianoche cayó en un salto. Encontrar el instante de la transición.
    while last - first > tick:
        middle = first + (last - first) // 2
        if middle.astimezone(zone).date() < day:
            first = middle
        else:
            last = middle
    return last


def end_of_local_date(day, zone):
    start = last_day_boundary(day, zone)
    end = last_day_boundary(day + timedelta(days=1), zone)
    if end <= start:
        raise ValidationError(
            {"local_date": ["Esa fecha no existe en esta zona horaria."]}
        )
    return end


def validated_zone(time_zone):
    try:
        return ZoneInfo(time_zone)
    except (ZoneInfoNotFoundError, ValueError):
        raise ValidationError(
            {"time_zone": ["La zona horaria no está disponible."]}
        ) from None


def schedule_limit(local_date, local_time, time_zone):
    zone = validated_zone(time_zone)
    try:
        if local_time is None:
            return end_of_local_date(local_date, zone), None

        wall_time = datetime.combine(local_date, local_time)
        matches = [
            candidate
            for candidate in utc_candidates(wall_time, zone)
            if candidate.astimezone(zone).replace(tzinfo=None) == wall_time
        ]
        if not matches:
            end_of_local_date(local_date, zone)
            raise ValidationError(
                {"local_time": ["Esa hora no existe en esta zona horaria."]}
            )
        first = matches[0]
        offset = first.astimezone(zone).utcoffset() if len(matches) > 1 else None
        return first, int(offset.total_seconds()) if offset is not None else None
    except OverflowError:
        raise ValidationError(
            {"local_date": ["La fecha está fuera del intervalo disponible."]}
        ) from None
