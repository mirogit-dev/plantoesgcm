'use strict';
/* ---------- Vencimentos: página, configuração de valores e ganhos nas estatísticas ---------- */
let payYM=null;
const nowYM=()=>ymOf(isoDate(new Date()));
function curPay(){if(!state.settings.pay||!Array.isArray(state.settings.pay.profiles)||!state.settings.pay.profiles.length)state.settings.pay=defaultPay();return state.settings.pay}
/* v14.1: olho de privacidade também em Vencimentos/Estatísticas (auditoria pré-merge) —
   mascara R$, horas/contagens/% ligados a ganho; formulários de configuração não mascaram */
const payHide=()=>!!state.settings.hideValues;
const pv=c=>payHide()?'R$ •••••':fmtBRL(c);
const ph=m=>payHide()?'•••':fmtH(m);
const pn=n=>payHide()?'•••':n;
const pp=v=>payHide()?'•••%':fmtPct(v);

/* linha de valor nos cartões de plantão RAS */
function rasLine(s){
 if(s.type!=='ras'||(s.status!=='Realizado'&&s.status!=='Previsto'))return '';
 const v=rasValue(s,curPay());if(!v)return '';
 return s.status==='Realizado'?`<div class="s-meta pay-line">${IC('coin')}<b>${pv(v)}</b> · recebe em ${ymShort(addMonths(ymOf(s.date),1))}</div>`:`<div class="s-meta pay-line muted">${IC('coin')}${pv(v)} previsto</div>`}

/* ---------- página ---------- */
/* v14: ícones de Vencimentos com ?v= p/ furar cache HTTP de 404 da publicação em lotes */
const PAYIC=n=>`<img class="img-ico" src="img/icones/${n}.webp?v=143" alt="" aria-hidden="true" draggable="false">`;
const prow=(ic,l,note,v,cls='')=>`<div class="pay-row ${cls}"><div class="pr-l"><span class="pr-t">${ic?PAYIC(ic):''}${l}</span>${note?`<small>${note}</small>`:''}</div><b class="pr-v">${v}</b></div>`;
const payPlural=(n,s,p)=>n===1?s:p; /* v13.9: textos sem "(s)"/"(ões)" (plural já existe em backup.js) */
function baseNote(st){
 if(st.beforeStart)return 'antes do início do exercício';
 let n=st.partial?`proporcional: ${st.days}/${st.denom} dias · início em ${fmtDate(st.start)}`:'valor integral';
 if(st.faltas.minutes>0)n+=`<br>− ${pv(st.faltas.cents)} por ${ph(st.faltas.minutes)} de plantão normal não realizado (${pn(st.faltas.count)} ${payPlural(st.faltas.count,'plantão','plantões')}), carga de ${st.faltas.weekly} h semanais`;
 return n}
function renderPayBase(st){
 const pr=st.profile,def=payIsDefault(pr),pay=curPay(),since=pr.from<'2001-01'?'desde o início':'desde '+ymLabel(pr.from);
 const tile=(ic,l,v)=>`<div class="pb-t"><span>${PAYIC(ic)}${l}</span><b>${v}</b></div>`;
 /* v13.9/v14 (Pablo): Base de cálculo é CARD expansível de verdade
    (cabeçalho-botão + corpo), fechado só título/resumo/chip/setinha;
    o card persiste entre renders, estado não se perde ao trocar de mês. */
 $('payBase').classList.toggle('is-def',def);
 $('sumPayBase').textContent=(def?PAY_CARGO:'Meus valores')+' · '+(Number(pay.weekly)||40)+' h semanais';
 const chip=$('payBaseChip');chip.className='badge pb-chip '+(def?'def':'cust');chip.textContent=def?'Padrão do cargo':'Personalizado ✓';
 $('payBaseBody').innerHTML=`<div class="pb-cargo">${def?esc(PAY_CARGO):'Meus valores'} <small>· ${Number(pay.weekly)||40} h semanais</small></div>
 <div class="pb-grid">${tile('base','Vencimento base',pv(pr.base))}${tile('risco','Risco de vida',pp(pr.riskPct))}${tile('previdencia','Previdência',pp(pr.prevPct))}${tile('noturno','Adicional noturno',payHide()?'•••%':pr.nightPct?pp(pr.nightPct)+' · '+pr.nightFrom+'h–'+pr.nightTo+'h':'desligado')}</div>
 <div class="pb-start">${pay.start?`Primeiro dia de trabalho: <b>${fmtDate(pay.start)}</b>. Meses anteriores ficam zerados e o mês de início é proporcional.`:'Primeiro dia de trabalho não informado: todos os meses são calculados <b>integralmente</b>.'} <button type="button" class="link-btn" id="payStartBtn">Alterar</button></div>
 <div class="pb-note">${def?'Estes são os valores <b>padrão</b> de um Guarda Civil Municipal. Se o seu salário mudou, é diferente ou algo não bate com o contracheque, <b>ajuste quando quiser</b>: os meses anteriores não são alterados.':`Valores personalizados, vigentes ${since}. Mudou o salário? Crie uma nova vigência e os meses antigos continuam como estão.`}</div>
 <button type="button" class="btn ${def?'primary':''} pb-btn" id="payBaseBtn">${PAYIC('meus-valores')}${def?'Conferir e ajustar meus valores':'Ajustar meus valores'}</button>`}
