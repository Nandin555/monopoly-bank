const assert=require('node:assert/strict');
const {chromium,webkit}=require('playwright');
(async()=>{
 const name=process.env.BROWSER_ENGINE||'chromium',type=name==='webkit'?webkit:chromium;
 const browser=await type.launch({headless:true,...(name==='chromium'&&process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{}),...(name==='chromium'?{args:['--no-sandbox']}: {})});
 try{
 const context=await browser.newContext({viewport:{width:1440,height:900},hasTouch:true});
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{window.testDice=[];const original=Crypto.prototype.getRandomValues;Crypto.prototype.getRandomValues=function(a){if(window.testDice.length){a[0]=window.testDice.shift();return a;}return original.call(this,a);};});
 const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('quartier.digital.v1')));
 const buttons=action=>page.locator('#actions [data-act="'+action+'"]');
 const idle=()=>page.waitForFunction(()=>!document.getElementById('game').hasAttribute('aria-busy'));
 const screenshot=label=>page.screenshot({path:'/tmp/quartier-v2-'+name+'-'+label+'.png',fullPage:true,animations:'disabled'});
 await page.goto('http://127.0.0.1:8765/city/');
 await page.locator('#newBtn').waitFor();await screenshot('welcome');
 await page.locator('#newBtn').click();
 await page.locator('[data-choose-token="0"]').click();await page.locator('[data-token-pick="bird"]').click();
 for(let i=0;i<3;i++)await page.locator('[data-setup-count="1"]').click();
 assert.equal(await page.locator('[data-setup-token="0"]').inputValue(),'bird');
 await screenshot('setup');await page.locator('[data-start]').click();
 assert.equal(await page.locator('#board [data-field]').count(),40);
 assert.equal(await page.locator('#board [data-token]').count(),6);
 const positions=await page.locator('#board [data-token]').evaluateAll(nodes=>nodes.map(n=>n.style.transform));
 assert.equal(new Set(positions).size,6);
 await page.evaluate(()=>{window.originalBoard=document.querySelector('#board .board-art');window.originalCube=document.querySelector('#dicePair .cube');});
 // Verify visible face orientation with the actual computed CSS transform, not just the labels.
 const mismatches=await page.evaluate(()=>{
  const pair=document.getElementById('dicePair'),incorrect=[];
  for(let a=1;a<=6;a++)for(let b=1;b<=6;b++){
   CityDice.settle(pair,[a,b]);
   for(const [i,expected] of [a,b].entries()){
    const wrap=pair.querySelector('[data-die="'+i+'"]'),cube=wrap.querySelector('.cube');
    const matrix=new DOMMatrix(getComputedStyle(cube).transform);
    const faces=Array.from(cube.querySelectorAll('.cube-face')).map(face=>({n:Number(face.dataset.face),z:matrix.multiply(new DOMMatrix(getComputedStyle(face).transform)).m33})).sort((a,b)=>b.z-a.z);
    if(faces[0].n!==expected||faces[0].z<.99||Number(wrap.dataset.value)!==expected)incorrect.push([a,b,i,faces[0]]);
   }
  }
  CityDice.settle(pair,[1,1]);return incorrect;
 });assert.deepEqual(mismatches,[]);
 await page.evaluate(()=>window.testDice=[0,0]);await buttons('ROLL').click();
 assert.equal((await saved()).phase,'buy');
 assert.equal(await buttons('BUY').count(),0,'must not reveal buy before moving');
 assert.equal(await page.locator('#game').getAttribute('aria-busy'),'true');
 await buttons('BUY').waitFor();await idle();
 assert.equal((await saved()).players[0].pos,2);
 assert.equal(await page.locator('#board [data-token=p1]').getAttribute('data-position'),'2');
 assert.equal(await page.locator('#dicePair [data-die="0"]').getAttribute('data-value'),'1');
 assert.equal(await page.locator('#dicePair [data-die="1"]').getAttribute('data-value'),'1');
 assert.equal(await page.evaluate(()=>window.originalBoard===document.querySelector('#board .board-art')&&window.originalCube===document.querySelector('#dicePair .cube')),true);
 await screenshot('purchase');await buttons('BUY').click();await idle();
 assert.equal((await saved()).players[0].balance,1440);
 await page.locator('#portfolio [data-property="2"]').click();await screenshot('property');await page.locator('#modal [data-close]').first().click();
 await page.locator('[data-inspect=p2]').click();assert.match(await page.locator('#portfolio h3').innerText(),/Spieler 2/);assert.equal((await saved()).turn,0);
 await page.locator('#settingsBtn').click();await page.locator('#optTheme').selectOption('light');await page.locator('#optSpeed').selectOption('off');await page.locator('[data-options-save]').click();
 assert.equal(await page.locator('html').getAttribute('data-theme'),'light');
 await page.locator('[data-transfer]').click();await page.locator('#transferTo').selectOption('p2');await page.locator('#transferAmount').fill('475');await page.locator('[data-transfer-confirm]').click();await idle();
 assert.equal((await saved()).players[0].balance,965);assert.equal((await saved()).players[1].balance,1975);
 assert.match(await page.locator('[data-balance=p1]').innerText(),/965/);
 await screenshot('light');
 for(const [width,height] of [[375,667],[390,844],[430,932],[844,390],[768,1024],[1024,768],[1366,1024],[1440,900]]){
  await page.setViewportSize({width,height});
  const overflow=await page.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth,items:Array.from(document.querySelectorAll('body *')).filter(el=>!el.closest('#players,#boardViewport,dialog')&&el.getBoundingClientRect().right>innerWidth+1).slice(0,12).map(el=>[el.tagName,el.id,typeof el.className==='string'?el.className:'svg',Math.round(el.getBoundingClientRect().right)])}));
  if(overflow.scroll>width)await screenshot('overflow-'+width);
  assert.equal(overflow.scroll<=width,true,'horizontal overflow '+width+' '+JSON.stringify(overflow));
  if(width<=430&&height>width){
   const overlap=await page.evaluate(()=>{const a=document.getElementById('actions').getBoundingClientRect(),b=document.getElementById('boardViewport').getBoundingClientRect();return a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top;});
   assert.equal(overlap,false,'action panel must not cover the board '+width);
   await page.locator('#board [data-field="1"]').tap();assert.ok(await page.locator('#modal').isVisible());await page.locator('#modal [data-close]').first().click();
  }
  await page.locator('#fieldsBtn').tap();await page.locator('#modal [data-property="1"]').tap();
  assert.ok(await page.locator('#modal').isVisible());
  await page.locator('#modal [data-close]').first().click();await screenshot(width+'x'+height);
 }
 await page.locator('#settingsBtn').click();await page.locator('#optSpeed').selectOption('fast');await page.locator('[data-options-save]').click();
 await buttons('END').click();await idle();const before=await saved();
 await page.evaluate(()=>window.testDice=[0,2]);await buttons('ROLL').click();
 await page.waitForFunction(rev=>JSON.parse(localStorage.getItem('quartier.digital.v1')).revision===rev+1,before.revision);
 const committed=await saved();await page.reload();await page.locator('#continueBtn').click();assert.deepEqual(await saved(),committed);
 assert.equal(await page.locator('html').getAttribute('data-theme'),'light');
 assert.deepEqual(errors,[]);
 console.log(name+': all 36 visible orientations, six distinct positions, staged roll, purchase, transfer, portfolio inspection, eight layouts, settings and interrupted animation reload passed.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});

