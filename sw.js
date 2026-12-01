const CACHE='plantoes-gcm-v38';
const SHELL=['./','index.html','css/app.css?v=38','css/pay.css?v=38','css/book.css?v=38','css/brand.css?v=38','js/core.js?v=38','js/icons.js?v=38','js/copy.js?v=38','js/pay.js?v=38','js/storage.js?v=38','js/theme.js?v=38','js/rich.js?v=38','js/components.js?v=38','js/feriados.js?v=38','js/meta.js?v=38','js/home.js?v=38','js/marks.js?v=38','js/rasag.js?v=38','js/crew.js?v=38','js/swapcard.js?v=38','js/book.js?v=38','js/share.js?v=38','js/list-stats.js?v=38','js/vencimentos.js?v=38','js/rasr.js?v=38','js/render.js?v=38','js/forms.js?v=38','js/settings.js?v=38','js/backup.js?v=38','js/backuppage.js?v=38','js/native.js?v=38','js/ics.js?v=38','js/ctb.js?v=38','js/pdf.js?v=38','js/finepdf.js?v=38','js/fines.js?v=38','js/events.js?v=38','js/menu.js?v=38','js/fx.js?v=38','manifest.webmanifest','icons/icon-192.png','icons/icon-512.png','icons/apple-touch-icon.png','icons/app-icon.svg','icons/favicon-32.png','icons/maskable-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
  // Rede primeiro (pega atualizações); se estiver offline, usa o cache.
  e.respondWith(fetch(e.request).then(r=>{const c=r.clone();caches.open(CACHE).then(x=>x.put(e.request,c));return r}).catch(()=>caches.match(e.request).then(m=>m||caches.match('index.html'))));
});
