'use strict';
/* ---------- Pré TRO (v7.7, branch musegcm) ----------
   Anotação de campo ligada a um plantão, para o agente não esquecer: captura o essencial
   na hora e completa/transcreve depois no talão oficial (Lei 8.121/2009 + modelo do talão).
   NÃO substitui o TRO oficial: sem brasão, sem assinatura, sem numeração gerada pelo app
   (o nº do talão é digitado pelo agente). Dados de terceiros só neste aparelho (backup).
   state.tro = [{id,shiftId,shiftSnap,createdAt,updatedAt,status,transcribedAt,emissao,nro,
     cod,natureza,prefixo,fatoData,fatoHora,logradouro,complemento,bairro,municipio,referencia,
     outroLocal,envolvidos:[{cond,nome,sexo,nasc,mae,cpf,rg,orgao,ufRg,endereco,compl,bairro,
     municipio,uf,telefone,ref}],historico,destino,psHora,medico,crm,delegacia,bo,delegado,
     dpRecusou,encNome,encMat,cancelNota,complementoNota,vias:{branca,amarela,rosa}}]
   status: 'completar' | 'transcrever' | 'transcrito'. */
const TRO_ST={completar:'Pendente de completar',transcrever:'Pendente de transcrever',transcrito:'Transcrito'};
const TRO_COND={V:'Vítima',A:'Autor',T:'Testemunha',S:'Solicitante'};
const TRO_NAT=['Dano ao patrimônio público','Perturbação do sossego','Veículo abandonado','Apoio a outro órgão','Abordagem','Acidente de trânsito','Fiscalização','Outra ocorrência'];
const troCut=(v,n)=>String(v==null?'':v).replace(/[ \t]+/g,' ').trim().slice(0,n);
const troTxt=(v,n)=>String(v==null?'':v).slice(0,n);
const troDate=v=>/^\d{4}-\d{2}-\d{2}$/.test(v||'')?v:'';
const troTime=v=>/^([01]\d|2[0-3]):[0-5]\d$/.test(v||'')?v:'';
function troSnap(s){return s?{date:s.date,start:s.start,end:s.end,type:s.type==='especial'?'ras':s.type,...(isCompulsorio(s)||s.type==='especial'?{compulsorio:true}:{}),location:troCut(s.location,120),description:troCut(s.description,120)}:null}
function sanitizeTroPerson(p){if(!p||typeof p!=='object')return null;
 return{cond:TRO_COND[p.cond]?p.cond:'V',nome:troCut(p.nome,120),sexo:['M','F'].includes(p.sexo)?p.sexo:'',nasc:troDate(p.nasc),
  mae:troCut(p.mae,120),cpf:troCut(p.cpf,20),rg:troCut(p.rg,30),orgao:troCut(p.orgao,30),ufRg:troCut(p.ufRg,2).toUpperCase(),
  endereco:troCut(p.endereco,160),compl:troCut(p.compl,80),bairro:troCut(p.bairro,80),municipio:troCut(p.municipio,80),
  uf:troCut(p.uf,2).toUpperCase(),telefone:troCut(p.telefone,25),ref:troCut(p.ref,160)}}
function sanitizeTro(arr){
 if(!Array.isArray(arr))return[];const seen=new Set(),out=[];
 for(const e of arr){if(!e||typeof e!=='object')continue;
  let id=typeof e.id==='string'&&e.id?e.id:uid();if(seen.has(id))id=uid();seen.add(id);
  const snap=e.shiftSnap&&typeof e.shiftSnap==='object'&&troDate(e.shiftSnap.date)
   ?{date:e.shiftSnap.date,start:troTime(e.shiftSnap.start)||'07:00',end:troTime(e.shiftSnap.end)||'19:00',
     /* snap antigo 'especial' vira RAS compulsório, igual ao plantão (v8.5) */
     type:e.shiftSnap.type==='especial'?'ras':(TYPES[e.shiftSnap.type]?e.shiftSnap.type:'normal'),
     ...(e.shiftSnap.type==='especial'||(e.shiftSnap.type==='ras'&&e.shiftSnap.compulsorio)?{compulsorio:true}:{}),
     location:troCut(e.shiftSnap.location,120),description:troCut(e.shiftSnap.description,120)}:null;
  const vias=e.vias&&typeof e.vias==='object'?e.vias:{};
  out.push({id,shiftId:typeof e.shiftId==='string'?e.shiftId.slice(0,80):'',shiftSnap:snap,
   createdAt:Number(e.createdAt)>0?Number(e.createdAt):Date.now(),updatedAt:Number(e.updatedAt)>0?Number(e.updatedAt):Date.now(),
   status:TRO_ST[e.status]?e.status:'completar',transcribedAt:Number(e.transcribedAt)||0,
   emissao:troDate(e.emissao),nro:troCut(e.nro,30),cod:troCut(e.cod,20),natureza:troCut(e.natureza,160),
   prefixo:troCut(e.prefixo,30),fatoData:troDate(e.fatoData),fatoHora:troTime(e.fatoHora),
   logradouro:troCut(e.logradouro,200),complemento:troCut(e.complemento,100),bairro:troCut(e.bairro,80),
   municipio:troCut(e.municipio,80),referencia:troCut(e.referencia,200),outroLocal:troCut(e.outroLocal,200),
   envolvidos:(Array.isArray(e.envolvidos)?e.envolvidos:[]).map(sanitizeTroPerson).filter(Boolean).slice(0,30),
   historico:troTxt(e.historico,8000),destino:['local','ps','dp'].includes(e.destino)?e.destino:'',
   psHora:troTime(e.psHora),medico:troCut(e.medico,120),crm:troCut(e.crm,30),delegacia:troCut(e.delegacia,120),
   bo:troCut(e.bo,40),delegado:troCut(e.delegado,120),dpRecusou:!!e.dpRecusou,
   encNome:troCut(e.encNome,80),encMat:troCut(e.encMat,20),cancelNota:troCut(e.cancelNota,300),
   complementoNota:troCut(e.complementoNota,300),
   vias:{branca:!!vias.branca,amarela:!!vias.amarela,rosa:!!vias.rosa}})}
 return out}
