'use strict';
/* ---------- renderização: início ---------- */
function countdown(x){const n=Date.now();if(n>=x.start&&n<x.end)return `Em andamento · termina às ${fmtTime(x.end)}`;const d=x.start-n;if(d<H)return `Começa em ${Math.max(1,Math.round(d/MIN))} min`;if(d<DAY)return `Começa em ${Math.floor(d/H)}h${pad(Math.floor(d%H/MIN))}`;const days=Math.floor(d/DAY);return `Em ${days} dia${days>1?'s':''}`}
function renderKpis(){
 const now=Date.now(),up=sortedShifts(state.shifts.filter(s=>isBlocking(s)&&s.status==='Previsto'&&shiftInterval(s).end>now))[0];
 let next;
 if(up){const x=shiftInterval(up);next=`<div class="kpi card next t-${up.type}"><div class="label">Próximo plantão</div><div class="next-title">${esc(up.description||TYPES[up.type].label)} <span class="badge t-${up.type}">${TYPES[up.type].svg}${TYPES[up.type].label}</span></div><div class="sub">${cap(fmtDate(up.date,{weekday:'long',day:'2-digit',month:'long'}))} · ${up.start}–${up.end} · ${fmtH(x.minutes)}<br><span class="loc">${esc(up.location||'Local não informado')}</span>${copyBtn(up.location)}</div>${gcmChips(up.team)}<span class="pill">${countdown(x)}</span></div>`}
 else next=`<div class="kpi card next"><div class="label">Próximo plantão</div><div class="next-title">Nenhum plantão previsto</div><div class="sub">Cadastre seus próximos serviços para acompanhá-los aqui.</div><button class="btn small" style="margin-top:10px" data-act="add">${IC('plus')}Cadastrar plantão</button></div>`;
 $('nextCard').innerHTML=next;
 /* Meta de RAS: só aparece se o usuário configurou uma meta para o mês */
 const g=goalCard(),box=$('goalCard');box.innerHTML=g;box.classList.toggle('hidden',!g)}
function renderCalendar(){
 const y=viewDate.getFullYear(),m=viewDate.getMonth();
 $('monthLabel').textContent=cap(viewDate.toLocaleDateString('pt-BR',{month:'long',year:'numeric'}));
 const first=new Date(y,m,1),off=first.getDay(),dim=new Date(y,m+1,0).getDate(),cells=Math.ceil((off+dim)/7)*7,start=new Date(y,m,1-off);
 const by=new Map();for(const s of state.shifts){let a=by.get(s.date);if(!a){a=[];by.set(s.date,a)}a.push(s)}
 const alertDates=new Set();ctx.conf.forEach(c=>{alertDates.add(c.a.date);alertDates.add(c.b.date)});
 const today=isoDate(new Date());
 const gridDates=[];for(let i=0;i<cells;i++){const d=new Date(start);d.setDate(start.getDate()+i);gridDates.push(isoDate(d))}
 const planSet=planDays(gridDates);ctx.planSet=planSet;const mkSet=new Set(getMarks().map(m=>m.date));
 let h=WD.map(n=>`<div class="weekday">${n}</div>`).join('');
 for(let i=0;i<cells;i++){const d=new Date(start);d.setDate(start.getDate()+i);const ds=isoDate(d),hol=feriadoDe(ds),sh=by.get(ds)||[],sw=sh.filter(isSwapShift),blk=sh.filter(isBlocking),types=[...new Set(blk.map(s=>s.type))],mins=blk.reduce((n,s)=>n+shiftInterval(s).minutes,0);
  h+=`<button class="day${d.getMonth()!==m?' outside':''}${ds===today?' today':''}${ds===selectedDate?' selected':''}${planSet.has(ds)?' plan':''}${mkSet.has(ds)?' has-mk':''}${sw.length?' has-swap':''}${hol?' hol hol-'+hol.kind:''}" data-day="${ds}"${hol?` title="${esc(hol.name)}"`:''} aria-label="${fmtDate(ds)}${hol?', '+FERIADO_TIPO[hol.kind]+': '+hol.name:''}${blk.length?', '+blk.length+' plantão(ões)':''}"><span class="dn">${d.getDate()}</span>${hol?`<span class="hn">${esc(hol.name)}</span>`:''}${alertDates.has(ds)?'<span class="da">'+IC('warn')+'</span>':''}<span class="dots">${marksOn(ds).slice(0,1).map(m=>`<span class="ico mk-ico" title="RAS planejado ${xRange(m.start,m.end)}">${IC('compass')}</span>`).join('')}${sortedShifts([...blk,...sw.filter(isCededShift)]).slice(0,mkSet.has(ds)?2:3).map(s=>`<span class="ico${isCededShift(s)?' swap-day-ceded':''}" title="${isSwapShift(s)?'Troca com '+(s.swapWith||'colega'):TYPES[s.type].label}">${isSwapShift(s)?IC('swap'):TYPES[s.type].svg}</span>`).join('')}${blk.length>(mkSet.has(ds)?2:3)?`<span class="more">+${blk.length-(mkSet.has(ds)?2:3)}</span>`:''}</span>${mins?`<span class="dh">${shortH(mins)}</span>`:''}</button>`}
 $('calendar').innerHTML=h;
 const a=first.getTime(),b=new Date(y,m+1,1).getTime();let r=0,p=0;for(const s of state.shifts){if(!isBlocking(s))continue;const v=minutesIn(s,a,b);if(s.status==='Realizado')r+=v;else p+=v}
 $('monthSum').innerHTML=`<span>Realizadas <b>${fmtH(r)}</b></span><span>Previstas <b>${fmtH(p)}</b></span>`;
 const fm=feriadosDoMes(y,m);$('holMonth').innerHTML=fm.map(f=>`<span class="hk-${f.kind}"><b>${+f.iso.slice(8)}</b> ${esc(f.name)}</span>`).join('');$('lgHol').classList.toggle('hidden',!fm.length);
 $('lgMk').classList.toggle('hidden',!mkSet.size);
 renderPlanBar(planSet,y,m);renderSelectedDay()}
