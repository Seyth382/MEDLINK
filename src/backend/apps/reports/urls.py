from django.urls import path

from . import views

urlpatterns = [
    path("own/", views.ListView.as_view()),
    path("own/<str:report_id>/", views.DetailView.as_view()),
    path("received/", views.ReceivedListView.as_view()),
    path("received/<str:report_id>/", views.ReceivedDetailView.as_view()),
    path("operations/<str:operation_id>/", views.OperationView.as_view()),
]
for action in ["save", "submit", "withdraw", "accept", "reject"]:
    group = "received" if action in ["accept", "reject"] else "own"
    urlpatterns.append(
        path(
            f"{group}/<str:report_id>/{action}/",
            views.CommandView.as_view(action=action),
        )
    )
