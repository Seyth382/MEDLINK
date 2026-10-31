from django.core.management.base import BaseCommand

from apps.accounts.services import clean_expired_quotas


class Command(BaseCommand):
    help = "Elimina hasta 500 contadores vencidos; conserva cuentas y sesiones."

    def handle(self, *args, **options):
        count = clean_expired_quotas()
        self.stdout.write(f"Contadores vencidos eliminados: {count}.")
