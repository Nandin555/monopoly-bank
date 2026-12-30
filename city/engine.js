(function(root){
'use strict';
const D=typeof module!=='undefined'&&module.exports?require('./data.js'):root.CityData;
const {board,boardFor,districts,decks,tokens,inspection}=D;
const VERSION=1,copy=x=>JSON.parse(JSON.stringify(x));
const fail=m=>{throw new Error(m)};
const check=(v,m)=>{if(!v)fail(m)};
function integer(v,min=0,max=Number.MAX_SAFE_INTEGER){return Number.isSafeInteger(v)&&v>=min&&v<=max;}
function amount(v,min=0){check(integer(v,min),'Bitte einen gültigen ganzzahligen Betrag eingeben.');return v;}
function randomInt(n){
 if(root.crypto?.getRandomValues){const a=new Uint32Array(1),limit=4294967296-(4294967296%n);do{root.crypto.getRandomValues(a)}while(a[0]>=limit);return a[0]%n;}
 return Math.floor(Math.random()*n);
}
function shuffle(list,rng=randomInt){const a=list.slice();for(let i=a.length-1;i>0;i--){const j=rng(i+1);[a[i],a[j]]=[a[j],a[i]];}return a;}
const defaults={start:1500,salary:200,fee:50,tax:200,tax2:100,park:true,feesToPark:true,interest:10,minBid:5,increment:5,animations:true,sound:false,vibration:false};
function newGame(players,settings={},rng=randomInt){
 check(Array.isArray(players)&&players.length>=2&&players.length<=6,'2–6 Spieler erforderlich.');
 const names=players.map(p=>String(p.name||'').trim());check(names.every(n=>n.length>0&&n.length<=28),'Namen müssen 1–28 Zeichen lang sein.');
 check(new Set(names.map(n=>n.toLowerCase())).size===names.length,'Spielernamen müssen eindeutig sein.');
 const ids=players.map((p,i)=>p.token||tokens[i].id);check(new Set(ids).size===ids.length&&ids.every(id=>tokens.some(t=>t.id===id)),'Bitte unterschiedliche Figuren wählen.');
 const config={...defaults,...settings};
 for(const key of ['start','salary','fee','tax','tax2','minBid','increment'])amount(config[key],key==='start'||key==='minBid'||key==='increment'?1:0);
 check(config.economy===undefined||config.economy==='zurich-v4','Unbekannte Preisversion.');
 check(integer(config.interest,0,100),'Ungültiger Zinssatz.');
 return {version:VERSION,id:'city-'+Date.now()+'-'+randomInt(1000000),settings:config,players:players.map((p,i)=>({id:'p'+(i+1),name:names[i],token:ids[i],balance:config.start,pos:0,detained:false,attempts:0,permits:[],out:false})),properties:Object.fromEntries(board.filter(f=>f.price).map(f=>[f.id,{owner:null,buildings:0,mortgaged:false}])),turn:0,round:1,phase:'roll',doubles:0,extra:false,dice:[1,1],pot:0,houses:32,hotels:12,decks:{event:shuffle(decks.event.map(c=>c.id),rng),post:shuffle(decks.post.map(c=>c.id),rng)},card:null,auction:null,debt:null,history:[],lastMove:null,message:'Das Spiel beginnt am Stadttor.',winner:null,revision:0};
}
const player=(s,id)=>s.players.find(p=>p.id===id);
const active=s=>s.players.filter(p=>!p.out);
const current=s=>s.players[s.turn];
const actor=s=>s.phase==='debt'?player(s,s.debt.queue[0].from):current(s);
const own=(s,p)=>boardFor(s).filter(f=>s.properties[f.id]?.owner===p.id);
const group=(s,id)=>boardFor(s).filter(f=>f.group===id);
const getCard=id=>Object.values(decks).flat().find(c=>c.id===id);
const deckOf=id=>id.startsWith('e-')?'event':'post';
const format=v=>Number(v).toLocaleString('de-CH');
const receive=(s,id,n)=>{if(id==='bank')return;if(id==='park'){check(integer(s.pot+n),'Geldtopf zu gross.');s.pot+=n;return;}const p=player(s,id);check(p&&!p.out,'Empfänger nicht verfügbar.');check(integer(p.balance+n),'Kontobetrag zu gross.');p.balance+=n;};
function log(s,from,to,n,reason){s.history.unshift({id:s.revision+'-'+((s.history[0]?.id?.startsWith(s.revision+'-')?Number(s.history[0].id.split('-')[1])+1:0)),from,to,amount:n,reason,time:new Date().toISOString()});if(s.history.length>500)s.history.length=500;}
function transfer(s,from,to,n,reason){
 amount(n);check(from!==to,'Absender und Empfänger müssen verschieden sein.');
 if(!n)return;
 if(from==='park'){check(s.pot>=n,'Parkplatzbetrag fehlt.');s.pot-=n;}
 else if(from!=='bank'){const p=player(s,from);check(p&&!p.out&&p.balance>=n,'Nicht genug Guthaben.');p.balance-=n;}
 receive(s,to,n);log(s,from,to,n,reason);
}
const feeRecipient=s=>s.settings.park&&s.settings.feesToPark?'park':'bank';
function phaseEnd(s,msg='Du kannst deinen Zug beenden.'){s.phase='end';s.message=msg;}
function detain(s,p){p.pos=inspection;p.detained=true;p.attempts=0;s.extra=false;s.doubles=0;s.lastMove={player:p.id,path:[inspection],jump:true};phaseEnd(s,p.name+' muss zur Kontrollstation.');}
function move(s,p,steps,mode={}){
 const path=[];let pos=p.pos;
 if(steps!==0)for(let i=0;i<Math.abs(steps);i++){pos=(pos+(steps>0?1:39))%40;path.push(pos);if(steps>0&&pos===0&&mode.salary!==false)transfer(s,'bank',p.id,s.settings.salary,'Rundengehalt');}
 p.pos=pos;s.lastMove={player:p.id,path,jump:false};
 return land(s,p,mode);
}
function goTo(s,p,id,mode={}){
 let delta=(id-p.pos+40)%40;if(!delta&&id===0)delta=40;return move(s,p,delta,mode);
}
function rent(s,id,dice=s.dice.reduce((a,b)=>a+b,0),mode={}){
 const f=boardFor(s)[id],q=s.properties[id];if(!q?.owner||q.mortgaged)return 0;
 if(f.type==='street'){
  if(q.buildings)return f.rents[q.buildings];
  return group(s,f.group).every(a=>s.properties[a.id].owner===q.owner)?f.rents[0]*2:f.rents[0];
 }
 const n=board.filter(a=>a.type===f.type&&s.properties[a.id]?.owner===q.owner).length;
 if(f.type==='transit')return [0,24,48,96,192][n]*(mode.transitDouble?2:1);
 return dice*(mode.utilityBonus?12:n===2?9:4);
}
function settle(s,queue,continuation={kind:'end'}){
 const pending=queue.filter(q=>q.amount>0&&q.from!==q.to);
 while(pending.length){
  const q=pending[0]; if(player(s,q.from)?.out){pending.shift();continue;}if(q.to!=='bank'&&q.to!=='park'&&player(s,q.to)?.out){pending.shift();continue;}
  if(q.from!=='bank'&&q.from!=='park'&&player(s,q.from).balance<q.amount){s.phase='debt';s.debt={queue:pending,continuation};s.message='Offene Zahlung: '+format(q.amount)+' von '+player(s,q.from).name+'.';return;}
  transfer(s,q.from,q.to,q.amount,q.reason);pending.shift();
 }
 s.debt=null;complete(s,continuation);
}
function complete(s,c){
 if(s.phase==='finished')return;
 if(c.kind==='release'){const p=player(s,c.player);p.detained=false;p.attempts=0;s.phase='roll';s.message='Freigabe erteilt. Du darfst würfeln.';return;}
 if(c.kind==='releaseMove'){const p=player(s,c.player);p.detained=false;p.attempts=0;move(s,p,c.steps);return;}
 if(c.kind==='end')phaseEnd(s,c.message);
}
function land(s,p,mode={}){
 const f=boardFor(s)[p.pos],q=s.properties[f.id];s.card=null;s.auction=null;
 if(f.price){
  if(!q.owner){s.phase='buy';s.message=f.name+' ist noch frei.';return;}
  if(q.owner===p.id||q.mortgaged){phaseEnd(s,q.mortgaged?'Dieses Grundstück ist belastet.':'Du bist auf deinem eigenen Grundstück.');return;}
  const n=rent(s,f.id,s.dice.reduce((a,b)=>a+b,0),mode);
  settle(s,[{from:p.id,to:q.owner,amount:n,reason:'Miete · '+f.name}],{kind:'end',message:'Miete für '+f.name+': '+format(n)});return;
 }
 if(f.type==='detain'){detain(s,p);return;}
 if(f.type==='event'||f.type==='post'){
  const id=s.decks[f.type].shift();check(id,'Kartenstapel ist leer.');s.card={id,deck:f.type};s.phase='card';s.message='Ziehe eine Karte.';return;
 }
 if(f.type==='tax'||f.type==='tax2'){
  const n=s.settings[f.type];settle(s,[{from:p.id,to:s.settings.park?'park':'bank',amount:n,reason:f.name}],{kind:'end',message:f.name+': '+format(n)});return;
 }
 if(f.type==='park'){if(s.settings.park&&s.pot>0){const n=s.pot;transfer(s,'park',p.id,n,'Freies Parken');phaseEnd(s,'Freies Parken: +'+format(n));}else phaseEnd(s,'Du machst eine Pause im Park.');return;}
 phaseEnd(s,f.type==='visit'?'Nur zu Besuch.':'Du bist am Stadttor.');
}
function applyCard(s){
 check(s.phase==='card'&&s.card,'Keine Karte offen.');const p=current(s),card=getCard(s.card.id),d=s.card.deck;s.card=null;
 if(card.kind==='permit'){p.permits.push(card.id);phaseEnd(s,'Freigabekarte erhalten.');return;}
 s.decks[d].push(card.id);
 const q=(from,to,n)=>({from,to,amount:n,reason:card.title});
 switch(card.kind){
  case 'credit':settle(s,[q('bank',p.id,card.value)]);break;
  case 'pay':settle(s,[q(p.id,feeRecipient(s),card.value)]);break;
  case 'collectEach':settle(s,active(s).filter(a=>a!==p).map(a=>q(a.id,p.id,card.value)));break;
  case 'payEach':settle(s,active(s).filter(a=>a!==p).map(a=>q(p.id,a.id,card.value)));break;
  case 'repair':settle(s,[q(p.id,feeRecipient(s),own(s,p).reduce((n,f)=>{const b=s.properties[f.id].buildings;return n+(b===5?card.extra:b*card.value)},0))]);break;
  case 'move':goTo(s,p,card.value);break;
  case 'back':move(s,p,-card.value,{salary:false});break;
  case 'detain':detain(s,p);break;
  case 'nextTransit':case 'nextUtility':{const type=card.kind==='nextTransit'?'transit':'utility';let n=1;while(board[(p.pos+n)%40].type!==type)n++;move(s,p,n,{transitDouble:type==='transit',utilityBonus:type==='utility'});break;}
  default:fail('Unbekannte Karte.');
 }
}
function endTurn(s){check(s.phase==='end','Beende zuerst die aktuelle Aktion.');if(s.extra&&!current(s).out&&!current(s).detained){s.extra=false;s.phase='roll';s.message='Pasch: Du darfst nochmals würfeln.';return;}
 s.extra=false;s.doubles=0;const old=s.turn;do{s.turn=(s.turn+1)%s.players.length;if(s.turn===0)s.round++;}while(s.players[s.turn].out&&s.turn!==old);s.phase='roll';s.message=current(s).name+' ist am Zug.';}
function buy(s){check(s.phase==='buy','Aktuell kein Kauf.');const p=current(s),f=boardFor(s)[p.pos],q=s.properties[f.id];check(q&&!q.owner,'Nicht verfügbar.');transfer(s,p.id,'bank',f.price,'Kauf · '+f.name);q.owner=p.id;phaseEnd(s,f.name+' gehört jetzt '+p.name+'.');}
function startAuction(s){check(s.phase==='buy','Aktuell keine Auktion.');const f=board[current(s).pos],ids=active(s).map(p=>p.id);s.auction={id:f.id,remaining:ids,turn:ids[0],leader:null,bid:0};s.phase='auction';s.message='Versteigerung · '+f.name;}
function advanceAuction(s,after){const a=s.auction,ids=s.players.map(p=>p.id);const idx=ids.indexOf(after);for(let n=1;n<=ids.length;n++){const c=ids[(idx+n)%ids.length];if(a.remaining.includes(c)&&c!==a.leader){a.turn=c;return;}}
 const f=boardFor(s)[a.id];if(a.leader){transfer(s,a.leader,'bank',a.bid,'Versteigerung · '+f.name);s.properties[a.id].owner=a.leader;phaseEnd(s,player(s,a.leader).name+' gewinnt die Auktion für '+format(a.bid)+'.');}else phaseEnd(s,'Das Grundstück bleibt frei.');s.auction=null;}
const minBid=s=>s.auction?.bid?s.auction.bid+s.settings.increment:s.settings.minBid;
function bid(s,n){check(s.phase==='auction','Keine Versteigerung.');const a=s.auction,p=player(s,a.turn);amount(n,minBid(s));check(p.balance>=n,'Gebot übersteigt das Guthaben.');a.leader=p.id;a.bid=n;advanceAuction(s,p.id);}
function pass(s){check(s.phase==='auction','Keine Versteigerung.');const a=s.auction,id=a.turn;a.remaining=a.remaining.filter(x=>x!==id);advanceAuction(s,id);}
function management(s,id){check(['roll','end','debt'].includes(s.phase),'Schliesse zuerst die Feldaktion ab.');const a=actor(s),q=s.properties[id];check(q&&q.owner===a.id,'Das Grundstück gehört nicht dem aktiven Verwalter.');return [a,boardFor(s)[id],q];}
function build(s,id,adding){const [p,f,q]=management(s,id);check(f.type==='street','Hier kann nicht gebaut werden.');const g=group(s,f.group).map(a=>s.properties[a.id]);check(g.every(a=>a.owner===p.id),'Vollständiges Quartier erforderlich.');
 if(adding){check(g.every(a=>!a.mortgaged),'Belastete Grundstücke blockieren den Ausbau.');check(q.buildings<5&&q.buildings===Math.min(...g.map(a=>a.buildings)),'Gleichmässig bauen (höchstens ein Hotel).');if(q.buildings===4){check(s.hotels>0,'Keine Hotels verfügbar.');transfer(s,p.id,'bank',f.build,'Hotel · '+f.name);s.hotels--;s.houses+=4;}else{check(s.houses>0,'Keine Häuser verfügbar.');transfer(s,p.id,'bank',f.build,'Haus · '+f.name);s.houses--;}q.buildings++;}
 else{check(q.buildings>0&&q.buildings===Math.max(...g.map(a=>a.buildings)),'Gleichmässig verkaufen.');if(q.buildings===5){check(s.houses>=4,'Für den Rückbau sind vier Häuser erforderlich.');s.hotels++;s.houses-=4;}else s.houses++;q.buildings--;transfer(s,'bank',p.id,Math.floor(f.build/2),'Gebäudeverkauf · '+f.name);}
}
function mortgage(s,id,release){const [p,f,q]=management(s,id);if(release){check(q.mortgaged,'Nicht belastet.');transfer(s,p.id,'bank',f.mortgage+Math.ceil(f.mortgage*s.settings.interest/100),'Hypothek lösen · '+f.name);q.mortgaged=false;}else{check(!q.mortgaged,'Bereits belastet.');check(!f.group||group(s,f.group).every(a=>s.properties[a.id].buildings===0),'Zuerst alle Gebäude im Quartier verkaufen.');q.mortgaged=true;transfer(s,'bank',p.id,f.mortgage,'Hypothek · '+f.name);}}
function trade(s,a){
 check(['roll','end','debt'].includes(s.phase),'Handel aktuell nicht möglich.');const p=actor(s),other=player(s,a.other);check(other&&!other.out&&other!==p,'Ungültiger Handelspartner.');
 const list=(v)=>Array.isArray(v)?v:[],give=list(a.give),take=list(a.take),giveCards=list(a.giveCards),takeCards=list(a.takeCards),g=amount(a.cashGive??0),t=amount(a.cashTake??0);
 check(g||t||give.length||take.length||giveCards.length||takeCards.length,'Leeres Angebot.');
 for(const [ids,owner] of [[give,p],[take,other]]){check(new Set(ids).size===ids.length,'Doppelte Grundstücke.');for(const id of ids){const f=boardFor(s)[id],q=s.properties[id];check(q&&q.owner===owner.id,'Eigentum hat sich geändert.');check(!f.group||group(s,f.group).every(x=>s.properties[x.id].buildings===0),'Bebaute Quartiere zuerst räumen.');}}
 for(const [ids,owner] of [[giveCards,p],[takeCards,other]])check(new Set(ids).size===ids.length&&ids.every(id=>owner.permits.includes(id)),'Ungültige Freigabekarte.');
 const fee=ids=>ids.reduce((n,id)=>n+(s.properties[id].mortgaged?Math.ceil(boardFor(s)[id].mortgage*s.settings.interest/100):0),0);
 const pFee=fee(take),oFee=fee(give);check(Number.isSafeInteger(p.balance+t-g)&&Number.isSafeInteger(other.balance+g-t)&&p.balance+t-g>=pFee&&other.balance+g-t>=oFee,'Handel oder Hypothekengebühr nicht finanzierbar.');
 if(g>t)transfer(s,p.id,other.id,g-t,'Handel');if(t>g)transfer(s,other.id,p.id,t-g,'Handel');
 if(pFee)transfer(s,p.id,'bank',pFee,'Hypothekenübernahme');if(oFee)transfer(s,other.id,'bank',oFee,'Hypothekenübernahme');
 give.forEach(id=>s.properties[id].owner=other.id);take.forEach(id=>s.properties[id].owner=p.id);
 p.permits=p.permits.filter(id=>!giveCards.includes(id)).concat(takeCards);other.permits=other.permits.filter(id=>!takeCards.includes(id)).concat(giveCards);
 log(s,p.id,other.id,0,'Besitzhandel');s.message='Handel abgeschlossen.';
}
function bankrupt(s){
 check(s.phase==='debt','Keine offene Schuld.');const d=s.debt,p=player(s,d.queue[0].from),creditor=player(s,d.queue[0].to);check(p&&!p.out,'Ungültiger Schuldner.');
 // Liquidate buildings without requiring temporary replacement houses, then settle as far as possible.
 for(const f of own(s,p)){const q=s.properties[f.id];if(q.buildings){const b=q.buildings;if(b===5)s.hotels++;else s.houses+=b;transfer(s,'bank',p.id,Math.floor(f.build/2)*b,'Gebäude liquidiert · '+f.name);q.buildings=0;}}
 if(p.balance>=d.queue[0].amount){settle(s,d.queue,d.continuation);return;}
 const to=creditor&&!creditor.out?creditor.id:d.queue[0].to;
 if(p.balance)transfer(s,p.id,to,p.balance,'Insolvenz');
 for(const f of own(s,p)){const q=s.properties[f.id];q.owner=creditor&&!creditor.out?creditor.id:null;if(!q.owner)q.mortgaged=false;}
 for(const id of p.permits){if(creditor&&!creditor.out)creditor.permits.push(id);else s.decks[deckOf(id)].push(id);}p.permits=[];p.out=true;p.detained=false;
 log(s,p.id,to,0,'Ausgeschieden');s.debt=null;
 if(active(s).length===1){s.phase='finished';s.winner=active(s)[0].id;s.message=active(s)[0].name+' gewinnt die Stadt!';return;}
 if(p===current(s)){s.extra=false;phaseEnd(s,p.name+' ist ausgeschieden.');endTurn(s);return;}
 settle(s,d.queue.filter(q=>q.from!==p.id&&q.to!==p.id),d.continuation);
}
function roll(s,dice){
 check(s.phase==='roll','Aktuell kann nicht gewürfelt werden.');check(Array.isArray(dice)&&dice.length===2&&dice.every(n=>integer(n,1,6)),'Ungültige Würfel.');
 const p=current(s);s.dice=dice.slice();const doubles=dice[0]===dice[1],steps=dice[0]+dice[1];
 if(p.detained){s.extra=false;s.doubles=0;if(doubles){p.detained=false;p.attempts=0;move(s,p,steps);}else if(++p.attempts>=3){settle(s,[{from:p.id,to:feeRecipient(s),amount:s.settings.fee,reason:'Kontrollgebühr'}],{kind:'releaseMove',player:p.id,steps});}else phaseEnd(s,'Kontrolle: Versuch '+p.attempts+' von 3.');return;}
 s.extra=doubles;s.doubles=doubles?s.doubles+1:0;if(s.doubles>=3){detain(s,p);return;}move(s,p,steps);
}
function validate(s){
 check(s&&s.version===VERSION&&Array.isArray(s.players)&&s.players.length>=2&&s.players.length<=6,'Ungültiger Spielstand.');
 check(s.settings&&typeof s.settings==='object'&&integer(s.revision)&&integer(s.round,1)&&Array.isArray(s.history)&&s.history.length<=500,'Ungültige Spieldaten.');
 for(const k of ['start','salary','fee','tax','tax2','minBid','increment'])check(integer(s.settings[k],['start','minBid','increment'].includes(k)?1:0),'Ungültige Einstellungen.');
 check(s.settings.economy===undefined||s.settings.economy==='zurich-v4','Unbekannte Preisversion.');
 check(integer(s.settings.interest,0,100)&&Array.isArray(s.dice)&&s.dice.length===2&&s.dice.every(v=>integer(v,1,6))&&integer(s.doubles,0,2),'Ungültige Würfeldaten.');
 check(new Set(s.players.map(p=>p.id)).size===s.players.length&&new Set(s.players.map(p=>p.token)).size===s.players.length&&s.players.every(p=>typeof p.id==='string'&&typeof p.name==='string'&&p.name.trim()&&p.name.length<=28&&tokens.some(t=>t.id===p.token)&&Array.isArray(p.permits)&&integer(p.attempts,0,3)&&typeof p.out==='boolean'&&typeof p.detained==='boolean'),'Ungültige Spieler.');
 check(s.properties&&Object.keys(s.properties).length===board.filter(f=>f.price).length&&s.decks&&Array.isArray(s.decks.event)&&Array.isArray(s.decks.post),'Ungültige Grundstücke oder Stapel.');
 check(['roll','buy','card','auction','debt','end','finished'].includes(s.phase),'Ungültige Spielphase.');
 check(integer(s.turn,0,s.players.length-1)&&integer(s.pot)&&integer(s.houses,0,32)&&integer(s.hotels,0,12),'Ungültiger Spielstand.');
 check(s.players.every(p=>integer(p.balance)&&integer(p.pos,0,39)),'Ungültiges Konto.');
 check(board.filter(f=>f.price).every(f=>{const q=s.properties[f.id];return q&&integer(q.buildings,0,5)&&(!q.owner||s.players.some(p=>p.id===q.owner&&!p.out))&&(!q.mortgaged||!q.buildings);}), 'Ungültiges Grundstück.');
 const all=Object.values(s.properties);check(s.houses+all.reduce((n,q)=>n+(q.buildings===5?0:q.buildings),0)===32&&s.hotels+all.filter(q=>q.buildings===5).length===12,'Gebäudebestand stimmt nicht.');
 for(const key of ['event','post']){const actual=[...s.decks[key],...s.players.flatMap(p=>p.permits.filter(id=>deckOf(id)===key)),...(s.card?.deck===key?[s.card.id]:[])];check(actual.length===16&&new Set(actual).size===16&&actual.every(id=>decks[key].some(c=>c.id===id)),'Kartenstapel beschädigt.');}
 if(s.phase==='debt')check(s.debt?.queue?.length>0&&s.debt.queue.every(q=>player(s,q.from)&&!player(s,q.from).out&&(['bank','park'].includes(q.to)||player(s,q.to))&&integer(q.amount,1))&&['end','release','releaseMove'].includes(s.debt.continuation?.kind),'Schuld fehlt.');
 if(s.phase==='auction')check(s.auction?.remaining?.length>0&&s.auction.remaining.includes(s.auction.turn)&&s.properties[s.auction.id]&&!s.properties[s.auction.id].owner&&integer(s.auction.bid),'Auktion fehlt.');
 if(s.phase==='card')check(s.card,'Karte fehlt.');
 return true;
}
function dispatch(previous,a){
 const s=copy(previous);s.revision++;s.lastMove=null;check(s.phase!=='finished','Das Spiel ist beendet.');
 switch(a.type){
  case 'ROLL':roll(s,a.dice);break;
  case 'BUY':buy(s);break;
  case 'DECLINE':startAuction(s);break;
  case 'BID':bid(s,a.amount);break;
  case 'PASS':pass(s);break;
  case 'CARD':applyCard(s);break;
  case 'END':endTurn(s);break;
  case 'RELEASE_PAY':{const p=current(s);check(s.phase==='roll'&&p.detained,'Nicht in der Kontrollstation.');settle(s,[{from:p.id,to:feeRecipient(s),amount:s.settings.fee,reason:'Kontrollgebühr'}],{kind:'release',player:p.id});break;}
  case 'RELEASE_CARD':{const p=current(s);check(s.phase==='roll'&&p.detained&&p.permits.length,'Keine Freigabekarte verfügbar.');const id=p.permits.shift();s.decks[deckOf(id)].push(id);p.detained=false;p.attempts=0;s.message='Freigabekarte verwendet.';break;}
  case 'BUILD':build(s,a.id,true);break;
  case 'SELL':build(s,a.id,false);break;
  case 'MORTGAGE':mortgage(s,a.id,false);break;
  case 'REDEEM':mortgage(s,a.id,true);break;
  case 'TRADE':trade(s,a);break;
  case 'PAY_DEBT':check(s.phase==='debt','Keine Schuld.');check(player(s,s.debt.queue[0].from).balance>=s.debt.queue[0].amount,'Noch nicht genug Guthaben.');settle(s,s.debt.queue,s.debt.continuation);break;
  case 'BANKRUPT':bankrupt(s);break;
  case 'TRANSFER':{check(['roll','end','debt'].includes(s.phase),'Aktuell nicht möglich.');const p=actor(s);const other=player(s,a.to);check(other&&!other.out&&other!==p,'Empfänger ungültig.');transfer(s,p.id,other.id,amount(a.amount,1),'Freiwillige Zahlung');break;}
  default:fail('Unbekannte Aktion.');
 }
 validate(s);return s;
}
function managementPreview(previous,a){
 const s=copy(previous);
 check(['BUILD','SELL','MORTGAGE','REDEEM'].includes(a.type),'Keine Bauaktion.');
 if(a.type==='BUILD'||a.type==='SELL')build(s,a.id,a.type==='BUILD');else mortgage(s,a.id,a.type==='REDEEM');
 return s;
}
const api={managementPreview,VERSION,defaults,newGame,dispatch,validate,randomInt,shuffle,player,active,current,actor,own,rent,minBid,getCard,format};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.CityEngine=api;
})(typeof globalThis!=='undefined'?globalThis:this);

