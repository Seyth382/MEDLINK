import hashlib
import io
import uuid
from concurrent.futures import ThreadPoolExecutor
from threading import Barrier, Event
from unittest.mock import patch

import pytest
from django.contrib.auth import get_user_model
from django.core.files.base import ContentFile
from django.db import DatabaseError, IntegrityError, close_old_connections, transaction
from django.db.models.deletion import ProtectedError
from django.utils import timezone
from rest_framework.test import APIClient

from apps.documents.models import Document
from apps.documents.storage import private_storage
from apps.profiles.discovery import save_username
from apps.profiles.models import Profile
from apps.sharing.models import AccessOperation, DocumentAccess

pytestmark = pytest.mark.django_db
PASSWORD = "clave ficticia Compartir 738 Árbol"
RAW = b"original estrictamente ficticio"


@pytest.fixture(autouse=True)
def storage(settings, tmp_path):
    settings.PRIVATE_STORAGE_ROOT = tmp_path


@pytest.fixture
def people():
    users = []
    for index, name in enumerate(["titular", "destino", "tercera"]):
        user = get_user_model().objects.create_user(
            f"compartir{index}@example.test", PASSWORD
        )
        save_username(user, 0, uuid.uuid4(), name)
        Profile.objects.create(
            owner=user,
            display_name=f"Persona ficticia {index}",
            profession="Profesión declarada",
        )
        users.append(user)
    return users


@pytest.fixture
def document(people):
    return make_document(people[0])


def make_document(owner, raw=RAW):
    key = private_storage().save(f"ficticio/{uuid.uuid4()}", ContentFile(raw))
    return Document.objects.create(
        owner=owner,
        state="saved",
        digest=hashlib.sha256(raw).hexdigest(),
        title="Original ficticio",
        category="otro",
        original_name="ficticio.pdf",
        format="PDF",
        size=len(raw),
        storage_key=key,
        uploaded_at=timezone.now(),
    )


def api(user=None, csrf=False):
    client = APIClient(enforce_csrf_checks=csrf)
    if user and not csrf:
        client.force_authenticate(user)
    return client


def path(document, suffix):
    return f"/api/sharing/documents/{document.pk}/{suffix}/"


def values(version=0, **changes):
    return {
        "owner_username": "titular",
        "recipient_username": "destino",
        "version": version,
        "operation_id": str(uuid.uuid4()),
        **changes,
    }


def grant(document, owner, body=None):
    response = api(owner).post(path(document, "grant"), body or values(), format="json")
    assert response.status_code == 200, response.data
    return response.data


def revoke(owner, access, version, operation=None):
    return api(owner).post(
        f"/api/sharing/accesses/{access}/revoke/",
        {"version": version, "operation_id": operation or str(uuid.uuid4())},
        format="json",
    )


def test_selection_is_read_only_and_limits_identity(people, document):
    response = api(people[0]).post(
        path(document, "selection"), {"username": "@DESTINO"}, format="json"
    )
    assert response.status_code == 200, response.data
    assert response.data["version"] == 0 and response.data["access"] is None
    assert response.data["recipient"] == {
        "username": "destino",
        "display_name": "Persona ficticia 1",
        "profession": "Profesión declarada",
    }
    assert not DocumentAccess.objects.exists() and not AccessOperation.objects.exists()
    assert response["Cache-Control"] == "no-store"


