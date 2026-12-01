from django.urls import path

from .models import DECLARED_TREATMENT_STEPS
from .views import (
    AvatarView,
    JourneyView,
    OfferView,
    ProfessionView,
    ProfileView,
    StepView,
    UsernameView,
    VisibilityPreviewView,
    VisibilityView,
)

urlpatterns = [
    path("", ProfileView.as_view()),
    path("username/", UsernameView.as_view()),
    path("visibility/", VisibilityView.as_view()),
    path("visibility/preview/", VisibilityPreviewView.as_view()),
    path("profession/", ProfessionView.as_view()),
    path("avatar/", AvatarView.as_view()),
    path("offer/", OfferView.as_view()),
    path("steps/<str:step>/", StepView.as_view()),
    path(
        "sections/<str:step>/",
        StepView.as_view(steps=DECLARED_TREATMENT_STEPS, advance_journey=False),
    ),
    path("journey/", JourneyView.as_view()),
]
