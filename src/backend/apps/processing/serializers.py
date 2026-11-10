from rest_framework import serializers

from apps.health.serializers import StrictSerializer


class StartSerializer(StrictSerializer):
    version = serializers.IntegerField(min_value=0)
    operation_id = serializers.UUIDField()
    replace_draft = serializers.BooleanField(default=False)


class CommandSerializer(StrictSerializer):
    version = serializers.IntegerField(min_value=0)
    operation_id = serializers.UUIDField()
    draft_id = serializers.UUIDField()
    draft_version = serializers.IntegerField(min_value=0)
    attempt_id = serializers.UUIDField()


class SaveSerializer(CommandSerializer):
    data = serializers.DictField()
