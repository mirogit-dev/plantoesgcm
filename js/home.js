'use strict';
/* ---------- renderização: início ---------- */
/* card Próximo Plantão (v9.9; v10 compacto/padronizado; v11.6 reorganizado
   no padrão do Meta de RAS — Pablo sentia as informações espalhadas): mesmo
   .card/.card-head dos vizinhos, bloco de data + título limpo (selo do tipo
   só quando o título não diz o tipo; Compulsório/Trânsito/Troca ficam),
   caixinhas alinhadas Horário/Duração/Local como os chips do Meta, contagem
   numa faixa própria, equipe rotulada embaixo. Timer único alinhado ao
   minuto: atualiza só os números/barra, limpa a cada render e para ao sair
   da inicial.
   v11.7 (Pablo: "podemos tornar esse card expansível? Para ajudar a limpar
   a tela inicial? Temos que adicionar algo que indique que ele é
   expansível"): padrão dos cards expansíveis (Configurações/RAS a Receber)
   — cabeçalho/resumo tocáveis com setinha › que gira, aria-expanded.
   Fechado: só data + título + contagem discreta. Aberto: caixinhas, faixa
   v12.1 (Pablo: "o próximo plantão pode encolher mais também. A idéia é
   limpar a tela mesmo"): fechado vira UMA faixa — data pequena, título
   (ellipsis), contagem curta e setinha na mesma linha, padding enxuto.
   de contagem, equipe e Abrir. A preferência fica em localStorage FORA do
   backup (como o formato das pré-autuações): formato do backup intocado,
   backup antigo importa igual e restaurar não muda o card de surpresa.
   Padrão inicial ABERTO (quem já usa não perde nada de vista; fecha quem
   quer limpar a inicial) — só o '0' explícito fecha. */
const NEXT_OPEN_KEY='gcm_next_open_v1';
function nextOpenPref(){try{return localStorage.getItem(NEXT_OPEN_KEY)!=='0'}catch(e){return true}}
function toggleNextCard(btn){
 const card=btn&&btn.closest?btn.closest('.next-card'):document.querySelector('.next-card');
 const open=!(card&&card.classList.contains('is-open'));
 try{localStorage.setItem(NEXT_OPEN_KEY,open?'1':'0')}catch(e){}
 const hadFocus=btn&&document.activeElement===btn;
 renderKpis();
 if(hadFocus){const t=document.querySelector('[data-next-toggle]');if(t)t.focus({preventScroll:true})}}
let nextTimer=null;
function stopNextTimer(){if(nextTimer){clearTimeout(nextTimer);nextTimer=null}}
function paintNextCount(){
 /* v11.7: dois mostradores (mini fechado + faixa aberta), um oculto —
    o timer atualiza os dois, fechado ou aberto */
 const els=document.querySelectorAll('[data-next-count]');if(!els.length)return;
 const el=els[0],x={start:+el.dataset.start,end:+el.dataset.end},c=nextCountdown(x,Date.now());
 if(String(c.running)!==el.dataset.running){renderKpis();return}
 els.forEach(n=>{
  const set=(k,v)=>{const e=n.querySelector('[data-nc="'+k+'"]');if(e)e.textContent=pad(v)};
  /* v15.7: mini em andamento (ou <24h) mostra só horas totais+min, sem dias */
  const mini=n.classList.contains('next-mini'),totH=c.d*24+c.h;
  set('d',c.d);set('h',mini&&(c.running||!c.d)?totH:c.h);set('m',c.m);
  const bar=n.querySelector('.next-prog>i');if(bar)bar.style.width=c.pct.toFixed(1)+'%';
  n.setAttribute('aria-label',(c.running?'Em andamento, término em ':'Faltam ')+c.d+' dia(s), '+c.h+' hora(s) e '+c.m+' minuto(s)')})}
function armNextTimer(){
 stopNextTimer();
 if(!document.querySelector('[data-next-count]'))return;
 nextTimer=setTimeout(()=>{nextTimer=null;
  if(page!=='home')return; /* saiu da inicial: não reagenda (renderKpis rearma na volta) */
  if(!document.hidden)paintNextCount();
  armNextTimer()},60000-(Date.now()%60000)+60)}
