"""Fallas inducidas solo en datos ficticios del entorno exclusivo FEAT-018."""
import json
import sys
import uuid
from pathlib import Path

import django

sys.path.insert(0, "/app")
django.setup()

from django.contrib.auth import get_user_model  # noqa: E402
from django.core.files.base import ContentFile  # noqa: E402
from django.test import Client  # noqa: E402
from apps.documents.models import Document  # noqa: E402
from apps.documents.storage import private_storage  # noqa: E402
from apps.reports.models import Report, ReportOperation  # noqa: E402
from apps.sharing.models import DocumentAccess  # noqa: E402

seed = json.loads(Path("/evidence/seed.json").read_text())
owner, author = [get_user_model().objects.get(pk=seed["accounts"][tag]) for tag in ["titular", "autor"]]
client = Client(enforce_csrf_checks=True)
assert client.login(email=owner.email, password="Ensayo ficticio informes 018")
client.defaults["HTTP_X_CSRFTOKEN"] = client.get("/api/auth/csrf/").json()["csrf_token"]
doc = Document.objects.get(pk=seed["document"])
original = private_storage().open(doc.storage_key, "rb").read()
reports_before = list(Report.objects.order_by("id").values())
operations_before = list(ReportOperation.objects.order_by("id").values())
accepted = Report.objects.filter(state="accepted").first()
result = {}
try:
    private_storage().delete(doc.storage_key)
    response = client.get(f"/api/documents/{doc.pk}/download/")
    assert response.status_code == 503
    assert client.get(f"/api/reports/received/{accepted.pk}/").status_code == 200
    assert client.get("/api/history/").json()["count"] == 3
    result["missing_original"] = {"download_status": 503, "detail_status": 200, "history_count": 3}
finally:
    private_storage().save(doc.storage_key, ContentFile(original))
response = client.get(f"/api/documents/{doc.pk}/download/")
assert response.status_code == 200
assert b"".join(response.streaming_content) == original
result["restored_original_identical"] = True

recipient = Client(enforce_csrf_checks=True)
assert recipient.login(email=author.email, password="Ensayo ficticio informes 018")
recipient.defaults["HTTP_X_CSRFTOKEN"] = recipient.get("/api/auth/csrf/").json()["csrf_token"]
access = DocumentAccess.objects.get(document=doc,recipient=author)
body = {"access_id":str(access.pk),"version":0,"operation_id":str(uuid.uuid4()),"action":"submit","correction_of":None,"title":"Bloqueo ficticio","content":"Solo prueba ficticia.","report_date":None}
try:
    get_user_model().objects.filter(pk=owner.pk).update(is_active=False)
    assert recipient.get("/api/reports/own/").json()["count"] == 4
    response = recipient.post("/api/reports/own/",data=json.dumps(body),content_type="application/json")
    assert response.status_code == 404
    result["inactive_owner"] = {"own_count":4,"submit_status":404}
finally:
    get_user_model().objects.filter(pk=owner.pk).update(is_active=True)
assert list(Report.objects.order_by("id").values()) == reports_before
assert list(ReportOperation.objects.order_by("id").values()) == operations_before
result["reports_and_operations_unchanged"] = True
Path("/evidence/availability.json").write_text(json.dumps(result,indent=2)+"\n")
print("Fuente restaurada, inactividad recuperada e informes/operaciones conservados.")
