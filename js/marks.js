'use strict';
/* ---------- Possível RAS (v5.3): marcadores na agenda para os dias em que o usuário pretende marcar RAS ----------
   Guardados em settings.rasMarks = [{id,date,start,end,transito,location}]. Não são plantões: não entram em horas, RAS nem vencimentos
   até serem transformados em RAS (botão "Virar RAS"). */
ICONS.compass='<circle class="d" cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="9"/><path d="M15.6 8.4l-2 5.2-5.2 2 2-5.2z"/>';
ICONS.entra='<path d="M3 12h11M10 8l4 4-4 4M20 5v14"/>';
ICONS.sai='<path d="M4 5v14M9 12h11M16 8l4 4-4 4"/>';
const xl=t=>t.endsWith(':00')?t.slice(0,2):t;
const xRange=(a,b)=>`${xl(a)}x${xl(b)}`;
function getMarks(){const a=Array.isArray(state.settings.rasMarks)?state.settings.rasMarks:[];
 return a.filter(m=>m&&typeof m.id==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(m.date)&&/^\d{2}:\d{2}$/.test(m.start)&&/^\d{2}:\d{2}$/.test(m.end))}
const marksOn=ds=>getMarks().filter(m=>m.date===ds).sort((a,b)=>a.start<b.start?-1:1);
function mergeMarks(a,b){const out=[],ids=new Set();for(const m of [...(Array.isArray(a)?a:[]),...(Array.isArray(b)?b:[])]){if(m&&m.id&&!ids.has(m.id)){ids.add(m.id);out.push(m)}}return out}
function markMinutes(m){return shiftInterval({date:m.date,start:m.start,end:m.end}).minutes}
function markCard(m){const mins=markMinutes(m);
 return `<div class="mk-card"><div class="mk-h">${IMGIC('possivel-ras')}<b>Possível RAS</b><span class="badge">${xRange(m.start,m.end)} · ${shortH(mins)}</span>${m.date<isoDate(new Date())?'<span class="badge warn">vencido</span>':''}${m.transito?`<span class="badge">${IMGIC('transito')}trânsito</span>`:''}</div>${m.location?`<div class="mk-s">${esc(m.location)}</div>`:''}<div class="hint">Ainda não é um plantão: não entra nas horas nem nos valores até virar RAS.</div><div class="s-actions"><button class="btn small ok" data-act="mkdo" data-id="${esc(m.id)}">${IMGIC('virar-ras')}Virar RAS</button><button class="btn small" data-act="mkedit" data-id="${esc(m.id)}">${IMGIC('editar')}Editar</button><button class="btn small danger" data-act="mkdel" data-id="${esc(m.id)}">${IMGIC('excluir')}Remover</button></div></div>`}
function openMarkDialog(ds,id){
 const ex=id?getMarks().find(m=>m.id===id):null;ds=ex?ex.date:ds;
 const d0=ex||{start:plan.on?plan.start:'07:00',end:plan.on?plan.end:'13:00',transito:false,location:''};
 const close=openModal(`<div class="modal-head"><h2>${IMGIC('possivel-ras')}Possível RAS</h2><button class="icon-btn" id="mkClose" aria-label="Fechar">×</button></div>
 <div class="hint" style="margin-bottom:12px"><b>${cap(fmtDate(ds,{weekday:'long',day:'2-digit',month:'long'}))}</b>. O marcador fica na agenda só para lembrar o dia e o horário que você pretende marcar. Quando o RAS for confirmado, toque em “Virar RAS”.</div>
 <div class="form-layout"><div class="form-group"><label for="mkStart">Início</label><input id="mkStart" type="time"></div><div class="form-group"><label for="mkEnd">Término</label><input id="mkEnd" type="time"></div>
 <div class="form-group full"><span class="lbl">Horário rápido</span><div class="seg" id="mkPre">${PRESETS.map(p=>`<button type="button" class="chip" data-pre="${p}">${presetLabel(p)}</button>`).join('')}</div></div>
 <div class="form-group full"><div class="hint" id="mkInfo" aria-live="polite"></div></div>
 <div class="form-group full"><label for="mkLoc">Local (opcional)</label><input id="mkLoc" type="text" maxlength="120" autocomplete="off" placeholder="Ex.: Praça São Salvador"></div>
 <div class="form-group full"><label style="display:flex;gap:9px;align-items:center;font-weight:500"><input id="mkTr" type="checkbox" style="width:auto"> Atividade no trânsito</label></div></div>
 <div class="form-actions"><button class="btn primary" id="mkSave">${ex?'Salvar':'Marcar na agenda'}</button><button class="btn" id="mkCancel">Cancelar</button></div>`);
 $('mkStart').value=d0.start;$('mkEnd').value=d0.end;$('mkLoc').value=d0.location||'';$('mkTr').checked=!!d0.transito;
 const info=()=>{const a=$('mkStart').value,b=$('mkEnd').value,box=$('mkInfo');box.className='hint';if(!a||!b){box.textContent='Informe início e término.';return false}const x=shiftInterval({date:ds,start:a,end:b});box.textContent=`${xRange(a,b)} · ${fmtH(x.minutes)}${b<=a?' · termina no dia seguinte':''}`;return true};
 ['mkStart','mkEnd'].forEach(i=>$(i).addEventListener('input',info));info();
 $('mkPre').addEventListener('click',e=>{const b=e.target.closest('[data-pre]');if(b){const [a,z]=b.dataset.pre.split('-');$('mkStart').value=a;$('mkEnd').value=z;info()}});
 $('mkClose').onclick=close;$('mkCancel').onclick=close;
 $('mkSave').onclick=()=>{if(!info())return;
  const rec={id:ex?ex.id:uid(),date:ds,start:$('mkStart').value,end:$('mkEnd').value,transito:$('mkTr').checked,location:$('mkLoc').value.trim()};
  state.settings.rasMarks=[...getMarks().filter(m=>m.id!==rec.id),rec];
  if(!save())return;close();renderAll();toast(ex?'Possível RAS atualizado.':`Possível RAS em ${fmtDate(ds)} (${xRange(rec.start,rec.end)}).`)}}
function removeMark(id){const m=getMarks().find(x=>x.id===id);if(!m)return;
 state.settings.rasMarks=getMarks().filter(x=>x.id!==id);if(save()){renderAll();toast('Possível RAS removido.')}}
/* transforma o marcador em plantão RAS (Previsto), avisando se houver conflito */
function markToRas(id){const m=getMarks().find(x=>x.id===id);if(!m)return;
 const me=cleanName(state.settings.userName),s={id:uid(),type:'ras',date:m.date,start:m.start,end:m.end,location:m.location||'',description:'',status:'Previsto',notes:'',team:cleanTeam(me?[me]:[]),transito:!!m.transito,compulsorio:false,swap:false,swapDirection:'',swapWith:'',swapReturnDate:'',swapReturned:false,owner:state.settings.userName||undefined};
 const cf=getConflicts([...state.shifts,s]).filter(c=>c.a.id===s.id||c.b.id===s.id);
 if(cf.length){const msg=cf.slice(0,4).map(c=>'• '+alertText(c).title+': '+alertText(c).desc).join('\n\n');if(!confirm('Atenção: este RAS gera alerta(s):\n\n'+msg+'\n\nDeseja marcar mesmo assim?'))return}
 state.shifts=[...state.shifts,s];state.settings.rasMarks=getMarks().filter(x=>x.id!==id);
 if(save()){renderAll();toast(`RAS marcado em ${fmtDate(m.date)} (${xRange(m.start,m.end)}). Virou plantão Previsto.`)}}