def test_cycle_stable_uuid_history_noops_old_operations_and_conflicts(people, document):
    owner, recipient, other = people
    first_body = values()
    first = grant(document, owner, first_body)
    access = first["access"]["id"]
    assert first["changed"] and first["resulting_version"] == 1
    assert grant(document, owner, first_body) == first
    noop = grant(document, owner, values(1))
    assert not noop["changed"] and noop["access"] == first["access"]
    assert api(recipient).get("/api/sharing/received/").data["count"] == 1
    removed = revoke(owner, access, 1)
    assert removed.status_code == 200 and removed.data["access"]["version"] == 2
    assert not revoke(owner, access, 2).data["changed"]
    replay = grant(document, owner, first_body)
    assert replay["access"]["state"] == "revoked"
    assert replay["resulting_version"] == 1
    assert api(recipient).get("/api/sharing/received/").data["count"] == 0
    new = grant(document, owner, values(2))
    assert new["access"]["id"] == access and new["access"]["version"] == 3
    repeated = revoke(owner, access, 1, removed.data["operation_id"])
    assert repeated.data["access"]["state"] == "granted"  # no revoca otra vez
    conflict = api(owner).post(path(document, "grant"), values(), format="json")
    assert conflict.status_code == 409
    recovered = api(owner).get(f"/api/sharing/operations/{first['operation_id']}/")
    assert recovered.data["access"]["version"] == 3
    assert (
        api(other).get(f"/api/sharing/operations/{first['operation_id']}/").status_code
        == 404
    )
    assert DocumentAccess.objects.count() == 1 and AccessOperation.objects.count() == 5
    assert list(AccessOperation.objects.values_list("action", flat=True)) == [
        "grant",
        "grant",
        "revoke",
        "revoke",
        "grant",
    ]


@pytest.mark.parametrize("change", ["body", "document", "action"])
def test_operation_uuid_cannot_be_reused_incompatibly(people, document, change):
    body = values()
    result = grant(document, people[0], body)
    if change == "action":
        response = revoke(people[0], result["access"]["id"], 1, body["operation_id"])
    else:
        target = (
            make_document(people[0], RAW + b"2") if change == "document" else document
        )
        response = api(people[0]).post(
            path(target, "grant"),
            {**body, **({"version": 1} if change == "body" else {})},
            format="json",
        )
    assert response.status_code == 409
    assert AccessOperation.objects.count() == 1


@pytest.mark.parametrize("role", ["owner", "third", "staff", "superuser", "guest"])
def test_received_authorization_absence_equivalence(people, document, role):
    granted = grant(document, people[0])
    access = granted["access"]["id"]
    actor = people[0] if role == "owner" else people[2]
    if role in ["staff", "superuser"]:
        actor.is_staff = True
        actor.is_superuser = role == "superuser"
        actor.save()
    client = api(None if role == "guest" else actor)
    expected = 403 if role == "guest" else 404
    assert client.get("/api/sharing/received/").status_code == (
        403 if role == "guest" else 200
    )
    if role != "guest":
        assert client.get("/api/sharing/received/").data["count"] == 0
    for suffix in ["", "download/"]:
        foreign = client.get(f"/api/sharing/received/{access}/{suffix}")
        missing = client.get(f"/api/sharing/received/{uuid.uuid4()}/{suffix}")
        assert foreign.status_code == missing.status_code == expected
        assert foreign.data == missing.data
        assert foreign["Cache-Control"] == "no-store"


@pytest.mark.parametrize(
    "suffix,method", [("selection", "post"), ("accesses", "get"), ("grant", "post")]
)
def test_management_is_owner_only(people, document, suffix, method):
    for user in people[1:]:
        client = api(user)
        body = {"username": "destino"} if suffix == "selection" else values()

        def request(doc, client=client, body=body):
            return (
                getattr(client, method)(path(doc, suffix), body, format="json")
                if method == "post"
                else client.get(path(doc, suffix))
            )

        first = request(document)
        missing = request(type("Missing", (), {"pk": uuid.uuid4()})())
        # Selection rejects self before document resolution; both remain uniform.
        assert first.status_code == missing.status_code == 404
        assert first.data == missing.data
    assert not DocumentAccess.objects.exists()


