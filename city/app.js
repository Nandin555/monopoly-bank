'use strict';
(()=>{
const D=window.CityData,E=window.CityEngine,A=window.CityArt,B=window.CityBoard,Dice=window.CityDice,Motion=window.CityMotion,$=id=>document.getElementById(id),KEY='quartier.digital.v1',UIKEY='quartier.ui.v2';
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=E.format,wait=ms=>new Promise(r=>setTimeout(r,ms)),tok=p=>D.tokens.find(t=>t.id===p.token)||D.tokens[0];
let state=null,busy=false,shown=false,toastTimer,modalType='',zoom=1,setupRows=[],setupOptions={...E.defaults},storageOK=true,storageError='',audioContext,saveKnown=null,setupPicker=-1,inspected=null,activeController=null;
let prefs={theme:'dark',speed:'normal',effects:true,sound:false,vibration:false,quality:'auto',ambience:'day',cinematic:false,volume:65};
const ACTIVE='quartier.online.active';
const resumeFlag=()=>{try{return localStorage.getItem(ACTIVE)==='1'||sessionStorage.getItem(ACTIVE)==='1';}catch{return false;}};
function rememberOnline(active){try{if(active)localStorage.setItem(ACTIVE,'1');else localStorage.removeItem(ACTIVE);if(active)sessionStorage.setItem(ACTIVE,'1');else sessionStorage.removeItem(ACTIVE);}catch{}}
let hasPrefs=false,onlineMode=false,localGame=null,onlineConnected=false,onlineSnapshot=null,onlineClient=null,pendingSnapshot=null;
const ownId=()=>onlineSnapshot?.me;
const decisionId=()=>state?.phase==='auction'?state.auction.turn:E.actor(state)?.id;
const canAct=()=>!onlineMode||(onlineConnected&&ownId()===decisionId());
const managerId=()=>onlineMode?ownId():E.actor(state)?.id;

function loadPrefs(){try{const raw=JSON.parse(localStorage.getItem(UIKEY));if(raw&&['dark','light','system'].includes(raw.theme)&&['slow','normal','fast','off'].includes(raw.speed)){prefs={...prefs,...raw};hasPrefs=true;}}catch{}if(!hasPrefs&&state){prefs.speed=state.settings.animations?'normal':'off';prefs.sound=!!state.settings.sound;prefs.vibration=!!state.settings.vibration;}applyPrefs();}
function applyPrefs(){document.documentElement.dataset.theme=prefs.theme==='system'?(matchMedia('(prefers-color-scheme: light)').matches?'light':'dark'):prefs.theme;document.documentElement.dataset.motion=prefs.speed;window.City3D?.setPrefs(prefs);}
function savePrefs(){try{localStorage.setItem(UIKEY,JSON.stringify(prefs));hasPrefs=true;}catch{toast('Darstellung konnte nicht gespeichert werden.');}applyPrefs();}
matchMedia('(prefers-color-scheme: light)').addEventListener?.('change',applyPrefs);
function toast(message){const t=$('toast');t.textContent=message;t.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.hidden=true,3800);}
function load(){try{const raw=localStorage.getItem(KEY);saveKnown=raw;if(raw){const s=JSON.parse(raw);E.validate(s);state=s;}}catch(e){storageOK=false;storageError='Ein digitaler Spielstand lässt sich nicht laden. Er wird nicht automatisch ersetzt.';}}
function save(s){
 if(onlineMode)return;
 try{localStorage.setItem(KEY,JSON.stringify(s));saveKnown=JSON.stringify(s);storageOK=true;storageError='';}catch{storageOK=false;storageError='Speichern nicht möglich. Dieser Spielstand bleibt nur bis zum Schliessen geöffnet.';toast(storageError);}
}
function checkStale(){if(onlineMode)return onlineConnected;try{const raw=localStorage.getItem(KEY);if(raw!==saveKnown&&raw){const latest=JSON.parse(raw);E.validate(latest);state=latest;saveKnown=raw;render();if(modalType==='build')buildDialog();toast('Spielstand wurde in einem anderen Tab geändert. Bitte Aktion erneut wählen.');return false;}}catch{toast('Der gespeicherte Spielstand ist beschädigt. Bitte lade die Seite neu.');return false;}return true;}
window.addEventListener('storage',e=>{if(onlineMode||e.key!==KEY||busy||!e.newValue)return;try{const latest=JSON.parse(e.newValue);E.validate(latest);state=latest;saveKnown=e.newValue;renderWelcome();if(shown){render();if(modalType==='build')buildDialog();}toast('Digitaler Spielstand aus anderem Tab übernommen.');}catch{}});
function reduce(){return prefs.speed==='off'||!state?.settings.animations||matchMedia('(prefers-reduced-motion: reduce)').matches;}
function effectSound(type='click'){
 if(!prefs.sound||prefs.volume===0)return;
 try{const A=window.AudioContext||window.webkitAudioContext;if(!A)return;audioContext=audioContext||new A();audioContext.resume().catch(()=>{});const o=audioContext.createOscillator(),g=audioContext.createGain(),t=audioContext.currentTime;const spec={coin:[720,1050,.11,'sine'],roll:[180,90,.12,'triangle'],land:[100,65,.09,'triangle'],step:[240,105,.05,'triangle'],card:[360,170,.12,'triangle'],build:[380,650,.14,'sine'],error:[155,95,.16,'sine'],click:[220,130,.08,'triangle']}[type]||[220,130,.08,'triangle'];o.type=spec[3];o.frequency.setValueAtTime(spec[0],t);o.frequency.exponentialRampToValueAtTime(spec[1],t+spec[2]);g.gain.setValueAtTime(Math.max(.001,.06*(Number.isFinite(prefs.volume)?Math.max(0,Math.min(100,prefs.volume))/100:.65)),t);g.gain.exponentialRampToValueAtTime(.001,t+spec[2]);o.connect(g).connect(audioContext.destination);o.start(t);o.stop(t+spec[2]+.01);}catch{}
}
function vibrate(){if(prefs.vibration&&navigator.vibrate)navigator.vibrate(30);}
function renderWelcome(){ $('resumeOnlineBtn').hidden=onlineMode||!getClient().code;$('continueBtn').hidden=onlineMode||!state;$('welcomeSave').textContent=storageError||(state?'Gespeichert: Runde '+state.round+' · '+state.players.length+' Spieler · '+E.current(state).name+' am Zug':'Kein Login. Spielstände bleiben auf deinem Gerät.');}
function showGame(){if(!state)return;shown=true;inspected=null;$('previewBoard').innerHTML='';zoomTo(1);window.City3D?.reset();$('welcome').hidden=true;$('game').hidden=false;$('homeBtn').hidden=false;render();}
function showHome(confirmed=false){if(busy||onlineClient?.pending)return;if(onlineMode&&shown&&state?.phase!=='finished'&&!confirmed){openModal('leave','Zum Hauptmenü?','Deine Partie und dein Spielerplatz bleiben gespeichert. Du kannst jederzeit auf diesem Gerät zurückkehren.','<div class="modal-footer"><button data-close class="primary">Im Spiel bleiben</button><button data-home-confirm class="secondary">Zum Menü</button></div>');return;}if(onlineMode){onlineClient?.stop();rememberOnline(false);onlineMode=false;onlineSnapshot=null;state=localGame;localGame=null;pendingSnapshot=null;}shown=false;$('board').innerHTML='';renderBoard(null,true);$('game').hidden=true;$('welcome').hidden=false;$('homeBtn').hidden=true;renderWelcome();}
function openModal(type,title,subtitle,body){modalType=type;$('modal').dataset.view=type;$('modalBody').innerHTML='<header class="modal-head"><div><h2>'+esc(title)+'</h2>'+(subtitle?'<p>'+esc(subtitle)+'</p>':'')+'</div><button class="close-modal ghost" data-close aria-label="Schliessen">×</button></header>'+body;if(!$('modal').open){if(typeof $('modal').showModal==='function')$('modal').showModal();else $('modal').setAttribute('open','');}}
function closeModal(){if(modalType==='reconnecting'&&!onlineMode){onlineClient?.stop();rememberOnline(false);}if(typeof $('modal').close==='function')$('modal').close();else $('modal').removeAttribute('open');modalType='';}
function chosenTokenOptions(selected){return D.tokens.map(t=>'<option value="'+t.id+'"'+(t.id===selected?' selected':'')+'>'+esc(t.icon+' '+t.name)+'</option>').join('');}
function captureSetup(){document.querySelectorAll('[data-setup-name]').forEach((el,i)=>setupRows[i].name=el.value);document.querySelectorAll('[data-setup-token]').forEach((el,i)=>setupRows[i].token=el.value);for(const key of ['start','salary','fee','tax','tax2','interest','minBid','increment']){const el=$('setup-'+key);if(el)setupOptions[key]=el.valueAsNumber;}for(const key of ['park','feesToPark','animations']){const el=$('setup-'+key);if(el)setupOptions[key]=el.checked;}}
function beginSetup(){setupPicker=-1;setupOptions={...E.defaults,economy:'zurich-v4',animations:prefs.speed!=='off'&&!matchMedia('(prefers-reduced-motion: reduce)').matches,sound:prefs.sound,vibration:prefs.vibration};setupRows=Array.from({length:3},(_,i)=>({name:'Spieler '+(i+1),token:D.tokens[i].id}));setupDialog();}
function setupDialog(){
 const num=(key,name,min=0)=>'<label>'+name+'<input id="setup-'+key+'" type="number" inputmode="numeric" min="'+min+'" step="1" value="'+esc(setupOptions[key])+'"></label>';
 openModal('setup','Neue Runde','Richte das Stadtspiel für 2–6 Spieler ein.', '<div class="setup-count"><button data-setup-count="-1" '+(setupRows.length<=2?'disabled':'')+'>−</button><b>'+setupRows.length+'</b><button data-setup-count="1" '+(setupRows.length>=6?'disabled':'')+'>+</button><span class="tiny">Spieler</span></div><div>'+setupRows.map((p,i)=>'<div class="setup-row"><label>Spieler '+(i+1)+'<input data-setup-name="'+i+'" maxlength="28" value="'+esc(p.name)+'"></label><div><label>Figur</label><select class="visually-hidden" data-setup-token="'+i+'" aria-label="Figur für Spieler '+(i+1)+'">'+chosenTokenOptions(p.token)+'</select><button class="figure-choice" data-choose-token="'+i+'" aria-expanded="'+(setupPicker===i)+'">'+A.tokenSVG(p.token,tok(p).color)+'<span>'+esc(tok(p).name)+'</span><span>⌄</span></button></div>'+(setupPicker===i?'<div class="figure-picker">'+D.tokens.map(t=>'<button data-token-pick="'+t.id+'" data-setup-index="'+i+'" aria-pressed="'+(t.id===p.token)+'" '+(setupRows.some((q,j)=>j!==i&&q.token===t.id)?'disabled':'')+'>'+A.tokenSVG(t.id,t.color)+'<small>'+esc(t.name)+'</small></button>').join('')+'</div>':'')+'</div>').join('')+'</div><details class="advanced-rules"><summary style="margin:13px 0;font-weight:800">Spielregeln und Beträge</summary><div class="pair">'+num('start','Startguthaben',1)+num('salary','Rundengehalt')+num('tax','Stadtsteuer')+num('tax2','Quartierabgabe')+num('fee','Kontrollgebühr')+num('interest','Hypothekenzins (%)')+num('minBid','Auktionsstart',1)+num('increment','Gebotsschritt',1)+'</div><label class="rule-checkbox"><input id="setup-park" type="checkbox" '+(setupOptions.park?'checked':'')+'> Freies Parken zahlt den Topf aus</label><label class="rule-checkbox"><input id="setup-feesToPark" type="checkbox" '+(setupOptions.feesToPark?'checked':'')+'> Weitere Gebühren in den Parktopf</label></details><label class="rule-checkbox"><input id="setup-animations" type="checkbox" '+(setupOptions.animations?'checked':'')+'> Würfel und Figuren animieren</label><div id="setupError" class="form-error" hidden></div><div class="modal-footer"><button class="secondary" data-close>Abbrechen</button><button class="primary" data-start>Spiel starten</button></div>');
}
function startNew(){captureSetup();try{const next=E.newGame(setupRows,setupOptions);state=next;if(!setupOptions.animations)prefs.speed='off';else if(prefs.speed==='off')prefs.speed='normal';savePrefs();save(next);closeModal();zoom=1;showGame();}catch(e){$('setupError').hidden=false;$('setupError').textContent=e.message;}}
function renderBoard(s,preview=false){B.render(preview?$('previewBoard'):$('board'),s,preview);}
function drawDice(values){Dice.settle($('dicePair'),values);}
function who(id){return id==='bank'?'Bank':id==='park'?'Freies Parken':E.player(state,id)?.name||'Spieler';}
function historyHTML(entries){return entries.length?entries.map(h=>'<div class="recent-item"><span>'+esc(h.reason)+'<small>'+esc(who(h.from))+' → '+esc(who(h.to))+'</small></span><b>'+fmt(h.amount)+'</b></div>').join(''):'<p class="tiny">Noch keine Buchungen.</p>';}
function renderPlayers(){
 const p=E.current(state),a=E.actor(state),bidder=state.phase==='auction'?state.auction.turn:null;$('players').style.setProperty('--player-count',state.players.length);$('players').style.setProperty('--compact-count',Math.min(3,state.players.length));$('roundLabel').textContent='Runde '+state.round;$('turnInfo').textContent=p.name+' · '+D.boardFor(state)[p.pos].name;
 $('players').innerHTML=state.players.map(q=>'<button type="button" class="player-card '+(q===p?'active ':'')+(q.id===inspected?'inspected ':'')+(q.out?'out ':'')+(q.id===bidder?'bidder ':'')+(state.phase==='debt'&&q===a?'debtor ':'')+'" data-player="'+q.id+'" data-inspect="'+q.id+'" aria-pressed="'+(q.id===(inspected||(onlineMode?ownId():E.actor(state)?.id)))+'" aria-label="'+esc(q.name+', '+fmt(q.balance)+', '+D.boardFor(state)[q.pos].name)+'" style="--player-color:'+tok(q).color+'"><div class="player-top"><span class="player-token">'+A.tokenSVG(q.token,tok(q).color)+'</span><span class="player-name">'+esc(q.name)+'</span></div><div class="balance" data-balance="'+q.id+'">'+fmt(q.balance)+'</div><div class="player-meta">'+(q===p?'<span class="player-tag">Am Zug</span>':'')+(onlineMode?'<span>'+ (q.id===ownId()?'Du · ':'')+(onlineSnapshot.members.find(m=>m.id===q.id)?.online?'Verbunden':'Getrennt')+'</span>':'')+(q.id===bidder?'<span class="role-tag">Bietet</span>':'')+(state.phase==='debt'&&q===a?'<span class="role-tag">Schuldner</span>':'')+'<span>'+E.own(state,q).length+' Besitz</span>'+(q.detained?'<span>· Kontrolle</span>':'')+(q.out?'<span>· Ausgeschieden</span>':'')+'</div><span class="player-place">'+esc(D.boardFor(state)[q.pos].name)+'</span></button>').join('');
 $('parkTotal').textContent=state.settings.park?fmt(state.pot):'Aus';
}
function btn(text,type,css='primary cta',extra=''){return '<button class="'+css+'" data-act="'+type+'" '+extra+' '+(busy||!canAct()?'disabled':'')+'>'+text+'</button>';}
function actionView(){
 const p=E.current(state),f=D.boardFor(state)[p.pos],q=state.properties[f.id],phase=state.phase;let text='',title='',body='';
 switch(phase){
  case 'roll':title=p.detained?'Kontrollstation':onlineMode&&p.id===ownId()?'Du bist am Zug':p.name+' würfelt';text=p.detained?'Versuch '+(p.attempts+1)+' von 3. Ein Pasch oder eine Freigabe beendet die Kontrolle.':'Würfle mit zwei Würfeln. Die Figur zieht automatisch weiter.';body=btn('Würfeln','ROLL');if(p.detained){body+=btn('Freigabe · '+fmt(state.settings.fee),'RELEASE_PAY','secondary')+btn('Freigabekarte verwenden ('+p.permits.length+')','RELEASE_CARD','secondary',p.permits.length?'':'disabled');}break;
  case 'buy':title=f.name;text='Dieses Grundstück ist frei. Kaufe es oder versteigere es unter allen Spielern.';body='<div class="action-art">'+A.propertyArt(f)+'</div><div class="price-line"><span>Kaufpreis</span><b>'+fmt(f.price)+'</b></div>'+btn('Grundstück kaufen','BUY','primary cta',p.balance<f.price?'disabled':'')+btn('Nicht kaufen · versteigern','DECLINE','secondary')+'<button class="ghost" data-property="'+f.id+'">Besitzkarte ansehen</button>';break;
  case 'card':{const c=E.getCard(state.card.id);title=state.card.deck==='event'?'Stadtleben':'Stadtpost';text='Die Karte wird erst nach deiner Bestätigung ausgeführt.';body='<div class="card-reveal '+state.card.deck+'"><div class="card-icon"><svg viewBox="-30 -28 60 56" aria-hidden="true">'+A.icon({type:state.card.deck})+'</svg></div><span class="badge">'+(state.card.deck==='event'?'✦ Ereignis':'✉ Stadtpost')+'</span><h3>'+esc(c.title)+'</h3><p>'+esc(c.text)+'</p></div>'+btn('Karte ausführen','CARD');break;}
  case 'auction':{const a=state.auction,bidder=E.player(state,a.turn);title='Versteigerung';text=D.boardFor(state)[a.id].name+' · '+bidder.name+' ist dran.';body='<div class="action-art">'+A.propertyArt(D.boardFor(state)[a.id])+'</div><div class="price-line"><span>Höchstgebot</span><b>'+fmt(a.bid)+'</b></div><p>'+(a.leader?'Führt: '+esc(who(a.leader)):'Noch kein Gebot')+' · Guthaben '+fmt(bidder.balance)+'</p><label>Dein Gebot<input id="auctionAmount" type="number" inputmode="numeric" min="'+E.minBid(state)+'" step="1" value="'+E.minBid(state)+'"></label>'+btn('Gebot bestätigen','BID','primary cta',bidder.balance<E.minBid(state)?'disabled':'')+btn('Aussteigen','PASS','secondary');break;}
  case 'debt':{const d=state.debt.queue[0],debtor=E.player(state,d.from);title='Offene Zahlung';text=debtor.name+' schuldet '+who(d.to)+'. Verkaufe Gebäude, belaste Grundstücke oder handle.';body='<div class="price-line"><span>'+esc(d.reason)+'</span><b>'+fmt(d.amount)+'</b></div><p>Guthaben '+fmt(debtor.balance)+' · Fehlbetrag '+fmt(Math.max(0,d.amount-debtor.balance))+'</p>'+btn('Schuld begleichen','PAY_DEBT','primary cta',debtor.balance<d.amount?'disabled':'')+btn('Ausscheiden / liquidieren','BANKRUPT','danger');break;}
  case 'finished':{const winner=E.player(state,state.winner),owned=E.own(state,winner),houses=owned.reduce((n,f)=>n+(state.properties[f.id].buildings===5?0:state.properties[f.id].buildings),0),hotels=owned.filter(f=>state.properties[f.id].buildings===5).length;title=who(state.winner)+' gewinnt!';text='Die Partie ist beendet und gespeichert.';body='<div class="winner-figure">'+A.tokenSVG(winner.token,tok(winner).color)+'</div><div class="winner-stats"><div>Guthaben<b>'+fmt(winner.balance)+'</b></div><div>Grundstücke<b>'+owned.length+'</b></div><div>Häuser<b>'+houses+'</b></div><div>Hotels<b>'+hotels+'</b></div></div><button class="primary cta" data-home>Zum Hauptmenü</button>';break;}
  default:title=state.extra?'Pasch!':f.name;text=state.message;body=btn(state.extra?'Zusätzlichen Wurf starten':'Zug beenden','END');break;
 }
 const managing=['roll','end','debt'].includes(phase)&&canAct();
 $('actions').innerHTML='<div class="action-card"><div class="badge">'+(phase==='finished'?'Spiel beendet':phase==='debt'?'Schuldenverwaltung':phase==='auction'?'Auktion':esc(p.name)+' · Runde '+state.round)+'</div><h2>'+esc(title)+'</h2><p>'+esc(text)+'</p>'+body+(managing?'<button class="ghost" data-trade>Handel</button><button class="ghost" data-transfer>Geld senden</button>':'')+(onlineMode?'<div class="online-status">'+(onlineConnected?'Online · '+(canAct()?'Du entscheidest':'Wartet auf '+esc(who(decisionId()))):'Verbindung unterbrochen – wird wiederhergestellt')+'</div>'+(!onlineConnected?'<button class="secondary" data-reconnect>Erneut verbinden</button>':'')+'<button class="secondary" data-online-offers>Handelsangebote ('+onlineSnapshot.offers.filter(o=>o.status==='open').length+')</button>':'')+'</div>';
 const quick=$('quickAction'),primary=$('actions').querySelector('.cta');
 quick.hidden=!primary;quick.disabled=!primary||busy||(['roll','end'].includes(phase)&&primary.disabled);
 quick.textContent=({buy:'Kauf ansehen',card:'Karte ansehen',auction:'Auktion öffnen',debt:'Zahlung ansehen',finished:'Ergebnis ansehen'})[phase]||primary?.textContent||'';
 if(['roll','end'].includes(phase)&&primary?.disabled)quick.textContent='Warten …';
 const manager=E.player(state,inspected)||(onlineMode?E.player(state,ownId()):(phase==='finished'?p:E.actor(state)));
 const properties=E.own(state,manager);
 const builder=E.player(state,managerId()),streets=builder?E.own(state,builder).filter(f=>f.type==='street'):[];
 $('buildCount').textContent=streets.length+' Grundstück'+(streets.length===1?'':'e');
 $('buildBtn').disabled=busy;
 $('portfolio').innerHTML='<div class="panel-title"><h3>'+esc(manager.name)+' · Besitz</h3><span class="mini">'+properties.length+'</span>'+(onlineMode&&manager.id!==ownId()?'<button class="text-btn" data-inspect="'+ownId()+'">Mein Besitz</button>':'')+'</div><div class="portfolio-list">'+(properties.length?properties.map(f=>{const prop=state.properties[f.id];return '<button class="portfolio-item" data-property="'+f.id+'" style="--swatch:'+(f.color||'#8ca6a2')+'"><i></i><b>'+esc(f.name)+'</b><span>'+(prop.mortgaged?'Hypothek':prop.buildings===5?'Hotel':prop.buildings?prop.buildings+' Häuser':'Miete '+fmt(E.rent(state,f.id)))+'</span></button>';}).join(''):'<span class="muted">Noch keine Grundstücke.</span>')+'</div><p class="tiny">Bankbestand: '+state.houses+' Häuser · '+state.hotels+' Hotels · '+manager.permits.length+' Freigabekarte(n)</p>';
 $('recent').innerHTML=historyHTML(state.history.slice(0,4));
}
$('quickAction').addEventListener('click',()=>{
 if(!state||busy)return;
 const primary=$('actions').querySelector('.cta');
 if(!primary)return;
 if(['roll','end'].includes(state.phase)){if(!primary.disabled)primary.click();}
 else $('actions').scrollIntoView({block:'start',behavior:reduce()?'instant':'smooth'});
});
function render(){if(!state)return;renderWelcome();if(!shown)return;renderPlayers();renderBoard(state);drawDice(state.dice);$('diceLabel').textContent=state.revision?'Wurf '+state.dice.join(' + ')+' = '+state.dice.reduce((a,b)=>a+b,0)+(state.extra?' · Pasch!':''):'Bereit zum Würfeln';actionView();}
function buildDialog(){
 const p=E.player(state,managerId());if(!p)return;
 const board=D.boardFor(state),owned=E.own(state,p),streets=owned.filter(f=>f.type==='street'),other=owned.filter(f=>f.type!=='street');
 const modal=$('modal'),scroll=modalType==='build'?modal.scrollTop:0;
 const unavailable=busy?'Die Aktion wird ausgeführt.':p.out||state.phase==='finished'?'Die Partie ist für dich beendet.':onlineMode&&!onlineConnected?'Verbindung unterbrochen – warte auf den Abgleich.':!canAct()?'Du kannst bauen, sobald du wieder an der Reihe bist.':!['roll','end','debt'].includes(state.phase)?'Schliesse zuerst die aktuelle Feldaktion ab.':'';
 const reason=(f,type,group)=>{
  if(unavailable)return unavailable;
  const q=state.properties[f.id];
  if(type==='BUILD'){
   if(q.buildings===5)return 'Hier steht bereits ein Hotel.';
   const missing=group.filter(x=>state.properties[x.id].owner!==p.id);
   if(missing.length)return 'Dir fehlt: '+missing.map(x=>x.name).join(', ')+'.';
   const mortgaged=group.filter(x=>state.properties[x.id].mortgaged);
   if(mortgaged.length)return 'Löse zuerst die Hypothek auf: '+mortgaged.map(x=>x.name).join(', ')+'.';
   const lower=group.filter(x=>state.properties[x.id].buildings<q.buildings);
   if(lower.length)return 'Baue zuerst gleichmässig auf: '+lower.map(x=>x.name).join(', ')+'.';
  }
  try{E.managementPreview(state,{type,id:f.id});return '';}catch(e){return e.message;}
 };
 const row=(f,group)=>{
  const q=state.properties[f.id],n=q.buildings,blocked=reason(f,'BUILD',group),sellBlocked=n?reason(f,'SELL',group):'';
  const icon='<svg viewBox="0 0 160 36" aria-hidden="true">'+(n===5?'<g transform="translate(80 19)">'+A.house(true,'#a74b3f')+'</g>':Array.from({length:4},(_,i)=>'<g transform="translate('+(20+i*40)+' 18)" opacity="'+(i<n?1:.22)+'">'+A.house(false,'#397052')+'</g>').join(''))+'</svg>';
  return '<article class="build-property" data-build-property="'+f.id+'"><div class="build-property-head"><button class="build-property-name text-btn" data-property="'+f.id+'">'+esc(f.name)+' ›</button><span>'+ (n===5?'1 Hotel':n+' '+(n===1?'Haus':'Häuser'))+'</span></div>'+icon+'<div class="build-rent"><span>Miete <b>'+fmt(E.rent(state,f.id))+'</b></span>'+(n<5?'<span>Nach Ausbau <b>'+fmt(f.rents[n+1])+'</b></span>':'')+'</div><div class="build-controls">'+(n<5?btn((n===4?'Hotel':'Haus')+' bauen · '+fmt(f.build),'BUILD','primary','data-id="'+f.id+'" '+(blocked?'disabled':'')):'')+(n?btn((n===5?'Hotel':'Haus')+' verkaufen · +'+fmt(Math.floor(f.build/2)),'SELL','secondary','data-id="'+f.id+'" '+(sellBlocked?'disabled':'')):'')+'</div>'+(blocked?'<p class="build-reason">'+esc(blocked)+'</p>':'')+(sellBlocked&&sellBlocked!==blocked?'<p class="build-reason">Verkauf: '+esc(sellBlocked)+'</p>':'')+'</article>';
 };
 const sections=D.districts.map(g=>{
  const group=board.filter(f=>f.group===g.id),mine=streets.filter(f=>f.group===g.id);
  if(!mine.length)return '';
  return '<section class="build-group" style="--swatch:'+g.color+'"><div class="build-group-heading"><h3>'+esc(g.name)+'</h3><span>'+mine.length+' / '+group.length+' · '+(mine.length===group.length?'Vollständig':'Unvollständig')+'</span></div>'+mine.map(f=>row(f,group)).join('')+'</section>';
 }).join('');
 openModal('build','Häuser & Hotels bauen',p.name+' · '+fmt(p.balance)+' Spielgeld','<div class="build-summary"><strong>So geht’s</strong><p>Besitze alle Grundstücke einer Farbgruppe. Baue dann gleichmässig Häuser darauf. Nach vier Häusern kannst du ein Hotel bauen.</p><span>Vorrat der Bank: '+state.houses+' Häuser · '+state.hotels+' Hotels</span></div><div id="propertyError" class="form-error" role="alert" hidden></div>'+(unavailable?'<p class="build-notice" role="status">'+esc(unavailable)+'</p>':'')+(sections||'<p class="build-notice">Noch keine bebaubaren Grundstücke. Kaufe zuerst Strassen auf dem Brett.</p>')+(other.length?'<section class="build-other"><h3>Weitere Grundstücke</h3><p>Verkehrslinien und Werke können nicht bebaut werden.</p>'+other.map(f=>'<button class="ghost" data-property="'+f.id+'">'+esc(f.name)+' ›</button>').join('')+'</section>':'')+'<div class="modal-footer"><button class="secondary" data-close>Zurück zum Spiel</button></div>');
 modal.scrollTop=scroll;
}
function propertyHTML(id){
 const f=D.boardFor(state)[id],q=state?.properties[id];if(!f)return;openPropertyId=id;
 if(!f.price){openModal('field',f.name,'Spielfeld '+(id+1),'<div class="property-art">'+A.propertyArt(f)+'</div><p>'+esc(({start:'Beim Vorbeiziehen erhältst du das Rundengehalt.',post:'Ziehe eine Stadtpost-Karte.',event:'Ziehe eine Stadtleben-Karte.',tax:'Stadtsteuer bezahlen.',tax2:'Quartierabgabe bezahlen.',park:'Wenn aktiviert, erhältst du den gesamten Parktopf.',visit:'Nur zu Besuch, sofern du nicht festgehalten wirst.',detain:'Gehe direkt zur Kontrollstation ohne Rundengehalt.'})[f.type]||'Sonderfeld')+'</p>'+(f.type==='park'?'<div class="price-line"><span>Parktopf</span><b>'+fmt(state.pot)+'</b></div>':''));return;}
 const owner=q?.owner?who(q.owner):'Frei';const row=(n,v,highlight=false)=>'<div class="detail-row '+(highlight?'highlight':'')+'"><span>'+esc(n)+'</span><b>'+esc(v)+'</b></div>';
 let details=row('Eigentümer',owner)+row('Kaufpreis',fmt(f.price))+row('Aktuelle Miete',q?.owner?fmt(E.rent(state,id)):'—',true);
 if(f.type==='street'){details+=f.rents.map((r,i)=>row(['Grundmiete','1 Haus','2 Häuser','3 Häuser','4 Häuser','Hotel'][i],fmt(r))).join('')+row('Gebäude je Stufe',fmt(f.build))+row('Gebäude',q?.buildings===5?'Hotel':String(q?.buildings||0));}
 else if(f.type==='transit')details+=row('1 / 2 / 3 / 4 Linien','24 / 48 / 96 / 192');else details+=row('1 / 2 Werke','4× / 9× Würfelsumme');
 details+=row('Hypothekenwert',fmt(f.mortgage))+row('Ablösung',fmt(f.mortgage+Math.ceil(f.mortgage*(state?.settings.interest??10)/100)))+row('Status',q?.mortgaged?'Belastet':'Unbelastet');
 let controls='';const ownProperty=state&&q?.owner===managerId();
 if(ownProperty){
  const reasons=[];const trial=type=>{if(!canAct())return 'disabled';try{E.managementPreview(state,{type,id});return '';}catch(e){if(!reasons.includes(e.message))reasons.push(e.message);return 'disabled title="'+esc(e.message)+'"';}};
  const building=q.buildings===5?'Hotel':q.buildings+' Häuser',nextBuild=q.buildings===4?'Hotel bauen':'Haus bauen',sell=q.buildings===5?'Hotel verkaufen':'Haus verkaufen';
  controls='<div class="build-preview"><span>'+esc(building)+'</span><svg viewBox="0 0 160 36" aria-hidden="true">'+(q.buildings===5?'<g transform="translate(80 19)">'+A.house(true,'#a74b3f')+'</g>':Array.from({length:4},(_,i)=>'<g transform="translate('+(20+i*40)+' 18)" opacity="'+(i<q.buildings?1:i===q.buildings?.38:.11)+'">'+A.house(false,'#397052')+'</g>').join(''))+'</svg>'+(f.type==='street'&&q.buildings<5?'<small>Nächste Miete: '+fmt(f.rents[q.buildings+1])+' · Baukosten '+fmt(f.build)+'</small>':'')+'</div>';
  if(f.type!=='street')controls='';
  controls+='<div class="property-buttons">'+(f.type==='street'?btn(nextBuild+' · '+fmt(f.build),'BUILD','primary','data-id="'+id+'" '+trial('BUILD'))+btn(sell+' · '+fmt(Math.floor(f.build/2)),'SELL','secondary','data-id="'+id+'" '+trial('SELL')):'')+(q.mortgaged?btn('Hypothek zurückzahlen','REDEEM','primary','data-id="'+id+'" '+trial('REDEEM')):btn('Hypothek aufnehmen','MORTGAGE','secondary','data-id="'+id+'" '+trial('MORTGAGE')))+'</div>'+(!canAct()?'<p class="tiny restriction">Du kannst deinen Besitz verwalten, sobald du wieder an der Reihe bist.</p>':'')+(reasons.length?'<p class="tiny restriction">'+reasons.map(esc).join(' · ')+'</p>':'');
 }
 if(canAct()&&state?.phase==='buy'&&E.current(state).pos===id)controls+='<div class="modal-footer">'+btn('Grundstück kaufen','BUY','primary',E.current(state).balance<f.price?'disabled':'')+btn('Nicht kaufen · versteigern','DECLINE','secondary')+'</div>';
 openModal('property',f.name,'Besitzkarte · '+(D.districts.find(g=>g.id===f.group)?.name|| (f.type==='transit'?'Verkehrslinie':'Versorgung')),'<div class="property-banner" style="--swatch:'+(f.color||'#557e78')+'"><span>'+esc(owner)+'</span><strong>'+fmt(f.price)+'</strong></div><div class="property-art">'+A.propertyArt(f)+'</div>'+(window.City3D?.canPreview(id)?'<button class="secondary property-preview-toggle" data-preview-model="'+id+'">3D-Modell ansehen</button><div id="landmarkPreview" hidden></div>':'')+'<div class="property-quick-rent"><span>Aktuelle Miete</span><strong>'+esc(q?.owner?fmt(E.rent(state,id)):'—')+'</strong></div>'+controls+'<div id="propertyError" class="form-error" hidden></div>'+'<h3 class="property-rates-heading">Mietstaffel &amp; Werte</h3><div class="detail-table">'+details+'</div>'+(window.CityLandmarks?.modelLink(id)?'<details class="model-archive"><summary>3D-Modell (GLB)</summary><a class="subtle-link" href="'+window.CityLandmarks.modelLink(id)+'" download>Modell herunterladen</a></details>':''));
}
function tradeDialog(partner){
 const p=E.player(state,managerId()),others=E.active(state).filter(q=>q!==p),other=others.find(x=>x.id===partner)||others[0];if(!other){toast('Kein Handelspartner verfügbar.');return;}
 const side=(person,key)=>'<div class="trade-box"><h3 class="trade-side-title">'+(key==='give'?'Ich gebe':'Ich bekomme')+'</h3><div class="trade-person">'+A.tokenSVG(person.token,tok(person).color)+'<div><h3>'+esc(person.name)+'</h3><b>'+fmt(person.balance)+'</b></div></div><label>Geldbetrag<input type="number" inputmode="numeric" min="0" step="1" id="trade-'+key+'-cash" value="0"></label><p class="tiny">Grundstücke und Freigabekarten</p><div class="checklist">'+E.own(state,person).map(f=>'<label><input type="checkbox" data-trade-prop="'+key+'" value="'+f.id+'"><span class="trade-mini-art">'+A.propertyArt(f)+'</span><span class="trade-property-name" style="border-left:4px solid '+(f.color||'#597873')+'"><b>'+esc(f.name)+'</b><small>'+fmt(f.price)+(state.properties[f.id].mortgaged?' · Hypothek':'')+'</small></span></label>').join('')+person.permits.map(id=>'<label><input type="checkbox" data-trade-card="'+key+'" value="'+esc(id)+'">Freigabekarte</label>').join('')+'</div></div>';
 openModal('trade',counter?'Gegenangebot':'Handelsangebot','Wähle, was du abgibst und was du dafür bekommst.','<label>Handelspartner<select id="tradePartner" '+(counter?'disabled':'')+'>'+others.map(q=>'<option value="'+q.id+'" '+(q===other?'selected':'')+'>'+esc(q.name)+'</option>').join('')+'</select></label><div class="pair">'+side(p,'give')+side(other,'take')+'</div><div class="trade-summary" aria-live="polite"><h3>Dein Angebot im Überblick</h3><p><b>Du gibst:</b> <span id="tradeSummaryGive"></span></p><p><b>Du erhältst:</b> <span id="tradeSummaryTake"></span></p></div><div id="tradeError" class="form-error" hidden></div><p class="tiny">Bebaute Quartiere müssen vor dem Handel geräumt werden. Beide Spieler müssen dem Angebot zustimmen.</p><div class="modal-footer"><button data-close class="secondary">Abbrechen</button><button class="primary" data-trade-confirm>'+(onlineMode?'Angebot senden':'Beide bestätigen')+'</button></div>');updateTradeSummary();
}
function updateTradeSummary(){
 const board=state?D.boardFor(state):[],summary=side=>{
  const cash=$('trade-'+side+'-cash')?.valueAsNumber,parts=[];
  if(Number.isSafeInteger(cash)&&cash>0)parts.push(fmt(cash)+' Spielgeld');else if(cash!==0)parts.push('Geldbetrag prüfen');
  const prop=[...document.querySelectorAll('[data-trade-prop="'+side+'"]:checked')].map(el=>board[Number(el.value)]?.name).filter(Boolean);
  const n=document.querySelectorAll('[data-trade-card="'+side+'"]:checked').length;
  return [...parts,...prop,...(n?[n+' Freigabekarte'+(n===1?'':'n')]:[])].join(' · ')||'Nichts ausgewählt';
 };
 if($('tradeSummaryGive'))$('tradeSummaryGive').textContent=summary('give');
 if($('tradeSummaryTake'))$('tradeSummaryTake').textContent=summary('take');
}
function transferDialog(){const p=E.actor(state);openModal('transfer','Geld senden',p.name+' überweist Spielgeld.','<label>Empfänger<select id="transferTo">'+E.active(state).filter(q=>q!==p).map(q=>'<option value="'+q.id+'">'+esc(q.name)+'</option>').join('')+'</select></label><label style="margin-top:10px">Betrag<input type="number" id="transferAmount" inputmode="numeric" min="1" step="1"></label><div id="transferError" class="form-error" hidden></div><div class="modal-footer"><button class="secondary" data-close>Abbrechen</button><button class="primary" data-transfer-confirm>Senden</button></div>');}
function rulesDialog(){openModal('rules','Spielregeln','Quartier ist ein eigenständiges Stadt- und Grundstücksspiel. Alle Beträge sind Spielgeld.','<div class="stack"><h3>Spielablauf</h3><p>Würfle, ziehe im Kreis und führe die Aktion des Feldes aus. Ein Pasch ermöglicht einen weiteren Wurf. Drei Pasche nacheinander führen zur Kontrollstation. Beim Überschreiten des Stadttors wird das Rundengehalt gutgeschrieben.</p><h3>Besitz und Gebäude</h3><p>Freie Grundstücke kannst du kaufen oder versteigern. Fremde Grundstücke kosten Miete. Alle Strassen eines Quartiers verdoppeln die unbebaute Grundmiete; mit Gebäuden gilt die Mietstaffel. Baue und verkaufe gleichmässig, maximal vier Häuser oder ein Hotel. Verkaufserlös: die Hälfte der Baukosten. Der Bestand ist begrenzt.</p><h3>Hypotheken, Handel & Schulden</h3><p>Verpfände ein unbebautes Grundstück, um Spielgeld zu erhalten. Belastete Grundstücke werfen keine Miete ab. Ablösen kostet den Hypothekenwert plus Zins. Beim Handel belasteter Grundstücke zahlt der neue Besitzer die Zinsgebühr; bei Insolvenz werden belastete Grundstücke mit der Hypothek übertragen. Bankrott führt zur Liquidation und zum Ausscheiden, falls die offene Zahlung danach noch nicht möglich ist.</p><h3>Kontrolle und Sonderfelder</h3><p>Zur Freigabe brauchst du einen Pasch, einen Ausweis oder die Gebühr. Nach dem dritten erfolglosen Versuch wird die Gebühr fällig und du ziehst weiter. Steuern und optional weitere Gebühren landen im Parktopf. Auf Freiem Parken wird dieser vollständig ausgezahlt. Die Stadtpost und Stadtleben-Karten haben eigene Effekte.</p><h3>Versteigerungen</h3><p>Alle aktiven Spieler geben nacheinander Gebote ab oder steigen aus. Das höchste finanzierbare Gebot gewinnt. Wenn alle ablehnen, bleibt das Grundstück frei.</p></div>');}
function settingsDialog(){
 const options=(items,selected)=>items.map(([v,l])=>'<option value="'+v+'" '+(v===selected?'selected':'')+'>'+l+'</option>').join('');
 openModal('settings','Darstellung','Passe QUARTIER auf diesem Gerät an. Spielregeln bleiben unverändert.','<div class="pair"><label>Design<select id="optTheme">'+options([['dark','Dunkel'],['light','Hell'],['system','System']],prefs.theme)+'</select></label><label>Tempo<select id="optSpeed">'+options([['slow','Atmosphärisch'],['normal','Normal'],['fast','Schnell'],['off','Aus']],prefs.speed)+'</select></label></div><div class="pair"><label>Grafikqualität<select id="optQuality">'+options([['auto','Automatisch'],['high','Hoch'],['medium','Mittel'],['low','Niedrig']],prefs.quality)+'</select></label><label>Tischbeleuchtung<select id="optAmbience">'+options([['day','Tag'],['evening','Abend']],prefs.ambience)+'</select></label></div><label class="rule-checkbox"><input id="optCinematic" type="checkbox" '+(prefs.cinematic?'checked':'')+'> Kamera folgt wichtigen Bewegungen</label><label class="rule-checkbox"><input id="optAnimations" type="checkbox" '+(prefs.speed!=='off'?'checked':'')+'> Animationen</label><label class="rule-checkbox"><input id="optEffects" type="checkbox" '+(prefs.effects?'checked':'')+'> Geld- und Karteneffekte</label><label class="rule-checkbox"><input id="optSound" type="checkbox" '+(prefs.sound?'checked':'')+'> Kurze Geräusche</label><label>Effektlautstärke <input id="optVolume" type="range" min="0" max="100" value="'+(Number.isFinite(prefs.volume)?Math.min(100,Math.max(0,prefs.volume)):65)+'"></label><label class="rule-checkbox"><input id="optVibration" type="checkbox" '+(prefs.vibration?'checked':'')+'> Vibration (falls unterstützt)</label><p class="tiny">Darstellung wird getrennt vom Spielstand gespeichert. Beträge und Hausregeln stellst du beim Erstellen eines Spiels ein.</p><div class="modal-footer"><button class="secondary" data-close>Abbrechen</button><button class="primary" data-options-save>Speichern</button></div>');
}
function fieldsDialog(){openModal('fields','Alle Spielfelder','Wähle ein Feld für die vollständigen Informationen.','<div class="field-list">'+D.boardFor(state).map(f=>'<button data-property="'+f.id+'"><span style="background:'+(f.color||'#95aa9a')+'"></span><b>'+esc(f.name)+'</b><small>'+(f.price?fmt(f.price):'Sonderfeld')+'</small></button>').join('')+'</div>');}
function historyDialog(){openModal('history','Transaktionsverlauf','Neueste Buchungen zuerst.',historyHTML(state.history));}
async function perform(a,origin=''){
 if(onlineMode){if(busy)return;if(!onlineConnected){toast('Verbindung unterbrochen. Bitte warte auf den Abgleich.');return;}try{if(a.type==='TRADE'){const {other,...terms}=a;await onlineClient.act({...terms,type:counter?'COUNTER':'OFFER',to:other,offerId:counter?.id});counter=null;closeModal();toast('Angebot versendet.');}else{if(!canAct())throw Error('Du bist nicht am Zug.');delete a.dice;onlineActionId=a.id;await onlineClient.act(a);}}catch(e){const output=$((origin||'property')+'Error');if(output&&$('modal').open){output.hidden=false;output.textContent=e.message;}else toast(e.message);}return;}
 if(!state||busy||!checkStale())return;let next;
 try{next=E.dispatch(state,a);}catch(e){effectSound('error');const output=$((origin?origin:'property')+'Error');if(output&&$('modal').open){output.hidden=false;output.textContent=e.message;}else toast(e.message);return;}
 await present(next,a);
}
async function present(next,a){
 const prev=state,before=modalType;busy=true;state=next;save(next);if(!onlineMode)inspected=null;
 // Commit exactly once before presentation. Never render next-phase actions while moving.
 const keepModal=before==='build'||onlineMode&&['trade','offers','settings','leave','rules','history','field','fields','property'].includes(before)&&a.remote;
 if($('modal').open&&!keepModal)closeModal();
 $('game').setAttribute('aria-busy','true');$('quickAction').disabled=true;$('quickAction').textContent='Bitte warten …';
 document.querySelectorAll('#actions button,#portfolio button,#players button,#buildBtn,dialog[data-view=build] [data-act]').forEach(b=>b.disabled=true);
 const c=new Motion.AnimationController({...prefs,speed:reduce()?'off':prefs.speed},next.revision);activeController=c;
 if(c.enabled){$('actions').innerHTML='<div class="action-card progress-card" role="status"><div class="progress-indicator"></div><h2 id="motionTitle">'+(a.type==='ROLL'?'Würfelt …':'Aktion wird ausgeführt …')+'</h2><p>Der Spielstand ist gespeichert.</p></div>';}
 try{
  if(a.type==='ROLL'){$('diceLabel').textContent='Würfelt …';effectSound('roll');await Dice.roll($('dicePair'),next.dice,c);$('diceLabel').textContent='Wurf '+next.dice.join(' + ')+' = '+next.dice.reduce((x,y)=>x+y,0)+(next.extra?' · Pasch!':'');effectSound('land');vibrate();if($('motionTitle'))$('motionTitle').textContent='Figur bewegt sich …';}
  if(next.lastMove){if(c.enabled)window.City3D?.followField(next.lastMove.path?.at(-1));await Motion.movement($('board'),prev,next,c,effectSound);}
  if(next.phase==='card'&&prev.card?.id!==next.card?.id){effectSound('card');await Motion.card($('board'),next,c);}
  if(a.type==='BUILD'||a.type==='SELL')effectSound('build');
  await Motion.buildings($('board'),prev,next,c);
  if(Motion.newTransactions(prev,next).length){effectSound('coin');if($('motionTitle'))$('motionTitle').textContent='Spielgeld wird gebucht …';}
  await Motion.money(prev,next,c);
 }catch(e){console.warn('Animation beendet:',e.message);}finally{
  c.close();window.City3D?.endFollow();activeController=null;busy=false;$('game').removeAttribute('aria-busy');$('effectsLayer').replaceChildren();render();
 }
 if(!a.remote&&before==='property'&&['BUILD','SELL','MORTGAGE','REDEEM'].includes(a.type)&&a.id!==undefined)propertyHTML(a.id);
 if(keepModal&&modalType==='property'&&openPropertyId!==null)propertyHTML(openPropertyId);
 if(keepModal&&modalType==='offers')offersDialog();
 if(keepModal&&modalType==='build')buildDialog();
 if(onlineMode&&pendingSnapshot){const p=pendingSnapshot;pendingSnapshot=null;acceptSnapshot(p,true);}
}
function askNew(){if(state||storageError){openModal('confirm-new','Neue Runde beginnen?','Das digitale Spiel wird ersetzt. Deine elektronische Bank bleibt unverändert.','<div class="modal-footer"><button data-close class="secondary">Abbrechen</button><button data-new-confirm class="primary">Weiter zur Einrichtung</button></div>');}else beginSetup();}
function zoomTo(n){zoom=Math.max(1,Math.min(2.5,n));$('boardSurface').style.width=(zoom*100)+'%';if(zoom===1){$('boardViewport').scrollLeft=0;$('boardViewport').scrollTop=0;}}
function num(id){const el=$(id);return el?el.valueAsNumber:NaN;}
document.addEventListener('click',e=>{
 const link=e.target.closest('a.wordmark,a.top-link');if(link&&onlineMode&&shown&&state?.phase!=='finished'){e.preventDefault();showHome();return;}
 const b=e.target.closest('button,[data-field]');if(!b)return;
 if(b.hasAttribute('data-close')){closeModal();return;}
 if(b.hasAttribute('data-home-confirm')){closeModal();showHome(true);return;}if(b.hasAttribute('data-reconnect')){getClient().reconnect()?.catch(err=>toast(err.message));return;}if(b.id==='newBtn'){askNew();return;}if(b.id==='continueBtn'){showGame();return;}if(b.id==='homeBtn'||b.hasAttribute('data-home')){showHome();return;}
 if(b.id==='settingsBtn'){if(!busy)settingsDialog();return;}if(b.id==='rulesBtn'){if(!busy)rulesDialog();return;}if(b.id==='historyBtn'){if(!busy)historyDialog();return;}if(b.id==='fieldsBtn'){if(!busy)fieldsDialog();return;}
 if(b.hasAttribute('data-build-menu')){if(!busy&&state&&shown)buildDialog();return;}
 if(b.id==='view3dBtn'){zoomTo(1);return;}if(b.id==='zoomIn'){if(!window.City3D?.zoomBy(.25))zoomTo(zoom+.25);return;}if(b.id==='zoomOut'){if(!window.City3D?.zoomBy(-.25))zoomTo(zoom-.25);return;}if(b.id==='zoomReset'){zoomTo(1);window.City3D?.reset();return;}
 if(b.id==='fullBtn'){if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});else if(document.documentElement.requestFullscreen)document.documentElement.requestFullscreen().catch(()=>toast('Vollbild wird von diesem Browser nicht unterstützt.'));else toast('Vollbild ist in diesem Browser nicht verfügbar.');return;}
 if(b.hasAttribute('data-choose-token')){captureSetup();setupPicker=setupPicker===Number(b.dataset.chooseToken)?-1:Number(b.dataset.chooseToken);setupDialog();return;}
 if(b.hasAttribute('data-token-pick')){captureSetup();setupRows[Number(b.dataset.setupIndex)].token=b.dataset.tokenPick;setupPicker=-1;setupDialog();return;}
 if(b.hasAttribute('data-new-confirm')){beginSetup();return;}
 if(b.hasAttribute('data-setup-count')){captureSetup();const n=Number(b.dataset.setupCount);if(n>0&&setupRows.length<6){const token=D.tokens.find(t=>!setupRows.some(p=>p.token===t.id))?.id;setupRows.push({name:'Spieler '+(setupRows.length+1),token});}if(n<0&&setupRows.length>2)setupRows.pop();setupDialog();return;}
 if(b.hasAttribute('data-start')){startNew();return;}
 if(b.hasAttribute('data-options-save')){if(state&&!checkStale())return;prefs={theme:$('optTheme').value,speed:$('optAnimations').checked?($('optSpeed').value==='off'?'normal':$('optSpeed').value):'off',effects:$('optEffects').checked,sound:$('optSound').checked,vibration:$('optVibration').checked,quality:$('optQuality').value,ambience:$('optAmbience').value,cinematic:$('optCinematic').checked,volume:$('optVolume').valueAsNumber};savePrefs();if(state&&!onlineMode){state.settings.animations=prefs.speed!=='off';state.settings.sound=prefs.sound;state.settings.vibration=prefs.vibration;save(state);}closeModal();render();return;}
 if(b.id==='resumeOnlineBtn'){resumeOnline();return;}if(b.id==='onlineBtn'){onlineMenu();return;}
 if(b.hasAttribute('data-online-offers')){offersDialog();return;}
 if(busy||!state)return;
 if(b.dataset.previewModel){const p=$('landmarkPreview');if(!p)return;if(!p.hidden){p.hidden=true;b.textContent='3D-Modell ansehen';}else if(window.City3D?.preview(Number(b.dataset.previewModel),p)){p.hidden=false;b.textContent='3D-Modell schliessen';}else toast('3D-Modell momentan nicht verfügbar.');return;}
 if(b.dataset.inspect){inspected=b.dataset.inspect;document.querySelectorAll('#players [data-inspect]').forEach(el=>{const active=el.dataset.inspect===inspected;el.classList.toggle('inspected',active);el.setAttribute('aria-pressed',String(active));});actionView();return;}
 if(b.dataset.field!==undefined||b.dataset.property!==undefined){propertyHTML(Number(b.dataset.field??b.dataset.property));return;}
 if(b.hasAttribute('data-trade')){counter=null;tradeDialog();return;}if(b.hasAttribute('data-transfer')){transferDialog();return;}
 if(b.hasAttribute('data-trade-confirm')){const values=(attr,k)=>Array.from(document.querySelectorAll('['+attr+'="'+k+'"]:checked')).map(el=>attr==='data-trade-prop'?Number(el.value):el.value);perform({type:'TRADE',other:$('tradePartner').value,give:values('data-trade-prop','give'),take:values('data-trade-prop','take'),giveCards:values('data-trade-card','give'),takeCards:values('data-trade-card','take'),cashGive:num('trade-give-cash'),cashTake:num('trade-take-cash')},'trade');return;}
 if(b.hasAttribute('data-transfer-confirm')){perform({type:'TRANSFER',to:$('transferTo').value,amount:num('transferAmount')},'transfer');return;}
 if(b.hasAttribute('data-bankrupt-confirm')){perform({type:'BANKRUPT'});return;}
 const type=b.dataset.act;if(type){
  if(type==='BANKRUPT'){openModal('bankrupt','Runde aufgeben?','Gebäude werden liquidiert. Wenn die Schuld danach noch nicht zahlbar ist, scheidet der Spieler aus.','<div class="modal-footer"><button data-close class="secondary">Abbrechen</button><button class="danger" data-bankrupt-confirm>Liquidieren</button></div>');return;}
  const a={type};if(type==='ROLL'&&!onlineMode)a.dice=[E.randomInt(6)+1,E.randomInt(6)+1];if(type==='BID')a.amount=num('auctionAmount');if(b.dataset.id!==undefined)a.id=Number(b.dataset.id);if(modalType==='build'&&onlineMode){document.querySelectorAll('dialog[data-view=build] [data-act]').forEach(el=>el.disabled=true);perform(a).finally(()=>{if(modalType==='build'&&!busy){const error=$('propertyError')?.textContent;buildDialog();if(error){$('propertyError').textContent=error;$('propertyError').hidden=false;}}});}else perform(a);
 }
});
document.addEventListener('input',e=>{if(e.target.closest('dialog[data-view=trade]'))updateTradeSummary();});
document.addEventListener('change',e=>{if(e.target.closest('dialog[data-view=trade]'))updateTradeSummary();if(e.target.id==='optSpeed')$('optAnimations').checked=e.target.value!=='off';if(e.target.id==='optAnimations'&&e.target.checked&&$('optSpeed').value==='off')$('optSpeed').value='normal';if(e.target.id==='tradePartner')tradeDialog(e.target.value);if(e.target.matches('[data-setup-token]')){captureSetup();const i=Number(e.target.dataset.setupToken),v=setupRows[i].token;const dup=setupRows.findIndex((x,j)=>j!==i&&x.token===v);if(dup>=0){const newToken=D.tokens.find(t=>!setupRows.some(p=>p.token===t.id));if(newToken)setupRows[dup].token=newToken.id;setupDialog();}}});
document.addEventListener('keydown',e=>{const field=e.target.closest?.('[data-field]');if(field&&(e.key==='Enter'||e.key===' ')){e.preventDefault();field.dispatchEvent(new MouseEvent('click',{bubbles:true}));}});
$('modal').addEventListener('close',()=>{if(!$('modal').open)modalType='';});
$('modal').addEventListener('cancel',()=>{if(modalType==='reconnecting'&&!onlineMode){onlineClient?.stop();rememberOnline(false);}if(onlineMode&&!shown)showHome();});
$('modal').addEventListener('click',e=>{if(e.target===$('modal'))closeModal();});

