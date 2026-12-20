'use strict';
/* ---------- formulário Novo/Editar evento (v13.3: página própria) ----------
   Pablo: a tela Novo evento abria em popup; virou página como Perfil/
   Configurações, com Voltar p/ a tela anterior e campos em cards por
   seção. Todas as entradas (+ Neste dia, Novo plantão, Editar, Duplicar,
   leitura, conflitos) chamam openShiftForm e caem aqui. Comportamento,
   validações e conflitos são os mesmos do popup. */
let noteEd=null;
let eventFrom='home',eventDirty=false;
function eventFormDirty(){return page==='event'&&eventDirty}
function eventFormLeave(){eventDirty=false;editingId=null;const r=$('eventFormRoot');if(r)r.innerHTML=''}
function openShiftForm(id=null,initialDate=null,preset=null){
 editingId=id;const s=id?state.shifts.find(x=>x.id===id):null,date=s?.date||initialDate||selectedDate;
 /* duplicar/editar registro antigo 'especial' abre já como RAS compulsório */
 const data=migrateShiftType(s||{type:'normal',date,start:'07:00',end:'19:00',location:'',description:'',status:date<isoDate(new Date())?'Realizado':'Previsto',notes:'',...(preset||{})});
 if(preset&&!s){data.date=date;if(preset.status===undefined||preset.id)data.status=date<isoDate(new Date())?'Realizado':'Previsto'}
 let curType=data.type;
 const me=cleanName(s?(s.owner||state.settings.userName):state.settings.userName),meK=me.toLowerCase(),teamOthers=t=>parseTeam(t).filter(n=>n.toLowerCase()!==meK);
 if(page!=='event')eventFrom=page;
 eventDirty=false;
 const close=()=>{eventDirty=false;navigate(eventFrom);eventFormLeave()};
 const cancel=()=>{if(eventDirty&&!confirm('Sair sem salvar? As alterações deste evento serão descartadas.'))return;close()};
 $('eventFormRoot').innerHTML=`<div class="section-head set-head ev-head"><button type="button" class="btn back-btn" id="eventBack"><span aria-hidden="true">‹</span> Voltar</button><div class="ev-head-txt"><h2 id="eventTitle" tabindex="-1">${s?('Editar '+(TYPES[s.type]?TYPES[s.type].label.toLowerCase():'plantão')):'Novo evento'}</h2><div class="muted">Escolha o tipo e preencha os dados. Nada é salvo até tocar em Salvar.</div></div></div><form id="shiftForm" novalidate>
 <section class="card ev-card"><div class="card-head"><h3>Tipo e categoria</h3></div><div class="form-layout">
 <div class="form-group full"><span class="lbl" id="lblType">Tipo</span><div class="seg" id="fTypeSeg" role="radiogroup" aria-labelledby="lblType">${Object.entries(TYPES).map(([k,t])=>`<button type="button" role="radio" class="seg-btn t-${k}" data-v="${k}">${t.svg}${t.label}</button>`).join('')}</div></div>
 <div class="form-group full" id="fSwapBox"><label style="display:flex;gap:9px;align-items:center;font-weight:650"><input id="fSwap" type="checkbox" style="width:auto"> ${IMGIC('troca')}Plantão de troca</label><span class="hint">Disponível exclusivamente para Plantão Normal. O registro original será preservado.</span></div>
 <div class="form-group full hidden" id="fSwapDetails"><div class="form-group"><label for="fSwapDirection">Direção da troca *</label><select id="fSwapDirection"><option value="assumed">Assumi o dia do colega (eu trabalho)</option><option value="ceded">Cedi meu dia (colega trabalha por mim)</option></select></div><div class="form-group"><label for="fSwapWith">Com quem? *</label><input id="fSwapWith" type="text" maxlength="100" list="swapNames" placeholder="Nome do guarda" autocomplete="off"><datalist id="swapNames">${[...new Set(state.shifts.map(x=>x.swapWith).filter(Boolean))].sort().map(n=>`<option value="${esc(n)}">`).join('')}</datalist></div><div class="form-group"><label for="fSwapReturn">Data de devolução (opcional)</label><input id="fSwapReturn" type="date"><span class="hint">Deixe em branco se ainda não houver data combinada.</span></div></div>
 <div class="form-group full ras-opt" id="fCompulsorioBox"><label class="ras-opt-l"><input id="fCompulsorio" type="checkbox"> ${IMGIC('compulsorio')}<span><b>RAS compulsório</b><small>Determinado pela chefia. É só um marcador: <b>não muda o valor</b> e pode combinar com o trânsito.</small></span></label></div>
 <div class="form-group full ras-opt" id="fTransitoBox"><label class="ras-opt-l"><input id="fTransito" type="checkbox"> ${IMGIC('transito')}<span><b>Atividade no trânsito</b><small>Atividade de trânsito: paga a <b>taxa por hora maior</b> do card Valores do RAS.</small></span></label></div>
 <div class="form-group full ras-value" id="fRasValueBox" aria-live="polite">${IMGIC('valor')}<span id="fRasValue">Valor estimado aparece aqui conforme data e horários.</span></div>
 <div class="form-group full hidden" id="fTreinoBox"><label for="fModalidade">Modalidade</label><select id="fModalidade">${TREINO_MODALIDADES.map(m=>`<option>${m}</option>`).join('')}</select><span class="hint">Treino fica fora das horas, do RAS e da meta — mas ocupa a agenda: não pode bater com plantão nem outro evento.</span></div>
 <div class="form-group full hidden" id="fRepeatBox"><label style="display:flex;gap:9px;align-items:center;font-weight:600;min-height:44px"><input id="fRepeat" type="checkbox" style="width:auto"> ${IMGIC('troca')}Repetir toda semana</label><div id="fRepeatDetails" class="hidden"><span class="lbl">Dias da semana</span><div class="seg" id="fRepeatDays">${WD.map((n,i)=>`<button type="button" class="chip" data-wd="${i}" aria-pressed="false">${n}</button>`).join('')}</div><div class="form-group" style="margin-top:10px"><label for="fRepeatWeeks">Por quantas semanas</label><select id="fRepeatWeeks"><option value="4">4 semanas</option><option value="8">8 semanas</option><option value="12">12 semanas</option><option value="26">26 semanas</option></select></div><span class="hint">Cria um treino em cada dia marcado. Dia que bater com plantão/evento é pulado e avisado no fim.</span></div></div>
 <div class="form-group full hidden" id="fMedicoBox"><div class="form-group"><label for="fMedKind">Tipo</label><select id="fMedKind">${Object.entries(MEDICO_KINDS).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select></div><div class="form-group"><label for="fEspecialidade">Especialidade</label><input id="fEspecialidade" type="text" maxlength="60" placeholder="Ex.: Cardiologia, Dentista, Oftalmo…" autocomplete="off"></div><div class="form-group"><label for="fRemind">Lembrete</label><select id="fRemind">${MEDICO_LEMBRETES.map(v=>`<option value="${v}">${remindLabel(v)}</option>`).join('')}</select><span class="hint">Vale no arquivo .ics do app de alarmes; os lembretes do app seguem a sua configuração. Médico fica fora das horas/RAS/meta, mas não pode bater com plantão nem outro evento.</span></div></div>
 </div></section>
 <section class="card ev-card"><div class="card-head"><h3>${IMGIC('calendario')}Quando</h3></div><div class="form-layout">
 <div class="form-group"><label for="fDate">Data de início *</label><input id="fDate" type="date" required></div>
 <div class="form-group"><label for="fStatus">Situação *</label><select id="fStatus">${STATUSES.map(x=>`<option>${x}</option>`).join('')}</select></div>
 <div class="form-group"><label for="fStart">Início *</label><input id="fStart" type="time" required></div>
 <div class="form-group full" id="fDurBox"><span class="lbl">${IMGIC('horario')}Duração rápida</span><div class="seg" id="fDurSeg"></div><span class="hint">Somada ao início, define o término automaticamente. RAS costuma durar 6h; plantão normal, 12h ou 24h.</span></div>
 <div class="form-group"><label for="fEnd">Término *</label><input id="fEnd" type="time" required><span class="hint">Editável para evento atípico (ex.: RAS das 9h às 15h).</span></div>
 <div class="form-group full"><div class="hint" id="durationPreview" aria-live="polite"></div></div>
 </div></section>
 <section class="card ev-card"><div class="card-head"><h3>${IMGIC('local')}Local e descrição</h3></div><div class="form-layout">
 <div class="form-group"><label for="fLocation" id="lblLocation">Local</label><input id="fLocation" type="text" maxlength="120" placeholder="Ex.: Praça São Salvador" list="locList" autocomplete="off"><datalist id="locList">${[...new Set(state.shifts.map(x=>x.location).filter(Boolean))].slice(0,30).map(l=>`<option value="${esc(l)}">`).join('')}</datalist></div>
 <div class="form-group"><label for="fDesc" id="lblDesc">Ordem de Serviço</label><input id="fDesc" type="text" maxlength="160" placeholder="Patrulhamento, Escolar, Trânsito, Outros"></div>
 <div class="form-group full" id="fTeamBox"><label for="fTeam">${IMGIC('equipe')}Guarnição</label><input id="fTeam" type="text" maxlength="200" placeholder="Ex.: Silva, Souza, Lima" autocomplete="off"><span class="hint">${me?'Você já está incluído automaticamente. ':''}Informe os outros GCMs do plantão, separados por vírgula. Opcional.</span><div class="gcm-list" id="teamPrev"></div></div>
 </div></section>
 <section class="card ev-card"><div class="card-head"><h3>Anotações</h3></div><div class="form-layout">
 <div class="form-group full"><div class="rt-head"><span class="lbl">Anotações</span><button type="button" class="btn small" id="fNotePrint">${IC('print')}Imprimir</button></div>${richEditorHtml('fNotes')}</div>
 </div></section><div class="form-actions ev-actions"><button class="btn" type="button" id="cancelModal">Cancelar</button><button class="btn primary" type="submit">${IMGIC('salvar')}${s?'Salvar alterações':'Salvar'}</button></div></form>`;
 navigate('event');
 $('fStatus').value=data.status;$('fTransito').checked=!!data.transito;$('fCompulsorio').checked=!!data.compulsorio;$('fSwap').checked=!!data.swap;$('fSwapDirection').value=data.swapDirection||'assumed';$('fSwapWith').value=data.swapWith||'';$('fSwapReturn').value=data.swapReturnDate||'';$('fDate').value=data.date;$('fStart').value=data.start||'07:00';$('fEnd').value=data.end||'19:00';$('fLocation').value=data.location||'';$('fDesc').value=data.description||'';$('fTeam').value=teamOthers(cleanTeam(data.team).join(', ')).join(', ');$('fModalidade').value=cleanModalidade(data.modalidade);$('fMedKind').value=cleanMedKind(data.medKind);$('fEspecialidade').value=data.especialidade||'';$('fRemind').value=String(cleanRemind(data.remind));const tp=()=>{$('teamPrev').innerHTML=cleanTeam([...(me?[me]:[]),...teamOthers($('fTeam').value)]).map(n=>gcmChip(n,me)).join(' ')};$('fTeam').addEventListener('input',tp);tp();
 noteEd=initRichEditor('fNotes',data.notesRich||textToRich(data.notes));
 $('fNotePrint').onclick=()=>{const d=$('fDate').value,a=$('fStart').value,z=$('fEnd').value;if(!d||!a||!z){toast('Preencha data e horários para imprimir.');return}const r=noteEd.get();printOccurrence({type:curType,date:d,start:a,end:z,location:$('fLocation').value.trim(),description:$('fDesc').value.trim(),status:$('fStatus').value,transito:curType==='ras'&&$('fTransito').checked,compulsorio:curType==='ras'&&$('fCompulsorio').checked,team:AVULSO_TYPES.includes(curType)?[]:cleanTeam([...(me?[me]:[]),...teamOthers($('fTeam').value)]),owner:me||undefined,notes:r.text,notesRich:r.html})};
 /* v13.5 (Pablo): Início (padrão 07:00) -> duração rápida somada ao
    início (+6/+8/+12/+24h; treino/médico mantêm durações curtas) ->
    Término editável p/ atípico. Editar o início recalcula se a rápida
    estiver ativa; editar o término na mão desativa a rápida sem travar. */
 const durOptions=t=>t==='treino'?[30,45,60,90,120]:t==='medico'?[30,45,60,90]:[360,480,720,1440];
 const durSuggested=t=>t==='ras'?[360]:t==='normal'?[720,1440]:t==='treino'||t==='medico'?[60]:[];
 let quickDur=null;
 {const mins=(data.date&&data.start&&data.end)?shiftInterval({date:data.date,start:data.start,end:data.end}).minutes:0;
  if(durOptions(curType).includes(mins))quickDur=mins}
 const paintDur=()=>{document.querySelectorAll('#fDurSeg [data-dur]').forEach(b=>{const m=Number(b.dataset.dur),on=m===quickDur;
   b.classList.toggle('active',on);b.classList.toggle('suggested',durSuggested(curType).includes(m));b.setAttribute('aria-pressed',on)})};
 const applyDur=m=>{quickDur=m;const d=$('fDate').value,st=$('fStart').value;
   if(d&&st)$('fEnd').value=hmOf(shiftInterval({date:d,start:st,end:st}).start+m*MIN);paintDur()};
 const renderDur=()=>{$('fDurSeg').innerHTML=durOptions(curType).map(m=>`<button type="button" class="chip" data-dur="${m}" aria-pressed="false">${m>=360?'+'+(m/60)+'h':fmtH(m)}</button>`).join('');paintDur()};
 const updateSwap=()=>{$('fSwapBox').classList.toggle('hidden',curType!=='normal');if(curType!=='normal')$('fSwap').checked=false;$('fSwapDetails').classList.toggle('hidden',curType!=='normal'||!$('fSwap').checked)};$('fSwap').addEventListener('change',updateSwap);const setType=t=>{curType=t;const cu=AVULSO_TYPES.includes(t),co=t==='outros',tr=t==='treino',md=t==='medico';
  $('fTransitoBox').classList.toggle('hidden',t!=='ras');$('fCompulsorioBox').classList.toggle('hidden',t!=='ras');$('fRasValueBox').classList.toggle('hidden',t!=='ras');$('fTeamBox').classList.toggle('hidden',cu);
  $('fTreinoBox').classList.toggle('hidden',!tr);$('fRepeatBox').classList.toggle('hidden',!tr||!!s);$('fMedicoBox').classList.toggle('hidden',!md);
  renderDur();
  if(cu){$('fTransito').checked=false;$('fCompulsorio').checked=false}
  $('lblDesc').textContent=co||tr||md?'Descrição (opcional)':cu?'Nome do curso':'Ordem de Serviço';
  $('fDesc').placeholder=tr?'Ex.: treino de perna, sparring…':md?'Ex.: levar exames, jejum de 8h…':co?'Ex.: reunião, compromisso…':cu?'Ex.: Curso de Formação, Capacitação…':'Patrulhamento, Escolar, Trânsito, Outros';
  $('lblLocation').textContent=tr?'Local (academia)':md?'Clínica / local':'Local';
  $('fLocation').placeholder=tr?'Ex.: academia, CT, parque…':md?'Ex.: clínica, hospital, consultório…':cu?'Ex.: Academia, escola, sala…':'Ex.: Praça São Salvador';
  const nr=[...$('fStatus').options].find(o=>o.value==='Não realizado'||o.text==='Não realizado');
  if(nr){const noNR=t==='curso'||t==='outros';nr.disabled=noNR;nr.hidden=noNR;if(noNR&&$('fStatus').value==='Não realizado')$('fStatus').value='Realizado'}
  updateSwap();document.querySelectorAll('#fTypeSeg .seg-btn').forEach(b=>{const on=b.dataset.v===t;b.classList.toggle('active',on);b.setAttribute('aria-checked',on)})};setType(curType);
 $('fTypeSeg').addEventListener('click',e=>{const b=e.target.closest('[data-v]');if(b&&b.dataset.v!==curType){eventDirty=true;const prev=curType;setType(b.dataset.v);
  /* rápida ativa acompanha o padrão do tipo (plantão 12/24h <-> RAS 6h);
     +8h escolhido na mão e término manual (quickDur null) não são mexidos */
  if(quickDur!==null){if(prev==='normal'&&curType==='ras'&&(quickDur===720||quickDur===1440))applyDur(360);
   else if(prev==='ras'&&curType==='normal'&&quickDur===360)applyDur(720);
   else if(!durOptions(curType).includes(quickDur))applyDur(durSuggested(curType)[0]||360);
   else applyDur(quickDur)}
  preview()}});
 $('shiftForm').addEventListener('click',e=>{if(e.target.closest('[data-dur],[data-wd],[data-free]'))eventDirty=true;
  const d=e.target.closest('[data-dur]');if(d){applyDur(Number(d.dataset.dur));preview();return}
  const w=e.target.closest('[data-wd]');if(w){const on=w.classList.toggle('active');w.setAttribute('aria-pressed',on);return}
  const f=e.target.closest('[data-free]');if(f){const [fd,fs,fe]=f.dataset.free.split('|');$('fDate').value=fd;$('fStart').value=fs;$('fEnd').value=fe;const mins=shiftInterval({date:fd,start:fs,end:fe}).minutes;quickDur=durOptions(curType).includes(mins)?mins:null;paintDur();preview()}});
 $('fRepeat').addEventListener('change',()=>$('fRepeatDetails').classList.toggle('hidden',!$('fRepeat').checked));
 $('eventBack').onclick=cancel;$('cancelModal').onclick=cancel;
 /* digitação não salva: qualquer input/change/clique de ajuste marca sujo;
    trocar de tipo não remonta o formulário, então nada se perde */
 $('shiftForm').addEventListener('input',()=>{eventDirty=true});
 $('shiftForm').addEventListener('change',()=>{eventDirty=true});
 const preview=()=>{const date=$('fDate').value,st=$('fStart').value,en=$('fEnd').value,box=$('durationPreview');box.className='hint';
  if(!date||!st||!en){box.textContent='Informe data e horários para calcular a duração.';if(curType==='ras')$('fRasValue').textContent='Valor estimado aparece aqui conforme data e horários.';return}
  const temp={id:editingId||'__new',type:curType,date,start:st,end:en,status:$('fStatus').value,swap:curType==='normal'&&$('fSwap').checked,swapDirection:$('fSwapDirection').value,transito:curType==='ras'&&$('fTransito').checked,compulsorio:curType==='ras'&&$('fCompulsorio').checked},x=shiftInterval(temp);
  let msg=`Duração: ${fmtH(x.minutes)}${en<=st?' · termina no dia seguinte':''}${en===st?' (plantão de 24h)':''}`;
  if(x.minutes>1440){box.textContent=msg+' · excede o máximo de 24 horas';box.className='hint err';return}
  if(curType==='ras'){const pr=profileFor(curPay(),ymOf(date)),rate=temp.transito?pr.rasTransit:pr.rasRate,hide=state.settings.hideValues;
   $('fRasValue').innerHTML=`Valor estimado: <b>${hide?'R$ •••••':esc(fmtBRL(rasValue(temp,curPay())))}</b> · ${fmtH(x.minutes)} × ${hide?'R$ •••••':esc(fmtBRL(rate))}/h (${temp.transito?'trânsito':'comum'})${temp.compulsorio?' · compulsório não muda o valor':''}`}
  const cf=getConflicts([...state.shifts.filter(v=>v.id!==temp.id),temp]).filter(c=>c.a.id===temp.id||c.b.id===temp.id);
  if(cf.length){msg+=' · ⚠ '+cf.map(c=>alertText(c).title.toLowerCase()).join(', ');box.className='hint warn'}
  /* v13.2: treino/médico batendo horário = erro (não salva) + próximo livre */
  if((curType==='treino'||curType==='medico')&&temp.status!=='Cancelado'&&temp.status!=='Não realizado'){
   const ov=overlapConflicts(state.shifts,temp,editingId);
   if(ov.length){box.className='hint err';
    const free=nextFreeSlot(state.shifts,temp,editingId);
    box.innerHTML=esc(msg)+' · ⛔ Bate com '+esc(ov.map(o=>o.description||TYPES[o.type].label).join(', '))+' — '+(curType==='treino'?'treino':'médico')+' não pode bater com plantão nem outro evento.'+(free?` <button type="button" class="chip" data-free="${free.date}|${free.start}|${free.end}">Usar próximo livre: ${esc(fmtDate(free.date,{weekday:'short',day:'2-digit',month:'2-digit'}))} ${free.start}–${free.end}</button>`:' Sem horário livre nos próximos 7 dias.');
    return}}
  box.textContent=msg};
 $('fStart').addEventListener('input',()=>{if(quickDur!==null)applyDur(quickDur)});
 $('fEnd').addEventListener('input',()=>{if(quickDur!==null){quickDur=null;paintDur()}});
 ['fDate','fStart','fEnd','fStatus','fSwap','fSwapDirection'].forEach(i=>$(i).addEventListener('input',preview));$('fSwap').addEventListener('change',preview);$('fTransito').addEventListener('change',preview);$('fCompulsorio').addEventListener('change',preview);preview();
 $('shiftForm').addEventListener('submit',e=>saveShift(e,()=>curType,close));
 const ttl=$('eventTitle');if(ttl)ttl.focus({preventScroll:true})}
