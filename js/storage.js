'use strict';
/* ---------- persistência v3.5: IndexedDB com cópias internas, checksum e migrações ----------
   Registros na store 'kv':
     state            estado atual
     state_prev       versão imediatamente anterior (última que mudou de fato)
     snap:AAAA-MM-DD  último estado de cada dia (mantém os 7 mais recentes)
   localStorage fica só como reserva se o IndexedDB estiver indisponível. */
const DB_NAME='plantoes_gcm',DB_STORE='kv',DB_KEY='state',DB_PREV='state_prev',SNAP_PREFIX='snap:',SNAP_KEEP=7;
let dbp=null,dbOK=true,dbWarned=false,writeChain=Promise.resolve(),integrity='novo',lastSaveOK=null,saveBlocked=true,blockWarned=false;
/* Contrato da trava de abertura (E1): saveBlocked nasce LIGADO — interagir antes de loadState()
   concluir não grava o estado padrão vazio por cima dos dados reais. loadState() destrava só quando
   leu/migrou bem ou quando não havia dado nenhum (usuário novo/onboarding); se os dados existentes
   não puderam ser lidos (ou são de versão mais nova), continua travado até restaurar um backup/cópia
   (unlockSave nos fluxos de importação, restauração e limpeza). */
function unlockSave(){saveBlocked=false;blockWarned=false}

function openDB(){if(dbp)return dbp;dbp=new Promise((res,rej)=>{if(typeof indexedDB==='undefined'||!indexedDB)return rej(Error('IndexedDB indisponível'));let r;try{r=indexedDB.open(DB_NAME,1)}catch(e){return rej(e)}r.onupgradeneeded=()=>{try{r.result.createObjectStore(DB_STORE)}catch(e){}};r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);r.onblocked=()=>rej(Error('IndexedDB bloqueado'))});return dbp}
const idbGet=k=>openDB().then(db=>new Promise((res,rej)=>{const q=db.transaction(DB_STORE).objectStore(DB_STORE).get(k);q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error)}));
const idbKeys=()=>openDB().then(db=>new Promise((res,rej)=>{const q=db.transaction(DB_STORE).objectStore(DB_STORE).getAllKeys();q.onsuccess=()=>res(q.result||[]);q.onerror=()=>rej(q.error)}));
const idbDel=keys=>openDB().then(db=>new Promise((res,rej)=>{const t=db.transaction(DB_STORE,'readwrite'),st=t.objectStore(DB_STORE);keys.forEach(k=>st.delete(k));t.oncomplete=()=>res();t.onerror=()=>rej(t.error);t.onabort=()=>rej(t.error)}));

/* ---------- checksum (cyrb53 sobre JSON canônico) ---------- */
function stable(v){if(v===null||typeof v!=='object')return JSON.stringify(v);if(Array.isArray(v))return '['+v.map(x=>x===undefined?'null':stable(x)).join(',')+']';return '{'+Object.keys(v).sort().filter(k=>v[k]!==undefined).map(k=>JSON.stringify(k)+':'+stable(v[k])).join(',')+'}'}
function hash53(str,seed=0){let h1=0xdeadbeef^seed,h2=0x41c6ce57^seed;for(let i=0;i<str.length;i++){const c=str.charCodeAt(i);h1=Math.imul(h1^c,2654435761);h2=Math.imul(h2^c,1597334677)}h1=Math.imul(h1^(h1>>>16),2246822507)^Math.imul(h2^(h2>>>13),3266489909);h2=Math.imul(h2^(h2>>>16),2246822507)^Math.imul(h1^(h1>>>13),3266489909);return (4294967296*(2097151&h2)+(h1>>>0)).toString(36)}
/* fines/book/tro só entram na conta quando existem: backups e cópias antigos continuam válidos */
const sumOf=(shifts,settings,fines,book,tro)=>{const o={shifts,settings};if(fines&&fines.length)o.fines=fines;if(book&&book.length)o.book=book;if(tro&&tro.length)o.tro=tro;return hash53(stable(o))};
/* "impressão digital" dos dados que o backup protege (plantões + valores de vencimentos) */
const dataHash=()=>hash53(stable({shifts:state.shifts,pay:state.settings.pay||null,...(state.fines&&state.fines.length?{fines:state.fines}:{}),...(state.book&&state.book.length?{book:state.book}:{}),...(state.tro&&state.tro.length?{tro:state.tro}:{})}));

