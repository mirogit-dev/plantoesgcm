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
 const planSet=planDays(gridDates);ctx.planSet=planSet;
 let h=WD.map(n=>`<div class="weekday">${n}</div>`).join('');
 for(let i=0;i<cells;i++){const d=new Date(start);d.setDate(start.getDate()+i);const ds=isoDate(d),hol=feriadoDe(ds),sh=by.get(ds)||[],sw=sh.filter(isSwapShift),blk=sh.filter(isBlocking),types=[...new Set(blk.map(s=>s.type))],mins=blk.reduce((n,s)=>n+shiftInterval(s).minutes,0);
  h+=`<button class="day${d.getMonth()!==m?' outside':''}${ds===today?' today':''}${ds===selectedDate?' selected':''}${planSet.has(ds)?' plan':''}${sw.length?' has-swap':''}${hol?' hol hol-'+hol.kind:''}" data-day="${ds}"${hol?` title="${esc(hol.name)}"`:''} aria-label="${fmtDate(ds)}${hol?', '+FERIADO_TIPO[hol.kind]+': '+hol.name:''}${blk.length?', '+blk.length+' plantão(ões)':''}"><span class="dn">${d.getDate()}</span>${hol?`<span class="hn">${esc(hol.name)}</span>`:''}${alertDates.has(ds)?'<span class="da">'+IC('warn')+'</span>':''}<span class="dots">${sortedShifts([...blk,...sw.filter(isCededShift)]).slice(0,3).map(s=>`<span class="ico${isCededShift(s)?' swap-day-ceded':''}" title="${isSwapShift(s)?'Troca com '+(s.swapWith||'colega'):TYPES[s.type].label}">${isSwapShift(s)?IC('swap'):TYPES[s.type].svg}</span>`).join('')}${blk.length>3?`<span class="more">+${blk.length-3}</span>`:''}</span>${mins?`<span class="dh">${shortH(mins)}</span>`:''}</button>`}
 $('calendar').innerHTML=h;
 const a=first.getTime(),b=new Date(y,m+1,1).getTime();let r=0,p=0;for(const s of state.shifts){if(!isBlocking(s))continue;const v=minutesIn(s,a,b);if(s.status==='Realizado')r+=v;else p+=v}
 $('monthSum').innerHTML=`<span>Realizadas <b>${fmtH(r)}</b></span><span>Previstas <b>${fmtH(p)}</b></span>`;
 const fm=feriadosDoMes(y,m);$('holMonth').innerHTML=fm.map(f=>`<span class="hk-${f.kind}"><b>${+f.iso.slice(8)}</b> ${esc(f.name)}</span>`).join('');$('lgHol').classList.toggle('hidden',!fm.length);
 renderPlanBar(planSet,y,m);renderSelectedDay()}
function renderSelectedDay(){const hd=feriadoDe(selectedDate),hc=$('selectedHoliday');hc.classList.toggle('hidden',!hd);if(hd)hc.innerHTML=`🎉 ${esc(hd.name)} <span>· ${FERIADO_TIPO[hd.kind]}</span>`;const arr=sortedShifts(state.shifts.filter(s=>s.date===selectedDate));$('selectedDateTitle').textContent=`${cap(fmtDate(selectedDate,{weekday:'long',day:'2-digit',month:'long'}))} · ${arr.length} plantão(ões)`;$('selectedDayShifts').innerHTML=arr.length?arr.map(s=>shiftCard(s)).join(''):'<div class="empty">Nenhum plantão neste dia.</div>';const pu=$('planUse'),ok=plan.on&&ctx.planSet&&ctx.planSet.has(selectedDate);pu.classList.toggle('hidden',!ok);if(ok)pu.textContent=`＋ RAS ${rl(plan.start)}–${rl(plan.end)}`}
function renderAlerts(){
 const box=$('alertsList'),pend=ctx.pending,conf=ctx.conf;$('alertCount').textContent=pend.length+conf.length;
 if(!pend.length&&!conf.length){box.innerHTML='<div class="empty">Tudo certo: nenhum conflito nem pendência.</div>';return}
 const pHtml=sortedShifts(pend,true).slice(0,5).map(s=>`<div class="alert info"><strong>Confirmar situação</strong><p>${esc(s.description||TYPES[s.type].label)} · ${fmtDate(s.date)} ${s.start}–${s.end} já terminou e continua como “Previsto”.</p><div class="s-actions"><button class="btn small ok" data-act="done" data-id="${esc(s.id)}">✓ Realizado</button><button class="btn small danger" data-act="notdone" data-id="${esc(s.id)}">Não realizado</button><button class="btn small" data-act="edit" data-id="${esc(s.id)}">Editar</button></div></div>`).join('')+(pend.length>5?`<div class="hint">E mais ${pend.length-5} pendência(s) na lista de plantões.</div>`:'');
 const cHtml=conf.slice(0,6).map(c=>{const t=alertText(c);return `<div class="alert"><strong>${esc(t.title)}</strong><p>${esc(t.desc)}</p><div class="s-actions"><button class="btn small" data-act="edit" data-id="${esc(c.a.id)}">Ver 1º registro</button><button class="btn small" data-act="edit" data-id="${esc(c.b.id)}">Ver 2º registro</button></div></div>`}).join('')+(conf.length>6?`<div class="hint">E mais ${conf.length-6} alerta(s).</div>`:'');
 box.innerHTML=pHtml+cHtml}

