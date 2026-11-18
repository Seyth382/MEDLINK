import uuid

import pytest
from django.db import connection
from django.db.migrations.executor import MigrationExecutor
from django.utils import timezone


@pytest.mark.django_db(transaction=True)
def test_profession_migration_preserves_existing_profiles_revisions_and_health():
    old_target = [("profiles", "0001_initial")]
    executor = MigrationExecutor(connection)
    leaves = executor.loader.graph.leaf_nodes()
    executor.migrate(old_target)
    try:
        apps = executor.loader.project_state(old_target).apps
        user = apps.get_model("accounts", "User").objects.create(
            email="migracion-perfil@example.test", password="no-utilizada"
        )
        now = timezone.now()
        operation = uuid.uuid4()
        profiles = apps.get_model("profiles", "Profile")
        row = profiles.objects.create(
            owner_id=user.pk,
            display_name="Perfil anterior ficticio",
            birth_date="2000-02-29",
            offered_at=now,
            offer_operation=operation,
            status="omitted",
            last_saved_step="allergies",
            journey_version=8,
            journey_operation=operation,
            journey_action="omit",
        )
        revisions = apps.get_model("profiles", "StepRevision")
        revisions.objects.create(
            owner_id=user.pk,
            step="allergies",
            version=3,
            operation=operation,
            request_digest="f" * 64,
            updated_at=now,
        )
        before = profiles.objects.filter(pk=row.pk).values().get()
        revision_before = revisions.objects.values().get()
        # Health data is in its own app, unaffected by this schema addition.
        from apps.health.models import HealthEntry, HealthSection

        section = HealthSection.objects.create(
            owner_id=user.pk, kind="allergies", state="provided"
        )
        HealthEntry.objects.create(
            section=section, text="Entrada ficticia conservada", position=0
        )
        health_before = list(HealthEntry.objects.values())
        executor = MigrationExecutor(connection)
        executor.migrate(leaves)
        apps = executor.loader.project_state(leaves).apps
        after = apps.get_model("profiles", "Profile").objects.values().get(pk=row.pk)
        assert after.pop("avatar") == "default"
        assert after.pop("profession") == ""
        assert after.pop("search_name") == "perfil anterior ficticio"
        assert after == before
        assert (
            apps.get_model("profiles", "StepRevision").objects.values().get()
            == revision_before
        )
        assert list(HealthEntry.objects.values()) == health_before
    finally:
        MigrationExecutor(connection).migrate(leaves)
