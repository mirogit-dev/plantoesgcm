const CACHE='plantoes-gcm-v33';
const SHELL=['./','index.html','css/app.css?v=33','css/pay.css?v=33','css/book.css?v=33','css/brand.css?v=33','js/core.js?v=33','js/icons.js?v=33','js/copy.js?v=33','js/pay.js?v=33','js/storage.js?v=33','js/theme.js?v=33','js/rich.js?v=33','js/components.js?v=33','js/feriados.js?v=33','js/meta.js?v=33','js/home.js?v=33','js/marks.js?v=33','js/book.js?v=33','js/share.js?v=33','js/list-stats.js?v=33','js/vencimentos.js?v=33','js/rasr.js?v=33','js/render.js?v=33','js/forms.js?v=33','js/settings.js?v=33','js/backup.js?v=33','js/backuppage.js?v=33','js/native.js?v=33','js/ics.js?v=33','js/ctb.js?v=33','js/pdf.js?v=33','js/finepdf.js?v=33','js/fines.js?v=33','js/events.js?v=33','js/menu.js?v=33','js/fx.js?v=33','manifest.webmanifest','icons/icon-192.png','icons/icon-512.png','icons/apple-touch-icon.png','icons/app-icon.svg','icons/favicon-32.png','icons/maskable-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
  // Rede primeiro (pega atualizações); se estiver offline, usa o cache.
  e.respondWith(fetch(e.request).then(r=>{const c=r.clone();caches.open(CACHE).then(x=>x.put(e.request,c));return r}).catch(()=>caches.match(e.request).then(m=>m||caches.match('index.html'))));
});
