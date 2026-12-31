const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const G=require('../city/ui/scene3d.js'),D=require('../city/data.js'),E=require('../city/engine.js');
global.CityData=D;global.CityBoard={coord:i=>i<11?{x:10-i,y:10}:i<21?{x:0,y:20-i}:i<31?{x:i-20,y:0}:{x:10,y:i-30}};
test('3D plane projection is the same geometry used by the clickable SVG',()=>{
 assert.deepEqual(G.project(550,0,550),[550,550]);assert.deepEqual(G.project(0,0,0),[33,121]);
 assert.deepEqual(G.project(1100,0,1100),[1067,979]);assert.ok(G.project(550,100,550)[1]<550);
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
