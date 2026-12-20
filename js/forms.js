'use strict';
/* ---------- formulário ---------- */
let noteEd=null;
function openShiftForm(id=null,initialDate=null,preset=null){
 editingId=id;const s=id?state.shifts.find(x=>x.id===id):null,date=s?.date||initialDate||selectedDate;
 /* duplicar/editar registro antigo 'especial' abre já como RAS compulsório */
 const data=migrateShiftType(s||{type:'normal',date,start:'07:00',end:'19:00',location:'',description:'',status:date<isoDate(new Date())?'Realizado':'Previsto',notes:'',...(preset||{})});
 if(preset&&!s){data.date=date;if(preset.status===undefined||preset.id)data.status=date<isoDate(new Date())?'Realizado':'Previsto'}
 let curType=data.type;
 const me=cleanName(s?(s.owner||state.settings.userName):state.settings.userName),meK=me.toLowerCase(),teamOthers=t=>parseTeam(t).filter(n=>n.toLowerCase()!==meK);
 const close=openModal(`<div class="modal-head"><h2>${s?(s.type==='curso'?'Editar curso':s.type==='outros'?'Editar compromisso':'Editar plantão'):'Novo plantão'}</h2><button class="icon-btn" id="closeModal" aria-label="Fechar">×</button></div><form id="shiftForm" novalidate><div class="form-layout">
 <div class="form-group full"><span class="lbl" id="lblType">Tipo</span><div class="seg" id="fTypeSeg" role="radiogroup" aria-labelledby="lblType">${Object.entries(TYPES).map(([k,t])=>`<button type="button" role="radio" class="seg-btn t-${k}" data-v="${k}">${t.svg}${t.label}</button>`).join('')}</div></div>
 <div class="form-group full" id="fSwapBox"><label style="display:flex;gap:9px;align-items:center;font-weight:650"><input id="fSwap" type="checkbox" style="width:auto"> 🔁 Plantão de troca</label><span class="hint">Disponível exclusivamente para Plantão Normal. O registro original será preservado.</span></div>
 <div class="form-group full hidden" id="fSwapDetails"><div class="form-group"><label for="fSwapDirection">Direção da troca *</label><select id="fSwapDirection"><option value="assumed">Assumi o dia do colega (eu trabalho)</option><option value="ceded">Cedi meu dia (colega trabalha por mim)</option></select></div><div class="form-group"><label for="fSwapWith">Com quem? *</label><input id="fSwapWith" type="text" maxlength="100" list="swapNames" placeholder="Nome do guarda" autocomplete="off"><datalist id="swapNames">${[...new Set(state.shifts.map(x=>x.swapWith).filter(Boolean))].sort().map(n=>`<option value="${esc(n)}">`).join('')}</datalist></div><div class="form-group"><label for="fSwapReturn">Data de devolução (opcional)</label><input id="fSwapReturn" type="date"><span class="hint">Deixe em branco se ainda não houver data combinada.</span></div></div>
 <div class="form-group full" id="fCompulsorioBox"><label style="display:flex;gap:9px;align-items:center;font-weight:600;min-height:44px"><input id="fCompulsorio" type="checkbox" style="width:auto"> <svg class="i i-star tc-compulsorio" viewBox="0 0 24 24" aria-hidden="true"><path class="d" d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8-4.3-4.1 5.9-.8z"/><path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8-4.3-4.1 5.9-.8z"/></svg>RAS compulsório</label><span class="hint">Marque se este RAS foi determinado (compulsório). É só um marcador: não muda o valor e pode combinar com o trânsito.</span></div>
 <div class="form-group full" id="fTransitoBox"><label style="display:flex;gap:9px;align-items:center;font-weight:600;min-height:44px"><input id="fTransito" type="checkbox" style="width:auto"> <svg class="i i-light" viewBox="0 0 24 24" aria-hidden="true"><path class="d" d="M9 3h6a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z"/><path d="M9 3h6a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z"/><path d="M12 7.5h.01M12 12h.01M12 16.5h.01" stroke-width="3"/></svg>Atividade no trânsito</label><span class="hint">Marque se este RAS foi em atividade de trânsito (valor por hora maior).</span></div>
 <div class="form-group"><label for="fDate">Data de início *</label><input id="fDate" type="date" required></div>
 <div class="form-group"><label for="fStatus">Situação *</label><select id="fStatus">${STATUSES.map(x=>`<option>${x}</option>`).join('')}</select></div>
 <div class="form-group full"><span class="lbl">Horário rápido</span><div class="seg">${PRESETS.map(p=>`<button type="button" class="chip" data-pre="${p}">${presetLabel(p)}</button>`).join('')}</div></div>
 <div class="form-group"><label for="fStart">Início *</label><input id="fStart" type="time" required></div>
 <div class="form-group"><label for="fEnd">Término *</label><input id="fEnd" type="time" required></div>
 <div class="form-group full"><div class="hint" id="durationPreview" aria-live="polite"></div></div>
 <div class="form-group"><label for="fLocation">Local</label><input id="fLocation" type="text" maxlength="120" placeholder="Ex.: Praça São Salvador" list="locList" autocomplete="off"><datalist id="locList">${[...new Set(state.shifts.map(x=>x.location).filter(Boolean))].slice(0,30).map(l=>`<option value="${esc(l)}">`).join('')}</datalist></div>
 <div class="form-group"><label for="fDesc" id="lblDesc">Ordem de Serviço</label><input id="fDesc" type="text" maxlength="160" placeholder="Patrulhamento, Escolar, Trânsito, Outros"></div>
 <div class="form-group full" id="fTeamBox"><label for="fTeam">Grupamento</label><input id="fTeam" type="text" maxlength="200" placeholder="Ex.: Silva, Souza, Lima" autocomplete="off"><span class="hint">${me?'Você já está incluído automaticamente. ':''}Informe os outros GCMs do plantão, separados por vírgula. Opcional.</span><div class="gcm-list" id="teamPrev"></div></div>
 <div class="form-group full"><div class="rt-head"><span class="lbl">Anotações</span><button type="button" class="btn small" id="fNotePrint">${IC('print')}Imprimir</button></div>${richEditorHtml('fNotes')}</div>
 </div><div class="form-actions"><button class="btn primary" type="submit">${s?'Salvar alterações':'Salvar'}</button><button class="btn" type="button" id="cancelModal">Cancelar</button></div></form>`);
 $('fStatus').value=data.status;$('fTransito').checked=!!data.transito;$('fCompulsorio').checked=!!data.compulsorio;$('fSwap').checked=!!data.swap;$('fSwapDirection').value=data.swapDirection||'assumed';$('fSwapWith').value=data.swapWith||'';$('fSwapReturn').value=data.swapReturnDate||'';$('fDate').value=data.date;$('fStart').value=data.start;$('fEnd').value=data.end;$('fLocation').value=data.location||'';$('fDesc').value=data.description||'';$('fTeam').value=teamOthers(cleanTeam(data.team).join(', ')).join(', ');const tp=()=>{$('teamPrev').innerHTML=cleanTeam([...(me?[me]:[]),...teamOthers($('fTeam').value)]).map(n=>gcmChip(n,me)).join(' ')};$('fTeam').addEventListener('input',tp);tp();
 noteEd=initRichEditor('fNotes',data.notesRich||textToRich(data.notes));
 $('fNotePrint').onclick=()=>{const d=$('fDate').value,a=$('fStart').value,z=$('fEnd').value;if(!d||!a||!z){toast('Preencha data e horários para imprimir.');return}const r=noteEd.get();printOccurrence({type:curType,date:d,start:a,end:z,location:$('fLocation').value.trim(),description:$('fDesc').value.trim(),status:$('fStatus').value,transito:curType==='ras'&&$('fTransito').checked,compulsorio:curType==='ras'&&$('fCompulsorio').checked,team:(curType==='curso'||curType==='outros')?[]:cleanTeam([...(me?[me]:[]),...teamOthers($('fTeam').value)]),owner:me||undefined,notes:r.text,notesRich:r.html})};
 const updateSwap=()=>{$('fSwapBox').classList.toggle('hidden',curType!=='normal');if(curType!=='normal')$('fSwap').checked=false;$('fSwapDetails').classList.toggle('hidden',curType!=='normal'||!$('fSwap').checked)};$('fSwap').addEventListener('change',updateSwap);const setType=t=>{curType=t;const cu=t==='curso'||t==='outros',co=t==='outros';$('fTransitoBox').classList.toggle('hidden',t!=='ras');$('fCompulsorioBox').classList.toggle('hidden',t!=='ras');$('fTeamBox').classList.toggle('hidden',cu);if(cu){$('fTransito').checked=false;$('fCompulsorio').checked=false}
  $('lblDesc').textContent=co?'Descrição':cu?'Nome do curso':'Ordem de Serviço';$('fDesc').placeholder=co?'Ex.: Treino da formatura, reunião, consulta…':cu?'Ex.: Curso de Formação, Capacitação…':'Patrulhamento, Escolar, Trânsito, Outros';$('fLocation').placeholder=cu?'Ex.: Academia, escola, sala…':'Ex.: Praça São Salvador';
  const nr=[...$('fStatus').options].find(o=>o.value==='Não realizado'||o.text==='Não realizado');if(nr){nr.disabled=cu;nr.hidden=cu;if(cu&&$('fStatus').value==='Não realizado')$('fStatus').value='Realizado'}
  updateSwap();document.querySelectorAll('#fTypeSeg .seg-btn').forEach(b=>{const on=b.dataset.v===t;b.classList.toggle('active',on);b.setAttribute('aria-checked',on)})};setType(curType);
 $('fTypeSeg').addEventListener('click',e=>{const b=e.target.closest('[data-v]');if(b){setType(b.dataset.v);preview()}});
 $('shiftForm').addEventListener('click',e=>{const b=e.target.closest('[data-pre]');if(b){const [a,z]=b.dataset.pre.split('-');$('fStart').value=a;$('fEnd').value=z;preview()}});
 $('closeModal').onclick=close;$('cancelModal').onclick=close;
 const preview=()=>{const date=$('fDate').value,st=$('fStart').value,en=$('fEnd').value,box=$('durationPreview');box.className='hint';
  if(!date||!st||!en){box.textContent='Informe data e horários para calcular a duração.';return}
  const temp={id:editingId||'__new',type:curType,date,start:st,end:en,status:$('fStatus').value,swap:curType==='normal'&&$('fSwap').checked,swapDirection:$('fSwapDirection').value},x=shiftInterval(temp);
  let msg=`Duração: ${fmtH(x.minutes)}${en<=st?' · termina no dia seguinte':''}${en===st?' (plantão de 24h)':''}`;
  if(x.minutes>1440){box.textContent=msg+' · excede o máximo de 24 horas';box.className='hint err';return}
  const cf=getConflicts([...state.shifts.filter(v=>v.id!==temp.id),temp]).filter(c=>c.a.id===temp.id||c.b.id===temp.id);
  if(cf.length){msg+=' · ⚠ '+cf.map(c=>alertText(c).title.toLowerCase()).join(', ');box.className='hint warn'}
  box.textContent=msg};
 ['fDate','fStart','fEnd','fStatus','fSwap','fSwapDirection'].forEach(i=>$(i).addEventListener('input',preview));$('fSwap').addEventListener('change',preview);preview();
 $('shiftForm').addEventListener('submit',e=>saveShift(e,()=>curType,close));
 $('fDate').focus()}
