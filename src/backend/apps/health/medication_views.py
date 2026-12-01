from django.shortcuts import get_object_or_404
from rest_framework import serializers, status
from rest_framework.response import Response

from apps.profiles.serializers import StrictIntegerField, StrictTextField

from . import medications
from .serializers import StrictSerializer
from .treatment_views import TreatmentReferenceSerializer, TreatmentView, paginated


class MedicationUUIDField(serializers.UUIDField):
    def to_internal_value(self, data):
        if not isinstance(data, str):
            raise serializers.ValidationError("Introduce un UUID.")
        return super().to_internal_value(data)


class MedicationCommand(StrictSerializer):
    name = StrictTextField(max_length=100)
    treatment_id = MedicationUUIDField(allow_null=True)


class CreateMedicationCommand(MedicationCommand):
    treatment_id = MedicationUUIDField(allow_null=True, default=None)
    operation_id = MedicationUUIDField()


class MedicationVersionCommand(StrictSerializer):
    version = StrictIntegerField(min_value=1, max_value=2147483647)


class EditMedicationCommand(MedicationCommand, MedicationVersionCommand):
    pass


class MedicationSerializer(serializers.Serializer):
    id = serializers.UUIDField()
    name = serializers.CharField()
    version = serializers.IntegerField()
    treatment = TreatmentReferenceSerializer(allow_null=True)


class MedicationSummaryView(TreatmentView):
    http_method_names = ["get", "head", "options"]

    def get(self, request):
        return Response(medications.medication_summary(request.user))


class MedicationListView(TreatmentView):
    def get(self, request):
        query = medications.own_medications(request.user).order_by("-created_at", "-id")
        return paginated(request, query, MedicationSerializer)

    def post(self, request):
        medication, created = medications.create_medication(
            request.user, **self.values(CreateMedicationCommand)
        )
        return Response(
            MedicationSerializer(medication).data,
            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
        )


class MedicationDetailView(TreatmentView):
    def get(self, request, medication_id):
        medication = get_object_or_404(
            medications.own_medications(request.user), pk=medication_id
        )
        return Response(MedicationSerializer(medication).data)

    def post(self, request, medication_id):
        medication = medications.edit_medication(
            request.user, medication_id, **self.values(EditMedicationCommand)
        )
        return Response(MedicationSerializer(medication).data)


class MedicationCreationView(TreatmentView):
    http_method_names = ["get", "head", "options"]

    def get(self, request, operation_id):
        medication = medications.recover_medication_creation(request.user, operation_id)
        return Response(MedicationSerializer(medication).data)


class MedicationDeletionView(TreatmentView):
    def get(self, request, medication_id):
        medication = medications.read_medication_deletion(request.user, medication_id)
        if medication is None:
            return Response({"deleted": True})
        return Response(
            {"deleted": False, "medication": MedicationSerializer(medication).data}
        )

    def post(self, request, medication_id):
        medications.delete_medication(
            request.user, medication_id, **self.values(MedicationVersionCommand)
        )
        return Response(status=status.HTTP_204_NO_CONTENT)