function renderSelectedDay(){const hd=feriadoDe(selectedDate),hc=$('selectedHoliday');hc.classList.toggle('hidden',!hd);if(hd)hc.innerHTML=`🎉 ${esc(hd.name)} <span>· ${FERIADO_TIPO[hd.kind]}</span>`;const arr=sortedShifts(state.shifts.filter(s=>s.date===selectedDate));$('selectedDateTitle').textContent=`${cap(fmtDate(selectedDate,{weekday:'long',day:'2-digit',month:'long'}))} · ${arr.length} plantão(ões)`;const mk=marksOn(selectedDate);$('selectedDayShifts').innerHTML=mk.map(markCard).join('')+(arr.length?arr.map(s=>shiftCard(s)).join(''):mk.length?'':'<div class="empty">Nenhum plantão neste dia.</div>');$('planMark').classList.toggle('hidden',selectedDate<isoDate(new Date()));const pu=$('planUse'),ok=plan.on&&ctx.planSet&&ctx.planSet.has(selectedDate);pu.classList.toggle('hidden',!ok);if(ok)pu.textContent=`＋ RAS ${rl(plan.start)}–${rl(plan.end)}`}
function renderAlerts(){
 const box=$('alertsList'),pend=ctx.pending,conf=ctx.conf;$('alertCount').textContent=pend.length+conf.length;
 if(!pend.length&&!conf.length){box.innerHTML='<div class="empty">Tudo certo: nenhum conflito nem pendência.</div>';return}
 const pHtml=sortedShifts(pend,true).slice(0,5).map(s=>`<div class="alert info"><strong>Confirmar situação</strong><p>${esc(s.description||TYPES[s.type].label)} · ${fmtDate(s.date)} ${s.start}–${s.end} já terminou e continua como “Previsto”.</p><div class="s-actions"><button class="btn small ok" data-act="done" data-id="${esc(s.id)}">✓ Realizado</button><button class="btn small danger" data-act="notdone" data-id="${esc(s.id)}">Não realizado</button><button class="btn small" data-act="edit" data-id="${esc(s.id)}">Editar</button></div></div>`).join('')+(pend.length>5?`<div class="hint">E mais ${pend.length-5} pendência(s) na lista de plantões.</div>`:'');
 const cHtml=conf.slice(0,6).map(c=>{const t=alertText(c);return `<div class="alert"><strong>${esc(t.title)}</strong><p>${esc(t.desc)}</p><div class="s-actions"><button class="btn small" data-act="edit" data-id="${esc(c.a.id)}">Ver 1º registro</button><button class="btn small" data-act="edit" data-id="${esc(c.b.id)}">Ver 2º registro</button></div></div>`}).join('')+(conf.length>6?`<div class="hint">E mais ${conf.length-6} alerta(s).</div>`:'');
 box.innerHTML=pHtml+cHtml}

