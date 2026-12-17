'use strict';
/* ---------- configurações: página própria, um card por assunto (v6.8) ----------
   O HTML é fixo no index.html (cada campo existe uma única vez). Os campos são preenchidos ao entrar
   na página; renderSettings só atualiza os resumos, para não apagar o que está sendo digitado. */
let settingsFrom='home';
/* antes de os dados carregarem, salvar poderia sobrescrevê-los com os padrões */
const ready=()=>{if(!stateLoaded)toast('Aguarde o app carregar.');return stateLoaded};
const setCards=()=>[...document.querySelectorAll('#page-settings details')];
const fillProfile=()=>{$('setName').value=state.settings.userName||''};
const fillRest=()=>{$('setRest').value=state.settings.restHours};
const fillGoal=()=>{$('setSpecial').checked=!!state.settings.includeSpecial};
const fillModules=()=>{const cfg=modulesCfg();MODULES.forEach(m=>{const el=$('setMod_'+m.k);if(el)el.checked=cfg[m.k]})};
const fillHolidays=()=>{$('setHol').checked=state.settings.showHolidays!==false;$('setHolX').value=state.settings.holidaysExtra||''};
function mountGoalCard(){
 const box=$('setGoalForm'),ym=nowYM(),card=$('cardGoal');
 box.innerHTML=goalFormHtml(ym);
 bindGoalForm(ym,{
  done:()=>{card.open=false;toast('Meta de RAS salva.')},
  cancel:()=>{fillGoal();card.open=false}})}
function enterSettings(){
 fillProfile();fillRest();fillGoal();fillHolidays();fillModules();fillNotify();
 if(notifyCfg().on)pushSync().then(()=>paintNotify())}
