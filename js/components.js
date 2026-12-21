'use strict';
/* ---------- conflitos ---------- */
function getConflicts(shifts){
 const rest=state.settings.restHours*H,out=[];
 const arr=shifts.filter(isBlocking).map(s=>({s,i:shiftInterval(s)})).sort((x,y)=>x.i.start-y.i.start);
 for(let i=0;i<arr.length;i++)for(let j=i+1;j<arr.length;j++){const A=arr[i],B=arr[j];if(B.i.start>=A.i.end+rest)break;
  if(A.s.date===B.s.date&&A.s.start===B.s.start&&A.s.end===B.s.end&&A.s.type===B.s.type)out.push({kind:'duplicate',a:A.s,b:B.s,mins:0});
  else if(B.i.start<A.i.end)out.push({kind:'overlap',a:A.s,b:B.s,mins:Math.round((Math.min(A.i.end,B.i.end)-B.i.start)/MIN)});
  else if(!isAvulso(A.s)&&!isAvulso(B.s))out.push({kind:'rest',a:A.s,b:B.s,mins:Math.round((B.i.start-A.i.end)/MIN)});}
 return out;
}
function alertText(c){const A=shiftInterval(c.a),B=shiftInterval(c.b),na=c.a.description||TYPES[c.a.type].label,nb=c.b.description||TYPES[c.b.type].label;
 if(c.kind==='overlap')return{title:'Sobreposição de horários',desc:`${na} (${fmtDT(A.start)}–${fmtDT(A.end)}) e ${nb} (${fmtDT(B.start)}–${fmtDT(B.end)}).`};
 if(c.kind==='rest')return{title:'Descanso insuficiente',desc:`Intervalo de ${fmtH(c.mins)} entre ${fmtDT(A.end)} e ${fmtDT(B.start)}; mínimo configurado: ${state.settings.restHours}h.`};
 return{title:'Possível registro duplicado',desc:`Dois registros iguais em ${fmtDate(c.a.date)}, ${c.a.start}–${c.a.end}.`}}

/* ---------- componentes gráficos (SVG) ---------- */
function barsSvg(bk,o={}){
 const n=bk.length,W=o.w||(n<=7?420:n<=12?480:640),Ht=176,pl=30,pr=6,pt=16,pb=24,cw=W-pl-pr,ch=Ht-pt-pb;
 const mx=Math.max(60,...bk.map(b=>b.r+b.p)),mh=Math.ceil(mx/60);
 const step=mh<=5?1:mh<=10?2:mh<=25?5:mh<=60?10:mh<=120?20:50,top=Math.ceil(mh/step)*step;
 const y=v=>pt+ch*(1-v/(top*60));
 let g='';for(let v=0;v<=top;v+=step)g+=`<line x1="${pl}" x2="${W-pr}" y1="${y(v*60)}" y2="${y(v*60)}" class="gl"/><text x="${pl-5}" y="${y(v*60)+3}" text-anchor="end" class="ax">${v}h</text>`;
 const slot=cw/n,bw=Math.min(34,slot*.62);
 const bars=bk.map((b,i)=>{const cx=pl+slot*i+slot/2,x=cx-bw/2,t=b.r+b.p,hr=ch*b.r/(top*60),hp=ch*b.p/(top*60);let s='';
  if(b.r>0)s+=`<rect x="${x}" y="${pt+ch-hr}" width="${bw}" height="${hr}" rx="${Math.min(3,hr/2)}" style="fill:var(--accent)"/>`;
  if(b.p>0)s+=`<rect x="${x}" y="${pt+ch-hr-hp}" width="${bw}" height="${hp}" rx="${Math.min(3,hp/2)}" style="fill:var(--accent);opacity:.5"/>`;
  if(n<=12&&t>0)s+=`<text x="${cx}" y="${pt+ch-hr-hp-4}" text-anchor="middle" class="vl">${shortH(t)}</text>`;
  if(!o.every||i%o.every===0)s+=`<text x="${cx}" y="${Ht-8}" text-anchor="middle" class="ax${b.hi?' hi':''}">${esc(b.label)}</text>`;
  return `<g><title>${esc(b.tip||b.label)}: ${fmtH(b.r)} realizadas · ${fmtH(b.p)} previstas</title>${s}<rect x="${cx-slot/2}" y="${pt}" width="${slot}" height="${ch+pb}" fill="transparent"/></g>`}).join('');
 return `<div class="chart-scroll"><svg viewBox="0 0 ${W} ${Ht}" style="min-width:${n>14?520:0}px" role="img" aria-label="${esc(o.aria||'Gráfico de barras')}">${g}${bars}</svg></div>`}
