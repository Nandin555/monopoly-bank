(function(root){
'use strict';
const URL='https://hkmhrxxrozqqmhjxsuaa.supabase.co/functions/v1/quartier-online';
const KEY='quartier.online.session.v1';
function secret(){return Array.from(crypto.getRandomValues(new Uint8Array(32)),x=>x.toString(16).padStart(2,'0')).join('');}
class Client{
 constructor(update,status){this.update=update;this.status=status;this.saved=null;try{this.saved=JSON.parse(localStorage.getItem(KEY));}catch{}this.session=this.saved?.session||secret();this.code=this.saved?.code||'';this.snapshot=null;this.timer=null;this.running=false;this.pending=false;this.epoch=0;}
 async request(op,body={}){
  const response=await fetch(URL,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op,session:this.session,code:this.code,...body}),signal:AbortSignal.timeout?AbortSignal.timeout(12000):undefined});
  const data=await response.json();if(!response.ok){if(data.snapshot)this.receive(data.snapshot);throw Error(data.error||'Server nicht erreichbar.');}return data;
 }
 receive(s){if(!s?.code)return;if(this.snapshot&&s.code===this.snapshot.code&&s.revision<this.snapshot.revision)return;const changed=!this.snapshot||s.revision!==this.snapshot.revision;this.snapshot=s;this.code=s.code;try{localStorage.setItem(KEY,JSON.stringify({session:this.session,code:this.code}));}catch{}this.update(s,changed);}
 async enter(op,body){this.stop();this.snapshot=null;const s=await this.request(op,body);this.receive(s);this.start();return s;}
 start(){this.stop();this.running=true;const epoch=this.epoch;const tick=async()=>{if(!this.running||epoch!==this.epoch)return;try{if(!this.pending){const s=await this.request('SNAPSHOT');if(epoch===this.epoch){this.receive(s);this.status(true);}}}catch(e){if(epoch===this.epoch)this.status(false,e.message);}finally{if(this.running&&epoch===this.epoch)this.timer=setTimeout(tick,1600);}};this.timer=setTimeout(tick,1600);}
 stop(){this.running=false;this.epoch++;clearTimeout(this.timer);}
 async act(action){if(this.pending)throw Error('Eine Anfrage läuft bereits.');this.pending=true;const actionId=crypto.randomUUID(),revision=this.snapshot.revision;try{let s;try{s=await this.request('ACTION',{action,actionId,revision});}catch(e){if(e instanceof TypeError)s=await this.request('ACTION',{action,actionId,revision});else throw e;}if(s.left){this.stop();this.snapshot=null;this.code='';try{localStorage.removeItem(KEY)}catch{};return s;}this.receive(s);this.status(true);return s;}finally{this.pending=false;}}
}
root.QuartierOnlineClient=Client;
})(window);
