const assert=require('node:assert/strict'),{test}=require('node:test');
const D=require('../city/data.js'),E=require('../city/engine.js'),R=require('../city/online/rules.js');
const people=[{name:'Anna',token:'fox'},{name:'Ben',token:'eagle'}];
const old=()=>E.newGame(people),modern=()=>E.newGame(people,{economy:'zurich-v4'});
test('Zürich 4 prices are explicit, original IDs, names, card destinations preserved',()=>{
 assert.deepEqual(D.zurichBoard.filter(f=>f.type==='street').map(f=>f.price),[60,60,100,100,120,140,140,160,180,180,200,220,220,240,260,260,280,300,300,320,350,400]);
 assert.deepEqual(D.zurichBoard.filter(f=>f.type==='transit').map(f=>f.price),[200,200,200,200]);
 assert.deepEqual(D.zurichBoard.filter(f=>f.type==='utility').map(f=>f.price),[150,150]);
 assert.deepEqual(D.zurichBoard.map(f=>[f.id,f.name,f.group,f.type]),D.board.map(f=>[f.id,f.name,f.group,f.type]));
 for(const f of D.zurichBoard.filter(f=>f.type==='street'))assert.ok(f.rents.length===6&&f.rents.every((x,i)=>i===0||x>f.rents[i-1]));
});
test('old saved game retains prices and versioned new game buys for 60',()=>{
 for(const [s,cost] of [[old(),90],[modern(),60]]){
  const reloaded=JSON.parse(JSON.stringify(s));assert.ok(E.validate(reloaded));
  const n=E.dispatch(E.dispatch(reloaded,{type:'ROLL',dice:[1,1]}),{type:'BUY'});assert.equal(n.players[0].balance,1500-cost);assert.equal(E.own(n,n.players[0])[0].price,cost);assert.equal(n.history[0].amount,cost);
 }
});
test('public online build preview runs real eligibility checks without secret deck or mutations',()=>{
 const s=modern();s.properties[1].owner='p1';const publicGame=JSON.parse(JSON.stringify(s));delete publicGame.decks;
 assert.throws(()=>E.managementPreview(publicGame,{type:'BUILD',id:1}),/Vollständiges Quartier/);
 s.properties[2].owner='p1';const pub=JSON.parse(JSON.stringify(s));delete pub.decks;
 const preview=E.managementPreview(pub,{type:'BUILD',id:1});const committed=E.dispatch(s,{type:'BUILD',id:1});
 assert.equal(preview.players[0].balance,committed.players[0].balance);assert.equal(preview.properties[1].buildings,1);assert.equal(pub.properties[1].buildings,0);
 assert.throws(()=>E.managementPreview(preview,{type:'BUILD',id:1}),/Gleichmässig/);
});
test('server opts into v4 only for requested new rooms and exposes same authoritative prices',()=>{
 let r=R.create({name:'Anna',token:'fox',max:2,economy:'zurich-v4'},'one','ZRH7K9',1);
 R.join(r,{name:'Ben',token:'eagle'},'two',1);r=R.apply(r,'p2',{type:'READY',ready:true},2,'a');r=R.apply(r,'p1',{type:'START'},3,'b');
 assert.equal(r.game.settings.economy,'zurich-v4');
 assert.equal(D.boardFor(R.snapshot(r,'one',4).game)[2].price,60);
 assert.equal(D.boardFor(R.snapshot(r,'two',4).game)[39].price,400);
 assert.equal(R.create({name:'Anna',token:'fox',max:2},'one','ZRH7K9',1).settings.economy,undefined);
});
test('versioned mortgage and rents use actual board, not legacy data',()=>{
 const s=modern();s.properties[1].owner='p1';s.properties[2].owner='p1';
 const f=D.zurichBoard[1],legacy=D.board[1];
 assert.notEqual(f.mortgage,legacy.mortgage);assert.equal(E.rent(s,1),f.rents[0]*2);
 const n=E.dispatch(s,{type:'MORTGAGE',id:1});assert.equal(n.players[0].balance,1500+f.mortgage);assert.equal(E.rent(n,1),0);
 const m=E.dispatch(n,{type:'REDEEM',id:1});assert.equal(m.players[0].balance,1500-Math.ceil(f.mortgage*.1));
});
