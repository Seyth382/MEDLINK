from django.urls import path

from .notification_views import NotificationsView

urlpatterns = [path("", NotificationsView.as_view(), name="notifications")]
