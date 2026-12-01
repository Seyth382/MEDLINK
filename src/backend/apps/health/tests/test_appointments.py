import uuid
from concurrent.futures import ThreadPoolExecutor
from datetime import UTC, date, datetime, time
from threading import Barrier
from types import SimpleNamespace

import pytest
from django.db import OperationalError, close_old_connections, connection
from django.test.utils import CaptureQueriesContext
from rest_framework.exceptions import ValidationError
from rest_framework.test import APIClient

from apps.health import appointments
from apps.health.appointment_dates import schedule_limit
from apps.health.models import (
    AppointmentOperation,
    HealthSummaryVisibility,
    PersonalAppointment,
)
from apps.sharing.models import DocumentAccess

from .history_data import make_document
from .test_treatments import api, user

URL = "/api/appointments/"
pytestmark = pytest.mark.django_db


@pytest.fixture
def clock(monkeypatch):
    now = [datetime(2026, 12, 2, 8, tzinfo=UTC)]
    monkeypatch.setattr(appointments, "timezone", SimpleNamespace(now=lambda: now[0]))
    return now


def payload(**fields):
    return {
        "title": "  Control ficticio  ",
        "local_date": "2026-12-02",
        "time_zone": "America/Santiago",
        "operation_id": str(uuid.uuid4()),
        **fields,
    }


def create(client, **fields):
    response = client.post(URL, payload(**fields), format="json")
    assert response.status_code == 201, response.data
    return response.json()


def receipt_url(operation):
    return f"{URL}operations/{operation['operation_id']}/"


def detail_url(operation):
    return f"{URL}{operation['appointment_id']}/"


def test_calendar_boundaries_and_dst():
    assert schedule_limit(date(2026, 9, 5), None, "America/Santiago") == (
        datetime(2026, 9, 6, 4, tzinfo=UTC),
        None,
    )
    assert schedule_limit(date(2026, 9, 6), None, "America/Santiago") == (
        datetime(2026, 9, 7, 3, tzinfo=UTC),
        None,
    )
    assert schedule_limit(date(2009, 11, 1), time(0, 0), "America/St_Johns") == (
        datetime(2009, 11, 1, 2, 30, tzinfo=UTC),
        -9000,
    )
    assert schedule_limit(date(2009, 10, 31), None, "America/St_Johns") == (
        datetime(2009, 11, 1, 3, 30, tzinfo=UTC),
        None,
    )
    assert schedule_limit(date(2026, 11, 1), time(1, 30), "America/New_York") == (
        datetime(2026, 11, 1, 5, 30, tzinfo=UTC),
        -14400,
    )
    with pytest.raises(ValidationError, match="Esa hora no existe"):
        schedule_limit(date(2026, 9, 6), time(0, 30), "America/Santiago")
    with pytest.raises(ValidationError, match="Esa fecha no existe"):
        schedule_limit(date(2011, 12, 30), None, "Pacific/Apia")
    with pytest.raises(ValidationError, match="Esa fecha no existe"):
        schedule_limit(date(2011, 12, 30), time(14, 30), "Pacific/Apia")


def test_utc_order_same_agenda_summary_and_last_instant_of_date(clock):
    client = api(user("appointment-order"))
    santiago = create(
        client, title="Santiago ficticia", local_time="12:00", location="Lugar ficticio"
    )
    los_angeles = create(
        client,
        title="Los Ángeles ficticia",
        local_time="09:00",
        time_zone="America/Los_Angeles",
    )
    no_time = create(client, title="Día ficticio")
    create(client, title="Cuarta ficticia", local_date="2026-12-03")

    result = client.get(URL).json()["results"]
    assert [item["id"] for item in result[:3]] == [
        item["appointment_id"] for item in (santiago, los_angeles, no_time)
    ]
    summary = client.get(URL + "summary/").json()["results"]
    assert [item["id"] for item in summary] == [item["id"] for item in result[:3]]
    assert set(summary[0]) == {"id", "title", "local_date", "local_time", "time_zone"}
    assert (
        result[0]["local_time"] == "12:00" and result[0]["location"] == "Lugar ficticio"
    )
    assert result[1]["time_zone"] == "America/Los_Angeles"
    assert result[2]["local_time"] is None

    clock[0] = datetime(2026, 12, 2, 15, tzinfo=UTC)
    assert client.get(detail_url(santiago)).status_code == 404
    assert (
        client.get(URL + "summary/").json()["results"][0]["id"]
        == los_angeles["appointment_id"]
    )
    clock[0] = datetime(2026, 12, 3, 2, 59, 59, tzinfo=UTC)
    assert client.get(detail_url(no_time)).status_code == 200
    clock[0] = datetime(2026, 12, 3, 3, tzinfo=UTC)
    assert client.get(detail_url(no_time)).status_code == 404