function leaveSettings(){setCards().forEach(c=>{c.open=false});$('setGoalForm').innerHTML=''}
function renderSettings(){
 const s=state.settings,set=(id,v)=>{$(id).textContent=v};
 set('sumProfile',s.userName?`Nome de guerra: ${s.userName}`:'Nome de guerra não informado');
 const tid=currentTheme();document.querySelectorAll('[data-theme-opt]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.themeOpt===tid)));set('sumTheme',`Tema: ${themeInfo(tid).label}`);
 const ym=nowYM(),g=goalFor(ym),goal=g.mode==='money'?(g.cents?mvGoal(g.cents):''):(g.qty?`${g.qty} RAS`:'');
 set('sumGoal',`${goal?`Meta de ${ymLabel(ym).split(' ')[0].toLowerCase()}: ${goal}`:'Sem meta neste mês'} · RAS Especial ${s.includeSpecial?'conta':'não conta'}`);
 set('sumRest',`Descanso mínimo: ${String(s.restHours).replace('.',',')}h`);
 const own=String(s.holidaysExtra||'').split('\n').filter(l=>l.trim()).length;
 set('sumHolidays',`${s.showHolidays===false?'Ocultos no calendário':'Aparecem no calendário'}${own?` · ${own} seu(s)`:''}`);
 const cfg=modulesCfg(),off=MODULES.filter(m=>!cfg[m.k]);
 $('cardGoal').classList.toggle('hidden',!cfg.rasr);
 set('sumModules',off.length?`${MODULES.length-off.length} de ${MODULES.length} ativas · ocultas: ${off.map(m=>m.label).join(', ')}`:`${MODULES.length} de ${MODULES.length} ativas`);
 paintNotify()}
(function(){
 $('setBack').onclick=()=>navigate(settingsFrom);
 $('cardGoal').addEventListener('toggle',()=>{if($('cardGoal').open){if(!$('gSave'))mountGoalCard()}else{$('setGoalForm').innerHTML='';fillGoal()}});
 document.querySelectorAll('[data-theme-opt]').forEach(b=>b.onclick=()=>{if(setTheme(b.dataset.themeOpt))renderSettings()}); /* setTheme (js/theme.js) já guarda ready, salva e sincroniza */
 $('setSpecial').onchange=()=>{if(!ready())return;state.settings.includeSpecial=$('setSpecial').checked;if(save()){renderAll();toast('Configurações salvas.')}};
 const saved=(fill)=>{if(save()){fill();renderAll();toast('Configurações salvas.')}};
 $('saveProfile').onclick=()=>{if(!ready())return;const nm=cleanName($('setName').value);if(!nm){toast('Informe o nome de guerra.');return}state.settings.userName=nm;saved(fillProfile)};
 $('saveRest').onclick=()=>{if(!ready())return;const v=$('setRest').value,rest=Number(v);if(v.trim()===''||!Number.isFinite(rest)||rest<0||rest>48){toast('Confira o descanso (0–48 horas).');return}state.settings.restHours=rest;saved(fillRest)};
 MODULES.forEach(m=>{const el=$('setMod_'+m.k);if(!el)return;el.onchange=()=>{if(!ready()){fillModules();return}
  state.settings.modules={...modulesCfg(),[m.k]:el.checked};
  if(save()){renderAll();toast(el.checked?`${m.label} ativada: voltou ao menu.`:`${m.label} ocultada do menu. Seus dados continuam guardados.`)}else fillModules()}});
 $('saveHolidays').onclick=()=>{if(!ready())return;state.settings.showHolidays=$('setHol').checked;state.settings.holidaysExtra=$('setHolX').value.slice(0,2000);saved(fillHolidays)};
})();
/* ---------- identificação do usuário e grupamento ---------- */
function cleanName(s){return String(s==null?'':s).replace(/\s+/g,' ').trim().replace(/^gcm\s+/i,'').trim().slice(0,30)}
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
 const t=$('greetTitle'),m=$('greetMsg');if(!t||!m)return;
 const nm=state.settings.userName,hide=!!state.settings.hideValues,mv=c=>hide?'<span class="money">R$ •••••</span>':null;
 const eb=$('eyeBtn');if(eb){eb.innerHTML=hide?EYE_OFF:EYE_ON;eb.setAttribute('aria-pressed',String(hide));const l=hide?'Mostrar valores':'Esconder valores';eb.setAttribute('aria-label',l);eb.title=l}
 t.textContent=`${greeting()}, GCM${nm?' '+nm:''}.`;
 let html;
 if(!moduleOn('pay')){m.innerHTML='Sua agenda de plantões, RAS e folgas em um só lugar.';return}
 try{
  const now=nowYM(),st=statement(state.shifts,curPay(),now,now),go='<button type="button" class="greet-link" data-go="pay">Vencimentos</button>';
  html=st.beforeStart?`Seus vencimentos começam em ${esc(monthName(addMonths(st.start?ymOf(st.start):now,0)))}. Saiba mais em ${go}.`
   :`Você tem cerca de ${mv()||`<span class="money">${fmtBRL(st.net)}</span>`} para receber esse mês. Saiba mais em ${go}.`;
  const d=st.rasNext.done.cents;
  if(d>0)html+=st.rasSplit?`<span class="greet-ras">${IC('car')}RAS de ${monthName(now)}: ${hide?'R$ •••••':fmtBRL(d)} feitos. Até ${fmtDate(st.rasSplit.cut).slice(0,5)} pagos em ${monthName(st.rasNextMonth)}; o restante, em ${monthName(addMonths(st.rasNextMonth,1))}.</span>`:`<span class="greet-ras">${IC('car')}RAS de ${monthName(now)}: ${hide?'R$ •••••':fmtBRL(d)} feitos, pagos em ${monthName(st.rasNextMonth)}.</span>`
 }catch(e){html='Bem-vindo ao seu app de plantões.'}
 m.innerHTML=html}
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
 const close=openModal(`<div class="modal-head"><h2>👋 Bem-vindo(a) ao Plantões GCM!</h2></div><form id="nameForm" novalidate><div class="form-group"><label for="nameIn">Qual é o seu nome de guerra?</label><input id="nameIn" type="text" maxlength="30" autocomplete="off" placeholder="Ex.: Silva"><span class="hint" id="nameHint">Aparece na saudação do topo do app. Você pode mudar depois em Configurações.</span></div><div class="form-group"><label>Quais funções você quer usar?</label><span class="hint">Agenda, Plantões, Backup e Configurações ficam sempre. Desmarque o que não for usar: some do menu, sem apagar nada, e dá para reativar depois em Configurações → Funções do aplicativo.</span>${checks}</div><div class="form-actions"><button class="btn" type="button" id="nameSkip">Agora não</button><button class="btn primary" type="submit">Começar</button></div></form>`,true);
 $('nameSkip').onclick=()=>{nameOpen=false;nameSkipped=true;close();toast('Sem problema: tudo fica ativo. Personalize quando quiser em Configurações.')};
 $('nameForm').addEventListener('submit',e=>{e.preventDefault();const n=cleanName($('nameIn').value);
  if(!n){$('nameHint').textContent='Informe o seu nome de guerra para continuar.';$('nameHint').className='hint err';$('nameIn').focus();return}
  const mods={};MODULES.forEach(m=>{mods[m.k]=$('obMod_'+m.k).checked});
  const prevName=state.settings.userName,prevMods=state.settings.modules;
  state.settings.userName=n;state.settings.modules=mods;
  if(!save()){state.settings.userName=prevName;state.settings.modules=prevMods;/* não gravou: desfaz e mantém a tela aberta p/ tentar de novo */
   $('nameHint').textContent='Não foi possível guardar agora. Confira o armazenamento e toque em Começar de novo.';$('nameHint').className='hint err';return}
  nameOpen=false;close();renderAll();toast(`Bem-vindo, GCM ${n}!`)});
 $('nameIn').focus()}
