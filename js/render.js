'use strict';
/* ---------- render geral ---------- */
const IG_URL='https://www.instagram.com/plantoesgcm/';
const IG_SVG='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17.2 6.8h.01"/></svg>';
function renderFooter(){const b=state.settings.lastBackup;
 $('footerNote').innerHTML=`<div class="ft-line">Dados guardados neste navegador · ${b?'Último backup: '+new Date(b).toLocaleDateString('pt-BR'):'Nenhum backup exportado ainda'} · Versão ${APP_VERSION}</div>
 <div class="credits">Desenvolvido por <b>GCM Prado</b> · GCMCG/RJ<br>Programado por IA · <b>Claude</b><br><a class="ig-link" href="${IG_URL}" target="_blank" rel="noopener">${IG_SVG}@plantoesgcm no Instagram</a></div>`}
/* esconde do menu as funções inativas e reindexa a animação das bolhas visíveis */
function applyModules(){
 const cfg=modulesCfg(),bubbles=[...document.querySelectorAll('.bubble[data-page]')];
 bubbles.forEach(b=>b.classList.toggle('hidden',cfg[b.dataset.page]===false));
 const vis=bubbles.filter(b=>!b.classList.contains('hidden'));
 vis.forEach((b,i)=>{b.style.setProperty('--out',i);b.style.setProperty('--i',vis.length-1-i)})}
function renderAll(){
 applyModules();
 if(!moduleOn(page)){page='home';document.querySelectorAll('.page').forEach(x=>x.classList.toggle('active',x.id==='page-home'))}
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
 renderFooter();renderHeader();renderFineBadge();if(!state.settings.userName&&!nameOpen&&!state.shifts.length&&!(state.fines||[]).length&&!(state.book||[]).length)setTimeout(askName,0)}
function navigate(p){if(!moduleOn(p))p='home';const from=page;if(from==='settings'&&p!=='settings')leaveSettings();page=p;if(p==='settings'&&from!=='settings'){settingsFrom=from;enterSettings()}document.querySelectorAll('.page').forEach(x=>x.classList.toggle('active',x.id==='page-'+p));document.querySelectorAll('.bubble[data-page]').forEach(b=>{if(b.dataset.page===p)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});renderAll();window.scrollTo({top:0})}

/* ---------- modal ---------- */
function openModal(html,lock){const prev=document.activeElement;$('modalRoot').innerHTML=`<div class="modal-backdrop" id="mb"><div class="modal" role="dialog" aria-modal="true">${html}</div></div>`;const close=()=>{$('modalRoot').innerHTML='';closeModalFn=null;if(prev&&prev.focus)try{prev.focus()}catch(e){}};closeModalFn=lock?null:close;$('mb').addEventListener('mousedown',e=>{if(!lock&&e.target.id==='mb')close()});return close}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&closeModalFn)closeModalFn()});

