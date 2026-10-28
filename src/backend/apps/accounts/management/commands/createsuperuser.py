from django.contrib.auth.management.commands.createsuperuser import (
    Command as DjangoCommand,
)
from django.core.exceptions import ValidationError


class Command(DjangoCommand):
    def get_input_data(self, field, message, default=None):
        if field.name != self.UserModel.USERNAME_FIELD:
            return super().get_input_data(field, message, default)
        # Django valida el formato antes del manager: normalizar en ese límite.
        raw_value = input(message)
        if default and raw_value == "":
            raw_value = default
        value = self.UserModel._default_manager.normalize_email(raw_value)
        try:
            return field.clean(value, None)
        except ValidationError as exc:
            self.stderr.write("Error: " + "; ".join(exc.messages))
            return None

    def _validate_username(self, username, verbose_field_name, database):
        # También cubre el correo recibido mediante la opción --email.
        username = self.UserModel._default_manager.normalize_email(username)
        return super()._validate_username(username, verbose_field_name, database)
