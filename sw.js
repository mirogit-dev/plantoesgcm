const CACHE='plantoes-gcm-v21';
const SHELL=['./','index.html','css/app.css?v=21','css/pay.css?v=21','css/brand.css?v=21','js/core.js?v=21','js/icons.js?v=21','js/pay.js?v=21','js/storage.js?v=21','js/rich.js?v=21','js/components.js?v=21','js/feriados.js?v=21','js/meta.js?v=21','js/home.js?v=21','js/share.js?v=21','js/list-stats.js?v=21','js/vencimentos.js?v=21','js/rasr.js?v=21','js/render.js?v=21','js/forms.js?v=21','js/settings.js?v=21','js/backup.js?v=21','js/native.js?v=21','js/alarm.js?v=21','js/ctb.js?v=21','js/fines.js?v=21','js/events.js?v=21','js/menu.js?v=21','js/fx.js?v=21','manifest.webmanifest','icons/icon-192.png','icons/icon-512.png','icons/apple-touch-icon.png','icons/app-icon.svg','icons/favicon-32.png','icons/maskable-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
  // Rede primeiro (pega atualizações); se estiver offline, usa o cache.
  e.respondWith(fetch(e.request).then(r=>{const c=r.clone();caches.open(CACHE).then(x=>x.put(e.request,c));return r}).catch(()=>caches.match(e.request).then(m=>m||caches.match('index.html'))));
});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(cs=>{for(const c of cs){if('focus' in c)return c.focus()}return self.clients.openWindow('./')}))});