function nextCardHtml(up,now){
 const x=shiftInterval(up),c=nextCountdown(x,now),d=parseDate(up.date);
 const wd=WD[d.getDay()].toUpperCase(),mon=d.toLocaleDateString('pt-BR',{month:'short'}).replace('.','').toUpperCase();
 const label=isCurso(up)?'Próximo curso':up.type==='outros'?'Próximo compromisso':up.type==='treino'?'Próximo treino':up.type==='medico'?'Próximo médico':'Próximo plantão';
 const team=cleanTeam(up.team);
 /* v10.2 (Pablo): sem contagem de membros — só os chips da equipe; sem equipe, nenhuma linha */
 const teamRow=team.length?`<div class="next-team"><span class="next-team-lbl">${IMGIC('equipe')}Guarnição</span>${gcmChips(up.team,up.owner)}</div>`:'';
 const box=(k,v,l)=>`<span class="next-chip"><b data-nc="${k}">${pad(v)}</b> ${l}</span>`;
 /* v11.6: selo do tipo só se o título não diz o tipo; marcadores ficam */
 const typeBadge=titleSaysType(up.description,up.type)?'':`<span class="badge t-${esc(up.type)}">${TYPES[up.type].svg}${TYPES[up.type].label}</span>`;
 const swapBadge=isSwapShift(up)?`<span class="badge b-swap">${IC('swap')}${isCededShift(up)?'Cedido':'Troca'}${up.swapWith?' · '+esc(up.swapWith):''}</span>`:'';
 const badges=typeBadge+compBadge(up)+(up.transito&&up.type==='ras'?'<span class="badge b-transito">'+IMGIC('transito')+'Trânsito</span>':'')+swapBadge;
 const overnight=new Date(x.end-1).getDate()!==d.getDate();
 const open=nextOpenPref();
 const countAttrs=`data-next-count data-start="${x.start}" data-end="${x.end}" data-running="${c.running}" role="timer" aria-label="${c.running?'Em andamento, término em':'Faltam'} ${c.d} dia(s), ${c.h} hora(s) e ${c.m} minuto(s)"`;
 const miniNum=(k,v,l)=>`<span><b data-nc="${k}">${pad(v)}</b> ${l}</span>`;
 return `<div class="card next-card t-${esc(up.type)} ${open?'is-open':'is-closed'}">
  <div class="card-head next-head"><h3>${IC('timer')}${label}</h3><button type="button" class="next-toggle" data-act="nexttoggle" data-next-toggle aria-expanded="${open}" aria-controls="nextDetails" aria-label="${open?'Recolher':'Expandir'} detalhes: ${esc(up.description||TYPES[up.type].label)}" title="${open?'Recolher':'Expandir'}"><span class="next-chev" aria-hidden="true">›</span></button></div>
  <div class="next-summary" data-next-summary>
   <div class="next-body">
    <div class="next-date" aria-hidden="true"><span class="next-wd">${wd}</span><b>${pad(d.getDate())}</b><span class="next-mon">${esc(mon)}</span></div>
    <div class="next-info">
     <div class="next-title">${esc(up.description||TYPES[up.type].label)}</div>
     ${badges?`<div class="next-badges">${badges}</div>`:''}
    </div>
   </div>
   <div class="next-mini${c.running?' running':''}" ${countAttrs}${open?' hidden':''}>${c.running?'<span class="next-live-ico" aria-hidden="true"><svg viewBox="0 0 24 24" focusable="false"><path d="M8 5v14l11-7z"/></svg></span><span aria-hidden="true">🏁</span>':'<span aria-hidden="true">🕐</span>'}${!c.running&&c.d?miniNum('d',c.d,'d'):''}${miniNum('h',c.running||!c.d?c.d*24+c.h:c.h,'h')}${miniNum('m',c.m,'min')}</div>
  </div>
  <div class="next-details" id="nextDetails"${open?'':' hidden'}>
   <div class="next-boxes">
    <div class="next-box"><span>Horário</span><b>${esc(up.start)}–${esc(up.end)}${overnight?'<small> · dia seguinte</small>':''}</b></div>
    <div class="next-box"><span>Duração</span><b>${fmtH(x.minutes)}</b></div>
    <div class="next-box next-box-loc"><span>${IMGIC('local')}Local</span><b>${up.location?`<span class="loc">${esc(up.location)}</span>${copyBtn(up.location)}`:'<span class="next-noloc">Não informado</span>'}</b></div>
   </div>
   <div class="next-count${c.running?' running':''}" ${countAttrs}>
    <div class="next-count-row">${c.running?'<span class="next-live">▶ EM ANDAMENTO</span><span class="next-count-lbl">🏁 Término em</span>':'<span class="next-count-lbl">🕐 Faltam</span>'}<span class="next-count-nums">${box('d',c.d,c.d===1?'dia':'dias')}${box('h',c.h,'h')}${box('m',c.m,'min')}</span></div>
    ${c.running?`<div class="next-prog" aria-hidden="true"><i style="width:${c.pct.toFixed(1)}%"></i></div>`:''}
   </div>
   ${teamRow}
   <div class="next-actions"><button class="btn small next-open" data-act="view" data-id="${esc(up.id)}" aria-label="Abrir ${esc(up.description||TYPES[up.type].label)}">Abrir ›</button></div>
  </div>
 </div>`}
