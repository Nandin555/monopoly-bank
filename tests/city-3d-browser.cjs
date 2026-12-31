const assert=require('node:assert/strict'),playwright=require('playwright'),E=require('../city/engine.js');
(async()=>{
 const engine=process.env.BROWSER_ENGINE||'chromium',browser=await playwright[engine].launch({headless:true,...(engine==='chromium'?{args:['--no-sandbox'],...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})}:{} )});
 try{
 const fixture=E.newGame([{name:'Anna',token:'fox'},{name:'Ben',token:'boat'},{name:'Clara',token:'penguin'}],{economy:'zurich-v4',animations:false});
 fixture.properties[1].owner='p1';fixture.properties[2].owner='p1';
 const context=await browser.newContext({viewport:{width:1440,height:900},hasTouch:true,serviceWorkers:'block',reducedMotion:'reduce'});
 const page=await context.newPage(),errors=[],modelRequests=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(/\.glb(?:$|\?)/.test(r.url()))modelRequests.push(r.url());});
 await page.addInitScript(s=>{if(!localStorage.getItem('quartier.digital.v1'))localStorage.setItem('quartier.digital.v1',JSON.stringify(s));},fixture);
 const base='http://127.0.0.1:8765/city/';
 const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('quartier.digital.v1')));
 await page.goto(base);await page.locator('#continueBtn').click();
 await page.waitForFunction(()=>document.querySelector('#boardSurface').dataset.boardView==='3d',{},{timeout:30000});
 const scene=page.locator('#scene3d'),toggle=page.locator('#view3dBtn');
 assert.equal(await toggle.getAttribute('aria-pressed'),'true');
 assert.ok(await scene.locator('polygon').count()>=3);assert.equal(await page.locator('canvas').count(),0);
 assert.equal(await page.locator('#board .token-piece').count(),3);
 await page.waitForFunction(()=>document.querySelectorAll('#board .token-piece[data-model="3d"] .piece-model[data-view]').length===3);
 assert.equal(await page.locator('#players .token-model-portrait').count(),3);
 const model=page.locator('#board [data-token=p1] .piece-model'),front=await model.getAttribute('href'),frontView=await model.getAttribute('data-view');
 assert.match(front,/^data:image\/png;/);assert.ok(await model.isVisible());
 assert.equal(await page.locator('#board .board-art').evaluate(el=>getComputedStyle(el.querySelector('rect')).display!=='none'),true);
 assert.equal(await page.locator('#board .board-pieces').evaluate(el=>getComputedStyle(el).opacity),'1');
 assert.equal(await page.locator('#dicePair .cube-face').count(),12);

 assert.equal(await page.locator('#board [data-field]').count(),40);
 assert.deepEqual(await saved(),fixture); // switching graphics is not a transaction
 const camera=()=>page.locator('#boardSurface').getAttribute('data-camera-yaw');
 const initial=await camera();await page.locator('#cameraRight').click();await page.waitForFunction(v=>document.querySelector('#boardSurface').dataset.cameraYaw!==v,initial);
 await page.waitForFunction(v=>document.querySelector('#board [data-token=p1] .piece-model').dataset.view!==v,frontView);
 assert.notEqual(await model.getAttribute('href'),front,'camera turns a rendered mesh, not a flat sprite');
 // All four edges remain clickable even when the camera is rotated.
 for(const id of [1,11,21,31,39]){
  const field=page.locator('#board [data-field="'+id+'"]');await field.tap();assert.ok(await page.locator('dialog[data-view="property"]').isVisible());await page.locator('#modal [data-close]').click();
 }
 await page.locator('#cameraTilt').click();await page.waitForFunction(()=>Math.abs(Number(document.querySelector('#boardSurface').dataset.cameraTilt)-.65)<.001);
 await page.locator('#cameraFocus').click();await page.waitForFunction(()=>Number(document.querySelector('#boardSurface').dataset.cameraZoom)>1.7);
 await page.locator('#zoomIn').click();assert.ok(Number(await page.locator('#boardSurface').getAttribute('data-camera-zoom'))>1.8);
 await page.locator('#zoomReset').click();await page.waitForFunction(()=>document.querySelector('#boardSurface').dataset.cameraZoom==='1.000');assert.equal(await camera(),initial);
 const start=await page.locator('#boardSurface').boundingBox();await page.mouse.move(start.x+start.width*.51,start.y+start.height*.51);await page.mouse.down();await page.mouse.move(start.x+start.width*.63,start.y+start.height*.52,{steps:5});await page.mouse.up();
 assert.notEqual(await camera(),initial);assert.equal(await page.locator('#modal').isVisible(),false,'orbit drag must not open a field');await page.locator('#zoomReset').click();
 // Property cards must stay flat and never load an interactive 3D model.
 await page.locator('#board [data-field="39"]').tap();
 assert.match(await page.locator('#modal h2').innerText(),/Prime Tower/);
 assert.ok(await page.locator('#modal .property-art').isVisible());
 assert.equal(await page.locator('#modal canvas,#modal [data-preview-model],#modal .model-archive').count(),0);
 await page.screenshot({path:'/tmp/quartier-v8-property.png',fullPage:true});await page.locator('#modal [data-close]').click();
 assert.deepEqual(await saved(),fixture);
 await page.locator('[data-trade]').click();await page.locator('#trade-give-cash').fill('475');await page.locator('[data-trade-prop="give"][value="1"]').check();assert.match(await page.locator('#tradeSummaryGive').innerText(),/475 Spielgeld.*Altstetten/);assert.match(await page.locator('#tradeSummaryTake').innerText(),/Nichts ausgewählt/);await page.screenshot({path:'/tmp/quartier-v8-trade.png',fullPage:true});await page.locator('#modal [data-close]').first().click();
 assert.deepEqual(await saved(),fixture);

 for(const [width,height] of [[1440,900],[1280,720],[1024,768],[768,1024],[390,844]]){
  await page.setViewportSize({width,height});
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'3D page overflows '+width);
  if(width===390||width===768){const qa=page.locator('#quickAction');assert.ok(await qa.isVisible());assert.equal(await qa.innerText(),'Würfeln');assert.ok((await qa.boundingBox()).y+44<height,'quick action must appear in the initial viewport');}
  const field=page.locator('#board [data-field="1"]');await field.tap();assert.ok(await page.locator('dialog[data-view=property]').isVisible());assert.match(await page.locator('#modal h2').innerText(),/Altstetten/);
  await page.locator('#modal [data-close]').click();await page.screenshot({path:'/tmp/quartier-v8-3d-'+width+'.png',fullPage:true});
 }
 await page.setViewportSize({width:1440,height:900});
 await page.locator('#settingsBtn').click();await page.locator('#optAmbience').selectOption('evening');await page.locator('[data-options-save]').click();
 assert.equal(await page.locator('html').getAttribute('data-ambience'),'evening');await page.screenshot({path:'/tmp/quartier-v8-evening.png',fullPage:true});
 await page.locator('#settingsBtn').click();await page.locator('#optAmbience').selectOption('day');await page.locator('[data-options-save]').click();
 await page.locator('#buildBtn').click();
 await page.locator('[data-build-property="1"] [data-act=BUILD]').click();
 await page.waitForFunction(()=>document.querySelectorAll('#board [data-field="1"] .building-mark').length===1);
 assert.equal(await page.locator('#board [data-field="1"] .building-mark').evaluate(el=>getComputedStyle(el).opacity),'1');
 assert.equal((await saved()).properties[1].buildings,1);
 await page.locator('#modal [data-close]').first().click();
 const before=await saved();await toggle.click();assert.equal(await toggle.getAttribute('aria-pressed'),'false');assert.equal(await scene.isVisible(),false);
 assert.deepEqual(await saved(),before);await page.reload();await page.locator('#continueBtn').click();await page.waitForFunction(()=>document.querySelector('#boardSurface').dataset.boardView==='2d');assert.equal(await toggle.getAttribute('aria-pressed'),'false');
 await page.waitForFunction(()=>document.querySelectorAll('#board .token-piece[data-model="3d"]').length===3);
 await toggle.click();await page.waitForFunction(()=>document.querySelectorAll('#board [data-field="1"] .building-mark').length===1&&document.querySelector('#boardSurface').classList.contains('is-3d'));
 assert.deepEqual(await saved(),before);await page.screenshot({path:'/tmp/quartier-v8-3d-building.png',fullPage:true});assert.deepEqual(errors,[]);assert.deepEqual(modelRequests,[]);
 await context.close();
 // The spatial board remains fully functional with WebGL blocked.
 const fallback=await browser.newContext({serviceWorkers:'block'});
 await fallback.addInitScript(s=>{localStorage.setItem('quartier.digital.v1',JSON.stringify(s));const original=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){return /^webgl/.test(type)?null:original.call(this,type,...args);};},fixture);
 const p=await fallback.newPage();await p.goto(base);await p.locator('#continueBtn').click();await p.waitForFunction(()=>document.querySelector('#boardSurface').dataset.boardView==='3d');
 assert.equal(await p.locator('#scene3d').isVisible(),true);await p.locator('#board [data-field="1"]').click();assert.ok(await p.locator('dialog[data-view=property]').isVisible());
 await p.locator('#modal [data-close]').click();await p.setViewportSize({width:390,height:844});await p.locator('#quickAction').click();await p.waitForFunction(()=>JSON.parse(localStorage.getItem('quartier.digital.v1')).revision===1);
 await p.waitForFunction(()=>document.querySelectorAll('#board .token-piece[data-model="3d"]').length===3);
 await fallback.close();
 // Fresh isolated game and selection: fourteen real 3D portraits, including
 // all older token IDs, then six figures sharing the corner on a phone.
 const pickerContext=await browser.newContext({viewport:{width:820,height:1024},serviceWorkers:'block',hasTouch:true,reducedMotion:'reduce'});
 const picker=await pickerContext.newPage();await picker.goto(base);await picker.locator('#newBtn').click();await picker.locator('[data-choose-token="0"]').click();
 assert.equal(await picker.locator('.figure-picker .token-model-portrait').count(),14);
 await picker.screenshot({path:'/tmp/quartier-v8-figures.png',fullPage:true});
 await pickerContext.close();
 const crowded=E.newGame([{name:'Fuchs',token:'fox'},{name:'Löwe',token:'lion'},{name:'Pinguin',token:'penguin'},{name:'Adler',token:'eagle'},{name:'Hai',token:'shark'},{name:'Drache',token:'dragon'}],{economy:'zurich-v4',animations:false});
 const crowdContext=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block',hasTouch:true,reducedMotion:'reduce'});
 await crowdContext.addInitScript(s=>localStorage.setItem('quartier.digital.v1',JSON.stringify(s)),crowded);
 const crowd=await crowdContext.newPage();await crowd.goto(base);await crowd.locator('#continueBtn').click();
 await crowd.waitForFunction(()=>document.querySelectorAll('#board .token-piece[data-model="3d"] .piece-model[data-view]').length===6);
 assert.equal(await crowd.locator('#board .token-piece').evaluateAll(es=>new Set(es.map(e=>e.style.transform)).size),6);
 assert.ok(await crowd.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 await crowd.screenshot({path:'/tmp/quartier-v8-six-mobile.png',fullPage:true});
 await crowd.locator('#cameraFocus').click();
 await crowd.waitForFunction(()=>document.querySelector('#diceStage').classList.contains('dice-outside'));
 assert.ok(await crowd.evaluate(()=>{
  const d=document.querySelector('#diceStage').getBoundingClientRect();
  return Array.from(document.querySelectorAll('#board .piece-model')).every(e=>{
   const a=e.getBoundingClientRect();return a.right<=d.left||a.left>=d.right||a.bottom<=d.top||a.top>=d.bottom;
  });
 }),'dice must not cover the focused figures');
 await crowd.screenshot({path:'/tmp/quartier-v8-six-zoom.png',fullPage:true});
 await crowdContext.close();
 const plain=await browser.newContext({serviceWorkers:'block',reducedMotion:'reduce'});
 await plain.addInitScript(s=>{localStorage.setItem('quartier.digital.v1',JSON.stringify(s));HTMLCanvasElement.prototype.getContext=function(){return null;};},fixture);
 const plainPage=await plain.newPage();await plainPage.goto(base);await plainPage.locator('#continueBtn').click();
 assert.equal(await plainPage.locator('#board .token-piece[data-model="3d"]').count(),0);
 assert.equal(await plainPage.locator('#board .piece-flat:visible').count(),3);
 await plain.close();
 console.log('3D board, dice and original 3D miniatures, 2D buildings/cards, five viewports, camera, trade, six pieces, saved preferences, ledger and no-WebGL rendering passed.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});
