'use strict';
/* ---------- configurações: página própria, um card por assunto (v6.8) ----------
   O HTML é fixo no index.html (cada campo existe uma única vez). Os campos são preenchidos ao entrar
   na página; renderSettings só atualiza os resumos, para não apagar o que está sendo digitado. */
let settingsFrom='home';
/* antes de os dados carregarem, salvar poderia sobrescrevê-los com os padrões */
const ready=()=>{if(!stateLoaded)toast('Aguarde o app carregar.');return stateLoaded};
const setCards=()=>[...document.querySelectorAll('#page-settings details')];
const paintNameCount=()=>{const el=$('setName'),c=$('setNameCount'),h=$('setNameHint');if(!el||!c)return;
 const n=nameLen(el.value),over=n>NAME_MAX;c.textContent=`${n}/${NAME_MAX}`;c.className='hint name-count'+(over?' err':'');
 if(h){h.textContent=over?'Seu nome atual passa de 20 caracteres. Reduza para até 20 para salvar a alteração.':'Aparece na saudação. Máximo de 20 caracteres. Não altera os plantões já cadastrados.';h.className='hint'+(over?' err':'')}};
const fillProfile=()=>{$('setName').value=state.settings.userName||'';paintNameCount()};
const fillRest=()=>{$('setRest').value=state.settings.restHours};
const fillModules=()=>{const cfg=modulesCfg();MODULES.forEach(m=>{const el=$('setMod_'+m.k);if(el)el.checked=cfg[m.k]})};
const fillHolidays=()=>{$('setHol').checked=state.settings.showHolidays!==false;$('setHolX').value=state.settings.holidaysExtra||''};
function enterSettings(){
 fillRest();fillHolidays();fillModules();fillNotify();
 if(notifyCfg().on)pushSync().then(()=>paintNotify())}
function leaveSettings(){setCards().forEach(c=>{c.open=false})}
function renderSettings(){
 const s=state.settings,set=(id,v)=>{$(id).textContent=v};
 set('sumRest',`Descanso mínimo: ${String(s.restHours).replace('.',',')}h`);
 const own=String(s.holidaysExtra||'').split('\n').filter(l=>l.trim()).length;
 set('sumHolidays',`${s.showHolidays===false?'Ocultos no calendário':'Aparecem no calendário'}${own?` · ${own} seu(s)`:''}`);
 const cfg=modulesCfg(),off=MODULES.filter(m=>!cfg[m.k]);
 set('sumModules',off.length?`${MODULES.length-off.length} de ${MODULES.length} ativas · ocultas: ${off.map(m=>m.label).join(', ')}`:`${MODULES.length} de ${MODULES.length} ativas`);
 paintNotify()}
