'use strict';
/* ---------- meta de RAS mensal: por horas ou por valor (R$) ----------
   settings.rasGoal = { def:{mode,hours,cents}, months:{ 'AAAA-MM': {mode,hours,cents} }, off?:true }
   - def vale de agora em diante; months guarda metas "só para aquele mês".
   - off:true (v8.4, "Não quero meta"): meta desativada por escolha — sem convite,
     sem widget na inicial; def/months ficam guardados e voltam ao desmarcar.
     Backup antigo sem o campo = meta ativa, como sempre.
   - v8.6 (Pablo, 19/12): a unidade "quantidade de RAS" virou HORAS. Meta antiga
     por quantidade (mode 'qty', incl. backup antigo) converte pelo RAS padrão
     de 6h (pode esticar p/ 8h/12h; correção v8.9, era ×12): hours = qty × 6.
     O campo qty continua gravado como espelho (hours ÷ 6) para uma versão
     antiga ainda enxergar uma meta aproximada. Meta já gravada em horas/valor
     (incl. convertida ×12 testando 8.6–8.8) não é re-migrada.
   - Estimativas sempre pelo RAS COMUM: rasRate vigente do perfil do mês
     (valor/hora comum, sem trânsito e sem média do mês).
   - v9 (Pablo, 19/12): a CONCLUSÃO da meta conta SÓ o realizado — previsto
     pode ser cancelado/não concluído. %/anel/barra principal/faltam/
     planejamento saem do realizado; o previsto segue visível como informação
     (chips, segmento claro na barra e "o previsto cobre, falta realizar").
   - Sem rasGoal (app antigo), usa a meta semanal anterior × 4 × 6h como ponto de partida. */
const GOAL_RAS_HOURS=6,GOAL_MAX_HOURS=744;
function sanitizeGoalCfg(g){g=g||{};
 const rawHours=g.hours!==undefined&&g.hours!==null&&g.hours!==''?Number(g.hours):(Number(g.qty)||0)*GOAL_RAS_HOURS;
 const hours=Math.min(GOAL_MAX_HOURS,Math.max(0,Math.round(rawHours)||0));
 return{mode:g.mode==='money'?'money':'hours',hours,qty:Math.min(60,Math.round(hours/GOAL_RAS_HOURS)),cents:Math.min(1e9,Math.max(0,Math.round(Number(g.cents))||0))}}
function sanitizeGoal(g){const months={};if(g&&g.months&&typeof g.months==='object')for(const k of Object.keys(g.months))if(isYM(k))months[k]=sanitizeGoalCfg(g.months[k]);return{def:sanitizeGoalCfg(g&&g.def),months,...(g&&g.off===true?{off:true}:{})}}
const goalOff=()=>!!(state.settings.rasGoal&&state.settings.rasGoal.off===true);
function goalFor(ym){const g=state.settings.rasGoal;if(g&&g.def)return sanitizeGoalCfg((g.months&&g.months[ym])||g.def);const w=Number(state.settings.weeklyGoal)||0;/* 2 era o padrão antigo (nunca configurado): não conta como meta */return sanitizeGoalCfg({mode:'hours',hours:w===2?0:w*4*GOAL_RAS_HOURS,cents:0})}
/* valor/hora do RAS comum no mês (centavos/h) — base única das estimativas da meta */
const goalRate=ym=>profileFor(curPay(),ym).rasRate;
const fmtGoalH=min=>fmtH(min); /* minutos -> "72h" / "72h30" */
function goalData(ym){
 const cfg=goalFor(ym),pay=curPay();let dMin=0,pMin=0,dq=0,pq=0;
 for(const s of state.shifts){if(!isBlocking(s)||!countsRas(s)||ymOf(s.date)!==ym)continue;const mi=shiftInterval(s).minutes;if(s.status==='Realizado'){dMin+=mi;dq++}else{pMin+=mi;pq++}}
 const rm=rasMonth(state.shifts,pay,ym),dc=rm.done.cents,pc=rm.planned.cents;
 const pr=profileFor(pay,ym),rate=pr.rasRate,transitRate=pr.rasTransit; /* RAS comum: sem trânsito, sem média do mês */
 const off=goalOff(),money=cfg.mode==='money';
 /* v9: have = SÓ realizado (conclusão); planned é informação à parte */
 const goal=off?0:(money?cfg.cents:cfg.hours*60),have=money?dc:dMin,planned=money?pc:pMin;
 const missing=Math.max(0,goal-have);
 /* need = horas que ainda faltam do realizado (nos dois modos), taxa do RAS comum */
 const need=money?(missing&&rate?Math.ceil(missing/rate):0):Math.ceil(missing/60);
 const daysLeft=ym===nowYM()?daysInMonth(ym)-new Date().getDate()+1:null;
 const met=goal>0&&have>=goal;
 return{cfg,off,money,goal,have,planned,haveAll:have+planned,missing,need,dq,pq,dMin,pMin,dc,pc,rate,transitRate,daysLeft,met,
  covers:!met&&goal>0&&planned>=missing,pct:goal?Math.min(1,have/goal):0,
  pctPlanned:goal?Math.min(planned,missing)/goal:0}}
