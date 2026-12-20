'use strict';
/* ---------- avatar do perfil (v9.3, decisão do Pablo 19/12) ----------
   Perfil é SÓ galeria de avatares prontos (estilo sticker), sem foto pessoal.
   Tudo de perfil (nome, avatar e tema) se configura na página Perfil
   (botão Perfil do topo ou toque no avatar); o banner só mostra
   o escolhido. A escolha é um código em settings.avatar: entra no backup,
   backup antigo sem o campo importa igual e código desconhecido cai no
   padrão (emblema do tema) sem rejeitar nada. A foto pessoal da v9 foi
   removida: a chave antiga é limpa ao abrir. */
const AVATARS=[
 {g:'Institucionais',items:[
  ['gcm-homem','Guarda Civil Municipal Homem'],['gcm-mulher','Guarda Civil Municipal Mulher'],
  ['pmu-homem','Policial Municipal Homem'],['pmu-mulher','Policial Municipal Mulher'],
  ['romu-homem','ROMU Homem Armado'],['romu-mulher','ROMU Mulher Armada']]},
 {g:'Grupamentos',items:[
  ['ronda-escolar','Ronda Escolar'],['transito','Trânsito'],['protecao-social','Proteção Social'],
  ['canil','Canil K9'],['protecao-ambiental','Proteção Ambiental'],['maria-da-penha','Maria da Penha']]},
 {g:'Temáticos',items:[
  ['faca-caveira','Faca na Caveira'],['caveira-romu','Caveira ROMU'],['posto-fixo','Posto Fixo'],
  ['centro-seguro','Centro + Seguro'],['pistola','Pistola'],['pistola-rosa','Pistola Rosa']]}];
const AVATAR_IDS=AVATARS.flatMap(x=>x.items.map(i=>i[0]));
const avatarId=v=>AVATAR_IDS.includes(v)?v:'';
const avatarName=id=>{for(const x of AVATARS)for(const i of x.items)if(i[0]===id)return i[1];return ''};
function clearLegacyProfilePhoto(){try{localStorage.removeItem('gcm_profile_photo_v1')}catch(e){}}
/* pinta o avatar escolhido (ou emblema do tema) no banner e na prévia do Perfil */
function paintProfileAvatar(){
 if(typeof document==='undefined')return;
 const av=avatarId(typeof state!=='undefined'&&state.settings&&state.settings.avatar),tid=currentTheme(),art=themeInfo(tid).art;
 /* um único filho na caixa: avatar OU emblema OU escudo padrão (limpa antes de
    pintar). O HTML nasce com o escudo; acrescentar o <img> sem removê-lo dividia
    a caixa em duas linhas (bug do print do Pablo na v9.3). */
 const fill=box=>{if(!box)return;
  box.classList.toggle('has-avatar',!!av);
  if(av||art){const img=document.createElement('img');img.alt='';
   img.src=av?'img/avatares/'+av+'.webp':'img/temas/emblema-'+tid+'.webp';
   img.className=av?'hero-avatar-img':'hero-emblem-img';box.textContent='';box.appendChild(img);return}
  const shield=document.createElement('span');shield.className='hero-shield';shield.textContent='🛡️';shield.setAttribute('aria-hidden','true');
  box.textContent='';box.appendChild(shield)};
 fill($('heroPhoto'));fill($('profileAvatarPrev'));
 const grid=$('avatarGrid');
 if(grid)grid.querySelectorAll('[data-avatar]').forEach(b=>{const on=b.dataset.avatar===av;b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on))});
 const sum=$('sumProfile');
 if(sum&&typeof state!=='undefined')sum.innerHTML=profileSummaryHtml()}
/* v10.5/v10.6: descrição acolhedora + resumo atual discreto nos cards
   do Perfil (Pablo: "Personalizações do usuário. Algo mais descritivo.") */
function sumLine(label,value){return `<span class="sum-line"><em>${esc(label)}</em><span>${esc(value)}</span></span>`}
function sumDesc(text){return `<span class="sum-desc">${esc(text)}</span>`}
function profileSummaryHtml(){const s=state.settings,av=avatarId(s.avatar);
 return sumDesc('Seu nome de guerra e o avatar que aparece na tela inicial.')+
  sumLine('Nome de guerra',s.userName||'Não informado')+sumLine('Avatar',av?avatarName(av):'Padrão do tema')}
function themeSummaryHtml(tid){return sumDesc('Escolha o tema de cores do aplicativo.')+sumLine('Tema atual',themeInfo(tid).label)}
function avatarGridHtml(){
 const av=avatarId(typeof state!=='undefined'&&state.settings&&state.settings.avatar);
 return `<button type="button" class="avatar-opt${av?'':' on'}" data-avatar="" aria-pressed="${String(!av)}"><span class="avatar-thumb avatar-default" aria-hidden="true">🛡️</span><small>Padrão do tema</small></button>`+
  AVATARS.map(x=>`<div class="avatar-group">${esc(x.g)}</div>`+x.items.map(([id,name])=>
   `<button type="button" class="avatar-opt${id===av?' on':''}" data-avatar="${id}" aria-pressed="${String(id===av)}"><img src="img/avatares/${id}.webp" alt="" loading="lazy" decoding="async"><small>${esc(name)}</small></button>`).join('')).join('')}
/* v9.5/v10.2 (Pablo): tocar no avatar do banner ou no botão Perfil do topo
   abre a página Perfil (nome, avatar e tema concentrados; saiu das
   Configurações e o popup Tema foi removido). Voltar retorna à página
   anterior (inicial, no uso normal). */
let profileFrom='home';
function enterProfile(){if(typeof fillProfile==='function')fillProfile();renderProfile()}
function renderProfile(){
 const sum=$('sumProfile');
 if(sum)sum.innerHTML=profileSummaryHtml();
 const tid=currentTheme();
 document.querySelectorAll('[data-theme-opt]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.themeOpt===tid)));
 const st=$('sumTheme');if(st)st.innerHTML=themeSummaryHtml(tid);
 paintProfileAvatar()}
function openProfile(){navigate('profile')}
(function(){
 clearLegacyProfilePhoto();
 if(typeof document==='undefined')return;
 const grid=$('avatarGrid');
 if(grid){grid.innerHTML=avatarGridHtml();
  grid.addEventListener('click',e=>{const b=e.target.closest('[data-avatar]');if(!b)return;
   state.settings.avatar=avatarId(b.dataset.avatar);if(!save())return;
   paintProfileAvatar();toast(state.settings.avatar?'Avatar aplicado: '+avatarName(state.settings.avatar)+'.':'Avatar padrão do tema aplicado.')})}
 const hero=$('heroPhoto');if(hero)hero.addEventListener('click',openProfile);
 const back=$('profileBack');if(back)back.onclick=()=>navigate(profileFrom);
 paintProfileAvatar()})();
