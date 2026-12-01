'use strict';
/* ---------- botão de tema claro/escuro (v4.9) ---------- */
ICONS.sun='<circle class="d" cx="12" cy="12" r="4.2"/><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M18.7 5.3l-1.6 1.6M6.9 17.1l-1.6 1.6"/>';
ICONS.moon='<path class="d" d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5a8.5 8.5 0 1 0 10.7 10.7z"/><path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5a8.5 8.5 0 1 0 10.7 10.7z"/>';
function renderThemeBtn(){
 const b=$('themeBtn');if(!b)return;const light=state.settings.theme==='light';
 b.innerHTML=IC(light?'sun':'moon');b.classList.toggle('is-moon',!light);
 const l=light?'Tema claro ativo. Tocar para o escuro':'Tema escuro ativo. Tocar para o claro';b.setAttribute('aria-label',l);b.title=l}
function toggleTheme(){
 state.settings.theme=state.settings.theme==='light'?'dark':'light';state.settings.themeUser=true;
 const b=$('themeBtn');if(b){b.classList.remove('spin');void b.offsetWidth;b.classList.add('spin')}
 applyTheme();save();renderThemeBtn()}
(function(){
 const a=applyTheme;applyTheme=function(){a();renderThemeBtn()};
 const b=$('themeBtn');if(b)b.onclick=toggleTheme;renderThemeBtn()})();
