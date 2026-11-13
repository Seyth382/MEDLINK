// Chromium temporal preexistente; no es una dependencia del producto.
const { chromium } = require(process.argv[2] || 'playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const root = path.resolve(__dirname, '../../docs/evidence/FEAT-018');
const seed = JSON.parse(fs.readFileSync(path.join(root,'seed.json')));
const DEV='http://127.0.0.1:5182', PREVIEW='http://127.0.0.1:4182';
const evidence = {browser:'',actions:[],layouts:[],errors:[]};
async function request(ctx,base,route,body,status=200,csrf=true) {
 const token=body&&csrf?(await (await ctx.request.get(base+'/api/auth/csrf/')).json()).csrf_token:'';
 const res=body?await ctx.request.post(base+route,{data:body,headers:{'X-CSRFToken':token}}):await ctx.request.get(base+route);
 assert.equal(res.status(),status,`${route}: ${await res.text()}`);
 assert.equal(res.headers()['cache-control'],'no-store');
 return status===204?null:res.json();
}
async function login(ctx,tag,base=DEV) {return request(ctx,base,'/api/auth/login/',{email:`feat018-${tag}@example.test`,password:'Ensayo ficticio informes 018'},204);}
async function layout(page,name,width) {
 await page.setViewportSize({width,height:900});await page.screenshot({path:path.join(root,`${name}-${width}.png`),fullPage:true});
 const metrics=await page.evaluate(()=>({viewport:innerWidth,scroll:document.documentElement.scrollWidth,focus:document.activeElement?.tagName}));
 assert.ok(metrics.scroll<=metrics.viewport,JSON.stringify(metrics));evidence.layouts.push({name,width,...metrics});
}
async function layouts(page,name) {await layout(page,name,1280);await layout(page,name,360);}
(async()=>{
 const browser=await chromium.launch({headless:true});evidence.browser=browser.version();
 try {
  const owner=await browser.newContext(),author=await browser.newContext(),third=await browser.newContext();
  for (const ctx of [owner,author,third]) ctx.on('page',p=>p.on('pageerror',e=>evidence.errors.push(e.message)));
  await login(owner,'titular');await login(author,'autor');await login(third,'tercera');
  const page=await owner.newPage(), ownPage=await author.newPage();
  if (process.argv.includes('--navigation')) {
   const own=await request(author,DEV,'/api/reports/own/');
   const prior=own.results.find(r=>r.state==='accepted');assert.ok(prior);
   for (const [base,tag] of [[DEV,'dev'],[PREVIEW,'preview']]) {
    for (const action of ['save','submit','correction']) {
     console.log('Verificando navegación',tag,action);
     const before=(await request(author,base,'/api/reports/own/')).count;
     await ownPage.goto(`${base}/informes/propios`);await ownPage.getByRole('heading',{name:'Mis informes',exact:true}).waitFor();
     const target=action==='correction'?`/informes/nuevo?correccion=${prior.id}`:`/informes/nuevo?acceso=${own.results[0].access_id}`;
     await ownPage.goto(base+target);await ownPage.getByLabel('Título',{exact:true}).fill(`Navegación ficticia ${tag} ${action}`);
     try {await ownPage.getByLabel('Contenido',{exact:true}).fill('Texto ficticio para verificar navegación y recarga.');}
     catch (error) {await ownPage.screenshot({path:'/private/tmp/feat018-navigation-error.png',fullPage:true});console.error('Ruta observada',ownPage.url());throw error;}
     if (action==='save') await ownPage.getByRole('button',{name:'Guardar borrador',exact:true}).click();
     else {await ownPage.getByRole('button',{name:'Revisar envío',exact:true}).click();await ownPage.getByRole('button',{name:'Confirmar envío',exact:true}).click();}
     await ownPage.waitForURL(/\/informes\/propios\/[0-9a-f-]+$/);
     const id=new URL(ownPage.url()).pathname.split('/').at(-1),stored=await request(author,base,`/api/reports/own/${id}/`);
     assert.equal(stored.state,action==='save'?'draft':'pending');
     if (action==='correction') assert.equal(stored.correction_of_id,prior.id);
     await ownPage.reload();await ownPage.getByRole('heading',{name:'Mi informe',exact:true}).waitFor();
     assert.equal(new URL(ownPage.url()).pathname,`/informes/propios/${id}`);
     if (action==='save') assert.equal(await ownPage.getByLabel('Contenido').inputValue(),stored.content);
     else await ownPage.getByText('Pendiente',{exact:true}).waitFor();
     await ownPage.getByRole('link',{name:'Volver al listado',exact:true}).click();await ownPage.getByRole('heading',{name:'Mis informes',exact:true}).waitFor();
     await ownPage.goBack();await ownPage.getByRole('heading',{name:'Mi informe',exact:true}).waitFor();
     assert.equal(new URL(ownPage.url()).pathname,`/informes/propios/${id}`);
     await ownPage.goForward();await ownPage.getByRole('heading',{name:'Mis informes',exact:true}).waitFor();
     assert.equal((await request(author,base,'/api/reports/own/')).count,before+1);
     evidence.actions.push(`${tag}: ${action} conserva UUID, contenido/estado al recargar y volver; exactamente una creación.`);
    }
   }
   // Cancelar la selección retira su confirmación sin emitir aporte.
   await page.goto(`${DEV}/documentos/${seed.document}/compartir`);
   await page.getByLabel('Usuario o nombre').fill('autor');await page.getByRole('button',{name:'Buscar destinatario',exact:true}).click();await page.getByRole('button',{name:'Seleccionar @autor',exact:true}).click();
   await page.getByRole('button',{name:'Revisar habilitación de aporte',exact:true}).click();
   await page.getByRole('button',{name:'Confirmar habilitación de aporte',exact:true}).waitFor();
   await page.getByRole('button',{name:'Cancelar selección',exact:true}).click();
   assert.equal(await page.getByRole('button',{name:'Confirmar habilitación de aporte',exact:true}).count(),0);
   evidence.actions.push('Cancelar selección cierra confirmación de aporte sin excepción ni POST.');
   assert.deepEqual(evidence.errors,[]);
   fs.writeFileSync(path.join(root,'navigation-review.json'),JSON.stringify(evidence,null,2)+'\n');return;
  }
  if (process.argv.includes('--snapshots')) {
   const own=await request(author,DEV,'/api/reports/own/');
   const draft=own.results.find(r=>r.title==='Borrador ficticio conservado')??own.results.find(r=>r.state==='draft'),accepted=own.results.find(r=>r.state==='accepted');
   assert.ok(draft&&accepted);
   for (const [base,tag] of [[DEV,'dev'],[PREVIEW,'preview']]) {
    await ownPage.goto(`${base}/informes/propios/${draft.id}`);await ownPage.getByLabel('Contenido').waitFor();await ownPage.keyboard.press('Tab');
    await layouts(ownPage,`editor-final-${tag}`);
    await page.goto(`${base}/informes/recibidos/${accepted.id}`);await page.getByText('Aceptado',{exact:true}).waitFor();await layouts(page,`accepted-final-${tag}`);
    await page.getByRole('link',{name:'Mi historial',exact:true}).click();await page.getByRole('link',{name:'Ver informe',exact:true}).first().waitFor();await layouts(page,`history-final-${tag}`);
   }
   assert.deepEqual(evidence.errors,[]);
   fs.writeFileSync(path.join(root,'presentation-final.json'),JSON.stringify(evidence,null,2)+'\n');return;
  }
  if (process.argv.includes('--persistence')) {
   const own=await request(author,DEV,'/api/reports/own/');
   assert.ok(own.count>=4);
   const accepted=own.results.find(r=>r.state==='accepted');assert.ok(accepted);
   await ownPage.goto(`${DEV}/informes/propios/${accepted.id}`);await ownPage.getByText('Aceptado',{exact:true}).waitFor();
   await ownPage.getByRole('link',{name:'Volver al listado'}).click();await ownPage.getByRole('heading',{name:'Mis informes',exact:true}).waitFor();
   await ownPage.goBack();await ownPage.getByText('Aceptado',{exact:true}).waitFor();await ownPage.goForward();await ownPage.getByRole('heading',{name:'Mis informes',exact:true}).waitFor();
   const history=await request(owner,DEV,'/api/history/');assert.equal(history.results.filter(r=>r.entry_type==='report').length,2);
   evidence.actions.push('Nuevo ingreso después de recrear: informes, historial, detalle, Atrás/Adelante persistentes.');
   fs.writeFileSync(path.join(root,'persistence-browser.json'),JSON.stringify(evidence,null,2)+'\n');return;
  }
  const doc=seed.document;
  await page.goto(`${DEV}/documentos/${doc}/compartir`);
  await page.getByLabel('Usuario o nombre').fill('autor');await page.getByRole('button',{name:'Buscar destinatario',exact:true}).click();
  await page.getByRole('button',{name:'Seleccionar @autor',exact:true}).click();await page.getByRole('button',{name:'Conceder acceso',exact:true}).click();
  await page.getByText('Acceso vigente comprobado.',{exact:true}).waitFor();
  let selection=await request(owner,DEV,`/api/sharing/documents/${doc}/selection/`,{username:'autor'});
  assert.equal(selection.access.contribution_enabled,false);const accessId=selection.access.id;
  await request(author,DEV,'/api/reports/own/',{access_id:accessId,version:0,operation_id:crypto.randomUUID(),correction_of:null,action:'submit',title:'Bloqueado ficticio',content:'Texto ficticio',report_date:null},404);
  await page.getByRole('button',{name:'Seleccionar para habilitar aporte a @autor',exact:true}).click();
  await page.getByRole('button',{name:'Revisar habilitación de aporte',exact:true}).click();
  assert.equal(await page.locator('.sharing-confirm').last().evaluate(el=>el===document.activeElement),true);
  await layouts(page,'contribution-dev');
  await page.getByRole('button',{name:'Confirmar habilitación de aporte',exact:true}).click();await page.getByText('Aporte habilitado comprobado.',{exact:true}).waitFor();
  await ownPage.goto(`${DEV}/documentos/recibidos/${accessId}`);await ownPage.getByRole('link',{name:'Redactar informe sobre este documento'}).click();
  await ownPage.getByLabel('Título',{exact:true}).fill('Informe ficticio aportado');
  await ownPage.getByLabel('Contenido',{exact:true}).fill('Texto exclusivamente ficticio.\n\nSegundo párrafo <b>sin ejecutar HTML</b>.');
  await ownPage.getByLabel('Fecha del informe (opcional)',{exact:true}).fill('2026-01-02');
  await layouts(ownPage,'editor-dev');await ownPage.getByRole('button',{name:'Guardar borrador',exact:true}).click();await ownPage.getByText('Borrador guardado.',{exact:true}).waitFor();
  assert.equal((await request(owner,DEV,'/api/reports/received/')).count,0);
  let own=await request(author,DEV,'/api/reports/own/');const draft=own.results[0];
  await request(third,DEV,`/api/reports/own/${draft.id}/`,undefined,404);await request(owner,DEV,`/api/reports/received/${draft.id}/`,undefined,404);
  await ownPage.goto(`${DEV}/informes/propios/${draft.id}`);assert.equal(await ownPage.getByLabel('Contenido').inputValue(),'Texto exclusivamente ficticio.\n\nSegundo párrafo <b>sin ejecutar HTML</b>.');
  await ownPage.getByRole('button',{name:'Revisar envío',exact:true}).click();await layouts(ownPage,'submit-dev');await ownPage.getByRole('button',{name:'Confirmar envío',exact:true}).click();await ownPage.getByText('Informe enviado. Pendiente de decisión del titular.',{exact:true}).waitFor();
  assert.equal((await request(owner,DEV,'/api/history/')).count,1);
  evidence.actions.push('Consulta separada de aporte, habilitación con selección/foco, borrador privado persistido y envío explícito fuera del historial.');
  // Otra pestaña conserva la versión revisada mientras el autor retira.
  const pending=await request(author,DEV,`/api/reports/own/${draft.id}/`);
  await page.goto(`${DEV}/informes/recibidos/${draft.id}`);await page.getByRole('button',{name:'Aceptar informe',exact:true}).waitFor();
  await request(author,DEV,`/api/reports/own/${draft.id}/withdraw/`,{version:pending.version,operation_id:crypto.randomUUID()});
  await page.getByRole('button',{name:'Aceptar informe',exact:true}).click();await page.getByRole('button',{name:'Confirmar aceptación',exact:true}).click();
  await page.getByRole('button',{name:'Recuperar estado guardado',exact:true}).waitFor();await layouts(page,'conflict-dev');await page.getByRole('button',{name:'Recuperar estado guardado',exact:true}).click();await page.getByText('Retirado',{exact:true}).waitFor();
  evidence.actions.push('Conflicto HTTP 409 real: retirada en otra pestaña impide aceptación y recuperación muestra resultado actual.');
  // Corrección nueva con aceptación independiente.
  await ownPage.goto(`${DEV}/informes/propios/${draft.id}`);await ownPage.getByRole('link',{name:'Preparar corrección vinculada',exact:true}).click();
  await ownPage.getByLabel('Título',{exact:true}).fill('Corrección ficticia aceptada');await ownPage.getByRole('button',{name:'Revisar envío',exact:true}).click();await ownPage.getByRole('button',{name:'Confirmar envío',exact:true}).click();await ownPage.getByText('Informe enviado. Pendiente de decisión del titular.',{exact:true}).waitFor();
  own=await request(author,DEV,'/api/reports/own/');const correction=own.results.find(r=>r.state==='pending');
  assert.equal(correction.correction_of_id,draft.id);
  // Revocar conserva borrador, envío y decisiones; descarga queda inaccesible.
  selection=await request(owner,DEV,`/api/sharing/documents/${doc}/selection/`,{username:'autor'});
  await request(owner,DEV,`/api/sharing/accesses/${accessId}/revoke/`,{version:selection.version,operation_id:crypto.randomUUID()});
  await page.goto(`${DEV}/informes/recibidos/${correction.id}`);await page.getByRole('button',{name:'Aceptar informe',exact:true}).click();await page.getByRole('button',{name:'Confirmar aceptación',exact:true}).click();await page.getByText('Informe aceptado e incorporado al historial.',{exact:true}).waitFor();
  await layouts(page,'accepted-dev');await request(author,DEV,`/api/sharing/received/${accessId}/`,undefined,404);
  await page.getByRole('link',{name:'Mi historial',exact:true}).click();await page.getByRole('link',{name:'Ver informe',exact:true}).waitFor();await layouts(page,'history-dev');
  const history=await request(owner,DEV,'/api/history/');assert.deepEqual(history.results.map(r=>r.entry_type),['report','laboratory']);
  await page.getByRole('link',{name:'Ver informe',exact:true}).click();await page.getByText('Aceptado',{exact:true}).waitFor();
  await ownPage.goto(`${DEV}/informes/propios/${correction.id}`);await ownPage.getByText('Aceptado',{exact:true}).waitFor();assert.equal(await ownPage.getByRole('textbox').count(),0);
  evidence.actions.push('Corrección vinculada sin sobrescribir el retirado; aceptación tras revocar y consulta propia/historial mixto sin acceso al original ajeno.');
  // Restaurar consulta requiere habilitación nueva; preview usa el mismo API aislado.
  selection=await request(owner,DEV,`/api/sharing/documents/${doc}/selection/`,{username:'autor'});
  const grant=await request(owner,DEV,`/api/sharing/documents/${doc}/grant/`,{owner_username:'titular',recipient_username:'autor',version:selection.version,operation_id:crypto.randomUUID()});assert.equal(grant.access.contribution_enabled,false);
  await request(owner,DEV,`/api/sharing/accesses/${accessId}/contribution/grant/`,{owner_username:'titular',recipient_username:'autor',version:grant.access.version,operation_id:crypto.randomUUID()});
  const previewOwner=await browser.newContext(),previewAuthor=await browser.newContext();
  for (const ctx of [previewOwner,previewAuthor]) ctx.on('page',p=>p.on('pageerror',e=>evidence.errors.push(e.message)));
  await login(previewOwner,'titular',PREVIEW);await login(previewAuthor,'autor',PREVIEW);
  const pp=await previewAuthor.newPage();await pp.goto(`${PREVIEW}/informes/nuevo?correccion=${correction.id}`);await pp.getByLabel('Título').fill('Segunda corrección ficticia');
  await pp.getByRole('button',{name:'Guardar borrador',exact:true}).click();await pp.getByText('Borrador guardado.',{exact:true}).waitFor();await layouts(pp,'editor-preview');
  await pp.getByRole('button',{name:'Revisar envío',exact:true}).click();await pp.getByRole('button',{name:'Confirmar envío',exact:true}).click();await pp.getByText('Informe enviado. Pendiente de decisión del titular.',{exact:true}).waitFor();
  const next=(await request(previewAuthor,PREVIEW,'/api/reports/own/')).results.find(r=>r.state==='pending');
  const op=await previewOwner.newPage();await op.goto(`${PREVIEW}/informes/recibidos/${next.id}`);await op.getByRole('button',{name:'Aceptar informe',exact:true}).click();await op.getByRole('button',{name:'Confirmar aceptación',exact:true}).click();await op.getByText('Informe aceptado e incorporado al historial.',{exact:true}).waitFor();await layouts(op,'accepted-preview');
  await op.getByRole('link',{name:'Mi historial',exact:true}).click();await op.getByRole('link',{name:'Ver informe',exact:true}).first().waitFor();await layouts(op,'history-preview');
  assert.equal((await request(previewOwner,PREVIEW,'/api/history/')).count,3);
  // Guardado privado para comprobar persistencia separada de envío/aceptación.
  await request(author,DEV,'/api/reports/own/',{access_id:accessId,version:0,operation_id:crypto.randomUUID(),correction_of:null,action:'save',title:'Borrador ficticio conservado',content:'Preparación privada ficticia.',report_date:null});
  await request(owner,DEV,'/api/reports/own/',{},403,false);
  assert.equal((await request(third,DEV,'/api/reports/received/')).count,0);
  assert.equal((await request(third,DEV,'/api/history/')).count,0);
  await pp.goto(`${PREVIEW}/informes/propios/${next.id}`);await pp.getByText('Aceptado',{exact:true}).waitFor();await pp.reload();await pp.getByText('Aceptado',{exact:true}).waitFor();await pp.keyboard.press('Tab');
  const privateStores=await pp.evaluate(()=>({local:localStorage.length,session:sessionStorage.length}));assert.deepEqual(privateStores,{local:0,session:0});
  evidence.actions.push('Preview: guardado/envío/aceptación, dos correcciones aceptadas independientes, recarga, teclado, CSRF real denegado y almacenamiento web vacío.');
  assert.deepEqual(evidence.errors,[]);
  fs.writeFileSync(path.join(root,'integration.json'),JSON.stringify(evidence,null,2)+'\n');
 } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
