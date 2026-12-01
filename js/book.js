'use strict';
/* ---------- Livro do posto (v5.5) ----------
   Registro de Parte Diária: cabeçalho, tópicos numerados em sequência e rodapé, com o vocabulário do livro.
   O app monta o texto; o agente passa a limpo para o livro. Guardado em state.book (entra no backup). */
ICONS.book='<path class="d" d="M5 4.5A1.5 1.5 0 0 1 6.5 3H19v15H6.5A1.5 1.5 0 0 0 5 19.5z"/><path d="M5 4.5A1.5 1.5 0 0 1 6.5 3H19v15H6.5A1.5 1.5 0 0 0 5 19.5zM5 19.5A1.5 1.5 0 0 0 6.5 21H19v-3M9 7.5h6M9 11h6"/>';
const BK_KINDS={assuncao:'Assunção de Serviço',materiais:'Materiais Permanentes',guarnicao:'Guarnição de Serviço',alteracao:'Alteração de Serviço',passagem:'Passagem de Serviço'};
const BK_PRE='Participo-vos este signatário que';
const BK_CITY='Campos dos Goytacazes';
const bkRole=r=>r==='AVCM'?'AVCM':'GCM';
const bkStr=(v,n)=>String(v==null?'':v).replace(/\s+/g,' ').trim().slice(0,n);
function sanitizeBook(arr){
 if(!Array.isArray(arr))return[];const seen=new Set(),out=[],dt=/^\d{4}-\d{2}-\d{2}$/,tm=/^([01]\d|2[0-3]):[0-5]\d$/;
 for(const e of arr){if(!e||typeof e!=='object'||!dt.test(e.d1)||!dt.test(e.d2))continue;
  let id=typeof e.id==='string'&&e.id?e.id:uid();if(seen.has(id))id=uid();seen.add(id);
  const topics=(Array.isArray(e.topics)?e.topics:[]).slice(0,40).map(t=>{if(!t||!BK_KINDS[t.k])return null;
   const o={k:t.k,n:Math.max(0,Math.min(99999,Math.round(Number(t.n))||0)),done:!!t.done};
   if(t.k==='assuncao'||t.k==='passagem'){o.role=bkRole(t.role);o.name=bkStr(t.name,60)}
   else if(t.k==='materiais')o.items=(Array.isArray(t.items)?t.items:[]).slice(0,40).map(i=>({q:Math.max(0,Math.min(999,Math.round(Number(i&&i.q))||0)),n:bkStr(i&&i.n,60)})).filter(i=>i.n);
   else if(t.k==='guarnicao')o.people=(Array.isArray(t.people)?t.people:[]).slice(0,20).map(p=>({role:bkRole(p&&p.role),name:bkStr(p&&p.name,60)})).filter(p=>p.name);
   else o.body=String(t.body==null?'':t.body).replace(/\s+/g,' ').trim().slice(0,1500);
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
function bkPeople(people){const segs=[];for(const p of people){const last=segs[segs.length-1];if(last&&last.role===p.role)last.names.push(p.name);else segs.push({role:p.role,names:[p.name]})}return bkJoin(segs.map(s=>`${s.role} ${bkJoin(s.names)}`))}
const bkItems=items=>bkJoin(items.map(i=>`${i.q>0?i.q+' ':''}${i.n}`));
function bkBody(s){s=String(s||'').replace(/\s+/g,' ').trim().replace(new RegExp('^'+BK_PRE+'\\s*','i'),'');if(!s)return'';if(/^[A-ZÁÉÍÓÚÂÊÔÃÕÇ][a-záéíóúâêôãõç]/.test(s))s=s.charAt(0).toLowerCase()+s.slice(1);return/[.!?]$/.test(s)?s:s+'.'}
function bkPara(t){
 if(t.k==='assuncao')return `${BK_PRE} assumimos o plantão do ${t.role} ${t.name} no horário regulamentar e com todas as ordens em vigor.`;
 if(t.k==='materiais')return `${BK_PRE} os materiais permanentes são: ${bkItems(t.items)}.`;
 if(t.k==='guarnicao')return `${BK_PRE} a guarnição de serviço está composta pelos servidores: ${bkPeople(t.people)}.`;
 if(t.k==='passagem')return `${BK_PRE} foi feita a passagem de serviço para o ${t.role} ${t.name} no horário regulamentar e com todas as ordens em vigor.`;
 return `${BK_PRE} ${bkBody(t.body)}`}
const bkHH=t=>{const [h,m]=t.split(':');return m==='00'?h+'h':h+'h'+m};
const bkDate=ds=>ds.slice(8)+'/'+ds.slice(5,7)+'/'+ds.slice(0,4);
const bkHead=e=>`Registro de Parte Diária do ${e.post}, do dia ${bkDate(e.d1)} ao dia ${bkDate(e.d2)} das ${bkHH(e.t1)} às ${bkHH(e.t2)}.`;
const bkMonth=['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
const bkFoot=e=>`${BK_CITY}, ${e.sd.slice(8)} de ${bkMonth[Number(e.sd.slice(5,7))-1]} de ${e.sd.slice(0,4)}.`;
function bkTopicText(e,t){return `${bkLabel(t.n,bkYear(e))}\n${BK_KINDS[t.k]}\n${bkPara(t)}`}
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
 $('bkNext').innerHTML=`<div class="bkn-l"><div class="label">Próximo tópico do livro</div><div class="bkn-v">${last?bkLabel(last+1,year).replace('Tópico ',''):'—'}</div><div class="sub">${last?`Último registrado no app: ${last}/${bkYY(year)}.`:'Ainda não há tópicos neste ano. No primeiro registro, informe o número do próximo tópico do livro.'}</div></div><button class="btn primary" id="bkNew">＋ Novo registro</button>`;
 const q=bkSearch.trim().toLowerCase();
 const list=all.filter(e=>!q||(bkHead(e)+' '+e.topics.map(bkPara).join(' ')).toLowerCase().includes(q));
 $('bkList').innerHTML=list.length?list.map(e=>{const first=e.topics[0],lastT=e.topics[e.topics.length-1],done=e.topics.filter(t=>t.done).length,y=bkYear(e);
  return `<div class="card bk-item" data-id="${esc(e.id)}"><div class="bk-it-h"><b>${fmtDate(e.d1)} ${bkHH(e.t1)} → ${fmtDate(e.d2)} ${bkHH(e.t2)}</b><span class="badge">${esc(e.post)}</span></div><div class="sub">${first?`Tópicos ${first.n}${lastT.n!==first.n?' a '+lastT.n:''}/${bkYY(y)} · ${e.topics.length} tópico(s)`:'Sem tópicos'}${e.topics.length?` · <span class="${done===e.topics.length?'bk-ok':''}">✓ ${done} de ${e.topics.length} passado(s) a limpo</span>`:''}</div><div class="s-actions"><button class="btn small primary" data-bk="view" data-id="${esc(e.id)}">👁 Visualizar</button><button class="btn small" data-bk="edit" data-id="${esc(e.id)}">Editar</button><button class="btn small" data-bk="dup" data-id="${esc(e.id)}">Novo a partir deste</button><button class="btn small danger" data-bk="del" data-id="${esc(e.id)}">Excluir</button></div></div>`}).join(''):`<div class="empty">${all.length?'Nenhum registro encontrado.':'Nenhum registro ainda. Toque em “Novo registro” para montar a parte diária do plantão.'}</div>`}

/* ---------- formulário ---------- */
let BF=null;
function bkBlank(){
 const L=state.settings.livro||{},t=new Date(),ds=isoDate(t),me=cleanName(state.settings.userName);
 return{id:null,post:L.post||'CESEC',d1:ds,t1:'07:00',d2:ds,t2:'07:00',sd:ds,signer:me,first:'',
  assuncao:{on:true,role:'GCM',name:L.assumeName||''},materiais:{on:true,items:(L.materiais&&L.materiais.length?L.materiais:[{q:3,n:'Porta Tonfas'},{q:3,n:'Tonfas'}]).map(i=>({...i}))},
  guarnicao:{on:true,people:[{role:'GCM',name:''}]},alt:[],passagem:{on:true,role:'GCM',name:''}}}
function bkFromEntry(e){const f=bkBlank(),g=k=>e.topics.find(t=>t.k===k);
 Object.assign(f,{id:e.id,post:e.post,d1:e.d1,t1:e.t1,d2:e.d2,t2:e.t2,sd:e.sd,signer:e.signer,first:e.topics[0]?e.topics[0].n:''});
 const a=g('assuncao');f.assuncao=a?{on:true,role:a.role,name:a.name}:{on:false,role:'GCM',name:''};
 const m=g('materiais');f.materiais=m?{on:true,items:m.items.map(i=>({...i}))}:{on:false,items:[{q:1,n:''}]};
 const u=g('guarnicao');f.guarnicao=u?{on:true,people:u.people.map(p=>({...p}))}:{on:false,people:[{role:'GCM',name:''}]};
 f.alt=e.topics.filter(t=>t.k==='alteracao').map(t=>({sub:'outra',f:{},body:t.body,edited:true}));
 const p=g('passagem');f.passagem=p?{on:true,role:p.role,name:p.name}:{on:false,role:'GCM',name:''};return f}
/* a partir de um plantão normal: preenche datas, horários e guarnição (grupamento) */
function bkApplyShift(f,s){const x=shiftInterval(s);f.d1=s.date;f.t1=s.start;f.d2=isoDate(new Date(x.end));f.t2=s.end;f.sd=f.d2;
 const me=cleanName(state.settings.userName).toLowerCase(),team=cleanTeam(s.team).filter(n=>n.toLowerCase()!==me);if(team.length)f.guarnicao.people=team.map(n=>({role:'GCM',name:n}));
}
function bkTopicsOf(f){ /* lista ordenada de tópicos a partir do formulário */
 const out=[];
 if(f.assuncao.on)out.push({k:'assuncao',role:f.assuncao.role,name:bkStr(f.assuncao.name,60)});
 if(f.materiais.on)out.push({k:'materiais',items:f.materiais.items.map(i=>({q:Math.max(0,Math.round(Number(i.q))||0),n:bkStr(i.n,60)})).filter(i=>i.n)});
 if(f.guarnicao.on)out.push({k:'guarnicao',people:f.guarnicao.people.map(p=>({role:p.role,name:bkStr(p.name,60)})).filter(p=>p.name)});
 f.alt.forEach(a=>out.push({k:'alteracao',body:bkBody(a.body)}));
 if(f.passagem.on)out.push({k:'passagem',role:f.passagem.role,name:bkStr(f.passagem.name,60)});
 return out}
const bkOpt=(v,cur)=>`<option${v===cur?' selected':''}>${v}</option>`;
const bkRoleSel=(path,cur)=>`<select data-f="${path}" class="bk-role" aria-label="GCM ou AVCM">${bkOpt('GCM',cur)}${bkOpt('AVCM',cur)}</select>`;
function bkDraw(){
 const f=BF,year=Number((f.sd||'').slice(0,4))||new Date().getFullYear(),first=Number(f.first)||0;let n=first;
 const num=()=>first?`<span class="bk-num">${bkLabel(n++,year)}</span>`:`<span class="bk-num off">Tópico ?/${bkYY(year)}</span>`;
 const tsw=(k,t)=>`<label class="bk-tog"><input type="checkbox" data-f="${k}.on" ${f[k].on?'checked':''}> ${t}</label>`;
 const names=[...new Set([...(state.book||[]).flatMap(e=>e.topics.flatMap(t=>t.people?t.people.map(p=>p.name):t.name?[t.name]:[])),...state.shifts.flatMap(s=>cleanTeam(s.team))])].slice(0,60);
 const mats=[...new Set([...(state.book||[]).flatMap(e=>e.topics.flatMap(t=>t.items?t.items.map(i=>i.n):[]))])];
 const matSug=['Porta Tonfas','Tonfas','Rádio de comunicação externa','Carregador','Bateria','Clip'].filter(x=>!mats.includes(x));
 const head=`<div class="bk-sec"><h3>Cabeçalho</h3><div class="form-layout">
  ${state.shifts.some(s=>s.type==='normal')?`<div class="form-group full"><label for="bkShift">Preencher a partir de um plantão</label><select id="bkShift"><option value="">— escolher —</option>${sortedShifts(state.shifts.filter(s=>s.type==='normal'&&!isCededShift(s)),true).slice(0,14).map(s=>`<option value="${esc(s.id)}">${fmtDate(s.date)} ${s.start}–${s.end}${s.location?' · '+esc(s.location):''}</option>`).join('')}</select><span class="hint">Traz datas, horários e a guarnição do plantão.</span></div>`:''}
  <div class="form-group full"><label for="bkPost">Posto</label><input id="bkPost" data-f="post" type="text" maxlength="40" value="${esc(f.post)}" autocomplete="off"><span class="hint">Ex.: CESEC. Fica salvo para os próximos registros.</span></div>
  <div class="form-group"><label for="bkD1">Do dia</label><input id="bkD1" data-f="d1" type="date" value="${f.d1}"></div><div class="form-group"><label for="bkT1">Das</label><input id="bkT1" data-f="t1" type="time" value="${f.t1}"></div>
  <div class="form-group"><label for="bkD2">Ao dia</label><input id="bkD2" data-f="d2" type="date" value="${f.d2}"></div><div class="form-group"><label for="bkT2">Às</label><input id="bkT2" data-f="t2" type="time" value="${f.t2}"></div>
  <div class="form-group full"><label for="bkFirst">Número do 1º tópico deste registro</label><input id="bkFirst" data-f="first" type="number" min="1" max="99999" inputmode="numeric" value="${f.first}"><span class="hint" id="bkFirstHint"></span></div></div></div>`;
 const assun=`<div class="bk-sec"><div class="bk-sh">${f.assuncao.on?num():''}<h3>Assunção de Serviço</h3>${tsw('assuncao','incluir')}</div>${f.assuncao.on?`<div class="form-layout"><div class="form-group full"><label>Assumimos o plantão do</label><div class="bk-row">${bkRoleSel('assuncao.role',f.assuncao.role)}<input data-f="assuncao.name" type="text" maxlength="60" list="bkNames" placeholder="Nome de quem passou o plantão" value="${esc(f.assuncao.name)}" autocomplete="off"></div></div></div>`:''}</div>`;
 const mat=`<div class="bk-sec"><div class="bk-sh">${f.materiais.on?num():''}<h3>Materiais Permanentes</h3>${tsw('materiais','incluir')}</div>${f.materiais.on?`<div class="bk-list">${f.materiais.items.map((it,i)=>`<div class="bk-row"><input class="bk-q" data-f="materiais.items.${i}.q" type="number" min="0" max="999" inputmode="numeric" value="${it.q}" aria-label="Quantidade"><input data-f="materiais.items.${i}.n" type="text" maxlength="60" list="bkMats" placeholder="Material (ex.: Tonfas)" value="${esc(it.n)}" autocomplete="off"><button type="button" class="icon-btn" data-bf="rm" data-g="materiais.items" data-i="${i}" aria-label="Remover">×</button></div>`).join('')}</div><button type="button" class="btn small" data-bf="add" data-g="materiais.items">＋ Material</button><div class="hint">A lista fica salva e já vem preenchida no próximo registro.</div>`:''}</div>`;
 const gua=`<div class="bk-sec"><div class="bk-sh">${f.guarnicao.on?num():''}<h3>Guarnição de Serviço</h3>${tsw('guarnicao','incluir')}</div>${f.guarnicao.on?`<div class="bk-list">${f.guarnicao.people.map((p,i)=>`<div class="bk-row">${bkRoleSel(`guarnicao.people.${i}.role`,p.role)}<input data-f="guarnicao.people.${i}.name" type="text" maxlength="60" list="bkNames" placeholder="Nome (ex.: C. Teixeira)" value="${esc(p.name)}" autocomplete="off"><button type="button" class="icon-btn" data-bf="rm" data-g="guarnicao.people" data-i="${i}" aria-label="Remover">×</button></div>`).join('')}</div><button type="button" class="btn small" data-bf="add" data-g="guarnicao.people">＋ Servidor</button>`:''}</div>`;
 const alts=f.alt.map((a,i)=>{const def=BK_ALT[a.sub];return `<div class="bk-sec bk-alt"><div class="bk-sh">${num()}<h3>Alteração de Serviço</h3><button type="button" class="icon-btn" data-bf="rm" data-g="alt" data-i="${i}" aria-label="Remover alteração">×</button></div>
  <div class="seg bk-chips">${Object.entries(BK_ALT).map(([k,v])=>`<button type="button" class="chip${a.sub===k?' on':''}" data-bf="sub" data-i="${i}" data-s="${k}">${v.l}</button>`).join('')}</div>
  ${def.f.length?`<div class="form-layout">${def.f.map(([id,l])=>`<div class="form-group"><label>${l}</label><input data-f="alt.${i}.f.${id}" type="text" maxlength="80" ${id==='a'||id==='b'||id==='n'?'list="bkNames"':''} value="${esc(a.f[id]||'')}" autocomplete="off"></div>`).join('')}</div>`:''}
  <div class="form-group"><label>${BK_PRE} …</label><textarea data-f="alt.${i}.body" rows="3" maxlength="1500" placeholder="houve …">${esc(a.body)}</textarea><span class="hint">Cada relato em um tópico separado. Pode editar o texto à mão.</span><div class="hint warn bk-voc">${bkHints(a.body).map(esc).join('<br>')}</div></div></div>`}).join('');
 const pas=`<div class="bk-sec"><div class="bk-sh">${f.passagem.on?num():''}<h3>Passagem de Serviço</h3>${tsw('passagem','incluir')}</div>${f.passagem.on?`<div class="form-layout"><div class="form-group full"><label>Passagem de serviço feita para o</label><div class="bk-row">${bkRoleSel('passagem.role',f.passagem.role)}<input data-f="passagem.name" type="text" maxlength="60" list="bkNames" placeholder="Nome de quem assume" value="${esc(f.passagem.name)}" autocomplete="off"></div></div></div>`:''}</div>`;
 const foot=`<div class="bk-sec"><h3>Rodapé</h3><div class="form-layout"><div class="form-group"><label for="bkSd">${BK_CITY}, em</label><input id="bkSd" data-f="sd" type="date" value="${f.sd}"></div><div class="form-group"><label for="bkSigner">Assinatura (GCM)</label><input id="bkSigner" data-f="signer" type="text" maxlength="60" value="${esc(f.signer)}" autocomplete="off"></div></div></div>`;
 $('bkFormBody').innerHTML=head+assun+mat+gua+alts+`<div class="bk-add"><button type="button" class="btn small" data-bf="addalt">＋ Alteração de Serviço</button></div>`+pas+foot+`<datalist id="bkNames">${names.map(x=>`<option value="${esc(x)}">`).join('')}</datalist><datalist id="bkMats">${[...mats,...matSug].map(x=>`<option value="${esc(x)}">`).join('')}</datalist>`;
 bkHint()}
function bkHint(){const el=$('bkFirstHint');if(!el)return;const f=BF,year=Number((f.sd||'').slice(0,4))||new Date().getFullYear(),exp=bkMax(year,f.id)+1,hasPrev=bkMax(year,f.id)>0;
 el.className='hint';el.textContent=hasPrev?`Pela sequência, o próximo é ${exp}/${bkYY(year)}. Altere só se outro servidor já escreveu tópicos no livro.`:'Primeiro registro do ano no app: confira no livro o número do último tópico escrito e informe o próximo.'}
function bkSet(path,val){const p=path.split('.');let o=BF;for(let i=0;i<p.length-1;i++)o=o[p[i]];const k=p[p.length-1];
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
  if(p==='sd'||p==='first'||p==='d2')bkHint(); });
 form.addEventListener('change',e=>{const t=e.target;
  if(t.id==='bkShift'){const s=state.shifts.find(x=>x.id===t.value);if(s){bkApplyShift(BF,s);if(!ex)BF.first=bkNext(Number(BF.sd.slice(0,4)));bkDraw()}return}
  const p=t.dataset.f;if(!p)return;if(t.type==='checkbox'){bkSet(p,t.checked);bkDraw();return}
  if(p==='sd'||p==='first'||p==='d2'||p==='d1'){if(p==='d2'&&BF.sd<BF.d2)BF.sd=BF.d2;bkDraw()}});
 form.addEventListener('click',e=>{const b=e.target.closest('[data-bf]');if(!b)return;const a=b.dataset.bf,g=b.dataset.g,i=Number(b.dataset.i);
  const arr=g?g.split('.').reduce((o,k)=>o[k],BF):null;
  if(a==='add'){arr.push(g==='materiais.items'?{q:1,n:''}:{role:'GCM',name:''});bkDraw()}
  else if(a==='rm'){if(g==='alt'||arr.length>1){arr.splice(i,1);bkDraw()}else toast('Mantenha ao menos um item ou desmarque “incluir”.')}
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
 if(f.passagem.on&&!bkStr(f.passagem.name,60))return err('Passagem: informe o nome de quem assume.');
 for(const a of f.alt)if(!bkBody(a.body))return err('Há uma Alteração de Serviço sem texto. Preencha ou remova.');
 if(f.alt.some(a=>/…|\[/.test(a.body))&&!confirm('Há “…” no texto de uma Alteração de Serviço (campo não preenchido). Salvar assim mesmo?'))return false;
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
 return `<div class="bk-l bk-hd">${esc(bkHead(e))}</div>${e.topics.map(t=>`<div class="bk-run${t.done?' is-done':''}"><div class="bk-l bk-tn">${esc(bkLabel(t.n,y))}</div><div class="bk-l bk-tt">${esc(BK_KINDS[t.k])}</div><div class="bk-l">${esc(bkPara(t))}</div></div>`).join('')}<div class="bk-l bk-foot">${esc(bkFoot(e))}</div>`}
function bkPaper(e){
 return `<div class="bk-paper" style="font-size:${bkFont}px"><div class="bk-margin-tip">⚠ Trace a margem do livro antes de escrever (3 cm em cima e à esquerda, 2 cm embaixo e à direita). Escreva em sequência: pode passar para a linha de baixo, mas não deixe linha em branco.</div>
 <div class="bk-flow">${bkRuns(e)}</div><div class="bk-sig">Assinatura do servidor que fez o relato no livro${e.signer?`: <b>GCM ${esc(e.signer)}</b>`:''}</div></div>
 <div class="bk-ctl"><div class="bk-ac"><span>Cabeçalho</span><button type="button" class="btn small" data-bv="copy-head">Copiar</button></div>${e.topics.map((t,i)=>`<div class="bk-ac${t.done?' is-done':''}"><span>${esc(bkLabel(t.n,bkYear(e)))} · ${esc(BK_KINDS[t.k])}</span><button type="button" class="btn small" data-bv="copy" data-i="${i}">Copiar</button><label class="bk-done"><input type="checkbox" data-bv="done" data-i="${i}" ${t.done?'checked':''}> Já passei a limpo</label></div>`).join('')}</div>`}
function openBookView(id){
 const e=(state.book||[]).find(x=>x.id===id);if(!e)return;
 const close=openModal(`<div class="modal-head"><h2>👁 Passar a limpo</h2><button class="icon-btn" id="bvClose" aria-label="Fechar">×</button></div>
 <div class="bv-bar"><button class="btn small" data-bv="smaller" aria-label="Diminuir letra">A−</button><button class="btn small" data-bv="bigger" aria-label="Aumentar letra">A+</button><button class="btn small" data-bv="copy-all">Copiar tudo</button><button class="btn small" data-bv="print">Imprimir</button></div>
 <div id="bvBody">${bkPaper(e)}</div>
 <div class="form-actions"><button class="btn" id="bvEdit">Editar</button><button class="btn" id="bvOk">Fechar</button></div>`);
 const redraw=()=>{const cur=(state.book||[]).find(x=>x.id===id);if(cur)$('bvBody').innerHTML=bkPaper(cur)};
 $('bvClose').onclick=close;$('bvOk').onclick=close;$('bvEdit').onclick=()=>{close();openBookForm(id)};
 const root=$('modalRoot');
 root.addEventListener('click',async ev=>{const b=ev.target.closest('[data-bv]');if(!b||b.type==='checkbox')return;const a=b.dataset.bv,cur=(state.book||[]).find(x=>x.id===id);if(!cur)return;
  const cp=async t=>{const ok=await copyText(t);toast(ok?'Copiado.':'Não foi possível copiar. Segure o texto para selecionar.')};
  if(a==='smaller'){bkFont=Math.max(14,bkFont-2);redraw()}else if(a==='bigger'){bkFont=Math.min(30,bkFont+2);redraw()}
  else if(a==='copy-all')cp(bkAllText(cur));else if(a==='copy-head')cp(bkHead(cur));else if(a==='copy')cp(bkTopicText(cur,cur.topics[Number(b.dataset.i)]));
  else if(a==='print')bkPrint(cur)});
 root.addEventListener('change',ev=>{const b=ev.target.closest('input[data-bv="done"]');if(!b)return;const cur=(state.book||[]).find(x=>x.id===id);if(!cur)return;cur.topics[Number(b.dataset.i)].done=b.checked;save();redraw();renderBook()})}
function bkPrint(e){
 let root=$('printRoot');if(!root){root=document.createElement('div');root.id='printRoot';document.body.appendChild(root)}
 root.className='bk-print';const y=bkYear(e);
 root.innerHTML=`<div class="bk-flow">${bkRuns(e)}</div><div class="bk-sig">Assinatura do servidor que fez o relato no livro${e.signer?`: GCM ${esc(e.signer)}`:''}</div>`;
 const old=document.title;document.title=`Livro ${e.d1}`;const back=()=>{document.title=old;root.className='';window.removeEventListener('afterprint',back)};window.addEventListener('afterprint',back);setTimeout(back,60000);
 try{window.print()}catch(err){back();toast('Este navegador não conseguiu abrir a impressão.')}}

/* ---------- eventos da página ---------- */
(function(){
 const pg=$('page-book');if(!pg)return;
 pg.addEventListener('click',ev=>{
  if(ev.target.closest('#bkNew')){openBookForm();return}
  const b=ev.target.closest('[data-bk]');if(!b)return;const id=b.dataset.id,a=b.dataset.bk;
  if(a==='view')openBookView(id);else if(a==='edit')openBookForm(id);
  else if(a==='dup'){const e=(state.book||[]).find(x=>x.id===id);if(!e)return;openBookForm(null,(()=>{const f=bkFromEntry(e);f.id=null;const ds=isoDate(new Date());f.d1=ds;f.d2=ds;f.sd=ds;f.first=bkNext(new Date().getFullYear());f.alt=[];f.guarnicao.people=f.guarnicao.people.map(p=>({...p}));return f})())}
  else if(a==='del'){const e=(state.book||[]).find(x=>x.id===id);if(!e)return;if(!confirm(`Excluir o registro de ${fmtDate(e.d1)}?\n\nOs números dos tópicos (${e.topics.map(t=>t.n).join(', ')}) ficarão livres. O app avisa se a sequência ficar com falha.`))return;state.book=state.book.filter(x=>x.id!==id);if(save()){renderAll();toast('Registro excluído.','Desfazer',undoLastChange)}}});
 $('bkSearch').addEventListener('input',()=>{bkSearch=$('bkSearch').value;renderBook()})})();
