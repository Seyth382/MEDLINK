from django.urls import path

from . import calendar_views

urlpatterns = [
    path("month/", calendar_views.CalendarMonthView.as_view()),
    path("day/", calendar_views.CalendarDayView.as_view()),
    path("medication-periods/", calendar_views.CreatePeriodView.as_view()),
    path(
        "medication-periods/<str:period_id>/", calendar_views.EditPeriodView.as_view()
    ),
    path(
        "medication-periods/<str:period_id>/intake/",
        calendar_views.IntakeView.as_view(),
    ),
    path(
        "medication-periods/<str:period_id>/schedule/",
        calendar_views.ChangeScheduleView.as_view(),
    ),
    path(
        "operations/<str:operation_id>/", calendar_views.CalendarOperationView.as_view()
    ),
]