function donut(rows,center){
 const tot=rows.reduce((n,r)=>n+r.v,0);if(!tot)return '<div class="empty">Sem dados neste período.</div>';
 const R=52,C=2*Math.PI*R;let off=0;
 const segs=rows.filter(r=>r.v>0).map(r=>{const len=r.v/tot*C,s=`<circle cx="70" cy="70" r="${R}" fill="none" style="stroke:${r.c}" stroke-width="18" stroke-dasharray="${len} ${C-len}" stroke-dashoffset="${-off}" transform="rotate(-90 70 70)"/>`;off+=len;return s}).join('');
 return `<div class="donut-wrap"><svg class="donut" viewBox="0 0 140 140" role="img" aria-label="Distribuição por categoria"><circle cx="70" cy="70" r="${R}" fill="none" style="stroke:var(--line)" stroke-width="18"/>${segs}<text x="70" y="70" text-anchor="middle" class="d-big">${esc(center[0])}</text><text x="70" y="85" text-anchor="middle" class="d-sub">${esc(center[1])}</text></svg><div class="d-legend">${rows.map(r=>`<div><i style="background:${r.c}"></i>${esc(r.l)}<em>${fmtH(r.v)} · ${Math.round(r.v/tot*100)}%</em></div>`).join('')}</div></div>`}
function ring(pct,color,big,sub){const R=30,C=2*Math.PI*R,p=Math.max(0,Math.min(1,pct));return `<svg class="ring" viewBox="0 0 80 80" role="img" aria-label="${esc(big+' '+sub)}"><circle cx="40" cy="40" r="${R}" fill="none" style="stroke:var(--line)" stroke-width="9"/><circle cx="40" cy="40" r="${R}" fill="none" style="stroke:${color}" stroke-width="9" stroke-linecap="round" stroke-dasharray="${p*C} ${C}" transform="rotate(-90 40 40)"/><text x="40" y="45" text-anchor="middle" font-size="17">${esc(big)}</text></svg>`}
function hbars(rows,empty){if(!rows.length||rows.every(r=>!r.v))return `<div class="empty">${empty||'Sem dados neste período.'}</div>`;const mx=Math.max(1,...rows.map(r=>r.v));return rows.map(r=>`<div class="bar-row"><span title="${esc(r.l)}">${r.h||esc(r.l)}</span><div class="bar-track"><div class="bar-fill" style="width:${r.v/mx*100}%;background:${r.c}"></div></div><strong>${fmtH(r.v)}</strong></div>`).join('')}

/* ---------- cartões de plantão ---------- */
/* selo do RAS compulsório (v8.5): estrela na cor do antigo RAS Especial */
const compBadge=s=>isCompulsorio(s)?'<span class="badge b-compulsorio">'+IC('star')+'Compulsório</span>':'';
/* v15.3 (Pablo): card de evento expansivel como Proximo/Meta. Fechado =
   titulo+selos+resumo horario/local+setinha; aberto = caixinhas, guarnicao,
   anotacoes e acoes separadas por linhas. Preferencia por evento em
   localStorage FORA do backup; padrao: aberto se unico evento do dia
   (Hoje), fechado na lista (limpar a tela). */
const SHIFT_OPEN_KEY='gcm_shift_open_v1';
function shiftOpenPref(id,def){try{const m=JSON.parse(localStorage.getItem(SHIFT_OPEN_KEY)||'{}');return id in m?!!m[id]:!!def}catch(e){return !!def}}
function toggleShiftCard(btn){const card=btn&&btn.closest?btn.closest('.shift'):null;if(!card)return;
 const open=!card.classList.contains('is-open'),id=card.dataset.shiftCard;
 card.classList.toggle('is-open',open);card.classList.toggle('is-closed',!open);
 const det=card.querySelector('.s-details');if(det)det.hidden=!open;
 const t=card.querySelector('[data-shift-toggle]');if(t){t.setAttribute('aria-expanded',open);t.setAttribute('aria-label',(open?'Recolher':'Expandir')+' evento')}
 try{const m=JSON.parse(localStorage.getItem(SHIFT_OPEN_KEY)||'{}');m[id]=open?1:0;localStorage.setItem(SHIFT_OPEN_KEY,JSON.stringify(m))}catch(e){}}