/* ---------- planejamento de RAS na agenda ---------- */
const plan={on:false,start:'07:00',end:'15:00',includeMet:false,from:'',to:''};
const fmtShort=ds=>ds.slice(8)+'/'+ds.slice(5,7);
function winDates(a,b){const out=[];const d=parseDate(a),e=parseDate(b);for(let i=0;i<62&&d<=e;i++){out.push(isoDate(d));d.setDate(d.getDate()+1)}return out}
const rl=t=>t.endsWith(':00')?t.slice(0,2)+'h':t;
function planSlot(ds){const [y,m,d]=ds.split('-').map(Number),[sh,sm]=plan.start.split(':').map(Number),[eh,em]=plan.end.split(':').map(Number);const a=new Date(y,m-1,d,sh,sm),b=new Date(y,m-1,d,eh,em);if(b<=a)b.setDate(b.getDate()+1);return{start:a.getTime(),end:b.getTime()}}
function planDays(dates){const out=new Set();if(!plan.on)return out;
 const metMemo=new Map(),metOf=ym=>{if(!metMemo.has(ym))metMemo.set(ym,goalData(ym).met);return metMemo.get(ym)},busy=state.shifts.filter(isBlocking).map(shiftInterval),rest=state.settings.restHours*H,now=Date.now();
 for(const ds of dates){if(plan.from&&ds<plan.from)continue;if(plan.to&&ds>plan.to)continue;const sl=planSlot(ds);if(sl.start<=now)continue;
  if(!plan.includeMet&&metOf(ymOf(ds)))continue;
  if(busy.some(s=>sl.start<s.end+rest&&sl.end+rest>s.start))continue;
  out.add(ds)}
 return out}
function renderPlanBar(set,y,m){const box=$('planBar');$('lgPlan').classList.toggle('hidden',!plan.on);
 if(!plan.on){box.innerHTML='<button class="btn small" data-act="plan">🧭 Planejar RAS</button>'+shareBtn();return}
 const k=`${y}-${pad(m+1)}`,win=plan.from&&plan.to,n=win?planDays(winDates(plan.from,plan.to)).size:[...set].filter(d=>d.startsWith(k)).length;
 box.innerHTML=`<span class="plan-info">🧭 <b>RAS ${rl(plan.start)}–${rl(plan.end)}</b>${win?` · <b>${fmtShort(plan.from)} a ${fmtShort(plan.to)}</b>`:''} · ${n} dia${n===1?'':'s'} disponíve${n===1?'l':'is'}${win?' no período':' neste mês'}</span><button class="btn small" data-act="plan">Alterar</button><button class="btn small ghost" data-act="planclear">Limpar</button>${shareBtn()}`}
