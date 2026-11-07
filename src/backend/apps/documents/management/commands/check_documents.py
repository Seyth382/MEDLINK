import hashlib
from pathlib import Path

from django.conf import settings
from django.core.management.base import BaseCommand
from django.utils import timezone

from apps.documents.models import Document, UploadAttempt
from apps.documents.services import reconcile_attempt
from apps.documents.storage import intact, private_storage


class Command(BaseCommand):
    help = (
        "Diagnostica documentos privados; --reconcile recupera reservas vencidas. "
        "No borra archivos."
    )

    def add_arguments(self, parser):
        parser.add_argument("--reconcile", action="store_true")

    def handle(self, *args, **options):
        now = timezone.now()
        for attempt in UploadAttempt.objects.filter(
            state="reserved", expires_at__lte=now
        ).iterator():
            result = (
                reconcile_attempt(attempt.pk) if options["reconcile"] else "expired"
            )
            self.stdout.write(f"attempt {attempt.pk} {result}")
        for document in Document.objects.filter(state="saved").iterator():
            if not intact(document.storage_key, document.size, document.digest):
                self.stdout.write(f"document {document.pk} original_unavailable")
        referenced = set(
            Document.objects.exclude(storage_key="").values_list(
                "storage_key", flat=True
            )
        )
        referenced.update(UploadAttempt.objects.values_list("planned_key", flat=True))
        referenced.update(
            UploadAttempt.objects.exclude(storage_key="").values_list(
                "storage_key", flat=True
            )
        )
        root = Path(private_storage().location)
        if root.exists():
            for path in root.rglob("*"):
                if (
                    path.is_file()
                    and path.relative_to(root).as_posix() not in referenced
                ):
                    # Identificador opaco: tampoco se imprimen claves ni rutas.
                    token = hashlib.sha256(
                        path.relative_to(root).as_posix().encode()
                    ).hexdigest()[:24]
                    self.stdout.write(f"object {token} unreferenced")
        cutoff = now.timestamp() - 300
        for path in (Path(settings.PRIVATE_STORAGE_ROOT) / "document-temporary").glob(
            "receive-*.part"
        ):
            if path.stat().st_mtime < cutoff:
                token = hashlib.sha256(path.name.encode()).hexdigest()[:24]
                self.stdout.write(f"temporary {token} orphan_candidate")
        if not Path(settings.PRIVATE_STORAGE_ROOT).exists():
            self.stdout.write("storage unavailable")
