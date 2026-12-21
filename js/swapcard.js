'use strict';
/* ---------- Card de trocas (v5.8): trocas da semana e do mês vigentes, acima da agenda ---------- */
function swapStats(){
 const now=new Date(),wa=startOfWeek(now),wb=new Date(wa);wb.setDate(wb.getDate()+7);
 const ym=isoDate(now).slice(0,7),w0=isoDate(wa),w1=isoDate(wb);
 const ok=s=>isSwapShift(s)&&(s.status==='Previsto'||s.status==='Realizado');
 const cnt=list=>({n:list.length,asm:list.filter(s=>s.swapDirection!=='ceded').length,ced:list.filter(s=>s.swapDirection==='ceded').length});
 const all=state.shifts.filter(ok);
 const month=all.filter(s=>s.date.slice(0,7)===ym),week=all.filter(s=>s.date>=w0&&s.date<w1);
 const pend=all.filter(s=>!s.swapReturned&&s.swapReturnDate).sort((a,b)=>a.swapReturnDate<b.swapReturnDate?-1:1);
 const open=all.filter(s=>!s.swapReturned).length;
 return{month:cnt(month),week:cnt(week),open,next:pend[0]||null}}
let swapOnly=false;
const swapPending=s=>isSwapShift(s)&&!s.swapReturned&&(s.status==='Previsto'||s.status==='Realizado');
function showSwapsPending(){swapOnly=true;listPage=1;['listSearch','listType','listStatus','listPeriod','listFrom','listTo'].forEach(i=>{$(i).value=''});$('listPeriodDates').classList.add('hidden');navigate('register')}
function swapCard(){
 const st=swapStats();if(!st.month.n&&!st.week.n)return '';
 const sub=c=>c.n?`${c.asm?`${c.asm} assumida${c.asm>1?'s':''}`:''}${c.asm&&c.ced?' · ':''}${c.ced?`${c.ced} cedida${c.ced>1?'s':''}`:''}`:'nenhuma';
 const blk=(t,c)=>`<div class="sw-blk"><div class="sw-t">${t}</div><div class="sw-n">${c.n}</div><div class="sw-s">${sub(c)}</div></div>`;
 const foot=st.open?`<div class="sw-f">↩ ${st.open} troca${st.open>1?'s':''} ainda não devolvida${st.open>1?'s':''}${st.next?` · próxima devolução em ${fmtDate(st.next.swapReturnDate)}`:''}</div><div class="s-actions" style="margin-top:8px"><button class="btn small" data-act="swappend">🤝 Ver trocas pendentes</button></div>`:'';
 return `<article class="card sw-card"><div class="sw-h">${IC('swap')}<b>Plantões trocados</b></div><div class="sw-grid">${blk('Esta semana',st.week)}${blk('Este mês',st.month)}</div>${foot}</article>`}
