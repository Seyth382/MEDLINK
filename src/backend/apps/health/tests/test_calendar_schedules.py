import uuid
from concurrent.futures import ThreadPoolExecutor
from datetime import UTC, date, datetime
from threading import Barrier
from zoneinfo import ZoneInfo

import pytest
from django.db import close_old_connections, connection
from django.db.migrations.executor import MigrationExecutor

from apps.health import calendar_service, medications
from apps.health.appointments import request_digest
from apps.health.calendar_schedules import interval_slots
from apps.health.models import MedicationIntake, MedicationPeriod, MedicationSchedule

from .test_calendar import (
    DAY,
    MEDICATIONS,
    MONTH,
    PERIODS,
    TODAY,
    header,
    intake_fields,
    operation_url,
    period_fields,
)
from .test_calendar import (
    clock as clock,
)
from .test_treatments import api, user

pytestmark = pytest.mark.django_db
CONTRACT = {"HTTP_X_MEDLINK_CALENDAR_CONTRACT": "2"}


def post(owner, route, body, *, versioned=True, client=None):
    headers = header(owner)
    if versioned:
        headers.update(CONTRACT)
    return (client or api(owner)).post(route, body, format="json", **headers)


def create(owner, schedule, *, zone="UTC", **dates):
    body = period_fields(
        new_medication={"name": "Ficha " + uuid.uuid4().hex[:8]},
        time_zone=zone,
        schedule=schedule,
        **dates,
    )
    response = post(owner, PERIODS, body)
    assert response.status_code == 201, response.json()
    receipt = response.json()
    return receipt, f"{PERIODS}{receipt['period_id']}/"


def daily(owner, day=TODAY, *, zone="America/Santiago", v2=True):
    return api(owner).get(
        DAY,
        {"date": day, "time_zone": zone},
        **header(owner),
        **(CONTRACT if v2 else {}),
    )


def intakes(owner, day=TODAY, **options):
    response = daily(owner, day, **options)
    assert response.status_code == 200, response.json()
    return response.json()["medications"][0]["intakes"]


def hours(rows):
    return [row["local_time"] for row in rows]


def track(owner, path, version, key, *, day=TODAY, taken=True):
    return post(
        owner,
        path + "intake/",
        {
            **intake_fields(version, day, taken=taken),
            "occurrence_key": key,
        },
    )


def month_days(owner):
    response = api(owner).get(MONTH, {"month": "2026-12"}, **header(owner))
    assert response.status_code == 200, response.json()
    return {day["date"] for day in response.json()["days"] if day["has_medications"]}


def test_fixed_times_independent_marks_and_archiving(clock):
    owner = user("hours-fixed")
    invalid = post(
        owner,
        PERIODS,
        period_fields(
            new_medication={"name": "Inválido"},
            time_zone="UTC",
            schedule={"mode": "fixed", "fixed_times": ["12:00", "12:00"]},
        ),
    )
    assert invalid.status_code == 400
    assert "fixed_times" in invalid.json()["errors"]["schedule"]
    _, path = create(owner, {"mode": "fixed", "fixed_times": ["20:00", "12:00"]})
    assert hours(intakes(owner)) == ["12:00", "20:00"]
    assert hours(intakes(owner, "2026-12-03")) == ["12:00", "20:00"]
    assert {row["status"] for row in intakes(owner, "2026-12-03")} == {"scheduled"}
    assert daily(owner, v2=False).json()["code"] == "calendar_refresh_required"
    legacy = post(owner, path + "intake/", intake_fields(1), versioned=False)
    assert legacy.json()["code"] == "calendar_refresh_required"
    body = {**intake_fields(1), "occurrence_key": "fixed:12:00"}
    first = post(owner, path + "intake/", body).json()
    assert first["occurrence_key"] == "fixed:12:00" and first["local_date"] == TODAY
    assert post(owner, path + "intake/", body).json() == first
    assert [row["status"] for row in intakes(owner)] == ["taken", "unrecorded"]
    assert track(owner, path, 2, "fixed:20:00").status_code == 200
    assert MedicationIntake.objects.count() == 2
    assert track(owner, path, 3, "fixed:12:00", taken=False).status_code == 200
    assert [row["status"] for row in intakes(owner)] == ["unrecorded", "taken"]
    assert track(owner, path, 4, "fixed:12:00").status_code == 200
    client = api(owner)
    ficha = client.get(MEDICATIONS).json()["results"][0]
    assert (
        client.post(
            f"{MEDICATIONS}{ficha['id']}/deletion/", {"version": 1}, format="json"
        ).status_code
        == 204
    )
    assert month_days(owner) == {TODAY}
    assert hours(intakes(owner)) == ["12:00", "20:00"]
    assert track(owner, path, 6, "fixed:20:00", taken=False).status_code == 200
    assert hours(intakes(owner)) == ["12:00"]


