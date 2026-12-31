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
 for(const [width,height] of [[1440,900],[1280,720],[1024,768],[768,1024],[390,844]]){
  await page.setViewportSize({width,height});
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'3D page overflows '+width);
  const field=page.locator('#board [data-field="1"]');await field.tap();assert.ok(await page.locator('dialog[data-view=property]').isVisible());assert.match(await page.locator('#modal h2').innerText(),/Altstetten/);
  await page.locator('#modal [data-close]').click();await page.screenshot({path:'/tmp/quartier-v5-3d-'+width+'.png',fullPage:true});
 }
 await page.setViewportSize({width:1440,height:900});
 await page.locator('#buildBtn').click();
 await page.locator('[data-build-property="1"] [data-act=BUILD]').click();
 await page.waitForFunction(()=>document.querySelector('#scene3d').dataset.buildings==='1');
 assert.equal((await saved()).properties[1].buildings,1);
 await page.locator('#modal [data-close]').first().click();
 const before=await saved();await toggle.click();assert.equal(await toggle.getAttribute('aria-pressed'),'false');assert.equal(await scene.isVisible(),false);
 assert.deepEqual(await saved(),before);await page.reload();await page.locator('#continueBtn').click();await page.waitForFunction(()=>document.querySelector('#boardSurface').dataset.webgl==='ready');assert.equal(await toggle.getAttribute('aria-pressed'),'false');
 await toggle.click();await page.waitForFunction(()=>document.querySelector('#scene3d').dataset.buildings==='1'&&document.querySelector('#boardSurface').classList.contains('is-3d'));
 assert.deepEqual(await saved(),before);await page.screenshot({path:'/tmp/quartier-v5-3d-building.png',fullPage:true});assert.deepEqual(errors,[]);
 await context.close();
 // Devices without WebGL retain the complete original accessible board.
 const fallback=await browser.newContext({serviceWorkers:'block'});
 await fallback.addInitScript(s=>{localStorage.setItem('quartier.digital.v1',JSON.stringify(s));const original=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){return /^webgl/.test(type)?null:original.call(this,type,...args);};},fixture);
 const p=await fallback.newPage();await p.goto(base);await p.locator('#continueBtn').click();await p.waitForFunction(()=>document.querySelector('#boardSurface').dataset.webgl==='fallback');
 assert.equal(await p.locator('#scene3d').isVisible(),false);await p.locator('#board [data-field="1"]').click();assert.ok(await p.locator('dialog[data-view=property]').isVisible());
 await fallback.close();console.log('3D: all 12 GLBs, 3D models and pieces, five viewports, field taps, real building action, saved preference, unchanged ledger and no-WebGL fallback passed.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});
