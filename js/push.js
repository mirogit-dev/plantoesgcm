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

/* ---------- card nas Configurações ---------- */
function pushSummary(){
 const l=pushList();
 if(l.length)return `Ativadas neste aparelho. ${l.length} lembrete(s) programado(s). Próximo aviso: ${fmtDT(l[0].at)}.`;
 return 'Ativadas neste aparelho. Nenhum aviso a programar: não há evento previsto cujo horário de aviso ainda vá chegar (um evento que começa em menos de 1 hora, por exemplo, já não recebe aviso).'}
function paintNotify(msg){
 const supported=pushSupported(),denied=supported&&Notification.permission==='denied';
 const on=supported&&!!PUSH_SERVER&&notifyCfg().on&&Notification.permission==='granted';
 let short='desativadas',text='Notificações desativadas neste aparelho.';
 if(!supported){short='sem suporte neste navegador';text='Este navegador não tem suporte a notificações. No iPhone, adicione o app à tela inicial e abra por lá.'}
 else if(!PUSH_SERVER){short='indisponíveis';text='O servidor de lembretes ainda não foi configurado.'}
 else if(denied){short='bloqueadas no navegador';text='As notificações estão bloqueadas. Libere nas permissões do site, no navegador, e volte aqui.'}
 else if(on){const next=pushList()[0];
  short=pushError?'ativadas, agenda não enviada':next?`ativadas, próximo aviso ${fmtDate(isoDate(new Date(next.at))).slice(0,5)} às ${fmtTime(next.at)}`:'ativadas, nenhum aviso programado';
  text=pushError?`Ativadas, mas a agenda ainda não foi enviada: ${pushError}`:pushSummary()}
 $('sumNotify').textContent=`Notificações: ${short}`;
 $('ntStatus').textContent=msg||text;
 const usable=supported&&!!PUSH_SERVER&&!denied;
 $('ntOn').classList.toggle('hidden',!usable||on);$('ntTest').classList.toggle('hidden',!on);$('ntOff').classList.toggle('hidden',!on)}
function fillNotify(){PUSH_LEADS.forEach(([k])=>{$('nt_'+k).checked=notifyCfg()[k]})}
(function(){
 PUSH_LEADS.forEach(([k])=>{const el=$('nt_'+k);el.onchange=()=>{state.settings.notify={...notifyCfg(),[k]:el.checked};save();paintNotify()}});
 const run=(btn,fn,done)=>{$(btn).onclick=async()=>{$(btn).disabled=true;let msg='';
  try{await fn();msg=done}catch(e){msg=e.message||'Não foi possível concluir. Confira a internet.'}
  $(btn).disabled=false;paintNotify(msg)}};
 run('ntOn',pushEnable,'');
 run('ntTest',async()=>{await pushSync(true);if(pushError)throw Error(pushError);const sub=await pushSubscription(false);if(!sub)throw Error('Aparelho não registrado. Desative e ative de novo.');await pushApi('/test',{endpoint:sub.endpoint})},'Teste enviado. A notificação deve chegar em alguns segundos.');
 run('ntOff',async()=>{state.settings.notify={...notifyCfg(),on:false};save();clearTimeout(pushTimer);await pushSync();if(pushError)throw Error(pushError)},'');
})();