function getClient(){
 if(!onlineClient)onlineClient=new window.QuartierOnlineClient(acceptSnapshot,(ok,msg)=>{if(onlineConnected!==ok){onlineConnected=ok;if(onlineMode&&shown&&!busy){actionView();if(modalType==='property'&&openPropertyId!==null)propertyHTML(openPropertyId);if(modalType==='build')buildDialog();}if(!ok)toast(msg||'Verbindung unterbrochen.');}});
 return onlineClient;
}
function resumeOnline(){
 const c=getClient();if(!c.code){onlineMenu();return;}
 openModal('reconnecting','Partie wird wieder verbunden','Dein Platz und dein Spielstand bleiben erhalten. Wir versuchen die Verbindung automatisch wiederherzustellen.','<p class="online-status" role="status">Verbindung wird aufgebaut …</p><div class="modal-footer"><button class="secondary" data-close>Zum Hauptmenü</button><button class="primary" data-reconnect>Erneut versuchen</button></div>');
 c.start();c.reconnect();
}
function onlineMenu(invite=''){
 const c=getClient();
 openModal('online-menu','Mit Freunden spielen','Private Lobby · 2–6 Spieler · nur Spielgeld','<div class="online-form"><label>Dein Name<input id="onlineName" maxlength="28" placeholder="Spitzname"></label><label>Deine Figur<select id="onlineToken">'+D.tokens.map(t=>'<option value="'+t.id+'">'+esc(t.name)+'</option>').join('')+'</select></label><div class="pair"><label>Spielerzahl<select id="onlineMax">'+[2,3,4,5,6].map(n=>'<option '+(n===4?'selected':'')+'>'+n+'</option>').join('')+'</select></label><label>Lobbycode<input id="onlineCode" maxlength="6" autocapitalize="characters" value="'+esc(invite)+'" placeholder="ZRH7K9"></label></div><label class="rule-checkbox"><input id="onlinePark" type="checkbox" checked> Parktopf aktiv</label><label class="rule-checkbox"><input id="onlineFees" type="checkbox" checked> Weitere Gebühren in den Parktopf</label><button class="primary" data-online-op="CREATE">Lobby erstellen</button><button class="secondary" data-online-op="JOIN">Lobby beitreten</button>'+(c.code?'<button class="ghost" data-online-op="SNAPSHOT">Letzte Online-Partie fortsetzen · '+esc(c.code)+'</button>':'')+'<p class="tiny" id="onlineError"></p></div>');
 $('onlineToken').value='fox';
}
function lobbyDialog(s){
 const link=new URL(location.pathname,location.href);link.searchParams.set('join',s.code);
 openModal('lobby','Lobby '+s.code,'Private Zürich-Runde · '+s.members.length+' / '+s.max+' Spieler','<div class="invite-code">'+esc(s.code)+'</div><div class="pair"><button class="secondary" data-invite-copy="'+esc(link.href)+'">Link kopieren</button><button class="secondary" data-invite-share="'+esc(link.href)+'">Einladen</button></div><div class="lobby-members">'+s.members.map(m=>'<div class="lobby-member">'+A.tokenSVG(m.token,D.tokens.find(t=>t.id===m.token).color)+'<div><strong>'+esc(m.name)+(m.id===s.me?' (du)':'')+'</strong><small>'+ (m.id===s.host?'Gastgeber · ':'')+(m.ready?'Bereit':'Wartet')+'</small></div></div>').join('')+'</div><div class="modal-footer"><button class="ghost" data-room-action="LEAVE">Verlassen</button><button class="secondary" data-room-action="READY">'+(s.members.find(m=>m.id===s.me)?.ready?'Nicht bereit':'Bereit')+'</button>'+(s.me===s.host?'<button class="primary" data-room-action="START" '+(s.members.length<2||!s.members.every(x=>x.ready)?'disabled':'')+'>Spiel starten</button>':'')+'</div><p id="onlineError" class="tiny"></p>');
}
function acceptSnapshot(s,changed){
 const recovered=!onlineConnected;onlineConnected=true;
 if(!onlineMode){localGame=state;onlineMode=true;}
 onlineSnapshot=s;rememberOnline(true);if(new URLSearchParams(location.search).has('join')){const u=new URL(location.href);u.searchParams.delete('join');history.replaceState(null,'',u);}
 if(!s.game){if(changed||modalType!=='lobby')lobbyDialog(s);return;}
 if(!shown||!state||state.id!==s.game.id){state=s.game;closeModal();showGame();return;}
 if(busy){pendingSnapshot=s;return;}
 if(!changed){const presence=s.members.map(m=>m.id+':'+m.online).join('|');if(presence!==$('players').dataset.presence){$('players').dataset.presence=presence;renderPlayers();}if(recovered){actionView();if(modalType==='property'&&openPropertyId!==null)propertyHTML(openPropertyId);if(modalType==='build')buildDialog();}return;}
 if(s.game.revision===state.revision){actionView();if(modalType==='offers')offersDialog();if(modalType==='build')buildDialog();return;}
 if(s.game.revision===state.revision+1){present(s.game,{type:s.lastAction?.type||'',id:s.lastAction?.propertyId??onlineActionId,remote:s.lastAction?.member!==ownId()});}
 else{state=s.game;render();if(modalType==='build')buildDialog();}
}
function offersDialog(){
 const s=onlineSnapshot;
 const side=(o,which)=>{const g=which==='give';return [fmt(g?o.cashGive:o.cashTake)+' Spielgeld',...(g?o.give:o.take).map(id=>D.boardFor(state)[id].name),...(g?o.giveCards:o.takeCards).map(()=> 'Freigabekarte')].map(esc).join(' · ');};
 openModal('offers','Handelsangebote','Annehmen, ablehnen oder ein Gegenangebot erstellen.','<button class="primary" data-trade>Neues Angebot</button><div class="offer-list">'+(s.offers.length?s.offers.slice().reverse().map(o=>'<div class="offer-box"><strong>'+esc(who(o.from))+' → '+esc(who(o.to))+'</strong><p>Ich gebe: '+side(o,o.from===s.me?'give':'take')+'</p><p>Ich bekomme: '+side(o,o.from===s.me?'take':'give')+'</p><small>'+esc(({open:'Offen',accepted:'Angenommen',rejected:'Abgelehnt',withdrawn:'Zurückgezogen',expired:'Abgelaufen',replaced:'Durch Gegenangebot ersetzt'})[o.status]||o.status)+'</small>'+(o.status==='open'?(o.to===s.me?'<div class="pair"><button data-offer="ACCEPT" data-offer-id="'+o.id+'" class="primary">Annehmen</button><button data-offer="REJECT" data-offer-id="'+o.id+'" class="secondary">Ablehnen</button></div><button class="ghost" data-counter="'+o.id+'">Gegenangebot</button>':'<button class="ghost" data-offer="WITHDRAW" data-offer-id="'+o.id+'">Zurückziehen</button>'):'')+'</div>').join(''):'<p>Noch keine Angebote.</p>')+'</div>');
}
let counter=null,onlineActionId,openPropertyId=null;
document.addEventListener('click',async e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.hasAttribute('data-close')&&modalType==='lobby'&&!shown){showHome();}
 if(b.dataset.onlineOp){e.stopImmediatePropagation();const c=getClient();b.disabled=true;try{const op=b.dataset.onlineOp;const body=op==='SNAPSHOT'?{}:{code:$('onlineCode').value.trim().toUpperCase(),name:$('onlineName').value,token:$('onlineToken').value,max:Number($('onlineMax').value),park:$('onlinePark').checked,feesToPark:$('onlineFees').checked,economy:'zurich-v4'};await c.enter(op,body);}catch(err){const el=$('onlineError');if(el)el.textContent=err.message;else toast(err.message);b.disabled=false;}return;}
 if(b.dataset.roomAction){e.stopImmediatePropagation();try{const t=b.dataset.roomAction;await getClient().act({type:t,ready:!onlineSnapshot.members.find(m=>m.id===ownId())?.ready});if(t==='LEAVE'){closeModal();showHome();}}catch(err){toast(err.message);}return;}
 if(b.dataset.inviteCopy||b.dataset.inviteShare){const link=b.dataset.inviteCopy||b.dataset.inviteShare;try{if(b.dataset.inviteShare&&navigator.share)await navigator.share({title:'QUARTIER Zürich',url:link});else{await navigator.clipboard.writeText(link);toast('Einladungslink kopiert.');}}catch{window.prompt('Einladungslink',link);}return;}
 if(b.dataset.offer){try{await getClient().act({type:b.dataset.offer,offerId:b.dataset.offerId});if(!busy)offersDialog();}catch(err){toast(err.message);}return;}
 if(b.dataset.counter){counter=onlineSnapshot.offers.find(o=>o.id===b.dataset.counter);if(!counter)return;tradeDialog(counter.from);$('trade-give-cash').value=counter.cashTake;$('trade-take-cash').value=counter.cashGive;document.querySelectorAll('[data-trade-prop],[data-trade-card]').forEach(el=>{const group=el.hasAttribute('data-trade-prop')?'prop':'card',side=el.getAttribute('data-trade-'+group),list=group==='prop'?(side==='give'?counter.take:counter.give):(side==='give'?counter.takeCards:counter.giveCards);el.checked=list.includes(group==='prop'?Number(el.value):el.value);});updateTradeSummary();return;}
},true);
load();loadPrefs();renderBoard(null,true);renderWelcome();
const invite=new URLSearchParams(location.search).get('join');if(resumeFlag()&&getClient().code&&(!invite||invite===getClient().code)){resumeOnline();}else if(invite)onlineMenu(invite);
if('serviceWorker' in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('../sw.js').catch(()=>{});
})();

