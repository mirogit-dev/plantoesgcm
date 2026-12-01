'use strict';
/* ---------- Estatísticas de cursos (v6.3): simples e objetivas, no período escolhido ---------- */
function renderCursoStats(aa,bb){
 const card=$('cursoCard'),all=state.shifts.filter(isCurso),has=all.length>0;card.classList.toggle('hidden',!has);if(!has)return;
 const inR=s=>{const t=shiftInterval(s).start;return t>=aa&&t<bb};
 const done=all.filter(s=>s.status==='Realizado'&&inR(s)),plan=all.filter(s=>s.status==='Previsto'&&inR(s));
 const mins=xs=>xs.reduce((n,s)=>n+shiftInterval(s).minutes,0),dm=mins(done);
 const days=new Set(done.map(s=>s.date)).size;
 const met=(l,v,s)=>`<div class="metric"><div class="label">${l}</div><div class="value">${v}</div>${s?`<div class="sub">${s}</div>`:''}</div>`;
 $('cursoMetrics').innerHTML=met('Realizados',String(done.length),days?`${days} dia(s) de curso`:'no período')+met('Horas de curso',fmtH(dm),'realizadas')+met('Previstos',String(plan.length),plan.length?fmtH(mins(plan)):'no período')+met('Média por dia',days?fmtH(dm/days):'—','dos dias realizados');
 const g=new Map();for(const s of done){const k=(s.description||'').trim().replace(/\s+/g,' '),key=k.toLowerCase()||'—',o=g.get(key)||{n:k||'Sem nome',c:0,m:0,d:new Set()};o.c++;o.m+=shiftInterval(s).minutes;o.d.add(s.date);g.set(key,o)}
 const rows=[...g.values()].sort((a,b)=>b.m-a.m),max=rows[0]?rows[0].m:1;
 $('cursoList').innerHTML=rows.length?`<div class="label" style="margin:14px 0 6px">Por curso</div>`+rows.map(r=>`<div class="cs-row"><div class="cs-top"><b>${esc(r.n)}</b><span>${r.d.size} dia(s) · ${fmtH(r.m)}</span></div><div class="cs-bar"><i style="width:${Math.max(4,Math.round(r.m/max*100))}%"></i></div></div>`).join(''):'<div class="empty">Nenhum curso realizado no período.</div>';
 const nx=all.filter(s=>s.status==='Previsto'&&shiftInterval(s).end>Date.now()).sort((a,b)=>shiftInterval(a).start-shiftInterval(b).start)[0];
 $('cursoNext').innerHTML=nx?`Próximo curso: <b>${esc(nx.description||'Curso')}</b> em ${fmtDate(nx.date)}, ${nx.start}–${nx.end}.`:''}
