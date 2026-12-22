const CACHE='plantoes-gcm-v155';
const SHELL=['./','index.html','css/app.css?v=155','css/pay.css?v=155','css/book.css?v=155','css/brand.css?v=155','js/core.js?v=155','js/icons.js?v=155','js/copy.js?v=155','js/pay.js?v=155','js/storage.js?v=155','js/theme.js?v=155','js/rich.js?v=155','js/components.js?v=155','js/feriados.js?v=155','js/meta.js?v=155','js/home.js?v=155','js/marks.js?v=155','js/rasag.js?v=155','js/crew.js?v=155','js/swapcard.js?v=155','js/cursostats.js?v=155','js/book.js?v=155','js/share.js?v=155','js/list-stats.js?v=155','js/vencimentos.js?v=155','js/rasr.js?v=155','js/render.js?v=155','js/forms.js?v=155','js/profile.js?v=155','js/settings.js?v=155','js/lock.js?v=155','js/backup.js?v=155','js/backuppage.js?v=155','js/native.js?v=155','js/ics.js?v=155','js/ctb.js?v=155','js/pdf.js?v=155','js/finepdf.js?v=155','js/fines.js?v=155','js/tro.js?v=155','js/push.js?v=155','js/events.js?v=155','js/menu.js?v=155','js/fx.js?v=155','manifest.webmanifest','icons/icon-192.png','icons/app-icon.svg','icons/favicon-32.png','img/temas/fundo-azul.webp','img/temas/fundo-pmu.webp','img/temas/fundo-verde.webp','img/temas/fundo-romu.webp','img/temas/emblema-azul.webp','img/temas/emblema-pmu.webp','img/temas/emblema-verde.webp','img/temas/emblema-romu.webp','img/temas/banner-branco.webp','img/temas/banner-azul.webp','img/temas/banner-pmu.webp','img/temas/banner-verde.webp','img/temas/banner-romu.webp','img/avatares/administrativo-homem.webp','img/avatares/administrativo-mulher.webp','img/avatares/reserva-homem.webp','img/avatares/reserva-mulher.webp','img/avatares/guarita-homem.webp','img/avatares/guarita-mulher.webp','img/avatares/supervisao-homem.webp','img/avatares/supervisao-mulher.webp','img/avatares/banda-homem.webp','img/avatares/banda-mulher.webp','img/avatares/comando-homem.webp','img/avatares/comando-mulher.webp','img/avatares/apito.webp','img/avatares/bola-futebol.webp','img/avatares/caveira-romu.webp','img/avatares/celular.webp','img/avatares/comunicacoes-homem.webp','img/avatares/comunicacoes-mulher.webp','img/avatares/faca-na-caveira.webp','img/avatares/guarda-municipal-homem.webp','img/avatares/guarda-municipal-mulher.webp','img/avatares/maria-da-penha-homem.webp','img/avatares/maria-da-penha-mulher.webp','img/avatares/meio-ambiente-homem.webp','img/avatares/meio-ambiente-mulher.webp','img/avatares/peteca.webp','img/avatares/pistola-rosa.webp','img/avatares/pistola.webp','img/avatares/policial-municipal-homem.webp','img/avatares/policial-municipal-mulher.webp','img/avatares/protecao-social-homem.webp','img/avatares/protecao-social-mulher.webp','img/avatares/roda.webp','img/avatares/romu-homem.webp','img/avatares/romu-k9-homem.webp','img/avatares/romu-k9-mulher.webp','img/avatares/romu-mulher.webp','img/avatares/ronda-escolar-homem.webp','img/avatares/ronda-escolar-mulher.webp','img/avatares/sirene.webp','img/avatares/spray-pimenta.webp','img/avatares/taser.webp','img/avatares/tonfa.webp','img/avatares/transito-homem.webp','img/avatares/transito-mulher.webp','img/avatares/guerreiro-anime.webp','img/avatares/ninja.webp','img/avatares/pirata.webp','img/avatares/garota-magica.webp','img/avatares/monstrinho.webp','img/avatares/heroi-aranha.webp','img/icones/funcoes.webp','img/icones/notificacoes.webp','img/icones/bloqueio.webp','img/icones/descanso.webp','img/icones/feriados.webp','img/icones/suporte.webp','img/banners/viatura-noite.webp','img/banners/romu-operacao.webp','img/banners/transito.webp','img/banners/ronda-escolar.webp','img/banners/campos-amanhecer.webp','img/banners/guerreiro-anime.webp','img/banners/ninja.webp','img/banners/pirata.webp','img/icones/nome.webp','img/icones/avatar.webp','img/icones/banner.webp','img/icones/aparencia.webp','img/banners/campos-noite.webp','img/banners/romu-k9.webp','img/banners/maria-da-penha.webp','img/banners/meio-ambiente.webp','img/banners/banda-guarda.webp','img/icones/normal.webp','img/icones/ras.webp','img/icones/ras.webp?v=155','img/icones/compulsorio.webp','img/icones/conflito.webp','img/icones/feriado.webp','img/icones/possivel-ras.webp','img/icones/marcacao-ras.webp','img/icones/whatsapp.webp','img/icones/equipe.webp','img/icones/realizado.webp','img/icones/exportar.webp','img/icones/anotar.webp','img/icones/duplicar.webp','img/icones/editar.webp','img/icones/excluir.webp','img/icones/leitura.webp','img/icones/virar-ras.webp','img/icones/alarmes.webp','img/icones/planejar-ras.webp','img/icones/local.webp','img/icones/neste-dia.webp','img/icones/treino.webp','img/icones/medico.webp','img/icones/curso.webp','img/icones/outros.webp','img/icones/troca.webp','img/icones/calendario.webp','img/icones/horario.webp','img/icones/salvar.webp','img/icones/transito.webp','img/icones/transito.webp?v=155','img/icones/valor.webp','img/icones/meta.webp','img/icones/total.webp','img/icones/total.webp?v=155','img/icones/previsto.webp','img/icones/previsto.webp?v=155','img/icones/horas.webp','img/icones/horas.webp?v=155','img/icones/comparativo.webp','img/icones/pagamento.webp','img/icones/cofrinho.webp','img/icones/inicio.webp','img/icones/plantoes.webp','img/icones/vencimentos.webp','img/icones/vencimentos.webp?v=155','img/icones/livro.webp','img/icones/pre-tro.webp','img/icones/backup.webp','img/icones/configuracoes.webp','img/icones/base.webp?v=155','img/icones/risco.webp?v=155','img/icones/previdencia.webp?v=155','img/icones/noturno.webp?v=155','img/icones/vale.webp?v=155','img/icones/liquido.webp?v=155','img/icones/desconto.webp?v=155','img/icones/lancamento.webp?v=155','img/icones/corte-ras.webp?v=155','img/icones/meus-valores.webp?v=155'];
/* ---------- cache (v7.3): abertura rápida sem prender o usuário em versão velha ----------
   Fluxo de atualização: o navegador busca sw.js novo; no install, o precache tolerante
   baixa HTML + assets ?v= novos para o cache novo (um asset falhando não derruba os demais);
   skipWaiting + activate apagam os caches antigos e assumem as páginas abertas.
   Na navegação, rede primeiro com teto de espera: se a rede demorar >2,8s e houver HTML
   em cache, abre do cache e a rede atualiza o cache em segundo plano para a próxima abertura.
   Assets versionados (?v=) e imagens são cache-first: a URL muda a cada versão, então o
   conteúdo daquela URL nunca muda — esperar a rede por eles só atrasava a abertura na rua.
   Sem versão mista: HTML e assets ?v= entram juntos no precache do SW novo; se um asset
   faltar no precache, o cache-first cai para a rede na primeira vez que ele for pedido. */
