'use strict';
/* ---------- eventos ---------- */
/* navegação pelo menu flutuante: ver js/menu.js */
/* v11.5/v14.1: olho atualiza na hora o topo, a Meta e a tela atual com valores
   (inicial, Agendamentos, RAS a Receber, Vencimentos, Estatísticas);
   renderRasr não remonta formulário aberto do mesmo mês, digitação fica */
$('eyeBtn').onclick=()=>{state.settings.hideValues=!state.settings.hideValues;save();renderHeader();if(page==='home'){renderKpis();renderCalendar()}else if(page==='register')renderList();else if(page==='rasr')renderRasr();else if(page==='pay')renderPay();else if(page==='stats')renderStats()};
$('heroStrip').addEventListener('click',()=>navigate('pay'));$('newShiftBtn').onclick=()=>openShiftForm(null,selectedDate);$('addOnDay').onclick=()=>openShiftForm(null,selectedDate);
$('prevMonth').onclick=()=>{viewDate.setMonth(viewDate.getMonth()-1);renderCalendar()};
$('nextMonth').onclick=()=>{viewDate.setMonth(viewDate.getMonth()+1);renderCalendar()};
$('calendar').addEventListener('click',e=>{const b=e.target.closest('[data-day]');if(!b)return;selectedDate=b.dataset.day;const d=parseDate(selectedDate);if(d.getMonth()!==viewDate.getMonth()){viewDate=new Date(d.getFullYear(),d.getMonth(),1,12)}renderCalendar()});
document.body.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(!b)return;const id=b.dataset.id,act=b.dataset.act;
 if(act==='edit')openShiftForm(id);
 else if(act==='view')openShiftView(id);
 else if(act==='dup'){const s=state.shifts.find(x=>x.id===id);if(s)openShiftForm(null,s.date,{...s,status:'Previsto',notes:'',notesRich:''})}
 else if(act==='del')deleteShift(id);
 else if(act==='read')openReader(id);
 else if(act==='print'){const s=state.shifts.find(x=>x.id===id);if(s)printOccurrence(s)}
 else if(act==='ics'){const s=state.shifts.find(x=>x.id===id);if(s)exportIcs([s],`plantao-${s.date}.ics`,true)}
 else if(act==='swapreturn'){const q=state.shifts.find(x=>x.id===id);if(q){q.swapReturned=true;if(save()){renderAll();toast('Troca marcada como devolvida.')}}}
 else if(act==='done')setStatus(id,'Realizado');
 else if(act==='notdone')setStatus(id,'Não realizado');
 else if(act==='backupnow')exportBackup();
 else if(act==='backuplater')snoozeBackup();
 else if(act==='plan')openPlanDialog();
 else if(act==='share')openShareDialog();
 else if(act==='planclear'){plan.on=false;plan.from='';plan.to='';planSave();renderCalendar()}
 else if(act==='swappend')showSwapsPending();
 else if(act==='swapall'){swapOnly=false;renderList()}
 else if(act==='crew')openCrewDialog(id);
 else if(act==='tro')openTroQuick(id);
 else if(act==='agadd')openAgDialog(selectedDate);
 else if(act==='agedit')openAgDialog(null,id);
 else if(act==='agdel')removeAg(id);
 else if(act==='agics'){const m=getAg().find(x=>x.id===id);if(m)exportIcs([{_ag:true,id:m.id,ms:agMs(m)}],`agendamento-ras-${m.date}.ics`,true)}
 else if(act==='mkadd')openMarkDialog(selectedDate);
 else if(act==='mkedit')openMarkDialog(null,id);
 else if(act==='mkdel')removeMark(id);
 else if(act==='mkdo')markToRas(id);
 else if(act==='planuse')openShiftForm(null,selectedDate,{type:'ras',start:plan.start,end:plan.end,status:'Previsto'});
 else if(act==='goalconfig')openGoalConfig();
 else if(act==='nexttoggle')toggleNextCard(b);
 else if(act==='shifttoggle')toggleShiftCard(b);
 else if(act==='goaltoggle')toggleGoalCard(b);
 else if(act==='add')openShiftForm(null,selectedDate)});
/* v11.7: tocar no cabeçalho/resumo do Próximo Plantão também expande/recolhe
   (padrão summary dos cards expansíveis); botões internos (setinha, Abrir,
   copiar local) ficam de fora p/ não alternar duas vezes nem por engano */
