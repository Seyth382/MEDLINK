import json
import os
import pwd
import re

from django.core.management.base import BaseCommand, CommandError

from apps.accounts.administration import (
    MAX_ACCOUNT_ID,
    Action,
    OperationalChangeError,
    change_administrator,
)

AUTHORIZATIONS_VARIABLE = "MEDLINK_ADMIN_AUTHORIZATIONS"
CONTROL_EVIDENCE = ("controlled_enrollment", "verified_control")


class Command(BaseCommand):
    help = "Concede o retira Administrador de MEDLINK con autorización del entorno."

    def add_arguments(self, parser):
        parser.add_argument("operation", choices=["grant", "revoke"])
        parser.add_argument("account_id", type=int)
        parser.add_argument("reference")

    def handle(self, *args, **options):
        target_id = options["account_id"]
        reference = options["reference"]
        if not 0 < target_id <= MAX_ACCOUNT_ID or not re.fullmatch(
            r"[A-Za-z0-9_-]{1,64}", reference
        ):
            raise CommandError("Identificador de cuenta o referencia no válida.")

        operation = options["operation"]
        try:
            operator = pwd.getpwuid(os.getuid()).pw_name
            configured = json.loads(os.environ.get(AUTHORIZATIONS_VARIABLE, "{}"))
        except (KeyError, ValueError):
            raise CommandError(
                "No se pudo verificar la autorización operativa."
            ) from None

        authorization = (
            configured.get(reference) if isinstance(configured, dict) else None
        )
        if (
            not isinstance(authorization, dict)
            or authorization.get("operator") != operator
            or authorization.get("operation") != operation
            or type(authorization.get("account_id")) is not int
            or authorization["account_id"] != target_id
            or (
                operation == "grant"
                and authorization.get("control") not in CONTROL_EVIDENCE
            )
        ):
            raise CommandError("No hay autorización para el operador, acción y cuenta.")

        action = Action.GRANT_ADMIN if operation == "grant" else Action.REVOKE_ADMIN
        try:
            event = change_administrator(
                target_id=target_id,
                action=action,
                operator=operator,
                reference=reference,
            )
        except OperationalChangeError as error:
            raise CommandError(str(error)) from error
        self.stdout.write(f"Cambio registrado en el evento {event.pk}.")