@pytest.mark.parametrize(
    ("inputs", "field"),
    [
        ({"title": "   "}, "title"),
        ({"title": "A" * 161}, "title"),
        ({"professional": 8}, "professional"),
        ({"local_date": "2026-2-2"}, "local_date"),
        ({"local_date": "2026-12-01", "local_time": "14:00"}, "local_date"),
        ({"local_time": "04:00"}, "local_time"),
        ({"local_time": "6:00"}, "local_time"),
        ({"time_zone": "Bad/Zone"}, "time_zone"),
        ({"operation_id": 3}, "operation_id"),
        ({"owner": 11}, "non_field_errors"),
    ],
)
def test_field_validation_and_no_partial_create(clock, inputs, field):
    response = api(user("appointment-invalid")).post(
        URL, payload(**inputs), format="json"
    )
    assert response.status_code == 400 and field in response.json()["errors"]
    assert not PersonalAppointment.objects.exists()
    assert not AppointmentOperation.objects.exists()


def test_pagination_ties_and_availability(clock, monkeypatch):
    client = api(user("appointment-pages"))
    assert client.get(URL).json() == {
        "count": 0,
        "results": [],
        "next": None,
        "previous": None,
    }
    ids = [create(client)["appointment_id"] for _ in range(21)]
    with CaptureQueriesContext(connection) as queries:
        first = client.get(URL + "?page=1").json()
    assert (
        len(
            [
                query
                for query in queries
                if '"health_personalappointment"' in query["sql"]
            ]
        )
        == 1
    )
    second = client.get(URL + "?page=2").json()
    assert first["count"] == second["count"] == 21
    assert [item["id"] for item in first["results"] + second["results"]] == sorted(ids)
    for query in ("page=3", "page=0", "page=1&page=2"):
        assert client.get(URL + "?" + query).json()["code"] == "invalid_page"

    def unavailable(_):
        raise OperationalError("indisponibilidad ficticia")

    monkeypatch.setattr(appointments, "upcoming_appointments", unavailable)
    for url in (URL, URL + "summary/", f"{URL}{ids[0]}/"):
        response = client.get(url)
        assert response.status_code == 503 and response.json()["code"] == "unavailable"


def test_private_reads_writes_and_operation_receipts(clock):
    owner, other, staff = (
        user("appointment-owner"),
        user("appointment-other"),
        user("appointment-staff"),
    )
    staff.is_staff = staff.is_superuser = True
    staff.save()
    HealthSummaryVisibility.objects.create(owner=owner)
    DocumentAccess.objects.create(
        document=make_document(owner),
        recipient=other,
        granted_at=clock[0],
        updated_at=clock[0],
        owner_reference={},
        recipient_reference={},
    )

    session = APIClient(enforce_csrf_checks=True)
    session.force_login(owner)
    assert session.post(URL, payload(), format="json").json()["code"] == "csrf_failed"
    token = session.get("/api/auth/csrf/").json()["csrf_token"]
    response = session.post(URL, payload(), format="json", HTTP_X_CSRFTOKEN=token)
    assert response.status_code == 201 and response["Cache-Control"] == "no-store"
    created = response.json()
    assert session.get(receipt_url(created)).json() == created
    assert session.get(detail_url(created)).json()["title"] == "Control ficticio"
    empty = {"results": []}
    for account in (other, staff):
        client = APIClient()
        client.force_login(account)
        assert client.get(URL + f"?owner={owner.pk}").json()["count"] == 0
        assert client.get(URL + "summary/").json() == empty
        for url in (detail_url(created), receipt_url(created)):
            missing = client.get(url)
            assert missing.status_code == 404 and missing.json()["code"] == "not_found"
        command = {
            "title": "Cruce ficticio",
            "local_date": "2026-12-04",
            "version": 1,
            "operation_id": str(uuid.uuid4()),
        }
        assert (
            client.post(detail_url(created), command, format="json").status_code == 404
        )
        command = {
            "version": command["version"],
            "operation_id": command["operation_id"],
        }
        assert (
            client.post(
                detail_url(created) + "withdraw/", command, format="json"
            ).status_code
            == 404
        )
    owner.is_active = False
    owner.save(update_fields=["is_active"])
    for client in (session, APIClient()):
        assert client.get(URL).json()["code"] == "session_required"


