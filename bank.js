/* Pure ledger: all amounts refer to fictional board-game money. */
(function(root){
'use strict';
const VALUES=Object.freeze([500,100,50,20,10,5,1]);
const MAX_AMOUNT=Number.MAX_SAFE_INTEGER, MAX_BALANCE=Number.MAX_SAFE_INTEGER, MAX_CASH_AMOUNT=1_000_000, MAX_COUNT=1_000_000;
const DEFAULT_RULES=Object.freeze({go:200,jail:50,income:200,luxury:100});
const TYPES=['deposit','withdraw','transfer','cashIn','cashOut','potIn','potOut','batchOut','batchIn'];
const RESERVED=['bank','cash','pot','all'];
const integer=(v,max=MAX_AMOUNT)=>Number.isSafeInteger(v)&&v>=0&&v<=max;
const zero=()=>Object.fromEntries(VALUES.map(v=>[v,0]));
const sum=notes=>VALUES.reduce((s,v)=>s+v*(notes[v]||0),0);
const clone=x=>JSON.parse(JSON.stringify(x));
function demand(condition,message){if(!condition)throw new Error(message)}
function notesValid(notes){return !!notes&&VALUES.every(v=>integer(notes[v],MAX_COUNT))}
function makeNotes(amount){
 demand(integer(amount),'Bitte einen gültigen Betrag eingeben.');
 const out=zero();
 for(const v of VALUES){out[v]=Math.floor(amount/v);amount%=v}
 return out;
}
// Search from the largest note down, with bounds and memoized impossible remainders.
function allocate(amount,stock){
 demand(integer(amount),'Bitte einen gültigen Betrag eingeben.');
 demand(notesValid(stock),'Der Bargeldbestand ist ungültig.');
 if(amount>sum(stock))return null;
 const suffix=Array(VALUES.length+1).fill(0);
 for(let i=VALUES.length-1;i>=0;i--)suffix[i]=suffix[i+1]+VALUES[i]*stock[VALUES[i]];
 const dead=new Set(), out=zero();
 function visit(i,left){
  if(i===VALUES.length)return left===0;
  if(left>suffix[i]||left<0)return false;
  const key=i+':'+left;
  if(dead.has(key))return false;
  const v=VALUES[i], hi=Math.min(stock[v],Math.floor(left/v)),lo=Math.max(0,Math.ceil((left-suffix[i+1])/v));
  for(let n=hi;n>=lo;n--){out[v]=n;if(visit(i+1,left-n*v))return true}
  out[v]=0;dead.add(key);return false;
 }
 return visit(0,amount)?out:null;
}
function create(players,stock,cashUnlimited=false){
 demand(Array.isArray(players)&&players.length>=2&&players.length<=8,'2 bis 8 Spieler erforderlich.');
 demand(notesValid(stock),'Bitte einen gültigen Bankbestand eingeben.');
 const ids=new Set();
 for(const p of players){
  demand(typeof p.id==='string'&&!ids.has(p.id)&&p.id.length>0&&!RESERVED.includes(p.id),'Ungültige Spieler-ID.');ids.add(p.id);
  demand(typeof p.name==='string'&&p.name.trim().length>0&&p.name.length<=40,'Ungültiger Spielername.');
  demand(integer(p.balance,MAX_BALANCE),'Ungültiges Startguthaben.');
 }
 return {version:1,players:clone(players),stock:clone(stock),cashUnlimited:!!cashUnlimited,pot:0,rules:{...DEFAULT_RULES},history:[],createdAt:new Date().toISOString()};
}
function player(state,id){const p=state.players.find(x=>x.id===id);demand(p,'Konto nicht gefunden.');return p}
function label(state,id){return id==='bank'?'Bank':id==='pot'?'Freier Parkplatz':player(state,id).name}
function transact(state,request){
 const {type,from,to}=request;const amount=type==='potOut'?(state.pot??0):request.amount;
 const isBatch=type==='batchOut'||type==='batchIn';const notes=clone(request.notes||zero());
 demand(TYPES.includes(type),'Unbekannte Transaktion.');
 demand(integer(amount,['transfer','potIn','potOut','batchOut','batchIn'].includes(type)&&from!=='cash'&&to!=='cash'?MAX_AMOUNT:MAX_CASH_AMOUNT)&&amount>0,type==='potOut'?'Der Parkplatz ist leer oder der Auszahlungsbetrag ungültig.':['deposit','withdraw','cashIn','cashOut'].includes(type)?'Bargeldbetrag muss zwischen 1 und 1’000’000 liegen.':'Bitte eine positive ganze Zahl im gültigen Zahlenbereich eingeben.');
 demand(from!==to,'Absender und Empfänger müssen unterschiedlich sein.');
 const next=clone(state);next.pot??=0;next.rules={...DEFAULT_RULES,...next.rules};
 const changes={balances:{},stock:zero(),pot:0};
 const adjust=(id,delta)=>{const p=player(next,id);demand(integer(p.balance+delta,MAX_BALANCE),delta<0?'Nicht genügend Kontoguthaben.':'Der technisch exakt darstellbare Zahlenbereich ist überschritten.');p.balance+=delta;changes.balances[id]=(changes.balances[id]||0)+delta};
 let total=amount, recipients=[];
 if(isBatch){
  demand(type==='batchOut'?to==='all'&&from!=='all':from==='all'&&to!=='all','Ungültige Gruppenbuchung.');
  const main=player(next,type==='batchOut'?from:to);
  const others=next.players.filter(p=>p.id!==main.id);
  demand(others.length>0,'Keine Mitspieler vorhanden.');
  total=amount*others.length;demand(integer(total),'Der technisch exakt darstellbare Gesamtbetrag ist überschritten.');
  if(type==='batchOut'){
   demand(main.balance>=total,'Nicht genügend Kontoguthaben für alle Mitspieler.');
   adjust(main.id,-total);for(const p of others)adjust(p.id,amount);
  }else{
   for(const p of others)demand(p.balance>=amount,p.name+': Nicht genügend Kontoguthaben.');
   for(const p of others)adjust(p.id,-amount);adjust(main.id,total);
  }
  recipients=others.map(p=>({id:p.id,name:p.name}));
 }else if(type==='potIn'||type==='potOut'){
  demand(type==='potIn'?to==='pot'&&from!=='bank'&&from!=='pot':from==='pot'&&to!=='bank'&&to!=='pot','Ungültige Parkplatzbuchung.');
  const physical=type==='potIn'?from==='cash':to==='cash';
  if(physical){demand(notesValid(notes)&&sum(notes)===amount,'Die Scheine stimmen nicht mit dem Betrag überein.');if(!next.cashUnlimited){const sign=type==='potIn'?1:-1;for(const v of VALUES){const n=next.stock[v]+sign*notes[v];demand(integer(n,MAX_COUNT),'Nicht genügend passende Scheine.');next.stock[v]=n;changes.stock[v]=sign*notes[v];}}}
  if(type==='potIn'){if(!physical)adjust(from,-amount);demand(integer(next.pot+amount,MAX_BALANCE),'Der technisch exakt darstellbare Parkplatz-Betrag ist überschritten.');next.pot+=amount;changes.pot=amount;}
  else{if(!physical)adjust(to,amount);next.pot=0;changes.pot=-amount;}
 }else if(type!=='transfer'){
  demand(notesValid(notes)&&sum(notes)===amount,'Die ausgewählten Scheine stimmen nicht mit dem Betrag überein.');
  if(type==='deposit'){demand(from==='cash'&&to!=='bank','Ungültige Einzahlung.');adjust(to,amount)}
  else if(type==='withdraw'){demand(to==='cash'&&from!=='bank','Ungültige Abhebung.');adjust(from,-amount)}
  else if(type==='cashIn'){demand(from==='cash'&&to==='bank','Ungültiger Bargeldeingang.')}
  else{demand(from==='bank'&&to==='cash','Ungültige Bargeldausgabe.')}
  const sign=type==='deposit'||type==='cashIn'?1:-1;
  if(!next.cashUnlimited)for(const v of VALUES){const n=next.stock[v]+sign*notes[v];demand(n>=0,'Nicht genügend passende Scheine in der Bank.');demand(integer(n,MAX_COUNT),'Bestandslimit erreicht.');next.stock[v]=n;changes.stock[v]=sign*notes[v]}
 }else{
  if(from==='pot'||to==='pot'){
   demand(from!=='pot'&&to==='pot','Für die Auszahlung bitte Freien Parkplatz verwenden.');
   adjust(from,-amount);demand(integer(next.pot+amount,MAX_BALANCE),'Der technisch exakt darstellbare Parkplatz-Betrag ist überschritten.');next.pot+=amount;changes.pot=amount;
  }else{if(from!=='bank')adjust(from,-amount);if(to!=='bank')adjust(to,amount);}
 }
 function name(id){return id==='all'?'Alle Mitspieler':id==='cash'?'Bargeld':label(state,id)}
 next.history.push({id:Date.now().toString(36)+'-'+state.history.length,type,from,to,fromName:name(from),toName:name(to),amount:total,...(isBatch?{perPlayer:amount,recipients}:{}),notes,changes,reason:String(request.reason||'').trim().slice(0,120),at:new Date().toISOString(),undone:false});
 return next;
}
function undo(state){
 const next=clone(state),entry=[...next.history].reverse().find(x=>!x.undone);
 demand(entry,'Keine Transaktion zum Rückgängigmachen vorhanden.');
 for(const [id,delta] of Object.entries(entry.changes.balances)){const p=player(next,id);p.balance-=delta;demand(integer(p.balance,MAX_BALANCE),'Rückgängig nicht möglich.')}
 next.pot=(next.pot||0)-(entry.changes.pot||0);demand(integer(next.pot,MAX_BALANCE),'Rückgängig nicht möglich.');
 for(const v of VALUES){next.stock[v]-=entry.changes.stock[v];demand(integer(next.stock[v],MAX_COUNT),'Rückgängig nicht möglich.')}
 entry.undone=true;entry.undoneAt=new Date().toISOString();return next;
}
function migrate(s){
 demand(validState(s),'Der gespeicherte Spielstand ist ungültig.');
 return {...clone(s),cashUnlimited:s.cashUnlimited??true,pot:s.pot??0,rules:{...DEFAULT_RULES,...s.rules}};
}
function validState(s){
 try{
  if(s?.version!==1||!Array.isArray(s.history)||(s.cashUnlimited!==undefined&&typeof s.cashUnlimited!=='boolean'))return false;
  create(s.players,s.stock);
  if(s.pot!==undefined&&!integer(s.pot,MAX_BALANCE))return false;
  if(s.rules!==undefined&&(!s.rules||Object.keys(DEFAULT_RULES).some(k=>s.rules[k]!==undefined&&(!integer(s.rules[k])||s.rules[k]===0))))return false;
  return s.history.every(h=>h&&TYPES.includes(h.type)&&integer(h.amount)&&h.amount>0&&h.changes&&notesValid(h.notes)&&VALUES.every(v=>Number.isSafeInteger(h.changes.stock?.[v]))&&Object.entries(h.changes.balances||{}).every(([id,d])=>s.players.some(p=>p.id===id)&&Number.isSafeInteger(d)));
 }catch{return false;}
}
const api={VALUES,DEFAULT_RULES,migrate,MAX_AMOUNT,MAX_BALANCE,MAX_CASH_AMOUNT,MAX_COUNT,zero,sum,clone,makeNotes,allocate,create,transact,undo,validState};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
else root.Bank=api;
})(typeof globalThis!=='undefined'?globalThis:this);
