const {test}=require('node:test'),assert=require('node:assert/strict');
const D=require('../city/data.js'),M=require('../city/ui/token-models.js'),R=require('../city/ui/token-renderer.js'),C=require('../city/ui/camera.js');
function metrics(out){
 let minX=out.width,maxX=0,minY=out.height,maxY=0,opaque=0,colors=new Set();
 for(let y=0;y<out.height;y++)for(let x=0;x<out.width;x++){const i=(y*out.width+x)*4;if(out.pixels[i+3]<250)continue;minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y);opaque++;colors.add(out.pixels.slice(i,i+3).join(','));}
 return {minX,maxX,minY,maxY,opaque,colors:colors.size};
}
for(const token of D.tokens)test('original 3D miniature '+token.id+' has depth, normals, shading and a distinct reverse',()=>{
 const mesh=M.make(token.id,token.color);
 assert.ok(mesh.length>=1000&&mesh.length<16000); // All fourteen use real triangle meshes.
 const coords=mesh.flatMap(t=>t.p);
 assert.ok(coords.every(p=>p.every(Number.isFinite)));
 for(let j=0;j<3;j++){const xs=coords.map(p=>p[j]);assert.ok(Math.max(...xs)-Math.min(...xs)>.5);}
 for(const triangle of mesh){assert.ok(triangle.material.color.match(/^#[0-9a-f]{6}$/i));for(const n of triangle.n)assert.ok(Math.abs(Math.hypot(...n)-1)<.12);}
 const a=R.renderPixels(token.id,token.color,{yaw:.46,elevation:.59,size:110}),b=R.renderPixels(token.id,token.color,{yaw:2.06,elevation:.59,size:110});
 for(const out of [a,b]){const m=metrics(out);assert.ok(m.opaque>1000&&m.colors>100,JSON.stringify(m));assert.ok(m.minX>0&&m.minY>0&&m.maxX<109&&m.maxY<109,JSON.stringify(m));}
 assert.notDeepEqual(a.pixels,b.pixels,'angles must reveal different geometry, rather than rotate a flat icon');
});
test('piece inverse camera compensates rotation and tilt while retaining zoom',()=>{
 for(const yaw of [-3,-1,0,1,3])for(const tilt of [.12,.49,.94]){
  const p={...C.HOME,yaw,tilt,zoom:1.7},m=C.matrix(p),[a,b,c,d]=R.counterTransform(p).match(/-?\d+(?:\.\d+)?/g).map(Number);
  assert.ok(Math.abs(m.a*a+m.c*b-m.scale)<1e-5&&Math.abs(m.b*a+m.d*b)<1e-5);
  assert.ok(Math.abs(m.a*c+m.c*d)<1e-5&&Math.abs(m.b*c+m.d*d-m.scale)<1e-5);
 }
});
test('all thirteen additional views rotate or shade from their actual meshes',()=>{
 const id='fox',color=D.tokens.find(t=>t.id===id).color;
 const first=R.renderPixels(id,color,{yaw:0,elevation:.62,size:100}).pixels;
 for(let i=1;i<14;i++){const out=R.renderPixels(id,color,{yaw:i*Math.PI/7,elevation:.62,size:100});assert.notDeepEqual(first,out.pixels);assert.ok(metrics(out).opaque>800);}
});
