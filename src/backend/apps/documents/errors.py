from rest_framework.exceptions import APIException


class DocumentError(APIException):
    def __init__(self, code, message, status=503):
        self.default_code = code
        self.status_code = status
        super().__init__(message, code)


def unavailable():
    return DocumentError(
        "unavailable",
        "No se pudo completar el guardado o la consulta. Intenta de nuevo.",
    )
