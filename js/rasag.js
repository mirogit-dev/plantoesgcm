'use strict';
/* ---------- Marcação de RAS (v5.6): lembrete de quando o usuário vai marcar os dias de RAS no sistema ----------
   Guardado em settings.rasAgenda = [{id,date,time}]. NÃO é plantão: fica fora de state.shifts, então não entra em horas,
   estatísticas, planejamento, vencimentos nem na regra de intervalo. Só serve para ir ao app de alarmes (alarme 5 min antes). */
const AG_LEAD=5,AG_TIPO='Marcação de RAS';
ICONS.agras='<circle class="d" cx="12" cy="13" r="7"/><circle cx="12" cy="13" r="7"/><path d="M12 9.6V13l2.4 1.4M4.5 5.5L7.4 3M19.5 5.5L16.6 3"/>';
function getAg(){const a=Array.isArray(state.settings.rasAgenda)?state.settings.rasAgenda:[];
 return a.filter(m=>m&&typeof m.id==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(m.date)&&/^\d{2}:\d{2}$/.test(m.time))}
const agOn=ds=>getAg().filter(m=>m.date===ds).sort((a,b)=>a.time<b.time?-1:1);
const agMs=m=>{const [y,mo,d]=m.date.split('-').map(Number),[h,mi]=m.time.split(':').map(Number);return new Date(y,mo-1,d,h,mi).getTime()};
const agAlarm=m=>fmtTime(agMs(m)-AG_LEAD*MIN);
function agCard(m){const past=agMs(m)<=Date.now();
 return `<div class="ag-card"><div class="ag-h">${IMGIC('marcacao-ras')}<b>Marcação de RAS</b><span class="badge">${m.time}</span>${past?'<span class="badge warn">passou</span>':''}</div><div class="ag-s">Alarme às ${agAlarm(m)} (${AG_LEAD} min antes).</div><div class="hint">É só um lembrete: não é plantão e não entra em horas, estatísticas nem intervalos.</div><div class="s-actions">${past?'':`<button class="btn small" data-act="agics" data-id="${esc(m.id)}">${IMGIC('alarmes')}Enviar ao app de alarmes</button>`}<button class="btn small" data-act="agedit" data-id="${esc(m.id)}">${IMGIC('editar')}Editar</button><button class="btn small danger" data-act="agdel" data-id="${esc(m.id)}">${IMGIC('excluir')}Remover</button></div></div>`}
function openAgDialog(ds,id){
 const ex=id?getAg().find(m=>m.id===id):null;
 const d0=ex||{date:ds||isoDate(new Date()),time:'08:00'};
 const close=openModal(`<div class="modal-head"><h2>${IMGIC('marcacao-ras')}Marcação de RAS</h2><button class="icon-btn" id="agClose" aria-label="Fechar">×</button></div>
 <div class="hint" style="margin-bottom:12px">Marque o dia e a hora em que você vai entrar no sistema para marcar seus dias de RAS. Ao enviar ao app de alarmes, ele toca ${AG_LEAD} minutos antes.</div>
 <div class="form-layout"><div class="form-group"><label for="agDate">Dia</label><input id="agDate" type="date"></div><div class="form-group"><label for="agTime">Horário</label><input id="agTime" type="time"></div>
 <div class="form-group full"><div class="hint" id="agInfo" aria-live="polite"></div></div></div>
 <div class="form-actions"><button class="btn primary" id="agSave">${ex?'Salvar':'Marcar'}</button><button class="btn" id="agCancel">Cancelar</button></div>`);
 $('agDate').value=d0.date;$('agTime').value=d0.time;
 const info=()=>{const a=$('agDate').value,b=$('agTime').value,box=$('agInfo');if(!a||!b){box.textContent='Informe o dia e o horário.';return false}
  box.textContent=`${cap(fmtDate(a,{weekday:'long',day:'2-digit',month:'long'}))} às ${b} · alarme às ${agAlarm({date:a,time:b})}`;return true};
 ['agDate','agTime'].forEach(i=>$(i).addEventListener('input',info));info();
 $('agClose').onclick=close;$('agCancel').onclick=close;
 $('agSave').onclick=()=>{if(!info())return;
  const rec={id:ex?ex.id:uid(),date:$('agDate').value,time:$('agTime').value};
  state.settings.rasAgenda=[...getAg().filter(m=>m.id!==rec.id),rec];
  if(!save())return;selectedDate=rec.date;viewDate=parseDate(rec.date);viewDate.setDate(1);viewDate.setHours(12);close();renderAll();toast(ex?'Marcação de RAS atualizada.':`Marcação de RAS marcado em ${fmtDate(rec.date)} às ${rec.time}.`)}}
function removeAg(id){if(!getAg().some(x=>x.id===id))return;state.settings.rasAgenda=getAg().filter(x=>x.id!==id);if(save()){renderAll();toast('Marcação de RAS removida.')}}
function agExportList(){return getAg().filter(m=>agMs(m)>Date.now()).map(m=>({_ag:true,id:m.id,ms:agMs(m)}))}
