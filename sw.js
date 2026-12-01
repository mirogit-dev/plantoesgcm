const CACHE='plantoes-gcm-v26';
const SHELL=['./','index.html','css/app.css?v=26','css/pay.css?v=26','css/brand.css?v=26','js/core.js?v=26','js/icons.js?v=26','js/copy.js?v=26','js/pay.js?v=26','js/storage.js?v=26','js/theme.js?v=26','js/rich.js?v=26','js/components.js?v=26','js/feriados.js?v=26','js/meta.js?v=26','js/home.js?v=26','js/share.js?v=26','js/list-stats.js?v=26','js/vencimentos.js?v=26','js/rasr.js?v=26','js/render.js?v=26','js/forms.js?v=26','js/settings.js?v=26','js/backup.js?v=26','js/backuppage.js?v=26','js/native.js?v=26','js/ics.js?v=26','js/ctb.js?v=26','js/pdf.js?v=26','js/finepdf.js?v=26','js/fines.js?v=26','js/events.js?v=26','js/menu.js?v=26','js/fx.js?v=26','manifest.webmanifest','icons/icon-192.png','icons/icon-512.png','icons/apple-touch-icon.png','icons/app-icon.svg','icons/favicon-32.png','icons/maskable-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
  // Rede primeiro (pega atualizações); se estiver offline, usa o cache.
  e.respondWith(fetch(e.request).then(r=>{const c=r.clone();caches.open(CACHE).then(x=>x.put(e.request,c));return r}).catch(()=>caches.match(e.request).then(m=>m||caches.match('index.html'))));
});
