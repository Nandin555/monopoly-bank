const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({...(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{}),headless:true,args:['--no-sandbox']});
 const context=await browser.newContext({viewport:{width:1180,height:820},hasTouch:true});
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{window.testDice=[];const original=Crypto.prototype.getRandomValues;Crypto.prototype.getRandomValues=function(a){if(window.testDice.length){a[0]=window.testDice.shift();return a;}return original.call(this,a);};});
 const load=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('quartier.digital.v1')));
 const click=async type=>{await page.locator('#actions [data-act="'+type+'"]').click();};
 const dice=async(a,b)=>{await page.evaluate(([a,b])=>window.testDice=[a-1,b-1],[a,b]);await click('ROLL');};
 await page.goto('http://127.0.0.1:8765/');
 const link=page.locator('a[href="./city/"]').first();await link.click();
 await page.locator('#newBtn').click();
 await page.locator('[data-setup-name="0"]').fill('Mira');await page.locator('[data-setup-name="1"]').fill('Leo');await page.locator('[data-setup-name="2"]').fill('Nora');
 await page.locator('#setup-animations').uncheck();await page.locator('[data-start]').click();
 assert.equal((await load()).players[0].balance,1500);
 assert.equal(await page.locator('#board [data-field]').count(),40);
 assert.equal(await page.locator('#board [data-token]').count(),3);
 await dice(1,1);assert.equal((await load()).phase,'buy');assert.equal((await load()).players[0].pos,2);
 await click('BUY');assert.equal((await load()).players[0].balance,1440);
 await click('END');assert.equal((await load()).turn,0);
 await page.locator('[data-transfer]').click();await page.locator('#transferTo').selectOption('p2');await page.locator('#transferAmount').fill('5000');await page.locator('[data-transfer-confirm]').click();assert.ok(await page.locator('#transferError').isVisible());await page.locator('#transferAmount').fill('475');await page.locator('[data-transfer-confirm]').click();
 assert.equal((await load()).players[0].balance,965);assert.equal((await load()).players[1].balance,1975);
 await page.locator('#portfolio [data-property="2"]').click();assert.match(await page.locator('#modal h2').innerText(),/Hardbrücke/);await page.locator('#modal [data-act="MORTGAGE"]').click();assert.equal((await load()).properties[2].mortgaged,true);await page.locator('#modal [data-act="REDEEM"]').click();assert.equal((await load()).properties[2].mortgaged,false);await page.locator('#modal [data-close]').click();
 await dice(1,3);assert.equal((await load()).phase,'buy');await click('DECLINE');await page.locator('#auctionAmount').fill('50');await click('BID');await click('PASS');await click('PASS');assert.equal((await load()).properties[6].owner,'p1');await click('END');assert.equal((await load()).turn,1);
 await page.reload();await page.locator('#continueBtn').click();assert.equal((await load()).turn,1);assert.match(await page.locator('#actions h2').innerText(),/Leo/);
 await dice(1,2);assert.equal((await load()).phase,'card');await click('CARD');assert.notEqual((await load()).phase,'card');
 for(const [width,height] of [[1180,820],[1024,768],[768,1024],[390,844],[844,390]]){await page.setViewportSize({width,height});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,'horizontal overflow '+width);await page.locator('#board [data-field="1"]').tap();assert.ok(await page.locator('#modal').isVisible());await page.locator('#modal [data-close]').click();await page.screenshot({path:'/tmp/quartier-'+width+'.png',fullPage:true});}
 // Confirm animation's committed result survives an instant reload.
 await page.locator('#settingsBtn').click();await page.locator('#optAnimations').check();await page.locator('[data-options-save]').click();
 if((await load()).phase==='end')await click('END');
 if((await load()).phase==='roll'){await page.evaluate(()=>window.testDice=[0,1]);const previous=(await load()).revision;await click('ROLL');await page.waitForFunction(previous=>JSON.parse(localStorage.getItem('quartier.digital.v1')).revision===previous+1,previous);await page.reload();await page.locator('#continueBtn').click();assert.equal((await load()).revision,previous+1);}
 // Saved digital mode and original bank remain separate.
 const saved=await load();await page.locator('a[href="../"]').first().click();assert.ok(await page.locator('[data-action=start]').isVisible());await page.goto('http://127.0.0.1:8765/city/');await page.locator('#continueBtn').click();assert.deepEqual(await load(),saved);
 await page.evaluate(()=>navigator.serviceWorker.ready);await context.setOffline(true);await page.reload();await page.locator('#continueBtn').click();assert.deepEqual(await load(),saved);await context.setOffline(false);
 assert.deepEqual(errors,[]);
 await browser.close();console.log('Quartier browser: setup, purchase, transfer, mortgage, auction, cards, turn, layouts, touch, reload, animation commit, separate bank and offline passed.');
})().catch(e=>{console.error(e);process.exit(1);});