@pytest.mark.parametrize(
    "mutation",
    [
        "self",
        "owner_username",
        "recipient_username",
        "inactive_owner",
        "inactive_recipient",
        "incomplete",
        "missing_owner_username",
        "withdraw_recipient",
    ],
)
def test_invalid_or_stale_selection_cannot_grant(people, document, mutation):
    owner, recipient, _ = people
    body = values()
    if mutation == "self":
        body["recipient_username"] = "titular"
    if mutation == "owner_username":
        body["owner_username"] = "anterior"
    if mutation == "recipient_username":
        body["recipient_username"] = "inexistente"
    if mutation == "inactive_owner":
        get_user_model().objects.filter(pk=owner.pk).update(is_active=False)
    if mutation == "inactive_recipient":
        get_user_model().objects.filter(pk=recipient.pk).update(is_active=False)
    if mutation == "incomplete":
        Document.objects.filter(pk=document.pk).update(state="reserved")
    if mutation == "missing_owner_username":
        save_username(owner, 1, uuid.uuid4(), None)
    if mutation == "withdraw_recipient":
        save_username(recipient, 1, uuid.uuid4(), "nuevo_destino")
    response = api(owner).post(path(document, "grant"), body, format="json")
    assert response.status_code in [404, 409]
    assert not DocumentAccess.objects.exists() and not AccessOperation.objects.exists()


@pytest.mark.parametrize(
    "extra",
    [
        {"owner": 2},
        {"state": "granted"},
        {"version": True},
        {"version": "0"},
        {"operation_id": "no-uuid"},
        {"recipient_username": 17},
    ],
)
def test_strict_commands(people, document, extra):
    assert (
        api(people[0])
        .post(path(document, "grant"), {**values(), **extra}, format="json")
        .status_code
        == 400
    )
    assert not DocumentAccess.objects.exists()


def test_received_projection_download_no_implicit_faculties_or_reciprocity(
    people, document
):
    owner, recipient, other = people
    result = grant(document, owner)
    access_id = result["access"]["id"]
    client = api(recipient)
    received = client.get(f"/api/sharing/received/{access_id}/")
    assert set(received.data) == {
        "id",
        "document",
        "owner_reference",
        "granted_at",
        "contribution_enabled",
    }
    assert set(received.data["document"]) == {
        "id",
        "title",
        "category",
        "document_date",
        "original_name",
        "format",
        "size",
        "uploaded_at",
    }
    response = client.get(f"/api/sharing/received/{access_id}/download/")
    assert response.status_code == 200
    assert b"".join(response.streaming_content) == RAW
    assert (
        response["Cache-Control"] == "no-store"
        and response["X-Content-Type-Options"] == "nosniff"
    )
    for suffix in ["", "download/", "processing/"]:
        assert client.get(f"/api/documents/{document.pk}/{suffix}").status_code == 404
    for command in ["start", "confirm", "discard"]:
        assert (
            client.post(
                f"/api/documents/{document.pk}/processing/{command}/", {}, format="json"
            ).status_code
            == 404
        )
    assert client.get("/api/documents/").data["count"] == 0
    assert client.get("/api/history/").data["count"] == 0
    assert api(owner).get("/api/sharing/received/").data["count"] == 0
    assert revoke(other, access_id, 1).status_code == 404
    # Identical bytes on a different account are a different authorization.
    duplicate = make_document(other)
    assert client.get(f"/api/sharing/received/{duplicate.pk}/").status_code == 404
    make_document(owner, RAW + b"nuevo")
    assert client.get("/api/sharing/received/").data["count"] == 1
    assert Document.objects.count() == 3


def test_username_withdrawal_keeps_historical_identity_and_revocation(people, document):
    owner, recipient, _ = people
    first = grant(document, owner)
    for user in [owner, recipient]:
        save_username(user, 1, uuid.uuid4(), None)
    response = api(recipient).get(f"/api/sharing/received/{first['access']['id']}/")
    assert response.status_code == 200
    assert response.data["owner_reference"]["username"] == "titular"
    assert (
        api(owner)
        .get(path(document, "accesses"))
        .data["results"][0]["recipient_reference"]["username"]
        == "destino"
    )
    assert api(recipient).get("/api/profiles/by-username/titular/").status_code == 404
    assert (
        api(owner).get(f"/api/sharing/operations/{first['operation_id']}/").status_code
        == 200
    )
    assert revoke(owner, first["access"]["id"], 1).status_code == 200
    assert AccessOperation.objects.first().owner_reference["username"] == "titular"


