import re

from rest_framework.exceptions import APIException, ValidationError


class CalendarAccountChanged(APIException):
    status_code = 409
    default_code = "account_changed"


def check_calendar_account(request, *, required=False):
    expected = request.headers.get("X-Calendar-Account")
    if expected is None and not required:
        return
    if expected is None or not re.fullmatch(r"[1-9][0-9]{0,18}", expected):
        raise ValidationError({"account": ["Indica la cuenta de origen."]})
    if expected != str(request.user.pk):
        raise CalendarAccountChanged
