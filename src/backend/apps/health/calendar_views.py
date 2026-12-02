import re
from datetime import UTC, date, datetime

from django.shortcuts import get_object_or_404
from rest_framework import serializers, status
from rest_framework.response import Response

from apps.profiles.serializers import StrictIntegerField, StrictTextField

from . import calendar_service
from .appointment_views import (
    AppointmentDateField,
    AppointmentSummarySerializer,
    AppointmentTimeField,
    OperationCommand,
)
from .calendar_access import check_calendar_account
from .medication_views import MedicationCommand, MedicationVersionCommand
from .serializers import StrictSerializer, StrictUUIDField
from .treatment_views import TreatmentView


class MonthQuery(StrictSerializer):
    month = StrictTextField(max_length=7, trim_whitespace=False)

    def validate_month(self, value):
        try:
            if re.fullmatch(r"[0-9]{4}-[0-9]{2}", value):
                return date.fromisoformat(value + "-01")
        except ValueError:
            pass
        raise serializers.ValidationError("Introduce un mes válido.")


class DayQuery(StrictSerializer):
    date = AppointmentDateField(input_formats=["%Y-%m-%d"])
    time_zone = StrictTextField(max_length=128)


class PeriodDates(StrictSerializer):
    start_date = AppointmentDateField(input_formats=["%Y-%m-%d"])
    end_date = AppointmentDateField(input_formats=["%Y-%m-%d"], allow_null=True)


class NewMedication(MedicationCommand):
    treatment_id = StrictUUIDField(allow_null=True, default=None)


class CreatePeriod(PeriodDates, OperationCommand):
    medication_id = StrictUUIDField(required=False)
    new_medication = NewMedication(required=False)

    def validate(self, attrs):
        if ("medication_id" in attrs) == ("new_medication" in attrs):
            raise serializers.ValidationError(
                "Elige una ficha existente o registra una nueva."
            )
        return attrs


class EditPeriod(PeriodDates, MedicationVersionCommand, OperationCommand):
    pass


class StrictTaken(serializers.BooleanField):
    def to_internal_value(self, data):
        if type(data) is not bool:
            raise serializers.ValidationError("Indica si tomaste el medicamento.")
        return data


class IntakeCommand(MedicationVersionCommand, OperationCommand):
    local_date = AppointmentDateField(input_formats=["%Y-%m-%d"])
    taken = StrictTaken()
    time_zone = StrictTextField(max_length=128)


class ScheduleCommand(StrictSerializer):
    mode = serializers.ChoiceField(choices=("untimed", "fixed", "interval"))
    fixed_times = serializers.ListField(
        child=AppointmentTimeField(input_formats=["%H:%M"]),
        min_length=1,
        max_length=1440,
        required=False,
    )
    interval_hours = StrictIntegerField(
        min_value=1,
        max_value=2147483647,
        required=False,
    )
    first_time = AppointmentTimeField(input_formats=["%H:%M"], required=False)

    def validate(self, attrs):
        expected = {
            "untimed": set(),
            "fixed": {"fixed_times"},
            "interval": {"interval_hours", "first_time"},
        }[attrs["mode"]]
        if set(attrs) - {"mode"} != expected:
            raise serializers.ValidationError(
                "Completa los datos de la modalidad elegida."
            )
        if attrs["mode"] == "fixed":
            times = attrs["fixed_times"]
            if len(times) != len(set(times)):
                raise serializers.ValidationError(
                    {"fixed_times": ["Elimina las horas repetidas."]}
                )
            attrs["fixed_times"] = [
                hour.isoformat(timespec="minutes") for hour in sorted(times)
            ]
        if attrs["mode"] == "interval":
            attrs["first_time"] = attrs["first_time"].isoformat(timespec="minutes")
        return attrs


class CreateScheduledPeriod(CreatePeriod):
    schedule = ScheduleCommand()
    time_zone = StrictTextField(max_length=128)


class ChangeSchedule(MedicationVersionCommand, OperationCommand):
    effective_date = AppointmentDateField(input_formats=["%Y-%m-%d"])
    schedule = ScheduleCommand()
    time_zone = StrictTextField(max_length=128, required=False)


class ScheduledIntakeCommand(IntakeCommand):
    occurrence_key = StrictTextField(max_length=32, trim_whitespace=False)

    def validate_occurrence_key(self, value):
        if value == "untimed" or re.fullmatch(
            r"fixed:(?:[01][0-9]|2[0-3]):[0-5][0-9]", value
        ):
            return value
        if re.fullmatch(
            r"interval:[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}Z", value
        ):
            try:
                datetime.fromisoformat(value.removeprefix("interval:"))
            except ValueError:
                pass
            else:
                return value
        raise serializers.ValidationError("Elige una toma válida.")


class DayIndicatorSerializer(serializers.Serializer):
    date = serializers.DateField()
    has_appointments = serializers.BooleanField()
    has_medications = serializers.BooleanField()


class MonthSerializer(serializers.Serializer):
    month = serializers.CharField()
    days = DayIndicatorSerializer(many=True)


class CalendarAppointmentSerializer(AppointmentSummarySerializer):
    is_past = serializers.BooleanField()


class MedicationPeriodSerializer(serializers.Serializer):
    period_id = serializers.UUIDField()
    version = serializers.IntegerField()
    name = serializers.CharField()
    treatment_name = serializers.CharField(allow_null=True)
    start_date = serializers.DateField()
    end_date = serializers.DateField(allow_null=True)
    archived = serializers.BooleanField()


class DailyMedicationSerializer(MedicationPeriodSerializer):
    status = serializers.CharField()
    recorded_at = serializers.DateTimeField(default_timezone=UTC, allow_null=True)