def test_interval_crosses_days_and_months_without_empty_indicators(clock):
    owner = user("hours-interval")
    create(
        owner,
        {"mode": "interval", "interval_hours": 36, "first_time": "20:00"},
        end_date="2026-12-04",
    )
    assert hours(intakes(owner)) == ["20:00"]
    assert not intakes(owner, "2026-12-03")
    assert hours(intakes(owner, "2026-12-04")) == ["08:00"]
    assert month_days(owner) == {"2026-12-02", "2026-12-04"}

    another = user("hours-cross")
    create(
        another,
        {"mode": "interval", "interval_hours": 8, "first_time": "12:00"},
        start_date="2026-12-31",
        end_date="2027-01-01",
    )
    assert hours(intakes(another, "2026-12-31")) == ["12:00", "20:00"]
    assert hours(intakes(another, "2027-01-01")) == ["04:00", "12:00", "20:00"]
    assert daily(another, "2027-01-02").json()["medications"] == []

    five = user("hours-five")
    create(five, {"mode": "interval", "interval_hours": 5, "first_time": "12:00"})
    assert hours(intakes(five, "2026-12-03")) == [
        "03:00",
        "08:00",
        "13:00",
        "18:00",
        "23:00",
    ]


def test_schedule_changes_respect_marks_versions_and_ownership(clock):
    owner, other = user("hours-change"), user("hours-other")
    _, path = create(
        owner, {"mode": "fixed", "fixed_times": ["12:00"]}, start_date="2026-12-01"
    )
    assert track(owner, path, 1, "fixed:12:00").status_code == 200
    body = {
        "effective_date": TODAY,
        "version": 2,
        "operation_id": str(uuid.uuid4()),
        "schedule": {"mode": "fixed", "fixed_times": ["20:00"]},
    }
    blocked = post(owner, path + "schedule/", body)
    assert blocked.status_code == 409 and blocked.json()["last_recorded_date"] == TODAY
    assert post(other, path + "schedule/", body).status_code == 404
    assert (
        post(
            owner,
            path + "schedule/",
            body,
            client=_csrf_client(owner),
        ).json()["code"]
        == "csrf_failed"
    )
    adjusted = {**body, "effective_date": "2026-12-03"}
    receipt = post(owner, path + "schedule/", adjusted).json()
    assert post(owner, path + "schedule/", adjusted).json() == receipt
    assert hours(intakes(owner, "2026-12-01")) == ["12:00"]
    assert intakes(owner)[0]["status"] == "taken"
    assert hours(intakes(owner, "2026-12-03")) == ["20:00"]
    assert track(owner, path, 2, "fixed:12:00").json()["code"] == "version_conflict"
    assert (
        api(other).get(operation_url(receipt), **header(other), **CONTRACT).status_code
        == 404
    )


def _csrf_client(owner):
    from rest_framework.test import APIClient

    client = APIClient(enforce_csrf_checks=True)
    client.force_login(owner)
    return client


