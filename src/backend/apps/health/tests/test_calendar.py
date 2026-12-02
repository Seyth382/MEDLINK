import uuid
from concurrent.futures import ThreadPoolExecutor
from datetime import UTC, datetime
from threading import Barrier
from types import SimpleNamespace

import pytest
from django.db import OperationalError, close_old_connections, connection
from django.db.migrations.executor import MigrationExecutor
from django.test.utils import CaptureQueriesContext
from rest_framework.test import APIClient

from apps.health import appointments, calendar_service, medications
from apps.health.models import (
    CalendarOperation,
    HealthSummaryVisibility,
    MedicationIntake,
    MedicationPeriod,
    TreatmentMedication,
)

from .test_appointments import create, detail_url, receipt_url
from .test_medications import add, treatment
from .test_treatments import api, user

pytestmark = pytest.mark.django_db
URL = "/api/calendar/"
APPOINTMENTS = "/api/appointments/"
MEDICATIONS = "/api/history/medications/"
TREATMENTS = "/api/history/treatments/"
PERIODS = URL + "medication-periods/"
DAY = URL + "day/"
MONTH = URL + "month/"
TODAY = "2026-12-02"


@pytest.fixture
def clock(monkeypatch):
    now = [datetime(2026, 12, 2, 13, tzinfo=UTC)]
    for module in (appointments, calendar_service):
        monkeypatch.setattr(module, "timezone", SimpleNamespace(now=lambda: now[0]))
    return now


def header(owner):
    return {"HTTP_X_CALENDAR_ACCOUNT": str(owner.pk)}


def read_day(client, owner, date=TODAY, zone="America/Santiago"):
    return client.get(DAY, {"date": date, "time_zone": zone}, **header(owner))


def read_month(client, owner, month="2026-12"):
    return client.get(MONTH, {"month": month}, **header(owner))


def period_fields(**values):
    return {
        "operation_id": str(uuid.uuid4()),
        "start_date": TODAY,
        "end_date": None,
        **values,
    }


def write(client, owner, path, fields, **options):
    return client.post(path, fields, format="json", **header(owner), **options)


def program(client, owner, **values):
    response = write(client, owner, PERIODS, period_fields(**values))
    assert response.status_code == 201, response.json()
    return response.json()


def intake_fields(version, date=TODAY, *, taken=True, zone="America/Santiago"):
    return {
        "operation_id": str(uuid.uuid4()),
        "version": version,
        "local_date": date,
        "time_zone": zone,
        "taken": taken,
    }


def operation_url(receipt):
    return f"{URL}operations/{receipt['operation_id']}/"


def test_calendar_reuses_appointments_and_keeps_past_separate(clock):
    owner = user("calendar-appointments")
    client = api(owner)
    late = create(client, title="Consulta tardía ficticia", local_time="12:00")
    early = create(
        client,
        title="Consulta temprana ficticia",
        local_time="08:00",
        time_zone="America/Los_Angeles",
    )
    no_time = create(client, title="Consulta sin hora ficticia")
    tie = create(client, title="Consulta empatada ficticia", local_time="12:00")
    result = read_day(client, owner)
    assert result.status_code == 200 and result["Cache-Control"] == "no-store"
    expected = [
        early["appointment_id"],
        *sorted([late["appointment_id"], tie["appointment_id"]]),
        no_time["appointment_id"],
    ]
    assert [item["id"] for item in result.json()["appointments"]] == expected
    assert result.json()["appointments"][0]["time_zone"] == "America/Los_Angeles"
    assert result.json()["appointments"][-1]["local_time"] is None
    summary = client.get(APPOINTMENTS + "summary/").json()["results"]
    assert summary[0]["id"] in expected[1:3]
    edit = {
        "title": "Reprogramada ficticia",
        "version": 1,
        "local_date": "2027-01-03",
        "local_time": "12:30",
        "operation_id": str(uuid.uuid4()),
    }
    assert client.post(detail_url(early), edit, format="json").status_code == 200
    assert [
        row["id"] for row in read_day(client, owner).json()["appointments"]
    ] == expected[1:]
    assert read_month(client, owner, "2027-01").json()["days"][2]["has_appointments"]
    assert (
        read_day(client, owner, "2027-01-03").json()["appointments"][0]["local_time"]
        == "12:30"
    )
    assert (
        client.post(
            detail_url(early) + "withdraw/",
            {"version": 2, "operation_id": str(uuid.uuid4())},
            format="json",
        ).status_code
        == 200
    )
    assert not read_month(client, owner, "2027-01").json()["days"][2][
        "has_appointments"
    ]
    clock[0] = datetime(2026, 12, 3, 3, tzinfo=UTC)
    assert all(row["is_past"] for row in read_day(client, owner).json()["appointments"])
    assert client.get(APPOINTMENTS + "summary/").json() == {"results": []}