function renderKpis(){
 const now=Date.now(),up=pickNextShift(state.shifts,now);
 let next;
 if(up)next=nextCardHtml(up,now);
 /* v11.7: sem próximo plantão não há detalhe p/ expandir — sem setinha
    falsa, Cadastrar continua visível */
 else next=`<div class="card next-card"><div class="card-head next-head"><h3>${IC('timer')}Próximo plantão</h3></div><div class="next-empty"><div><div class="next-title">Nenhum plantão previsto</div><div class="sub">Cadastre seus próximos serviços para acompanhá-los aqui.</div></div><button class="btn small" data-act="add">${IC('plus')}Cadastrar plantão</button></div></div>`;
 $('nextCard').innerHTML=next;armNextTimer();
 const sw=swapCard(),swb=$('swapCard');swb.innerHTML=sw;swb.classList.toggle('hidden',!sw);
 /* Meta de RAS (v8.2): widget só de estatística; função oculta ou sem meta => nada na inicial */
 const g=moduleOn('rasr')?goalWidget():'',box=$('goalCard');box.innerHTML=g;box.classList.toggle('hidden',!g)}
/* Contrato de escape: todo dado vindo do estado/backup interpolado em atributo (title/aria-label/class/data-*) passa por esc() — backup antigo/malicioso continua aceito na importação e é neutralizado só na exibição. */
/* ícones do dia: marcador de Possível RAS, plantões que ENTRAM neste dia (seta →|) e plantões que SAEM neste dia (|→) */
const typeImg=t=>t==='normal'?IMGIC('normal'):t==='ras'?IMGIC('ras'):TYPES[t].svg;
function dayIcons(ds,blk,sw,byEnd,mkSet,hasAlert){
 /* v12.9 (Pablo): calendario menor de novo; dia com 1 item mostra o
    icone dele, dia com 2+ itens o icone some e no lugar, em destaque e
    centralizado, fica "+N" (N = total de itens do dia: +2, +3, +4...).
    Conflito: com 2+ itens o selo fica vermelho; com 1 item (ou nenhum)
    o icone de conflito continua sendo o principal. Detalhe completo
    no card Hoje ao tocar no dia. */
 const ag=agOn(ds),mk=marksOn(ds),outs=byEnd.get(ds)||[];
 const shifts=sortedShifts([...blk,...sw.filter(isCededShift)]);
 const rank=s=>isCompulsorio(s)?0:s.type==='ras'?1:s.type==='normal'?2:3;
 shifts.sort((a,b)=>rank(a)-rank(b));
 const total=shifts.length+outs.length+ag.length+mk.length;
 if(total>1)return `<span class="more${hasAlert?' more-alert':''}" title="${total} itens neste dia${hasAlert?' (com conflito)':''} — toque para ver tudo no card Hoje">+${total}</span>`;
 if(!total&&!hasAlert)return'';
 if(hasAlert)return `<span class="ico" title="Conflito neste dia">${IMGIC('conflito')}</span>`;
 if(shifts.length){const s=shifts[0],ov=!isCededShift(s)&&isoDate(new Date(shiftInterval(s).end-1))!==s.date;
  return `<span class="ico${isCededShift(s)?' swap-day-ceded':''}${ov?' eo-wrap':''}" title="${esc(isSwapShift(s)?'Troca com '+(s.swapWith||'colega'):TYPES[s.type].label+(isCompulsorio(s)?' compulsório':'')+(s.transito&&s.type==='ras'?' · trânsito':''))}${ov?' · entra às '+esc(s.start)+' e sai '+esc(s.end)+' do dia seguinte':''}">${isSwapShift(s)?IC('swap'):typeImg(s.type)}${isCompulsorio(s)?`<i class="comp-star" aria-hidden="true">${IMGIC('compulsorio')}</i>`:''}${ov?`<i class="eo in">${IC('entra')}</i>`:''}</span>`}
 if(outs.length){const s=outs[0];return `<span class="ico eo-wrap eo-out" title="Saída do plantão iniciado em ${esc(fmtDate(s.date))} às ${esc(s.start)} · termina hoje às ${esc(s.end)}">${typeImg(s.type)}<i class="eo out">${IC('sai')}</i></span>`}
 if(ag.length)return `<span class="ico ag-ico" title="Marcação de RAS às ${esc(ag[0].time)}">${IMGIC('marcacao-ras')}</span>`;
 return `<span class="ico mk-ico" title="Possível RAS ${esc(xRange(mk[0].start,mk[0].end))}">${IMGIC('possivel-ras')}</span>`}
