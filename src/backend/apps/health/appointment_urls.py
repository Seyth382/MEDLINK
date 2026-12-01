from django.urls import path

from . import appointment_views

urlpatterns = [
    path("", appointment_views.AppointmentListView.as_view()),
    path("summary/", appointment_views.AppointmentSummaryView.as_view()),
    path(
        "operations/<str:operation_id>/",
        appointment_views.AppointmentOperationView.as_view(),
    ),
    path("<str:appointment_id>/", appointment_views.AppointmentDetailView.as_view()),
    path(
        "<str:appointment_id>/withdraw/",
        appointment_views.AppointmentWithdrawView.as_view(),
    ),
]
