'use strict';
/* ---------- meta de RAS mensal: por horas ou por valor (R$) ----------
   settings.rasGoal = { def:{mode,hours,cents}, months:{ 'AAAA-MM': {mode,hours,cents} }, off?:true }
   - def vale de agora em diante; months guarda metas "só para aquele mês".
   - off:true (v8.4, "Não quero meta"): meta desativada por escolha — sem convite,
     sem widget na inicial; def/months ficam guardados e voltam ao desmarcar.
     Backup antigo sem o campo = meta ativa, como sempre.
   - v8.6 (Pablo, 19/12): a unidade "quantidade de RAS" virou HORAS. Meta antiga
     por quantidade (mode 'qty', incl. backup antigo) converte assumindo o RAS
     comum de 12h: hours = qty × 12. O campo qty continua gravado como espelho
     (hours ÷ 12) para uma versão antiga ainda enxergar uma meta aproximada.
   - Estimativas sempre pelo RAS COMUM: rasRate vigente do perfil do mês
     (valor/hora comum, sem trânsito e sem média do mês).
   - Sem rasGoal (app antigo), usa a meta semanal anterior × 4 × 12h como ponto de partida. */
const GOAL_RAS_HOURS=12,GOAL_MAX_HOURS=744;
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
 const rate=profileFor(pay,ym).rasRate; /* RAS comum: sem trânsito, sem média do mês */
 const off=goalOff(),money=cfg.mode==='money';
 const goal=off?0:(money?cfg.cents:cfg.hours*60),have=money?dc+pc:dMin+pMin,missing=Math.max(0,goal-have);
 /* need = horas que ainda faltam (nos dois modos), pela taxa do RAS comum */
 const need=money?(missing&&rate?Math.ceil(missing/rate):0):Math.ceil(missing/60);
 const daysLeft=ym===nowYM()?daysInMonth(ym)-new Date().getDate()+1:null;
 return{cfg,off,money,goal,have,missing,need,dq,pq,dMin,pMin,dc,pc,rate,daysLeft,met:goal>0&&missing===0,pct:goal?Math.min(1,have/goal):0}}
const mvGoal=c=>state.settings.hideValues?'R$ •••••':fmtBRL(c);
function goalCard(ym){
 ym=ym||nowYM();const d=goalData(ym),mes=ymLabel(ym).split(' ')[0].toLowerCase();
 const head=`<div class="label goal-head">Meta · ${mes}</div>`;
 if(!d.goal)return '';
 const pace=d.daysLeft&&d.need&&!d.met?`<br>${d.daysLeft} dia${d.daysLeft>1?'s':''} restante${d.daysLeft>1?'s':''} · ~${Math.max(1,Math.ceil(d.need/d.daysLeft))}h de RAS por dia`:'';
 let big,txt;
 if(d.money){big=Math.round(d.pct*100)+'%';
  txt=(d.met?`<b class="goal-ok">Meta batida 🎯</b>${d.have>d.goal?` (+${mvGoal(d.have-d.goal)})`:''}`:`Faltam <b>${mvGoal(d.missing)}</b> ≈ <b>${d.need}h</b> de RAS`)+`<br>${mvGoal(d.have)} de ${mvGoal(d.goal)}<br>${mvGoal(d.dc)} realizado · ${mvGoal(d.pc)} previsto`+pace}
 else{big=`${fmtGoalH(d.have)}/${fmtGoalH(d.goal)}`;
  txt=(d.met?`<b class="goal-ok">Meta batida 🎯</b>${d.have>d.goal?` (+${fmtGoalH(d.have-d.goal)})`:''}`:`Faltam <b>${fmtGoalH(d.missing)}</b> de RAS`)+`<br>${fmtGoalH(d.dMin)} realizada(s) · ${fmtGoalH(d.pMin)} prevista(s)`+(d.dc+d.pc?`<br>≈ ${mvGoal(d.dc+d.pc)} em RAS`:'')+pace}
 return `<div class="kpi card goal-card">${head}<div class="kpi-ring">${ring(d.pct,d.met?'var(--ok)':'var(--ras)',big,'meta de RAS no mês')}<div class="sub">${txt}</div></div></div>`}
