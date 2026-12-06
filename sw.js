const CACHE='plantoes-gcm-v45';
const SHELL=['./','index.html','css/app.css?v=43','css/pay.css?v=43','css/book.css?v=43','css/brand.css?v=43','js/core.js?v=43','js/icons.js?v=43','js/copy.js?v=43','js/pay.js?v=43','js/storage.js?v=43','js/theme.js?v=43','js/rich.js?v=43','js/components.js?v=43','js/feriados.js?v=43','js/meta.js?v=43','js/home.js?v=43','js/marks.js?v=43','js/rasag.js?v=43','js/crew.js?v=43','js/swapcard.js?v=43','js/cursostats.js?v=43','js/book.js?v=43','js/share.js?v=43','js/list-stats.js?v=43','js/vencimentos.js?v=43','js/rasr.js?v=43','js/render.js?v=43','js/forms.js?v=43','js/settings.js?v=43','js/backup.js?v=43','js/backuppage.js?v=43','js/native.js?v=43','js/ics.js?v=43','js/ctb.js?v=43','js/pdf.js?v=43','js/finepdf.js?v=43','js/fines.js?v=43','js/events.js?v=43','js/menu.js?v=43','js/fx.js?v=43','manifest.webmanifest','icons/icon-192.png','icons/icon-512.png','icons/apple-touch-icon.png','icons/app-icon.svg','icons/favicon-32.png','icons/maskable-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
  // Rede primeiro (pega atualizações); se estiver offline, usa o cache.
  e.respondWith(fetch(e.request).then(r=>{const c=r.clone();caches.open(CACHE).then(x=>x.put(e.request,c));return r}).catch(()=>caches.match(e.request).then(m=>m||caches.match('index.html'))));
});
