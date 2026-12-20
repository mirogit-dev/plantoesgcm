'use strict';
/* ---------- RAS a Receber (v4.4; redesign v8.5; valores do RAS v8.7) ----------
   Ordem da tela: título → seletor de mês → Meta (expansível, no topo) →
   resumo financeiro → resumo consolidado → lista do mês → comparativo
   recolhível (fechado) → aviso curto. Card "Valores do RAS" (v8.7) entre a
   lista e o comparativo: configuração não compete com Meta/resumo. Cálculos/corte/competência e o
   comportamento da meta não mudaram: só a apresentação. */
let rasYM=null;
function rasStats(ym){const r=rasMonth(state.shifts,curPay(),ym),d=r.done,p=r.planned;
 return{ym,d,p,cents:d.cents+p.cents,minutes:d.minutes+p.minutes,count:d.count+p.count,
  tCount:d.transitCount+p.transitCount,tCents:d.transitCents+p.transitCents,tMinutes:d.transitMinutes+p.transitMinutes,
  cCount:d.compCount+p.compCount,cCents:d.compCents+p.compCents,cMinutes:d.compMinutes+p.compMinutes}}
const rrMv=c=>state.settings.hideValues?'R$ •••••':fmtBRL(c);
const ymYY=ym=>ymShort(ym)+'/'+ym.slice(2,4);
function renderRasr(){
 const now=nowYM();if(!rasYM)rasYM=now;const ym=rasYM,S=rasStats(ym),pay=curPay();
 $('rasLabel').textContent=ymLabel(ym);
 const tag=ym>now?'Projeção':ym===now?'Mês atual':'Mês passado';
 /* resumo financeiro: total em destaque, realizado verde × previsto roxo lado
    a lado com a quantidade, previsão de pagamento secundária (sem repetir o
    mês nos títulos internos — ele já está no seletor) */
 $('rasHero').innerHTML=`<div class="label">${IMGIC('total')}Total a receber</div><div class="pay-big">${rrMv(S.cents)}</div><div class="pay-sub"><span>Realizado + previsto</span><span class="pill rr-pill">${tag}</span></div>
 <div class="rr-tiles"><div class="rr-tile done"><div class="label">${IMGIC('realizado')}Realizado</div><div class="rr-v">${rrMv(S.d.cents)}</div><div class="sub">${S.d.count} RAS</div></div><div class="rr-tile plan"><div class="label">${IMGIC('previsto')}Previsto</div><div class="rr-v">${rrMv(S.p.cents)}</div><div class="sub">${S.p.count} RAS</div></div></div>
 <div class="rr-pay">${IMGIC('pagamento')}Previsão de pagamento: contracheque de <b>${ymLabel(addMonths(ym,1))}</b>${S.p.count?' · o previsto só entra se for realizado':''}.</div>`;
 /* resumo consolidado (substitui o card de horas fragmentado): grade
    RAS · Horas · Valor/hora, linha realizado/previsto e os recortes
    Compulsórios e Trânsito com quantidade, horas, valor e contexto */
 const avgH=S.minutes?Math.round(S.cents/(S.minutes/60)):0;
 const split=(cls,ico,l,b)=>`<div class="rr-split-row ${cls}">${IMGIC(ico)}<span class="rr-split-l">${l}</span><span>${b.count} RAS</span><strong>${fmtH(b.minutes)}</strong></div>`;
 const cut=(ico,l,ctx,n,mins,cents)=>`<div class="rr-cut"><div class="rr-cut-l"><b>${ico}${l}</b><small>${ctx}</small></div><div class="rr-cut-v"><span>${n} RAS · ${fmtH(mins)}</span><strong>${rrMv(cents)}</strong></div></div>`;
 $('rasHours').innerHTML=`<div class="label">Resumo</div>
 <div class="rr-grid"><div class="rr-g"><span>${IMGIC('ras')}RAS</span><b>${S.count}</b></div><div class="rr-g"><span>${IMGIC('horas')}Horas</span><b>${fmtH(S.minutes)}</b></div><div class="rr-g"><span>${IMGIC('valor')}Valor/hora</span><b>${S.minutes?'≈ '+rrMv(avgH):'—'}</b></div></div>
 <div class="rr-split">${split('done','realizado','Realizado',S.d)}${split('plan','previsto','Previsto',S.p)}</div>
 <div class="rr-cuts">${cut(IMGIC('compulsorio'),'Compulsórios',S.cCount?`${S.cCount} de ${S.count} RAS do mês`:'nenhum neste mês',S.cCount,S.cMinutes,S.cCents)}${cut(IMGIC('transito'),'Trânsito',S.tCount?'taxa por hora maior':'nenhum neste mês',S.tCount,S.tMinutes,S.tCents)}</div>
 ${(S.cCount&&S.tCount)?'<div class="hint rr-overlap">Um RAS pode ser compulsório e de trânsito ao mesmo tempo: os recortes se sobrepõem e não somam o total.</div>':''}`;
 $('sumGoalRas').textContent=goalSummary(ym);
 const pr=profileFor(pay,ym);
 $('sumRasRates').textContent=`Padrão ${rrMv(pr.rasRate)}/h · Trânsito ${rrMv(pr.rasTransit)}/h`;
 const rf=$('rasRatesForm');if($('cardRasRates').open&&rf.dataset.ym!==ym)mountRasRates(ym);
 const g=goalCard(ym);$('rasGoal').innerHTML=g||goalInvite(ym);
 const gf=$('rasGoalForm');if($('cardGoalRas').open&&gf.dataset.ym!==ym)mountGoalForm(ym);
 const list=state.shifts.filter(s=>s.type==='ras'&&ymOf(s.date)===ym&&(s.status==='Realizado'||s.status==='Previsto')).sort((a,b)=>shiftInterval(a).start-shiftInterval(b).start);
 $('rasListCount').textContent=list.length?`${list.length} RAS`:'';$('rasListCount').style.display=list.length?'':'none';
 $('rasList').innerHTML=list.length?list.map(s=>{const x=shiftInterval(s),v=rasValue(s,pay),done=s.status==='Realizado';
  return `<button type="button" class="rr-row ${done?'done':'plan'}" data-act="view" data-id="${esc(s.id)}"><div class="rr-d"><b>${esc(fmtDate(s.date,{day:'2-digit',month:'2-digit'}))}</b><small>${esc(fmtDate(s.date,{weekday:'short'}))}</small></div><div class="rr-m"><span>${esc(s.start)}–${esc(s.end)} · ${fmtH(x.minutes)}</span><small>${esc(s.location||'Local não informado')}</small><span class="rr-badges"><span class="badge ${done?'b-rr-done':'b-rr-plan'}">${done?'Realizado':'Previsto'}</span>${compBadge(s)}${s.transito?'<span class="badge b-transito">'+IMGIC('transito')+'Trânsito</span>':''}</span></div><div class="rr-r"><b>${rrMv(v)}</b></div></button>`}).join('')
  :'<div class="empty">Nenhum RAS neste mês — os realizados e agendados aparecem aqui.</div>';
 /* comparativo recolhível (details fechado no HTML): tabela compacta dos 3
    meses + uma linha de variação objetiva, sem barras repetindo a tabela */
 const A=rasStats(addMonths(ym,-1)),B=S,C=rasStats(addMonths(ym,1)),cols=[A,B,C];
 const row=(l,f)=>`<div class="rr-c-row"><span class="rr-c-l">${l}</span>${cols.map((c,i)=>`<span class="${i===1?'cur':''}">${f(c)}</span>`).join('')}</div>`;
 $('rasCmp').innerHTML=`<div class="rr-c-row rr-c-h"><span class="rr-c-l"></span>${cols.map((c,i)=>`<span class="${i===1?'cur':''}">${ymYY(c.ym)}${i===1?'<small>selecionado</small>':''}</span>`).join('')}</div>`+
  row(IMGIC('total')+'Total',c=>rrMv(c.cents))+row(IMGIC('realizado')+'Realizado',c=>rrMv(c.d.cents))+row(IMGIC('previsto')+'Previsto',c=>rrMv(c.p.cents))+row(IMGIC('horas')+'Horas',c=>fmtH(c.minutes))+row(IMGIC('ras')+'RAS',c=>String(c.count))+
  `<p class="rr-var-line">${esc(rasVariationText(A.ym,A.cents,B.ym,B.cents,state.settings.hideValues))}</p>`}
