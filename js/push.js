'use strict';
/* ---------- notificações e lembretes (v6.7) ----------
   Os dados continuam no aparelho. Ao servidor vão só a inscrição push e, para cada lembrete,
   o código do evento, a antecedência e o horário. O texto é montado pelo sw.js.
   Preferências em settings.notify = {on,h24,h12,h1}. */

/* endereço do Worker (push-server/LEIAME.md). Vazio = recurso ainda não configurado. */
const PUSH_SERVER=(window.GCM_PUSH_SERVER||'https://plantoes-push.escreva-pablo.workers.dev').replace(/\/+$/,'');
const PUSH_LEADS=[['h24',1440,'24 horas antes'],['h12',720,'12 horas antes'],['h1',60,'1 hora antes']];
const PUSH_MARK='gcm_push_sync',PUSH_OK='gcm_push_ok',PUSH_SECRET='gcm_push_secret',PUSH_PENDING='gcm_push_pending';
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

const pushStore=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);v?localStorage.setItem(k,v):localStorage.removeItem(k)}catch(e){}return null};
/* segredo deste aparelho: o servidor só aceita alterações da inscrição com ele */
let secretMem='';
function pushSecret(){
 let s=pushStore(PUSH_SECRET)||secretMem;
 if(!s){s=[...crypto.getRandomValues(new Uint8Array(24))].map(b=>b.toString(16).padStart(2,'0')).join('');pushStore(PUSH_SECRET,s)}
 return secretMem=s}
async function pushApi(path,body){
 const opt=body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...body,secret:body.secret||pushSecret()}),keepalive:true}:{};
 if(typeof AbortSignal!=='undefined'&&AbortSignal.timeout)opt.signal=AbortSignal.timeout(10000);
 const r=await fetch(PUSH_SERVER+path,opt);
 const data=await r.json().catch(()=>({}));
 if(!r.ok){const e=Error(data.error||'O servidor de lembretes não respondeu.');e.status=r.status;throw e}
 return data}
const keyBytes=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
async function pushSubscription(create){
 const reg=await navigator.serviceWorker.ready;let sub=await reg.pushManager.getSubscription();
 if(!sub&&create){const {key}=await pushApi('/key');sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:keyBytes(key)})}
 return sub}
/* se a chave do servidor mudou (banco recriado), faz a inscrição de novo */
async function pushCheckKey(sub){
 const used=sub.options&&sub.options.applicationServerKey;if(!used)return sub;
 const {key}=await pushApi('/key'),now=keyBytes(key),old=new Uint8Array(used);
 if(now.length===old.length&&now.every((b,i)=>b===old[i]))return sub;
 await sub.unsubscribe();return pushSubscription(true)}

/* avisa o servidor sobre inscrições desativadas sem internet */
async function pushFlushPending(){
 const raw=pushStore(PUSH_PENDING);if(!raw||!PUSH_SERVER)return;
 try{await pushApi('/unsubscribe',JSON.parse(raw))}catch(e){if(e.status!==403)return}
 pushStore(PUSH_PENDING,'')}
/* primeiro no aparelho (para de receber na hora), depois no servidor */
async function pushUnsubscribe(){
 const sub=await pushSubscription(false);
 if(sub){pushStore(PUSH_PENDING,JSON.stringify({endpoint:sub.endpoint,secret:pushSecret()}));await sub.unsubscribe();pushStore(PUSH_MARK,'');pushStore(PUSH_OK,'')}
 await pushFlushPending()}
/* "Limpar todos os dados": espera a fila, desinscreve e avisa o servidor (flush) e só então apaga
   todas as chaves gcm_push_* — inclusive o segredo, também da memória, p/ não ressuscitar no próximo uso.
   Sem internet o flush não confirma, mas a inscrição local já morreu e as chaves saem mesmo assim (wipe é wipe). */
async function pushWipe(){
 clearTimeout(pushTimer);
 try{await pushChain;if(pushSupported()&&PUSH_SERVER)await pushUnsubscribe()}catch(e){}
 [PUSH_MARK,PUSH_OK,PUSH_SECRET,PUSH_PENDING].forEach(k=>pushStore(k,''));
 secretMem='';pushError=''}

