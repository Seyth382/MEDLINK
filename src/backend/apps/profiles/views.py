from django.utils.decorators import method_decorator
from django.views.decorators.csrf import csrf_protect
from rest_framework.exceptions import NotFound
from rest_framework.response import Response

from apps.accounts.views import AccessView
from apps.health.visibility import VisibilityConflict, read_visibility, save_visibility

from .discovery import (
    UsernameUnavailable,
    read_username,
    read_visible_profile,
    save_username,
    search_profiles,
)
from .serializers import (
    PAYLOAD_SERIALIZERS,
    AvatarSerializer,
    JourneySerializer,
    OperationSerializer,
    ProfessionSerializer,
    SearchResultSerializer,
    SearchSerializer,
    StepSerializer,
    UsernameSerializer,
    UsernameStateSerializer,
    VisibilitySerializer,
    VisibleProfileSerializer,
)
from .services import (
    VersionConflict,
    change_journey,
    offer_profile,
    read_profile,
    read_visibility_preview,
    save_avatar,
    save_profession,
    save_step,
)


@method_decorator(csrf_protect, name="dispatch")
class PrivateProfileView(AccessView):
    def handle_exception(self, exc):
        if isinstance(exc, (VersionConflict, VisibilityConflict, UsernameUnavailable)):
            return Response(
                {"code": exc.default_code, "message": str(exc.detail)}, status=409
            )
        return super().handle_exception(exc)


class ProfileView(PrivateProfileView):
    def get(self, request):
        return Response(read_profile(request.user))


class VisibilityView(PrivateProfileView):
    def get(self, request):
        return Response(read_visibility(request.user))

    def post(self, request):
        serializer = VisibilitySerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        return Response(save_visibility(request.user, **serializer.validated_data))


class VisibilityPreviewView(PrivateProfileView):
    def get(self, request):
        return Response(read_visibility_preview(request.user))


class OfferView(PrivateProfileView):
    def post(self, request):
        serializer = OperationSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        return Response(offer_profile(request.user, **serializer.validated_data))


class StepView(PrivateProfileView):
    def post(self, request, step):
        if step not in PAYLOAD_SERIALIZERS:
            raise NotFound()
        serializer = StepSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        command = serializer.validated_data
        payload = PAYLOAD_SERIALIZERS[step](data=command["data"])
        payload.is_valid(raise_exception=True)
        command["data"] = payload.validated_data
        return Response(save_step(request.user, step, **command))


class ProfessionView(PrivateProfileView):
    def post(self, request):
        serializer = StepSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        command = serializer.validated_data
        payload = ProfessionSerializer(data=command["data"])
        payload.is_valid(raise_exception=True)
        command["data"] = payload.validated_data
        return Response(save_profession(request.user, **command))


class AvatarView(PrivateProfileView):
    def post(self, request):
        serializer = AvatarSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        return Response(save_avatar(request.user, **serializer.validated_data))


class JourneyView(PrivateProfileView):
    def post(self, request):
        serializer = JourneySerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        return Response(change_journey(request.user, **serializer.validated_data))


class UsernameView(PrivateProfileView):
    def get(self, request):
        return Response(UsernameStateSerializer(read_username(request.user)).data)

    def post(self, request):
        serializer = UsernameSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        return Response(
            UsernameStateSerializer(
                save_username(request.user, **serializer.validated_data)
            ).data
        )


class ProfileSearchView(PrivateProfileView):
    http_method_names = ["post", "options"]

    def post(self, request):
        serializer = SearchSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        return Response(
            SearchResultSerializer(
                search_profiles(request.user, **serializer.validated_data)
            ).data
        )


class VisibleProfileView(PrivateProfileView):
    def get(self, request, username):
        return Response(
            VisibleProfileSerializer(read_visible_profile(request.user, username)).data
        )