/* ---------- validação e migrações de esquema ---------- */
const validState=x=>!!(x&&typeof x==='object'&&Array.isArray(x.shifts)&&x.settings&&typeof x.settings==='object');
/* registro íntegro: estrutura válida e, se houver checksum, ele precisa bater */
const intactRec=x=>validState(x)&&(!x.checksum||x.checksum===sumOf(x.shifts,x.settings,x.fines,x.book,x.tro));
/* MIGRATIONS[n] converte dados da versão n-1 para a versão n. Para evoluir o app no futuro, aumente SCHEMA_VERSION em core.js e adicione a função aqui. */
const MIGRATIONS={
 2:s=>{const seen=new Set();s.shifts=s.shifts.map(x=>{let id=typeof x.id==='string'&&x.id?x.id:uid();if(seen.has(id))id=uid();seen.add(id);return{...x,id}});return s}
};
function migrateState(src){
 const from=Number(src.schemaVersion)||1;
 if(from>SCHEMA_VERSION)throw Error('Dados criados por uma versão mais nova do app.');
 /* v8.5: 'especial' antigo vira RAS + compulsorio já na carga (vale p/ estado
    local, cópias internas e Desfazer, que passam todos por aqui) */
 /* v14.2: registro local com data/horário impossível (só entrava por backup
    antigo) é descartado na carga em vez de normalizar p/ outro dia; a data
    de devolução da troca inválida só é limpa (campo secundário) */
 let s={shifts:src.shifts.map(migrateShiftType)
   .filter(x=>x&&typeof x==='object'&&isValidISODate(x.date)&&isValidTime(x.start)&&isValidTime(x.end))
   .map(x=>x.swapReturnDate&&!isValidISODate(x.swapReturnDate)?{...x,swapReturnDate:''}:x),
  settings:{...src.settings},fines:sanitizeFines(src.fines),book:sanitizeBook(src.book),tro:sanitizeTro(src.tro)};
 if(s.settings.modules!==undefined)s.settings.modules=sanitizeModules(s.settings.modules);
 s.settings.theme=s.settings.themeUser?themeId(s.settings.theme):'branco';/* migração de tema: light->branco, dark->azul; sem escolha, Branco */
 for(let v=from+1;v<=SCHEMA_VERSION;v++)if(MIGRATIONS[v])s=MIGRATIONS[v](s);
 return s}

/* ---------- gravação ---------- */
function lsSave(snap){try{localStorage.setItem(STORE,JSON.stringify(snap));return true}catch(e){toast('Não foi possível salvar neste navegador. Exporte um backup e tente novamente.');return false}}
function buildSnap(){const snap=JSON.parse(JSON.stringify(state));snap.schemaVersion=SCHEMA_VERSION;snap.savedAt=Date.now();snap.checksum=sumOf(snap.shifts,snap.settings,snap.fines,snap.book,snap.tro);return snap}
/* uma única transação: guarda a versão anterior, grava o estado e o snapshot do dia, e poda os antigos */
function idbCommit(snap){return openDB().then(db=>new Promise((res,rej)=>{
 const t=db.transaction(DB_STORE,'readwrite'),st=t.objectStore(DB_STORE),day=SNAP_PREFIX+isoDate(new Date(snap.savedAt));
 const g=st.get(DB_KEY);
 g.onsuccess=()=>{const cur=g.result;if(intactRec(cur)&&cur.checksum!==snap.checksum)st.put(cur,DB_PREV);
  st.put(snap,DB_KEY);st.put(snap,day);
  const ks=st.getAllKeys();ks.onsuccess=()=>{const old=(ks.result||[]).filter(k=>typeof k==='string'&&k.startsWith(SNAP_PREFIX)).sort().reverse().slice(SNAP_KEEP);old.forEach(k=>st.delete(k))}};
 g.onerror=()=>rej(g.error);
 t.oncomplete=()=>res();t.onerror=()=>rej(t.error);t.onabort=()=>rej(t.error)}))}