self.addEventListener('install',e=>{
  e.waitUntil(caches.open(CACHE)
    .then(c=>Promise.allSettled(SHELL.map(u=>c.add(u).catch(err=>console.warn('precache falhou:',u,err)))))
    .then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
const NAV_TIMEOUT=2800;
function putCache(req,res){
  if(!res||!res.ok)return;
  const c=res.clone();
  caches.open(CACHE).then(x=>x.put(req,c)).catch(()=>{})}
self.addEventListener('fetch',e=>{
  const req=e.request;
  if(req.method!=='GET')return;
  const url=new URL(req.url);
  if(url.origin!==location.origin)return;
  if(req.mode==='navigate'){
    const network=fetch(req).then(r=>{putCache('index.html',r);return r});
    e.waitUntil(network.catch(()=>{}));
    e.respondWith(Promise.race([
      network.catch(()=>null),
      new Promise(res=>setTimeout(()=>res(null),NAV_TIMEOUT))
    ]).then(r=>r||caches.match('index.html').then(m=>m||network)));
    return}
  const versioned=url.searchParams.has('v')||/\.(?:webp|png|svg|ico|webmanifest)$/.test(url.pathname);
  if(versioned){
    e.respondWith(caches.match(req).then(m=>m||fetch(req).then(r=>{putCache(req,r);return r})));
    return}
  /* demais GETs da mesma origem: cache primeiro, rede atualiza em segundo plano */
  const network=fetch(req).then(r=>{putCache(req,r);return r});
  e.waitUntil(network.catch(()=>{}));
  e.respondWith(caches.match(req).then(m=>m||network));
});

/* ---------- lembretes por push (v6.7): o texto é montado aqui, com os dados do aparelho ---------- */
const KIND={
  normal:['Plantão GCM','Seu plantão'],ras:['RAS','Seu RAS'],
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
    /* estado ainda não migrado (push antes de abrir a v8.5): 'especial' = RAS compulsório */
    return{kind:s.type==='especial'?'ras':s.type,compulsorio:s.type==='especial'||(s.type==='ras'&&!!s.compulsorio),date:s.date,start:s.start,end:s.end,location:s.location,notes:s.notes}}
  const m=((st&&st.settings&&st.settings.rasAgenda)||[]).find(x=>x.id===k);
  return m?{kind:'agenda',date:m.date,start:m.time}:null}
function reminderText(st,msg){
  if(msg.test)return['Plantões GCM','Notificações funcionando neste aparelho.'];
  const e=findEvent(st,msg.k),ms=e&&localMs(e.date,e.start);
  /* excluído, cancelado ou alterado sem o servidor saber */
  if(!e||ms-msg.lead*60000!==msg.at)return['Plantões GCM','Sua agenda mudou. Abra o app para conferir.'];
  const [baseName,baseMine]=KIND[e.kind]||KIND.outros,time=hhmm(e.start);
  const name=e.compulsorio?baseName+' compulsório':baseName,mine=e.compulsorio?baseMine+' compulsório':baseMine;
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