function renderCalendar(){
 planLoad();
 const y=viewDate.getFullYear(),m=viewDate.getMonth();
 $('monthLabel').textContent=cap(viewDate.toLocaleDateString('pt-BR',{month:'long',year:'numeric'}));
 const first=new Date(y,m,1),off=first.getDay(),dim=new Date(y,m+1,0).getDate(),cells=Math.ceil((off+dim)/7)*7,start=new Date(y,m,1-off);
 const by=new Map();for(const s of state.shifts){let a=by.get(s.date);if(!a){a=[];by.set(s.date,a)}a.push(s)}
 const byEnd=new Map();for(const s of state.shifts){if(!isBlocking(s))continue;const ed=isoDate(new Date(shiftInterval(s).end-1));if(ed!==s.date){let a=byEnd.get(ed);if(!a){a=[];byEnd.set(ed,a)}a.push(s)}}
 const alertDates=new Set();ctx.conf.forEach(c=>{alertDates.add(c.a.date);alertDates.add(c.b.date)});
 const today=isoDate(new Date());
 const gridDates=[];for(let i=0;i<cells;i++){const d=new Date(start);d.setDate(start.getDate()+i);gridDates.push(isoDate(d))}
 const planSet=planDays(gridDates);ctx.planSet=planSet;const mkSet=new Set(getMarks().map(m=>m.date));
 let h=WD.map(n=>`<div class="weekday">${n}</div>`).join('');
 for(let i=0;i<cells;i++){const d=new Date(start);d.setDate(start.getDate()+i);const ds=isoDate(d),hol=feriadoDe(ds),sh=by.get(ds)||[],sw=sh.filter(isSwapShift),blk=sh.filter(isBlocking),types=[...new Set(blk.map(s=>s.type))],mins=blk.filter(s=>!isAvulso(s)).reduce((n,s)=>n+shiftInterval(s).minutes,0);
  h+=`<button class="day${d.getMonth()!==m?' outside':''}${ds===today?' today':''}${ds===selectedDate?' selected':''}${planSet.has(ds)?' plan':''}${mkSet.has(ds)?' has-mk':''}${sw.length?' has-swap':''}${hol?' hol hol-'+esc(hol.kind):''}" data-day="${ds}"${hol?` title="${esc(hol.name)}"`:''} aria-label="${esc(fmtDate(ds))}${hol?', '+esc(FERIADO_TIPO[hol.kind])+': '+esc(hol.name):''}${blk.length?', '+blk.length+' evento(s)':''}${(byEnd.get(ds)||[]).length?', saída de plantão':''}"><span class="dn">${d.getDate()}</span>${hol?`<span class="hn">${esc(hol.name)}</span>`:''}<span class="dots">${dayIcons(ds,blk,sw,byEnd,mkSet,alertDates.has(ds))}</span>${mins?`<span class="dh">${shortH(mins)}</span>`:''}</button>`}
 $('calendar').innerHTML=h;
 const a=first.getTime(),b=new Date(y,m+1,1).getTime();let r=0,p=0;for(const s of state.shifts){if(!isBlocking(s)||isAvulso(s))continue;const v=minutesIn(s,a,b);if(s.status==='Realizado')r+=v;else p+=v}
 $('monthSum').innerHTML=`<div class="ms-box done"><span>Realizadas</span><b>${fmtH(r)}</b></div><div class="ms-box plan"><span>Previstas</span><b>${fmtH(p)}</b></div>`;
 const fm=feriadosDoMes(y,m);$('holMonth').innerHTML=fm.map(f=>`<span class="hk-${esc(f.kind)}"><b>${+f.iso.slice(8)}</b> ${esc(f.name)}</span>`).join('');$('lgHol').classList.toggle('hidden',!fm.length);
 $('lgMk').classList.toggle('hidden',!mkSet.size);
 $('lgCurso').classList.toggle('hidden',!state.shifts.some(isCurso));$('lgOutros').classList.toggle('hidden',!state.shifts.some(s=>s.type==='outros'));
 $('lgTreino').classList.toggle('hidden',!state.shifts.some(isTreino));$('lgMedico').classList.toggle('hidden',!state.shifts.some(isMedico));
 renderPlanBar(planSet,y,m);renderSelectedDay()}