/* ---------- planejamento de RAS na agenda ---------- */
const plan={on:false,start:'07:00',end:'15:00',includeMet:false};
const rl=t=>t.endsWith(':00')?t.slice(0,2)+'h':t;
function planSlot(ds){const [y,m,d]=ds.split('-').map(Number),[sh,sm]=plan.start.split(':').map(Number),[eh,em]=plan.end.split(':').map(Number);const a=new Date(y,m-1,d,sh,sm),b=new Date(y,m-1,d,eh,em);if(b<=a)b.setDate(b.getDate()+1);return{start:a.getTime(),end:b.getTime()}}
function planDays(dates){const out=new Set();if(!plan.on)return out;
 const metMemo=new Map(),metOf=ym=>{if(!metMemo.has(ym))metMemo.set(ym,goalData(ym).met);return metMemo.get(ym)},busy=state.shifts.filter(isBlocking).map(shiftInterval),rest=state.settings.restHours*H,now=Date.now();
 for(const ds of dates){const sl=planSlot(ds);if(sl.start<=now)continue;
  if(!plan.includeMet&&metOf(ymOf(ds)))continue;
  if(busy.some(s=>sl.start<s.end+rest&&sl.end+rest>s.start))continue;
  out.add(ds)}
 return out}
function renderPlanBar(set,y,m){const box=$('planBar');$('lgPlan').classList.toggle('hidden',!plan.on);
 if(!plan.on){box.innerHTML='<button class="btn small" data-act="plan">🧭 Planejar RAS</button>'+shareBtn();return}
 const k=`${y}-${pad(m+1)}`,n=[...set].filter(d=>d.startsWith(k)).length;
 box.innerHTML=`<span class="plan-info">🧭 <b>RAS ${rl(plan.start)}–${rl(plan.end)}</b> · ${n} dia${n===1?'':'s'} disponíve${n===1?'l':'is'} neste mês</span><button class="btn small" data-act="plan">Alterar</button><button class="btn small ghost" data-act="planclear">Limpar</button>${shareBtn()}`}
function openPlanDialog(){
 const close=openModal(`<div class="modal-head"><h2>🧭 Planejar RAS</h2><button class="icon-btn" id="plClose" aria-label="Fechar">×</button></div>
 <div class="hint" style="margin-bottom:12px">Informe o horário do RAS. A agenda destaca os dias, a partir de hoje, que não conflitam com seus plantões e respeitam o descanso mínimo de ${state.settings.restHours}h.</div>
 <div class="form-layout"><div class="form-group"><label for="plStart">Início</label><input id="plStart" type="time"></div><div class="form-group"><label for="plEnd">Término</label><input id="plEnd" type="time"></div>
 <div class="form-group full"><span class="lbl">Horário rápido</span><div class="seg">${PRESETS.map(p=>`<button type="button" class="chip" data-pre="${p}">${presetLabel(p)}</button>`).join('')}</div></div>
 <div class="form-group full"><div class="hint" id="plInfo" aria-live="polite"></div></div>
 <div class="form-group full"><label style="display:flex;gap:9px;align-items:center;font-weight:500"><input id="plMet" type="checkbox" style="width:auto"> Incluir meses com a meta de RAS já batida (realizados + previstos)</label></div></div>
 <div class="form-actions"><button class="btn primary" id="plGo">Destacar na agenda</button><button class="btn" id="plCancel">Cancelar</button></div>`);
 $('plStart').value=plan.start;$('plEnd').value=plan.end;$('plMet').checked=plan.includeMet;
 const info=()=>{const a=$('plStart').value,b=$('plEnd').value,box=$('plInfo');box.className='hint';if(!a||!b){box.textContent='Informe início e término.';return false}if(a===b){box.textContent='Início e término iguais: informe um término diferente.';box.className='hint err';return false}const x=shiftInterval({date:'2000-01-01',start:a,end:b});box.textContent=`Duração: ${fmtH(x.minutes)}${b<a?' · termina no dia seguinte':''}`;return true};
 ['plStart','plEnd'].forEach(i=>$(i).addEventListener('input',info));info();
 document.querySelector('#modalRoot .seg').addEventListener('click',e=>{const b=e.target.closest('[data-pre]');if(b){const [a,z]=b.dataset.pre.split('-');$('plStart').value=a;$('plEnd').value=z;info()}});
 $('plClose').onclick=close;$('plCancel').onclick=close;
 $('plGo').onclick=()=>{if(!info())return;plan.start=$('plStart').value;plan.end=$('plEnd').value;plan.includeMet=$('plMet').checked;plan.on=true;close();const t=new Date();if(viewDate.getFullYear()<t.getFullYear()||(viewDate.getFullYear()===t.getFullYear()&&viewDate.getMonth()<t.getMonth())){viewDate=new Date(t.getFullYear(),t.getMonth(),1,12)}renderCalendar();toast('Dias disponíveis destacados na agenda.')}}

