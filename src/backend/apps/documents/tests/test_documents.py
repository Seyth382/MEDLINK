import hashlib
import io
import os
import subprocess
import sys
import uuid
from concurrent.futures import ThreadPoolExecutor
from contextlib import contextmanager
from datetime import timedelta
from pathlib import Path
from threading import Event
from unittest.mock import patch

import pytest
from django.contrib.auth import get_user_model
from django.core.files.base import ContentFile
from django.core.files.uploadedfile import SimpleUploadedFile, UploadedFile
from django.core.management import call_command
from django.db import DatabaseError, close_old_connections
from django.db.models.deletion import ProtectedError
from django.utils import timezone
from PIL import Image
from pypdf import PdfWriter
from rest_framework.exceptions import ValidationError
from rest_framework.test import APIClient

from apps.documents import services, validation
from apps.documents.errors import DocumentError
from apps.documents.models import Document, UploadAttempt
from apps.documents.storage import (
    MAX_BYTES,
    identity,
    private_storage,
    temporary_file,
    temporary_root,
)

pytestmark = pytest.mark.django_db
METADATA = {"title": "Documento ficticio", "category": "examen"}


def image(kind="PNG", dimensions=(8, 8), color=0):
    result = io.BytesIO()
    Image.new("1" if kind == "PNG" else "RGB", dimensions, color).save(result, kind)
    return result.getvalue()


def pdf(pages=1, encrypted=False):
    result = io.BytesIO()
    writer = PdfWriter()
    for _ in range(pages):
        writer.add_blank_page(100, 100)
    if encrypted:
        writer.encrypt("clave-ficticia")
    writer.write(result)
    return result.getvalue()


@pytest.fixture(autouse=True)
def storage(settings, tmp_path):
    settings.PRIVATE_STORAGE_ROOT = tmp_path


@pytest.fixture
def owner():
    return get_user_model().objects.create_user(
        "documentos@example.test", "clave ficticia 739 Árbol"
    )


@pytest.fixture
def client(owner):
    client = APIClient()
    client.force_authenticate(owner)
    return client


def upload(client, content=None, name="ficticio.png", **metadata):
    return client.post(
        "/api/documents/",
        {
            **METADATA,
            **metadata,
            "file": SimpleUploadedFile(
                name,
                content if content is not None else image(),
                "application/octet-stream",
            ),
        },
        format="multipart",
    )


@contextmanager
def received(content=None, name="ficticio.png"):
    with temporary_file() as file:
        file.write(content if content is not None else image())
        file.flush()
        file.seek(0)
        yield UploadedFile(file, name, "application/octet-stream", file.tell())


@pytest.mark.parametrize("kind", ["PNG", "JPEG", "PDF"])
def test_save_download_original_and_metadata_without_health_changes(
    client, owner, kind
):
    raw = pdf() if kind == "PDF" else image(kind)
    response = upload(
        client,
        raw,
        name=f"ficticio.{kind.lower()}",
        title="  Ñandú ficticio 🌿  ",
        document_date="2000-02-29",
    )
    assert response.status_code == 201, response.data
    document = response.data["document"]
    assert document["title"] == "Ñandú ficticio 🌿"
    assert document["format"] == kind
    assert document["document_date"] == "2000-02-29"
    assert document["size"] == len(raw)
    assert not response.data["reused"]
    assert set(document) == {
        "id",
        "title",
        "category",
        "document_date",
        "original_name",
        "format",
        "size",
        "uploaded_at",
    }
    result = client.get(f"/api/documents/{document['id']}/download/")
    assert result.status_code == 200
    assert b"".join(result.streaming_content) == raw
    assert result["Content-Length"] == str(len(raw))
    assert result["Cache-Control"] == "no-store"
    assert result["X-Content-Type-Options"] == "nosniff"
    assert result["Content-Disposition"].startswith("attachment;")
    from apps.health.models import HealthEntry

    assert HealthEntry.objects.count() == 0
    assert not list(temporary_root().glob("receive-*"))
    with pytest.raises(ProtectedError):
        owner.delete()


