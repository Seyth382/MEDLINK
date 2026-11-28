from rest_framework import serializers

from .exams import own_exams
from .treatment_views import DocumentSummarySerializer, TreatmentView, paginated


class ExamTreatmentSerializer(serializers.Serializer):
    id = serializers.UUIDField()
    name = serializers.CharField()


class ExamSerializer(DocumentSummarySerializer):
    treatments = ExamTreatmentSerializer(many=True)


class ExamListView(TreatmentView):
    http_method_names = ["get", "head", "options"]

    def get(self, request):
        return paginated(request, own_exams(request.user), ExamSerializer)
