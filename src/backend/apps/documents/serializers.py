from rest_framework import serializers

from apps.health.serializers import StrictSerializer

from .models import CATEGORIES, Document
from .storage import MAX_BYTES


class UploadSerializer(StrictSerializer):
    file = serializers.FileField(max_length=255)
    title = serializers.CharField(max_length=160, trim_whitespace=True)
    category = serializers.ChoiceField(choices=CATEGORIES)
    document_date = serializers.DateField(
        required=False, allow_null=True, input_formats=["%Y-%m-%d"]
    )

    def to_internal_value(self, data):
        if hasattr(data, "lists") and any(len(v) != 1 for _, v in data.lists()):
            raise serializers.ValidationError("No repitas campos en el envío.")
        return super().to_internal_value(data)

    def validate_file(self, value):
        if not 0 < value.size <= MAX_BYTES:
            raise serializers.ValidationError(
                "El archivo debe tener entre 1 byte y 10 MiB."
            )
        return value


class DocumentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Document
        fields = [
            "id",
            "title",
            "category",
            "document_date",
            "original_name",
            "format",
            "size",
            "uploaded_at",
        ]
