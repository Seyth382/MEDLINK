// Revisión visual de solo lectura con documentos y cuenta ficticios.
const {chromium}=require(process.argv[2] || 'playwright');
const fs=require('node:fs');const path=require('node:path');const assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../..');const output=path.join(root,'docs/evidence/FEAT-012');
const cases=JSON.parse(fs.readFileSync(path.join(output,'final/integration.json'))).cases;
const doc=label=>cases.find(item=>item.id===label).document_id;
(async()=>{
 const browser=await chromium.launch({headless:true});const context=await browser.newContext({viewport:{width:1280,height:900}});const page=await context.newPage();
 const base='http://127.0.0.1:5176';const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const csrf=(await(await context.request.get(base+'/api/auth/csrf/')).json()).csrf_token;
 const login=await context.request.post(base+'/api/auth/login/',{headers:{'X-CSRFToken':csrf},data:{email:'revision-final@example.test',password:'Revisión ficticia 739 Árbol'}});assert.equal(login.status(),204,await login.text());
 const report={browser:browser.version(),states:[],errors};
 for(const width of [1280,360]){
  await page.setViewportSize({width,height:900});
  await page.goto(`${base}/documentos/${doc('LAB-01')}/revision`);await page.getByLabel('Resultado · fila 1',{exact:true}).waitFor();
  assert.equal(await page.locator('.processing-provenance[open]').count(),0);
  await page.locator('.processing-provenance summary').first().focus();await page.keyboard.press('Enter');
  assert.equal(await page.locator('.processing-provenance[open]').count(),1);
  await page.locator('.processing-provenance summary').first().press('Enter');
  const size=await page.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth,height:document.documentElement.scrollHeight}));assert.ok(size.scroll<=width);
  await page.getByText('TU ESPACIO PERSONAL',{exact:true}).click();
  await page.screenshot({path:path.join(output,`polish-review-${width}.png`),fullPage:true});
  if(width===360)await page.locator('.processing-row').first().screenshot({path:path.join(output,'polish-row-360.png')});
  report.states.push({state:'review',...size});
  await page.goto(`${base}/documentos/${doc('LAB-02')}/revision`);await page.getByRole('heading',{name:'Datos de laboratorio confirmados'}).waitFor();
  assert.equal(await page.getByRole('button',{name:'Confirmar datos',exact:true}).count(),0);assert.equal(await page.getByRole('textbox',{name:'Resultado · fila 1',exact:true}).count(),0);
  assert.equal(await page.getByText('Datos extraídos pendientes de revisión.',{exact:true}).count(),0);
  const confirmedSize=await page.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth,height:document.documentElement.scrollHeight}));assert.ok(confirmedSize.scroll<=width);
  await page.screenshot({path:path.join(output,`polish-confirmed-${width}.png`),fullPage:true});report.states.push({state:'confirmed',...confirmedSize});
 }
 await page.goto(`${base}/documentos/${doc('LAB-11')}/revision`);await page.getByText('El contenido está fuera del alcance de laboratorio.',{exact:true}).waitFor();
 await page.screenshot({path:path.join(output,'polish-negative-360.png'),fullPage:true});
 assert.equal(errors.length,0);fs.writeFileSync(path.join(output,'polish-browser.json'),JSON.stringify(report,null,2)+'\n');await browser.close();console.log(JSON.stringify(report));
})().catch(e=>{console.error(e);process.exit(1)});
