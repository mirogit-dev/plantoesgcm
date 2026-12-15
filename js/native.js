'use strict';
/* ---------- ponte com o app Android (Capacitor). No navegador comum nada disto roda. ---------- */
const NATIVE=!!(window.Capacitor&&typeof Capacitor.isNativePlatform==='function'&&Capacitor.isNativePlatform());
const NP=n=>(window.Capacitor&&Capacitor.Plugins&&Capacitor.Plugins[n])||null;
/* salvar/compartilhar arquivos (backup .json, calendário .ics) */
async function nativeSave(blob,name,mime){
 try{const FS=NP('Filesystem'),SH=NP('Share');if(!FS||!SH)throw new Error('plugin');
  const b64=await new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(String(r.result).split(',')[1]);r.onerror=no;r.readAsDataURL(blob)});
  const w=await FS.writeFile({path:name,data:b64,directory:'CACHE'});
  await SH.share({title:name,files:[w.uri],dialogTitle:'Salvar ou enviar arquivo'});return true}
 catch(e){if(e&&/cancel/i.test(String(e.message||e)))return false;/* cancelou: não salvou (backup não é marcado como feito) */toast('Não foi possível salvar o arquivo neste aparelho.');return false}}
/* impressão (o WebView do Android não tem window.print) */
if(NATIVE){const P=window.Capacitor.registerPlugin?Capacitor.registerPlugin('PrintPlugin'):NP('PrintPlugin');
 window.print=()=>{const land=[...document.querySelectorAll('style')].some(x=>/landscape/.test(x.textContent||''));P.print({name:document.title||'Plantões GCM',landscape:land}).catch(()=>toast('Não foi possível abrir a impressão.'))}}