function shiftCard(s,showDate,opts){
 /* v11.9 (Pablo): dia organizado como o Próximo Plantão — título sem selo
    repetido, caixinhas Horário/Duração/Local, equipe rotulada, ações
    agrupadas (Abrir leitura/Editar principais, secundárias discretas,
    Excluir separado c/ confirmação em deleteShift). Vale p/ Hoje e lista. */
 const x=shiftInterval(s),t=s.type,ceded=isCededShift(s),swapped=isSwapShift(s),dim=(s.status==='Cancelado'||s.status==='Não realizado'||ceded)?' dim':'';
 const statusCls=s.status==='Não realizado'?'s-NR':'s-'+s.status;
 const typeBadge=titleSaysType(s.description,t)?'':`<span class="badge t-${t}">${TYPES[t].svg}${TYPES[t].label}</span>`;
 const badges=typeBadge+(isTreino(s)?`<span class="badge t-treino">${esc(cleanModalidade(s.modalidade))}</span>`:'')+(isMedico(s)?`<span class="badge t-medico">${esc(MEDICO_KINDS[cleanMedKind(s.medKind)])}${s.especialidade?' · '+esc(s.especialidade):''}</span>`:'')+compBadge(s)+(s.transito&&t==='ras'?'<span class="badge b-transito">'+IMGIC('transito')+'Trânsito</span>':'')+(swapped?`<span class="badge b-swap">${IC('swap')}${ceded?'Cedido':'Troca'}${s.swapWith?' · '+esc(s.swapWith):''}</span>`:'')+`<span class="badge ${statusCls}">${esc(s.status)}</span>`;
 const overnight=new Date(x.end-1).getDate()!==parseDate(s.date).getDate();
 const team=cleanTeam(s.team);
 const secondary=[swapped&&!s.swapReturned?`<button class="btn small ok" data-act="swapreturn" data-id="${esc(s.id)}">${IMGIC('realizado')}Marcar devolvida</button>`:'',
  s.status==='Previsto'&&!ceded?`<button class="btn small ok" data-act="done" data-id="${esc(s.id)}">${IMGIC('realizado')}${isTreino(s)?'Feito':'Realizado'}</button>`:'',
  s.status==='Previsto'&&!ceded&&x.end>Date.now()?`<button class="btn small" data-act="ics" data-id="${esc(s.id)}">${IMGIC('exportar')}Exportar .ics</button>`:'',
  !ceded&&team.length?`<button class="btn small" data-act="crew" data-id="${esc(s.id)}">${IMGIC('equipe')}Guarnição</button>`:'',
  moduleOn('tro')&&!isAvulso(s)&&!ceded?`<button class="btn small" data-act="tro" data-id="${esc(s.id)}">${IMGIC('anotar')}Anotar ocorrência</button>`:'',
  `<button class="btn small" data-act="dup" data-id="${esc(s.id)}">${IMGIC('duplicar')}Duplicar</button>`].filter(Boolean).join('');
 const open=shiftOpenPref(s.id,opts&&opts.open);
 /* v15.8 (Pablo): icone do tipo na lista de Agendamentos p/ identificar
    de olho (treino/medico/RAS/...); compulsorio ganha a estrela ao lado. */
 const typeIco=opts&&opts.icon?`<span class="s-type-ico" title="${esc(TYPES[t].label)}${isCompulsorio(s)?' compulsório':''}">${IMGIC(t)}${isCompulsorio(s)?IMGIC('compulsorio','s-comp-ico'):''}</span>`:'';
 const detId='sdet-'+String(s.id).replace(/[^a-zA-Z0-9_-]/g,'_');
 const mini=`${showDate?fmtDate(s.date,{weekday:'short',day:'2-digit',month:'2-digit'})+' · ':''}${esc(s.start)}–${esc(s.end)} · ${fmtH(x.minutes)}${s.location?' · '+esc(s.location):''}`;
 return `<div class="shift t-${t}${dim}${swapped?' swap-shift':''}${ceded?' swap-ceded':''} ${open?'is-open':'is-closed'}" data-shift-card="${esc(s.id)}">
  <div class="s-summary" data-shift-summary>
   <div class="s-head"><div class="s-title">${typeIco}<span>${esc(s.description||TYPES[t].label)}</span></div><div class="next-badges">${badges}</div></div>
   <div class="s-mini">${mini}</div>
   <button type="button" class="next-toggle s-toggle" data-act="shifttoggle" data-shift-toggle aria-expanded="${open}" aria-controls="${detId}" aria-label="${open?'Recolher':'Expandir'} evento: ${esc(s.description||TYPES[t].label)}" title="${open?'Recolher':'Expandir'}"><span class="next-chev" aria-hidden="true">›</span></button>
  </div>
  <div class="s-details" id="${detId}"${open?'':' hidden'}>
   <div class="next-boxes s-boxes">
    <div class="next-box"><span>Horário</span><b>${esc(s.start)}–${esc(s.end)}${overnight?'<small> · dia seguinte</small>':''}</b></div>
    <div class="next-box"><span>Duração</span><b>${fmtH(x.minutes)}</b></div>
    <div class="next-box next-box-loc"><span>${IMGIC('local')}Local</span><b>${s.location?`<span class="loc">${esc(s.location)}</span>${copyBtn(s.location)}`:'<span class="next-noloc">Não informado</span>'}</b></div>
   </div>
   ${rasLine(s)}
   ${team.length?`<div class="s-sec"><div class="next-team"><span class="next-team-lbl">${IMGIC('equipe')}Guarnição</span>${gcmChips(s.team,s.owner)}</div></div>`:''}
   ${noteBlock(s)?`<div class="s-sec">${noteBlock(s)}</div>`:''}
   <div class="s-sec s-actions-sec">
    <div class="s-main-actions"><button class="btn small" data-act="view" data-id="${esc(s.id)}">${IMGIC('leitura')}Abrir leitura</button><button class="btn small" data-act="edit" data-id="${esc(s.id)}">${IMGIC('editar')}Editar</button></div>
    ${secondary?`<div class="s-actions s-secondary">${secondary}</div>`:''}
   </div>
   <div class="s-danger"><button class="btn small danger ghost" data-act="del" data-id="${esc(s.id)}">${IMGIC('excluir')}Excluir</button></div>
  </div>
 </div>`}


