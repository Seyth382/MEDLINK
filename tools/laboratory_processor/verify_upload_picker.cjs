const {chromium}=require(process.argv[2] || 'playwright');
const path=require('node:path');
const root=path.resolve(__dirname,'../..');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({headless:true});const context=await browser.newContext({viewport:{width:1280,height:900}});const page=await context.newPage();
 const base='http://127.0.0.1:5176';
 const csrf=(await(await context.request.get(base+'/api/auth/csrf/')).json()).csrf_token;
 const response=await context.request.post(base+'/api/auth/login/',{headers:{'X-CSRFToken':csrf},data:{email:'revision-final@example.test',password:'Revisión ficticia 739 Árbol'}});
 assert.equal(response.status(),204,await response.text());
 await page.goto(base+'/documentos/nuevo');
 await page.getByLabel('Título (obligatorio)').fill('Ensayo de selector ficticio');await page.getByLabel('Categoría (obligatoria)').selectOption('examen');
 const chosen=page.waitForEvent('filechooser');await page.getByLabel('Archivo (obligatorio)').click();const chooser=await chosen;
 // El sistema operativo devuelve foco antes de entregar el cambio del archivo.
 await page.evaluate(()=>window.dispatchEvent(new Event('focus')));
 await chooser.setFiles(path.join(root,'docs/evaluation/laboratory/files/LAB-01.pdf'));
 await page.getByText('Archivo seleccionado: LAB-01.pdf',{exact:true}).waitFor();
 assert.equal(await page.getByLabel('Título (obligatorio)').inputValue(),'Ensayo de selector ficticio');
 await page.screenshot({path:path.join(root,'docs/evidence/FEAT-012/upload-file-selected.png'),fullPage:true});
 await page.getByRole('button',{name:'Guardar documento',exact:true}).click();
 await page.getByText(/Documento guardado\.|Este archivo ya está guardado/).waitFor();
 await page.getByRole('button',{name:'Descargar original',exact:true}).waitFor();
 await page.screenshot({path:path.join(root,'docs/evidence/FEAT-012/upload-picker-fixed.png'),fullPage:true});
 console.log('Selector + retorno de foco + selección + carga real correctos.');
 await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
