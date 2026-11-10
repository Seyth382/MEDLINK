import hashlib

from django.core.management.base import BaseCommand

from apps.processing.artifacts import storage
from apps.processing.models import Attempt
from apps.processing.protocol import MAX_OUTPUT
from apps.processing.services import reconcile, source_status


class Command(BaseCommand):
    help = "Diagnostica procesamiento privado; no borra ni vuelve a extraer."

    def add_arguments(self, parser):
        parser.add_argument("--reconcile", action="store_true")

    def handle(self, *args, **options):
        if options["reconcile"]:
            reconcile()
        for attempt in Attempt.objects.select_related("document").iterator():
            issues = []
            store = storage()
            try:
                if not attempt.manifest:
                    try:
                        _, files = store.listdir(attempt.artifact_prefix)
                    except FileNotFoundError:
                        files = []
                    if files:
                        issues.append("unpublished_artifacts")
                for item in attempt.manifest:
                    try:
                        with store.open(item["key"], "rb") as file:
                            data = file.read(MAX_OUTPUT + 1)
                    except FileNotFoundError:
                        issues.append("artifact_missing")
                        continue
                    if (
                        len(data) != item["size"]
                        or hashlib.sha256(data).hexdigest() != item["digest"]
                    ):
                        issues.append("artifact_integrity")
            except OSError:
                issues.append("storage_unavailable")
            source = source_status(attempt.document)
            if source != "available":
                issues.append(source)
            self.stdout.write(
                f"{attempt.pk} {attempt.state} {','.join(sorted(set(issues))) or 'ok'}"
            )
