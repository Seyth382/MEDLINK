from apps.accounts.expected_account import check_expected_account


def check_calendar_account(request, *, required=False):
    check_expected_account(request, "X-Calendar-Account", required=required)
