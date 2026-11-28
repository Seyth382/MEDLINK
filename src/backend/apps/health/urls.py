from django.urls import path

from . import exams_views, treatment_views
from .views import HistoryListView

urlpatterns = [
    path("exams/", exams_views.ExamListView.as_view()),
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
