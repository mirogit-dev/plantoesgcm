'use strict';
/* ---------- foto do perfil + faixa do topo (v9, protótipo aprovado pelo Pablo) ----------
   A foto mora FORA do estado do app, numa chave própria do localStorage:
   não entra no backup (exportar/importar não inclui nem apaga), não passa
   pelo checksum e some no "Limpar todos os dados". Guardada reduzida
   (quadrado de até 512px, JPEG) para foto de celular não estourar o aparelho.
   Qualquer falha de armazenamento só gera toast: o app segue sem foto. */
const PROFILE_PHOTO_KEY='gcm_profile_photo_v1',PROFILE_PHOTO_MAX=512,PROFILE_PHOTO_LIMIT=1500000;
const validProfilePhoto=v=>typeof v==='string'&&v.length<=PROFILE_PHOTO_LIMIT&&/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(v);
function profilePhoto(){try{const v=localStorage.getItem(PROFILE_PHOTO_KEY);return validProfilePhoto(v)?v:''}catch(e){return ''}}
function saveProfilePhoto(v){if(!validProfilePhoto(v))return false;try{localStorage.setItem(PROFILE_PHOTO_KEY,v);return true}catch(e){return false}}
function clearProfilePhoto(){try{localStorage.removeItem(PROFILE_PHOTO_KEY)}catch(e){}}
/* recorte quadrado centralizado, reduzido ao máximo (puro, testável) */
function photoCrop(w,h,max){w=Math.max(1,Math.round(w)||1);h=Math.max(1,Math.round(h)||1);max=max||PROFILE_PHOTO_MAX;
 const size=Math.min(w,h),out=Math.min(size,max);
 return{sx:Math.round((w-size)/2),sy:Math.round((h-size)/2),size,out}}
/* vencimento: último dia útil (seg–sex) do mês; se já passou, o do mês seguinte.
   days = dias corridos até lá (0 = hoje). Puro, testável. */
function nextPayDate(todayIso){
 const lastBiz=(y,m)=>{const d=new Date(y,m+1,0,12);while(d.getDay()===0||d.getDay()===6)d.setDate(d.getDate()-1);return d};
 const t=parseDate(todayIso);let d=lastBiz(t.getFullYear(),t.getMonth());
 if(isoDate(d)<todayIso)d=lastBiz(t.getFullYear(),t.getMonth()+1);
 return{date:isoDate(d),days:Math.round((d-t)/DAY)}}
async function compressProfilePhoto(file){
 let bmp=null,url='';
 try{
  if(typeof createImageBitmap==='function'){try{bmp=await createImageBitmap(file,{imageOrientation:'from-image'})}catch(e){try{bmp=await createImageBitmap(file)}catch(e2){bmp=null}}}
  if(!bmp){url=URL.createObjectURL(file);bmp=await new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=rej;i.src=url})}
  const w=bmp.naturalWidth||bmp.width,h=bmp.naturalHeight||bmp.height,c=photoCrop(w,h);
  const cv=document.createElement('canvas');cv.width=c.out;cv.height=c.out;
  const cx=cv.getContext('2d');if(!cx)throw Error('canvas indisponível');
  cx.fillStyle='#fff';cx.fillRect(0,0,c.out,c.out);
  cx.drawImage(bmp,c.sx,c.sy,c.size,c.size,0,0,c.out,c.out);
  const blob=await new Promise(res=>cv.toBlob(res,'image/jpeg',.82));
  if(!blob)throw Error('não foi possível reduzir a foto');
  return await new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(String(r.result||''));r.onerror=rej;r.readAsDataURL(blob)});
 }finally{if(url)URL.revokeObjectURL(url);if(bmp&&bmp.close)bmp.close()}}
/* pinta foto (ou emblema do tema) no banner e na prévia de Configurações > Perfil */
function paintProfilePhoto(){
 if(typeof document==='undefined')return;
 const photo=profilePhoto(),tid=currentTheme(),art=themeInfo(tid).art;
 const fill=(box,imgId)=>{if(!box)return;let img=box.querySelector('img');
  if(photo){if(!img){img=document.createElement('img');img.alt='';box.appendChild(img)}
   img.src=photo;img.className='hero-photo-img';box.classList.add('has-photo');return}
  box.classList.remove('has-photo');
  if(art){if(!img){img=document.createElement('img');img.alt='';box.appendChild(img)}
   img.src='img/temas/emblema-'+tid+'.webp';img.className='hero-emblem-img'}
  else if(img)img.remove()};
 fill($('heroPhoto'));fill($('profilePhotoPrev'));
 const rm=$('profilePhotoRemove');if(rm)rm.classList.toggle('hidden',!photo);
 const sum=$('sumProfile');
 if(sum&&typeof state!=='undefined')sum.textContent=(state.settings.userName?`Nome de guerra: ${state.settings.userName}`:'Nome de guerra não informado')+(photo?' · foto neste aparelho':'')}
(function(){
 if(typeof document==='undefined')return;
 const input=$('profilePhotoFile'),choose=$('profilePhotoChoose'),remove=$('profilePhotoRemove');
 if(choose&&input)choose.onclick=()=>input.click();
 if(remove)remove.onclick=()=>{clearProfilePhoto();paintProfilePhoto();toast('Foto removida. O emblema do tema voltou ao topo.')};
 if(input)input.addEventListener('change',async()=>{
  const f=input.files&&input.files[0];input.value='';if(!f)return;
  if(!/^image\//.test(f.type||'')){toast('Escolha um arquivo de imagem.');return}
  try{
   const data=await compressProfilePhoto(f);
   if(!saveProfilePhoto(data)){toast('Não foi possível guardar a foto neste aparelho (armazenamento cheio?). O app segue sem foto.');return}
   paintProfilePhoto();toast('Foto do perfil salva neste aparelho. Ela não entra no backup.');
  }catch(e){toast('Não foi possível usar essa foto. Tente outra imagem.')}});
 paintProfilePhoto()})();
