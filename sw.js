const CACHE='plantoes-gcm-v29';
const SHELL=['./','index.html','css/app.css?v=29','css/pay.css?v=29','css/brand.css?v=29','js/core.js?v=29','js/icons.js?v=29','js/copy.js?v=29','js/pay.js?v=29','js/storage.js?v=29','js/theme.js?v=29','js/rich.js?v=29','js/components.js?v=29','js/feriados.js?v=29','js/meta.js?v=29','js/home.js?v=29','js/marks.js?v=29','js/share.js?v=29','js/list-stats.js?v=29','js/vencimentos.js?v=29','js/rasr.js?v=29','js/render.js?v=29','js/forms.js?v=29','js/settings.js?v=29','js/backup.js?v=29','js/backuppage.js?v=29','js/native.js?v=29','js/ics.js?v=29','js/ctb.js?v=29','js/pdf.js?v=29','js/finepdf.js?v=29','js/fines.js?v=29','js/events.js?v=29','js/menu.js?v=29','js/fx.js?v=29','manifest.webmanifest','icons/icon-192.png','icons/icon-512.png','icons/apple-touch-icon.png','icons/app-icon.svg','icons/favicon-32.png','icons/maskable-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
  // Rede primeiro (pega atualizações); se estiver offline, usa o cache.
  e.respondWith(fetch(e.request).then(r=>{const c=r.clone();caches.open(CACHE).then(x=>x.put(e.request,c));return r}).catch(()=>caches.match(e.request).then(m=>m||caches.match('index.html'))));
});
