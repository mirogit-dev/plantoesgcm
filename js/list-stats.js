'use strict';
/* ---------- lista ---------- */
function renderSwapBalance(){
 const xs=state.shifts.filter(isSwapShift),open=xs.filter(s=>!s.swapReturned&&s.status!=='Cancelado'&&s.status!=='Não realizado');
 const owed=open.filter(s=>s.swapDirection==='assumed'),iOwe=open.filter(s=>s.swapDirection==='ceded');
 const row=s=>`<div class="swap-balance-row"><span>🔁 ${esc(s.swapWith||'Colega')} · ${fmtDate(s.date)}${s.swapReturnDate?' · devolução '+fmtDate(s.swapReturnDate):''}</span><button class="btn small ok" data-act="swapreturn" data-id="${esc(s.id)}">Marcar devolvida</button></div>`;
 $('swapBalance').innerHTML=xs.length?`<div class="swap-balance"><div class="card-head"><h3>🔁 Saldo de trocas</h3><span class="badge">${open.length} em aberto</span></div><div class="swap-balance-cols"><div><b>Devem a você (${owed.length})</b>${owed.length?owed.map(row).join(''):'<div class="muted">Nenhuma</div>'}</div><div><b>Você deve (${iOwe.length})</b>${iOwe.length?iOwe.map(row).join(''):'<div class="muted">Nenhuma</div>'}</div></div></div>`:'';
}
const LIST_TYPE_LABEL={'ras':'RAS','normal':'Plantão Normal','curso':'Curso','outros':'Outros','treino':'Treino','medico':'Médico'};
function listPeriodRange(){return periodRange($('listPeriod').value,$('listFrom').value,$('listTo').value,isoDate(new Date()))}
function renderListChips(q,type,status,range){
 const chips=[];
 if(q)chips.push(['search','Busca: '+q]);
 if(type)chips.push(['type',LIST_TYPE_LABEL[type]||type]);
 if(status)chips.push(['status',status]);
 if(range)chips.push(['period','🗓️ '+(range.from&&range.to?fmtDate(range.from)+' a '+fmtDate(range.to):range.from?'desde '+fmtDate(range.from):'até '+fmtDate(range.to))]);
 $('listChips').innerHTML=chips.length?`<div class="filter-chips">${chips.map(([k,l])=>`<button class="filter-chip" data-clear="${k}" title="Remover filtro">${esc(l)} ✕</button>`).join('')}<button class="filter-chip clear-all" data-clear="all">Limpar filtros</button></div>`:'';
 return chips.length}
function renderList(){renderSwapBalance();
 const q=$('listSearch').value.trim().toLowerCase(),type=$('listType').value,status=$('listStatus').value,range=listPeriodRange();
 const active=renderListChips(q,type,status,range);
 const arr=sortedShifts(state.shifts,true).filter(s=>(!q||`${s.location} ${s.description} ${s.notes} ${s.swapWith||''}`.toLowerCase().includes(q))&&typeMatch(s.type,type)&&(!status||s.status===status)&&inPeriod(s.date,range)&&(!swapOnly||swapPending(s)));
 if(range){const mins=st=>arr.filter(s=>!isCededShift(s)&&!isAvulso(s)&&s.status===st).reduce((n,s)=>n+shiftInterval(s).minutes,0);const done=mins('Realizado'),planned=mins('Previsto');
  $('listSummary').innerHTML=`<div class="period-summary"><b>${arr.length} plantão(ões) no período</b>${done?` · ${fmtH(done)} realizadas`:''}${planned?` · ${fmtH(planned)} previstas`:''}</div>`}
 else $('listSummary').innerHTML='';
 const ban=swapOnly?`<div class="sw-filter"><span>🤝 Mostrando só as trocas pendentes de devolução</span><button class="btn small" data-act="swapall">Ver todos os plantões ✕</button></div>`:'';
 if(!arr.length){$('allShifts').innerHTML=ban+(swapOnly?'<div class="empty">Nenhuma troca pendente. Tudo devolvido! 🤝</div>':active?'<div class="empty">Nenhum plantão com estes filtros. Ajuste o período ou toque em “Limpar filtros”.</div>':'<div class="empty">Nenhum plantão encontrado. Use “Novo plantão” para cadastrar um serviço.</div>');return}
 const groups=new Map();for(const s of arr){const k=s.date.slice(0,7);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(s)}
 let html='';for(const [k,list] of groups){const mins=list.filter(s=>!isCededShift(s)&&!isAvulso(s)&&s.status==='Realizado').reduce((n,s)=>n+shiftInterval(s).minutes,0);html+=`<div class="month-head"><div>${cap(parseDate(k+'-01').toLocaleDateString('pt-BR',{month:'long',year:'numeric'}))}</div><span>${list.length} plantão(ões) · ${fmtH(mins)} realizadas</span></div><div class="shift-list">${list.map(s=>shiftCard(s,true)).join('')}</div>`}
 $('allShifts').innerHTML=ban+html}

/* ---------- estatísticas ---------- */
function statsRange(){const p=$('statsPreset').value,n=new Date();let a,b;
 if(p==='week'){a=startOfWeek(n);b=new Date(a);b.setDate(b.getDate()+7)}
 else if(p==='month'){a=new Date(n.getFullYear(),n.getMonth(),1);b=new Date(n.getFullYear(),n.getMonth()+1,1)}
 else if(p==='lastmonth'){a=new Date(n.getFullYear(),n.getMonth()-1,1);b=new Date(n.getFullYear(),n.getMonth(),1)}
 else if(p==='year'){a=new Date(n.getFullYear(),0,1);b=new Date(n.getFullYear()+1,0,1)}
 else{a=parseDate($('statsStart').value||isoDate(n));b=parseDate($('statsEnd').value||isoDate(n));if(b<a){const t=a;a=b;b=t}a.setHours(0,0,0,0);b.setHours(0,0,0,0);b.setDate(b.getDate()+1)}
 return[a.getTime(),b.getTime()]}
