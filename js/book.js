'use strict';
/* ---------- Livro do posto (v5.5) ----------
   Registro de Parte Diária: cabeçalho, tópicos numerados em sequência e rodapé, com o vocabulário do livro.
   O app monta o texto; o agente passa a limpo para o livro. Guardado em state.book (entra no backup). */
ICONS.book='<path class="d" d="M5 4.5A1.5 1.5 0 0 1 6.5 3H19v15H6.5A1.5 1.5 0 0 0 5 19.5z"/><path d="M5 4.5A1.5 1.5 0 0 1 6.5 3H19v15H6.5A1.5 1.5 0 0 0 5 19.5zM5 19.5A1.5 1.5 0 0 0 6.5 21H19v-3M9 7.5h6M9 11h6"/>';
const BK_KINDS={assuncao:'Assunção de Serviço',materiais:'Materiais Permanentes',guarnicao:'Guarnição de Serviço',alteracao:'Alteração de Serviço',passagem:'Passagem de Serviço',armamentos:'Armamentos Não Letais',saida:'Saída de Armamento Não Letal',entrada:'Entrada de Armamento Não Letal'};
const bkTitle=t=>t.k==='saida'?((t.evs||[]).length>1?'Saídas de Armamentos Não Letais':'Saída de Armamento Não Letal'):t.k==='entrada'?((t.evs||[]).length>1?'Entradas de Armamentos Não Letais':'Entrada de Armamento Não Letal'):BK_KINDS[t.k];
const BK_PRE='Participo-vos este signatário que';
const BK_CITY='Campos dos Goytacazes';
/* ---------- cadastro do posto (v6.6): materiais, armamentos, sprays numerados e agentes ---------- */
const BK_TM=/^([01]\d|2[0-3]):[0-5]\d$/;
const bkW=v=>{const n=Number(String(v==null?'':v).replace(',','.'));return v!==''&&v!=null&&n>0&&n<=99999?Math.round(n*10)/10:''};
const bkNum=v=>String(v==null?'':v).replace(/[^A-Za-z0-9-]/g,'').slice(0,8);
const bkQ=v=>Math.max(0,Math.min(999,Math.round(Number(v))||0));
const bkPostoDefault=()=>({id:'cesec',name:'CESEC',perm:[{q:1,n:'Rádio de Comunicação Externa'},{q:1,n:'Clip'},{q:3,n:'Capas de Chuva'},{q:1,n:'Carregador'},{q:1,n:'Bateria'},{q:1,n:'Balança de Precisão'}],nl:[{q:3,n:'Tonfas'},{q:3,n:'Porta Tonfas'},{sp:1},{q:4,n:'Porta Sprays'}],sprays:['01','02','03','04'].map(n=>({num:n,w:''})),agentes:[]});
function sanitizePostos(arr){const out=[],seen=new Set();for(const x of Array.isArray(arr)?arr:[]){if(!x||typeof x!=='object')continue;const name=bkStr(x.name,40);if(!name)continue;let id=bkStr(x.id,30)||name.toLowerCase().replace(/[^a-z0-9]+/g,'-');while(seen.has(id))id+='x';seen.add(id);
 const li=(a,sp)=>(Array.isArray(a)?a:[]).slice(0,40).map(i=>sp&&i&&i.sp?{sp:1}:{q:bkQ(i&&i.q),n:bkStr(i&&i.n,60)}).filter(i=>i.sp||i.n);
 let nl=li(x.nl,true),seenSp=false;nl=nl.filter(i=>!i.sp||(seenSp?false:(seenSp=true)));
 const sprays=(Array.isArray(x.sprays)?x.sprays:[]).slice(0,30).map(z=>({num:bkNum(z&&z.num),w:bkW(z&&z.w)})).filter(z=>z.num);
 out.push({id,name,perm:li(x.perm,false),nl:seenSp||!sprays.length?nl:[...nl,{sp:1}],sprays,agentes:(Array.isArray(x.agentes)?x.agentes:[]).slice(0,80).map(a=>({name:bkStr(a&&a.name,40),mat:bkStr(a&&a.mat,12)})).filter(a=>a.name)})}
 return out}
const bkPostos=()=>{const p=state.settings.postos;const l=Array.isArray(p)?sanitizePostos(p):[];return l.length?l:[bkPostoDefault()]};
const bkPosto=name=>{const k=bkStr(name,40).toLowerCase();return bkPostos().find(p=>p.name.toLowerCase()===k)||null};
const bkAgent=name=>{const k=bkStr(name,60).toLowerCase().replace(/^(gcm|avcm)\s+/,'');if(!k)return null;for(const p of bkPostos())for(const a of p.agentes)if(a.name.toLowerCase()===k)return a;return null};
const bkRole=r=>r==='AVCM'?'AVCM':'GCM';
const bkStr=(v,n)=>String(v==null?'':v).replace(/\s+/g,' ').trim().slice(0,n);
function sanitizeBook(arr){
 if(!Array.isArray(arr))return[];const seen=new Set(),out=[],dt=/^\d{4}-\d{2}-\d{2}$/,tm=/^([01]\d|2[0-3]):[0-5]\d$/;
 for(const e of arr){if(!e||typeof e!=='object'||!dt.test(e.d1)||!dt.test(e.d2))continue;
  let id=typeof e.id==='string'&&e.id?e.id:uid();if(seen.has(id))id=uid();seen.add(id);
  const topics=(Array.isArray(e.topics)?e.topics:[]).slice(0,60).map(t=>{if(!t||!BK_KINDS[t.k])return null;
   const bkSanEv=ev=>({role:bkRole(ev&&ev.role),name:bkStr(ev&&ev.name,60),mat:bkStr(ev&&ev.mat,12),hh:ev&&BK_TM.test(ev.hh)?ev.hh:'',dd:ev&&/^\d{4}-\d{2}-\d{2}$/.test(ev.dd)?ev.dd:'',items:(Array.isArray(ev&&ev.items)?ev.items:[]).slice(0,20).map(i=>({q:bkQ(i&&i.q),n:bkStr(i&&i.n,60)})).filter(i=>i.n&&i.q>0),sprays:(Array.isArray(ev&&ev.sprays)?ev.sprays:[]).slice(0,30).map(z=>({num:bkNum(z&&z.num),w:bkW(z&&z.w)})).filter(z=>z.num),ok:!!(ev&&ev.ok)});
   const o={k:t.k,n:Math.max(0,Math.min(99999,Math.round(Number(t.n))||0)),done:!!t.done};
   if(t.k==='assuncao'||t.k==='passagem'){o.role=bkRole(t.role);o.name=bkStr(t.name,60)}
   else if(t.k==='materiais')o.items=(Array.isArray(t.items)?t.items:[]).slice(0,40).map(i=>({q:Math.max(0,Math.min(999,Math.round(Number(i&&i.q))||0)),n:bkStr(i&&i.n,60)})).filter(i=>i.n);
   else if(t.k==='guarnicao')o.people=(Array.isArray(t.people)?t.people:[]).slice(0,20).map(p=>({role:bkRole(p&&p.role),name:bkStr(p&&p.name,60),mat:bkStr(p&&p.mat,12)})).filter(p=>p.name);
   else if(t.k==='armamentos'){o.items=(Array.isArray(t.items)?t.items:[]).slice(0,40).map(i=>i&&i.sp?{sp:1}:{q:bkQ(i&&i.q),n:bkStr(i&&i.n,60)}).filter(i=>i.sp||i.n);o.sprays=(Array.isArray(t.sprays)?t.sprays:[]).slice(0,30).map(z=>({num:bkNum(z&&z.num),w:bkW(z&&z.w)})).filter(z=>z.num)}
   else if(t.k==='saida'||t.k==='entrada')o.evs=(Array.isArray(t.evs)?t.evs:[]).slice(0,20).map(bkSanEv).filter(ev=>ev.name);
   else o.body=String(t.body==null?'':t.body).replace(/\s+/g,' ').trim().slice(0,3000);
   return o}).filter(Boolean);
  out.push({id,ts:Number(e.ts)>0?Number(e.ts):Date.now(),post:bkStr(e.post,40)||'CESEC',d1:e.d1,t1:tm.test(e.t1)?e.t1:'07:00',d2:e.d2,t2:tm.test(e.t2)?e.t2:'07:00',sd:dt.test(e.sd)?e.sd:e.d2,signer:bkStr(e.signer,60),topics})}
 return out}
const mergeBook=(a,b)=>{const ids=new Set((a||[]).map(e=>e.id));return[...(a||[]),...(b||[]).filter(e=>!ids.has(e.id))]};

