from rest_framework import serializers

from .models import BLOOD_VALUES, STATES


class HistoryEntrySerializer(serializers.Serializer):
    document_id = serializers.UUIDField()
    title = serializers.CharField()
    emission_date = serializers.DateField(allow_null=True)
    date_mode = serializers.ChoiceField(
        choices=["extracted", "corrected", "absent", "unresolved"]
    )
    result_count = serializers.IntegerField()
    confirmed_at = serializers.DateTimeField()


class StrictSerializer(serializers.Serializer):
    def to_internal_value(self, data):
        if not isinstance(data, dict) or set(data) - set(self.fields):
            raise serializers.ValidationError(
                {"non_field_errors": ["Los campos enviados no son válidos."]}
            )
        return super().to_internal_value(data)


class EntrySerializer(StrictSerializer):
    id = serializers.UUIDField(required=False, allow_null=True)
    text = serializers.CharField(max_length=200, trim_whitespace=True)


class SectionSerializer(StrictSerializer):
    state = serializers.ChoiceField(choices=STATES)
    entries = EntrySerializer(many=True, max_length=20)
    discard_entries = serializers.BooleanField(default=False)

    def validate(self, attrs):
        entries = attrs["entries"]
        if (attrs["state"] == "provided") != bool(entries):
            raise serializers.ValidationError(
                "Indica al menos una respuesta solo al elegir Sí."
            )
        ids = [entry["id"] for entry in entries if entry.get("id")]
        if len(ids) != len(set(ids)):
            raise serializers.ValidationError("No repitas una entrada.")
        return attrs


class BloodSerializer(StrictSerializer):
    state = serializers.ChoiceField(choices=["unanswered", "unknown", "provided"])
    value = serializers.ChoiceField(choices=["", *BLOOD_VALUES])

    def validate(self, attrs):
        if (attrs["state"] == "provided") != bool(attrs["value"]):
            raise serializers.ValidationError("Elige un grupo solo si lo conoces.")
        return attrs
