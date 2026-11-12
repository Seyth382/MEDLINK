from django.urls import path

from .views import ProfileSearchView, VisibleProfileView

urlpatterns = [
    path("search/", ProfileSearchView.as_view()),
    path("by-username/<str:username>/", VisibleProfileView.as_view()),
]
