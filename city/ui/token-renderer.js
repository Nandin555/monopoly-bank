/* Light-weight orthographic 3D figure renderer, with a real depth buffer,
 * vertex normals, directional studio lighting and view-dependent specular.
 * Each miniature is rendered from its mesh into a small, memory-cached image.
 * No WebGL or continuous rendering loop; camera movement changes the mesh view.
 * The image is anchored to the accessible SVG piece and its movement animation.
 */
(function(root){
'use strict';
const M=root.CityTokenModels||(typeof require==='function'?require('./token-models.js'):null);
const {dot,unit}=M,PI=Math.PI,TAU=2*PI,meshCache=new Map(),imageCache=new Map();
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const quantize=(v,step)=>Math.round(v/step)*step;
const hex=c=>c.match(/[0-9a-f]{2}/gi).map(v=>parseInt(v,16));
const BASE=.77; // Fraction of image at which the sculpted plinth meets the board.
const mesh=(id,color)=>{const k=id+color;if(!meshCache.has(k))meshCache.set(k,M.make(id,color));return meshCache.get(k);};
function renderPixels(id,color,{yaw=.46,elevation=.59,size=176}={}){
 const triangles=mesh(id,color),pixels=new Uint8ClampedArray(size*size*4),depth=new Float32Array(size*size).fill(-Infinity);
 const c=Math.cos(yaw),s=Math.sin(yaw),v=Math.sin(elevation),h=Math.cos(elevation),scale=size*.326;
 // Camera looks down from +Z, with a fixed studio light from above-left.
 const view=[s*h,v,c*h],side=[c,0,-s],up=[-s*v,h,-c*v];
 const key=unit([-side[0]*.48+up[0]*.83+view[0]*.65,-side[1]*.48+up[1]*.83+view[1]*.65,-side[2]*.48+up[2]*.83+view[2]*.65]);
 const fill=unit([side[0]*.76+up[0]*.24+view[0]*.53,side[1]*.76+up[1]*.24+view[1]*.53,side[2]*.76+up[2]*.24+view[2]*.53]);
 const half=unit(M.add(key,view));
 const colors=new Map();
 function vertex(p,n,material){
  // Shared sphere vertices are distinct objects on adjacent faces, so avoid
  // colour-cache keys for every coordinate; the material RGB is cached.
  let rgb=colors.get(material);if(!rgb){rgb=hex(material.color);colors.set(material,rgb);}
  // The sheet-like sails/fin faces use both sides; closed volumes use their
  // outward normals. Shading the visible side avoids a black reverse.
  if(dot(n,view)<-.18)n=M.mul(n,-1);
  const diffuse=.34+.64*Math.max(0,dot(n,key))+.15*Math.max(0,dot(n,fill));
  const reflection=Math.pow(Math.max(0,dot(n,half)),18)*material.shine*92;
  const ao=.86+.14*clamp((p[1]-.19)/.55,0,1);
  return [size*.5+dot(p,side)*scale,size*BASE-dot(p,up)*scale,dot(p,view),...rgb.map(x=>clamp(x*diffuse*ao+reflection,0,255))];
 }
 for(const t of triangles){
  const a=vertex(t.p[0],t.n[0],t.material),b=vertex(t.p[1],t.n[1],t.material),d=vertex(t.p[2],t.n[2],t.material);
  const bx=b[0]-a[0],by=b[1]-a[1],cx=d[0]-a[0],cy=d[1]-a[1],den=bx*cy-by*cx;
  if(Math.abs(den)<1e-7)continue;
  const minX=Math.max(0,Math.floor(Math.min(a[0],b[0],d[0]))),maxX=Math.min(size-1,Math.ceil(Math.max(a[0],b[0],d[0]))),minY=Math.max(0,Math.floor(Math.min(a[1],b[1],d[1]))),maxY=Math.min(size-1,Math.ceil(Math.max(a[1],b[1],d[1])));
  // Real per-pixel occlusion instead of drawing-order approximations. Smooth
  // colour across each triangle produces the sculpted enamel surface.
  for(let y=minY;y<=maxY;y++)for(let x=minX;x<=maxX;x++){
   const px=x+.5-a[0],py=y+.5-a[1],u=(px*cy-py*cx)/den,w=(bx*py-by*px)/den,one=1-u-w;if(u<0||w<0||one<0)continue;
   const z=one*a[2]+u*b[2]+w*d[2],i=y*size+x;if(z<=depth[i])continue;depth[i]=z;
   const j=i*4;for(let k=0;k<3;k++)pixels[j+k]=one*a[3+k]+u*b[3+k]+w*d[3+k];pixels[j+3]=255;
  }
 }
 // Thin dark silhouette under the supersampled edge gives excellent contrast
 // against the light printed board. It does not alter depth or mesh geometry.
 for(let y=1;y<size-1;y++)for(let x=1;x<size-1;x++){
  const i=y*size+x;if(depth[i]===-Infinity&&(depth[i-1]!==-Infinity||depth[i+1]!==-Infinity||depth[i-size]!==-Infinity||depth[i+size]!==-Infinity)){pixels.set([22,38,39,140],i*4);}
 }
 return {pixels,width:size,height:size,triangleCount:triangles.length};
}
function angle(pose){
 if(!pose)return {yaw:.46,elevation:.59};
 return {yaw:quantize(pose.yaw+.46,TAU/24),elevation:quantize(clamp(.88-.48*pose.tilt,.42,.82),.13)};
}
function url(id,color,pose){
 if(typeof document==='undefined')return '';
 const a=angle(pose),size=pose?152:192,key=[id,color,a.yaw.toFixed(3),a.elevation.toFixed(3),size].join('/');
 if(imageCache.has(key)){const value=imageCache.get(key);imageCache.delete(key);imageCache.set(key,value);return value;}
 try{
  const out=renderPixels(id,color,{...a,size}),canvas=document.createElement('canvas');canvas.width=size;canvas.height=size;
  const ctx=canvas.getContext('2d');if(!ctx)return '';
  const image=ctx.createImageData(size,size);image.data.set(out.pixels);ctx.putImageData(image,0,0);
  const uri=canvas.toDataURL('image/png');imageCache.set(key,uri);if(imageCache.size>110)imageCache.delete(imageCache.keys().next().value);
  return uri;
 }catch{return ''; }
}
function picture(id,color){const src=url(id,color);return src?'<image class="token-model-portrait" x="-23" y="-24" width="46" height="48" href="'+src+'"/>':'';}
// Inverse of the camera's rotation and foreshortening (not zoom). The base
// is still at the exact board coordinate and moves with the SVG piece, while
// the model is projected by its own 3D camera instead of squashing the image.
function counterTransform(pose){
 if(!pose)return 'matrix(1 0 0 1 0 0)';
 const c=Math.cos(pose.yaw),s=Math.sin(pose.yaw),v=Math.cos(pose.tilt);
 return 'matrix('+[c,-s,s/v,c/v,0,0].map(x=>Number(x.toFixed(6))).join(' ')+')';
}
const pending=new Map();let queued=0;
function flush(){
 queued=0;
 for(const [piece,job] of pending){
  pending.delete(piece);if(!piece.isConnected)continue;
  const {image,fallback,key,pose}=job,src=url(piece.dataset.modelId,piece.dataset.modelColor,pose);
  if(src){image.setAttribute('href',src);image.removeAttribute('display');fallback?.setAttribute('display','none');image.dataset.view=key;piece.dataset.model='3d';}
  else if(!piece.dataset.model){image.setAttribute('display','none');fallback?.removeAttribute('display');}
  break;
 }
 if(pending.size)queued=requestAnimationFrame(flush);
}
function paintBoard(board,pose){
 if(!board)return;
 const a=angle(pose),key=[a.yaw.toFixed(3),a.elevation.toFixed(3),pose?'3d':'2d'].join('/'),matrix=counterTransform(pose);
 for(const piece of board.querySelectorAll('.token-piece')){
  const wrapper=piece.querySelector('.piece-silhouette'),image=piece.querySelector('.piece-model'),fallback=piece.querySelector('.piece-flat');
  if(!wrapper||!image)continue;
  wrapper.setAttribute('transform',matrix);
  if(image.dataset.view===key){pending.delete(piece);continue;}
  // Start with the already cached portrait, even before the first board-angle
  // render. The final camera view is progressively processed, one piece/frame.
  if(!piece.dataset.model){
   const src=url(piece.dataset.modelId,piece.dataset.modelColor);
   if(src){image.setAttribute('href',src);image.removeAttribute('display');fallback?.setAttribute('display','none');piece.dataset.model='3d';}
  }
  pending.set(piece,{image,fallback,key,pose:pose?{...pose}:null});
 }
 if(pending.size&&!queued)queued=requestAnimationFrame(flush);
}
const api={renderPixels,angle,counterTransform,picture,paintBoard};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.CityTokens=api;
})(typeof window!=='undefined'?window:globalThis);
