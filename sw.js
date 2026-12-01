const CACHE='plantoes-gcm-v14';
const SHELL=['./','index.html','css/app.css?v=14','css/pay.css?v=14','js/core.js?v=14','js/pay.js?v=14','js/storage.js?v=14','js/rich.js?v=14','js/components.js?v=14','js/feriados.js?v=14','js/meta.js?v=14','js/home.js?v=14','js/share.js?v=14','js/list-stats.js?v=14','js/vencimentos.js?v=14','js/render.js?v=14','js/forms.js?v=14','js/settings.js?v=14','js/backup.js?v=14','js/alarm.js?v=14','js/events.js?v=14','js/menu.js?v=14','manifest.webmanifest','icons/icon-192.png','icons/icon-512.png','icons/apple-touch-icon.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
  // Rede primeiro (pega atualizações); se estiver offline, usa o cache.
  e.respondWith(fetch(e.request).then(r=>{const c=r.clone();caches.open(CACHE).then(x=>x.put(e.request,c));return r}).catch(()=>caches.match(e.request).then(m=>m||caches.match('index.html'))));
});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(cs=>{for(const c of cs){if('focus' in c)return c.focus()}return self.clients.openWindow('./')}))});
