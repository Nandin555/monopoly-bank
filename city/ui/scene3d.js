/* QUARTIER 3D – a read-only WebGL renderer of the existing digital tabletop.
 * The SVG plane remains the exact input surface; the engine still owns all rules.
 * Model geometry is decoded from the project's original GLB assets. */
(function(root){
'use strict';
const W=1100,TAU=Math.PI*2,VIEW={sx:.94,sz:.78,sy:Math.sqrt(1-.78*.78)};
const assets=[
 ['grossmuenster',205,367,144,150],['fraumuenster',350,363,122,143],
 ['eth-zuerich',490,360,154,120],['prime-tower',650,375,98,199],
 ['st-peter',796,365,112,127],['hauptbahnhof',900,440,110,87],
 ['landesmuseum',209,817,154,115],['opernhaus',414,840,144,107],
 ['tram',575,734,132,65],['polybahn',565,886,98,80],
 ['rigiblick',754,832,112,90],['stadtbus',886,824,106,65]
];
const hex=(v,a=1)=>{const n=parseInt(v.replace('#',''),16);return [(n>>16&255)/255,(n>>8&255)/255,(n&255)/255,a];};
const unit=v=>{let n=Math.hypot(...v)||1;return v.map(x=>x/n);};
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
function project(x,y,z,view=VIEW){return [W/2+view.sx*(x-W/2),W/2+view.sz*(z-W/2)-view.sy*y];}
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
 const base=13*s,bright='#fff0cd',dark='#263c38';if(active)cone(out,x,y,z,base*1.42,base*1.42,2*s,'#efc775',24);
 cone(out,x,y+2*s,z,base,base*.88,5*s,col,20);y+=7*s;
 const e=(ox,oy,oz,rx,ry,rz,c=col)=>ellipsoid(out,x+ox*s,y+oy*s,z+oz*s,rx*s,ry*s,rz*s,c);
 const c=(ox,oy,oz,r1,r2,h,color=col,n=12)=>cone(out,x+ox*s,y+oy*s,z+oz*s,r1*s,r2*s,h*s,color,n);
 const b=(ox,oy,oz,w,h,d,color=col)=>box(out,x+ox*s,y+oy*s,z+oz*s,w*s,h*s,d*s,color);
 if(id==='tree'){c(0,0,0,3.2,3,28,'#876647');for(let i=0;i<3;i++)c(0,7+i*7,0,11-i*2.2,0,15,col,12);}
 else if(id==='kite'||id==='gem'){c(0,0,0,2,12,14,col,id==='gem'?6:4);c(0,14,0,12,0,16,col,id==='gem'?6:4);}
 else if(id==='star'){const pts=Array.from({length:10},(_,i)=>{let a=i*Math.PI/5,r=i%2?6:13;return [r*Math.cos(a)*s,r*Math.sin(a)*s];});b(0,0,0,4,9,4);extrude(out,pts,x,y+9*s,z,8*s,col);c(0,16,0,4,0,6,bright,6);}
 else if(id==='moon'){e(0,16,0,10,15,8,col);e(4,21,-3,7,10,7,bright);c(0,0,0,3,3,9,col);}
 else if(id==='boat'){b(0,0,0,24,5,10,col);b(0,5,0,2,27,2,'#ead7a8');tri(out,[x,y+8*s,z],[x,y+31*s,z],[x+13*s,y+8*s,z],bright);tri(out,[x,y+8*s,z-.35*s],[x-10*s,y+8*s,z],[x,y+28*s,z],col);}
 else if(id==='tower'){b(0,0,0,13,17,13,col);b(0,17,0,17,5,17,col);c(0,22,0,10,0,11,bright,4);b(0,5,7,4,7,1,dark);}
 else if(id==='bird'||id==='eagle'){e(0,13,0,7,10,6);e(0,24,1,6,6,6,bright);e(-9,17,0,10,3,6);e(9,17,0,10,3,6);e(0,22,7,2,2,4,'#ecb44b');}
 else if(id==='fox'||id==='lion'||id==='dragon'){e(0,9,0,8,10,7);if(id==='lion')e(0,22,1,12,12,8,'#ac713c');e(0,23,2,9,9,7);e(0,20,8,5,4,4,bright);if(id!=='lion'){c(-6,28,0,4,0,9,col,5);c(6,28,0,4,0,9,col,5);}e(-3,25,8,1.4,1.4,1.4,dark);e(3,25,8,1.4,1.4,1.4,dark);e(0,20,12,1.5,1.3,1.5,dark);}
 else if(id==='shark'){e(0,12,0,13,7,6);c(0,15,0,5,0,12,col,4);e(10,12,0,5,8,2,col);}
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
function makeStatic(models){
 const out=[],shadows=[];
 // Solid layered edge under the printed surface; no opaque top over the interactive tiles.
 for(const [y,h,col] of [[-32,5,'#624c35'],[-27,19,'#b59163'],[-8,8,'#dac095']])quad(out,[0,y,W],[W,y,W],[W,y+h,W],[0,y+h,W],col);
 for(const [name,x,z,w,h] of assets){const m=models.get(name);if(m){flatShadow(shadows,x+10,z+7,w*.53,w*.35,.20);place(out,m,x,z,w,h);}}
 // Small original scene details supplement the individually researched landmark models.
 for(const [x,z,s] of [[145,290,.8],[285,444,.9],[391,452,1],[520,450,.65],[719,450,.8],[835,480,.8],[940,490,.75],[155,642,1],[205,625,.75],[300,657,.85],[775,640,.8],[855,645,1],[923,652,.8],[150,866,1],[290,909,.9],[495,915,.75],[680,923,.75],[920,906,.9]]){
  flatShadow(shadows,x+5,z+3,15*s,12*s,.16);tree(out,x,z,s);
 }
 // Bridge, tram rails and parapets, modelled rather than painted.
 box(out,575,0,714,99,3,105,'#c5b28c');for(const dx of [-42,42]){box(out,575+dx,3,714,4,8,105,'#e7d1a6');for(let dz=-45;dz<=45;dz+=15)box(out,575+dx,3,714+dz,6,11,5,'#d9c29b');}
 return {geometry:new Float32Array(out),shadow:new Float32Array(shadows)};
}
function makeDynamic(state,positions,current){
 const out=[],shadows=[];if(!state)return {geometry:new Float32Array(),shadow:new Float32Array(),buildingCount:0,pieceCount:0};
 let buildings=0,pieces=0;
 for(const [id,p] of Object.entries(state.properties||{})){const n=p?.buildings||0;if(!n)continue;const f=root.CityBoard.coord(Number(id));if(n===5){const x=f.x*100+50,z=f.y*100+14;flatShadow(shadows,x,z,20,13,.18);house(out,x,z,.88,true);buildings++;}else for(let i=0;i<n;i++){const x=f.x*100+16+i*22,z=f.y*100+13;flatShadow(shadows,x,z,11,8,.2);house(out,x,z,.82);buildings++;}}
 for(const p of state.players.filter(p=>!p.out)){const q=positions[p.id];if(!q)continue;const color=root.CityData.tokens.find(t=>t.id===p.token)?.color||'#b8d3c0',s=Math.max(.58,q.scale)*1.14;flatShadow(shadows,q.x,q.y,16*s,12*s,.27);token(out,q.x,q.hop||0,q.y,s,p.token,color,current===p.id);pieces++;}
 return {geometry:new Float32Array(out),shadow:new Float32Array(shadows),buildingCount:buildings,pieceCount:pieces};
}
function attachGround(board){
 const svg=board.querySelector('svg');if(!svg||svg.querySelector('.q3-ground'))return;
 const g=document.createElementNS('http://www.w3.org/2000/svg','g');g.setAttribute('class','q3-ground');g.setAttribute('pointer-events','none');
 g.innerHTML='<rect x="0" y="0" width="1100" height="1100" fill="#e9dfc8"/><rect x="104" y="104" width="892" height="892" rx="15" fill="#cdd9bc" stroke="#98a98b" stroke-width="3"/><path d="M122 680 Q310 641 480 718 T980 691" stroke="#efe4ca" stroke-width="92" fill="none"/><path d="M122 680 Q310 641 480 718 T980 691" stroke="#78acb0" stroke-width="69" fill="none"/><path d="M122 680 Q310 641 480 718 T980 691" stroke="#bce0df" stroke-width="2.5" stroke-dasharray="18 17" fill="none"/><path d="M138 425H962M138 477H962M148 918H952" stroke="#e9dfc5" stroke-width="28" fill="none"/><path d="M138 425H962M138 477H962M148 918H952" stroke="#a5a79a" stroke-width="1.4" stroke-dasharray="9 11" fill="none"/><rect x="130" y="223" width="840" height="190" rx="12" fill="#e4dfca" stroke="#b4b8a1"/><path d="M133 405H967" stroke="#c3b89a" stroke-width="3"/><ellipse cx="550" cy="562" rx="168" ry="87" fill="#f1e9d3" stroke="#a8b69c" stroke-width="2"/><ellipse cx="550" cy="562" rx="151" ry="73" fill="none" stroke="#c2b595" stroke-dasharray="8 6" stroke-width="1.5"/><text x="550" y="161" fill="#344b3d" font-size="42" font-family="Georgia,serif" text-anchor="middle" font-weight="800" letter-spacing="6">QUARTIER.</text><text x="550" y="185" fill="#597162" font-size="13" text-anchor="middle" font-weight="750" letter-spacing="3">ZÜRICH · STADTSPIEL</text>';
 svg.insertBefore(g,svg.firstChild);
}
const vs='attribute vec3 aP;attribute vec3 aN;attribute vec4 aC;varying vec4 vC;varying vec3 vN;void main(){float x=(aP.x-550.0)*.94/550.0;float y=((aP.z-550.0)*.78-aP.y*.62578)/550.0;float d=-((aP.z-550.0)*.62578+aP.y*.78)/1400.0;gl_Position=vec4(x,-y,d,1.0);vC=aC;vN=aN;}';
const fs='precision mediump float;varying vec4 vC;varying vec3 vN;void main(){vec3 n=normalize(vN);float diffuse=max(0.0,dot(n,normalize(vec3(-.50,.84,.40))));float bounce=max(0.0,dot(n,normalize(vec3(.45,.35,-.5))));float lit=.68+.42*diffuse+.10*bounce;gl_FragColor=vec4(min(vC.rgb*lit,vec3(1.0)),vC.a);}';
function renderer(canvas){
 const gl=canvas.getContext('webgl',{alpha:true,antialias:true,depth:true,premultipliedAlpha:false,preserveDrawingBuffer:false,powerPreference:'low-power'});if(!gl)throw Error('WebGL nicht verfügbar');
 const shader=(type,source)=>{const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;};
 const program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,vs));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fs));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);
 const attrs=['aP','aN','aC'].map(a=>gl.getAttribLocation(program,a)),buffers=Array.from({length:4},()=>({buffer:gl.createBuffer(),count:0}));
 function upload(i,data){const b=buffers[i];gl.bindBuffer(gl.ARRAY_BUFFER,b.buffer);gl.bufferData(gl.ARRAY_BUFFER,data,i<2?gl.STATIC_DRAW:gl.DYNAMIC_DRAW);b.count=data.length/10;}
 function draw(i){const b=buffers[i];if(!b.count)return;gl.bindBuffer(gl.ARRAY_BUFFER,b.buffer);for(let j=0;j<3;j++){gl.enableVertexAttribArray(attrs[j]);gl.vertexAttribPointer(attrs[j],j===2?4:3,gl.FLOAT,false,40,j===0?0:j===1?12:24);}gl.drawArrays(gl.TRIANGLES,0,b.count);}
 function render(){gl.viewport(0,0,canvas.width,canvas.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.disable(gl.DEPTH_TEST);draw(0);draw(2);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);draw(1);draw(3);}
 return {upload,render};
}
let scene=null,game=null,frame=0,enabled=true,attempted=false;const models=new Map();
function getEnabled(){try{return localStorage.getItem('quartier.view.3d')!=='off';}catch{return true;}}
function resize(){if(!scene)return;const width=scene.surface.clientWidth;if(!width)return;const d=Math.min(root.devicePixelRatio||1,1.65,1600/width),size=Math.max(1,Math.round(width*d));if(scene.canvas.width!==size||scene.canvas.height!==size){scene.canvas.width=size;scene.canvas.height=size;}schedule();}
function syncMode(){if(!scene)return;const on=enabled&&!scene.failed;scene.surface.classList.toggle('is-3d',on);scene.canvas.hidden=!on;const b=document.getElementById('view3dBtn');if(b){b.setAttribute('aria-pressed',String(on));b.querySelector('strong').textContent=on?'3D':'2D';b.querySelector('small').textContent=scene.failed?'Flache Ansicht':on?'Zur 2D-Ansicht':'Zur 3D-Ansicht';b.disabled=scene.failed;}if(on){attachGround(scene.board);resize();}else if(frame){cancelAnimationFrame(frame);frame=0;}}
function fallback(){if(!scene)return;scene.failed=true;scene.surface.dataset.webgl='fallback';syncMode();}
function schedule(){if(!scene||!enabled||scene.failed||frame||!scene.surface.clientWidth)return;frame=requestAnimationFrame(draw);}
function positions(){
 const B=root.CityBoard,p=B.piecePositions(game);
 // Follow the existing animated SVG transforms. Rendering never performs a move.
 if(document.getElementById('game')?.hasAttribute('aria-busy'))for(const [id,q] of Object.entries(p)){const n=scene.board.querySelector('[data-token="'+id+'"]');if(n){try{const m=new DOMMatrix(getComputedStyle(n).transform);if(Number.isFinite(m.e)&&Number.isFinite(m.f)){q.x=m.e;q.y=m.f;}const h=new DOMMatrix(getComputedStyle(n.querySelector('.piece-hop')).transform);q.hop=Math.max(0,-h.f);}catch{}}}
 return p;
}
function draw(){frame=0;if(!scene||!enabled||scene.failed||!game||!scene.surface.clientWidth)return;
 try{const d=makeDynamic(game,positions(),root.CityEngine.current(game)?.id);scene.gpu.upload(2,d.shadow);scene.gpu.upload(3,d.geometry);scene.gpu.render();scene.canvas.dataset.pieces=String(d.pieceCount);scene.canvas.dataset.buildings=String(d.buildingCount);scene.canvas.dataset.triangles=String(scene.staticCount+d.geometry.length/30);if(document.getElementById('game')?.hasAttribute('aria-busy'))schedule();}catch(e){console.warn('3D-Ansicht:',e.message);fallback();}
}
function updateStatic(){if(!scene||scene.failed)return;const m=makeStatic(models);scene.gpu.upload(0,m.shadow);scene.gpu.upload(1,m.geometry);scene.staticCount=m.geometry.length/30;scene.canvas.dataset.models=String(models.size);schedule();}
async function loadModels(){await Promise.allSettled(assets.map(async ([name])=>{try{const uri=new URL('./art/models/'+name+'.glb',document.baseURI);const r=await fetch(uri);if(!r.ok)throw Error('HTTP '+r.status);models.set(name,decodeGLB(await r.arrayBuffer()));}catch(e){console.warn('3D-Modell '+name+': '+e.message);}}));if(scene&&!scene.failed){if(models.size<assets.length){fallback();return;}updateStatic();scene.surface.dataset.webgl='ready';enabled=getEnabled();syncMode();}}
function mount(){
 if(attempted)return;attempted=true;const surface=document.getElementById('boardSurface'),board=document.getElementById('board'),canvas=document.getElementById('scene3d');if(!surface||!board||!canvas)return;
 enabled=getEnabled();scene={surface,board,canvas,failed:false,staticCount:0};const toggle=document.getElementById('view3dBtn');if(toggle)toggle.disabled=true;canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback();});try{scene.gpu=renderer(canvas);surface.dataset.webgl='loading';updateStatic();canvas.hidden=true;new ResizeObserver(resize).observe(surface);loadModels();}catch(e){fallback();}
 document.getElementById('view3dBtn')?.addEventListener('click',()=>{if(scene.failed||surface.dataset.webgl!=='ready')return;enabled=!enabled;try{localStorage.setItem('quartier.view.3d',enabled?'on':'off');}catch{}syncMode();});
}
function update(s){game=s;if(!s)return;mount();if(scene&&!scene.failed&&scene.surface.dataset.webgl==='ready'){attachGround(scene.board);schedule();}}
const api={project,decodeGLB,makeStatic,makeDynamic,assets,update,invalidate:schedule};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.City3D=api;
})(typeof window!=='undefined'?window:globalThis);
