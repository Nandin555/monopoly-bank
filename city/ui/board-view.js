/* Persistent SVG board: static art, independently patched marks and pieces. */
(function(root){
'use strict';
const D=root.CityData,E=root.CityEngine,A=root.CityArt,esc=A.esc,fmt=E.format;
const coord=i=>i<11?{x:10-i,y:10}:i<21?{x:0,y:20-i}:i<31?{x:i-20,y:0}:{x:10,y:i-30};
const center=i=>{const c=coord(i);return [(c.x+.5)*100,(c.y+.5)*100];};
const splits={Elektrizitätswerk:['Elektrizitäts-','werk'],Himmelspromenade:['Himmels-','promenade'],Bernsteingasse:['Bernstein-','gasse'],Kontrollstation:['Kontroll-','station'],Quartierabgabe:['Quartier-','abgabe'],'Nordlicht-Turm':['Nordlicht-','Turm'],Tannenplateau:['Tannen-','plateau'],Blütenpassage:['Blüten-','passage']};
function lines(name){return splits[name]|| (name.length>12&&name.includes(' ')?name.split(' '):[name]);}
function color(p){return D.tokens.find(t=>t.id===p.token)?.color||'#8eaa9f';}
function tile(f,preview){
 const pos=coord(f.id),corner=f.id%10===0,label=f.type==='visit'?['Gefängnis','Besuch / Haft']:f.type==='detain'?['Zum','Gefängnis']:lines(f.name),size=Math.min(14.2,156/Math.max(...label.map(l=>l.length))),landmark=root.CityLandmarks?.available(f.id);
 const labelY=f.color?26:23,artY=label.length>1?40:31;
 return '<g class="field" data-field="'+f.id+'" transform="translate('+pos.x*100+' '+pos.y*100+')" '+(preview?'':'tabindex="0" role="button" aria-label="'+esc(f.name+(f.price?', '+fmt(f.price):''))+'"')+'><title>'+esc(f.name)+'</title><rect class="tile-bg" x="1" y="1" width="98" height="98" fill="'+(corner?'#d4e1d4':'#faf4e4')+'" stroke="#7c8c80" stroke-width="1.5"/><path d="M3 97V3H97" fill="none" stroke="#fffdf2" stroke-width="1"/>'+(f.color?'<rect x="2" y="2" width="96" height="12" fill="'+f.color+'"/>':'<rect x="3" y="3" width="94" height="4" fill="#658478"/>')+'<text text-anchor="middle" x="50" y="'+labelY+'" class="field-label" font-size="'+size+'">'+label.map((l,i)=>'<tspan x="50" dy="'+(i?11:0)+'">'+esc(l)+'</tspan>').join('')+'</text>'+(landmark?'<g transform="translate(15 '+artY+') scale(.5)" pointer-events="none">'+root.CityLandmarks.model(f.id)+'</g>':'<g transform="translate(50 '+(artY+18)+')">'+A.icon(f,.74)+'</g>')+'<rect x="1" y="85" width="98" height="13" fill="#faf4e4" opacity=".95"/><text class="tile-value field-price" x="50" y="96" text-anchor="middle" font-size="13">'+(f.price?fmt(f.price):'')+'</text><g class="tile-marks" pointer-events="none"></g></g>';
}
function mount(target,preview){
 const prefix=preview?'q-preview':'q-board';
 target.innerHTML='<svg viewBox="0 0 1100 1100" xmlns="http://www.w3.org/2000/svg" '+(preview?'aria-hidden="true"':'aria-label="Stadtspielbrett mit 40 Feldern"')+'><g class="board-art">'+A.city(prefix)+'</g><g class="board-fields">'+D.zurichBoard.map(f=>tile(f,preview)).join('')+'</g><g class="board-pieces" pointer-events="none"></g><g class="board-effects" pointer-events="none"></g></svg>';
 target.dataset.artVersion='4';
}
function piecePositions(s,override={}){
 const map={},byField=new Map();
 for(const p of s.players.filter(p=>!p.out)){
  const pos=override[p.id]??p.pos;if(!byField.has(pos))byField.set(pos,[]);byField.get(pos).push(p);
 }
 for(const [pos,list] of byField){
  const [cx,cy]=center(pos),f=D.board[pos],isStreet=f.type==='street';
  // Keep text and price visible. Crowded fields use a compact second row.
  const n=list.length,cols=Math.min(3,n),step=30,baseY=n>3?57:72;
  list.forEach((p,i)=>{const row=Math.floor(i/cols),count=Math.min(cols,n-row*cols);let x=cx+(i%cols-(count-1)/2)*step,y=cy-50+baseY+row*23,scale=n>3?.64:n>1?.83:1.13;if(pos===20){const held=list.filter(q=>q.detained),visitors=list.filter(q=>!q.detained),group=p.detained?held:visitors,j=group.indexOf(p),k=group.length;x=cx+(j-(k-1)/2)*Math.min(18,55/Math.max(1,k-1));y=cy+(p.detained?1:31);scale=k>2?.57:.72;}map[p.id]={x,y,scale,pos};});
 }
 return map;
}
function applyPositions(target,s,override={}){
 const positions=piecePositions(s,override);
 for(const p of s.players){
  const node=target.querySelector('[data-token="'+p.id+'"]');const q=positions[p.id];if(!node||!q)continue;
  node.style.transform='translate('+q.x+'px,'+q.y+'px)';node.querySelector('.piece-body').setAttribute('transform','scale('+q.scale+')');node.dataset.position=String(q.pos);
 }
 if(target.id==='board')root.City3D?.invalidate();
 return positions;
}
function render(target,s,preview=false){
 if(!target.querySelector('.board-fields'))mount(target,preview);
 root.CityCardDecks?.render(target,s);
 const current=s?E.current(s):null;
 for(const f of s?D.boardFor(s):D.zurichBoard){
  const tile=target.querySelector('[data-field="'+f.id+'"]'),q=s?.properties[f.id],owner=q?.owner?E.player(s,q.owner):null;
  tile.classList.toggle('current',!!current&&current.pos===f.id);
  tile.classList.toggle('mortgaged',!!q?.mortgaged);tile.classList.toggle('owned',!!owner);
  const value=f.price?fmt(f.price):f.type==='tax'?fmt(s?.settings.tax??E.defaults.tax):f.type==='tax2'?fmt(s?.settings.tax2??E.defaults.tax2):f.type==='park'&&s?.settings.park?fmt(s.pot):'';
  tile.querySelector('.tile-value').textContent=value;
  const key=[owner?.id||'',q?.buildings||0,q?.mortgaged||false].join('/');
  if(tile.dataset.mark!==key){
   let markup=owner?'<rect class="owner-stripe" x="2" y="16" width="5" height="69" rx="1" fill="'+color(owner)+'"/><rect x="5" y="87" width="12" height="10" rx="2" fill="'+color(owner)+'" stroke="#304a44" stroke-width="1"/><path d="M8 92h6" stroke="#fff" stroke-width="1.4"/>':'';
   if(q?.mortgaged)markup+='<g transform="translate(86 92)"><rect x="-7" y="-5" width="14" height="11" rx="2" fill="#974c49"/><path d="M-4-5v-3a4 4 0 0 1 8 0v3" fill="none" stroke="#974c49" stroke-width="2"/><circle cy="0" r="1.3" fill="#fff"/></g>';
   if(q?.buildings===5)markup+='<g class="building-mark" transform="translate(50 10) scale(.62)">'+A.house(true,'#b85350')+'</g>';
   else for(let i=0;i<(q?.buildings||0);i++)markup+='<g class="building-mark" transform="translate('+(17+i*22)+' 10) scale(.53)">'+A.house(false,'#35866b')+'</g>';
   tile.querySelector('.tile-marks').innerHTML=markup;tile.dataset.mark=key;
  }
  if(!preview)tile.setAttribute('aria-label',f.name+(value?', '+value:'')+(owner?', Eigentümer '+owner.name:'')+(q?.mortgaged?', Hypothek':'')+(q?.buildings?', '+(q.buildings===5?'Hotel':q.buildings+' Häuser'):''));
 }
 if(!s)return;
 const layer=target.querySelector('.board-pieces');
 for(const node of Array.from(layer.children))if(!s.players.some(p=>p.id===node.dataset.token&&!p.out))node.remove();
 for(const p of s.players.filter(p=>!p.out)){
  let node=layer.querySelector('[data-token="'+p.id+'"]');
  if(!node){
   layer.insertAdjacentHTML('beforeend','<g class="token-piece" data-token="'+p.id+'" data-model-id="'+esc(p.token)+'" data-model-color="'+esc(color(p))+'"><ellipse class="piece-shadow" cy="4" rx="22" ry="9" fill="#16392e" opacity=".29"/><g class="piece-body"><g class="piece-hop"><ellipse class="active-ring" cy="1" rx="24" ry="13" fill="none" stroke="#b18535" stroke-width="3"/><g class="piece-silhouette"><g class="piece-flat" transform="translate(0 -11)">'+A.token(p.token,color(p))+'</g><image class="piece-model" x="-36" y="-55.44" width="72" height="72" display="none" /></g></g></g></g>');
   node=layer.lastElementChild;
  }
  node.classList.toggle('active-piece',p.id===current.id);
 }
 applyPositions(target,s);
 if(!preview)root.City3D?.update(s);else root.CityTokens?.paintBoard(target,null);
}
root.CityBoard={coord,center,render,applyPositions,piecePositions};
})(window);