function renderSelectedDay(){const hd=feriadoDe(selectedDate),hc=$('selectedHoliday');hc.classList.toggle('hidden',!hd);if(hd)hc.innerHTML=`🎉 ${esc(hd.name)} <span>· ${FERIADO_TIPO[hd.kind]}</span>`;const arr=sortedShifts(state.shifts.filter(s=>s.date===selectedDate));const isToday=selectedDate===isoDate(new Date());$('todayTitle').textContent=isToday?'Hoje':cap(fmtDate(selectedDate,{weekday:'long'}));$('selectedDateTitle').textContent=cap(fmtDate(selectedDate,{weekday:'long',day:'2-digit',month:'long',year:'numeric'}));$('todayCount').textContent=arr.length?arr.length+' evento(s)':'Livre';const outs=state.shifts.filter(s=>isBlocking(s)&&s.date!==selectedDate&&isoDate(new Date(shiftInterval(s).end-1))===selectedDate),outHtml=sortedShifts(outs).map(s=>`<div class="exit-card"><span class="ec-i">${IC('sai')}</span><div><b>Saída do plantão</b> · ${TYPES[s.type].label}${isCompulsorio(s)?' compulsório ⭐':''}<div class="hint">Começou em ${fmtDate(s.date)} às ${s.start} e termina hoje às ${s.end}.</div></div><button class="btn small" data-act="view" data-id="${esc(s.id)}">Abrir</button></div>`).join(''),mk=marksOn(selectedDate),ag=agOn(selectedDate);$('selectedDayShifts').innerHTML=outHtml+ag.map(agCard).join('')+mk.map(markCard).join('')+(arr.length?arr.map(s=>shiftCard(s,false,{open:arr.length===1})).join(''):(mk.length||ag.length||outs.length)?'':'<div class="empty">Nenhum evento neste dia. Toque em “+ Neste dia” para agendar plantão, RAS, curso, treino, médico ou outro evento.</div>');$('planMark').classList.toggle('hidden',selectedDate<isoDate(new Date()));const pu=$('planUse'),ok=plan.on&&ctx.planSet&&ctx.planSet.has(selectedDate);pu.classList.toggle('hidden',!ok);if(ok)pu.textContent=`＋ RAS ${rl(plan.start)}–${rl(plan.end)}`}
function renderAlerts(){
 const box=$('alertsList'),pend=ctx.pending,conf=ctx.conf,mkOld=getMarks().filter(m=>m.date<isoDate(new Date())).sort((a,b)=>a.date<b.date?-1:1),total=pend.length+conf.length+mkOld.length;$('alertCount').textContent=total;
 /* v12.2 (Pablo): card só aparece com alerta/pendência real (pendências
    vencidas + conflitos + Possível RAS vencido); vazio some da inicial */
 $('alertsCard').classList.toggle('hidden',!total);
 if(!total){box.innerHTML='';return}
 const pHtml=sortedShifts(pend,true).slice(0,5).map(s=>`<div class="alert info"><strong>Confirmar situação</strong><p>${esc(s.description||TYPES[s.type].label)} · ${fmtDate(s.date)} ${s.start}–${s.end} já terminou e continua como “Previsto”.</p><div class="s-actions"><button class="btn small ok" data-act="done" data-id="${esc(s.id)}">${IMGIC('realizado')}Realizado</button><button class="btn small danger" data-act="notdone" data-id="${esc(s.id)}">Não realizado</button><button class="btn small" data-act="edit" data-id="${esc(s.id)}">${IMGIC('editar')}Editar</button></div></div>`).join('')+(pend.length>5?`<div class="hint">E mais ${pend.length-5} pendência(s) na lista de plantões.</div>`:'');
 const cHtml=conf.slice(0,6).map(c=>{const t=alertText(c);return `<div class="alert"><strong>${esc(t.title)}</strong><p>${esc(t.desc)}</p><div class="s-actions"><button class="btn small" data-act="view" data-id="${esc(c.a.id)}">Ver 1º registro</button><button class="btn small" data-act="view" data-id="${esc(c.b.id)}">Ver 2º registro</button></div></div>`}).join('')+(conf.length>6?`<div class="hint">E mais ${conf.length-6} alerta(s).</div>`:'');
 const mHtml=mkOld.slice(0,4).map(m=>`<div class="alert info"><strong>Possível RAS vencido</strong><p>${fmtDate(m.date)} ${xRange(m.start,m.end)} passou e o marcador continua na agenda. O RAS foi marcado?</p><div class="s-actions"><button class="btn small ok" data-act="mkdo" data-id="${esc(m.id)}">✓ Virar RAS</button><button class="btn small danger" data-act="mkdel" data-id="${esc(m.id)}">Remover</button></div></div>`).join('')+(mkOld.length>4?`<div class="hint">E mais ${mkOld.length-4} marcador(es) vencido(s).</div>`:'');
 box.innerHTML=mHtml+pHtml+cHtml}