function renderPay(){
 const pay=curPay(),now=nowYM();if(!payYM)payYM=now;
 const st=statement(state.shifts,pay,payYM,now),pr=st.profile;
 $('payLabel').textContent=ymLabel(payYM);renderPayBase(st);
 const isFuture=payYM>now,isNow=payYM===now;
 $('payHero').innerHTML=`<div class="label">${PAYIC('liquido')}Líquido estimado · ${ymLabel(payYM)}</div><div class="pay-big">${pv(st.net)}</div><div class="pay-sub"><span>Bruto <b>${pv(st.gross)}</b></span><span>Descontos <b>${pv(st.disc)}</b></span></div>${isFuture?'<span class="pill">Projeção</span>':isNow?'<span class="pill">Mês atual</span>':''}`+
  `<div class="pay-plan"><div class="pp-l">Com previstos <small>(realizados + previstos)</small></div><div class="pp-v">${pv(st.netPlan)}</div><div class="pp-n">${st.rasPlanned.count||st.night.planned.count?`Soma ${st.rasPlanned.count?`<b>${pv(st.rasPlanned.cents)}</b> de ${pn(st.rasPlanned.count)} RAS ${payPlural(st.rasPlanned.count,'previsto','previstos')} de ${ymLabel(st.rasPaidFrom)}`:''}${st.rasPlanned.count&&st.night.planned.count?' e ':''}${st.night.planned.count?`<b>${pv(st.night.planned.cents)}</b> de adicional noturno de ${ymLabel(st.rasPaidFrom)} em ${pn(st.night.planned.count)} ${payPlural(st.night.planned.count,'plantão','plantões')} de 24h ${payPlural(st.night.planned.count,'previsto','previstos')}`:''}. Vale se você realizar todos os previstos.`:`Nenhum RAS nem plantão de 24h previsto — por isso, igual ao líquido acima.`}</div></div>`;
 const rp=st.rasPaid,w=st.rasWin,dm=d=>fmtDate(d).slice(0,5),rasTitle=w.custom?`RAS de ${dm(w.from)} a ${dm(w.to)}`:`RAS de ${ymLabel(st.rasPaidFrom)}`;
 const exRow=x=>prow('lancamento',esc(x.label),`lançamento manual · <button type="button" class="link-btn" data-xe="${esc(x.id)}">Editar</button>`,(x.kind==='desc'?'− ':'')+pv(x.cents),x.kind==='desc'?'neg':'');
 const rasNote=(w.custom?'corte antecipado da folha · ':'')+(rp.count?`${pn(rp.count)} RAS · ${ph(rp.minutes)}${rp.transitCount?` · ${pn(rp.transitCount)} no trânsito`:''}`:'nenhum RAS realizado');
 $('payBreak').innerHTML=
  `<div class="pay-group">${PAYIC('liquido')}Proventos</div>`+
  prow('base','Vencimento base',baseNote(st),pv(st.base))+
  prow('risco',`Risco de vida (${pp(pr.riskPct)})`,'sobre o vencimento base',pv(st.risk))+
  (st.night.done.count?prow('noturno',`${w.custom?`Adicional noturno de ${dm(w.from)} a ${dm(w.to)}`:`Adicional noturno de ${ymLabel(st.rasPaidFrom)}`} (${pp(st.nightProfile.nightPct)})`,`${pn(st.night.done.count)} ${payPlural(st.night.done.count,'plantão','plantões')} de 24h · ${ph(st.night.done.minutes)} entre ${st.nightProfile.nightFrom}h e ${st.nightProfile.nightTo}h · hora = ${pv(st.night.hourCents)}`,pv(st.night.done.cents)):'')+
  prow('vale','Vale alimentação',st.partial?'proporcional ao mês de início':'pago junto com o vencimento',pv(st.food))+
  prow('ras',rasTitle,rasNote,pv(rp.cents))+
  (st.rasPlanned.count?prow('previsto',`${rasTitle.replace('RAS de','RAS previstos de')}`,`${pn(st.rasPlanned.count)} RAS · ${ph(st.rasPlanned.minutes)} · ainda não realizados (fora do total)`,'+ '+pv(st.rasPlanned.cents),'plan'):'')+
  (st.night.planned.count?prow('noturno',`Adicional noturno previsto de ${w.custom?dm(w.from)+' a '+dm(w.to):ymLabel(st.rasPaidFrom)}`,`${pn(st.night.planned.count)} ${payPlural(st.night.planned.count,'plantão','plantões')} de 24h ainda não realizados (fora do total)`,'+ '+pv(st.night.planned.cents),'plan'):'')+
  st.extras.filter(x=>x.kind!=='desc').map(exRow).join('')+
  prow('total','Total bruto','',pv(st.gross),'total')+
  `<div class="pay-group">${PAYIC('desconto')}Descontos</div>`+
  prow('previdencia',`Previdência (${pp(pr.prevPct)})`,pr.nightPrev&&st.night.done.count?'sobre base + risco + adicional noturno':'sobre base + risco de vida','− '+pv(st.prev),'neg')+
  (pr.vtPct>0?prow('vale',`Vale transporte (${pp(pr.vtPct)})`,'sobre o vencimento base','− '+pv(st.vt),'neg'):'')+
  (st.consig>0?prow('desconto','Empréstimo consignado','parcela fixa mensal','− '+pv(st.consig),'neg'):'')+
  (st.other>0?prow('desconto','Outros descontos','','− '+pv(st.other),'neg'):'')+
  st.extras.filter(x=>x.kind==='desc').map(exRow).join('')+
  prow('desconto','Total de descontos','','− '+pv(st.disc),'total neg')+
  prow('liquido','Líquido estimado','sem os previstos',pv(st.net),'total net')+
  (st.rasPlanned.count||st.night.planned.count?prow('liquido','Líquido com previstos','se todos os RAS e plantões de 24h marcados forem realizados',pv(st.netPlan),'total net plan'):'')+
  `<div class="pay-tools"><button type="button" class="btn small" id="payExtraBtn">${PAYIC('lancamento')}Lançamento manual</button><button type="button" class="btn small" id="payCutBtn">${PAYIC('corte-ras')}${w.custom?'Ajustar corte do RAS':'Corte do RAS'}</button></div><div class="hint">Lançamento manual: 13º, férias, retroativos ou qualquer valor que o app não calcula. Corte do RAS: use quando a folha fechar antes do fim do mês.</div>`;
 const nx=st.rasNext,d=nx.done,p=nx.planned;
 $('payRas').innerHTML=`<div class="label">${PAYIC('ras')}RAS feito em ${ymLabel(payYM)}</div><div class="pay-mid">${pv(d.cents)}</div><div class="sub">${st.rasSplit?'Pago em duas partes (veja abaixo).':`Será pago no contracheque de <b>${ymLabel(st.rasNextMonth)}</b>.`}</div>`+
  (st.rasSplit?`<div class="hint" style="margin:8px 0">A folha de <b>${ymLabel(st.rasNextMonth)}</b> fechou antes: o RAS feito até <b>${fmtDate(st.rasSplit.cut).slice(0,5)}</b> (${pv(st.rasSplit.now.done.cents)}) entra em ${ymLabel(st.rasNextMonth)}; o restante (${pv(st.rasSplit.later.done.cents)}) será pago em <b>${ymLabel(addMonths(st.rasNextMonth,1))}</b>, junto com o RAS de ${ymLabel(st.rasNextMonth)}.</div>`:'')+`<div class="pay-chips"><span class="badge">${PAYIC('ras')}${pn(d.normalCount)} normal · ${pv(d.normalCents)}</span><span class="badge">${PAYIC('transito')}${pn(d.transitCount)} trânsito · ${pv(d.transitCents)}</span><span class="badge">${PAYIC('horas')}${ph(d.minutes)}</span></div>`+
  (p.count?`<div class="hint" style="margin-top:10px">Mais ${pn(p.count)} RAS ${payPlural(p.count,'previsto','previstos')} neste mês: <b>${pv(p.cents)}</b>. Total se todos forem realizados: <b>${pv(d.cents+p.cents)}</b>.</div>`:'')}
