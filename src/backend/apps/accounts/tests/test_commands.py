from io import StringIO
from unittest.mock import patch

import pytest
from django.contrib.auth import get_user_model
from django.core.management import call_command


class TerminalInput(StringIO):
    def isatty(self):
        return True


@pytest.mark.django_db
@pytest.mark.parametrize("email_option", [False, True])
def test_createsuperuser_normalizes_email_before_django_validation(email_option):
    email = "  Operador.CLI+demo@EXAMPLE.test  "
    output, errors = StringIO(), StringIO()
    options = {"email": email} if email_option else {}
    with (
        patch("builtins.input", side_effect=["sin-arroba", email]),
        patch("getpass.getpass", return_value="clave-ficticia-de-prueba"),
    ):
        call_command(
            "createsuperuser",
            interactive=True,
            stdin=TerminalInput(),
            stdout=output,
            stderr=errors,
            **options,
        )
    user = get_user_model().objects.get()
    assert user.email == "operador.cli+demo@example.test"
    assert user.is_staff and user.is_superuser
    assert user.check_password("clave-ficticia-de-prueba")
    assert "Superuser created successfully" in output.getvalue()
    if not email_option:
        assert errors.getvalue()


@pytest.mark.django_db
def test_createsuperuser_rejects_duplicate_case_variant_without_partial_write():
    User = get_user_model()
    original = User.objects.create_user("duplicado@example.test")
    errors = StringIO()
    with (
        patch(
            "builtins.input",
            side_effect=["  DUPLICADO@EXAMPLE.TEST  ", "nuevo@example.test"],
        ),
        patch("getpass.getpass", return_value="clave-ficticia-de-prueba"),
    ):
        call_command(
            "createsuperuser",
            interactive=True,
            stdin=TerminalInput(),
            stdout=StringIO(),
            stderr=errors,
        )
    assert errors.getvalue()
    assert User.objects.count() == 2
    assert User.objects.get(email__iexact=original.email).pk == original.pk
    assert not User.objects.get(pk=original.pk).is_superuser
    assert User.objects.get(email="nuevo@example.test").is_superuser
