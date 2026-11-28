from django.utils.decorators import method_decorator
from django.views.decorators.csrf import csrf_protect
from rest_framework.exceptions import APIException, NotFound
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
from .models import LEGACY_TREATMENTS_STEP, STEPS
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


class ProfileRefreshRequired(APIException):
    status_code = 409
    default_code = "profile_refresh_required"
    default_detail = (
        "Recarga la página para continuar con la versión actual de Mi perfil."
    )


@method_decorator(csrf_protect, name="dispatch")
class PrivateProfileView(AccessView):
    def handle_exception(self, exc):
        if isinstance(
            exc,
            (
                VersionConflict,
                VisibilityConflict,
                UsernameUnavailable,
                ProfileRefreshRequired,
            ),
        ):
            return Response(
                {"code": exc.default_code, "message": str(exc.detail)}, status=409
            )
        return super().handle_exception(exc)


class ProfileSnapshotView(PrivateProfileView):
    def initial(self, request, *args, **kwargs):
        super().initial(request, *args, **kwargs)
        if (
            request.method in ("GET", "HEAD", "POST")
            and request.headers.get("X-Medlink-Profile-Contract") != "2"
        ):
            raise ProfileRefreshRequired()


class ProfileView(ProfileSnapshotView):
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


class OfferView(ProfileSnapshotView):
    def post(self, request):
        serializer = OperationSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        return Response(offer_profile(request.user, **serializer.validated_data))


class StepView(ProfileSnapshotView):
    steps = STEPS
    advance_journey = True

    def post(self, request, step):
        if self.advance_journey and step == LEGACY_TREATMENTS_STEP:
            raise ProfileRefreshRequired()
        if step not in self.steps:
            raise NotFound()
        serializer = StepSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        command = serializer.validated_data
        payload = PAYLOAD_SERIALIZERS[step](data=command["data"])
        payload.is_valid(raise_exception=True)
        command["data"] = payload.validated_data
        return Response(
            save_step(
                request.user, step, advance_journey=self.advance_journey, **command
            )
        )


class ProfessionView(ProfileSnapshotView):
    def post(self, request):
        serializer = StepSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        command = serializer.validated_data
        payload = ProfessionSerializer(data=command["data"])
        payload.is_valid(raise_exception=True)
        command["data"] = payload.validated_data
        return Response(save_profession(request.user, **command))


class AvatarView(ProfileSnapshotView):
    def post(self, request):
        serializer = AvatarSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        return Response(save_avatar(request.user, **serializer.validated_data))


class JourneyView(ProfileSnapshotView):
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