function openPayConfig(sel){
 const pay=curPay(),ps=pay.profiles,isNew=sel==='';
 if(sel===undefined)sel=profileFor(pay,nowYM()).from;
 const r=isNew?{...profileFor(pay,nowYM()),from:ps.some(x=>x.from===nowYM())?addMonths(nowYM(),1):nowYM()}:(ps.find(x=>x.from===sel)||ps[0]);
 const orig=isNew?null:r.from,cur=profileFor(pay,nowYM()).from;
 const lbl=f=>f<'2001-01'?'Valores iniciais':'A partir de '+ymLabel(f);
 const money=(id,l,v,h)=>`<div class="form-group"><label for="${id}">${l}</label><input id="${id}" type="text" inputmode="decimal" autocomplete="off" value="${moneyInput(v)}">${h?`<span class="hint">${h}</span>`:''}</div>`;
 const pct=(id,l,v,h)=>`<div class="form-group"><label for="${id}">${l}</label><input id="${id}" type="text" inputmode="decimal" autocomplete="off" value="${String(v).replace('.',',')}">${h?`<span class="hint">${h}</span>`:''}</div>`;
 const close=openModal(`<div class="modal-head"><h2>${PAYIC('meus-valores')}Valores de vencimentos</h2><button class="icon-btn" id="pyClose" aria-label="Fechar">×</button></div>
 <div class="hint" style="margin-bottom:10px">Cada conjunto de valores vale a partir de um mês. Quando seu salário mudar (progressão, reajuste), crie uma nova vigência: os meses anteriores continuam com os valores antigos.</div>
 <div class="seg pay-vig">${ps.map(x=>`<button type="button" class="chip${x.from===orig?' on':''}" data-vig="${x.from}">${lbl(x.from)}${x.from===cur?' · atual':''}</button>`).join('')}<button type="button" class="chip${isNew?' on':''}" data-vig="">＋ Nova vigência</button></div>
 <div class="form-layout" style="margin-top:14px">
 <div class="form-group full"><label for="pyFrom">Vale a partir de</label><input id="pyFrom" type="month" value="${r.from}"></div>
 ${money('pyBase','Vencimento base (R$)',r.base)}
 ${pct('pyRisk','Risco de vida (%)',r.riskPct,'sobre o vencimento base')}
 ${money('pyFood','Vale alimentação (R$)',r.food,'mensal, pago junto com o vencimento')}
 <div class="form-group full"><span class="hint">Os valores do RAS (padrão e trânsito) ficam na tela <b>RAS a Receber</b>, no card “Valores do RAS”.</span></div>
 <div class="form-group full"><span class="lbl">Adicional noturno (plantão normal de 24h)</span></div>
 ${pct('pyNight','Adicional noturno (%)',r.nightPct,'sobre a hora do vencimento base. Feito num mês, é pago no mês seguinte, como o RAS. 0% desliga')}
 <div class="form-group"><label for="pyNightFrom">Das (hora)</label><input id="pyNightFrom" type="number" min="0" max="23" step="1" value="${r.nightFrom}"></div>
 <div class="form-group"><label for="pyNightTo">Às (hora)</label><input id="pyNightTo" type="number" min="0" max="24" step="1" value="${r.nightTo}"></div>
 <div class="form-group full"><label style="display:flex;gap:9px;align-items:center;font-weight:500"><input id="pyNightPrev" type="checkbox" style="width:auto"${r.nightPrev?' checked':''}> Previdência incide sobre o adicional noturno</label><span class="hint">Só plantões normais de 24h com situação “Realizado”. Valor da hora = vencimento base ÷ (carga semanal × 5). Padrão: 25% das 22h às 5h (7 horas por plantão).</span></div>
 <div class="form-group full"><span class="lbl">Descontos</span></div>
 ${pct('pyPrev','Previdência (%)',r.prevPct,'sobre base + risco de vida')}
 ${pct('pyVt','Vale transporte (%)',r.vtPct,'opcional, de 7% a 14% da base; 0 se não tem')}
 ${money('pyCons','Empréstimo consignado (R$)',r.consig,'soma das parcelas fixas mensais')}
 ${money('pyOth','Outros descontos (R$)',r.other)}
 <div class="form-group full"><span class="lbl">Primeiro mês (proporcional)</span></div>
 <div class="form-group"><label for="pyStart">Primeiro dia de trabalho</label><input id="pyStart" type="date" value="${pay.start||''}"><span class="hint">Só o mês de início é proporcional. Deixe vazio se você recebe o valor integral.</span></div>
 <div class="form-group"><label for="pyWeekly">Carga horária semanal (h)</label><input id="pyWeekly" type="number" min="10" max="60" step="1" value="${pay.weekly||40}"><span class="hint">GCM: 40 h. Plantões normais “Não realizados” descontam do vencimento base: valor da hora = base ÷ (carga × 5).</span></div>
 <div class="form-group"><label for="pyComm">Proporção calculada em</label><select id="pyComm"><option value="30"${pay.comm?' selected':''}>30 dias (mês comercial)</option><option value="real"${pay.comm?'':' selected'}>Dias reais do mês</option></select><span class="hint">Confira no seu 1º contracheque qual das duas opções bate com o valor recebido.</span></div>
 </div>
 <div class="form-actions"><button class="btn primary" id="pySave">Salvar valores</button>${isNew||ps.length<2?'':'<button class="btn danger" id="pyDel">Excluir vigência</button>'}<button class="btn" id="pyCancel">Fechar</button></div>`);
 $('pyClose').onclick=close;$('pyCancel').onclick=close;
 document.querySelector('.pay-vig').addEventListener('click',e=>{const b=e.target.closest('[data-vig]');if(b)openPayConfig(b.dataset.vig)});
 $('pySave').onclick=()=>{
  const m=id=>parseMoney($(id).value),pc=id=>parsePct($(id).value);
  const rec={from:$('pyFrom').value,base:m('pyBase'),riskPct:pc('pyRisk'),food:m('pyFood'),rasRate:r.rasRate,rasTransit:r.rasTransit,prevPct:pc('pyPrev'),vtPct:pc('pyVt'),consig:m('pyCons'),other:m('pyOth'),nightPct:pc('pyNight'),nightFrom:Number($('pyNightFrom').value),nightTo:Number($('pyNightTo').value),nightPrev:$('pyNightPrev').checked?1:0};
  if(!isYM(rec.from)){toast('Informe o mês em que estes valores começam a valer.');return}
  if(PAY_FIELDS.some(k=>rec[k]===null)){toast('Confira os valores: use apenas números (ex.: 1.234,56) e percentuais de 0 a 100.');return}
  if(ps.some(x=>x.from===rec.from&&x.from!==orig)){toast('Já existe uma vigência neste mês. Escolha-a na lista para editar.');return}
  /* {...pay} primeiro: extras (lançamentos manuais), cortes do RAS e demais campos de pay sobrevivem a salvar 'Meus valores'; sanitizePay continua saneando tudo. */
  state.settings.pay=sanitizePay({...pay,start:$('pyStart').value,comm:$('pyComm').value==='30',weekly:$('pyWeekly').value,profiles:[...ps.filter(x=>x.from!==orig),rec]});
  if(!save())return;close();renderAll();toast('Valores salvos.')};
 if($('pyDel'))$('pyDel').onclick=()=>{if(!confirm('Excluir esta vigência? Os meses dessa vigência passam a usar os valores da vigência anterior.'))return;state.settings.pay=sanitizePay({...pay,profiles:ps.filter(x=>x.from!==orig)});/* idem: excluir vigência não apaga extras/cortes */save();close();renderAll();toast('Vigência excluída.')}}
