const CACHE='plantoes-gcm-v27';
const SHELL=['./','index.html','css/app.css?v=27','css/pay.css?v=27','css/brand.css?v=27','js/core.js?v=27','js/icons.js?v=27','js/copy.js?v=27','js/pay.js?v=27','js/storage.js?v=27','js/theme.js?v=27','js/rich.js?v=27','js/components.js?v=27','js/feriados.js?v=27','js/meta.js?v=27','js/home.js?v=27','js/share.js?v=27','js/list-stats.js?v=27','js/vencimentos.js?v=27','js/rasr.js?v=27','js/render.js?v=27','js/forms.js?v=27','js/settings.js?v=27','js/backup.js?v=27','js/backuppage.js?v=27','js/native.js?v=27','js/ics.js?v=27','js/ctb.js?v=27','js/pdf.js?v=27','js/finepdf.js?v=27','js/fines.js?v=27','js/events.js?v=27','js/menu.js?v=27','js/fx.js?v=27','manifest.webmanifest','icons/icon-192.png','icons/icon-512.png','icons/apple-touch-icon.png','icons/app-icon.svg','icons/favicon-32.png','icons/maskable-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
  // Rede primeiro (pega atualizações); se estiver offline, usa o cache.
  e.respondWith(fetch(e.request).then(r=>{const c=r.clone();caches.open(CACHE).then(x=>x.put(e.request,c));return r}).catch(()=>caches.match(e.request).then(m=>m||caches.match('index.html'))));
});