/* ---------- numeração: sequência única por ano ---------- */
const bkYear=e=>Number(String(e.sd||e.d2).slice(0,4));
function bkMax(year,skipId){let mx=0;for(const e of state.book||[])if(e.id!==skipId&&bkYear(e)===year)for(const t of e.topics)mx=Math.max(mx,t.n);return mx}
const bkNext=year=>bkMax(year)+1;
const bkYY=year=>String(year).slice(2);
const bkLabel=(n,year)=>`Tópico ${n}/${bkYY(year)}`;

/* ---------- texto do livro ---------- */
const bkJoin=a=>a.length<2?(a[0]||''):a.slice(0,-1).join(', ')+' e '+a[a.length-1];
function bkPeople(people){const segs=[];for(const p of people){const last=segs[segs.length-1];if(last&&last.role===p.role)last.names.push(p.name+(p.mat?` (mat. ${p.mat})`:''));else segs.push({role:p.role,names:[p.name+(p.mat?` (mat. ${p.mat})`:'')]})}return bkJoin(segs.map(s=>`${s.role} ${bkJoin(s.names)}`))}
const bkSprayAll=sp=>{const n=(sp||[]).length;return n?`${n} ${n>1?'Sprays de Pimenta Numerados':'Spray de Pimenta Numerado'} (${bkJoin(sp.map(z=>`nº ${z.num}${z.w?` – ${z.w} g`:''}`))})`:''};
const bkItems=(items,sp)=>bkJoin(items.map(i=>i.sp?bkSprayAll(sp):(i.q>0||sp===undefined?`${i.q>0?i.q+' ':''}${i.n}`:'')).filter(Boolean));
const bkSing=n=>n.split(' ').map(w=>w.length>3&&/s$/i.test(w)&&!/^(das|dos)$/i.test(w)?w.slice(0,-1):w).join(' ');
const bkWho=ev=>`${ev.role} ${ev.name}${ev.mat?` (mat. ${ev.mat})`:''}`;
function bkEvThings(ev){const parts=ev.items.filter(i=>i.q>0).map(i=>`${i.q} ${i.q===1?bkSing(i.n):i.n}`);
 const sp=ev.sprays||[];if(sp.length===1)parts.push(`o Spray de Pimenta nº ${sp[0].num}${sp[0].w?` (${sp[0].w} g)`:''}`);else if(sp.length>1)parts.push(`os Sprays de Pimenta ${bkJoin(sp.map(z=>`nº ${z.num}${z.w?` (${z.w} g)`:''}`))}`);
 return bkJoin(parts)}
const bkEvText=t=>(t.evs||[]).map((ev,i)=>`${i?'Participo-vos, ainda, que':BK_PRE} o ${bkWho(ev)} ${t.k==='saida'?'recebeu em cautela':'restituiu'}${ev.hh?`, às ${bkHH(ev.hh)}${ev.dd?` do dia ${bkDate(ev.dd)}`:''}`:ev.dd?`, no dia ${bkDate(ev.dd)}`:''}, ${bkEvThings(ev)}${t.k==='entrada'&&ev.ok?', conferido e sem alteração':''}.`).join(' ');
function bkBody(s){s=String(s||'').replace(/\s+/g,' ').trim().replace(new RegExp('^'+BK_PRE+'\\s*','i'),'');if(!s)return'';if(/^[A-ZÁÉÍÓÚÂÊÔÃÕÇ][a-záéíóúâêôãõç]/.test(s))s=s.charAt(0).toLowerCase()+s.slice(1);return/[.!?]$/.test(s)?s:s+'.'}
function bkPara(t){
 if(t.k==='assuncao')return `${BK_PRE} assumimos o plantão do ${t.role} ${t.name} no horário regulamentar e com todas as ordens em vigor.`;
 if(t.k==='materiais')return `${BK_PRE} os materiais permanentes são: ${bkItems(t.items)}.`;
 if(t.k==='guarnicao')return `${BK_PRE} a guarnição de serviço está composta pelos servidores: ${bkPeople(t.people)}.`;

 if(t.k==='armamentos')return `${BK_PRE} os armamentos não letais são: ${bkItems(t.items,t.sprays||[])}.`;
 if(t.k==='saida'||t.k==='entrada')return bkEvText(t);
 if(t.k==='passagem')return `${BK_PRE} foi feita a passagem de serviço para o ${t.role} ${t.name} no horário regulamentar e com todas as ordens em vigor.`;
 return `${BK_PRE} ${bkBody(t.body)}`}
