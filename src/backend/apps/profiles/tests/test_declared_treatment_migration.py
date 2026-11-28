import uuid
from datetime import UTC, datetime

import pytest
from django.db import connection
from django.db.migrations.executor import MigrationExecutor

from apps.health.models import HealthEntry, HealthSection, HealthSummaryVisibility
from apps.health.visibility import read_visibility
from apps.profiles.models import Profile, StepRevision
from apps.profiles.services import read_profile, read_visibility_preview

from .test_profile import save


@pytest.mark.django_db(transaction=True)
def test_split_schema_preserves_legacy_data_dates_visibility_and_journey():
    executor = MigrationExecutor(connection)
    current = executor.loader.graph.leaf_nodes()
    previous = [("profiles", "0005_profile_avatar")]
    executor.migrate(previous)
    try:
        old = executor.loader.project_state(previous).apps
        User = old.get_model("accounts", "User")
        OldProfile = old.get_model("profiles", "Profile")
        OldRevision = old.get_model("profiles", "StepRevision")
        date = datetime(2026, 11, 2, 12, tzinfo=UTC)
        profiles = []
        for status, step in [("in_progress", "treatments"), ("completed", "blood")]:
            owner = User.objects.create(
                email=f"{status}-feat023@example.test", password="!"
            )
            row = OldProfile.objects.create(
                owner_id=owner.pk,
                status=status,
                last_saved_step=step,
                journey_version=6,
                offered_at=date,
                offer_operation=uuid.uuid4(),
            )
            legacy = OldRevision.objects.create(
                owner_id=owner.pk,
                step="treatments",
                version=4,
                operation=uuid.uuid4(),
                request_digest="b" * 64,
                updated_at=date,
            )
            HealthSection.objects.create(
                owner_id=owner.pk, kind="medications", state="unknown"
            )
            therapies = HealthSection.objects.create(
                owner_id=owner.pk, kind="therapies", state="provided"
            )
            entries = [
                {
                    "id": str(
                        HealthEntry.objects.create(
                            section=therapies, text=text, position=position
                        ).pk
                    ),
                    "text": text,
                }
                for position, text in enumerate(
                    ["Primera ficticia", "Segunda ficticia"]
                )
            ]
            HealthSummaryVisibility.objects.create(
                owner_id=owner.pk,
                medications=False,
                therapies=True,
                version=2,
                operation=uuid.uuid4(),
                request_digest="c" * 64,
                updated_at=date,
            )
            profiles.append((owner.pk, row.pk, legacy.pk, status, step, entries))

        MigrationExecutor(connection).migrate(current)
        for owner_id, row_id, legacy_id, status, step, entries in profiles:
            row = Profile.objects.select_related("owner").get(pk=row_id)
            assert row.owner_id == owner_id
            original = read_profile(row.owner)
            assert original["journey"] == {
                "status": status,
                "last_saved_step": step,
                "version": 6,
                "operation_id": None,
                "action": "",
            }
            assert original["offered_at"] == date.isoformat()
            assert StepRevision.objects.get(owner_id=owner_id).pk == legacy_id
            for category in ("medications", "therapies"):
                saved = original["steps"][category]
                assert saved["version"] == 0
                assert saved["operation_id"] is None
                assert saved["updated_at"] == date.isoformat()
                assert saved["source"] == "self_declared"
            assert original["steps"]["medications"]["data"] == {
                "state": "unknown",
                "entries": [],
            }
            assert original["steps"]["therapies"]["data"] == {
                "state": "provided",
                "entries": entries,
            }
            visible = read_visibility(row.owner)
            assert visible["version"] == 2 and not visible["data"]["medications"]
            after = save(
                row.owner,
                "medications",
                {"state": "none", "entries": []},
                advance_journey=False,
            )
            assert after["journey"] == original["journey"]
            assert after["steps"]["medications"]["version"] == 1
            assert after["steps"]["medications"]["updated_at"] != date.isoformat()
            assert after["steps"]["therapies"] == original["steps"]["therapies"]
            assert read_visibility(row.owner) == visible
            projection = read_visibility_preview(row.owner)["sections"]
            assert projection["therapies"]["updated_at"] == date.isoformat()
            assert "medications" not in projection
    finally:
        MigrationExecutor(connection).migrate(current)
