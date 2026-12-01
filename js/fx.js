'use strict';
/* ---------- efeitos leves (v4.5): só CSS + um gancho na troca de página ---------- */
(function(){
 const b=document.body;let t=0;
 function burst(){b.classList.add('fx-in');clearTimeout(t);t=setTimeout(()=>b.classList.remove('fx-in'),1000)}
 if(typeof navigate==='function'){const nav=navigate;navigate=function(){burst();return nav.apply(this,arguments)}}
 burst();
 const sp=document.getElementById('splash');
 if(sp){const out=()=>{if(sp.isConnected){sp.classList.add('out');setTimeout(()=>sp.remove(),450)}};sp.addEventListener('click',out);setTimeout(out,1900)}
})();
