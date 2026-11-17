"""Coincidencia parcial exclusiva del header; base y participantes ficticios."""

import uuid

import pytest
from django.contrib.auth import get_user_model
from rest_framework.exceptions import ValidationError
from rest_framework.test import APIClient

from apps.profiles.discovery import save_username, search_profiles
from apps.profiles.models import Profile, ProfileUsername, UsernameRevision

from .test_profile import login_client

pytestmark = pytest.mark.django_db


@pytest.fixture
def actor():
    return get_user_model().objects.create_user(
        "header-visitante@example.test", "clave ficticia segura 74"
    )


def candidate(name, active=True, current=True):
    user = get_user_model().objects.create_user(
        f"header-{name}@example.test", is_active=active
    )
    ProfileUsername.objects.create(owner=user, username=name, current=current)
    return user


@pytest.mark.parametrize("criterion", ["ni", "nico", "@NICO", "ICO", "nico_"])
def test_partial_matches_literal_substrings_and_only_eligible_users(actor, criterion):
    user = candidate("nico_82")
    Profile.objects.create(owner=user, display_name="Ficticio", profession="Declarada")
    candidate("nicolas", active=False)
    candidate("nico_anterior", current=False)
    candidate("otro_usuario")
    before = list(ProfileUsername.objects.values())
    result = search_profiles(actor, "username_partial", criterion)
    assert result["count"] == 1
    assert result["results"] == [
        {"username": "nico_82", "display_name": "Ficticio", "profession": "Declarada"}
    ]
    assert list(ProfileUsername.objects.values()) == before
    assert not UsernameRevision.objects.exists()


def test_underscore_is_literal_and_complete_username_rules_are_unchanged(actor):
    candidate("nico_82")
    candidate("nicox82")
    result = search_profiles(actor, "username_partial", "o_")
    assert [row["username"] for row in result["results"]] == ["nico_82"]
    assert search_profiles(actor, "username", "nico_")["count"] == 0
    with pytest.raises(ValidationError):
        search_profiles(actor, "username", "ni")
    assert search_profiles(actor, "name", "nico")["count"] == 0


@pytest.mark.parametrize(
    "criterion",
    ["", "n", "@n", "@", "@@nico", " nico", "nico ", "ni%", "ni-", "ní", "x" * 31],
)
def test_partial_rejects_invalid_criteria_without_creating_directory(actor, criterion):
    with pytest.raises(ValidationError):
        search_profiles(actor, "username_partial", criterion)
    assert not ProfileUsername.objects.exists()


def test_partial_paginates_and_revalidates_withdrawn_or_renamed_users(actor):
    for index in range(23):
        candidate(f"ensayo_{index:02}")
    first = search_profiles(actor, "username_partial", "ENSAYO_")
    second = search_profiles(actor, "username_partial", "ensayo_", 2)
    assert (first["count"], len(first["results"]), first["next_page"]) == (23, 20, 2)
    assert second["previous_page"] == 1 and second["next_page"] is None
    assert [r["username"] for r in first["results"] + second["results"]] == [
        f"ensayo_{index:02}" for index in range(23)
    ]
    row = ProfileUsername.objects.get(username="ensayo_00")
    save_username(row.owner, 0, uuid.uuid4(), "nuevo_usuario")
    assert search_profiles(actor, "username_partial", "ensayo_")["count"] == 22
    save_username(row.owner, 1, uuid.uuid4(), None)
    assert search_profiles(actor, "username_partial", "nuevo")["count"] == 0


def test_api_partial_requires_session_csrf_and_returns_only_identity(actor):
    candidate("nico_82")
    client, csrf = login_client(actor)
    payload = {"mode": "username_partial", "criterion": "@NI", "page": 1}
    url = "/api/profiles/search/"
    assert (
        APIClient(enforce_csrf_checks=True)
        .post(url, payload, format="json")
        .status_code
        == 403
    )
    assert client.post(url, payload, format="json").status_code == 403
    response = client.post(url, payload, format="json", HTTP_X_CSRFTOKEN=csrf)
    assert response.status_code == 200 and response["Cache-Control"] == "no-store"
    assert response.json()["results"] == [
        {"username": "nico_82", "display_name": "", "profession": ""}
    ]
    for changes in [{"page": 0}, {"page": True}, {"criterion": "n"}, {"extra": 1}]:
        assert (
            client.post(
                url, payload | changes, format="json", HTTP_X_CSRFTOKEN=csrf
            ).status_code
            == 400
        )


def test_maximum_partial_length_is_supported(actor):
    candidate("a" * 30)
    assert search_profiles(actor, "username_partial", "@" + "A" * 30)["count"] == 1
