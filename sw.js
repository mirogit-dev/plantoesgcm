const CACHE='plantoes-gcm-v56';
const SHELL=['./','index.html','css/app.css?v=56','css/pay.css?v=56','css/book.css?v=56','css/brand.css?v=56','js/core.js?v=56','js/icons.js?v=56','js/copy.js?v=56','js/pay.js?v=56','js/storage.js?v=56','js/theme.js?v=56','js/rich.js?v=56','js/components.js?v=56','js/feriados.js?v=56','js/meta.js?v=56','js/home.js?v=56','js/marks.js?v=56','js/rasag.js?v=56','js/crew.js?v=56','js/swapcard.js?v=56','js/cursostats.js?v=56','js/book.js?v=56','js/share.js?v=56','js/list-stats.js?v=56','js/vencimentos.js?v=56','js/rasr.js?v=56','js/render.js?v=56','js/forms.js?v=56','js/settings.js?v=56','js/backup.js?v=56','js/backuppage.js?v=56','js/native.js?v=56','js/ics.js?v=56','js/ctb.js?v=56','js/pdf.js?v=56','js/finepdf.js?v=56','js/fines.js?v=56','js/push.js?v=56','js/events.js?v=56','js/menu.js?v=56','js/fx.js?v=56','manifest.webmanifest','icons/icon-192.png','icons/icon-512.png','icons/apple-touch-icon.png','icons/app-icon.svg','icons/favicon-32.png','icons/maskable-512.png','img/temas/fundo-azul.webp','img/temas/fundo-pmu.webp','img/temas/fundo-verde.webp','img/temas/emblema-azul.webp','img/temas/emblema-pmu.webp','img/temas/emblema-verde.webp'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
  // Rede primeiro (pega atualizações); se estiver offline, usa o cache.
  e.respondWith(fetch(e.request).then(r=>{if(r.ok){const c=r.clone();caches.open(CACHE).then(x=>x.put(e.request,c))}return r})
    .catch(()=>caches.match(e.request).then(m=>m||(e.request.mode==='navigate'?caches.match('index.html'):Response.error()))));
});

/* ---------- lembretes por push (v6.7): o texto é montado aqui, com os dados do aparelho ---------- */
const KIND={
  normal:['Plantão GCM','Seu plantão'],ras:['RAS','Seu RAS'],especial:['RAS Especial','Seu RAS Especial'],
  curso:['Curso','Seu curso'],outros:['Compromisso','Seu compromisso'],agenda:['Agendamento de RAS','Seu agendamento de RAS']};
const readState=()=>new Promise(res=>{
  try{const o=indexedDB.open('plantoes_gcm');
    o.onupgradeneeded=()=>{try{o.result.createObjectStore('kv')}catch(e){}};
    o.onerror=()=>res(null);
    o.onsuccess=()=>{const db=o.result;
      try{const q=db.transaction('kv').objectStore('kv').get('state');q.onsuccess=()=>{db.close();res(q.result||null)};q.onerror=()=>{db.close();res(null)}}
      catch(e){db.close();res(null)}}}
  catch(e){res(null)}});
const localMs=(date,time)=>{const [y,m,d]=date.split('-').map(Number),[h,mi]=time.split(':').map(Number);return new Date(y,m-1,d,h,mi).getTime()};
const cap1=s=>s.charAt(0).toUpperCase()+s.slice(1);
const two=n=>String(n).padStart(2,'0'),hhmm=t=>t.replace(':','h');
function dayWord(ms){
  const a=new Date(),b=new Date(ms);a.setHours(12,0,0,0);b.setHours(12,0,0,0);
  const n=Math.round((b-a)/86400000),d=new Date(ms);
  return n===0?'hoje':n===1?'amanhã':`em ${two(d.getDate())}/${two(d.getMonth()+1)}`}
function findEvent(st,k){
  const s=((st&&st.shifts)||[]).find(x=>x.id===k);
  if(s){
    if(s.status!=='Previsto'||(s.type==='normal'&&s.swap&&s.swapDirection==='ceded'))return null;
    return{kind:s.type,date:s.date,start:s.start,end:s.end,location:s.location,notes:s.notes}}
  const m=((st&&st.settings&&st.settings.rasAgenda)||[]).find(x=>x.id===k);
  return m?{kind:'agenda',date:m.date,start:m.time}:null}
function reminderText(st,msg){
  if(msg.test)return['Plantões GCM','Notificações funcionando neste aparelho.'];
  const e=findEvent(st,msg.k),ms=e&&localMs(e.date,e.start);
  /* excluído, cancelado ou alterado sem o servidor saber */
  if(!e||ms-msg.lead*60000!==msg.at)return['Plantões GCM','Sua agenda mudou. Abra o app para conferir.'];
  const [name,mine]=KIND[e.kind]||KIND.outros,time=hhmm(e.start);
  const title=msg.lead===1440?`Lembrete de ${name}`:`${name} em ${msg.lead===720?'12 horas':'1 hora'}`;
  let first=msg.lead===60&&e.kind!=='agenda'?`${mine} começará às ${time}.`:`${mine} começa ${dayWord(ms)}, às ${time}.`;
  if(msg.lead===60&&e.kind!=='agenda')first+=' Prepare-se para o serviço.';
  if(e.kind==='agenda')first=`${cap1(dayWord(ms))}, às ${time}, entre no sistema para agendar seus RAS.`;
  const lines=[first];
  if(e.location)lines.push(`Local: ${e.location}`);
  if(e.end)lines.push(`Horário: ${time} às ${hhmm(e.end)}.`);
  const notes=String(e.notes||'').trim();
  if(notes)lines.push(`Obs.: ${notes.length>140?notes.slice(0,139)+'…':notes}`);
  return[title,lines.join('\n')]}
self.addEventListener('push',e=>{
  let msg={};try{msg=e.data.json()}catch(x){}
  e.waitUntil(readState().then(st=>{
    const [title,body]=reminderText(st,msg),ev=msg.test?null:findEvent(st,msg.k);
    return self.registration.showNotification(title,{body,icon:'icons/icon-192.png',lang:'pt-BR',tag:msg.test?'teste':`${msg.k}-${msg.lead}`,data:{date:ev?ev.date:''}})}))});
self.addEventListener('notificationclick',e=>{
  e.notification.close();
  const date=(e.notification.data||{}).date||'';
  e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(list=>{
    if(!list.length)return self.clients.openWindow(date?`./?dia=${date}`:'./');
    if(date)list[0].postMessage({type:'abrir-dia',date});
    return list[0].focus()}))});