const mvGoal=c=>state.settings.hideValues?'R$ •••••':fmtBRL(c);
/* v11.5 (Pablo, 20/12): olho de privacidade esconde TAMBÉM as informações do
   card Meta de RAS (inicial e RAS a Receber) — não só os R$: horas, %, contagens
   de RAS e planejamento viram •••, anel/barra zeram p/ não vazar o progresso.
   Estrutura do card fica; dias restantes e a regra genérica dos 6h seguem. */
const goalHide=()=>!!state.settings.hideValues;
const mhGoal=min=>goalHide()?'•••':fmtGoalH(min);
const mnGoal=n=>goalHide()?'•••':String(n);
/* v11.3 (Pablo, 20/12): meta em HORAS também mostra os ganhos em R$, discreto.
   Estimativas (≈) pelo RAS comum do mês; realizado é o valor REAL (trânsito
   vale mais), sem ≈. Só exibição — cálculo/progresso da meta não mudam. */
function goalHoursMoney(d){if(d.money||!d.goal)return null;
 return{goalCents:Math.round(d.goal/60*d.rate),doneCents:d.dc,missingCents:Math.round(d.missing/60*d.rate)}}
function goalMoneyLine(d){const m=goalHoursMoney(d);if(!m)return '';
 const parts=[];
 if(d.rate)parts.push(`Meta ≈ ${mvGoal(m.goalCents)}`);
 parts.push(`feitos ${mvGoal(m.doneCents)}`);
 if(d.rate&&!d.met)parts.push(`faltam ≈ ${mvGoal(m.missingCents)}`);
 return parts.join(' · ')}
function goalCard(ym){
 ym=ym||nowYM();const d=goalData(ym),mes=ymLabel(ym).split(' ')[0].toLowerCase();
 const head=`<div class="label goal-head">Meta · ${mes}</div>`;
 if(!d.goal)return '';
 let big,txt;
 const hide=goalHide(),cover=!hide&&d.covers?`<br>O previsto cobre o que falta — falta realizar.`:'';
 if(d.money){big=hide?'•••':Math.round(d.pct*100)+'%';
  txt=(hide?`<b>Meta •••</b>`:d.met?`<b class="goal-ok">Meta mínima batida 🎯</b>${d.have>d.goal?` (+${mvGoal(d.have-d.goal)})`:''} — pode continuar`:`Faltam <b>${mvGoal(d.missing)}</b> ≈ <b>${d.need}h</b> de RAS`)+cover+`<br>${mvGoal(d.have)} realizados de ${mvGoal(d.goal)}<br>${mvGoal(d.pc)} previsto (só conta quando realizar)`}
 else{big=hide?'•••':`${fmtGoalH(d.have)}/${fmtGoalH(d.goal)}`;
  txt=(hide?`<b>Meta •••</b>`:d.met?`<b class="goal-ok">Meta mínima batida 🎯</b>${d.have>d.goal?` (+${fmtGoalH(d.have-d.goal)})`:''} — pode continuar`:`Faltam <b>${fmtGoalH(d.missing)}</b> de RAS`)+cover+`<br>${mhGoal(d.dMin)} realizadas de ${mhGoal(d.goal)} · ${mhGoal(d.pMin)} previstas (só contam quando realizar)`+`<br><span class="goal-money">${goalMoneyLine(d)}</span>`}
 return `<div class="kpi card goal-card">${head}<div class="kpi-ring">${ring(hide?0:d.pct,!hide&&d.met?'var(--ok)':'var(--ras)',big,hide?'meta de RAS oculta':'meta de RAS no mês')}<div class="sub">${txt}</div></div></div>`}

