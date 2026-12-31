/* Original miniature meshes. Coordinates are (x, up, z), front +z.
 * Every token is a volume assembled from sculpted, lit, triangulated surfaces.
 * No images of commercial game pieces, external model assets or game state. */
(function(root){
'use strict';
const PI=Math.PI,TAU=2*PI;
const add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]),mul=(a,k)=>a.map(x=>x*k),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>mul(a,1/(Math.hypot(...a)||1));
const mat=(color,shine=.28)=>({color,shine});
const ivory=mat('#f6e7c9',.38),black=mat('#16252b',.55),gold=mat('#dfa55b',.65),dark=mat('#34464a',.4);
function mix(a,b,t){const p=x=>x.startsWith('#')?x.slice(1).match(/../g).map(v=>parseInt(v,16)):[150,150,150];return '#'+p(a).map((x,i)=>Math.round(x*(1-t)+p(b)[i]*t).toString(16).padStart(2,'0')).join('');}
class Mesh{
 constructor(){this.triangles=[];}
 tri(a,b,c,material,normals){
  const normal=unit(cross(sub(b,a),sub(c,a)));
  if(Math.hypot(...normal)<.1)return;
  this.triangles.push({p:[a,b,c],n:normals||[normal,normal,normal],material});
 }
 quad(a,b,c,d,m,n){this.tri(a,b,c,m,n&&[n[0],n[1],n[2]]);this.tri(a,c,d,m,n&&[n[0],n[2],n[3]]);}
 sphere(center,radii,m,rot=0,segments=18,rings=12){
  const cs=Math.cos(rot),sn=Math.sin(rot),turn=([x,y,z])=>[x*cs+y*sn,-x*sn+y*cs,z];
  const at=(i,j)=>{const a=i*TAU/segments,b=j*PI/rings,q=[Math.cos(a)*Math.sin(b),Math.cos(b),Math.sin(a)*Math.sin(b)];return {p:add(center,turn(q.map((x,k)=>x*radii[k]))),n:unit(turn(q.map((x,k)=>x/radii[k])))};};
  for(let i=0;i<segments;i++)for(let j=0;j<rings;j++){const v=[at(i,j),at(i+1,j),at(i+1,j+1),at(i,j+1)];this.quad(...v.map(x=>x.p),m,v.map(x=>x.n));}
 }
 // A sculpted tapered volume along an arbitrary three-dimensional centreline.
 tube(points,radii,m,segments=12){
  const rings=points.map((p,i)=>{
   const t=unit(sub(points[Math.min(i+1,points.length-1)],points[Math.max(i-1,0)])),u=unit(cross(t,Math.abs(t[2])<.91?[0,0,1]:[0,1,0])),v=unit(cross(t,u));
   return Array.from({length:segments},(_,j)=>{const a=j*TAU/segments,r=Array.isArray(radii[i])?radii[i]:[radii[i],radii[i]];const n=add(mul(u,Math.cos(a)),mul(v,Math.sin(a)));return {p:add(p,add(mul(u,r[0]*Math.cos(a)),mul(v,r[1]*Math.sin(a)))),n};});
  });
  for(let i=0;i<rings.length-1;i++)for(let j=0;j<segments;j++){const v=[rings[i][j],rings[i][(j+1)%segments],rings[i+1][(j+1)%segments],rings[i+1][j]];this.quad(...v.map(x=>x.p),m,v.map(x=>x.n));}
  for(const i of [0,rings.length-1])for(let j=0;j<segments;j++){const a=rings[i][j].p,b=rings[i][(j+1)%segments].p,n=unit(sub(points[i],points[i===0?1:i-1]));this.tri(points[i],a,b,m,[n,n,n]);}
 }
 // Lathe profile with separately shaded bevels, used for real round plinths.
 lathe(profile,m,center=[0,0,0],segments=40){
  for(let k=0;k<profile.length-1;k++){
   const [y,r]=profile[k],[yy,rr]=profile[k+1],dy=yy-y,dr=rr-r;
   for(let j=0;j<segments;j++){
    const a=j*TAU/segments,b=(j+1)*TAU/segments;
    const p=(a,y,r)=>add(center,[Math.cos(a)*r,y,Math.sin(a)*r]);
    const n=a=>unit([dy*Math.cos(a),-dr,dy*Math.sin(a)]);
    this.quad(p(a,y,r),p(b,y,r),p(b,yy,rr),p(a,yy,rr),m,[n(a),n(b),n(b),n(a)]);
   }
  }
 }
 // Extrusion of an arbitrary simple XY polygon. Ear clipping handles concave
 // outlines (e.g. star, lunar crescent); the outline has real front/back depth.
 plaque(points,z,depth,m){
  let poly=points.slice();let area=0;for(let i=0;i<poly.length;i++){let a=poly[i],b=poly[(i+1)%poly.length];area+=a[0]*b[1]-b[0]*a[1];}if(area<0)poly.reverse();
  const p=(i,sign)=>[...poly[i],z+sign*depth/2],turn=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
  let ids=poly.map((_,i)=>i),guard=ids.length*ids.length;
  while(ids.length>=3&&guard--){
   let cut=false;
   for(let j=0;j<ids.length;j++){
    const a=ids[(j+ids.length-1)%ids.length],b=ids[j],c=ids[(j+1)%ids.length];if(turn(poly[a],poly[b],poly[c])<=1e-8)continue;
    if(ids.some(i=>i!==a&&i!==b&&i!==c&&turn(poly[a],poly[b],poly[i])>=-1e-8&&turn(poly[b],poly[c],poly[i])>=-1e-8&&turn(poly[c],poly[a],poly[i])>=-1e-8))continue;
    this.tri(p(a,1),p(b,1),p(c,1),m,[[0,0,1],[0,0,1],[0,0,1]]);
    this.tri(p(c,-1),p(b,-1),p(a,-1),m,[[0,0,-1],[0,0,-1],[0,0,-1]]);ids.splice(j,1);cut=true;break;
   }
   if(!cut)break;
  }
  for(let i=0;i<poly.length;i++){const j=(i+1)%poly.length,n=unit([poly[j][1]-poly[i][1],poly[i][0]-poly[j][0],0]);this.quad(p(i,-1),p(j,-1),p(j,1),p(i,1),m,[n,n,n,n]);}
 }
 // Box with six independent hard face normals.
 box(c,s,m){
  const [x,y,z]=c,[a,b,d]=s.map(v=>v/2),p=(i,j,k)=>[x+a*i,y+b*j,z+d*k];
  for(const [v,n] of [[[p(-1,-1,1),p(1,-1,1),p(1,1,1),p(-1,1,1)],[0,0,1]],[[p(1,-1,-1),p(-1,-1,-1),p(-1,1,-1),p(1,1,-1)],[0,0,-1]],[[p(1,-1,1),p(1,-1,-1),p(1,1,-1),p(1,1,1)],[1,0,0]],[[p(-1,-1,-1),p(-1,-1,1),p(-1,1,1),p(-1,1,-1)],[-1,0,0]],[[p(-1,1,1),p(1,1,1),p(1,1,-1),p(-1,1,-1)],[0,1,0]],[[p(-1,-1,-1),p(1,-1,-1),p(1,-1,1),p(-1,-1,1)],[0,-1,0]]])this.quad(...v,m,[n,n,n,n]);
 }
}
function make(id,color){
 const q=new Mesh(),main=mat(color,.55),shade=mat(mix(color,'#182b35',.46),.42),light=mat(mix(color,'#fff6e2',.38),.55),deep=mat(mix(color,'#101c25',.68),.45);
 const S=(x,y,z,a,b,c,m=main,rot=0,seg=18,rings=12)=>q.sphere([x,y,z],[a,b,c],m,rot,seg,rings),T=(p,r,m=main,n=12)=>q.tube(p,r,m,n),P=(p,z,d,m=main)=>q.plaque(p,z,d,m),L=(p,m=main,c=[0,0,0])=>q.lathe(p,m,c);
 // A low, weighty enamel-and-brass collector's pedestal. All styles have
 // the player's colour; ivory line and dark edge contrast with the board.
 L([[0,0],[0,.73],[.025,.82],[.09,.87],[.14,.85],[.17,.78],[.17,0]],dark);
 L([[.14,.74],[.16,.81],[.205,.81],[.225,.75],[.225,0]],main);
 L([[.145,.81],[.155,.835],[.177,.835],[.184,.81]],gold);
 L([[.224,.69],[.232,.70],[.24,.68],[.24,0]],shade);
 const eyes=(x,y,z,r=.048)=>{S(x,y,z,r,r*1.05,r*.68,black,0,12,8);S(x-.012,y+.015,z+r*.61,r*.23,r*.23,r*.18,ivory,0,8,6);};
 const paw=(x,y,z,m=main)=>S(x,y,z,.21,.16,.30,m,0,14,9);
 if(id==='fox'){
  // Sitting fox with tapered ears, broad chest, long snout and curled brush.
  S(0,.66,-.12,.44,.49,.43);S(0,1.06,.04,.33,.54,.34);S(0,.96,.29,.28,.47,.19,ivory);
  for(const side of [-1,1]){S(side*.21,.54,.19,.16,.36,.17,shade,side*.03);paw(side*.21,.36,.39,shade);S(side*.37,.48,-.13,.26,.28,.29);}
  T([[.30,.38,-.33],[.66,.43,-.23],[.77,.59,.04],[.55,.64,.35],[.27,.55,.53],[.01,.45,.50]],[.12,.23,.27,.29,.22,.025],main);
  T([[.46,.61,.41],[.27,.55,.53],[.01,.45,.50]],[.23,.22,.025],ivory);
  S(0,1.56,.13,.43,.37,.38);S(0,1.38,.42,.29,.20,.32,light);
  S(0,1.33,.55,.22,.12,.21,ivory);S(0,1.40,.70,.11,.075,.065,black);
  for(const side of [-1,1]){
   T([[side*.26,1.72,.05],[side*.33,1.99,.07],[side*.39,2.29,.05]],[[.22,.17],[.125,.10],[.015,.015]],main,14);
   P([[side*.15,1.83],[side*.30,2.13],[side*.38,1.82]],.16,.035,shade);
   S(side*.24,1.43,.39,.18,.16,.15,ivory);eyes(side*.23,1.59,.43);
  }
 }else if(id==='penguin'){
  S(0,.95,-.025,.47,.69,.42,deep);S(0,.88,.265,.365,.56,.21,ivory);
  S(0,1.63,.04,.40,.36,.36,deep);
  for(const side of [-1,1]){S(side*.16,1.58,.30,.19,.23,.10,ivory);eyes(side*.16,1.66,.385,.058);S(side*.39,.89,-.005,.16,.43,.115,deep,-side*.29);S(side*.25,.33,.26,.24,.10,.31,gold);}
  T([[0,1.53,.32],[0,1.47,.50],[0,1.45,.59]],[[.125,.075],[.09,.055],[.014,.014]],gold);
  S(0,1.75,.04,.31,.17,.31,deep);
 }else if(id==='lion'){
  S(0,.68,-.12,.48,.48,.43);S(0,1.06,.11,.41,.51,.35,light);
  for(const side of [-1,1]){S(side*.39,.49,-.1,.26,.29,.30);S(side*.22,.60,.23,.15,.37,.18);paw(side*.22,.35,.41,light);}
  T([[.37,.35,-.25],[.66,.42,-.34],[.80,.73,-.23],[.74,.88,.06]],[.075,.080,.07,.06],main);S(.74,.90,.08,.12,.13,.13,shade);
  S(0,1.47,.015,.63,.65,.48,shade);
  for(let j=0;j<12;j++){const a=j*TAU/12;S(Math.cos(a)*.43,1.49+Math.sin(a)*.49,.15,.23,.29,.28,shade,-a+.3,14,9);}
  S(0,1.51,.29,.42,.42,.34,main);
  for(const side of [-1,1]){S(side*.33,1.82,.26,.16,.16,.12,main);S(side*.33,1.83,.36,.09,.10,.035,shade);S(side*.15,1.37,.56,.19,.14,.14,ivory);eyes(side*.18,1.60,.565,.052);}
  S(0,1.42,.67,.105,.075,.055,black);S(0,1.26,.50,.19,.115,.13,ivory);
 }else if(id==='eagle'){
  S(0,.94,-.03,.30,.48,.35,shade);S(0,.85,.21,.245,.36,.18,main);
  for(const side of [-1,1]){
   // Overlapping curved primary feathers form a real spread wing, not a decal.
   S(side*.36,1.20,-.06,.31,.21,.23,shade,-side*.7);
   for(let i=0;i<6;i++){
    const x=side*(.31+i*.115),y=1.31+i*.066;
    T([[side*.23,1.20,-.04],[x,y,-.1],[side*(.58+i*.127),1.05+i*.15,-.03]],[[.11,.11],[.135,.075],[.018,.025]],i%2?main:shade,10);
   }
   S(side*.16,.37,.11,.095,.16,.12,gold);for(const k of [-1,0,1])T([[side*.16+k*.065,.33,.13],[side*.16+k*.065,.29,.33]],[.045,.018],gold,8);
  }
  T([[0,1.29,.01],[0,1.58,.09],[0,1.77,.10]],[.22,.25,.27],ivory);
  S(0,1.81,.13,.28,.28,.27,ivory);
  T([[0,1.77,.34],[0,1.73,.49],[0,1.61,.52]],[[.12,.095],[.10,.07],[.012,.016]],gold);
  for(const side of [-1,1])eyes(side*.175,1.85,.33,.047);
  for(let i=0;i<3;i++)T([[(i-1)*.08,.69,-.24],[(i-1)*.12,.33,-.56]],[.12,.04],shade,10);
 }else if(id==='shark'){
  // Swimming sculpture, a curved blue support rising from its pedestal.
  T([[0,.23,0],[.16,.42,-.11],[.12,.70,-.10],[0,.88,0]],[.24,.20,.14,.09],light);
  T([[-.85,1.02,0],[-.52,1.09,0],[-.16,1.13,0],[.26,1.15,0],[.65,1.16,0],[.91,1.14,0]],[[.035,.04],[.15,.16],[.29,.34],[.34,.31],[.25,.23],[.045,.07]],main,22);
  S(.23,1.02,.08,.61,.20,.24,ivory);
  P([[-.22,1.32],[-.45,1.91],[.17,1.41]],0,.16,shade);
  P([[-.8,1.05],[-1.1,1.69],[-1.04,1.22],[-1.15,.62]],0,.105,shade);
  for(const side of [-1,1])T([[.10,1.02,side*.17],[-.12,.90,side*.48],[-.44,.81,side*.65]],[[.16,.075],[.18,.055],[.025,.025]],shade,12);
  for(const side of [-1,1]){S(.60,1.23,side*.20,.055,.055,.025,black);for(let i=0;i<3;i++)T([[.17-i*.08,1.18,side*.28],[.13-i*.08,1.04,side*.27]],[.014,.012],shade,6);}
  T([[.60,1.02,.20],[.81,1.06,.12],[.88,1.09,0],[.81,1.06,-.12],[.60,1.02,-.20]],[.015,.015,.015,.015,.015],deep,8);
 }else if(id==='dragon'){
  S(0,.70,-.09,.42,.45,.40);S(0,.91,.24,.30,.40,.21,light);
  T([[.25,.45,-.28],[.62,.43,-.43],[.84,.60,-.30],[.79,.80,.08],[.53,.78,.32]],[
   .16,.18,.15,.10,.02],main);
  T([[0,.96,-.04],[0,1.25,0],[0,1.53,.09]],[.29,.23,.24],main);
  S(0,1.69,.13,.35,.31,.33);S(0,1.54,.39,.28,.18,.27,light);
  for(const side of [-1,1]){
   paw(side*.24,.38,.28);S(side*.32,.83,.29,.115,.27,.115,shade,side*.4);
   T([[side*.25,1.82,.01],[side*.38,2.03,-.07],[side*.40,2.23,-.13]],[.105,.07,.016],ivory);
   eyes(side*.20,1.75,.39,.052);S(side*.13,1.57,.593,.037,.028,.025,deep);
   P([[side*.14,1.17],[side*.60,1.50],[side*.98,1.98],[side*.91,1.40],[side*.70,1.08],[side*.51,1.27],[side*.28,.99]],-.28,.085,light);
   T([[side*.15,1.14,-.25],[side*.57,1.48,-.27],[side*.98,1.98,-.28]],[.075,.063,.02],shade);
   T([[side*.57,1.48,-.25],[side*.70,1.08,-.27]],[.044,.014],shade,8);
  }
  for(let i=0;i<4;i++)T([[0,1.16-i*.19,-.31],[0,1.21-i*.19,-.47]],[.09,.013],shade,8);
 }else if(id==='kite'){
  T([[0,.24,0],[0,.69,0],[0,1.06,0]],[.095,.08,.06],gold);
  P([[0,.58],[-.66,1.31],[0,2.17],[.66,1.31]],0,.17,shade);
  P([[0,.65],[-.59,1.31],[0,2.06]],.105,.09,light);
  P([[0,.65],[.59,1.31],[0,2.06]],.105,.09,main);
  T([[0,2.05,.17],[0,.66,.17]],[.027,.027],gold,8);T([[-.56,1.31,.17],[.56,1.31,.17]],[.024,.024],gold,8);
  T([[0,.59,.08],[.27,.39,.13],[.40,.48,.32],[.59,.36,.35]],[.028,.028,.028,.018],gold,8);
 }else if(id==='tree'){
  L([[.24,0],[.24,.16],[.78,.13],[.81,0]],mat('#845239',.25));
  for(let i=0;i<3;i++){const y=.52+i*.41,r=.75-i*.145;L([[y,0],[y,r*.88],[y+.08,r],[y+.19,r*.76],[y+.42,r*.28],[y+.82,0]],i===1?main:shade);}
  S(0,1.98,0,.12,.17,.12,light,0,12,8);
 }else if(id==='moon'){
  T([[0,.23,0],[-.12,.65,0]],[.14,.09],gold);
  const R=.82,r=.72,offset=.40,x=(R*R-r*r+offset*offset)/(2*offset),a=Math.acos(x/R),b=Math.acos((x-offset)/r),crescent=[];
  // Two intersecting circles: a genuine crescent with slender pointed tips.
  for(let i=0;i<=40;i++){const t=a+(TAU-2*a)*i/40;crescent.push([R*Math.cos(t),1.36+R*Math.sin(t)]);}
  for(let i=1;i<36;i++){const t=-b-(TAU-2*b)*i/36;crescent.push([offset+r*Math.cos(t),1.36+r*Math.sin(t)]);}
  P(crescent,0,.33,main);
  S(-.46,1.70,.17,.085,.10,.025,light);S(-.56,1.24,.17,.08,.09,.025,light);
  S(-.25,.89,.17,.10,.075,.025,light);
 }else if(id==='boat'){
  // Shaped hull, keel, mast and two genuinely curved sails.
  const hull=[[-.83,.61],[.83,.61],[.54,.35],[-.54,.35]];P(hull,0,.44,shade);
  P([[-.79,.61],[.79,.61],[.69,.53],[-.69,.53]],.23,.04,ivory);
  T([[0,.27,0],[0,.53,0]],[.12,.10],gold);
  T([[0,.53,0],[0,2.17,0]],[.047,.033],gold);
  for(const [side,top,bottom,m] of [[-1,2.02,.68,main],[1,1.84,.68,ivory]]){
   const tri=[[0,top,0],[side*.73,bottom,0],[0,bottom,-.02]],mid=[side*.21,bottom+(top-bottom)*.37,.17];
   for(let i=0;i<3;i++){const a=tri[i],b=tri[(i+1)%3];q.tri(a,b,mid,m,[[0,0,1],[0,0,1],[0,.15,1]]);q.tri(b,a,add(mid,[0,0,-.055]),m,[[0,0,-1],[0,0,-1],[0,0,-1]]);}
   T([[0,top,0],[side*.73,bottom,0],[0,bottom,-.02]],[.024,.024,.024],m,8);
  }
  P([[0,2.17],[.36,2.06],[0,1.97]],0,.055,main);
 }else if(id==='star'){
  T([[0,.24,0],[0,.70,0]],[.13,.10],gold);
  const points=Array.from({length:10},(_,i)=>{const a=PI/2+i*PI/5,r=i%2?.39:.91;return [r*Math.cos(a),1.38+r*Math.sin(a)];});
  P(points,0,.24,main);
  for(let i=0;i<10;i++){let a=points[i],b=points[(i+1)%10];q.tri([...a,.12],[...b,.12],[0,1.38,.49],i%2?light:main);}
  for(let i=0;i<10;i++){let a=points[i],b=points[(i+1)%10];q.tri([...b,-.12],[...a,-.12],[0,1.38,-.49],i%2?light:shade);}
 }else if(id==='gem'){
  T([[0,.23,0],[0,.59,0]],[.13,.09],gold);
  const ring=(y,r,off=0)=>Array.from({length:6},(_,i)=>[r*Math.cos(i*TAU/6+off),y,r*Math.sin(i*TAU/6+off)]);
  const a=ring(.52,.01),b=ring(.98,.59),c=ring(1.64,.59),d=ring(2.24,.01);
  for(let i=0;i<6;i++){const j=(i+1)%6;q.tri(a[i],b[j],b[i],i%2?shade:main);q.quad(b[i],b[j],c[j],c[i],i%2?main:light);q.tri(c[i],c[j],d[i],i%2?light:main);}
 }else if(id==='bird'){
  S(0,.83,-.05,.37,.39,.36);S(0,1.04,.15,.28,.36,.28,light);
  S(0,1.45,.21,.31,.30,.29);T([[0,1.41,.43],[0,1.36,.68]],[.10,.01],gold,10);
  for(const side of [-1,1]){
   eyes(side*.18,1.49,.42);S(side*.31,1.01,-.13,.17,.40,.22,shade,-side*.39);
   T([[side*.14,.59,0],[side*.14,.30,.07],[side*.14,.28,.31]],[.052,.05,.021],gold,9);
  }
  for(let i=0;i<3;i++)T([[(i-1)*.12,.83,-.23],[(i-1)*.16,.90,-.73]],[.125,.018],shade,10);
 }else if(id==='tower'){
  L([[.24,0],[.24,.61],[.31,.66],[.39,.57],[.48,.47],[1.65,.41],[1.70,.55],[1.83,.56],[1.88,.45],[1.88,0]],main);
  L([[.38,.48],[.45,.53],[.52,.47]],gold);
  for(let i=0;i<6;i++){const a=i*TAU/6;const x=.44*Math.cos(a),z=.44*Math.sin(a);q.box([x,1.93,z],[.25,.31,.25],shade);}
  for(let i=0;i<4;i++){const a=i*TAU/4;const x=.419*Math.cos(a),z=.419*Math.sin(a);q.box([x,1.40,z],[.13,.28,.13],deep);}
  q.box([0,.70,.52],[.18,.37,.055],deep);
 }
 return q.triangles;
}
const api={make,Mesh,add,sub,mul,dot,cross,unit};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.CityTokenModels=api;
})(typeof window!=='undefined'?window:globalThis);
