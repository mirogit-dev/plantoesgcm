const CACHE='plantoes-gcm-v39';
const SHELL=['./','index.html','css/app.css?v=39','css/pay.css?v=39','css/book.css?v=39','css/brand.css?v=39','js/core.js?v=39','js/icons.js?v=39','js/copy.js?v=39','js/pay.js?v=39','js/storage.js?v=39','js/theme.js?v=39','js/rich.js?v=39','js/components.js?v=39','js/feriados.js?v=39','js/meta.js?v=39','js/home.js?v=39','js/marks.js?v=39','js/rasag.js?v=39','js/crew.js?v=39','js/swapcard.js?v=39','js/book.js?v=39','js/share.js?v=39','js/list-stats.js?v=39','js/vencimentos.js?v=39','js/rasr.js?v=39','js/render.js?v=39','js/forms.js?v=39','js/settings.js?v=39','js/backup.js?v=39','js/backuppage.js?v=39','js/native.js?v=39','js/ics.js?v=39','js/ctb.js?v=39','js/pdf.js?v=39','js/finepdf.js?v=39','js/fines.js?v=39','js/events.js?v=39','js/menu.js?v=39','js/fx.js?v=39','manifest.webmanifest','icons/icon-192.png','icons/icon-512.png','icons/apple-touch-icon.png','icons/app-icon.svg','icons/favicon-32.png','icons/maskable-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
  // Rede primeiro (pega atualizações); se estiver offline, usa o cache.
  e.respondWith(fetch(e.request).then(r=>{const c=r.clone();caches.open(CACHE).then(x=>x.put(e.request,c));return r}).catch(()=>caches.match(e.request).then(m=>m||caches.match('index.html'))));
});
