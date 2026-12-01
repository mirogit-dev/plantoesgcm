const CACHE='plantoes-gcm-v24';
const SHELL=['./','index.html','css/app.css?v=24','css/pay.css?v=24','css/brand.css?v=24','js/core.js?v=24','js/icons.js?v=24','js/copy.js?v=24','js/pay.js?v=24','js/storage.js?v=24','js/rich.js?v=24','js/components.js?v=24','js/feriados.js?v=24','js/meta.js?v=24','js/home.js?v=24','js/share.js?v=24','js/list-stats.js?v=24','js/vencimentos.js?v=24','js/rasr.js?v=24','js/render.js?v=24','js/forms.js?v=24','js/settings.js?v=24','js/backup.js?v=24','js/backuppage.js?v=24','js/native.js?v=24','js/alarm.js?v=24','js/ctb.js?v=24','js/pdf.js?v=24','js/finepdf.js?v=24','js/fines.js?v=24','js/events.js?v=24','js/menu.js?v=24','js/fx.js?v=24','manifest.webmanifest','icons/icon-192.png','icons/icon-512.png','icons/apple-touch-icon.png','icons/app-icon.svg','icons/favicon-32.png','icons/maskable-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
  // Rede primeiro (pega atualizações); se estiver offline, usa o cache.
  e.respondWith(fetch(e.request).then(r=>{const c=r.clone();caches.open(CACHE).then(x=>x.put(e.request,c));return r}).catch(()=>caches.match(e.request).then(m=>m||caches.match('index.html'))));
});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(cs=>{for(const c of cs){if('focus' in c)return c.focus()}return self.clients.openWindow('./')}))});