/* ---------- planejamento de RAS na agenda ---------- */
const plan={on:false,start:'07:00',end:'15:00',includeMet:false,from:'',to:''};
let planTouched=false;
function planLoad(){if(planTouched)return;const p=state.settings.rasPlan;if(!p||typeof p!=='object')return;planTouched=true;
 if(isValidTime(p.start))plan.start=p.start;if(isValidTime(p.end))plan.end=p.end;plan.includeMet=!!p.includeMet;plan.from=isValidISODate(p.from)?p.from:'';plan.to=isValidISODate(p.to)?p.to:'';plan.on=!!p.on;
 if(plan.to&&plan.to<isoDate(new Date())){plan.on=false;plan.from='';plan.to=''}}
function planSave(){planTouched=true;state.settings.rasPlan={on:plan.on,start:plan.start,end:plan.end,includeMet:plan.includeMet,from:plan.from,to:plan.to};save()}
const fmtShort=ds=>ds.slice(8)+'/'+ds.slice(5,7);
function winDates(a,b){const out=[];const d=parseDate(a),e=parseDate(b);for(let i=0;i<62&&d<=e;i++){out.push(isoDate(d));d.setDate(d.getDate()+1)}return out}
const rl=t=>t.endsWith(':00')?t.slice(0,2)+'h':t;
function planSlot(ds){const [y,m,d]=ds.split('-').map(Number),[sh,sm]=plan.start.split(':').map(Number),[eh,em]=plan.end.split(':').map(Number);const a=new Date(y,m-1,d,sh,sm),b=new Date(y,m-1,d,eh,em);if(b<=a)b.setDate(b.getDate()+1);return{start:a.getTime(),end:b.getTime()}}
function planDays(dates){const out=new Set();if(!plan.on)return out;
 /* v12.3 (Pablo): meta é o MÍNIMO p/ melhorar o salário, não o máximo —
    mês com meta batida continua listando dias livres p/ mais RAS.
    includeMet segue gravado/lido (compat), mas não filtra mais nada. */
 const busy=state.shifts.filter(isBlocking).map(shiftInterval),rest=state.settings.restHours*H,now=Date.now();
 for(const ds of dates){if(plan.from&&ds<plan.from)continue;if(plan.to&&ds>plan.to)continue;const sl=planSlot(ds);if(sl.start<=now)continue;
  if(busy.some(s=>sl.start<s.end+rest&&sl.end+rest>s.start))continue;
  out.add(ds)}
 return out}
