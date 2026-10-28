from django.urls import path
from django.views.decorators.csrf import ensure_csrf_cookie
from rest_framework.response import Response
from rest_framework.views import APIView

from config.urls import urlpatterns as application_patterns


class ProtectedView(APIView):
    def get(self, request):
        return Response({"authenticated": True})

    def post(self, request):
        return Response({"accepted": True})


# Solo URLconf de pruebas; no existe una ruta equivalente en la aplicación.
urlpatterns = [
    *application_patterns,
    path("protected/", ensure_csrf_cookie(ProtectedView.as_view())),
]
