'use strict';
const B=window.Bank,D=B.VALUES,ASC=[...D].reverse(),app=document.getElementById('app'),status=document.getElementById('saveStatus');
const KEY='spielbank.v1',PHOTO_KEY='spielbank.photos.v1',OPT_KEY='spielbank.options.v1';
const colors=['#427b64','#366aa2','#b86643','#915cab','#b68b31','#437e83','#b94d69','#5a666c'];
const noteColors={1:'#e5e5e1',5:'#f1dbc7',10:'#cce4f4',20:'#d4e8c8',50:'#e4d7ef',100:'#dfc9b7',500:'#f3d49b'};
const avatars=['●','◆','★','▲','■','♥','✿','☀','♟','☾','✦','⬟'];
const fmt=n=>typeof n==='bigint'?n.toLocaleString('de-CH'):Number(n).toLocaleString('de-CH');
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safeColor=c=>/^#[0-9a-f]{6}$/i.test(c)?c:'#427b64';
const num=(v,max=B.MAX_AMOUNT)=>/^\d+$/.test(String(v))&&Number.isSafeInteger(Number(v))&&Number(v)<=max?Number(v):NaN;
let state=null,photos={},sound=false,storageOK=true,storageWarning='',tab='accounts',setup=null,draft=null,cashDraft={type:'cashIn',notes:B.zero()},noticeTimer,animationTimer;
let actionPlayer=null,bankSection='accounts',historyFilter='all',cardDraft=null,actionLocked=false,dialogPending=false;
function read(key,fallback){try{const v=localStorage.getItem(key);return v?JSON.parse(v):fallback}catch{storageOK=false;storageWarning='Speichern oder Laden nicht möglich.';return fallback}}
const loaded=read(KEY,null);const needsMigration=!!loaded&&(loaded.cashUnlimited===undefined||loaded.pot===undefined||!loaded.rules||loaded.properties===undefined);
if(B.validState(loaded)){state=B.migrate(loaded);}else if(loaded){storageWarning='Ein gespeichertes Spiel ist beschädigt.';storageOK=false}
const photoRaw=read(PHOTO_KEY,{});if(photoRaw&&typeof photoRaw==='object')for(const v of D){if(typeof photoRaw[v]==='string'&&photoRaw[v].startsWith('data:image/jpeg;base64,'))photos[v]=photoRaw[v]}
sound=!!read(OPT_KEY,{}).sound;
function updateStatus(){status.textContent=storageOK?'Lokal gespeichert':(storageWarning||'Nicht gespeichert');status.title=storageOK?'Daten bleiben in diesem Browser':status.textContent;document.getElementById('soundToggle').setAttribute('aria-pressed',String(sound))}
function write(key,value){try{localStorage.setItem(key,JSON.stringify(value));storageOK=true;storageWarning='';updateStatus();return true}catch{storageOK=false;storageWarning='Speichern fehlgeschlagen';updateStatus();toast('Speicher voll oder gesperrt. Änderungen sind nur in dieser Sitzung verfügbar.');return false}}
function persist(){write(KEY,state)}
function toast(message){const n=document.getElementById('notice');n.textContent=message;n.hidden=false;clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>n.hidden=true,3200)}
function freshDraft(type='transfer',id=actionPlayer||state?.players[0]?.id){
 const other=state?.players.find(p=>p.id!==id)?.id||'bank';
 return {type,player:id,from:id,to:other,mode:'notes',amount:'',notes:B.zero(),reason:''};
}
function newSetup(){if(state)return {players:state.players.map(p=>({...p,balance:1500})),stock:{...state.stock},preset:'1500',cashUnlimited:state.cashUnlimited};return {players:Array.from({length:4},(_,i)=>({id:'p'+(i+1),name:'Spieler '+(i+1),color:colors[i],avatar:avatars[i],balance:1500})),stock:B.zero(),preset:'1500',cashUnlimited:true}}
function photo(v){const x=photos[v];return typeof x==='string'&&x.startsWith('data:image/jpeg;base64,')?x:null}
function noteVisual(v,click=false){const content=photo(v)?'<img alt="Eigenes Foto: '+v+'" src="'+esc(photo(v))+'"><span class="note-number">'+v+'</span>':String(v);return click?'<button type="button" class="note-visual" style="--note:'+noteColors[v]+'" data-add="'+v+'" aria-label="'+v+' hinzufügen">'+content+'</button>':'<div class="note-visual" style="--note:'+noteColors[v]+'">'+content+'</div>'}
const bankLabel=id=>id==='bank'?'Bank':id==='pot'?'Freier Parkplatz':id==='cash'?'Bargeld':id==='all'?'Alle Mitspieler':state.players.find(p=>p.id===id)?.name||'Konto';
function options(selected,bank=false){return [...(bank?[{id:'bank',name:'Bank'}]:[]),...state.players].map(p=>'<option value="'+esc(p.id)+'" '+(p.id===selected?'selected':'')+'>'+esc(p.name)+'</option>').join('')}
function field(label,control){return '<label class="field">'+label+control+'</label>'}
function input(label,name,value,max=B.MAX_AMOUNT,min=0){return field(label,'<input type="number" inputmode="numeric" step="1" min="'+min+'" max="'+max+'" data-field="'+name+'" value="'+esc(value)+'">')}
function select(label,name,value,bank=false){return field(label,'<select data-field="'+name+'">'+options(value,bank)+'</select>')}
function setupView(){
 const s=setup;
 app.innerHTML='<section class="setup"><div class="topbar"><div><p class="eyebrow">Neues Spiel</p><h1>Spiel einrichten</h1><p class="sub">Papiergeld und elektronische Konten bleiben getrennt.</p></div>'+(state?'<button class="secondary" data-action="resume">Spiel fortsetzen</button>':'')+'</div><div class="card"><div class="section-head"><h2>Spieler</h2><label class="field" style="margin:0">Anzahl <select data-setup="count" aria-label="Spieleranzahl">'+Array.from({length:7},(_,i)=>'<option '+(s.players.length===i+2?'selected':'')+'>'+(i+2)+'</option>').join('')+'</select></label></div><div class="field-row">'+field('Elektronisches Startguthaben','<select data-setup="preset"><option value="0" '+(s.preset==='0'?'selected':'')+'>0 – Start mit Papiergeld</option><option value="1500" '+(s.preset==='1500'?'selected':'')+'>1’500 – Standard</option><option value="custom" '+(s.preset==='custom'?'selected':'')+'>Individuell pro Spieler</option></select>')+'</div><p class="amount-help">Wenn ihr bereits Papiergeld ausgeteilt habt, wählt 0. Die elektronische Bank hat immer unbegrenztes Spielgeld.</p><div class="setup-grid">'+s.players.map((p,i)=>'<div class="setup-player">'+field('Name','<input maxlength="40" data-player="'+i+'" data-key="name" value="'+esc(p.name)+'">')+field('Farbe','<input type="color" data-player="'+i+'" data-key="color" value="'+safeColor(p.color)+'">')+field('Symbol','<select data-player="'+i+'" data-key="avatar">'+avatars.map(a=>'<option '+(a===p.avatar?'selected':'')+'>'+a+'</option>').join('')+'</select>')+(s.preset==='custom'?'<div class="start-field">'+field('Startguthaben','<input type="number" min="0" max="'+B.MAX_AMOUNT+'" inputmode="numeric" data-player="'+i+'" data-key="balance" value="'+esc(p.balance)+'">')+'</div>':'')+'</div>').join('')+'</div></div><div class="card"><div class="section-head"><h2>Bargeld in der Bank</h2></div>'+field('Bargeldmodus','<select data-setup="cash-mode"><option value="unlimited" '+(s.cashUnlimited?'selected':'')+'>Unbegrenzt – ohne Scheinlimit</option><option value="tracked" '+(!s.cashUnlimited?'selected':'')+'>Physische Scheine zählen</option></select>')+(s.cashUnlimited?'<p class="amount-help">Bei Abhebungen werden die benötigten Scheine angezeigt. Echtes Papiergeld müsst ihr am Tisch bereitstellen.</p>':'<button class="text-button" data-action="clear-stock">Auf 0 setzen</button><div class="stock-settings">'+ASC.map(v=>'<label class="field">'+noteVisual(v)+'<span class="sr-only">Anzahl '+v+'</span><input type="number" min="0" max="'+B.MAX_COUNT+'" inputmode="numeric" data-stock="'+v+'" value="'+esc(s.stock[v])+'"></label>').join('')+'</div><div class="total"><span>Physischer Bankbestand</span><strong id="setupTotal">'+fmt(B.sum(s.stock))+'</strong></div>')+'</div><div class="error" id="setupError" role="alert"></div><div class="setup-footer"><button class="primary" data-action="start">Spiel starten</button></div></section>';
}
const stockLimit=v=>state.cashUnlimited?B.MAX_COUNT:state.stock[v];
function metric(label,value){return '<div class="metric"><span class="metric-label">'+label+'</span><strong class="metric-value">'+(value===Infinity?'∞':fmt(value))+'</strong></div>'}
const QUICK={
 go:{label:'Über Los',reason:'Über Los',type:'transfer',direction:'in',symbol:'↗'},
 jail:{label:'Gefängnisgebühr',reason:'Gefängnisgebühr',type:'potIn',direction:'out',symbol:'▣'},
 income:{label:'Einkommenssteuer',reason:'Einkommenssteuer',type:'potIn',direction:'out',symbol:'−'},
 luxury:{label:'Zusatzsteuer',reason:'Zusatzsteuer',type:'potIn',direction:'out',symbol:'−'}
};
const CARD_MODES={
 bankIn:'Von der Bank erhalten',bankOut:'An die Bank bezahlen',
 potIn:'In den Parkplatz einzahlen',playerOut:'An einen Spieler bezahlen',playerIn:'Von einem Spieler erhalten',
 batchOut:'An jeden Mitspieler bezahlen',batchIn:'Von jedem Mitspieler erhalten'
};
function ensureActions(){
 if(!state.players.some(p=>p.id===actionPlayer))actionPlayer=state.players.some(p=>p.id===state.activePlayer)?state.activePlayer:state.players[0].id;
 if(!cardDraft)cardDraft={mode:'potIn',other:state.players.find(p=>p.id!==actionPlayer)?.id,amount:'',reason:''};
 if(cardDraft.other===actionPlayer||!state.players.some(p=>p.id===cardDraft.other))cardDraft.other=state.players.find(p=>p.id!==actionPlayer)?.id;
}
function choosePlayer(id,reset=true){
 if(!state.players.some(p=>p.id===id))return false;
 const changed=actionPlayer!==id;actionPlayer=id;state.activePlayer=id;
 if(changed){
  propertySelected=null;
  if(reset){const mode=draft?.type||'transfer';draft=freshDraft(mode,id);if(cardDraft){cardDraft.amount='';cardDraft.reason=''}}
  ensureActions();persist();
 }
 return changed;
}
function playerCards(){
 ensureActions();
 return '<section class="player-picker" aria-label="Aktuellen Spieler wählen"><div class="picker-heading"><h2>Spieler</h2><span id="activePlayerName" class="active-player-name">'+esc(bankLabel(actionPlayer))+' ausgewählt</span></div><div class="players">'+state.players.map(p=>{
  const props=(state.properties||[]).filter(x=>x.owner===p.id),pledged=props.filter(x=>x.mortgaged),debt=pledged.reduce((sum,x)=>sum+BigInt(B.releaseCost(x)),0n);
  return '<button type="button" class="player '+(actionPlayer===p.id?'selected':'')+'" id="account-'+esc(p.id)+'" data-player-select="'+esc(p.id)+'" aria-pressed="'+(actionPlayer===p.id)+'" style="--player:'+safeColor(p.color)+'"><span class="player-head"><span class="avatar">'+esc(p.avatar)+'</span><span class="player-name">'+esc(p.name)+'</span><span class="selected-check" aria-hidden="true">✓</span></span><span class="player-balance">'+fmt(p.balance)+'</span><span class="player-details">'+props.length+' Grundstück'+(props.length===1?'':'e')+(pledged.length?' · '+pledged.length+' Pfand · '+fmt(debt)+' offen':'')+'</span></button>';
 }).join('')+'</div></section>';
}
function bankNav(){
 return '<div class="bank-subnav"><button data-bank-section="accounts" aria-pressed="'+(bankSection==='accounts')+'" class="'+(bankSection==='accounts'?'active':'')+'">Kontozahlungen</button><button data-tab="cash" aria-pressed="'+(bankSection==='cash')+'" class="'+(bankSection==='cash'?'active':'')+'">Bargeldkasse</button><span>Bankgeld <b>∞</b></span></div>';
}
function parkingBanner(){
 return '<section class="parking-banner" aria-label="Freier Parkplatz"><div class="parking-title"><span class="parking-icon" aria-hidden="true">P</span><div><h2>Freier Parkplatz</h2><small>Steuern &amp; Gebühren · Hausregel</small></div></div><div class="parking-value"><span>Gesammeltes Spielgeld</span><strong>'+fmt(state.pot)+'</strong></div><button class="parking-link" data-tab="actions">Freies Parken →</button></section>';
}
function parkingView(){
 return '<section class="card" id="parkingPanel"><div class="section-head"><h2>Parkplatz · manuelle Buchung</h2><strong>'+fmt(state.pot)+'</strong></div><p class="sub">Beliebige Abgabe oder Papiergeld aus der Mitte buchen. Bargeld wird in die Bankkasse gelegt bzw. aus ihr entnommen.</p><div class="field-row"><label class="field">Zahler / Gewinner<select id="potAccount"><option value="cash">Papiergeld</option>'+options(actionPlayer,false)+'</select></label>'+input('Betrag für Einzahlung','potAmount','',B.MAX_AMOUNT,1).replace('data-field="potAmount"','id="potAmount"')+'</div><p class="amount-help" id="potPreview"></p><p class="error" id="potError" role="alert"></p><div class="field-row"><button class="secondary" data-action="pot-in" data-money>Einzahlen</button><button class="primary" data-action="pot-out" data-money '+(!state.pot?'disabled':'')+'>Gesamten Topf auszahlen</button></div></section>';
}
function quickView(){
 ensureActions();
 return '<section class="card" id="quickPanel"><div class="section-head"><h2>Spielzüge</h2><span class="muted">'+esc(bankLabel(actionPlayer))+'</span></div><div class="quick-actions">'+Object.entries(QUICK).map(([k,q])=>'<button class="quick-tile" data-game-action="'+k+'" data-money><span class="quick-symbol" aria-hidden="true">'+q.symbol+'</span><span><b>'+q.label+'</b><small>'+(q.direction==='in'?'Bank → Konto':'Konto → Parkplatz')+'</small></span><strong class="'+(q.direction==='in'?'positive':'negative')+'">'+(q.direction==='in'?'+':'−')+fmt(state.rules[k])+'</strong></button>').join('')+'<button class="quick-tile park-claim" data-game-action="park" data-money '+(!state.pot?'disabled':'')+'><span class="quick-symbol" aria-hidden="true">P</span><span><b>Freier Parkplatz</b><small>Gesamten Topf erhalten</small></span><strong>+'+fmt(state.pot)+'</strong></button></div><p id="quickError" class="error" role="alert"></p><details class="rules-details"><summary>Standardbeträge ändern</summary><div class="rule-fields">'+Object.entries(QUICK).map(([k,q])=>field(q.label,'<input type="number" min="1" step="1" inputmode="numeric" data-rule="'+k+'" value="'+state.rules[k]+'">')).join('')+'</div><button class="secondary" data-action="save-rules">Beträge speichern</button><p id="rulesError" class="error" role="alert"></p></details></section>';
}
function cardView(){
 ensureActions();
 return '<section class="card" id="cardPanel"><div class="section-head"><h2>Karten &amp; Gruppen</h2></div><p class="sub">Für Ereigniskarten, Gemeinschaftskarten, Miete und Zahlungen an alle.</p>'+field('Aktion','<select id="cardMode">'+Object.entries(CARD_MODES).map(([k,v])=>'<option value="'+k+'" '+(cardDraft.mode===k?'selected':'')+'>'+v+'</option>').join('')+'</select>')+
 '<div id="cardOtherWrap" '+(!['playerOut','playerIn'].includes(cardDraft.mode)?'hidden':'')+'>'+field('Anderer Spieler','<select id="cardOther">'+state.players.filter(p=>p.id!==actionPlayer).map(p=>'<option value="'+esc(p.id)+'" '+(p.id===cardDraft.other?'selected':'')+'>'+esc(p.name)+'</option>').join('')+'</select>')+'</div>'+
 field('Betrag (pro Spieler bei Gruppen)','<input type="number" step="1" min="1" inputmode="numeric" id="cardAmount" value="'+esc(cardDraft.amount)+'">')+
 field('Zahlungsgrund (optional)','<input id="cardReason" maxlength="120" placeholder="z. B. Miete oder Reparatur" value="'+esc(cardDraft.reason)+'">')+
 '<div class="total"><span id="cardSummary">Gesamtbetrag</span><strong id="cardTotal">—</strong></div><p class="amount-help" id="cardPreview"></p><p class="error" id="cardError" role="alert"></p><button id="cardSubmit" class="primary wide" data-action="card-submit" data-money>Zahlung bestätigen</button></section>';
}
function actionsView(){
 return '<div class="actions-layout parking-page">'+quickView()+parkingView()+'</div>';
}
function cardRequest(){
 const p=actionPlayer,o=cardDraft.other,amount=num(cardDraft.amount),reason=cardDraft.reason.trim()||'Kartenzahlung';
 const pair={bankIn:['transfer','bank',p],bankOut:['transfer',p,'bank'],potIn:['potIn',p,'pot'],playerOut:['transfer',p,o],playerIn:['transfer',o,p],batchOut:['batchOut',p,'all'],batchIn:['batchIn','all',p]}[cardDraft.mode];
 const [type,from,to]=pair;
 return {type,from,to,amount,reason};
}
function refreshCard(){
 const button=document.getElementById('cardSubmit');if(!button)return;
 const r=cardRequest(),batch=r.type.startsWith('batch'),count=batch?state.players.length-1:1,total=r.amount*count;
 document.getElementById('cardOtherWrap').hidden=!['playerOut','playerIn'].includes(cardDraft.mode);
 document.getElementById('cardTotal').textContent=Number.isSafeInteger(total)?fmt(total):'—';
 document.getElementById('cardSummary').textContent=batch?count+' Mitspieler · Gesamtbetrag':'Gesamtbetrag';
 document.getElementById('cardPreview').textContent=bankLabel(r.from)+' → '+bankLabel(r.to)+(batch&&Number.isFinite(r.amount)?' · '+fmt(r.amount)+' je Mitspieler':'');
 let error='';try{B.transact(state,r)}catch(e){error=e.message}
 document.getElementById('cardError').textContent=cardDraft.amount===''?'':error;button.disabled=!!error||actionLocked;
}
function manualParkingRequest(out){
 const account=document.getElementById('potAccount').value,physical=account==='cash';
 const amount=out?state.pot:num(document.getElementById('potAmount').value,physical?B.MAX_CASH_AMOUNT:B.MAX_AMOUNT);
 const notes=physical&&Number.isSafeInteger(amount)&&amount<=B.MAX_CASH_AMOUNT?(out&&!state.cashUnlimited?B.allocate(amount,state.stock):B.makeNotes(amount)):B.zero();
 if(!notes)throw new Error('Nicht genügend passende Scheine in der Bank.');
 return {type:out?'potOut':'potIn',from:out?'pot':account,to:out?account:'pot',amount,notes,reason:out?'Freier Parkplatz':'Manuelle Abgabe'};
}
function refreshParking(){
 const el=document.getElementById('potAccount');if(!el)return;
 const input=document.getElementById('potAmount');input.max=el.value==='cash'?B.MAX_CASH_AMOUNT:B.MAX_AMOUNT;
 const r=manualParkingRequest(false);
 let preview='Auszahlung: '+fmt(state.pot)+' an '+bankLabel(el.value);
 if(el.value==='cash'){
  if(Number.isFinite(r.amount)&&r.amount>0)preview='Einzuzahlende Scheine: '+notesText(r.notes)+'. '+preview;
  if(state.pot>0&&state.pot<=B.MAX_CASH_AMOUNT){const payout=state.cashUnlimited?B.makeNotes(state.pot):B.allocate(state.pot,state.stock);preview+=' · '+(payout?notesText(payout):'Nicht genügend passende Scheine.')}
 }
 document.getElementById('potPreview').textContent=preview;
}
function refreshActionButtons(){
 if(actionLocked)document.querySelectorAll('[data-money]').forEach(b=>b.disabled=true);
 refreshCard();
}
function commitAction(request,message,resetCard=false){
 if(actionLocked)return false;
 const coords={from:locationFor(request.from),to:locationFor(request.to)};
 const next=B.transact(state,request);state=next;
 if(resetCard)cardDraft.amount='';
 actionLocked=true;setTimeout(()=>{actionLocked=false;if(!setup&&(tab==='actions'||tab==='accounts')){document.querySelectorAll('[data-money]').forEach(b=>b.disabled=(b.dataset.gameAction==='park'||b.dataset.action==='pot-out')&&!state.pot);refreshCard()}},650);
 
 persist();render();animate(next.history.at(-1),coords);playSound();toast(message+' · '+fmt(next.history.at(-1).amount));return true;
}
function dashboard(){
 if(bankSection==='cash')return bankNav()+cashView();
 return bankNav()+'<div class="bank-layout"><section class="card action-card" id="transactionPanel">'+transactionView()+'</section><section class="bank-side">'+quickView()+cardView()+'</section></div>';
}
const types={deposit:'Einzahlen',withdraw:'Abheben',transfer:'Überweisen'};
const PROPERTY_LABELS={propertyRegister:'Grundstück erfassen',propertyBuy:'Grundstück kaufen',propertyMortgage:'Verpfänden',propertyRelease:'Pfand auflösen',propertyTrade:'Grundstück verkaufen',houseBuy:'Haus kaufen',houseSell:'Haus verkaufen',hotelBuy:'Hotel bauen',hotelSell:'Hotel zu vier Häusern zurückbauen',buildingsSell:'Alle Gebäude verkaufen'};
const labels={...PROPERTY_LABELS,...types,cashIn:'Bargeld an Bank',cashOut:'Bargeld von Bank',potIn:'Steuer an freien Parkplatz',potOut:'Freier Parkplatz',batchOut:'An alle Mitspieler',batchIn:'Von allen Mitspielern'};
function transactionView(){
 const t=draft;
 let body='<div class="action-tabs">'+Object.entries(types).map(([k,v])=>'<button class="'+(t.type===k?'active':'')+'" data-quick="'+k+'" data-id="'+esc(actionPlayer)+'" aria-pressed="'+(t.type===k)+'">'+v+'</button>').join('')+'</div>';
 if(t.type==='transfer'){
  body+='<div class="payment-shortcuts"><button class="secondary" data-transfer-mode="send">Geld senden</button><button class="secondary" data-transfer-mode="bankIn">Von Bank erhalten</button><button class="secondary" data-transfer-mode="bankOut">An Bank zahlen</button></div><div class="field-row">'+select('Von Konto','from',t.from,true)+select('An Konto','to',t.to,true)+'</div>'+input('Betrag','amount',t.amount,B.MAX_AMOUNT,1)+field('Verwendungszweck (optional)','<input data-field="reason" maxlength="120" placeholder="z. B. Miete" value="'+esc(t.reason)+'">');
  body+='<div class="breakdown"><button class="secondary" data-action="rent">Miete</button></div>';
 }else{
  body+=select(t.type==='deposit'?'Auf Konto':'Von Konto','player',t.player);
  body+='<div class="mode"><button data-mode="notes" class="'+(t.mode==='notes'?'active':'')+'">Scheine auswählen</button><button data-mode="amount" class="'+(t.mode==='amount'?'active':'')+'">Betrag eingeben</button></div>';
  if(t.mode==='notes')body+='<div class="notes">'+ASC.map(v=>'<div class="note">'+noteVisual(v,true)+'<div class="note-count"><button data-delta="-1" data-value="'+v+'" aria-label="'+v+' entfernen">−</button><input type="number" inputmode="numeric" min="0" max="'+(t.type==='withdraw'?stockLimit(v):B.MAX_COUNT)+'" data-note="'+v+'" value="'+t.notes[v]+'" aria-label="Anzahl '+v+'"><button data-delta="1" data-value="'+v+'" aria-label="'+v+' hinzufügen">+</button></div><span class="stock-caption">'+(state.cashUnlimited?'∞':fmt(state.stock[v]))+' in der Bank</span></div>').join('')+'</div>';
  else body+=input(t.type==='deposit'?'Einzahlungsbetrag':'Abhebungsbetrag','amount',t.amount,B.MAX_CASH_AMOUNT,1)+'<p class="amount-help">'+(t.type==='deposit'?'Vorschlag für die einzuzahlenden Scheine. Prüfe, dass du genau diese Scheine in die Bank legst.':(state.cashUnlimited?'Die passenden Scheine werden frei berechnet. Bitte Papiergeld am Tisch bereitstellen.':'Die passenden Scheine werden aus dem vorhandenen Bankbestand berechnet.'))+'</p><div id="breakdown" class="breakdown"></div>';
 }
 body+='<div class="total"><span>'+types[t.type]+'</span><strong id="transactionTotal">0</strong></div><p id="transactionError" class="error" role="alert"></p><button class="primary wide submit" data-action="submit" id="submitButton">'+({deposit:'Einzahlung bestätigen',withdraw:'Abhebung bestätigen',transfer:'Jetzt überweisen'}[t.type])+'</button>';
 return '<div class="section-head"><h2>Transaktion</h2><span class="muted">'+esc(bankLabel(actionPlayer))+'</span></div>'+body;
}
function notesText(notes){return ASC.filter(v=>notes?.[v]>0).map(v=>fmt(notes[v])+' × '+v).join(' · ')}
function derive(){
 const t=draft;
 let amount=t.type==='transfer'||t.mode==='amount'?num(t.amount,t.type==='transfer'?B.MAX_AMOUNT:B.MAX_CASH_AMOUNT):B.sum(t.notes),notes=B.zero();
 let error='';
 if(t.type!=='transfer'){
  if(t.mode==='notes'){
   notes={...t.notes};
   if(D.some(v=>!Number.isSafeInteger(notes[v])||notes[v]<0||notes[v]>B.MAX_COUNT))error='Ungültige Scheinanzahl.';
  }else if(Number.isFinite(amount)){
   notes=t.type==='deposit'||state.cashUnlimited?B.makeNotes(amount):B.allocate(amount,state.stock);
   if(!notes&&amount>0)error='Der Bank fehlen passende Scheine für diesen Betrag.';
  }
 }
 if(!Number.isFinite(amount)||amount<1||amount>(t.type==='transfer'?B.MAX_AMOUNT:B.MAX_CASH_AMOUNT))error=error||(t.type==='transfer'?'Bitte einen positiven ganzzahligen Betrag eingeben.':'Bitte einen Bargeldbetrag zwischen 1 und 1’000’000 wählen.');
 if(t.type==='transfer'&&t.from===t.to)error='Bitte zwei verschiedene Konten wählen.';
 const from=t.type==='deposit'?'cash':t.type==='withdraw'?t.player:t.from,to=t.type==='withdraw'?'cash':t.type==='deposit'?t.player:t.to;
 if(!error){
  try{B.transact(state,{type:t.type,from,to,amount,notes,reason:t.reason})}catch(e){error=e.message}
 }
 return {amount,notes,error,request:{type:t.type,from,to,amount,notes,reason:t.reason}};
}
function refreshTransaction(){
 if(tab!=='accounts'||setup)return;
 const d=derive(),total=document.getElementById('transactionTotal');
 if(!total)return;
 total.textContent=Number.isFinite(d.amount)?fmt(d.amount):'—';
 document.getElementById('transactionError').textContent=(draft.amount===''&&draft.type==='transfer')?'':d.error;
 document.getElementById('submitButton').disabled=!!d.error;
 document.querySelectorAll('.player').forEach(el=>{
  const id=el.id.slice('account-'.length);
  el.classList.toggle('selected',id===actionPlayer);el.setAttribute('aria-pressed',String(id===actionPlayer));
  el.classList.toggle('receiving',draft.type==='transfer'&&id===draft.to&&id!==draft.from);
 });
 const breakdown=document.getElementById('breakdown');
 if(breakdown)breakdown.innerHTML=d.notes?ASC.filter(v=>d.notes[v]>0).map(v=>'<span class="pill">'+fmt(d.notes[v])+' × '+v+'</span>').join(''):'';
 document.querySelectorAll('[data-note]').forEach(n=>{const v=Number(n.dataset.note);if(document.activeElement!==n)n.value=draft.notes[v]});
 document.querySelectorAll('[data-delta]').forEach(btn=>{const v=Number(btn.dataset.value);btn.disabled=btn.dataset.delta==='-1'?draft.notes[v]<=0:draft.notes[v]>=(draft.type==='withdraw'?stockLimit(v):B.MAX_COUNT)});
}
function cashView(){return '<div class="metrics">'+metric('Bargeldbestand',state.cashUnlimited?Infinity:B.sum(state.stock))+metric('Anzahl Scheine',state.cashUnlimited?Infinity:D.reduce((s,v)=>s+state.stock[v],0))+'</div><div class="dashboard"><section class="card"><div class="section-head"><h2>Bankkasse</h2><span class="muted">'+(state.cashUnlimited?'Unbegrenzt, nicht gezählt':'Physischer Bestand')+'</span></div><table class="cash-table"><thead><tr><th>Wert</th><th>Anzahl</th><th>Bestand</th><th>Gesamtwert</th></tr></thead><tbody>'+ASC.map(v=>'<tr><td>'+noteVisual(v)+'</td><td>'+(state.cashUnlimited?'∞':fmt(state.stock[v]))+'</td><td class="'+(!state.cashUnlimited&&state.stock[v]<3?'low':'')+'">'+(state.cashUnlimited?'Unbegrenzt':state.stock[v]===0?'Leer':state.stock[v]<3?'Knapp':'Verfügbar')+'</td><td>'+(state.cashUnlimited?'∞':fmt(v*state.stock[v]))+'</td></tr>').join('')+'</tbody></table></section><section class="card" id="cashPanel"><h2>Bargeld direkt buchen</h2><p class="sub">Für Papiergeld-Zahlungen an oder von der Bank, ohne ein elektronisches Konto zu verändern.</p><div class="mode"><button data-cash-type="cashIn" class="'+(cashDraft.type==='cashIn'?'active':'')+'">An Bank</button><button data-cash-type="cashOut" class="'+(cashDraft.type==='cashOut'?'active':'')+'">Von Bank</button></div><div class="notes">'+ASC.map(v=>'<div class="note">'+noteVisual(v)+'<div class="note-count"><button data-cash-delta="-1" data-value="'+v+'" aria-label="'+v+' entfernen">−</button><input type="number" inputmode="numeric" min="0" max="'+(cashDraft.type==='cashOut'?stockLimit(v):B.MAX_COUNT)+'" data-cash-note="'+v+'" value="'+cashDraft.notes[v]+'" aria-label="Anzahl '+v+'"><button data-cash-delta="1" data-value="'+v+'" aria-label="'+v+' hinzufügen">+</button></div></div>').join('')+'</div><div class="total"><span>Gesamtbetrag</span><strong id="cashTotal">0</strong></div><p id="cashError" class="error" role="alert"></p><button class="primary wide" id="cashSubmit" data-action="cash-submit">Bargeldbuchung bestätigen</button></section></div>'}
function cashRequest(){return {type:cashDraft.type,from:cashDraft.type==='cashIn'?'cash':'bank',to:cashDraft.type==='cashIn'?'bank':'cash',amount:B.sum(cashDraft.notes),notes:cashDraft.notes};}
function refreshCash(){
 const total=document.getElementById('cashTotal');if(!total)return;const r=cashRequest();total.textContent=fmt(r.amount);
 let error='';try{B.transact(state,r)}catch(e){error=e.message}
 document.getElementById('cashError').textContent=error;document.getElementById('cashSubmit').disabled=!!error;
 document.querySelectorAll('[data-cash-note]').forEach(n=>{if(document.activeElement!==n)n.value=cashDraft.notes[n.dataset.cashNote]});
 document.querySelectorAll('[data-cash-delta]').forEach(btn=>{const v=Number(btn.dataset.value);btn.disabled=btn.dataset.cashDelta==='-1'?cashDraft.notes[v]<=0:cashDraft.notes[v]>=(cashDraft.type==='cashOut'?stockLimit(v):B.MAX_COUNT)});
}
function submitCash(){try{const r=cashRequest();state=B.transact(state,r);cashDraft.notes=B.zero();persist();render();playSound();toast('Bargeldbuchung · '+fmt(r.amount)+' bestätigt')}catch(e){document.getElementById('cashError').textContent=e.message}}
function historyView(){
 const all=[...state.history].reverse(),last=all.find(e=>!e.undone);
 const h=historyFilter==='all'?all:all.filter(e=>e.from===historyFilter||e.to===historyFilter||Object.prototype.hasOwnProperty.call(e.changes?.balances||{},historyFilter));
 return '<section class="card"><div class="section-head"><h2>Transaktionsverlauf</h2><button class="secondary" data-action="undo" '+(!last?'disabled':'')+'>↶ Rückgängig</button></div>'+
 field('Nach Spieler filtern','<select id="historyFilter"><option value="all" '+(historyFilter==='all'?'selected':'')+'>Alle Transaktionen</option>'+options(historyFilter)+'</select>')+
 (last?'<p class="amount-help">Rückgängig betrifft immer die letzte aktive Buchung im gesamten Spiel.</p>':'')+
 (h.length?h.map(e=>{
  const delta=historyFilter==='all'?(e.from==='bank'||e.type==='deposit'||e.from==='pot'?e.amount:e.to==='bank'||e.type==='withdraw'||e.to==='pot'?-e.amount:0):e.changes?.balances?.[historyFilter]||0;
  const direction=delta>0?'positive':delta<0?'negative':'';
  const value=historyFilter==='all'?e.amount:Math.abs(delta)||e.amount;
  return '<div class="history-item '+(e.undone?'undone':'')+'"><span class="history-icon '+direction+'">'+({deposit:'＋',withdraw:'−',transfer:'↗',cashIn:'＋',cashOut:'−',potIn:'P',potOut:'P',batchOut:'↗',batchIn:'↙'}[e.type]||'⌂')+'</span><div><div class="history-main">'+esc(e.fromName)+' → '+esc(e.toName)+'</div><div class="history-meta">'+esc(labels[e.type])+' · '+esc(new Date(e.at).toLocaleString('de-CH',{dateStyle:'short',timeStyle:'short'}))+(e.undone?' · Rückgängig':'')+(e.reason?' · '+esc(e.reason):'')+(e.perPlayer?' · '+fmt(e.perPlayer)+' je Spieler · '+esc((e.recipients||[]).map(p=>p.name).join(', ')):'')+(notesText(e.notes)?' · '+esc(notesText(e.notes)):'')+'</div></div><span class="history-amount '+direction+'">'+(historyFilter==='all'?'':delta>0?'+':delta<0?'−':'')+fmt(value)+'</span></div>';
 }).join(''):'<p class="empty">Keine passenden Transaktionen.</p>')+'</section>';
}
function settingsView(){return '<div class="settings-cols"><section class="card"><div class="section-head"><h2>Eigene Fotos</h2></div><p class="sub" style="margin:0 0 14px">Optional kannst du je Wert ein eigenes Bild auswählen. Es wird verkleinert und bleibt ausschliesslich in diesem Browser. Ohne Foto erscheinen neutrale Wertfelder.</p><div class="photo-grid">'+ASC.map(v=>'<article class="photo-card">'+noteVisual(v)+field('Eigenes Bild für '+v,'<input type="file" accept="image/*" data-photo="'+v+'">')+(photo(v)?'<button class="text-button" data-remove-photo="'+v+'">Foto entfernen</button>':'')+'</article>').join('')+'</div></section><section class="card"><div class="section-head"><h2>Spielverwaltung</h2></div><p class="sub" style="margin:0 0 12px">Das Spiel wird auf diesem Gerät gespeichert, nicht zwischen Geräten synchronisiert. Ein neues Spiel ersetzt das vorherige erst nach Bestätigung.</p><p class="sub">Bargeldmodus: '+(state.cashUnlimited?'Unbegrenzt (Scheine werden nicht gezählt)':'Gezählter physischer Bestand')+'.</p><button class="secondary" data-action="toggle-cash">'+(state.cashUnlimited?'Gezählten Bestand verwenden':'Unbegrenztes Bargeld aktivieren')+'</button><p class="amount-help">Beim Wechsel zum gezählten Modus muss der zuletzt gespeicherte Bestand mit den echten Scheinen abgeglichen werden. Die elektronische Bank bleibt unbegrenzt.</p><button class="danger" data-action="new">Neues Spiel einrichten</button></section></div>'}
let propertySelected=null,propertyBusy=false;
const propertyField=(label,id,val,min=1,max=B.MAX_AMOUNT)=>field(label,'<input type="number" step="1" min="'+min+'" max="'+max+'" inputmode="numeric" id="'+id+'" value="'+val+'">');
function propertyOptions(p){
 if(p.mortgaged)return ['propertyRelease'];
 const choices=[];
 if(!p.hotel&&!p.houses)choices.push('propertyMortgage','propertyTrade');
 if(!p.hotel&&p.houses<4)choices.push('houseBuy');
 if(!p.hotel&&p.houses>0)choices.push('houseSell');
 if(!p.hotel&&p.houses===4)choices.push('hotelBuy');
 if(p.hotel)choices.push('hotelSell');
 if(p.hotel||p.houses>0)choices.push('buildingsSell');
 return choices;
}
function propertiesView(){
 const props=(state.properties||[]).filter(x=>x.owner===actionPlayer);
 if(!props.some(p=>p.id===propertySelected))propertySelected=props[0]?.id||null;
 const p=props.find(p=>p.id===propertySelected);
 const list=props.length?props.map(x=>'<button class="property-tile '+(x.id===propertySelected?'active':'')+'" data-property-id="'+esc(x.id)+'" aria-pressed="'+(x.id===propertySelected)+'"><span><b>'+esc(x.name)+'</b><small>'+fmt(x.price)+' · '+(x.hotel?'1 Hotel':x.houses+' Häuser')+'</small></span><span class="property-tag '+(x.mortgaged?'pledged':'')+'">'+(x.mortgaged?'Verpfändet':'Frei')+'</span></button>').join(''):'<p class="empty">Für diesen Spieler sind noch keine Grundstücke erfasst.</p>';
 const propertyOps=p?'<section id="propertyOperations" class="card"><div class="section-head"><h2>'+esc(p.name)+'</h2><span class="property-tag '+(p.mortgaged?'pledged':'')+'">'+(p.mortgaged?'Verpfändet – keine Miete':'Nicht verpfändet')+'</span></div><div class="property-stats"><div><small>Eigentümer</small><strong>'+esc(bankLabel(p.owner))+'</strong></div><div><small>Pfandwert</small><strong>'+fmt(p.mortgage)+'</strong></div><div><small>Einlösen inkl. '+p.interest+' %</small><strong>'+fmt(B.releaseCost(p))+'</strong></div><div><small>Gebäude</small><strong>'+(p.hotel?'1 Hotel':p.houses+' Häuser')+'</strong></div></div>'+
 '<div class="property-action-buttons">'+propertyOptions(p).map(k=>'<button type="button" class="secondary" data-property-op="'+k+'">'+PROPERTY_LABELS[k]+'</button>').join('')+'</div>'+'<input type="hidden" id="propertyOperation" value="'+propertyOptions(p)[0]+'">'+
 '<div id="propertyTradeFields" hidden>'+field('Käufer','<select id="propertyBuyer">'+state.players.filter(x=>x.id!==p.owner).map(x=>'<option value="'+esc(x.id)+'">'+esc(x.name)+'</option>').join('')+'</select>')+propertyField('Verkaufspreis','propertyTradePrice',p.price)+'</div><div class="total"><span id="propertyDirection">Buchung</span><strong id="propertyAmount">—</strong></div><p class="amount-help" id="propertyHint"></p><p class="error" id="propertyError" role="alert"></p><button class="primary wide" data-action="property-apply" id="propertyApply">Aktion bestätigen</button><p class="amount-help">Grundstücke mit Pfand oder Gebäuden müssen vor dem Handel freigegeben werden. Hotel-Rückbau setzt vier physische Häuser voraus. Alternativ alle Gebäude verkaufen.</p></section>':'';
 return '<div class="property-layout"><div class="property-column"><section class="card"><div class="section-head"><h2>Grundstücke · '+esc(bankLabel(actionPlayer))+'</h2><span class="muted">'+props.length+' erfasst</span></div><div class="property-list">'+list+'</div></section>'+propertyOps+'</div><details id="propertyEntry" class="card property-entry" '+(!props.length?'open':'')+'><summary>Grundstück hinzufügen</summary><p class="sub">Verwendet die Werte eurer echten Grundstückskarte. Bei bereits gekauftem Eigentum wird kein Geld doppelt abgebucht.</p>'+field('Name','<input id="propertyName" maxlength="80" placeholder="Grundstücksname">')+field('Eigentümer','<select id="propertyOwner">'+options(actionPlayer)+'</select>')+field('Buchung','<select id="propertyEntryMode"><option value="propertyRegister">Bestehendes Eigentum erfassen (ohne Zahlung)</option><option value="propertyBuy">Von der Bank kaufen (Konto belasten)</option></select>')+
 '<div class="field-row">'+propertyField('Kaufpreis','propertyPrice',200)+propertyField('Hypothekenwert','propertyMortgage',100)+'</div><div class="field-row">'+propertyField('Preis pro Haus','propertyHouseCost',50)+propertyField('Hotel-Aufpreis','propertyHotelCost',50)+'</div>'+propertyField('Zins bei Einlösung (%)','propertyInterest',10,0,100)+
 '<div id="propertyExisting"><div class="field-row">'+propertyField('Bestehende Häuser (0–4)','propertyHouses',0,0,4)+field('Hotel vorhanden','<select id="propertyHotel"><option value="false">Nein</option><option value="true">Ja</option></select>')+'</div>'+field('Bereits verpfändet','<select id="propertyPledged"><option value="false">Nein</option><option value="true">Ja</option></select>')+'</div><p id="propertyEntryError" class="error" role="alert"></p><button class="primary wide" id="propertyAdd" data-action="property-add">Grundstück hinzufügen</button></details></div>';
}
function getPropertyRequest(add){
 const val=id=>document.getElementById(id).value,n=id=>num(val(id));
 if(add)return {type:val('propertyEntryMode'),id:'land-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,10),name:val('propertyName'),owner:val('propertyOwner'),price:n('propertyPrice'),mortgage:n('propertyMortgage'),interest:n('propertyInterest'),houseCost:n('propertyHouseCost'),hotelCost:n('propertyHotelCost'),houses:n('propertyHouses'),hotel:val('propertyHotel')==='true',mortgaged:val('propertyPledged')==='true'};
 return {type:val('propertyOperation'),id:propertySelected,buyer:val('propertyBuyer'),amount:n('propertyTradePrice')};
}
function refreshProperty(){
 if(tab!=='properties'||setup||!document.getElementById('propertyAdd'))return;
 const entryMode=document.getElementById('propertyEntryMode').value;
 document.getElementById('propertyExisting').hidden=entryMode==='propertyBuy';
 const entryError=document.getElementById('propertyEntryError'),add=document.getElementById('propertyAdd');
 let err='';try{B.transact(state,getPropertyRequest(true))}catch(e){err=e.message}
 entryError.textContent=document.getElementById('propertyName').value.trim()?err:'';add.disabled=!!err||propertyBusy;
 const apply=document.getElementById('propertyApply');if(!apply)return;
 const request=getPropertyRequest(false);document.querySelectorAll('[data-property-op]').forEach(btn=>{btn.classList.toggle('active',btn.dataset.propertyOp===request.type);btn.setAttribute('aria-pressed',String(btn.dataset.propertyOp===request.type))});document.getElementById('propertyTradeFields').hidden=request.type!=='propertyTrade';
 const prop=state.properties.find(p=>p.id===propertySelected);let preview,problem='';
 try{preview=B.transact(state,request).history.at(-1)}catch(e){problem=e.message}
 document.getElementById('propertyDirection').textContent=preview?preview.fromName+' → '+preview.toName:'Buchung';
 document.getElementById('propertyAmount').textContent=preview?fmt(preview.amount):'—';
 document.getElementById('propertyHint').textContent=request.type==='propertyRelease'?'Pfandbetrag plus Zins, auf ganze Einheiten aufgerundet.':['houseSell','hotelSell','buildingsSell'].includes(request.type)?'Verkauf zum halben Baupreis, auf ganze Einheiten abgerundet.':'';
 document.getElementById('propertyError').textContent=problem;apply.disabled=!!problem||propertyBusy;
}
async function submitProperty(add){
 if(propertyBusy)return;
 try{
  const request=getPropertyRequest(add),entry=B.transact(state,request).history.at(-1);
  propertyBusy=true;refreshProperty();
  const detail=entry.reason+' · '+(request.type==='propertyRegister'?'Keine Kontobelastung':entry.fromName+' → '+entry.toName+' · '+fmt(entry.amount));
  if(!await confirmAction(PROPERTY_LABELS[request.type]+'?',detail))return;
  state=B.transact(state,request);if(add&&request.owner!==actionPlayer)choosePlayer(request.owner,false);propertySelected=request.id;persist();render();const result=state.history.at(-1);
  if(result.amount>0){animate(result,{from:locationFor(result.from),to:locationFor(result.to)});playSound()}
  toast(PROPERTY_LABELS[request.type]+' bestätigt');
 }catch(e){toast(e.message)}finally{propertyBusy=false;refreshProperty()}
}
function render(){
 updateStatus();
 if(setup){setupView();return}
 if(!state){setup=newSetup();setupView();return}
 ensureActions();
 if(!draft)draft=freshDraft();
 const nav={accounts:'Bank',properties:'Grundstücke',actions:'Freies Parken',history:'Verlauf',settings:'Einstellungen'};
 app.innerHTML='<nav class="tabs" aria-label="Ansicht">'+Object.entries(nav).map(([k,v])=>'<button data-tab="'+k+'" class="'+(tab===k?'active':'')+'" '+(tab===k?'aria-current="page"':'')+'>'+v+'</button>').join('')+'</nav>'+playerCards()+parkingBanner()+(tab==='accounts'?dashboard():tab==='actions'?actionsView():tab==='properties'?propertiesView():tab==='history'?historyView():settingsView());

 refreshTransaction();refreshCash();refreshCard();refreshParking();refreshActionButtons();refreshProperty();
}
function updateSetupTotal(){const e=document.getElementById('setupTotal');if(e)e.textContent=D.every(v=>Number.isSafeInteger(setup.stock[v]))?fmt(B.sum(setup.stock)):'—'}
function confirmAction(title,message,button='Bestätigen'){
 const dlg=document.getElementById('confirmDialog');document.getElementById('dialogTitle').textContent=title;document.getElementById('dialogMessage').textContent=message;document.getElementById('dialogConfirm').textContent=button;
 if(dialogPending)return Promise.resolve(false);
 if(!dlg.showModal)return Promise.resolve(window.confirm(message));
 dialogPending=true;return new Promise(resolve=>{dlg.returnValue='cancel';dlg.addEventListener('close',()=>{dialogPending=false;resolve(dlg.returnValue==='confirm')},{once:true});dlg.showModal()})
}
function startGame(){
 try{
  const players=setup.players.map(p=>({...p,name:p.name.trim(),balance:setup.preset==='custom'?p.balance:Number(setup.preset)}));
  const next=B.create(players,setup.stock,setup.cashUnlimited);
  if(state){confirmAction('Neues Spiel starten?','Das bisherige Spiel mit allen Transaktionen wird ersetzt.','Neues Spiel starten').then(ok=>{if(ok)finishStart(next)});}else finishStart(next);
 }catch(e){document.getElementById('setupError').textContent=e.message}
}
function finishStart(next){state=next;setup=null;propertySelected=null;actionPlayer=state.players[0].id;state.activePlayer=actionPlayer;bankSection='accounts';cardDraft=null;historyFilter='all';cashDraft={type:'cashIn',notes:B.zero()};draft=freshDraft();tab='accounts';persist();render();toast('Spiel gestartet');window.scrollTo(0,0)}
function updateNote(v,delta){if(!D.includes(v))return;draft.notes[v]=Math.min(draft.type==='withdraw'?stockLimit(v):B.MAX_COUNT,Math.max(0,(draft.notes[v]||0)+delta));refreshTransaction()}
function locationFor(id){const el=id==='pot'?document.querySelector('.parking-banner'):id==='cash'||id==='bank'?document.getElementById('transactionPanel'):document.getElementById('account-'+id);const r=el?.getBoundingClientRect();return r?{x:Math.max(30,Math.min(innerWidth-30,r.left+r.width/2)),y:Math.max(30,Math.min(innerHeight-30,r.top+r.height/2))}:{x:innerWidth/2,y:innerHeight/2}}
function animate(entry,coords){
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const layer=document.getElementById('animation');layer.replaceChildren();clearTimeout(animationTimer);
 const notes=(['transfer','potIn','potOut','batchOut','batchIn'].includes(entry.type)||B.PROPERTY_TYPES.includes(entry.type))?B.makeNotes(entry.amount):entry.notes;
 const tokens=[];for(const v of D)for(let j=0;j<Math.min(notes[v]||0,4)&&tokens.length<12;j++)tokens.push(v);
 const start=coords.from,end=coords.to;
 for(const [i,v] of tokens.entries()){
  const item=document.createElement('span');item.className='flying';item.style.left=start.x+'px';item.style.top=start.y+'px';item.style.background=noteColors[v];
  if(photo(v)){const img=document.createElement('img');img.src=photo(v);img.alt='';item.append(img)}else item.textContent=fmt(v);
  layer.append(item);
  if(item.animate)item.animate([{transform:'translate(-50%,-50%) scale(.7)',opacity:0},{transform:'translate(-50%,-50%) scale(1)',opacity:1,offset:.17},{transform:'translate('+ (end.x-start.x-20)+'px,'+(end.y-start.y-20)+'px) scale(.7)',opacity:0}],{duration:650,delay:i*25,fill:'both',easing:'cubic-bezier(.2,.7,.2,1)'});
 }
 const amount=document.createElement('div');amount.className='animation-amount';amount.textContent=(entry.type==='deposit'?'+':entry.type==='withdraw'?'−':'↗ ')+fmt(entry.amount);layer.append(amount);animationTimer=setTimeout(()=>layer.replaceChildren(),1150);
}
let audioContext=null;
function playSound(){if(!sound)return;try{const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;audioContext??=new AC();audioContext.resume();const osc=audioContext.createOscillator(),g=audioContext.createGain(),t=audioContext.currentTime;osc.type='sine';osc.frequency.setValueAtTime(740,t);osc.frequency.exponentialRampToValueAtTime(1050,t+.075);g.gain.setValueAtTime(.055,t);g.gain.exponentialRampToValueAtTime(.0001,t+.14);osc.connect(g);g.connect(audioContext.destination);osc.start(t);osc.stop(t+.15)}catch{}}
function submit(){
 const d=derive();if(d.error){refreshTransaction();return}
 try{const coords={from:locationFor(d.request.from),to:locationFor(d.request.to)};const next=B.transact(state,d.request);state=next;const entry=next.history.at(-1);const old=draft;draft={...freshDraft(old.type,old.player),from:old.from,to:old.to,mode:old.mode};persist();render();animate(entry,coords);playSound();toast(types[entry.type]+' · '+fmt(entry.amount)+' bestätigt')}catch(e){document.getElementById('transactionError').textContent=e.message}
}
async function importPhoto(v,file){
 if(!file)return;
 if(file.size>20*1024*1024){toast('Bild ist zu gross (maximal 20 MB).');return}
 const url=URL.createObjectURL(file);
 try{const img=new Image();img.src=url;await img.decode();const scale=Math.min(1,700/img.naturalWidth,450/img.naturalHeight);const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);const previous={...photos};photos[v]=canvas.toDataURL('image/jpeg',.84);if(!write(PHOTO_KEY,photos))photos=previous;else toast('Eigenes Foto gespeichert');render()}catch{toast('Bild konnte nicht geladen werden. Bitte JPEG oder PNG verwenden.')}finally{URL.revokeObjectURL(url)}
}
app.addEventListener('input',event=>{
 if(tab==='properties'&&!setup&&event.target.closest('#propertyEntry, #propertyOperations')){refreshProperty();return}
 const e=event.target,d=e.dataset;
 if(setup){
  if(d.player!==undefined){setup.players[Number(d.player)][d.key]=d.key==='balance'?num(e.value):e.value}
  if(d.stock!==undefined){setup.stock[d.stock]=num(e.value,B.MAX_COUNT);updateSetupTotal()}
 }else if(e.id==='cardAmount'||e.id==='cardReason'){cardDraft[e.id==='cardAmount'?'amount':'reason']=e.value;refreshCard()}
 else if(e.id==='potAmount'){refreshParking()}
 else if(d.field&&e.tagName!=='SELECT'){draft[d.field]=e.value;refreshTransaction()}
 else if(d.cashNote!==undefined){const v=Number(d.cashNote),n=num(e.value,cashDraft.type==='cashOut'?stockLimit(v):B.MAX_COUNT);cashDraft.notes[v]=Number.isFinite(n)?n:0;refreshCash()}
 else if(d.note!==undefined){const v=Number(d.note),n=num(e.value,draft.type==='withdraw'?stockLimit(v):B.MAX_COUNT);draft.notes[v]=Number.isFinite(n)?n:0;refreshTransaction()}
});
app.addEventListener('change',event=>{
 if(tab==='properties'&&!setup&&event.target.closest('#propertyEntry, #propertyOperations')){refreshProperty();return}
 const e=event.target,d=e.dataset;
 if(setup&&d.setup==='count'){const n=Number(e.value);while(setup.players.length<n){const i=setup.players.length;setup.players.push({id:'p'+(i+1),name:'Spieler '+(i+1),color:colors[i],avatar:avatars[i],balance:1500})}setup.players.length=n;render()}
 else if(setup&&d.setup==='cash-mode'){setup.cashUnlimited=e.value==='unlimited';render()}
 else if(setup&&d.setup==='preset'){setup.preset=e.value;render()}
 else if(!setup&&e.id==='actionPlayer'){choosePlayer(e.value);render()}
 else if(!setup&&e.id==='cardMode'){cardDraft.mode=e.value;refreshCard()}
 else if(!setup&&e.id==='cardOther'){cardDraft.other=e.value;refreshCard()}
 else if(!setup&&e.id==='potAccount'){refreshParking()}
 else if(!setup&&e.id==='historyFilter'){historyFilter=e.value;render()}
 else if(!setup&&d.field){
  draft[d.field]=e.value;
  if((d.field==='from'||d.field==='player')&&state.players.some(p=>p.id===e.value)){
   choosePlayer(e.value,false);draft.player=e.value;
   render();
  }else refreshTransaction();
 }
 else if(!setup&&d.cashNote!==undefined){e.value=cashDraft.notes[d.cashNote];refreshCash()}
 else if(!setup&&d.note!==undefined){e.value=draft.notes[d.note];refreshTransaction()}
 else if(!setup&&d.photo!==undefined){importPhoto(Number(d.photo),e.files[0])}
});
app.addEventListener('click',async event=>{
 const btn=event.target.closest('button');if(!btn||btn.disabled)return;const d=btn.dataset;
 if(d.playerSelect){if(choosePlayer(d.playerSelect))render();return}
 if(d.propertyOp){const el=document.getElementById('propertyOperation');el.value=d.propertyOp;refreshProperty();return}
 if(d.transferMode){draft=freshDraft('transfer',actionPlayer);if(d.transferMode==='bankIn'){draft.from='bank';draft.to=actionPlayer}else if(d.transferMode==='bankOut')draft.to='bank';render();document.querySelector('[data-field="amount"]')?.focus();return}
 if(d.propertyId){propertySelected=d.propertyId;render();return}
 if(d.action==='property-add'||d.action==='property-apply'){await submitProperty(d.action==='property-add');return}
 if(d.bankSection){bankSection=d.bankSection;render();return}
 if(d.tab){tab=d.tab==='cash'?'accounts':d.tab;if(d.tab==='cash'){bankSection='cash';cashDraft={type:'cashIn',notes:B.zero()}}else if(d.tab==='accounts')bankSection='accounts';render();window.scrollTo(0,0);return}
 if(d.gameAction){
  if(actionLocked)return;const k=d.gameAction,q=QUICK[k];
  const request=k==='park'?{type:'potOut',from:'pot',to:actionPlayer,reason:'Freier Parkplatz'}:{type:q.type,from:q.direction==='in'?'bank':actionPlayer,to:q.direction==='in'?actionPlayer:'pot',amount:state.rules[k],reason:q.reason};
  try{commitAction(request,k==='park'?'Parkplatz ausgezahlt':q.label)}catch(e){document.getElementById('quickError').textContent=e.message}return;
 }
 if(d.quick){choosePlayer(d.id);draft=freshDraft(d.quick,actionPlayer);render();return}
 if(d.type){const id=actionPlayer;draft=freshDraft(d.type,id);render();return}
 if(d.mode){draft.mode=d.mode;draft.amount='';draft.notes=B.zero();render();return}
 if(d.cashType){cashDraft={type:d.cashType,notes:B.zero()};render();return}
 if(d.cashDelta){const v=Number(d.value);cashDraft.notes[v]=Math.max(0,Math.min(cashDraft.type==='cashOut'?stockLimit(v):B.MAX_COUNT,cashDraft.notes[v]+Number(d.cashDelta)));refreshCash();return}
 if(d.add!==undefined){updateNote(Number(d.add),1);return}
 if(d.delta){updateNote(Number(d.value),Number(d.delta));return}
 if(d.removePhoto!==undefined){const previous={...photos};delete photos[d.removePhoto];if(!write(PHOTO_KEY,photos))photos=previous;render();return}
 switch(d.action){
 case 'start':startGame();break;
 case 'clear-stock':setup.stock=B.zero();render();break;
 case 'resume':setup=null;render();break;
 case 'submit':submit();break;
 case 'cash-submit':submitCash();break;
 case 'pot-in':case 'pot-out':{
  if(actionLocked)return;
  try{const r=manualParkingRequest(d.action==='pot-out');commitAction(r,d.action==='pot-in'?'Abgabe eingezahlt':'Parkplatz ausgezahlt')}catch(e){document.getElementById('potError').textContent=e.message}
  break;
 }
 case 'card-submit':{
  if(actionLocked)return;
  try{commitAction(cardRequest(),'Zahlung bestätigt',true)}catch(e){document.getElementById('cardError').textContent=e.message}break;
 }
 case 'save-rules':{
  const rules={};for(const e of document.querySelectorAll('[data-rule]'))rules[e.dataset.rule]=num(e.value);
  if(Object.values(rules).some(n=>!Number.isSafeInteger(n)||n<1)){document.getElementById('rulesError').textContent='Alle Beträge müssen positive ganze Zahlen sein.';break}
  state={...state,rules};persist();render();toast('Standardbeträge gespeichert');break;
 }
 case 'rent':draft.reason='Miete';if(draft.from==='bank')draft.from=draft.player;if(draft.to==='bank'||draft.to===draft.from)draft.to=state.players.find(p=>p.id!==draft.from).id;render();document.querySelector('[data-field="amount"]').focus();break;
 case 'go':draft.to=draft.from!=='bank'?draft.from:(draft.to==='bank'?draft.player:draft.to);draft.from='bank';draft.amount=String(state.rules.go);draft.reason='Über Los';render();break;
 case 'toggle-cash':{state.cashUnlimited=!state.cashUnlimited;draft=freshDraft();cashDraft={type:'cashIn',notes:B.zero()};persist();render();toast(state.cashUnlimited?'Unbegrenztes Bargeld aktiviert':'Gezählter Bestand aktiviert');break;}
 case 'new':setup=newSetup();render();window.scrollTo(0,0);break;
 case 'undo':{const e=[...state.history].reverse().find(x=>!x.undone);if(e&&await confirmAction('Letzte Transaktion rückgängig machen?',e.fromName+' → '+e.toName+' · '+fmt(e.amount),'Rückgängig')){try{state=B.undo(state);persist();render();toast('Transaktion rückgängig gemacht')}catch(err){toast(err.message)}}break;}
 }
});
document.getElementById('soundToggle').addEventListener('click',()=>{sound=!sound;write(OPT_KEY,{sound});updateStatus();if(sound)playSound()});
if(state){ensureActions();draft=freshDraft('transfer',actionPlayer);if(needsMigration)persist();}else setup=newSetup();
render();