/* ---------- widget da Meta na tela inicial (v8.8) ----------
   Protótipo do ChatGPT filtrado pela Lume e aprovado pelo Pablo SEM o bloco
   Ritmo. Só estatística (regra dele): sem formulário, só o link Configurações.
   Dado real confirmado pelo Pablo: cada RAS tem duração inicial de 6 horas
   (não existe RAS de 3h) — o planejamento conta RAS de 6h pelos valores/hora
   vigentes (comum = rasRate, trânsito = rasTransit, card Valores do RAS). */
const GOAL_BLOCK_HOURS=6;
function goalPlan(d){ /* puro: quantos RAS de 6h faltam, comum ou trânsito */
 if(!d.goal||d.met)return null;
 const commonCents=GOAL_BLOCK_HOURS*d.rate,transitCents=GOAL_BLOCK_HOURS*d.transitRate;
 if(d.money)return{commonCents,transitCents,
  common:commonCents>0?Math.ceil(d.missing/commonCents):null,
  transit:transitCents>0?Math.ceil(d.missing/transitCents):null};
 const n=Math.ceil(d.missing/(GOAL_BLOCK_HOURS*60));
 return{commonCents,transitCents,common:n,transit:n}}
/* v11.9 (Pablo): Meta de RAS expansível igual ao Próximo Plantão — setinha,
   fechado só essencial, aberto completo; preferência local FORA do backup,
   padrão aberto. Privacidade mascara nos dois estados (v11.5). */
const GOAL_OPEN_KEY='gcm_goal_open_v1';
function goalOpenPref(){try{return localStorage.getItem(GOAL_OPEN_KEY)!=='0'}catch(e){return true}}
function toggleGoalCard(btn){
 const card=btn&&btn.closest?btn.closest('.gw'):document.querySelector('.gw');
 const open=!(card&&card.classList.contains('is-open'));
 try{localStorage.setItem(GOAL_OPEN_KEY,open?'1':'0')}catch(e){}
 const hadFocus=btn&&document.activeElement===btn;
 renderKpis();
 if(hadFocus){const el=document.querySelector('[data-goal-toggle]');if(el)el.focus({preventScroll:true})}}
