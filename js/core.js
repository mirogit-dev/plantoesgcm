'use strict';
const STORE='gcm_plantao_app_v1';
const DEFAULTS={rasMarks:[],rasAgenda:[],theme:'branco',themeUser:false,weeklyGoal:0,defaultDuration:480,includeSpecial:false,restHours:11,lastBackup:0,lastBackupHash:'',lastBackupCount:0,backupEvery:14,backupSnoozeUntil:0,userName:'',avatar:'',hideValues:false,showHolidays:true,holidaysExtra:''};
const SCHEMA_VERSION=2,APP_VERSION='17.2';
const MIN=60000,H=3600000,DAY=86400000;
/* atualização do PWA (v11): decisão pura/testável do recarregar automático.
   - primeira instalação (sem controller anterior): nunca recarrega;
   - modal/formulário em edição (busy): adia e avisa (toast tocável);
   - anti-loop: não recarrega de novo nos 60s seguintes a uma recarga por update;
   - checagem ativa (reg.update) no máximo a cada 5 min ao voltar p/ o app. */
const SW_UPDATE_CHECK_MS=5*MIN,SW_RELOAD_GUARD_MS=MIN;
function swUpdateCheckDue(last,now){return !last||now-last>=SW_UPDATE_CHECK_MS}
function swReloadDecision(o){
 if(!o||!o.hadController)return 'ignore';
 if(o.busy)return 'defer';
 if(o.lastReloadAt&&o.now-o.lastReloadAt<SW_RELOAD_GUARD_MS)return 'defer';
 return 'reload'}
/* Tipos de cadastro (v8.5; Treino e Médico na v13.2, ideia do Pablo):
   Plantão Normal, RAS, Curso, Treino, Médico e Outros (ordem do Pablo, v13.7). O antigo tipo
   'especial' (RAS Especial) virou o marcador booleano `compulsorio` do RAS —
   ver migrateShiftType abaixo. settings.includeSpecial é legado ignorado desde
   a v8.2 e só continua no estado/backup por compatibilidade. */
const TYPES={normal:{label:'Plantão Normal',icon:'🛡️',color:'var(--normal)'},ras:{label:'RAS',icon:'🚓',color:'var(--ras)'},curso:{label:'Curso',icon:'🎓',color:'var(--curso)'},treino:{label:'Treino',icon:'🏋️',color:'var(--treino)'},medico:{label:'Médico',icon:'🩺',color:'var(--medico)'},outros:{label:'Outros',icon:'📌',color:'var(--outros)'}};
const isCurso=s=>!!s&&s.type==='curso';
/* curso, outros, treino e médico são compromissos avulsos: fora de horas,
   vencimentos, meta, estatísticas de plantão e regra de descanso — mas
   ocupam a agenda (calendário, Hoje, conflito e planejamento de RAS) */
const AVULSO_TYPES=['curso','outros','treino','medico'];
const isAvulso=s=>!!s&&AVULSO_TYPES.includes(s.type);
const isTreino=s=>!!s&&s.type==='treino';
const isMedico=s=>!!s&&s.type==='medico';
/* Treino e Médico (v13.2): campos próprios, sanitizados sem rejeitar nada —
   valor estranho de backup/carga cai no padrão, backup antigo (sem os
   campos) importa igual. Ícones PNG do Pablo em img/icones/treino.webp e medico.webp. */
const TREINO_MODALIDADES=['Musculação','Boxe','Corrida','Luta','Outro'];
const cleanModalidade=v=>TREINO_MODALIDADES.includes(v)?v:'Outro';
const MEDICO_KINDS={consulta:'Consulta',exame:'Exame',retorno:'Retorno'};
const cleanMedKind=v=>MEDICO_KINDS[v]?v:'consulta';
const MEDICO_LEMBRETES=[0,60,120,1440]; /* minutos antes; 0 = sem lembrete próprio */
const cleanRemind=v=>MEDICO_LEMBRETES.includes(Number(v))?Number(v):1440;
const remindLabel=v=>({0:'Sem lembrete',60:'1 hora antes',120:'2 horas antes',1440:'1 dia antes'})[cleanRemind(v)];
/* v17.2: duracao rapida +6/+8/+12h somada ao inicio (padrao 07:00) */
const DUR_CHIPS=[360,480,720].map(m=>`<button type="button" class="chip" data-dur="${m}" aria-pressed="false">+${m/60}h</button>`).join('');
function wireDur(startId,endId,segId,info){
 let quick=null;const S=$(startId),E=$(endId),seg=$(segId);
 const paint=()=>seg.querySelectorAll('[data-dur]').forEach(b=>{const on=Number(b.dataset.dur)===quick;b.classList.toggle('active',on);b.setAttribute('aria-pressed',on)});
 const apply=m=>{quick=m;if(S.value)E.value=hmOf(shiftInterval({date:'2000-01-01',start:S.value,end:S.value}).start+m*MIN);paint();info()};
 const mins=(S.value&&E.value)?shiftInterval({date:'2000-01-01',start:S.value,end:E.value}).minutes:0;
 if([360,480,720].includes(mins))quick=mins;paint();
 seg.addEventListener('click',e=>{const b=e.target.closest('[data-dur]');if(b)apply(Number(b.dataset.dur))});
 S.addEventListener('input',()=>{if(quick!==null)apply(quick)});
 E.addEventListener('input',()=>{if(quick!==null){quick=null;paint()}})}