def test_zone_repeat_gap_and_calendar_extremes(clock):
    owner = user("hours-zone")
    first, _ = create(
        owner,
        {"mode": "interval", "interval_hours": 1, "first_time": "01:30"},
        zone="America/New_York",
        start_date="2026-11-01",
    )
    assert first["ambiguity_offset"] == -14400
    rows = intakes(owner, "2026-11-01", zone="Asia/Tokyo")
    repeats = [row for row in rows if row["local_time"] == "01:30"]
    assert [row["utc_offset_seconds"] for row in repeats] == [-14400, -18000]
    assert len({row["occurrence_key"] for row in repeats}) == 2
    invalid = post(
        owner,
        PERIODS,
        period_fields(
            new_medication={"name": "Primera hora inexistente"},
            time_zone="America/New_York",
            start_date="2026-03-08",
            schedule={"mode": "interval", "interval_hours": 1, "first_time": "02:30"},
        ),
    )
    assert (
        invalid.status_code == 400
        and "first_time" in invalid.json()["errors"]["schedule"]
    )

    for zone, day, anchor in [
        ("Etc/GMT+12", date.min, datetime(1, 1, 1, tzinfo=UTC)),
        ("Pacific/Kiritimati", date.max, datetime(9999, 12, 30, tzinfo=UTC)),
    ]:
        possible = list(
            interval_slots(
                {"anchor_utc": anchor, "interval_hours": 1}, day, day, ZoneInfo(zone)
            )
        )
        assert possible and {slot_day for slot_day, _ in possible} == {day}


def test_reprojected_instant_keeps_original_day_and_can_be_removed(clock, monkeypatch):
    owner = user("hours-reproject")
    _, path = create(
        owner,
        {"mode": "interval", "interval_hours": 24, "first_time": "23:30"},
        start_date="2026-12-01",
        end_date=TODAY,
    )
    key = intakes(owner, "2026-12-01")[0]["occurrence_key"]
    assert track(owner, path, 1, key, day="2026-12-01").status_code == 200
    original = calendar_service.validated_zone
    monkeypatch.setattr(
        calendar_service,
        "validated_zone",
        lambda name: ZoneInfo("Etc/GMT-1") if name == "UTC" else original(name),
    )
    assert month_days(owner) == {"2026-12-01"}
    assert not intakes(owner)
    assert intakes(owner, "2026-12-01")[0]["local_time"] == "23:30"
    result = track(owner, path, 2, key)
    assert result.status_code == 409 and result.json()["local_date"] == "2026-12-01"
    assert MedicationIntake.objects.count() == 1
    assert track(owner, path, 2, key, day="2026-12-01", taken=False).status_code == 200
    assert month_days(owner) == {TODAY}


@pytest.mark.django_db(transaction=True)
def test_mark_schedule_and_archive_serialize_for_a_timed_period(clock):
    owner = user("hours-concurrent")
    period, path = create(owner, {"mode": "fixed", "fixed_times": ["12:00", "20:00"]})
    ficha = api(owner).get(MEDICATIONS).json()["results"][0]
    barrier = Barrier(3, timeout=10)

    def mark(client):
        return post(
            owner,
            path + "intake/",
            {
                **intake_fields(1),
                "occurrence_key": "fixed:12:00",
            },
            client=client,
        )

    def schedule(client):
        return post(
            owner,
            path + "schedule/",
            {
                "operation_id": str(uuid.uuid4()),
                "version": 1,
                "effective_date": TODAY,
                "schedule": {"mode": "fixed", "fixed_times": ["21:00"]},
            },
            client=client,
        )

    def archive(client):
        return client.post(
            f"{MEDICATIONS}{ficha['id']}/deletion/", {"version": 1}, format="json"
        )

    def run(action):
        close_old_connections()
        try:
            client = api(owner)
            barrier.wait()
            return action(client).status_code
        finally:
            close_old_connections()

    with ThreadPoolExecutor(max_workers=3) as pool:
        marked, changed, archived = pool.map(run, (mark, schedule, archive))
    assert archived == 204
    assert (marked, changed) in {(200, 409), (409, 200), (409, 409)}
    stored = MedicationPeriod.objects.get(pk=period["period_id"])
    assert stored.medication_id is None
    if marked == 200:
        assert hours(intakes(owner)) == ["12:00"]
    else:
        assert daily(owner).json()["medications"] == []