@pytest.mark.parametrize(
    "metadata",
    [
        {"title": " "},
        {"title": "x" * 161},
        {"category": "auto"},
        {"document_date": "2001-02-29"},
        {"document_date": "2026-12-01T00:00:00Z"},
        {"owner": "2"},
        {"id": str(uuid.uuid4())},
        {"size": 10},
        {"state": "saved"},
    ],
)
def test_direct_invalid_metadata_cannot_create_confirmed_document(client, metadata):
    assert upload(client, **metadata).status_code == 400
    assert not Document.objects.exists()
    assert not list(temporary_root().glob("receive-*"))


def test_unicode_title_limit_and_future_date_are_supported(client):
    response = upload(
        client, title="ñ" * 160, category="otro", document_date="2999-12-31"
    )
    assert response.status_code == 201
    assert response.data["document"]["document_date"] == "2999-12-31"


@pytest.mark.parametrize(
    "raw",
    [
        b"",
        b"no es un PDF",
        b"%PDF-1.7\ninvalid",
        b"\xff\xd8invalid",
        b"\x89PNG\r\n\x1a\ninvalid",
        image()[:-20],
        image("JPEG")[:-20],
        pdf(encrypted=True),
        pdf(301),
        pdf()[:-40],
    ],
)
def test_invalid_truncated_or_protected_files_are_rejected(client, raw):
    response = upload(client, raw, name="falseado.pdf")
    assert response.status_code == 400, response.data
    assert not Document.objects.filter(state="saved").exists()
    assert not list(temporary_root().glob("receive-*"))


def test_exact_size_limit_empty_and_multiple_files(client):
    raw = image()
    response = upload(client, raw + b"\0" * (MAX_BYTES - len(raw)))
    assert response.status_code == 201, response.data
    response = upload(client, raw + b"\0" * (MAX_BYTES + 1 - len(raw)))
    assert response.status_code == 413
    assert Document.objects.filter(state="saved").count() == 1
    response = client.post(
        "/api/documents/",
        {
            **METADATA,
            "file": [
                SimpleUploadedFile("a", image()),
                SimpleUploadedFile("b", image()),
            ],
        },
        format="multipart",
    )
    assert response.status_code == 400
    assert not list(temporary_root().glob("receive-*"))


@pytest.mark.parametrize(
    "dimensions,status", [((8000, 5000), 201), ((10000, 4001), 400)]
)
def test_image_pixel_boundary(client, dimensions, status):
    assert upload(client, image(dimensions=dimensions)).status_code == status


def test_pdf_page_boundary(client):
    assert upload(client, pdf(300), name="paginas.pdf").status_code == 201


def test_repeat_uses_content_not_names_and_preserves_initial_metadata(client, owner):
    first = upload(client).data["document"]
    second = upload(
        client,
        name="nuevo-nombre.pdf",
        title="No reemplazar",
        category="receta",
        document_date="2026-01-01",
    )
    assert second.status_code == 200
    assert second.data == {"document": first, "reused": True}
    assert upload(client, image(color=1)).status_code == 201
    other = get_user_model().objects.create_user(
        "otra@example.test", "otra clave ficticia 793"
    )
    client.force_authenticate(other)
    third = upload(client)
    assert third.status_code == 201
    assert third.data["document"]["id"] != first["id"]
    assert (
        Document.objects.get(pk=first["id"]).storage_key
        != Document.objects.get(pk=third.data["document"]["id"]).storage_key
    )


def test_digest_candidate_also_compares_bytes(client):
    upload(client)
    with patch("apps.documents.services.same_bytes", return_value=False):
        response = upload(client)
    assert response.status_code == 503
    assert response.data["code"] == "integrity_error"
    assert Document.objects.count() == 1


