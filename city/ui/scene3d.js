/* QUARTIER 3D – a read-only WebGL renderer of the existing digital tabletop.
 * The SVG plane remains the exact input surface; the engine still owns all rules.
 * Model geometry is decoded from the project's original GLB assets. */
(function(root){
'use strict';
const W=1100,TAU=Math.PI*2,Cam=root.CityCamera||(typeof require==='function'?require('./camera.js'):null);
const assets=[
 ['grossmuenster',224,392,170,170],['fraumuenster',400,410,128,157],
 ['eth-zuerich',565,345,177,135],['prime-tower',793,365,113,212],
 ['st-peter',682,475,98,117],['hauptbahnhof',886,478,128,94],
 ['landesmuseum',240,836,169,128],['opernhaus',424,865,148,115],
 ['tram',774,740,142,68],['polybahn',571,882,108,91],
 ['rigiblick',744,871,111,95],['stadtbus',870,826,118,65]
];
const hex=(v,a=1)=>{const n=parseInt(v.replace('#',''),16);return [(n>>16&255)/255,(n>>8&255)/255,(n&255)/255,a];};
const unit=v=>{let n=Math.hypot(...v)||1;return v.map(x=>x/n);};
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const project=Cam.project;
const rgba=c=>typeof c==='string'?hex(c):c;
function vert(out,p,n,c){out.push(...p,...n,...rgba(c));}
function tri(out,a,b,c,color){const n=unit(cross(sub(b,a),sub(c,a)));for(const p of [a,b,c])vert(out,p,n,color);}
function quad(out,a,b,c,d,color){tri(out,a,b,c,color);tri(out,a,c,d,color);}
function box(out,x,y,z,w,h,d,color){
 const a=x-w/2,b=x+w/2,c=z-d/2,e=z+d/2,t=y+h;
 quad(out,[a,t,e],[b,t,e],[b,t,c],[a,t,c],color);
 quad(out,[a,y,c],[b,y,c],[b,y,e],[a,y,e],color);
 quad(out,[a,y,e],[b,y,e],[b,t,e],[a,t,e],color);
 quad(out,[b,y,e],[b,y,c],[b,t,c],[b,t,e],color);
 quad(out,[b,y,c],[a,y,c],[a,t,c],[b,t,c],color);
 quad(out,[a,y,c],[a,y,e],[a,t,e],[a,t,c],color);
}
function cone(out,x,y,z,r1,r2,h,col,n=16,rz=1){
 for(let i=0;i<n;i++){
  const a=i*TAU/n,b=(i+1)*TAU/n;
  const p=(r,k,t)=>[x+Math.cos(t)*r,k,z+Math.sin(t)*r*rz];
  const p1=p(r1,y,a),p2=p(r1,y,b),q1=p(r2,y+h,a),q2=p(r2,y+h,b);
  quad(out,p1,q1,q2,p2,col);if(r2>0)tri(out,[x,y+h,z],q2,q1,col);
 }
}
function ellipsoid(out,x,y,z,rx,ry,rz,col,seg=12,rows=7){
 const p=(a,b)=>[x+rx*Math.sin(b)*Math.cos(a),y+ry*Math.cos(b),z+rz*Math.sin(b)*Math.sin(a)];
 function v(a,b){const q=p(a,b);vert(out,q,unit([(q[0]-x)/(rx*rx),(q[1]-y)/(ry*ry),(q[2]-z)/(rz*rz)]),col);}
 for(let j=0;j<rows;j++)for(let i=0;i<seg;i++){
  let a=i*TAU/seg,aa=(i+1)*TAU/seg,b=j*Math.PI/rows,bb=(j+1)*Math.PI/rows;
  v(a,b);v(a,bb);v(aa,bb);v(a,b);v(aa,bb);v(aa,b);
 }
}
function gable(out,x,y,z,w,d,h,col){
 const a=[x-w/2,y,z-d/2],b=[x+w/2,y,z-d/2],c=[x+w/2,y,z+d/2],e=[x-w/2,y,z+d/2],r=[x,y+h,z-d/2],s=[x,y+h,z+d/2];
 tri(out,a,b,r,col);tri(out,c,e,s,col);quad(out,a,r,s,e,col);quad(out,r,b,c,s,col);
}
function flatShadow(out,x,z,rx,rz,alpha=.15){const c=[.10,.20,.13,alpha];for(let i=0;i<24;i++){const a=i*TAU/24,b=(i+1)*TAU/24;tri(out,[x,0.25,z],[x+rx*Math.cos(a),.25,z+rz*Math.sin(a)],[x+rx*Math.cos(b),.25,z+rz*Math.sin(b)],c);}}
function tree(out,x,z,s=1){cone(out,x,0,z,3*s,2.6*s,20*s,'#80604a',8);ellipsoid(out,x,27*s,z,12*s,16*s,12*s,'#467b54',11,6);ellipsoid(out,x-4*s,31*s,z-4*s,8*s,11*s,8*s,'#77a46b',10,5);}
function house(out,x,z,s,hotel=false){
 const w=(hotel?33:17)*s,d=(hotel?23:15)*s,h=(hotel?25:12)*s,wall=hotel?'#f1d6b2':'#f2e1b9';
 box(out,x,0,z,w+3*s,2*s,d+3*s,'#a5ad8a');box(out,x,2*s,z,w,h,d,wall);
 if(hotel){box(out,x,h+2*s,z,w+2*s,4*s,d+2*s,'#a74a40');box(out,x,h+6*s,z,w*.8,3*s,d*.8,'#bf6252');for(let i=-1;i<=1;i++)for(let j=0;j<2;j++)box(out,x+i*9*s,(6+j*9)*s,z+d/2+.3*s,4*s,5*s,.9*s,'#456861');}
 else {gable(out,x,h+2*s,z,w+4*s,d+3*s,8*s,'#388260');box(out,x-4*s,5*s,z+d/2+.4*s,3.1*s,5*s,s,'#557b78');}
 box(out,x,2*s,z+d/2+.55*s,4*s,7*s,1.1*s,'#795c45');
}
function extrude(out,pts,x,y,z,h,col){
 for(let i=0;i<pts.length;i++){let a=pts[i],b=pts[(i+1)%pts.length],p=[x+a[0],y,z+a[1]],q=[x+b[0],y,z+b[1]],r=[q[0],y+h,q[2]],s=[p[0],y+h,p[2]];quad(out,p,q,r,s,col);}
 // A centre fan is correct for the convex and radial star shapes used here.
 for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length];tri(out,[x,y+h,z],[x+b[0],y+h,z+b[1]],[x+a[0],y+h,z+a[1]],col);}
}
function token(out,x,y,z,s,id,col,active){
 const base=14*s,bright='#fff0cd',dark='#172c2e';if(active)cone(out,x,y,z,base*1.48,base*1.48,2.4*s,'#f7cc66',28);
 cone(out,x,y+2*s,z,base*1.10,base,3*s,dark,24);cone(out,x,y+5*s,z,base,base*.94,2.3*s,bright,24);cone(out,x,y+7*s,z,base*.94,base*.85,3*s,col,24);y+=10*s;
 const e=(ox,oy,oz,rx,ry,rz,c=col)=>ellipsoid(out,x+ox*s,y+oy*s,z+oz*s,rx*s,ry*s,rz*s,c);
 const c=(ox,oy,oz,r1,r2,h,color=col,n=12)=>cone(out,x+ox*s,y+oy*s,z+oz*s,r1*s,r2*s,h*s,color,n);
 const b=(ox,oy,oz,w,h,d,color=col)=>box(out,x+ox*s,y+oy*s,z+oz*s,w*s,h*s,d*s,color);
 if(id==='tree'){c(0,0,0,3.2,3,28,'#876647');for(let i=0;i<3;i++)c(0,7+i*7,0,11-i*2.2,0,15,col,12);}
 else if(id==='kite'||id==='gem'){c(0,0,0,2,12,14,col,id==='gem'?6:4);c(0,14,0,12,0,16,col,id==='gem'?6:4);}
 else if(id==='star'){const pts=Array.from({length:10},(_,i)=>{let a=i*Math.PI/5,r=i%2?6:13;return [r*Math.cos(a)*s,r*Math.sin(a)*s];});b(0,0,0,4,9,4);extrude(out,pts,x,y+9*s,z,8*s,col);c(0,16,0,4,0,6,bright,6);}
 else if(id==='moon'){e(0,16,0,10,15,8,col);e(4,21,-3,7,10,7,bright);c(0,0,0,3,3,9,col);}
 else if(id==='boat'){b(0,0,0,24,5,10,col);b(0,5,0,2,27,2,'#ead7a8');tri(out,[x,y+8*s,z],[x,y+31*s,z],[x+13*s,y+8*s,z],bright);tri(out,[x,y+8*s,z-.35*s],[x-10*s,y+8*s,z],[x,y+28*s,z],col);}
 else if(id==='tower'){b(0,0,0,13,17,13,col);b(0,17,0,17,5,17,col);c(0,22,0,10,0,11,bright,4);b(0,5,7,4,7,1,dark);}
 else if(id==='bird'||id==='eagle'){e(0,13,0,7,10,6);e(0,25,2,6,6,6,bright);for(const sign of [-1,1]){e(sign*9,18,0,10,3,6);for(let i=0;i<3;i++)e(sign*(14+i*3),16-i*2,-i*2,5,1.8,3,col);}e(0,23,8,3,2,4,'#ecb44b');e(-3,27,6,1,1,1,dark);e(3,27,6,1,1,1,dark);}
 else if(id==='fox'||id==='lion'||id==='dragon'){
 e(0,10,-1,9,11,8);e(-5,3,5,4,4,5);e(5,3,5,4,4,5);
 if(id==='lion'){for(let i=0;i<12;i++){let a=i*TAU/12;e(Math.cos(a)*9,23+Math.sin(a)*9,0,5.2,5,4.8,'#aa6c36');}e(0,23,2,8,8,7);e(-6,29,1,3,3,2.6);}
 else if(id==='fox'){e(0,24,2,8,8,6);c(-6,28,0,4,0,10,col,5);c(6,28,0,4,0,10,col,5);e(10,7,-4,7,6,4,col);e(14,11,-3,4,4,3,bright);}
 else {e(0,24,2,9,8,6);c(-5,29,0,2.5,0,8,bright,6);c(5,29,0,2.5,0,8,bright,6);for(const sign of [-1,1])tri(out,[x+sign*4*s,y+11*s,z-4*s],[x+sign*19*s,y+23*s,z-3*s],[x+sign*11*s,y+5*s,z-5*s],col);for(let j=0;j<3;j++)c(0,9+j*5,-7,3,0,6,bright,4);}
 e(0,20,8,id==='fox'?4:5,4,4,bright);e(-3,25,7.7,1.5,1.5,1.3,dark);e(3,25,7.7,1.5,1.5,1.3,dark);e(0,20,12,1.6,1.3,1.5,dark);
 }
 else if(id==='shark'){e(0,12,0,14,7,6);e(0,9,1,11,4,4.6,bright);tri(out,[x-3*s,y+16*s,z],[x+3*s,y+30*s,z],[x+6*s,y+16*s,z],col);tri(out,[x-11*s,y+12*s,z],[x-21*s,y+25*s,z],[x-17*s,y+9*s,z],col);tri(out,[x-11*s,y+12*s,z],[x-20*s,y+4*s,z],[x-17*s,y+13*s,z],col);e(9,15,5,1.2,1.2,1.2,dark);}
 else if(id==='penguin'){e(0,13,0,9,14,8,col);e(0,11,5,6,10,4,bright);e(0,26,0,6,6,6,col);e(0,25,6,3,2,4,'#e4a752');}
 else e(0,13,0,10,13,9,col);
}
// Decode the authored GLBs. Only standard uncompressed triangle accessors are accepted.
function decodeGLB(buffer){
 const v=new DataView(buffer);if(v.byteLength<20||v.getUint32(0,true)!==0x46546c67||v.getUint32(4,true)!==2||v.getUint32(8,true)!==v.byteLength)throw Error('Ungültiges GLB');
 let json,bin;for(let p=12;p+8<=v.byteLength;){const n=v.getUint32(p,true),kind=v.getUint32(p+4,true);p+=8;if(p+n>v.byteLength)throw Error('GLB abgeschnitten');if(kind===0x4e4f534a)json=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,p,n)).trim());else if(kind===0x004e4942)bin=new DataView(buffer,p,n);p+=n;}
 if(!json||!bin)throw Error('GLB ohne Geometrie');
 const lens={SCALAR:1,VEC2:2,VEC3:3,VEC4:4},bytes={5121:1,5123:2,5125:4,5126:4};
 function read(i,k){const a=json.accessors[i],b=json.bufferViews[a.bufferView],len=lens[a.type],step=bytes[a.componentType],off=(b.byteOffset||0)+(a.byteOffset||0)+k*(b.byteStride||len*step);if(!len||!step||k>=a.count)throw Error('GLB Accessor');return Array.from({length:len},(_,j)=>{let t=off+j*step;return a.componentType===5126?bin.getFloat32(t,true):a.componentType===5125?bin.getUint32(t,true):a.componentType===5123?bin.getUint16(t,true):bin.getUint8(t);});}
 const output=[],lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
 const rotate=(p,q)=>{const u=q.slice(0,3),w=q[3],t=cross(u,p).map(x=>x*2),r=cross(u,t);return p.map((x,i)=>x+w*t[i]+r[i]);};
 function visit(id,parent=[]){const node=json.nodes[id],scale=node.scale||[1,1,1],q=node.rotation||[0,0,0,1],t=node.translation||[0,0,0];if(node.matrix)throw Error('GLB-Matrix nicht unterstützt');
  const transforms=[{scale,q,t},...parent],pos=p=>transforms.reduce((z,l)=>rotate(z.map((x,i)=>x*l.scale[i]),l.q).map((x,i)=>x+l.t[i]),p),nor=p=>unit(transforms.reduce((z,l)=>rotate(z.map((x,i)=>x/l.scale[i]),l.q),p));
  if(node.mesh!==undefined)for(const prim of json.meshes[node.mesh].primitives){if(prim.mode!==undefined&&prim.mode!==4)continue;const a=prim.attributes.POSITION,n=prim.attributes.NORMAL,indices=prim.indices,count=indices===undefined?json.accessors[a].count:json.accessors[indices].count,raw=json.materials?.[prim.material]?.pbrMetallicRoughness?.baseColorFactor||[.6,.6,.6,1],color=[...raw.slice(0,3).map(v=>Math.pow(v,1/2.2)),1];
   for(let i=0;i<count;i++){let k=indices===undefined?i:read(indices,i)[0],p=pos(read(a,k)),norm=n===undefined?[0,1,0]:nor(read(n,k));for(let j=0;j<3;j++){lo[j]=Math.min(lo[j],p[j]);hi[j]=Math.max(hi[j],p[j]);}vert(output,p,norm,color);}
  }
  for(const child of node.children||[])visit(child,transforms);
 }
 for(const id of json.scenes[json.scene||0].nodes)visit(id);
 if(!output.length||!lo.every(Number.isFinite))throw Error('GLB ohne sichtbare Dreiecke');
 return {vertices:new Float32Array(output),lo,hi};
}
function place(out,m,x,z,width,height){
 const {lo,hi,vertices:v}=m,s=Math.min(width/Math.max(hi[0]-lo[0],hi[2]-lo[2],.001),height/Math.max(hi[1]-lo[1],.001)),cx=(hi[0]+lo[0])/2,cz=(hi[2]+lo[2])/2;
 for(let i=0;i<v.length;i+=10)out.push(x+(v[i]-cx)*s,(v[i+1]-lo[1])*s,z+(v[i+2]-cz)*s,...v.subarray(i+3,i+10));
}
function rowhouse(out,x,z,w,d,h,wall,roof){
 box(out,x,0,z,w+4,2,d+4,'#b5afa0');box(out,x,2,z,w,h,d,wall);gable(out,x,h+2,z,w+5,d+4,h*.32,roof);
 const floors=Math.max(1,Math.floor(h/14)),cols=Math.max(2,Math.floor(w/12));
 for(let j=0;j<floors;j++)for(let i=0;i<cols;i++){let xx=x-w/2+(i+.5)*w/cols,yy=7+j*13;box(out,xx,yy,z+d/2+.6,5.5,7,1.1,'#4e6260');box(out,xx,yy-1,z+d/2+1.1,7,1.1,1.3,'#e8d8bf');}
 box(out,x,2,z+d/2+.7,6,10,1.5,'#71604b');
}
function bench(out,x,z){box(out,x,3,z,17,2,6,'#977553');for(const dx of [-6,6])box(out,x+dx,0,z,2,3,5,'#52645d');box(out,x,7,z-2,17,3,1.6,'#a18260');}
function bridge(out,x,z,width,length){
 box(out,x,0,z,width,4,length,'#cbb99c');
 for(const dx of [-width/2+3,width/2-3]){box(out,x+dx,8,z,2.7,2.4,length,'#e7d9b9');for(let dz=-length/2+4;dz<length/2;dz+=13)box(out,x+dx,4,z+dz,3,9,4,'#b29a7a');}
 for(const dx of [-4,4])box(out,x+dx,4,z,.85,.8,length,'#5e6e6b');
}
function makeStatic(models){
 const out=[],shadows=[];
 // Laminated, beveled physical board. The inked top remains SVG for accessible picking.
 for(const [y,h,col] of [[-28,5,'#60412d'],[-23,15,'#97734e'],[-8,8,'#c6a879']]){
  const inset=y===-28?5:0;box(out,550,y,550,W-inset,h,W-inset,col);
 }
 // Solid box tops lie exactly under the SVG. Remove the opaque upper and lower
 // face of the board so the WebGL compositing never obscures the printed fields.
 for(let slab=2;slab>=0;slab--)out.splice(slab*360,120);
 for(const [name,x,z,w,h] of assets){const m=models.get(name);if(m){flatShadow(shadows,x+11,z+11,w*.54,w*.33,.20);place(out,m,x,z,w,h);}}
 // Low background courtyards and varied façades give the city a coherent scale.
 const homes=[
  [153,282,43,32,30,'#eedbc0','#966354'],[207,280,48,34,34,'#eadbbd','#826356'],[264,280,47,33,29,'#d5c5ac','#a16c56'],
  [325,267,39,33,31,'#e1d3b8','#9c6b55'],[380,263,51,35,37,'#f0dec0','#85634e'],
  [664,284,49,31,38,'#dfd1b5','#986d57'],[716,274,43,32,32,'#e7d6be','#855e4d'],
  [916,300,47,40,46,'#e2d7c5','#78847e'],[925,367,40,31,30,'#e7d9c2','#a16c55'],
  [149,527,41,34,32,'#e7d2b7','#91614b'],[198,532,43,35,34,'#f2e0c2','#936952'],
  [154,902,43,35,30,'#eadac0','#86674e'],[900,911,48,34,33,'#eee0ca','#956554']
 ];
 for(const [x,z,w,d,h,wall,roof] of homes){flatShadow(shadows,x+5,z+7,w*.57,d*.64,.16);rowhouse(out,x,z,w,d,h,wall,roof);}
 for(const [x,z,s] of [[150,358,.95],[290,441,.9],[355,473,1],[466,449,.7],[579,459,.65],[730,492,.8],[940,530,.75],[150,610,1],[204,610,.75],[259,616,.85],[327,622,.72],[770,617,.8],[845,625,1],[930,635,.8],[145,844,1],[296,910,.9],[496,927,.75],[655,927,.75],[850,922,.9],[946,876,.8]]){
  flatShadow(shadows,x+5,z+3,15*s,12*s,.17);tree(out,x,z,s);
 }
 for(const [x,z] of [[162,600],[288,601],[836,609],[905,605],[331,910]])bench(out,x,z);
 // Waterfront with two crossings, rail line and a small original lake vessel.
 bridge(out,340,684,58,111);bridge(out,775,698,72,127);
 const water='#f3eee1';box(out,560,0,705,66,5,20,'#457384');box(out,560,5,705,43,7,18,water);box(out,554,12,705,27,3,15,'#a1b9b6');for(let i=0;i<4;i++)box(out,544+i*9,8,715,6,4,1,'#416774');
 for(const dz of [-6,6])box(out,785,1,740+dz,216,.9,1.2,'#626f6b');
 return {geometry:new Float32Array(out),shadow:new Float32Array(shadows)};
}
function makeDynamic(state,positions,current,growth={}){
 const out=[],shadows=[];if(!state)return {geometry:new Float32Array(),shadow:new Float32Array(),buildingCount:0,pieceCount:0};
 let buildings=0,pieces=0;
 for(const [id,p] of Object.entries(state.properties||{})){const n=p?.buildings||0;if(!n)continue;const f=root.CityBoard.coord(Number(id));if(n===5){const x=f.x*100+50,z=f.y*100+14;flatShadow(shadows,x,z,20,13,.18);const start=out.length;house(out,x,z,.95,true);if(growth[id])for(let i=start+1;i<out.length;i+=10)out[i]*=growth[id].scale;buildings++;}else for(let i=0;i<n;i++){const x=f.x*100+16+i*22,z=f.y*100+13;flatShadow(shadows,x,z,11,8,.2);const start=out.length;house(out,x,z,.93);if(growth[id]&&i>=growth[id].old)for(let j=start+1;j<out.length;j+=10)out[j]*=growth[id].scale;buildings++;}}
 for(const p of state.players.filter(p=>!p.out)){const q=positions[p.id];if(!q)continue;const color=root.CityData.tokens.find(t=>t.id===p.token)?.color||'#b8d3c0',s=Math.max(.52,q.scale)*1.47;flatShadow(shadows,q.x,q.y,18*s,14*s,.29);token(out,q.x,q.hop||0,q.y,s,p.token,color,current===p.id);pieces++;}
 return {geometry:new Float32Array(out),shadow:new Float32Array(shadows),buildingCount:buildings,pieceCount:pieces};
}
function attachGround(board){
 const svg=board.querySelector('svg');if(!svg||svg.querySelector('.q3-ground'))return;
 const g=document.createElementNS('http://www.w3.org/2000/svg','g');g.setAttribute('class','q3-ground');g.setAttribute('pointer-events','none');
 g.innerHTML=`<defs><pattern id="q6-paper" width="14" height="14" patternUnits="userSpaceOnUse"><path d="M0 1h14M0 8h14" stroke="#776745" stroke-width=".35" opacity=".1"/><circle cx="5" cy="4" r=".5" fill="#655a43" opacity=".12"/></pattern><pattern id="q6-pavers" width="16" height="9" patternUnits="userSpaceOnUse"><path d="M0 0H16M0 9H16M8 0V9" stroke="#b8b1a0" stroke-width=".65" opacity=".55"/></pattern><linearGradient id="q6-river" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#a0c4ca"/><stop offset=".5" stop-color="#659ba9"/><stop offset="1" stop-color="#528493"/></linearGradient></defs>
 <rect width="1100" height="1100" fill="#ebe1c7"/><rect x="104" y="104" width="892" height="892" rx="3" fill="#cad5b5" stroke="#98a68c" stroke-width="2"/>
 <rect x="109" y="109" width="882" height="882" fill="url(#q6-paper)"/>
 <path d="M130 269H465V470H130ZM632 258H965V526H632ZM130 795H504V942H130ZM641 789H958V942H641Z" fill="#dfd6bf" stroke="#9c9e8b" stroke-width="2"/>
 <path d="M130 269H465V470H130ZM632 258H965V526H632ZM130 795H504V942H130ZM641 789H958V942H641Z" fill="url(#q6-pavers)"/>
 <path d="M131 307H958M132 476H966M132 780H968M467 251V480M627 252V489M130 940H965" stroke="#f0e7ce" stroke-width="23" fill="none"/>
 <path d="M131 307H958M132 476H966M132 780H968M467 251V480M627 252V489M130 940H965" stroke="#a7a993" stroke-width="1.4" stroke-dasharray="9 8" fill="none"/>
 <path d="M115 683Q290 634 457 695T985 694" stroke="#f0e5cb" stroke-width="121" fill="none"/><path d="M115 683Q290 634 457 695T985 694" stroke="url(#q6-river)" stroke-width="91" fill="none"/><path d="M120 681Q291 638 457 695T980 694" stroke="#e2efea" stroke-width="1.6" stroke-dasharray="18 11" opacity=".7" fill="none"/>
 <path d="M130 602H325M790 602H955" stroke="#e3dfb8" stroke-width="12"/>
 <ellipse cx="550" cy="553" rx="170" ry="88" fill="#bfb59a" opacity=".55"/><ellipse cx="550" cy="548" rx="167" ry="85" fill="#f2e8ce" stroke="#a3aa8f" stroke-width="2"/><ellipse cx="550" cy="548" rx="151" ry="70" fill="none" stroke="#c8b38b" stroke-dasharray="8 6" stroke-width="1.5"/>
 <path d="M291 202H808" stroke="#a6a28a" stroke-width="1"/><text x="550" y="171" fill="#354a42" font-size="48" font-family="Georgia,serif" text-anchor="middle" font-weight="800" letter-spacing="7">QUARTIER.</text><text x="550" y="192" fill="#5b7166" font-size="12" text-anchor="middle" font-weight="750" letter-spacing="4">ZÜRICH · STADTSPIEL</text><text x="550" y="728" text-anchor="middle" font-size="13" font-family="Georgia,serif" fill="#f1f2e6" letter-spacing="3">LIMMAT</text>`;

 svg.insertBefore(g,svg.firstChild);
}
const vs='attribute vec3 aP;attribute vec3 aN;attribute vec4 aC;uniform vec4 uAngles;uniform vec3 uView;varying vec4 vC;varying vec3 vN;varying vec3 vP;void main(){vec2 q=vec2(aP.x-uView.y,aP.z-uView.z);float x=uAngles.x*q.x-uAngles.y*q.y;float z=uAngles.y*q.x+uAngles.x*q.y;float y=z*uAngles.z-aP.y*uAngles.w;float d=-(z*uAngles.w+aP.y*uAngles.z)/1800.0;gl_Position=vec4(x*uView.x/550.0,-y*uView.x/550.0,d,1.0);vC=aC;vN=aN;vP=aP;}';
const fs='precision mediump float;uniform float uNight;varying vec4 vC;varying vec3 vN;varying vec3 vP;void main(){vec3 n=normalize(vN);float diffuse=max(0.0,dot(n,normalize(vec3(-.65,.86,.37))));float bounce=max(0.0,dot(n,normalize(vec3(.52,.37,-.6))));float lit=.71+.43*diffuse+.12*bounce;vec3 tint=mix(vec3(1.04,1.015,.96),vec3(.72,.84,1.0),uNight);vec3 daylight=vC.rgb*lit*tint;vec3 night=vC.rgb*vec3(.91,.84,.68)*diffuse*.27;float edge=pow(max(0.0,dot(n,normalize(vec3(.10,.82,.57)))),9.0)*.10;gl_FragColor=vec4(min(daylight+night*uNight+edge,vec3(1.0)),vC.a);}';
function renderer(canvas){
 const gl=canvas.getContext('webgl',{alpha:true,antialias:true,depth:true,premultipliedAlpha:false,preserveDrawingBuffer:false,powerPreference:'low-power'});if(!gl)throw Error('WebGL nicht verfügbar');
 const shader=(type,source)=>{const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;};
 const program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,vs));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fs));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);
 const angles=gl.getUniformLocation(program,'uAngles'),view=gl.getUniformLocation(program,'uView'),night=gl.getUniformLocation(program,'uNight');
 const attrs=['aP','aN','aC'].map(a=>gl.getAttribLocation(program,a)),buffers=Array.from({length:4},()=>({buffer:gl.createBuffer(),count:0}));
 function upload(i,data){const b=buffers[i];gl.bindBuffer(gl.ARRAY_BUFFER,b.buffer);gl.bufferData(gl.ARRAY_BUFFER,data,i<2?gl.STATIC_DRAW:gl.DYNAMIC_DRAW);b.count=data.length/10;}
 function draw(i){const b=buffers[i];if(!b.count)return;gl.bindBuffer(gl.ARRAY_BUFFER,b.buffer);for(let j=0;j<3;j++){gl.enableVertexAttribArray(attrs[j]);gl.vertexAttribPointer(attrs[j],j===2?4:3,gl.FLOAT,false,40,j===0?0:j===1?12:24);}gl.drawArrays(gl.TRIANGLES,0,b.count);}
 function render(pose,mode){const m=Cam.matrix(pose);gl.uniform4f(angles,m.cos,m.sin,m.vertical,m.height);gl.uniform3f(view,m.scale,m.x,m.z);gl.uniform1f(night,mode==='evening'?1:0);gl.viewport(0,0,canvas.width,canvas.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.disable(gl.DEPTH_TEST);draw(0);draw(2);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);draw(1);draw(3);}
 return {upload,render};
}
let scene=null,game=null,frame=0,enabled=true,attempted=false,pose={...Cam.HOME},tween=null,followRestore=null;
let prefs={quality:'auto',ambience:'day',cinematic:false},buildStart=0,buildFields=new Map(),hardwareReady=false;
const models=new Map(),pointers=new Map();
let gesture=null,ignoreClick=false;
const motionReduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches||document.documentElement.dataset.motion==='off';
function getEnabled(){try{return localStorage.getItem('quartier.view.3d')!=='off';}catch{return true;}}
function isOn(){return !!scene&&enabled&&!scene.failed&&hardwareReady;}
function resize(){
 if(!scene||scene.failed)return;const width=scene.surface.clientWidth;if(!width)return;
 const lim={low:[1,920],medium:[1.35,1360],high:[2,2048],auto:[1.65,1600]}[prefs.quality]||[1.65,1600],d=Math.min(root.devicePixelRatio||1,lim[0],lim[1]/width),size=Math.max(1,Math.round(width*d));
 if(scene.canvas.width!==size||scene.canvas.height!==size){scene.canvas.width=size;scene.canvas.height=size;}schedule();
}
function setPrefs(next){
 prefs={...prefs,...next};if(!['auto','low','medium','high'].includes(prefs.quality))prefs.quality='auto';if(!['day','evening'].includes(prefs.ambience))prefs.ambience='day';document.documentElement.dataset.ambience=prefs.ambience;
 if(scene){if(!prefs.cinematic)endFollow();resize();schedule();}
}
function applyCamera(){
 if(!scene)return;
 if(!isOn()){scene.board.style.removeProperty('transform');scene.surface.classList.remove('camera-reversed');return;}
 const m=Cam.matrix(pose),unit=scene.surface.clientWidth/W;scene.board.style.transform='matrix('+[m.a,m.b,m.c,m.d,m.tx*unit,m.ty*unit].join(',')+')';
 scene.surface.classList.toggle('camera-reversed',Math.cos(pose.yaw)<0);
 scene.surface.dataset.cameraYaw=pose.yaw.toFixed(4);scene.surface.dataset.cameraZoom=pose.zoom.toFixed(3);scene.surface.dataset.cameraTilt=pose.tilt.toFixed(3);
 const dice=scene.surface.querySelector('#diceStage'),p=project(550,0,548,pose);if(dice){dice.style.left=(p[0]/11-17)+'%';dice.style.top=(p[1]/11-9)+'%';dice.classList.toggle('dice-outside',p[0]<145||p[0]>955||p[1]<130||p[1]>970);}
}
function setCamera(next,duration=260){
 if(!isOn())return false;
 const target=Cam.normalize(next);if(motionReduced()||!duration){pose=target;tween=null;applyCamera();}else tween={from:{...pose},target,start:performance.now(),duration};
 schedule();return true;
}
function reset(){followRestore=null;return setCamera({...Cam.HOME});}
function zoomBy(delta){if(!isOn())return false;followRestore=null;return setCamera(Cam.zoomAt(pose,pose.zoom+delta));}
function focusCurrent(){if(!isOn()||!game)return false;const p=root.CityEngine.current(game),f=root.CityBoard.coord(p.pos);followRestore=null;return setCamera({...pose,zoom:1.8,x:(f.x+.5)*100,z:(f.y+.5)*100},320);}
function followField(id){
 if(!isOn()||!prefs.cinematic||motionReduced()||!Number.isInteger(id))return;
 const f=root.CityBoard.coord(id);if(!followRestore)followRestore={...pose};
 setCamera({...pose,zoom:Math.max(1.20,Math.min(pose.zoom,1.35)),x:550+((f.x+.5)*100-550)*.28,z:550+((f.y+.5)*100-550)*.28},300);
}
function endFollow(){
 if(followRestore){const previous=followRestore;followRestore=null;setCamera(previous,320);}
}
function syncMode(){
 if(!scene)return;const on=isOn();scene.surface.classList.toggle('is-3d',on);scene.canvas.hidden=!on;
 const b=document.getElementById('view3dBtn'),controls=document.getElementById('cameraTools'),status=document.getElementById('sceneStatus');
 if(b){b.setAttribute('aria-pressed',String(on));b.querySelector('strong').textContent=on?'3D':'2D';b.querySelector('small').textContent=scene.failed?'Grafik nicht verfügbar':!hardwareReady?'Lädt …':on?'Flache Ansicht':'Zur 3D-Ansicht';b.disabled=!hardwareReady||scene.failed;}
 if(controls)controls.hidden=!on;
 if(status){status.hidden=hardwareReady||scene.failed;status.textContent='3D-Stadt wird aufgebaut …';}
 if(on){const vp=document.getElementById('boardViewport');scene.surface.style.width='100%';if(vp){vp.scrollLeft=0;vp.scrollTop=0;}attachGround(scene.board);applyCamera();resize();}
 else {tween=null;followRestore=null;scene.board.style.removeProperty('transform');scene.surface.classList.remove('camera-reversed');const dice=scene.surface.querySelector('#diceStage');if(dice){dice.style.removeProperty('left');dice.style.removeProperty('top');dice.classList.remove('dice-outside');}const tag=document.getElementById('sceneTokenLabel');if(tag)tag.hidden=true;if(frame){cancelAnimationFrame(frame);frame=0;}}
}
function fallback(){if(!scene)return;scene.failed=true;hardwareReady=false;scene.surface.dataset.webgl='fallback';syncMode();}
function schedule(){if(!scene||!isOn()||frame||!scene.surface.clientWidth||document.hidden)return;frame=requestAnimationFrame(draw);}
function positions(){
 const B=root.CityBoard,p=B.piecePositions(game);
 if(document.getElementById('game')?.hasAttribute('aria-busy'))for(const [id,q] of Object.entries(p)){const n=scene.board.querySelector('[data-token="'+id+'"]');if(n){try{const m=new DOMMatrix(getComputedStyle(n).transform);if(Number.isFinite(m.e)&&Number.isFinite(m.f)){q.x=m.e;q.y=m.f;}const h=new DOMMatrix(getComputedStyle(n.querySelector('.piece-hop')).transform);q.hop=Math.max(0,-h.f);}catch{}}}
 return p;
}
function updateLabel(p,current){
 const tag=document.getElementById('sceneTokenLabel'),q=p[current?.id];if(!tag||!q||!current){if(tag)tag.hidden=true;return;}
 const a=project(q.x,38*Math.max(.52,q.scale)*1.47+(q.hop||0),q.y,pose);tag.hidden=a[0]<30||a[0]>1070||a[1]<36||a[1]>1080;
 tag.style.left=Cam.normalize(pose).zoom===1?Math.max(40,Math.min(1060,a[0]))/11+'%':a[0]/11+'%';tag.style.top=a[1]/11+'%';tag.style.setProperty('--chip',root.CityData.tokens.find(t=>t.id===current.token)?.color||'#efc775');
 tag.textContent=current.name;
}
function draw(now=performance.now()){
 frame=0;if(!isOn()||!game||!scene.surface.clientWidth)return;
 try{
  if(tween){const t=Math.min(1,(now-tween.start)/tween.duration),e=1-Math.pow(1-t,3);pose=Cam.interpolate(tween.from,tween.target,e);if(t===1)tween=null;}
  applyCamera();
  const active=root.CityEngine.current(game),p=positions(),busy=document.getElementById('game')?.hasAttribute('aria-busy'),growth={};
  const growing=buildFields.size&&now-buildStart<380;
  if(growing){for(const [id,old] of buildFields)growth[id]={old,scale:Math.max(.03,1-Math.pow(1-(now-buildStart)/380,3))};}else buildFields.clear();
  if(scene.dirty||busy||growing||scene.wasGrowing){
   const d=makeDynamic(game,p,active?.id,growth);scene.gpu.upload(2,d.shadow);scene.gpu.upload(3,d.geometry);scene.canvas.dataset.pieces=String(d.pieceCount);scene.canvas.dataset.buildings=String(d.buildingCount);scene.canvas.dataset.triangles=String(scene.staticCount+d.geometry.length/30);scene.dirty=false;scene.wasGrowing=!!growing;
  }
  scene.gpu.render(pose,prefs.ambience);updateLabel(p,active);
  if(busy||tween||growing)schedule();
 }catch(e){console.warn('3D-Ansicht:',e.message);fallback();}
}
function updateStatic(){if(!scene||scene.failed)return;const m=makeStatic(models);scene.gpu.upload(0,m.shadow);scene.gpu.upload(1,m.geometry);scene.staticCount=m.geometry.length/30;scene.canvas.dataset.models=String(models.size);scene.dirty=true;schedule();}
async function loadModels(){
 const status=document.getElementById('sceneStatus');let count=0;
 await Promise.allSettled(assets.map(async ([name])=>{try{const uri=new URL('./art/models/'+name+'.glb',document.baseURI);const r=await fetch(uri);if(!r.ok)throw Error('HTTP '+r.status);models.set(name,decodeGLB(await r.arrayBuffer()));if(status)status.textContent='3D-Stadt wird aufgebaut · '+(++count)+'/'+assets.length;}catch(e){console.warn('3D-Modell '+name+': '+e.message);}}));
 if(scene&&!scene.failed){if(models.size<assets.length){fallback();return;}hardwareReady=true;updateStatic();scene.surface.dataset.webgl='ready';enabled=getEnabled();syncMode();}
}
function bindGesture(surface){
 const point=e=>({x:e.clientX,y:e.clientY});
 const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 function midpoint(a,b){const r=surface.getBoundingClientRect();return [(a.x+b.x)/2-r.left,(a.y+b.y)/2-r.top].map(n=>n*W/r.width);}
 surface.addEventListener('pointerdown',e=>{
  if(!isOn()||e.button>0)return;ignoreClick=false;pointers.set(e.pointerId,point(e));
  if(pointers.size===2){const [a,b]=pointers.values();gesture={type:'pinch',pose:{...pose},distance:distance(a,b),center:midpoint(a,b)};ignoreClick=true;surface.classList.add('camera-dragging');}
  else if(pointers.size===1){gesture={type:'pending',start:point(e),pose:{...pose},id:e.pointerId};}
 });
 surface.addEventListener('pointermove',e=>{
  if(!isOn()||!pointers.has(e.pointerId)||!gesture)return;pointers.set(e.pointerId,point(e));
  if(gesture.type==='pinch'&&pointers.size>=2){const [a,b]=pointers.values();let next=Cam.zoomAt(gesture.pose,gesture.pose.zoom*distance(a,b)/Math.max(10,gesture.distance),...gesture.center);const c=midpoint(a,b);next=Cam.pan(next,c[0]-gesture.center[0],c[1]-gesture.center[1]);followRestore=null;setCamera(next,0);e.preventDefault();return;}
  if(gesture.type==='pending'){if(distance(gesture.start,point(e))<9)return;gesture.type=pose.zoom>1.04?'pan':'orbit';ignoreClick=true;try{surface.setPointerCapture(e.pointerId);}catch{}surface.classList.add('camera-dragging');}
  if(gesture.type==='orbit'||gesture.type==='pan'){const dx=e.clientX-gesture.start.x,dy=e.clientY-gesture.start.y;followRestore=null;setCamera(gesture.type==='orbit'?{...gesture.pose,yaw:gesture.pose.yaw+dx*.008,tilt:gesture.pose.tilt+dy*.004}:Cam.pan(gesture.pose,dx*W/surface.clientWidth,dy*W/surface.clientWidth),0);e.preventDefault();}
 });
 const end=e=>{pointers.delete(e.pointerId);if(!pointers.size){gesture=null;surface.classList.remove('camera-dragging');}else if(gesture?.type==='pinch')gesture={type:'consumed'};};
 surface.addEventListener('pointerup',end);surface.addEventListener('pointercancel',end);surface.addEventListener('lostpointercapture',end);
 surface.addEventListener('click',e=>{if(ignoreClick){ignoreClick=false;e.preventDefault();e.stopImmediatePropagation();}},true);
 surface.addEventListener('wheel',e=>{if(!isOn()||(!e.ctrlKey&&!e.metaKey))return;e.preventDefault();const r=surface.getBoundingClientRect();followRestore=null;setCamera(Cam.zoomAt(pose,pose.zoom-e.deltaY*.004,(e.clientX-r.left)*W/r.width,(e.clientY-r.top)*W/r.height),0);},{passive:false});
}
function mount(){
 if(attempted)return;attempted=true;const surface=document.getElementById('boardSurface'),board=document.getElementById('board'),canvas=document.getElementById('scene3d');if(!surface||!board||!canvas)return;
 enabled=getEnabled();scene={surface,board,canvas,failed:false,staticCount:0,dirty:true};const toggle=document.getElementById('view3dBtn');if(toggle)toggle.disabled=true;
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback();});
 try{scene.gpu=renderer(canvas);surface.dataset.webgl='loading';canvas.hidden=true;new ResizeObserver(resize).observe(surface);loadModels();}catch(e){fallback();}
 document.getElementById('view3dBtn')?.addEventListener('click',()=>{if(scene.failed||!hardwareReady)return;enabled=!enabled;try{localStorage.setItem('quartier.view.3d',enabled?'on':'off');}catch{}pose={...Cam.HOME};syncMode();});
 document.getElementById('cameraLeft')?.addEventListener('click',()=>{followRestore=null;setCamera({...pose,yaw:pose.yaw-Math.PI/8});});
 document.getElementById('cameraRight')?.addEventListener('click',()=>{followRestore=null;setCamera({...pose,yaw:pose.yaw+Math.PI/8});});
 document.getElementById('cameraTilt')?.addEventListener('click',()=>{followRestore=null;setCamera({...pose,tilt:pose.tilt>.45?.25:.75});});
 document.getElementById('cameraFocus')?.addEventListener('click',focusCurrent);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden){scene.dirty=true;schedule();}});
 bindGesture(surface);syncMode();
}
function update(s){
 const prior=game;game=s;if(!s)return;mount();
 if(scene&&!scene.failed){if(prior&&prior.id===s.id&&prior.revision!==s.revision&&!motionReduced()){
  buildFields=new Map(Object.entries(s.properties).filter(([id,p])=>p.buildings>(prior.properties[id]?.buildings||0)).map(([id])=>[id,prior.properties[id]?.buildings||0]));buildStart=performance.now();
 }if(prior?.id!==s.id){pose={...Cam.HOME};tween=null;followRestore=null;buildFields.clear();}scene.dirty=true;if(isOn()){attachGround(scene.board);schedule();}}
}
// Reuse one additional small context for all property-card previews.
let previewScene=null;
function previewName(id){return root.CityLandmarks?.modelLink(id)?.split('/').pop().replace(/\.glb$/,'');}
function canPreview(id){return hardwareReady&&!scene?.failed&&models.has(previewName(id));}
function preview(id,container){
 if(!canPreview(id)||!container)return false;const name=previewName(id),m=models.get(name);
 try{
  if(!previewScene){
   const canvas=document.createElement('canvas');canvas.width=512;canvas.height=512;canvas.setAttribute('aria-hidden','true');
   previewScene={canvas,gpu:renderer(canvas),yaw:-.4};
  }
  const pv=previewScene,out=[],sh=[];
  place(out,m,550,550,720,720);
  const {lo,hi}=m,scale=Math.min(720/Math.max(hi[0]-lo[0],hi[2]-lo[2],.001),720/Math.max(hi[1]-lo[1],.001));
  flatShadow(sh,550,550,(hi[0]-lo[0])*scale*.54+20,(hi[2]-lo[2])*scale*.54+20,.18);
  pv.gpu.upload(0,new Float32Array(sh));pv.gpu.upload(1,new Float32Array(out));pv.yaw=-.4;
  container.className='property-model-preview';container.replaceChildren(pv.canvas);
  const controls=document.createElement('div');controls.className='preview-controls';
  const render=()=>{
   // Fit the actual projected model (including its base), not the whole board.
   // A steeper viewing angle reveals tall façades without distorting proportions.
   let pose={...Cam.HOME,yaw:pv.yaw,tilt:.88};
   const bounds=p=>{let l=Infinity,r=-Infinity,t=Infinity,b=-Infinity;for(let i=0;i<out.length;i+=10){const [x,y]=project(out[i],out[i+1],out[i+2],p);l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);}return {l,r,t,b};};
   let b=bounds(pose);pose=Cam.normalize({...pose,zoom:Math.min(2.65,820/Math.max(b.r-b.l,b.b-b.t))});
   b=bounds(pose);pose=Cam.pan(pose,550-(b.l+b.r)/2,550-(b.t+b.b)/2);
   pv.gpu.render(pose,'day');pv.canvas.dataset.model=name;pv.canvas.dataset.yaw=pv.yaw.toFixed(3);
  };
  for(const [dir,label] of [[-1,'Links drehen'],[1,'Rechts drehen']]){const btn=document.createElement('button');btn.type='button';btn.className='secondary';btn.textContent=label;btn.addEventListener('click',()=>{pv.yaw+=dir*Math.PI/6;render();});controls.append(btn);}
  container.append(controls);render();return true;
 }catch(e){console.warn('Modellvorschau:',e.message);return false;}
}
function invalidate(){if(scene){scene.dirty=true;schedule();}}
const api={project,decodeGLB,makeStatic,makeDynamic,assets,update,invalidate,setPrefs,reset,zoomBy,focusCurrent,followField,endFollow,isOn,canPreview,preview};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.City3D=api;
})(typeof window!=='undefined'?window:globalThis);