const mergeTro=(a,b)=>{const ids=new Set((a||[]).map(e=>e.id));return[...(a||[]),...(b||[]).filter(e=>!ids.has(e.id))]};
const troById=id=>(state.tro||[]).find(e=>e.id===id);
const troShift=e=>state.shifts.find(s=>s.id===e.shiftId)||null;
function troSiglas(e){const n={};return(e.envolvidos||[]).map(p=>{n[p.cond]=(n[p.cond]||0)+1;return p.cond+'/'+n[p.cond]})}
function troShiftLabel(e){const s=troShift(e),sn=s?troSnap(s):e.shiftSnap;
 if(!sn)return'Plantão não identificado';
 return`Plantão de ${fmtDate(sn.date)} · ${sn.start}–${sn.end}${sn.location?' · '+sn.location:''}${s?'':' (plantão não está mais na agenda)'}`}
function troPending(){return(state.tro||[]).filter(e=>e.status!=='transcrito').length}
function renderTroBadge(){const el=$('troBd');if(!el)return;const n=troPending();el.textContent=n>9?'9+':n;el.classList.toggle('hidden',!n)}
/* plantões que podem receber anotação: os de serviço (curso/outros são compromissos avulsos) */
const troShifts=()=>sortedShifts(state.shifts.filter(s=>!isAvulso(s)&&!isCededShift(s)),true);
function troDefaultShift(){const now=Date.now(),l=troShifts();
 return l.find(s=>shiftInterval(s).start<=now&&shiftInterval(s).end>=now)||l.find(s=>shiftInterval(s).start<=now)||l[l.length-1]||null}
const troShiftOpts=sel=>{const l=troShifts(),top=l.slice(0,14);
 /* o plantão ligado entra sempre, mesmo fora dos 14 recentes: sem isso o seletor
    mostraria outro plantão e o agente poderia religar a anotação sem perceber */
 if(sel&&!top.some(s=>s.id===sel)){const cur=l.find(s=>s.id===sel);if(cur)top.push(cur)}
 return top.map(s=>`<option value="${esc(s.id)}" ${s.id===sel?'selected':''}>${esc(fmtDate(s.date))} · ${esc(s.start)}–${esc(s.end)} · ${esc(TYPES[s.type].label)}${isCompulsorio(s)?' compulsório ⭐':''}${s.location?' · '+esc(s.location):''}</option>`).join('')};

/* ---------- lista ---------- */
const tv={q:'',st:''};
function troCard(e){const sig=troSiglas(e),names=e.envolvidos.map((p,i)=>sig[i]+(p.nome?' '+p.nome:'')).join(' · ');
 return `<div class="fine tro-card st-${e.status==='transcrito'?'efetivada':'pendente'}">
 <div class="fine-top"><b>${esc(e.natureza||'Ocorrência sem natureza')}</b>${e.cod?`<span class="badge">Cód. ${esc(e.cod)}</span>`:''}<span class="badge ${e.status==='transcrito'?'fs-efetivada':'fs-pendente'}">${TRO_ST[e.status]}${e.status==='transcrito'&&e.transcribedAt?' · '+esc(fmtDT(e.transcribedAt)):''}</span></div>
 <div class="s-meta">🛡️ ${esc(troShiftLabel(e))}</div>
 <div class="s-meta">${e.fatoData?esc(fmtDate(e.fatoData))+(e.fatoHora?' às '+esc(e.fatoHora):'')+' · ':''}📍 ${esc([e.logradouro,e.bairro].filter(Boolean).join(' - ')||'Local não anotado')}${e.nro?' · Talão nº '+esc(e.nro):''}</div>
 ${names?`<div class="hint">${esc(names)}</div>`:''}
 ${e.historico?`<div class="note-sum">${esc(e.historico.slice(0,220))}${e.historico.length>220?'…':''}</div>`:''}
 <div class="hint">Anotado em ${esc(fmtDT(e.createdAt))}${e.updatedAt>e.createdAt?' · editado em '+esc(fmtDT(e.updatedAt)):''}</div>
 <div class="s-actions"><button class="btn small primary" data-tro="view" data-id="${esc(e.id)}">👁 Ler / transcrever</button><button class="btn small" data-tro="edit" data-id="${esc(e.id)}">Completar / editar</button>${e.status!=='transcrito'?`<button class="btn small ok" data-tro="done" data-id="${esc(e.id)}">✓ Transcrito</button>`:`<button class="btn small" data-tro="undone" data-id="${esc(e.id)}">↩ Voltar a pendente</button>`}<button class="btn small danger" data-tro="del" data-id="${esc(e.id)}">Excluir</button></div></div>`}
