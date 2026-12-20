'use strict';
/* ---------- backup v3.5: exportar/compartilhar, validar, importar, lembrete e cópias internas ---------- */
const BACKUP_FORMAT=4;
const plural=(n,s,p)=>n===1?s:p;
const fmtBytes=b=>b==null?'—':b<1048576?Math.max(1,Math.round(b/1024))+' KB':(b/1048576).toFixed(1).replace('.',',')+' MB';

/* ---------- exportar (menu de compartilhar do celular; download como alternativa) ---------- */
function buildBackup(now){
 /* exporta sempre unificado (v8.5): mesmo se algum registro antigo escapar da
    migração da carga, o arquivo sai RAS + compulsorio, nunca 'especial' */
 const shifts=JSON.parse(JSON.stringify(state.shifts)).map(migrateShiftType),settings=JSON.parse(JSON.stringify(state.settings)),fines=JSON.parse(JSON.stringify(state.fines||[])),book=JSON.parse(JSON.stringify(state.book||[])),tro=JSON.parse(JSON.stringify(state.tro||[]));
 settings.theme=settings.themeUser?themeId(settings.theme):'branco';/* exporta sempre o id novo */
 settings.avatar=typeof avatarId==='function'?avatarId(settings.avatar):'';/* v9.3 código do avatar; desconhecido vira padrão */
 settings.lastBackup=now;settings.lastBackupHash=dataHash();settings.lastBackupCount=shifts.length;settings.backupSnoozeUntil=0;
 return{app:'Plantões GCM — Campos dos Goytacazes',formatVersion:(settings.postos||tro.length||book.some(e=>(e.topics||[]).some(t=>/^(armamentos|saida|entrada)$/.test(t.k))))?4:((fines.length||book.length)?3:2),schemaVersion:SCHEMA_VERSION,appVersion:APP_VERSION,exportedAt:new Date(now).toISOString(),shiftCount:shifts.length,fineCount:fines.length,bookCount:book.length,troCount:tro.length,checksum:sumOf(shifts,settings,fines,book,tro),shifts,settings,...(fines.length?{fines}:{}),...(book.length?{book}:{}),...(tro.length?{tro}:{})}}
/* retorna false só quando o salvamento nativo confirma a falha; no navegador o download não tem como ser confirmado nem cancelado pelo app */
function downloadText(json,name){const blob=new Blob([json],{type:'application/json'});if(NATIVE)return nativeSave(blob,name);const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);return true}
async function exportBackup(){
 if(!confirm('Antes de exportar: o arquivo de backup não tem senha e pode ser lido por qualquer pessoa que o tiver — ele contém seus plantões, pré-autuações, livro, anotações do Pré TRO (inclusive dados de envolvidos) e configurações.\n\nGuarde-o em local seguro (seu Drive ou e-mail pessoal) e não o compartilhe com desconhecidos.\n\nContinuar com a exportação?')){toast('Backup cancelado.');return}
 const now=Date.now(),data=buildBackup(now),json=JSON.stringify(data,null,2),name=`plantoes-gcm-${isoDate(new Date(now))}.json`;
 let done=false,shared=false;
 try{
  /* O Chrome do Android só deixa compartilhar arquivos de tipos conhecidos (não aceita .json), por isso o plano B é um .txt com o mesmo conteúdo. */
  const cand=[new File([json],name,{type:'application/json'}),new File([json],name.replace(/\.json$/,'.txt'),{type:'text/plain'})];
  const file=navigator.canShare?cand.find(f=>{try{return navigator.canShare({files:[f]})}catch(e){return false}}):null;
  if(file){await navigator.share({files:[file],title:'Backup Plantões GCM'});done=true;shared=true}
 }catch(e){if(e&&e.name==='AbortError'){toast('Backup cancelado.');return}}
 if(!done){if(await downloadText(json,name)===false)return;done=true}/* o salvamento nativo falhou: não marca como feito (o aviso já foi dado) */
 state.settings.lastBackup=now;state.settings.lastBackupHash=data.settings.lastBackupHash;state.settings.lastBackupCount=data.settings.lastBackupCount;state.settings.backupSnoozeUntil=0;save();
 renderFooter();renderBackupBanner();
 toast(shared?'Backup enviado. Confirme que o arquivo foi salvo no destino escolhido (Drive, e-mail…).':'Backup baixado (este navegador não abre o menu de compartilhar). Guarde o arquivo em um local seguro, como o Drive.')}