const bkHH=t=>{const [h,m]=t.split(':');return m==='00'?h+'h':h+'h'+m};
const bkDate=ds=>ds.slice(8)+'/'+ds.slice(5,7)+'/'+ds.slice(0,4);
const bkHead=e=>`Registro de Parte Diária do ${e.post}, do dia ${bkDate(e.d1)} ao dia ${bkDate(e.d2)} das ${bkHH(e.t1)} às ${bkHH(e.t2)}.`;
const bkMonth=['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
const bkFoot=e=>`${BK_CITY}, ${e.sd.slice(8)} de ${bkMonth[Number(e.sd.slice(5,7))-1]} de ${e.sd.slice(0,4)}.`;
function bkTopicText(e,t){return `${bkLabel(t.n,bkYear(e))}\n${bkTitle(t)}\n${bkPara(t)}`}
function bkAllText(e){return [bkHead(e),...e.topics.map(t=>bkTopicText(e,t)),`${bkFoot(e)}\nAssinatura: ${e.signer?'GCM '+e.signer:''}`].join('\n')}

/* ---------- vocabulário do livro: sugestões enquanto o agente escreve ---------- */
const BK_VOC=[[/\bviaturas?\b/i,'VTR','“viatura”'],[/\bordens? de servi[cç]o\b/i,'O.S','“ordem de serviço”'],[/\b(eu|me|meu|minha)\b/i,'este signatário','“eu / meu”'],[/\b(guardas?|guardas? municipais?)\b/i,'GCM','“guarda”'],[/\b(colegas?|agentes?)\b/i,'servidor(es)','“colega / agente”'],[/\b(quebrou|estragou|pifou)\b/i,'avaria','“quebrou / estragou”'],[/\b(carro|autom[oó]vel)\b/i,'VTR','“carro”'],[/\bhora extra\b/i,'de extra','“hora extra”']];
const bkHints=txt=>BK_VOC.filter(([re])=>re.test(txt)).map(([,use,said])=>`Vocabulário do livro: use ${use} no lugar de ${said}.`);

/* ---------- modelos de “Alteração de Serviço” (o texto pode ser editado à mão) ---------- */
const BK_ALT={
 troca:{l:'Troca de plantão',f:[['a','Servidor 1'],['b','Servidor 2'],['m','Memorando (opcional)']],t:f=>`houve troca de plantão entre os GCM's ${f.a||'…'} e ${f.b||'…'}${f.m?', memorando '+f.m:''}.`},
 falta:{l:'Falta de servidor',f:[['n','Servidor']],t:f=>`houve falta do servidor ${f.n||'…'}.`},
 extra:{l:'Servidor de extra',f:[['n','Servidor(es)']],t:f=>`houve servidor de extra: ${f.n||'…'}.`},
 avaria:{l:'Avaria em VTR',f:[['p','Prefixo da VTR'],['d','Descrição da avaria']],t:f=>`houve avaria na VTR ${f.p||'…'}${f.d?': '+f.d:''}.`},
 os:{l:'Cumprimento de O.S',f:[['n','Nº da O.S'],['d','Resumo (opcional)']],t:f=>`houve cumprimento de O.S ${f.n||'…'}${f.d?': '+f.d:''}.`},
 outra:{l:'Outra ocorrência',f:[],t:()=>''}};

/* ---------- lista (página Livro) ---------- */
let bkSearch='';
function bkSorted(){return [...(state.book||[])].sort((a,b)=>a.d1<b.d1?1:a.d1>b.d1?-1:(b.topics[0]?.n||0)-(a.topics[0]?.n||0))}
function renderBook(){
 if(!$('bkList'))return;const all=bkSorted(),year=new Date().getFullYear(),last=bkMax(year);
 $('bkNext').innerHTML=`<div class="bkn-l"><div class="label">Próximo tópico do livro</div><div class="bkn-v">${last?bkLabel(last+1,year).replace('Tópico ',''):'—'}</div><div class="sub">${last?`Último registrado no app: ${last}/${bkYY(year)}.`:'Ainda não há tópicos neste ano. No primeiro registro, informe o número do próximo tópico do livro.'}</div></div><div class="bk-nbtn"><button class="btn primary" id="bkNew">＋ Novo registro</button><button class="btn" id="bkPostoBtn">🏛 Cadastro do posto</button></div>`;
 const q=bkSearch.trim().toLowerCase();
 const list=all.filter(e=>!q||(bkHead(e)+' '+e.topics.map(bkPara).join(' ')).toLowerCase().includes(q));
 $('bkList').innerHTML=list.length?list.map(e=>{const first=e.topics[0],lastT=e.topics[e.topics.length-1],done=e.topics.filter(t=>t.done).length,y=bkYear(e);
  return `<div class="card bk-item" data-id="${esc(e.id)}"><div class="bk-it-h"><b>${fmtDate(e.d1)} ${bkHH(e.t1)} → ${fmtDate(e.d2)} ${bkHH(e.t2)}</b><span class="badge">${esc(e.post)}</span></div><div class="sub">${first?`Tópicos ${first.n}${lastT.n!==first.n?' a '+lastT.n:''}/${bkYY(y)} · ${e.topics.length} tópico(s)`:'Sem tópicos'}${e.topics.length?` · <span class="${done===e.topics.length?'bk-ok':''}">✓ ${done} de ${e.topics.length} passado(s) a limpo</span>`:''}</div><div class="s-actions"><button class="btn small primary" data-bk="view" data-id="${esc(e.id)}">👁 Visualizar</button><button class="btn small" data-bk="edit" data-id="${esc(e.id)}">Editar</button><button class="btn small" data-bk="dup" data-id="${esc(e.id)}">Novo a partir deste</button><button class="btn small danger" data-bk="del" data-id="${esc(e.id)}">Excluir</button></div></div>`}).join(''):`<div class="empty">${all.length?'Nenhum registro encontrado.':'Nenhum registro ainda. Toque em “Novo registro” para montar a parte diária do plantão.'}</div>`}

/* ---------- formulário ---------- */
let BF=null;
function bkBlank(){
 const L=state.settings.livro||{},t=new Date(),ds=isoDate(t),me=cleanName(state.settings.userName),po=bkPosto(L.post||'CESEC')||bkPostos()[0];
 return{id:null,post:po?po.name:(L.post||'CESEC'),d1:ds,t1:'07:00',d2:ds,t2:'07:00',sd:ds,signer:me,first:'',
  assuncao:{on:true,role:'GCM',name:L.assumeName||''},materiais:{on:true,items:po.perm.map(i=>({...i}))},
  arm:{on:true,items:po.nl.map(i=>({...i})),sprays:po.sprays.map(z=>({...z}))},saida:{on:false,evs:[]},entrada:{on:false,evs:[]},
  guarnicao:{on:true,people:[{role:'GCM',name:'',mat:''}]},alt:[],passagem:{on:true,role:'GCM',name:''}}}
function bkFromEntry(e){const f=bkBlank(),g=k=>e.topics.find(t=>t.k===k);
 Object.assign(f,{id:e.id,post:e.post,d1:e.d1,t1:e.t1,d2:e.d2,t2:e.t2,sd:e.sd,signer:e.signer,first:e.topics[0]?e.topics[0].n:''});
 const a=g('assuncao');f.assuncao=a?{on:true,role:a.role,name:a.name}:{on:false,role:'GCM',name:''};
 const m=g('materiais');f.materiais=m?{on:true,items:m.items.map(i=>({...i}))}:{on:false,items:[{q:1,n:''}]};
 const u=g('guarnicao');f.guarnicao=u?{on:true,people:u.people.map(p=>({mat:'',...p}))}:{on:false,people:[{role:'GCM',name:'',mat:''}]};
 const ar=g('armamentos');if(ar)f.arm={on:true,items:ar.items.map(i=>({...i})),sprays:(ar.sprays||[]).map(z=>({...z}))};else f.arm.on=false;
 const toEv=ev=>{const q=[];bkArmPlain(f).forEach(x=>{const m=ev.items.find(i=>i.n===x.i.n);q[x.idx]=m?m.q:0});const sp={};ev.sprays.forEach(z=>sp[z.num]={on:true,w:z.w});return{role:ev.role,name:ev.name,mat:ev.mat||'',hh:ev.hh||'',dd:ev.dd||'',q,sp}};
 const sa=g('saida'),en=g('entrada');f.saida=sa?{on:true,evs:sa.evs.map(toEv)}:{on:false,evs:[]};f.entrada=en?{on:true,evs:en.evs.map(toEv)}:{on:false,evs:[]};
 f.alt=e.topics.filter(t=>t.k==='alteracao').flatMap(t=>String(t.body||'').split(/\s*Participo-vos, ainda, que\s*/i).filter(Boolean).map(b=>({sub:'outra',f:{},body:b,edited:true})));
 const p=g('passagem');f.passagem=p?{on:true,role:p.role,name:p.name}:{on:false,role:'GCM',name:''};return f}
/* a partir de um plantão normal: preenche datas, horários e guarnição (grupamento) */
function bkApplyShift(f,s){const x=shiftInterval(s);f.d1=s.date;f.t1=s.start;f.d2=isoDate(new Date(x.end));f.t2=s.end;f.sd=f.d2;
 const me=cleanName(state.settings.userName).toLowerCase(),team=cleanTeam(s.team).filter(n=>n.toLowerCase()!==me);if(team.length)f.guarnicao.people=team.map(n=>{const a=bkAgent(n);return{role:'GCM',name:n,mat:a?a.mat:''}});
}
/* armamentos do formulário: itens e sprays vigentes */
const bkArmSprays=f=>f.arm.sprays.map(z=>({num:bkNum(z.num),w:bkW(z.w)})).filter(z=>z.num);
const bkArmItems=f=>f.arm.items.map(i=>i.sp?{sp:1}:{q:bkQ(i.q),n:bkStr(i.n,60)}).filter(i=>i.sp||i.n);
const bkArmPlain=f=>f.arm.items.map((i,idx)=>({i,idx})).filter(x=>!x.i.sp&&bkStr(x.i.n,60));
function bkEvOf(f,ev){const spr=bkArmSprays(f);
 return{role:ev.role,name:bkStr(ev.name,60),mat:bkStr(ev.mat,12),hh:BK_TM.test(ev.hh||'')?ev.hh:'',dd:/^\d{4}-\d{2}-\d{2}$/.test(ev.dd||'')?ev.dd:'',items:bkArmPlain(f).map(x=>({n:bkStr(x.i.n,60),q:bkQ((ev.q||[])[x.idx])})).filter(i=>i.q>0),
  sprays:spr.filter(z=>ev.sp&&ev.sp[z.num]&&ev.sp[z.num].on).map(z=>{const st=ev.sp[z.num];return{num:z.num,w:bkW(st.w!==undefined?st.w:z.w)}}),ok:false}}
function bkSaidaW(f){const m={};const spr=bkArmSprays(f);spr.forEach(z=>m[z.num]=z.w);if(f.saida.on)f.saida.evs.forEach(ev=>bkEvOf(f,ev).sprays.forEach(z=>{m[z.num]=z.w}));return m}
function bkTopicsOf(f){ /* lista ordenada de tópicos a partir do formulário */
 const out=[];
 if(f.assuncao.on)out.push({k:'assuncao',role:f.assuncao.role,name:bkStr(f.assuncao.name,60)});
 if(f.guarnicao.on)out.push({k:'guarnicao',people:f.guarnicao.people.map(p=>({role:p.role,name:bkStr(p.name,60),mat:bkStr(p.mat,12)})).filter(p=>p.name)});
 if(f.materiais.on)out.push({k:'materiais',items:f.materiais.items.map(i=>({q:bkQ(i.q),n:bkStr(i.n,60)})).filter(i=>i.n)});
 if(f.arm.on)out.push({k:'armamentos',items:bkArmItems(f),sprays:bkArmSprays(f)});
 if(f.saida.on){const evs=f.saida.evs.map(ev=>bkEvOf(f,ev)).filter(ev=>ev.name);if(evs.length)out.push({k:'saida',evs})}
 const alts=f.alt.map(a=>bkBody(a.body)).filter(Boolean);
 if(alts.length)out.push({k:'alteracao',body:[alts[0],...alts.slice(1).map(b=>'Participo-vos, ainda, que '+b)].join(' ')});
 if(f.entrada.on){const sw=bkSaidaW(f),evs=f.entrada.evs.map(ev=>{const o=bkEvOf(f,ev);o.ok=o.sprays.every(z=>!(z.num in sw)||sw[z.num]===z.w);return o}).filter(ev=>ev.name);if(evs.length)out.push({k:'entrada',evs})}
 if(f.passagem.on)out.push({k:'passagem',role:f.passagem.role,name:bkStr(f.passagem.name,60)});
 return out}
/* diferenças em relação ao cadastro do posto (e da entrada em relação à saída) → sugestões para a Alteração de Serviço */
function bkDiffs(f){const out=[],po=bkPosto(f.post);if(!po)return out;
 const cmp=(list,ref)=>{const cur=new Map();list.forEach(i=>{if(i.n)cur.set(i.n.toLowerCase(),i)});for(const r of ref){if(r.sp||!r.n)continue;const c=cur.get(r.n.toLowerCase()),q=c?bkQ(c.q):0;if(q!==r.q)out.push(`houve alteração no quantitativo de ${r.n}, constando ${q} em vez de ${r.q}.`)}};
 if(f.materiais.on)cmp(f.materiais.items,po.perm);
 if(f.arm.on){cmp(f.arm.items.filter(i=>!i.sp),po.nl);const cur=bkArmSprays(f);
  for(const r of po.sprays){const c=cur.find(z=>z.num===r.num);if(!c)out.push(`o Spray de Pimenta nº ${r.num} não consta entre os armamentos não letais do posto.`);else if(c.w!==''&&r.w!==''&&c.w!==r.w)out.push(`houve alteração no peso do Spray de Pimenta nº ${r.num}, que passou de ${r.w} g para ${c.w} g.`)}}
 if(f.entrada.on){const sw=bkSaidaW(f);f.entrada.evs.forEach(ev=>bkEvOf(f,ev).sprays.forEach(z=>{if(z.num in sw&&sw[z.num]!==''&&z.w!==''&&sw[z.num]!==z.w)out.push(`o Spray de Pimenta nº ${z.num} foi restituído com peso de ${z.w} g, diferente dos ${sw[z.num]} g da saída.`)}))}
 return[...new Set(out)]}
const bkMissingDiffs=f=>{const have=f.alt.map(a=>bkBody(a.body));return bkDiffs(f).filter(d=>!have.includes(bkBody(d)))};
/* armamentos que saíram e não voltaram */
function bkPending(f){if(!f.saida.on)return[];const out=[],ret={q:{},sp:new Set()};
 if(f.entrada.on)f.entrada.evs.forEach(ev=>{const o=bkEvOf(f,ev);o.items.forEach(i=>ret.q[i.n]=(ret.q[i.n]||0)+i.q);o.sprays.forEach(z=>ret.sp.add(z.num))});
 const take={q:{},sp:new Set()};f.saida.evs.forEach(ev=>{const o=bkEvOf(f,ev);o.items.forEach(i=>take.q[i.n]=(take.q[i.n]||0)+i.q);o.sprays.forEach(z=>take.sp.add(z.num))});
 for(const n in take.q){const d=take.q[n]-(ret.q[n]||0);if(d>0)out.push(`${d} ${n}`)}
 for(const num of take.sp)if(!ret.sp.has(num))out.push(`Spray de Pimenta nº ${num}`);
 return out}
const bkOpt=(v,cur)=>`<option${v===cur?' selected':''}>${v}</option>`;
const bkRoleSel=(path,cur)=>`<select data-f="${path}" class="bk-role" aria-label="GCM ou AVCM">${bkOpt('GCM',cur)}${bkOpt('AVCM',cur)}</select>`;
function bkDraw(){
 const f=BF,year=Number((f.sd||'').slice(0,4))||new Date().getFullYear(),first=Number(f.first)||0;let n=first;
 const num=()=>first?`<span class="bk-num">${bkLabel(n++,year)}</span>`:`<span class="bk-num off">Tópico ?/${bkYY(year)}</span>`;
 const tsw=(k,t)=>`<label class="bk-tog"><input type="checkbox" data-f="${k}.on" ${f[k].on?'checked':''}> ${t}</label>`;
 const names=[...new Set([...bkPostos().flatMap(p=>p.agentes.map(a=>a.name)),...(state.book||[]).flatMap(e=>e.topics.flatMap(t=>t.people?t.people.map(p=>p.name):t.name?[t.name]:[])),...state.shifts.flatMap(s=>cleanTeam(s.team))])].slice(0,60);
 const mats=[...new Set([...(state.book||[]).flatMap(e=>e.topics.flatMap(t=>t.items?t.items.map(i=>i.n):[]))])];
 const matSug=['Rádio de Comunicação Externa','Clip','Capas de Chuva','Carregador','Bateria','Balança de Precisão'].filter(x=>!mats.includes(x));
 const head=`<div class="bk-sec"><h3>Cabeçalho</h3><div class="form-layout">
  ${state.shifts.some(s=>s.type==='normal')?`<div class="form-group full"><label for="bkShift">Preencher a partir de um plantão</label><select id="bkShift"><option value="">— escolher —</option>${sortedShifts(state.shifts.filter(s=>s.type==='normal'&&!isCededShift(s)),true).slice(0,14).map(s=>`<option value="${esc(s.id)}">${fmtDate(s.date)} ${s.start}–${s.end}${s.location?' · '+esc(s.location):''}</option>`).join('')}</select><span class="hint">Traz datas, horários e a guarnição do plantão.</span></div>`:''}
  <div class="form-group full"><label for="bkPost">Posto</label><input id="bkPost" data-f="post" type="text" maxlength="40" value="${esc(f.post)}" autocomplete="off"><span class="hint">Ex.: CESEC. Fica salvo para os próximos registros.</span></div>
  <div class="form-group"><label for="bkD1">Do dia</label><input id="bkD1" data-f="d1" type="date" value="${f.d1}"></div><div class="form-group"><label for="bkT1">Das</label><input id="bkT1" data-f="t1" type="time" value="${f.t1}"></div>
  <div class="form-group"><label for="bkD2">Ao dia</label><input id="bkD2" data-f="d2" type="date" value="${f.d2}"></div><div class="form-group"><label for="bkT2">Às</label><input id="bkT2" data-f="t2" type="time" value="${f.t2}"></div>
  <div class="form-group full"><label for="bkFirst">Número do 1º tópico deste registro</label><input id="bkFirst" data-f="first" type="number" min="1" max="99999" inputmode="numeric" value="${f.first}"><span class="hint" id="bkFirstHint"></span></div></div></div>`;
 const assun=`<div class="bk-sec"><div class="bk-sh">${f.assuncao.on?num():''}<h3>Assunção de Serviço</h3>${tsw('assuncao','incluir')}</div>${f.assuncao.on?`<div class="form-layout"><div class="form-group full"><label>Assumimos o plantão do</label><div class="bk-row">${bkRoleSel('assuncao.role',f.assuncao.role)}<input data-f="assuncao.name" type="text" maxlength="60" list="bkNames" placeholder="Nome de quem passou o plantão" value="${esc(f.assuncao.name)}" autocomplete="off"></div></div></div>`:''}</div>`;
 const gua=`<div class="bk-sec"><div class="bk-sh">${f.guarnicao.on?num():''}<h3>Guarnição de Serviço</h3>${tsw('guarnicao','incluir')}</div>${f.guarnicao.on?`<div class="bk-list">${f.guarnicao.people.map((p,i)=>`<div class="bk-row">${bkRoleSel(`guarnicao.people.${i}.role`,p.role)}<input data-f="guarnicao.people.${i}.name" type="text" maxlength="60" list="bkNames" placeholder="Nome de guerra" value="${esc(p.name)}" autocomplete="off"><input class="bk-mat" data-f="guarnicao.people.${i}.mat" type="text" maxlength="12" inputmode="numeric" placeholder="Mat." aria-label="Matrícula" value="${esc(p.mat||'')}" autocomplete="off"><button type="button" class="icon-btn" data-bf="rm" data-g="guarnicao.people" data-i="${i}" aria-label="Remover">×</button></div>`).join('')}</div><button type="button" class="btn small" data-bf="add" data-g="guarnicao.people">＋ Servidor</button>`:''}</div>`;
 const mat=`<div class="bk-sec"><div class="bk-sh">${f.materiais.on?num():''}<h3>Materiais Permanentes</h3>${tsw('materiais','incluir')}</div>${f.materiais.on?`<div class="bk-list">${f.materiais.items.map((it,i)=>`<div class="bk-row"><input class="bk-q" data-f="materiais.items.${i}.q" type="number" min="0" max="999" inputmode="numeric" value="${it.q}" aria-label="Quantidade"><input data-f="materiais.items.${i}.n" type="text" maxlength="60" list="bkMats" placeholder="Material (ex.: Tonfas)" value="${esc(it.n)}" autocomplete="off"><button type="button" class="icon-btn" data-bf="rm" data-g="materiais.items" data-i="${i}" aria-label="Remover">×</button></div>`).join('')}</div><button type="button" class="btn small" data-bf="add" data-g="materiais.items">＋ Material</button><div class="hint">A lista fica salva e já vem preenchida no próximo registro.</div>`:''}</div>`;
const armRows=f.arm.items.map((it,i)=>it.sp?'':`<div class="bk-row"><input class="bk-q" data-f="arm.items.${i}.q" type="number" min="0" max="999" inputmode="numeric" value="${it.q}" aria-label="Quantidade"><input data-f="arm.items.${i}.n" type="text" maxlength="60" placeholder="Armamento" value="${esc(it.n)}" autocomplete="off"><button type="button" class="icon-btn" data-bf="rm" data-g="arm.items" data-i="${i}" aria-label="Remover">×</button></div>`).join('');
 const sprRows=f.arm.items.some(i=>i.sp)?`<div class="bk-spr"><div class="label">Sprays de Pimenta Numerados (nº e peso)</div>${f.arm.sprays.map((z,i)=>`<div class="bk-row"><span class="bk-no">nº</span><input class="bk-q" data-f="arm.sprays.${i}.num" type="text" maxlength="8" placeholder="01" value="${esc(z.num)}" aria-label="Número do spray" autocomplete="off"><input class="bk-q" data-f="arm.sprays.${i}.w" type="number" min="0" step="any" inputmode="decimal" placeholder="peso" value="${z.w===''?'':z.w}" aria-label="Peso em gramas"><span class="bk-no">g</span><button type="button" class="icon-btn" data-bf="rm" data-g="arm.sprays" data-i="${i}" aria-label="Remover spray">×</button></div>`).join('')}<button type="button" class="btn small" data-bf="addspray">＋ Spray</button></div>`:'';
 const arm=`<div class="bk-sec"><div class="bk-sh">${f.arm.on?num():''}<h3>Armamentos Não Letais</h3>${tsw('arm','incluir')}</div>${f.arm.on?`<div class="bk-list">${armRows}</div><button type="button" class="btn small" data-bf="add" data-g="arm.items">＋ Armamento</button>${sprRows}<div class="hint">Vem do cadastro do posto. Se algo mudar (quantidade ou peso), o app sugere lançar na Alteração de Serviço.</div>`:''}</div>`;
 const plain=bkArmPlain(f),spr=bkArmSprays(f);
 const evBlock=(k,txt)=>{const sec=f[k];return `<div class="bk-sec"><div class="bk-sh">${sec.on?num():''}<h3>${bkTitle({k,evs:sec.evs})}</h3>${tsw(k,'incluir')}</div>${sec.on?`${sec.evs.map((ev,i)=>`<div class="bk-ev"><div class="bk-row">${bkRoleSel(`${k}.evs.${i}.role`,ev.role)}<input data-f="${k}.evs.${i}.name" type="text" maxlength="60" list="bkNames" placeholder="Nome de guerra" value="${esc(ev.name)}" autocomplete="off"></div><div class="bk-row"><input class="bk-mat" data-f="${k}.evs.${i}.mat" type="text" maxlength="12" inputmode="numeric" placeholder="Mat." aria-label="Matrícula" value="${esc(ev.mat||'')}" autocomplete="off"><input class="bk-dd" data-f="${k}.evs.${i}.dd" type="date" value="${esc(ev.dd||'')}" aria-label="Dia"><input class="bk-hh" data-f="${k}.evs.${i}.hh" type="time" value="${esc(ev.hh||'')}" aria-label="Horário"><button type="button" class="icon-btn" data-bf="rm" data-g="${k}.evs" data-i="${i}" aria-label="Remover">×</button></div>
   <div class="bk-evq">${plain.map(x=>`<label>${esc(x.i.n)}<input data-f="${k}.evs.${i}.q.${x.idx}" type="number" min="0" max="${bkQ(x.i.q)}" inputmode="numeric" value="${(ev.q||[])[x.idx]||''}" placeholder="0"></label>`).join('')}</div>
   ${spr.length?`<div class="bk-evs">${spr.map(z=>{const st=(ev.sp||{})[z.num],on=st&&st.on;return `<span class="bk-sp"><label class="bk-tog"><input type="checkbox" data-f="${k}.evs.${i}.sp.${z.num}.on" ${on?'checked':''}> Spray nº ${esc(z.num)}</label>${on?`<input class="bk-q" data-f="${k}.evs.${i}.sp.${z.num}.w" type="number" min="0" step="any" inputmode="decimal" placeholder="g" aria-label="Peso em gramas" value="${st.w!==undefined?(st.w===''?'':st.w):(z.w===''?'':z.w)}">`:''}</span>`}).join('')}</div>`:''}</div>`).join('')}<button type="button" class="btn small" data-bf="addev" data-g="${k}.evs">＋ ${k==='saida'?'Saída':'Entrada'}</button><div class="hint">${txt}</div>`:''}</div>`};
 const sai=evBlock('saida','Um tópico só, com todos os agentes que acautelaram. Mais de um agente vira “Participo-vos, ainda, que…”.');
 const dfs=bkMissingDiffs(f);
 const dbox=`<div class="bk-sec bk-diff" id="bkDiff"${dfs.length?'':' hidden'}><b>Mudança em relação ao cadastro</b><ul>${dfs.map(d=>`<li>${esc(d)}</li>`).join('')}</ul><button type="button" class="btn small" data-bf="adddiff">Lançar na Alteração de Serviço</button></div>`;
 const alts=f.alt.map((a,i)=>{const def=BK_ALT[a.sub];return `<div class="bk-sec bk-alt"><div class="bk-sh">${i===0?num():'<span class="bk-num off">continuação</span>'}<h3>${i===0?'Alteração de Serviço':'Participo-vos, ainda, que…'}</h3><button type="button" class="icon-btn" data-bf="rm" data-g="alt" data-i="${i}" aria-label="Remover alteração">×</button></div>
  <div class="seg bk-chips">${Object.entries(BK_ALT).map(([k,v])=>`<button type="button" class="chip${a.sub===k?' on':''}" data-bf="sub" data-i="${i}" data-s="${k}">${v.l}</button>`).join('')}</div>
  ${def.f.length?`<div class="form-layout">${def.f.map(([id,l])=>`<div class="form-group"><label>${l}</label><input data-f="alt.${i}.f.${id}" type="text" maxlength="80" ${id==='a'||id==='b'||id==='n'?'list="bkNames"':''} value="${esc(a.f[id]||'')}" autocomplete="off"></div>`).join('')}</div>`:''}
  <div class="form-group"><label>${BK_PRE} …</label><textarea data-f="alt.${i}.body" rows="3" maxlength="1500" placeholder="houve …">${esc(a.body)}</textarea><span class="hint">Cada relato em um tópico separado. Pode editar o texto à mão.</span><div class="hint warn bk-voc">${bkHints(a.body).map(esc).join('<br>')}</div></div></div>`}).join('');
 const pas=`<div class="bk-sec"><div class="bk-sh">${f.passagem.on?num():''}<h3>Passagem de Serviço</h3>${tsw('passagem','incluir')}</div>${f.passagem.on?`<div class="form-layout"><div class="form-group full"><label>Passagem de serviço feita para o</label><div class="bk-row">${bkRoleSel('passagem.role',f.passagem.role)}<input data-f="passagem.name" type="text" maxlength="60" list="bkNames" placeholder="Nome de quem assume" value="${esc(f.passagem.name)}" autocomplete="off"></div></div></div>`:''}</div>`;
 const foot=`<div class="bk-sec"><h3>Rodapé</h3><div class="form-layout"><div class="form-group"><label for="bkSd">${BK_CITY}, em</label><input id="bkSd" data-f="sd" type="date" value="${f.sd}"></div><div class="form-group"><label for="bkSigner">Assinatura (GCM)</label><input id="bkSigner" data-f="signer" type="text" maxlength="60" value="${esc(f.signer)}" autocomplete="off"></div></div></div>`;
 const ent=evBlock('entrada','Informe o que foi restituído. O peso vem preenchido: altere só se mudou.');
 $('bkFormBody').innerHTML=head+assun+gua+mat+arm+sai+dbox+alts+`<div class="bk-add"><button type="button" class="btn small" data-bf="addalt">＋ Alteração de Serviço</button></div>`+ent+pas+foot+`<datalist id="bkNames">${names.map(x=>`<option value="${esc(x)}">`).join('')}</datalist><datalist id="bkMats">${[...mats,...matSug].map(x=>`<option value="${esc(x)}">`).join('')}</datalist>`;
 bkHint()}
function bkUpdDiff(){const b=$('bkDiff');if(!b)return;const d=bkMissingDiffs(BF);b.hidden=!d.length;b.querySelector('ul').innerHTML=d.map(x=>`<li>${esc(x)}</li>`).join('')}
function bkHint(){const el=$('bkFirstHint');if(!el)return;const f=BF,year=Number((f.sd||'').slice(0,4))||new Date().getFullYear(),exp=bkMax(year,f.id)+1,hasPrev=bkMax(year,f.id)>0;
 el.className='hint';el.textContent=hasPrev?`Pela sequência, o próximo é ${exp}/${bkYY(year)}. Altere só se outro servidor já escreveu tópicos no livro.`:'Primeiro registro do ano no app: confira no livro o número do último tópico escrito e informe o próximo.'}
function bkSet(path,val){const p=path.split('.');let o=BF;for(let i=0;i<p.length-1;i++){if(o[p[i]]==null)o[p[i]]={};o=o[p[i]]}const k=p[p.length-1];
 if(typeof o[k]==='boolean')o[k]=!!val;else o[k]=val}
function bkAltSync(i){const a=BF.alt[i],d=BK_ALT[a.sub];if(!a.edited&&d.f.length)a.body=d.t(a.f)}
function openBookForm(id,preset){
 const ex=id?(state.book||[]).find(e=>e.id===id):null;BF=ex?bkFromEntry(ex):bkBlank();
 if(!ex){const year=new Date().getFullYear();BF.first=bkNext(year);if(preset)Object.assign(BF,preset)
  /* sugere o plantão normal mais recente que já começou */
  const cur=sortedShifts(state.shifts.filter(s=>s.type==='normal'&&!isCededShift(s)&&shiftInterval(s).start<=Date.now()),true)[0];if(cur&&!preset)bkApplyShift(BF,cur);BF.first=bkNext(Number(BF.sd.slice(0,4)))}
 const close=openModal(`<div class="modal-head"><h2>📖 ${ex?'Editar registro':'Novo registro'} do livro</h2><button class="icon-btn" id="bkClose" aria-label="Fechar">×</button></div>
 <div class="hint" style="margin-bottom:10px">O app monta o texto com o vocabulário do livro. Depois é só visualizar e passar a limpo, respeitando a margem.</div><form id="bkForm" novalidate><div id="bkFormBody"></div>
 <div class="form-actions"><button class="btn primary" type="submit" data-after="view">Salvar e visualizar</button><button class="btn" type="submit" data-after="list">Salvar</button><button class="btn" type="button" id="bkCancel">Cancelar</button></div></form>`);
 bkDraw();$('bkClose').onclick=close;$('bkCancel').onclick=close;
 const form=$('bkForm');
 form.addEventListener('input',e=>{const t=e.target;if(t.id==='bkShift')return;const p=t.dataset.f;if(!p)return;
  if(t.type==='checkbox')return;
  bkSet(p,t.type==='number'?t.value:t.value);
  const m=p.match(/^alt\.(\d+)\.(f\..+|body)$/);if(m){const i=Number(m[1]);if(m[2]==='body'){BF.alt[i].edited=true;t.closest('.bk-alt').querySelector('.bk-voc').innerHTML=bkHints(t.value).map(esc).join('<br>')}else{bkAltSync(i);const ta=t.closest('.bk-alt').querySelector('textarea');ta.value=BF.alt[i].body;t.closest('.bk-alt').querySelector('.bk-voc').innerHTML=bkHints(ta.value).map(esc).join('<br>')}}
  if(p==='sd'||p==='first'||p==='d2')bkHint();bkUpdDiff() });
 form.addEventListener('change',e=>{const t=e.target;
  if(t.id==='bkShift'){const s=state.shifts.find(x=>x.id===t.value);if(s){bkApplyShift(BF,s);if(!ex)BF.first=bkNext(Number(BF.sd.slice(0,4)));bkDraw()}return}
  const p=t.dataset.f;if(!p)return;
  if(t.type==='checkbox'){bkSet(p,t.checked);const mm=p.match(/^(saida|entrada)\.on$/);if(mm&&t.checked&&!BF[mm[1]].evs.length)BF[mm[1]].evs.push({role:'GCM',name:'',mat:'',hh:'',dd:mm[1]==='saida'?BF.d1:BF.d2,q:[],sp:{}});
   const ms=p.match(/^(saida|entrada)\.evs\.(\d+)\.sp\.([^.]+)\.on$/);if(ms&&t.checked){const z=BF.arm.sprays.find(x=>bkNum(x.num)===ms[3]),st=BF[ms[1]].evs[Number(ms[2])].sp[ms[3]];if(z&&st.w===undefined)st.w=z.w}
   bkDraw();return}
  const mn=p.match(/^(.*)\.name$/);if(mn&&!/^(assuncao|passagem)$/.test(mn[1])){const a=bkAgent(t.value),mp=mn[1]+'.mat',cur=mp.split('.').reduce((o,k)=>o&&o[k],BF);if(a&&!cur){bkSet(mp,a.mat);const mi=t.closest('.bk-row').querySelector('[data-f="'+mp+'"]');if(mi)mi.value=a.mat}}
  if(/^f\./.test(p)===false&&(p==='post')){const po=bkPosto(t.value);if(po&&confirm(`Carregar os materiais e armamentos cadastrados do posto ${po.name}?`)){BF.post=po.name;BF.materiais.items=po.perm.map(i=>({...i}));BF.arm.items=po.nl.map(i=>({...i}));BF.arm.sprays=po.sprays.map(z=>({...z}));bkDraw();return}}
  bkUpdDiff();
  if(p==='sd'||p==='first'||p==='d2'||p==='d1'){if(p==='d2'&&BF.sd<BF.d2)BF.sd=BF.d2;bkDraw()}});
 form.addEventListener('click',e=>{const b=e.target.closest('[data-bf]');if(!b)return;const a=b.dataset.bf,g=b.dataset.g,i=Number(b.dataset.i);
  const arr=g?g.split('.').reduce((o,k)=>o[k],BF):null;
  if(a==='add'){arr.push(g==='materiais.items'||g==='arm.items'?{q:1,n:''}:{role:'GCM',name:'',mat:''});bkDraw()}
  else if(a==='addspray'){BF.arm.sprays.push({num:'',w:''});bkDraw()}
  else if(a==='addev'){arr.push({role:'GCM',name:'',mat:'',hh:'',dd:g==='saida.evs'?BF.d1:BF.d2,q:[],sp:{}});bkDraw()}
  else if(a==='adddiff'){const have=BF.alt.map(x=>bkBody(x.body));bkMissingDiffs(BF).forEach(d=>BF.alt.push({sub:'outra',f:{},body:d,edited:true}));bkDraw()}
  else if(a==='rm'){if(g==='alt'||g==='arm.sprays'||g==='arm.items'||/\.evs$/.test(g)||arr.length>1){arr.splice(i,1);bkDraw()}else toast('Mantenha ao menos um item ou desmarque “incluir”.')}
  else if(a==='addalt'){BF.alt.push({sub:'outra',f:{},body:'',edited:false});bkDraw()}
  else if(a==='sub'){const al=BF.alt[i];al.sub=b.dataset.s;al.f={};al.edited=false;if(al.sub!=='outra')al.body=BK_ALT[al.sub].t(al.f);bkDraw()}});
 form.addEventListener('submit',e=>{e.preventDefault();const after=e.submitter&&e.submitter.dataset.after;bkSave(close,after)})}

function bkSave(close,after){
 const f=BF,ex=f.id?(state.book||[]).find(e=>e.id===f.id):null,year=Number((f.sd||'').slice(0,4));
 const err=m=>{toast(m);return false};
 if(!bkStr(f.post,40))return err('Informe o posto (ex.: CESEC).');
 if(!f.d1||!f.d2||!f.t1||!f.t2||!f.sd)return err('Preencha as datas e os horários.');
 if(f.d1+f.t1>=f.d2+f.t2)return err('O término precisa ser depois do início.');
 const first=Math.round(Number(f.first));if(!(first>=1))return err('Informe o número do 1º tópico.');
 if(f.assuncao.on&&!bkStr(f.assuncao.name,60))return err('Assunção: informe o nome de quem passou o plantão.');
 if(f.materiais.on&&!f.materiais.items.some(i=>bkStr(i.n,60)))return err('Materiais: informe ao menos um material.');
 if(f.guarnicao.on&&!f.guarnicao.people.some(p=>bkStr(p.name,60)))return err('Guarnição: informe ao menos um servidor.');

 if(f.arm.on){const ns=bkArmSprays(f).map(z=>z.num);if(new Set(ns).size!==ns.length)return err('Armamentos: há dois sprays com o mesmo número.');if(f.arm.sprays.some(z=>!bkNum(z.num)))return err('Armamentos: informe o número de cada spray.')}
 for(const [k,tt] of [['saida','Saída'],['entrada','Entrada']])if(f[k].on)for(const ev of f[k].evs){if(!bkStr(ev.name,60))return err(`${tt} de armamento: informe o nome do agente.`);const o=bkEvOf(f,ev);if(!o.dd)return err(`${tt} de armamento: informe o dia (${k==='saida'?'em que foi acautelado':'da devolução'}).`);if(!o.items.length&&!o.sprays.length)return err(`${tt} de armamento: informe o que ${k==='saida'?'foi acautelado':'foi restituído'} por ${o.name}.`)}
 if(f.passagem.on&&!bkStr(f.passagem.name,60))return err('Passagem: informe o nome de quem assume.');
 for(const a of f.alt)if(!bkBody(a.body))return err('Há uma Alteração de Serviço sem texto. Preencha ou remova.');
 if(f.alt.some(a=>/…|\[/.test(a.body))&&!confirm('Há “…” no texto de uma Alteração de Serviço (campo não preenchido). Salvar assim mesmo?'))return false;

 const pend=bkPending(f);if(pend.length&&f.passagem.on&&!confirm(`Ainda constam em cautela: ${pend.join(', ')}.\n\nNão há Entrada registrada para ${pend.length>1?'eles':'ele'}. Salvar mesmo assim?`))return false;
 const miss=bkMissingDiffs(f);if(miss.length&&confirm(`Há mudança em relação ao cadastro:\n\n• ${miss.join('\n• ')}\n\nLançar também na Alteração de Serviço?`))miss.forEach(d=>f.alt.push({sub:'outra',f:{},body:d,edited:true}));
 const topics=bkTopicsOf(f);if(!topics.length)return err('Inclua ao menos um tópico.');
 topics.forEach((t,i)=>{t.n=first+i;t.done=false});
 /* números não podem repetir os de outro registro do mesmo ano */
 const used=new Set();for(const e of state.book||[])if(e.id!==f.id&&bkYear(e)===year)e.topics.forEach(t=>used.add(t.n));
 const clash=topics.find(t=>used.has(t.n));if(clash)return err(`O tópico ${clash.n}/${bkYY(year)} já existe em outro registro. Ajuste o número do 1º tópico.`);
 const exp=bkMax(year,f.id)+1;
 if(!ex&&first!==exp&&bkMax(year)>0&&!confirm(`Pela sequência, o próximo tópico seria ${exp}/${bkYY(year)}, mas este registro começa em ${first}/${bkYY(year)}.\n\nO livro exige sequência correta. Salvar mesmo assim?`))return false;
 if(ex)topics.forEach((t,i)=>{const o=ex.topics.find(x=>x.k===t.k&&x.n===t.n);if(o&&JSON.stringify({...o,done:0})===JSON.stringify({...t,done:0}))t.done=o.done});
 const rec={id:f.id||uid(),ts:ex?ex.ts:Date.now(),post:bkStr(f.post,40),d1:f.d1,t1:f.t1,d2:f.d2,t2:f.t2,sd:f.sd,signer:bkStr(f.signer,60),topics};
 state.book=[...(state.book||[]).filter(e=>e.id!==rec.id),rec];
 const mt=f.materiais.items.map(i=>({q:Math.max(0,Math.round(Number(i.q))||0),n:bkStr(i.n,60)})).filter(i=>i.n);
 state.settings.livro={...(state.settings.livro||{}),post:rec.post,materiais:mt.length?mt:(state.settings.livro&&state.settings.livro.materiais)||[],assumeName:f.assuncao.on?bkStr(f.assuncao.name,60):(state.settings.livro&&state.settings.livro.assumeName)||''};
 if(!save())return false;close();renderAll();toast(`Registro salvo: tópicos ${topics[0].n} a ${topics[topics.length-1].n}/${bkYY(year)}.`);
 if(after==='view')openBookView(rec.id);return true}

/* ---------- visualização para passar a limpo ---------- */
let bkFont=19;
function bkRuns(e){const y=bkYear(e);
 return `<div class="bk-l bk-hd">${esc(bkHead(e))}</div>${e.topics.map(t=>`<div class="bk-run${t.done?' is-done':''}"><div class="bk-l bk-tn">${esc(bkLabel(t.n,y))}</div><div class="bk-l bk-tt">${esc(bkTitle(t))}</div><div class="bk-l">${esc(bkPara(t))}</div></div>`).join('')}<div class="bk-l bk-foot">${esc(bkFoot(e))}</div>`}
function bkPaper(e){
 return `<div class="bk-paper" style="font-size:${bkFont}px"><div class="bk-margin-tip">⚠ Trace a margem do livro antes de escrever (3 cm em cima e à esquerda, 2 cm embaixo e à direita). Escreva em sequência: pode passar para a linha de baixo, mas não deixe linha em branco.</div>
 <div class="bk-flow">${bkRuns(e)}</div><div class="bk-sig">Assinatura do servidor que fez o relato no livro${e.signer?`: <b>GCM ${esc(e.signer)}</b>`:''}</div></div>
 <div class="bk-ctl"><div class="bk-ac"><span>Cabeçalho</span><button type="button" class="btn small" data-bv="copy-head">Copiar</button></div>${e.topics.map((t,i)=>`<div class="bk-ac${t.done?' is-done':''}"><span>${esc(bkLabel(t.n,bkYear(e)))} · ${esc(bkTitle(t))}</span><button type="button" class="btn small" data-bv="copy" data-i="${i}">Copiar</button><label class="bk-done"><input type="checkbox" data-bv="done" data-i="${i}" ${t.done?'checked':''}> Já passei a limpo</label></div>`).join('')}</div>`}
/* Contrato: #modalRoot persiste entre aberturas (só o innerHTML troca) — os listeners do "Passar a limpo"
   são registrados UMA vez e leem o registro corrente de bkViewId. Registrar a cada abertura acumulava
   handlers com ids antigos (marcava tópico de outro registro, imprimia N vezes). */
let bkViewId=null,bkViewBound=false;
function bkViewRedraw(){const cur=(state.book||[]).find(x=>x.id===bkViewId),body=$('bvBody');if(cur&&body)body.innerHTML=bkPaper(cur)}
function bkViewBind(){
 if(bkViewBound)return;
 const root=$('modalRoot');if(!root)return;bkViewBound=true;
 root.addEventListener('click',async ev=>{const b=ev.target.closest('[data-bv]');if(!b||b.type==='checkbox'||!$('bvBody'))return;const a=b.dataset.bv,cur=(state.book||[]).find(x=>x.id===bkViewId);if(!cur)return;
  const cp=async t=>{const ok=await copyText(t);toast(ok?'Copiado.':'Não foi possível copiar. Segure o texto para selecionar.')};
  if(a==='smaller'){bkFont=Math.max(14,bkFont-2);bkViewRedraw()}else if(a==='bigger'){bkFont=Math.min(30,bkFont+2);bkViewRedraw()}
  else if(a==='copy-all')cp(bkAllText(cur));else if(a==='copy-head')cp(bkHead(cur));else if(a==='copy')cp(bkTopicText(cur,cur.topics[Number(b.dataset.i)]));
  else if(a==='print')bkPrint(cur)});
 root.addEventListener('change',ev=>{const b=ev.target.closest('input[data-bv="done"]');if(!b||!$('bvBody'))return;const cur=(state.book||[]).find(x=>x.id===bkViewId);if(!cur||!cur.topics[Number(b.dataset.i)])return;cur.topics[Number(b.dataset.i)].done=b.checked;save();bkViewRedraw();renderBook()})}
function openBookView(id){
 const e=(state.book||[]).find(x=>x.id===id);if(!e)return;
 const close=openModal(`<div class="modal-head"><h2>👁 Passar a limpo</h2><button class="icon-btn" id="bvClose" aria-label="Fechar">×</button></div>
 <div class="bv-bar"><button class="btn small" data-bv="smaller" aria-label="Diminuir letra">A−</button><button class="btn small" data-bv="bigger" aria-label="Aumentar letra">A+</button><button class="btn small" data-bv="copy-all">Copiar tudo</button><button class="btn small" data-bv="print">Imprimir</button></div>
 <div id="bvBody">${bkPaper(e)}</div>
 <div class="form-actions"><button class="btn" id="bvEdit">Editar</button><button class="btn" id="bvOk">Fechar</button></div>`);
 bkViewId=id;bkViewBind();
 $('bvClose').onclick=close;$('bvOk').onclick=close;$('bvEdit').onclick=()=>{close();openBookForm(id)}}
function bkPrint(e){
 let root=$('printRoot');if(!root){root=document.createElement('div');root.id='printRoot';document.body.appendChild(root)}
 root.className='bk-print';const y=bkYear(e);
 root.innerHTML=`<div class="bk-flow">${bkRuns(e)}</div><div class="bk-sig">Assinatura do servidor que fez o relato no livro${e.signer?`: GCM ${esc(e.signer)}`:''}</div>`;
 const old=document.title;document.title=`Livro ${e.d1}`;const back=()=>{document.title=old;root.className='';window.removeEventListener('afterprint',back)};window.addEventListener('afterprint',back);setTimeout(back,60000);
 try{window.print()}catch(err){back();toast('Este navegador não conseguiu abrir a impressão.')}}


/* ---------- Cadastro do posto ---------- */
let PF=null,PFi=0;
function bkPfSet(path,val){const p=path.split('.');let o=PF[PFi];for(let i=0;i<p.length-1;i++)o=o[p[i]];o[p[p.length-1]]=val}
function bkPfDraw(){
 const po=PF[PFi],rows=(k,ph)=>po[k].map((it,i)=>it.sp?'':`<div class="bk-row"><input class="bk-q" data-pf="${k}.${i}.q" type="number" min="0" max="999" inputmode="numeric" value="${it.q}" aria-label="Quantidade"><input data-pf="${k}.${i}.n" type="text" maxlength="60" placeholder="${ph}" value="${esc(it.n)}" autocomplete="off"><button type="button" class="icon-btn" data-pb="rm" data-g="${k}" data-i="${i}" aria-label="Remover">×</button></div>`).join('');
 const hasSp=po.nl.some(i=>i.sp);
 $('bpBody').innerHTML=`<div class="form-layout"><div class="form-group full"><label>Posto / grupamento / destacamento</label><div class="bk-row"><select id="bpSel" aria-label="Escolher posto">${PF.map((x,i)=>`<option value="${i}"${i===PFi?' selected':''}>${esc(x.name||'(sem nome)')}</option>`).join('')}</select><button type="button" class="btn small" data-pb="newposto">＋ Novo</button><button type="button" class="btn small danger" data-pb="delposto">Excluir</button></div></div>
 <div class="form-group full"><label for="bpName">Nome do posto</label><input id="bpName" data-pf="name" type="text" maxlength="40" value="${esc(po.name)}" autocomplete="off"></div></div>
 <div class="bk-sec"><h3>Materiais Permanentes</h3><div class="bk-list">${rows('perm','Material')}</div><button type="button" class="btn small" data-pb="add" data-g="perm">＋ Material</button></div>
 <div class="bk-sec"><h3>Armamentos Não Letais</h3><div class="bk-list">${rows('nl','Armamento (ex.: Tonfas)')}</div><button type="button" class="btn small" data-pb="add" data-g="nl">＋ Armamento</button>
  <label class="bk-tog" style="margin-top:10px"><input type="checkbox" data-pb="sp" ${hasSp?'checked':''}> Este posto tem Spray de Pimenta numerado</label>
  ${hasSp?`<div class="bk-spr"><div class="label">Sprays numerados (nº e peso de referência em gramas)</div>${po.sprays.map((z,i)=>`<div class="bk-row"><span class="bk-no">nº</span><input class="bk-q" data-pf="sprays.${i}.num" type="text" maxlength="8" value="${esc(z.num)}" aria-label="Número" autocomplete="off"><input class="bk-q" data-pf="sprays.${i}.w" type="number" min="0" step="any" inputmode="decimal" placeholder="peso" value="${z.w===''?'':z.w}" aria-label="Peso em gramas"><span class="bk-no">g</span><button type="button" class="icon-btn" data-pb="rm" data-g="sprays" data-i="${i}" aria-label="Remover">×</button></div>`).join('')}<button type="button" class="btn small" data-pb="add" data-g="sprays">＋ Spray</button></div>`:''}</div>
 <div class="bk-sec"><h3>Agentes do posto</h3><div class="hint" style="margin-bottom:8px">Nome de guerra e matrícula. Ao digitar o nome no livro, a matrícula entra sozinha.</div><div class="bk-list">${po.agentes.map((a,i)=>`<div class="bk-row"><input data-pf="agentes.${i}.name" type="text" maxlength="40" placeholder="Nome de guerra" value="${esc(a.name)}" autocomplete="off"><input class="bk-mat" data-pf="agentes.${i}.mat" type="text" maxlength="12" inputmode="numeric" placeholder="Mat." value="${esc(a.mat)}" autocomplete="off"><button type="button" class="icon-btn" data-pb="rm" data-g="agentes" data-i="${i}" aria-label="Remover">×</button></div>`).join('')}</div><button type="button" class="btn small" data-pb="add" data-g="agentes">＋ Agente</button></div>`}
function openBookPosto(){
 PF=JSON.parse(JSON.stringify(bkPostos()));const cur=bkPosto((state.settings.livro||{}).post);PFi=Math.max(0,PF.findIndex(x=>cur&&x.name===cur.name));
 const close=openModal(`<div class="modal-head"><h2>🏛 Cadastro do posto</h2><button class="icon-btn" id="bpClose" aria-label="Fechar">×</button></div><div class="hint" style="margin-bottom:10px">Cada posto funciona de um jeito. O que for cadastrado aqui já vem preenchido no livro.</div><div id="bpBody"></div><div class="form-actions"><button class="btn primary" id="bpSave">Salvar cadastro</button><button class="btn" id="bpCancel">Cancelar</button></div>`);
 bkPfDraw();$('bpClose').onclick=close;$('bpCancel').onclick=close;
 const root=$('bpBody');
 root.addEventListener('input',e=>{const p=e.target.dataset.pf;if(p)bkPfSet(p,e.target.value)});
 root.addEventListener('change',e=>{const t=e.target;if(t.id==='bpSel'){PFi=Number(t.value);bkPfDraw();return}
  if(t.dataset.pb==='sp'){const po=PF[PFi];if(t.checked){if(!po.nl.some(i=>i.sp))po.nl.push({sp:1});if(!po.sprays.length)po.sprays.push({num:'01',w:''})}else po.nl=po.nl.filter(i=>!i.sp);bkPfDraw();return}
  if(t.dataset.pf==='name'){const o=$('bpSel').options[PFi];if(o)o.textContent=t.value||'(sem nome)'}});
 root.addEventListener('click',e=>{const b=e.target.closest('[data-pb]');if(!b||b.type==='checkbox')return;const a=b.dataset.pb,po=PF[PFi],g=b.dataset.g,i=Number(b.dataset.i);
  if(a==='add'){po[g].push(g==='sprays'?{num:'',w:''}:g==='agentes'?{name:'',mat:''}:{q:1,n:''});bkPfDraw()}
  else if(a==='rm'){po[g].splice(i,1);bkPfDraw()}
  else if(a==='newposto'){PF.push({id:'p'+Date.now().toString(36),name:'Novo posto',perm:[],nl:[],sprays:[],agentes:[]});PFi=PF.length-1;bkPfDraw()}
  else if(a==='delposto'){if(PF.length<2){toast('Mantenha ao menos um posto.');return}if(!confirm(`Excluir o posto ${po.name}? Os registros já salvos do livro não mudam.`))return;PF.splice(PFi,1);PFi=0;bkPfDraw()}});
 $('bpSave').onclick=()=>{const l=sanitizePostos(PF);if(!l.length)return toast('Informe o nome do posto.');const names=l.map(x=>x.name.toLowerCase());if(new Set(names).size!==names.length)return toast('Há dois postos com o mesmo nome.');
  state.settings.postos=l;if(!save())return;close();renderAll();toast('Cadastro do posto salvo.')}}

/* ---------- eventos da página ---------- */
(function(){
 const pg=$('page-book');if(!pg)return;
 pg.addEventListener('click',ev=>{
  if(ev.target.closest('#bkNew')){openBookForm();return}
  if(ev.target.closest('#bkPostoBtn')){openBookPosto();return}
  const b=ev.target.closest('[data-bk]');if(!b)return;const id=b.dataset.id,a=b.dataset.bk;
  if(a==='view')openBookView(id);else if(a==='edit')openBookForm(id);
  else if(a==='dup'){const e=(state.book||[]).find(x=>x.id===id);if(!e)return;openBookForm(null,(()=>{const f=bkFromEntry(e);f.id=null;const ds=isoDate(new Date());f.d1=ds;f.d2=ds;f.sd=ds;f.first=bkNext(new Date().getFullYear());f.alt=[];f.guarnicao.people=f.guarnicao.people.map(p=>({...p}));return f})())}
  else if(a==='del'){const e=(state.book||[]).find(x=>x.id===id);if(!e)return;if(!confirm(`Excluir o registro de ${fmtDate(e.d1)}?\n\nOs números dos tópicos (${e.topics.map(t=>t.n).join(', ')}) ficarão livres. O app avisa se a sequência ficar com falha.`))return;state.book=state.book.filter(x=>x.id!==id);if(save()){renderAll();toast('Registro excluído.','Desfazer',undoLastChange)}}});
 let bkSearchTimer;$('bkSearch').addEventListener('input',()=>{clearTimeout(bkSearchTimer);bkSearchTimer=setTimeout(()=>{bkSearch=$('bkSearch').value;renderBook()},120)})})();/* debounce 120ms: digitar não remonta a lista a cada tecla */
