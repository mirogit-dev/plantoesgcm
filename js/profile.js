'use strict';
/* ---------- avatar do perfil (v9.3, decisão do Pablo 19/12) ----------
   Perfil é SÓ galeria de avatares prontos (estilo sticker), sem foto pessoal.
   Tudo de perfil (nome, avatar e tema) se configura na página Perfil
   (botão Perfil do topo ou toque no avatar); o banner só mostra
   o escolhido. A escolha é um código em settings.avatar: entra no backup,
   backup antigo sem o campo importa igual e código desconhecido cai no
   padrão (emblema do tema) sem rejeitar nada. A foto pessoal da v9 foi
   removida: a chave antiga é limpa ao abrir. */
/* v14.3 (Pablo 20/12): pack estilo fórum, 33 avatares com fundo próprio,
   separados por abas de categoria para a página não virar lista gigante.
   Rótulo visível curto, sem "homem/mulher" (par lado a lado, mesmo nome);
   a distinção fica só no aria-label. */
const AVATARS=[
 {g:'Grupamentos',tab:'Grupamentos',items:[
  ['transito-homem','Trânsito','Trânsito homem'],['transito-mulher','Trânsito','Trânsito mulher'],
  ['ronda-escolar-homem','Ronda Escolar','Ronda Escolar homem'],['ronda-escolar-mulher','Ronda Escolar','Ronda Escolar mulher'],
  ['protecao-social-homem','Proteção Social','Proteção Social homem'],['protecao-social-mulher','Proteção Social','Proteção Social mulher'],
  ['maria-da-penha-homem','Maria da Penha','Maria da Penha homem'],['maria-da-penha-mulher','Maria da Penha','Maria da Penha mulher'],
  ['meio-ambiente-homem','Meio Ambiente','Meio Ambiente homem'],['meio-ambiente-mulher','Meio Ambiente','Meio Ambiente mulher'],
  ['comunicacoes-homem','Comunicações','Comunicações homem'],['comunicacoes-mulher','Comunicações','Comunicações mulher'],
  ['romu-homem','ROMU','ROMU homem'],['romu-mulher','ROMU','ROMU mulher'],
  ['romu-k9-homem','ROMU K9','ROMU K9 homem'],['romu-k9-mulher','ROMU K9','ROMU K9 mulher']]},
 {g:'Base Operacional',tab:'Base',items:[
  ['guarda-municipal-homem','Guarda Municipal','Guarda Municipal homem'],['guarda-municipal-mulher','Guarda Municipal','Guarda Municipal mulher'],
  ['policial-municipal-homem','Policial Municipal','Policial Municipal homem'],['policial-municipal-mulher','Policial Municipal','Policial Municipal mulher'],
  ['administrativo-homem','Administrativo','Administrativo homem'],['administrativo-mulher','Administrativo','Administrativo mulher'],
  ['reserva-homem','Reserva','Reserva homem'],['reserva-mulher','Reserva','Reserva mulher'],
  ['guarita-homem','Guarita','Guarita homem'],['guarita-mulher','Guarita','Guarita mulher'],
  ['supervisao-homem','Supervisão','Supervisão homem'],['supervisao-mulher','Supervisão','Supervisão mulher'],
  ['banda-homem','Banda','Banda homem'],['banda-mulher','Banda','Banda mulher'],
  ['comando-homem','Comando','Comando homem'],['comando-mulher','Comando','Comando mulher']]},
 {g:'Temáticos',tab:'Temáticos',items:[
  ['faca-na-caveira','Faca na Caveira'],['caveira-romu','Caveira ROMU'],
  ['pistola','Pistola'],['pistola-rosa','Pistola Rosa'],['taser','Taser'],['tonfa','Tonfa'],
  ['spray-pimenta','Spray'],['apito','Apito'],['sirene','Sirene'],['roda','Roda'],
  ['celular','Celular'],['bola-futebol','Bola'],['peteca','Peteca'],
  ['guerreiro-anime','Guerreiro Anime'],['ninja','Ninja'],['pirata','Pirata'],
  ['garota-magica','Garota Mágica'],['monstrinho','Monstrinho'],['heroi-aranha','Herói Aranha']]}];
const AVATAR_IDS=AVATARS.flatMap(x=>x.items.map(i=>i[0]));
/* códigos das galerias anteriores: equivalente novo entra no lugar;
   aposentado sem equivalente (posto-fixo, centro-seguro) cai no padrão */
const AVATAR_LEGACY={'gcm-homem':'guarda-municipal-homem','gcm-mulher':'guarda-municipal-mulher',
 'pmu-homem':'policial-municipal-homem','pmu-mulher':'policial-municipal-mulher',
 'transito':'transito-homem','ronda-escolar':'ronda-escolar-mulher',
 'protecao-social':'protecao-social-mulher','maria-da-penha':'maria-da-penha-mulher',
 'protecao-ambiental':'meio-ambiente-mulher','canil':'romu-k9-homem','faca-caveira':'faca-na-caveira'};
