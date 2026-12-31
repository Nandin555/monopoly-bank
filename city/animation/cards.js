/* An actual two-sided CSS 3D card, animated entirely from committed game state. */
(function(root){
'use strict';
const deckOf=(board,type)=>board.querySelector('[data-deck-art="'+type+'"]');
function box(el){const r=el?.getBoundingClientRect();if(!r||r.width<1||r.height<1||r.right<0||r.bottom<0||r.left>innerWidth||r.top>innerHeight)return null;return {x:r.left+r.width/2,y:r.top+r.height/2,w:r.width,h:r.height};}
function center(board,w,h){
 const r=board.closest('#boardViewport')?.getBoundingClientRect()||board.getBoundingClientRect();
 const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
 return {x:clamp(r.left+r.width/2,w/2+12,innerWidth-w/2-12),y:clamp(r.top+r.height/2,h/2+12,innerHeight-h/2-12)};
}
function create(card,deck){
 const data=root.CityEngine.getCard(card.id),p=root.CityCardDecks.palettes[deck],overlay=document.getElementById('effectsLayer');
 if(!data||!p||!overlay)return null;
 const flight=document.createElement('div');flight.className='deck-flight '+deck;flight.dataset.cardId=card.id;flight.setAttribute('aria-hidden','true');
 const shell=document.createElement('div');shell.className='deck-flight-shell';
 const back=document.createElement('div');back.className='deck-flight-face deck-flight-back';
 const mark=document.createElement('div');mark.className='deck-flight-emblem';mark.innerHTML='<svg viewBox="-16 -16 32 32">'+root.CityCardDecks.emblem(deck)+'</svg>';
 const label=document.createElement('strong');label.textContent=p.label;const brand=document.createElement('small');brand.textContent='QUARTIER · ZÜRICH';
 back.append(mark,label,brand);
 const front=document.createElement('div');front.className='deck-flight-face deck-flight-front';
 const kicker=document.createElement('small');kicker.textContent=p.label;
 const title=document.createElement('strong');title.textContent=data.title;
 const description=document.createElement('p');description.textContent=data.text;
 front.append(kicker,title,description);shell.append(back,front);flight.append(shell);overlay.append(flight);
 return {flight,shell,data};
}
function size(el){return {w:el.offsetWidth,h:el.offsetHeight};}
function at(p,k=1,rot=0){return 'translate3d('+p.x+'px,'+p.y+'px,0) translate(-50%,-50%) scale('+k+') rotate('+rot+'deg)';}
function scale(p,d){return Math.max(.06,Math.min(p.w/d.w,p.h/d.h));}
async function draw(board,next,c){
 const card=next.card;if(!card||!c.enabled||!c.effects||c.cancelled)return;
 const deck=deckOf(board,card.deck),source=box(deck?.querySelector('[data-card-top]'))||box(deck?.querySelector('[data-card-bottom]'));
 if(!source)return;
 const f=create(card,card.deck);if(!f)return;
 const {flight,shell}=f,d=size(flight),target=center(board,d.w,d.h),k=scale(source,d);
 flight.style.transform=at(source,k);shell.style.transform='rotateY(0deg)';
 root.CityCardDecks.setCount(board,card.deck,root.CityCardDecks.count(next,card.deck));
 try{
  await c.animate(flight,[{transform:at(source,k),opacity:1},{transform:at({x:source.x,y:source.y-28},k*1.15,-5),offset:.22},{transform:at(target,1),opacity:1}],570);
  if(c.cancelled)return;
  flight.style.transform=at(target);await c.animate(shell,[{transform:'rotateY(0deg) rotateX(-10deg)'},{transform:'rotateY(180deg) rotateX(0deg)'}],440);
  shell.style.transform='rotateY(180deg)';
  const panel=box(document.querySelector('#actions .progress-card'));
  await c.animate(flight,[{transform:at(target,1),opacity:1},{transform:at(target,1),opacity:1,offset:.55},{transform:panel?at(panel,Math.min(1,scale(panel,d))):at(target,1),opacity:0}],500);
 }finally{flight.remove();}
}
function capture(){return box(document.querySelector('#actions .card-reveal'));}
async function putBack(board,prev,next,c,source){
 const card=prev.card;if(!card||!c.enabled||!c.effects||c.cancelled)return;
 const deck=deckOf(board,card.deck),bottom=box(deck?.querySelector('[data-card-bottom]'));
 const f=create(card,card.deck);if(!f)return;
 const {flight,shell,data}=f,d=size(flight),start=source||center(board,d.w,d.h);
 const permitOwner=next.players.find(p=>p.permits?.includes(card.id));
 const target=permitOwner?box(document.querySelector('[data-player="'+permitOwner.id+'"]')):bottom;
 if(!target){flight.remove();return;}
 const k=scale(target,d),startScale=source?scale(source,d):1;
 flight.style.transform=at(start,startScale);shell.style.transform='rotateY(180deg)';
 flight.dataset.returning=permitOwner?'held':'bottom';
 try{
  if(!permitOwner){
   // Turn the revealed face down, then feed it horizontally underneath the stack.
   await c.animate(shell,[{transform:'rotateY(180deg)'},{transform:'rotateY(360deg) rotateX(16deg)'}],300);
   shell.style.transform='rotateY(0deg)';
   const approach={x:target.x+target.w*.9,y:target.y+target.h*.28};
   await c.animate(flight,[{transform:at(start,startScale)},{transform:at(approach,k,0)}],420);
   flight.style.transform=at(approach,k);
   await c.animate(flight,[{transform:at(approach,k),clipPath:'inset(0 0 0 0)'},{transform:at(target,k),clipPath:'inset(0 0 0 100%)'}],260,{easing:'ease-in'});
  }else await c.animate(flight,[{transform:at(start,startScale),opacity:1},{transform:at(target,k),opacity:0}],540);
 }finally{flight.remove();root.CityCardDecks.render(board,next);}
}
root.CityCardMotion={draw,putBack,capture};
})(window);
