'use strict';
/* ---------- vencimentos: regras de cálculo (funções puras, sem DOM) ----------
   Valores em CENTAVOS (inteiros). Percentuais em % (ex.: 20 = 20%).
   Cada "vigência" vale a partir de um mês (YYYY-MM) e continua valendo até a próxima;
   assim, mudar o salário depois não altera os meses antigos. */
const PAY_FIELDS=['base','riskPct','food','rasRate','rasTransit','prevPct','vtPct','consig','other'];
function defaultPay(){return{start:'2026-10-09',comm:true,profiles:[{from:'2000-01',base:228200,riskPct:20,food:40000,rasRate:3880,rasTransit:4050,prevPct:14,vtPct:0,consig:0,other:0}]}}
const isYM=s=>typeof s==='string'&&/^\d{4}-(0[1-9]|1[0-2])$/.test(s);
function ymOf(dateStr){return String(dateStr).slice(0,7)}
function addMonths(ym,n){let [y,m]=ym.split('-').map(Number);const t=y*12+(m-1)+n;return `${Math.floor(t/12)}-${String(t%12+1).padStart(2,'0')}`}
function daysInMonth(ym){const [y,m]=ym.split('-').map(Number);return new Date(y,m,0).getDate()}
function sanitizePay(p){
 const d=defaultPay();if(!p||typeof p!=='object'||!Array.isArray(p.profiles))return d;
 const seen=new Set(),out=[];
 for(const r of p.profiles){if(!r||!isYM(r.from)||seen.has(r.from))continue;seen.add(r.from);
  const o={from:r.from};
  for(const k of PAY_FIELDS){let v=Math.round(Number(r[k]));if(!Number.isFinite(v)||v<0)v=0;if(k==='riskPct'||k==='prevPct'||k==='vtPct')v=Math.min(100,Math.round(Number(r[k])*100)/100||0);else v=Math.min(v,1e9);o[k]=v}
  out.push(o)}
 out.sort((a,b)=>a.from<b.from?-1:1);
 const st=typeof p.start==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(p.start)&&!isNaN(new Date(p.start+'T12:00:00'))?p.start:'';
 return{start:st,comm:p.comm!==false,profiles:out.length?out:d.profiles}}
function profileFor(pay,ym){const ps=pay.profiles;let cur=ps[0];for(const r of ps){if(r.from<=ym)cur=r;else break}return cur}
/* valor (centavos) de um plantão RAS; 0 para plantão normal. Usa os valores vigentes no mês em que o serviço foi feito. */
function rasValue(s,pay){
 if(!s||(s.type!=='ras'&&s.type!=='especial'))return 0;
 const mins=shiftInterval(s).minutes,pr=profileFor(pay,ymOf(s.date)),rate=s.transito?pr.rasTransit:pr.rasRate;
 return Math.round(mins*rate/60)}
/* RAS de um mês de trabalho: separa realizado e previsto */
function rasMonth(shifts,pay,ym){
 const z=()=>({cents:0,count:0,minutes:0,transitCount:0,transitCents:0,normalCount:0,normalCents:0});
 const r={done:z(),planned:z()};
 for(const s of shifts){if((s.type!=='ras'&&s.type!=='especial')||ymOf(s.date)!==ym)continue;
  const b=s.status==='Realizado'?r.done:s.status==='Previsto'?r.planned:null;if(!b)continue;
  const v=rasValue(s,pay);b.cents+=v;b.count++;b.minutes+=shiftInterval(s).minutes;
  if(s.transito){b.transitCount++;b.transitCents+=v}else{b.normalCount++;b.normalCents+=v}}
 return r}
/* proporcional só no 1º mês em exercício: dias do primeiro dia de trabalho até o fim do mês ÷ 30 (comercial) ou ÷ dias reais */
function startFactor(pay,ym){
 if(!pay.start)return{f:1};const sy=ymOf(pay.start);if(ym<sy)return{f:0};if(ym>sy)return{f:1};
 const dim=daysInMonth(ym),sd=Number(pay.start.slice(8,10)),denom=pay.comm?30:dim,days=pay.comm?Math.max(1,30-sd+1):dim-sd+1;
 return{f:Math.min(1,days/denom),days,denom}}
/* contracheque estimado do mês ym */
function statement(shifts,pay,ym,nowYM){
 const pr=profileFor(pay,ym),sf=startFactor(pay,ym),factor=sf.f;
 const base=Math.round(pr.base*factor),risk=Math.round(base*pr.riskPct/100),food=factor===0?0:pr.food;
 const prevMonth=addMonths(ym,-1),paid=rasMonth(shifts,pay,prevMonth).done,next=rasMonth(shifts,pay,ym);
 const plan=rasMonth(shifts,pay,prevMonth).planned,gross=base+risk+food+paid.cents;
 const prev=Math.round((base+risk)*pr.prevPct/100),vt=Math.round(base*pr.vtPct/100),consig=pr.consig,other=pr.other;
 const disc=prev+vt+consig+other;
 return{ym,profile:pr,days:sf.days,denom:sf.denom,partial:factor<1&&factor>0,beforeStart:factor===0,start:pay.start,factor,base,risk,food,rasPaid:paid,rasPaidFrom:prevMonth,gross,prev,vt,consig,other,disc,net:gross-disc,rasPlanned:plan,grossPlan:gross+plan.cents,netPlan:gross-disc+plan.cents,rasNext:next,rasNextMonth:addMonths(ym,1)}}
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
function ymShort(ym){const [y,m]=ym.split('-').map(Number);return new Date(y,m-1,1,12).toLocaleDateString('pt-BR',{month:'short'}).replace('.','')}
