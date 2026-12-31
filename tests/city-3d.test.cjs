const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const C=require('../city/ui/camera.js'),G=require('../city/ui/scene3d.js'),D=require('../city/data.js'),E=require('../city/engine.js');
global.CityData=D;global.CityBoard={coord:i=>i<11?{x:10-i,y:10}:i<21?{x:0,y:20-i}:i<31?{x:i-20,y:0}:{x:10,y:i-30}};
test('camera projection agrees with SVG affine transform and invertible picking at every angle',()=>{
 assert.deepEqual(G.project(550,0,550),[550,550]);assert.ok(G.project(550,100,550)[1]<550);
 const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+' != '+b);
 for(let i=0;i<32;i++){
  const pose={yaw:i*Math.PI/16,tilt:.2+i%4*.19,zoom:1+i%3*.5,x:220+i*16,z:850-i*12},m=C.matrix(pose);
  for(const [x,z] of [[0,0],[550,550],[1100,1100],[1050,50],[50,1050]]){
   const p=C.project(x,0,z,pose);
   close(p[0],550+m.a*(x-550)+m.c*(z-550)+m.tx);close(p[1],550+m.b*(x-550)+m.d*(z-550)+m.ty);
   const inverse=C.unproject(...p,pose);close(inverse[0],x);close(inverse[1],z);
  }
 }
});
test('full-board home view fits all four corners at every rotation and tilt',()=>{
 for(let yaw=-Math.PI;yaw<Math.PI;yaw+=.12)for(const tilt of [.12,.55,.94]){
  const pose={...C.HOME,yaw,tilt};
  for(const [x,z] of [[0,0],[0,1100],[1100,0],[1100,1100]])assert.ok(C.project(x,0,z,pose).every(v=>v>=0&&v<=1100));
 }
});
test('zoom anchors at a point, panning is reversible, and rotation takes the short arc',()=>{
 const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-7);
 const pose={...C.HOME,zoom:1.3},pos=[400,530],world=C.unproject(...pos,pose),next=C.zoomAt(pose,1.9,...pos),screen=C.project(world[0],0,world[1],next);
 close(screen[0],pos[0]);close(screen[1],pos[1]);const back=C.pan(C.pan(pose,25,-19),-25,19);close(back.x,pose.x);close(back.z,pose.z);
 const mid=C.interpolate({...pose,yaw:3.1},{...pose,yaw:-3.1},.5);assert.ok(Math.abs(mid.yaw)>3.13);
 assert.equal(C.normalize({zoom:100,tilt:50,x:-30}).zoom,2.65);
});
test('all twelve Zürich GLBs decode to finite, distinct triangle meshes',()=>{
 const models=new Map();for(const [id] of G.assets){const b=fs.readFileSync(path.resolve(__dirname,'../city/art/models',id+'.glb')),m=G.decodeGLB(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength));assert.ok(m.vertices.length>300);assert.equal(m.vertices.length%30,0);assert.ok(m.vertices.every(Number.isFinite));assert.ok(m.lo.every((v,i)=>v<m.hi[i]));models.set(id,m);}
 assert.equal(models.size,12);const geom=G.makeStatic(models);assert.ok(geom.geometry.length/30>20000);assert.ok(geom.geometry.every(Number.isFinite));assert.ok(geom.shadow.length>0);
 assert.throws(()=>G.decodeGLB(new ArrayBuffer(32)),/GLB/);
});
test('dynamic geometry represents exact owned buildings and visible players without changing the ledger',()=>{
 let s=E.newGame([{name:'A',token:'fox'},{name:'B',token:'boat'}],{economy:'zurich-v4'});s.properties[1].owner='p1';s.properties[2].owner='p1';s.properties[1].buildings=2;s.properties[2].buildings=5;
 const before=JSON.stringify(s),positions={p1:{x:1035,y:1060,scale:.7},p2:{x:1065,y:1060,scale:.7}};
 const g=G.makeDynamic(s,positions,'p1');assert.equal(g.pieceCount,2);assert.equal(g.buildingCount,3);assert.ok(g.geometry.length>0);assert.ok(g.geometry.every(Number.isFinite));assert.equal(JSON.stringify(s),before);
 s.players[1].out=true;assert.equal(G.makeDynamic(s,positions,'p1').pieceCount,1);
});
test('all available token shapes produce finite 3D meshes',()=>{
 for(const t of D.tokens){const s={players:[{id:'p1',token:t.id,out:false}],properties:{}};let g=G.makeDynamic(s,{p1:{x:100,y:100,scale:1}},'p1');assert.equal(g.pieceCount,1);assert.ok(g.geometry.length>500);assert.ok(g.geometry.every(Number.isFinite),t.id);}
});

test('growing buildings keep authoritative count and interpolate height only',()=>{
 const s=E.newGame([{name:'A',token:'fox'},{name:'B',token:'boat'}],{economy:'zurich-v4'});s.properties[1].owner='p1';s.properties[1].buildings=2;
 const p={p1:{x:1035,y:1060,scale:.7},p2:{x:1065,y:1060,scale:.7}},before=JSON.stringify(s),normal=G.makeDynamic(s,p,'p1'),growth=G.makeDynamic(s,p,'p1',{1:{old:1,scale:.4}});
 assert.equal(normal.geometry.length,growth.geometry.length);assert.equal(growth.buildingCount,2);assert.notDeepEqual([...normal.geometry],[...growth.geometry]);assert.equal(before,JSON.stringify(s));
});
