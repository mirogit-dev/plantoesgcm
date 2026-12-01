'use strict';
/* ---------- alarme do plantão: aviso com o app aberto + calendário (.ics) ---------- */
const LEADS=[[30,'30 minutos'],[60,'1 hora'],[90,'1h30'],[120,'2 horas'],[180,'3 horas']];
const fmtLead=m=>m<60?`${m} min`:(m%60?`${Math.floor(m/60)}h${pad(m%60)}`:`${m/60}h`);
let actx=null,alarmLines=[];
function unlockAudio(){try{const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;actx=actx||new AC();if(actx.state==='suspended')actx.resume()}catch(e){}}
function beep(){
 if(actx){try{const t0=actx.currentTime;for(let i=0;i<6;i++){const o=actx.createOscillator(),g=actx.createGain(),t=t0+i*.35;o.type='square';o.frequency.value=i%2?880:660;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.25,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+.3);o.connect(g);g.connect(actx.destination);o.start(t);o.stop(t+.32)}}catch(e){}}
 try{if(navigator.vibrate)navigator.vibrate([300,150,300,150,500])}catch(e){}}
function askNotif(){try{if(typeof Notification==='undefined')return Promise.resolve('unsupported');if(Notification.permission!=='default')return Promise.resolve(Notification.permission);return Promise.resolve(Notification.requestPermission())}catch(e){return Promise.resolve('error')}}
function notify(title,body,tag){
 if(NATIVE)return;
 try{if(typeof Notification==='undefined'||Notification.permission!=='granted')return;
  const opt={body,tag,icon:'icons/icon-192.png',badge:'icons/icon-192.png',requireInteraction:true,vibrate:[300,150,300,150,500]};
  if(navigator.serviceWorker&&navigator.serviceWorker.getRegistration)navigator.serviceWorker.getRegistration().then(r=>{if(r)r.showNotification(title,opt);else new Notification(title,opt)}).catch(()=>{});
  else new Notification(title,opt)}catch(e){}}
function showAlarmBar(lines){const b=$('alarmBar');alarmLines=[...alarmLines,...lines].slice(-3);
 b.innerHTML=`<div style="flex:1">${alarmLines.map(l=>`<div>${esc(l)}</div>`).join('')}</div><button class="btn small" type="button" id="alarmOk">OK</button>`;b.classList.remove('hidden');$('alarmOk').onclick=()=>{alarmLines=[];b.classList.add('hidden')}}
async function testAlarm(){unlockAudio();if(NATIVE){const p=await nativeAlarmPerm(true);if(p!=='granted'){toast('Permita as notificações do app nas configurações do Android.');return}const LN=NP('LocalNotifications');try{await LN.createChannel({id:'plantoes',name:'Alarme de plantão',description:'Avisos antes do início do plantão',importance:5,visibility:1,vibration:true,lights:true})}catch(e){}await LN.schedule({notifications:[{id:1,title:'⏰ Teste de alarme',body:'Assim o aviso aparece antes do seu plantão.',channelId:'plantoes',schedule:{at:new Date(Date.now()+5000),allowWhileIdle:true}}]});toast('Teste em 5 segundos. Pode bloquear a tela para conferir.');return}askNotif().then(p=>{beep();notify('⏰ Teste de alarme','Assim o aviso vai aparecer antes do seu plantão.','teste');showAlarmBar(['⏰ Teste de alarme: assim o aviso aparece na tela.']);
 if(p!=='granted')toast(p==='unsupported'?'Este navegador não mostra notificações: o aviso será sonoro e na tela.':'Notificações bloqueadas: libere nas configurações do navegador. O aviso será sonoro e na tela.')})}
const alarmKey=(s,lead)=>`${s.id}|${shiftInterval(s).start}|${lead}`;
function readDone(){try{return JSON.parse(localStorage.getItem('gcm_alarm_done_v1')||'{}')||{}}catch(e){return{}}}
function writeDone(o){try{const cut=Date.now()-3*DAY;for(const k of Object.keys(o))if(o[k]<cut)delete o[k];localStorage.setItem('gcm_alarm_done_v1',JSON.stringify(o))}catch(e){}}
function dueAlarms(now){const lead=Number(state.settings.alarmLead)||90,done=readDone();
 return state.shifts.filter(s=>{if(!isBlocking(s)||s.status!=='Previsto')return false;const st=shiftInterval(s).start;return now<st&&now>=st-lead*MIN&&!done[alarmKey(s,lead)]})}
