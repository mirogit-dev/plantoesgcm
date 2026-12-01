const CACHE='plantoes-gcm-v34';
const SHELL=['./','index.html','css/app.css?v=34','css/pay.css?v=34','css/book.css?v=34','css/brand.css?v=34','js/core.js?v=34','js/icons.js?v=34','js/copy.js?v=34','js/pay.js?v=34','js/storage.js?v=34','js/theme.js?v=34','js/rich.js?v=34','js/components.js?v=34','js/feriados.js?v=34','js/meta.js?v=34','js/home.js?v=34','js/marks.js?v=34','js/rasag.js?v=34','js/book.js?v=34','js/share.js?v=34','js/list-stats.js?v=34','js/vencimentos.js?v=34','js/rasr.js?v=34','js/render.js?v=34','js/forms.js?v=34','js/settings.js?v=34','js/backup.js?v=34','js/backuppage.js?v=34','js/native.js?v=34','js/ics.js?v=34','js/ctb.js?v=34','js/pdf.js?v=34','js/finepdf.js?v=34','js/fines.js?v=34','js/events.js?v=34','js/menu.js?v=34','js/fx.js?v=34','manifest.webmanifest','icons/icon-192.png','icons/icon-512.png','icons/apple-touch-icon.png','icons/app-icon.svg','icons/favicon-32.png','icons/maskable-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
  // Rede primeiro (pega atualizações); se estiver offline, usa o cache.
  e.respondWith(fetch(e.request).then(r=>{const c=r.clone();caches.open(CACHE).then(x=>x.put(e.request,c));return r}).catch(()=>caches.match(e.request).then(m=>m||caches.match('index.html'))));
});
