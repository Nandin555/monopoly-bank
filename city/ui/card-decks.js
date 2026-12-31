/* Physical card decks. Heights are projected using the same camera as the board.
 * Never draws, shuffles or applies a card: only the confirmed state is depicted. */
(function(root){
'use strict';
const NS='http://www.w3.org/2000/svg', W=132,H=88, STEP=2;
const palettes={event:{label:'STADTLEBEN',ink:'#315d73',line:'#d8bd7c'},post:{label:'STADTPOST',ink:'#68754b',line:'#e0ca95'}};
function emblem(type){return type==='event'?'<path d="M0-12 4-4 13 0 4 4 0 12-4 4-13 0-4-4Z" fill="currentColor"/>':'<path d="M-13-8H13V9H-13Z M-13-8 0 2 13-8" fill="none" stroke="currentColor" stroke-width="2"/>';}
function stack(type,x,y,angle){
 const p=palettes[type];
 let layers='';
 for(let i=0;i<16;i++)layers+='<g data-card-layer="'+i+'"><rect x="0" y="0" width="'+W+'" height="'+H+'" rx="5" fill="#e9dfc7" stroke="#968a70" stroke-width=".72"/><path d="M4 84H128" stroke="#b4a890" stroke-width=".7"/></g>';
 return '<g data-deck-art="'+type+'" data-angle="'+angle+'" transform="translate('+x+' '+y+') rotate('+angle+' 66 44)" pointer-events="none"><rect data-card-bottom x="0" y="0" width="'+W+'" height="'+H+'" fill="#263e32" fill-opacity=".22" rx="5"/><g data-card-layers>'+layers+'</g><g data-card-top><rect width="'+W+'" height="'+H+'" rx="5" fill="'+p.ink+'" stroke="'+p.line+'" stroke-width="1.8"/><rect x="5" y="5" width="122" height="78" rx="3" fill="none" stroke="'+p.line+'" stroke-width=".8"/><g transform="translate(66 34)" color="'+p.line+'">'+emblem(type)+'</g><text x="66" y="65" text-anchor="middle" fill="#fff2d8" font-size="11" font-weight="800" letter-spacing="1">'+p.label+'</text><text x="66" y="76" text-anchor="middle" fill="'+p.line+'" font-size="7" letter-spacing="1.5">QUARTIER</text></g></g>';
}
function count(s,type){
 if(!s)return 16;
 // Online snapshots intentionally omit the shuffled decks. Count public held cards instead.
 if(Array.isArray(s.decks?.[type]))return s.decks[type].length;
 const prefix=type==='event'?'e-':'p-';
 return Math.max(0,16-(s.players||[]).reduce((n,p)=>n+(p.permits||[]).filter(id=>typeof id==='string'&&id.startsWith(prefix)).length,0)-(s.card?.deck===type?1:0));
}
function setCount(board,type,n){
 const deck=board?.querySelector('[data-deck-art="'+type+'"]');if(!deck)return;
 deck.dataset.count=String(Math.max(0,Math.min(16,n)));
 paintDeck(deck,board._cardCamera||null);
}
function paintDeck(deck,pose){
 const n=Number(deck.dataset.count??16),angle=Number(deck.dataset.angle||0)*Math.PI/180;
 let dx=.32,dy=-.65;
 if(pose&&root.CityCamera){
  const m=root.CityCamera.matrix(pose),det=m.a*m.d-m.b*m.c,screenY=-m.scale*m.height;
  dx=-m.c*screenY/det;dy=m.a*screenY/det;
 }
 // The deck itself is rotated on the board; convert the projected height back into its local axes.
 const vx=dx*Math.cos(angle)+dy*Math.sin(angle),vy=-dx*Math.sin(angle)+dy*Math.cos(angle);
 const shift=(el,h)=>el.setAttribute('transform','translate('+(vx*h).toFixed(3)+' '+(vy*h).toFixed(3)+')');
 for(const layer of deck.querySelectorAll('[data-card-layer]')){
  const i=Number(layer.dataset.cardLayer);layer.style.display=i<n?'':'none';shift(layer,(i+1)*STEP);
 }
 const top=deck.querySelector('[data-card-top]');top.style.display=n?'':'none';shift(top,n*STEP+.25);
}
function paint(board,pose){if(!board)return;board._cardCamera=pose;for(const deck of board.querySelectorAll('[data-deck-art]'))paintDeck(deck,pose);}
function render(board,s){for(const type of Object.keys(palettes))setCount(board,type,count(s,type));}
root.CityCardDecks={stack,count,setCount,paint,render,palettes,emblem};
if(typeof module!=='undefined'&&module.exports)module.exports=root.CityCardDecks;
})(typeof window!=='undefined'?window:globalThis);
