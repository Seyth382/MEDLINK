from django.utils import timezone
from rest_framework import serializers

from apps.health.serializers import BloodSerializer, SectionSerializer, StrictSerializer


class NameSerializer(StrictSerializer):
    display_name = serializers.CharField(
        max_length=80, allow_blank=True, trim_whitespace=True
    )


class ProfessionSerializer(StrictSerializer):
    profession = serializers.CharField(
        max_length=100, allow_blank=True, trim_whitespace=True
    )

    def to_internal_value(self, data):
        if (
            isinstance(data, dict)
            and "profession" in data
            and not isinstance(data["profession"], str)
        ):
            raise serializers.ValidationError({"profession": "Introduce un texto."})
        return super().to_internal_value(data)


class BirthSerializer(StrictSerializer):
    birth_date = serializers.DateField(allow_null=True, input_formats=["%Y-%m-%d"])

    def validate_birth_date(self, value):
        if value and value > timezone.now().date():
            raise serializers.ValidationError("La fecha no puede estar en el futuro.")
        return value


class TreatmentsSerializer(StrictSerializer):
    medications = SectionSerializer()
    therapies = SectionSerializer()


PAYLOAD_SERIALIZERS = {
    "name": NameSerializer,
    "birth": BirthSerializer,
    "allergies": SectionSerializer,
    "conditions": SectionSerializer,
    "treatments": TreatmentsSerializer,
    "blood": BloodSerializer,
}


class OperationSerializer(StrictSerializer):
    operation_id = serializers.UUIDField()


class StepSerializer(OperationSerializer):
    version = serializers.IntegerField(min_value=0)
    data = serializers.DictField()


class JourneySerializer(OperationSerializer):
    version = serializers.IntegerField(min_value=0)
    action = serializers.ChoiceField(choices=["omit", "complete"])


class StrictBooleanField(serializers.BooleanField):
    def to_internal_value(self, data):
        if type(data) is not bool:
            raise serializers.ValidationError("Elige visible u oculto.")
        return data


class VisibilityDataSerializer(StrictSerializer):
    allergies = StrictBooleanField()
    conditions = StrictBooleanField()
    medications = StrictBooleanField()
    therapies = StrictBooleanField()
    blood = StrictBooleanField()


class VisibilitySerializer(OperationSerializer):
    version = serializers.IntegerField(min_value=0)
    data = VisibilityDataSerializer()
