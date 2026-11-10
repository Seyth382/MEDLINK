from django.urls import path

from apps.processing.views import ProcessingCommandView, ProcessingView

from .views import DocumentDetailView, DocumentDownloadView, DocumentListView

urlpatterns = [
    path("<uuid:document_id>/processing/", ProcessingView.as_view()),
    path(
        "<uuid:document_id>/processing/<str:command>/", ProcessingCommandView.as_view()
    ),
    path("", DocumentListView.as_view(), name="documents"),
    path("<str:document_id>/", DocumentDetailView.as_view(), name="document-detail"),
    path(
        "<str:document_id>/download/",
        DocumentDownloadView.as_view(),
        name="document-download",
    ),
]
