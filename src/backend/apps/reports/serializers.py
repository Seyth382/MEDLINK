from rest_framework import serializers

from apps.profiles.serializers import CandidateSerializer, StrictTextField
from apps.sharing.serializers import VersionCommand

from .models import ACTIONS, STATES


class ContentCommand(VersionCommand):
    title = StrictTextField(max_length=160, allow_blank=True, trim_whitespace=True)
    content = StrictTextField(max_length=10000, allow_blank=True, trim_whitespace=True)
    report_date = serializers.DateField(allow_null=True)


class CreateCommand(ContentCommand):
    access_id = serializers.UUIDField()
    correction_of = serializers.UUIDField(allow_null=True)
    action = serializers.ChoiceField(choices=["save", "submit"])


class ReportSummarySerializer(serializers.Serializer):
    id = serializers.UUIDField()
    document_id = serializers.UUIDField()
    access_id = serializers.UUIDField()
    correction_of_id = serializers.UUIDField(allow_null=True)
    document_title = serializers.CharField()
    title = serializers.CharField(allow_blank=True)
    report_date = serializers.DateField(allow_null=True)
    state = serializers.ChoiceField(choices=STATES)
    version = serializers.IntegerField()
    owner_reference = CandidateSerializer()
    author_reference = CandidateSerializer()
    contribution_granted_at = serializers.DateTimeField()
    created_at = serializers.DateTimeField()
    updated_at = serializers.DateTimeField()
    submitted_at = serializers.DateTimeField(allow_null=True)
    decided_at = serializers.DateTimeField(allow_null=True)
    decision_actor = serializers.CharField(allow_null=True)


class ReportDetailSerializer(ReportSummarySerializer):
    content = serializers.CharField(allow_blank=True)


class OperationSerializer(serializers.Serializer):
    operation_id = serializers.UUIDField()
    action = serializers.ChoiceField(choices=ACTIONS)
    expected_version = serializers.IntegerField()
    resulting_version = serializers.IntegerField()
    resulting_state = serializers.ChoiceField(choices=STATES)
    created_at = serializers.DateTimeField()
    report = ReportDetailSerializer()