function saveShift(e,getType,close){e.preventDefault();
 if(noteEd.length()>RICH_MAX){toast(`As Anotações passaram de ${RICH_MAX} caracteres. Reduza o texto para salvar.`);return}
 const note=noteEd.get(),editing=editingId?state.shifts.find(v=>v.id===editingId):null,me=cleanName(editing?(editing.owner||state.settings.userName):state.settings.userName),team=AVULSO_TYPES.includes(getType())?[]:cleanTeam([...(me?[me]:[]),...parseTeam($('fTeam').value)]);
 const base={type:getType(),date:$('fDate').value,start:$('fStart').value,end:$('fEnd').value,location:$('fLocation').value.trim(),description:$('fDesc').value.trim(),status:$('fStatus').value,notes:note.text,notesRich:note.html,team:team,transito:getType()==='ras'&&$('fTransito').checked,compulsorio:getType()==='ras'&&$('fCompulsorio').checked,swap:getType()==='normal'&&$('fSwap').checked,swapDirection:getType()==='normal'&&$('fSwap').checked?$('fSwapDirection').value:'',swapWith:getType()==='normal'&&$('fSwap').checked?$('fSwapWith').value.trim():'',swapReturnDate:getType()==='normal'&&$('fSwap').checked&&isValidISODate($('fSwapReturn').value)?$('fSwapReturn').value:'',swapReturned:!!(editing&&editing.swapReturned),
  modalidade:getType()==='treino'?cleanModalidade($('fModalidade').value):undefined,
  medKind:getType()==='medico'?cleanMedKind($('fMedKind').value):undefined,
  especialidade:getType()==='medico'?$('fEspecialidade').value.trim().slice(0,60):undefined,
  remind:getType()==='medico'?cleanRemind($('fRemind').value):undefined};
 if(base.swap&&!base.swapWith){toast('Informe o nome do colega envolvido na troca.');$('fSwapWith').focus();return}
 if(base.swap&&base.swapDirection==='ceded'&&base.status==='Realizado'){toast('Um plantão cedido não pode ser marcado como realizado por você.');return}
 if(!base.date||!base.start||!base.end){toast('Preencha data e horários.');return}
 if(!isValidISODate(base.date)||!isValidTime(base.start)||!isValidTime(base.end)){toast('Data ou horário inválido: confira o dia e os horários (00:00 a 23:59).');return}
 if(!base.description&&base.type==='treino')base.description=base.modalidade==='Outro'?'Treino':'Treino · '+base.modalidade;
 if(!base.description&&base.type==='medico')base.description=MEDICO_KINDS[base.medKind]+(base.especialidade?' · '+base.especialidade:'');
 const x=shiftInterval(base);if(!(x.minutes>0)||x.minutes>1440){toast('A duração deve ser maior que zero e não passar de 24 horas.');return}
 let news=[],skipped=0;
 if(editingId)news=[{...base,id:editingId,owner:(state.shifts.find(v=>v.id===editingId)||{}).owner}];
 else{news=[{...base,id:uid(),owner:state.settings.userName||undefined}];
  /* repetição semanal do treino: um registro por dia marcado; dia que
     bate com plantão/evento é pulado (contado p/ avisar no fim) */
  if(base.type==='treino'&&$('fRepeat').checked){
   const wds=[...document.querySelectorAll('#fRepeatDays [data-wd].active')].map(b=>Number(b.dataset.wd));
   for(const d of repeatDates(base.date,wds,$('fRepeatWeeks').value)){
    const occ={...base,id:uid(),date:d,owner:state.settings.userName||undefined};
    if(overlapConflicts([...state.shifts,...news],occ,null).length)skipped++;
    else news.push(occ)}}}
 /* v13.2: treino/médico batendo horário NÃO salva (sem "salvar mesmo
    assim") — Pablo: não pode marcar treino no horário do plantão/evento */
 if((base.type==='treino'||base.type==='medico')&&base.status!=='Cancelado'&&base.status!=='Não realizado'){
  const ov=overlapConflicts(state.shifts,news[0],editingId);
  if(ov.length){const free=nextFreeSlot(state.shifts,news[0],editingId);
   toast('⛔ Bate com '+ov.map(o=>o.description||TYPES[o.type].label).join(', ')+'. '+(free?`Próximo livre: ${fmtDate(free.date,{weekday:'short',day:'2-digit',month:'2-digit'})} ${free.start}–${free.end} (botão no formulário).`:'Sem horário livre nos próximos 7 dias.'));
   return}}
 const ids=new Set(news.map(n=>n.id)),others=state.shifts.filter(v=>!ids.has(v.id)),cf=getConflicts([...others,...news]).filter(c=>ids.has(c.a.id)||ids.has(c.b.id));
 if(cf.length){const msg=cf.slice(0,4).map(c=>'• '+alertText(c).title+': '+alertText(c).desc).join('\n\n');if(!confirm('Atenção: este registro gera alerta(s):\n\n'+msg+(cf.length>4?`\n\n…e mais ${cf.length-4}.`:'')+'\n\nDeseja salvar mesmo assim?'))return}
 const wasEdit=!!editingId;
 state.shifts=wasEdit?state.shifts.map(v=>v.id===editingId?news[0]:v):[...state.shifts,...news];
 if(!save())return;close();selectedDate=news[0].date;viewDate=parseDate(selectedDate);viewDate.setDate(1);renderAll();
 toast((wasEdit?'Registro atualizado.':news.length>1?`${news.length} treinos cadastrados.`:'Registro cadastrado.')+(skipped?` ${skipped} dia(s) pulado(s) por bater com plantão/evento.`:''))}

/* ---------- ações ---------- */
function deleteShift(id){const i=state.shifts.findIndex(x=>x.id===id);if(i<0)return;const s=state.shifts[i];if(!confirm(`Excluir “${s.description||TYPES[s.type].label}” de ${fmtDate(s.date)} (${s.start}–${s.end})?`))return;state.shifts=state.shifts.filter(x=>x.id!==id);if(save()){renderAll();toast('Registro excluído.','Desfazer',()=>{state.shifts.push(s);save();renderAll();toast('Exclusão desfeita.')})}else state.shifts.splice(i,0,s)}
function setStatus(id,status){const s=state.shifts.find(x=>x.id===id);if(!s)return;const old=s.status;s.status=status;if(save()){renderAll();toast(`Marcado como ${status.toLowerCase()}.`,'Desfazer',()=>{s.status=old;save();renderAll()})}}