def test_list_pagination_order_and_reads_do_not_write(client, owner):
    assert client.get("/api/documents/").data["results"] == []
    assert not Document.objects.exists()
    created = []
    for index in range(23):
        document = Document.objects.create(
            owner=owner,
            digest=hashlib.sha256(str(index).encode()).hexdigest(),
            state="saved",
            title=f"Documento ficticio {index}",
            category="otro",
            format="PNG",
            storage_key=f"test/{index}",
            size=1,
            uploaded_at=timezone.now(),
        )
        created.append(str(document.pk))
    before = list(Document.objects.values())
    first = client.get("/api/documents/")
    assert first["Cache-Control"] == "no-store"
    assert first.data["count"] == 23
    assert len(first.data["results"]) == 20
    second = client.get(first.data["next"])
    assert [d["id"] for d in first.data["results"] + second.data["results"]] == list(
        reversed(created)
    )
    assert second.data["next"] is None
    assert client.get(f"/api/documents/{created[0]}/").status_code == 200
    assert list(Document.objects.values()) == before
    assert not UploadAttempt.objects.exists()


def test_private_operations_filter_owner_even_for_staff(client, owner):
    document = upload(client).data["document"]
    other = get_user_model().objects.create_superuser(
        "staff@example.test", "personal ficticio 792"
    )
    client.force_authenticate(other)
    assert client.get("/api/documents/").data["count"] == 0
    for suffix in ["", "download/"]:
        foreign = client.get(f"/api/documents/{document['id']}/{suffix}")
        missing = client.get(f"/api/documents/{uuid.uuid4()}/{suffix}")
        assert foreign.status_code == missing.status_code == 404
        assert foreign.data == missing.data
        assert foreign["Cache-Control"] == "no-store"
    client.force_authenticate(None)
    assert client.get("/api/documents/").status_code == 403
    assert client.get(f"/api/documents/{document['id']}/download/").status_code == 403
    assert upload(client).status_code == 403
    assert Document.objects.count() == 1


def test_real_session_csrf_and_private_upload(owner):
    client = APIClient(enforce_csrf_checks=True)
    csrf = client.get("/api/auth/csrf/").data["csrf_token"]
    assert (
        client.post(
            "/api/auth/login/",
            {"email": owner.email, "password": "clave ficticia 739 Árbol"},
            format="json",
            HTTP_X_CSRFTOKEN=csrf,
        ).status_code
        == 204
    )
    assert upload(client).status_code == 403
    csrf = client.get("/api/auth/csrf/").data["csrf_token"]
    result = client.post(
        "/api/documents/",
        {**METADATA, "file": SimpleUploadedFile("ficticio.png", image())},
        format="multipart",
        HTTP_X_CSRFTOKEN=csrf,
    )
    assert result.status_code == 201, result.data
    assert (
        client.get(
            f"/api/documents/{result.data['document']['id']}/download/"
        ).status_code
        == 200
    )


def test_download_corruption_and_storage_recovery_keep_metadata(client):
    value = upload(client).data["document"]
    document = Document.objects.get(pk=value["id"])
    path = Path(private_storage().path(document.storage_key))
    raw = path.read_bytes()
    path.write_bytes(b"x" * len(raw))
    response = client.get(f"/api/documents/{document.pk}/download/")
    assert response.status_code == 503
    assert response.data["code"] == "original_unavailable"
    assert client.get(f"/api/documents/{document.pk}/").data == value
    path.write_bytes(raw)
    assert (
        b"".join(
            client.get(f"/api/documents/{document.pk}/download/").streaming_content
        )
        == raw
    )
    path.rename(path.with_suffix(".offline"))
    assert client.get(f"/api/documents/{document.pk}/download/").status_code == 503
    assert Document.objects.get(pk=document.pk).state == "saved"


