import unicodedata

from django.db import migrations


def backfill(apps, schema_editor):
    profiles = apps.get_model("profiles", "Profile")
    for row in profiles.objects.using(schema_editor.connection.alias).iterator():
        row.search_name = "".join(
            char
            for char in unicodedata.normalize("NFD", row.display_name.casefold())
            if unicodedata.category(char) != "Mn"
        ).strip()
        row.save(update_fields=["search_name"], using=schema_editor.connection.alias)


class Migration(migrations.Migration):
    dependencies = [
        ("profiles", "0003_profile_search_name_usernamerevision_profileusername"),
    ]
    operations = [migrations.RunPython(backfill, migrations.RunPython.noop)]