def test_pagination_projections_and_reads_do_not_write(people, document):
    owner, recipient, _ = people
    now = timezone.now()
    for i in range(23):
        doc = document if i == 0 else make_document(owner, RAW + str(i).encode())
        DocumentAccess.objects.create(
            document=doc,
            recipient=recipient,
            granted_at=now,
            updated_at=now,
            owner_reference={
                "username": "titular",
                "display_name": "",
                "profession": "",
            },
            recipient_reference={
                "username": "destino",
                "display_name": "",
                "profession": "",
            },
        )
    before = list(DocumentAccess.objects.values())
    client = api(recipient)
    first = client.get("/api/sharing/received/")
    second = client.get(first.data["next"])
    assert first.data["count"] == 23 and len(first.data["results"]) == 20
    ids = [v["id"] for v in first.data["results"] + second.data["results"]]
    assert ids == sorted(ids, reverse=True)
    assert second.data["next"] is None
    assert list(DocumentAccess.objects.values()) == before
    assert not AccessOperation.objects.exists()


def test_owner_inactivity_suspends_only_effective_access(people, document):
    owner, recipient, _ = people
    result = grant(document, owner)
    access_id = result["access"]["id"]
    get_user_model().objects.filter(pk=owner.pk).update(is_active=False)
    client = api(recipient)
    assert client.get("/api/sharing/received/").data["count"] == 0
    for suffix in ["", "download/"]:
        assert (
            client.get(f"/api/sharing/received/{access_id}/{suffix}").status_code == 404
        )
    assert DocumentAccess.objects.get().state == "granted"
    get_user_model().objects.filter(pk=owner.pk).update(is_active=True)
    assert client.get("/api/sharing/received/").data["count"] == 1
    revoke(owner, access_id, 1)
    for active in [False, True]:
        get_user_model().objects.filter(pk=owner.pk).update(is_active=active)
        assert client.get("/api/sharing/received/").data["count"] == 0


def test_real_sessions_csrf_and_inactive_recipient(people, document):
    owner, recipient, _ = people
    client = api(csrf=True)
    assert client.get("/api/sharing/received/").status_code == 403
    client.force_login(owner)
    csrf = client.get("/api/auth/csrf/").data["csrf_token"]
    assert (
        client.post(
            path(document, "selection"), {"username": "destino"}, format="json"
        ).status_code
        == 403
    )
    body = values()
    assert client.post(path(document, "grant"), body, format="json").status_code == 403
    response = client.post(
        path(document, "grant"), body, format="json", HTTP_X_CSRFTOKEN=csrf
    )
    assert response.status_code == 200, response.data
    access_id = response.data["access"]["id"]
    assert (
        client.post(
            f"/api/sharing/accesses/{access_id}/revoke/",
            {"version": 1, "operation_id": str(uuid.uuid4())},
            format="json",
        ).status_code
        == 403
    )
    client.force_login(recipient)
    assert client.get("/api/sharing/received/").data["count"] == 1
    get_user_model().objects.filter(pk=recipient.pk).update(is_active=False)
    assert client.get(f"/api/sharing/received/{access_id}/download/").status_code == 403
    assert client.get("/api/sharing/received/").status_code == 403


@pytest.mark.parametrize("boundary", ["operation", "access"])
def test_atomic_rollback_does_not_report_success(people, document, boundary):
    target = (
        "apps.sharing.services.record"
        if boundary == "operation"
        else "apps.sharing.models.DocumentAccess.save"
    )
    with patch(target, side_effect=DatabaseError("fallo ficticio")):
        response = api(people[0]).post(path(document, "grant"), values(), format="json")
    assert response.status_code == 503
    assert not DocumentAccess.objects.exists() and not AccessOperation.objects.exists()
    assert (
        api(people[0]).get(f"/api/sharing/operations/{uuid.uuid4()}/").status_code
        == 404
    )


