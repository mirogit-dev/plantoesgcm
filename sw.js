const CACHE='plantoes-gcm-v42';
const SHELL=['./','index.html','css/app.css?v=42','css/pay.css?v=42','css/book.css?v=42','css/brand.css?v=42','js/core.js?v=42','js/icons.js?v=42','js/copy.js?v=42','js/pay.js?v=42','js/storage.js?v=42','js/theme.js?v=42','js/rich.js?v=42','js/components.js?v=42','js/feriados.js?v=42','js/meta.js?v=42','js/home.js?v=42','js/marks.js?v=42','js/rasag.js?v=42','js/crew.js?v=42','js/swapcard.js?v=42','js/cursostats.js?v=42','js/book.js?v=42','js/share.js?v=42','js/list-stats.js?v=42','js/vencimentos.js?v=42','js/rasr.js?v=42','js/render.js?v=42','js/forms.js?v=42','js/settings.js?v=42','js/backup.js?v=42','js/backuppage.js?v=42','js/native.js?v=42','js/ics.js?v=42','js/ctb.js?v=42','js/pdf.js?v=42','js/finepdf.js?v=42','js/fines.js?v=42','js/events.js?v=42','js/menu.js?v=42','js/fx.js?v=42','manifest.webmanifest','icons/icon-192.png','icons/icon-512.png','icons/apple-touch-icon.png','icons/app-icon.svg','icons/favicon-32.png','icons/maskable-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
  // Rede primeiro (pega atualizações); se estiver offline, usa o cache.
  e.respondWith(fetch(e.request).then(r=>{const c=r.clone();caches.open(CACHE).then(x=>x.put(e.request,c));return r}).catch(()=>caches.match(e.request).then(m=>m||caches.match('index.html'))));
});