function renderStats(){
 const [aa,bb]=statsRange(),arr=state.shifts.filter(s=>!isCededShift(s)&&!isAvulso(s)&&overlaps(s,aa,bb)),sum=xs=>xs.reduce((n,s)=>n+minutesIn(s,aa,bb),0);
 const done=arr.filter(s=>s.status==='Realizado'),planned=arr.filter(s=>s.status==='Previsto'),notDone=arr.filter(s=>s.status==='Não realizado'),canc=arr.filter(s=>s.status==='Cancelado');
 const blk=arr.filter(isBlocking),rate=(done.length+notDone.length+canc.length)?Math.round(done.length/(done.length+notDone.length+canc.length)*100)+'%':'—';
 const met=(l,v,s='')=>`<div class="metric"><div class="label">${l}</div><div class="value">${v}</div>${s?`<div class="sub">${s}</div>`:''}</div>`;
 const comp=blk.filter(isCompulsorio);
 $('statsMetrics').innerHTML=met('Horas realizadas',fmtH(sum(done)))+met('Horas previstas',fmtH(sum(planned)))+met('Plantões realizados',done.length)+met('Plantões previstos',planned.length)+met('Normais',blk.filter(s=>s.type==='normal').length,'previstos + realizados')+met('RAS',blk.filter(s=>s.type==='ras').length,'previstos + realizados')+met('RAS compulsórios '+IC('star'),comp.length,comp.length?fmtH(sum(comp))+' previstos + realizados':'nenhum no período')+met('Aproveitamento',rate,'realizados ÷ (realizados + cancelados + não realizados)')+met('Duração média',done.length?fmtH(sum(done)/done.length):'—','plantões realizados')+met('Cancelados / não realizados',canc.length+notDone.length);
 const inc=s=>basis==='all'?isBlocking(s):basis==='real'?s.status==='Realizado':s.status==='Previsto',list=arr.filter(inc);
 // tendência
 const days=Math.round((bb-aa)/DAY),dm=dayMap(list,aa,bb),today=isoDate(new Date());let bk=[];
 if(days<=62){for(let i=0;i<days;i++){const d=new Date(aa);d.setDate(d.getDate()+i);const k=isoDate(d),e=dm.get(k)||{r:0,p:0};bk.push({label:days<=7?WD[d.getDay()]+' '+d.getDate():String(d.getDate()),r:e.r,p:e.p,hi:k===today,tip:fmtDate(k,{weekday:'short',day:'2-digit',month:'2-digit'})})}$('trendTitle').textContent='Horas por dia'}
 else{const mm=new Map();dm.forEach((e,k)=>{const mk=k.slice(0,7);const o=mm.get(mk)||{r:0,p:0};o.r+=e.r;o.p+=e.p;mm.set(mk,o)});const ks=[...mm.keys()].sort();if(ks.length){let [y,m]=ks[0].split('-').map(Number);const [ye,me]=ks[ks.length-1].split('-').map(Number);while(y<ye||(y===ye&&m<=me)){const k=`${y}-${pad(m)}`,e=mm.get(k)||{r:0,p:0},lb=parseDate(k+'-01').toLocaleDateString('pt-BR',{month:'short'}).replace('.','');bk.push({label:cap(lb),r:e.r,p:e.p,tip:cap(parseDate(k+'-01').toLocaleDateString('pt-BR',{month:'long',year:'numeric'}))});m++;if(m>12){m=1;y++}}}$('trendTitle').textContent='Horas por mês'}
 $('trendChart').innerHTML=bk.length&&bk.some(b=>b.r+b.p>0)?barsSvg(bk,{every:bk.length>14?5:0,aria:'Horas no período'}):'<div class="empty">Sem horas registradas neste período.</div>';
 // categoria
 const rows=Object.keys(TYPES).filter(t=>!AVULSO_TYPES.includes(t)).map(t=>({l:TYPES[t].label,h:TYPES[t].svg+esc(TYPES[t].label),v:sum(list.filter(s=>s.type===t)),c:TYPES[t].color})),tot=rows.reduce((n,r)=>n+r.v,0);
 $('typeChart').innerHTML=donut(rows,[fmtH(tot),'no período']);
 // situação
 $('statusChart').innerHTML=hbars(STATUSES.map(st=>({l:st,v:sum(arr.filter(s=>s.status===st)),c:STATUS_COLOR[st]})),'Sem registros neste período.');
 // dia da semana
 const wd=Array.from({length:7},(_,i)=>({label:WD[i],r:0,p:0,tip:WD[i]}));dm.forEach((e,k)=>{const i=parseDate(k).getDay();wd[i].r+=e.r;wd[i].p+=e.p});
 $('weekdayChart').innerHTML=wd.some(b=>b.r+b.p>0)?barsSvg(wd,{aria:'Horas por dia da semana'}):'<div class="empty">Sem dados neste período.</div>';
 // locais
 const pl=new Map();for(const s of list){const k=s.location||'Sem local';pl.set(k,(pl.get(k)||0)+minutesIn(s,aa,bb))}
 $('placeChart').innerHTML=hbars([...pl].sort((x,y)=>y[1]-x[1]).slice(0,5).map(([l,v])=>({l,v,c:'var(--accent)'})),'Nenhum local informado.');renderEarnStats(aa,bb)}

