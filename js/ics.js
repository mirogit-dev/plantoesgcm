'use strict';
/* ---------- exportação .ics para o app Plantões GCM Alarmes ----------
   O app de alarmes lê só: UID, DTSTART (UTC), STATUS, LOCATION e a linha "Tipo:" da DESCRIPTION.
   Por isso o arquivo é enxuto: sem VALARM (o alarme é do app) e sem anotações do plantão. */
/* Contrato: escapar só na SAÍDA do .ics (UID inclusive) — id/campo com \r\n, ';' ou ',' vindo de backup antigo não injeta linha nem quebra o arquivo; a importação continua aceitando o dado como está. */
const icsEsc=s=>String(s==null?'':s).replace(/\\/g,'\\\\').replace(/;/g,'\\;').replace(/,/g,'\\,').replace(/\r?\n/g,'\\n');
const icsDT=ms=>{const d=new Date(ms);return `${d.getUTCFullYear()}${pad(d.getUTCMonth()+1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}00Z`};
function icsFold(line){const enc=new TextEncoder();let out='',cur='',len=0;for(const ch of line){const b=enc.encode(ch).length;if(len+b>73){out+=cur+'\r\n ';cur='';len=1}cur+=ch;len+=b}return out+cur}
/* partial=true: arquivo com só alguns plantões; o app de alarmes não apaga os demais */
function buildIcs(list,partial){
 const stamp=icsDT(Date.now()),seq=Math.floor(Date.now()/1000);
 const L=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Plantoes GCM//PT-BR//','CALSCALE:GREGORIAN','X-WR-CALNAME:Plantões GCM',`X-PLANTOES-VERSAO:${APP_VERSION}`];
 for(const s of list){
  if(s._ag){L.push('BEGIN:VEVENT',`UID:${icsEsc(s.id)}@plantoes-gcm`,`DTSTAMP:${stamp}`,`SEQUENCE:${seq}`,`DTSTART:${icsDT(s.ms)}`,`DTEND:${icsDT(s.ms+15*MIN)}`,`SUMMARY:${icsEsc('⏰ '+AG_TIPO)}`,`DESCRIPTION:${icsEsc('Tipo: '+AG_TIPO+'\nEntrar no sistema e agendar os dias de RAS.')}`,'STATUS:CONFIRMED','TRANSP:TRANSPARENT',`X-PLANTOES-ANTECEDENCIA:${AG_LEAD}`);if(partial)L.push('X-PLANTOES-PARCIAL:1');L.push('END:VEVENT');continue}
  const x=shiftInterval(s),t=TYPES[s.type==='especial'?'ras':s.type],team=cleanTeam(s.team),comp=isCompulsorio(s)||s.type==='especial';
  /* Tipo: continua 'RAS' (o app de alarmes lê essa linha); compulsório vai no
     título e numa linha própria da descrição, sem mudar o contrato */
  const desc=[`Tipo: ${t.label}`,comp?'Compulsório: sim':'',s.transito&&t===TYPES.ras?'Trânsito: sim':'',s.description?(s.type==='curso'?'Curso: ':isAvulso(s)?'Descrição: ':'Ordem de Serviço: ')+s.description:'',isTreino(s)?'Modalidade: '+cleanModalidade(s.modalidade):'',isMedico(s)?MEDICO_KINDS[cleanMedKind(s.medKind)]+(s.especialidade?' · '+s.especialidade:''):'',isSwapShift(s)?'Troca com '+(s.swapWith||'colega'):'',team.length?'Grupamento: '+team.map(n=>'GCM '+n).join(', '):''].filter(Boolean).join('\n');
  L.push('BEGIN:VEVENT',`UID:${icsEsc(s.id)}@plantoes-gcm`,`DTSTAMP:${stamp}`,`SEQUENCE:${seq}`,`DTSTART:${icsDT(x.start)}`,`DTEND:${icsDT(x.end)}`,`SUMMARY:${icsEsc(`${comp?'⭐ ':''}${t.icon} ${t.label}${comp?' compulsório':''}${s.description?' · '+s.description:''}`)}`);
  if(s.location)L.push(`LOCATION:${icsEsc(s.location)}`);
  L.push(`DESCRIPTION:${icsEsc(desc)}`,'STATUS:CONFIRMED','TRANSP:OPAQUE');
  if(isMedico(s)){if(cleanRemind(s.remind))L.push(`X-PLANTOES-ANTECEDENCIA:${cleanRemind(s.remind)}`)}else if(isAvulso(s))L.push(`X-PLANTOES-ANTECEDENCIA:${AG_LEAD}`);
  if(partial)L.push('X-PLANTOES-PARCIAL:1');
  L.push('END:VEVENT')}
 L.push('END:VCALENDAR');return L.map(icsFold).join('\r\n')+'\r\n'}
function deliverIcs(text,name,n){
 const blob=new Blob([text],{type:'text/calendar;charset=utf-8'});
 const mobile=/Android|iPhone|iPad|iPod/.test(navigator.userAgent||'')||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
 function dl(){if(NATIVE){nativeSave(blob,name);return}const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),4000);toast(n>1?`Arquivo com ${n} itens baixado. Abra-o no Plantões GCM Alarmes.`:'Arquivo baixado. Abra-o no Plantões GCM Alarmes.')}
 if(mobile&&navigator.canShare&&typeof File==='function'){try{const f=new File([blob],name,{type:'text/calendar'});if(navigator.canShare({files:[f]})){navigator.share({files:[f],title:'Plantões GCM'}).catch(e=>{if(!e||e.name!=='AbortError')dl()});toast('Escolha “Plantões GCM Alarmes” na lista.');return}}catch(e){}}
 dl()}
function exportIcs(list,name,partial){const l=list.filter(Boolean);if(!l.length){toast('Nada previsto para enviar ao app de alarmes.');return}deliverIcs(buildIcs(l,!!partial),name,l.length)}
$('icsAll').onclick=()=>exportIcs(sortedShifts(state.shifts.filter(s=>isBlocking(s)&&s.status==='Previsto'&&shiftInterval(s).end>Date.now())).concat(agExportList()),'plantoes-previstos.ics',false);
