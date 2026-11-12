from rest_framework import serializers

from apps.documents.serializers import DocumentSerializer
from apps.health.serializers import StrictSerializer
from apps.profiles.normalization import canonical_username
from apps.profiles.serializers import (
    CandidateSerializer,
    StrictIntegerField,
    StrictTextField,
)


class SelectionCommand(StrictSerializer):
    username = StrictTextField(max_length=31)

    def validate_username(self, value):
        return canonical_username(value.removeprefix("@"))


class VersionCommand(StrictSerializer):
    version = StrictIntegerField(min_value=0, max_value=2147483647)
    operation_id = serializers.UUIDField()


class GrantCommand(VersionCommand):
    owner_username = StrictTextField(max_length=30)
    recipient_username = StrictTextField(max_length=30)

    def validate_owner_username(self, value):
        return canonical_username(value)

    def validate_recipient_username(self, value):
        return canonical_username(value)


class AccessSerializer(serializers.Serializer):
    id = serializers.UUIDField()
    document_id = serializers.UUIDField()
    state = serializers.ChoiceField(choices=["granted", "revoked"])
    version = serializers.IntegerField()
    granted_at = serializers.DateTimeField()
    revoked_at = serializers.DateTimeField(allow_null=True)
    updated_at = serializers.DateTimeField()
    owner_reference = CandidateSerializer()
    recipient_reference = CandidateSerializer()


class SelectionSerializer(serializers.Serializer):
    document_id = serializers.UUIDField()
    owner_username = serializers.CharField()
    recipient = CandidateSerializer()
    version = serializers.IntegerField()
    access = AccessSerializer(allow_null=True)


class OperationSerializer(serializers.Serializer):
    operation_id = serializers.UUIDField()
    action = serializers.ChoiceField(choices=["grant", "revoke"])
    changed = serializers.BooleanField()
    expected_version = serializers.IntegerField()
    resulting_version = serializers.IntegerField()
    created_at = serializers.DateTimeField()
    access = AccessSerializer()


class ReceivedSerializer(serializers.Serializer):
    id = serializers.UUIDField()
    document = DocumentSerializer()
    owner_reference = CandidateSerializer()
    granted_at = serializers.DateTimeField()
