'use strict';
/* ---------- botão "Tema" no topo + popup de escolha (v7.2) ----------
   Antes era um botão sol/lua que ciclava os temas; o Pablo pediu um botão
   chamado "Tema" que abre um popup com os temas para selecionar e salvar.
   O seletor de Configurações → Aparência continua existindo: os dois usam
   setTheme() e ficam sincronizados. */
ICONS.palette='<path class="d" d="M12 3a9 9 0 1 0 0 18c1.2 0 2-.9 2-2 0-.6-.2-1-.6-1.4-.3-.4-.5-.8-.5-1.3 0-1.1.9-2 2-2H17a4.5 4.5 0 0 0 4.5-4.5C21.3 6 17.1 3 12 3z"/><path d="M12 3a9 9 0 1 0 0 18c1.2 0 2-.9 2-2 0-.6-.2-1-.6-1.4-.3-.4-.5-.8-.5-1.3 0-1.1.9-2 2-2H17a4.5 4.5 0 0 0 4.5-4.5C21.3 6 17.1 3 12 3z"/><path d="M7.5 10.5h.01M12 7.5h.01M16.5 10.5h.01" stroke-width="2.8"/>';
function renderThemeBtn(){
 const b=$('themeBtn');if(!b)return;const cur=themeInfo(currentTheme());
 b.innerHTML=IC('palette')+'<span>Tema</span>';
 const l=`Tema: ${cur.label}. Tocar para trocar`;b.setAttribute('aria-label',l);b.title=l}
/* fonte única da troca de tema (popup do topo e Configurações) */
function setTheme(id){
 if(!stateLoaded){toast('Aguarde o app carregar.');return false}
 state.settings.theme=themeId(id);state.settings.themeUser=true;
 applyTheme(); /* prévia ao vivo + renderThemeBtn (applyTheme é envolvido abaixo) */
 if(typeof renderHeader==='function')renderHeader(); /* saudação muda com o tema na hora (v9.6) */
 const ok=save();
 if(!ok)toast('Tema aplicado, mas não foi possível guardar a escolha neste aparelho.');
 /* sincroniza popup, seletor das Configurações e o resumo do card Aparência */
 const tid=currentTheme();
 document.querySelectorAll('[data-theme-opt],[data-theme-pop]').forEach(x=>x.setAttribute('aria-pressed',String((x.dataset.themeOpt||x.dataset.themePop)===tid)));
 const sum=$('sumTheme');if(sum)sum.textContent=`Tema: ${themeInfo(tid).label}`;
 return ok}
function openThemePicker(){
 if(!stateLoaded){toast('Aguarde o app carregar.');return}
 const cur=currentTheme();
 const opts=THEMES.map(t=>`<button type="button" class="theme-opt" data-theme-pop="${t.id}" aria-pressed="${String(t.id===cur)}"><span class="theme-prev tp-${t.id}" aria-hidden="true">${t.art?`<img src="img/temas/emblema-${t.id}.webp" alt="">`:''}</span><span class="theme-name">${t.label}</span><small>${t.desc}</small></button>`).join('');
 const close=openModal(`<div class="modal-head"><h2>🎨 Tema</h2><button type="button" class="icon-btn" id="thClose" aria-label="Fechar">×</button></div><div class="hint" style="margin-bottom:12px">Toque num tema para aplicar e salvar na hora. A escolha fica guardada neste aparelho.</div><div class="theme-grid" role="group" aria-label="Tema do aplicativo">${opts}</div><div class="form-actions"><button type="button" class="btn primary" id="thDone">Pronto</button></div>`);
 /* tocar aplica+salva e mantém o popup aberto p/ comparar; fechar sem tocar não muda nada */
 document.querySelectorAll('[data-theme-pop]').forEach(b=>b.onclick=()=>setTheme(b.dataset.themePop));
 $('thClose').onclick=close;$('thDone').onclick=close;
 const on=document.querySelector('[data-theme-pop][aria-pressed="true"]');if(on)on.focus()}
(function(){
 const a=applyTheme;applyTheme=function(){a();renderThemeBtn()};
 const b=$('themeBtn');if(b)b.onclick=openThemePicker;renderThemeBtn()})();
