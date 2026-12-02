from rest_framework import serializers
from rest_framework.response import Response

from .exams import own_exams, recent_exams
from .treatment_views import (
    DocumentSummarySerializer,
    TreatmentReferenceSerializer,
    TreatmentView,
    paginated,
)


class ExamSerializer(DocumentSummarySerializer):
    treatments = TreatmentReferenceSerializer(many=True)


class ExamListView(TreatmentView):
    http_method_names = ["get", "head", "options"]

    def get(self, request):
        return paginated(request, own_exams(request.user), ExamSerializer)


class ExamSummarySerializer(serializers.Serializer):
    id = serializers.UUIDField()
    title = serializers.CharField()
    uploaded_at = serializers.DateTimeField()


class ExamSummaryView(TreatmentView):
    http_method_names = ["get", "head", "options"]

    def get(self, request):
        items = recent_exams(request.user)
        return Response({"results": ExamSummarySerializer(items, many=True).data})