def test_inclusive_ranges_nonoverlap_and_local_dates(clock):
    owner = user("calendar-periods")
    client = api(owner)
    group = treatment(owner)
    existing = add(client, group).json()
    assert read_day(client, owner).json()["medications"] == []
    program(
        client,
        owner,
        medication_id=existing["id"],
        start_date="2024-02-28",
        end_date="2024-02-29",
    )
    program(
        client,
        owner,
        medication_id=existing["id"],
        start_date="2024-03-01",
        end_date="2024-03-01",
    )
    days = read_month(client, owner, "2024-02").json()["days"]
    assert [item["date"] for item in days if item["has_medications"]] == [
        "2024-02-28",
        "2024-02-29",
    ]
    row = read_day(client, owner, "2024-03-01").json()["medications"][0]
    assert row["status"] == "unrecorded" and row["treatment_name"] == group.name
    assert read_day(client, owner, "2024-03-02").json()["medications"] == []
    overlap = write(
        client,
        owner,
        PERIODS,
        period_fields(
            medication_id=existing["id"],
            start_date="2024-02-29",
            end_date="2024-03-02",
        ),
    )
    assert overlap.status_code == 409 and overlap.json()["code"] == "period_overlap"
    invalid = write(
        client,
        owner,
        PERIODS,
        period_fields(
            medication_id=existing["id"],
            end_date="2024-01-01",
        ),
    )
    assert invalid.status_code == 400 and "end_date" in invalid.json()["errors"]
    assert MedicationPeriod.objects.count() == 2
    for month, length in (("0001-01", 31), ("9999-12", 31), ("2026-11", 30)):
        assert len(read_month(client, owner, month).json()["days"]) == length


def test_intake_revision_future_and_timezone(clock):
    owner = user("calendar-intakes")
    client = api(owner)
    clock[0] = datetime(2026, 12, 2, 1, tzinfo=UTC)
    group = treatment(owner)
    period = program(
        client,
        owner,
        new_medication={
            "name": "Medicamento ficticio",
            "treatment_id": str(group.pk),
        },
    )
    item = client.get(MEDICATIONS).json()["results"][0]
    assert item["name"] == "Medicamento ficticio" and item["treatment"]["id"] == str(
        group.pk
    )
    path = f"{PERIODS}{period['period_id']}/"
    before = read_day(client, owner).json()
    assert (
        before["today"] == "2026-12-01"
        and before["medications"][0]["status"] == "scheduled"
    )
    assert read_month(client, owner, "2027-01").json()["days"][-1]["has_medications"]
    rejected = write(client, owner, path + "intake/", intake_fields(1))
    assert rejected.status_code == 400 and "local_date" in rejected.json()["errors"]
    command = intake_fields(1, zone="UTC")
    mark = write(client, owner, path + "intake/", command).json()
    assert mark["resulting_version"] == 2
    assert write(client, owner, path + "intake/", command).json() == mark
    assert client.get(operation_url(mark), **header(owner)).json() == mark
    replay_conflict = write(
        client, owner, path + "intake/", {**command, "taken": False}
    )
    assert replay_conflict.json()["code"] == "operation_conflict"
    assert MedicationIntake.objects.count() == 1
    taken = read_day(client, owner).json()["medications"][0]
    assert taken["status"] == "taken" and taken["recorded_at"].endswith("Z")
    stale = write(client, owner, path, period_fields(version=1, end_date=TODAY))
    assert stale.json()["code"] == "version_conflict"
    cut = write(
        client,
        owner,
        path,
        period_fields(
            version=2,
            start_date="2026-12-03",
        ),
    )
    assert cut.status_code == 409 and cut.json()["code"] == "intakes_outside_period"
    assert read_day(client, owner).json()["medications"][0] == taken
    ended = write(client, owner, path, period_fields(version=2, end_date=TODAY)).json()
    assert ended["resulting_version"] == 3
    assert read_day(client, owner, "2026-12-03").json()["medications"] == []
    removal = write(
        client, owner, path + "intake/", intake_fields(3, taken=False)
    ).json()
    assert removal["resulting_version"] == 4
    assert (
        read_day(client, owner, zone="UTC").json()["medications"][0]["status"]
        == "unrecorded"
    )