$('payPrev').onclick=()=>{payYM=addMonths(payYM||nowYM(),-1);renderPay()};
$('payNext').onclick=()=>{payYM=addMonths(payYM||nowYM(),1);renderPay()};
$('payLabel').onclick=()=>{payYM=nowYM();renderPay()};
$('payConfig').onclick=()=>openPayConfig();
$('payBreak').addEventListener('click',e=>{if(e.target.closest('#payExtraBtn'))openPayExtra();else if(e.target.closest('#payCutBtn'))openPayCut();else{const b=e.target.closest('[data-xe]');if(b)openPayExtra(b.dataset.xe)}});
$('payBase').addEventListener('click',e=>{if(e.target.closest('#payBaseBtn,#payStartBtn'))openPayConfig()});
/* v14: Base de cálculo expansível por botão (sem <details>/<summary>, que no
   aparelho do Pablo caiu no rótulo padrão "Saiba mais" em faixa fina) —
   lembra aberto/fechado fora do backup, padrão fechado p/ limpar a tela */
const PAYBASE_OPEN_KEY='gcm_paybase_open_v1';
function setPayBaseOpen(open,save){
 $('payBaseBody').hidden=!open;
 $('payBaseHead').setAttribute('aria-expanded',open?'true':'false');
 $('payBase').classList.toggle('is-open',open);
 if(save)try{localStorage.setItem(PAYBASE_OPEN_KEY,open?'1':'0')}catch(e){}}
