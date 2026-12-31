/* Presentation only: no game-engine mutations occur in this module. */
(function(root){
'use strict';
class AnimationController{
 constructor(prefs,revision){this.revision=revision;this.factor={slow:1.35,normal:1,fast:.55,off:0}[prefs.speed]??1;this.enabled=this.factor>0&&!document.hidden&&!matchMedia('(prefers-reduced-motion: reduce)').matches;this.effects=prefs.effects;this.active=new Set();this.cancelled=false;this.visibility=()=>{if(document.hidden)this.cancel();};document.addEventListener('visibilitychange',this.visibility);}
 animate(el,frames,duration,options={}){
  if(!this.enabled||this.cancelled||!el?.animate)return Promise.resolve();
  let a;try{a=el.animate(frames,{duration:duration*this.factor,easing:'cubic-bezier(.2,.75,.3,1)',fill:'none',...options});}catch{return Promise.resolve();}
  this.active.add(a);return a.finished.catch(()=>{}).finally(()=>{this.active.delete(a);});
 }
 cancel(){this.cancelled=true;for(const a of this.active)try{a.cancel()}catch{}this.active.clear();}
 close(){this.cancel();document.removeEventListener('visibilitychange',this.visibility);}
}
async function movement(board,prev,next,c,notify){
 const move=next.lastMove;if(!move?.path?.length||!c.enabled)return;
 const B=root.CityBoard,node=board.querySelector('[data-token="'+move.player+'"]');if(!node)return;
 const old=prev.players.find(p=>p.id===move.player);if(!old)return;
 let from=old.pos,positions=B.piecePositions(prev,{[move.player]:from});
 const duration=move.jump?340:Math.min(112,1300/move.path.length);
 for(const id of move.path){
  if(c.cancelled)break;
  const p0=positions[move.player];const target=B.piecePositions(prev,{[move.player]:id});
  const p1=target[move.player];if(!p0||!p1)break;
  const hop=node.querySelector('.piece-hop'),shadow=node.querySelector('.piece-shadow');
  board.querySelectorAll('.field.walking').forEach(n=>n.classList.remove('walking'));
  const field=board.querySelector('[data-field="'+id+'"]');field?.classList.add('walking');if(from===old.pos||id===move.path[move.path.length-1])notify?.('step');
  // Keep other pieces in their correct non-overlapping positions throughout the walk.
  B.applyPositions(board,prev,{[move.player]:id});
  const base='translate('+p0.x+'px,'+p0.y+'px)',end='translate('+p1.x+'px,'+p1.y+'px)';
  await Promise.all([c.animate(node,[{transform:base},{transform:end}],duration),c.animate(hop,[{transform:'translateY(0)'},{transform:'translateY(-13px) rotate(-7deg)',offset:.45},{transform:'translateY(0)'}],duration),c.animate(shadow,[{opacity:.3},{opacity:.12,transform:'scale(.7)',offset:.48},{opacity:.3}],duration)]);
  positions=target;from=id;
 }
 board.querySelectorAll('.field.walking').forEach(n=>n.classList.remove('walking'));
 const land=board.querySelector('[data-field="'+from+'"]');if(land){land.classList.add('landing');await c.animate(land.querySelector('.tile-bg'),[{strokeWidth:3},{strokeWidth:6},{strokeWidth:2}],180);land.classList.remove('landing');}
}
function newTransactions(prev,next){const known=new Set(prev.history.map(h=>h.id));return next.history.filter(h=>!known.has(h.id)&&h.amount>0).reverse();}
function endpoint(id){if(id==='park')return document.querySelector('.treasury');if(id==='bank')return document.querySelector('#bankAnchor')||document.querySelector('#diceStage');return document.querySelector('[data-player="'+id+'"]');}
function middle(el){if(!el)return null;const r=el.getBoundingClientRect();if(r.width===0||r.height===0)return null;return {x:Math.max(12,Math.min(innerWidth-12,r.left+r.width/2)),y:Math.max(12,Math.min(innerHeight-12,r.top+r.height/2))};}
async function money(prev,next,c){
 if(!c.enabled||c.cancelled)return;
 const tx=newTransactions(prev,next),overlay=document.getElementById('effectsLayer');if(!overlay)return;
 const sum=tx.reduce((n,h)=>n+h.amount,0);
 if(tx.length&&c.effects){
  const jobs=[];
  for(const h of tx.slice(0,3)){
   const a=middle(endpoint(h.from)),b=middle(endpoint(h.to));if(!a||!b)continue;
   let remaining=h.amount;const levels=[500,100,50,20,10,5,1],cap=tx.length===1?5:2;
   for(let i=0;i<cap&&remaining>0;i++){
    const coin=document.createElement('i');coin.className='money-note';const note=levels.find(n=>n<=remaining)||1;remaining-=note;coin.style.setProperty('--note',({1:'#d9d4c6',5:'#b8ceda',10:'#d6b5d4',20:'#f0d2a4',50:'#b6d4a4',100:'#9cc8bd',500:'#d5bd87'})[note]);coin.innerHTML='<b>'+note+'</b><span>QUARTIER · SPIELGELD</span><svg viewBox="0 0 26 23"><path d="M2 20V5h7v15M17 20V5h7v15M2 5l3.5-4L9 5m8 0 3.5-4L24 5M9 20V11h8v9M1 22h24" fill="none" stroke="#395c4f" stroke-width="1.3"/></svg>';coin.style.left=a.x+'px';coin.style.top=a.y+'px';overlay.append(coin);
    const dx=b.x-a.x,dy=b.y-a.y;
    jobs.push(c.animate(coin,[{transform:'translate(-50%,-50%) scale(.75)',opacity:0},{transform:'translate('+dx*.28+'px,'+(dy*.28-28-i*7)+'px) scale(1)',opacity:1,offset:.3},{transform:'translate('+dx+'px,'+dy+'px) scale(.75)',opacity:.8,offset:.88},{transform:'translate('+dx+'px,'+dy+'px) scale(.4)',opacity:0}],430,{delay:i*28}).finally(()=>coin.remove()));
   }
   for(const [point,sign,kind] of [[a,'−','outflow'],[b,'+','inflow']]){
    const label=document.createElement('span');label.className='money-label '+kind;label.textContent=sign+root.CityEngine.format(h.amount);label.style.left=point.x+'px';label.style.top=point.y+'px';overlay.append(label);
    jobs.push(c.animate(label,[{transform:'translate(-50%,5px)',opacity:0},{transform:'translate(-50%,-12px)',opacity:1,offset:.25},{transform:'translate(-50%,-33px)',opacity:0}],460).finally(()=>label.remove()));
   }
  }
  await Promise.all(jobs);
 }
 if(sum||prev.players.some((p,i)=>p.balance!==next.players[i]?.balance)||prev.pot!==next.pot){
  const entries=next.players.map(p=>({el:document.querySelector('[data-balance="'+p.id+'"]'),from:prev.players.find(q=>q.id===p.id)?.balance??p.balance,to:p.balance}));entries.push({el:document.getElementById('parkTotal'),from:prev.pot,to:next.pot});
  const changed=entries.filter(x=>x.el&&x.from!==x.to);
  if(changed.length&&!c.cancelled){
   // Presentation interpolation only. The committed state is already saved.
   const started=performance.now(),d=250*c.factor;
   await new Promise(resolve=>{let done=false,frame,timer;const finish=()=>{if(done)return;done=true;cancelAnimationFrame(frame);clearTimeout(timer);for(const x of changed)x.el.textContent=root.CityEngine.format(x.to);resolve();};const tick=now=>{if(done)return;const progress=c.cancelled?1:Math.min(1,(now-started)/d);for(const x of changed)x.el.textContent=root.CityEngine.format(Math.round(x.from+(x.to-x.from)*progress));if(progress<1&&!document.hidden)frame=requestAnimationFrame(tick);else finish();};frame=requestAnimationFrame(tick);timer=setTimeout(finish,Math.max(100,d+100));});
  }
 }
}
async function card(board,next,c){if(next.phase!=='card'||!next.card||!c.enabled||!c.effects)return;const deck=board.querySelector('[data-deck-art="'+next.card.deck+'"]');const overlay=document.getElementById('effectsLayer');if(!deck||!overlay)return;const r=deck.getBoundingClientRect(),card=document.createElement('div');card.className='flying-card '+next.card.deck;card.style.left=(r.left+r.width/2)+'px';card.style.top=(r.top+r.height/2)+'px';card.textContent=next.card.deck==='event'?'STADTLEBEN':'STADTPOST';overlay.append(card);await c.animate(card,[{transform:'translate(-50%,-50%) scale(.5) rotateY(0deg)',opacity:0},{transform:'translate(-50%,-70%) scale(1.2) rotateY(180deg)',opacity:1,offset:.6},{transform:'translate(-50%,-100%) scale(.5) rotateY(360deg)',opacity:0}],520);card.remove();}
async function buildings(board,prev,next,c){
 if(!c.enabled||c.cancelled)return;
 const changed=Object.keys(next.properties).filter(id=>prev.properties[id]?.buildings!==next.properties[id]?.buildings||prev.properties[id]?.owner!==next.properties[id]?.owner||prev.properties[id]?.mortgaged!==next.properties[id]?.mortgaged);
 if(!changed.length)return;
 const jobs=[],svg=board.querySelector('.board-effects'),overlay=document.getElementById('effectsLayer');
 // Preserve only the old miniature building shapes during a sale; the real marks are patched below.
 for(const id of changed){
  const old=prev.properties[id],now=next.properties[id],tile=board.querySelector('[data-field="'+id+'"]');
  if(svg&&tile&&old.buildings>now.buildings){
   const oldMarks=Array.from(tile.querySelectorAll('.building-mark'));
   const ghost=document.createElementNS('http://www.w3.org/2000/svg','g');
   ghost.setAttribute('transform',tile.getAttribute('transform'));
   const paint=document.createElementNS('http://www.w3.org/2000/svg','g');
   for(const shape of old.buildings===5?oldMarks:oldMarks.slice(now.buildings))paint.append(shape.cloneNode(true));
   ghost.append(paint);svg.append(ghost);
   jobs.push(c.animate(paint,[{opacity:1,transform:'translateY(0)'},{opacity:0,transform:'translateY(-9px)'}],300).finally(()=>ghost.remove()));
  }
 }
 root.CityBoard.render(board,next);
 for(const id of changed.slice(0,6)){
  const old=prev.properties[id],now=next.properties[id],tile=board.querySelector('[data-field="'+id+'"]');
  if(now.buildings>old.buildings){for(const mark of tile.querySelectorAll('.building-mark'))jobs.push(c.animate(mark,[{opacity:0},{opacity:1}],300));}
  else if(old.owner!==now.owner||old.mortgaged!==now.mortgaged)jobs.push(c.animate(tile?.querySelector('.tile-marks'),[{opacity:.2},{opacity:1}],280));
  if(old.owner&&now.owner&&old.owner!==now.owner&&overlay&&c.effects){
   const a=middle(endpoint(old.owner)),b=middle(endpoint(now.owner));if(!a||!b)continue;
   const card=document.createElement('div');card.className='flying-card property-transfer';card.textContent=root.CityData.board[id].name;card.style.left=a.x+'px';card.style.top=a.y+'px';overlay.append(card);
   jobs.push(c.animate(card,[{transform:'translate(-50%,-50%) rotate(-8deg) scale(.75)',opacity:0},{transform:'translate('+((b.x-a.x)*.5)+'px,'+((b.y-a.y)*.5-26)+'px) rotate(5deg)',opacity:1,offset:.5},{transform:'translate('+(b.x-a.x)+'px,'+(b.y-a.y)+'px) scale(.6)',opacity:0}],450).finally(()=>card.remove()));
  }
 }
 await Promise.all(jobs);
}
root.CityMotion={AnimationController,movement,money,card,buildings,newTransactions};
})(window);