/* ---------- validar / importar ---------- */
function validateBackup(x){
 if(!x||typeof x!=='object'||!Array.isArray(x.shifts)||!x.settings||typeof x.settings!=='object')throw Error('Estrutura de backup inválida.');
 const fv=Number(x.formatVersion)||0;
 if(fv<1)throw Error('Este arquivo não parece ser um backup do Plantões GCM.');
 if(fv>BACKUP_FORMAT)throw Error('Este backup foi criado por uma versão mais nova do app. Atualize o app e tente novamente.');
 let integ='sem verificação (backup antigo)';
 if(x.checksum){if(x.checksum!==sumOf(x.shifts,x.settings,x.fines,x.book,x.tro))throw Error('O arquivo está danificado ou foi alterado: a verificação de integridade falhou.');integ='íntegro'}
 /* 'especial' de backup antigo é ACEITO e convertido p/ RAS + compulsorio
    (v8.5) — nenhuma rejeição nova. Registro com tipo/status/data/horário
    impossível (ex.: 2026-02-31, 25:90 — v14.2) é DESCARTADO sozinho e
    contado em meta.dropped p/ avisar nos diálogos: nunca rejeita o backup
    inteiro por um registro, e nunca normaliza p/ outro dia/hora. */
 let dropped=0;
 const shifts=x.shifts.flatMap(s=>{
  if(!s||typeof s!=='object'||(!TYPES[s.type]&&s.type!=='especial')||!STATUSES.includes(s.status)||!isValidISODate(s.date)||!isValidTime(s.start)||!isValidTime(s.end)){dropped++;return[]}
  const z=shiftInterval(s);if(!(z.minutes>0)||z.minutes>1440){dropped++;return[]}
  return[{...s,id:typeof s.id==='string'&&s.id?s.id:uid(),location:String(s.location||''),description:String(s.description||''),...(()=>{const r=packRich(s.notesRich||textToRich(s.notes));return r.text?{notes:r.text,notesRich:r.html}:{notes:'',notesRich:''}})(),team:cleanTeam(s.team),type:s.type==='especial'?'ras':s.type,compulsorio:s.type==='especial'||(s.type==='ras'&&!!s.compulsorio),transito:!!s.transito&&(s.type==='ras'||s.type==='especial'),owner:(typeof s.owner==='string'&&cleanName(s.owner))||undefined,swap:s.type==='normal'&&!!s.swap,swapDirection:s.type==='normal'&&s.swap&&['assumed','ceded'].includes(s.swapDirection)?s.swapDirection:'',swapWith:s.type==='normal'&&s.swap?cleanName(s.swapWith||''):'',swapReturnDate:s.type==='normal'&&s.swap&&isValidISODate(s.swapReturnDate)?s.swapReturnDate:'',swapReturned:s.type==='normal'&&s.swap&&!!s.swapReturned,
   modalidade:s.type==='treino'?cleanModalidade(s.modalidade):undefined,
   medKind:s.type==='medico'?cleanMedKind(s.medKind):undefined,
   especialidade:s.type==='medico'?String(s.especialidade||'').slice(0,60):undefined,
   remind:s.type==='medico'?cleanRemind(s.remind):undefined}]});
 const st={...DEFAULTS,...x.settings};
 if(!Number.isInteger(Number(st.weeklyGoal))||Number(st.weeklyGoal)<0||Number(st.weeklyGoal)>14||!Number.isFinite(Number(st.restHours))||Number(st.restHours)<0||Number(st.restHours)>48/* tema: qualquer valor é aceito aqui e normalizado por themeId() abaixo (ids novos incl. romu, antigos light/dark, desconhecido->branco); nunca rejeitar backup por causa do tema */)throw Error('Configurações do backup inválidas.');
 const fines=sanitizeFines(x.fines),book=sanitizeBook(x.book),tro=sanitizeTro(x.tro);
 return{shifts,fines,book,tro,settings:{...st,theme:st.themeUser?themeId(st.theme):'branco',themeUser:!!st.themeUser,weeklyGoal:Number(st.weeklyGoal),restHours:Number(st.restHours),defaultDuration:Number(st.defaultDuration)||480,includeSpecial:!!st.includeSpecial,lastBackup:Number(st.lastBackup)||0,userName:cleanName(st.userName),avatar:typeof avatarId==='function'?avatarId(st.avatar):'',hideValues:!!st.hideValues,backupEvery:[0,7,14,30].includes(Number(st.backupEvery))?Number(st.backupEvery):14,backupSnoozeUntil:0,lastBackupHash:String(st.lastBackupHash||'').slice(0,40),lastBackupCount:Math.max(0,Number(st.lastBackupCount)||0),...(st.pay?{pay:sanitizePay(st.pay)}:{}),...(st.rasGoal?{rasGoal:sanitizeGoal(st.rasGoal)}:{}),...(sanitizeModules(st.modules)?{modules:sanitizeModules(st.modules)}:{})},meta:{integrity:integ,checksum:!!x.checksum,exportedAt:x.exportedAt||'',appVersion:x.appVersion||'',formatVersion:fv,dropped}}}
