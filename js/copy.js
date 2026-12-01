'use strict';
/* ---------- copiar textos importantes (v4.7): seleção livre + botão "copiar" ao lado de local e placa ---------- */
ICONS.copy='<rect class="d" x="9" y="9" width="11" height="11" rx="2"/><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/>';
const copyBtn=t=>t&&String(t).trim()?`<button type="button" class="cp-btn" data-copy="${esc(String(t).trim())}" aria-label="Copiar" title="Copiar">${IC('copy')}</button>`:'';
async function copyText(t){
 try{if(navigator.clipboard&&window.isSecureContext){await navigator.clipboard.writeText(t);return true}}catch(e){}
 try{const a=document.createElement('textarea');a.value=t;a.setAttribute('readonly','');a.style.cssText='position:fixed;top:0;left:0;opacity:0';document.body.appendChild(a);a.select();a.setSelectionRange(0,t.length);const ok=document.execCommand('copy');a.remove();return ok}catch(e){return false}}
document.addEventListener('click',async e=>{const b=e.target.closest('[data-copy]');if(!b)return;e.preventDefault();e.stopPropagation();
 const t=b.dataset.copy,ok=await copyText(t);toast(ok?`Copiado: ${t.length>60?t.slice(0,57)+'…':t}`:'Não foi possível copiar. Segure o texto para selecionar.');
 if(ok){b.classList.add('done');setTimeout(()=>b.classList.remove('done'),900)}},true);