function save(){
 if(saveBlocked){if(!blockWarned){blockWarned=true;toast(typeof stateLoaded!=='undefined'&&!stateLoaded?'Aguarde o app carregar.':'Gravação pausada para proteger seus dados. Restaure um backup em Menu → Backup.')}return false}
 const snap=buildSnap();
 if(!dbOK)return lsSave(snap);
 writeChain=writeChain.then(()=>idbCommit(snap)).then(()=>{lastSaveOK=snap.savedAt}).catch(()=>{dbOK=false;if(!dbWarned){dbWarned=true;toast('Armazenamento principal indisponível; usando o modo simples deste navegador. Exporte um backup.')}lsSave(snap)});
 if(typeof pushSchedule==='function')pushSchedule();
 return true}

/* ---------- leitura com recuperação automática ---------- */
const newest=a=>a.filter(Boolean).sort((x,y)=>(y.savedAt||0)-(x.savedAt||0))[0]||null;
async function loadState(){
 let idbRec,lsRec,prevRec,hadData=false,loadOK=false;
 try{idbRec=await idbGet(DB_KEY)}catch(e){dbOK=false}
 let lsRaw=false;
 try{const raw=localStorage.getItem(STORE);if(raw){lsRaw=true;lsRec=JSON.parse(raw)}}catch(e){toast('Os dados locais não puderam ser lidos. Não foram substituídos.')}
 hadData=!!(idbRec||lsRec||lsRaw);/* LS presente mas ilegível também é dado existente: não destrava p/ gravar vazio por cima */
 const okI=intactRec(idbRec),okL=intactRec(lsRec);
 let src=newest([okI&&idbRec,okL&&lsRec]),recovered='';
 if(!src&&hadData&&dbOK){
  /* registro principal corrompido: tenta a cópia anterior e depois os snapshots, do mais novo ao mais antigo */
  try{prevRec=await idbGet(DB_PREV)}catch(e){}
  if(intactRec(prevRec)){src=prevRec;recovered='a cópia anterior'}
  else{try{const ks=(await idbKeys()).filter(k=>typeof k==='string'&&k.startsWith(SNAP_PREFIX)).sort().reverse();for(const k of ks){const r=await idbGet(k);if(intactRec(r)){src=r;recovered='o snapshot de '+fmtDate(k.slice(SNAP_PREFIX.length));break}}}catch(e){}}
 }
 if(src){
  try{const m=migrateState(src);state={shifts:m.shifts,settings:{...DEFAULTS,...m.settings},fines:m.fines,book:m.book,tro:m.tro}}
  catch(e){saveBlocked=true;alert('Seus dados foram criados por uma versão mais nova do app. Atualize o app para abri-los. Nada foi alterado.');throw e}
  integrity=recovered?'recuperado':(src.checksum?'ok':'legado');
  /* grava de volta se veio do localStorage, de recuperação ou de esquema antigo (gera checksum e versão) */
  if(dbOK&&(src===lsRec||recovered||!src.checksum||(Number(src.schemaVersion)||1)<SCHEMA_VERSION||src.shifts.some(x=>x&&x.type==='especial'))){try{await idbCommit(buildSnap())}catch(e){dbOK=false}}
  loadOK=true;
  if(recovered)setTimeout(()=>toast(`Os dados principais estavam danificados. Restauramos ${recovered}.`),600);
  else if(src===lsRec&&dbOK&&!okI)setTimeout(()=>toast('Dados migrados para o novo armazenamento (IndexedDB).'),600);
 }else if(hadData){
  integrity='falha';saveBlocked=true;blockWarned=false;
  setTimeout(()=>alert('Não foi possível ler os dados salvos e não há cópia interna íntegra. Nada foi apagado: use Menu → Backup → Importar backup para restaurar o seu arquivo.'),600);
 }
 if(!hadData)loadOK=true;/* usuário novo: destrava p/ onboarding gravar nome/funções */
 try{
  state.settings.theme=currentTheme();delete state.settings.alarmLead;delete state.settings.alarmOn;/* padrão: Branco em todos os aparelhos; só muda se a pessoa escolher */
  if(state.settings.pay)state.settings.pay=sanitizePay(state.settings.pay);
  applyTheme();
  try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persist()}catch(e){}
 }finally{if(loadOK)unlockSave()}}/* finally: erro de tema/saneamento não deixa a gravação travada com os dados já lidos */