function goalWidget(ym){
 ym=ym||nowYM();const d=goalData(ym);if(!d.goal)return '';
 const mes=cap(ymLabel(ym).split(' ')[0]),hide=goalHide(),pct=hide?0:Math.round(d.pct*100);
 const chip=d.daysLeft?`<span class="gw-days">📅 ${d.daysLeft} dia${d.daysLeft>1?'s':''} restante${d.daysLeft>1?'s':''}</span>`:'';
 const goalBig=d.money?mvGoal(d.goal):mhGoal(d.goal);
 const doneTxt=d.money?`${mvGoal(d.dc)} realizado`:`${mhGoal(d.dMin)} realizadas`;
 const restTxt=hide?'••• restantes':d.met?'meta alcançada':(d.money?`${mvGoal(d.missing)} restantes`:`${fmtGoalH(d.missing)} restantes`);
 const totalTxt=d.money?mvGoal(d.dc+d.pc):mhGoal(d.dMin+d.pMin);
 const plan=goalPlan(d);
 const coverHtml=!hide&&d.covers?`<div class="gw-cover">Faltam <b>${d.money?mvGoal(d.missing):fmtGoalH(d.missing)}</b> — o previsto cobre, falta realizar.</div>`:'';
 const planHtml=hide?`<div class="gw-plan"><div class="gw-plan-t">Planejamento da meta</div><div class="gw-plan-sub">Para atingir ${d.money?mvGoal(d.goal):mhGoal(d.goal)}, faltam aproximadamente:</div><div class="gw-plan-grid"><div class="gw-plan-box common"><b>••• RAS comuns</b><span>${mvGoal(plan?plan.commonCents:0)} cada · •••</span></div><div class="gw-plan-box transit"><b>••• RAS trânsito</b><span>${mvGoal(plan?plan.transitCents:0)} cada · •••</span></div></div></div>`
  :d.met?`<div class="gw-plan gw-met"><b>Meta batida 🎯</b><span>${d.have>d.goal?'Você passou da meta mínima em '+(d.money?mvGoal(d.have-d.goal):fmtGoalH(d.have-d.goal))+' só com o realizado — pode continuar: a meta é o mínimo, não o máximo.':'Meta mínima alcançada só com o realizado — pode continuar fazendo RAS: ela é o mínimo, não o máximo.'}</span></div>`
  :plan?`<div class="gw-plan"><div class="gw-plan-t">Planejamento da meta</div><div class="gw-plan-sub">Para atingir ${d.money?mvGoal(d.goal):fmtGoalH(d.goal)}, faltam aproximadamente:</div><div class="gw-plan-grid"><div class="gw-plan-box common"><b>${plan.common===null?'—':plan.common+' RAS comuns'}</b><span>${mvGoal(plan.commonCents)} cada · 6h</span></div><div class="gw-plan-box transit"><b>${plan.transit===null?'—':plan.transit+' RAS trânsito'}</b><span>${mvGoal(plan.transitCents)} cada · 6h</span></div></div></div>`:'';
 const open=goalOpenPref();
 /* v12.1 (Pablo: "o card meta do RAS, quase não minimiza"): fechado vira
    UMA faixa compacta — título + %/faltam + setinha, sem subtítulo, sem
    chip de dias e sem anel (o anel fica só no aberto). A causa do "quase
    não minimiza": .gw-details{display:grid} anulava o atributo hidden. */
 const mini=hide?`<span class="next-mini gw-mini">Meta •••</span>`
  :`<span class="next-mini gw-mini"><b>${pct}%</b>${d.met?' · 🎯 Meta batida':` · faltam <b>${d.money?mvGoal(d.missing):fmtGoalH(d.missing)}</b>`}</span>`;
 const toggle=`<button type="button" class="next-toggle" data-act="goaltoggle" data-goal-toggle aria-expanded="${open}" aria-controls="goalDetails" aria-label="${open?'Recolher':'Expandir'} Meta de RAS" title="${open?'Recolher':'Expandir'}"><span class="next-chev" aria-hidden="true">›</span></button>`;
 const head=open?`<div class="gw-head gw-summary"><div class="gw-title"><span aria-hidden="true">🎯</span><div><b>Meta de RAS</b><small>${esc(mes)} · ${d.money?'Meta mínima financeira':'Meta mínima em horas'}</small></div></div><span class="gw-head-r">${chip}${toggle}</span></div>`
  :`<div class="gw-head gw-summary gw-head-closed"><div class="gw-title"><span aria-hidden="true">🎯</span><b>Meta de RAS</b></div>${mini}${toggle}</div>`;
 return `<div class="card gw ${open?'is-open':'is-closed'}">
  ${head}
  <div class="gw-details" id="goalDetails"${open?'':' hidden'}>
  <div class="gw-main">${ring(hide?0:d.pct,!hide&&d.met?'var(--ok)':'var(--ras)',hide?'•••':pct+'%',hide?'da meta oculta':'da meta')}
   <div class="gw-goal"><span class="gw-goal-l">Meta mínima do mês</span><b class="gw-goal-v">${goalBig}</b>
   <div class="gw-bar" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100" aria-label="${hide?'Progresso da meta oculto':'Progresso da meta pelo realizado'}"><i class="gw-bar-done${d.met?' met':''}" style="width:${pct}%"></i><i class="gw-bar-plan" style="width:${hide?0:Math.round(d.pctPlanned*100)}%"></i></div>
   <div class="gw-rest"><span class="gw-done">${doneTxt}</span><span>${restTxt}</span></div>${coverHtml}</div></div>
  ${d.money?'':`<div class="gw-money">${goalMoneyLine(d)}</div>`}
  <div class="gw-chips">
   <div class="gw-chip done"><span>Realizados</span><b>${mnGoal(d.dq)} RAS · ${hide?'•••':fmtH(d.dMin)}</b></div>
   <div class="gw-chip plan"><span>Previstos</span><b>${mnGoal(d.pq)} RAS · ${hide?'•••':fmtH(d.pMin)}</b></div>
   <div class="gw-chip total"><span>Total previsto</span><b>${totalTxt}</b></div></div>
  ${planHtml}
  <div class="gw-foot"><span>ⓘ Cada RAS tem duração inicial de 6 horas.</span><button type="button" class="gw-cfg" data-act="goalconfig">⚙️ Configurações</button></div>
  </div>
 </div>`}