function openPlanDialog(){
 const close=openModal(`<div class="modal-head"><h2>🧭 Planejar RAS</h2><button class="icon-btn" id="plClose" aria-label="Fechar">×</button></div>
 <div class="hint" style="margin-bottom:12px">Informe o horário do RAS. A agenda destaca os dias, a partir de hoje, que não conflitam com seus plantões e respeitam o descanso mínimo de ${state.settings.restHours}h.</div>
 <div class="form-layout"><div class="form-group"><label for="plStart">Início</label><input id="plStart" type="time"></div><div class="form-group"><label for="plEnd">Término</label><input id="plEnd" type="time"></div>
 <div class="form-group full"><span class="lbl">Horário rápido</span><div class="seg">${PRESETS.map(p=>`<button type="button" class="chip" data-pre="${p}">${presetLabel(p)}</button>`).join('')}</div></div>
 <div class="form-group full"><div class="hint" id="plInfo" aria-live="polite"></div></div>
 <div class="form-group full"><span class="lbl">Período das datas possíveis (opcional)</span><div class="seg" id="plWin"><button type="button" class="chip" data-win="this">Esta semana</button><button type="button" class="chip" data-win="next">Próxima semana</button><button type="button" class="chip" data-win="7">Próximos 7 dias</button><button type="button" class="chip" data-win="none">Sem período</button></div></div>
 <div class="form-group"><label for="plFrom">De</label><input id="plFrom" type="date"></div><div class="form-group"><label for="plTo">Até</label><input id="plTo" type="date"></div>
 <div class="form-group full"><div class="hint" id="plWinInfo">Informe a janela de dias em que o RAS pode ser marcado (ex.: 02/11 a 08/11). Só esses dias serão destacados.</div></div>
 <div class="form-group full"><label style="display:flex;gap:9px;align-items:center;font-weight:500"><input id="plMet" type="checkbox" style="width:auto"> Incluir meses com a meta de RAS já batida (realizados + previstos)</label></div></div>
 <div class="form-actions"><button class="btn primary" id="plGo">Destacar na agenda</button><button class="btn" id="plCancel">Cancelar</button></div>`);
 $('plStart').value=plan.start;$('plEnd').value=plan.end;$('plMet').checked=plan.includeMet;$('plFrom').value=plan.from;$('plTo').value=plan.to;
 const winInfo=()=>{const a=$('plFrom').value,b=$('plTo').value,box=$('plWinInfo');box.className='hint';if(!a&&!b){box.textContent='Sem período: todos os dias livres a partir de hoje são destacados.';return true}if(!a||!b){box.textContent='Informe as duas datas do período (De e Até).';box.className='hint err';return false}if(a>b){box.textContent='A data inicial é depois da final.';box.className='hint err';return false}const n=winDates(a,b).length;if(n>=62&&parseDate(a)<parseDate(b)&&(parseDate(b)-parseDate(a))/DAY>=62){box.textContent='Período longo demais: use até 62 dias.';box.className='hint err';return false}box.textContent=`Período de ${n} dia${n===1?'':'s'}: ${fmtShort(a)} a ${fmtShort(b)}.`;return true};
 ['plFrom','plTo'].forEach(i=>$(i).addEventListener('input',winInfo));winInfo();
 $('plWin').addEventListener('click',e=>{const b=e.target.closest('[data-win]');if(!b)return;const t=new Date(),w=b.dataset.win;let a,z;if(w==='none'){$('plFrom').value='';$('plTo').value='';winInfo();return}if(w==='7'){a=new Date(t);z=new Date(t);z.setDate(z.getDate()+6)}else{const mon=new Date(t);mon.setDate(t.getDate()-((t.getDay()+6)%7)+(w==='next'?7:0));a=mon;z=new Date(mon);z.setDate(mon.getDate()+6)}$('plFrom').value=isoDate(a);$('plTo').value=isoDate(z);winInfo()});
 const info=()=>{const a=$('plStart').value,b=$('plEnd').value,box=$('plInfo');box.className='hint';if(!a||!b){box.textContent='Informe início e término.';return false}const x=shiftInterval({date:'2000-01-01',start:a,end:b});box.textContent=`Duração: ${fmtH(x.minutes)}${b<=a?' · termina no dia seguinte':''}${a===b?' (24h)':''}`;return true};
 ['plStart','plEnd'].forEach(i=>$(i).addEventListener('input',info));info();
 document.querySelector('#modalRoot .seg').addEventListener('click',e=>{const b=e.target.closest('[data-pre]');if(b){const [a,z]=b.dataset.pre.split('-');$('plStart').value=a;$('plEnd').value=z;info()}});
 $('plClose').onclick=close;$('plCancel').onclick=close;
 $('plGo').onclick=()=>{if(!info()||!winInfo())return;plan.start=$('plStart').value;plan.end=$('plEnd').value;plan.includeMet=$('plMet').checked;plan.from=$('plFrom').value;plan.to=$('plTo').value;plan.on=true;close();const t=new Date(),ref=plan.from&&plan.from>isoDate(t)?parseDate(plan.from):t;viewDate=new Date(ref.getFullYear(),ref.getMonth(),1,12);renderCalendar();toast('Dias disponíveis destacados na agenda.')}}

