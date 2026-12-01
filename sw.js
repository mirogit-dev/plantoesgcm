const CACHE='plantoes-gcm-v35';
const SHELL=['./','index.html','css/app.css?v=35','css/pay.css?v=35','css/book.css?v=35','css/brand.css?v=35','js/core.js?v=35','js/icons.js?v=35','js/copy.js?v=35','js/pay.js?v=35','js/storage.js?v=35','js/theme.js?v=35','js/rich.js?v=35','js/components.js?v=35','js/feriados.js?v=35','js/meta.js?v=35','js/home.js?v=35','js/marks.js?v=35','js/rasag.js?v=35','js/crew.js?v=35','js/book.js?v=35','js/share.js?v=35','js/list-stats.js?v=35','js/vencimentos.js?v=35','js/rasr.js?v=35','js/render.js?v=35','js/forms.js?v=35','js/settings.js?v=35','js/backup.js?v=35','js/backuppage.js?v=35','js/native.js?v=35','js/ics.js?v=35','js/ctb.js?v=35','js/pdf.js?v=35','js/finepdf.js?v=35','js/fines.js?v=35','js/events.js?v=35','js/menu.js?v=35','js/fx.js?v=35','manifest.webmanifest','icons/icon-192.png','icons/icon-512.png','icons/apple-touch-icon.png','icons/app-icon.svg','icons/favicon-32.png','icons/maskable-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
  // Rede primeiro (pega atualizações); se estiver offline, usa o cache.
  e.respondWith(fetch(e.request).then(r=>{const c=r.clone();caches.open(CACHE).then(x=>x.put(e.request,c));return r}).catch(()=>caches.match(e.request).then(m=>m||caches.match('index.html'))));
});
