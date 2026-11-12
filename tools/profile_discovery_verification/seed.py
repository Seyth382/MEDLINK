"""Preparación única de la base efímera medlink-feat016, nunca desarrollo."""

import sys
import uuid

import django

sys.path.insert(0, "/app")
django.setup()

from django.contrib.auth import get_user_model  # noqa: E402
from django.db import transaction  # noqa: E402

from apps.health.models import VISIBILITY_SECTIONS  # noqa: E402
from apps.health.visibility import save_visibility  # noqa: E402
from apps.profiles.discovery import save_username  # noqa: E402
from apps.profiles.models import Profile  # noqa: E402
from apps.profiles.services import save_profession, save_step  # noqa: E402

with transaction.atomic():
    assert not get_user_model().objects.exists(), "Se requiere una base vacía aislada."
    for tag, status in [
        ("titular", "completed"),
        ("visitante", "pending"),
        ("omitida", "omitted"),
        ("curso", "in_progress"),
    ]:
        user = get_user_model().objects.create_user(
            f"feat016-{tag}@example.test", "Ensayo ficticio perfil 016"
        )
        if tag != "visitante":
            Profile.objects.create(owner=user, status=status)
        if tag == "titular":
            save_step(
                user,
                "name",
                0,
                uuid.uuid4(),
                {"display_name": "María Ficticia · " + "Identidad de prueba " * 3},
            )
            save_profession(
                user,
                0,
                uuid.uuid4(),
                {"profession": "Profesión declarada ficticia sin acreditación"},
            )
            save_step(user, "birth", 0, uuid.uuid4(), {"birth_date": "2000-02-29"})
            save_step(
                user,
                "allergies",
                0,
                uuid.uuid4(),
                {
                    "state": "provided",
                    "entries": [
                        {
                            "text": f"Entrada ficticia {i:02} · "
                            + "texto largo de prueba " * 5
                        }
                        for i in range(1, 21)
                    ],
                },
            )
            save_step(
                user, "conditions", 0, uuid.uuid4(), {"state": "none", "entries": []}
            )
            save_step(
                user, "blood", 0, uuid.uuid4(), {"state": "provided", "value": "AB-"}
            )
            save_visibility(
                user,
                0,
                uuid.uuid4(),
                dict.fromkeys(VISIBILITY_SECTIONS, True) | {"blood": False},
            )
        elif tag == "curso":
            save_step(
                user,
                "name",
                0,
                uuid.uuid4(),
                {"display_name": "Nombre parcial ficticio"},
            )
    for index in range(23):
        user = get_user_model().objects.create_user(
            f"feat016-candidato{index:02}@example.test", "Ensayo ficticio perfil 016"
        )
        save_step(user, "name", 0, uuid.uuid4(), {"display_name": "Candidato Ficticio"})
        save_username(user, 0, uuid.uuid4(), f"candidato_{index:02}")
    for name in ["ana_1", "ana01", "ana1", "an_a", "_ana", "0ana"]:
        user = get_user_model().objects.create_user(
            f"feat016-orden-{name}@example.test", "Ensayo ficticio perfil 016"
        )
        save_step(
            user, "name", 0, uuid.uuid4(), {"display_name": "Orden mixto ficticio"}
        )
        save_username(user, 0, uuid.uuid4(), name)
print("Cuatro estados propios y 29 candidatos ficticios creados en base aislada.")