@pytest.mark.parametrize("damage", ["missing", "corrupt"])
def test_original_failure_and_recovery_preserves_access(people, document, damage):
    result = grant(document, people[0])
    storage = private_storage()
    storage.delete(document.storage_key)
    if damage == "corrupt":
        storage.save(document.storage_key, ContentFile(b"x" * len(RAW)))
    client = api(people[1])
    url = f"/api/sharing/received/{result['access']['id']}/download/"
    response = client.get(url)
    assert (
        response.status_code == 503 and response.data["code"] == "original_unavailable"
    )
    storage.delete(document.storage_key)
    storage.save(document.storage_key, ContentFile(RAW))
    response = client.get(url)
    assert b"".join(response.streaming_content) == RAW
    assert DocumentAccess.objects.get().version == 1


@pytest.mark.parametrize("change", ["revoke", "inactive", "regrant"])
def test_download_revalidates_after_io_closes_file(people, document, change):
    result = grant(document, people[0])
    access_id = result["access"]["id"]
    opened = io.BytesIO(RAW)

    def interrupt(doc):
        if change == "inactive":
            get_user_model().objects.filter(pk=people[0].pk).update(is_active=False)
        else:
            revoke(people[0], access_id, 1)
            if change == "regrant":
                grant(document, people[0], values(2))
        return opened

    with patch("apps.sharing.views.open_original", side_effect=interrupt):
        response = api(people[1]).get(f"/api/sharing/received/{access_id}/download/")
    assert response.status_code == 404 and opened.closed


def test_database_constraints_and_protected_relations(people, document):
    result = grant(document, people[0])
    access = DocumentAccess.objects.get(pk=result["access"]["id"])
    for changes in [
        {"version": 0},
        {"state": "otro"},
        {"state": "revoked"},
        {"revoked_at": timezone.now()},
    ]:
        with pytest.raises(IntegrityError), transaction.atomic():
            DocumentAccess.objects.filter(pk=access.pk).update(**changes)
    with pytest.raises(IntegrityError), transaction.atomic():
        access.pk = uuid.uuid4()
        access.save(force_insert=True)
    for item in [document, people[1]]:
        with pytest.raises(ProtectedError):
            item.delete()
    with pytest.raises(IntegrityError), transaction.atomic():
        AccessOperation.objects.update(resulting_version=99)


def threaded(work):
    close_old_connections()
    try:
        return work()
    finally:
        close_old_connections()


@pytest.mark.django_db(transaction=True)
def test_concurrent_initial_grants_and_replay(people, document):
    barrier = Barrier(2)

    def work():
        barrier.wait(10)
        return (
            api(people[0])
            .post(path(document, "grant"), values(), format="json")
            .status_code
        )

    with ThreadPoolExecutor(max_workers=2) as pool:
        results = list(pool.map(lambda _: threaded(work), range(2)))
    assert sorted(results) == [200, 409]
    assert DocumentAccess.objects.count() == AccessOperation.objects.count() == 1
    body = values(1)
    with ThreadPoolExecutor(max_workers=2) as pool:
        results = list(
            pool.map(
                lambda _: threaded(
                    lambda: (
                        api(people[0])
                        .post(path(document, "grant"), body, format="json")
                        .status_code
                    )
                ),
                range(2),
            )
        )
    assert results == [200, 200] and AccessOperation.objects.count() == 2


@pytest.mark.django_db(transaction=True)
def test_concurrent_crossed_accounts_no_deadlock(people, document):
    other_document = make_document(people[1])
    barrier = Barrier(2)

    def work(index):
        barrier.wait(10)
        owner, doc, body = (
            (people[0], document, values())
            if index == 0
            else (
                people[1],
                other_document,
                values(owner_username="destino", recipient_username="titular"),
            )
        )
        return threaded(
            lambda: api(owner).post(path(doc, "grant"), body, format="json").status_code
        )

    with ThreadPoolExecutor(max_workers=2) as pool:
        results = list(pool.map(work, range(2)))
    assert results == [200, 200]
    assert DocumentAccess.objects.count() == 2


