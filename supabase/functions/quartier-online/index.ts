import './data.js';
import './engine.js';
import './rules.js';
const R=(globalThis as any).QuartierOnlineRules;
const E=(globalThis as any).CityEngine;
const base=Deno.env.get('SUPABASE_URL')!;
const key=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const cors={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'content-type, apikey, authorization','Access-Control-Allow-Methods':'POST, OPTIONS','Cache-Control':'no-store'};
const respond=(body:any,status=200)=>Response.json(body,{status,headers:cors});
const hash=async(s:string)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),b=>b.toString(16).padStart(2,'0')).join('');
const assert=(ok:any,msg:string)=>{if(!ok)throw Error(msg)};
async function db(path:string,method='GET',body?:any,prefer='return=representation'){
 const res=await fetch(base+'/rest/v1/'+path,{method,headers:{apikey:key,Authorization:'Bearer '+key,'Content-Type':'application/json',Prefer:prefer},body:body===undefined?undefined:JSON.stringify(body)});
 if(!res.ok){if(res.status===409)return null;console.error('Database status',res.status);throw Error('Datenbank momentan nicht erreichbar.');}
 const raw=await res.text();return raw?JSON.parse(raw):null;
}
const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const makeCode=()=>Array.from({length:6},()=>alphabet[E.randomInt(alphabet.length)]).join('');
async function lookup(code:string){const rows=await db('quartier_rooms?code=eq.'+code+'&expires_at=gt.'+encodeURIComponent(new Date().toISOString())+'&select=document,revision');assert(rows?.length,'Lobby nicht gefunden oder abgelaufen.');return rows[0];}
async function show(r:any,h:string){
 const now=Date.now();const m=r.members.find((x:any)=>x.hash===h);assert(m,'Sitzung nicht gefunden.');
 // Heartbeats are independent of game revisions and cannot overwrite game state.
 const presence=await db('quartier_presence?code=eq.'+r.code+'&select=session_hash,seen_at');
 const recent=presence?.find((x:any)=>x.session_hash===h);
 if(!recent||now-Date.parse(recent.seen_at)>10000){
   await db('quartier_presence?on_conflict=code,session_hash','POST',{code:r.code,session_hash:h,seen_at:new Date(now).toISOString()},'resolution=merge-duplicates,return=minimal');
 }
 const clean=JSON.parse(JSON.stringify(r));clean.members.forEach((x:any)=>{const seen=presence?.find((p:any)=>p.session_hash===x.hash);if(seen)x.lastSeen=Math.max(x.lastSeen,Date.parse(seen.seen_at));if(x.hash===h)x.lastSeen=now;});
 return R.snapshot(clean,h,now);
}
Deno.serve(async req=>{
 if(req.method==='OPTIONS')return new Response(null,{headers:cors});
 if(req.method!=='POST')return respond({error:'Nur POST.'},405);
 try{
  const raw=await req.text();assert(raw.length<=16000,'Anfrage zu gross.');const p=JSON.parse(raw);
  assert(p&&typeof p==='object'&&typeof p.session==='string'&&/^[a-f0-9]{64}$/.test(p.session),'Sitzung ungültig.');
  const h=await hash(p.session),now=Date.now(),ip=(req.headers.get('x-forwarded-for')||'unknown').split(',')[0].trim();
  const bucket=await hash(ip+'|'+Math.floor(now/60000)+'|'+(['CREATE','JOIN'].includes(p.op)?'join':'action'));
  const allowed=await db('rpc/quartier_rate_limit','POST',{p_bucket:bucket,p_max:['CREATE','JOIN'].includes(p.op)?30:350});assert(allowed,'Zu viele Anfragen. Bitte kurz warten.');
  if(p.op==='CREATE'){
   for(let i=0;i<6;i++){const code=makeCode(),r=R.create(p,h,code,now);const rows=await db('quartier_rooms','POST',{code,document:r,revision:0});if(rows?.length)return respond(await show(r,h));}
   throw Error('Lobbycode konnte nicht reserviert werden.');
  }
  assert(typeof p.code==='string'&&/^[A-HJ-NP-Z2-9]{6}$/.test(p.code),'Lobbycode ungültig.');
  const row=await lookup(p.code),r=row.document,member=r.members.find((x:any)=>x.hash===h);
  assert(r.settings?.economy!=='zurich-v4'||p.protocol===4,'Diese Partie verwendet neue Preise. Bitte aktualisiere QUARTIER.');
  if(p.op==='SNAPSHOT')return respond(await show(r,h));
  if(p.op==='JOIN'&&member)return respond(await show(r,h));
  assert(p.op==='JOIN'||p.op==='ACTION','Unbekannte Anfrage.');
  if(p.op==='ACTION'){
   assert(member,'Sitzung nicht gefunden.');
   assert(typeof p.actionId==='string'&&/^[a-f0-9-]{36}$/.test(p.actionId),'Aktions-ID ungültig.');
   const digest=await hash(JSON.stringify(p.action));
   const receipt=r.receipts.find((x:any)=>x.id===p.actionId);
   if(receipt){assert(receipt.hash===h&&receipt.digest===digest,'Aktions-ID bereits verwendet.');return respond(await show(r,h));}
   if(p.revision!==row.revision)return respond({error:'Spielstand aktualisiert. Bitte erneut versuchen.',snapshot:await show(r,h)},409);
  }
  const next=p.op==='JOIN'?R.join(JSON.parse(JSON.stringify(r)),p,h,now):R.apply(r,member.id,p.action,now,p.actionId);
  next.revision=row.revision+1;
  if(p.op==='ACTION'){next.receipts.push({id:p.actionId,hash:h,digest:await hash(JSON.stringify(p.action))});}
  // One conditional UPDATE commits the whole room and all related assets at once.
  const saved=await db('quartier_rooms?code=eq.'+p.code+'&revision=eq.'+row.revision,'PATCH',{document:next,revision:next.revision,updated_at:new Date(now).toISOString(),expires_at:new Date(now+30*86400000).toISOString()});
  if(!saved?.length)return respond({error:'Gleichzeitige Änderung. Bitte erneut versuchen.'},409);
  if(!next.members.some((x:any)=>x.hash===h))return respond({left:true});
  return respond(await show(next,h));
 }catch(err){return respond({error:err instanceof Error?err.message:'Anfrage fehlgeschlagen.'},400);}
});

