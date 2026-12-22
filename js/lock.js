'use strict';
/* v15.9 bloqueio simples contra curioso: PIN opcional (hash+salt local, fora do backup)
   + biometria WebAuthn opcional. Nao e criptografia dos dados. */
const LOCK_KEY='gcm_lock_v1';
const lockCfg=()=>{try{return JSON.parse(localStorage.getItem(LOCK_KEY))||null}catch(e){return null}};
const lockSave=c=>{try{c?localStorage.setItem(LOCK_KEY,JSON.stringify(c)):localStorage.removeItem(LOCK_KEY)}catch(e){}};
const lockOn=()=>{const c=lockCfg();return !!(c&&c.hash&&c.salt)};
async function lockHash(pin,salt){const d=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(salt+':'+pin));return [...new Uint8Array(d)].map(b=>b.toString(16).padStart(2,'0')).join('')}
const lockSalt=()=>[...crypto.getRandomValues(new Uint8Array(16))].map(b=>b.toString(16).padStart(2,'0')).join('');
async function lockCheck(pin){const c=lockCfg();return !!c&&(await lockHash(pin,c.salt))===c.hash}
const b64u=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const ub64=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
async function bioAvailable(){try{return !!(window.PublicKeyCredential&&await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable())}catch(e){return false}}
async function bioRegister(){const cred=await navigator.credentials.create({publicKey:{challenge:crypto.getRandomValues(new Uint8Array(32)),rp:{name:'Plantões GCM'},user:{id:crypto.getRandomValues(new Uint8Array(16)),name:'agente',displayName:'Agente'},pubKeyCredParams:[{type:'public-key',alg:-7},{type:'public-key',alg:-257}],authenticatorSelection:{authenticatorAttachment:'platform',userVerification:'required'},timeout:60000}});return b64u(cred.rawId)}
async function bioUnlock(){const c=lockCfg();if(!c||!c.bio)return false;await navigator.credentials.get({publicKey:{challenge:crypto.getRandomValues(new Uint8Array(32)),allowCredentials:[{type:'public-key',id:ub64(c.bio)}],userVerification:'required',timeout:60000}});return true}
let lockPin='',lockFails=0,lockUntil=0,lockHiddenAt=0;
function lockPaint(){document.querySelectorAll('.lock-dot').forEach((d,i)=>d.classList.toggle('on',i<lockPin.length))}
function lockShow(){const o=document.getElementById('lockOverlay');if(!o||!lockOn())return;lockPin='';lockPaint();o.hidden=false;document.body.classList.add('locked');
 const b=document.getElementById('lockBio');if(b)b.hidden=!(lockCfg()&&lockCfg().bio)}
function lockHide(){const o=document.getElementById('lockOverlay');if(o)o.hidden=true;document.body.classList.remove('locked');lockPin='';lockFails=0}
async function lockTry(){if(Date.now()<lockUntil)return;if(await lockCheck(lockPin)){lockHide();return}
 lockFails++;lockPin='';lockPaint();const o=document.getElementById('lockOverlay');o.classList.remove('shake');void o.offsetWidth;o.classList.add('shake');
 const m=document.getElementById('lockMsg');if(lockFails>=3){lockUntil=Date.now()+Math.min(60000,5000*(lockFails-2));if(m)m.textContent='Muitas tentativas. Aguarde alguns segundos.'}else if(m)m.textContent='PIN incorreto.'}
function lockKey(k){if(Date.now()<lockUntil)return;const m=document.getElementById('lockMsg');if(m&&lockFails<3)m.textContent='';
 if(k==='del')lockPin=lockPin.slice(0,-1);else if(lockPin.length<4)lockPin+=k;lockPaint();if(lockPin.length===4)lockTry()}
function paintLockSettings(){const s=document.getElementById('sumLock');if(s)s.textContent=lockOn()?('Ativado · PIN'+(lockCfg().bio?' + biometria':'')):'Desativado';
 const on=document.getElementById('lockEnable'),off=document.getElementById('lockDisable'),ch=document.getElementById('lockChange'),bio=document.getElementById('lockBioOpt');
 if(on)on.hidden=lockOn();if(off)off.hidden=!lockOn();if(ch)ch.hidden=!lockOn();
 if(bio){bio.hidden=true;if(lockOn())bioAvailable().then(ok=>{bio.hidden=!ok;bio.textContent=lockCfg().bio?'Remover biometria':'Ativar biometria'})}}
async function lockPromptPin(msg){const v=prompt(msg);return v&&/^\d{4}$/.test(v)?v:null}
document.addEventListener('DOMContentLoaded',()=>{
 document.querySelectorAll('[data-lock-key]').forEach(b=>b.onclick=()=>lockKey(b.dataset.lockKey));
 const lb=document.getElementById('lockBio');if(lb)lb.onclick=async()=>{try{if(await bioUnlock())lockHide()}catch(e){const m=document.getElementById('lockMsg');if(m)m.textContent='Biometria não reconhecida. Use o PIN.'}};
 const en=document.getElementById('lockEnable');if(en)en.onclick=async()=>{const a=await lockPromptPin('Crie um PIN de 4 dígitos.\n\nGuarde bem: sem o PIN não há como recuperar o acesso pelo app.');if(!a){if(a===null&&arguments)toast('PIN precisa ter 4 dígitos.');return}
  const b=await lockPromptPin('Repita o PIN para confirmar.');if(a!==b){toast('Os PINs não conferem.');return}
  const salt=lockSalt();lockSave({salt,hash:await lockHash(a,salt)});paintLockSettings();toast('Bloqueio ativado.')};
 const dis=document.getElementById('lockDisable');if(dis)dis.onclick=async()=>{const a=await lockPromptPin('Digite o PIN atual para desativar.');if(a&&await lockCheck(a)){lockSave(null);paintLockSettings();toast('Bloqueio desativado.')}else toast('PIN incorreto.')};
 const ch=document.getElementById('lockChange');if(ch)ch.onclick=async()=>{const a=await lockPromptPin('Digite o PIN atual.');if(!a||!await lockCheck(a)){toast('PIN incorreto.');return}
  const n=await lockPromptPin('Novo PIN de 4 dígitos.');if(!n){toast('PIN precisa ter 4 dígitos.');return}const b=await lockPromptPin('Repita o novo PIN.');if(n!==b){toast('Os PINs não conferem.');return}
  const c=lockCfg(),salt=lockSalt();lockSave({salt,hash:await lockHash(n,salt),bio:c.bio});paintLockSettings();toast('PIN alterado.')};
 const bio=document.getElementById('lockBioOpt');if(bio)bio.onclick=async()=>{const c=lockCfg();if(c.bio){delete c.bio;lockSave(c);paintLockSettings();toast('Biometria removida.');return}
  try{c.bio=await bioRegister();lockSave(c);paintLockSettings();toast('Biometria ativada.')}catch(e){toast('Não foi possível ativar a biometria.')}};
 paintLockSettings();lockShow();
 document.addEventListener('visibilitychange',()=>{if(document.hidden)lockHiddenAt=Date.now();else if(lockHiddenAt&&Date.now()-lockHiddenAt>5*60*1000)lockShow()});
});