@pytest.mark.parametrize("boundary", ["write", "read", "publish"])
def test_storage_database_boundaries_never_report_false_success(client, boundary):
    if boundary == "write":
        target, failure = (
            "django.core.files.storage.FileSystemStorage.save",
            OSError("ficticio"),
        )
    elif boundary == "read":
        target, failure = "apps.documents.services.intact", OSError("ficticio")
    else:
        target, failure = "apps.documents.services.publish", DatabaseError("ficticio")
    with patch(target, side_effect=failure):
        response = upload(client)
    assert response.status_code == 503
    assert not Document.objects.filter(state="saved").exists()
    assert client.get("/api/documents/").data["count"] == 0
    assert upload(client).status_code == 409
    attempt = UploadAttempt.objects.get()
    attempt.expires_at = timezone.now() - timedelta(seconds=1)
    attempt.save()
    result = upload(client)
    assert result.status_code == (201 if boundary == "write" else 200), result.data
    assert Document.objects.filter(state="saved").count() == 1


def test_storage_returned_key_is_preserved_and_missing_response_reuses_result(client):
    real = private_storage()
    save = real.save
    with (
        patch("apps.documents.services.private_storage", return_value=real),
        patch.object(
            real, "save", side_effect=lambda name, file: save(name + "-actual", file)
        ),
    ):
        response = upload(client)
    document = Document.objects.get()
    assert document.storage_key.endswith("-actual")
    assert UploadAttempt.objects.get().storage_key == document.storage_key
    assert upload(client).data["document"] == response.data["document"]


def test_diagnostic_is_read_only_and_reconciles_only_expired_validated_attempts(owner):
    with received() as file:
        size, digest = identity(file)
        document, attempt = services.reserve(
            owner, digest, size, "PNG", METADATA, file.name
        )
        private_storage().save(attempt.planned_key, file)
    output = io.StringIO()
    call_command("check_documents", stdout=output)
    assert "expired" not in output.getvalue()
    assert services.reconcile_attempt(attempt.pk) == "unchanged"
    attempt.expires_at = timezone.now() - timedelta(seconds=1)
    attempt.save()
    orphan = temporary_root() / "receive-ficticio.part"
    orphan.write_bytes(b"ficticio")
    os.utime(orphan, (0, 0))
    private_storage().save("orphan-ficticio", ContentFile(b"ficticio"))
    before = list(UploadAttempt.objects.values())
    call_command("check_documents", stdout=output)
    assert list(UploadAttempt.objects.values()) == before
    assert "expired" in output.getvalue()
    assert "unreferenced" in output.getvalue()
    assert "orphan_candidate" in output.getvalue()
    assert "Documento ficticio" not in output.getvalue()
    call_command("check_documents", reconcile=True, stdout=output)
    document.refresh_from_db()
    assert document.state == "saved"
    assert "recovered" in output.getvalue()
    assert orphan.exists()
    assert private_storage().exists("orphan-ficticio")


def test_released_attempt_cannot_publish_after_new_reservation(owner):
    with received() as file:
        size, digest = identity(file)
        document, old = services.reserve(
            owner, digest, size, "PNG", METADATA, file.name
        )
        UploadAttempt.objects.filter(pk=old.pk).update(
            expires_at=timezone.now() - timedelta(seconds=1)
        )
        assert services.reconcile_attempt(old.pk) == "released"
        document, new = services.reserve(
            owner, digest, size, "PNG", METADATA, file.name
        )
        old_key = private_storage().save(old.planned_key, file)
        with pytest.raises(DocumentError):
            services.publish(old, old_key)
        file.seek(0)
        new_key = private_storage().save(new.planned_key, file)
        services.publish(new, new_key)
        assert services.reconcile_attempt(old.pk) == "unchanged"
        document.refresh_from_db()
        assert document.storage_key == new_key


