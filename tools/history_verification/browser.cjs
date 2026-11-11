// Playwright externo y temporal; no añade dependencias al producto.
const { chromium } = require(process.argv[2] || "playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const root = path.resolve(__dirname, "../../docs/evidence/FEAT-013");
const scenario = JSON.parse(fs.readFileSync(path.join(root, "scenario.json")));
const baseline = JSON.parse(
  fs.readFileSync(path.join(root, "persistence-before.json")),
);
const phase = process.argv[3] || "read";
const base = "http://127.0.0.1:5178";
const evidence = { phase, browser: null, actions: [], layouts: [], errors: [] };
const sha = (raw) => crypto.createHash("sha256").update(raw).digest("hex");
async function login(context, email) {
  const token = (
    await (await context.request.get(`${base}/api/auth/csrf/`)).json()
  ).csrf_token;
  const response = await context.request.post(`${base}/api/auth/login/`, {
    headers: { "X-CSRFToken": token },
    data: { email, password: "Ensayo ficticio 739 Árbol" },
  });
  assert.equal(response.status(), 204, await response.text());
}
async function get(context, route, status = 200) {
  const response = await context.request.get(base + route);
  assert.equal(response.status(), status, await response.text());
  assert.equal(response.headers()["cache-control"], "no-store");
  return response;
}
async function layout(page, name, width) {
  await page.setViewportSize({ width, height: 950 });
  const result = await page.evaluate(() => ({
    width: innerWidth,
    scroll: document.documentElement.scrollWidth,
  }));
  assert.ok(result.scroll <= width, JSON.stringify(result));
  evidence.layouts.push(result);
  await page.screenshot({ path: path.join(root, `${name}-${width}.png`) });
}
(async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    evidence.browser = browser.version();
    const context = await browser.newContext({
      viewport: { width: 1280, height: 950 },
      timezoneId: "America/Santiago",
    });
    const page = await context.newPage();
    page.on("pageerror", (error) => evidence.errors.push(error.message));
    await login(context, "historial-a@example.test");
    if (phase === "read") {
      let ids = [];
      for (const number of [1, 2, 3]) {
        const data = await (
          await get(context, `/api/history/?page=${number}`)
        ).json();
        assert.equal(data.count, 41);
        assert.equal(data.results.length, number === 3 ? 1 : 20);
        assert.ok(data.results.every((entry) => entry.result_count === 1));
        ids.push(...data.results.map((entry) => entry.document_id));
      }
      assert.deepEqual(ids, scenario.expected);
      evidence.actions.push(
        "41 confirmados previos en páginas 20/20/1; orden global independiente, empates UUID y fechas revisadas; sin duplicados",
      );
      const profile = await (await get(context, "/api/profile/")).json();
      await page.goto(`${base}/inicio`);
      if (!profile.offered_at) {
        await page
          .getByRole("button", { name: "Omitir por ahora", exact: true })
          .click();
      }
      await page
        .getByRole("link", { name: "Historial médico", exact: true })
        .click();
      await page
        .getByRole("heading", { name: "Mi historial", exact: true })
        .waitFor();
      await page.locator("article").first().waitFor();
      assert.equal(await page.locator("article").count(), 20);
      await layout(page, "history", 1280);
      await layout(page, "history", 360);
      // Título recibe foco; Tab avanza al primer enlace de la tarjeta.
      await page
        .getByRole("heading", { name: "Mi historial", exact: true })
        .focus();
      await page.keyboard.press("Tab");
      assert.equal(
        await page.evaluate(() => document.activeElement.textContent),
        "Ver resultados",
      );
      await page
        .getByRole("link", { name: "Página siguiente", exact: true })
        .focus();
      await page.keyboard.press("Enter");
      await page
        .getByText("41 laboratorios confirmados · Página 2 de 3", {
          exact: true,
        })
        .waitFor();
      await page
        .getByRole("heading", { name: "Sin fecha de emisión definida" })
        .waitFor();
      await layout(page, "undated", 360);
      await page.reload();
      await page
        .getByText("41 laboratorios confirmados · Página 2 de 3", {
          exact: true,
        })
        .waitFor();
      await page
        .getByRole("link", { name: "Página siguiente", exact: true })
        .click();
      await page
        .getByText("41 laboratorios confirmados · Página 3 de 3", {
          exact: true,
        })
        .waitFor();
      await page.goBack();
      await page
        .getByText("41 laboratorios confirmados · Página 2 de 3", {
          exact: true,
        })
        .waitFor();
      await page.goForward();
      await page
        .getByText("41 laboratorios confirmados · Página 3 de 3", {
          exact: true,
        })
        .waitFor();
      evidence.actions.push(
        "URL, recarga y Atrás/Adelante; sin fecha identificada también en continuación; paginación operada con teclado",
      );
      await page.goto(`${base}/historial?page=2`);
      await page
        .getByRole("link", { name: "Ver resultados", exact: true })
        .first()
        .click();
      await page
        .getByText("Corrección ficticia", { exact: true })
        .first()
        .waitFor();
      assert.equal(
        await page
          .getByRole("button", { name: "Confirmar datos", exact: true })
          .count(),
        0,
      );
      await page.getByText("Excluida", { exact: true }).first().waitFor();
      await page
        .getByText("Ver datos del original", { exact: false })
        .first()
        .click();
      await page.getByText("-0,80", { exact: true }).first().waitFor();
      await page.goBack();
      await page
        .getByText("41 laboratorios confirmados · Página 2 de 3", {
          exact: true,
        })
        .waitFor();
      const documentLink = page
        .getByRole("link", { name: "Documento de origen", exact: true })
        .first();
      const documentId = (await documentLink.getAttribute("href")).split(
        "/",
      )[2];
      await documentLink.click();
      const downloadEvent = page.waitForEvent("download");
      await page
        .getByRole("button", { name: "Descargar original", exact: true })
        .click();
      const download = await downloadEvent;
      assert.equal(
        sha(fs.readFileSync(await download.path())),
        baseline.originals[documentId],
      );
      await page.goBack();
      await page
        .getByText("41 laboratorios confirmados · Página 2 de 3", {
          exact: true,
        })
        .waitFor();
      evidence.actions.push(
        "Resultados confirmados de solo lectura, correcciones, exclusión y procedencia; descarga con los mismos bytes; Atrás recupera página 2",
      );
      await page.goto(`${base}/historial?page=999`);
      await page
        .getByRole("link", { name: "Volver a la primera página" })
        .click();
      await page.locator("article").first().waitFor();
      await page.route("**/api/history/?page=1", (route) =>
        route.fulfill({
          status: 503,
          contentType: "application/json",
          body: JSON.stringify({
            code: "unavailable",
            message: "Fallo ficticio de transporte",
          }),
        }),
      );
      await page.reload();
      await page.getByRole("button", { name: "Consultar de nuevo" }).waitFor();
      assert.equal(await page.locator("article").count(), 0);
      await page.unroute("**/api/history/?page=1");
      await page.getByRole("button", { name: "Consultar de nuevo" }).click();
      await page.locator("article").first().waitFor();
      evidence.actions.push(
        "Página inexistente recuperada; respuesta 503 simulada solo en transporte del navegador, reintento real sin escrituras",
      );
      await page.goto(`${base}/inicio`);
      await page.getByRole("button", { name: "Menú", exact: true }).click();
      await page
        .getByRole("dialog")
        .getByRole("link", { name: "Historial médico", exact: true })
        .focus();
      await page.keyboard.press("Enter");
      await page.locator("article").first().waitFor();
      evidence.actions.push(
        "Entrada móvil desde menú por teclado; entrada de escritorio y enlace directo sin completar perfil",
      );
      const other = await browser.newContext();
      await login(other, "historial-b@example.test");
      const foreignHistory = await (
        await get(other, `/api/history/?owner=1`)
      ).json();
      assert.equal(foreignHistory.count, 1);
      assert.equal(foreignHistory.results[0].document_id, scenario.foreign);
      for (const [ctx, target] of [
        [context, scenario.foreign],
        [other, scenario.expected[0]],
      ]) {
        for (const suffix of ["", "processing/", "download/"]) {
          const denied = await get(
            ctx,
            `/api/documents/${target}/${suffix}`,
            404,
          );
          const missing = await get(
            ctx,
            `/api/documents/00000000-0000-0000-0000-000000000000/${suffix}`,
            404,
          );
          assert.deepEqual(await denied.json(), await missing.json());
        }
      }
      assert.equal(
        (await get(context, "/api/history/?page=0", 404)).status(),
        404,
      );
      const token = (
        await (await context.request.get(`${base}/api/auth/csrf/`)).json()
      ).csrf_token;
      assert.equal(
        (
          await context.request.post(`${base}/api/auth/logout/`, {
            headers: { "X-CSRFToken": token },
            data: {},
          })
        ).status(),
        204,
      );
      await page.evaluate(() => window.dispatchEvent(new Event("focus")));
      await page
        .getByRole("button", { name: "Iniciar sesión", exact: true })
        .waitFor();
      assert.equal(await page.locator("article").count(), 0);
      await login(context, "historial-b@example.test");
      await page.goto(`${base}/historial`);
      await page
        .getByText("1 laboratorio confirmado · Página 1 de 1", { exact: true })
        .waitFor();
      assert.equal(await page.locator("article").count(), 1);
      assert.deepEqual(
        await page.evaluate(() => ({
          local: localStorage.length,
          session: sessionStorage.length,
        })),
        { local: 0, session: 0 },
      );
      evidence.actions.push(
        "Dos cuentas con sesión real y CSRF, personal/superusuario sin acceso ajeno; recursos ajenos/inexistentes iguales; cierre y cambio de cuenta retiran datos, web storage vacío",
      );
      await other.close();
    } else if (phase === "unavailable") {
      const history = await (await get(context, "/api/history/?page=2")).json();
      assert.ok(
        history.results.some(
          (entry) => entry.document_id === scenario.unavailable,
        ),
      );
      const state = await (
        await get(context, `/api/documents/${scenario.unavailable}/processing/`)
      ).json();
      assert.ok(state.confirmed);
      assert.equal(state.source_status, "original_unavailable");
      assert.equal(
        (
          await get(
            context,
            `/api/documents/${scenario.unavailable}/download/`,
            503,
          )
        ).status(),
        503,
      );
      await page.goto(`${base}/documentos/${scenario.unavailable}/revision`);
      await page
        .getByText("Corrección ficticia", { exact: true })
        .first()
        .waitFor();
      await page
        .getByText(/Fuente temporalmente inaccesible/)
        .first()
        .waitFor();
      await layout(page, "source-unavailable", 360);
      evidence.actions.push(
        "Fuente retirada físicamente solo en ensayo; confirmado y listado consultables; API y pantalla comunican indisponibilidad, descarga 503",
      );
    } else if (phase === "new") {
      await page.goto(`${base}/historial`);
      await page
        .getByText("41 laboratorios confirmados · Página 1 de 3", {
          exact: true,
        })
        .waitFor();
      await page.goto(`${base}/documentos/${scenario.pending}/revision`);
      await page
        .getByLabel(
          "He contrastado los datos con el original y revisado el conjunto a guardar.",
        )
        .check();
      await page
        .getByRole("button", { name: "Confirmar datos", exact: true })
        .click();
      await page.getByText("Datos confirmados.", { exact: true }).waitFor();
      await page.goto(`${base}/historial`);
      await page
        .getByText("42 laboratorios confirmados · Página 1 de 3", {
          exact: true,
        })
        .waitFor();
      const first = page.locator("article").first();
      await first
        .getByRole("heading", { name: "Documento sin confirmar" })
        .waitFor();
      await first
        .getByText("Fecha corregida por el titular", { exact: true })
        .waitFor();
      await layout(page, "new-confirmation", 1280);
      await page.setViewportSize({ width: 360, height: 950 });
      await page
        .locator("article")
        .filter({ hasText: "Título extenso para identificar" })
        .screenshot({ path: path.join(root, "long-title-360.png") });
      evidence.actions.push(
        "Confirmación real por UI/CSRF separada de las lecturas, 41→42 propios y nueva fecha corregida en primera posición",
      );
    } else throw new Error(`Fase desconocida ${phase}`);
    assert.deepEqual(evidence.errors, []);
    await context.close();
    fs.writeFileSync(
      path.join(root, `browser-${phase}.json`),
      JSON.stringify(evidence, null, 2) + "\n",
    );
    process.stdout.write(JSON.stringify(evidence, null, 2) + "\n");
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