def test_replay_keeps_version_zone_and_resource_identity(clock):
    owner = user("appointment-replay")
    client = api(owner)
    initial = payload()
    first = client.post(URL, initial, format="json").json()
    second = create(client)
    correction = {
        "title": "Actualizado",
        "local_date": "2026-12-02",
        "local_time": "13:00",
        "version": 1,
        "operation_id": str(uuid.uuid4()),
    }
    revised = client.post(detail_url(first), correction, format="json").json()
    assert revised["resulting_version"] == 2
    assert client.get(detail_url(first)).json()["time_zone"] == "America/Santiago"
    assert (
        client.post(detail_url(second), correction, format="json").json()["code"]
        == "operation_conflict"
    )
    altered = {**correction, "version": 2}
    assert (
        client.post(detail_url(first), altered, format="json").json()["code"]
        == "operation_conflict"
    )

    withdraw = {"version": 2, "operation_id": str(uuid.uuid4())}
    removed = client.post(
        detail_url(first) + "withdraw/", withdraw, format="json"
    ).json()
    assert removed["resulting_version"] == 3
    assert (
        client.post(detail_url(first) + "withdraw/", withdraw, format="json").json()
        == removed
    )
    assert client.post(detail_url(first), correction, format="json").json() == revised
    assert client.get(receipt_url(removed)).json() == removed
    assert client.get(detail_url(first)).status_code == 404
    assert (
        client.get(URL + "summary/").json()["results"][0]["id"]
        == second["appointment_id"]
    )

    clock[0] = datetime(2026, 12, 5, tzinfo=UTC)
    assert (
        client.post(URL, {**initial, "title": "Control ficticio"}, format="json").json()
        == first
    )
    assert client.get(receipt_url(first)).json() == first
    assert (
        client.post(URL, {**initial, "title": "Otro"}, format="json").json()["code"]
        == "operation_conflict"
    )
    assert PersonalAppointment.objects.filter(owner=owner).count() == 2


def test_write_rolls_back_if_receipt_fails(clock, monkeypatch):
    def fail(**_):
        raise OperationalError("error ficticio al guardar el comprobante")

    monkeypatch.setattr(AppointmentOperation.objects, "create", fail)
    client = api(user("appointment-rollback"))
    response = client.post(URL, payload(), format="json")
    assert response.status_code == 503
    assert not PersonalAppointment.objects.exists()
    assert not AppointmentOperation.objects.exists()


@pytest.mark.django_db(transaction=True)
def test_concurrent_commands_apply_one_version(clock):
    owner = user("appointment-race")
    item = create(api(owner))
    barrier = Barrier(2, timeout=10)

    def change(title):
        close_old_connections()
        try:
            client = api(owner)
            barrier.wait()
            response = client.post(
                detail_url(item),
                {
                    "operation_id": str(uuid.uuid4()),
                    "version": 1,
                    "title": title,
                    "local_date": "2026-12-03",
                },
                format="json",
            )
            return response.status_code
        finally:
            close_old_connections()

    with ThreadPoolExecutor(max_workers=2) as pool:
        assert sorted(pool.map(change, ["Cambio ficticio A", "Cambio ficticio B"])) == [
            200,
            409,
        ]
    assert PersonalAppointment.objects.get().version == 2
    assert AppointmentOperation.objects.count() == 2
