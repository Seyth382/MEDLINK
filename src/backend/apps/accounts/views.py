from datetime import timedelta

from django.contrib.auth import authenticate, login, logout
from django.db import DatabaseError, connection, transaction
from django.http import JsonResponse
from django.middleware.csrf import get_token
from django.utils import timezone
from django.utils.decorators import method_decorator
from django.views.decorators.csrf import csrf_protect
from rest_framework import exceptions
from rest_framework.parsers import JSONParser
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import User
from .roles import can_administer
from .serializers import LoginSerializer, LogoutSerializer, RegisterSerializer
from .services import QuotaExceeded, create_account, reserve_attempt


def csrf_failure(request, reason=""):
    response = JsonResponse(
        {
            "code": "csrf_failed",
            "message": "La protección de seguridad venció. Prepárala de nuevo.",
        },
        status=403,
    )
    response["Cache-Control"] = "no-store"
    return response


class AccessView(APIView):
    parser_classes = [JSONParser]
    http_method_names = ["get", "post", "head", "options"]

    def initial(self, request, *args, **kwargs):
        # El backend de sesiones puede tratar errores de lectura como sesión
        # inexistente; comprobar disponibilidad antes de resolver la identidad.
        with connection.cursor() as cursor:
            cursor.execute("SELECT 1")
        super().initial(request, *args, **kwargs)

    def handle_exception(self, exc):
        if isinstance(exc, DatabaseError):
            return Response(
                {
                    "code": "unavailable",
                    "message": "El servicio no está disponible. Intenta más tarde.",
                },
                status=503,
            )
        if isinstance(exc, QuotaExceeded):
            return Response(
                {
                    "code": "rate_limited",
                    "message": "Demasiados intentos. Intenta más tarde.",
                },
                status=429,
                headers={"Retry-After": str(exc.retry_after)},
            )
        if isinstance(exc, exceptions.ValidationError):
            return Response(
                {
                    "code": "validation_error",
                    "message": "Revisa los campos indicados.",
                    "errors": exc.detail,
                },
                status=400,
            )
        if isinstance(exc, (exceptions.NotAuthenticated, exceptions.PermissionDenied)):
            return Response(
                {
                    "code": "session_required",
                    "message": "Inicia sesión para continuar.",
                },
                status=403,
            )
        if isinstance(exc, exceptions.APIException):
            return Response(
                {
                    "code": str(exc.default_code),
                    "message": "La solicitud no es válida.",
                },
                status=exc.status_code,
            )
        return Response(
            {
                "code": "unexpected_error",
                "message": "No se pudo completar la operación.",
            },
            status=500,
        )

    def finalize_response(self, request, response, *args, **kwargs):
        response = super().finalize_response(request, response, *args, **kwargs)
        response["Cache-Control"] = "no-store"
        return response


class PublicView(AccessView):
    permission_classes = [AllowAny]


class CsrfView(PublicView):
    def get(self, request):
        return Response({"csrf_token": get_token(request)})


class SessionView(PublicView):
    def get(self, request):
        return Response({"authenticated": request.user.is_authenticated})


class MeView(AccessView):
    def get(self, request):
        identity = {"id": request.user.pk, "email": request.user.email}
        if can_administer(request.user):
            identity["can_administer"] = True
        return Response(identity)


@method_decorator(csrf_protect, name="dispatch")
class CredentialsView(PublicView):
    operation = "login"
    serializer_class = LoginSerializer

    def post(self, request):
        if request.user.is_authenticated:
            return Response(
                {
                    "code": "already_authenticated",
                    "message": "Cierra la sesión actual antes de continuar.",
                },
                status=409,
            )
        serializer = self.serializer_class()
        # Primero forma básica; política/confirmación después de reservar cuota.
        data = serializer.to_internal_value(request.data)
        reserve_attempt(
            self.operation, data["email"], request.META.get("REMOTE_ADDR", "")
        )
        data = serializer.validate(data)
        return self.perform(request, data)


class RegisterView(CredentialsView):
    operation = "register"
    serializer_class = RegisterSerializer

    def perform(self, request, data):
        user = create_account(data["email"], data["password"])
        if user is None:
            return Response(
                {
                    "code": "email_unavailable",
                    "message": "No se pudo usar ese correo electrónico.",
                },
                status=409,
            )
        return Response(
            {"message": "Cuenta creada. Ya puedes iniciar sesión."}, status=201
        )


class LoginView(CredentialsView):
    def perform(self, request, data):
        user = authenticate(request, email=data["email"], password=data["password"])
        if user is not None:
            with transaction.atomic():
                # Una contraseña validada antes de una suspensión no abre una
                # sesión de la generación nueva, aunque la cuenta ya se reactivó.
                current = (
                    User.objects.select_for_update()
                    .filter(
                        pk=user.pk,
                        email=user.email,
                        is_active=True,
                        password=user.password,
                        session_generation=user.session_generation,
                    )
                    .exists()
                )
                if current:
                    login(request, user)
                    request.session.set_expiry(timezone.now() + timedelta(hours=12))
                    request.session.save()
                    return Response(status=204)
        return Response(
            {
                "code": "invalid_credentials",
                "message": "El correo o la contraseña no son válidos.",
            },
            status=400,
        )


@method_decorator(csrf_protect, name="dispatch")
class LogoutView(PublicView):
    def post(self, request):
        serializer = LogoutSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        logout(request)
        return Response(status=204)
