import re
import unicodedata

from rest_framework.exceptions import ValidationError


def normalize_name(value: str) -> str:
    return "".join(
        char
        for char in unicodedata.normalize("NFD", value.casefold())
        if unicodedata.category(char) != "Mn"
    ).strip()


def canonical_username(value: str) -> str:
    if not isinstance(value, str) or not re.fullmatch(r"[a-zA-Z0-9_]{3,30}", value):
        raise ValidationError(
            {"username": "Usa de 3 a 30 caracteres: a–z, números y guion bajo."}
        )
    return value.lower()


def username_fragment(value: str) -> str:
    value = value.removeprefix("@")
    if not re.fullmatch(r"[a-zA-Z0-9_]{2,30}", value):
        raise ValidationError(
            {"criterion": "Escribe de 2 a 30 caracteres: a–z, números y guion bajo."}
        )
    return value.lower()
