"""Datos ficticios exclusivos del proyecto Compose medlink-feat020."""

import sys
import uuid

import django

sys.path.insert(0, "/app")
django.setup()

from django.contrib.auth import get_user_model  # noqa: E402
from django.db import transaction  # noqa: E402

from apps.profiles.discovery import save_username  # noqa: E402
from apps.profiles.models import Profile  # noqa: E402
from apps.profiles.services import save_profession, save_step  # noqa: E402

with transaction.atomic():
    User = get_user_model()
    assert not User.objects.exists(), "La preparación requiere una base aislada vacía."
    for tag in ["titular", "otra"]:
        user = User.objects.create_user(
            f"avatar020-{tag}@example.test", "Ensayo ficticio avatar 020"
        )
        Profile.objects.create(owner=user, status="completed")
        save_username(user, 0, uuid.uuid4(), f"avatar020_{tag}")
        save_profession(user, 0, uuid.uuid4(), {"profession": "Profesión ficticia"})
        save_step(user, "name", 0, uuid.uuid4(), {"display_name": "Persona ficticia"})
        save_step(user, "blood", 0, uuid.uuid4(), {"state": "provided", "value": "O+"})
print("Dos cuentas ficticias preparadas en el entorno aislado.")