const avatarId=v=>AVATAR_IDS.includes(v)?v:(AVATAR_LEGACY[v]||'');
/* v14.8 (Pablo): quem nunca escolheu usa um avatar da galeria como padrão */
const AVATAR_DEFAULT='guarda-municipal-homem';
const avatarEffective=v=>avatarId(v)||AVATAR_DEFAULT;
const avatarName=id=>{for(const x of AVATARS)for(const i of x.items)if(i[0]===id)return i[1];return ''};
const avatarCat=id=>{for(const x of AVATARS)if(x.items.some(i=>i[0]===id))return x.g;return ''};
let avatarTab=null;
function clearLegacyProfilePhoto(){try{localStorage.removeItem('gcm_profile_photo_v1')}catch(e){}}
/* pinta o avatar escolhido (ou emblema do tema) no banner e na prévia do Perfil */
function paintProfileAvatar(){
 if(typeof document==='undefined')return;
 const chosen=avatarId(typeof state!=='undefined'&&state.settings&&state.settings.avatar),av=avatarEffective(chosen),tid=currentTheme(),art=themeInfo(tid).art;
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
 try{localStorage.setItem('gcm_avatar_v1',av)}catch(e){}
 fill($('heroPhoto'));fill($('profileAvatarPrev'));
 const grid=$('avatarGrid');
 if(grid)grid.querySelectorAll('[data-avatar]').forEach(b=>{const on=b.dataset.avatar===av;b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on))});
 const sa=$('sumAvatar');if(sa)sa.textContent=avatarName(av)+' · aparece no banner da tela inicial';
 const pn=$('avatarPrevName'),pc=$('avatarPrevCat'),pd=$('avatarDefault');
 if(pn)pn.textContent=avatarName(av);
 if(pc)pc.textContent=avatarCat(av)+(chosen?'':' · avatar padrão');
 if(pd){pd.classList.toggle('on',!chosen);pd.setAttribute('aria-pressed',String(!chosen))}
 document.querySelectorAll('[data-avatar-tab]').forEach(b=>{
  const cur=avatarCat(av)===b.dataset.avatarTab;
  b.classList.toggle('has-current',cur&&avatarTab!==b.dataset.avatarTab)});
 const sum=$('sumProfile');
 if(sum&&typeof state!=='undefined')sum.innerHTML=profileSummaryHtml()}
/* v10.5/v10.6: descrição acolhedora + resumo atual discreto nos cards
   do Perfil (Pablo: "Personalizações do usuário. Algo mais descritivo.") */
function sumLine(label,value){return `<span class="sum-line"><em>${esc(label)}</em><span>${esc(value)}</span></span>`}
function sumDesc(text){return `<span class="sum-desc">${esc(text)}</span>`}
function profileSummaryHtml(){const s=state.settings,av=avatarId(s.avatar);
 return sumDesc('Como o app chama você na saudação da tela inicial.')+
  sumLine('Nome de guerra',s.userName||'Não informado')}
function themeSummaryHtml(tid){return sumDesc('Escolha o tema de cores do aplicativo.')+sumLine('Tema atual',themeInfo(tid).label)}
function avatarGridHtml(){
 const av=avatarEffective(typeof state!=='undefined'&&state.settings&&state.settings.avatar);
 if(!avatarTab||!AVATARS.some(x=>x.g===avatarTab))avatarTab=avatarCat(av)||'Grupamentos';
 const tabs=AVATARS.map(x=>`<button type="button" class="avatar-tab${x.g===avatarTab?' on':''}${avatarCat(av)===x.g&&x.g!==avatarTab?' has-current':''}" data-avatar-tab="${esc(x.g)}" aria-pressed="${String(x.g===avatarTab)}">${esc(x.tab)} <span class="avatar-tab-n">${x.items.length}</span><span class="avatar-tab-dot" aria-hidden="true"></span></button>`).join('');
 const cat=AVATARS.find(x=>x.g===avatarTab);
 const items=cat.items.map(([id,name,aria])=>
  `<button type="button" class="avatar-opt${id===av?' on':''}" data-avatar="${id}" aria-pressed="${String(id===av)}" aria-label="${esc(aria||name)}"><img src="img/avatares/${id}.webp" alt="" loading="lazy" decoding="async"><small>${esc(name)}</small></button>`).join('');
 return `<div class="avatar-tabs" role="group" aria-label="Categorias de avatares">${tabs}</div><div class="avatar-tiles">${items}</div>`}
/* v9.5/v10.2 (Pablo): tocar no avatar do banner ou no botão Perfil do topo
   abre a página Perfil (nome, avatar e tema concentrados; saiu das
   Configurações e o popup Tema foi removido). Voltar retorna à página
   anterior (inicial, no uso normal). */

