from django.urls import path

from .administration_views import (
    AccountActionView,
    AccountSearchView,
    AccountsView,
    AccountView,
    AuditView,
    StaffView,
)

app_name = "administration"
urlpatterns = [
    path("accounts/", AccountsView.as_view(), name="accounts"),
    path("accounts/search/", AccountSearchView.as_view(), name="search"),
    path("accounts/<str:account_id>/", AccountView.as_view(), name="account"),
    path(
        "accounts/<str:account_id>/actions/",
        AccountActionView.as_view(),
        name="actions",
    ),
    path("staff/", StaffView.as_view(), name="staff"),
    path("audit/", AuditView.as_view(), name="audit"),
]