@pytest.mark.django_db(transaction=True)
def test_migration_preserves_existing_rows_and_legacy_operation_digest(clock):
    owner = user("hours-migration")
    ficha, _ = medications.create_medication(
        owner, "Ficha ficticia", None, uuid.uuid4()
    )
    executor = MigrationExecutor(connection)
    latest = executor.loader.graph.leaf_nodes()
    baseline = [("health", "0011_calendar")]
    executor.migrate(baseline)
    try:
        old_apps = executor.loader.project_state(baseline).apps
        period_model = old_apps.get_model("health", "MedicationPeriod")
        intake_model = old_apps.get_model("health", "MedicationIntake")
        operation_model = old_apps.get_model("health", "CalendarOperation")
        active = period_model.objects.create(
            owner_id=owner.pk,
            medication_id=ficha.pk,
            start_date=TODAY,
            version=2,
        )
        archived = period_model.objects.create(
            owner_id=owner.pk,
            start_date=TODAY,
            version=3,
            archived_name="Archivado ficticio",
        )
        intake = intake_model.objects.create(period=active, local_date=TODAY)
        intake_model.objects.create(period=archived, local_date=TODAY)
        body = intake_fields(1)
        digest = request_digest(
            "intake",
            active.pk,
            1,
            {
                "local_date": date.fromisoformat(TODAY),
                "taken": True,
                "time_zone": body["time_zone"],
            },
        )
        operation_model.objects.create(
            owner_id=owner.pk,
            period=active,
            operation_id=body["operation_id"],
            action="intake",
            request_digest=digest,
            resulting_version=2,
        )
        MigrationExecutor(connection).migrate(latest)
        assert MedicationSchedule.objects.filter(mode="untimed").count() == 2
        assert (
            MedicationIntake.objects.get(pk=intake.pk).recorded_at == intake.recorded_at
        )
        rows = daily(owner).json()["medications"]
        assert len(rows) == 2 and {
            row["intakes"][0]["occurrence_key"] for row in rows
        } == {"untimed"}
        response = post(owner, f"{PERIODS}{active.pk}/intake/", body, versioned=False)
        assert response.status_code == 200 and response.json()["resulting_version"] == 2
        assert (
            api(owner).get(operation_url(response.json()), **header(owner)).json()
            == response.json()
        )
        created = post(
            owner,
            PERIODS,
            period_fields(new_medication={"name": "Alta anterior ficticia"}),
            versioned=False,
        )
        assert created.status_code == 201
        assert (
            MedicationSchedule.objects.get(period_id=created.json()["period_id"]).mode
            == "untimed"
        )
    finally:
        MigrationExecutor(connection).migrate(latest)


def test_interval_order_survives_clock_retreat_and_archiving(clock):
    owner = user("hours-casey")
    day = "2023-03-09"
    clock[0] = datetime(2023, 3, 10, 12, tzinfo=UTC)
    _, path = create(
        owner,
        {"mode": "interval", "interval_hours": 1, "first_time": "00:30"},
        zone="Antarctica/Casey",
        start_date=day,
        end_date=day,
    )
    slots = intakes(owner, day)
    assert [(slot["local_time"], slot["utc_offset_seconds"]) for slot in slots[:6]] == [
        ("00:30", 39600),
        ("01:30", 39600),
        ("02:30", 39600),
        ("00:30", 28800),
        ("01:30", 28800),
        ("02:30", 28800),
    ]
    assert track(owner, path, 1, slots[3]["occurrence_key"], day=day).status_code == 200
    assert track(owner, path, 2, slots[1]["occurrence_key"], day=day).status_code == 200
    refreshed = intakes(owner, day)
    keys = [slot["occurrence_key"] for slot in slots]
    assert [slot["occurrence_key"] for slot in refreshed] == keys
    assert [slot["status"] for slot in refreshed[:4]] == [
        "unrecorded",
        "taken",
        "unrecorded",
        "taken",
    ]
    client = api(owner)
    ficha = client.get(MEDICATIONS).json()["results"][0]
    assert (
        client.post(
            f"{MEDICATIONS}{ficha['id']}/deletion/", {"version": 1}, format="json"
        ).status_code
        == 204
    )
    assert [slot["occurrence_key"] for slot in intakes(owner, day)] == [
        keys[1],
        keys[3],
    ]
