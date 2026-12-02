from django.urls import path

from . import exams_views, medication_views, treatment_views
from .views import ActivitySummaryView, HistoryListView

urlpatterns = [
    path("exams/", exams_views.ExamListView.as_view()),
    path("exams/summary/", exams_views.ExamSummaryView.as_view()),
    path("activity/summary/", ActivitySummaryView.as_view()),
    path("medications/", medication_views.MedicationListView.as_view()),
    path("medications/summary/", medication_views.MedicationSummaryView.as_view()),
    path(
        "medications/creation/<str:operation_id>/",
        medication_views.MedicationCreationView.as_view(),
    ),
    path(
        "medications/<str:medication_id>/",
        medication_views.MedicationDetailView.as_view(),
    ),
    path(
        "medications/<str:medication_id>/deletion/",
        medication_views.MedicationDeletionView.as_view(),
    ),
    path("", HistoryListView.as_view(), name="history"),
    path("treatments/", treatment_views.TreatmentListView.as_view()),
    path(
        "treatments/creation/<str:operation_id>/",
        treatment_views.CreationView.as_view(),
    ),
    path(
        "treatments/<str:treatment_id>/", treatment_views.TreatmentDetailView.as_view()
    ),
    path(
        "treatments/<str:treatment_id>/candidates/",
        treatment_views.CandidatesView.as_view(),
    ),
    path("treatments/<str:treatment_id>/color/", treatment_views.ColorView.as_view()),
    path(
        "treatments/<str:treatment_id>/documents/<str:document_id>/",
        treatment_views.MembershipView.as_view(),
    ),
    path("unassigned/", treatment_views.UnassignedView.as_view()),
    path(
        "documents/<str:document_id>/accepted-reports/",
        treatment_views.AcceptedReportsView.as_view(),
    ),
]
