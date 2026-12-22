// Works offline, and shows reminders that are due.
const APP='todo-tracker',CACHE=APP+'-v1',DATA=APP+'-data';
const FILES=['./','manifest.webmanifest','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith(APP+'-v')&&n!==CACHE).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
  // newest version first, saved copy when there is no internet
  e.respondWith(fetch(e.request).then(r=>{if(r.ok){const c=r.clone();e.waitUntil(caches.open(CACHE).then(x=>x.put(e.request,c)))}return r}).catch(async()=>await caches.match(e.request,{ignoreSearch:true})||await caches.match('./')||Response.error()));
});
let running=Promise.resolve();
const remind=()=>running=running.then(async()=>{
  const c=await caches.open(DATA),get=async(n,d)=>{const r=await c.match(n);return r?r.json():d};
  const list=await get('reminders.json',[]),shown=await get('shown.json',{}),now=Date.now(),day=new Date().toDateString(),next={};
  for(const r of list){
    if(shown[r.tag])next[r.tag]=shown[r.tag];
    if(r.from<=now&&now<=r.until&&shown[r.tag]!==day){await self.registration.showNotification(r.title,{body:r.body,tag:r.tag,icon:'icon-192.png'});next[r.tag]=day}
  }
  await c.put('shown.json',new Response(JSON.stringify(next)));
}).catch(()=>{});
self.addEventListener('message',e=>{if(e.data==='check')e.waitUntil(remind())});
self.addEventListener('periodicsync',e=>{if(e.tag==='remind')e.waitUntil(remind())});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(self.clients.matchAll({type:'window'}).then(w=>{const a=w.find(x=>x.url.startsWith(self.registration.scope));return a?a.focus():self.clients.openWindow('./')}))});
