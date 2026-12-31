/* Orthographic tabletop camera. The renderer and SVG picking plane share this
 * transform. All coordinates are in the original 1100-unit board space. */
(function(root){
'use strict';
const SIZE=1100,CENTER=SIZE/2,TAU=Math.PI*2;
const HOME=Object.freeze({yaw:-.105,tilt:37*Math.PI/180,zoom:1,x:CENTER,z:CENTER});
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function normalize(p={}){
 const num=(key,def)=>Number.isFinite(p[key])?p[key]:def;
 return {yaw:((num('yaw',HOME.yaw)+Math.PI)%TAU+TAU)%TAU-Math.PI,tilt:clamp(num('tilt',HOME.tilt),.12,.94),zoom:clamp(num('zoom',1),1,2.65),x:clamp(num('x',CENTER),0,SIZE),z:clamp(num('z',CENTER),0,SIZE)};
}
function matrix(p){
 p=normalize(p);const c=Math.cos(p.yaw),s=Math.sin(p.yaw),v=Math.cos(p.tilt),h=Math.sin(p.tilt),scale=.958*p.zoom/(Math.abs(c)+Math.abs(s));
 const a=scale*c,b=scale*v*s,d=scale*v*c,cc=-scale*s;
 return {a,b,c:cc,d,scale,cos:c,sin:s,vertical:v,height:h,x:p.x,z:p.z,tx:a*(CENTER-p.x)+cc*(CENTER-p.z),ty:b*(CENTER-p.x)+d*(CENTER-p.z)};
}
function project(x,y,z,pose=HOME){const m=matrix(pose);return [CENTER+m.a*(x-m.x)+m.c*(z-m.z),CENTER+m.b*(x-m.x)+m.d*(z-m.z)-m.scale*m.height*y];}
function unproject(x,z,pose=HOME){const m=matrix(pose),det=m.a*m.d-m.b*m.c,dx=x-CENTER,dz=z-CENTER;return [m.x+(m.d*dx-m.c*dz)/det,m.z+(-m.b*dx+m.a*dz)/det];}
function pan(pose,dx,dy){const p=normalize(pose),m=matrix(p),det=m.a*m.d-m.b*m.c;return normalize({...p,x:p.x-(m.d*dx-m.c*dy)/det,z:p.z-(-m.b*dx+m.a*dy)/det});}
function zoomAt(pose,newZoom,x=CENTER,y=CENTER){const p=normalize(pose),world=unproject(x,y,p),next=normalize({...p,zoom:newZoom});if(next.zoom===1)return {...next,x:CENTER,z:CENTER};const projected=project(world[0],0,world[1],next);return pan(next,x-projected[0],y-projected[1]);}
function interpolate(a,b,t){const u=clamp(t,0,1),angle=((b.yaw-a.yaw+Math.PI)%TAU+TAU)%TAU-Math.PI;return normalize({yaw:a.yaw+angle*u,tilt:a.tilt+(b.tilt-a.tilt)*u,zoom:a.zoom+(b.zoom-a.zoom)*u,x:a.x+(b.x-a.x)*u,z:a.z+(b.z-a.z)*u});}
const api={HOME,SIZE,normalize,matrix,project,unproject,pan,zoomAt,interpolate};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.CityCamera=api;
})(typeof window!=='undefined'?window:globalThis);
