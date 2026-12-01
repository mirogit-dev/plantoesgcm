const CACHE='plantoes-gcm-v36';
const SHELL=['./','index.html','css/app.css?v=36','css/pay.css?v=36','css/book.css?v=36','css/brand.css?v=36','js/core.js?v=36','js/icons.js?v=36','js/copy.js?v=36','js/pay.js?v=36','js/storage.js?v=36','js/theme.js?v=36','js/rich.js?v=36','js/components.js?v=36','js/feriados.js?v=36','js/meta.js?v=36','js/home.js?v=36','js/marks.js?v=36','js/rasag.js?v=36','js/crew.js?v=36','js/swapcard.js?v=36','js/book.js?v=36','js/share.js?v=36','js/list-stats.js?v=36','js/vencimentos.js?v=36','js/rasr.js?v=36','js/render.js?v=36','js/forms.js?v=36','js/settings.js?v=36','js/backup.js?v=36','js/backuppage.js?v=36','js/native.js?v=36','js/ics.js?v=36','js/ctb.js?v=36','js/pdf.js?v=36','js/finepdf.js?v=36','js/fines.js?v=36','js/events.js?v=36','js/menu.js?v=36','js/fx.js?v=36','manifest.webmanifest','icons/icon-192.png','icons/icon-512.png','icons/apple-touch-icon.png','icons/app-icon.svg','icons/favicon-32.png','icons/maskable-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
  // Rede primeiro (pega atualizações); se estiver offline, usa o cache.
  e.respondWith(fetch(e.request).then(r=>{const c=r.clone();caches.open(CACHE).then(x=>x.put(e.request,c));return r}).catch(()=>caches.match(e.request).then(m=>m||caches.match('index.html'))));
});