try{setPayBaseOpen(localStorage.getItem(PAYBASE_OPEN_KEY)==='1')}catch(e){setPayBaseOpen(false)}
$('payBaseHead').addEventListener('click',()=>setPayBaseOpen($('payBaseBody').hidden,true));

/* ---------- ganhos nas Estatísticas ---------- */
function moneyBars(bk,aria){
 const W=420,Ht=176,pl=8,pr=8,pt=18,pb=24,n=bk.length,cw=W-pl-pr,ch=Ht-pt-pb,mx=Math.max(1,...bk.map(b=>b.r+b.p)),slot=cw/n,bw=Math.min(40,slot*.62);
 const hide=payHide(),bars=bk.map((b,i)=>{const cx=pl+slot*i+slot/2,x=cx-bw/2,hr=hide?0:ch*b.r/mx,hp=hide?0:ch*b.p/mx;let s='';
  if(b.r>0)s+=`<rect x="${x}" y="${pt+ch-hr}" width="${bw}" height="${hr}" rx="3" style="fill:var(--ok)"/>`;
  if(b.p>0)s+=`<rect x="${x}" y="${pt+ch-hr-hp}" width="${bw}" height="${hp}" rx="3" style="fill:var(--ok);opacity:.45"/>`;
  if(!hide&&b.r+b.p>0)s+=`<text x="${cx}" y="${pt+ch-hr-hp-4}" text-anchor="middle" class="vl">${Math.round((b.r+b.p)/100).toLocaleString('pt-BR')}</text>`;
  s+=`<text x="${cx}" y="${Ht-8}" text-anchor="middle" class="ax${b.hi?' hi':''}">${esc(b.label)}</text>`;
  return `<g><title>${esc(b.tip)}${hide?': valores ocultos':`: ${pv(b.r)} realizado · ${pv(b.p)} previsto`}</title>${s}<rect x="${cx-slot/2}" y="${pt}" width="${slot}" height="${ch+pb}" fill="transparent"/></g>`}).join('');
 return `<div class="chart-scroll"><svg viewBox="0 0 ${W} ${Ht}" role="img" aria-label="${esc(aria)}"><line x1="${pl}" x2="${W-pr}" y1="${pt+ch}" y2="${pt+ch}" class="gl"/>${bars}</svg></div>`}
