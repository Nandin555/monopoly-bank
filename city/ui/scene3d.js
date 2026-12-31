/* QUARTIER: the physical tabletop has depth; only the pieces additionally
 * use the original miniature meshes via CityTokens. Buildings, cards and
 * Zürich art are still printed on the accessible 2D SVG. No WebGL required. */
(function(root){
'use strict';
const Cam=root.CityCamera||(typeof require==='function'?require('./camera.js'):null), W=1100;
const project=Cam.project;
const edges=[
 {a:[0,0],b:[1100,0],normal:[0,-1]},
 {a:[1100,0],b:[1100,1100],normal:[1,0]},
 {a:[1100,1100],b:[0,1100],normal:[0,1]},
 {a:[0,1100],b:[0,0],normal:[-1,0]}
];
const layers=[{top:0,bottom:-6,light:'#d7b781',dark:'#b28e5d'},{top:-6,bottom:-33,light:'#b28c60',dark:'#876541'},{top:-33,bottom:-42,light:'#78573c',dark:'#60432f'}];
// Project the visible rectangular side faces of the layered wooden board. The
// plane at y=0 is rendered by the existing SVG, using the exact same camera.
function frameFaces(pose=Cam.HOME){
 const p=Cam.normalize(pose),m=Cam.matrix(p),faces=[];
 for(const edge of edges){
  const facing=edge.normal[0]*m.sin+edge.normal[1]*m.cos;
  if(facing<=1e-7)continue;
  for(const l of layers){
   const xy=(v,y)=>project(v[0],y,v[1],p);
   faces.push({points:[xy(edge.a,l.top),xy(edge.b,l.top),xy(edge.b,l.bottom),xy(edge.a,l.bottom)],color:facing>.48?l.light:l.dark});
  }
 }
 return faces;
}
function frameMarkup(pose){
 return frameFaces(pose).map(f=>'<polygon points="'+f.points.map(a=>a.map(n=>n.toFixed(3)).join(',')).join(' ')+'" fill="'+f.color+'"/>').join('');
}
let scene=null,game=null,frame=0,enabled=true,pose={...Cam.HOME},tween=null,followRestore=null;
let prefs={ambience:'day',cinematic:false};
const pointers=new Map();let gesture=null,ignoreClick=false;
const motionReduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches||document.documentElement.dataset.motion==='off';
function getEnabled(){try{return localStorage.getItem('quartier.view.3d')!=='off';}catch{return true;}}
function isOn(){return !!scene&&enabled;}
function setPrefs(next){
 prefs={...prefs,...next};if(!['day','evening'].includes(prefs.ambience))prefs.ambience='day';document.documentElement.dataset.ambience=prefs.ambience;
 if(scene&&!prefs.cinematic)endFollow();
}
function applyCamera(){
 if(!scene||!isOn()||!scene.surface.clientWidth)return;
 const m=Cam.matrix(pose),unit=scene.surface.clientWidth/W;
 scene.board.style.transform='matrix('+[m.a,m.b,m.c,m.d,m.tx*unit,m.ty*unit].join(',')+')';
 scene.frame.innerHTML=frameMarkup(pose);
 root.CityTokens?.paintBoard(scene.board,pose);
 root.CityCardDecks?.paint(scene.board,pose);
 scene.surface.classList.toggle('camera-reversed',Math.cos(pose.yaw)<0);
 scene.surface.dataset.cameraYaw=pose.yaw.toFixed(4);scene.surface.dataset.cameraZoom=pose.zoom.toFixed(3);scene.surface.dataset.cameraTilt=pose.tilt.toFixed(3);
 const dice=scene.surface.querySelector('#diceStage'),p=project(550,0,548,pose);
 if(dice){dice.style.left=(p[0]/11-17)+'%';dice.style.top=(p[1]/11-9)+'%';dice.classList.toggle('dice-outside',p[0]<145||p[0]>955||p[1]<130||p[1]>970);}
}
function draw(now=performance.now()){
 frame=0;if(!isOn()||!scene.surface.clientWidth)return;
 if(tween){const t=Math.min(1,(now-tween.start)/tween.duration);pose=Cam.interpolate(tween.from,tween.target,1-Math.pow(1-t,3));if(t===1)tween=null;}
 applyCamera();if(tween)schedule();
}
function schedule(){if(!isOn()||frame||!scene.surface.clientWidth||document.hidden)return;frame=requestAnimationFrame(draw);}
function setCamera(next,duration=240){
 if(!isOn())return false;
 const target=Cam.normalize(next);
 if(motionReduced()||!duration){pose=target;tween=null;applyCamera();}else{tween={from:{...pose},target,start:performance.now(),duration};schedule();}
 return true;
}
function reset(){followRestore=null;return setCamera({...Cam.HOME});}
function zoomBy(delta){if(!isOn())return false;followRestore=null;return setCamera(Cam.zoomAt(pose,pose.zoom+delta));}
function focusCurrent(){if(!isOn()||!game)return false;const p=root.CityEngine.current(game),f=root.CityBoard.coord(p.pos);followRestore=null;return setCamera({...pose,zoom:2.35,x:(f.x+.5)*100,z:(f.y+.5)*100},300);}
function followField(id){
 if(!isOn()||!prefs.cinematic||motionReduced()||!Number.isInteger(id))return;
 const f=root.CityBoard.coord(id);if(!followRestore)followRestore={...pose};
 setCamera({...pose,zoom:Math.max(1.20,Math.min(pose.zoom,1.35)),x:550+((f.x+.5)*100-550)*.28,z:550+((f.y+.5)*100-550)*.28},280);
}
function endFollow(){if(followRestore){const previous=followRestore;followRestore=null;setCamera(previous,300);}}
function syncMode(){
 if(!scene)return;const on=isOn();scene.surface.classList.toggle('is-3d',on);scene.frame.hidden=!on;scene.frame.toggleAttribute('hidden',!on);
 scene.surface.dataset.boardView=on?'3d':'2d';
 const b=document.getElementById('view3dBtn'),controls=document.getElementById('cameraTools');
 if(b){b.setAttribute('aria-pressed',String(on));b.querySelector('strong').textContent=on?'3D':'2D';b.querySelector('small').textContent=on?'Brett flach':'Brett räumlich';b.disabled=false;}
 if(controls)controls.hidden=!on;
 if(on){const vp=document.getElementById('boardViewport');scene.surface.style.width='100%';if(vp){vp.scrollLeft=0;vp.scrollTop=0;}applyCamera();schedule();}
 else {tween=null;followRestore=null;scene.board.style.removeProperty('transform');root.CityTokens?.paintBoard(scene.board,null);root.CityCardDecks?.paint(scene.board,null);scene.surface.classList.remove('camera-reversed');const dice=scene.surface.querySelector('#diceStage');if(dice){dice.style.removeProperty('left');dice.style.removeProperty('top');dice.classList.remove('dice-outside');}if(frame){cancelAnimationFrame(frame);frame=0;}}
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
 if(scene)return;const surface=document.getElementById('boardSurface'),board=document.getElementById('board'),frame=document.getElementById('scene3d');if(!surface||!board||!frame)return;
 enabled=getEnabled();scene={surface,board,frame};
 if(typeof ResizeObserver==='function')new ResizeObserver(()=>{if(isOn())applyCamera();}).observe(surface);
 else window.addEventListener('resize',applyCamera);
 document.getElementById('view3dBtn')?.addEventListener('click',()=>{enabled=!enabled;try{localStorage.setItem('quartier.view.3d',enabled?'on':'off');}catch{}pose={...Cam.HOME};syncMode();});
 document.getElementById('cameraLeft')?.addEventListener('click',()=>{followRestore=null;setCamera({...pose,yaw:pose.yaw-Math.PI/8});});
 document.getElementById('cameraRight')?.addEventListener('click',()=>{followRestore=null;setCamera({...pose,yaw:pose.yaw+Math.PI/8});});
 document.getElementById('cameraTilt')?.addEventListener('click',()=>{followRestore=null;setCamera({...pose,tilt:pose.tilt>.5?.25:.65});});
 document.getElementById('cameraFocus')?.addEventListener('click',focusCurrent);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden){if(tween){pose=tween.target;tween=null;}applyCamera();}});
 bindGesture(surface);syncMode();
}
function update(s){
 const prior=game;game=s;if(!s)return;mount();
 if(prior?.id!==s.id){pose={...Cam.HOME};tween=null;followRestore=null;}
 if(isOn())applyCamera();else {root.CityTokens?.paintBoard(scene.board,null);root.CityCardDecks?.paint(scene.board,null);}
}
function invalidate(){if(scene&&!isOn()){root.CityTokens?.paintBoard(scene.board,null);root.CityCardDecks?.paint(scene.board,null);}}
const api={project,frameFaces,frameMarkup,update,invalidate,setPrefs,reset,zoomBy,focusCurrent,followField,endFollow,isOn};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.City3D=api;
})(typeof window!=='undefined'?window:globalThis);
