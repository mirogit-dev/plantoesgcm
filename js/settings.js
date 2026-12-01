'use strict';
/* ---------- configurações e backup ---------- */
function openSettings(){const s=state.settings;
 const close=openModal(`<div class="modal-head"><h2>Configurações</h2><button class="icon-btn" id="settingsClose" aria-label="Fechar">×</button></div><div class="form-layout">
 <div class="form-group full"><label for="setName">Nome de guerra</label><input id="setName" type="text" maxlength="30" autocomplete="off"><span class="hint">Aparece na saudação do topo do app. Trocar o nome não altera os plantões já cadastrados.</span></div>
 <div class="form-group"><label for="setTheme">Tema</label><select id="setTheme"><option value="dark">Escuro</option><option value="light">Claro</option></select></div>
 <div class="form-group"><span class="lbl">Meta de RAS (mensal)</span><button class="btn small" type="button" id="goalOpen" style="align-self:flex-start">🎯 Definir meta do mês</button></div>
 <div class="form-group"><label for="setRest">Descanso mínimo (horas)</label><input id="setRest" type="number" min="0" max="48" step=".5"></div>
 <div class="form-group full"><label style="display:flex;gap:9px;align-items:center;font-weight:500"><input id="setSpecial" type="checkbox" style="width:auto"> Contar RAS Especial na meta de RAS</label></div>
 <div class="form-group full" style="margin-top:6px"><span class="lbl">🎉 Feriados na agenda</span></div>
 <div class="form-group full"><label style="display:flex;gap:9px;align-items:center;font-weight:500"><input id="setHol" type="checkbox" style="width:auto"> Mostrar feriados no calendário</label></div>
 <div class="form-group full"><label for="setHolX">Meus feriados (opcional)</label><textarea id="setHolX" rows="3" placeholder="28/03 Aniversário de Campos&#10;10/05/2027 Folga especial" spellcheck="false"></textarea><span class="hint">Um por linha: dia/mês e o nome (com o ano no fim da data, vale só naquele ano). Já estão incluídos os feriados nacionais, São Jorge (RJ), Santo Amaro e Santíssimo Salvador (Campos) e os pontos facultativos. Confira as datas municipais no decreto da prefeitura.</span></div>
 <div class="form-group full" style="margin-top:6px"><span class="lbl">${IC('alarm')}Alarme do plantão</span></div>
 <div class="form-group"><label for="setLead">Avisar com antecedência de</label><select id="setLead">${LEADS.map(([v,l])=>`<option value="${v}">${l}</option>`).join('')}</select></div>
 <div class="form-group"><label style="display:flex;gap:9px;align-items:center;font-weight:500"><input id="setAlarm" type="checkbox" style="width:auto"> Som e notificação (app aberto)</label></div>
 <div class="form-group full"><button class="btn small" type="button" id="alarmTest" style="align-self:flex-start">${IC('bell')}Testar alarme</button><div class="hint">O aviso funciona com o app aberto ou em segundo plano. Com o celular bloqueado ou o app fechado, o navegador não permite tocar alarmes: use o botão “Calendário” nos plantões previstos, e o calendário do celular toca o alarme com a mesma antecedência.</div></div>
 <div class="form-group full" style="margin-top:6px"><span class="lbl">💾 Lembrete de backup</span></div>
 <div class="form-group full"><label for="setBkEvery">Avisar na tela inicial quando houver alterações sem backup há</label><select id="setBkEvery"><option value="7">7 dias</option><option value="14">14 dias</option><option value="30">30 dias</option><option value="0">Nunca (desligado)</option></select><span class="hint">O aviso só aparece se algo mudou desde o último backup.</span></div>
 </div><div class="form-actions"><button class="btn primary" id="saveSettings">Salvar</button><button class="btn" id="settingsCancel">Fechar</button></div>
 <hr style="border:0;border-top:1px solid var(--line);margin:20px 0"><h3 style="margin:0 0 10px">Backup e dados</h3>
 <div class="form-actions" style="margin-top:0"><button class="btn primary" id="exportBackup">⬇ Fazer backup</button><button class="btn" id="importBackup">⬆ Importar backup</button><button class="btn" id="verifyBackup">🔍 Validar backup</button><input id="backupFile" type="file" accept=".json,application/json" class="hidden"><input id="verifyFile" type="file" accept=".json,application/json" class="hidden"></div>
 <div class="notice">Os dados ficam só neste aparelho e não são enviados a nenhum servidor. “Fazer backup” abre o menu de compartilhar do celular: envie o arquivo para o Drive, e-mail ou WhatsApp. “Validar backup” confere um arquivo sem alterar nada. O arquivo também serve para levar a agenda a outro aparelho.</div>
 <h3 style="margin:18px 0 10px">Segurança dos dados</h3>
 <div id="stInfo" class="st-info"><div class="hint">Verificando…</div></div>
 <div class="form-actions"><button class="btn" id="openCopies">🗂 Cópias internas</button><button class="btn" id="askPersist">🛡 Pedir proteção</button></div>
 <div class="form-actions"><button class="btn danger" id="clearData">Limpar todos os dados</button></div>`);
 $('setHol').checked=s.showHolidays!==false;$('setHolX').value=s.holidaysExtra||'';$('setTheme').value=s.theme;$('setName').value=s.userName||'';$('setLead').value=String(s.alarmLead||90);$('setAlarm').checked=!!s.alarmOn;$('setRest').value=s.restHours;$('setSpecial').checked=s.includeSpecial;$('setBkEvery').value=String(s.backupEvery==null?14:s.backupEvery);
 $('setTheme').onchange=()=>{state.settings.theme=$('setTheme').value;applyTheme();save()};
 $('settingsClose').onclick=close;$('goalOpen').onclick=()=>openGoalFromSettings(close);$('settingsCancel').onclick=close;
 $('saveSettings').onclick=()=>{const nm=cleanName($('setName').value);if(!nm){toast('Informe o nome de guerra.');return}const rest=Number($('setRest').value);if(!Number.isFinite(rest)||rest<0||rest>48){toast('Confira o descanso (0–48 horas).');return}
  state.settings={...state.settings,userName:nm,alarmLead:Number($('setLead').value)||90,alarmOn:$('setAlarm').checked,showHolidays:$('setHol').checked,holidaysExtra:$('setHolX').value.slice(0,2000),theme:$('setTheme').value,restHours:rest,includeSpecial:$('setSpecial').checked,backupEvery:Number($('setBkEvery').value),backupSnoozeUntil:0};save();applyTheme();if(state.settings.alarmOn){unlockAudio();askNotif().then(r=>{if(r==='denied'||r==='unsupported')toast(r==='denied'?'Notificações bloqueadas no navegador: o aviso será sonoro e na tela.':'Este navegador não mostra notificações: o aviso será sonoro e na tela.')})}renderAll();close();if(!state.settings.alarmOn)toast('Configurações salvas.');tickAlarms()};
 $('alarmTest').onclick=testAlarm;$('exportBackup').onclick=exportBackup;$('importBackup').onclick=()=>$('backupFile').click();$('backupFile').onchange=e=>importBackup(e,close);$('verifyBackup').onclick=()=>$('verifyFile').click();$('verifyFile').onchange=verifyBackup;$('openCopies').onclick=()=>{close();openCopies()};$('askPersist').onclick=pedirProtecao;fillStorageInfo();
 $('clearData').onclick=async()=>{if(!confirm('ATENÇÃO: isso apagará todos os plantões, configurações e também as cópias internas deste aparelho. Exporte um backup antes, se quiser preservá-los. Continuar?'))return;if(!confirm('Confirmação final: apagar permanentemente os dados?'))return;try{localStorage.removeItem(STORE)}catch(e){}await wipeAllData();state={shifts:[],settings:{...DEFAULTS},fines:[]};unlockSave();save();applyTheme();renderAll();close();toast('Dados locais limpos.')}}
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
 try{
  const now=nowYM(),st=statement(state.shifts,curPay(),now,now),go='<button type="button" class="greet-link" data-go="pay">Vencimentos</button>';
  html=st.beforeStart?`Seus vencimentos começam em ${esc(monthName(addMonths(st.start?ymOf(st.start):now,0)))}. Saiba mais em ${go}.`
   :`Você tem cerca de ${mv()||`<span class="money">${fmtBRL(st.net)}</span>`} para receber esse mês. Saiba mais em ${go}.`;
  const d=st.rasNext.done.cents;
  if(d>0)html+=`<span class="greet-ras">${IC('car')}RAS de ${monthName(now)}: ${hide?'R$ •••••':fmtBRL(d)} feitos, pagos em ${monthName(st.rasNextMonth)}.</span>`
 }catch(e){html='Bem-vindo ao seu app de plantões.'}
 m.innerHTML=html}
let nameOpen=false;
function askName(){
 if(nameOpen||state.settings.userName)return;nameOpen=true;
 const close=openModal(`<div class="modal-head"><h2>👋 Bem-vindo(a)!</h2></div><form id="nameForm" novalidate><div class="form-group"><label for="nameIn">Qual é o seu nome de guerra?</label><input id="nameIn" type="text" maxlength="30" autocomplete="off" placeholder="Ex.: Silva"><span class="hint" id="nameHint">Aparece na saudação do topo do app. Você pode mudar depois em Configurações.</span></div><div class="form-actions"><button class="btn primary" type="submit">Começar</button></div></form>`,true);
 $('nameForm').addEventListener('submit',e=>{e.preventDefault();const n=cleanName($('nameIn').value);
  if(!n){$('nameHint').textContent='Informe o seu nome de guerra para continuar.';$('nameHint').className='hint err';$('nameIn').focus();return}
  state.settings.userName=n;save();nameOpen=false;close();renderAll();toast(`Bem-vindo, GCM ${n}!`)});
 $('nameIn').focus()}