$('nextCard').addEventListener('click',e=>{
 if(e.target.closest('button,a,[data-act]'))return;
 if(e.target.closest('.next-head,.next-summary'))toggleNextCard(document.querySelector('[data-next-toggle]'))});
let tSearch;$('listSearch').addEventListener('input',()=>{listPage=1;clearTimeout(tSearch);tSearch=setTimeout(renderList,120)});
$('listType').onchange=()=>{listPage=1;renderList()};$('listStatus').onchange=()=>{listPage=1;renderList()};
/* v15.8: escopo Dia/Semana/Mês + paginação da lista de Agendamentos */
$('listScope').addEventListener('click',e=>{const b=e.target.closest('[data-scope]');if(!b)return;swapOnly=false;setListScope(b.dataset.scope);renderList()});
$('allShifts').addEventListener('click',e=>{const b=e.target.closest('[data-list-page]');if(!b||b.disabled)return;listPage=Number(b.dataset.listPage)||1;renderList();$('page-register').scrollIntoView({behavior:'smooth',block:'start'})});
$('listPeriod').onchange=()=>{const v=$('listPeriod').value;$('listPeriodDates').classList.toggle('hidden',v!=='custom');swapOnly=false;setListScope(v||'semana');renderList()};
const listDateChange=()=>{const a=$('listFrom'),b=$('listTo');if(a.value&&b.value&&b.value<a.value){const t=a.value;a.value=b.value;b.value=t}listPage=1;renderList()};
$('listFrom').onchange=listDateChange;$('listTo').onchange=listDateChange;
$('listChips').addEventListener('click',e=>{const b=e.target.closest('[data-clear]');if(!b)return;const k=b.dataset.clear;
 if(k==='search'||k==='all')$('listSearch').value='';
 if(k==='type'||k==='all')$('listType').value='';
 if(k==='status'||k==='all')$('listStatus').value='';
 if(k==='period'||k==='all'){$('listFrom').value='';$('listTo').value='';setListScope('semana')}
 listPage=1;
 renderList()});
$('statsPreset').onchange=()=>{const c=$('statsPreset').value==='custom';$('statsStart').classList.toggle('hidden',!c);$('statsEnd').classList.toggle('hidden',!c);renderStats()};
$('statsStart').onchange=renderStats;$('statsEnd').onchange=renderStats;
$('basisSeg').addEventListener('click',e=>{const b=e.target.closest('[data-b]');if(!b)return;basis=b.dataset.b;document.querySelectorAll('#basisSeg .seg-btn').forEach(x=>x.classList.toggle('on',x===b));renderStats()});
/* tick de 60s: aba oculta não recria HTML à toa; ao voltar, o próximo tick (≤60s) atualiza relógio/contagem. */
setInterval(()=>{if(document.hidden)return;renderHeader();if(page==='home'&&!closeModalFn){renderKpis()}},60000);

/* toque na notificação: abre a agenda no dia do evento */
function openDay(ds){if(!isValidISODate(ds))return;selectedDate=ds;viewDate=parseDate(ds);viewDate.setDate(1);viewDate.setHours(12);navigate('home')}
if('serviceWorker' in navigator)navigator.serviceWorker.addEventListener('message',e=>{if(e.data&&e.data.type==='abrir-dia')openDay(e.data.date)});
/* Abertura (E1): render mesmo se o load falhar (a trava saveBlocked protege os dados) e
   stateLoaded ligado em finally — exceção de render não trava Configurações/Tema/push na sessão. */
loadState().catch(()=>{}).then(()=>{try{renderAll()}catch(e){console.error('renderAll:',e)}finally{stateLoaded=true}
 if(page==='settings')enterSettings();openDay(new URLSearchParams(location.search).get('dia'));pushStart()});

/* v11.9: tocar no cabeçalho da Meta também expande/recolhe (padrão summary) */
$('goalCard').addEventListener('click',e=>{
 if(e.target.closest('button,a,[data-act]'))return;
 if(e.target.closest('.gw-summary'))toggleGoalCard(document.querySelector('[data-goal-toggle]'))});

/* v15.3: tocar no resumo do card de evento expande/recolhe */
document.body.addEventListener('click',e=>{if(e.target.closest('button,a,[data-act]'))return;const sum=e.target.closest('[data-shift-summary]');if(sum)toggleShiftCard(sum.querySelector('[data-shift-toggle]'))});
