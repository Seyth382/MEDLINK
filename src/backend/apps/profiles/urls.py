from django.urls import path

from .views import JourneyView, OfferView, ProfessionView, ProfileView, StepView

urlpatterns = [
    path("", ProfileView.as_view()),
    path("profession/", ProfessionView.as_view()),
    path("offer/", OfferView.as_view()),
    path("steps/<str:step>/", StepView.as_view()),
    path("journey/", JourneyView.as_view()),
]
