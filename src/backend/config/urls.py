from django.urls import include, path

from .health import HealthView

urlpatterns = [
    path("api/health/", HealthView.as_view(), name="health"),
    path("api/auth/", include("apps.accounts.urls")),
    path("api/administration/", include("apps.accounts.administration_urls")),
    path("api/profile/", include("apps.profiles.urls")),
    path("api/profiles/", include("apps.profiles.discovery_urls")),
    path("api/documents/", include("apps.documents.urls")),
    path("api/sharing/", include("apps.sharing.urls")),
    path("api/reports/", include("apps.reports.urls")),
    path("api/appointments/", include("apps.health.appointment_urls")),
    path("api/calendar/", include("apps.health.calendar_urls")),
    path("api/notifications/", include("apps.health.notification_urls")),
    path("api/history/", include("apps.health.urls")),
]
