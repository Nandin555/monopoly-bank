const assert=require('node:assert/strict'),test=require('node:test'),B=require('../bank.js');
const players=[{id:'p1',name:'Spieler 1',balance:0},{id:'p2',name:'Spieler 2',balance:0},{id:'p3',name:'Spieler 3',balance:0}];
const stock={...B.zero(),1:10,5:10,10:10,20:10,50:10,100:10,500:10};
const dep={...B.zero(),500:2,100:2,50:1,20:1,5:1};
test('deposit 1275, transfer 475, withdraw 475 and undo',()=>{
 let s=B.create(players,stock);const original=JSON.stringify(s);
 s=B.transact(s,{type:'deposit',from:'cash',to:'p1',amount:1275,notes:dep});
 assert.equal(s.players[0].balance,1275);assert.equal(s.stock[500],12);assert.equal(s.stock[5],11);
 s=B.transact(s,{type:'transfer',from:'p1',to:'p3',amount:475});
 assert.equal(s.players[0].balance,800);assert.equal(s.players[2].balance,475);assert.equal(s.stock[500],12);
 const notes=B.allocate(475,s.stock);assert.equal(B.sum(notes),475);
 const before=JSON.stringify(s.stock);
 s=B.transact(s,{type:'withdraw',from:'p3',to:'cash',amount:475,notes});
 assert.equal(s.players[2].balance,0);assert.equal(B.sum(s.stock),B.sum(JSON.parse(before))-475);
 s=B.undo(s);assert.equal(s.players[2].balance,475);assert.equal(JSON.stringify(s.stock),before);
 s=B.undo(s);assert.equal(s.players[0].balance,1275);assert.equal(s.players[2].balance,0);
 s=B.undo(s);assert.equal(s.players[0].balance,0);assert.deepEqual(s.stock,stock);assert.ok(s.history.every(e=>e.undone));
 assert.equal(JSON.stringify(B.create(players,stock)).slice(0,20),original.slice(0,20));
 assert.ok(B.validState(JSON.parse(JSON.stringify(s))));
});
test('bounded allocation finds an alternative to greedy and rejects impossible amounts',()=>{
 const limited={...B.zero(),50:1,20:3};assert.deepEqual(B.allocate(60,limited),{...B.zero(),20:3});
 assert.equal(B.allocate(55,limited),null);assert.equal(B.allocate(120,limited),null);
});
test('insufficient funds, absent cash, duplicate account, mismatched denominations',()=>{
 const s=B.create(players,stock);
 assert.throws(()=>B.transact(s,{type:'transfer',from:'p1',to:'p2',amount:1}),/Kontoguthaben/);
 assert.throws(()=>B.transact(s,{type:'transfer',from:'p1',to:'p1',amount:1}),/unterschiedlich/);
 assert.throws(()=>B.transact(s,{type:'deposit',from:'cash',to:'p1',amount:2,notes:{...B.zero(),1:1}}),/stimmen nicht/);
 const funded=B.transact(B.create(players,B.zero()),{type:'transfer',from:'bank',to:'p1',amount:200});
 assert.throws(()=>B.transact(funded,{type:'withdraw',from:'p1',to:'cash',amount:100,notes:{...B.zero(),100:1}}),/Scheine/);
 assert.equal(funded.players[0].balance,200);
});
test('exact change solver agrees with exhaustive small stock enumeration',()=>{
 for(const inventory of [{500:0,100:0,50:2,20:2,10:1,5:2,1:3},{500:0,100:1,50:0,20:4,10:0,5:3,1:0}]){
  const reachable=new Set([0]);for(const v of B.VALUES){for(const subtotal of [...reachable])for(let n=1;n<=inventory[v];n++)reachable.add(subtotal+n*v)}
  for(let a=0;a<=B.sum(inventory);a++){const out=B.allocate(a,inventory);assert.equal(!!out,reachable.has(a));if(out){assert.equal(B.sum(out),a);assert.ok(B.VALUES.every(v=>out[v]<=inventory[v]));}}
 }
});
test('physical-only bank payment and payout are independent of electronic balances',()=>{
 let s=B.create(players,stock);const original=B.sum(s.stock),notes={...B.zero(),50:1,20:1};
 s=B.transact(s,{type:'cashIn',from:'cash',to:'bank',amount:70,notes});
 assert.equal(B.sum(s.stock),original+70);assert.deepEqual(s.players,players);
 s=B.transact(s,{type:'cashOut',from:'bank',to:'cash',amount:70,notes});assert.equal(B.sum(s.stock),original);
 s=B.undo(s);assert.equal(B.sum(s.stock),original+70);assert.deepEqual(s.players,players);assert.ok(B.validState(s));
});

test('arbitrary transfer 475 from standard 1500, exact balances and insufficient funds',()=>{
 const roster=players.map(p=>({...p,balance:1500}));
 let s=B.create(roster,B.zero(),true);
 s=B.transact(s,{type:'transfer',from:'p1',to:'p3',amount:475});
 assert.deepEqual(s.players.map(p=>p.balance),[1025,1500,1975]);
 const old=JSON.stringify(s);
 for(const amount of [0,-1,1.5,1026,NaN,Infinity])assert.throws(()=>B.transact(s,{type:'transfer',from:'p1',to:'p3',amount}));
 assert.equal(JSON.stringify(s),old);
 assert.deepEqual(B.undo(s).players,roster);
});
test('bank issues large electronic amounts without cash, and accepts arbitrary transfers',()=>{
 let s=B.create(players,B.zero(),true);
 const amount=2_000_000_001;
 s=B.transact(s,{type:'transfer',from:'bank',to:'p1',amount});
 s=B.transact(s,{type:'transfer',from:'p1',to:'p3',amount:amount-1});
 assert.deepEqual(s.players.map(p=>p.balance),[1,0,amount-1]);
 assert.deepEqual(s.stock,B.zero());assert.ok(B.validState(JSON.parse(JSON.stringify(s))));
 assert.equal(B.undo(s).players[0].balance,amount);
});
test('unlimited cash mode accepts withdrawals and deposits even with empty recorded stock and undo',()=>{
 let s=B.create(players.map(p=>({...p,balance:1500})),B.zero(),true);
 const notes=B.makeNotes(475);
 s=B.transact(s,{type:'withdraw',from:'p1',to:'cash',amount:475,notes});
 assert.equal(s.players[0].balance,1025);assert.deepEqual(s.stock,B.zero());
 s=B.transact(s,{type:'deposit',from:'cash',to:'p3',amount:475,notes});
 assert.equal(s.players[2].balance,1975);
 assert.equal(B.undo(s).players[2].balance,1500);assert.ok(B.validState(s));
});