function renderPlanBar(set,y,m){const box=$('planBar');$('lgPlan').classList.toggle('hidden',!plan.on);
 if(!plan.on){box.innerHTML='<button class="btn small" data-act="plan">'+IMGIC('planejar-ras')+'Planejar RAS</button>'+shareBtn();return}
 const k=`${y}-${pad(m+1)}`,win=plan.from&&plan.to,n=win?planDays(winDates(plan.from,plan.to)).size:[...set].filter(d=>d.startsWith(k)).length;
 box.innerHTML=`<span class="plan-info">${IMGIC('planejar-ras')}<b>RAS ${rl(plan.start)}–${rl(plan.end)}</b>${win?` · <b>${fmtShort(plan.from)} a ${fmtShort(plan.to)}</b>`:''} · ${n} dia${n===1?'':'s'} disponíve${n===1?'l':'is'}${win?' no período':' neste mês'}</span><button class="btn small" data-act="plan">Alterar</button><button class="btn small ghost" data-act="planclear">Limpar</button>${shareBtn()}`}
function openPlanDialog(){
 const close=openModal(`<div class="modal-head"><h2>${IMGIC('planejar-ras')}Planejar RAS</h2><button class="icon-btn" id="plClose" aria-label="Fechar">×</button></div>
 <div class="hint" style="margin-bottom:12px">Informe o horário do RAS. A agenda destaca os dias, a partir de hoje, que não conflitam com seus plantões e respeitam o descanso mínimo de ${state.settings.restHours}h.</div>
 <div class="form-layout"><div class="form-group"><label for="plStart">Início</label><input id="plStart" type="time"></div><div class="form-group"><label for="plEnd">Término</label><input id="plEnd" type="time"></div>
 <div class="form-group full"><span class="lbl">Horário rápido</span><div class="seg">${PRESETS.map(p=>`<button type="button" class="chip" data-pre="${p}">${presetLabel(p)}</button>`).join('')}</div></div>
 <div class="form-group full"><div class="hint" id="plInfo" aria-live="polite"></div></div>
 <div class="form-group full"><span class="lbl">Período das datas possíveis (opcional)</span><div class="seg" id="plWin"><button type="button" class="chip" data-win="this">Esta semana</button><button type="button" class="chip" data-win="next">Próxima semana</button><button type="button" class="chip" data-win="7">Próximos 7 dias</button><button type="button" class="chip" data-win="none">Sem período</button></div></div>
 <div class="form-group"><label for="plFrom">De</label><input id="plFrom" type="date"></div><div class="form-group"><label for="plTo">Até</label><input id="plTo" type="date"></div>
 <div class="form-group full"><div class="hint" id="plWinInfo">Informe a janela de dias em que o RAS pode ser marcado (ex.: 02/11 a 08/11). Só esses dias serão destacados.</div></div>
 <div class="form-group full"><div class="hint">🎯 A meta de RAS é o <b>mínimo</b> que você quer fazer no mês, não o máximo: mesmo com a meta batida, os dias livres continuam listados para você fazer mais RAS se quiser.</div></div></div>
 <div class="form-actions"><button class="btn primary" id="plGo">Destacar na agenda</button><button class="btn" id="plCancel">Cancelar</button></div>`);
 $('plStart').value=plan.start;$('plEnd').value=plan.end;$('plFrom').value=plan.from;$('plTo').value=plan.to;
 const winInfo=()=>{const a=$('plFrom').value,b=$('plTo').value,box=$('plWinInfo');box.className='hint';if(!a&&!b){box.textContent='Sem período: todos os dias livres a partir de hoje são destacados.';return true}if(!a||!b){box.textContent='Informe as duas datas do período (De e Até).';box.className='hint err';return false}if(a>b){box.textContent='A data inicial é depois da final.';box.className='hint err';return false}const n=winDates(a,b).length;if(n>=62&&parseDate(a)<parseDate(b)&&(parseDate(b)-parseDate(a))/DAY>=62){box.textContent='Período longo demais: use até 62 dias.';box.className='hint err';return false}box.textContent=`Período de ${n} dia${n===1?'':'s'}: ${fmtShort(a)} a ${fmtShort(b)}.`;return true};
 ['plFrom','plTo'].forEach(i=>$(i).addEventListener('input',winInfo));winInfo();
 $('plWin').addEventListener('click',e=>{const b=e.target.closest('[data-win]');if(!b)return;const t=new Date(),w=b.dataset.win;let a,z;if(w==='none'){$('plFrom').value='';$('plTo').value='';winInfo();return}if(w==='7'){a=new Date(t);z=new Date(t);z.setDate(z.getDate()+6)}else{const mon=new Date(t);mon.setDate(t.getDate()-((t.getDay()+6)%7)+(w==='next'?7:0));a=mon;z=new Date(mon);z.setDate(mon.getDate()+6)}$('plFrom').value=isoDate(a);$('plTo').value=isoDate(z);winInfo()});
 const info=()=>{const a=$('plStart').value,b=$('plEnd').value,box=$('plInfo');box.className='hint';if(!a||!b){box.textContent='Informe início e término.';return false}const x=shiftInterval({date:'2000-01-01',start:a,end:b});box.textContent=`Duração: ${fmtH(x.minutes)}${b<=a?' · termina no dia seguinte':''}${a===b?' (24h)':''}`;return true};
 ['plStart','plEnd'].forEach(i=>$(i).addEventListener('input',info));info();
 document.querySelector('#modalRoot .seg').addEventListener('click',e=>{const b=e.target.closest('[data-pre]');if(b){const [a,z]=b.dataset.pre.split('-');$('plStart').value=a;$('plEnd').value=z;info()}});
 $('plClose').onclick=close;$('plCancel').onclick=close;
 $('plGo').onclick=()=>{if(!info()||!winInfo())return;plan.start=$('plStart').value;plan.end=$('plEnd').value;plan.from=$('plFrom').value;plan.to=$('plTo').value;plan.on=true;planSave();close();const t=new Date(),ref=plan.from&&plan.from>isoDate(t)?parseDate(plan.from):t;viewDate=new Date(ref.getFullYear(),ref.getMonth(),1,12);renderCalendar();toast('Dias disponíveis destacados na agenda.')}}

