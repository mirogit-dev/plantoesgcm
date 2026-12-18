'use strict';
/* ---------- meta de RAS mensal (v3.7): por quantidade ou por valor (R$) ----------
   settings.rasGoal = { def:{mode,qty,cents}, months:{ 'AAAA-MM': {mode,qty,cents} } }
   - def vale de agora em diante; months guarda metas "só para aquele mês".
   - Sem rasGoal (app antigo), usa a meta semanal anterior × 4 como ponto de partida. */
function sanitizeGoalCfg(g){g=g||{};return{mode:g.mode==='money'?'money':'qty',qty:Math.min(60,Math.max(0,Math.round(Number(g.qty))||0)),cents:Math.min(1e9,Math.max(0,Math.round(Number(g.cents))||0))}}
function sanitizeGoal(g){const months={};if(g&&g.months&&typeof g.months==='object')for(const k of Object.keys(g.months))if(isYM(k))months[k]=sanitizeGoalCfg(g.months[k]);return{def:sanitizeGoalCfg(g&&g.def),months}}
function goalFor(ym){const g=state.settings.rasGoal;if(g&&g.def)return(g.months&&g.months[ym])||g.def;const w=Number(state.settings.weeklyGoal)||0;/* 2 era o padrão antigo (nunca configurado): não conta como meta */return{mode:'qty',qty:w===2?0:Math.min(60,w*4),cents:0}}
function goalData(ym){
 const cfg=goalFor(ym),pay=curPay();let dq=0,pq=0;
 for(const s of state.shifts){if(!isBlocking(s)||!countsRas(s)||ymOf(s.date)!==ym)continue;if(s.status==='Realizado')dq++;else pq++}
 const rm=rasMonth(state.shifts,pay,ym),dc=rm.done.cents,pc=rm.planned.cents,n=rm.done.count+rm.planned.count;
 const avg=n?Math.round((dc+pc)/n):Math.round(8*profileFor(pay,ym).rasRate);
 const money=cfg.mode==='money',goal=money?cfg.cents:cfg.qty,have=money?dc+pc:dq+pq,missing=Math.max(0,goal-have);
 const need=money?(missing&&avg?Math.ceil(missing/avg):0):missing;
 const daysLeft=ym===nowYM()?daysInMonth(ym)-new Date().getDate()+1:null;
 return{cfg,money,goal,have,missing,need,dq,pq,dc,pc,avg,daysLeft,met:goal>0&&missing===0,pct:goal?Math.min(1,have/goal):0}}
const mvGoal=c=>state.settings.hideValues?'R$ •••••':fmtBRL(c);
function goalCard(ym){
 ym=ym||nowYM();const d=goalData(ym),mes=ymLabel(ym).split(' ')[0].toLowerCase();
 const head=`<div class="label goal-head">Meta · ${mes}</div>`;
 if(!d.goal)return '';
 const pace=d.daysLeft&&d.need&&!d.met?`<br>${d.daysLeft} dia${d.daysLeft>1?'s':''} restante${d.daysLeft>1?'s':''} · ~1 RAS a cada ${Math.max(1,Math.floor(d.daysLeft/d.need))} dia(s)`:(d.daysLeft&&d.met?'':'');
 let big,txt;
 if(d.money){big=Math.round(d.pct*100)+'%';
  txt=(d.met?`<b class="goal-ok">Meta batida 🎯</b>${d.have>d.goal?` (+${mvGoal(d.have-d.goal)})`:''}`:`Faltam <b>${mvGoal(d.missing)}</b> ≈ <b>${d.need} RAS</b>`)+`<br>${mvGoal(d.have)} de ${mvGoal(d.goal)}<br>${mvGoal(d.dc)} realizado · ${mvGoal(d.pc)} previsto`+pace}
 else{big=`${d.have}/${d.goal}`;
  txt=(d.met?`<b class="goal-ok">Meta batida 🎯</b>${d.have>d.goal?` (+${d.have-d.goal})`:''}`:`Faltam <b>${d.missing}</b> para marcar`)+`<br>${d.dq} realizado(s) · ${d.pq} previsto(s)`+(d.goal&&d.pq+d.dq?`<br>≈ ${mvGoal(d.dc+d.pc)} em RAS`:'')+pace}
 return `<div class="kpi card goal-card">${head}<div class="kpi-ring">${ring(d.pct,d.met?'var(--ok)':'var(--ras)',big,'meta de RAS no mês')}<div class="sub">${txt}</div></div></div>`}
