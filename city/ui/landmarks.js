/* Original, independently drawn miniature architectural models. Shared by board and cards.
   Isometric surfaces, not photographs or downloaded commercial models. See art/REFERENCES.md. */
(function(root){
'use strict';
const poly=(p,fill,extra='')=>'<polygon points="'+p+'" fill="'+fill+'" '+extra+'/>';
const rect=(x,y,w,h,fill,rx=0)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+rx+'" fill="'+fill+'"/>';
const line=(d,color,w=1)=>'<path d="'+d+'" fill="none" stroke="'+color+'" stroke-width="'+w+'" stroke-linecap="round"/>';
const circle=(x,y,r,fill)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'"/>';
const g=(x,y,k,s)=>'<g transform="translate('+x+' '+y+') scale('+k+')">'+s+'</g>';
const stone='#e5d7bd',shade='#b5a78e',roof='#79584c',glass='#28616b',green='#487a70',blue='#2378b8',red='#b94742';
function box(x,y,w,h,d,wall=stone,side=shade,top='#faf0d9'){
 return poly(`${x},${y} ${x+d},${y-d*.55} ${x+w+d},${y-d*.55} ${x+w},${y}`,top)+poly(`${x+w},${y} ${x+w+d},${y-d*.55} ${x+w+d},${y+h-d*.55} ${x+w},${y+h}`,side)+rect(x,y,w,h,wall);
}
function windows(x,y,w,h,cols,rows,c=glass,arch=false){
 let v='';const dx=w/cols,dy=h/rows;
 for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){const a=x+i*dx+dx*.29,b=y+j*dy+dy*.22;v+=rect(a,b,dx*.42,dy*.55,'#f9eacb',arch?dx*.2:0)+rect(a+.65,b+.65,dx*.42-1.3,dy*.55-1.3,c,arch?dx*.18:0);if(dx>10)v+=line('M'+(a+dx*.21)+' '+(b+1)+'v'+(dy*.55-2),'#a1b9b3',.55);}
 return v;
}
function pitched(x,y,w,d,h,color=roof){return poly(`${x},${y} ${x+w/2},${y-h} ${x+w},${y}`,color)+poly(`${x+w/2},${y-h} ${x+w/2+d},${y-h-d*.55} ${x+w+d},${y-d*.55} ${x+w},${y}`,'#503f3d')+line(`M${x+w/2} ${y-h}l${d} ${-d*.55}`,'#b78970');}
function facade(x,y,w,h,d,cols,rows,wall=stone,top=roof){return box(x,y,w,h,d,wall)+windows(x,y,w,h,cols,rows)+pitched(x,y,w,d,Math.min(w*.17,13),top);}
function clock(x,y,r){return circle(x,y,r+1.2,'#786b54')+circle(x,y,r,'#f5e8b7')+line('M'+x+' '+(y-r*.65)+'v'+(r*.65)+'l'+(r*.5)+' '+(r*.24),'#3c4440',1)+[0,1,2,3].map(i=>circle(x+Math.sin(i*Math.PI/2)*r*.73,y+Math.cos(i*Math.PI/2)*r*.73,.65,'#4b4a40')).join('');}
function tower(x,y,w,h,d,cap,withClock=false){
 let v=box(x,y,w,h,d,stone,'#a99b88','#eee0c5')+windows(x,y+5,w,h-7,1,3,'#52696a',true);
 if(withClock)v+=clock(x+w*.5,y+9,w*.31);
 if(cap==='dome'){v+=rect(x-1,y-3,w+2,4,'#b6aa91')+poly(`${x},${y-3} ${x+2},${y-12} ${x+w*.5},${y-18} ${x+w-2},${y-12} ${x+w},${y-3}`,'#777a72')+line(`M${x+w*.5} ${y-18}v-4`,'#665e4d');}
 if(cap==='spire')v+=poly(`${x-2},${y} ${x+w*.51},${y-30} ${x+w+2},${y}`,'#4e8a7e')+poly(`${x+w*.51},${y-30} ${x+w+d},${y-d*.55} ${x+w+2},${y}`,'#2e645d')+line(`M${x+w*.51} ${y-30}v-5`,'#ad8b45');
 if(cap==='hip')v+=poly(`${x-2},${y} ${x+w*.3},${y-13} ${x+w*.8},${y-13} ${x+w+2},${y}`,'#487a70')+poly(`${x+w*.8},${y-13} ${x+w+d},${y-d*.55} ${x+w+2},${y}`,'#315e56');
 return v;
}
function church(type){let v=facade(35,51,61,27,18,5,1,stone,'#805148')+facade(71,58,25,20,12,2,1);
 if(type==='gross')return v+tower(25,23,17,57,7,'dome')+tower(48,19,17,61,7,'dome')+rect(39,61,10,19,'#72634e',3)+line('M25 47h17 M48 43h17','#f6e9ce',2);
 if(type==='frau')return v+tower(25,30,20,50,8,'spire',true);
 return v+tower(25,27,29,53,9,'hip')+rect(25,33,29,22,'#ddcfac')+clock(39.5,44,10.8)+line('M25 56h29','#ae9b7c',1.2);
}
function prime(){
 // Continuous faceted glass envelope: no detached towers. Narrow footprint, stepped profile.
 let v=poly('42,80 73,72 101,80 71,88','#acb2a4')+poly('56,8 79,3 96,8 72,13','#89b9b5');
 const left='56,8 72,13 72,81 55,76 48,53 48,24',right='72,13 96,8 96,36 100,38 100,75 72,81';
 v+=poly(left,'#317e7a')+poly(right,'#24645f')+poly('48,24 56,8 55,76 48,53','#174c51');
 for(let i=0;i<32;i++){const y=15+i*2.03;const lx=y<24?55:y<53?48:49+(y-53)*.25;v+=line('M'+lx+' '+(y-3)+'L72 '+y+'L'+(y<37?96:100)+' '+(y-5),'#b2d7ce',.40);}
 for(let i=1;i<6;i++){const x=72+i*4;v+=line('M'+x+' '+(13-i*.83)+'V'+(80-i*.88),'#a7d5cb',.45);}
 for(let i=1;i<4;i++){const x=56+i*4;v+=line('M'+x+' '+(8+i*1.25)+'V'+(77+i),'#b3d9cf',.45);}
 v+=poly('79,19 85,18 85,73 79,75','#9ce2d4','opacity=".24"')+poly('58,30 64,32 64,76 58,73','#c0eeee','opacity=".22"')+line('M72 13V81','#d1e7dd',.65);
 v+=box(19,70,27,11,8,'#aebeb5','#6b817d','#d8d5bd')+box(103,67,16,11,7,'#9daaa3','#6b817d','#c0c9b8')+line('M13 86l35-8m55 3 22-4','#747d73',.7);
 return '<g transform="translate(12 0) scale(.85 1)">'+v+'</g>';
}
function central(){
 // Central Plaza corner frontage beside the Limmat and Bahnhofbrücke.
 let v=poly('4,68 112,68 140,90 12,91','#71a8b7')+line('M6 79h34 m35 5h54 M68 74h36','#d5e6dc',1);
 v+=poly('5,58 122,53 137,67 15,77','#c6bca5')+poly('11,65 133,59 137,67 15,77','#b0aaa0')+line('M14 69l119-10 M15 73l118-10','#676e68',1.3);
 v+=box(22,25,63,34,12,'#e6ddc6','#c1b59d','#f1e7d4')+poly('22,25 32,13 76,13 85,25','#6e6157')+poly('85,25 97,18 85,7 76,13','#514c46');
 v+=windows(22,26,63,31,7,4,'#3f676b')+windows(85,24,11,31,2,3,'#63817d')+line('M22 35h63 M22 50h63','#a99e89',1);
 for(let x=29;x<78;x+=14)v+=poly(x+',21 '+(x+3)+',17 '+(x+8)+',17 '+(x+11)+',21','#c7c1b2')+rect(x+3,19,5,5,'#49666a');
 v+=box(92,30,22,28,10,'#a9b7b4','#788b89','#d2d8d1')+windows(93,31,20,26,3,4,'#526a6b');
 v+=g(9,30,.79,tram2000())+line('M15 74 130 64','#456d66',1.5)+line('M17 76 132 66','#f1e8d1',.85);
 return v;
}
function tram2000(){
 // Two articulated high-floor cars with distinctive squared cab and route box.
 let v=poly('6,70 117,60 138,72 22,83','#bfbab0')+line('M12 74 135 65 M18 80 139 70','#646c66',1.5);
 const body='#f3f2e8',band='#007bbb';
 v+=poly('8,36 20,28 66,28 63,36', '#e2e4dd')+rect(8,36,55,29,body,1)+poly('66,28 72,31 72,58 63,65','#919fa2');
 v+=rect(8,53,55,12,band)+rect(8,35,55,2,band)+rect(11,39,12,12,'#264b58',1)+rect(27,38,13,14,'#264b58',1)+rect(44,38,15,24,'#d9e2df',1)+rect(46,40,5,14,'#355568')+rect(53,40,5,14,'#355568');
 v+=rect(63,37,7,26,'#717c80')+line('M65 39v22 M68 39v22','#b0b8b7',.6);
 v+=poly('70,36 82,27 121,27 115,36','#e4e5de')+rect(70,36,45,29,body,1)+rect(70,53,45,12,band)+rect(70,35,45,2,band);
 v+=rect(73,39,14,12,'#284957',1)+rect(90,38,11,24,'#d9e2df',1)+rect(92,40,3,13,'#385867')+rect(96,40,3,13,'#385867')+rect(104,39,8,13,'#284957',1);
 v+=poly('115,36 121,27 135,33 135,61 115,65','#e7e8df')+poly('115,53 135,49 135,61 115,65',band)+poly('118,38 132,34 132,49 118,52','#173c4c')+poly('119,29 131,30 131,34 118,35','#303f41');
 v+=line('M125 37l1 12','#b1d0d1',.6)+circle(122,57,2,'#f4df9b')+circle(132,54,1.7,'#f4df9b')+rect(118,63,11,3,'#44534f');
 for(const x of [18,52,80,107])v+=circle(x,65,3.7,'#333f42')+circle(x,65,1.6,'#919c99');
 v+=line('M43 29 53 18 61 28 51 12 42 21 53 28 M43 12h14','#4d5b5e',1.35)+line('M2 11h138','#85948b',.65);
 return v;
}
function grand(type){
 const y=45;let v=box(16,y,100,34,13,stone,'#b0a696','#d0c6b0')+windows(17,y+4,98,24,10,2,'#566e70',true)+box(42,37,48,42,12,'#eee2c8','#b9aa91','#bfae95');
 if(type==='eth'){v+=rect(48,32,36,6,'#b6a995')+rect(53,20,26,14,'#d7cdb6')+'<path d="M53 20Q53 3 66 3Q79 3 79 20Z" fill="#6e8a80"/>'+line('M66 3v17 M57 9q4 6 4 11 M75 9q-4 6-4 11','#a8b5a5',1.1);}
 else if(type==='opera'){v+=poly('40,37 66,19 92,37','#ddcfb6')+circle(66,31,4,'#b6a88b')+rect(31,42,70,3,'#dacbab');}
 else if(type==='hb'){v+=poly('40,38 66,24 92,38','#d4c2a6')+clock(66,42,7);}
 else v+=tower(51,25,27,54,8,'hip',true);
 v+=Array.from({length:5},(_,i)=>rect(45+i*10,48,3,27,'#fff2d5')+rect(44+i*10,74,5,3,'#b4a48a')).join('');
 v+=rect(59,60,14,18,'#586663',4)+rect(36,79,61,3,'#aaa591')+rect(31,82,70,3,'#d2c4aa');
 return v;
}
function museum(){return facade(20,49,92,31,14,7,2,stone,'#76554b')+tower(21,29,19,50,7,'hip')+tower(56,16,24,63,9,'hip')+tower(94,34,16,46,8,'spire')+facade(40,51,24,28,10,2,1);}
function transit(type){
 if(type==='tram')return tram2000();
 let v='';if(type==='poly'){v+=poly('7,85 109,25 123,30 21,91','#9d9680')+line('M13 85 116 27M21 88 123 29','#4b5352',1.5)+g(24,16,.84,box(14,22,71,33,12,red,'#852c2b','#cf574e')+rect(18,25,62,17,'#f1ddd1',2)+windows(19,25,61,17,4,1,'#365864')+rect(13,43,74,4,'#f7d3bc')+circle(28,56,4,'#4d5653')+circle(68,56,4,'#4d5653'));}
 else if(type==='rigi'){v+=poly('7,85 110,44 133,48 27,91','#9eaa9e')+line('M11 85 117 44 M24 88 130 47','#4d5b55',1.8)+poly('26,67 91,67 91,52 26,77','#1b679b')+box(26,30,68,36,13,'#f2f4e8','#a7bacc','#dce9e8')+rect(26,55,68,11,blue)+rect(30,34,60,18,'#254b63',3)+line('M49 34v18 M69 34v18','#cadbd9',2)+rect(51,23,35,4,'#547f89',2)+circle(39,73,3.5,'#404c50')+circle(82,58,3.5,'#404c50');}
 else {const bus=type==='bus',w=bus?48:28,n=bus?2:3,y=38;v+=poly('4,75 126,75 141,83 8,88','#9eaaa6')+(bus?line('M5 84h125','#e9e5d1',2):line('M5 78h130 M5 83h130','#64736e',1.7));for(let i=0;i<n;i++){const x=9+i*(w+3);v+=box(x,y,w,30,11,'#f5f3e9','#8da6b6','#e1e5dc')+rect(x,y+19,w,11,blue)+rect(x+2,y+3,w-4,14,'#284b5f',2)+line('M'+(x+w*.5)+' '+(y+4)+'v13','#abc2c6',1.4)+rect(x+w*.67,y+4,3,22,'#b3cbd0')+circle(x+8,y+30,4,'#374247')+circle(x+w-7,y+30,4,'#374247');if(i<n-1)v+=rect(x+w,y+4,3,26,'#6e7e85');}if(!bus)v+=line('M44 30 56 15 68 30 M56 15h15','#555f60',1.4)+line('M1 14h135','#9baba3',.7);}
 return v;
}
const tree=(x,y)=>rect(x-1,y,2,8,'#786e4e')+circle(x,y-1,6,'#60865d')+circle(x-2,y-3,4,'#94ab75');
function water(kind){let v=poly('3,53 116,45 140,74 24,88','#75aeb9')+line('M12 66h33 m31-5h23 M43 77h56','#c7e3df',1.4);
 if(kind==='insel')return v+poly('22,55 86,43 105,64 46,78','#83a879')+tree(38,58)+tree(56,52)+tree(78,61)+tree(89,58);
 if(kind==='bad')return v+rect(20,51,72,7,'#bfa278')+rect(20,58,7,22,'#bfa278')+rect(85,58,7,22,'#bfa278')+box(20,40,30,14,7,'#eee8d8','#b2ab92','#9b7162')+line('M29 69h50','#e7e9d4');
 return v+poly('24,58 110,49 126,54 32,64','#d3c4a6')+tree(26,52)+tree(106,47)+poly('57,70 89,70 83,76 62,76','#f6ead0')+rect(64,62,18,8,'#f3f3e4')+line('M73 62V53','#4d6a6a',1.4);
}
function district(id){switch(id){
 case 1:return facade(14,40,44,38,12,4,3,'#bfc6ba','#918571')+facade(65,30,46,48,12,3,3,'#d5cbb6','#856c58')+tree(9,76);
 case 2:return box(14,27,20,53,8,'#a9b5b2')+box(99,20,18,59,8,'#b5c0bc')+poly('0,44 127,38 139,43 12,49','#7d8582')+rect(7,48,128,7,'#677977')+line('M10 42h116','#e4d8b7',1.2)+line('M30 52v31 M95 52v31','#75847e',5);
 case 5:return water('insel');case 6:return water('lake')+g(16,0,.70,facade(10,32,48,32,9,3,2,'#e0d6bf','#a66a53'));
 case 8:return water('bad');case 11:return central();
 case 13:return box(15,27,106,52,13,'#c4c3b6','#888e88','#e4e2d8')+rect(20,31,96,19,'#dad9cc')+windows(20,51,96,27,7,1,'#31515b')+rect(30,29,2,48,'#aaa897')+rect(103,29,2,48,'#aaa897');
 case 15:return grand('uni');
 case 17:return poly('10,69 105,55 130,69 24,85','#b5bf91')+rect(10,69,110,8,'#c4b18f')+tree(27,59)+tree(45,55)+tree(83,54)+tree(104,62)+line('M33 70h18 m42-4h10','#7c633f',3);
 case 18:return facade(12,37,41,37,12,3,2)+facade(85,32,29,42,9,2,2)+g(16,22,.77,transit('tram'));
 case 26:return grand('opera');case 28:return facade(14,34,44,42,13,4,3,'#ddd0b7','#867267')+facade(77,39,43,38,11,4,3,'#e3d9c4','#927b6e')+poly('33,79 103,70 121,79 49,88','#d0c9b5')+g(43,47,.45,transit('tram'));
 case 29:return water('lake');
 case 33:return water('lake')+rect(15,52,65,5,'#d9ccb1')+tree(16,44)+tree(31,46)+tree(47,41);
 case 38:return facade(11,29,48,49,11,4,3,'#e8d8bc','#827065')+facade(70,23,48,55,11,4,3,'#d0ccb9','#858178')+rect(15,65,40,12,'#3c585b')+rect(74,65,40,12,'#3c585b')+line('M66 82 66 47','#bfc4b6',1.2);
 case 14:return box(14,46,105,34,13,'#a6b4ad','#788b85','#dde5d6')+poly('23,39 55,22 89,39 58,55','#325b70')+line('M39 31 74 48 M55 22 58 55 M40 48 73 31','#90c8cc',1);
 case 34:return box(27,40,79,42,11,'#d5e1dc','#829e9e','#edf1e7')+rect(32,48,68,22,'#8abec5')+line('M33 56h65 M33 62h65','#e4f3eb',1.5)+circle(112,59,14,'#86b9c1')+circle(112,59,10,'#c4e5e4');
 default:return '';
}}
const models={4:()=>transit('tram'),12:()=>transit('poly'),19:()=>grand('eth'),21:()=>church('gross'),22:()=>church('frau'),24:()=>transit('rigi'),25:()=>church('peter'),31:museum,35:()=>grand('hb'),36:()=>transit('bus'),39:prime};
function model(id){return '<ellipse cx="72" cy="84" rx="59" ry="9" fill="#3c5148" opacity=".20"/>'+(models[id]?models[id]():district(id));}
const available=id=>[1,2,4,5,6,8,11,12,13,14,15,17,18,19,21,22,24,25,26,28,29,31,33,34,35,36,38,39].includes(id);
const meshNames={4:'tram',12:'polybahn',19:'eth-zuerich',21:'grossmuenster',22:'fraumuenster',24:'rigiblick',25:'st-peter',26:'opernhaus',31:'landesmuseum',35:'hauptbahnhof',36:'stadtbus',39:'prime-tower'};
function modelLink(id){return meshNames[id]?'./art/models/'+meshNames[id]+'.glb':null;}
function card(f){return '<svg viewBox="0 0 320 170" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="'+root.CityArt.esc(f.name)+' – eigenständige Architekturillustration"><rect width="320" height="170" fill="#e6e8df"/><path d="M0 108L90 80 158 109 243 70 320 96v74H0Z" fill="#c8d4c9"/><path d="M0 140L320 113v57H0Z" fill="#d7d1ba"/><path d="M0 150L320 123" stroke="#f7f3e5" stroke-width="1"/>'+g(49,8,1.57,model(f.id))+'</svg>';}
root.CityLandmarks={model,available,card,modelLink};
})(window);

