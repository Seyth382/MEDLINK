"""Preparación explícita y única del entorno aislado medlink-feat019."""

import sys
import uuid

import django

sys.path.insert(0, "/app")
django.setup()

from django.contrib.auth import get_user_model  # noqa: E402
from django.db import transaction  # noqa: E402

from apps.profiles.discovery import save_username  # noqa: E402
from apps.profiles.models import Profile  # noqa: E402

with transaction.atomic():
    User = get_user_model()
    assert not User.objects.exists(), "Se requiere una base vacía aislada."
    for tag in ["visitante", "otra"]:
        user = User.objects.create_user(
            f"header019-{tag}@example.test", "Ensayo ficticio header 019"
        )
        Profile.objects.create(owner=user, status="completed")
    for index in range(23):
        user = User.objects.create_user(
            f"header019-nico{index:02}@example.test",
            "Ensayo ficticio header 019" if index == 0 else None,
        )
        save_username(user, 0, uuid.uuid4(), f"nico_{index:02}")
        if index == 0:
            Profile.objects.create(
                owner=user,
                display_name="Persona ficticia " + "Identidad larga " * 4,
                profession="Profesión declarada ficticia " + "sin acreditación " * 4,
            )
    for name, active, current in [
        ("nico_inactivo", False, True),
        ("nico_reservado", True, False),
        ("nicox00", True, True),
    ]:
        user = User.objects.create_user(f"header019-{name}@example.test")
        save_username(user, 0, uuid.uuid4(), name)
        if not active:
            user.is_active = False
            user.save(update_fields=["is_active"])
        if not current:
            save_username(user, 1, uuid.uuid4(), None)
print(
    "28 cuentas ficticias creadas; 23 usuarios nico_ vigentes, "
    "un inactivo y una reserva."
)
