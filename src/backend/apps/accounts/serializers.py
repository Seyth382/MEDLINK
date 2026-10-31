from collections.abc import Mapping

from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework import serializers

from .models import User


class StrictSerializer(serializers.Serializer):
    def to_internal_value(self, data):
        if isinstance(data, Mapping):
            unknown = set(data) - set(self.fields)
            if unknown:
                raise serializers.ValidationError(
                    {key: ["Campo no permitido."] for key in sorted(unknown)}
                )
        return super().to_internal_value(data)


class LoginSerializer(StrictSerializer):
    email = serializers.EmailField(max_length=254)
    password = serializers.CharField(trim_whitespace=False, write_only=True)

    def validate_email(self, value):
        return User.objects.normalize_email(value)


class RegisterSerializer(LoginSerializer):
    password_confirmation = serializers.CharField(
        trim_whitespace=False, write_only=True
    )

    def validate(self, attrs):
        # Se ejecuta después de reservar cuota, incluidas validaciones fallidas.
        password = attrs["password"]
        errors = {}
        if len(password) > 128:
            errors["password"] = [
                "La contraseña debe tener como máximo 128 caracteres."
            ]
        else:
            try:
                validate_password(password, User(email=attrs["email"]))
            except DjangoValidationError as exc:
                errors["password"] = exc.messages
        if password != attrs["password_confirmation"]:
            errors["password_confirmation"] = ["Las contraseñas no coinciden."]
        if errors:
            raise serializers.ValidationError(errors)
        return attrs


class LogoutSerializer(StrictSerializer):
    pass