function deltaHtml(a,b){if(payHide())return '<span class="delta">•••</span>';const d=a-b;if(d===0&&a===0)return '<span class="muted">—</span>';const pc=b?Math.round(d/b*100):null;const cls=d>0?'up':d<0?'down':'';return `<span class="delta ${cls}">${d>0?'▲ +':d<0?'▼ −':'= '}${pv(Math.abs(d))}${pc===null?'':` (${d>0?'+':d<0?'−':''}${Math.abs(pc)}%)`}</span>`}
function renderEarnStats(aa,bb){
 const pay=curPay(),z=()=>({c:0,n:0,m:0,tc:0,tn:0,tm:0,cc:0,cn:0,cm:0});let D=z(),P=z();
 for(const s of state.shifts){if(s.type!=='ras')continue;const st=shiftInterval(s).start;if(st<aa||st>=bb)continue;
  const b=s.status==='Realizado'?D:s.status==='Previsto'?P:null;if(!b)continue;const v=rasValue(s,pay),mi=shiftInterval(s).minutes;b.c+=v;b.n++;b.m+=mi;if(s.transito){b.tc+=v;b.tn++;b.tm+=mi}if(s.compulsorio){b.cc+=v;b.cn++;b.cm+=mi}}
 const met=(l,v,s)=>`<div class="metric"><div class="label">${l}</div><div class="value">${v}</div>${s?`<div class="sub">${s}</div>`:''}</div>`;
 $('earnMetrics').innerHTML=met('RAS ganho',pv(D.c),`${pn(D.n)} ${payPlural(D.n,'realizado','realizados')}`)+met('RAS previsto',pv(P.c),`${pn(P.n)} ${payPlural(P.n,'previsto','previstos')}`)+met('Média por RAS',D.n?pv(D.c/D.n):'—','realizados')+met('Ganho por hora',D.m?pv(D.c/(D.m/60)):'—','média dos realizados')+met('RAS no trânsito '+IC('light'),pv(D.tc),`${pn(D.tn)} ${payPlural(D.tn,'realizado','realizados')} · ${ph(D.tm)}`)+met('RAS compulsório '+IC('star'),pv(D.cc),`${pn(D.cn)} ${payPlural(D.cn,'realizado','realizados')} · ${ph(D.cm)}`);
 renderNightStats(aa,bb,pay);renderCursoStats(aa,bb);
 // últimos 6 meses (mês do serviço)
 const now=nowYM(),bk=[];for(let i=5;i>=0;i--){const ym=addMonths(now,-i),r=rasMonth(state.shifts,pay,ym);bk.push({label:ymShort(ym),r:r.done.cents,p:r.planned.cents,hi:ym===now,tip:ymLabel(ym)})}
 $('earnChart').innerHTML=bk.some(b=>b.r+b.p>0)?moneyBars(bk,'Ganhos de RAS por mês'):'<div class="empty">Nenhum RAS nos últimos 6 meses.</div>';
 // normal × trânsito (período)
 const rows=[{l:IC('car')+'Padrão',v:D.c-D.tc,c:'var(--ras)'},{l:IC('light')+'Trânsito',v:D.tc,c:'var(--ok)'}];
 $('earnSplit').innerHTML=rows.every(r=>!r.v)?'<div class="empty">Sem RAS realizado neste período.</div>':(()=>{const mx=Math.max(1,...rows.map(r=>r.v));return rows.map(r=>`<div class="bar-row money"><span>${r.l}</span><div class="bar-track"><div class="bar-fill" style="width:${payHide()?0:r.v/mx*100}%;background:${r.c}"></div></div><strong>${pv(r.v)}</strong></div>`).join('')})();
 // mês atual × anterior (contracheques)
 const a=statement(state.shifts,pay,now,now),b=statement(state.shifts,pay,addMonths(now,-1),now);
 const cr=(l,x,y)=>`<div class="cmp-row"><div class="cmp-l">${l}</div><div class="cmp-v"><b>${pv(x)}</b><span class="muted">antes: ${pv(y)}</span></div><div class="cmp-d">${deltaHtml(x,y)}</div></div>`;
 $('earnCompare').innerHTML=`<div class="hint" style="margin-bottom:6px">${ymLabel(now)} × ${ymLabel(addMonths(now,-1))}</div>`+cr('Líquido estimado',a.net,b.net)+cr('Bruto estimado',a.gross,b.gross)+cr('RAS recebido no mês',a.rasPaid.cents,b.rasPaid.cents)+cr('RAS feito no mês',a.rasNext.done.cents,b.rasNext.done.cents)
}