class DaySerializer(serializers.Serializer):
    date = serializers.DateField()
    today = serializers.DateField()
    appointments = CalendarAppointmentSerializer(many=True)
    medications = DailyMedicationSerializer(many=True)


class DailyIntakeSerializer(serializers.Serializer):
    occurrence_key = serializers.CharField()
    local_time = serializers.TimeField(format="%H:%M", allow_null=True)
    utc_offset_seconds = serializers.IntegerField(allow_null=True)
    status = serializers.CharField()
    recorded_at = serializers.DateTimeField(default_timezone=UTC, allow_null=True)


class ScheduledMedicationSerializer(MedicationPeriodSerializer):
    time_zone = serializers.CharField(allow_null=True)
    today = serializers.DateField()
    schedule = serializers.DictField(allow_null=True)
    intakes = DailyIntakeSerializer(many=True)


class ScheduledDaySerializer(DaySerializer):
    medications = ScheduledMedicationSerializer(many=True)


class CalendarOperationSerializer(serializers.Serializer):
    operation_id = serializers.UUIDField()
    period_id = serializers.UUIDField()
    action = serializers.CharField()
    resulting_version = serializers.IntegerField()


class ScheduleOperationSerializer(CalendarOperationSerializer):
    local_date = serializers.DateField(allow_null=True)
    occurrence_key = serializers.CharField(allow_null=True)
    ambiguity_offset = serializers.IntegerField(allow_null=True)


class CalendarView(TreatmentView):
    def initial(self, request, *args, **kwargs):
        super().initial(request, *args, **kwargs)
        check_calendar_account(request, required=True)
        contract = request.headers.get("X-Medlink-Calendar-Contract", "1")
        if contract not in ("1", "2"):
            raise calendar_service.CalendarRefreshRequired
        self.contract = int(contract)

    def handle_exception(self, exc):
        if isinstance(exc, calendar_service.CalendarRefreshRequired):
            return Response(
                {
                    "code": exc.default_code,
                    "message": "Recarga la página para actualizar Calendario.",
                },
                status=409,
            )
        if isinstance(exc, calendar_service.ScheduleHasIntakes):
            day = exc.last_recorded_date.isoformat()
            message = f"Elige una fecha posterior a la última toma registrada ({day})."
            return Response(
                {
                    "code": exc.default_code,
                    "message": message,
                    "last_recorded_date": day,
                    "errors": {"effective_date": [message]},
                },
                status=409,
            )
        if isinstance(exc, calendar_service.IntakeAlreadyRecorded):
            day = exc.local_date.isoformat()
            return Response(
                {
                    "code": exc.default_code,
                    "message": f"Esta toma ya quedó registrada el {day}.",
                    "local_date": day,
                },
                status=409,
            )
        return super().handle_exception(exc)

    def receipt(self, operation, status_code=200):
        serializer = (
            ScheduleOperationSerializer
            if self.contract == 2
            else CalendarOperationSerializer
        )
        return Response(serializer(operation).data, status=status_code)

    def query(self, serializer):
        params = list(self.request.query_params.lists())
        if any(len(values) != 1 for _, values in params):
            raise serializers.ValidationError("Envía cada parámetro una sola vez.")
        query = serializer(data={name: values[0] for name, values in params})
        query.is_valid(raise_exception=True)
        return query.validated_data


class CalendarMonthView(CalendarView):
    http_method_names = ["get", "head", "options"]

    def get(self, request):
        result = calendar_service.calendar_month(
            request.user, self.query(MonthQuery)["month"]
        )
        return Response(MonthSerializer(result).data)


class CalendarDayView(CalendarView):
    http_method_names = ["get", "head", "options"]

    def get(self, request):
        query = self.query(DayQuery)
        result = calendar_service.calendar_day(
            request.user, query["date"], query["time_zone"], contract=self.contract
        )
        serializer = ScheduledDaySerializer if self.contract == 2 else DaySerializer
        return Response(serializer(result).data)


class CreatePeriodView(CalendarView):
    http_method_names = ["post", "options"]

    def post(self, request):
        serializer = CreateScheduledPeriod if self.contract == 2 else CreatePeriod
        operation, created = calendar_service.change_calendar(
            request.user, "create", contract=self.contract, **self.values(serializer)
        )
        return self.receipt(
            operation, status.HTTP_201_CREATED if created else status.HTTP_200_OK
        )


class EditPeriodView(CalendarView):
    http_method_names = ["post", "options"]

    def post(self, request, period_id):
        operation, _ = calendar_service.change_calendar(
            request.user,
            "edit",
            period_id=period_id,
            contract=self.contract,
            **self.values(EditPeriod),
        )
        return self.receipt(operation)


class ChangeScheduleView(CalendarView):
    http_method_names = ["post", "options"]

    def post(self, request, period_id):
        if self.contract != 2:
            raise calendar_service.CalendarRefreshRequired
        operation, _ = calendar_service.change_calendar(
            request.user,
            "schedule",
            period_id=period_id,
            contract=self.contract,
            **self.values(ChangeSchedule),
        )
        return self.receipt(operation)


class IntakeView(CalendarView):
    http_method_names = ["post", "options"]

    def post(self, request, period_id):
        serializer = ScheduledIntakeCommand if self.contract == 2 else IntakeCommand
        operation, _ = calendar_service.change_calendar(
            request.user,
            "intake",
            period_id=period_id,
            contract=self.contract,
            **self.values(serializer),
        )
        return self.receipt(operation)


class CalendarOperationView(CalendarView):
    http_method_names = ["get", "head", "options"]

    def get(self, request, operation_id):
        operation = get_object_or_404(
            calendar_service.own_operations(request.user), operation_id=operation_id
        )
        return self.receipt(operation)