def test_saturation_is_nonblocking_and_releases_slots(client):
    with validation.validator_slot(), validation.validator_slot():
        result = upload(client)
        assert result.status_code == 503
        assert result.data["code"] == "validation_busy"
    assert not list(temporary_root().glob("receive-*"))
    assert upload(client).status_code == 201


def test_parent_timeout_kills_and_reaps_process_without_output(owner):
    real_popen = subprocess.Popen
    children = []

    def sleeping(*args, **kwargs):
        process = real_popen(
            [sys.executable, "-c", "import time; time.sleep(60)"], **kwargs
        )
        children.append(process)
        return process

    with (
        received() as file,
        patch.object(validation.subprocess, "Popen", side_effect=sleeping),
        patch.object(validation, "VALIDATION_SECONDS", 0.05),
    ):
        with pytest.raises(ValidationError, match="15 segundos"):
            validation.inspect_upload(file)
    assert all(child.poll() is not None for child in children)
    assert validation.VALIDATION_SECONDS == 15
    assert not Document.objects.exists()


def test_linux_worker_memory_limit_and_suppressed_output(owner):
    # El hijo real aplica RLIMIT_AS antes de intentar reservar 600 MiB. stdout y
    # stderr van a DEVNULL incluso cuando el parser intenta emitir contenido.
    script = Path(validation.__file__).with_name("inspect_file.py")
    code = (
        f"import runpy; m=runpy.run_path({str(script)!r}); import resource; "
        "resource.setrlimit(resource.RLIMIT_AS,"
        "(m['MEMORY_BYTES'],m['MEMORY_BYTES'])); bytearray(600*1024*1024)"
    )
    result = subprocess.run(
        [sys.executable, "-c", code],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    assert result.returncode != 0
    real_popen = subprocess.Popen

    def noisy(*args, **kwargs):
        return real_popen(
            [
                sys.executable,
                "-c",
                "import sys; sys.stdout.write('ficticio'*100000); "
                "sys.stderr.write('ficticio'*100000); sys.exit(11)",
            ],
            **kwargs,
        )

    with (
        received() as file,
        patch.object(validation.subprocess, "Popen", side_effect=noisy),
    ):
        assert validation.inspect_upload(file) == "PNG"


@pytest.mark.django_db(transaction=True)
def test_concurrent_same_content_has_one_confirmation_and_first_metadata(owner):
    entered, release = Event(), Event()
    real_storage = private_storage()
    real_save = real_storage.save

    def hold(name, file):
        entered.set()
        assert release.wait(10)
        return real_save(name, file)

    def work(title):
        close_old_connections()
        try:
            user = get_user_model().objects.get(pk=owner.pk)
            with received() as file:
                try:
                    return services.save_document(
                        user, file, {**METADATA, "title": title}
                    )[1]
                except DocumentError as error:
                    return error.status_code
        finally:
            close_old_connections()

    with (
        patch("apps.documents.services.private_storage", return_value=real_storage),
        patch.object(real_storage, "save", side_effect=hold),
        ThreadPoolExecutor(max_workers=2) as pool,
    ):
        first = pool.submit(work, "Primero ficticio")
        assert entered.wait(10)
        second = pool.submit(work, "Segundo ficticio")
        assert second.result(10) == 409
        release.set()
        assert first.result(10) is True
    assert Document.objects.filter(state="saved").count() == 1
    assert Document.objects.get().title == "Primero ficticio"


@pytest.mark.django_db(transaction=True)
def test_concurrent_reconciliation_and_retry_cannot_duplicate(owner):
    with received() as file:
        size, digest = identity(file)
        document, attempt = services.reserve(
            owner, digest, size, "PNG", METADATA, file.name
        )
        private_storage().save(attempt.planned_key, file)
        UploadAttempt.objects.filter(pk=attempt.pk).update(
            expires_at=timezone.now() - timedelta(seconds=1)
        )

    def work():
        close_old_connections()
        try:
            return services.reconcile_attempt(attempt.pk)
        finally:
            close_old_connections()

    with ThreadPoolExecutor(max_workers=2) as pool:
        results = list(pool.map(lambda _: work(), range(2)))
    assert sorted(results) == ["recovered", "unchanged"]
    with received() as file:
        assert services.save_document(owner, file, METADATA)[1] is False
    assert Document.objects.filter(state="saved").count() == 1


def test_invalid_identifier_has_same_private_not_found(client):
    upload(client)
    response = client.get("/api/documents/identificador-invalido/")
    assert response.status_code == 404
    assert response.data == {"code": "not_found", "message": "Documento no disponible."}


def test_delayed_pdf_stream_error_is_rejected(client):
    from pypdf.generic import DecodedStreamObject, NameObject

    writer = PdfWriter()
    page = writer.add_blank_page(100, 100)
    stream = DecodedStreamObject()
    stream.set_data(b"q 1 0 0 1 0 0 cm Q")
    page[NameObject("/Contents")] = writer._add_object(stream)
    out = io.BytesIO()
    writer.write(out)
    raw = out.getvalue().replace(b"endstream", b"BROKEN___")
    assert upload(client, raw, name="flujo-ficticio.pdf").status_code == 400
    assert not Document.objects.exists()


def test_temporary_storage_failure_during_reception_is_recoverable(client):
    with patch(
        "apps.documents.uploads.temporary_file", side_effect=OSError("ficticio")
    ):
        result = upload(client)
    assert result.status_code == 503
    assert result.data["code"] == "unavailable"
    assert not Document.objects.exists()


@pytest.mark.django_db(transaction=True)
def test_retry_overlaps_expired_attempt_reconciliation(owner):
    with received() as file:
        size, digest = identity(file)
        document, attempt = services.reserve(
            owner, digest, size, "PNG", METADATA, file.name
        )
        private_storage().save(attempt.planned_key, file)
        UploadAttempt.objects.filter(pk=attempt.pk).update(
            expires_at=timezone.now() - timedelta(seconds=1)
        )
    checked, release = Event(), Event()
    real_intact = services.intact

    def hold_first_check(*args):
        result = real_intact(*args)
        if not checked.is_set():
            checked.set()
            assert release.wait(10)
        return result

    def reconcile():
        close_old_connections()
        try:
            return services.reconcile_attempt(attempt.pk)
        finally:
            close_old_connections()

    def retry():
        close_old_connections()
        try:
            user = get_user_model().objects.get(pk=owner.pk)
            with received() as file:
                return services.save_document(
                    user, file, {**METADATA, "title": "No sustituir ficticio"}
                )
        finally:
            close_old_connections()

    with patch.object(services, "intact", side_effect=hold_first_check):
        with ThreadPoolExecutor(max_workers=2) as pool:
            first = pool.submit(reconcile)
            assert checked.wait(10)
            second = pool.submit(retry)
            saved, created = second.result(10)
            release.set()
            assert first.result(10) == "unchanged"
    assert not created
    assert saved.title == METADATA["title"]
    assert Document.objects.filter(state="saved").count() == 1
    assert UploadAttempt.objects.count() == 1


def test_memory_limit_is_applied_inside_inspection_and_reported_to_parent():
    real_popen = subprocess.Popen
    script = Path(validation.__file__).with_name("inspect_file.py")

    def memory_hungry(args, **kwargs):
        code = (
            "import runpy,sys; "
            f"m=runpy.run_path({str(script)!r}); "
            "m['main'].__globals__['inspect_image']="
            "lambda path: bytearray(600*1024*1024); "
            "sys.exit(m['main'](sys.argv[1]))"
        )
        return real_popen([sys.executable, "-c", code, args[-1]], **kwargs)

    with (
        received() as file,
        patch.object(validation.subprocess, "Popen", side_effect=memory_hungry),
    ):
        with pytest.raises(ValidationError, match="512 MiB"):
            validation.inspect_upload(file)