/* checklist de configurações no TOPO do card aberto (v8.6, pedido do Pablo):
   "Valer só para este mês" + "Não quero meta" agrupados, padrão das Configurações */
function goalChecksHtml(ym){const off=goalOff(),g=state.settings.rasGoal,onlyMonth=!!(g&&g.months&&g.months[ym]);
 return `<div class="goal-checks">${off?'<p class="goal-invite">Você optou por acompanhar o RAS sem meta. Desmarque abaixo para voltar a definir uma meta.</p>':`<label class="goal-only"><input id="gOnly" type="checkbox" ${onlyMonth?'checked':''}> <span>Valer só para este mês<small>Desmarcado, a meta continua nos meses seguintes até você mudar. Marcado, só ${esc(ymShort(ym))} usa esta meta.</small></span></label>`}<label class="goal-only goal-off-row"><input id="gOff" type="checkbox" ${off?'checked':''}> <span>Não quero meta<small>Acompanhar o RAS sem meta: some o convite e o widget da tela inicial.</small></span></label></div>`}
/* formulário da meta: card expansível na tela RAS a Receber (v8.2) */
function goalFormHtml(ym){return `<div class="form-layout goal-form">
 <div class="form-group full"><span class="lbl">Tipo de meta</span><div class="seg" id="gMode" role="group" aria-label="Tipo de meta"><button type="button" class="seg-btn" data-m="hours" aria-pressed="false">Horas de RAS</button><button type="button" class="seg-btn" data-m="money" aria-pressed="false">Valor em R$</button></div></div>
 <div class="form-group full" id="gHoursBox"><label for="gHours">Quantas horas de RAS neste mês?</label><input id="gHours" type="number" min="0" max="${GOAL_MAX_HOURS}" step="1" inputmode="numeric"></div>
 <div class="form-group full" id="gMoneyBox"><label for="gMoney">Quanto quer receber de RAS neste mês?</label><input id="gMoney" type="text" inputmode="decimal" placeholder="1.500,00" autocomplete="off"></div>
 <div class="form-group full goal-info"><div class="hint" id="gInfo" aria-live="polite"></div></div>
 </div><div class="notice goal-note">A meta é o <b>mínimo</b> que você quer fazer no mês para melhorar o salário — não é um teto: passar dela é ganho a mais, e o Planejar RAS continua listando dias livres. Conta pelo mês do serviço, só o realizado conclui a meta (previsto é informação e pode ser cancelado); o pagamento cai no mês seguinte. Em branco (ou 0), fica sem meta.</div>
 <div class="form-actions goal-actions"><button class="btn primary" id="gSave">Salvar meta</button><button class="btn" id="gCancel">Cancelar</button></div>`}