/* ---------- pop-up de leitura do plantão (v10.7, pedido do Pablo) ----------
   "Abrir" não cai direto no editar: mostra os dados completos em modo
   leitura polido, no layout padrão dos cards; abaixo, Fechar e Editar.
   Editar fecha o pop-up e abre a edição atual. */
function openShiftView(id){
 const s0=state.shifts.find(v=>v.id===id);if(!s0)return;
 const s=migrateShiftType(s0),x=shiftInterval(s),t=TYPES[s.type],now=Date.now();
 const d=parseDate(s.date),wd=WD[d.getDay()].toUpperCase(),
  mon=d.toLocaleDateString('pt-BR',{month:'short'}).replace('.','').toUpperCase();
 const statusCls=s.status==='Não realizado'?'s-NR':'s-'+s.status;
 const swapped=isSwapShift(s),ceded=isCededShift(s);
 const endDay=new Date(x.end),overnight=endDay.getDate()!==d.getDate()||endDay.getMonth()!==d.getMonth();
 const row=(l,v)=>v?`<div class="sv-row"><span>${l}</span><b>${v}</b></div>`:'';
 let count='';
 if(s.status==='Previsto'&&x.end>now){const c=nextCountdown(x,now);
  const box=(v,l)=>`<span class="next-chip"><b>${pad(v)}</b> ${l}</span>`;
  count=`<div class="next-count${c.running?' running':''}" role="timer" aria-label="${c.running?'Em andamento, término em':'Faltam'} ${c.d} dia(s), ${c.h} hora(s) e ${c.m} minuto(s)"><div class="next-count-row">${c.running?'<span class="next-live">▶ EM ANDAMENTO</span><span class="next-count-lbl">🏁 Término em</span>':'<span class="next-count-lbl">🕐 Faltam</span>'}${box(c.d,c.d===1?'dia':'dias')}${box(c.h,'h')}${box(c.m,'min')}</div>${c.running?`<div class="next-prog" aria-hidden="true"><i style="width:${c.pct.toFixed(1)}%"></i></div>`:''}</div>`}
 let value='';
 if(s.type==='ras'&&moduleOn('rasr')&&(s.status==='Realizado'||s.status==='Previsto')){
  const v=rasValue(s,curPay());
  if(v)value=row('Valor do RAS',`${IMGIC('valor')} ${state.settings.hideValues?'R$ •••••':esc(fmtBRL(v))} <small>${s.status==='Realizado'?'· recebe em '+esc(ymShort(addMonths(ymOf(s.date),1))):'previsto'}</small>`)}
 const swap=swapped?row('Troca',`${ceded?'Cedido para':'Assumido de'} ${esc(s.swapWith||'colega')}${s.swapReturnDate?' · devolução em '+esc(fmtDate(s.swapReturnDate)):''}${s.swapReturned?' · devolvida ✓':''}`):'';
 const team=cleanTeam(s.team);
 const notes=noteHtml(s);
 const close=openModal(`<div class="modal-head"><h2>${IC('timer')}${s.type==='curso'?'Curso':s.type==='outros'?'Compromisso':t.label}</h2><button class="icon-btn" id="svClose" aria-label="Fechar">×</button></div>
 <div class="sv-body">
  <div class="next-body">
   <div class="next-date" aria-hidden="true"><span class="next-wd">${wd}</span><b>${pad(d.getDate())}</b><span class="next-mon">${esc(mon)}</span></div>
   <div class="next-info">
    <div class="next-title-row"><span class="next-title">${esc(s.description||t.label)}</span><span class="badge t-${esc(s.type)}">${t.svg}${t.label}</span>${compBadge(s)}${s.transito&&s.type==='ras'?'<span class="badge b-transito">'+IMGIC('transito')+'Trânsito</span>':''}${swapped?`<span class="badge b-swap">${IC('swap')}${ceded?'Cedido':'Troca'}${s.swapWith?' · '+esc(s.swapWith):''}</span>`:''}<span class="badge ${statusCls}">${esc(s.status)}</span></div>
    <div class="next-when">🕐 ${esc(cap(fmtDate(s.date,{weekday:'long',day:'2-digit',month:'long',year:'numeric'})))}</div>
    <div class="next-when">${esc(s.start)} – ${esc(s.end)}${overnight?' do dia seguinte':''} (${fmtH(x.minutes)})</div>
   </div>
  </div>
  ${count}
  <div class="sv-rows">
   ${row('Local',s.location?`${IMGIC('local')}<span class="loc">${esc(s.location)}</span>${copyBtn(s.location)}`:'<span class="muted">Local não informado</span>')}
   ${isTreino(s)?row('Modalidade',esc(cleanModalidade(s.modalidade))):''}
   ${isMedico(s)?row('Tipo',esc(MEDICO_KINDS[cleanMedKind(s.medKind)]))+row('Especialidade',esc(s.especialidade||''))+row('Lembrete',esc(remindLabel(s.remind))):''}
   ${row('Situação',esc(s.status))}
   ${value}${swap}
  </div>
  ${team.length?`<div class="sv-sec"><div class="sv-lbl">${IMGIC('equipe')}Guarnição</div>${gcmChips(s.team,s.owner)}</div>`:''}
  <div class="sv-sec"><div class="sv-lbl">${IMGIC('anotar')}Anotações</div><div class="rt-view sv-notes">${notes||'<p class="muted">Nenhuma anotação neste registro.</p>'}</div></div>
 </div>
 <div class="form-actions sv-actions"><button class="btn" id="svCancel">Fechar</button><button class="btn primary" id="svEdit">${IMGIC('editar')}Editar</button></div>`);
 $('svClose').onclick=close;$('svCancel').onclick=close;
 $('svEdit').onclick=()=>{close();openShiftForm(id)};
 $('svCancel').focus()}
