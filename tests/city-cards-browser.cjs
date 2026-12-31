const assert=require('node:assert/strict');
const {chromium,webkit}=require('playwright');
(async()=>{
 const name=process.env.BROWSER_ENGINE||'chromium',type=name==='webkit'?webkit:chromium;
 const browser=await type.launch({headless:true,...(name==='chromium'&&process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{}),...(name==='chromium'?{args:['--no-sandbox']}: {})});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{window.testDice=[];const original=Crypto.prototype.getRandomValues;Crypto.prototype.getRandomValues=function(a){if(window.testDice.length){a[0]=window.testDice.shift();return a;}return original.call(this,a);};});
  const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('quartier.digital.v1')));
  const act=t=>page.locator('#actions [data-act="'+t+'"]');
  const deck=t=>page.locator('#board [data-deck-art="'+t+'"]');
  const idle=()=>page.waitForFunction(()=>!document.getElementById('game').hasAttribute('aria-busy'));
  async function seed(id,position=0){
   await page.goto('http://127.0.0.1:8765/city/');
   await page.evaluate(({id,position})=>{
    const s=CityEngine.newGame([{name:'A',token:'fox'},{name:'B',token:'lion'}],{...CityEngine.defaults,animations:true});
    const t=id.startsWith('e-')?'event':'post';s.players[0].pos=position;
    s.decks[t]=[id,...s.decks[t].filter(x=>x!==id)];
    localStorage.setItem('quartier.digital.v1',JSON.stringify(s));
    localStorage.setItem('quartier.ui.v2',JSON.stringify({theme:'dark',speed:'normal',effects:true,sound:false,cinematic:false}));
   },{id,position});
   await page.reload();await page.locator('#continueBtn').click();
  }
  await seed('p-garden');
  assert.equal(await deck('post').getAttribute('data-count'),'16');
  assert.equal(await deck('post').locator('[data-card-layer]:visible').count(),16);
  assert.notEqual(await deck('post').locator('[data-card-layer="0"]').getAttribute('transform'),await deck('post').locator('[data-card-layer="15"]').getAttribute('transform'));
  await page.evaluate(()=>window.testDice=[0,1]);await act('ROLL').click();
  const flying=page.locator('.deck-flight[data-card-id="p-garden"]');
  await flying.waitFor();assert.equal(await flying.locator('.deck-flight-front').textContent(),'STADTPOSTGartenwettbewerbDu erhältst 55 für das schönste Quartier.');
  assert.equal(await deck('post').getAttribute('data-count'),'15');
  await page.screenshot({path:'/tmp/quartier-v9-'+name+'-card-lift.png'});
  await idle();await act('CARD').waitFor();
  const before=await saved();assert.equal(before.card.id,'p-garden');assert.equal(await flying.count(),0);
  await act('CARD').click();await page.locator('.deck-flight[data-returning="bottom"]').waitFor();
  await page.screenshot({path:'/tmp/quartier-v9-'+name+'-card-return.png'});
  await idle();const after=await saved();assert.equal(after.decks.post.at(-1),'p-garden');assert.equal(after.players[0].balance,before.players[0].balance+55);assert.equal(await deck('post').getAttribute('data-count'),'16');
  await seed('p-pass');await page.evaluate(()=>window.testDice=[0,1]);await act('ROLL').click();await idle();await act('CARD').click();await page.locator('.deck-flight[data-returning="held"]').waitFor();await idle();
  const held=await saved();assert.ok(held.players[0].permits.includes('p-pass'));assert.equal(held.decks.post.length,15);assert.equal(await deck('post').getAttribute('data-count'),'15');
  await seed('p-garden');await page.evaluate(()=>window.testDice=[0,1]);await act('ROLL').click();await page.locator('.deck-flight').waitFor();const committed=await saved();await page.reload();await page.locator('#continueBtn').click();assert.deepEqual(await saved(),committed);assert.equal(await page.locator('.deck-flight').count(),0);await act('CARD').waitFor();
  await page.setViewportSize({width:390,height:844});await page.emulateMedia({reducedMotion:'reduce'});await act('CARD').click();await idle();assert.equal(await page.locator('.deck-flight').count(),0);assert.equal((await saved()).decks.post.at(-1),'p-garden');
  assert.deepEqual(errors,[]);
  console.log(name+': physical deck layers, face reveal, bottom return, retained permit, reload and reduced motion passed');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