const PRESETS=['07:00-19:00','07:00-07:00','07:00-13:00','13:00-19:00','18:00-00:00','00:00-06:00'];
const presetLabel=p=>{const [a,b]=p.split('-');return p.replace(/:00/g,'h').replace('-','–')+(a===b?' · 24h':'')};
const STATUSES=['Previsto','Realizado','Cancelado','Não realizado'];
const STATUS_COLOR={'Realizado':'var(--ok)','Previsto':'var(--accent)','Cancelado':'var(--warn)','Não realizado':'var(--danger)'};
const WD=['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'];
const $=id=>document.getElementById(id);

let state={shifts:[],settings:{...DEFAULTS},fines:[],book:[],tro:[]};
let viewDate=new Date();viewDate.setDate(1);viewDate.setHours(12);
let selectedDate=isoDate(new Date());
let page='home',basis='real',stateLoaded=false;
let editingId=null,toastTimer=null,lastRecs=[],closeModalFn=null,ctx={conf:[],pending:[]};

/* ---------- utilidades ---------- */
function pad(n){return String(n).padStart(2,'0')}
function uid(){return 's_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,9)}
function isoDate(d){return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`}
/* validadores centrais de data/horário (v14.2, auditoria externa DATA-01/
   DATA-02/HORA-01): regex sozinha aceita 2026-02-31 e 25:90, e o construtor
   Date NORMALIZA o impossível p/ outro dia/hora em vez de rejeitar. Aqui a
   data precisa existir no calendário (bissexto incluído) e o horário precisa
   estar no relógio (00:00–23:59; cruzar a meia-noite continua válido no
   cálculo de intervalo). Única regra p/ backup, marcadores, livro, TRO,
   vencimentos e formulários — nada de regex isolada por módulo. */
function isValidISODate(v){
 if(typeof v!=='string')return false;
 const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(v);if(!m)return false;
 const y=+m[1],mo=+m[2],d=+m[3];
 if(mo<1||mo>12||d<1||d>31)return false;
 const dt=new Date(2000,mo-1,d,12);dt.setFullYear(y);/* setFullYear: ano 0000–0099 sem cair em 19xx */
 return dt.getFullYear()===y&&dt.getMonth()===mo-1&&dt.getDate()===d}
function isValidTime(v){return typeof v==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(v)}
function isValidYM(v){return typeof v==='string'&&/^\d{4}-(0[1-9]|1[0-2])$/.test(v)}
/* data impossível NÃO normaliza p/ outro dia: vira Invalid Date (sinaliza) */
function parseDate(s){if(!isValidISODate(s))return new Date(NaN);const [y,m,d]=s.split('-').map(Number);const dt=new Date(2000,m-1,d,12);dt.setFullYear(y);return dt}
function fmtDate(s,o){return parseDate(s).toLocaleDateString('pt-BR',o||{day:'2-digit',month:'2-digit',year:'numeric'})}
function fmtTime(ms){return new Date(ms).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})}
function fmtDT(ms){return new Date(ms).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})}
function fmtH(min){min=Math.max(0,Math.round(min));const h=Math.floor(min/60),m=min%60;return m?`${h}h${pad(m)}`:`${h}h`}
function shortH(min){const h=min/60;return (Number.isInteger(h)?h:h.toFixed(1).replace('.',','))+'h'}
function cap(s){return s.charAt(0).toUpperCase()+s.slice(1)}
/* nome de guerra (v10.3, pedido do Pablo): no máximo 20 caracteres contando
   espaços e especiais, por code points (emoji não quebra nem conta dobrado).
   O limite vale ao EDITAR (Perfil/onboarding); nome antigo maior que 20 vindo
   de backup/carga NÃO é truncado nem rejeitado — só não salva edição >20. */
const NAME_MAX=20;
function nameLen(s){return [...String(s==null?'':s)].length}
function warNameTooLong(s){return nameLen(s)>NAME_MAX}
function esc(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function startOfWeek(d){const x=new Date(d);x.setHours(0,0,0,0);x.setDate(x.getDate()-x.getDay());return x}
const ivCache=new Map();
function shiftInterval(s){const k=s.date+'|'+s.start+'|'+s.end;let r=ivCache.get(k);if(!r){const [y,m,d]=s.date.split('-').map(Number),[sh,sm]=s.start.split(':').map(Number),[eh,em]=s.end.split(':').map(Number);const a=new Date(y,m-1,d,sh,sm),b=new Date(y,m-1,d,eh,em);if(b<=a)b.setDate(b.getDate()+1);r={start:a.getTime(),end:b.getTime(),minutes:(b-a)/MIN};ivCache.set(k,r)}return r}
function isBlocking(s){return !isCededShift(s)&&(s.status==='Previsto'||s.status==='Realizado')}
function isCededShift(s){return !!(s&&s.type==='normal'&&s.swap&&s.swapDirection==='ceded')}
function isSwapShift(s){return !!(s&&s.swap&&s.type==='normal')}
function sortedShifts(arr,desc){const r=[...arr].sort((a,b)=>shiftInterval(a).start-shiftInterval(b).start);return desc?r.reverse():r}
/* card Próximo Plantão (v9.9; compactado na v10): escolha e contador puros/testáveis.
   Em andamento (Previsto já começado e não terminado) tem prioridade por ser
   o de início mais antigo entre os que ainda não terminaram. */
function pickNextShift(shifts,now){return sortedShifts((shifts||[]).filter(s=>isBlocking(s)&&s.status==='Previsto'&&shiftInterval(s).end>now))[0]||null}
function nextCountdown(x,now){const running=now>=x.start&&now<x.end,target=running?x.end:x.start;
 const totalMin=Math.max(0,Math.ceil((target-now)/MIN));
 return{running,d:Math.floor(totalMin/1440),h:Math.floor(totalMin%1440/60),m:totalMin%60,
  pct:running?Math.max(0,Math.min(100,(now-x.start)/(x.end-x.start)*100)):0}}
/* v11.6: título do Próximo Plantão sem selo repetido — se a descrição já diz
   o tipo ("Atividade Normal", "RAS POG", "Curso de tiro"), o selo do tipo some;
   título livre ("POG") mantém o selo p/ o tipo continuar visível. */
function titleSaysType(desc,type){
 const t=String(desc||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 if(!t.trim())return true; /* sem descrição o título É o rótulo do tipo */
 const words={normal:['plantao normal','atividade normal','normal'],ras:['ras'],curso:['curso'],outros:['outros','compromisso'],treino:['treino','musculacao','boxe','corrida','luta'],medico:['medico','consulta','exame','retorno']}[type]||[];
 return words.some(w=>new RegExp('(^|[^a-z])'+w+'([^a-z]|$)').test(t))}
function minutesIn(s,a,b){const x=shiftInterval(s);return Math.max(0,Math.min(x.end,b)-Math.max(x.start,a))/MIN}
function overlaps(s,a,b){const x=shiftInterval(s);return x.start<b&&x.end>a}
/* conflito de horário (v13.2): registros que bloqueiam a agenda e batem com
   o candidato. Treino/Médico NÃO podem bater com nenhum evento — o
   formulário bloqueia o salvar (plantão/RAS seguem com o aviso confirmável
   de sempre) e sugere o próximo horário livre. */
function overlapConflicts(list,cand,excludeId){
 const x=shiftInterval(cand);
 return (list||[]).filter(s=>s.id!==excludeId&&isBlocking(s)&&overlaps(s,x.start,x.end))}
const hmOf=ms=>{const d=new Date(ms);return pad(d.getHours())+':'+pad(d.getMinutes())};
/* próximo horário livre p/ a mesma duração, de 15 em 15 min, até 7 dias;
   null se não couber (agenda cheia). Puro/testável. */
function nextFreeSlot(list,cand,excludeId){
 const x=shiftInterval(cand),dur=x.end-x.start;
 if(!(dur>0))return null;
 const busy=(list||[]).filter(s=>s.id!==excludeId&&isBlocking(s)).map(shiftInterval);
 for(let t=x.start;t<x.start+7*DAY;t+=15*MIN){
  if(!busy.some(b=>t<b.end&&t+dur>b.start))
   return{date:isoDate(new Date(t)),start:hmOf(t),end:hmOf(t+dur)}}
 return null}
/* repetição semanal do treino (v13.2): datas seguintes à inicial, nos dias
   da semana marcados, dentro de `weeks` semanas a partir da inicial.
   A ocorrência inicial é o próprio registro; aqui vão só as seguintes. */
function repeatDates(dateIso,weekdays,weeks){
 const days=[...new Set((weekdays||[]).map(Number).filter(d=>d>=0&&d<=6))];
 const w=Math.max(1,Math.min(26,Number(weeks)||1)),out=[];
 if(!days.length)return out;
 const base=parseDate(dateIso);
 for(let off=1;off<w*7&&out.length<80;off++){
  const d=new Date(base);d.setDate(base.getDate()+off);
  if(days.includes(d.getDay()))out.push(isoDate(d))}
 return out}
function dayMap(list,a,b){const m=new Map();for(const s of list){if(!isBlocking(s))continue;const x=shiftInterval(s);let c=Math.max(x.start,a);const end=Math.min(x.end,b);while(c<end){const nd=new Date(c);nd.setHours(24,0,0,0);const nx=Math.min(nd.getTime(),end);const k=isoDate(new Date(c));let e=m.get(k);if(!e){e={r:0,p:0};m.set(k,e)}e[s.status==='Realizado'?'r':'p']+=(nx-c)/MIN;c=nx}}return m}
/* ---------- RAS compulsório (v8.5): marcador, não tipo ----------
   `compulsorio:true` só existe em plantão RAS, é independente de `transito`
   (pode ser os dois) e NÃO muda o valor — quem muda é o trânsito.
   Migração: registro antigo/backup com type:'especial' vira RAS + compulsorio,
   sem perder nenhum campo. Aplicada na carga local (storage.migrateState, que
   cobre cópias internas/Desfazer), na importação de backup (validateBackup
   aceita 'especial' e converte) e defensivamente no formulário/exportação. */
function migrateShiftType(s){
 if(!s||typeof s!=='object')return s;
 if(s.type==='especial')return{...s,type:'ras',compulsorio:true};
 if(s.type==='ras')return{...s,compulsorio:!!s.compulsorio};
 if('compulsorio' in s)return{...s,compulsorio:false};/* marcador só vale no RAS */
 return s}
const isCompulsorio=s=>!!s&&s.type==='ras'&&!!s.compulsorio;
function countsRas(s){return !!s&&s.type==='ras'}
/* ---------- filtro da lista de plantões (v8.1; simplificado na v8.5) ---------- */
/* filtro = tipo gravado ('' = todos). 'ras-todos'/'especial' saíram da tela:
   todo RAS já é um só, compulsório é só o selo. */
function typeMatch(shiftType,filter){return !filter||shiftType===filter}
/* período por data de INÍCIO do plantão (mesma base do agrupamento por mês), limites inclusivos.
   Retorna {from,to} em ISO (null = aberto) ou null = sem filtro de período. */
function periodRange(preset,de,ate,todayIso){
 const ok=s=>isValidISODate(s);
 /* v15.8 (Pablo): escopo da tela Agendamentos Dia/Semana/Mes (padrao
    Semana) integrado ao periodo que ja existia (mes passado/todos/custom).
    Semana = domingo a sabado, mesma base do calendario/startOfWeek. */
 if(preset==='dia'&&ok(todayIso))return{from:todayIso,to:todayIso};
 if(preset==='semana'&&ok(todayIso)){const a=startOfWeek(parseDate(todayIso)),b=new Date(a);b.setDate(b.getDate()+6);return{from:isoDate(a),to:isoDate(b)}}
 if(preset==='mes'||preset==='mes-passado'){const [y,m]=todayIso.split('-').map(Number);const d=new Date(y,m-1-(preset==='mes-passado'?1:0),1);const last=new Date(d.getFullYear(),d.getMonth()+1,0);return{from:isoDate(d),to:isoDate(last)}}
 if(preset==='custom'){let from=ok(de)?de:null,to=ok(ate)?ate:null;if(from&&to&&to<from){const t=from;from=to;to=t}return(from||to)?{from,to}:null}
 return null}
function inPeriod(dateIso,range){return !range||((!range.from||dateIso>=range.from)&&(!range.to||dateIso<=range.to))}
/* v15.8: paginacao da lista de Agendamentos (10 por pagina, Pablo);
   pagina fora do intervalo e presa na ultima valida. Puro/testavel. */
const LIST_PAGE_SIZE=10;
function paginateList(arr,page,per){const size=Math.max(1,Number(per)||LIST_PAGE_SIZE),total=(arr||[]).length,pages=Math.max(1,Math.ceil(total/size)),p=Math.min(pages,Math.max(1,Number(page)||1));return{items:(arr||[]).slice((p-1)*size,p*size),page:p,pages,total,size}}

/* ---------- temas (v7, branch musegcm; romu na v7.5) ----------
   5 temas: branco (padrão, o claro de sempre), azul (Azul Marinho, o escuro de sempre),
   pmu (Polícia Municipal, grafite tático), verde (Verde Militar) e romu (preto, prata e
   raio azul, inspirado no patch da ROMU). art:true = já tem fundo+emblema em img/temas/;
   tema sem art usa só cores/gradiente e o logo SVG (nada de 404 de imagem).
   Migração: 'light'->'branco', 'dark'->'azul', inválido->'branco'.
   Quem nunca escolheu (themeUser falso) fica no Branco, como antes. */
const THEMES=[
 {id:'branco',label:'Branco',desc:'Claro, o padrão de sempre',bar:'#EEF2F7',dark:false},
 {id:'azul',label:'Azul Marinho',desc:'Escuro azul e dourado',bar:'#0B1626',dark:true,art:true},
 {id:'pmu',label:'Polícia Municipal (PMU)',desc:'Grafite tático e prata',bar:'#101216',dark:true,art:true},
 {id:'verde',label:'Verde Militar',desc:'Verde-oliva e areia',bar:'#141A12',dark:true,art:true},
 {id:'romu',label:'ROMU',desc:'Preto, prata e raio azul',bar:'#0A0B0D',dark:true,art:true}];
const themeId=v=>v==='light'?'branco':v==='dark'?'azul':(THEMES.some(t=>t.id===v)?v:'branco');
const themeInfo=v=>THEMES.find(t=>t.id===themeId(v));
const currentTheme=()=>state.settings.themeUser?themeId(state.settings.theme):'branco';
/* saudação por tema (v9.6, decisão do Pablo): ROMU/PMU saúdam com o prefixo do tema,
   os demais como sempre (GCM). Só exibição: nome salvo/backup não mudam. Prefixo já
   escrito no nome (GCM/PMU/ROMU e variações) é trocado, nunca empilhado; nome vazio
   (ou só o prefixo) devolve '' p/ saudação sem prefixo solto. */
const GREET_PREFIX={romu:'ROMU',pmu:'PMU'};
function greetDisplayName(name,theme){
 const nm=String(name==null?'':name).replace(/\s+/g,' ').trim()
  .replace(/^(?:g\.?c\.?m\.?|p\.?m\.?u\.?|romu)(?=$|[\s.\-:–—])[\s.\-:–—]*/i,'').trim();
 return nm?(GREET_PREFIX[themeId(theme)]||'GCM')+' '+nm:''}

/* ---------- funções opcionais (v6.9, branch musegcm) ----------
   Core (sempre ativas, sem checkbox): home, register, backup, settings.
   Opcionais: as 6 abaixo. settings.modules ausente = tudo ativo (usuários atuais intactos).
   Desmarcar só esconde do menu/navegação: NUNCA apaga dados da função. */
const MODULES=[
 {k:'pay',label:'Vencimentos',desc:'Estimativa do contracheque, RAS e adicional noturno.'},
 {k:'rasr',label:'RAS a Receber',desc:'Quanto de RAS você fez no mês e a meta de RAS.'},
 {k:'book',label:'Livro',desc:'Parte diária do posto para passar a limpo.'},
 {k:'fines',label:'Pré Autuações',desc:'Pré-cadastro das autuações do dia.'},
 {k:'stats',label:'Estatísticas',desc:'Horas, ganhos de RAS e rotina por período.'},
 {k:'tro',label:'Pré TRO',desc:'Anotação de ocorrência ligada ao plantão, para passar a limpo no talão.'}];
const OPTIONAL_PAGES=MODULES.map(m=>m.k);
/* só chaves conhecidas e booleanos; valor inválido/ausente numa chave = ativa (padrão seguro).
   Entrada que não é objeto simples -> undefined (= tudo ativo, como usuário antigo). */
function sanitizeModules(m){
 if(!m||typeof m!=='object'||Array.isArray(m))return undefined;
 const out={};for(const {k} of MODULES)out[k]=typeof m[k]==='boolean'?m[k]:true;return out}
function modulesCfg(){const m=sanitizeModules(state.settings.modules),out={};for(const {k} of MODULES)out[k]=!m||m[k]!==false;return out}
function moduleOn(p){return !OPTIONAL_PAGES.includes(p)||modulesCfg()[p]!==false}

