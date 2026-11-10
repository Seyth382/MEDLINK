from django.db import migrations


def create_slot(apps, schema_editor):
    apps.get_model("processing", "ExecutionSlot").objects.get_or_create(pk=1)


class Migration(migrations.Migration):
    dependencies = [("processing", "0001_initial")]
    operations = [migrations.RunPython(create_slot, migrations.RunPython.noop)]
