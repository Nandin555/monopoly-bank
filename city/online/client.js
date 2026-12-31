(function(root){
'use strict';
const URL='https://hkmhrxxrozqqmhjxsuaa.supabase.co/functions/v1/quartier-online';
const KEY='quartier.online.session.v1';
function secret(){return Array.from(crypto.getRandomValues(new Uint8Array(32)),x=>x.toString(16).padStart(2,'0')).join('');}
class Client{
 constructor(update,status){
  this.update=update;this.status=status;this.saved=null;try{this.saved=JSON.parse(localStorage.getItem(KEY));}catch{}
  this.session=this.saved?.session||secret();this.code=this.saved?.code||'';this.snapshot=null;this.timer=null;this.running=false;this.pending=false;this.epoch=0;this.polling=false;this.failures=0;this.connected=false;
  const wake=()=>{if(this.running&&!document.hidden&&!this.pending){clearTimeout(this.timer);this.poll(this.epoch);}};
  window.addEventListener('online',wake);window.addEventListener('pageshow',wake);document.addEventListener('visibilitychange',wake);
  window.addEventListener('offline',()=>{if(this.running)this.notify(false,'Verbindung unterbrochen. Deine Partie bleibt gespeichert.');});
 }
 notify(ok,message){this.connected=ok;this.status(ok,message);}
 persist(){try{localStorage.setItem(KEY,JSON.stringify({session:this.session,code:this.code}));}catch{}}
 async request(op,body={},epoch=this.epoch){
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),12000);
  try{
   const response=await fetch(URL,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op,protocol:4,session:this.session,code:this.code,...body}),signal:controller.signal});
   const data=await response.json();
   if(epoch!==this.epoch)throw Error('Anfrage nicht mehr aktuell.');
   if(!response.ok){if(data.snapshot)this.receive(data.snapshot);const err=Error(data.error||'Server nicht erreichbar.');err.server=true;throw err;}
   return data;
  }finally{clearTimeout(timer);}
 }
 receive(s){if(!s?.code)return;if(this.snapshot&&s.code===this.snapshot.code&&s.revision<this.snapshot.revision)return;const changed=!this.snapshot||s.code!==this.snapshot.code||s.revision!==this.snapshot.revision;this.snapshot=s;this.code=s.code;this.persist();this.update(s,changed);}
 async enter(op,body){
  this.stop();const epoch=this.epoch,prior=this.snapshot;this.snapshot=null;
  // Preserve the secret even if a JOIN response is interrupted.
  this.persist();
  try{const s=await this.request(op,body,epoch);if(epoch!==this.epoch)return;this.start();this.notify(true);this.receive(s);return s;}
  catch(e){if(epoch===this.epoch)this.snapshot=prior;throw e;}
 }
 async poll(epoch){
  if(!this.running||epoch!==this.epoch||this.polling||this.pending)return;
  this.polling=true;clearTimeout(this.timer);
  try{const s=await this.request('SNAPSHOT',{},epoch);if(epoch===this.epoch){this.failures=0;this.notify(true);this.receive(s);}}
  catch(e){if(epoch===this.epoch){this.failures++;this.notify(false,e.message);}}
  finally{this.polling=false;if(this.running)this.schedule();}
 }
 schedule(epoch=this.epoch){clearTimeout(this.timer);this.timer=setTimeout(()=>this.poll(epoch),document.hidden?5000:Math.min(10000,1600+this.failures*900));}
 start(){this.stop();this.running=true;this.failures=0;this.schedule();}
 stop(){this.running=false;this.connected=false;this.epoch++;clearTimeout(this.timer);}
 reconnect(){if(this.running){this.failures=0;clearTimeout(this.timer);if(!this.pending&&!this.polling)this.poll(this.epoch);else this.schedule();}else if(this.code)return this.enter('SNAPSHOT',{});}
 async act(action){
  if(this.pending||!this.snapshot||!this.connected||!navigator.onLine)throw Error('Bitte warte auf den Abgleich der Verbindung.');
  this.pending=true;const epoch=this.epoch,actionId=crypto.randomUUID(),revision=this.snapshot.revision;
  try{let s;const body={action,actionId,revision};try{s=await this.request('ACTION',body,epoch);}catch(e){if(!e.server&&epoch===this.epoch&&navigator.onLine)s=await this.request('ACTION',body,epoch);else throw e;}
   if(epoch!==this.epoch)return;
   if(s.left){this.stop();this.snapshot=null;this.code='';try{localStorage.removeItem(KEY)}catch{};return s;}
   this.notify(true);this.receive(s);return s;
  }catch(e){if(!e.server&&epoch===this.epoch)this.notify(false,'Verbindung unterbrochen. Der Spielstand wird abgeglichen.');throw e;}
  finally{this.pending=false;if(this.running)this.schedule();}
 }
}
root.QuartierOnlineClient=Client;
})(window);