def test_deletion_preserves_only_recorded_days_and_corrects_distinct_marks(clock):
    owner = user("calendar-delete")
    client = api(owner)
    group = treatment(owner)
    for name in ("Producto ficticio", "Sin toma ficticia", "Producto ficticio"):
        entry = add(client, group, name).json()
        period = program(client, owner, medication_id=entry["id"])
        path = f"{PERIODS}{period['period_id']}/intake/"
        if name == "Producto ficticio":
            mark = write(client, owner, path, intake_fields(1)).json()
        assert (
            client.post(
                f"{MEDICATIONS}{entry['id']}/deletion/",
                {"version": entry["version"]},
                format="json",
            ).status_code
            == 204
        )
        assert client.get(operation_url(period), **header(owner)).json() == period
    with CaptureQueriesContext(connection) as queries:
        days = read_month(client, owner).json()["days"]
    assert sum("health_medicationperiod" in query["sql"] for query in queries) == 1
    assert [day["date"] for day in days if day["has_medications"]] == [TODAY]
    entries = read_day(client, owner).json()["medications"]
    assert len(entries) == 2
    assert {row["name"] for row in entries} == {"Producto ficticio"}
    assert {row["treatment_name"] for row in entries} == {group.name}
    assert all(row["archived"] and row["recorded_at"] for row in entries)
    assert not read_day(client, owner, "2026-12-03").json()["medications"]
    assert mark["period_id"] in {row["period_id"] for row in entries}
    closed_path = f"{PERIODS}{entries[0]['period_id']}/intake/"
    blocked = write(client, owner, closed_path, intake_fields(3))
    assert blocked.status_code == 409 and blocked.json()["code"] == "period_archived"
    assert (
        write(client, owner, closed_path, intake_fields(3, taken=False)).status_code
        == 200
    )
    assert read_day(client, owner).json()["medications"] == [entries[1]]
    cleared = MedicationPeriod.objects.get(pk=entries[0]["period_id"])
    assert not cleared.archived_name and not cleared.archived_treatment_name


def test_account_precondition_with_replaced_session_and_valid_csrf(clock):
    owner, other = user("calendar-owner"), user("calendar-other")
    HealthSummaryVisibility.objects.create(owner=owner)
    owner_api = api(owner)
    private = add(owner_api, treatment(owner)).json()
    period = program(owner_api, owner, medication_id=private["id"])
    command = period_fields(new_medication={"name": "Alta ficticia pendiente"})
    guest = APIClient().get(MONTH, {"month": "2026-12"}, **header(owner))
    assert guest.status_code == 403 and guest.json()["code"] == "session_required"
    client = APIClient(enforce_csrf_checks=True)
    client.force_login(owner)
    token = client.get("/api/auth/csrf/").json()["csrf_token"]
    assert client.get(MONTH, {"month": "2026-12"}).status_code == 400
    assert write(client, owner, PERIODS, command).json()["code"] == "csrf_failed"
    assert (
        write(client, owner, PERIODS, command, HTTP_X_CSRFTOKEN=token).status_code
        == 201
    )
    client.logout()
    client.force_login(other)
    add(api(other), treatment(other), "Ficha ajena ficticia")
    renewed = client.get("/api/auth/csrf/").json()["csrf_token"]
    for result in (
        read_day(client, owner),
        read_month(client, owner),
        client.get(MEDICATIONS, **header(owner)),
        client.get(TREATMENTS, **header(owner)),
        client.get(operation_url(period), **header(owner)),
        write(client, owner, PERIODS, command, HTTP_X_CSRFTOKEN=renewed),
    ):
        assert result.status_code == 409 and result.json()["code"] == "account_changed"
        assert (
            set(result.json()) == {"code", "message"}
            and result["Cache-Control"] == "no-store"
        )
    assert client.get(operation_url(period), **header(other)).status_code == 404
    denied = write(
        client,
        other,
        PERIODS,
        period_fields(medication_id=private["id"]),
        HTTP_X_CSRFTOKEN=renewed,
    )
    assert denied.status_code == 404
    assert not read_day(client, other).json()["medications"]
    assert not CalendarOperation.objects.filter(owner=other).exists()
    assert TreatmentMedication.objects.filter(owner=other).count() == 1


