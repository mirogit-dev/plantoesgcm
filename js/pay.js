'use strict';
/* ---------- vencimentos: regras de cálculo (funções puras, sem DOM) ----------
   Valores em CENTAVOS (inteiros). Percentuais em % (ex.: 20 = 20%).
   Cada "vigência" vale a partir de um mês (YYYY-MM) e continua valendo até a próxima;
   assim, mudar o salário depois não altera os meses antigos. */
const PAY_FIELDS=['base','riskPct','food','rasRate','rasTransit','prevPct','vtPct','consig','other'];
/* Padrão: Guarda Civil Municipal · 3ª Categoria · Padrão A (contracheque de out/2026). Carga horária: 40 h semanais. */
const PAY_CARGO='Guarda Civil Municipal · 3ª Categoria · Padrão A';
const PAY_DEF={base:247108,riskPct:20,food:40000,rasRate:3858,rasTransit:4050,prevPct:14,vtPct:0,consig:0,other:0,nightPct:25,nightFrom:22,nightTo:5,nightPrev:1};
const PAY_OLD_DEF={base:228200,riskPct:20,food:40000,rasRate:3880,rasTransit:4050,prevPct:14,vtPct:0,consig:0,other:0};
function defaultPay(){return{start:'',comm:true,weekly:40,profiles:[{from:'2000-01',...PAY_DEF}]}}
const payIsDefault=pr=>Object.keys(PAY_DEF).every(k=>Number(pr[k])===PAY_DEF[k]);
const isYM=s=>typeof s==='string'&&/^\d{4}-(0[1-9]|1[0-2])$/.test(s);
function ymOf(dateStr){return String(dateStr).slice(0,7)}
function addMonths(ym,n){let [y,m]=ym.split('-').map(Number);const t=y*12+(m-1)+n;return `${Math.floor(t/12)}-${String(t%12+1).padStart(2,'0')}`}
function ymLast(ym){return `${ym}-${String(daysInMonth(ym)).padStart(2,'0')}`}
function addDays(ds,n){const d=new Date(ds+'T12:00:00');d.setDate(d.getDate()+n);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
function daysInMonth(ym){const [y,m]=ym.split('-').map(Number);return new Date(y,m,0).getDate()}
function sanitizePay(p){
 const d=defaultPay();if(!p||typeof p!=='object'||!Array.isArray(p.profiles))return d;
 const seen=new Set(),out=[];
 for(const r of p.profiles){if(!r||!isYM(r.from)||seen.has(r.from))continue;seen.add(r.from);
  const o={from:r.from};
  for(const k of PAY_FIELDS){let v=Math.round(Number(r[k]));if(!Number.isFinite(v)||v<0)v=0;if(k==='riskPct'||k==='prevPct'||k==='vtPct')v=Math.min(100,Math.round(Number(r[k])*100)/100||0);else v=Math.min(v,1e9);o[k]=v}
  /* adicional noturno (v5.2): vigências antigas, sem estes campos, recebem o padrão */
  const nn=(k,lo,hi)=>{const v=r[k]===undefined||r[k]===null||r[k]===''?PAY_DEF[k]:Number(r[k]);return Number.isFinite(v)?Math.min(hi,Math.max(lo,k==='nightPct'?Math.round(v*100)/100:Math.round(v))):PAY_DEF[k]};
  o.nightPct=nn('nightPct',0,100);o.nightFrom=nn('nightFrom',0,23);o.nightTo=nn('nightTo',0,24);o.nightPrev=r.nightPrev===undefined?PAY_DEF.nightPrev:(Number(r.nightPrev)?1:0);
  out.push(o)}
 /* quem nunca alterou os valores antigos de fábrica passa a usar o padrão atualizado */
 for(const o of out)if(o.from==='2000-01'&&Object.keys(PAY_OLD_DEF).every(k=>o[k]===PAY_OLD_DEF[k]))Object.assign(o,PAY_DEF);
 out.sort((a,b)=>a.from<b.from?-1:1);
 const st=typeof p.start==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(p.start)&&!isNaN(new Date(p.start+'T12:00:00'))?p.start:'';
 const wk=Math.round(Number(p.weekly));const cortes={};if(p.cortes&&typeof p.cortes==='object')for(const k of Object.keys(p.cortes)){const v=p.cortes[k];if(isYM(k)&&typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&ymOf(v)===addMonths(k,-1)&&v<ymLast(ymOf(v)))cortes[k]=v}
 const extras=[];if(Array.isArray(p.extras))for(const x of p.extras){if(!x||typeof x.id!=='string'||!isYM(x.ym))continue;const c=Math.round(Number(x.cents));if(!Number.isFinite(c)||c<=0||c>1e9)continue;extras.push({id:x.id.slice(0,40),ym:x.ym,kind:x.kind==='desc'?'desc':'prov',label:String(x.label||'').trim().slice(0,80)||'Lançamento',cents:c})}
 const o2={start:st,comm:p.comm!==false,weekly:wk>=10&&wk<=60?wk:40,profiles:out.length?out:d.profiles};if(Object.keys(cortes).length)o2.cortes=cortes;if(extras.length)o2.extras=extras;return o2}
function profileFor(pay,ym){const ps=pay.profiles;let cur=ps[0];for(const r of ps){if(r.from<=ym)cur=r;else break}return cur}
/* valores do RAS (v8.7): grava as taxas num perfil vigente a partir de ym,
   copiando os demais campos do perfil vigente naquele mês — meses passados
   não mudam, extras/cortes e demais campos de pay sobrevivem (sanitizePay).
   Se já há perfil começando em ym, atualiza ele. Pura: devolve pay novo. */
function withRasRates(pay,ym,rasRate,rasTransit){
 const base=profileFor(pay,ym),rec={...base,from:ym,rasRate,rasTransit};
 return sanitizePay({...pay,profiles:[...pay.profiles.filter(x=>x.from!==ym),rec]})}
/* valor (centavos) de um plantão RAS; 0 para plantão normal. Usa os valores vigentes no mês em que o serviço foi feito. */
function rasValue(s,pay){
 /* compulsório NÃO entra na conta: só o trânsito muda a taxa (v8.5) */
 if(!s||s.type!=='ras')return 0;
 const mins=shiftInterval(s).minutes,pr=profileFor(pay,ymOf(s.date)),rate=s.transito?pr.rasTransit:pr.rasRate;
 return Math.round(mins*rate/60)}
/* Janela de RAS paga no contracheque do mês P: por padrão, o RAS feito no mês anterior inteiro.
   Em meses de folha fechada antes (ex.: dezembro, por causa do 13º), pay.cortes[P] guarda o último dia de RAS que entra;
   o que sobra passa para o contracheque seguinte, cuja janela começa no dia depois do corte. */
function rasCut(pay,P){const c=pay&&pay.cortes&&pay.cortes[P];return c&&ymOf(c)===addMonths(P,-1)?c:ymLast(addMonths(P,-1))}
function rasWindow(pay,P){const to=rasCut(pay,P),from=addDays(rasCut(pay,addMonths(P,-1)),1);return{from,to,custom:!!(pay&&pay.cortes&&(pay.cortes[P]||pay.cortes[addMonths(P,-1)]))}}
function rasMonth(shifts,pay,ym){return rasRange(shifts,pay,ym+'-01',ymLast(ym))}
function rasRange(shifts,pay,d0,d1){
 const z=()=>({cents:0,count:0,minutes:0,transitCount:0,transitCents:0,transitMinutes:0,normalCount:0,normalCents:0,compCount:0,compCents:0,compMinutes:0});
 const r={done:z(),planned:z()};
 for(const s of shifts){if(s.type!=='ras'||s.date<d0||s.date>d1)continue;
  const b=s.status==='Realizado'?r.done:s.status==='Previsto'?r.planned:null;if(!b)continue;
  const v=rasValue(s,pay),mi=shiftInterval(s).minutes;b.cents+=v;b.count++;b.minutes+=mi;
  /* recortes se sobrepõem de propósito: compulsório + trânsito conta nos dois,
     mas uma vez só no total acima */
  if(s.transito){b.transitCount++;b.transitCents+=v;b.transitMinutes+=mi}else{b.normalCount++;b.normalCents+=v}
  if(s.compulsorio){b.compCount++;b.compCents+=v;b.compMinutes+=mi}}
 return r}
/* proporcional só no 1º mês em exercício: dias do primeiro dia de trabalho até o fim do mês ÷ 30 (comercial) ou ÷ dias reais */
function startFactor(pay,ym){
 if(!pay.start)return{f:1};const sy=ymOf(pay.start);if(ym<sy)return{f:0};if(ym>sy)return{f:1};
 const dim=daysInMonth(ym),sd=Number(pay.start.slice(8,10)),denom=pay.comm?30:dim,days=pay.comm?Math.max(1,30-sd+1):dim-sd+1;
 return{f:Math.min(1,days/denom),days,denom}}
/* faltas: minutos de plantões NORMAIS (carga horária) com situação "Não realizado" no mês; cedidos em troca não contam */
function missedNormal(shifts,pay,ym){let min=0,n=0;
 for(const s of shifts){if(s.type!=='normal'||s.status!=='Não realizado'||isCededShift(s)||ymOf(s.date)!==ym)continue;if(pay.start&&s.date<pay.start)continue;min+=shiftInterval(s).minutes;n++}
 return{minutes:min,count:n}}
/* adicional noturno: só plantão NORMAL de 24h. Minutos do plantão dentro da janela noturna (padrão 22h às 5h) */
const isShift24=s=>!!s&&s.type==='normal'&&shiftInterval(s).minutes>=1440;
function nightMinutes(s,from,to){
 if(from===to)return 0;const x=shiftInterval(s),[y,m,d]=s.date.split('-').map(Number);let tot=0;
 for(let k=-1;k<=2;k++){const ws=new Date(y,m-1,d+k,from).getTime(),we=to>from?new Date(y,m-1,d+k,to).getTime():new Date(y,m-1,d+k+1,to).getTime();
  const a=Math.max(ws,x.start),b=Math.min(we,x.end);if(b>a)tot+=(b-a)/MIN}
 return Math.round(tot)}
/* adicional noturno: feito num período e pago no contracheque seguinte, como o RAS. Usa os valores vigentes no mês em que o serviço foi feito. */
function nightRange(shifts,pay,d0,d1,divH){
 const z=()=>({minutes:0,count:0,cents:0,raw:0}),r={done:z(),planned:z()};let hc=0;
 for(const s of shifts){if(!isShift24(s)||isCededShift(s)||s.date<d0||s.date>d1)continue;if(pay.start&&s.date<pay.start)continue;
  const pr=profileFor(pay,ymOf(s.date));if(!pr.nightPct)continue;
  const b=s.status==='Realizado'?r.done:s.status==='Previsto'?r.planned:null;if(!b)continue;
  const mi=nightMinutes(s,pr.nightFrom,pr.nightTo);if(!mi)continue;b.minutes+=mi;b.count++;b.raw+=pr.base*(mi/60)/divH*pr.nightPct/100}
 for(const b of [r.done,r.planned]){b.cents=Math.round(b.raw);delete b.raw}
 return r}
function nightMonth(shifts,pay,ym,pr,divH){const r=nightRange(shifts,pay,ym+'-01',ymLast(ym),divH);r.hourCents=Math.round(pr.base/divH);return r}
/* adicional noturno de UM plantão (estatísticas): {min,cents}; 0 se não tem direito */
function nightOfShift(s,pay){
 if(!isShift24(s)||isCededShift(s)||(pay.start&&s.date<pay.start))return{min:0,cents:0};
 const pr=profileFor(pay,ymOf(s.date)),divH=(Number(pay.weekly)||40)*5;if(!pr.nightPct)return{min:0,cents:0};
 const min=nightMinutes(s,pr.nightFrom,pr.nightTo);return{min,cents:Math.round(pr.base*(min/60)/divH*pr.nightPct/100)}}
/* contracheque estimado do mês ym */
function statement(shifts,pay,ym,nowYM){
 const pr=profileFor(pay,ym),sf=startFactor(pay,ym),factor=sf.f;
 const weekly=Number(pay.weekly)||40,divH=weekly*5,baseStart=Math.round(pr.base*factor),mn=missedNormal(shifts,pay,ym);
 const faltaCents=factor===0?0:Math.min(baseStart,Math.round(pr.base*(mn.minutes/60)/divH)),faltas={...mn,cents:faltaCents,divH,weekly};
 const base=baseStart-faltaCents,risk=Math.round(base*pr.riskPct/100),food=Math.round(pr.food*factor);
 const prevMonth=addMonths(ym,-1),win=rasWindow(pay,ym),rw=rasRange(shifts,pay,win.from,win.to),paid=rw.done,next=rasMonth(shifts,pay,ym);
 const nc=rasCut(pay,addMonths(ym,1)),split=nc<ymLast(ym)?{cut:nc,now:rasRange(shifts,pay,ym+'-01',nc),later:rasRange(shifts,pay,addDays(nc,1),ymLast(ym))}:null;
 const ex=(pay.extras||[]).filter(x=>x.ym===ym),exP=ex.filter(x=>x.kind!=='desc').reduce((n,x)=>n+x.cents,0),exD=ex.filter(x=>x.kind==='desc').reduce((n,x)=>n+x.cents,0);
 const plan=rw.planned,wpr=profileFor(pay,prevMonth),night=Object.assign(nightRange(shifts,pay,win.from,win.to,divH),{hourCents:Math.round(wpr.base/divH)}),gross=base+risk+food+paid.cents+night.done.cents+exP;
 const prevOn=pr.nightPrev?1:0,prev=Math.round((base+risk+(prevOn?night.done.cents:0))*pr.prevPct/100),prevNightPlan=prevOn?Math.round(night.planned.cents*pr.prevPct/100):0,vt=Math.round(base*pr.vtPct/100),consig=pr.consig,other=pr.other;
 const disc=prev+vt+consig+other+exD;
 return{ym,profile:pr,baseStart,faltas,days:sf.days,denom:sf.denom,partial:factor<1&&factor>0,beforeStart:factor===0,start:pay.start,factor,base,risk,food,nightProfile:wpr,rasPaid:paid,rasPaidFrom:prevMonth,rasWin:win,rasSplit:split,extras:ex,extraProv:exP,extraDesc:exD,gross,prev,vt,consig,other,disc,net:gross-disc,rasPlanned:plan,night,nightPlanNet:night.planned.cents-prevNightPlan,grossPlan:gross+plan.cents+night.planned.cents,netPlan:gross-disc+plan.cents+night.planned.cents-prevNightPlan,rasNext:next,rasNextMonth:addMonths(ym,1)}}
/* ---------- moeda ---------- */
const BRL=new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'});
function fmtBRL(c){return BRL.format((Math.round(c)||0)/100).replace(/ /g,' ')}
function parseMoney(txt){
 let t=String(txt??'').replace(/R\$|\s| /g,'');if(!t)return 0;
 if(!/^[\d.,]+$/.test(t))return null;
 if(t.includes(',')){t=t.replace(/\./g,'').replace(',','.')}
 else if((t.match(/\./g)||[]).length>1||/\.\d{3}$/.test(t)){t=t.replace(/\./g,'')}
 const n=Number(t);if(!Number.isFinite(n)||n<0)return null;return Math.round(n*100)}
function moneyInput(c){return (c/100).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2})}
function parsePct(txt){const t=String(txt??'').trim().replace('%','').replace(',','.');if(t==='')return 0;const n=Number(t);return Number.isFinite(n)&&n>=0&&n<=100?Math.round(n*100)/100:null}
function fmtPct(n){return String(n).replace('.',',')+'%'}
function ymLabel(ym){const [y,m]=ym.split('-').map(Number);const s=new Date(y,m-1,1,12).toLocaleDateString('pt-BR',{month:'long',year:'numeric'});return s.charAt(0).toUpperCase()+s.slice(1)}
/* variação objetiva entre dois meses de RAS (v8.5, comparativo recolhível):
   percentual só com base válida (mês anterior > 0); valores escondidos não vazam */
function rasVariationText(prevYm,prevCents,curYm,curCents,hide){
 const de=ymLabel(prevYm).split(' ')[0].toLowerCase(),para=ymLabel(curYm).split(' ')[0].toLowerCase();
 if(hide)return 'Variação oculta enquanto os valores estiverem escondidos.';
 if(!(prevCents>0))return curCents>0
  ?`De ${de} para ${para}: saiu de ${fmtBRL(0)} para ${fmtBRL(curCents)} — sem base para calcular percentual.`
  :`De ${de} para ${para}: sem RAS nos dois meses.`;
 const diff=curCents-prevCents;
 if(diff===0)return `De ${de} para ${para}: sem variação no total (${fmtBRL(curCents)}).`;
 const pc=Math.round(Math.abs(diff)/prevCents*100),verbo=diff>0?'aumento':'redução';
 return pc<1?`De ${de} para ${para}: ${verbo} de menos de 1% (${fmtBRL(Math.abs(diff))}).`
  :`De ${de} para ${para}: ${verbo} de ${pc}%.`}
function ymShort(ym){const [y,m]=ym.split('-').map(Number);return new Date(y,m-1,1,12).toLocaleDateString('pt-BR',{month:'short'}).replace('.','')}
