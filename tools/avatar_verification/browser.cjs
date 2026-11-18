// Ensayo aislado; Playwright temporal existente, sin dependencia del producto.
const { chromium } = require(process.argv[2] || "playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "../../docs/evidence/FEAT-020");
const dev = "http://127.0.0.1:5184";
const preview = "http://127.0.0.1:4184";
const evidence = { browser: "", api: [], actions: [], layouts: [], errors: [] };
const options = [["Hombre", "man"], ["Mujer", "woman"], ["Doctor", "doctor_man"], ["Doctora", "doctor_woman"]];
async function api(context, base, route, body, expected = 200, csrf = true) {
  const token = body && csrf ? (await (await context.request.get(base + "/api/auth/csrf/")).json()).csrf_token : "";
  const response = body ? await context.request.post(base + route, { data: body, headers: { "X-CSRFToken": token } }) : await context.request.get(base + route);
  assert.equal(response.status(), expected, `${route}: ${await response.text()}`);
  assert.equal(response.headers()["cache-control"], "no-store");
  return expected === 204 ? null : response.json();
}
async function login(context, tag = "titular") {
  await api(context, dev, "/api/auth/login/", { email: `avatar020-${tag}@example.test`, password: "Ensayo ficticio avatar 020" }, 204);
}
async function editor(page) {
  await page.getByRole("button", { name: "Cambiar icono", exact: true }).click();
  await page.getByRole("heading", { name: "Editar avatar", exact: true }).waitFor();
  await page.getByRole("radio", { name: "Doctora", exact: true }).waitFor();
}
async function selectedHeader(page, avatar) {
  const svg = page.locator('.dashboard-avatar svg');
  try {
    await page.waitForFunction(value => document.querySelector('.dashboard-avatar svg')?.getAttribute('data-avatar') === value, avatar);
  } catch (error) {
    await page.screenshot({ path: path.join(root, 'failure.png'), fullPage: true });
    console.error(JSON.stringify({ url: page.url(), expected: avatar, actual: await svg.getAttribute('data-avatar').catch(() => null), body: (await page.locator('body').innerText()).slice(0, 400) }));
    throw error;
  }
  assert.equal(await svg.getAttribute('aria-hidden'), 'true');
}
async function layout(page, name, width) {
  await page.setViewportSize({ width, height: 900 });
  await page.evaluate(() => document.fonts.ready);
  const measurement = await page.evaluate(() => ({ width: innerWidth, scroll: document.documentElement.scrollWidth, radios: document.querySelectorAll('input[name="avatar"]').length }));
  assert.ok(measurement.scroll <= width);
  evidence.layouts.push({ name, ...measurement });
  await page.screenshot({ path: path.join(root, `${name}-${width}.png`), fullPage: true });
}
(async () => {
  const browser = await chromium.launch({ headless: true, ...(process.env.MEDLINK_BROWSER_EXECUTABLE ? { executablePath: process.env.MEDLINK_BROWSER_EXECUTABLE } : {}) });
  try {
    evidence.browser = browser.version();
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, timezoneId: "America/Santiago" });
    const anon = await browser.newContext();
    const command = { version: 0, operation_id: crypto.randomUUID(), data: { avatar: "man" } };
    await api(anon, dev, "/api/profile/avatar/", command, 403);
    await login(context);
    await api(context, dev, "/api/profile/avatar/", command, 403, false);
    const before = await api(context, dev, "/api/profile/");
    for (const invalid of ["", null, true, 123, "doctor", " man", "https://example.test/avatar.svg"])
      await api(context, dev, "/api/profile/avatar/", { ...command, data: { avatar: invalid } }, 400);
    await api(context, dev, "/api/profile/avatar/", { ...command, owner: 999 }, 400);
    assert.deepEqual(await api(context, dev, "/api/profile/"), before);
    evidence.api.push("sesión, CSRF, catálogo estricto y rechazo de titular enviado; sin cambios tras rechazos");
    for (const [name, base] of [["dev", dev], ["preview", preview]]) {
      const page = await context.newPage();
      page.on('pageerror', error => evidence.errors.push(error.message));
      await page.goto(base + "/inicio");
      await page.getByRole('link', { name: 'Mi perfil', exact: true }).click();
      for (const [label, avatar] of options) {
        await editor(page);
        const prior = (await api(context, base, '/api/profile/')).avatar;
        await page.getByRole('radio', { name: label, exact: true }).check();
        assert.ok(await page.getByLabel(`Vista previa: ${label}`, { exact: true }).isVisible());
        assert.deepEqual((await api(context, base, '/api/profile/')).avatar, prior);
        await page.getByRole('button', { name: 'Guardar cambios', exact: true }).click();
        await page.getByRole('heading', { name: 'Mi perfil', exact: true }).waitFor();
        await page.getByRole('button', { name: 'Inicio', exact: true }).click();
        await selectedHeader(page, avatar);
        await page.getByRole('link', { name: 'Mi perfil', exact: true }).click();
      }
      await editor(page);
      for (const width of [1280, 360]) await layout(page, `selector-${name}`, width);
      // Radios nativos: foco, selección con flecha y descarte explícito.
      await page.getByRole('radio', { name: 'Doctora', exact: true }).focus();
      await page.keyboard.press('ArrowLeft');
      assert.ok(await page.getByRole('radio', { name: 'Doctor', exact: true }).isChecked());
      assert.ok(await page.getByRole('radio', { name: 'Doctor', exact: true }).evaluate(node => node === document.activeElement));
      await page.getByRole('button', { name: 'Cancelar', exact: true }).click();
      await page.getByRole('button', { name: 'Descartar cambios y continuar', exact: true }).click();
      await page.getByRole('button', { name: 'Inicio', exact: true }).click();
      await selectedHeader(page, 'doctor_woman');
      for (const width of [1280, 360]) await layout(page, `header-${name}`, width);
      await page.reload();
      await selectedHeader(page, 'doctor_woman');
      const search = page.getByRole('textbox', { name: 'Buscar perfiles por usuario' });
      await search.fill('avatar020_otra');
      await page.getByRole('region', { name: 'Resultados de búsqueda de perfiles' }).getByRole('link').waitFor();
      await search.press('Escape');
      await page.getByRole('button', { name: 'Menú', exact: true }).click();
      await page.getByRole('link', { name: 'Historial médico', exact: true }).waitFor();
      await page.keyboard.press('Escape');
      await page.getByRole('link', { name: 'Mi perfil', exact: true }).click();
      await editor(page);
      await page.getByRole('radio', { name: 'Usar icono predeterminado', exact: true }).check();
      await page.getByRole('button', { name: 'Guardar cambios', exact: true }).click();
      await page.getByRole('button', { name: 'Inicio', exact: true }).click();
      await selectedHeader(page, 'default');
      assert.deepEqual(await page.evaluate(() => [localStorage.length, sessionStorage.length]), [0, 0]);
      evidence.actions.push({ name, result: "cuatro variantes, vista previa sin escribir, guardar, recarga, radios con teclado/foco, cancelar/descartar, restablecer; búsqueda/menú conservados; sin storage" });
      await page.close();
    }
    // Dos sesiones independientes del mismo titular: una actualización invalida la versión de la otra.
    const second = await browser.newContext();
    await login(second);
    const left = await context.newPage();
    const right = await second.newPage();
    for (const page of [left, right]) {
      page.on('pageerror', error => evidence.errors.push(error.message));
      await page.goto(dev + '/perfil/editar/avatar');
      await page.getByRole('radio', { name: 'Doctor', exact: true }).waitFor();
    }
    await right.getByRole('radio', { name: 'Doctor', exact: true }).check();
    await left.getByRole('radio', { name: 'Hombre', exact: true }).check();
    await left.getByRole('button', { name: 'Guardar cambios', exact: true }).click();
    await left.getByRole('heading', { name: 'Mi perfil', exact: true }).waitFor();
    await right.getByRole('button', { name: 'Guardar cambios', exact: true }).click();
    await right.getByRole('button', { name: 'Recuperar la versión vigente', exact: true }).waitFor();
    assert.ok(await right.getByRole('button', { name: 'Guardar cambios', exact: true }).isDisabled());
    assert.ok(await right.getByRole('radio', { name: 'Doctor', exact: true }).isChecked());
    await right.screenshot({ path: path.join(root, 'conflict.png'), fullPage: true });
    await right.getByRole('button', { name: 'Recuperar la versión vigente', exact: true }).click();
    assert.ok(await right.getByRole('radio', { name: 'Hombre', exact: true }).isChecked());
    evidence.actions.push({ name: 'conflict', result: 'dos sesiones reales, 409 conserva borrador y bloquea; recuperación explícita adopta vigente' });
    // Fallo real de conexión al guardar: recuperar la lectura no repite el POST.
    await editor(left);
    await left.getByRole('radio', { name: 'Doctora', exact: true }).check();
    await context.setOffline(true);
    await left.getByRole('button', { name: 'Guardar cambios', exact: true }).click();
    await left.getByRole('button', { name: 'Consultar estado guardado', exact: true }).waitFor();
    await context.setOffline(false);
    await left.getByRole('button', { name: 'Consultar estado guardado', exact: true }).click();
    await left.getByRole('button', { name: 'Recuperar la versión vigente', exact: true }).click();
    assert.ok(await left.getByRole('radio', { name: 'Hombre', exact: true }).isChecked());
    await left.getByRole('radio', { name: 'Doctora', exact: true }).check();
    await left.getByRole('button', { name: 'Guardar cambios', exact: true }).click();
    await left.getByRole('heading', { name: 'Mi perfil', exact: true }).waitFor();
    await left.getByRole('button', { name: 'Cerrar sesión', exact: true }).click();
    await left.getByRole('button', { name: 'Iniciar sesión', exact: true }).waitFor();
    await login(context);
    await left.goto(dev + '/inicio');
    await selectedHeader(left, 'doctor_woman');
    await api(context, dev, '/api/auth/logout/', {}, 204);
    await login(context, 'otra');
    await left.reload();
    await selectedHeader(left, 'default');
    const final = await api(second, dev, '/api/profile/');
    for (const key of ['journey', 'steps', 'profession', 'offered_at', 'offer_operation_id']) assert.deepEqual(final[key], before[key]);
    const visible = await api(context, dev, '/api/profiles/by-username/avatar020_titular/');
    assert.equal('avatar' in visible, false);
    evidence.api.push('preferencia privada, otra cuenta neutra; salud/profesión/cuestionario conservados');
    evidence.actions.push({ name: 'recovery', result: 'guardado y reconciliación offline reales, consulta/revisión explícitas, guardar Doctora, logout/login recupera, otra cuenta neutra' });
    assert.deepEqual(evidence.errors, []);
    fs.writeFileSync(path.join(root, 'integration.json'), JSON.stringify(evidence, null, 2) + '\n');
    console.log(JSON.stringify({ layouts: evidence.layouts.length, actions: evidence.actions.length, api: evidence.api.length, pageErrors: evidence.errors.length }));
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
