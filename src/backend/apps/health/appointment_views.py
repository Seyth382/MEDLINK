from django.shortcuts import get_object_or_404
from rest_framework import serializers, status
from rest_framework.response import Response

from apps.profiles.serializers import StrictIntegerField, StrictTextField

from . import appointments
from .serializers import StrictSerializer, StrictUUIDField
from .treatment_views import TreatmentView, paginated


class AppointmentDateField(serializers.DateField):
    def to_internal_value(self, data):
        value = super().to_internal_value(data)
        if data != value.isoformat():
            raise serializers.ValidationError("Introduce una fecha válida.")
        return value


class AppointmentTimeField(serializers.TimeField):
    def to_internal_value(self, data):
        value = super().to_internal_value(data)
        if data != value.isoformat(timespec="minutes"):
            raise serializers.ValidationError("Introduce una hora válida.")
        return value


class OperationCommand(StrictSerializer):
    operation_id = StrictUUIDField()


class WithdrawCommand(OperationCommand):
    version = StrictIntegerField(min_value=1, max_value=2147483647)


class AppointmentFields(StrictSerializer):
    title = StrictTextField(max_length=160)
    local_date = AppointmentDateField(input_formats=["%Y-%m-%d"])
    local_time = AppointmentTimeField(
        input_formats=["%H:%M"], allow_null=True, default=None
    )
    professional = StrictTextField(max_length=160, allow_blank=True, default="")
    location = StrictTextField(max_length=160, allow_blank=True, default="")


class CreateCommand(AppointmentFields, OperationCommand):
    time_zone = StrictTextField(max_length=128)


class EditCommand(AppointmentFields, WithdrawCommand):
    pass


class AppointmentSummarySerializer(serializers.Serializer):
    id = serializers.UUIDField()
    title = serializers.CharField()
    local_date = serializers.DateField()
    local_time = serializers.TimeField(format="%H:%M", allow_null=True)
    time_zone = serializers.CharField()


class AppointmentSerializer(AppointmentSummarySerializer):
    version = serializers.IntegerField()
    professional = serializers.CharField()
    location = serializers.CharField()


class AppointmentOperationSerializer(serializers.Serializer):
    operation_id = serializers.UUIDField()
    appointment_id = serializers.UUIDField()
    action = serializers.CharField()
    resulting_version = serializers.IntegerField()
    ambiguity_offset = serializers.IntegerField(allow_null=True)


class AppointmentListView(TreatmentView):
    def get(self, request):
        return paginated(
            request,
            appointments.upcoming_appointments(request.user),
            AppointmentSerializer,
        )

    def post(self, request):
        operation, created = appointments.change_appointment(
            request.user, "create", **self.values(CreateCommand)
        )
        return Response(
            AppointmentOperationSerializer(operation).data,
            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
        )


class AppointmentSummaryView(TreatmentView):
    http_method_names = ["get", "head", "options"]

    def get(self, request):
        items = appointments.upcoming_appointments(request.user)[:3]
        return Response(
            {"results": AppointmentSummarySerializer(items, many=True).data}
        )


class AppointmentDetailView(TreatmentView):
    def get(self, request, appointment_id):
        item = get_object_or_404(
            appointments.upcoming_appointments(request.user), pk=appointment_id
        )
        return Response(AppointmentSerializer(item).data)

    def post(self, request, appointment_id):
        operation, _ = appointments.change_appointment(
            request.user,
            "edit",
            appointment_id=appointment_id,
            **self.values(EditCommand),
        )
        return Response(AppointmentOperationSerializer(operation).data)


class AppointmentWithdrawView(TreatmentView):
    http_method_names = ["post", "options"]

    def post(self, request, appointment_id):
        operation, _ = appointments.change_appointment(
            request.user,
            "withdraw",
            appointment_id=appointment_id,
            **self.values(WithdrawCommand),
        )
        return Response(AppointmentOperationSerializer(operation).data)


class AppointmentOperationView(TreatmentView):
    http_method_names = ["get", "head", "options"]

    def get(self, request, operation_id):
        operation = get_object_or_404(
            appointments.own_operations(request.user), operation_id=operation_id
        )
        return Response(AppointmentOperationSerializer(operation).data)