function renderTro(){
 if(!$('troList'))return;
 const all=[...(state.tro||[])].sort((a,b)=>b.createdAt-a.createdAt),pend=all.filter(e=>e.status!=='transcrito');
 $('troSum').innerHTML=`<span><b>${all.length}</b> anotaç${all.length===1?'ão':'ões'}</span><span class="${pend.length?'warn':''}"><b>${pend.length}</b> pendente${pend.length===1?'':'s'} de transcrever</span><span><b>${all.length-pend.length}</b> transcrito${all.length-pend.length===1?'':'s'}</span>`;
 document.querySelectorAll('#troChips .seg-btn').forEach(b=>b.classList.toggle('on',b.dataset.st===tv.st));
 const q=tv.q.trim().toLowerCase();
 const list=all.filter(e=>(!tv.st||e.status===tv.st)&&(!q||`${e.natureza} ${e.cod} ${e.logradouro} ${e.bairro} ${e.historico} ${e.nro} ${e.envolvidos.map(p=>p.nome).join(' ')} ${troShiftLabel(e)}`.toLowerCase().includes(q)));
 if(!list.length){$('troList').innerHTML=`<div class="empty">${all.length?'Nenhuma anotação com este filtro.':'Nenhuma anotação ainda. Toque em “＋ Anotar ocorrência” na hora do fato para não esquecer — depois você completa e passa a limpo no talão com calma.'}</div>`;return}
 const groups=new Map();for(const e of list){const k=e.shiftId||'orfao';if(!groups.has(k))groups.set(k,[]);groups.get(k).push(e)}
 $('troList').innerHTML=[...groups].map(([,xs])=>`<div class="month-head"><div>🛡️ ${esc(troShiftLabel(xs[0]))}</div><span>${xs.length} anotaç${xs.length===1?'ão':'ões'}</span></div><div class="shift-list">${xs.map(troCard).join('')}</div>`).join('')}

/* ---------- texto de leitura / compartilhamento (ordem do talão) ---------- */
function troText(e){
 const sig=troSiglas(e),L=['PRÉ-REGISTRO (rascunho de apoio — não é o TRO oficial)',''];
 const row=(k,v)=>{if(v)L.push(`${k}: ${v}`)};
 row('Plantão ligado',troShiftLabel(e));
 row('Data de emissão',e.emissao?fmtDate(e.emissao):'');row('Nº RO (talão oficial)',e.nro);
 L.push('','DADOS DA OCORRÊNCIA');
 row('Cód.',e.cod);row('Natureza da ocorrência',e.natureza);row('Prefixo',e.prefixo);
 row('Data do fato',e.fatoData?fmtDate(e.fatoData):'');row('Hora do fato',e.fatoHora);
 row('Logradouro',e.logradouro);row('Complemento',e.complemento);row('Bairro',e.bairro);
 row('Município',e.municipio);row('Ponto de referência',e.referencia);row('Outro local relacionado a ocorrência',e.outroLocal);
 if(e.envolvidos.length){L.push('','QUALIFICAÇÃO DOS ENVOLVIDOS');
  e.envolvidos.forEach((p,i)=>{L.push('',`${sig[i]} — ${TRO_COND[p.cond]}`);
   row('Nome completo',p.nome);row('Sexo',p.sexo);row('Data de nasc.',p.nasc?fmtDate(p.nasc):'');
   row('Nome da mãe',p.mae);row('CPF',p.cpf);row('RG',p.rg);row('Órgão',p.orgao);row('UF',p.ufRg);
   row('Endereço',p.endereco);row('Complemento',p.compl);row('Bairro',p.bairro);row('Município',p.municipio);
   row('UF',p.uf);row('Telefone',p.telefone);row('Ponto de referência',p.ref)})}
 if(e.historico)L.push('','HISTÓRICO DA OCORRÊNCIA',e.historico);
 if(e.destino){L.push('','DESTINO DA OCORRÊNCIA');
  if(e.destino==='local')L.push('Resolvido no local.');
  if(e.destino==='ps'){row('Pronto Socorro','sim');row('Hora de chegada',e.psHora);row('Médico',e.medico);row('CRM',e.crm)}
  if(e.destino==='dp'){row('Delegacia Policial',e.delegacia||'sim');row('Nº BO',e.bo);row('Delegado/responsável',e.delegado);
   if(e.dpRecusou)L.push('A DP recusou o registro — participar por escrito ao Comandante.')}}
 if(e.encNome||e.encMat)L.push('','ENCARREGADO PELO PREENCHIMENTO',`Nome/Matrícula: ${[e.encNome,e.encMat].filter(Boolean).join(' / ')}`);
 row('Cancelamento',e.cancelNota);row('Complemento',e.complementoNota);
 const vias=[['branca','branca'],['amarela','amarela'],['rosa','rosa']].filter(([k])=>e.vias[k]).map(([,v])=>v);
 if(vias.length)L.push('',`Vias entregues: ${vias.join(', ')}.`);
 L.push('','_Anotação de apoio do Plantões GCM. Confira os dados ao transcrever para o talão oficial._');
 return L.join('\n')}

/* ---------- ações ---------- */
function troSave(msg,undo){if(save()){renderAll();if(msg)toast(msg,undo&&'Desfazer',undo)}}
function troSetStatus(id,st){const e=troById(id);if(!e)return;const o={status:e.status,transcribedAt:e.transcribedAt};
 e.status=st;e.transcribedAt=st==='transcrito'?Date.now():0;e.updatedAt=Date.now();
 troSave(st==='transcrito'?'Marcado como transcrito para o talão.':'Anotação voltou a pendente.',
  ()=>{e.status=o.status;e.transcribedAt=o.transcribedAt;save();renderAll()})}
function troDelete(id){const i=(state.tro||[]).findIndex(e=>e.id===id);if(i<0)return;const e=state.tro[i];
 if(!confirm(`Excluir a anotação “${e.natureza||'ocorrência'}”?\n\nEla guarda dados de envolvidos e será apagada de verdade deste aparelho.`))return;
 state.tro=state.tro.filter(x=>x.id!==id);
 if(save()){renderAll();toast('Anotação excluída.','Desfazer',()=>{state.tro.splice(Math.min(i,state.tro.length),0,e);save();renderAll()})}
 else state.tro.splice(i,0,e)}
