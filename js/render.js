'use strict';
/* ---------- render geral ---------- */
const IG_URL='https://www.instagram.com/plantoesgcm/';
const IG_SVG='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17.2 6.8h.01"/></svg>';
function renderFooter(){const b=state.settings.lastBackup;
 $('footerNote').innerHTML=`<div class="ft-line">Dados guardados neste navegador · ${b?'Último backup: '+new Date(b).toLocaleDateString('pt-BR'):'Nenhum backup exportado ainda'} · Versão ${APP_VERSION}</div>
 <div class="credits">Desenvolvido por <b>GCM Prado</b> · GCMCG/RJ<br>Programado por IA · <b>Claude</b>, <b>Lume</b>, <b>ChatGPT</b> e <b>Gemini</b><br><a class="ig-link" href="${IG_URL}" target="_blank" rel="noopener">${IG_SVG}@plantoesgcm no Instagram</a></div>`}
/* esconde do menu as funções inativas e reindexa a animação das bolhas visíveis */
function applyModules(){
 const cfg=modulesCfg(),bubbles=[...document.querySelectorAll('.bubble[data-page]')];
 bubbles.forEach(b=>b.classList.toggle('hidden',cfg[b.dataset.page]===false));
 const vis=bubbles.filter(b=>!b.classList.contains('hidden'));
 vis.forEach((b,i)=>{b.style.setProperty('--out',i);b.style.setProperty('--i',vis.length-1-i)})}
function renderAll(){
 /* Contrato (E1): cada bloco isolado em try/catch — exceção numa tela não trava as outras nem a
    abertura (stateLoaded é ligado em finally no events.js). Erro vai p/ console, sem toast repetido. */
 const blk=fn=>{try{fn()}catch(e){console.error('renderAll:',e)}};
 blk(applyModules);
 if(!moduleOn(page)){page='home';document.querySelectorAll('.page').forEach(x=>x.classList.toggle('active',x.id==='page-home'))}
 blk(()=>{ctx.conf=getConflicts(state.shifts);ctx.pending=state.shifts.filter(s=>s.status==='Previsto'&&!isCededShift(s)&&shiftInterval(s).end<Date.now())});
 if(page!=='register')swapOnly=false;
 if(page==='home'){blk(renderBackupBanner);blk(renderKpis);blk(renderCalendar);blk(renderAlerts)}
 else if(page==='register')blk(renderList);
 else if(page==='pay')blk(renderPay);
 else if(page==='fines')blk(renderFines);
 else if(page==='book')blk(renderBook);
 else if(page==='tro')blk(renderTro);
 else if(page==='rasr')blk(renderRasr);
 else if(page==='backup')blk(renderBackup);
 else if(page==='settings')blk(renderSettings);
 else if(page==='profile')blk(renderProfile);
 else if(page==='event'){/* v13.3: formulário já montado por openShiftForm; renderAll não pode remontar e perder a digitação */}
 else blk(renderStats);
 blk(renderFooter);blk(renderHeader);blk(renderFineBadge);blk(renderTroBadge);
 /* onboarding só com a gravação destravada: antes do load (ou com dados ilegíveis) o estado vazio
    em memória não é "usuário novo" e o modal não pode abrir nem gravar por cima */
 if(!saveBlocked&&!state.settings.userName&&!nameOpen&&!state.shifts.length&&!(state.fines||[]).length&&!(state.book||[]).length&&!(state.tro||[]).length)setTimeout(askName,0)}
function navigate(p){if(!moduleOn(p))p='home';const from=page;
 /* v13.3: sair da tela Novo/Editar evento pelo menu com digitação não salva pede confirmação */
 if(from==='event'&&p!=='event'&&typeof eventFormDirty==='function'&&eventFormDirty()&&!confirm('Sair sem salvar? As alterações deste evento serão descartadas.'))return;
 if(from==='event'&&p!=='event'&&typeof eventFormLeave==='function')eventFormLeave();if(from==='settings'&&p!=='settings')leaveSettings();page=p;if(p==='settings'&&from!=='settings'){settingsFrom=from;enterSettings()}if(p==='profile'&&from!=='profile'){profileFrom=from;enterProfile()}document.querySelectorAll('.page').forEach(x=>x.classList.toggle('active',x.id==='page-'+p));document.querySelectorAll('.bubble[data-page]').forEach(b=>{if(b.dataset.page===p)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});renderAll();window.scrollTo({top:0})}

/* ---------- modal ---------- */
function openModal(html,lock){const prev=document.activeElement;$('modalRoot').innerHTML=`<div class="modal-backdrop" id="mb"><div class="modal" role="dialog" aria-modal="true">${html}</div></div>`;const close=()=>{$('modalRoot').innerHTML='';closeModalFn=null;if(prev&&prev.focus)try{prev.focus()}catch(e){}};closeModalFn=lock?null:close;$('mb').addEventListener('mousedown',e=>{if(!lock&&e.target.id==='mb')close()});return close}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&closeModalFn)closeModalFn()});

