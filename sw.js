const CACHE='spielbank-quartier-v3';
const urls=['./','./index.html','./style.css?v=5','./bank.js?v=5','./app.js?v=5','./city/','./city/index.html','./city/city.css?v=2','./city/styles/premium.css?v=3','./city/data.js?v=3','./city/engine.js?v=1','./city/ui/art.js?v=3','./city/ui/board-view.js?v=3','./city/ui/landmarks.js?v=3','./city/animation/dice.js?v=2','./city/animation/controller.js?v=2','./city/app.js?v=3','./city/online/client.js?v=3'];
self.addEventListener('install',event=>{event.waitUntil(caches.open(CACHE).then(c=>c.addAll(urls)).then(()=>self.skipWaiting()));});
self.addEventListener('activate',event=>{event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('spielbank-quartier-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',event=>{
 const req=event.request;if(req.method!=='GET'||!req.url.startsWith(self.registration.scope))return;
 event.respondWith(fetch(req).then(response=>{if(response.ok){const clone=response.clone();caches.open(CACHE).then(cache=>cache.put(req,clone)).catch(()=>{});}return response;}).catch(async()=>{const stored=await caches.match(req);if(stored)return stored;if(req.mode==='navigate'){const u=new URL(req.url),path=new URL(self.registration.scope).pathname;const fallback=u.pathname.startsWith(path+'city')?'./city/index.html':'./index.html';return (await caches.match(new URL(fallback,self.registration.scope).href))||Response.error();}return Response.error();}));
});