function troBlank(shift){const now=new Date(),me=cleanName(state.settings.userName),ag=bkAgent(me);
 return{id:uid(),shiftId:shift?shift.id:'',shiftSnap:troSnap(shift),createdAt:Date.now(),updatedAt:Date.now(),
  status:'completar',transcribedAt:0,emissao:isoDate(now),nro:'',cod:'',natureza:'',prefixo:'',
  fatoData:isoDate(now),fatoHora:`${pad(now.getHours())}:${pad(now.getMinutes())}`,
  logradouro:'',complemento:'',bairro:'',municipio:'Campos dos Goytacazes',referencia:'',outroLocal:'',
  envolvidos:[],historico:'',destino:'',psHora:'',medico:'',crm:'',delegacia:'',bo:'',delegado:'',dpRecusou:false,
  encNome:me,encMat:ag?ag.mat:'',cancelNota:'',complementoNota:'',vias:{branca:false,amarela:false,rosa:false}}}

/* GPS: só sugere o endereço em campos editáveis; falhar nunca trava o salvamento */
async function troGps(btn,fill){
 const old=btn.textContent;btn.disabled=true;btn.textContent='📍 Localizando…';
 try{const pos=await getPosition(),lat=pos.coords.latitude,lon=pos.coords.longitude;
  let addr='';try{addr=await reverseGeocode(lat,lon)}catch(e){}
  fill(addr,lat,lon);
  toast(addr?'Endereço sugerido pelo GPS. Confira — o GPS pode errar.':'GPS localizado, mas o endereço não veio. Digite o local na mão.')}
 catch(e){toast(e.message+' Digite o local na mão.')}
 finally{btn.disabled=false;btn.textContent=old}}

/* ---------- captura rápida ---------- */
function openTroQuick(shiftId){
 const shift=(shiftId&&state.shifts.find(s=>s.id===shiftId))||troDefaultShift();
 if(!shift){toast('Cadastre um plantão primeiro: a anotação fica sempre ligada a um plantão.');navigate('register');return}
 const e=troBlank(shift);let saved=false;
 const chips=TRO_NAT.map(n=>`<button type="button" class="chip" data-nat="${esc(n)}">${esc(n)}</button>`).join('');
 const close=openModal(`<div class="modal-head"><h2>${IMGIC('anotar')}Anotar ocorrência</h2><button class="icon-btn" id="tqClose" aria-label="Fechar">×</button></div>
 <div class="hint" style="margin-bottom:10px">Anote o essencial para não esquecer. O resto você completa depois, com calma, e passa a limpo no talão. Não substitui o TRO oficial.</div>
 <div class="form-grid">
  <div class="form-group full"><label for="tqShift">Plantão ligado</label><select id="tqShift">${troShiftOpts(shift.id)}</select></div>
  <div class="form-group full"><label for="tqNat">Natureza da ocorrência</label><input id="tqNat" type="text" maxlength="160" autocomplete="off" placeholder="Ex.: Dano ao patrimônio público"><div class="seg" style="margin-top:6px">${chips}</div></div>
  <div class="form-group"><label for="tqData">Data do fato</label><input id="tqData" type="date" value="${e.fatoData}"></div>
  <div class="form-group"><label for="tqHora">Hora do fato</label><input id="tqHora" type="time" value="${e.fatoHora}"></div>
  <div class="form-group full"><label for="tqLocal">Local rápido</label><input id="tqLocal" type="text" maxlength="200" autocomplete="off" placeholder="Rua, nº, referência…"><button class="btn small" type="button" id="tqGps">📍 Usar minha localização</button><span class="hint">O GPS só sugere o endereço, em campo editável. Confira — o GPS pode errar.</span></div>
  <div class="form-group"><label for="tqCond">Envolvido (condição)</label><select id="tqCond"><option value="">— nenhum por agora —</option>${Object.entries(TRO_COND).map(([k,v])=>`<option value="${k}">${k} — ${v}</option>`).join('')}</select></div>
  <div class="form-group"><label for="tqNome">Nome do envolvido</label><input id="tqNome" type="text" maxlength="120" autocomplete="off"></div>
  <div class="form-group full"><label for="tqTel">Telefone ou documento do envolvido (opcional)</label><input id="tqTel" type="text" maxlength="40" autocomplete="off" placeholder="Telefone com DDD, CPF ou RG"></div>
  <div class="form-group full"><label for="tqHist">Histórico — sua versão dos fatos</label><textarea id="tqHist" rows="5" maxlength="8000" placeholder="O que aconteceu, quem estava, o que foi feito…"></textarea></div>
 </div>
 <div class="form-actions"><button class="btn" type="button" id="tqCancel">Cancelar</button><button class="btn" type="button" id="tqFull">Salvar e completar</button><button class="btn primary" type="button" id="tqSave">Salvar anotação</button></div>`);
 const collect=()=>{const s=state.shifts.find(x=>x.id===$('tqShift').value)||shift;
  e.shiftId=s.id;e.shiftSnap=troSnap(s);e.natureza=$('tqNat').value.trim();e.fatoData=$('tqData').value||e.fatoData;
  e.fatoHora=$('tqHora').value||e.fatoHora;e.logradouro=$('tqLocal').value.trim();e.historico=$('tqHist').value.trim();
  const cond=$('tqCond').value,nome=$('tqNome').value.trim(),tel=$('tqTel').value.trim();
  e.envolvidos=cond||nome?[{cond:cond||'V',nome,sexo:'',nasc:'',mae:'',cpf:'',rg:'',orgao:'',ufRg:'',endereco:'',compl:'',bairro:'',municipio:'',uf:'',telefone:tel,ref:''}]:[];return e};
 const persist=()=>{collect();
  if(!e.natureza||!e.historico){toast('Anote ao menos a natureza e o histórico para salvar.');return false}
  if(!saved){state.tro=[...(state.tro||[]),e];saved=true}
  e.updatedAt=Date.now();if(!save())return false;renderAll();return true};
 document.querySelectorAll('#modalRoot [data-nat]').forEach(b=>b.onclick=()=>{$('tqNat').value=b.dataset.nat});
 $('tqGps').onclick=ev=>troGps(ev.currentTarget,addr=>{if(addr)$('tqLocal').value=addr});
 $('tqClose').onclick=close;$('tqCancel').onclick=close;
 $('tqSave').onclick=()=>{if(persist()){close();toast('Anotação salva. Complete e transcreva com calma.')}};
 $('tqFull').onclick=()=>{if(persist()){close();openTroForm(e.id)}};
 $('tqNat').focus()}

