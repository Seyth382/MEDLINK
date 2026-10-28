from concurrent.futures import ThreadPoolExecutor
from threading import Barrier

import pytest
from django.contrib.auth import authenticate, get_user_model
from django.db import IntegrityError, close_old_connections, connection, transaction

User = get_user_model()
pytestmark = pytest.mark.django_db


def test_ordinary_user_is_normalized_hashed_and_persisted():
    user = User.objects.create_user("  Persona.Name+demo@EXAMPLE.test  ", "ficticia")
    saved = User.objects.get(pk=user.pk)
    assert isinstance(saved.pk, int)
    assert saved.email == "persona.name+demo@example.test"
    assert saved.password != "ficticia"
    assert saved.check_password("ficticia")
    assert saved.is_active
    assert not saved.is_staff and not saved.is_superuser
    assert not saved.groups.exists() and not saved.user_permissions.exists()
    assert saved.last_login is None
    assert saved.date_joined.utcoffset().total_seconds() == 0
    saved.email = "otra@example.test"
    saved.save()
    assert User.objects.get(email="otra@example.test").pk == user.pk


def test_passwordless_user_cannot_authenticate():
    user = User.objects.create_user("sin-clave@example.test")
    assert not user.has_usable_password()
    assert authenticate(email=user.email, password="cualquiera") is None


@pytest.mark.parametrize(
    "email", [None, "", "  ", "sin-arroba", "a@", "a b@example.test"]
)
def test_invalid_identity_is_rejected_without_writing(email):
    with pytest.raises(ValueError):
        User.objects.create_user(email, "ficticia")
    assert User.objects.count() == 0


def test_aliases_are_distinct():
    for email in [
        "persona@example.test",
        "per.sona@example.test",
        "persona+a@example.test",
    ]:
        User.objects.create_user(email)
    assert User.objects.count() == 3


def test_superuser_and_required_flags():
    user = User.objects.create_superuser("  OPERADOR@example.test ", "ficticia")
    assert user.is_staff and user.is_superuser and user.is_active
    assert user.check_password("ficticia")
    for flags in [{"is_staff": False}, {"is_superuser": False}]:
        with pytest.raises(ValueError):
            User.objects.create_superuser("rechazo@example.test", "ficticia", **flags)
    assert User.objects.count() == 1


def test_authentication_uses_email_and_activity():
    user = User.objects.create_user("persona@example.test", "ficticia")
    assert authenticate(email="PERSONA@EXAMPLE.TEST", password="ficticia") == user
    assert authenticate(username="Persona@example.test", password="ficticia") == user
    assert authenticate(email=user.email, password="incorrecta") is None
    assert authenticate(email="ausente@example.test", password="ficticia") is None
    user.is_active = False
    user.save()
    assert authenticate(email=user.email, password="ficticia") is None


@pytest.mark.parametrize("email", ["persona@example.test", "PERSONA@EXAMPLE.TEST", ""])
def test_database_enforces_email_constraints_without_manager(email):
    original = User.objects.create_user("persona@example.test")
    with pytest.raises(IntegrityError), transaction.atomic():
        User.objects.create(email=email, password="!")
    assert list(User.objects.values_list("pk", flat=True)) == [original.pk]


@pytest.mark.django_db(transaction=True)
def test_concurrent_case_variants_persist_only_one_identity():
    barrier = Barrier(2)

    def insert(email):
        close_old_connections()
        try:
            with connection.cursor() as cursor:
                cursor.execute("SELECT pg_backend_pid()")
                pid = cursor.fetchone()[0]
            try:
                with transaction.atomic():
                    barrier.wait(timeout=10)
                    # Escritura directa: probar la garantía PostgreSQL, sin preconsulta.
                    User.objects.create(email=email, password="!")
                return pid, "created"
            except IntegrityError:
                return pid, "conflict"
        finally:
            connection.close()

    with ThreadPoolExecutor(max_workers=2) as pool:
        results = list(pool.map(insert, ["race@example.test", "RACE@EXAMPLE.TEST"]))
    assert len({pid for pid, _ in results}) == 2
    assert sorted(result for _, result in results) == ["conflict", "created"]
    assert User.objects.filter(email__iexact="race@example.test").count() == 1
    assert User.objects.count() == 1
