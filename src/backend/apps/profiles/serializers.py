from django.utils import timezone
from rest_framework import serializers

from apps.health.serializers import BloodSerializer, SectionSerializer, StrictSerializer

from .models import AVATARS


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


class StrictTextField(serializers.CharField):
    def to_internal_value(self, data):
        if not isinstance(data, str):
            raise serializers.ValidationError("Introduce un texto.")
        return super().to_internal_value(data)


class StrictIntegerField(serializers.IntegerField):
    def to_internal_value(self, data):
        if type(data) is not int:
            raise serializers.ValidationError("Introduce un número entero.")
        return super().to_internal_value(data)


class UsernameSerializer(OperationSerializer):
    version = StrictIntegerField(min_value=0)
    username = StrictTextField(max_length=30, allow_null=True, trim_whitespace=False)

    def validate_username(self, value):
        from .normalization import canonical_username

        return canonical_username(value) if value is not None else None


class AvatarDataSerializer(StrictSerializer):
    avatar = StrictTextField(max_length=16, trim_whitespace=False)

    def validate_avatar(self, value):
        if value not in AVATARS:
            raise serializers.ValidationError("Elige un icono del catálogo.")
        return value


class AvatarSerializer(OperationSerializer):
    version = StrictIntegerField(min_value=0)
    data = AvatarDataSerializer()


class SearchSerializer(StrictSerializer):
    mode = serializers.ChoiceField(choices=["username", "name", "username_partial"])
    criterion = StrictTextField(max_length=80, trim_whitespace=False)
    page = StrictIntegerField(min_value=1, max_value=2147483647, default=1)


class UsernameStateSerializer(serializers.Serializer):
    username = serializers.CharField(allow_null=True)
    version = serializers.IntegerField()
    operation_id = serializers.UUIDField(allow_null=True)
    updated_at = serializers.DateTimeField(allow_null=True)


class CandidateSerializer(serializers.Serializer):
    username = serializers.CharField()
    display_name = serializers.CharField()
    profession = serializers.CharField()


class SearchResultSerializer(serializers.Serializer):
    count = serializers.IntegerField()
    page = serializers.IntegerField()
    previous_page = serializers.IntegerField(allow_null=True)
    next_page = serializers.IntegerField(allow_null=True)
    results = CandidateSerializer(many=True)


class VisibleProfileSerializer(CandidateSerializer):
    sections = serializers.DictField()
