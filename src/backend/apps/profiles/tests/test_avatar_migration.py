import uuid

import pytest
from django.db import IntegrityError, connection, transaction
from django.db.migrations.executor import MigrationExecutor
from django.utils import timezone


@pytest.mark.django_db(transaction=True)
def test_avatar_migration_preserves_profiles_revisions_health_and_absent_profiles():
    target = [("profiles", "0004_backfill_search_name")]
    executor = MigrationExecutor(connection)
    leaves = executor.loader.graph.leaf_nodes()
    executor.migrate(target)
    try:
        apps = executor.loader.project_state(target).apps
        User = apps.get_model("accounts", "User")
        Profile = apps.get_model("profiles", "Profile")
        Revision = apps.get_model("profiles", "StepRevision")
        owner = User.objects.create(email="avatar-migracion@example.test", password="!")
        absent = User.objects.create(
            email="avatar-sin-perfil@example.test", password="!"
        )
        operation = uuid.uuid4()
        row = Profile.objects.create(
            owner_id=owner.pk,
            display_name="Perfil ficticio",
            search_name="perfil ficticio",
            profession="Profesión ficticia",
            status="completed",
            last_saved_step="blood",
            journey_version=6,
            offered_at=timezone.now(),
            offer_operation=operation,
        )
        Revision.objects.create(
            owner_id=owner.pk,
            step="profession",
            version=3,
            operation=operation,
            request_digest="a" * 64,
        )
        from apps.health.models import HealthEntry, HealthSection

        section = HealthSection.objects.create(
            owner_id=owner.pk, kind="allergies", state="provided"
        )
        HealthEntry.objects.create(section=section, text="Entrada ficticia", position=0)
        before = Profile.objects.values().get(pk=row.pk)
        revisions = list(Revision.objects.values())
        health = list(HealthEntry.objects.values())
        executor = MigrationExecutor(connection)
        executor.migrate(leaves)
        apps = executor.loader.project_state(leaves).apps
        Profile = apps.get_model("profiles", "Profile")
        after = Profile.objects.values().get(pk=row.pk)
        assert after.pop("avatar") == "default"
        assert after == before
        assert not Profile.objects.filter(owner_id=absent.pk).exists()
        assert (
            list(apps.get_model("profiles", "StepRevision").objects.values())
            == revisions
        )
        assert list(HealthEntry.objects.values()) == health
        with pytest.raises(IntegrityError), transaction.atomic():
            Profile.objects.filter(pk=row.pk).update(avatar="invalid")
        apps.get_model("profiles", "StepRevision").objects.create(
            owner_id=owner.pk, step="avatar"
        )
    finally:
        MigrationExecutor(connection).migrate(leaves)
