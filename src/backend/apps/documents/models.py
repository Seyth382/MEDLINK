import uuid

from django.conf import settings
from django.db import models

CATEGORIES = ["examen", "receta", "informe", "otro"]


class Document(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    owner = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT)
    digest = models.CharField(max_length=64)
    state = models.CharField(max_length=12, default="reserved")
    current_token = models.UUIDField(null=True)
    title = models.CharField(max_length=160, blank=True)
    category = models.CharField(max_length=10, choices=[(v, v) for v in CATEGORIES])
    document_date = models.DateField(null=True)
    original_name = models.CharField(max_length=255, blank=True)
    format = models.CharField(max_length=4, blank=True)
    size = models.PositiveIntegerField(default=0)
    storage_key = models.CharField(max_length=200, blank=True)
    uploaded_at = models.DateTimeField(null=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["owner", "digest"], name="document_content"
            ),
            models.CheckConstraint(
                condition=models.Q(state__in=["reserved", "saved", "failed"]),
                name="document_state",
            ),
            models.CheckConstraint(
                condition=~models.Q(state="saved")
                | (
                    models.Q(uploaded_at__isnull=False)
                    & ~models.Q(storage_key="")
                    & models.Q(size__gt=0)
                ),
                name="saved_document_has_original",
            ),
        ]


class UploadAttempt(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    document = models.ForeignKey(
        Document, on_delete=models.PROTECT, related_name="attempts"
    )
    expires_at = models.DateTimeField()
    state = models.CharField(max_length=12, default="reserved")
    planned_key = models.CharField(max_length=200)
    storage_key = models.CharField(max_length=200, blank=True)
    title = models.CharField(max_length=160)
    category = models.CharField(max_length=10)
    document_date = models.DateField(null=True)
    original_name = models.CharField(max_length=255)
    format = models.CharField(max_length=4)
    size = models.PositiveIntegerField()
    created_at = models.DateTimeField(auto_now_add=True)
