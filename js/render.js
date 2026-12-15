'use strict';
/* ---------- render geral ---------- */
function renderFooter(){const b=state.settings.lastBackup;
 $('footerNote').innerHTML=`<div class="ft-line">Dados guardados apenas neste navegador · ${b?'Último backup: '+new Date(b).toLocaleDateString('pt-BR'):'Nenhum backup exportado ainda'} · Versão ${APP_VERSION}</div>
 <div class="credits">Desenvolvido por <b>GCM Prado</b> · GCMCG/RJ<br>Programado por IA · <b>Claude</b></div>`}
function renderAll(){
 ctx.conf=getConflicts(state.shifts);ctx.pending=state.shifts.filter(s=>s.status==='Previsto'&&!isCededShift(s)&&shiftInterval(s).end<Date.now());
 if(page!=='register')swapOnly=false;
 if(page==='home'){renderBackupBanner();renderKpis();renderCalendar();renderAlerts()}
 else if(page==='register')renderList();
 else if(page==='pay')renderPay();
 else if(page==='fines')renderFines();
 else if(page==='book')renderBook();
 else if(page==='rasr')renderRasr();
 else if(page==='backup')renderBackup();
 else if(page==='settings')renderSettings();
 else renderStats();
 renderFooter();renderHeader();renderFineBadge();if(!state.settings.userName&&!nameOpen)setTimeout(askName,0)}
function navigate(p){const from=page;if(from==='settings'&&p!=='settings')leaveSettings();page=p;if(p==='settings'&&from!=='settings'){settingsFrom=from;enterSettings()}document.querySelectorAll('.page').forEach(x=>x.classList.toggle('active',x.id==='page-'+p));document.querySelectorAll('.bubble[data-page]').forEach(b=>{if(b.dataset.page===p)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});renderAll();window.scrollTo({top:0})}

/* ---------- modal ---------- */
function openModal(html,lock){const prev=document.activeElement;$('modalRoot').innerHTML=`<div class="modal-backdrop" id="mb"><div class="modal" role="dialog" aria-modal="true">${html}</div></div>`;const close=()=>{$('modalRoot').innerHTML='';closeModalFn=null;if(prev&&prev.focus)try{prev.focus()}catch(e){}};closeModalFn=lock?null:close;$('mb').addEventListener('mousedown',e=>{if(!lock&&e.target.id==='mb')close()});return close}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&closeModalFn)closeModalFn()});

