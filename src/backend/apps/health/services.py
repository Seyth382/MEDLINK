from rest_framework.exceptions import ValidationError

from .models import BloodGroup, HealthEntry, HealthSection


def save_section(owner, kind, data):
    section, _ = HealthSection.objects.get_or_create(owner=owner, kind=kind)
    existing = {entry.pk: entry for entry in section.entries.all()}
    if existing and data["state"] != "provided" and not data["discard_entries"]:
        raise ValidationError("Confirma que quieres retirar las entradas guardadas.")
    incoming = {entry["id"] for entry in data["entries"] if entry.get("id")}
    if incoming - existing.keys():
        raise ValidationError(
            "Una entrada no corresponde a esta sección. Recupera el perfil vigente."
        )
    section.entries.exclude(pk__in=incoming).delete()
    for position, item in enumerate(data["entries"]):
        entry = existing[item["id"]] if item.get("id") else HealthEntry(section=section)
        entry.text = item["text"]
        entry.position = position
        entry.save()
    section.state = data["state"]
    section.save(update_fields=["state"])


def save_blood(owner, data):
    BloodGroup.objects.update_or_create(owner=owner, defaults=data)


def read_health(owner):
    sections = {
        section.kind: section
        for section in HealthSection.objects.filter(owner=owner).prefetch_related(
            "entries"
        )
    }
    result = {}
    for kind in ("allergies", "conditions", "medications", "therapies"):
        section = sections.get(kind)
        result[kind] = {
            "state": section.state if section else "unanswered",
            "entries": [
                {"id": str(entry.pk), "text": entry.text}
                for entry in section.entries.all()
            ]
            if section
            else [],
        }
    blood = BloodGroup.objects.filter(owner=owner).first()
    result["blood"] = {
        "state": blood.state if blood else "unanswered",
        "value": blood.value if blood else "",
    }
    return result