function tickAlarms(){
 if(!state.settings.alarmOn)return;const now=Date.now(),due=dueAlarms(now);if(!due.length)return;
 const lead=Number(state.settings.alarmLead)||90,done=readDone();due.forEach(s=>{done[alarmKey(s,lead)]=now});writeDone(done);
 const lines=sortedShifts(due).map(s=>{const x=shiftInterval(s),mins=Math.max(1,Math.round((x.start-now)/MIN)),loc=s.location?' · '+s.location:'';
  notify(`⏰ Plantão em ${fmtLead(mins)}`,`${TYPES[s.type].label} · ${s.start}–${s.end}${loc}`,alarmKey(s,lead));
  return `${TYPES[s.type].icon} Plantão às ${s.start}${loc} — começa em ${fmtLead(mins)}`});
 showAlarmBar(lines);beep()}
/* calendário nativo (.ics com VALARM) */
const icsEsc=s=>String(s==null?'':s).replace(/\\/g,'\\\\').replace(/;/g,'\\;').replace(/,/g,'\\,').replace(/\r?\n/g,'\\n');
const icsDT=ms=>{const d=new Date(ms);return `${d.getUTCFullYear()}${pad(d.getUTCMonth()+1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}00Z`};
function icsFold(line){const enc=new TextEncoder();let out='',cur='',len=0;for(const ch of line){const b=enc.encode(ch).length;if(len+b>73){out+=cur+'\r\n ';cur='';len=1}cur+=ch;len+=b}return out+cur}
function buildIcs(list){
 const lead=Number(state.settings.alarmLead)||90,stamp=icsDT(Date.now()),seq=Math.floor(Date.now()/1000),trig=`-PT${Math.floor(lead/60)?Math.floor(lead/60)+'H':''}${lead%60?lead%60+'M':''}`;
 const L=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Plantoes GCM//PT-BR//','CALSCALE:GREGORIAN'];
 for(const s of list){const x=shiftInterval(s),t=TYPES[s.type],team=cleanTeam(s.team);
  const desc=[`Tipo: ${t.label}`,team.length?'Grupamento: '+team.map(n=>'GCM '+n).join(', '):'',s.notes?(s.notes.length>500?s.notes.slice(0,500).replace(/\s+\S*$/,'')+'…':s.notes):''].filter(Boolean).join('\n');
  L.push('BEGIN:VEVENT',`UID:${s.id}@plantoes-gcm`,`DTSTAMP:${stamp}`,`SEQUENCE:${seq}`,`DTSTART:${icsDT(x.start)}`,`DTEND:${icsDT(x.end)}`,`SUMMARY:${icsEsc(`${t.icon} ${t.label}${s.description?' · '+s.description:''}${isSwapShift(s)?' · troca com '+(s.swapWith||'colega'):''}`)}`);
  if(s.location)L.push(`LOCATION:${icsEsc(s.location)}`);
  L.push(`DESCRIPTION:${icsEsc(desc)}`,'STATUS:CONFIRMED','TRANSP:OPAQUE','BEGIN:VALARM','ACTION:DISPLAY',`DESCRIPTION:${icsEsc(`${t.label}${isSwapShift(s)?' · troca com '+(s.swapWith||'colega'):''} começa em ${fmtLead(lead)}`)}`,`TRIGGER:${trig}`,'END:VALARM','END:VEVENT')}
 L.push('END:VCALENDAR');return L.map(icsFold).join('\r\n')+'\r\n'}
function deliverIcs(text,name,n){
 const blob=new Blob([text],{type:'text/calendar;charset=utf-8'});
 const ios=/iPhone|iPad|iPod/.test(navigator.userAgent||'')||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
 function dl(){if(NATIVE){nativeSave(blob,name);return}const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),4000);toast(n>1?`Arquivo com ${n} plantões baixado. Toque nele para adicionar ao calendário (o alarme vai junto).`:'Arquivo baixado. Toque nele para adicionar ao calendário (o alarme vai junto).')}
 if(ios&&navigator.canShare&&typeof File==='function'){try{const f=new File([blob],name,{type:'text/calendar'});if(navigator.canShare({files:[f]})){navigator.share({files:[f],title:'Plantões GCM'}).catch(e=>{if(!e||e.name!=='AbortError')dl()});toast('Na lista de compartilhamento, escolha “Calendário”.');return}}catch(e){}}
 dl()}
function exportIcs(list,name){const l=list.filter(Boolean);if(!l.length){toast('Nenhum plantão previsto para enviar ao calendário.');return}deliverIcs(buildIcs(l),name,l.length)}
document.addEventListener('pointerdown',unlockAudio,{passive:true});
document.addEventListener('visibilitychange',()=>{if(!document.hidden){unlockAudio();tickAlarms()}});
setInterval(tickAlarms,20000);
$('icsAll').onclick=()=>exportIcs(sortedShifts(state.shifts.filter(s=>isBlocking(s)&&s.status==='Previsto'&&shiftInterval(s).end>Date.now())),'plantoes-previstos.ics');