/* envia a agenda de lembretes; só repete quando algo mudou (ou uma vez por dia) */
async function pushSyncNow(force){
 if(!PUSH_SERVER||!pushSupported()||saveBlocked)return;
 if(!notifyCfg().on)return pushUnsubscribe();
 if(Notification.permission!=='granted')return;
 await pushFlushPending();
 let sub=await pushSubscription(true);
 sub=await pushCheckKey(sub);/* chave do servidor conferida ANTES do atalho do mark: se ela rotacionou, a inscrição é refeita mesmo sem nada ter mudado na agenda */
 const list=pushList(),sig=ep=>hash53(ep+stable(list)+isoDate(new Date()));
 if(!force&&sig(sub.endpoint)===pushStore(PUSH_MARK))return;
 const send=()=>pushApi('/sync',{subscription:sub.toJSON(),reminders:list});
 let res;
 try{res=await send()}
 catch(e){if(e.status!==403)throw e;await sub.unsubscribe();sub=await pushSubscription(true);res=await send()} /* segredo perdido: nova inscrição */
 pushStore(PUSH_MARK,sig(sub.endpoint));/* mark calculado com a inscrição final, depois de qualquer troca */
 pushStore(PUSH_OK,JSON.stringify({at:Date.now(),count:Number.isInteger(res.count)?res.count:list.length}))}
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
 let ok=null;try{ok=JSON.parse(pushStore(PUSH_OK))}catch(e){}
 if(l.length)return `Ativadas neste aparelho. ${ok?`O servidor confirmou ${ok.count} lembrete(s) em ${fmtDT(ok.at)}`:`${l.length} lembrete(s) aguardando confirmação do servidor`}. Próximo aviso: ${fmtDT(l[0].at)}.`;
 return 'Ativadas neste aparelho. Nenhum aviso a programar: não há evento previsto cujo horário de aviso ainda vá chegar (um evento que começa em menos de 1 hora, por exemplo, já não recebe aviso).'}
function paintNotify(msg){
 const supported=pushSupported(),denied=supported&&Notification.permission==='denied',cfgOn=notifyCfg().on;
 const on=supported&&!!PUSH_SERVER&&cfgOn&&Notification.permission==='granted';
 let short='desativadas',text='Notificações desativadas neste aparelho.';
 if(!supported){short='sem suporte neste navegador';text='Este navegador não tem suporte a notificações. No iPhone, adicione o app à tela inicial e abra por lá.'}
 else if(!PUSH_SERVER){short='indisponíveis';text='O servidor de lembretes ainda não foi configurado.'}
 else if(denied){short='bloqueadas no navegador';text=cfgOn?'As notificações estão bloqueadas no navegador, então os lembretes não chegam. Libere nas permissões do site para voltar a receber — ou toque em Desativar aqui no app para apagar o registro do servidor.':'As notificações estão bloqueadas. Libere nas permissões do site, no navegador, e volte aqui.'}
 else if(on){const next=pushList()[0];
  short=pushError?'ativadas, agenda não enviada':next?`ativadas, próximo aviso ${fmtDate(isoDate(new Date(next.at))).slice(0,5)} às ${fmtTime(next.at)}`:'ativadas, nenhum aviso programado';
  text=pushError?`Ativadas, mas a agenda ainda não foi enviada: ${pushError}`:pushSummary()}
 $('sumNotify').textContent=`Notificações: ${short}`;
 $('ntStatus').textContent=msg||text;
 const usable=supported&&!!PUSH_SERVER&&!denied;
 /* Desativar aparece sempre que está ativado nas configurações — inclusive com a permissão revogada,
    para a pessoa conseguir sair pelo app e apagar o registro do servidor */
 $('ntOn').classList.toggle('hidden',!usable||on);$('ntTest').classList.toggle('hidden',!on);$('ntOff').classList.toggle('hidden',!(supported&&!!PUSH_SERVER&&cfgOn))}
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