@pytest.mark.django_db(transaction=True)
@pytest.mark.parametrize("mutation", ["username", "inactive"])
def test_account_mutation_during_grant_is_serialized(people, document, mutation):
    held, release = Event(), Event()

    def mutate():
        def work():
            with transaction.atomic():
                user = get_user_model().objects.select_for_update().get(pk=people[1].pk)
                if mutation == "username":
                    save_username(user, 1, uuid.uuid4(), None)
                else:
                    user.is_active = False
                    user.save(update_fields=["is_active"])
                held.set()
                assert release.wait(10)

        return threaded(work)

    with ThreadPoolExecutor(max_workers=2) as pool:
        first = pool.submit(mutate)
        assert held.wait(10)
        second = pool.submit(
            lambda: threaded(
                lambda: api(people[0]).post(
                    path(document, "grant"), values(), format="json"
                )
            )
        )
        release.set()
        first.result(10)
        assert second.result(10).status_code in [404, 409]
    assert not DocumentAccess.objects.exists()


@pytest.mark.django_db(transaction=True)
def test_concurrent_revoke_and_grant_same_revision_preserves_one_transition(
    people, document
):
    result = grant(document, people[0])
    access = result["access"]["id"]
    revoke(people[0], access, 1)
    barrier = Barrier(2)

    def work(action):
        barrier.wait(10)
        if action == "grant":
            return threaded(
                lambda: api(people[0]).post(
                    path(document, "grant"), values(2), format="json"
                )
            )
        return threaded(lambda: revoke(people[0], access, 2))

    with ThreadPoolExecutor(max_workers=2) as pool:
        results = list(pool.map(work, ["grant", "revoke"]))
    assert results[0].status_code == 200
    assert results[1].status_code in [200, 409]
    assert DocumentAccess.objects.get().version == 3
    assert DocumentAccess.objects.get().state == "granted"
    # El comando de revocación sin transición, si llegó primero, queda consumido.
    if results[1].status_code == 200:
        replay = revoke(people[0], access, 2, results[1].data["operation_id"])
        assert replay.data["access"]["state"] == "granted"


def test_management_pagination_limits_references_to_document_owner(people, document):
    owner = people[0]
    for index in range(23):
        recipient = get_user_model().objects.create_user(
            f"pagination-{index}@example.test", None
        )
        DocumentAccess.objects.create(
            document=document,
            recipient=recipient,
            granted_at=timezone.now(),
            updated_at=timezone.now(),
            owner_reference={
                "username": "titular",
                "display_name": "",
                "profession": "",
            },
            recipient_reference={
                "username": f"ficticio_{index}",
                "display_name": "",
                "profession": "",
            },
        )
    first = api(owner).get(path(document, "accesses"))
    second = api(owner).get(first.data["next"])
    assert first.data["count"] == 23
    assert len(first.data["results"]) == 20 and len(second.data["results"]) == 3
    assert api(people[1]).get(path(document, "accesses")).status_code == 404


@pytest.mark.parametrize(
    "route",
    [
        "documents/malformado/accesses/",
        "accesses/malformado/revoke/",
        "operations/malformado/",
        "received/malformado/",
        "received/malformado/download/",
    ],
)
def test_invalid_identifiers_have_private_uniform_absence(people, route):
    client = api(people[0])
    response = (
        client.post("/api/sharing/" + route, {}, format="json")
        if "revoke" in route
        else client.get("/api/sharing/" + route)
    )
    assert response.status_code == 404
    assert response.data == {"code": "not_found", "message": "Documento no disponible."}
    assert response["Cache-Control"] == "no-store"
