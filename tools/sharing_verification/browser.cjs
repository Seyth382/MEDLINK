// Playwright temporal externo: API real y datos ficticios, sin dependencias nuevas.
const { chromium } = require(process.argv[2] || 'playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const root = path.resolve(__dirname, '../../docs/evidence/FEAT-017');
const seed = JSON.parse(fs.readFileSync(path.join(root, 'seed.json')));
const doc = seed.documents[0];
const DEV = 'http://127.0.0.1:5181';
const PREVIEW = 'http://127.0.0.1:4181';
const evidence = {browser: '', actions: [], layouts: [], errors: []};
async function request(context, base, route, body, status = 200, csrf = true) {
  const token = body && csrf ? (await (await context.request.get(base + '/api/auth/csrf/')).json()).csrf_token : '';
  const response = body ? await context.request.post(base + route, {data: body, headers: {'X-CSRFToken': token}}) : await context.request.get(base + route);
  assert.equal(response.status(), status, `${route}: ${await response.text()}`);
  assert.equal(response.headers()['cache-control'], 'no-store');
  return status === 204 ? null : response.json();
}
async function login(context, tag, base) {
  await request(context, base, '/api/auth/login/', {email: `feat017-${tag}@example.test`, password: 'Ensayo ficticio compartición 017'}, 204);
}
async function username(context, base, name) {
  const state = await request(context, base, '/api/profile/username/');
  return request(context, base, '/api/profile/username/', {username: name, version: state.version, operation_id: crypto.randomUUID()});
}
async function choose(page, base) {
  await page.goto(`${base}/documentos/${doc}/compartir`);
  await page.getByLabel('Usuario o nombre').fill('destino');
  await page.getByLabel('Usuario o nombre').press('Enter');
  await page.getByRole('button', {name: 'Seleccionar @destino', exact: true}).click();
  await page.getByRole('button', {name: 'Conceder acceso', exact: true}).waitFor();
}
async function layout(page, name, width) {
  await page.setViewportSize({width, height: 900});
  await page.screenshot({path: path.join(root, `${name}-${width}.png`), fullPage: true});
  const metrics = await page.evaluate(() => ({viewport: innerWidth, scroll: document.documentElement.scrollWidth, focus: document.activeElement?.tagName}));
  assert.ok(metrics.scroll <= metrics.viewport, JSON.stringify(metrics));
  evidence.layouts.push({name, width, ...metrics});
}
(async () => {
  const browser = await chromium.launch({headless: true});
  evidence.browser = browser.version();
  const contexts = [];
  try {
    const owner = await browser.newContext({viewport: {width: 1280, height: 900}});
    const recipient = await browser.newContext(); const third = await browser.newContext();
    contexts.push(owner, recipient, third);
    await login(owner, 'titular', DEV); await login(recipient, 'destino', DEV); await login(third, 'tercera', DEV);
    const page = await owner.newPage(); const receivedPage = await recipient.newPage();
    for (const ctx of contexts) ctx.on('page', page => page.on('pageerror', e => evidence.errors.push(e.message)));
    page.on('pageerror', e => evidence.errors.push(e.message)); receivedPage.on('pageerror', e => evidence.errors.push(e.message));
    if (process.argv.includes('--persistence')) {
      const accesses = await request(owner, DEV, `/api/sharing/documents/${doc}/accesses/`);
      assert.equal(accesses.count, 24);
      const permission = accesses.results.find(v => v.recipient_reference.username === 'destino');
      assert.equal(permission.state, 'granted');
      await receivedPage.goto(DEV + '/documentos/recibidos/' + permission.id);
      await receivedPage.getByRole('button', {name: 'Descargar original'}).waitFor();
      await receivedPage.getByRole('link', {name: 'Documentos recibidos', exact: true}).click();
      await receivedPage.getByText('22 documentos disponibles').waitFor();
      await receivedPage.goBack();
      await receivedPage.getByRole('button', {name: 'Descargar original'}).waitFor();
      await receivedPage.goForward();
      await receivedPage.getByText('22 documentos disponibles').waitFor();
      evidence.actions.push('Nuevo ingreso tras recreación conserva permiso y detalle recibido; Atrás/Adelante conserva navegación protegida.');
      const previewContext = await browser.newContext(); contexts.push(previewContext);
      previewContext.on('page', page => page.on('pageerror', e => evidence.errors.push(e.message)));
      await login(previewContext, 'destino', PREVIEW);
      const previewPage = await previewContext.newPage();
      await previewPage.goto(`${PREVIEW}/documentos/recibidos/${permission.id}`);
      await previewPage.getByRole('button', {name: 'Descargar original'}).waitFor();
      await layout(previewPage, 'detail-preview', 1280); await layout(previewPage, 'detail-preview', 360);
      const previewDownload = previewPage.waitForEvent('download');
      await previewPage.getByRole('button', {name: 'Descargar original'}).click();
      const bytes = fs.readFileSync(await (await previewDownload).path());
      const original = await owner.request.get(`${DEV}/api/documents/${doc}/download/`);
      assert.deepEqual(bytes, await original.body());
      assert.deepEqual(evidence.errors, []);
      evidence.actions.push('Preview final tras recreación: pageerror monitorizado, dos anchos sin desbordamiento y descarga idéntica.');

      fs.writeFileSync(path.join(root, 'persistence-browser.json'), JSON.stringify(evidence, null, 2) + '\n');
      return;
    }
    await page.goto(`${DEV}/documentos/${doc}`);
    await page.getByRole('link', {name: 'Compartir documento', exact: true}).click();
    await page.getByRole('button', {name: 'Página siguiente'}).last().click();
    await page.getByText('Página 2', {exact: true}).waitFor();
    await page.getByRole('button', {name: 'Página anterior'}).last().click();
    await choose(page, DEV);
    assert.equal(await page.locator('.sharing-confirm').evaluate(el => el === document.activeElement), true);
    await layout(page, 'selection-dev', 1280); await layout(page, 'selection-dev', 360);
    await page.getByRole('button', {name: 'Conceder acceso', exact: true}).click();
    await page.getByText('Acceso vigente comprobado.', {exact: true}).waitFor();
    let selected = await request(owner, DEV, `/api/sharing/documents/${doc}/selection/`, {username: 'destino'});
    const id = selected.access.id;
    evidence.actions.push('Teclado y foco en selección; concesión explícita en desarrollo. Gestión paginada 20/2 antes de conceder.');
    const list = await request(recipient, DEV, '/api/sharing/received/');
    assert.equal(list.count, 23); assert.equal(list.results.length, 20);
    assert.equal((await request(recipient, DEV, '/api/sharing/received/?page=2')).results.length, 3);
    await receivedPage.goto(DEV + '/documentos/recibidos');
    await receivedPage.getByText('23 documentos disponibles').waitFor();
    await layout(receivedPage, 'received-dev', 1280); await layout(receivedPage, 'received-dev', 360);
    await receivedPage.getByRole('button', {name: 'Página siguiente'}).click();
    await receivedPage.getByText('Página 2', {exact: true}).waitFor();
    await receivedPage.goto(`${DEV}/documentos/recibidos/${id}`);
    await receivedPage.getByRole('button', {name: 'Descargar original'}).waitFor();
    await layout(receivedPage, 'detail-dev', 1280); await layout(receivedPage, 'detail-dev', 360);
    const downloadEvent = receivedPage.waitForEvent('download');
    await receivedPage.getByRole('button', {name: 'Descargar original'}).click();
    const download = await downloadEvent; const bytes = fs.readFileSync(await download.path());
    const original = await owner.request.get(`${DEV}/api/documents/${doc}/download/`);
    assert.deepEqual(bytes, await original.body());
    evidence.actions.push(`Descarga recibida idéntica al original: ${bytes.length} bytes; SHA-256 ${crypto.createHash('sha256').update(bytes).digest('hex')}.`);
    for (const ctx of [owner, third]) {
      await request(ctx, DEV, `/api/sharing/received/${id}/`, undefined, 404);
      await request(ctx, DEV, `/api/sharing/received/${id}/download/`, undefined, 404);
    }
    await request(recipient, DEV, `/api/documents/${doc}/`, undefined, 404);
    await request(owner, DEV, `/api/sharing/documents/${doc}/grant/`, {owner_username: 'titular', recipient_username: 'tercera', version: 0, operation_id: crypto.randomUUID()}, 403, false);
    const thirdGrant = await request(owner, DEV, `/api/sharing/documents/${doc}/grant/`, {owner_username: 'titular', recipient_username: 'tercera', version: 0, operation_id: crypto.randomUUID()});
    const otherPage = await owner.newPage();
    await choose(page, DEV); await choose(otherPage, DEV);
    selected = await request(owner, DEV, `/api/sharing/documents/${doc}/selection/`, {username: 'destino'});
    const revoke = await request(owner, DEV, `/api/sharing/accesses/${id}/revoke/`, {version: selected.version, operation_id: crypto.randomUUID()});
    await request(recipient, DEV, `/api/sharing/received/${id}/`, undefined, 404);
    await request(third, DEV, `/api/sharing/received/${thirdGrant.access.id}/`);
    await otherPage.getByRole('button', {name: 'Conceder acceso', exact: true}).click();
    await otherPage.getByRole('button', {name: 'Recuperar estado guardado'}).waitFor();
    await layout(otherPage, 'conflict-dev', 360);
    await otherPage.getByRole('button', {name: 'Recuperar estado guardado'}).click();
    await otherPage.getByText(/No se encontró confirmación/).waitFor();
    await choose(page, DEV); await page.getByRole('button', {name: 'Conceder acceso', exact: true}).click();
    await page.getByText('Acceso vigente comprobado.').waitFor();
    const granted = await request(owner, DEV, `/api/sharing/documents/${doc}/selection/`, {username: 'destino'});
    assert.equal(granted.access.id, id); assert.equal(granted.version, revoke.access.version + 1);
    evidence.actions.push('Dos pestañas: selección anterior produce 409, recuperación explícita y nueva concesión con UUID estable; tercero conserva su permiso.');
    await username(owner, DEV, 'titular_nuevo'); await username(recipient, DEV, null);
    assert.equal((await request(recipient, DEV, `/api/sharing/received/${id}/`)).owner_reference.username, 'titular');
    await request(owner, DEV, '/api/profiles/by-username/destino/', undefined, 404);
    await username(owner, DEV, null);
    await page.reload(); await page.getByText(/Para conceder un acceso necesitas/).waitFor();
    await page.getByRole('button', {name: 'Revocar acceso a @destino', exact: true}).click();
    await page.getByRole('button', {name: 'Confirmar revocación'}).click();
    await page.getByText('Acceso revocado comprobado.').waitFor();
    await request(recipient, DEV, `/api/sharing/received/${id}/download/`, undefined, 404);
    await username(owner, DEV, 'titular'); await username(recipient, DEV, 'destino');
    await choose(page, DEV); await page.getByRole('button', {name: 'Conceder acceso', exact: true}).click();
    await page.getByText('Acceso vigente comprobado.').waitFor();
    evidence.actions.push('Cambio y retiro de ambos usuarios conserva permiso e identidad histórica. Revocación sin usuarios; restauración y nueva confirmación.');
    // Preview usa los mismos datos persistidos, con sesiones reales independientes.
    const previewOwner = await browser.newContext(); const previewRecipient = await browser.newContext();
    contexts.push(previewOwner, previewRecipient);
    for (const ctx of [previewOwner, previewRecipient]) ctx.on('page', page => page.on('pageerror', e => evidence.errors.push(e.message)));
    await login(previewOwner, 'titular', PREVIEW); await login(previewRecipient, 'destino', PREVIEW);
    const preview = await previewOwner.newPage(); const previewDetail = await previewRecipient.newPage();
    await choose(preview, PREVIEW);
    await layout(preview, 'selection-preview', 1280); await layout(preview, 'selection-preview', 360);
    await preview.getByRole('button', {name: 'Cancelar selección'}).click();
    await previewDetail.goto(PREVIEW + '/documentos/recibidos');
    await previewDetail.getByText('23 documentos disponibles').waitFor();
    await layout(previewDetail, 'received-preview', 1280); await layout(previewDetail, 'received-preview', 360);
    await previewDetail.goto(`${PREVIEW}/documentos/recibidos/${id}`);
    await previewDetail.getByRole('button', {name: 'Descargar original'}).waitFor();
    await layout(previewDetail, 'detail-preview', 1280); await layout(previewDetail, 'detail-preview', 360);
    await previewDetail.reload(); await previewDetail.getByRole('button', {name: 'Descargar original'}).waitFor();
    assert.equal(await previewDetail.locator('h1').evaluate(el => el === document.activeElement), true);
    await previewDetail.keyboard.press('Tab');
    assert.equal(await previewDetail.getByRole('button', {name: 'Descargar original'}).evaluate(el => el === document.activeElement), true);
    const previewDownload = previewDetail.waitForEvent('download');
    await previewDetail.keyboard.press('Enter'); assert.deepEqual(fs.readFileSync(await (await previewDownload).path()), bytes);
    evidence.actions.push('Desarrollo y preview: rutas directas, recarga, dos anchos sin desbordamiento, teclado/foco y descarga real.');
    assert.deepEqual(evidence.errors, []);
    fs.writeFileSync(path.join(root, 'integration.json'), JSON.stringify(evidence, null, 2) + '\n');
    console.log(JSON.stringify({actions: evidence.actions.length, layouts: evidence.layouts.length, errors: evidence.errors.length}));
  } finally {await Promise.all(contexts.map(c => c.close())); await browser.close();}
})().catch(error => {console.error(error); process.exitCode = 1;});