/* formulário da meta: card expansível na tela RAS a Receber (v8.2) */
function goalFormHtml(ym){return `<div class="form-layout">
 <div class="form-group full"><span class="lbl">Tipo de meta</span><div class="seg" id="gMode" role="radiogroup" aria-label="Tipo de meta"><button type="button" class="seg-btn" data-m="qty">Quantidade de RAS</button><button type="button" class="seg-btn" data-m="money">Valor em R$</button></div></div>
 <div class="form-group full" id="gQtyBox"><label for="gQty">Quantos RAS neste mês?</label><input id="gQty" type="number" min="0" max="60" step="1" inputmode="numeric"></div>
 <div class="form-group full" id="gMoneyBox"><label for="gMoney">Quanto quer receber de RAS neste mês?</label><input id="gMoney" type="text" inputmode="decimal" placeholder="1.500,00" autocomplete="off"></div>
 <div class="form-group full"><div class="hint" id="gInfo" aria-live="polite"></div></div>
 <div class="form-group full"><label style="display:flex;gap:9px;align-items:center;font-weight:500"><input id="gOnly" type="checkbox" style="width:auto"> Valer só para este mês</label><span class="hint">Desmarcado, a meta continua nos meses seguintes até você mudar. Marcado, só ${esc(ymShort(ym))} usa esta meta.</span></div>
 </div><div class="notice" style="margin-top:0">Conta pelo mês em que o RAS é feito (realizados + previstos); o pagamento cai no mês seguinte. RAS e RAS Especial contam juntos. O valor usa as regras de Vencimentos. Deixe em branco (ou 0) para ficar sem meta: o widget some da tela inicial e o convite fica aqui.</div>
 <div class="form-actions"><button class="btn primary" id="gSave">Salvar meta</button><button class="btn" id="gCancel">Cancelar</button></div>`}
function bindGoalForm(ym,{done,cancel}){
 const cur=goalFor(ym),g=state.settings.rasGoal,onlyMonth=!!(g&&g.months&&g.months[ym]);
 let mode=cur.mode;$('gQty').value=cur.qty||'';$('gMoney').value=cur.cents?moneyInput(cur.cents):'';$('gOnly').checked=onlyMonth;
 const avg=goalData(ym).avg;
 function paint(){document.querySelectorAll('#gMode .seg-btn').forEach(b=>b.classList.toggle('on',b.dataset.m===mode));$('gQtyBox').classList.toggle('hidden',mode!=='qty');$('gMoneyBox').classList.toggle('hidden',mode!=='money');
  if(mode==='qty'){const q=Number($('gQty').value)||0;$('gInfo').textContent=q?`≈ ${fmtBRL(q*avg)} em RAS (usando ~${fmtBRL(avg)} por RAS).`:''}
  else{const c=parseMoney($('gMoney').value);$('gInfo').textContent=c?`≈ ${Math.ceil(c/avg)} RAS (usando ~${fmtBRL(avg)} por RAS).`:''}}
 $('gMode').addEventListener('click',e=>{const b=e.target.closest('[data-m]');if(!b)return;mode=b.dataset.m;paint()});$('gQty').oninput=paint;$('gMoney').oninput=paint;paint();
 $('gCancel').onclick=cancel;
 $('gSave').onclick=()=>{let cfg;
  if(mode==='qty'){const q=$('gQty').value.trim()===''?0:Number($('gQty').value);if(!Number.isInteger(q)||q<0||q>60){toast('Informe uma quantidade de 0 a 60 RAS.');return}cfg={mode,qty:q,cents:cur.cents||0}}
  else{const c=$('gMoney').value.trim()===''?0:parseMoney($('gMoney').value);if(c===null||c>1e8){toast('Valor inválido. Exemplo: 1.500,00');return}cfg={mode,qty:cur.qty||0,cents:c}}
  const base=sanitizeGoal(state.settings.rasGoal||{def:goalFor(ym)});
  if($('gOnly').checked)base.months[ym]=sanitizeGoalCfg(cfg);else{base.def=sanitizeGoalCfg(cfg);delete base.months[ym]}
  state.settings.rasGoal=base;if(!save())return;renderAll();done()}}

/* convite quando a função está ativa e não há meta no mês (v8.2) */
function goalInvite(ym){return `<div class="sub" style="line-height:1.5">Você ainda não definiu uma meta de RAS para ${esc(ymLabel(ym).split(' ')[0].toLowerCase())}.<br><b>Expanda este card e defina sua meta do mês</b> — por quantidade de RAS ou por valor em R$. RAS e RAS Especial contam juntos.</div>`}
function goalSummary(ym){const g=goalFor(ym),goal=g.mode==='money'?(g.cents?mvGoal(g.cents):''):(g.qty?`${g.qty} RAS`:'');return goal?`Meta de ${ymLabel(ym).split(' ')[0].toLowerCase()}: ${goal}`:'Sem meta neste mês — toque para definir'}