(function(){
 $('setBack').onclick=()=>navigate(settingsFrom);
 document.querySelectorAll('[data-theme-opt]').forEach(b=>b.onclick=()=>{if(setTheme(b.dataset.themeOpt))renderProfile()}); /* setTheme (js/theme.js) já guarda ready, salva e sincroniza */
 const saved=(fill)=>{if(save()){fill();renderAll();toast('Configurações salvas.')}};
 $('setName').addEventListener('input',paintNameCount);
 $('saveProfile').onclick=()=>{if(!ready())return;const nm=cleanName($('setName').value);if(!nm){toast('Informe o nome de guerra.');return}
  if(warNameTooLong(nm)){paintNameCount();toast('Nome de guerra com no máximo 20 caracteres.');$('setName').focus();return}
  state.settings.userName=nm;saved(fillProfile)};
 $('saveRest').onclick=()=>{if(!ready())return;const v=$('setRest').value,rest=Number(v);if(v.trim()===''||!Number.isFinite(rest)||rest<0||rest>48){toast('Confira o descanso (0–48 horas).');return}state.settings.restHours=rest;saved(fillRest)};
 MODULES.forEach(m=>{const el=$('setMod_'+m.k);if(!el)return;el.onchange=()=>{if(!ready()){fillModules();return}
  state.settings.modules={...modulesCfg(),[m.k]:el.checked};
  if(save()){renderAll();toast(el.checked?`${m.label} ativada: voltou ao menu.`:`${m.label} ocultada do menu. Seus dados continuam guardados.`)}else fillModules()}});
 $('saveHolidays').onclick=()=>{if(!ready())return;state.settings.showHolidays=$('setHol').checked;state.settings.holidaysExtra=$('setHolX').value.slice(0,2000);saved(fillHolidays)};
})();
/* ---------- identificação do usuário e grupamento ---------- */
function cleanName(s){return [...String(s==null?'':s).replace(/\s+/g,' ').trim().replace(/^gcm\s+/i,'').trim()].slice(0,30).join('')} /* teto de saneamento (30, por code points): nome antigo >20 importa/carrega inteiro; o limite de 20 é só ao editar (NAME_MAX) */
function cleanTeam(a){const seen=new Set(),out=[];(Array.isArray(a)?a:[]).forEach(n=>{const c=cleanName(n),k=c.toLowerCase();if(c&&!seen.has(k)){seen.add(k);out.push(c)}});return out.slice(0,12)}
const parseTeam=str=>cleanTeam(String(str||'').split(/[,;]+/));
/* é o usuário? compara com o nome atual e com o dono do plantão (o nome pode ter sido trocado depois) */
const isMe=(n,owner)=>{const k=String(n).toLowerCase();return !!k&&(k===String(state.settings.userName||'').toLowerCase()||k===String(owner||'').toLowerCase())};
const gcmChip=(n,owner)=>isMe(n,owner)?`<span class="gcm me" title="Você">★ GCM ${esc(n)}</span>`:`<span class="gcm">GCM ${esc(n)}</span>`;
const gcmChips=(team,owner)=>{const t=cleanTeam(team).sort((a,b)=>isMe(b,owner)-isMe(a,owner));return t.length?`<div class="gcm-list" aria-label="Grupamento">${t.map(n=>gcmChip(n,owner)).join(' ')}</div>`:''};
function monthName(ym){const [y,m]=ym.split('-').map(Number);return new Date(y,m-1,1,12).toLocaleDateString('pt-BR',{month:'long'})}
function greeting(){const h=new Date().getHours();return h>=5&&h<12?'Bom dia':h>=12&&h<18?'Boa tarde':'Boa noite'}
const EYE_ON='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
 EYE_OFF='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 3l18 18"/><path d="M10.6 5.1A10.7 10.7 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4.1M6.6 6.6A17 17 0 0 0 2 12s3.6 7 10 7a10 10 0 0 0 4.2-.9"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>';
function renderHeader(){
 const t=$('greetTitle'),m=$('greetMsg'),strip=$('heroStrip'),sub=$('heroSub');if(!t)return;
 const nm=state.settings.userName,hide=!!state.settings.hideValues;
 const eb=$('eyeBtn');if(eb){eb.innerHTML=hide?EYE_OFF:EYE_ON;eb.setAttribute('aria-pressed',String(hide));const l=hide?'Mostrar valores':'Esconder valores';eb.setAttribute('aria-label',l);eb.title=l}
 const disp=greetDisplayName(nm,currentTheme());t.textContent=`${greeting()}${disp?', '+disp:''}.`;
 if(sub)sub.textContent=cap(new Date().toLocaleDateString('pt-BR',{weekday:'long',day:'numeric',month:'long',year:'numeric'})); /* v10.2: cidade já está no topo; subtítulo é só a data por extenso */
 if(typeof paintProfileAvatar==='function')paintProfileAvatar();
 if(!strip)return;
 /* faixa do topo (v9.1): só Previsão do mês + link p/ Vencimentos.
    Dia de pagamento varia (decisão do Pablo): nada de data/dias restantes. */
 const faixa=prev=>`<span class="hero-prev"><small>Previsão do mês</small><b class="hero-money">${prev}</b></span><span class="hero-link">Vencimentos <span aria-hidden="true">›</span></span>`;
 if(!moduleOn('pay')){strip.classList.add('hidden');if(m)m.textContent='Sua agenda de plantões, RAS e folgas em um só lugar.';return}
 strip.classList.remove('hidden');
 try{
  const now=nowYM(),st=statement(state.shifts,curPay(),now,now);
  const prev=st.beforeStart?'—':hide?'R$ •••••':fmtBRL(st.net);
  strip.innerHTML=faixa(prev);
  let html='';
  if(st.beforeStart)html=`Seus vencimentos começam em ${esc(monthName(st.start?ymOf(st.start):now))}. Toque na faixa para abrir Vencimentos.`;
  else{const d=st.rasNext.done.cents;
   if(d>0)html=st.rasSplit?`<span class="greet-ras">${IC('car')}RAS de ${monthName(now)}: ${hide?'R$ •••••':fmtBRL(d)} feitos. Até ${fmtDate(st.rasSplit.cut).slice(0,5)} pagos em ${monthName(st.rasNextMonth)}; o restante, em ${monthName(addMonths(st.rasNextMonth,1))}.</span>`:`<span class="greet-ras">${IC('car')}RAS de ${monthName(now)}: ${hide?'R$ •••••':fmtBRL(d)} feitos, pagos em ${monthName(st.rasNextMonth)}.</span>`}
  if(m)m.innerHTML=html;
 }catch(e){strip.innerHTML=faixa('—');if(m)m.textContent=''}}
