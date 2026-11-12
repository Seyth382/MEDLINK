"""Fallas controladas solo sobre originales y cuentas ficticios del ensayo."""
import hashlib
import http.cookiejar
import json
import sys
import urllib.error
import urllib.request
import uuid
from pathlib import Path

import django

sys.path.insert(0, "/app")
django.setup()

from django.contrib.auth import get_user_model  # noqa: E402

from apps.documents.models import Document  # noqa: E402
from apps.documents.storage import private_storage  # noqa: E402
from apps.sharing.models import DocumentAccess  # noqa: E402
from apps.sharing.services import revoke  # noqa: E402

base = "http://127.0.0.1:8000"
client = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
def request(route, body=None, status=200):
    headers = {}
    if body is not None:
        token = json.loads(client.open(base + "/api/auth/csrf/").read())["csrf_token"]
        headers = {"X-CSRFToken": token, "Content-Type": "application/json"}
    req = urllib.request.Request(base + route, data=json.dumps(body).encode() if body is not None else None, headers=headers)
    try:
        response = client.open(req)
    except urllib.error.HTTPError as error:
        response = error
    assert response.status == status, (route, response.status)
    assert response.headers["Cache-Control"] == "no-store"
    return response.read()

request("/api/auth/login/", {"email": "feat017-destino@example.test", "password": "Ensayo ficticio compartición 017"}, 204)
owner = get_user_model().objects.get(email="feat017-titular@example.test")
recipient = get_user_model().objects.get(email="feat017-destino@example.test")
seed = json.loads(Path("/evidence/seed.json").read_text())
document = Document.objects.get(pk=seed["documents"][0])
access = DocumentAccess.objects.get(document=document, recipient=recipient)
file = Path(private_storage().path(document.storage_key))
raw = file.read_bytes()
route = f"/api/sharing/received/{access.pk}/"
before = (DocumentAccess.objects.count(), access.version)
try:
    file.write_bytes(b"x" * len(raw))
    request(route + "download/", status=503)
    request(route)
finally:
    file.write_bytes(raw)
assert request(route + "download/") == raw
# Un permiso ya revocado no reaparece al reactivar al titular.
revoked = DocumentAccess.objects.get(document_id=seed["documents"][1], recipient=recipient)
if revoked.state == "granted":
    revoke(owner, revoked.pk, {"version": revoked.version, "operation_id": uuid.uuid4()})
expected = DocumentAccess.objects.filter(recipient=recipient, state="granted").count()
try:
    get_user_model().objects.filter(pk=owner.pk).update(is_active=False)
    assert json.loads(request("/api/sharing/received/"))["count"] == 0
    request(route, status=404)
    request(route + "download/", status=404)
finally:
    get_user_model().objects.filter(pk=owner.pk).update(is_active=True)
assert json.loads(request("/api/sharing/received/"))["count"] == expected
request(f"/api/sharing/received/{revoked.pk}/", status=404)
assert request(route + "download/") == raw
access.refresh_from_db()
assert (DocumentAccess.objects.count(), access.version) == before
result = {"altered_original": 503, "metadata_preserved": True, "restored_sha256": hashlib.sha256(raw).hexdigest(), "inactive_owner_count": 0, "inactive_detail_download": 404, "reactivated_count": expected, "revoked_stays_unavailable": True}
Path("/evidence/availability.json").write_text(json.dumps(result, indent=2) + "\n")
print(json.dumps(result))