/* ---------- completar / editar (ordem do talão) ---------- */
function troPersonHtml(p,i,sig){
 const f=(k,label,attrs='')=>`<div class="form-group"><label>${label}</label><input data-p="${i}" data-k="${k}" type="text" value="${esc(p[k])}" autocomplete="off" ${attrs}></div>`;
 return `<div class="card tro-person" data-person="${i}">
  <div class="fine-top"><b>${esc(sig)} — ${TRO_COND[p.cond]}</b><span class="badge">Envolvido ${i+1}</span>
  <button type="button" class="btn small danger" data-tro-act="delperson" data-i="${i}">Remover</button></div>
  <div class="seg" role="radiogroup" aria-label="Condição">${Object.entries(TRO_COND).map(([k,v])=>`<button type="button" class="seg-btn ${p.cond===k?'on':''}" data-tro-act="cond" data-i="${i}" data-c="${k}">${k} · ${v}</button>`).join('')}</div>
  <div class="form-grid">
   ${f('nome','Nome completo','maxlength="120"')}
   <div class="form-group"><label>Sexo</label><select data-p="${i}" data-k="sexo"><option value="">—</option><option value="M" ${p.sexo==='M'?'selected':''}>M</option><option value="F" ${p.sexo==='F'?'selected':''}>F</option></select></div>
   <div class="form-group"><label>Data de nasc.</label><input data-p="${i}" data-k="nasc" type="date" value="${esc(p.nasc)}"></div>
   ${f('mae','Nome da mãe','maxlength="120"')}${f('cpf','CPF','maxlength="20" inputmode="numeric"')}
   ${f('rg','RG','maxlength="30"')}${f('orgao','Órgão','maxlength="30" placeholder="DETRAN, DIC, IFP…"')}
   ${f('ufRg','UF do RG','maxlength="2"')}${f('telefone','Telefone (com DDD)','maxlength="25" inputmode="tel"')}
  </div>
  <details><summary>Endereço e contato</summary><div class="form-grid">
   ${f('endereco','Endereço','maxlength="160"')}${f('compl','Complemento','maxlength="80"')}
   ${f('bairro','Bairro','maxlength="80"')}${f('municipio','Município','maxlength="80"')}
   ${f('uf','UF','maxlength="2"')}${f('ref','Ponto de referência','maxlength="160"')}
  </div></details></div>`}