/* checklist de configurações no TOPO do card aberto (v8.6, pedido do Pablo):
   "Valer só para este mês" + "Não quero meta" agrupados, padrão das Configurações */
function goalChecksHtml(ym){const off=goalOff(),g=state.settings.rasGoal,onlyMonth=!!(g&&g.months&&g.months[ym]);
 return `<div class="goal-checks">${off?'<p class="goal-invite">Você optou por acompanhar o RAS sem meta. Desmarque abaixo para voltar a definir uma meta.</p>':`<label class="goal-only"><input id="gOnly" type="checkbox" ${onlyMonth?'checked':''}> <span>Valer só para este mês<small>Desmarcado, a meta continua nos meses seguintes até você mudar. Marcado, só ${esc(ymShort(ym))} usa esta meta.</small></span></label>`}<label class="goal-only goal-off-row"><input id="gOff" type="checkbox" ${off?'checked':''}> <span>Não quero meta<small>Acompanhar o RAS sem meta: some o convite e o widget da tela inicial.</small></span></label></div>`}
/* formulário da meta: card expansível na tela RAS a Receber (v8.2) */
function goalFormHtml(ym){return `<div class="form-layout goal-form">
 <div class="form-group full"><span class="lbl">Tipo de meta</span><div class="seg" id="gMode" role="radiogroup" aria-label="Tipo de meta"><button type="button" class="seg-btn" data-m="hours">Horas de RAS</button><button type="button" class="seg-btn" data-m="money">Valor em R$</button></div></div>
 <div class="form-group full" id="gHoursBox"><label for="gHours">Quantas horas de RAS neste mês?</label><input id="gHours" type="number" min="0" max="${GOAL_MAX_HOURS}" step="1" inputmode="numeric"></div>
 <div class="form-group full" id="gMoneyBox"><label for="gMoney">Quanto quer receber de RAS neste mês?</label><input id="gMoney" type="text" inputmode="decimal" placeholder="1.500,00" autocomplete="off"></div>
 <div class="form-group full goal-info"><div class="hint" id="gInfo" aria-live="polite"></div></div>
 </div><div class="notice goal-note">Conta pelo mês do serviço (horas realizadas + previstas, todo RAS) e o pagamento cai no mês seguinte. Em branco (ou 0), fica sem meta.</div>
 <div class="form-actions goal-actions"><button class="btn primary" id="gSave">Salvar meta</button><button class="btn" id="gCancel">Cancelar</button></div>`}
function bindGoalForm(ym,{done,cancel}){
 const cur=goalFor(ym);
 let mode=cur.mode;$('gHours').value=cur.hours||'';$('gMoney').value=cur.cents?moneyInput(cur.cents):'';
 const rate=goalRate(ym);
 function paint(){document.querySelectorAll('#gMode .seg-btn').forEach(b=>b.classList.toggle('on',b.dataset.m===mode));$('gHoursBox').classList.toggle('hidden',mode!=='hours');$('gMoneyBox').classList.toggle('hidden',mode!=='money');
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
function goalInvite(ym){if(goalOff())return '';return `<p class="goal-invite">Defina sua meta de ${esc(ymLabel(ym).split(' ')[0].toLowerCase())} — por horas de RAS ou por valor em R$. Todo RAS conta, inclusive o compulsório ⭐.</p>`}
function goalSummary(ym){if(goalOff())return 'Meta desativada — toque para reativar';const g=goalFor(ym),goal=g.mode==='money'?(g.cents?mvGoal(g.cents):''):(g.hours?`${g.hours}h de RAS`:'');return goal?`Meta de ${ymLabel(ym).split(' ')[0].toLowerCase()}: ${goal}`:'Sem meta neste mês — toque para definir'}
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
