const CACHE='plantoes-gcm-v25';
const SHELL=['./','index.html','css/app.css?v=25','css/pay.css?v=25','css/brand.css?v=25','js/core.js?v=25','js/icons.js?v=25','js/copy.js?v=25','js/pay.js?v=25','js/storage.js?v=25','js/theme.js?v=25','js/rich.js?v=25','js/components.js?v=25','js/feriados.js?v=25','js/meta.js?v=25','js/home.js?v=25','js/share.js?v=25','js/list-stats.js?v=25','js/vencimentos.js?v=25','js/rasr.js?v=25','js/render.js?v=25','js/forms.js?v=25','js/settings.js?v=25','js/backup.js?v=25','js/backuppage.js?v=25','js/native.js?v=25','js/alarm.js?v=25','js/ctb.js?v=25','js/pdf.js?v=25','js/finepdf.js?v=25','js/fines.js?v=25','js/events.js?v=25','js/menu.js?v=25','js/fx.js?v=25','manifest.webmanifest','icons/icon-192.png','icons/icon-512.png','icons/apple-touch-icon.png','icons/app-icon.svg','icons/favicon-32.png','icons/maskable-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
  // Rede primeiro (pega atualizações); se estiver offline, usa o cache.
  e.respondWith(fetch(e.request).then(r=>{const c=r.clone();caches.open(CACHE).then(x=>x.put(e.request,c));return r}).catch(()=>caches.match(e.request).then(m=>m||caches.match('index.html'))));
});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(cs=>{for(const c of cs){if('focus' in c)return c.focus()}return self.clients.openWindow('./')}))});
