from .exams import own_exams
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
