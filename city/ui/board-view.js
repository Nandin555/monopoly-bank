/* Persistent SVG board: static art, independently patched marks and pieces. */
(function(root){
'use strict';
const D=root.CityData,E=root.CityEngine,A=root.CityArt,esc=A.esc,fmt=E.format;
const coord=i=>i<11?{x:10-i,y:10}:i<21?{x:0,y:20-i}:i<31?{x:i-20,y:0}:{x:10,y:i-30};
const center=i=>{const c=coord(i);return [(c.x+.5)*100,(c.y+.5)*100];};
const splits={Himmelspromenade:['Himmels-','promenade'],Bernsteingasse:['Bernstein-','gasse'],Kontrollstation:['Kontroll-','station'],Quartierabgabe:['Quartier-','abgabe'],'Nordlicht-Turm':['Nordlicht-','Turm'],Tannenplateau:['Tannen-','plateau'],Blütenpassage:['Blüten-','passage']};
function lines(name){return splits[name]|| (name.length>12&&name.includes(' ')?name.split(' '):[name]);}
function color(p){return D.tokens.find(t=>t.id===p.token)?.color||'#8eaa9f';}
function tile(f,preview){
 const pos=coord(f.id),corner=f.id%10===0,street=f.type==='street',label=lines(f.name),size=label.some(l=>l.length>12)?9.4:11.3,landmark=root.CityLandmarks?.available(f.id);
 return '<g class="field" data-field="'+f.id+'" transform="translate('+pos.x*100+' '+pos.y*100+')" '+(preview?'':'tabindex="0" role="button" aria-label="'+esc(f.name+(f.price?', '+fmt(f.price):''))+'"')+'><title>'+esc(f.name)+'</title><rect class="tile-depth" x="2" y="5" width="96" height="94" rx="5" fill="#a1aa96"/><rect class="tile-bg" x="2" y="1" width="96" height="95" rx="5" fill="'+(corner?'#d8e4ce':'#fcf6e4')+'" stroke="'+(corner?'#8aab93':'#a9b4a3')+'" stroke-width="1.5"/><path d="M7 6H92" fill="none" stroke="#fffdf1" stroke-width="2" opacity=".85"/>'+(f.color?'<rect x="7" y="5" width="86" height="9" rx="3" fill="'+f.color+'"/>':(landmark?'':'<g transform="translate(50 22)">'+A.icon(f,.62)+'</g>'))+'<text text-anchor="middle" x="50" y="'+(landmark?25:street?29:48)+'" class="field-label" font-size="'+size+'">'+label.map((l,i)=>'<tspan x="50" dy="'+(i?12:0)+'">'+esc(l)+'</tspan>').join('')+'</text><text class="tile-value field-price" x="50" y="'+(landmark?64:street?58:(label.length>1?76:63))+'" text-anchor="middle" font-size="12.5">'+(f.price?fmt(f.price):'')+'</text>'+(landmark?'<g transform="translate('+(label.length>1?35:29)+' '+(label.length>1?40:29)+') scale('+(label.length>1?.22:.30)+')" pointer-events="none">'+root.CityLandmarks.model(f.id)+'</g>':'')+'<g class="tile-marks" pointer-events="none"></g></g>';
}
function mount(target,preview){
 const prefix=preview?'q-preview':'q-board';
 target.innerHTML='<svg viewBox="0 0 1100 1100" xmlns="http://www.w3.org/2000/svg" '+(preview?'aria-hidden="true"':'aria-label="Stadtspielbrett mit 40 Feldern"')+'><g class="board-art">'+A.city(prefix)+'</g><g class="board-fields">'+D.board.map(f=>tile(f,preview)).join('')+'</g><g class="board-pieces" pointer-events="none"></g><g class="board-effects" pointer-events="none"></g></svg>';
 target.dataset.artVersion='2';
}
function piecePositions(s,override={}){
 const map={},byField=new Map();
 for(const p of s.players.filter(p=>!p.out)){
  const pos=override[p.id]??p.pos;if(!byField.has(pos))byField.set(pos,[]);byField.get(pos).push(p);
 }
 for(const [pos,list] of byField){
  const [cx,cy]=center(pos),f=D.board[pos],isStreet=f.type==='street';
  // Keep text and price visible. Crowded fields use a compact second row.
  const n=list.length,cols=Math.min(3,n),step=25,baseY=n>3?(isStreet?69:73):(isStreet?79:84);
  list.forEach((p,i)=>{const row=Math.floor(i/cols),count=Math.min(cols,n-row*cols);map[p.id]={x:cx+(i%cols-(count-1)/2)*step,y:cy-50+baseY+row*17,scale:n>3?.53:n>1?.65:.83,pos};});
 }
 return map;
}
function applyPositions(target,s,override={}){
 const positions=piecePositions(s,override);
 for(const p of s.players){
  const node=target.querySelector('[data-token="'+p.id+'"]');const q=positions[p.id];if(!node||!q)continue;
  node.style.transform='translate('+q.x+'px,'+q.y+'px)';node.querySelector('.piece-body').setAttribute('transform','scale('+q.scale+')');node.dataset.position=String(q.pos);
 }
 return positions;
}
function render(target,s,preview=false){
 if(!target.querySelector('.board-fields'))mount(target,preview);
 const current=s?E.current(s):null;
 for(const f of D.board){
  const tile=target.querySelector('[data-field="'+f.id+'"]'),q=s?.properties[f.id],owner=q?.owner?E.player(s,q.owner):null;
  tile.classList.toggle('current',!!current&&current.pos===f.id);
  tile.classList.toggle('mortgaged',!!q?.mortgaged);
  const value=f.price?fmt(f.price):f.type==='tax'?fmt(s?.settings.tax??E.defaults.tax):f.type==='tax2'?fmt(s?.settings.tax2??E.defaults.tax2):f.type==='park'&&s?.settings.park?fmt(s.pot):'';
  tile.querySelector('.tile-value').textContent=value;
  const key=[owner?.id||'',q?.buildings||0,q?.mortgaged||false].join('/');
  if(tile.dataset.mark!==key){
   let markup=owner?'<rect x="6" y="84" width="10" height="10" rx="3" fill="'+color(owner)+'" stroke="#304a44" stroke-width="1"/><path d="M9 89h4" stroke="#fff" stroke-width="1.4"/>':'';
   if(q?.mortgaged)markup+='<g transform="translate(86 88)"><rect x="-7" y="-5" width="14" height="11" rx="2" fill="#974c49"/><path d="M-4-5v-3a4 4 0 0 1 8 0v3" fill="none" stroke="#974c49" stroke-width="2"/><circle cy="0" r="1.3" fill="#fff"/></g>';
   if(q?.buildings===5)markup+='<g class="building-mark" transform="translate(50 11) scale(.65)">'+A.house(true,'#b85350')+'</g>';
   else for(let i=0;i<(q?.buildings||0);i++)markup+='<g class="building-mark" transform="translate('+(17+i*22)+' 11) scale(.62)">'+A.house(false,'#35866b')+'</g>';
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
   layer.insertAdjacentHTML('beforeend','<g class="token-piece" data-token="'+p.id+'"><ellipse class="piece-shadow" cy="9" rx="11" ry="4" fill="#16392e" opacity=".29"/><g class="piece-body"><g class="piece-hop"><ellipse class="active-ring" cy="13" rx="20" ry="9" fill="none" stroke="#b18535" stroke-width="3"/>'+A.token(p.token,color(p))+'</g></g></g>');
   node=layer.lastElementChild;
  }
  node.classList.toggle('active-piece',p.id===current.id);
 }
 applyPositions(target,s);
}
root.CityBoard={coord,center,render,applyPositions,piecePositions};
})(window);