/* linhas informativas p/ os diálogos de verificar/importar: só informam, nunca rejeitam (backup sem checksum continua aceito) */
const fmtExportedAt=v=>{const d=v?new Date(v):null;return d&&Number.isFinite(d.getTime())?d.toLocaleString('pt-BR'):''};
function backupMetaLines(v){const m=v.meta,when=fmtExportedAt(m.exportedAt);
 return `• Criado em: ${when?when+(m.appVersion?` (app ${m.appVersion})`:''):'data desconhecida'}\n• Integridade: ${m.checksum?'íntegro ✓ (a verificação de checksum confere)':'⚠ sem checksum (backup antigo): não dá para verificar se o arquivo foi alterado — confira a data e as contagens'}${m.dropped?`\n• ⚠ ${m.dropped} registro(s) com data/horário impossível foram descartados (os demais importam normalmente)`:''}`}
async function readBackupFile(e){const file=e.target.files&&e.target.files[0];e.target.value='';if(!file)return null;let raw;try{raw=JSON.parse(await file.text())}catch(err){throw Error('O arquivo não é um JSON válido.')}return validateBackup(raw)}
/* confere o arquivo sem aplicar nada */
async function verifyBackup(e){
 try{const v=await readBackupFile(e);if(!v)return;
  const ds=v.shifts.map(s=>s.date).sort(),per=ds.length?`${fmtDate(ds[0])} a ${fmtDate(ds[ds.length-1])}`:'sem plantões';
  alert(`Backup válido ✓\n\n• ${v.shifts.length} plantão(ões) (${per})\n• ${v.fines.length} pré-autuação(ões)\n• ${v.book.length} registro(s) do livro\n• ${v.tro.length} anotação(ões) do Pré TRO\n${backupMetaLines(v)}\n\nNada foi alterado. Este aparelho tem ${state.shifts.length} plantão(ões) agora.`)}
 catch(err){alert(`Este backup NÃO é válido: ${err.message}\n\nNada foi alterado.`)}}
async function undoLastChange(){
 try{await restoreCopy(DB_PREV);renderAll();toast('Alteração desfeita: versão anterior restaurada.')}
 catch(err){toast('Não foi possível desfazer: '+err.message)}}