/* adicional noturno nas Estatísticas (v5.4): cartão só aparece para quem tem plantão normal de 24h */
function renderNightStats(aa,bb,pay){
 const card=$('nightCard'),has=state.shifts.some(isShift24);card.classList.toggle('hidden',!has);if(!has)return;
 let D={c:0,m:0,n:0},P={c:0,n:0};
 for(const s of state.shifts){if(!isShift24(s))continue;const st=shiftInterval(s).start;if(st<aa||st>=bb)continue;const b=s.status==='Realizado'?D:s.status==='Previsto'?P:null;if(!b)continue;const o=nightOfShift(s,pay);if(!o.min)continue;b.c+=o.cents;b.n++;if(b===D)b.m+=o.min}
 const met=(l,v,s)=>`<div class="metric"><div class="label">${l}</div><div class="value">${v}</div>${s?`<div class="sub">${s}</div>`:''}</div>`;
 $('nightMetrics').innerHTML=met('Adicional ganho',pv(D.c),`${pn(D.n)} ${payPlural(D.n,'plantão','plantões')} de 24h`)+met('Previsto',pv(P.c),`${pn(P.n)} ${payPlural(P.n,'plantão','plantões')}`)+met('Horas noturnas',ph(D.m),'dos realizados')+met('Média por plantão',D.n?pv(D.c/D.n):'—','realizados');
 const now=nowYM(),bk=[];for(let i=5;i>=0;i--){const ym=addMonths(now,-i),pr=profileFor(pay,ym),n=nightMonth(state.shifts,pay,ym,pr,(Number(pay.weekly)||40)*5);bk.push({label:ymShort(ym),r:n.done.cents,p:n.planned.cents,hi:ym===now,tip:ymLabel(ym)})}
 $('nightChart').innerHTML=bk.some(b=>b.r+b.p>0)?moneyBars(bk,'Adicional noturno por mês'):'<div class="empty">Nenhum adicional noturno nos últimos 6 meses.</div>'}

/* ---------- lançamentos manuais (13º e outros) e corte do RAS (v6.1) ---------- */
const PAY_EXTRA_PRESETS=['13º salário (1ª parcela)','13º salário (2ª parcela)','13º salário (parcela única)','Previdência do 13º','Imposto de renda do 13º','Férias','Retroativo','Adicional de risco retroativo'];
function openPayExtra(id){
 const pay=curPay(),ex=id?(pay.extras||[]).find(x=>x.id===id):null,r=ex||{ym:payYM,kind:'prov',label:'',cents:0};
 const close=openModal(`<div class="modal-head"><h2>${PAYIC('lancamento')}${ex?'Editar lançamento':'Lançamento manual'}</h2><button class="icon-btn" id="pxClose" aria-label="Fechar">×</button></div>
 <div class="hint" style="margin-bottom:12px">Digite o valor como aparece no contracheque. Ele só soma ou subtrai no mês escolhido e não entra em horas nem em estatísticas.</div>
 <div class="form-layout"><div class="form-group"><label for="pxYm">Contracheque de</label><input id="pxYm" type="month"></div>
 <div class="form-group"><label for="pxKind">Tipo</label><select id="pxKind"><option value="prov">Provento (soma)</option><option value="desc">Desconto (subtrai)</option></select></div>
 <div class="form-group full"><label for="pxLabel">Descrição</label><input id="pxLabel" type="text" maxlength="80" list="pxPre" autocomplete="off" placeholder="Ex.: 13º salário (1ª parcela)"><datalist id="pxPre">${PAY_EXTRA_PRESETS.map(p=>`<option value="${esc(p)}">`).join('')}</datalist></div>
 <div class="form-group full"><label for="pxVal">Valor (R$)</label><input id="pxVal" type="text" inputmode="decimal" autocomplete="off" placeholder="0,00"></div></div>
 <div class="form-actions"><button class="btn primary" id="pxSave">Salvar</button>${ex?'<button class="btn danger" id="pxDel">Excluir</button>':''}<button class="btn" id="pxCancel">Cancelar</button></div>`);
 $('pxYm').value=r.ym;$('pxKind').value=r.kind;$('pxLabel').value=r.label;$('pxVal').value=r.cents?moneyInput(r.cents):'';
 $('pxClose').onclick=close;$('pxCancel').onclick=close;
 $('pxSave').onclick=()=>{const ym=$('pxYm').value,c=parseMoney($('pxVal').value);
  if(!isYM(ym)){toast('Informe o mês do contracheque.');return}if(!c||c<=0){toast('Informe um valor maior que zero.');return}
  const rec={id:ex?ex.id:uid(),ym,kind:$('pxKind').value==='desc'?'desc':'prov',label:$('pxLabel').value.trim().slice(0,80)||'Lançamento',cents:c};
  pay.extras=[...(pay.extras||[]).filter(x=>x.id!==rec.id),rec];if(!save())return;payYM=ym;close();renderAll();toast('Lançamento salvo.')};
 if(ex)$('pxDel').onclick=()=>{if(!confirm('Excluir este lançamento?'))return;pay.extras=(pay.extras||[]).filter(x=>x.id!==ex.id);if(!pay.extras.length)delete pay.extras;if(save()){close();renderAll();toast('Lançamento excluído.')}}}
