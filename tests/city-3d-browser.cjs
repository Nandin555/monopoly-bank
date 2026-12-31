const assert=require('node:assert/strict'),{chromium}=require('playwright'),E=require('../city/engine.js');
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{
 const fixture=E.newGame([{name:'Anna',token:'fox'},{name:'Ben',token:'boat'},{name:'Clara',token:'penguin'}],{economy:'zurich-v4',animations:false});
 fixture.properties[1].owner='p1';fixture.properties[2].owner='p1';
 const context=await browser.newContext({viewport:{width:1440,height:900},hasTouch:true,serviceWorkers:'block',reducedMotion:'reduce'});
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(s=>{if(!localStorage.getItem('quartier.digital.v1'))localStorage.setItem('quartier.digital.v1',JSON.stringify(s));},fixture);
 const base='http://127.0.0.1:8765/city/';
 const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('quartier.digital.v1')));
 await page.goto(base);await page.locator('#continueBtn').click();
 await page.waitForFunction(()=>document.querySelector('#boardSurface').dataset.webgl==='ready',{},{timeout:30000});
 const scene=page.locator('#scene3d'),toggle=page.locator('#view3dBtn');
 await page.waitForFunction(()=>document.querySelector('#scene3d').dataset.pieces==='3');
 assert.equal(await toggle.getAttribute('aria-pressed'),'true');assert.equal(await scene.getAttribute('data-models'),'12');
 assert.ok(Number(await scene.getAttribute('data-triangles'))>20000);
 assert.equal(await page.locator('#board [data-field]').count(),40);
 assert.deepEqual(await saved(),fixture); // switching graphics is not a transaction
 const camera=()=>page.locator('#boardSurface').getAttribute('data-camera-yaw');
 const initial=await camera();await page.locator('#cameraRight').click();await page.waitForFunction(v=>document.querySelector('#boardSurface').dataset.cameraYaw!==v,initial);
 // All four edges remain clickable even when the camera is rotated.
 for(const id of [1,11,21,31,39]){
  const field=page.locator('#board [data-field="'+id+'"]');await field.tap();assert.ok(await page.locator('dialog[data-view="property"]').isVisible());await page.locator('#modal [data-close]').click();
 }
 await page.locator('#cameraTilt').click();await page.waitForFunction(()=>Math.abs(Number(document.querySelector('#boardSurface').dataset.cameraTilt)-.25)<.001);
 await page.locator('#cameraFocus').click();await page.waitForFunction(()=>Number(document.querySelector('#boardSurface').dataset.cameraZoom)>1.7);
 await page.locator('#zoomIn').click();assert.ok(Number(await page.locator('#boardSurface').getAttribute('data-camera-zoom'))>1.8);
 await page.locator('#zoomReset').click();await page.waitForFunction(()=>document.querySelector('#boardSurface').dataset.cameraZoom==='1.000');assert.equal(await camera(),initial);
 const start=await page.locator('#boardSurface').boundingBox();await page.mouse.move(start.x+start.width*.51,start.y+start.height*.51);await page.mouse.down();await page.mouse.move(start.x+start.width*.63,start.y+start.height*.52,{steps:5});await page.mouse.up();
 assert.notEqual(await camera(),initial);assert.equal(await page.locator('#modal').isVisible(),false,'orbit drag must not open a field');await page.locator('#zoomReset').click();
 // Landmark preview is a rendered GLB, not a static image. Turning it never mutates the game.
 await page.locator('#board [data-field="39"]').tap();await page.locator('[data-preview-model="39"]').click();
 await page.waitForFunction(()=>document.querySelector('#landmarkPreview canvas')?.dataset.model==='prime-tower');
 let yaw=await page.locator('#landmarkPreview canvas').getAttribute('data-yaw');await page.getByRole('button',{name:'Rechts drehen',exact:true}).click();assert.notEqual(await page.locator('#landmarkPreview canvas').getAttribute('data-yaw'),yaw);
 await page.screenshot({path:'/tmp/quartier-v6-model-preview.png',fullPage:true});await page.locator('#modal [data-close]').click();
 assert.deepEqual(await saved(),fixture);
 await page.locator('[data-trade]').click();await page.locator('#trade-give-cash').fill('475');await page.locator('[data-trade-prop="give"][value="1"]').check();assert.match(await page.locator('#tradeSummaryGive').innerText(),/475 Spielgeld.*Altstetten/);assert.match(await page.locator('#tradeSummaryTake').innerText(),/Nichts ausgewählt/);await page.screenshot({path:'/tmp/quartier-v6-trade.png',fullPage:true});await page.locator('#modal [data-close]').first().click();
 assert.deepEqual(await saved(),fixture);

 for(const [width,height] of [[1440,900],[1280,720],[1024,768],[768,1024],[390,844]]){
  await page.setViewportSize({width,height});
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'3D page overflows '+width);
  if(width===390||width===768){const qa=page.locator('#quickAction');assert.ok(await qa.isVisible());assert.equal(await qa.innerText(),'Würfeln');assert.ok((await qa.boundingBox()).y+44<height,'quick action must appear in the initial viewport');}
  const field=page.locator('#board [data-field="1"]');await field.tap();assert.ok(await page.locator('dialog[data-view=property]').isVisible());assert.match(await page.locator('#modal h2').innerText(),/Altstetten/);
  await page.locator('#modal [data-close]').click();await page.screenshot({path:'/tmp/quartier-v6-3d-'+width+'.png',fullPage:true});
 }
 await page.setViewportSize({width:1440,height:900});
 await page.locator('#settingsBtn').click();await page.locator('#optQuality').selectOption('low');await page.locator('#optAmbience').selectOption('evening');await page.locator('[data-options-save]').click();
 assert.equal(await page.locator('html').getAttribute('data-ambience'),'evening');await page.screenshot({path:'/tmp/quartier-v6-evening.png',fullPage:true});
 await page.locator('#settingsBtn').click();await page.locator('#optQuality').selectOption('auto');await page.locator('#optAmbience').selectOption('day');await page.locator('[data-options-save]').click();
 await page.locator('#buildBtn').click();
 await page.locator('[data-build-property="1"] [data-act=BUILD]').click();
 await page.waitForFunction(()=>document.querySelector('#scene3d').dataset.buildings==='1');
 assert.equal((await saved()).properties[1].buildings,1);
 await page.locator('#modal [data-close]').first().click();
 const before=await saved();await toggle.click();assert.equal(await toggle.getAttribute('aria-pressed'),'false');assert.equal(await scene.isVisible(),false);
 assert.deepEqual(await saved(),before);await page.reload();await page.locator('#continueBtn').click();await page.waitForFunction(()=>document.querySelector('#boardSurface').dataset.webgl==='ready');assert.equal(await toggle.getAttribute('aria-pressed'),'false');
 await toggle.click();await page.waitForFunction(()=>document.querySelector('#scene3d').dataset.buildings==='1'&&document.querySelector('#boardSurface').classList.contains('is-3d'));
 assert.deepEqual(await saved(),before);await page.screenshot({path:'/tmp/quartier-v6-3d-building.png',fullPage:true});assert.deepEqual(errors,[]);
 await context.close();
 // Devices without WebGL retain the complete original accessible board.
 const fallback=await browser.newContext({serviceWorkers:'block'});
 await fallback.addInitScript(s=>{localStorage.setItem('quartier.digital.v1',JSON.stringify(s));const original=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){return /^webgl/.test(type)?null:original.call(this,type,...args);};},fixture);
 const p=await fallback.newPage();await p.goto(base);await p.locator('#continueBtn').click();await p.waitForFunction(()=>document.querySelector('#boardSurface').dataset.webgl==='fallback');
 assert.equal(await p.locator('#scene3d').isVisible(),false);await p.locator('#board [data-field="1"]').click();assert.ok(await p.locator('dialog[data-view=property]').isVisible());
 await p.locator('#modal [data-close]').click();await p.setViewportSize({width:390,height:844});await p.locator('#quickAction').click();await p.waitForFunction(()=>JSON.parse(localStorage.getItem('quartier.digital.v1')).revision===1);
 await fallback.close();console.log('3D: GLBs, five viewports, rotated field picking, camera pan/orbit/zoom/tilt, live model preview, trade summary, day/evening and quality, building, saved preferences, unchanged ledger and no-WebGL fallback passed.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});
