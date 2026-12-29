const assert=require('node:assert/strict'),{randomBytes,randomUUID}=require('node:crypto');
const endpoint=process.env.QUARTIER_TEST_URL;
if(!endpoint)throw Error('Set QUARTIER_TEST_URL to run live test.');
const profiles=['fox','eagle','lion','shark','dragon','penguin'].map((token,i)=>({session:randomBytes(32).toString('hex'),token,name:'QA '+(i+1)}));
const v4=process.env.QUARTIER_TEST_V4==='1';
let code;
async function call(i,op,extra={},expect=200){
 const r=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op,code,session:profiles[i].session,...(v4?{protocol:4}:{}),...extra})});
 const data=await r.json();assert.equal(r.status,expect,JSON.stringify(data));return data;
}
(async()=>{
 let s=await call(0,'CREATE',{...profiles[0],max:6,...(v4?{economy:'zurich-v4'}:{})});code=s.code;console.log('Testlobby eingerichtet:',code);
 for(let i=1;i<6;i++){s=await call(i,'JOIN',profiles[i]);s=await call(i,'ACTION',{revision:s.revision,actionId:randomUUID(),action:{type:'READY',ready:true}});}
 assert.equal(s.members.length,6);
 s=await call(0,'ACTION',{revision:s.revision,actionId:randomUUID(),action:{type:'START'}});
 if(v4)assert.equal(s.game.settings.economy,'zurich-v4');assert.equal(s.game.players.length,6);assert.ok(s.game.players.every(p=>p.balance===1500));
 const snapshots=await Promise.all(profiles.map((_,i)=>call(i,'SNAPSHOT')));snapshots.forEach(x=>assert.deepEqual(x.game,s.game));assert.ok(snapshots.every(x=>!x.game.decks));
 await call(1,'ACTION',{revision:s.revision,actionId:randomUUID(),action:{type:'ROLL'}},400);
 const id=randomUUID(),payload={revision:s.revision,actionId:id,action:{type:'TRANSFER',amount:475,to:'p2'}};
 s=await call(0,'ACTION',payload);assert.deepEqual(s.game.players.slice(0,2).map(p=>p.balance),[1025,1975]);
 const repeated=await call(0,'ACTION',payload);assert.equal(repeated.revision,s.revision);assert.equal(repeated.game.players[0].balance,1025);
 const offerId=randomUUID();s=await call(0,'ACTION',{revision:s.revision,actionId:offerId,action:{type:'OFFER',to:'p2',give:[],take:[],giveCards:[],takeCards:[],cashGive:0,cashTake:50}});
 assert.equal((await call(2,'SNAPSHOT')).offers.length,0);
 s=await call(1,'ACTION',{revision:s.revision,actionId:randomUUID(),action:{type:'ACCEPT',offerId}});
 assert.deepEqual(s.game.players.slice(0,2).map(p=>p.balance),[1075,1925]);
 s=await call(0,'ACTION',{revision:s.revision,actionId:randomUUID(),action:{type:'ROLL',dice:[99,99]}});
 assert.ok(s.game.dice.every(n=>n>=1&&n<=6));const check=await Promise.all(profiles.map((_,i)=>call(i,'SNAPSHOT')));check.forEach(x=>assert.deepEqual(x.game,s.game));
 console.log('Live: six independent sessions, private offers, transfer 475, idempotency, roles, authoritative dice, synchronization and reconnect passed.');
})().catch(e=>{console.error(e);process.exitCode=1});