function mountGoalForm(ym){const box=$('rasGoalForm'),card=$('cardGoalRas');box.dataset.ym=ym;box.innerHTML=goalPanelHtml(ym);
 bindGoalPanel(ym,{done:()=>{card.open=false;toast('Meta de RAS salva.')},cancel:()=>{card.open=false},
  /* marcou "Não quero meta": fecha p/ estado discreto; desmarcou: remonta o painel */
  refresh:on=>{if(on)card.open=false;else mountGoalForm(ym)}})}
$('cardGoalRas').addEventListener('toggle',()=>{const card=$('cardGoalRas'),box=$('rasGoalForm');
 if(card.open){if(box.dataset.ym!==(rasYM||nowYM()))mountGoalForm(rasYM||nowYM())}
 else{box.innerHTML='';delete box.dataset.ym}});
/* link Configurações do widget da inicial (v8.8): navega ao RAS a Receber
   no mês corrente e abre o card da Meta já expandido */
function openGoalConfig(){rasYM=nowYM();navigate('rasr');const card=$('cardGoalRas');card.open=true;const reduced=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;card.scrollIntoView({behavior:reduced?'auto':'smooth',block:'start'})}
$('rasPrev').onclick=()=>{rasYM=addMonths(rasYM||nowYM(),-1);renderRasr()};
$('rasNext').onclick=()=>{rasYM=addMonths(rasYM||nowYM(),1);renderRasr()};
$('rasLabel').onclick=()=>{rasYM=nowYM();renderRasr()};

