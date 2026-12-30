const assert=require('node:assert/strict'),{chromium,webkit}=require('playwright'),R=require('../city/online/rules');
(async()=>{
 const browser=await (process.env.BROWSER_ENGINE==='webkit'?webkit:chromium).launch({...(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{}),headless:true,...(process.env.BROWSER_ENGINE==='webkit'?{}:{args:['--no-sandbox']})});
 let room;const errors=[];
 const api=require('node:http').createServer(async (req,res)=>{
  res.setHeader('Access-Control-Allow-Origin','*');res.setHeader('Access-Control-Allow-Methods','POST,OPTIONS');res.setHeader('Access-Control-Allow-Headers','content-type');res.setHeader('Content-Type','application/json');
  if(req.method==='OPTIONS'){res.writeHead(204);return res.end();}
  try{let body='';for await(const chunk of req)body+=chunk;const p=JSON.parse(body),now=Date.now(),h=p.session;
   if(p.op==='CREATE')room=R.create(p,h,'ZRH7K9',now);if(p.op==='JOIN'){R.join(room,p,h,now);room.revision++;}if(p.op==='ACTION'){assert.equal(p.revision,room.revision);room=R.apply(room,room.members.find(m=>m.hash===h).id,p.action,now,p.actionId);room.revision++;}
   res.end(JSON.stringify(R.snapshot(room,h,now)));
  }catch(e){res.writeHead(400);res.end(JSON.stringify({error:e.message}));}
 });
 await new Promise((resolve,reject)=>api.listen(0,'127.0.0.1',resolve).once('error',reject));
 const contexts=await Promise.all([1024,390].map((width,i)=>browser.newContext({viewport:{width,height:i?844:768},hasTouch:true,serviceWorkers:'block'})));
 for(const ctx of contexts)await ctx.addInitScript(endpoint=>{
  const original=window.fetch.bind(window);
  window.fetch=(url,options)=>original(url==='https://hkmhrxxrozqqmhjxsuaa.supabase.co/functions/v1/quartier-online'?endpoint:url,options);
 },'http://127.0.0.1:'+api.address().port+'/test-api');
 const [a,b]=await Promise.all(contexts.map(c=>c.newPage()));for(const p of [a,b])p.on('pageerror',e=>errors.push(e.message));
 const base='http://127.0.0.1:8765/city/';
 await a.goto(base);await a.locator('#onlineBtn').click();await a.locator('#onlineName').fill('Anna');await a.locator('[data-online-op=CREATE]').click();await a.locator('.invite-code').waitFor();assert.equal(await a.locator('.invite-code').textContent(),'ZRH7K9');
 await b.goto(base+'?join=ZRH7K9');await b.locator('#onlineName').fill('Ben');await b.locator('#onlineToken').selectOption('eagle');await b.locator('[data-online-op=JOIN]').click();await b.locator('[data-room-action=READY]').click();await a.locator('[data-room-action=START]').click();
 await a.locator('#board [data-field]').first().waitFor();await b.locator('#board [data-field]').first().waitFor();assert.equal(await a.locator('#board [data-field]').count(),40);assert.equal(await b.locator('#actions [data-act=ROLL]').isDisabled(),true);
 await a.locator('[data-transfer]').click();await a.locator('#transferAmount').fill('475');await a.locator('[data-transfer-confirm]').click();await b.waitForFunction(()=>document.querySelector('[data-balance=p1]')?.textContent.replace(/[^0-9]/g,'')==='1025');
 await b.evaluate(()=>sessionStorage.clear());await b.reload();await b.locator('#game:not([hidden])').waitFor();assert.equal((await b.locator('[data-balance=p2]').textContent()).replace(/[^0-9]/g,''),'1975');
 await contexts[1].setOffline(true);await b.waitForFunction(()=>document.querySelector('.online-status')?.textContent.includes('Verbindung unterbrochen'));
 await contexts[1].setOffline(false);await b.waitForFunction(()=>document.querySelector('.online-status')?.textContent.startsWith('Online'));
 await b.locator('#homeBtn').click();await b.locator('[data-home-confirm]').waitFor();await b.locator('[data-home-confirm]').click();await b.locator('#resumeOnlineBtn').click();await b.locator('#game:not([hidden])').waitFor();assert.equal((await b.locator('[data-balance=p2]').textContent()).replace(/[^0-9]/g,''),'1975');
 await a.locator('#board [data-field="21"]').click();assert.match(await a.locator('#modal h2').textContent(),/Grossmünster/);assert.equal(await a.locator('.property-art svg').count(),1);await a.locator('[data-close]').click();

 // A server-side fixture supplies complete and incomplete districts without bypassing the actual build action.
 room.game.properties[1].owner='p1';room.game.properties[2].owner='p1';room.game.properties[5].owner='p2';
 room.game.revision++;room.revision++;
 await a.waitForFunction(()=>document.querySelector('#buildCount')?.textContent==='2 Grundstücke');
 await b.waitForFunction(()=>document.querySelector('#buildCount')?.textContent==='1 Grundstück');
 await a.locator('#buildBtn').tap();await b.locator('#buildBtn').tap();
 assert.match(await b.locator('dialog[data-view=build]').innerText(),/Du kannst bauen, sobald du wieder an der Reihe bist/);
 assert.ok(await b.locator('[data-build-property="5"] [data-act=BUILD]').isDisabled());
 await a.locator('[data-build-property="1"] [data-act=BUILD]').tap();
 await a.locator('[data-build-property="1"]').getByText('1 Haus',{exact:true}).waitFor();
 assert.equal(room.game.properties[1].buildings,1);
 await b.waitForFunction(()=>document.querySelector('.build-summary')?.textContent.includes('31 Häuser'));
 assert.equal(await b.locator('[data-build-property="1"]').count(),0);
 await a.locator('dialog [data-close]').first().click();await b.locator('dialog [data-close]').first().click();
 for(const p of [a,b]){assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await p.screenshot({path:'/tmp/quartier-v3-'+(p===a?'ipad':'iphone')+'.png',fullPage:true});}
 assert.deepEqual(errors,[]);await browser.close();await new Promise(resolve=>api.close(resolve));console.log('Online UI: independent browser storage, invitation, roles, snapshot sync, reload without sessionStorage, offline recovery, return to menu, resume and landmark cards passed (mock transport).');
})().catch(e=>{console.error(e);process.exit(1)});

