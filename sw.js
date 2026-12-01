const CACHE='plantoes-gcm-v37';
const SHELL=['./','index.html','css/app.css?v=37','css/pay.css?v=37','css/book.css?v=37','css/brand.css?v=37','js/core.js?v=37','js/icons.js?v=37','js/copy.js?v=37','js/pay.js?v=37','js/storage.js?v=37','js/theme.js?v=37','js/rich.js?v=37','js/components.js?v=37','js/feriados.js?v=37','js/meta.js?v=37','js/home.js?v=37','js/marks.js?v=37','js/rasag.js?v=37','js/crew.js?v=37','js/swapcard.js?v=37','js/book.js?v=37','js/share.js?v=37','js/list-stats.js?v=37','js/vencimentos.js?v=37','js/rasr.js?v=37','js/render.js?v=37','js/forms.js?v=37','js/settings.js?v=37','js/backup.js?v=37','js/backuppage.js?v=37','js/native.js?v=37','js/ics.js?v=37','js/ctb.js?v=37','js/pdf.js?v=37','js/finepdf.js?v=37','js/fines.js?v=37','js/events.js?v=37','js/menu.js?v=37','js/fx.js?v=37','manifest.webmanifest','icons/icon-192.png','icons/icon-512.png','icons/apple-touch-icon.png','icons/app-icon.svg','icons/favicon-32.png','icons/maskable-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
  // Rede primeiro (pega atualizações); se estiver offline, usa o cache.
  e.respondWith(fetch(e.request).then(r=>{const c=r.clone();caches.open(CACHE).then(x=>x.put(e.request,c));return r}).catch(()=>caches.match(e.request).then(m=>m||caches.match('index.html'))));
});
