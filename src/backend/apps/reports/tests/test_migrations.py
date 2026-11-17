"""Regresión de migración solo sobre test_medlink_tests, nunca desarrollo."""

import uuid

import pytest
from django.db import connection
from django.db.migrations.executor import MigrationExecutor
from django.utils import timezone

pytestmark = pytest.mark.django_db(transaction=True)


def test_additive_migration_preserves_preexisting_access_and_records():
    executor = MigrationExecutor(connection)
    latest = executor.loader.graph.leaf_nodes()
    old_targets = [("reports", None), ("sharing", "0001_initial")]
    try:
        executor.migrate(old_targets)
        state = executor.loader.project_state([("sharing", "0001_initial")]).apps
        User = state.get_model("accounts", "User")
        Document = state.get_model("documents", "Document")
        Access = state.get_model("sharing", "DocumentAccess")
        Operation = state.get_model("sharing", "AccessOperation")
        owner = User.objects.create(
            email="migracion-titular@example.test", password="!"
        )
        author = User.objects.create(email="migracion-autor@example.test", password="!")
        now = timezone.now()
        document = Document.objects.create(
            owner=owner,
            state="saved",
            title="Documento ficticio previo",
            storage_key="ficticio-no-original",
            digest="a" * 64,
            format="PDF",
            size=1,
            original_name="ficticio.pdf",
            uploaded_at=now,
        )
        reference = {"username": "ficticio", "display_name": "", "profession": ""}
        access = Access.objects.create(
            document=document,
            recipient=author,
            granted_at=now,
            updated_at=now,
            owner_reference=reference,
            recipient_reference=reference,
        )
        operation = Operation.objects.create(
            actor=owner,
            operation_id=uuid.uuid4(),
            access=access,
            action="grant",
            request_digest="b" * 64,
            expected_version=0,
            resulting_version=1,
            changed=True,
            created_at=now,
            owner_reference=reference,
            recipient_reference=reference,
        )
        from django.contrib.auth import get_user_model

        from apps.health.models import LaboratoryRecord
        from apps.health.tests.history_data import make_confirmed
        from apps.processing.models import ExecutionSlot

        # Un flush de otra prueba transaccional no vuelve a ejecutar datos de migración.
        ExecutionSlot.objects.get_or_create(pk=1)
        make_confirmed(get_user_model().objects.get(pk=owner.pk))
        laboratories = list(LaboratoryRecord.objects.values())
        before = {
            "document": list(Document.objects.values()),
            "operation": list(Operation.objects.values()),
        }
        executor = MigrationExecutor(connection)
        executor.migrate(latest)
        apps = executor.loader.project_state(latest).apps
        assert (
            list(apps.get_model("documents", "Document").objects.values())
            == before["document"]
        )
        assert (
            list(apps.get_model("sharing", "AccessOperation").objects.values())
            == before["operation"]
        )
        current = apps.get_model("sharing", "DocumentAccess").objects.get(pk=access.pk)
        assert current.state == "granted" and current.version == 1
        assert (
            not current.contribution_enabled and current.contribution_granted_at is None
        )
        assert list(LaboratoryRecord.objects.values()) == laboratories
        assert not apps.get_model("reports", "Report").objects.exists()
        assert operation.pk is not None
    finally:
        MigrationExecutor(connection).migrate(latest)
