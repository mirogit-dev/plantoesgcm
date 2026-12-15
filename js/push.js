'use strict';
/* ---------- notificações e lembretes (v6.7) ----------
   Os dados continuam no aparelho. Ao servidor vão só a inscrição push e, para cada lembrete,
   o código do evento, a antecedência e o horário. O texto é montado pelo sw.js.
   Preferências em settings.notify = {on,h24,h12,h1}. */

/* endereço do Worker (push-server/LEIAME.md). Vazio = recurso ainda não configurado. */
const PUSH_SERVER=(window.GCM_PUSH_SERVER||'https://plantoes-push.escreva-pablo.workers.dev').replace(/\/+$/,'');
const PUSH_LEADS=[['h24',1440,'24 horas antes'],['h12',720,'12 horas antes'],['h1',60,'1 hora antes']];
const PUSH_MARK='gcm_push_sync';
let pushTimer=null,pushChain=Promise.resolve(),pushError='';

const notifyCfg=()=>({on:false,h24:true,h12:true,h1:true,...(state.settings.notify||{})});
const pushSupported=()=>'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window;

/* lembretes futuros: mesma regra para plantões, RAS, cursos, outros e agendamentos de RAS */
function pushList(){
 const now=Date.now(),cfg=notifyCfg(),out=[];
 const events=state.shifts.filter(s=>s.status==='Previsto'&&!isCededShift(s)).map(s=>({k:s.id,start:shiftInterval(s).start}))
  .concat(getAg().map(m=>({k:m.id,start:agMs(m)})));
 for(const e of events)for(const [key,lead] of PUSH_LEADS){const at=e.start-lead*MIN;if(cfg[key]&&at>now&&at<now+125*DAY)out.push({k:e.k,lead,at,exp:e.start})}
 return out.sort((a,b)=>a.at-b.at).slice(0,400)}

async function pushApi(path,body){
 const r=await fetch(PUSH_SERVER+path,body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),keepalive:true}:undefined);
 const data=await r.json().catch(()=>({}));
 if(!r.ok)throw Error(data.error||'O servidor de lembretes não respondeu.');
 return data}
const keyBytes=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
async function pushSubscription(create){
 const reg=await navigator.serviceWorker.ready;let sub=await reg.pushManager.getSubscription();
 if(!sub&&create){const {key}=await pushApi('/key');sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:keyBytes(key)})}
 return sub}
const pushMark=v=>{try{if(v===undefined)return localStorage.getItem(PUSH_MARK);v?localStorage.setItem(PUSH_MARK,v):localStorage.removeItem(PUSH_MARK)}catch(e){}return null};

async function pushUnsubscribe(){
 const sub=await pushSubscription(false);if(!sub)return;
 await pushApi('/unsubscribe',{endpoint:sub.endpoint});await sub.unsubscribe();pushMark('')}

/* envia a agenda de lembretes; só repete quando algo mudou (ou uma vez por dia) */
async function pushSyncNow(force){
 if(!PUSH_SERVER||!pushSupported()||saveBlocked)return;
 if(!notifyCfg().on)return pushUnsubscribe();
 if(Notification.permission!=='granted')return;
 const sub=await pushSubscription(true),list=pushList(),mark=hash53(sub.endpoint+stable(list)+isoDate(new Date()));
 if(!force&&mark===pushMark())return;
 await pushApi('/sync',{subscription:sub.toJSON(),reminders:list});pushMark(mark)}
function pushSync(force){
 pushChain=pushChain.then(()=>pushSyncNow(force)).then(()=>{pushError=''}).catch(e=>{pushError=e.message||'Sem conexão.'});
 return pushChain}
/* chamado a cada gravação (storage.js) */
function pushSchedule(){clearTimeout(pushTimer);pushTimer=setTimeout(()=>pushSync(),600)}
function pushStart(){
 pushSync();
 window.addEventListener('online',()=>pushSync());
 document.addEventListener('visibilitychange',()=>pushSync())}

