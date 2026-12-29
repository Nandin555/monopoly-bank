/* Original vector artwork for QUARTIER, drawn in a unified architectural style. */
(function(root){
'use strict';
const D=root.CityData;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const tokenShapes={
 kite:'<path d="M0-16 12-4 0 11-12-4Z" fill="currentColor" stroke="#263d3d" stroke-width="1.4"/><path d="M0-16 0 11-12-4Z" fill="#fff" opacity=".35"/><path d="M0 11q7 6 1 11" fill="none" stroke="#b98d51" stroke-width="2"/><path d="M0-16 12-4 0 11" fill="none" stroke="#fff" opacity=".7"/>',
 tree:'<path d="M-3 3h6v14h-6z" fill="#775131"/><path d="M0-17 11-3H6l9 11H-15l9-11h-5Z" fill="currentColor" stroke="#235a4b" stroke-width="1.4"/><path d="M0-16-10-3h5l-8 10H0z" fill="#fff" opacity=".28"/>',
 moon:'<path d="M7-15A17 17 0 1 0 10 12 15 15 0 0 1 7-15Z" fill="currentColor" stroke="#493959" stroke-width="1.4"/><path d="M1-15A15 15 0 0 0-7 11" stroke="#fff" opacity=".6" stroke-width="2" fill="none"/>',
 boat:'<path d="M-16 9H16l-5 8h-22z" fill="#694832" stroke="#364847"/><path d="M-1-18v26h-14Z" fill="currentColor" stroke="#315c70"/><path d="M2-14 15 5H2Z" fill="#fff1ce" stroke="#76939a"/><path d="M-12 11H12" stroke="#e5ba7a" stroke-width="2"/>',
 star:'<path d="M0-18 5-6 17-5 8 4 11 16 0 10-11 16-8 4-17-5-5-6Z" fill="currentColor" stroke="#8b6430" stroke-width="1.4"/><path d="M0-18 0 2-17-5-5-6Z M0 2 11 16 0 10Z" fill="#fff" opacity=".37"/>',
 gem:'<path d="M0-18 14-7 10 10 0 18-10 10-14-7Z" fill="currentColor" stroke="#682a4b" stroke-width="1.4"/><path d="M0-18-5-6 0 18 5-6Z" fill="#fff" opacity=".5"/><path d="M-14-7 0 18-10 10Z" fill="#000" opacity=".2"/>',
 bird:'<path d="M-17-6-5-2 5-13 12-11 16-6 9-2 7 10-3 15-10 7Z" fill="currentColor" stroke="#245f66" stroke-width="1.3"/><path d="M-14-5 2 3-4 12-8 6Z" fill="#fff" opacity=".36"/><circle cx="10" cy="-8" r="1.6" fill="#16292b"/><path d="M13-8 18-6 13-4Z" fill="#d8a75c"/>',
 tower:'<path d="M-10-16h5v5h3v-5h4v5h3v-5h5v8L7-4v15h5v6h-24v-6h5V-4l-3-4Z" fill="currentColor" stroke="#793a36" stroke-width="1.5"/><path d="M-10-16h5v5h3v-5h4v5h3v-5h5v3H-10Z" fill="#fff" opacity=".4"/><path d="M-3 2h6v10h-6z" fill="#553e3c"/>'
};
function token(id,color,bg=true){return '<g color="'+esc(color)+'">'+(bg?'<ellipse cy="18" rx="16" ry="5" fill="#203c32" opacity=".27"/><ellipse cy="14" rx="15" ry="5" fill="#725b41"/><ellipse cy="12" rx="15" ry="5" fill="#e2c791" stroke="#9f8054"/>':'')+tokenShapes[id]+'</g>';}
function tokenSVG(id,color){return '<svg viewBox="-23 -24 46 48" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">'+token(id,color)+'</svg>';}
function house(hotel=false,color='#327d61'){
 const w=hotel?30:22,h=hotel?24:15;
 return '<g><ellipse cx="2" cy="8" rx="'+(w*.63)+'" ry="5" fill="#284e40" opacity=".22"/><path d="M'+(-w/2)+' -3H'+w/2+'V'+h/2+'H'+(-w/2)+'Z" fill="#f3dfbb" stroke="#968f70" stroke-width=".8"/><path d="M'+w/2+' -3l5-5v'+(h/2+3)+'l-5 5Z" fill="#b7ac90"/><path d="M'+(-w/2-3)+' -3 0 -'+(hotel?16:12)+' '+(w/2+3)+' -3Z" fill="'+color+'" stroke="#294b43" stroke-width=".8"/><path d="M0 -'+(hotel?16:12)+' '+(w/2+8)+' -8 '+(w/2+3)+' -3Z" fill="#335b4d" opacity=".73"/><path d="M-9 0h5v5h-5z M4 0h5v5H4z" fill="#89a5a3"/><path d="M-2 2h4v'+(h/2-2)+'h-4z" fill="#72563c"/>'+(hotel?'<path d="M-10 7h5v4h-5z M5 7h5v4H5z" fill="#89a5a3"/>':'')+'</g>';
}
function building(x,y,w,h,depth,wall,roof,kind=0){
 // Front, side, roof and windows, with a common upper-left light source.
 const d=depth,dy=d*.55,base=y+h,wx=w/3;
 let v='<g transform="translate('+x+' '+y+')"><path d="M6 '+(h+3)+'h'+(w+17)+'l'+d+' -'+dy+'h-'+w+'Z" fill="#314c3e" opacity=".19"/><path d="M'+w+' 0l'+d+' -'+dy+'v'+h+'l-'+d+' '+dy+'Z" fill="#71877e"/><rect width="'+w+'" height="'+h+'" rx="1.5" fill="'+wall+'" stroke="#9b9f8a" stroke-width="1"/><path d="M0 0 '+d+' -'+dy+'h'+w+'l-'+d+' '+dy+'Z" fill="'+roof+'" stroke="#9b9f8a" stroke-width="1"/>';
 if(kind===1)v+='<path d="M0 0 '+(w/2)+' -'+(dy+17)+' '+w+' 0Z" fill="#ad6c4c"/><path d="M'+w/2+' -'+(dy+17)+'l'+d+' -'+dy+' '+w/2+' '+(dy+17)+' -'+d+' '+dy+'Z" fill="#87573f"/>';
 if(kind===2)v+='<rect x="'+(w*.22)+'" y="-'+(dy+11)+'" width="'+(w*.52)+'" height="14" fill="#a5b6a7"/><path d="M'+(w*.22)+' -'+(dy+11)+'l9-5h'+(w*.52)+'l-9 5Z" fill="#eddfad"/>';
 for(let yy=12;yy<h-9;yy+=21)for(let xx=8;xx<w-9;xx+=18)v+='<rect x="'+xx+'" y="'+yy+'" width="8" height="12" rx="1.4" fill="#5f8586"/><path d="M'+(xx+1)+' '+(yy+1)+'h6v4h-6z" fill="#d6e2cb" opacity=".7"/>';
 v+='<rect x="'+(w/2-5)+'" y="'+(h-11)+'" width="10" height="11" rx="1" fill="#8c7050"/><path d="M0 '+(h-2)+'h'+w+'" stroke="#a89b78" stroke-width="3"/></g>';return v;
}
function tree(x,y,scale=1){return '<g transform="translate('+x+' '+y+') scale('+scale+')"><ellipse cx="6" cy="8" rx="14" ry="6" fill="#365d46" opacity=".2"/><path d="M-2 0h4v12h-4z" fill="#8d6b4c"/><circle cy="-5" r="13" fill="#5f9876"/><circle cx="-5" cy="-9" r="8" fill="#8eae83"/><circle cx="5" cy="-1" r="7" fill="#477d5e"/></g>';}
function icon(f,scale=1){
 const id=f.id,type=f.type;let art='';
 if(type==='start')art='<path d="M-20 15V-2L0-18 20-2V15H9V2a9 9 0 0 0-18 0v13Z" fill="#d5b377" stroke="#886d44" stroke-width="2"/><path d="M-20-2 0-18 20-2" fill="none" stroke="#fff4d5" stroke-width="3"/><path d="M-7 11H7m-5-5 5 5-5 5" stroke="#376b61" stroke-width="2" fill="none"/>';
 else if(type==='park')art='<ellipse cy="9" rx="26" ry="10" fill="#b6cf9f"/>'+tree(-12,1,.7)+tree(11,2,.8)+'<path d="M-9 10H9v4H-9z M-7 14v5 M7 14v5" fill="#b58250" stroke="#72523a" stroke-width="2"/>';
 else if(type==='visit'||type==='tax'||type==='tax2'||type==='detain')art='<path d="M-21-6 0-20 21-6Z" fill="#c5a76f" stroke="#826b46"/><rect x="-17" y="-5" width="34" height="19" fill="#e3d9b8" stroke="#8a937e"/><path d="M-12-3v14 M0-3v14 M12-3v14" stroke="#6b887b" stroke-width="4"/><path d="M-22 15H22" stroke="#8b7859" stroke-width="4"/>'+(type==='detain'?'<path d="M-6 4H8m-5-5 5 5-5 5" fill="none" stroke="#9c4b3b" stroke-width="3"/>':type.startsWith('tax')?'<circle cx="18" cy="9" r="9" fill="#e5bf6d" stroke="#9d783b"/><path d="M18 4v10m-4-5h8" stroke="#8b602f" stroke-width="1.7"/>':'');
 else if(type==='event'||type==='post')art='<rect x="-21" y="-14" width="42" height="32" rx="5" transform="rotate(-9)" fill="'+(type==='event'?'#406c83':'#798254')+'" stroke="#c9b37c" stroke-width="2"/><rect x="-18" y="-16" width="36" height="30" rx="4" fill="'+(type==='event'?'#315d73':'#747a4c')+'" stroke="#e4cb91"/>'+(type==='event'?'<path d="M0-11 4-2 13 0 4 3 0 12-4 3-13 0-4-2Z" fill="#f1d59b"/>':'<path d="M-12-7H12V8H-12Z M-12-7 0 2 12-7" fill="none" stroke="#f1d59b" stroke-width="2"/>');
 else if(type==='transit'&&id===4)art='<path d="M-24 9H24L17 18H-17Z" fill="#406c83" stroke="#304b51"/><path d="M-12 8V-7H12V8" fill="#f1e6c8" stroke="#839b91"/><path d="M-8-3h6v6h-6z M2-3h6v6H2z" fill="#76a9b2"/><path d="M-19 21q7-4 14 0t14 0t14 0" stroke="#71a6b4" fill="none" stroke-width="2"/>';
 else if(type==='transit'&&id===24)art='<path d="M-27-17 27-8" stroke="#5a7770" stroke-width="3"/><path d="M0-13v9" stroke="#5a7770" stroke-width="2"/><rect x="-15" y="-4" width="30" height="22" rx="5" fill="#be7655" stroke="#7b5d49"/><rect x="-11" y="0" width="22" height="9" rx="2" fill="#cfe3d7"/>';
 else if(type==='transit')art='<rect x="-24" y="-11" width="48" height="26" rx="7" fill="#65877b" stroke="#3f6256"/><path d="M-20-7h14v10h-14z M-2-7h12v10H-2z M14-7h7v10h-7z" fill="#dce9cf"/><circle cx="-14" cy="16" r="4" fill="#4d554c"/><circle cx="15" cy="16" r="4" fill="#4d554c"/><path d="M-26 21h52" stroke="#8d8970" stroke-width="3"/>';
 else if(type==='utility'&&id===14)art='<path d="M-21-5 14-11 23 11-16 18Z" fill="#4a748b" stroke="#365968"/><path d="M-9-7 -2 15 M3-9 10 13 M-18 3 17-3" fill="none" stroke="#c4dedc" stroke-width="1.6"/><circle cx="14" cy="-17" r="7" fill="#e5bd60"/>';
 else if(type==='utility')art='<path d="M0-20Q-7-5-14 3A15 15 0 0 0 14 3Q7-5 0-20Z" fill="#6eabbd" stroke="#366f8b" stroke-width="1.7"/><path d="M-8 5q5 8 12 4" stroke="#deeff0" stroke-width="2.8" fill="none"/>';
 else art=house(false,f.color||'#65877b');
 return '<g transform="scale('+scale+')">'+art+'</g>';
}
function city(prefix){
 let v='<defs><linearGradient id="'+prefix+'-paper" x2="1" y2="1"><stop stop-color="#f2edda"/><stop offset="1" stop-color="#c9d8c3"/></linearGradient><linearGradient id="'+prefix+'-river" x2="1" y2="1"><stop stop-color="#a1c9c9"/><stop offset="1" stop-color="#6c9faf"/></linearGradient><pattern id="'+prefix+'-grid" width="48" height="48" patternUnits="userSpaceOnUse"><path d="M0 0H48V48" fill="none" stroke="#8fa69a" stroke-opacity=".13"/></pattern></defs>';
 v+='<rect x="105" y="105" width="890" height="890" rx="22" fill="url(#'+prefix+'-paper)" stroke="#a2ae99" stroke-width="3"/><rect x="113" y="113" width="874" height="874" rx="18" fill="url(#'+prefix+'-grid)"/><path d="M134 700Q300 630 450 735T974 710" fill="none" stroke="#e9e7cf" stroke-width="80"/><path d="M134 700Q300 630 450 735T974 710" fill="none" stroke="url(#'+prefix+'-river)" stroke-width="64"/><path d="M134 700Q300 630 450 735T974 710" fill="none" stroke="#e8f0da" stroke-opacity=".7" stroke-width="2.5" stroke-dasharray="12 9"/>';
 v+='<path d="M152 452H947M152 326H947M217 245V493M867 245V493" stroke="#e7dfc9" stroke-width="22" fill="none"/><path d="M152 452H947M152 326H947" stroke="#9aa69a" stroke-width="1.2" stroke-dasharray="8 10" fill="none"/>';
 // Six illustrated districts, a river promenade and park. Keep central dice plaza clear.
 const bs=[[164,303,50,100,16,'#dcc8a7','#e5d8b7',1],[227,273,62,129,19,'#c8d2ba','#e3deb8',2],[302,311,55,91,14,'#e5d4b5','#eae3c3',1],[371,249,67,151,21,'#c2d0c2','#e0d7b2',2],[453,285,51,118,17,'#d6c2a8','#e8d2ab',1],[520,235,68,166,23,'#b3c9c1','#d9e1cc',2],[603,275,66,125,18,'#e6d6b8','#f0e2c2',1],[682,305,48,95,14,'#c7ceb9','#e6d8ac',1],[747,253,65,148,20,'#b7c7bd','#dee1ca',2],[827,289,72,112,18,'#dcc8a7','#f1dcbb',1],[156,785,55,90,13,'#d6c4a7','#e2d5b7',1],[222,800,56,75,14,'#c6d1b6','#e5d8ba',2],[800,785,64,89,16,'#e2d1b2','#e8ddbd',1],[873,812,61,63,12,'#c4cfba','#e0d8b4',1]];
 for(const b of bs)v+=building(...b);
 // Bridge, waterfront gardens and plazas.
 v+='<g transform="translate(680 711) rotate(-8)"><path d="M-45-39H45V30H-45Z" fill="#d7c398" stroke="#9c9274" stroke-width="2"/><path d="M-45-24H45M-45 15H45" stroke="#9f8560" stroke-width="5"/><path d="M-40 -5H40" stroke="#f1e8cf" stroke-width="2" stroke-dasharray="7 6"/></g><ellipse cx="550" cy="557" rx="170" ry="90" fill="#ede8d5" stroke="#aebdaf" stroke-width="2"/><ellipse cx="550" cy="557" rx="148" ry="70" fill="none" stroke="#bcb6a0" stroke-width="1.5" stroke-dasharray="8 7"/>';
 for(const [x,y,s] of [[155,450,1.1],[201,470,.88],[266,456,1],[337,473,.85],[753,457,1],[790,476,.8],[855,451,1],[918,459,.9],[170,641,1],[231,617,.8],[276,641,1.2],[819,636,1],[883,616,1.1],[929,658,1],[312,853,1.1],[364,883,.8],[718,880,1.1],[769,850,.8]])v+=tree(x,y,s);
 v+='<text x="550" y="174" text-anchor="middle" fill="#29483f" font-size="51" font-weight="900" letter-spacing="10">QUARTIER.</text><text x="550" y="202" text-anchor="middle" fill="#587263" font-size="13" font-weight="800" letter-spacing="4">DIE STADT GEHÖRT EUCH</text>';
 for(const [x,t,label,c] of [[237,'event','STADTLEBEN','#315d73'],[743,'post','STADTPOST','#747a4c']]){
 v+='<g data-deck-art="'+t+'" transform="translate('+x+' 550) rotate('+(t==='event'?-8:8)+' 60 40)"><rect x="4" y="8" width="116" height="78" rx="9" fill="#53675b" opacity=".38"/><rect x="2" y="3" width="116" height="78" rx="9" fill="#c9bc94"/><rect width="116" height="78" rx="9" fill="'+c+'" stroke="#e4ca8e" stroke-width="2"/><rect x="6" y="6" width="104" height="66" rx="6" fill="none" stroke="#dfc58e" stroke-opacity=".6"/><g transform="translate(58 30) scale(.72)">'+icon({type:t})+'</g><text x="58" y="64" fill="#f5e9c9" font-size="10" font-weight="900" text-anchor="middle" letter-spacing="1">'+label+'</text></g>';
 }
 v+='<path d="M388 835h324" stroke="#b2b7a0" stroke-width="1.5"/><text x="550" y="866" text-anchor="middle" fill="#547467" font-size="17" font-weight="800" letter-spacing="3">STADT · BAU · HANDEL</text>';
 return v;
}
function propertyArt(f){return '<svg viewBox="0 0 320 114" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><rect width="320" height="114" rx="12" fill="#dce2cf"/><path d="M0 96Q150 72 320 92v22H0Z" fill="#aac09f"/>'+(f.type==='street'?building(102,30,72,63,22,'#e8d5b1','#e8ddbc',1)+building(179,43,36,50,12,'#c4ccb4','#e4d6b0',2)+tree(65,79,1.1)+tree(245,79,.9):'<g transform="translate(160 55) scale(2.1)">'+icon(f)+'</g>')+'</svg>';}
root.CityArt={esc,token,tokenSVG,house,building,tree,icon,city,propertyArt};
})(window);
