"""Compara preferencias y datos ficticios antes/después de recrear servicios."""

import json
import sys
from pathlib import Path

import django

sys.path.insert(0, "/app")
django.setup()

from django.contrib.auth import get_user_model  # noqa: E402

from apps.profiles.services import read_profile  # noqa: E402

target = Path("/evidence/persistence.json")
states = {
    account.email: read_profile(account)
    for account in get_user_model().objects.filter(email__startswith="avatar020-")
}
assert len(states) == 2
if sys.argv[1] == "before":
    target.write_text(json.dumps({"before": states}, indent=2) + "\n")
else:
    evidence = json.loads(target.read_text())
    assert states == evidence["before"]
    evidence["after"] = states
    evidence["equal"] = True
    target.write_text(json.dumps(evidence, indent=2) + "\n")
print("Snapshots ficticios comprobados: " + sys.argv[1])