function openTroForm(id){
 const src=troById(id);if(!src)return;
 const e=JSON.parse(JSON.stringify(src));let timer=null;
 const fld=(k,label,attrs='')=>`<div class="form-group"><label>${label}</label><input data-f="${k}" type="text" value="${esc(e[k])}" autocomplete="off" ${attrs}></div>`;
 const draw=()=>{
  const sig=troSiglas(e),orphan=!troShift(e);
  $('troFormBody').innerHTML=`
  <div class="hint" style="margin-bottom:10px">Pré-registro de apoio: não substitui o Talão de Registro de Ocorrência oficial. Confira os dados ao transcrever. Salva automaticamente ao digitar.</div>
  <div class="card"><h3>Plantão ligado</h3>
   ${orphan?`<div class="hint warn">O plantão original não está mais na agenda (${esc(troShiftLabel(e))}). A anotação foi mantida — religue a outro plantão se quiser.</div>`:''}
   <div class="form-group"><label>Plantão</label><select id="tfShift">${orphan?`<option value="">— manter retrato do plantão original —</option>`:''}${troShiftOpts(e.shiftId)}</select></div></div>
  <div class="card"><h3>Topo do talão</h3><div class="form-grid">
   <div class="form-group"><label>Data de emissão</label><input data-f="emissao" type="date" value="${esc(e.emissao)}"></div>
   ${fld('nro','Nº RO (talão oficial, ao transcrever)','maxlength="30"')}</div></div>
  <div class="card"><h3>Dados da ocorrência</h3><div class="form-grid">
   ${fld('cod','Cód. (opcional)','maxlength="20"')}${fld('natureza','Natureza da ocorrência','maxlength="160"')}
   ${fld('prefixo','Prefixo','maxlength="30"')}
   <div class="form-group"><label>Data do fato</label><input data-f="fatoData" type="date" value="${esc(e.fatoData)}"></div>
   <div class="form-group"><label>Hora do fato</label><input data-f="fatoHora" type="time" value="${esc(e.fatoHora)}"></div>
   ${fld('logradouro','Logradouro','maxlength="200"')}${fld('complemento','Complemento','maxlength="100"')}
   ${fld('bairro','Bairro','maxlength="80"')}${fld('municipio','Município','maxlength="80"')}
   ${fld('referencia','Ponto de referência','maxlength="200"')}${fld('outroLocal','Outro local relacionado a ocorrência','maxlength="200"')}
  </div><button class="btn small" type="button" id="tfGps">📍 Usar minha localização</button>
  <span class="hint">O GPS só sugere logradouro/bairro/município, em campos editáveis. Confira o endereço — o GPS pode errar.</span></div>
  <div class="card"><h3>Qualificação dos envolvidos</h3>
   <div class="hint">V vítima · A autor · T testemunha · S solicitante. Nome da mãe, CPF e RG são opcionais na anotação — dado sensível de terceiro, guardado só neste aparelho.</div>
   ${e.envolvidos.length>5?`<div class="hint warn">O talão comporta 5 envolvidos; acima disso, complemento em outro talão.</div>`:''}
   <div id="tfPeople">${e.envolvidos.map((p,i)=>troPersonHtml(p,i,sig[i])).join('')||'<div class="empty">Nenhum envolvido anotado.</div>'}</div>
   <button class="btn small" type="button" data-tro-act="addperson">＋ Adicionar envolvido</button></div>
  <div class="card"><h3>Histórico da ocorrência</h3>
   ${sig.length?`<div class="seg" style="margin-bottom:8px">${sig.map(s=>`<button type="button" class="chip" data-tro-act="sigla" data-s="${esc(s)}">Inserir ${esc(s)}</button>`).join('')}</div>`:''}
   <div class="form-group"><label>Sua versão dos fatos (use as siglas V/1, A/1…)</label>
   <textarea id="tfHist" rows="7" maxlength="8000">${esc(e.historico)}</textarea></div></div>
  <div class="card"><h3>Destino da ocorrência</h3>
   <div class="seg" role="radiogroup" aria-label="Destino">${[['local','Resolvido no local'],['ps','Pronto Socorro'],['dp','Delegacia Policial']].map(([k,v])=>`<button type="button" class="seg-btn ${e.destino===k?'on':''}" data-tro-act="destino" data-d="${k}">${v}</button>`).join('')}</div>
   ${e.destino==='ps'?`<div class="form-grid">${fld('medico','Médico','maxlength="120"')}${fld('crm','CRM','maxlength="30"')}
     <div class="form-group"><label>Hora de chegada</label><input data-f="psHora" type="time" value="${esc(e.psHora)}"></div></div>
     <div class="hint">A assinatura do médico é recolhida no papel, nunca no app.</div>`:''}
   ${e.destino==='dp'?`<div class="form-grid">${fld('delegacia','Delegacia Policial','maxlength="120"')}${fld('bo','Nº BO','maxlength="40"')}
     ${fld('delegado','Delegado/responsável','maxlength="120"')}</div>
     <label class="set-check"><input id="tfDpRecusou" type="checkbox" ${e.dpRecusou?'checked':''}><span><b>A DP recusou o registro</b><br><small class="mod-desc">Anote o responsável acima e participe por escrito ao Comandante.</small></span></label>
     <div class="hint">A assinatura do Delegado é recolhida no papel, nunca no app.</div>`:''}</div>
  <div class="card"><h3>Encarregado pelo preenchimento</h3><div class="form-grid">
   ${fld('encNome','Nome','maxlength="80"')}${fld('encMat','Matrícula','maxlength="20" inputmode="numeric"')}
   ${fld('cancelNota','Cancelamento (anotação)','maxlength="300" placeholder="Talão cancelado, substituído pelo nº…"')}
   ${fld('complementoNota','Complemento (anotação)','maxlength="300" placeholder="Complementa o RO nº…"')}
  </div><div class="hint">Autenticação/assinatura: só no papel.</div></div>
  <div class="card"><h3>Situação e vias</h3>
   <div class="seg" role="radiogroup" aria-label="Situação">${Object.entries(TRO_ST).map(([k,v])=>`<button type="button" class="seg-btn ${e.status===k?'on':''}" data-tro-act="status" data-s="${k}">${v}</button>`).join('')}</div>
   <div class="hint" style="margin:8px 0">Checklist das vias do talão:</div>
   ${[['branca','Via branca — Inspetor-de-Dia/Comandante'],['amarela','Via amarela — DP ou solicitante'],['rosa','Via rosa — com o condutor']].map(([k,v])=>`<label class="set-check"><input type="checkbox" data-via="${k}" ${e.vias[k]?'checked':''}><span>${v}</span></label>`).join('')}
  </div>`;
  bind()};
 const persist=()=>{e.updatedAt=Date.now();
  const i=state.tro.findIndex(x=>x.id===e.id);if(i>=0)state.tro[i]=JSON.parse(JSON.stringify(e));
  save();renderTro();renderTroBadge()};
 const soon=()=>{clearTimeout(timer);timer=setTimeout(persist,500)};
 const bind=()=>{
  $('troFormBody').querySelectorAll('[data-f]').forEach(inp=>inp.addEventListener('input',()=>{e[inp.dataset.f]=inp.value;soon()}));
  $('troFormBody').querySelectorAll('[data-p]').forEach(inp=>inp.addEventListener('input',()=>{e.envolvidos[Number(inp.dataset.p)][inp.dataset.k]=inp.value;soon()}));
  $('troFormBody').querySelectorAll('[data-via]').forEach(inp=>inp.addEventListener('change',()=>{e.vias[inp.dataset.via]=inp.checked;soon()}));
  const sh=$('tfShift');if(sh)sh.onchange=()=>{const s=state.shifts.find(x=>x.id===sh.value);
   if(s){e.shiftId=s.id;e.shiftSnap=troSnap(s);persist();draw()}};
  const hist=$('tfHist');if(hist)hist.addEventListener('input',()=>{e.historico=hist.value;soon()});
  const rec=$('tfDpRecusou');if(rec)rec.onchange=()=>{e.dpRecusou=rec.checked;soon()};
  const gps=$('tfGps');if(gps)gps.onclick=ev=>troGps(ev.currentTarget,addr=>{
   if(!addr)return;const parts=addr.split(' - ');
   if(parts[0])e.logradouro=parts[0];if(parts[1])e.bairro=parts[1];if(parts[2])e.municipio=parts[2];
   persist();draw()});
  $('troFormBody').querySelectorAll('[data-tro-act]').forEach(b=>b.onclick=()=>{
   const a=b.dataset.troAct;
   if(a==='addperson'){e.envolvidos.push(sanitizeTroPerson({cond:'V'}));persist();draw()}
   else if(a==='delperson'){e.envolvidos.splice(Number(b.dataset.i),1);persist();draw()}
   else if(a==='cond'){e.envolvidos[Number(b.dataset.i)].cond=b.dataset.c;persist();draw()}
   else if(a==='destino'){e.destino=e.destino===b.dataset.d?'':b.dataset.d;persist();draw()}
   else if(a==='status'){e.status=b.dataset.s;e.transcribedAt=e.status==='transcrito'?(e.transcribedAt||Date.now()):0;persist();draw()}
   else if(a==='sigla'){const t=$('tfHist');if(t){const s=b.dataset.s+' ';t.setRangeText(s,t.selectionStart,t.selectionEnd,'end');e.historico=t.value;soon();t.focus()}}})};
 const close=openModal(`<div class="modal-head"><h2>${IMGIC('anotar')}Pré TRO — completar</h2><button class="icon-btn" id="tfClose" aria-label="Fechar">×</button></div>
 <div id="troFormBody"></div>
 <div class="form-actions"><button class="btn" type="button" id="tfRead">👁 Ler / transcrever</button><button class="btn primary" type="button" id="tfDone">Pronto</button></div>`);
 draw();
 const finish=()=>{clearTimeout(timer);persist();close();renderAll()};
 $('tfClose').onclick=finish;$('tfDone').onclick=()=>{finish();toast('Anotação salva.')};
 $('tfRead').onclick=()=>{clearTimeout(timer);persist();close();openTroRead(e.id)}}