/* ---------- cópias internas: listar e restaurar ---------- */
async function listCopies(){
 const out=[];if(!dbOK)return out;
 try{
  const prev=await idbGet(DB_PREV);
  if(intactRec(prev))out.push({key:DB_PREV,label:'Versão anterior à última alteração',savedAt:prev.savedAt||0,count:prev.shifts.length});
  const ks=(await idbKeys()).filter(k=>typeof k==='string'&&k.startsWith(SNAP_PREFIX)).sort().reverse();
  for(const k of ks){const r=await idbGet(k);if(intactRec(r))out.push({key:k,label:'Fim do dia '+fmtDate(k.slice(SNAP_PREFIX.length)),savedAt:r.savedAt||0,count:r.shifts.length})}
 }catch(e){}
 return out}
async function restoreCopy(key){
 /* Contrato (E2): aguardar a fila de escrita ANTES de ler a cópia — a gravação pendente é quem
    promove o estado atual a state_prev; ler antes podia restaurar a versão errada (pular duas). */
 await writeChain;
 const rec=await idbGet(key);
 if(!intactRec(rec))throw Error('Esta cópia não está íntegra.');
 const m=migrateState(rec);
 state={shifts:m.shifts,settings:{...DEFAULTS,...m.settings},fines:m.fines,book:m.book,tro:m.tro};
 unlockSave();save();await writeChain;applyTheme()}
/* apaga o estado e todas as cópias internas (usado por "Limpar todos os dados") */
async function wipeAllData(){if(typeof clearLegacyProfilePhoto==='function')clearLegacyProfilePhoto();try{await writeChain;const ks=(await idbKeys()).filter(k=>k===DB_KEY||k===DB_PREV||(typeof k==='string'&&k.startsWith(SNAP_PREFIX)));await idbDel(ks)}catch(e){}}

/* ---------- situação do armazenamento (para a tela de Configurações) ---------- */
async function storageInfo(){
 const r={persisted:null,installed:false,usage:null,quota:null,copies:0,integrity,dbOK,lastSave:lastSaveOK};
 try{r.installed=!!((window.matchMedia&&matchMedia('(display-mode: standalone)').matches)||navigator.standalone)}catch(e){}
 try{if(navigator.storage&&navigator.storage.persisted)r.persisted=await navigator.storage.persisted()}catch(e){}
 try{if(navigator.storage&&navigator.storage.estimate){const e=await navigator.storage.estimate();r.usage=e.usage;r.quota=e.quota}}catch(e){}
 try{r.copies=(await listCopies()).length}catch(e){}
 return r}
async function askPersist(){try{if(navigator.storage&&navigator.storage.persist)return await navigator.storage.persist()}catch(e){}return false}

function applyTheme(){const t=themeInfo(currentTheme());state.settings.theme=t.id;document.documentElement.dataset.theme=t.id;try{localStorage.setItem('gcm_theme_v1',t.id)}catch(e){}try{const m=document.querySelector('meta[name=theme-color]');if(m)m.content=t.bar}catch(e){}paintEmblem(t.id);if(typeof paintProfileAvatar==='function')paintProfileAvatar();if(typeof paintBanner==='function')paintBanner()}
/* emblema do tema no splash (v7.1; logo do topo removido na v10.2 p/ não competir com o avatar); tema sem art (branco) volta ao SVG original, sem tentar baixar imagem inexistente.
   Se a imagem falhar, o onerror esconde o <img> e o SVG reaparece. */
function paintEmblem(id){document.querySelectorAll('.sp-mark').forEach(el=>{const svg=el.querySelector('svg');let img=el.querySelector('img.emblem-img');
 if(!img){img=document.createElement('img');img.className='emblem-img';img.alt='';img.setAttribute('aria-hidden','true');
  img.onerror=()=>{img.style.display='none';if(svg)svg.style.display=''};el.appendChild(img)}
 if(!themeInfo(id).art){img.style.display='none';if(svg)svg.style.display=''}
 else{img.src='img/temas/emblema-'+id+'.webp';img.style.display='block';if(svg)svg.style.display='none'}})}
function toast(msg,label,fn){const t=$('toast');t.innerHTML=`<span>${esc(msg)}</span>${label?`<button type="button" id="toastAct">${esc(label)}</button>`:''}`;t.classList.remove('hidden');if(label)$('toastAct').onclick=()=>{clearTimeout(toastTimer);t.classList.add('hidden');fn()};clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.add('hidden'),label?9000:3500)}
