"""Recorrido HTTP local con las cuentas exclusivamente ficticias de FEAT-014.

Ejecutar tras preparar las cuentas de demostración indicadas en README.md.
No imprime cookies, credenciales, cuerpos de perfil ni contenido documental.
"""

import http.cookiejar
import json
import os
import urllib.error
import urllib.request
import uuid

BASE = os.environ.get("MEDLINK_QA_BASE_URL", "http://127.0.0.1:8000")


class Client:
    def __init__(self):
        self.http = urllib.request.build_opener(
            urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar())
        )
        self.csrf = None

    def request(self, path, data=None, expected=200, csrf=True):
        headers = {"Accept": "application/json"}
        if data is not None:
            headers["Content-Type"] = "application/json"
            if csrf and self.csrf:
                headers["X-CSRFToken"] = self.csrf
        request = urllib.request.Request(
            BASE + path,
            data=None if data is None else json.dumps(data).encode(),
            headers=headers,
        )
        try:
            response = self.http.open(request)
        except urllib.error.HTTPError as error:
            response = error
        assert response.status == expected, (path, response.status, expected)
        body = response.read()
        return json.loads(body) if body else None

    def login(self, tag):
        self.csrf = self.request("/api/auth/csrf/")["csrf_token"]
        self.request(
            "/api/auth/login/",
            {"email": f"feat014-{tag}-20261111@example.test", "password": "clave ficticia perfil 014"},
            expected=204,
        )
        self.csrf = self.request("/api/auth/csrf/")["csrf_token"]


def command(profile, text):
    return {"version": profile["profession"]["version"], "operation_id": str(uuid.uuid4()), "data": {"profession": text}}


def unchanged(before, after):
    assert {key: value for key, value in before.items() if key != "profession"} == {
        key: value for key, value in after.items() if key != "profession"
    }


def run():
    client = Client()
    client.login("vista")
    before = client.request("/api/profile/")
    documents = client.request("/api/documents/")
    history = client.request("/api/history/")
    write = command(before, "  Profesión integración ficticia 🌿  ")
    saved = client.request("/api/profile/profession/", write)
    assert saved["profession"]["data"]["profession"] == "Profesión integración ficticia 🌿"
    unchanged(before, saved)
    assert client.request("/api/profile/profession/", write) == saved
    # Dos clientes con una versión anterior reciben conflicto sin sobrescribir.
    other_view = Client()
    other_view.login("vista")
    other_view.request("/api/profile/profession/", command(before, "Vista antigua ficticia"), expected=409)
    client.request("/api/profile/profession/", command(saved, "x" * 101), expected=400)
    client.request("/api/profile/profession/", command(saved, "Sin protección ficticia"), expected=403, csrf=False)
    assert client.request("/api/profile/") == saved
    other = Client()
    other.login("segunda")
    own = other.request("/api/profile/")
    assert own["profession"]["data"]["profession"] == ""
    other.request("/api/profile/profession/", dict(command(own, "Otra"), owner=999), expected=400)
    assert other.request("/api/profile/") == own
    Client().request("/api/profile/", expected=403)
    removed = client.request("/api/profile/profession/", command(saved, ""))
    assert removed["profession"]["data"]["profession"] == ""
    unchanged(before, removed)
    restored = client.request("/api/profile/profession/", command(removed, before["profession"]["data"]["profession"]))
    unchanged(before, restored)
    assert client.request("/api/documents/") == documents
    assert client.request("/api/history/") == history
    client.request("/api/auth/logout/", {}, expected=204)
    client.request("/api/profile/", expected=403)
    print(json.dumps({"api_real": "correcta", "conflicto": 409, "validacion": 400, "csrf_y_sesion": 403,
                      "repeticion_sin_efectos": True, "retiro_y_restauracion": True,
                      "recorrido_ofrecimiento_antecedentes_documentos_historial_conservados": True,
                      "aislamiento_segunda_cuenta": True}, ensure_ascii=False))


if __name__ == "__main__":
    run()
