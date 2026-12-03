from rest_framework import serializers
from rest_framework.response import Response

from apps.accounts.expected_account import check_expected_account
from apps.accounts.views import AccessView
from apps.profiles.serializers import StrictTextField

from .appointment_dates import validated_zone
from .notifications import read_notifications
from .serializers import StrictSerializer


class NotificationsQuery(StrictSerializer):
    time_zone = StrictTextField(max_length=128, trim_whitespace=False)


class NotificationDateTimeSerializer(serializers.Serializer):
    local_date = serializers.DateField()
    local_time = serializers.TimeField(allow_null=True, format="%H:%M")
    time_zone = serializers.CharField()


class AppointmentNotificationSerializer(NotificationDateTimeSerializer):
    id = serializers.UUIDField()
    title = serializers.CharField()


class MedicationNotificationSerializer(NotificationDateTimeSerializer):
    period_id = serializers.UUIDField()
    occurrence_key = serializers.CharField()
    name = serializers.CharField()
    treatment_name = serializers.CharField(allow_null=True)
    utc_offset_seconds = serializers.IntegerField(allow_null=True)


class NotificationsSerializer(serializers.Serializer):
    appointments = AppointmentNotificationSerializer(many=True)
    medications = MedicationNotificationSerializer(many=True)
    refresh_after_ms = serializers.IntegerField()


class NotificationsView(AccessView):
    http_method_names = ["get", "head", "options"]

    def get(self, request):
        check_expected_account(request, "X-Notifications-Account", required=True)
        params = list(request.query_params.lists())
        if any(len(values) != 1 for _, values in params):
            raise serializers.ValidationError("Envía cada parámetro una sola vez.")
        query = NotificationsQuery(data=dict(request.query_params.items()))
        query.is_valid(raise_exception=True)
        zone = validated_zone(query.validated_data["time_zone"])
        return Response(
            NotificationsSerializer(read_notifications(request.user, zone)).data
        )
