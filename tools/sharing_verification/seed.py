"""Solo datos ficticios en el proyecto Compose aislado medlink-feat017."""
import hashlib
import io
import json
import sys
import uuid
from pathlib import Path

import django

sys.path.insert(0, "/app")
django.setup()

from django.contrib.auth import get_user_model  # noqa: E402
from django.core.files.base import ContentFile  # noqa: E402
from django.db import transaction  # noqa: E402
from django.utils import timezone  # noqa: E402
from PIL import Image  # noqa: E402

from apps.documents.models import Document  # noqa: E402
from apps.documents.storage import private_storage  # noqa: E402
from apps.profiles.discovery import save_username  # noqa: E402
from apps.profiles.models import Profile  # noqa: E402
from apps.sharing.services import grant  # noqa: E402

with transaction.atomic():
    assert not get_user_model().objects.exists(), "Se requiere una base vacía aislada."
    users = {}
    for tag in ["titular", "destino", "tercera"]:
        user = get_user_model().objects.create_user(f"feat017-{tag}@example.test", "Ensayo ficticio compartición 017")
        save_username(user, 0, uuid.uuid4(), tag)
        Profile.objects.create(owner=user, display_name=f"Persona Ficticia {tag}", profession="Profesión ficticia sin acreditación")
        users[tag] = user
    documents = []
    for index in range(23):
        stream = io.BytesIO()
        Image.new("RGB", (8, 8), (index, 40, 80)).save(stream, "PNG")
        raw = stream.getvalue()
        key = private_storage().save(f"ficticio/{uuid.uuid4()}", ContentFile(raw))
        doc = Document.objects.create(owner=users["titular"], state="saved", digest=hashlib.sha256(raw).hexdigest(), title=f"Documento ficticio {index:02}", category="examen", original_name="original-ficticio-" + "nombre-largo-" * 12 + ".png", format="PNG", size=len(raw), storage_key=key, uploaded_at=timezone.now())
        documents.append(str(doc.pk))
        if index:
            grant(users["titular"], doc.pk, {"owner_username": "titular", "recipient_username": "destino", "version": 0, "operation_id": uuid.uuid4()})
    # Veintidós referencias adicionales verifican gestión paginada sin login.
    for index in range(22):
        user = get_user_model().objects.create_user(f"feat017-extra{index}@example.test", None)
        name = f"extra_{index:02}"
        save_username(user, 0, uuid.uuid4(), name)
        grant(users["titular"], documents[0], {"owner_username": "titular", "recipient_username": name, "version": 0, "operation_id": uuid.uuid4()})
    Path("/evidence/seed.json").write_text(json.dumps({"documents": documents, "accounts": {k: u.pk for k,u in users.items()}}, indent=2) + "\n")
print("Tres cuentas, 23 originales y permisos ficticios en entorno aislado.")
