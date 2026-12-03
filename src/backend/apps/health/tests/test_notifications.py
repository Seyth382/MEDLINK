import uuid
from datetime import UTC, datetime, timedelta
from types import SimpleNamespace

import pytest
from django.db import connection
from django.test.utils import CaptureQueriesContext
from rest_framework.test import APIClient

from apps.health import appointments, calendar_service, medications, notifications
from apps.health.models import MedicationPeriod

from .test_appointments import create as appointment
from .test_appointments import detail_url, payload
from .test_calendar import period_fields, program
from .test_calendar_schedules import create as period
from .test_calendar_schedules import daily, post, track
from .test_treatments import api, user

URL = "/api/notifications/"
pytestmark = pytest.mark.django_db


@pytest.fixture
def clock(monkeypatch):
    current = datetime(2026, 12, 2, 13, tzinfo=UTC)
    for module in (appointments, calendar_service, notifications):
        monkeypatch.setattr(module, "timezone", SimpleNamespace(now=lambda: current))

    def at(iso):
        nonlocal current
        current = datetime.fromisoformat(iso).replace(tzinfo=UTC)

    return at


def read(owner, *, zone="UTC", session=None):
    result = api(session or owner).get(
        URL, {"time_zone": zone}, HTTP_X_NOTIFICATIONS_ACCOUNT=str(owner.pk)
    )
    assert result.status_code == 200, result.json()
    assert result["Cache-Control"] == "no-store"
    return result.json()


def hours(owner, *, zone="UTC"):
    return [item["local_time"] for item in read(owner, zone=zone)["medications"]]


def test_appointments_follow_saved_zone_window_and_vigency(clock):
    owner = user("avisos-consultas")
    client = api(owner)
    clock("2026-12-02T02:59:59")
    timed = appointment(client, local_date="2026-12-04", local_time="15:00")
    untimed = appointment(client, local_date="2026-12-04", title="Sin hora ficticia")
    assert read(owner)["appointments"] == []
    assert read(owner)["refresh_after_ms"] == 1_000
    clock("2026-12-02T03:00:00")
    assert [item["id"] for item in read(owner)["appointments"]] == [
        timed["appointment_id"],
        untimed["appointment_id"],
    ]
    added = appointment(client, title="Anotada en la ventana", local_date="2026-12-03")
    assert len(read(owner)["appointments"]) == 3
    rescheduled = payload(local_date="2026-12-08", version=1)
    del rescheduled["time_zone"]
    assert client.post(detail_url(added), rescheduled, format="json").status_code == 200
    assert len(read(owner)["appointments"]) == 2
    withdrawn = appointment(
        client, title="Consulta por retirar", local_date="2026-12-03"
    )
    assert len(read(owner)["appointments"]) == 3
    assert (
        client.post(
            detail_url(withdrawn) + "withdraw/",
            {"version": 1, "operation_id": str(uuid.uuid4())},
            format="json",
        ).status_code
        == 200
    )
    assert len(read(owner)["appointments"]) == 2
    clock("2026-12-04T17:59:59")
    assert read(owner)["refresh_after_ms"] == 1_000
    clock("2026-12-04T18:00:00")
    assert [item["id"] for item in read(owner)["appointments"]] == [
        untimed["appointment_id"]
    ]
    clock("2026-12-05T03:00:00")
    assert read(owner)["appointments"] == []


def test_consultation_activation_handles_missing_day_and_repeated_midnight(clock):
    owner = user("avisos-medianoche")
    client = api(owner)
    clock("2009-11-01T02:29:59")
    appointment(client, local_date="2009-11-03", time_zone="America/St_Johns")
    assert read(owner)["appointments"] == []
    assert read(owner)["refresh_after_ms"] == 1_000
    for instant in (
        "2009-11-01T02:30:00",
        "2009-11-01T02:31:00",
        "2009-11-01T03:30:00",
    ):
        clock(instant)
        assert len(read(owner)["appointments"]) == 1

    clock("2011-12-30T09:59:59")
    appointment(client, local_date="2012-01-01", time_zone="Pacific/Apia")
    assert read(owner)["appointments"] == []
    assert read(owner)["refresh_after_ms"] == 1_000
    clock("2011-12-30T10:00:00")
    assert len(read(owner)["appointments"]) == 1


def test_fixed_takes_marks_and_archive_follow_calendar(clock):
    owner = user("avisos-horas-fijas")
    receipt, path = period(owner, {"mode": "fixed", "fixed_times": ["12:00", "20:00"]})
    clock("2026-12-02T11:59:59")
    assert hours(owner) == []
    assert read(owner)["refresh_after_ms"] == 1_000
    clock("2026-12-02T12:00:00")
    assert hours(owner) == ["12:00"]
    assert track(owner, path, 1, "fixed:20:00").status_code == 200
    clock("2026-12-02T20:00:00")
    assert hours(owner) == ["12:00"]
    assert track(owner, path, 2, "fixed:20:00", taken=False).status_code == 200
    assert hours(owner) == ["12:00", "20:00"]
    assert track(owner, path, 3, "fixed:12:00").status_code == 200
    assert hours(owner) == ["20:00"]
    medication = MedicationPeriod.objects.get(pk=receipt["period_id"]).medication
    medications.delete_medication(owner, medication.pk, medication.version)
    assert hours(owner) == []
    assert daily(owner).json()["medications"][0]["intakes"][0]["status"] == "taken"


