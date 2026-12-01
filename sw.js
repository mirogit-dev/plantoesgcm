const CACHE='plantoes-gcm-v30';
const SHELL=['./','index.html','css/app.css?v=30','css/pay.css?v=30','css/brand.css?v=30','js/core.js?v=30','js/icons.js?v=30','js/copy.js?v=30','js/pay.js?v=30','js/storage.js?v=30','js/theme.js?v=30','js/rich.js?v=30','js/components.js?v=30','js/feriados.js?v=30','js/meta.js?v=30','js/home.js?v=30','js/marks.js?v=30','js/share.js?v=30','js/list-stats.js?v=30','js/vencimentos.js?v=30','js/rasr.js?v=30','js/render.js?v=30','js/forms.js?v=30','js/settings.js?v=30','js/backup.js?v=30','js/backuppage.js?v=30','js/native.js?v=30','js/ics.js?v=30','js/ctb.js?v=30','js/pdf.js?v=30','js/finepdf.js?v=30','js/fines.js?v=30','js/events.js?v=30','js/menu.js?v=30','js/fx.js?v=30','manifest.webmanifest','icons/icon-192.png','icons/icon-512.png','icons/apple-touch-icon.png','icons/app-icon.svg','icons/favicon-32.png','icons/maskable-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
  // Rede primeiro (pega atualizações); se estiver offline, usa o cache.
  e.respondWith(fetch(e.request).then(r=>{const c=r.clone();caches.open(CACHE).then(x=>x.put(e.request,c));return r}).catch(()=>caches.match(e.request).then(m=>m||caches.match('index.html'))));
});
