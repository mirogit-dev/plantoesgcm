const CACHE='plantoes-gcm-v41';
const SHELL=['./','index.html','css/app.css?v=41','css/pay.css?v=41','css/book.css?v=41','css/brand.css?v=41','js/core.js?v=41','js/icons.js?v=41','js/copy.js?v=41','js/pay.js?v=41','js/storage.js?v=41','js/theme.js?v=41','js/rich.js?v=41','js/components.js?v=41','js/feriados.js?v=41','js/meta.js?v=41','js/home.js?v=41','js/marks.js?v=41','js/rasag.js?v=41','js/crew.js?v=41','js/swapcard.js?v=41','js/cursostats.js?v=41','js/book.js?v=41','js/share.js?v=41','js/list-stats.js?v=41','js/vencimentos.js?v=41','js/rasr.js?v=41','js/render.js?v=41','js/forms.js?v=41','js/settings.js?v=41','js/backup.js?v=41','js/backuppage.js?v=41','js/native.js?v=41','js/ics.js?v=41','js/ctb.js?v=41','js/pdf.js?v=41','js/finepdf.js?v=41','js/fines.js?v=41','js/events.js?v=41','js/menu.js?v=41','js/fx.js?v=41','manifest.webmanifest','icons/icon-192.png','icons/icon-512.png','icons/apple-touch-icon.png','icons/app-icon.svg','icons/favicon-32.png','icons/maskable-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
  // Rede primeiro (pega atualizações); se estiver offline, usa o cache.
  e.respondWith(fetch(e.request).then(r=>{const c=r.clone();caches.open(CACHE).then(x=>x.put(e.request,c));return r}).catch(()=>caches.match(e.request).then(m=>m||caches.match('index.html'))));
});
