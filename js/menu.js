'use strict';
/* ---------- menu flutuante (v3.3) ---------- */
(function(){
 const fab=$('fab'),wrap=$('fabWrap'),list=$('bubbles'),scrim=$('menuScrim'),cap=$('fabCap');
 let open=false;
 function setOpen(v){
  open=v;
  list.classList.toggle('open',v);
  scrim.classList.toggle('open',v);
  wrap.classList.toggle('is-open',v);
  fab.setAttribute('aria-expanded',String(v));
  fab.setAttribute('aria-label',v?'Fechar menu':'Abrir menu');
  cap.textContent=v?'Fechar':'Menu';
 }
 fab.addEventListener('click',()=>setOpen(!open));
 scrim.addEventListener('click',()=>setOpen(false));
 list.addEventListener('click',e=>{
  const b=e.target.closest('.bubble');
  if(!b)return;
  setOpen(false);
  if(b.dataset.page)navigate(b.dataset.page);
  else if(b.dataset.menu==='settings')openSettings();
 });
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&open){setOpen(false);fab.focus()}});
})();