function saveShift(e,getType,close){e.preventDefault();
 if(noteEd.length()>RICH_MAX){toast(`As Anotações passaram de ${RICH_MAX} caracteres. Reduza o texto para salvar.`);return}
 const note=noteEd.get(),editing=editingId?state.shifts.find(v=>v.id===editingId):null,me=cleanName(editing?(editing.owner||state.settings.userName):state.settings.userName),team=(getType()==='curso'||getType()==='outros')?[]:cleanTeam([...(me?[me]:[]),...parseTeam($('fTeam').value)]);
 const base={type:getType(),date:$('fDate').value,start:$('fStart').value,end:$('fEnd').value,location:$('fLocation').value.trim(),description:$('fDesc').value.trim(),status:$('fStatus').value,notes:note.text,notesRich:note.html,team:team,transito:getType()==='ras'&&$('fTransito').checked,compulsorio:getType()==='ras'&&$('fCompulsorio').checked,swap:getType()==='normal'&&$('fSwap').checked,swapDirection:getType()==='normal'&&$('fSwap').checked?$('fSwapDirection').value:'',swapWith:getType()==='normal'&&$('fSwap').checked?$('fSwapWith').value.trim():'',swapReturnDate:getType()==='normal'&&$('fSwap').checked?$('fSwapReturn').value:'',swapReturned:!!(editing&&editing.swapReturned)};
 if(base.swap&&!base.swapWith){toast('Informe o nome do colega envolvido na troca.');$('fSwapWith').focus();return}
 if(base.swap&&base.swapDirection==='ceded'&&base.status==='Realizado'){toast('Um plantão cedido não pode ser marcado como realizado por você.');return}
 if(!base.date||!base.start||!base.end){toast('Preencha data e horários.');return}
 const x=shiftInterval(base);if(!(x.minutes>0)||x.minutes>1440){toast('A duração deve ser maior que zero e não passar de 24 horas.');return}
 let news=[];
 if(editingId)news=[{...base,id:editingId,owner:(state.shifts.find(v=>v.id===editingId)||{}).owner}];
 else news=[{...base,id:uid(),owner:state.settings.userName||undefined}];
 const ids=new Set(news.map(n=>n.id)),others=state.shifts.filter(v=>!ids.has(v.id)),cf=getConflicts([...others,...news]).filter(c=>ids.has(c.a.id)||ids.has(c.b.id));
 if(cf.length){const msg=cf.slice(0,4).map(c=>'• '+alertText(c).title+': '+alertText(c).desc).join('\n\n');if(!confirm('Atenção: este registro gera alerta(s):\n\n'+msg+(cf.length>4?`\n\n…e mais ${cf.length-4}.`:'')+'\n\nDeseja salvar mesmo assim?'))return}
 const wasEdit=!!editingId;
 state.shifts=wasEdit?state.shifts.map(v=>v.id===editingId?news[0]:v):[...state.shifts,...news];
 if(!save())return;close();selectedDate=news[0].date;viewDate=parseDate(selectedDate);viewDate.setDate(1);renderAll();
 toast(wasEdit?'Plantão atualizado.':news.length>1?`${news.length} plantões cadastrados.`:'Plantão cadastrado.')}

/* ---------- ações ---------- */
function deleteShift(id){const i=state.shifts.findIndex(x=>x.id===id);if(i<0)return;const s=state.shifts[i];if(!confirm(`Excluir “${s.description||TYPES[s.type].label}” de ${fmtDate(s.date)} (${s.start}–${s.end})?`))return;state.shifts=state.shifts.filter(x=>x.id!==id);if(save()){renderAll();toast('Plantão excluído.','Desfazer',()=>{state.shifts.push(s);save();renderAll();toast('Exclusão desfeita.')})}else state.shifts.splice(i,0,s)}
function setStatus(id,status){const s=state.shifts.find(x=>x.id===id);if(!s)return;const old=s.status;s.status=status;if(save()){renderAll();toast(`Marcado como ${status.toLowerCase()}.`,'Desfazer',()=>{s.status=old;save();renderAll()})}}

