'use strict';
/* ---------- tema: customização do Perfil (v10.2) ----------
   O botão "Tema" do topo virou "Perfil" (Pablo 19/12): tema, avatar e nome
   de guerra se concentram na página Perfil; o popup de tema saiu. O seletor
   de temas mora no card Aparência do Perfil e usa setTheme(). */
ICONS.user='<path class="d" d="M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z"/><circle cx="12" cy="7" r="4"/><path d="M4.5 21a7.5 7.5 0 0 1 15 0"/>';
function renderProfileBtn(){
 const b=$('profileBtn');if(!b)return;
 b.innerHTML=IC('user')+'<span>Perfil</span>';
 const l='Abrir perfil: nome, avatar e tema';b.setAttribute('aria-label',l);b.title=l}
/* fonte única da troca de tema (card Aparência do Perfil) */
function setTheme(id){
 if(!stateLoaded){toast('Aguarde o app carregar.');return false}
 state.settings.theme=themeId(id);state.settings.themeUser=true;
 applyTheme(); /* prévia ao vivo + renderProfileBtn (applyTheme é envolvido abaixo) */
 if(typeof renderHeader==='function')renderHeader(); /* saudação muda com o tema na hora (v9.6) */
 const ok=save();
 if(!ok)toast('Tema aplicado, mas não foi possível guardar a escolha neste aparelho.');
 const tid=currentTheme();
 document.querySelectorAll('[data-theme-opt]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.themeOpt===tid)));
 const sum=$('sumTheme');if(sum)sum.textContent=`Tema: ${themeInfo(tid).label}`;
 return ok}
(function(){
 const a=applyTheme;applyTheme=function(){a();renderProfileBtn()};
 const b=$('profileBtn');if(b)b.onclick=()=>openProfile();renderProfileBtn()})();
