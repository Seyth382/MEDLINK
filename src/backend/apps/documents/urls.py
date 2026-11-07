from django.urls import path

from .views import DocumentDetailView, DocumentDownloadView, DocumentListView

urlpatterns = [
    path("", DocumentListView.as_view(), name="documents"),
    path("<str:document_id>/", DocumentDetailView.as_view(), name="document-detail"),
    path(
        "<str:document_id>/download/",
        DocumentDownloadView.as_view(),
        name="document-download",
    ),
]