def test_interval_keeps_both_repeated_takes_and_calendar_identity(clock):
    owner = user("avisos-intervalo")
    clock("2026-10-31T12:00:00")
    period(
        owner,
        {"mode": "interval", "interval_hours": 1, "first_time": "23:00"},
        zone="America/New_York",
        start_date="2026-10-31",
        end_date="2026-11-01",
    )
    clock("2026-11-01T05:59:59")
    assert hours(owner) == ["00:00", "01:00"]
    assert read(owner)["refresh_after_ms"] == 1_000
    clock("2026-11-01T06:00:00")
    reminders = read(owner)["medications"]
    assert [item["local_time"] for item in reminders] == ["00:00", "01:00", "01:00"]
    assert [item["utc_offset_seconds"] for item in reminders] == [
        -14400,
        -14400,
        -18000,
    ]
    intakes = daily(owner, "2026-11-01").json()["medications"][0]["intakes"]
    assert [item["occurrence_key"] for item in reminders] == [
        item["occurrence_key"] for item in intakes[:3]
    ]
    clock("2026-11-02T05:00:00")
    assert hours(owner) == []


@pytest.mark.parametrize(
    ("zone", "day", "hour", "first", "later"),
    [
        (
            "Australia/Lord_Howe",
            "2026-10-04",
            "02:15",
            "2026-10-03T15:30:00",
            "2026-10-03T16:00:00",
        ),
        (
            "Antarctica/Casey",
            "2018-10-07",
            "04:15",
            "2018-10-06T20:00:00",
            "2018-10-06T22:00:00",
        ),
        (
            "America/New_York",
            "2026-11-01",
            "01:30",
            "2026-11-01T05:30:00",
            "2026-11-01T06:10:00",
        ),
    ],
)
def test_fixed_take_at_dst_transition(clock, zone, day, hour, first, later):
    owner = user("avisos-salto")
    period(owner, {"mode": "fixed", "fixed_times": [hour]}, zone=zone, start_date=day)
    clock((datetime.fromisoformat(first) - timedelta(seconds=1)).isoformat())
    assert hours(owner) == []
    assert read(owner)["refresh_after_ms"] == 1_000
    clock(first)
    assert hours(owner) == [hour]
    clock(later)
    assert hours(owner) == [hour]


def test_untimed_tracks_both_day_boundaries_and_legacy_device_zone(clock):
    owner = user("avisos-sin-hora")
    period(
        owner,
        {"mode": "untimed"},
        zone="America/St_Johns",
        start_date="2009-11-01",
        end_date="2009-11-01",
    )
    for instant, expected in (
        ("2009-11-01T02:29:59", []),
        ("2009-11-01T02:30:59", [None]),
        ("2009-11-01T02:31:00", []),
        ("2009-11-01T03:29:59", []),
    ):
        clock(instant)
        assert hours(owner) == expected
        if instant.endswith(":59"):
            assert read(owner)["refresh_after_ms"] == 1_000
    clock("2009-11-01T03:30:00")
    assert hours(owner) == [None]

    legacy = user("avisos-antiguos")
    program(
        api(legacy),
        legacy,
        new_medication={"name": "Ficha anterior ficticia"},
        end_date="2026-12-02",
    )
    clock("2026-12-03T00:59:00")
    assert hours(legacy, zone="UTC") == []
    assert hours(legacy, zone="America/Santiago") == [None]
    clock("2026-12-03T03:00:00")
    assert hours(legacy, zone="America/Santiago") == []


def test_schedule_edit_term_and_number_of_reads(clock):
    owner = user("avisos-cambios")
    clock("2026-12-02T12:00:00")
    _, path = period(owner, {"mode": "fixed", "fixed_times": ["12:00"]})
    assert (
        post(
            owner,
            path + "schedule/",
            {
                "effective_date": "2026-12-02",
                "version": 1,
                "operation_id": str(uuid.uuid4()),
                "schedule": {"mode": "fixed", "fixed_times": ["20:00"]},
            },
        ).status_code
        == 200
    )
    assert hours(owner) == []
    assert (
        post(owner, path, period_fields(version=2, end_date="2026-12-02")).status_code
        == 200
    )
    clock("2026-12-03T20:00:00")
    with CaptureQueriesContext(connection) as single:
        assert hours(owner) == []
    for _ in range(4):
        period(owner, {"mode": "untimed"})
    with CaptureQueriesContext(connection) as multiple:
        assert hours(owner) == [None] * 4
    assert len(single) == len(multiple)


def test_read_is_coherent_when_a_ficha_is_archived_during_projection(
    clock, monkeypatch
):
    owner = user("avisos-proyeccion")
    receipt, _ = period(owner, {"mode": "untimed"})
    medication = MedicationPeriod.objects.get(pk=receipt["period_id"]).medication
    original = notifications.daily_medication

    def after_read(*args):
        medications.delete_medication(owner, medication.pk, medication.version)
        return original(*args)

    monkeypatch.setattr(notifications, "daily_medication", after_read)
    assert hours(owner) == [None]
    assert hours(owner) == []


def test_session_account_and_strict_query(clock):
    owner, other = user("avisos-privados"), user("avisos-otra-cuenta")
    period(owner, {"mode": "untimed"})
    header = {"HTTP_X_NOTIFICATIONS_ACCOUNT": str(owner.pk)}
    assert hours(owner) == [None] and hours(other) == []
    for response, status in (
        (api(other).get(URL, {"time_zone": "UTC"}, **header), 409),
        (APIClient().get(URL, {"time_zone": "UTC"}, **header), 403),
        (api(owner).get(URL + "?time_zone=UTC&time_zone=UTC", **header), 400),
        (api(owner).get(URL + "?time_zone=UTC&owner=1", **header), 400),
        (api(owner).get(URL, {"time_zone": "Zona/Ficticia"}, **header), 400),
        (api(owner).get(URL, {"time_zone": "UTC"}), 400),
    ):
        assert response.status_code == status
        assert response["Cache-Control"] == "no-store"
        assert "medications" not in response.json()
