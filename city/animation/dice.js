/* Six immutable faces per cube; target orientation is determined only by the engine result. */
(function(root){
'use strict';
const pips={1:[4],2:[0,8],3:[0,4,8],4:[0,2,6,8],5:[0,2,4,6,8],6:[0,2,3,5,6,8]};
// CSS front +Z, right +X, top -Y; opposite faces sum to seven.
const faces={1:'front',6:'back',2:'right',5:'left',3:'top',4:'bottom'};
const rotations={1:[0,0],6:[0,180],2:[0,-90],5:[0,90],3:[-90,0],4:[90,0]};
function orientation(n){if(!rotations[n])throw Error('Ungültiges Würfelergebnis');return rotations[n].slice();}
function faceHTML(n){return '<div class="cube-face '+faces[n]+'" data-face="'+n+'" aria-hidden="true">'+Array.from({length:9},(_,i)=>'<i class="dice-pip '+(pips[n].includes(i)?'filled':'')+'"></i>').join('')+'</div>';}
function mount(pair){if(pair.querySelector('.cube'))return;pair.innerHTML=[0,1].map(i=>'<div class="die-wrap" data-die="'+i+'"><div class="die-shadow"></div><div class="die-flight"><div class="cube">'+[1,2,3,4,5,6].map(faceHTML).join('')+'</div></div></div>').join('');}
function settle(pair,values){mount(pair);for(let i=0;i<2;i++){const wrap=pair.querySelector('[data-die="'+i+'"]'),cube=wrap.querySelector('.cube'),[x,y]=orientation(values[i]);cube.style.transform='rotateX('+x+'deg) rotateY('+y+'deg)';wrap.dataset.value=values[i];wrap.setAttribute('aria-label','Würfel '+values[i]);}}
async function roll(pair,values,controller){
 mount(pair);if(!controller.enabled){settle(pair,values);return;}
 const jobs=[];
 for(let i=0;i<2;i++){
  const wrap=pair.querySelector('[data-die="'+i+'"]'),cube=wrap.querySelector('.cube'),flight=wrap.querySelector('.die-flight'),shadow=wrap.querySelector('.die-shadow'),[x,y]=orientation(values[i]),sign=i===0?-1:1,old=Number(wrap.dataset.value)||1,[ox,oy]=orientation(old);
  wrap.removeAttribute('aria-label');delete wrap.dataset.value;
  const ending='rotateX('+x+'deg) rotateY('+y+'deg)';
  const rotate=(a,b)=>'rotateX('+a+'deg) rotateY('+b+'deg)';
  jobs.push(controller.animate(cube,[{transform:rotate(ox,oy),offset:0},{transform:rotate(sign*220,190),offset:.25},{transform:rotate(sign*480,-250),offset:.53},{transform:rotate(x+sign*720,y-360),offset:.87},{transform:rotate(x+sign*720,y-360),offset:1}],1100,{easing:'linear'}));
  jobs.push(controller.animate(flight,[{transform:'translate3d(0,0,0)',offset:0},{transform:'translate3d('+sign*25+'px,-33px,0) rotateZ('+sign*12+'deg)',offset:.24},{transform:'translate3d('+sign*17+'px,-20px,0) rotateZ('+sign*5+'deg)',offset:.54},{transform:'translate3d(0,0,0)',offset:.77},{transform:'translate3d(0,-7px,0)',offset:.88},{transform:'translate3d(0,0,0)',offset:1}],1100));
  jobs.push(controller.animate(shadow,[{transform:'scale(1)',opacity:.3},{transform:'scale(.65)',opacity:.12,offset:.32},{transform:'scale(.8)',opacity:.2,offset:.65},{transform:'scale(1)',opacity:.3}],1100));
 }
 await Promise.all(jobs);settle(pair,values);
}
const api={pips,faces,orientation,mount,settle,roll};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.CityDice=api;
})(typeof window!=='undefined'?window:globalThis);