/* v16.2 (Pablo): banner personalizavel, galeria com abas como avatares */
const BANNERS=[
 {g:'Guarda Municipal',items:[['viatura-noite','Viatura à Noite'],['romu-operacao','ROMU em Operação'],['transito','Trânsito'],['ronda-escolar','Ronda Escolar'],['campos-amanhecer','Campos ao Amanhecer'],['campos-noite','Campos à Noite'],['romu-k9','ROMU K9'],['maria-da-penha','Maria da Penha'],['meio-ambiente','Meio Ambiente'],['banda-guarda','Banda da Guarda']]},
 {g:'Temáticos',items:[['guerreiro-anime','Guerreiro Anime'],['ninja','Ninja'],['pirata','Pirata']]}];
const BANNER_IDS=BANNERS.flatMap(x=>x.items.map(i=>i[0]));
const bannerId=v=>BANNER_IDS.includes(v)?v:'';
const bannerName=id=>{for(const x of BANNERS)for(const i of x.items)if(i[0]===id)return i[1];return 'Padrão do tema'};
let bannerTab=null;
function paintBanner(){
 const id=bannerId(typeof state!=='undefined'&&state.settings&&state.settings.banner);
 const hero=$('heroBanner');
 if(hero&&hero.style&&hero.style.setProperty){if(id)hero.style.setProperty('--banner-tema',`url('../img/banners/${id}.webp')`);else hero.style.removeProperty('--banner-tema')}
 try{if(id)localStorage.setItem('gcm_banner_v1',id);else localStorage.removeItem('gcm_banner_v1')}catch(e){}
 const sum=$('sumBanner');if(sum)sum.textContent=bannerName(id)+' · fundo do topo da tela inicial';
 const grid=$('bannerGrid');
 if(grid)grid.querySelectorAll('[data-banner]').forEach(b=>{const on=b.dataset.banner===id;b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on))})}
function bannerGridHtml(){
 const id=bannerId(typeof state!=='undefined'&&state.settings&&state.settings.banner);
 if(!bannerTab||!BANNERS.some(x=>x.g===bannerTab))bannerTab='Guarda Municipal';
 const tabs=BANNERS.map(x=>`<button type="button" class="avatar-tab${x.g===bannerTab?' on':''}" data-banner-tab="${esc(x.g)}" aria-pressed="${String(x.g===bannerTab)}">${esc(x.g)} <span class="avatar-tab-n">${x.items.length}</span></button>`).join('');
 const cat=BANNERS.find(x=>x.g===bannerTab);
 const items=[['','Padrão do tema']].concat(cat.items).map(([bid,name])=>
  `<button type="button" class="banner-opt${bid===id?' on':''}" data-banner="${bid}" aria-pressed="${String(bid===id)}">${bid?`<img src="img/banners/${bid}.webp" alt="" loading="lazy" decoding="async">`:'<span class="banner-default">Tema</span>'}<small>${esc(name)}</small></button>`).join('');
 return `<div class="avatar-tabs" role="group" aria-label="Categorias de banners">${tabs}</div><div class="banner-tiles">${items}</div>`}

let profileFrom='home';
function enterProfile(){if(typeof fillProfile==='function')fillProfile();renderProfile()}
function renderProfile(){paintBanner();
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
  grid.addEventListener('click',e=>{
   const tab=e.target.closest('[data-avatar-tab]');
   if(tab){avatarTab=tab.dataset.avatarTab;grid.innerHTML=avatarGridHtml();paintProfileAvatar();return}
   const b=e.target.closest('[data-avatar]');if(!b)return;
   state.settings.avatar=avatarId(b.dataset.avatar);if(!save())return;
   paintProfileAvatar();toast('Avatar aplicado: '+avatarName(avatarEffective(state.settings.avatar))+'.')});
  const pd=$('avatarDefault');
  if(pd)pd.addEventListener('click',()=>{state.settings.avatar='';if(!save())return;
   paintProfileAvatar();toast('Avatar padrão aplicado: '+avatarName(AVATAR_DEFAULT)+'.')})}
 const hero=$('heroPhoto');if(hero)hero.addEventListener('click',openProfile);
 const back=$('profileBack');if(back)back.onclick=()=>navigate(profileFrom);
 const bg=$('bannerGrid');
 if(bg){bg.innerHTML=bannerGridHtml();
  bg.addEventListener('click',e=>{
   const tab=e.target.closest('[data-banner-tab]');
   if(tab){bannerTab=tab.dataset.bannerTab;bg.innerHTML=bannerGridHtml();paintBanner();return}
   const b=e.target.closest('[data-banner]');if(!b)return;
   state.settings.banner=bannerId(b.dataset.banner);if(!save())return;
   bg.innerHTML=bannerGridHtml();paintBanner();toast('Banner aplicado: '+bannerName(state.settings.banner)+'.')})}
 paintBanner();
 paintProfileAvatar()})();