async function importBackup(e,close){
 try{const v=await readBackupFile(e);if(!v)return;const incoming={shifts:v.shifts,settings:v.settings,fines:v.fines,book:v.book,tro:v.tro},L=state.settings;
  if(confirm(`O arquivo contém ${incoming.shifts.length} plantão(ões), ${incoming.fines.length} pré-autuação(ões), ${incoming.book.length} registro(s) do livro e ${incoming.tro.length} anotação(ões) do Pré TRO.\nEste aparelho tem ${state.shifts.length} plantão(ões), ${(state.fines||[]).length} pré-autuação(ões), ${(state.book||[]).length} registro(s) do livro e ${(state.tro||[]).length} anotação(ões) do Pré TRO.\n\n${backupMetaLines(v)}\n\nOK = mesclar (mantém os atuais e adiciona os novos).\nCancelar = ver a opção de substituir.`)){
   const ids=new Set(state.shifts.map(s=>s.id)),merged=[...state.shifts];let added=0;
   for(const s of incoming.shifts){if(!ids.has(s.id)){merged.push(s);ids.add(s.id);added++}else{const ex=merged.find(x=>x.id===s.id);if(JSON.stringify(ex)!==JSON.stringify(s)&&!merged.some(x=>x.date===s.date&&x.start===s.start&&x.end===s.end&&x.type===s.type&&x.location===s.location&&x.description===s.description)){merged.push({...s,id:uid()});added++}}}
   {const fid=new Set((state.fines||[]).map(f=>f.id));state.fines=[...(state.fines||[]),...incoming.fines.filter(f=>!fid.has(f.id))]}
   state.book=mergeBook(state.book,incoming.book);
   state.tro=mergeTro(state.tro,incoming.tro);
   state.shifts=merged;state.settings={...incoming.settings,livro:L.livro||incoming.settings.livro,userName:L.userName||incoming.settings.userName,pay:incoming.settings.pay||L.pay,rasMarks:mergeMarks(L.rasMarks,incoming.settings.rasMarks),rasAgenda:mergeMarks(L.rasAgenda,incoming.settings.rasAgenda),notify:L.notify,modules:L.modules,hideValues:L.hideValues,lastBackup:L.lastBackup,lastBackupHash:L.lastBackupHash,lastBackupCount:L.lastBackupCount,backupEvery:L.backupEvery,backupSnoozeUntil:L.backupSnoozeUntil};
   unlockSave();save();applyTheme();renderAll();if(close)close();toast(`Backup mesclado: ${added} registro(s) adicionado(s).`,'Desfazer',undoLastChange)}
  else if(confirm(`Substituir os dados atuais (${state.shifts.length} plantão(ões), ${(state.fines||[]).length} pré-autuação(ões), ${(state.book||[]).length} registro(s) do livro, ${(state.tro||[]).length} anotação(ões) do Pré TRO) pelos do backup (${incoming.shifts.length} plantão(ões), ${incoming.fines.length} pré-autuação(ões), ${incoming.book.length} registro(s) do livro, ${incoming.tro.length} anotação(ões) do Pré TRO)?\n\n${backupMetaLines(v)}\n\nO estado atual fica guardado nas cópias internas, e você poderá desfazer logo após a importação.`)){
   const keepName=L.userName,keepEvery=L.backupEvery,keepHide=L.hideValues,keepNotify=L.notify,keepModules=L.modules;state=incoming;state.settings.notify=keepNotify;state.settings.modules=keepModules;if(!state.settings.userName)state.settings.userName=keepName;state.settings.backupEvery=keepEvery;state.settings.hideValues=keepHide;
   state.settings.lastBackupHash=dataHash();state.settings.lastBackupCount=state.shifts.length;state.settings.backupSnoozeUntil=0;
   unlockSave();save();applyTheme();renderAll();if(close)close();toast('Dados restaurados do backup.','Desfazer',undoLastChange)}
  else toast('Importação cancelada; seus dados foram preservados.')}
 catch(err){alert(`Não foi possível importar o backup: ${err.message}\n\nSeus dados foram preservados.`)}}

/* ---------- lembrete de backup ---------- */
function backupReason(){
 const s=state.settings,every=Number(s.backupEvery)||0,n=state.shifts.length,now=Date.now();
 if(!every||!n||now<(s.backupSnoozeUntil||0))return null;
 const last=s.lastBackup||0,d=new Date();let r=null;
 if(!last){if(n>=3)r={title:'Você ainda não fez nenhum backup',sub:`${n} plantões existem só neste aparelho. Salve uma cópia no Drive ou e-mail.`}}
 else{
  const days=Math.floor((now-last)/DAY),added=Math.max(0,n-(s.lastBackupCount||0)),firstOfMonth=new Date(d.getFullYear(),d.getMonth(),1).getTime();
  if(d.getDate()<=5&&last<firstOfMonth){const pm=cap(new Date(d.getFullYear(),d.getMonth()-1,1).toLocaleDateString('pt-BR',{month:'long'}));r={title:`Mês fechado: faça o backup de ${pm}`,sub:`Último backup há ${days} ${plural(days,'dia','dias')}.`}}
  else if(added>=10)r={title:`${added} plantões novos sem backup`,sub:`Último backup há ${days} ${plural(days,'dia','dias')}.`}
  else if(days>=every)r={title:`Último backup há ${days} ${plural(days,'dia','dias')}`,sub:'Há alterações que ainda não estão no seu arquivo de backup.'}
  /* se nada mudou desde o último backup, não incomoda */
  if(r&&dataHash()===s.lastBackupHash)r=null}
 return r}
function renderBackupBanner(){
 const box=$('backupBanner');if(!box)return;const r=page==='home'?backupReason():null;
 if(!r){box.innerHTML='';box.classList.add('hidden');return}
 box.classList.remove('hidden');
 box.innerHTML=`<div class="bb-text"><b>💾 ${esc(r.title)}</b><span>${esc(r.sub)}</span></div><div class="bb-actions"><button class="btn small primary" data-act="backupnow">Fazer backup agora</button><button class="btn small" data-act="backuplater">Depois</button></div>`}
