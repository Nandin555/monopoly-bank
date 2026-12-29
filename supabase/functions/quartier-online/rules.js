/* Same authoritative rules in tests and server. No browser-supplied dice or identities. */
(function(root){
'use strict';
const E=typeof module==='object'?require('../engine.js'):root.CityEngine;
const D=typeof module==='object'?require('../data.js'):root.CityData;
const copy=x=>JSON.parse(JSON.stringify(x));
const assert=(ok,msg)=>{if(!ok)throw Error(msg)};
const phases=['roll','end','debt'];
const name=s=>{assert(typeof s==='string','Name fehlt.');s=s.trim().normalize('NFKC');assert(s.length>=1&&s.length<=28&&!/[\x00-\x1f\x7f<>]/.test(s),'Ungültiger Name.');return s};
const profile=(p)=>{const n=name(p.name);assert(D.tokens.some(t=>t.id===p.token),'Figur ungültig.');return {name:n,token:p.token}};
const decision=s=>s.phase==='auction'?s.auction.turn:E.actor(s).id;
function create(p,hash,code,now){
 const max=p.max;assert(Number.isInteger(max)&&max>=2&&max<=6,'2–6 Spieler erforderlich.');
 const settings={...E.defaults};for(const k of ['park','feesToPark'])if(typeof p[k]==='boolean')settings[k]=p[k];
 if(p.economy==='zurich-v4')settings.economy=p.economy;
 return {code,host:'p1',max,settings,members:[{id:'p1',...profile(p),hash,ready:true,lastSeen:now}],game:null,offers:[],receipts:[],revision:0,lastAction:null};
}
function join(r,p,hash,now){
 assert(!r.game,'Die Partie läuft bereits.');assert(r.members.length<r.max,'Lobby voll.');const q=profile(p);
 assert(!r.members.some(x=>x.name.toLowerCase()===q.name.toLowerCase()||x.token===q.token),'Name oder Figur bereits vergeben.');
 const id=Array.from({length:6},(_,i)=>'p'+(i+1)).find(id=>!r.members.some(m=>m.id===id));r.members.push({id,...q,hash,ready:false,lastSeen:now});return r;
}
function tradeAction(s,o){
 const give=o.give, take=o.take; const a={type:'TRADE',other:o.to,give,take,giveCards:o.giveCards,takeCards:o.takeCards,cashGive:o.cashGive,cashTake:o.cashTake};
 if(E.actor(s).id===o.from)return a;
 assert(E.actor(s).id===o.to,'Handel erst möglich, wenn einer der Partner verwaltet.');
 return {type:'TRADE',other:o.from,give:take,take:give,giveCards:o.takeCards,takeCards:o.giveCards,cashGive:o.cashTake,cashTake:o.cashGive};
}
function offerData(p,from,to,now,id){
 const ints=v=>{assert(Array.isArray(v)&&v.length<=28&&v.every(x=>Number.isInteger(x)&&D.board[x]?.price),'Ungültige Grundstücke.');return v};
 const cards=v=>{assert(Array.isArray(v)&&v.length<=2&&v.every(x=>typeof x==='string'&&E.getCard(x)?.kind==='permit'),'Ungültige Freigabekarten.');return v};
 const cash=v=>{assert(Number.isSafeInteger(v)&&v>=0,'Ungültiger Betrag.');return v};
 return {id,from,to,give:ints(p.give),take:ints(p.take),giveCards:cards(p.giveCards),takeCards:cards(p.takeCards),cashGive:cash(p.cashGive),cashTake:cash(p.cashTake),status:'open',expires:now+15*60*1000};
}
function apply(prev,member,p,now,id){
 const r=copy(prev),m=r.members.find(x=>x.id===member);assert(m,'Sitzung nicht gefunden.');
 const s=r.game, type=p.type;
 if(type==='READY'){assert(!s,'Partie läuft.');m.ready=!!p.ready;}
 else if(type==='LEAVE'){assert(!s,'Laufende Partie bleibt gespeichert.');r.members=r.members.filter(x=>x.id!==member);if(r.host===member)r.host=r.members[0]?.id||null;}
 else if(type==='PROFILE'){assert(!s,'Partie läuft.');const q=profile(p);assert(!r.members.some(x=>x.id!==member&&(x.name.toLowerCase()===q.name.toLowerCase()||x.token===q.token)),'Name oder Figur bereits vergeben.');Object.assign(m,q);m.ready=false;}
 else if(type==='START'){assert(!s&&r.host===member&&r.members.length>=2&&r.members.every(x=>x.ready),'Nur der Gastgeber kann starten, wenn alle bereit sind.');r.game=E.newGame(r.members,r.settings);r.members.forEach((x,i)=>x.id=r.game.players[i].id);r.host=r.members.find(x=>x.hash===m.hash).id; }
 else {
  assert(s&&s.phase!=='finished','Keine laufende Partie.');
  assert(!E.player(s,member)?.out,'Du bist ausgeschieden.');
  r.offers.forEach(o=>{if(o.status==='open'&&o.expires<now)o.status='expired'});
  if(['OFFER','COUNTER'].includes(type)){
   let to=p.to;
   if(type==='COUNTER'){const old=r.offers.find(o=>o.id===p.offerId);assert(old?.status==='open'&&old.to===member,'Angebot nicht mehr gültig.');old.status='replaced';to=old.from;}
   assert(to!==member&&E.active(s).some(x=>x.id===to),'Ungültiger Handelspartner.');
   assert(r.offers.filter(o=>o.status==='open'&&o.from===member).length<8,'Zu viele offene Angebote.');
   const o=offerData(p,member,to,now,id);E.dispatch(s,tradeAction(s,o));r.offers.push(o);
  }else if(['ACCEPT','REJECT','WITHDRAW'].includes(type)){
   const o=r.offers.find(o=>o.id===p.offerId);assert(o?.status==='open','Angebot nicht mehr gültig.');
   assert((type==='WITHDRAW'?o.from:o.to)===member,'Nicht dein Angebot.');
   if(type==='ACCEPT'){r.game=E.dispatch(s,tradeAction(s,o));o.status='accepted';}
   else o.status=type==='REJECT'?'rejected':'withdrawn';
  }else{
   assert(['ROLL','BUY','DECLINE','BID','PASS','CARD','END','BUILD','SELL','MORTGAGE','REDEEM','RELEASE_PAY','RELEASE_CARD','TRANSFER','PAY_DEBT','BANKRUPT'].includes(type),'Unbekannte Aktion.');
   assert(decision(s)===member,'Du bist gerade nicht an der Reihe.');
   const a={type};if(type==='ROLL')a.dice=[E.randomInt(6)+1,E.randomInt(6)+1];if(['BUILD','SELL','MORTGAGE','REDEEM'].includes(type)){assert(Number.isInteger(p.id),'Grundstück ungültig.');a.id=p.id;}if(type==='BID'||type==='TRANSFER')a.amount=p.amount;if(type==='TRANSFER')a.to=p.to;
   r.game=E.dispatch(s,a);
  }
 }
 r.offers=r.offers.filter(o=>o.status==='open').concat(r.offers.filter(o=>o.status!=='open').slice(-40));
 r.lastAction={type,member,revision:r.revision+1,...(['BUILD','SELL','MORTGAGE','REDEEM'].includes(type)?{propertyId:p.id}:{})};return r;
}
function snapshot(r,hash,now){
 const m=r.members.find(x=>x.hash===hash);assert(m,'Sitzung nicht gefunden.');
 const game=r.game?copy(r.game):null;if(game)delete game.decks;
 return {code:r.code,host:r.host,max:r.max,settings:r.settings,revision:r.revision,me:m.id,members:r.members.map(({id,name,token,ready,lastSeen})=>({id,name,token,ready,online:now-lastSeen<25000})),game,offers:r.offers.filter(o=>o.from===m.id||o.to===m.id),lastAction:r.lastAction};
}
const api={create,join,apply,snapshot,decision,profile};
if(typeof module==='object')module.exports=api;else root.QuartierOnlineRules=api;
})(globalThis);