def test_strict_inputs_and_transaction_rollback(clock, monkeypatch):
    owner = user("calendar-failure")
    client = api(owner)
    refs = period_fields(new_medication={"name": "Ficha ficticia"})
    for query in (
        "month=2026-12&month=2026-11",
        "month=2026-13",
        "month=2026-12&owner=1",
    ):
        assert client.get(MONTH + "?" + query, **header(owner)).status_code == 400
    assert read_day(client, owner, zone="Inventada/Zona").status_code == 400
    assert write(client, owner, PERIODS, period_fields()).status_code == 400
    with monkeypatch.context() as patch:

        def unavailable(*_args, **_kwargs):
            raise OperationalError("error ficticio")

        patch.setattr(CalendarOperation.objects, "create", unavailable)
        assert write(client, owner, PERIODS, refs).status_code == 503
        patch.setattr(calendar_service, "calendar_day", unavailable)
        assert read_day(client, owner).status_code == 503
    assert (
        not TreatmentMedication.objects.exists()
        and not MedicationPeriod.objects.exists()
    )
    assert not CalendarOperation.objects.exists()
    period = write(client, owner, PERIODS, refs).json()
    path = f"{PERIODS}{period['period_id']}/intake/"
    assert (
        write(client, owner, path, {**intake_fields(1), "taken": "true"}).status_code
        == 400
    )


@pytest.mark.django_db(transaction=True)
def test_concurrent_commands_under_owner_lock(clock):
    owner = user("calendar-race")
    client = api(owner)
    ficha = add(client, None).json()
    same = period_fields(medication_id=ficha["id"])

    def race(*actions):
        barrier = Barrier(len(actions), timeout=10)

        def run(action):
            close_old_connections()
            try:
                local = api(owner)
                barrier.wait()
                return action(local)
            finally:
                close_old_connections()

        with ThreadPoolExecutor(len(actions)) as pool:
            return list(pool.map(run, actions))

    def replay(local):
        return write(local, owner, PERIODS, same)

    def competing(local):
        return write(local, owner, PERIODS, period_fields(medication_id=ficha["id"]))

    outcomes = race(replay, replay)
    assert sorted(result.status_code for result in outcomes) == [200, 201]
    assert outcomes[0].json() == outcomes[1].json()
    assert sorted(result.status_code for result in race(replay, competing)) == [
        200,
        409,
    ]
    period_id = outcomes[0].json()["period_id"]
    path = f"{PERIODS}{period_id}/"

    def mark(local):
        return write(local, owner, path + "intake/", intake_fields(1))

    def change(local):
        return write(
            local,
            owner,
            path,
            period_fields(
                version=1,
                start_date="2026-12-03",
            ),
        )

    def delete(local):
        return local.post(
            f"{MEDICATIONS}{ficha['id']}/deletion/", {"version": 1}, format="json"
        )

    marked, edited, deleted = race(mark, change, delete)
    assert deleted.status_code == 204
    assert (marked.status_code, edited.status_code) in {
        (200, 409),
        (409, 200),
        (409, 409),
    }
    assert MedicationIntake.objects.filter(period_id=period_id).count() == int(
        marked.status_code == 200
    )
    assert MedicationPeriod.objects.get(pk=period_id).medication_id is None


@pytest.mark.django_db(transaction=True)
def test_additive_migration_keeps_previous_appointments_and_medication_receipts(clock):
    executor = MigrationExecutor(connection)
    current = executor.loader.graph.leaf_nodes()
    baseline = [("health", "0010_personal_appointments")]
    executor.migrate(baseline)
    try:
        owner = user("calendar-migration")
        client = api(owner)
        old = create(client, local_time="12:00")
        medication, _ = medications.create_medication(
            owner,
            "Ficha previa ficticia",
            None,
            uuid.uuid4(),
        )
        MigrationExecutor(connection).migrate(current)
        assert client.get(receipt_url(old)).json() == old
        assert (
            read_day(client, owner).json()["appointments"][0]["id"]
            == old["appointment_id"]
        )
        result = client.get(f"{MEDICATIONS}creation/{medication.creation_id}/").json()
        assert result["id"] == str(medication.pk)
        assert not read_day(client, owner).json()["medications"]
        program(client, owner, medication_id=result["id"])
        assert (
            read_day(client, owner).json()["medications"][0]["name"] == medication.name
        )
    finally:
        MigrationExecutor(connection).migrate(current)