/* ---------- leitura / transcrição (página de leitura como no Livro) ---------- */
/* Mesmo padrão do "Passar a limpo" do Livro (js/book.js: bkFont/bv-bar/bk-paper):
   folha serifada em página, barra A−/A+ no topo, letra 19px passo 2 entre 14 e 30,
   preferência só na sessão (o Livro também não persiste). A folha do Pré TRO não
   usa a margem tracejada do livro — é anotação de apoio, não página de livro. */
let troFont=19;
function troPaperHtml(e){
 const head=/^(PRÉ-REGISTRO \(|DADOS DA OCORRÊNCIA|QUALIFICAÇÃO DOS ENVOLVIDOS|HISTÓRICO DA OCORRÊNCIA|DESTINO DA OCORRÊNCIA|ENCARREGADO PELO PREENCHIMENTO)/;
 return troText(e).split('\n').map(l=>{
  if(!l)return '<div class="tro-l tro-gap"></div>';
  const t=l.replace(/^_(.*)_$/,'$1');
  return `<div class="tro-l${head.test(t)?' tro-hd':''}">${esc(t)}</div>`}).join('')}
function openTroRead(id){
 const e=troById(id);if(!e)return;const txt=troText(e);
 const close=openModal(`<div class="modal-head"><h2>👁 Pré TRO — ler e transcrever</h2><button class="icon-btn" id="trClose" aria-label="Fechar">×</button></div>
 <div class="bv-bar"><button class="btn small" type="button" id="trSmaller" aria-label="Diminuir letra">A−</button><button class="btn small" type="button" id="trBigger" aria-label="Aumentar letra">A+</button><button class="btn small" type="button" id="trCopy">Copiar texto</button><button class="btn small" type="button" id="trPrint">🖨 Imprimir / PDF</button><button class="btn small primary" type="button" id="trWhats">💬 WhatsApp</button></div>
 <div class="tro-paper" id="trPaper" style="font-size:${troFont}px"><div class="tro-note">⚠ Sua versão dos fatos e os dados salvos, na ordem do talão. Pré-registro de apoio: não substitui o TRO oficial — confira os dados ao transcrever.</div>${troPaperHtml(e)}</div>
 <div class="card"><h3>Vias do talão</h3>
 ${[['branca','Via branca — Inspetor-de-Dia/Comandante'],['amarela','Via amarela — DP ou solicitante'],['rosa','Via rosa — com o condutor']].map(([k,v])=>`<label class="set-check"><input type="checkbox" data-via="${k}" ${e.vias[k]?'checked':''}><span>${v}</span></label>`).join('')}</div>
 <div class="form-actions">
 ${e.status!=='transcrito'?`<button class="btn ok" type="button" id="trDone">✓ Marcar como transcrito</button>`:''}
 <button class="btn" type="button" id="trEdit">Completar / editar</button><button class="btn" type="button" id="trBack">Fechar</button></div>`);
 const paper=$('trPaper');
 $('trSmaller').onclick=()=>{troFont=Math.max(14,troFont-2);paper.style.fontSize=troFont+'px'};
 $('trBigger').onclick=()=>{troFont=Math.min(30,troFont+2);paper.style.fontSize=troFont+'px'};
 document.querySelectorAll('#modalRoot [data-via]').forEach(inp=>inp.onchange=()=>{e.vias[inp.dataset.via]=inp.checked;e.updatedAt=Date.now();save();renderTro()});
 $('trClose').onclick=close;$('trBack').onclick=close;$('trPrint').onclick=()=>troPrint(e);
 $('trWhats').onclick=()=>{const url='https://wa.me/?text='+encodeURIComponent(txt),w=window.open(url,'_blank');if(w)w.opener=null;else location.href=url};
 $('trCopy').onclick=async()=>{try{await navigator.clipboard.writeText(txt);toast('Texto copiado.')}catch(err){const r=document.createRange();r.selectNodeContents(paper);const sel=getSelection();sel.removeAllRanges();sel.addRange(r);toast('Selecione e copie o texto da página.')}};
 const done=$('trDone');if(done)done.onclick=()=>{close();troSetStatus(id,'transcrito')};
 $('trEdit').onclick=()=>{close();openTroForm(id)}}


/* ---------- imprimir / PDF A4 (folha de apoio) ---------- */
/* Mesmo caminho do Imprimir do Livro (bkPrint): monta #printRoot, troca o título
   (vira o nome do PDF) e chama window.print() — o agente imprime ou salva em PDF
   A4 no próprio aparelho. Folha de apoio carimbada, nunca imitação do talão:
   sem brasão, sem cabeçalho oficial, sem linha de assinatura. Imprimir não muda
   situação nem dados da anotação. */
function troPrintHtml(e){
 const sig=troSiglas(e),stamp='PRÉ-REGISTRO (rascunho de apoio) — não substitui o TRO oficial';
 const row=(k,v)=>v?`<div class="tro-pr"><b>${esc(k)}:</b> ${esc(v)}</div>`:'';
 const sec=t=>`<div class="tro-ph">${esc(t)}</div>`;
 let h=`<div class="tro-pstamp">${stamp}</div><div class="tro-psub">Anotação de apoio do Plantões GCM, na ordem do talão. Confira os dados ao transcrever.</div>`;
 h+=row('Plantão ligado',troShiftLabel(e))+row('Data de emissão',e.emissao?fmtDate(e.emissao):'')+row('Nº RO (talão oficial)',e.nro);
 h+=sec('DADOS DA OCORRÊNCIA');
 h+=row('Cód.',e.cod)+row('Natureza da ocorrência',e.natureza)+row('Prefixo',e.prefixo)
  +row('Data do fato',e.fatoData?fmtDate(e.fatoData):'')+row('Hora do fato',e.fatoHora)
  +row('Logradouro',e.logradouro)+row('Complemento',e.complemento)+row('Bairro',e.bairro)
  +row('Município',e.municipio)+row('Ponto de referência',e.referencia)+row('Outro local relacionado a ocorrência',e.outroLocal);
 if(e.envolvidos.length){h+=sec('QUALIFICAÇÃO DOS ENVOLVIDOS');
  e.envolvidos.forEach((p,i)=>{h+=`<div class="tro-pb"><div class="tro-pn">${esc(sig[i])} — ${esc(TRO_COND[p.cond])}</div>`
   +row('Nome completo',p.nome)+row('Sexo',p.sexo)+row('Data de nasc.',p.nasc?fmtDate(p.nasc):'')
   +row('Nome da mãe',p.mae)+row('CPF',p.cpf)+row('RG',p.rg)+row('Órgão',p.orgao)+row('UF',p.ufRg)
   +row('Endereço',p.endereco)+row('Complemento',p.compl)+row('Bairro',p.bairro)+row('Município',p.municipio)
   +row('UF',p.uf)+row('Telefone',p.telefone)+row('Ponto de referência',p.ref)+'</div>'})}
 if(e.historico)h+=sec('HISTÓRICO DA OCORRÊNCIA')+`<div class="tro-phist">${esc(e.historico)}</div>`;
 if(e.destino){h+=sec('DESTINO DA OCORRÊNCIA');
  if(e.destino==='local')h+='<div class="tro-pr">Resolvido no local.</div>';
  if(e.destino==='ps')h+=row('Pronto Socorro','sim')+row('Hora de chegada',e.psHora)+row('Médico',e.medico)+row('CRM',e.crm);
  if(e.destino==='dp'){h+=row('Delegacia Policial',e.delegacia||'sim')+row('Nº BO',e.bo)+row('Delegado/responsável',e.delegado);
   if(e.dpRecusou)h+='<div class="tro-pr">A DP recusou o registro — participar por escrito ao Comandante.</div>'}}
 if(e.encNome||e.encMat)h+=sec('ENCARREGADO PELO PREENCHIMENTO')+row('Nome/Matrícula',[e.encNome,e.encMat].filter(Boolean).join(' / '));
 h+=row('Cancelamento',e.cancelNota)+row('Complemento',e.complementoNota);
 const vias=[['branca','branca'],['amarela','amarela'],['rosa','rosa']].filter(([k])=>e.vias[k]).map(([,v])=>v);
 if(vias.length)h+=`<div class="tro-pr">Vias entregues: ${esc(vias.join(', '))}.</div>`;
 h+=`<div class="tro-pfoot">${stamp}</div>`;
 return h}
function troPrint(e){
 let root=$('printRoot');if(!root){root=document.createElement('div');root.id='printRoot';document.body.appendChild(root)}
 root.className='tro-print';root.innerHTML=troPrintHtml(e);
 const old=document.title;document.title=`Pré TRO${e.natureza?' - '+e.natureza:''}${e.fatoData?' - '+fmtDate(e.fatoData):''}`;
 const back=()=>{document.title=old;root.className='';root.innerHTML='';window.removeEventListener('afterprint',back)};
 window.addEventListener('afterprint',back);setTimeout(back,60000);
 try{window.print()}catch(err){back();toast('Este navegador não conseguiu abrir a impressão.')}}

/* ---------- ligação da página ---------- */
(function(){
 const list=$('troList');if(!list)return;
 $('troNew').onclick=()=>openTroQuick();
 let t;$('troSearch').addEventListener('input',()=>{clearTimeout(t);t=setTimeout(()=>{tv.q=$('troSearch').value;renderTro()},120)});
 $('troChips').addEventListener('click',ev=>{const b=ev.target.closest('[data-st]');if(!b)return;tv.st=b.dataset.st;renderTro()});
 list.addEventListener('click',ev=>{const b=ev.target.closest('[data-tro]');if(!b)return;const id=b.dataset.id,a=b.dataset.tro;
  if(a==='view')openTroRead(id);else if(a==='edit')openTroForm(id);
  else if(a==='done')troSetStatus(id,'transcrito');
  else if(a==='undone')troSetStatus(id,'transcrever');
  else if(a==='del')troDelete(id)})})();