function bindGoalForm(ym,{done,cancel}){
 const cur=goalFor(ym);
 let mode=cur.mode;$('gHours').value=cur.hours||'';$('gMoney').value=cur.cents?moneyInput(cur.cents):'';
 const rate=goalRate(ym);
 function paint(){document.querySelectorAll('#gMode .seg-btn').forEach(b=>{const on=b.dataset.m===mode;b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on))});$('gHoursBox').classList.toggle('hidden',mode!=='hours');$('gMoneyBox').classList.toggle('hidden',mode!=='money');
  if(mode==='hours'){const h=Number($('gHours').value)||0;$('gInfo').textContent=h&&rate?`≈ ${fmtBRL(h*rate)} pelo valor do RAS comum (${fmtBRL(rate)}/h).`:''}
  else{const c=parseMoney($('gMoney').value);$('gInfo').textContent=c&&rate?`≈ ${Math.ceil(c/rate)}h de RAS pelo valor do RAS comum (${fmtBRL(rate)}/h).`:''}}
 $('gMode').addEventListener('click',e=>{const b=e.target.closest('[data-m]');if(!b)return;mode=b.dataset.m;paint()});$('gHours').oninput=paint;$('gMoney').oninput=paint;paint();
 $('gCancel').onclick=cancel;
 $('gSave').onclick=()=>{let cfg;
  if(mode==='hours'){const h=$('gHours').value.trim()===''?0:Number($('gHours').value);if(!Number.isInteger(h)||h<0||h>GOAL_MAX_HOURS){toast(`Informe de 0 a ${GOAL_MAX_HOURS} horas de RAS.`);return}cfg={mode,hours:h,cents:cur.cents||0}}
  else{const c=$('gMoney').value.trim()===''?0:parseMoney($('gMoney').value);if(c===null||c>1e8){toast('Valor inválido. Exemplo: 1.500,00');return}cfg={mode,hours:cur.hours||0,cents:c}}
  const base=sanitizeGoal(state.settings.rasGoal||{def:goalFor(ym)});
  if($('gOnly').checked)base.months[ym]=sanitizeGoalCfg(cfg);else{base.def=sanitizeGoalCfg(cfg);delete base.months[ym]}
  state.settings.rasGoal=base;if(!save())return;renderAll();done()}}

/* convite quando a função está ativa e não há meta no mês (v8.2); desligada, nada (v8.4) */
function goalInvite(ym){if(goalOff())return '';return `<p class="goal-invite">Defina sua meta mínima de ${esc(ymLabel(ym).split(' ')[0].toLowerCase())} — o mínimo de RAS que você quer fazer no mês, por horas ou por valor em R$ (não é um teto). Todo RAS conta, inclusive o compulsório ⭐.</p>`}
function goalSummary(ym){if(goalOff())return 'Meta desativada — toque para reativar';const g=goalFor(ym),goal=g.mode==='money'?(g.cents?mvGoal(g.cents):''):(g.hours?(goalHide()?'••• de RAS':`${g.hours}h de RAS`):'');return goal?`Meta de ${ymLabel(ym).split(' ')[0].toLowerCase()}: ${goal}`:'Sem meta neste mês — toque para definir'}
/* "Não quero meta" (v8.4): marcar desativa sem apagar def/months,
   desmarcar restaura o estado anterior (meta guardada ou convite) */
function bindGoalOff(ym,refresh){$('gOff').onchange=()=>{const on=$('gOff').checked;
 const base=sanitizeGoal(state.settings.rasGoal||{def:goalFor(ym)});
 if(on)base.off=true;else delete base.off;
 state.settings.rasGoal=base;if(!save())return;renderAll();refresh(on);toast(on?'Meta desativada.':'Meta reativada.')}}
/* conteúdo do card aberto: checklist no topo; desligada = só o checklist,
   ativa = checklist + formulário */
function goalPanelHtml(ym){return goalChecksHtml(ym)+(goalOff()?'':goalFormHtml(ym))}
function bindGoalPanel(ym,{done,cancel,refresh}){
 if(!goalOff())bindGoalForm(ym,{done,cancel});
 bindGoalOff(ym,refresh)}