function snoozeBackup(){state.settings.backupSnoozeUntil=Date.now()+3*DAY;save();renderBackupBanner();toast('Tudo bem, lembro de novo em 3 dias.')}

/* ---------- situação do armazenamento (menu Backup) ---------- */
async function fillStorageInfo(){
 const box=$('stInfo');if(!box)return;const i=await storageInfo();if(!$('stInfo'))return;
 const row=(ok,label,val,hint)=>`<div class="st-row"><span class="st-dot ${ok===true?'ok':ok===false?'bad':''}" aria-hidden="true">${ok===true?'✓':ok===false?'!':'•'}</span><div><b>${label}</b> <span>${val}</span>${hint?`<div class="hint">${hint}</div>`:''}</div></div>`;
 const integ={ok:['✓','Verificada a cada abertura'],legado:['✓','Atualizada para o formato 3.5'],recuperado:['!','Recuperada de uma cópia interna'],falha:['!','Falha na leitura: restaure um backup'],novo:['✓','Nenhum dado salvo ainda']}[i.integrity]||['✓','—'];
 box.innerHTML=
  row(i.dbOK?true:false,'Armazenamento',i.dbOK?'Banco do navegador (IndexedDB)':'Modo simples (IndexedDB indisponível)',i.dbOK?'':'Os dados estão em modo reserva. Faça backups com frequência.')+
  row(i.persisted===true?true:i.persisted===false?false:null,'Proteção contra limpeza',i.persisted===true?'Garantida':i.persisted===false?'Não garantida':'Indisponível neste navegador',i.persisted===false?'Sem essa garantia, o navegador pode apagar dados se faltar espaço. Toque em “Pedir proteção” abaixo.':'')+
  row(i.installed,'App na tela inicial',i.installed?'Instalado':'Aberto no navegador',i.installed?'':'Instalar o app na tela inicial protege melhor os dados, principalmente no iPhone (Compartilhar → Adicionar à Tela de Início).')+
  row(integ[0]==='✓',  'Integridade',integ[1],'')+
  row(i.copies>0?true:null,'Cópias internas',i.copies?`${i.copies} disponível(is)`:'Ainda nenhuma','')+
  row(null,'Espaço usado',fmtBytes(i.usage),'')+
  row(state.settings.lastBackup?true:false,'Último backup',state.settings.lastBackup?new Date(state.settings.lastBackup).toLocaleDateString('pt-BR'):'Nenhum ainda','')}
async function pedirProtecao(){const ok=await askPersist();toast(ok?'Armazenamento protegido ✓':'O navegador não concedeu. Instale o app na tela inicial e tente novamente.');fillStorageInfo()}

/* ---------- cópias internas ---------- */
async function openCopies(){
 const items=await listCopies();
 const rows=items.length?items.map((c,i)=>`<div class="copy-row"><div><b>${esc(c.label)}</b><span class="hint">${c.count} ${plural(c.count,'plantão','plantões')} · salvo em ${esc(fmtDT(c.savedAt))}</span></div><button class="btn small" data-copy="${i}">Restaurar</button></div>`).join(''):'<div class="empty">Ainda não há cópias internas. Elas são criadas automaticamente enquanto você usa o app.</div>';
 const close=openModal(`<div class="modal-head"><h2>Cópias internas</h2><button class="icon-btn" id="cpClose" aria-label="Fechar">×</button></div><div class="notice" style="margin-top:0">O app guarda sozinho a versão anterior e o estado dos últimos ${SNAP_KEEP} dias de uso, dentro do aparelho. Ao restaurar uma cópia, o estado atual também fica guardado, então dá para voltar atrás. Elas não substituem o backup em arquivo.</div><div class="copy-list">${rows}</div><div class="form-actions"><button class="btn" id="cpBack">Voltar</button></div>`);
 $('cpClose').onclick=close;$('cpBack').onclick=close;
 document.querySelectorAll('#modalRoot [data-copy]').forEach(b=>b.onclick=async()=>{const c=items[Number(b.dataset.copy)];if(!c)return;
  if(!confirm(`Restaurar “${c.label}” (${c.count} ${plural(c.count,'plantão','plantões')})?\n\nO estado atual fica guardado e poderá ser recuperado depois.`))return;
  try{await restoreCopy(c.key);close();renderAll();toast('Cópia restaurada.')}catch(err){alert('Não foi possível restaurar: '+err.message)}})}
