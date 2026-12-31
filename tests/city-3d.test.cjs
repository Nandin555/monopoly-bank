const {test}=require('node:test'),assert=require('node:assert/strict');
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
test('only the board side faces are projected, exactly aligned with the printed surface',()=>{
 for(let yaw=-Math.PI;yaw<Math.PI;yaw+=.2){
  const pose={...C.HOME,yaw},faces=G.frameFaces(pose);
  assert.ok(faces.length===3||faces.length===6);
  for(const f of faces){
   assert.equal(f.points.length,4);assert.ok(f.points.flat().every(Number.isFinite));
   assert.equal(f.points[0][0],f.points[3][0]);assert.equal(f.points[1][0],f.points[2][0]);
   assert.ok(f.points[3][1]>f.points[0][1]);assert.ok(f.points[2][1]>f.points[1][1]);
  }
  // The first layer starts on the exact, unextruded SVG plane.
  const corners=[[0,0],[1100,0],[1100,1100],[0,1100]].map(([x,z])=>C.project(x,0,z,pose));
  for(let i=0;i<faces.length;i+=3)for(const v of faces[i].points.slice(0,2))assert.ok(corners.some(q=>q.every((n,j)=>Math.abs(n-v[j])<1e-7)));
 }
});
test('board rim and all visible corners fit the viewport in overview',()=>{
 for(let yaw=-Math.PI;yaw<Math.PI;yaw+=.08)for(const tilt of [.12,.25,.49,.65,.94]){
  const faces=G.frameFaces({...C.HOME,yaw,tilt});
  assert.ok(faces.every(f=>f.points.every(a=>a.every(v=>v>=0&&v<=1100))),yaw+' / '+tilt);
 }
});
test('board is depth-projected but other game elements produce no 3D geometry',()=>{
 const state=E.newGame([{name:'A',token:'fox'},{name:'B',token:'boat'}],{economy:'zurich-v4'}),before=JSON.stringify(state);
 const markup=G.frameMarkup(C.HOME);
 assert.match(markup,/<polygon points=/);assert.equal((markup.match(/<polygon/g)||[]).length,G.frameFaces(C.HOME).length);
 assert.equal(G.makeDynamic,undefined);assert.equal(G.preview,undefined);assert.equal(G.decodeGLB,undefined);
 assert.equal(JSON.stringify(state),before);
});
test('the visible face switches around as the board is rotated',()=>{
 const a=G.frameFaces({...C.HOME,yaw:0}),b=G.frameFaces({...C.HOME,yaw:Math.PI/2});
 assert.equal(a.length,3);assert.equal(b.length,3);
 assert.deepEqual(a[0].points.map(p=>p.map(n=>Math.round(n))).sort(),b[0].points.map(p=>p.map(n=>Math.round(n))).sort());
});
