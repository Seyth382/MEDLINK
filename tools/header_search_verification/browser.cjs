// Ensayo local con Playwright temporal, sin dependencia nueva del producto.
const { chromium } = require(process.argv[2] || "playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "../../docs/evidence/FEAT-019");
const dev = "http://127.0.0.1:5183";
const preview = "http://127.0.0.1:4183";
const evidence = { browser: "", api: [], actions: [], layouts: [], errors: [] };
async function api(context, base, route, body, expected = 200, csrf = true) {
  const token =
    body && csrf
      ? (await (await context.request.get(base + "/api/auth/csrf/")).json())
          .csrf_token
      : "";
  const response = body
    ? await context.request.post(base + route, {
        data: body,
        headers: { "X-CSRFToken": token },
      })
    : await context.request.get(base + route);
  assert.equal(
    response.status(),
    expected,
    `${route}: ${await response.text()}`,
  );
  assert.equal(response.headers()["cache-control"], "no-store");
  return expected === 204 ? null : response.json();
}
async function login(context, tag, base = dev) {
  await api(
    context,
    base,
    "/api/auth/login/",
    {
      email: `header019-${tag}@example.test`,
      password: "Ensayo ficticio header 019",
    },
    204,
  );
}
async function lookup(
  context,
  criterion,
  mode = "username_partial",
  page = 1,
  expected = 200,
) {
  return api(
    context,
    dev,
    "/api/profiles/search/",
    { criterion, mode, page },
    expected,
  );
}
const field = (page) =>
  page.getByRole("textbox", { name: "Buscar perfiles por usuario" });
const panel = (page) =>
  page.getByRole("region", { name: "Resultados de búsqueda de perfiles" });
async function find(page, text = "nico_") {
  await field(page).fill("");
  await field(page).fill(text);
  await page
    .getByRole("button", { name: "Buscar perfiles", exact: true })
    .click();
  await panel(page).getByRole("link").first().waitFor();
}
async function layout(page, name, width) {
  await page.setViewportSize({ width, height: 900 });
  await page.evaluate(() => document.fonts.ready);
  await find(page);
  const measurement = await panel(page).evaluate((node) => ({
    width: innerWidth,
    scroll: document.documentElement.scrollWidth,
    top: node.getBoundingClientRect().top,
    bottom: node.getBoundingClientRect().bottom,
    viewport: innerHeight,
    panelScroll: node.scrollHeight,
    panelHeight: node.clientHeight,
  }));
  assert.ok(measurement.scroll <= width);
  assert.ok(measurement.bottom <= measurement.viewport);
  assert.ok(measurement.panelScroll > measurement.panelHeight);
  evidence.layouts.push({ name, ...measurement });
  await page.screenshot({ path: path.join(root, `${name}-${width}.png`) });
}
(async () => {
  const browser = await chromium.launch({
    headless: true,
    ...(process.env.MEDLINK_BROWSER_EXECUTABLE
      ? { executablePath: process.env.MEDLINK_BROWSER_EXECUTABLE }
      : {}),
  });
  try {
    evidence.browser = browser.version();
    const context = await browser.newContext({
      viewport: { width: 1280, height: 900 },
      timezoneId: "America/Santiago",
    });
    const anon = await browser.newContext();
    await api(
      anon,
      dev,
      "/api/profiles/search/",
      { mode: "username_partial", criterion: "nico_" },
      403,
    );
    await login(context, "visitante");
    await api(
      context,
      dev,
      "/api/profiles/search/",
      { mode: "username_partial", criterion: "nico_" },
      403,
      false,
    );
    for (const value of ["", "n", "@@nico", "ni%", "ni co"])
      await lookup(context, value, "username_partial", 1, 400);
    const first = await lookup(context, "@NICO_");
    const second = await lookup(context, "nico_", "username_partial", 2);
    assert.equal(first.count, 23);
    assert.equal(first.results.length, 20);
    assert.equal(second.results.length, 3);
    assert.ok(
      first.results.every(
        (row) =>
          Object.keys(row).sort().join() === "display_name,profession,username",
      ),
    );
    assert.equal((await lookup(context, "nico_", "username")).count, 0);
    evidence.api.push(
      "sesión y CSRF obligatorios; validación; 23 candidatos/20+3; identidad limitada; modo exacto conservado",
    );
    for (const [name, base] of [
      ["dev", dev],
      ["preview", preview],
    ]) {
      const page = await context.newPage();
      page.on("pageerror", (error) => evidence.errors.push(error.message));
      await page.goto(base + "/inicio");
      await field(page).waitFor();
      await field(page).fill("n");
      assert.equal(await panel(page).getByRole("link").count(), 0);
      await field(page).fill("nico_");
      await panel(page).getByRole("link").first().waitFor();
      assert.equal(
        await page.evaluate(() => document.activeElement.id),
        "header-username",
      );
      await layout(page, `header-${name}`, 1280);
      await page
        .getByRole("button", { name: "Siguiente", exact: true })
        .click();
      await page
        .getByText("23 perfiles encontrados · Página 2", { exact: true })
        .waitFor();
      assert.equal(await panel(page).getByRole("link").count(), 3);
      await panel(page).getByRole("link").first().click();
      await page
        .getByRole("heading", { name: "Perfil visible", exact: true })
        .waitFor();
      await page
        .getByRole("button", { name: "Volver a búsqueda", exact: true })
        .click();
      await page
        .getByText("23 perfiles encontrados · Página 2", { exact: true })
        .waitFor();
      assert.equal(await field(page).inputValue(), "nico_");
      await panel(page).getByRole("link").first().click();
      await page
        .getByRole("heading", { name: "Perfil visible", exact: true })
        .waitFor();
      await page.goBack();
      await page
        .getByText("23 perfiles encontrados · Página 2", { exact: true })
        .waitFor();
      await page.goForward();
      await page
        .getByRole("heading", { name: "Perfil visible", exact: true })
        .waitFor();
      await page.goBack();
      await field(page).waitFor();
      await layout(page, `header-${name}`, 360);
      await page.setViewportSize({ width: 360, height: 320 });
      await page.waitForFunction(() => {
        const panel = document.getElementById('header-search-results');
        return panel && panel.getBoundingClientRect().bottom <= innerHeight;
      });
      const short = await panel(page).evaluate(node => ({
        width: innerWidth, height: innerHeight,
        bottom: node.getBoundingClientRect().bottom,
        scroll: document.documentElement.scrollWidth,
      }));
      assert.ok(short.bottom <= short.height && short.scroll <= short.width);
      evidence.layouts.push({ name: `short-${name}`, ...short });
      await page.setViewportSize({ width: 360, height: 900 });
      await field(page).focus();
      await page.keyboard.press("Tab");
      assert.equal(
        await page.evaluate(() =>
          document.activeElement.getAttribute("aria-label"),
        ),
        "Limpiar búsqueda",
      );
      await page.keyboard.press("Tab");
      await page.keyboard.press("Tab");
      assert.equal(
        await page.evaluate(() => document.activeElement.tagName),
        "A",
      );
      await page.keyboard.press("Escape");
      assert.equal(await panel(page).count(), 0);
      assert.equal(
        await page.evaluate(() => document.activeElement.id),
        "header-username",
      );
      await find(page);
      await page.getByRole("img", { name: "MEDLINK", exact: true }).click();
      assert.equal(await panel(page).count(), 0);
      await find(page);
      await page.getByRole("button", { name: "Limpiar búsqueda" }).click();
      assert.equal(await field(page).inputValue(), "");
      await find(page);
      await page.reload();
      await field(page).waitFor();
      assert.equal(await field(page).inputValue(), "");
      await find(page);
      await context.setOffline(true);
      await field(page).fill("ninguno");
      await panel(page).getByRole("alert").waitFor();
      await page.screenshot({ path: path.join(root, `error-${name}-360.png`) });
      await context.setOffline(false);
      await page.getByRole("button", { name: "Reintentar búsqueda" }).click();
      await page.getByText("Sin coincidencias.", { exact: true }).waitFor();
      assert.deepEqual(
        await page.evaluate(() => [localStorage.length, sessionStorage.length]),
        [0, 0],
      );
      evidence.actions.push({
        name,
        result:
          "búsqueda automática/expresa, páginas, detalle, regreso, Atrás/Adelante, recarga, teclado/Escape/foco, clic fuera, limpiar, fallo offline real y reintento; sin storage",
      });
      await page.close();
    }
    const owner = await browser.newContext();
    await login(owner, "nico00");
    const state = await api(owner, dev, "/api/profile/username/");
    await api(owner, dev, "/api/profile/username/", {
      username: null,
      version: state.version,
      operation_id: crypto.randomUUID(),
    });
    assert.equal((await lookup(context, "nico_")).count, 22);
    await api(
      context,
      dev,
      "/api/profiles/by-username/nico_00/",
      undefined,
      404,
    );
    const retired = await api(owner, dev, "/api/profile/username/");
    await api(owner, dev, "/api/profile/username/", {
      username: "nico_00",
      version: retired.version,
      operation_id: crypto.randomUUID(),
    });
    assert.equal((await lookup(context, "nico_")).count, 23);
    evidence.api.push(
      "retiro y restauración reales del usuario; conteo 23→22→23; detalle retirado 404",
    );
    const page = await context.newPage();
    page.on("pageerror", (error) => evidence.errors.push(error.message));
    await page.goto(dev + "/inicio");
    await find(page);
    let release;
    const gate = new Promise((resolve) => {
      release = resolve;
    });
    let started;
    const incoming = new Promise((resolve) => {
      started = resolve;
    });
    await page.route("**/api/profiles/search/", async (route) => {
      started();
      await gate;
      try {
        await route.continue();
      } catch {
        /* Cancelada al cerrar sesión. */
      }
    });
    await field(page).fill("ni");
    await incoming;
    assert.equal(
      await page.getByRole("button", { name: "Cerrar sesión" }).isEnabled(),
      true,
    );
    await page.getByRole("button", { name: "Cerrar sesión" }).click();
    release();
    await page
      .getByRole("button", { name: "Iniciar sesión", exact: true })
      .waitFor();
    assert.equal(await panel(page).count(), 0);
    evidence.actions.push({
      name: "logout-pending",
      result:
        "consulta demorada por ruta de Playwright, cierre real de sesión disponible y sin resultados posteriores; no representa una red lenta real",
    });
    assert.deepEqual(evidence.errors, []);
    fs.writeFileSync(
      path.join(root, "integration.json"),
      JSON.stringify(evidence, null, 2) + "\n",
    );
    console.log(
      JSON.stringify({
        api: evidence.api.length,
        actions: evidence.actions.length,
        layouts: evidence.layouts.length,
        pageErrors: evidence.errors.length,
      }),
    );
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