/* valores do RAS (v8.7): card expansível de configuração, fechado por padrão.
   Salvar grava perfil vigente a partir do mês navegado (withRasRates):
   meses anteriores mantêm os valores deles. */
function mountRasRates(ym){const box=$('rasRatesForm'),card=$('cardRasRates'),pr=profileFor(curPay(),ym);
 box.dataset.ym=ym;
 box.innerHTML=`<div class="form-layout rr-rates-form">
 <div class="form-group"><label for="rrRate">${IMGIC('ras')}RAS padrão (R$/h)</label><input id="rrRate" type="text" inputmode="decimal" autocomplete="off" value="${moneyInput(pr.rasRate)}"><span class="hint">vale para todo RAS, inclusive o compulsório</span></div>
 <div class="form-group"><label for="rrTransit">${IMGIC('transito')}RAS trânsito (R$/h)</label><input id="rrTransit" type="text" inputmode="decimal" autocomplete="off" value="${moneyInput(pr.rasTransit)}"><span class="hint">quando marcado “atividade no trânsito”</span></div>
 </div>
 <div class="notice rr-rates-note">Vale a partir de <b>${esc(ymLabel(ym).toLowerCase())}</b>; meses anteriores mantêm os valores deles.</div>
 <div class="form-actions rr-rates-actions"><button class="btn primary" id="rrSave">${IMGIC('cofrinho')}Salvar valores</button><button class="btn" id="rrCancel">Cancelar</button></div>`;
 $('rrCancel').onclick=()=>{card.open=false};
 $('rrSave').onclick=()=>{const rate=parseMoney($('rrRate').value),tr=parseMoney($('rrTransit').value);
  if(rate===null||tr===null||rate>1e9||tr>1e9){toast('Confira os valores: use apenas números, ex.: 38,58.');return}
  state.settings.pay=withRasRates(curPay(),ym,rate,tr);
  if(!save())return;card.open=false;renderAll();toast('Valores do RAS salvos.')}};
$('cardRasRates').addEventListener('toggle',()=>{const card=$('cardRasRates'),box=$('rasRatesForm');
 if(card.open){if(box.dataset.ym!==(rasYM||nowYM()))mountRasRates(rasYM||nowYM())}
 else{box.innerHTML='';delete box.dataset.ym}});
