const assert=require('node:assert/strict');
const {chromium,webkit}=require('playwright');
const E=require('../city/engine.js'),D=require('../city/data.js');
(async()=>{
 const engine=process.env.BROWSER_ENGINE==='webkit'?webkit:chromium;
 const browser=await engine.launch({headless:true,...(engine===chromium?{args:['--no-sandbox'],...(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{})}:{})});
 try{
 for(const [width,height] of [[390,844],[768,1024],[1024,768],[1280,720],[1440,900]]){
  const context=await browser.newContext({viewport:{width,height},hasTouch:width<1200,serviceWorkers:'block',reducedMotion:'reduce'});
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  let fixture=E.newGame([{name:'Anna',token:'fox'},{name:'Ben',token:'eagle'}],{economy:'zurich-v4',animations:false});
  for(const id of [1,2,5,4])fixture.properties[id].owner='p1';
  for(let i=0;i<3;i++)for(const id of [1,2])fixture=E.dispatch(fixture,{type:'BUILD',id});
  fixture.properties[6].owner='p2';E.validate(fixture);
  await page.addInitScript(s=>{if(!localStorage.getItem('quartier.digital.v1'))localStorage.setItem('quartier.digital.v1',JSON.stringify(s));},fixture);
  await page.goto('http://127.0.0.1:8765/city/');
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Startmenü überläuft '+width);
  await page.locator('#continueBtn').click();
  if(width>=1200){const board=await page.locator('#boardViewport').boundingBox();assert.ok(board.y+board.height<=height,'Brett abgeschnitten '+width+'×'+height);}
  const entry=page.locator('#buildBtn');
  assert.ok(await entry.isVisible());const box=await entry.boundingBox();assert.ok(box.height>=44&&box.y>=0&&box.y+box.height<=height,'Bauen ausserhalb des Startbildschirms '+width);
  await (width<1200?entry.tap():entry.click());
  const dialog=page.locator('dialog[data-view=build]'),row=id=>dialog.locator('[data-build-property="'+id+'"]'),build=id=>row(id).locator('[data-act=BUILD]');
  const load=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('quartier.digital.v1')));
  assert.match(await row(5).innerText(),/Dir fehlt: Wollishofen, Seebad Enge/);
  assert.equal(await build(5).isDisabled(),true);
  assert.match(await dialog.locator('.build-other').innerText(),/Tram Zürich/);
  assert.equal(await row(6).count(),0);
  assert.match(await build(1).textContent(),/Haus bauen/);
  await build(1).click();await row(1).getByText('4 Häuser',{exact:true}).waitFor();
  assert.equal((await load()).players[0].balance,fixture.players[0].balance-D.zurichBoard[1].build);
  assert.match(await row(1).innerText(),/Baue zuerst gleichmässig auf: Hardbrücke/);
  assert.equal(await build(1).isDisabled(),true);
  await build(2).click();await build(1).waitFor();await page.waitForFunction(()=>!document.querySelector('[data-build-property="1"] [data-act=BUILD]').disabled);
  assert.match(await build(1).textContent(),/Hotel bauen/);
  await build(1).click();await row(1).getByText('1 Hotel',{exact:true}).waitFor();
  const saved=await load();assert.equal(saved.properties[1].buildings,5);assert.equal(saved.hotels,11);assert.equal(saved.houses,28);
  assert.ok(await dialog.isVisible());assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  assert.equal(await dialog.evaluate(d=>d.scrollWidth<=d.clientWidth+1),true);
  await page.screenshot({path:'/tmp/quartier-v4-build-'+width+'.png'});
  await page.reload();await page.locator('#continueBtn').click();await entry.click();await row(1).getByText('1 Hotel',{exact:true}).waitFor();
  await row(1).locator('[data-act=SELL]').click();await row(1).getByText('4 Häuser',{exact:true}).waitFor();assert.equal((await load()).properties[1].buildings,4);
  assert.deepEqual(errors,[]);await context.close();console.log('Bauen: '+width+'×'+height+' passed');
 }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});