function openPayCut(){
 const pay=curPay(),P=payYM,pm=addMonths(P,-1),cur=pay.cortes&&pay.cortes[P]||'',lastD=ymLast(pm),w0=rasWindow(pay,P).from;
 const close=openModal(`<div class="modal-head"><h2>${PAYIC('corte-ras')}Corte do RAS</h2><button class="icon-btn" id="pcClose" aria-label="Fechar">×</button></div>
 <div class="hint" style="margin-bottom:12px">Contracheque de <b>${ymLabel(P)}</b>. Normalmente entra todo o RAS feito em ${ymLabel(pm)}. Se a folha fechou antes (por exemplo, por causa do 13º), informe o <b>último dia de RAS que entra</b> neste contracheque. O restante passa para ${ymLabel(addMonths(P,1))}.</div>
 <div class="form-group"><label for="pcDate">Último dia de RAS contado</label><input id="pcDate" type="date" min="${pm}-01" max="${lastD}"></div>
 <div class="hint" id="pcInfo" aria-live="polite" style="margin-top:10px"></div>
 <div class="form-actions"><button class="btn primary" id="pcSave">Salvar</button>${cur?'<button class="btn" id="pcReset">Voltar ao normal</button>':''}<button class="btn" id="pcCancel">Cancelar</button></div>`);
 $('pcDate').value=cur||lastD;
 const info=()=>{const d=$('pcDate').value,b=$('pcInfo');if(!d||ymOf(d)!==pm){b.textContent='Escolha uma data dentro de '+ymLabel(pm)+'.';return false}
  const a=rasRange(state.shifts,pay,w0,d).done,l=d<lastD?rasRange(state.shifts,pay,addDays(d,1),lastD).done:null;
  b.innerHTML=d===lastD?`Sem corte: entra todo o RAS até ${fmtDate(lastD).slice(0,5)} (${fmtBRL(a.cents)}).`:`Neste contracheque: RAS de ${fmtDate(w0).slice(0,5)} a ${fmtDate(d).slice(0,5)} = <b>${fmtBRL(a.cents)}</b>.<br>Vai para ${ymLabel(addMonths(P,1))}: RAS de ${fmtDate(addDays(d,1)).slice(0,5)} a ${fmtDate(lastD).slice(0,5)} = <b>${fmtBRL(l.cents)}</b> (junto com o RAS de ${ymLabel(P)}).`;return true};
 $('pcDate').addEventListener('input',info);info();$('pcClose').onclick=close;$('pcCancel').onclick=close;
 $('pcSave').onclick=()=>{if(!info())return;const d=$('pcDate').value;pay.cortes={...(pay.cortes||{})};if(d===lastD)delete pay.cortes[P];else pay.cortes[P]=d;if(!Object.keys(pay.cortes).length)delete pay.cortes;if(save()){close();renderAll();toast(d===lastD?'Corte removido.':'Corte do RAS salvo.')}};
 if(cur)$('pcReset').onclick=()=>{delete pay.cortes[P];if(!Object.keys(pay.cortes).length)delete pay.cortes;if(save()){close();renderAll();toast('Corte removido.')}}}
