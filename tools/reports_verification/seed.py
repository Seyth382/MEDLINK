"""Datos de verificación exclusivos de la base vacía medlink-feat018."""
import json
import sys
import uuid
from pathlib import Path

import django

sys.path.insert(0, "/app")
django.setup()

from django.contrib.auth import get_user_model  # noqa: E402
from django.db import transaction  # noqa: E402
from apps.profiles.discovery import save_username  # noqa: E402
from apps.profiles.models import Profile  # noqa: E402
from apps.health.tests.history_data import make_confirmed, make_document  # noqa: E402

with transaction.atomic():
    assert not get_user_model().objects.exists(), "Solo base aislada vacía."
    users = {}
    for tag in ["titular", "autor", "tercera"]:
        user = get_user_model().objects.create_user(f"feat018-{tag}@example.test", "Ensayo ficticio informes 018")
        save_username(user, 0, uuid.uuid4(), tag)
        Profile.objects.create(owner=user, display_name=f"Persona Ficticia {tag}", profession="Profesión ficticia sin acreditación")
        users[tag] = user
    # Laboratorio confirmado conserva fechas y procedencia previas.
    laboratory = make_confirmed(users["titular"], "extracted", "2026-01-01")
    document = make_document(users["titular"])
    Path("/evidence/seed.json").write_text(json.dumps({"document": str(document.pk), "laboratory": str(laboratory.pk), "accounts": {k:v.pk for k,v in users.items()}}, indent=2) + "\n")
print("Tres cuentas, dos documentos y un laboratorio ficticios en base aislada.")