async function pushEnable(){
 const perm=Notification.permission==='default'?await Notification.requestPermission():Notification.permission;
 if(perm!=='granted')throw Error('A permissão de notificações não foi concedida.');
 await pushSubscription(true);
 state.settings.notify={...notifyCfg(),on:true};save();clearTimeout(pushTimer);
 await pushSync(true);if(pushError)throw Error(pushError)}

/* ---------- tela ---------- */
function pushSummary(){
 const l=pushList();
 if(l.length)return `Ativadas neste aparelho. ${l.length} lembrete(s) programado(s). Próximo aviso: ${fmtDT(l[0].at)}.`;
 return 'Ativadas neste aparelho. Nenhum aviso a programar: não há evento previsto cujo horário de aviso ainda vá chegar (um evento que começa em menos de 1 hora, por exemplo, já não recebe aviso).'}
function openNotifications(){
 const close=openModal(`<div class="modal-head"><h2>🔔 Notificações e Lembretes</h2><button class="icon-btn" id="ntClose" aria-label="Fechar">×</button></div>
 <div class="notice" style="margin-top:0" id="ntStatus" aria-live="polite">Verificando…</div>
 <div class="form-layout">${PUSH_LEADS.map(([k,,label])=>`<div class="form-group full"><label style="display:flex;gap:9px;align-items:center;font-weight:500"><input id="nt_${k}" type="checkbox" style="width:auto"> Avisar ${label}</label></div>`).join('')}
 <div class="form-group full"><span class="hint">Vale para plantões, RAS, RAS Especial, cursos, outros compromissos e agendamentos de RAS. Precisa de internet, e a economia de bateria do celular pode atrasar o aviso.</span></div></div>
 <div class="form-actions"><button class="btn primary hidden" id="ntOn">Ativar notificações</button><button class="btn hidden" id="ntTest">Testar notificação</button><button class="btn danger hidden" id="ntOff">Desativar</button></div>`);
 $('ntClose').onclick=close;
 PUSH_LEADS.forEach(([k])=>{const el=$('nt_'+k);el.checked=notifyCfg()[k];el.onchange=()=>{state.settings.notify={...notifyCfg(),[k]:el.checked};save()}});
 const paint=async msg=>{
  const box=$('ntStatus');if(!box)return;
  let on=false,text=msg||'';
  if(!pushSupported())text='Este navegador não tem suporte a notificações. No iPhone, adicione o app à tela inicial e abra por lá.';
  else if(!PUSH_SERVER)text='O servidor de lembretes ainda não foi configurado.';
  else if(Notification.permission==='denied')text='As notificações estão bloqueadas. Libere nas permissões do site, no navegador, e volte aqui.';
  else{
   on=notifyCfg().on&&Notification.permission==='granted';
   if(!text)text=!on?'Notificações desativadas neste aparelho.':pushError?`Ativadas, mas a agenda ainda não foi enviada: ${pushError}`:pushSummary()}
  if(!$('ntStatus'))return;
  box.textContent=text;
  const usable=pushSupported()&&!!PUSH_SERVER&&Notification.permission!=='denied';
  $('ntOn').classList.toggle('hidden',!usable||on);$('ntTest').classList.toggle('hidden',!on);$('ntOff').classList.toggle('hidden',!on)};
 const run=(btn,fn,done)=>{$(btn).onclick=async()=>{$(btn).disabled=true;let msg='';
  try{await fn();msg=done}catch(e){msg=e.message||'Não foi possível concluir. Confira a internet.'}
  if($(btn))$(btn).disabled=false;paint(msg)}};
 run('ntOn',pushEnable,'');
 run('ntTest',async()=>{await pushSync(true);if(pushError)throw Error(pushError);const sub=await pushSubscription(false);if(!sub)throw Error('Aparelho não registrado. Desative e ative de novo.');await pushApi('/test',{endpoint:sub.endpoint})},'Teste enviado. A notificação deve chegar em alguns segundos.');
 run('ntOff',async()=>{state.settings.notify={...notifyCfg(),on:false};save();clearTimeout(pushTimer);await pushSync();if(pushError)throw Error(pushError)},'');
 (notifyCfg().on?pushSync():Promise.resolve()).then(()=>paint())}
