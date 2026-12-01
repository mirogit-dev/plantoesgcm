'use strict';
/* ---------- ponte com o app Android (Capacitor). No navegador comum nada disto roda. ---------- */
const NATIVE=!!(window.Capacitor&&typeof Capacitor.isNativePlatform==='function'&&Capacitor.isNativePlatform());
const NP=n=>(window.Capacitor&&Capacitor.Plugins&&Capacitor.Plugins[n])||null;
/* salvar/compartilhar arquivos (backup .json, calendário .ics) */
async function nativeSave(blob,name,mime){
 try{const FS=NP('Filesystem'),SH=NP('Share');if(!FS||!SH)throw new Error('plugin');
  const b64=await new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(String(r.result).split(',')[1]);r.onerror=no;r.readAsDataURL(blob)});
  const w=await FS.writeFile({path:name,data:b64,directory:'CACHE'});
  await SH.share({title:name,files:[w.uri],dialogTitle:'Salvar ou enviar arquivo'});return true}
 catch(e){if(e&&/cancel/i.test(String(e.message||e)))return true;toast('Não foi possível salvar o arquivo neste aparelho.');return false}}
/* impressão (o WebView do Android não tem window.print) */
if(NATIVE){const P=window.Capacitor.registerPlugin?Capacitor.registerPlugin('PrintPlugin'):NP('PrintPlugin');
 window.print=()=>{const land=[...document.querySelectorAll('style')].some(x=>/landscape/.test(x.textContent||''));P.print({name:document.title||'Plantões GCM',landscape:land}).catch(()=>toast('Não foi possível abrir a impressão.'))}}
/* alarme nativo: agenda notificações exatas no Android, funcionam com o app fechado */
const NA={sig:'',busy:false,ready:false};
const naId=s=>{let h=0;const k=s.id+'|'+shiftInterval(s).start;for(let i=0;i<k.length;i++)h=(h*31+k.charCodeAt(i))|0;return Math.abs(h)%2147483000+1};
async function nativeAlarmPerm(ask){const LN=NP('LocalNotifications');if(!LN)return 'unsupported';
 try{let p=await LN.checkPermissions();if(p.display!=='granted'&&ask)p=await LN.requestPermissions();return p.display}catch(e){return 'error'}}
async function nativeAlarmSync(force){
 if(!NATIVE||NA.busy)return;const LN=NP('LocalNotifications');if(!LN)return;
 const on=!!state.settings.alarmOn,lead=Number(state.settings.alarmLead)||90,now=Date.now();
 const due=on?state.shifts.filter(s=>isBlocking(s)&&s.status==='Previsto'&&shiftInterval(s).start-lead*MIN>now+5000).sort((a,b)=>shiftInterval(a).start-shiftInterval(b).start).slice(0,100):[];
 const sig=on+'|'+lead+'|'+due.map(s=>naId(s)+':'+shiftInterval(s).start+':'+s.type+':'+(s.location||'')).join(',');
 if(!force&&sig===NA.sig)return;NA.busy=true;
 try{
  if(!NA.ready){try{await LN.createChannel({id:'plantoes',name:'Alarme de plantão',description:'Avisos antes do início do plantão',importance:5,visibility:1,vibration:true,lights:true})}catch(e){}NA.ready=true}
  const pend=await LN.getPending();if(pend&&pend.notifications&&pend.notifications.length)await LN.cancel({notifications:pend.notifications.map(n=>({id:n.id}))});
  if(on&&due.length){const perm=await nativeAlarmPerm(false);if(perm!=='granted'){NA.sig='';NA.busy=false;return}
   try{const ex=await LN.checkExactNotificationSetting();if(ex&&ex.exact_alarm==='denied'&&!NA.askedExact){NA.askedExact=true;toast('Permita “alarmes e lembretes” para o aviso tocar na hora certa.');await LN.changeExactNotificationSetting()}}catch(e){}
   await LN.schedule({notifications:due.map(s=>{const x=shiftInterval(s),t=TYPES[s.type],loc=s.location?' · '+s.location:'';
    return{id:naId(s),title:`⏰ Plantão em ${fmtLead(lead)}`,body:`${t.label} · ${s.start}–${s.end}${loc}`,channelId:'plantoes',schedule:{at:new Date(x.start-lead*MIN),allowWhileIdle:true},autoCancel:true}})})}
  NA.sig=sig}catch(e){NA.sig=''}
 NA.busy=false}
if(NATIVE){setInterval(()=>nativeAlarmSync(false),30000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)nativeAlarmSync(false)});window.addEventListener('load',()=>setTimeout(()=>nativeAlarmSync(true),1500))}
