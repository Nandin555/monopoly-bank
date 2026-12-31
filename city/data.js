/* Original fictional city, original economy and events. Not an official edition. */
(function(root){
'use strict';
const districts=[
 {id:'copper',name:'Kupferviertel',color:'#89512e',build:60},
 {id:'harbor',name:'Hafenquartier',color:'#70c6df',build:70},
 {id:'rose',name:'Rosengarten',color:'#c84f8b',build:95},
 {id:'amber',name:'Bernsteinmarkt',color:'#e69639',build:115},
 {id:'red',name:'Feuerbogen',color:'#d64c54',build:145},
 {id:'sun',name:'Sonnenhöhe',color:'#e9c84b',build:165},
 {id:'green',name:'Waldterrassen',color:'#369167',build:195},
 {id:'blue',name:'Nordstern',color:'#385b9d',build:220}
];
const s=(name,group,price)=>({name,type:'street',group,price});
const t=(name)=>({name,type:'transit',price:190});
const u=(name)=>({name,type:'utility',price:145});
const c=(name,type)=>({name,type});
const raw=[
 c('Zürich entdecken','start'),s('Altstetten','copper',80),s('Hardbrücke','copper',90),c('Stadtpost','post'),t('Tram Zürich'),
 s('Werdinsel','harbor',110),s('Wollishofen','harbor',120),c('Stadtsteuer','tax'),s('Seebad Enge','harbor',135),c('Stadtleben','event'),
 c('Freies Parken','park'),s('Central','rose',145),t('Polybahn'),s('Kunsthaus Zürich','rose',160),u('Elektrizitätswerk'),s('Universität Zürich','rose',175),c('Stadtleben','event'),s('Lindenhof','amber',185),s('Bellevue','amber',195),s('ETH Zürich','amber',215),
 c('Kontrollstation','visit'),s('Grossmünster','red',225),s('Fraumünster','red',240),c('Stadtpost','post'),t('Seilbahn Rigiblick'),s('St. Peter','red',255),s('Opernhaus','sun',270),c('Quartierabgabe','tax2'),s('Paradeplatz','sun',280),s('Zürichsee','sun',295),
 c('Zur Kontrolle','detain'),s('Landesmuseum','green',310),c('Stadtleben','event'),s('Bürkliplatz','green',325),u('Seewasserwerk'),s('Zürich HB','green',340),t('Stadtbus Zürich'),c('Stadtpost','post'),s('Bahnhofstrasse','blue',370),s('Prime Tower','blue',410)
];
const makeBoard=entries=>entries.map((f,id)=>{
 const g=districts.find(d=>d.id===f.group);
 const base=Math.max(3,Math.round((f.price||0)*.065));
 return Object.freeze({...f,id,color:g?.color||null,build:g?.build||0,mortgage:f.price?Math.floor(f.price*.48):0,rents:g?[1,4,10,19,30,44].map(n=>base*n):null});
});
// Existing saves retain the exact original economy. New games can opt into Zürich 4.
const board=makeBoard(raw);
const tiers=[[60,60],[100,100,120],[140,140,160],[180,180,200],[220,220,240],[260,260,280],[300,300,320],[350,400]];
const groupCounts={};
const zurichBoard=makeBoard(raw.map(f=>{
 if(f.type==='street'){const i=districts.findIndex(d=>d.id===f.group),j=groupCounts[f.group]||0;groupCounts[f.group]=j+1;return {...f,price:tiers[i][j]};}
 return f.type==='transit'?{...f,price:200}:f.type==='utility'?{...f,price:150}:f;
}));
const boardFor=s=>s?.settings?.economy==='zurich-v4'?zurichBoard:board;
const event=[
 ['festival','Stadtfestival','Dein Stand ist ein Erfolg. Die Stadt zahlt dir 95.','credit',95],
 ['bridge','Brückensanierung','Dein Beitrag zur neuen Brücke beträgt 85.','pay',85],
 ['harbor','Hafenfest','Reise zum Werdinsel und folge der dortigen Feldaktion.','move',5],
 ['express','Expressverbindung','Nimm die nächste Verkehrslinie. Falls sie fremd ist, gilt die doppelte Gebühr.','nextTransit',0],
 ['energy','Energiewende','Besuche das nächste Versorgungswerk. Fremde Betreiber berechnen 12 × Augensumme.','nextUtility',0],
 ['back','Umleitung','Die Baustelle schickt dich zwei Felder zurück.','back',2],
 ['audit','Dokumentenprüfung','Gehe direkt zur Kontrollstation.','detain',0],
 ['permit','Sonderausweis','Diese Karte erlaubt dir, die Kontrollstation einmal kostenlos zu verlassen.','permit',0],
 ['launch','Neuer Auftrag','Die Stadt zahlt dir 125 für ein Forschungsprojekt.','credit',125],
 ['sky','Aussichtsplattform','Reise zur Zürichsee.','move',29],
 ['grant','Architekturpreis','Du erhältst 65.','credit',65],
 ['maintenance','Dacharbeiten','Zahle 18 je Haus und 70 je Hotel.','repair',18,70],
 ['meet','Quartiertreffen','Zahle jedem anderen aktiven Spieler 25 für die gemeinsame Veranstaltung.','payEach',25],
 ['tour','Stadtrundfahrt','Reise zum Zürich entdecken und erhalte das Rundengehalt.','move',0],
 ['rain','Regentag','Zahle 35 für die Reparatur deiner Markise.','pay',35],
 ['lecture','Vortragsabend','Die Stadt bezahlt dir 45.','credit',45]
];
const post=[
 ['garden','Gartenwettbewerb','Du erhältst 55 für das schönste Quartier.','credit',55],
 ['library','Stadtbibliothek','Unterstütze die Bibliothek mit 30.','pay',30],
 ['refund','Rückerstattung','Du bekommst 90 zurück.','credit',90],
 ['pass','Besucherausweis','Eine kostenlose Freigabe an der Kontrollstation. Behalte die Karte.','permit',0],
 ['papers','Kontrolle','Deine Unterlagen fehlen. Gehe zur Kontrollstation.','detain',0],
 ['market','Nachbarschaftsmarkt','Alle anderen aktiven Spieler zahlen dir je 15.','collectEach',15],
 ['roof','Quartierpflege','Zahle 12 je Haus und 48 je Hotel.','repair',12,48],
 ['work','Werkstatt','Du erhältst 75 für deinen Auftrag.','credit',75],
 ['dog','Tiergarten','Du spendest 20 für den Tiergarten.','pay',20],
 ['concert','Sommerkonzert','Die Stadt zahlt dir 110 für die Organisation.','credit',110],
 ['nature','Parkpflege','Dein Beitrag beträgt 50.','pay',50],
 ['fountain','Brunnenfest','Besuche den Grossmünster.','move',21],
 ['turn','Rundgang','Reise zum Zürich entdecken und erhalte dein Rundengehalt.','move',0],
 ['taxcredit','Energiesparprämie','Du erhältst 40.','credit',40],
 ['postage','Versandkosten','Zahle 25 für deine Pakete.','pay',25],
 ['workshop','Nachbarschaftswerkstatt','Du erhältst 35 von der Stadt.','credit',35]
];
const decks={event:event.map(([id,title,text,kind,value,extra])=>({id:'e-'+id,title,text,kind,value,extra})),post:post.map(([id,title,text,kind,value,extra])=>({id:'p-'+id,title,text,kind,value,extra}))};
const tokens=[
 {id:'kite',name:'Drachen',icon:'◆',color:'#f5a652'},
 {id:'tree',name:'Baum',icon:'♣',color:'#42b68b'},
 {id:'moon',name:'Mond',icon:'☾',color:'#a78bfa'},
 {id:'boat',name:'Segelboot',icon:'▲',color:'#429ce8'},
 {id:'star',name:'Stern',icon:'★',color:'#e9ba38'},
 {id:'gem',name:'Kristall',icon:'⬟',color:'#e66b91'},
 {id:'bird',name:'Vogel',icon:'✦',color:'#83cfd2'},
 {id:'tower',name:'Turm',icon:'▣',color:'#f07569'},
 {id:'fox',name:'Fuchs',icon:'',color:'#ef8746'},
 {id:'eagle',name:'Adler',icon:'',color:'#cfb488'},
 {id:'lion',name:'Löwe',icon:'',color:'#e5bc55'},
 {id:'shark',name:'Hai',icon:'',color:'#4e9dd2'},
 {id:'dragon',name:'Drache',icon:'',color:'#6eb996'},
 {id:'penguin',name:'Pinguin',icon:'',color:'#a7b5d9'}
];
const data={board,zurichBoard,boardFor,districts,decks,tokens,inspection:20};
if(typeof module!=='undefined'&&module.exports)module.exports=data;else root.CityData=data;
})(typeof globalThis!=='undefined'?globalThis:this);

