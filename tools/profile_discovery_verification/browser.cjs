// Playwright temporal externo; no agrega dependencias al producto.
const { chromium } = require(process.argv[2] || "playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "../../docs/evidence/FEAT-016");
const DEV = "http://127.0.0.1:5180";
const PREVIEW = "http://127.0.0.1:4180";
const keys = ["allergies", "conditions", "medications", "therapies", "blood"];
const evidence = {
  browser: "",
  api: [],
  browserActions: [],
  layouts: [],
  errors: [],
};
async function request(context, base, route, body, status = 200, csrf = true) {
  const token =
    body && csrf
      ? (await (await context.request.get(base + "/api/auth/csrf/")).json())
          .csrf_token
      : "";
  const response = body
    ? await context.request.post(base + route, {
        headers: { "X-CSRFToken": token },
        data: body,
      })
    : await context.request.get(base + route);
  assert.equal(response.status(), status, `${route}: ${await response.text()}`);
  assert.equal(response.headers()["cache-control"], "no-store");
  return response.status() === 204 ? null : response.json();
}
async function login(context, tag, base = DEV) {
  await request(
    context,
    base,
    "/api/auth/login/",
    {
      email: `feat016-${tag}@example.test`,
      password: "Ensayo ficticio perfil 016",
    },
    204,
  );
}
async function command(context, username, version, status = 200) {
  const current = await request(context, DEV, "/api/profile/username/");
  return request(
    context,
    DEV,
    "/api/profile/username/",
    {
      username,
      version: version ?? current.version,
      operation_id: crypto.randomUUID(),
    },
    status,
  );
}
async function visible(context, name, status = 200) {
  return request(
    context,
    DEV,
    `/api/profiles/by-username/${name}/`,
    undefined,
    status,
  );
}
async function search(context, mode, criterion, page = 1) {
  return request(context, DEV, "/api/profiles/search/", {
    mode,
    criterion,
    page,
  });
}
async function layout(page, name, width) {
  await page.setViewportSize({ width, height: 900 });
  await page.evaluate(() => document.fonts.ready);
  const measurement = await page.evaluate(() => ({
    width: innerWidth,
    scroll: document.documentElement.scrollWidth,
  }));
  assert.ok(
    measurement.scroll <= width,
    `${name}: ${JSON.stringify(measurement)}`,
  );
  evidence.layouts.push({ name, ...measurement });
  await page.screenshot({ path: path.join(root, `${name}-${width}.png`) });
}
async function settledUsername(page) {
  await page.getByLabel("Nombre de usuario", { exact: true }).waitFor();
}
async function saveUsername(page, value) {
  await page.getByLabel("Nombre de usuario", { exact: true }).fill(value);
  await page
    .getByRole("button", { name: "Guardar usuario", exact: true })
    .click();
  await page
    .getByText("Nombre de usuario guardado.", { exact: true })
    .waitFor();
}
(async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    evidence.browser = browser.version();
    const owner = await browser.newContext({
      viewport: { width: 1280, height: 900 },
      timezoneId: "America/Santiago",
    });
    const visitor = await browser.newContext({
      viewport: { width: 1280, height: 900 },
      timezoneId: "America/Santiago",
    });
    await login(owner, "titular");
    await login(visitor, "visitante");
    await command(owner, null);
    const before = await request(owner, DEV, "/api/profile/");
    assert.equal(
      (await request(owner, DEV, "/api/profile/username/")).username,
      null,
    );
    const initialVisibility = await request(
      owner,
      DEV,
      "/api/profile/visibility/",
    );
    for (const [tag, status] of [
      ["titular", "completed"],
      ["visitante", "pending"],
      ["omitida", "omitted"],
      ["curso", "in_progress"],
    ]) {
      const context =
        tag === "titular"
          ? owner
          : tag === "visitante"
            ? visitor
            : await browser.newContext();
      if (!["titular", "visitante"].includes(tag)) await login(context, tag);
      const profile = await request(context, DEV, "/api/profile/");
      assert.equal(profile.journey.status, status);
      await command(context, `estado_${tag}`);
      await command(context, null);
      assert.deepEqual(await request(context, DEV, "/api/profile/"), profile);
      evidence.api.push(
        `Usuario independiente del cuestionario ${status}; lectura, elección y retiro conservan perfil.`,
      );
      if (!["titular", "visitante"].includes(tag)) await context.close();
    }
    await command(owner, "titular_visible");
    assert.equal(
      (await search(visitor, "username", "@TITULAR_VISIBLE")).count,
      1,
    );
    assert.equal((await search(visitor, "name", "MARIA")).count, 1);
    const detail = await visible(visitor, "titular_visible");
    assert.deepEqual(
      Object.keys(detail).sort(),
      ["username", "display_name", "profession", "sections"].sort(),
    );
    assert.equal(detail.sections.allergies.entries.length, 20);
    assert.equal(detail.sections.blood, undefined);
    assert.equal(detail.sections.conditions.state, "none");
    assert.ok(detail.sections.allergies.updated_at);
    assert.deepEqual(await request(owner, DEV, "/api/profile/"), before);
    assert.deepEqual(
      await request(owner, DEV, "/api/profile/visibility/"),
      initialVisibility,
    );
    assert.equal((await search(visitor, "name", "CANDIDATO")).count, 23);
    assert.equal(
      (await search(visitor, "name", "CANDIDATO", 2)).results.length,
      3,
    );
    await request(
      visitor,
      DEV,
      "/api/profiles/search/",
      { mode: "name", criterion: " " },
      400,
    );
    await request(
      visitor,
      DEV,
      "/api/profiles/search/",
      { mode: "name", criterion: "María" },
      403,
      false,
    );
    const absent = await visible(visitor, "no_existe", 404);
    await command(owner, "titular_nuevo");
    assert.deepEqual(await visible(visitor, "titular_visible", 404), absent);
    await command(visitor, "titular_visible", undefined, 409);
    await command(owner, null);
    assert.deepEqual(await visible(visitor, "titular_nuevo", 404), absent);
    await command(owner, "titular_visible");
    const prefs = await request(owner, DEV, "/api/profile/visibility/");
    await request(owner, DEV, "/api/profile/visibility/", {
      version: prefs.version,
      operation_id: crypto.randomUUID(),
      data: Object.fromEntries(keys.map((key) => [key, false])),
    });
    assert.deepEqual((await visible(visitor, "titular_visible")).sections, {});
    assert.equal(
      (await search(visitor, "username", "titular_visible")).count,
      1,
    );
    const hidden = await request(owner, DEV, "/api/profile/visibility/");
    await request(owner, DEV, "/api/profile/visibility/", {
      version: hidden.version,
      operation_id: crypto.randomUUID(),
      data: initialVisibility.data,
    });
    evidence.api.push(
      "CSRF real; búsqueda exacta con @ y mayúsculas, parcial sin tildes, paginación 20/3; campos permitidos y 20 entradas completas; cambios, retiro, reservas y todas ocultas sin perder identidad.",
    );
    const mixed = await search(visitor, "name", "orden mixto");
    assert.equal(mixed.count, 6);
    evidence.mixedOrdering = mixed.results.map((item) => item.username);
    const broad = await search(visitor, "name", "ficticio");
    const broadNext = await search(visitor, "name", "ficticio", 2);
    assert.ok(broad.count >= 29);
    assert.equal(broad.results.length, 20);
    assert.ok(broadNext.results.length > 0);
    evidence.mixedPagination = {
      count: broad.count,
      page1: broad.results.length,
      page2: broadNext.results.length,
    };
    const page = await owner.newPage();
    const reader = await visitor.newPage();
    page.on("pageerror", (error) => evidence.errors.push(error.message));
    reader.on("pageerror", (error) => evidence.errors.push(error.message));
    await page.goto(DEV + "/perfil");
    await page
      .getByRole("button", { name: "Gestionar usuario", exact: true })
      .click();
    await settledUsername(page);
    await layout(page, "username-dev", 1280);
    await layout(page, "username-dev", 360);
    // Cancelación solo local, escritura explícita mediante teclado.
    await page
      .getByLabel("Nombre de usuario", { exact: true })
      .fill("cancelado_01");
    await page
      .getByRole("button", { name: "Cancelar cambios", exact: true })
      .click();
    assert.equal(
      await page.getByLabel("Nombre de usuario", { exact: true }).inputValue(),
      "titular_visible",
    );
    await page
      .getByLabel("Nombre de usuario", { exact: true })
      .fill("titular_teclado");
    await page.getByLabel("Nombre de usuario", { exact: true }).focus();
    await page.keyboard.press("Tab");
    assert.equal(
      await page.evaluate(() => document.activeElement.textContent),
      "Guardar usuario",
    );
    await page.keyboard.press("Enter");
    await page
      .getByText("Nombre de usuario guardado.", { exact: true })
      .waitFor();
    await page.reload();
    await settledUsername(page);
    assert.equal(
      await page.getByLabel("Nombre de usuario", { exact: true }).inputValue(),
      "titular_teclado",
    );
    await saveUsername(page, "titular_visible");
    // Dos pestañas reales y conflicto: la pestaña antigua no sobrescribe.
    const second = await owner.newPage();
    await second.goto(DEV + "/perfil/usuario");
    await settledUsername(second);
    await page
      .getByLabel("Nombre de usuario", { exact: true })
      .fill("intento_antiguo");
    await saveUsername(second, "titular_otra_vista");
    await page
      .getByRole("button", { name: "Guardar usuario", exact: true })
      .click();
    await page
      .getByRole("button", {
        name: "Recuperar la versión vigente",
        exact: true,
      })
      .waitFor();
    assert.equal(
      (await request(owner, DEV, "/api/profile/username/")).username,
      "titular_otra_vista",
    );
    await layout(page, "username-conflict", 360);
    await page
      .getByRole("button", {
        name: "Recuperar la versión vigente",
        exact: true,
      })
      .click();
    await settledUsername(page);
    assert.equal(
      await page.getByLabel("Nombre de usuario", { exact: true }).inputValue(),
      "titular_otra_vista",
    );
    await saveUsername(page, "titular_visible");
    await second.close();
    evidence.browserActions.push(
      "Gestión desde Mi perfil; cancelar, teclado Tab/Enter, cambio, recarga; dos pestañas reales: conflicto, recuperación y restauración.",
    );
    await reader.goto(DEV + "/perfiles");
    await reader.getByLabel("Buscar por").selectOption("name");
    await reader.getByLabel("Parte del nombre").fill("orden mixto");
    await reader.getByRole("button", { name: "Buscar", exact: true }).click();
    await reader
      .getByText("6 perfiles encontrados · Página 1", { exact: true })
      .waitFor();
    assert.deepEqual(
      await reader.getByRole("button", { name: /^@/ }).allTextContents(),
      evidence.mixedOrdering.map((name) => `@${name}`),
    );
    await reader.getByLabel("Parte del nombre").fill("ficticio");
    await reader.getByRole("button", { name: "Buscar", exact: true }).click();
    await reader
      .getByText(`${broad.count} perfiles encontrados · Página 1`, {
        exact: true,
      })
      .waitFor();
    assert.deepEqual(
      await reader.getByRole("button", { name: /^@/ }).allTextContents(),
      broad.results.map((item) => `@${item.username}`),
    );
    await reader
      .getByRole("button", { name: "Página siguiente", exact: true })
      .click();
    await reader
      .getByText(`${broad.count} perfiles encontrados · Página 2`, {
        exact: true,
      })
      .waitFor();
    assert.deepEqual(
      await reader.getByRole("button", { name: /^@/ }).allTextContents(),
      broadNext.results.map((item) => `@${item.username}`),
    );
    evidence.browserActions.push(
      "Regresión de collation PostgreSQL: usuarios con dígitos/guiones bajos y paginación mixta conservan el orden del servidor sin rechazar páginas válidas.",
    );
    await reader.getByLabel("Parte del nombre").fill("candidato");
    await reader.getByRole("button", { name: "Buscar", exact: true }).click();
    await reader
      .getByText("23 perfiles encontrados · Página 1", { exact: true })
      .waitFor();
    await layout(reader, "search-dev", 1280);
    await layout(reader, "search-dev", 360);
    await reader
      .getByRole("button", { name: "Página siguiente", exact: true })
      .focus();
    await reader.keyboard.press("Enter");
    await reader
      .getByText("23 perfiles encontrados · Página 2", { exact: true })
      .waitFor();
    await reader
      .getByRole("button", { name: "@candidato_20", exact: true })
      .click();
    await reader
      .getByRole("heading", { name: "@candidato_20", exact: true })
      .waitFor();
    await reader.goBack();
    await reader
      .getByText("23 perfiles encontrados · Página 2", { exact: true })
      .waitFor();
    await reader.reload();
    await reader
      .getByText("Introduce un criterio para buscar.", { exact: true })
      .waitFor();
    assert.equal(
      await reader.getByLabel("Usuario, con o sin @").inputValue(),
      "",
    );
    await reader.getByLabel("Usuario, con o sin @").fill("@TITULAR_VISIBLE");
    await reader.getByRole("button", { name: "Buscar", exact: true }).click();
    await reader
      .getByRole("button", { name: "@titular_visible", exact: true })
      .click();
    await reader.getByText(/Entrada ficticia 20/).waitFor();
    assert.equal(
      await reader
        .getByRole("region", { name: "Alergias", exact: true })
        .getByRole("listitem")
        .count(),
      20,
    );
    assert.equal(
      await reader
        .getByRole("region", { name: "Grupo sanguíneo", exact: true })
        .count(),
      0,
    );
    assert.equal(await reader.getByText("AB-", { exact: true }).count(), 0);
    await layout(reader, "detail-dev", 1280);
    await layout(reader, "detail-dev", 360);
    await command(owner, null);
    await reader.reload();
    await reader.getByText("Perfil no disponible.", { exact: true }).waitFor();
    await layout(reader, "unavailable", 360);
    await command(owner, "titular_visible");
    await reader.reload();
    await reader.getByText(/Entrada ficticia 20/).waitFor();
    evidence.browserActions.push(
      "Visitante sin usuario: búsqueda, páginas por teclado, candidato correcto, Atrás reconsulta página 2; recarga limpia criterio. Detalle completo, ocultos omitidos y enlace no disponible tras retiro, sin redirección.",
    );
    // Cierre y nuevo ingreso por correo con persistencia del usuario.
    await request(owner, DEV, "/api/auth/logout/", {}, 204);
    await page.goto(DEV + "/perfil/usuario");
    await page
      .getByRole("heading", { name: "Iniciar sesión", exact: true })
      .waitFor();
    await login(owner, "titular");
    await page.goto(DEV + "/perfil/usuario");
    await settledUsername(page);
    assert.equal(
      await page.getByLabel("Nombre de usuario", { exact: true }).inputValue(),
      "titular_visible",
    );
    evidence.browserActions.push(
      "Cierre real impide ruta protegida; nuevo ingreso por correo conserva usuario.",
    );
    for (const [route, name] of [
      ["/perfil/usuario", "username-preview"],
      ["/perfiles", "search-preview"],
      ["/perfiles/titular_visible", "detail-preview"],
    ]) {
      await page.goto(PREVIEW + route);
      if (route === "/perfil/usuario") {
        await settledUsername(page);
        await page
          .getByLabel("Nombre de usuario", { exact: true })
          .fill("cancelar_preview");
        await page.getByLabel("Nombre de usuario", { exact: true }).focus();
        await page.keyboard.press("Tab");
        await page.keyboard.press("Tab");
        await page.keyboard.press("Enter");
        assert.equal(
          await page
            .getByLabel("Nombre de usuario", { exact: true })
            .inputValue(),
          "titular_visible",
        );
      } else if (route === "/perfiles") {
        await page.getByLabel("Buscar por").selectOption("name");
        await page.getByLabel("Parte del nombre").fill("candidato");
        await page.getByLabel("Parte del nombre").press("Enter");
        await page
          .getByText("23 perfiles encontrados · Página 1", { exact: true })
          .waitFor();
      } else await page.getByText(/Entrada ficticia 20/).waitFor();
      await layout(page, name, 1280);
      await layout(page, name, 360);
    }
    const current = await request(owner, DEV, "/api/profile/visibility/");
    await request(owner, DEV, "/api/profile/visibility/", {
      version: current.version,
      operation_id: crypto.randomUUID(),
      data: Object.fromEntries(keys.map((key) => [key, false])),
    });
    await page.reload();
    await page
      .getByText("No hay información de salud visible.", { exact: true })
      .waitFor();
    await layout(page, "all-hidden", 360);
    const last = await request(owner, DEV, "/api/profile/visibility/");
    await request(owner, DEV, "/api/profile/visibility/", {
      version: last.version,
      operation_id: crypto.randomUUID(),
      data: initialVisibility.data,
    });
    assert.deepEqual(await request(owner, DEV, "/api/profile/"), before);
    assert.equal(
      (await request(visitor, DEV, "/api/profile/")).journey.status,
      "pending",
    );
    evidence.browserActions.push(
      "Build en preview: gestión, búsqueda y detalle a 1280/360; todas ocultas distingue ausencia de contenido visible. Perfil y cuestionario conservados.",
    );
    assert.deepEqual(evidence.errors, []);
    fs.writeFileSync(
      path.join(root, "integration.json"),
      JSON.stringify(evidence, null, 2) + "\n",
    );
    console.log(JSON.stringify(evidence, null, 2));
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
