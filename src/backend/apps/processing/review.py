"""Esquema revisable: la propuesta cruda permanece inmutable y privada."""

import copy
import uuid

from rest_framework import serializers

from apps.health.serializers import StrictSerializer

FIELDS = ("analyte", "result", "unit", "reference")


class ReviewRowSerializer(StrictSerializer):
    id = serializers.CharField(max_length=80)
    source_id = serializers.CharField(max_length=80, allow_null=True)
    included = serializers.BooleanField()
    page = serializers.IntegerField(min_value=1, max_value=300)
    location = serializers.CharField(max_length=240)
    analyte = serializers.CharField(
        max_length=1000, allow_blank=True, trim_whitespace=False
    )
    result = serializers.CharField(
        max_length=1000, allow_blank=True, trim_whitespace=False
    )
    unit = serializers.CharField(
        max_length=1000, allow_null=True, allow_blank=False, trim_whitespace=False
    )
    reference = serializers.CharField(
        max_length=1000, allow_null=True, allow_blank=False, trim_whitespace=False
    )

    def validate(self, attrs):
        if attrs["included"] and any(
            not attrs[k].strip() for k in ("analyte", "result")
        ):
            raise serializers.ValidationError(
                "Una fila incluida necesita determinación y resultado."
            )
        return attrs


class ReviewDateSerializer(StrictSerializer):
    mode = serializers.ChoiceField(
        choices=["extracted", "absent", "unresolved", "corrected"]
    )
    value = serializers.DateField(allow_null=True, input_formats=["%Y-%m-%d"])
    page = serializers.IntegerField(min_value=1, max_value=300, allow_null=True)
    location = serializers.CharField(max_length=240, allow_blank=True)


class ReviewSerializer(StrictSerializer):
    schema_version = serializers.IntegerField(min_value=1, max_value=1)
    rows = ReviewRowSerializer(many=True, max_length=10000)
    emission_date = ReviewDateSerializer()


def initial_review(proposal):
    regions = {r["id"]: r for page in proposal["pages"] for r in page["regions"]}
    rows = []
    for row in proposal["rows"]:
        ids = [rid for value in row["fields"].values() for rid in value["region_ids"]]
        boxes = [regions[rid]["box"] for rid in ids]
        location = "Región " + ", ".join(
            f"{v:.1f}"
            for v in [
                min(b[0] for b in boxes),
                min(b[1] for b in boxes),
                max(b[2] for b in boxes),
                max(b[3] for b in boxes),
            ]
        )
        rows.append(
            {
                "id": row["id"],
                "source_id": row["id"],
                "included": True,
                "page": row["page"],
                "location": location,
                **{
                    k: row["fields"][k]["text"]
                    or ("" if k in ("analyte", "result") else None)
                    for k in FIELDS
                },
            }
        )
    emission = proposal["emission_date"]
    return {
        "schema_version": 1,
        "rows": rows,
        "emission_date": {
            "mode": "extracted"
            if emission["state"] == "present"
            else "unresolved"
            if emission["state"] == "ambiguous"
            else "absent",
            "value": emission["normalized"],
            "page": None,
            "location": "",
        },
    }


def validate_review(data, proposal, previous):
    serializer = ReviewSerializer(data=data)
    serializer.is_valid(raise_exception=True)
    result = serializer.validated_data
    ids, sources = set(), set()
    original = {r["id"]: r for r in initial_review(proposal)["rows"]}
    existing_manual = {r["id"] for r in previous["rows"] if r["source_id"] is None}
    for row in result["rows"]:
        if row["id"] in ids or row["page"] > len(proposal["pages"]):
            raise serializers.ValidationError(
                {"rows": ["Identidad o página inválida."]}
            )
        ids.add(row["id"])
        source = row["source_id"]
        if source is not None:
            if (
                source not in original
                or row["id"] != source
                or source in sources
                or any(row[k] != original[source][k] for k in ("page", "location"))
            ):
                raise serializers.ValidationError(
                    {"rows": ["La fila no pertenece a esta propuesta."]}
                )
            sources.add(source)
        else:
            try:
                uuid.UUID(row["id"])
            except ValueError:
                raise serializers.ValidationError(
                    {"rows": ["Identificador manual inválido."]}
                ) from None
            # IDs manuales solo tienen alcance dentro de este borrador.
            if row["id"] in original and row["id"] not in existing_manual:
                raise serializers.ValidationError(
                    {"rows": ["Identificador reservado."]}
                )
    if sources != set(original):
        raise serializers.ValidationError(
            {"rows": ["Conserva las filas extraídas; puedes excluirlas."]}
        )
    emission = result["emission_date"]
    mode = emission["mode"]
    if emission["value"] is not None:
        emission["value"] = emission["value"].isoformat()
    if mode == "extracted":
        if emission != initial_review(proposal)["emission_date"]:
            raise serializers.ValidationError(
                {"emission_date": ["La fecha extraída no coincide."]}
            )
    elif mode == "corrected":
        if (
            emission["value"] is None
            or not emission["location"].strip()
            or emission["page"] is None
            or emission["page"] > len(proposal["pages"])
        ):
            raise serializers.ValidationError(
                {"emission_date": ["Indica fecha y procedencia."]}
            )
    elif (
        emission["value"] is not None
        or emission["page"] is not None
        or emission["location"]
        or (mode == "unresolved" and proposal["state"] != "date_conflict")
    ):
        raise serializers.ValidationError(
            {"emission_date": ["Ausencia o conflicto inválido."]}
        )
    return copy.deepcopy(result)


def projection(proposal):
    # Exponer solo los datos admitidos y sus regiones; nunca el texto crudo completo.
    regions = {
        r["id"]: (p["page"], r["box"]) for p in proposal["pages"] for r in p["regions"]
    }

    def field(value):
        return {
            "state": value["state"],
            "text": value["text"],
            "normalized": value["normalized"],
            "locations": [
                {"page": regions[r][0], "box": regions[r][1]}
                for r in value["region_ids"]
            ],
            "candidates": [field(c) for c in value["candidates"]],
        }

    return {
        "state": proposal["state"],
        "page_count": len(proposal["pages"]),
        "rows": [
            {
                "id": r["id"],
                "page": r["page"],
                "fields": {k: field(v) for k, v in r["fields"].items()},
            }
            for r in proposal["rows"]
        ],
        "emission_date": field(proposal["emission_date"]),
    }
