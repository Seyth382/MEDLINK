from rest_framework.exceptions import APIException


class ProcessingError(APIException):
    def __init__(self, code, message, status=409):
        self.default_code = code
        self.status_code = status
        super().__init__(message, code)


def conflict():
    return ProcessingError(
        "version_conflict",
        "El estado cambió. Recupera la versión vigente antes de continuar.",
    )
