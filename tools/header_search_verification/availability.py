"""Ensayo HTTP real y cambios controlados solo sobre cuentas ficticias aisladas."""

import http.cookiejar
import json
import sys
import urllib.error
import urllib.request

import django

sys.path.insert(0, "/app")
django.setup()

from django.contrib.auth import get_user_model  # noqa: E402

assert get_user_model().objects.filter(email="header019-otra@example.test").exists()
opener = urllib.request.build_opener(
    urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar())
)
base = "http://127.0.0.1:8000"


def request(path, body=None, expected=200):
    headers = {}
    data = None
    if body is not None:
        csrf = request("/api/auth/csrf/")["csrf_token"]
        headers = {"Content-Type": "application/json", "X-CSRFToken": csrf}
        data = json.dumps(body).encode()
    try:
        response = opener.open(
            urllib.request.Request(base + path, data=data, headers=headers)
        )
    except urllib.error.HTTPError as failure:
        response = failure
    assert response.status == expected, (path, response.status)
    assert response.headers["Cache-Control"] == "no-store"
    return json.loads(response.read()) if expected != 204 else None


request(
    "/api/auth/login/",
    {"email": "header019-otra@example.test", "password": "Ensayo ficticio header 019"},
    204,
)
body = {"mode": "username_partial", "criterion": "nico_", "page": 1}
before = request("/api/profiles/search/", body)["count"]
target = get_user_model().objects.get(email="header019-nico01@example.test")
target.is_active = False
target.save(update_fields=["is_active"])
try:
    during = request("/api/profiles/search/", body)["count"]
    request("/api/profiles/by-username/nico_01/", expected=404)
    assert before == 23 and during == 22
finally:
    target.is_active = True
    target.save(update_fields=["is_active"])
after = request("/api/profiles/search/", body)["count"]
assert after == before
evidence = {
    "transport": "HTTP real dentro del entorno aislado",
    "active_count": [before, during, after],
    "inactive_detail": 404,
    "restored": True,
}
with open("/evidence/availability.json", "w") as output:
    json.dump(evidence, output, indent=2, ensure_ascii=False)
    output.write("\n")
print(json.dumps(evidence, ensure_ascii=False))
