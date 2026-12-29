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

const standard=(n=4)=>B.create(Array.from({length:n},(_,i)=>({id:'p'+(i+1),name:'Spieler '+(i+1),balance:1500})),B.zero(),true);
const balances=s=>s.players.map(p=>p.balance);
const tx=(s,type,from,to,amount,reason)=>B.transact(s,{type,from,to,amount,reason});
test('standard game starts with 1500, no parking funds and unlimited bank',()=>{
 const s=standard();assert.deepEqual(balances(s),[1500,1500,1500,1500]);assert.equal(s.pot,0);assert.equal(s.cashUnlimited,true);assert.deepEqual(s.rules,{go:200,jail:50,income:200,luxury:100});
 const next=tx(s,'transfer','bank','p1',1_000_000_001,'Bankzahlung');assert.equal(next.players[0].balance,1_000_001_501);assert.deepEqual(next.stock,B.zero());
});
test('income tax, luxury tax, jail fee and manual fees collect in parking',()=>{
 let s=standard();s=tx(s,'potIn','p1','pot',200,'Einkommenssteuer');s=tx(s,'potIn','p2','pot',100,'Zusatzsteuer');s=tx(s,'potIn','p3','pot',50,'Gefängnisgebühr');s=tx(s,'potIn','p4','pot',75,'Gebühr');
 assert.equal(s.pot,425);assert.deepEqual(balances(s),[1300,1400,1450,1425]);assert.equal(s.history.at(-1).reason,'Gebühr');assert.ok(B.validState(s));
});
test('parking pays the entire fund and records it; undo restores the fund and receiver',()=>{
 const s=tx(tx(standard(),'potIn','p1','pot',200),'potIn','p2','pot',100);
 const next=tx(s,'potOut','pot','p3',1);assert.equal(next.pot,0);assert.equal(next.players[2].balance,1800);assert.equal(next.history.at(-1).amount,300);
 assert.throws(()=>tx(next,'potOut','pot','p2',0),/leer/);assert.equal(next.history.length,3);
 const undone=B.undo(next);assert.equal(undone.pot,300);assert.deepEqual(balances(undone),balances(s));assert.equal(undone.history.at(-1).undone,true);
});
test('parking payments are atomic if balance is too low and invalid participants rejected',()=>{
 const s=standard();const original=JSON.stringify(s);
 assert.throws(()=>tx(s,'potIn','p1','pot',1501),/Kontoguthaben/);
 assert.throws(()=>tx(s,'potIn','bank','pot',50));
 assert.throws(()=>tx(s,'potOut','pot','bank',1));
 assert.equal(JSON.stringify(s),original);
});
test('group payment from a player to all other players works for 2 through 8',()=>{
 for(let n=2;n<=8;n++){const s=standard(n),next=tx(s,'batchOut','p1','all',50,'Geburtstag');
 assert.equal(next.players[0].balance,1500-50*(n-1));assert.ok(next.players.slice(1).every(p=>p.balance===1550));assert.equal(next.history.length,1);assert.equal(next.history[0].amount,50*(n-1));assert.equal(next.history[0].perPlayer,50);assert.equal(next.history[0].recipients.length,n-1);assert.ok(B.validState(next));assert.deepEqual(balances(B.undo(next)),balances(s));}
});
test('group collection works and can be undone as one transaction',()=>{
 const s=standard(),next=tx(s,'batchIn','all','p1',50,'Geburtstag');
 assert.deepEqual(balances(next),[1650,1450,1450,1450]);assert.equal(next.history[0].amount,150);assert.deepEqual(balances(B.undo(next)),balances(s));assert.ok(B.validState(next));
});
test('group failure never performs partial transactions',()=>{
 const s=standard();assert.throws(()=>tx(s,'batchOut','p1','all',501),/Kontoguthaben/);assert.deepEqual(balances(s),[1500,1500,1500,1500]);assert.equal(s.history.length,0);
 const poor=tx(s,'transfer','p4','bank',1450);const before=JSON.stringify(poor);
 assert.throws(()=>tx(poor,'batchIn','all','p1',51),/Spieler 4.*Kontoguthaben/);assert.equal(JSON.stringify(poor),before);
});
test('reject invalid group and parking amounts, bad account and technical overflow',()=>{
 const s=standard();for(const n of [0,-1,1.5,NaN,Infinity,'50',Number.MAX_SAFE_INTEGER+1])for(const [t,f,to] of [['batchOut','p1','all'],['batchIn','all','p1'],['potIn','p1','pot']])assert.throws(()=>tx(s,t,f,to,n));
 assert.throws(()=>tx(s,'batchIn','all','bank',50));assert.throws(()=>tx(s,'batchOut','p1','p2',50));assert.throws(()=>tx(s,'batchOut','p1','all',Number.MAX_SAFE_INTEGER));
 const high=tx(s,'transfer','bank','p2',Number.MAX_SAFE_INTEGER-1500);
 assert.throws(()=>tx(high,'batchOut','p1','all',1),/Zahlenbereich/);assert.equal(high.players[0].balance,1500);
});
test('legacy state migrates without resetting balances, history, physical stock or a pre-existing parking pot',()=>{
 let s=B.create(players,stock);s=tx(s,'transfer','bank','p1',1500);s=tx(s,'potIn','p1','pot',200);delete s.rules;delete s.cashUnlimited;
 const old=JSON.parse(JSON.stringify(s));
 const migrated=B.migrate(old);assert.equal(migrated.cashUnlimited,true);assert.equal(migrated.pot,200);assert.deepEqual(migrated.players,old.players);assert.deepEqual(migrated.stock,old.stock);assert.deepEqual(migrated.history,old.history);
 assert.equal(B.undo(migrated).pot,0);
 const older=B.create(players,stock);delete older.pot;delete older.rules;assert.equal(B.migrate(older).pot,0);assert.equal(older.pot,undefined);
});
test('reload, sequential undo, and new game reset preserve rule defaults and original stock handling',()=>{
 let s=standard();s=tx(s,'transfer','p1','p2',475,'Miete');s=tx(s,'potIn','p3','pot',200);s=tx(s,'batchIn','all','p4',25);s=tx(s,'potOut','pot','p2');
 s.rules.go=250;const reload=B.migrate(JSON.parse(JSON.stringify(s)));assert.deepEqual(reload,s);
 let undone=reload;for(let i=0;i<4;i++)undone=B.undo(undone);
 assert.deepEqual(balances(undone),[1500,1500,1500,1500]);assert.equal(undone.pot,0);assert.ok(undone.history.every(e=>e.undone));assert.equal(undone.rules.go,250);
 const reset=B.create(s.players.map(p=>({...p,balance:1500})),B.zero(),true);assert.equal(reset.pot,0);assert.equal(reset.history.length,0);assert.equal(reset.rules.go,200);assert.deepEqual(balances(reset),[1500,1500,1500,1500]);
});
test('cash parking deposit, payout and undo preserve tracked banknote stock',()=>{
 let s=B.create(players,stock,false);const notes=B.makeNotes(75);
 const next=B.transact(s,{type:'potIn',from:'cash',to:'pot',amount:75,notes});
 assert.equal(next.pot,75);assert.equal(B.sum(next.stock),B.sum(s.stock)+75);assert.deepEqual(next.players,s.players);
 const paid=B.transact(next,{type:'potOut',from:'pot',to:'cash',notes});assert.equal(paid.pot,0);assert.deepEqual(paid.stock,s.stock);
 assert.deepEqual(B.undo(paid).stock,next.stock);assert.equal(B.undo(paid).pot,75);assert.ok(B.validState(paid));
});
