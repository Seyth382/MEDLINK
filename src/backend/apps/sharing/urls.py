from django.urls import path

from . import views

urlpatterns = [
    path(
        "accesses/<str:access_id>/contribution/grant/",
        views.ContributionGrantView.as_view(),
    ),
    path(
        "accesses/<str:access_id>/contribution/revoke/",
        views.ContributionRevokeView.as_view(),
    ),
    path("documents/<str:document_id>/selection/", views.SelectionView.as_view()),
    path("documents/<str:document_id>/accesses/", views.AccessListView.as_view()),
    path("documents/<str:document_id>/grant/", views.GrantView.as_view()),
    path("accesses/<str:access_id>/revoke/", views.RevokeView.as_view()),
    path("operations/<str:operation_id>/", views.OperationView.as_view()),
    path("received/", views.ReceivedListView.as_view()),
    path("received/<str:access_id>/", views.ReceivedDetailView.as_view()),
    path("received/<str:access_id>/download/", views.ReceivedDownloadView.as_view()),
]