let nameOpen=false,nameSkipped=false,nameWait=false;
function askName(){
 if(nameOpen||nameSkipped||state.settings.userName)return;
 if(state.shifts.length||(state.fines||[]).length||(state.book||[]).length||(state.tro||[]).length)return;/* só usuário realmente novo: quem já tem dados não é interrompido */
 const root=$('modalRoot');
 if(root&&root.innerHTML.trim()){/* não abre sobre outro modal: espera ele fechar e tenta de novo */
  if(!nameWait){nameWait=true;setTimeout(()=>{nameWait=false;askName()},800)}
  return}
 nameOpen=true;
 const checks=MODULES.map(m=>`<label class="set-check"><input id="obMod_${m.k}" type="checkbox" checked><span><b>${m.label}</b><br><small class="mod-desc">${m.desc}</small></span></label>`).join('');
 const close=openModal(`<div class="modal-head"><h2>👋 Bem-vindo(a) ao Plantões GCM!</h2></div><form id="nameForm" novalidate><div class="form-group"><label for="nameIn">Qual é o seu nome de guerra?</label><input id="nameIn" type="text" maxlength="20" autocomplete="off" placeholder="Ex.: Silva"><span class="name-meta"><span class="hint" id="nameHint">Aparece na saudação do topo do app. Máximo de 20 caracteres. Você pode mudar depois em Perfil.</span><span class="hint name-count" id="nameCount" aria-live="polite">0/20</span></span></div><div class="form-group"><label>Quais funções você quer usar?</label><span class="hint">Agenda, Plantões, Backup e Configurações ficam sempre. Desmarque o que não for usar: some do menu, sem apagar nada, e dá para reativar depois em Configurações → Funções do aplicativo.</span>${checks}</div><div class="form-actions"><button class="btn" type="button" id="nameSkip">Agora não</button><button class="btn primary" type="submit">Começar</button></div></form>`,true);
 $('nameSkip').onclick=()=>{nameOpen=false;nameSkipped=true;close();toast('Sem problema: tudo fica ativo. Personalize quando quiser em Perfil e Configurações.')};
 $('nameIn').addEventListener('input',()=>{const n=nameLen($('nameIn').value),c=$('nameCount');if(c){c.textContent=`${n}/${NAME_MAX}`;c.className='hint name-count'+(n>NAME_MAX?' err':'')}});
 $('nameForm').addEventListener('submit',e=>{e.preventDefault();const n=cleanName($('nameIn').value);
  if(!n){$('nameHint').textContent='Informe o seu nome de guerra para continuar.';$('nameHint').className='hint err';$('nameIn').focus();return}
  if(warNameTooLong(n)){$('nameHint').textContent='Nome de guerra com no máximo 20 caracteres.';$('nameHint').className='hint err';$('nameIn').focus();return}
  const mods={};MODULES.forEach(m=>{mods[m.k]=$('obMod_'+m.k).checked});
  const prevName=state.settings.userName,prevMods=state.settings.modules;
  state.settings.userName=n;state.settings.modules=mods;
  if(!save()){state.settings.userName=prevName;state.settings.modules=prevMods;/* não gravou: desfaz e mantém a tela aberta p/ tentar de novo */
   $('nameHint').textContent='Não foi possível guardar agora. Confira o armazenamento e toque em Começar de novo.';$('nameHint').className='hint err';return}
  nameOpen=false;close();renderAll();toast(`Bem-vindo, GCM ${n}!`)});
 $('nameIn').focus()}
