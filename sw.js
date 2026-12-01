const CACHE='plantoes-gcm-v28';
const SHELL=['./','index.html','css/app.css?v=28','css/pay.css?v=28','css/brand.css?v=28','js/core.js?v=28','js/icons.js?v=28','js/copy.js?v=28','js/pay.js?v=28','js/storage.js?v=28','js/theme.js?v=28','js/rich.js?v=28','js/components.js?v=28','js/feriados.js?v=28','js/meta.js?v=28','js/home.js?v=28','js/share.js?v=28','js/list-stats.js?v=28','js/vencimentos.js?v=28','js/rasr.js?v=28','js/render.js?v=28','js/forms.js?v=28','js/settings.js?v=28','js/backup.js?v=28','js/backuppage.js?v=28','js/native.js?v=28','js/ics.js?v=28','js/ctb.js?v=28','js/pdf.js?v=28','js/finepdf.js?v=28','js/fines.js?v=28','js/events.js?v=28','js/menu.js?v=28','js/fx.js?v=28','manifest.webmanifest','icons/icon-192.png','icons/icon-512.png','icons/apple-touch-icon.png','icons/app-icon.svg','icons/favicon-32.png','icons/maskable-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
  // Rede primeiro (pega atualizações); se estiver offline, usa o cache.
  e.respondWith(fetch(e.request).then(r=>{const c=r.clone();caches.open(CACHE).then(x=>x.put(e.request,c));return r}).catch(()=>caches.match(e.request).then(m=>m||caches.match('index.html'))));
});
