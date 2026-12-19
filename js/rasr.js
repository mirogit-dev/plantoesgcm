'use strict';
/* ---------- RAS a Receber (v4.4): total, realizado e previsto do mês, horas, meta e comparativo ---------- */
let rasYM=null;
function rasStats(ym){const r=rasMonth(state.shifts,curPay(),ym),d=r.done,p=r.planned;
 return{ym,d,p,cents:d.cents+p.cents,minutes:d.minutes+p.minutes,count:d.count+p.count,tCount:d.transitCount+p.transitCount}}
const rrMv=c=>state.settings.hideValues?'R$ •••••':fmtBRL(c);
const hDelta=(a,b)=>{const d=a-b;if(d===0)return '<span class="muted">= igual</span>';const pc=b?Math.round(Math.abs(d)/b*100):null;return `<span class="delta ${d>0?'up':'down'}">${d>0?'▲ +':'▼ −'}${fmtH(Math.abs(d))}${pc===null?'':` (${d>0?'+':'−'}${pc}%)`}</span>`};
const mDelta=(a,b)=>state.settings.hideValues?'<span class="muted">•••••</span>':deltaHtml(a,b);
const ymYY=ym=>ymShort(ym)+'/'+ym.slice(2,4);
function renderRasr(){
 const now=nowYM();if(!rasYM)rasYM=now;const ym=rasYM,S=rasStats(ym),pay=curPay();
 $('rasLabel').textContent=ymLabel(ym);
 const tag=ym>now?'Projeção':ym===now?'Mês atual':'Mês passado';
 $('rasHero').innerHTML=`<div class="label">RAS a receber · ${ymLabel(ym)}</div><div class="pay-big">${rrMv(S.cents)}</div><div class="pay-sub"><span>Realizado + previsto</span><span class="pill rr-pill">${tag}</span></div>
 <div class="rr-tiles"><div class="rr-tile done"><div class="label">Realizado</div><div class="rr-v">${rrMv(S.d.cents)}</div><div class="sub">${S.d.count} RAS</div></div><div class="rr-tile plan"><div class="label">Previsto</div><div class="rr-v">${rrMv(S.p.cents)}</div><div class="sub">${S.p.count} RAS</div></div></div>
 <div class="hint" style="margin-top:10px">Será pago no contracheque de <b>${ymLabel(addMonths(ym,1))}</b>${S.p.count?'. O previsto só entra se for realizado.':'.'}</div>`;
 const avgH=S.minutes?Math.round(S.cents/(S.minutes/60)):0,avgR=S.count?Math.round(S.cents/S.count):0;
 $('rasHours').innerHTML=`<div class="label">Horas de RAS · ${ymLabel(ym)}</div><div class="pay-mid">${fmtH(S.minutes)}</div><div class="pay-sub"><span>Realizado + previsto</span></div>
 <div class="rr-tiles"><div class="rr-tile done"><div class="label">Realizadas</div><div class="rr-v">${fmtH(S.d.minutes)}</div></div><div class="rr-tile plan"><div class="label">Previstas</div><div class="rr-v">${fmtH(S.p.minutes)}</div></div></div>
 <div class="pay-chips"><span class="badge">${IC('car')}${S.count-S.tCount} padrão</span><span class="badge">${IC('light')}${S.tCount} trânsito</span><span class="badge">≈ ${rrMv(avgH)}/h</span><span class="badge">≈ ${rrMv(avgR)} por RAS</span></div>`;
 $('sumGoalRas').textContent=goalSummary(ym);
 const g=goalCard(ym);$('rasGoal').innerHTML=g||goalInvite(ym);
 const gf=$('rasGoalForm');if($('cardGoalRas').open&&gf.dataset.ym!==ym)mountGoalForm(ym);
 const list=state.shifts.filter(s=>(s.type==='ras'||s.type==='especial')&&ymOf(s.date)===ym&&(s.status==='Realizado'||s.status==='Previsto')).sort((a,b)=>shiftInterval(a).start-shiftInterval(b).start);
 $('rasList').innerHTML=list.length?list.map(s=>{const x=shiftInterval(s),v=rasValue(s,pay),done=s.status==='Realizado';
  return `<button type="button" class="rr-row ${done?'done':'plan'}" data-act="edit" data-id="${esc(s.id)}"><div class="rr-d"><b>${esc(fmtDate(s.date,{day:'2-digit',month:'2-digit'}))}</b><small>${esc(fmtDate(s.date,{weekday:'short'}))}</small></div><div class="rr-m"><span>${esc(s.start)}–${esc(s.end)} · ${fmtH(x.minutes)}${s.transito?' · '+IC('light'):''}</span><small>${esc(s.location||TYPES[s.type].label)}</small></div><div class="rr-r"><b>${rrMv(v)}</b><span class="badge ${done?'b-transito':''}">${done?'Realizado':'Previsto'}</span></div></button>`}).join(''):'<div class="empty">Nenhum RAS neste mês.</div>';
 const A=rasStats(addMonths(ym,-1)),B=S,C=rasStats(addMonths(ym,1)),cols=[A,B,C];
 const mx=Math.max(1,...cols.map(c=>c.cents)),mh=Math.max(1,...cols.map(c=>c.minutes));
 const cell=(f,c,cl)=>`<span class="${cl||''}">${f(c)}</span>`;
 const row=(l,f)=>`<div class="rr-c-row"><span class="rr-c-l">${l}</span>${cols.map((c,i)=>cell(f,c,i===1?'cur':'')).join('')}</div>`;
 const bars=(l,f,max,key)=>`<div class="rr-bars"><div class="rr-bt">${l}</div>${cols.map((c,i)=>`<div class="rr-b${i===1?' cur':''}"><span class="rr-bl">${ymYY(c.ym)}</span><div class="bar-track"><div class="rr-fill-d" style="width:${c.d[key]/max*100}%"></div><div class="rr-fill-p" style="width:${c.p[key]/max*100}%"></div></div><strong>${f(c)}</strong></div>`).join('')}<div class="rr-leg"><i class="d"></i> realizado <i class="p"></i> previsto</div></div>`;
 $('rasCmp').innerHTML=`<div class="rr-c-row rr-c-h"><span class="rr-c-l"></span>${cols.map((c,i)=>`<span class="${i===1?'cur':''}">${ymYY(c.ym)}${i===1?'<small>selecionado</small>':''}</span>`).join('')}</div>`+
  row('Total',c=>rrMv(c.cents))+row('Realizado',c=>rrMv(c.d.cents))+row('Previsto',c=>rrMv(c.p.cents))+row('Horas',c=>fmtH(c.minutes))+row('RAS',c=>String(c.count))+
  `<div class="rr-var"><div class="rr-bt">Variação mês a mês</div>
   <div class="rr-v-row"><span>${ymShort(A.ym)} → ${ymShort(B.ym)}</span><span>${mDelta(B.cents,A.cents)}</span><span>${hDelta(B.minutes,A.minutes)}</span></div>
   <div class="rr-v-row"><span>${ymShort(B.ym)} → ${ymShort(C.ym)}</span><span>${mDelta(C.cents,B.cents)}</span><span>${hDelta(C.minutes,B.minutes)}</span></div>
   <div class="hint" style="margin-top:4px">Como o valor muda de um mês para o seguinte.</div></div>`+
  bars('Em reais',c=>rrMv(c.cents),mx,'cents')+bars('Em horas',c=>fmtH(c.minutes),mh,'minutes')}
function mountGoalForm(ym){const box=$('rasGoalForm'),card=$('cardGoalRas');box.dataset.ym=ym;box.innerHTML=goalPanelHtml(ym);
 bindGoalPanel(ym,{done:()=>{card.open=false;toast('Meta de RAS salva.')},cancel:()=>{card.open=false},
  /* marcou "Não quero meta": fecha p/ estado discreto; desmarcou: remonta o painel */
  refresh:on=>{if(on)card.open=false;else mountGoalForm(ym)}})}
$('cardGoalRas').addEventListener('toggle',()=>{const card=$('cardGoalRas'),box=$('rasGoalForm');
 if(card.open){if(box.dataset.ym!==(rasYM||nowYM()))mountGoalForm(rasYM||nowYM())}
 else{box.innerHTML='';delete box.dataset.ym}});
$('rasPrev').onclick=()=>{rasYM=addMonths(rasYM||nowYM(),-1);renderRasr()};
$('rasNext').onclick=()=>{rasYM=addMonths(rasYM||nowYM(),1);renderRasr()};
$('rasLabel').onclick=()=>{rasYM=nowYM();renderRasr()};
