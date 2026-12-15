'use strict';
/* ---------- Pré Autuações (v4.0) ----------
   state.fines = [{id,plate,vtype,color,make,model,place,lat,lon,ts,items:[{c,d,a,desc,g,x,v,p,m,s,q,custom}],note,st,stAt}]
   st: 'pendente' | 'efetivada' (lançada no sistema oficial) | 'ignorada' (fica guardada, não imprime nem conta). */
const VT={carro:{l:'Carro',i:'🚗'},moto:{l:'Moto',i:'🏍️'},caminhao:{l:'Caminhão',i:'🚛'},onibus:{l:'Ônibus',i:'🚌'},outros:{l:'Outros',i:'🚙'}};
const FST={pendente:'Pendente',efetivada:'Efetivada',ignorada:'Ignorada'};
const COLORS=['Branco','Preto','Prata','Cinza','Vermelho','Azul','Verde','Amarelo','Marrom','Bege','Laranja','Dourado','Vinho','Rosa','Roxo'];
const MAKES=['Chevrolet','Volkswagen','Fiat','Ford','Honda','Hyundai','Toyota','Renault','Nissan','Jeep','Yamaha','Mitsubishi','Peugeot','Citroën','Kia','BMW','Mercedes-Benz','Scania','Volvo','Iveco','Agrale','Marcopolo','Suzuki','Kawasaki','Shineray','Dafra','Haojue'];

/* ---------- placa ---------- */
const normPlate=s=>String(s||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,8);
const plateKind=p=>/^[A-Z]{3}[0-9]{4}$/.test(p)?'antiga':/^[A-Z]{3}[0-9][A-Z][0-9]{2}$/.test(p)?'mercosul':'';
const fmtPlate=p=>plateKind(p)==='antiga'?p.slice(0,3)+'-'+p.slice(3):p;
function plateAlt(p){const k=plateKind(p);if(k==='antiga')return p.slice(0,4)+'ABCDEFGHIJ'[+p[4]]+p.slice(5);if(k==='mercosul')return p.slice(0,3)+'-'+p[3]+'ABCDEFGHIJ'.indexOf(p[4])+p.slice(5);return''}

/* ---------- dados ---------- */
const cut=(v,n)=>String(v==null?'':v).replace(/\s+/g,' ').trim().slice(0,n);
function sanitizeItem(i){if(!i||typeof i!=='object')return null;const desc=cut(i.desc,200);if(!desc)return null;
 const g=CTB_GN[i.g]?i.g:'',x=Math.min(100,Math.max(1,Number(i.x)||1));
 return{c:/^\d{4}$/.test(String(i.c||''))?String(i.c):'',d:Math.min(9,Math.max(0,parseInt(i.d,10)||0)),a:cut(i.a,30),desc,g,x,v:Math.min(1e8,Math.max(0,Math.round(Number(i.v))||0)),p:Math.min(20,Math.max(0,parseInt(i.p,10)||0)),m:cut(i.m,200),s:cut(i.s,160),cp:/^[MER]{0,3}$/.test(String(i.cp||''))?String(i.cp||''):'',inf:cut(i.inf,40),cr:cut(i.cr,40),ct:/^[SAV]?$/.test(String(i.ct||''))?String(i.ct||''):'',q:i.q?1:0,custom:!!i.custom}}
function sanitizeFines(arr){
 if(!Array.isArray(arr))return[];const seen=new Set(),out=[];
 for(const f of arr){if(!f||typeof f!=='object')continue;const plate=normPlate(f.plate);if(!plate)continue;
  let id=typeof f.id==='string'&&f.id?f.id:uid();if(seen.has(id))id=uid();seen.add(id);
  const lat=Number(f.lat),lon=Number(f.lon),ok=Number.isFinite(lat)&&Number.isFinite(lon)&&Math.abs(lat)<=90&&Math.abs(lon)<=180&&(f.lat!==null&&f.lon!==null&&f.lat!==''&&f.lon!=='');
  out.push({id,plate,vtype:VT[f.vtype]?f.vtype:'',color:cut(f.color,30),make:cut(f.make,40),model:cut(f.model,50),place:cut(f.place,200),lat:ok?lat:null,lon:ok?lon:null,
   ts:Number.isFinite(Number(f.ts))&&Number(f.ts)>0?Number(f.ts):Date.now(),items:(Array.isArray(f.items)?f.items:[]).map(sanitizeItem).filter(Boolean).slice(0,20),
   note:String(f.note==null?'':f.note).slice(0,500),st:FST[f.st]?f.st:'pendente',stAt:Number(f.stAt)||0})}
 return out}
const fineItem=e=>({c:e.c,d:e.d,a:e.a,desc:e.desc,g:e.g,x:e.x,v:ctbValue(e),p:e.pt,m:e.m,s:e.s,cp:e.cp,inf:e.inf,cr:e.cr,ct:e.ct,q:e.q,custom:false});
const ptsTxt=n=>n?`${n} ponto${n===1?'':'s'}`:'pontos: não computável';
const itBadges=it=>`${it.cp&&!it.cp.includes('M')?'<span class="badge b-chk" title="Segundo o MBFT, esta infração não é de competência do órgão municipal">não é municipal</span>':''}${it.cr?`<span class="badge g-GG" title="Pode configurar crime de trânsito">${it.cr==='sim'?'crime de trânsito':'crime · '+esc(it.cr.replace(/^Arts?\.\s*/,'art. ').replace(/\s*do CTB\.?/,''))}</span>`:''}`;
const itInfo=it=>[it.inf?'Infrator: '+it.inf:'',it.ct==='A'?'só mediante abordagem':it.ct==='S'?'possível sem abordagem':''].filter(Boolean).join(' · ');
const itCode=it=>it.c?`${it.c.slice(0,3)}-${it.c.slice(3)}${it.d}`:'sem código';
const fActive=f=>f.st!=='ignorada';
const mvF=c=>state.settings.hideValues?'R$ •••••':fmtBRL(c);
const fineVeh=f=>[f.vtype?`${VT[f.vtype].i} ${VT[f.vtype].l}`:'',[f.make,f.model].filter(Boolean).join(' '),f.color].filter(Boolean).join(' · ')||'Veículo não detalhado';
const fineVehTxt=f=>[f.vtype?VT[f.vtype].l:'',[f.make,f.model].filter(Boolean).join(' '),f.color].filter(Boolean).join(' · ')||'—';
const finesOf=plate=>(state.fines||[]).filter(f=>f.plate===plate);
const dayStart=iso=>{const [y,m,d]=iso.split('-').map(Number);return new Date(y,m-1,d)};
const fTime=ts=>new Date(ts).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'});
const fDay=ts=>isoDate(new Date(ts));
const dtLocal=ts=>{const d=new Date(ts);return `${isoDate(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}`};

/* ---------- período ---------- */
const fv={m:'day',d:isoDate(new Date()),q:'',st:''};
function fnRange(){const a=dayStart(fv.d);
 if(fv.m==='week'){a.setDate(a.getDate()-a.getDay());const b=new Date(a);b.setDate(b.getDate()+7);return[a,b]}
 if(fv.m==='month'){const s=new Date(a.getFullYear(),a.getMonth(),1);return[s,new Date(s.getFullYear(),s.getMonth()+1,1)]}
 const b=new Date(a);b.setDate(b.getDate()+1);return[a,b]}
function fnLabel(){const [a,b]=fnRange(),t=isoDate(new Date()),now=Date.now();
 if(fv.m==='day')return cap(a.toLocaleDateString('pt-BR',{weekday:'long',day:'2-digit',month:'long'}))+(fv.d===t?' · Hoje':'');
 if(fv.m==='week'){const l=new Date(b);l.setDate(l.getDate()-1);const dm=d=>d.toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit'});return `${dm(a)} – ${dm(l)}`+(now>=a&&now<b?' · Esta semana':'')}
 return cap(a.toLocaleDateString('pt-BR',{month:'long',year:'numeric'}))}
function fnShift(n){const a=dayStart(fv.d);if(fv.m==='day')a.setDate(a.getDate()+n);else if(fv.m==='week')a.setDate(a.getDate()+7*n);else{a.setDate(1);a.setMonth(a.getMonth()+n)}fv.d=isoDate(a);renderFines()}
const finesIn=(a,b)=>(state.fines||[]).filter(f=>f.ts>=a.getTime()&&f.ts<b.getTime());


/* ---------- compartilhar autuação (WhatsApp) ---------- */
const fsOpt={val:true,med:true,obs:true,loc:true,ag:true};
function buildFineText(f,o){
 const d=new Date(f.ts),pd=n=>String(n).padStart(2,'0'),vt=f.vtype&&VT[f.vtype]?VT[f.vtype]:null;
 const L=['🚨 *PRÉ-AUTUAÇÃO DE TRÂNSITO*',`🗓️ ${pd(d.getDate())}/${pd(d.getMonth()+1)}/${d.getFullYear()} às ${fTime(f.ts)}`,''];
 L.push(`${vt?vt.i:'🚗'} *Placa:* ${fmtPlate(f.plate)}`);
 const veh=fineVehTxt(f);if(veh&&veh!=='—')L.push(`🔹 ${veh}`);
 if(o.loc&&(f.place||f.lat!==null)){L.push('');if(f.place)L.push(`📍 *Local:* ${f.place}`);if(f.lat!==null&&f.lat!==undefined)L.push(`🗺️ https://www.google.com/maps?q=${f.lat},${f.lon}`)}
 const its=f.items||[];L.push('',`📋 *Infraç${its.length===1?'ão':'ões'} (${its.length})*`);
 let tv=0,tp=0;
 its.forEach((it,i)=>{tv+=it.v||0;tp+=it.p||0;
  L.push('',`*${i+1}.* ${itCode(it)}${it.a?' · Art. '+it.a:''}${it.g?' · '+CTB_GN[it.g]:''}`,it.desc);
  if(o.val&&it.g)L.push(`💰 ${fmtBRL(it.v)}${it.x>1?' (x'+it.x+')':''} · ${it.p?it.p+' ponto'+(it.p===1?'':'s'):'sem pontos'}`);
  if(o.med&&it.m)L.push(`🔧 Medida: ${it.m}`);
  if(o.med&&it.s)L.push(`⛔ ${it.s}`);
  if(it.cr)L.push(`⚖️ Pode configurar crime de trânsito${it.cr==='sim'?'':' ('+it.cr.replace(/\s*do CTB\.?/,'')+')'}`)});
 if(o.val&&its.length>1&&tv)L.push('',`💵 *Total: ${fmtBRL(tv)}* · ${tp} ponto${tp===1?'':'s'}`);
 if(o.obs&&f.note)L.push('',`📝 *Obs.:* ${f.note}`);
 L.push('',f.st==='efetivada'?'✅ Situação: lançada no sistema oficial':'⏳ Situação: pendente de lançamento');
 if(o.ag&&state.settings.userName)L.push(`👮 GCM ${state.settings.userName} · Campos dos Goytacazes`);
 L.push('_Pré-cadastro de apoio. Vale o auto lançado no sistema oficial._');
 return L.join('\n')}
function openFineShare(id){
 const f=fineById(id);if(!f)return;let txt='';
 const close=openModal(`<div class="modal-head"><h2>📲 Compartilhar autuação</h2><button class="icon-btn" id="fsClose" aria-label="Fechar">×</button></div>
 <div class="hint" style="margin-bottom:10px">Escolha o que vai na mensagem. A prévia abaixo é exatamente o que será enviado.</div>
 <div class="fs-opts">${[['val','Valores e pontos'],['med','Medida administrativa'],['loc','Local e mapa'],['obs','Observações'],['ag','Meu nome']].map(([k,l])=>`<label><input type="checkbox" data-o="${k}" ${fsOpt[k]?'checked':''}> ${l}</label>`).join('')}</div>
 <pre class="share-prev" id="fsPrev" style="margin-top:12px"></pre>
 <div class="form-actions"><button class="btn primary" id="fsGo">💬 Enviar pelo WhatsApp</button><button class="btn" id="fsCopy">Copiar texto</button><button class="btn" id="fsCancel">Fechar</button></div>`);
 const paint=()=>{txt=buildFineText(f,fsOpt);$('fsPrev').textContent=txt};
 document.querySelectorAll('.fs-opts [data-o]').forEach(c=>c.addEventListener('change',()=>{fsOpt[c.dataset.o]=c.checked;paint()}));
 $('fsClose').onclick=close;$('fsCancel').onclick=close;
 /* sem 'noopener' nas features: com ele window.open retorna null mesmo abrindo, e o plano B navegaria a própria página; cortar o opener logo após abrir dá a mesma proteção mantendo a detecção de bloqueio */
 $('fsGo').onclick=()=>{const url='https://wa.me/?text='+encodeURIComponent(txt),w=window.open(url,'_blank');if(w)w.opener=null;else location.href=url};
 $('fsCopy').onclick=async()=>{try{await navigator.clipboard.writeText(txt);toast('Texto copiado.')}catch(e){const r=document.createRange();r.selectNodeContents($('fsPrev'));const sel=getSelection();sel.removeAllRanges();sel.addRange(r);toast('Selecione e copie o texto da prévia.')}};
 paint()}

/* ---------- lista ---------- */
function fineCard(f){
 const kind=plateKind(f.plate),its=f.items.map(it=>`<li><div class="fi-top"><b class="fcode">${esc(itCode(it))}</b>${it.a?`<span class="muted">art. ${esc(it.a)}</span>`:''}${it.g?`<span class="badge g-${it.g}">${CTB_GN[it.g]}</span>`:''}${itBadges(it)}${it.q?'<span class="badge b-chk" title="Confira este dado no sistema oficial">conferir</span>':''}</div><div>${esc(it.desc)}</div>${it.g?`<div class="hint">${mvF(it.v)}${it.x>1?` (x${it.x})`:''} · ${ptsTxt(it.p)}${it.m?' · Medida: '+esc(it.m):''}${it.s?' · '+esc(it.s):''}${itInfo(it)?' · '+esc(itInfo(it)):''}</div>`:''}</li>`).join('');
 const acts=f.st==='ignorada'?`<button class="btn small ok" data-fa="pend" data-id="${esc(f.id)}">↩ Reativar</button><button class="btn small" data-fa="edit" data-id="${esc(f.id)}">Editar</button><button class="btn small danger" data-fa="del" data-id="${esc(f.id)}">Excluir</button>`
  :`${f.st==='pendente'?`<button class="btn small ok" data-fa="ok" data-id="${esc(f.id)}">✓ Efetivada no sistema</button>`:`<button class="btn small" data-fa="pend" data-id="${esc(f.id)}">↩ Voltar a pendente</button>`}<button class="btn small" data-fa="edit" data-id="${esc(f.id)}">Editar</button><button class="btn small" data-fa="again" data-id="${esc(f.id)}">${IC('plus')}Nova nesta placa</button><button class="btn small" data-fa="ign" data-id="${esc(f.id)}">Ignorar</button><button class="btn small danger" data-fa="del" data-id="${esc(f.id)}">Excluir</button>`;
 return `<div class="fine st-${f.st}"><div class="fine-top"><span class="plate ${kind}">${esc(fmtPlate(f.plate))}</span>${copyBtn(fmtPlate(f.plate))}<div class="fine-veh">${esc(fineVeh(f))}</div><span class="badge fs-${f.st}">${FST[f.st]}${f.st==='efetivada'&&f.stAt?' · '+esc(fmtDT(f.stAt)):''}</span><button type="button" class="fn-share" data-fa="share" data-id="${esc(f.id)}" title="Compartilhar no WhatsApp">📲 Compartilhar</button></div>
 <div class="s-meta">${esc(fTime(f.ts))} · 📍 <span class="loc">${esc(f.place||'Local não informado')}</span>${copyBtn(f.place)}${f.lat!==null?` · <a class="fn-map" href="https://www.google.com/maps?q=${f.lat},${f.lon}" target="_blank" rel="noopener noreferrer">mapa</a>`:''}</div>
 <ul class="fine-items">${its||'<li class="muted">Sem infrações.</li>'}</ul>${f.note?`<div class="note-sum">${esc(f.note)}</div>`:''}<div class="s-actions">${acts}</div></div>`}
function renderFines(){
 if(!$('fnList'))return;
 $('fnCtbVer').textContent=CTB_VERSION;
 document.querySelectorAll('#fnMode .seg-btn').forEach(b=>b.classList.toggle('on',b.dataset.m===fv.m));
 $('fnLabel').textContent=fnLabel();
 const [a,b]=fnRange(),all=finesIn(a,b),act=all.filter(fActive),pend=act.filter(f=>f.st==='pendente'),efet=act.filter(f=>f.st==='efetivada'),ign=all.length-act.length;
 const nI=act.reduce((n,f)=>n+f.items.length,0);
 $('fnSum').innerHTML=`<span><b>${act.length}</b> autuaç${act.length===1?'ão':'ões'}</span><span><b>${nI}</b> infraç${nI===1?'ão':'ões'}</span><span class="${pend.length?'warn':''}"><b>${pend.length}</b> pendente${pend.length===1?'':'s'}</span><span><b>${efet.length}</b> efetivada${efet.length===1?'':'s'}</span>${ign?`<span class="muted"><b>${ign}</b> ignorada${ign===1?'':'s'} (não contam)</span>`:''}${fv.m==='day'&&pend.length>1?`<button class="btn small ok" data-fa="okall">✓ Efetivar todas (${pend.length})</button>`:''}`;
 const q=ctbNorm(fv.q),qp=normPlate(fv.q);
 const list=all.filter(f=>(!fv.st||f.st===fv.st)&&(!q||normPlate(f.plate).includes(qp)&&qp.length>=2||ctbNorm(`${f.place} ${f.make} ${f.model} ${f.color} ${f.note} ${f.items.map(i=>itCode(i)+' '+i.a+' '+i.desc).join(' ')}`).includes(q))).sort((x,y)=>y.ts-x.ts);
 if(!list.length){$('fnList').innerHTML=`<div class="empty">${all.length?'Nenhuma autuação com este filtro.':'Nenhuma pré-autuação neste período. Use “＋ Autuar” para cadastrar.'}</div>`;return}
 const groups=new Map();for(const f of list){const k=fDay(f.ts);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(f)}
 $('fnList').innerHTML=[...groups].map(([k,xs])=>`${fv.m==='day'?'':`<div class="month-head"><div>${cap(fmtDate(k,{weekday:'long',day:'2-digit',month:'long'}))}</div><span>${xs.filter(fActive).length} autuaç${xs.filter(fActive).length===1?'ão':'ões'}</span></div>`}<div class="shift-list">${xs.map(fineCard).join('')}</div>`).join('')}
function renderFineBadge(){const el=$('fineBd');if(!el)return;const t=isoDate(new Date()),n=(state.fines||[]).filter(f=>f.st==='pendente'&&fDay(f.ts)===t).length;el.textContent=n>9?'9+':n;el.classList.toggle('hidden',!n)}

/* ---------- ações ---------- */
function fineById(id){return(state.fines||[]).find(f=>f.id===id)}
function fineSave(msg,undo){if(save()){renderAll();if(msg)toast(msg,undo&&'Desfazer',undo)}}
function fineSetSt(id,st,msg){const f=fineById(id);if(!f)return;const o={st:f.st,stAt:f.stAt};f.st=st;f.stAt=st==='efetivada'?Date.now():0;
 fineSave(msg,()=>{f.st=o.st;f.stAt=o.stAt;save();renderAll()})}
function fineDelete(id){const i=state.fines.findIndex(f=>f.id===id);if(i<0)return;const f=state.fines[i];
 if(!confirm(`Excluir a autuação da placa ${fmtPlate(f.plate)}?\n\nA exclusão apaga o registro e ele não será mais usado como alerta. Para guardar só como histórico, use “Ignorar”.`))return;
 state.fines=state.fines.filter(x=>x.id!==id);
 if(save()){renderAll();toast('Autuação excluída.','Desfazer',()=>{state.fines.splice(Math.min(i,state.fines.length),0,f);save();renderAll()})}else state.fines.splice(i,0,f)}
function fineIgnore(id){const f=fineById(id);if(!f)return;
 if(!confirm(`Ignorar a autuação da placa ${fmtPlate(f.plate)}?\n\nEla deixa de ser impressa e contabilizada, mas fica guardada: se esta placa for cadastrada de novo, o app avisa que existem autuações ignoradas.`))return;
 fineSetSt(id,'ignorada','Autuação ignorada.')}
function fineOkAll(){const [a,b]=fnRange(),ps=finesIn(a,b).filter(f=>f.st==='pendente');if(!ps.length)return;
 if(!confirm(`Marcar as ${ps.length} pendentes deste dia como efetivadas no sistema oficial?`))return;
 const now=Date.now();ps.forEach(f=>{f.st='efetivada';f.stAt=now});
 if(save()){renderAll();toast(`${ps.length} marcadas como efetivadas.`,'Desfazer',()=>{ps.forEach(f=>{f.st='pendente';f.stAt=0});save();renderAll()})}}

/* ---------- alerta de ignoradas ---------- */
function ignoredList(arr){return arr.map(f=>`<div class="ign-row"><div><b>${esc(fTime(f.ts))} · ${esc(fmtDate(fDay(f.ts)))}</b> · ${esc(f.place||'Local não informado')}<div class="hint">${f.items.map(i=>esc(itCode(i)+' — '+i.desc)).join('<br>')||'Sem infrações'}</div></div><button type="button" class="btn small ok" data-react="${esc(f.id)}">↩ Reativar</button></div>`).join('')}
function openIgnoredAlert(plate,exceptId){
 const arr=finesOf(plate).filter(f=>f.st==='ignorada'&&f.id!==exceptId);if(!arr.length)return;
 const close=openModal(`<div class="modal-head"><h2>${IC('warn')}Autuações ignoradas</h2><button class="icon-btn" id="igClose" aria-label="Fechar">×</button></div>
 <div class="hint" style="margin-bottom:10px">O veículo <b>${esc(fmtPlate(plate))}</b> possui ${arr.length} autuaç${arr.length===1?'ão ignorada':'ões ignoradas'} anteriormente. Analise antes de lançar.</div><div id="igBox">${ignoredList(arr)}</div>
 <div class="form-actions"><button class="btn primary" id="igOk">Entendi</button></div>`);
 $('igClose').onclick=close;$('igOk').onclick=close;
 $('igBox').addEventListener('click',e=>{const b=e.target.closest('[data-react]');if(!b)return;const f=fineById(b.dataset.react);if(!f)return;f.st='pendente';f.stAt=0;save();renderAll();b.closest('.ign-row').remove();toast('Autuação reativada.')})}

/* ---------- localização (GPS + endereço) ---------- */
function getPosition(){return new Promise((res,rej)=>{if(!navigator.geolocation)return rej(Error('GPS indisponível neste aparelho.'));navigator.geolocation.getCurrentPosition(res,e=>rej(Error(e&&e.code===1?'Permissão de localização negada.':'Não foi possível obter a localização.')),{enableHighAccuracy:true,timeout:15000,maximumAge:20000})})}
async function reverseGeocode(lat,lon){
 const ctl=new AbortController(),t=setTimeout(()=>ctl.abort(),8000);
 try{const r=await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lon}&zoom=18&addressdetails=1&accept-language=pt-BR`,{signal:ctl.signal,headers:{Accept:'application/json'}});if(!r.ok)throw Error();const j=await r.json(),a=j.address||{};
  const road=a.road||a.pedestrian||a.footway||a.path||a.residential||'',bairro=a.suburb||a.neighbourhood||a.quarter||a.city_district||'',cid=a.city||a.town||a.village||a.municipality||'';
  const s=[road?road+(a.house_number?', '+a.house_number:''):'',bairro,cid].filter(Boolean).join(' - ');return s||String(j.display_name||'').split(',').slice(0,3).join(',').trim()}
 finally{clearTimeout(t)}}

/* ---------- formulário ---------- */
function openFineForm(id,preset){
 const ex=id?fineById(id):null;if(id&&!ex)return;
 const d=ex?JSON.parse(JSON.stringify(ex)):{plate:'',vtype:'',color:'',make:'',model:'',place:'',lat:null,lon:null,ts:Date.now(),items:[],note:'',st:'pendente',stAt:0,...(preset||{})};
 const items=d.items.slice();let vtype=d.vtype,geo={lat:d.lat,lon:d.lon,acc:null,dirty:!!d.place&&!!ex,req:0},vdirty=!!ex;
 const makes=[...new Set([...(state.fines||[]).map(f=>f.make).filter(Boolean),...MAKES])],models=[...new Set((state.fines||[]).map(f=>f.model).filter(Boolean))].slice(0,60);
 const close=openModal(`<div class="modal-head"><h2>${ex?'Editar pré-autuação':'Nova pré-autuação'}</h2><button class="icon-btn" id="ftClose" aria-label="Fechar">×</button></div>
 <form id="fineForm" novalidate><div class="form-layout">
 <div class="form-group full"><label for="ftPlate">Placa *</label><input id="ftPlate" type="text" maxlength="8" autocapitalize="characters" autocomplete="off" spellcheck="false" placeholder="ABC1D23 ou ABC-1234" class="plate-in"><div class="hint" id="ftPlateInfo" aria-live="polite"></div></div>
 <div class="form-group full hidden" id="ftIgn"></div>
 <div class="form-group full"><span class="lbl" id="lblVt">Tipo de veículo</span><div class="seg" id="ftVt" role="radiogroup" aria-labelledby="lblVt">${Object.entries(VT).map(([k,v])=>`<button type="button" role="radio" class="seg-btn" data-v="${k}">${v.i} ${v.l}</button>`).join('')}</div></div>
 <div class="form-group"><label for="ftColor">Cor</label><input id="ftColor" type="text" maxlength="30" list="ftColors" autocomplete="off"><datalist id="ftColors">${COLORS.map(c=>`<option value="${c}">`).join('')}</datalist></div>
 <div class="form-group"><label for="ftMake">Fabricante</label><input id="ftMake" type="text" maxlength="40" list="ftMakes" autocomplete="off" placeholder="Ex.: Fiat"><datalist id="ftMakes">${makes.map(c=>`<option value="${esc(c)}">`).join('')}</datalist></div>
 <div class="form-group full"><label for="ftModel">Modelo</label><input id="ftModel" type="text" maxlength="50" list="ftModels" autocomplete="off" placeholder="Ex.: Uno"><datalist id="ftModels">${models.map(c=>`<option value="${esc(c)}">`).join('')}</datalist><div class="hint" id="ftAuto"></div></div>
 <div class="form-group full"><label for="ftPlace">Local da autuação</label><textarea id="ftPlace" rows="3" maxlength="200" autocomplete="off" placeholder="Rua, número, bairro" style="resize:vertical;min-height:72px"></textarea><div class="fn-geo"><button type="button" class="btn small" id="ftGps">📍 Usar minha localização</button><span class="hint" id="ftGeoInfo" aria-live="polite"></span></div></div>
 <div class="form-group full"><label for="ftWhen">Data e hora</label><input id="ftWhen" type="datetime-local"></div>
 <div class="form-group full"><span class="lbl">Infrações * <span class="hint" id="ftCount"></span></span><div id="ftItems" class="ft-items"></div><input id="ftSearch" type="text" autocomplete="off" placeholder="Digite: avanço de sinal, celular, cinto, fila dupla, art. 181…" aria-label="Buscar infração"><div id="ftRes" class="ft-res hidden" role="listbox"></div><div class="hint">Só é possível autuar infrações listadas no manual (MBFT). Para cada infração a mais na mesma autuação, digite no campo acima.</div></div>
 <div class="form-group full"><label for="ftNote">Observações</label><textarea id="ftNote" rows="2" maxlength="500" placeholder="Opcional"></textarea></div>
 </div><div class="form-actions"><button class="btn primary" type="submit">${ex?'Salvar alterações':'Salvar pré-autuação'}</button><button class="btn" type="button" id="ftCancel">Cancelar</button></div></form>`);
 $('ftPlate').value=d.plate?fmtPlate(d.plate):'';$('ftColor').value=d.color;$('ftMake').value=d.make;$('ftModel').value=d.model;$('ftPlace').value=d.place;$('ftWhen').value=dtLocal(d.ts);$('ftNote').value=d.note||'';
 $('ftClose').onclick=close;$('ftCancel').onclick=close;
 const paintVt=()=>document.querySelectorAll('#ftVt .seg-btn').forEach(b=>{const on=b.dataset.v===vtype;b.classList.toggle('on',on);b.setAttribute('aria-checked',on)});paintVt();
 $('ftVt').addEventListener('click',e=>{const b=e.target.closest('[data-v]');if(!b)return;vtype=vtype===b.dataset.v?'':b.dataset.v;vdirty=true;paintVt()});
 ['ftColor','ftMake','ftModel'].forEach(i=>$(i).addEventListener('input',()=>{vdirty=true;$('ftAuto').textContent=''}));
 /* placa: formato, alertas e preenchimento pelo histórico */
 const plate=()=>normPlate($('ftPlate').value);
 function plateUi(){const p=plate(),k=plateKind(p),box=$('ftPlateInfo'),ign=$('ftIgn');box.className='hint';
  if(!p)box.textContent='Somente a placa é obrigatória.';
  else if(k)box.textContent=`Placa ${k==='mercosul'?'Mercosul':'antiga'} · equivalente ${k==='mercosul'?'no padrão antigo':'no padrão Mercosul'}: ${plateAlt(p)}`;
  else if(p.length>=7){box.textContent='Formato não reconhecido (esperado ABC-1234 ou ABC1D23).';box.className='hint warn'}
  else box.textContent='Digitando…';
  const prev=k?finesOf(p).filter(f=>f.id!==id):[],ig=prev.filter(f=>f.st==='ignorada'),today=prev.filter(f=>f.st!=='ignorada'&&fDay(f.ts)===fDay(Date.now()));
  let h='';
  if(ig.length)h+=`<div class="ign-box"><b>${IC('warn')}Este veículo possui ${ig.length} autuaç${ig.length===1?'ão ignorada':'ões ignoradas'}</b>${ignoredList(ig)}</div>`;
  if(today.length)h+=`<div class="ign-box info"><b>ℹ Já há ${today.length} pré-autuaç${today.length===1?'ão':'ões'} desta placa hoje.</b></div>`;
  ign.innerHTML=h;ign.classList.toggle('hidden',!h);
  if(!ex&&k&&!vdirty&&prev.length){const l=prev.sort((a,b)=>b.ts-a.ts)[0];if(l.vtype||l.color||l.make||l.model){vtype=l.vtype;$('ftColor').value=l.color;$('ftMake').value=l.make;$('ftModel').value=l.model;paintVt();$('ftAuto').textContent='Dados do veículo preenchidos pelo cadastro anterior desta placa.'}}}
 $('ftPlate').addEventListener('input',()=>{const el=$('ftPlate'),p=normPlate(el.value);el.value=plateKind(p)==='antiga'?fmtPlate(p):p;plateUi()});plateUi();
 $('ftIgn').addEventListener('click',e=>{const b=e.target.closest('[data-react]');if(!b)return;const f=fineById(b.dataset.react);if(!f)return;f.st='pendente';f.stAt=0;save();renderAll();plateUi();toast('Autuação reativada.')});
 /* localização */
 const geoInfo=()=>{const el=$('ftGeoInfo');el.innerHTML=geo.lat!==null?`GPS${geo.acc?` ±${Math.round(geo.acc)} m`:''} · <a class="fn-map" href="https://www.google.com/maps?q=${geo.lat},${geo.lon}" target="_blank" rel="noopener noreferrer">ver no mapa</a>`:''};
 /* GPS só manual: nada de localizar ao abrir — coordenadas só saem do aparelho (Nominatim) quando a pessoa toca em "Usar minha localização" */
 async function locate(){const my=++geo.req,info=$('ftGeoInfo');info.textContent='Obtendo localização…';
  try{const pos=await getPosition();if(my!==geo.req||!$('ftPlace'))return;geo.lat=+pos.coords.latitude.toFixed(6);geo.lon=+pos.coords.longitude.toFixed(6);geo.acc=pos.coords.accuracy;
   const coords=`${geo.lat}, ${geo.lon}`;$('ftPlace').value=coords;geoInfo();
   try{const addr=await reverseGeocode(geo.lat,geo.lon);if(my===geo.req&&$('ftPlace')&&addr){$('ftPlace').value=addr;geo.dirty=false}}catch(e){if(my===geo.req&&$('ftGeoInfo'))info.insertAdjacentHTML('afterbegin','Endereço indisponível (usando coordenadas) · ')}}
  catch(e){if(my===geo.req&&$('ftGeoInfo'))info.textContent=e.message+' Digite o local.'}}
 const grow=()=>{const t=$('ftPlace');if(t){t.style.height='auto';t.style.height=Math.max(72,t.scrollHeight+2)+'px'}};const pv=Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value');Object.defineProperty($('ftPlace'),'value',{get(){return pv.get.call(this)},set(v){pv.set.call(this,v);grow()}});$('ftPlace').addEventListener('input',()=>{geo.dirty=true;grow()});$('ftGps').onclick=()=>{geo.dirty=false;locate()};
 geoInfo();
 /* infrações */
 const paintItems=()=>{$('ftItems').innerHTML=items.length?items.map((it,i)=>`<div class="ft-item"><div class="ft-item-main"><div class="fi-top"><b class="fcode">${esc(itCode(it))}</b>${it.a?`<span class="muted">art. ${esc(it.a)}</span>`:''}${it.g?`<span class="badge g-${it.g}">${CTB_GN[it.g]}</span>`:''}${itBadges(it)}${it.q?'<span class="badge b-chk">conferir</span>':''}</div><div>${esc(it.desc)}</div>${it.g?`<div class="hint">${mvF(it.v)}${it.x>1?` (x${it.x})`:''} · ${ptsTxt(it.p)}${it.m?' · Medida: '+esc(it.m):''}${it.s?' · '+esc(it.s):''}${itInfo(it)?' · '+esc(itInfo(it)):''}</div>`:''}</div><button type="button" class="icon-btn" data-rm="${i}" aria-label="Remover infração">×</button></div>`).join(''):'<div class="hint">Nenhuma infração adicionada ainda.</div>';const se=$('ftSearch');if(se)se.placeholder=items.length?'＋ Outra infração: digite aqui…':'Digite: avanço de sinal, celular, cinto, fila dupla, art. 181…';const ct=$('ftCount');if(ct)ct.textContent=items.length?`(${items.length} adicionada${items.length===1?'':'s'})`:''};paintItems();
 const has=e=>items.some(i=>!i.custom&&i.c===e.c&&i.d===e.d&&i.a===e.a&&i.desc===e.desc);
 const showRes=()=>{const q=$('ftSearch').value,box=$('ftRes');if(!q.trim()){box.classList.add('hidden');box.innerHTML='';return}
  const r=ctbSearch(q,8);box.classList.remove('hidden');
  box.innerHTML=r.length?r.map(e=>`<button type="button" class="ft-opt" data-ci="${CTB.indexOf(e)}"><div class="fi-top"><b class="fcode">${esc(ctbCode(e))}</b><span class="muted">art. ${esc(e.a)}</span><span class="badge g-${e.g}">${CTB_GN[e.g]}</span><span class="muted">${e.g?fmtBRL(ctbValue(e))+(e.x>1?' (x'+e.x+')':'')+' · '+(e.pt?e.pt+' pts':'sem pontos'):'valor: ver manual'}</span>${itBadges(e)}</div><div>${esc(e.desc)}</div>${e.m?`<div class="hint">Medida: ${esc(e.m)}</div>`:''}</button>`).join(''):'<div class="hint" style="padding:8px">Nada encontrado no catálogo. Use “Outra infração (digitar)”.</div>'};
 $('ftSearch').addEventListener('input',showRes);
 $('ftRes').addEventListener('click',e=>{const b=e.target.closest('[data-ci]');if(!b)return;const en=CTB[+b.dataset.ci];if(!en)return;if(has(en)){toast('Essa infração já foi adicionada.');return}items.push(fineItem(en));paintItems();$('ftSearch').value='';showRes();$('ftSearch').focus();try{$('ftSearch').scrollIntoView({block:'center',behavior:'smooth'})}catch(x){}});
 $('ftItems').addEventListener('click',e=>{const b=e.target.closest('[data-rm]');if(!b)return;items.splice(+b.dataset.rm,1);paintItems()});
 /* salvar */
 $('fineForm').addEventListener('submit',e=>{e.preventDefault();
  const p=plate();if(!p){toast('Informe a placa do veículo.');$('ftPlate').focus();return}
  if(!plateKind(p)&&!confirm(`A placa “${p}” não está no formato ABC-1234 nem ABC1D23.\n\nSalvar mesmo assim?`)){$('ftPlate').focus();return}
  if(!items.length){toast('Adicione ao menos uma infração.');$('ftSearch').focus();return}
  const ts=new Date($('ftWhen').value).getTime();if(!Number.isFinite(ts)){toast('Informe data e hora válidas.');return}
  const rec={id:ex?ex.id:uid(),plate:p,vtype,color:cut($('ftColor').value,30),make:cut($('ftMake').value,40),model:cut($('ftModel').value,50),place:cut($('ftPlace').value,200),lat:geo.lat,lon:geo.lon,ts,items,note:$('ftNote').value.trim().slice(0,500),st:ex?ex.st:'pendente',stAt:ex?ex.stAt:0};
  const hadIgn=!ex&&finesOf(p).some(f=>f.st==='ignorada');
  if(ex)state.fines=state.fines.map(f=>f.id===ex.id?rec:f);else state.fines=[...(state.fines||[]),rec];
  if(!save())return;close();fv.d=fDay(ts);fv.q='';fv.st='';$('fnSearch').value='';$('fnStatus').value='';if(page!=='fines')navigate('fines');else renderAll();
  toast(ex?'Pré-autuação atualizada.':'Pré-autuação cadastrada.');if(hadIgn)setTimeout(()=>openIgnoredAlert(p,rec.id),250)});
 $('ftPlate').focus()}

/* ---------- impressão (um único arquivo com o dia, a semana ou o mês) ---------- */
function fineScope(sc){const a=dayStart(fv.d);let s,e;
 if(sc==='week'){s=new Date(a);s.setDate(s.getDate()-s.getDay());e=new Date(s);e.setDate(e.getDate()+7)}
 else if(sc==='month'){s=new Date(a.getFullYear(),a.getMonth(),1);e=new Date(a.getFullYear(),a.getMonth()+1,1)}
 else{s=a;e=new Date(a);e.setDate(e.getDate()+1)}
 const l=new Date(e);l.setDate(l.getDate()-1);const dm=d=>d.toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit',year:'numeric'});
 return{s,e,title:sc==='day'?cap(s.toLocaleDateString('pt-BR',{weekday:'long',day:'2-digit',month:'long',year:'numeric'})):sc==='week'?`Semana de ${dm(s)} a ${dm(l)}`:cap(s.toLocaleDateString('pt-BR',{month:'long',year:'numeric'}))}}
function fineSheet(sc,onlyPend,showVal){
 const P=fineScope(sc),me=state.settings.userName,list=finesIn(P.s,P.e).filter(f=>fActive(f)&&(!onlyPend||f.st==='pendente')).sort((x,y)=>x.ts-y.ts);
 const pend=list.filter(f=>f.st==='pendente').length,nI=list.reduce((n,f)=>n+f.items.length,0);
 const row=(f,n)=>`<tr><td class="c">${n}</td><td class="c">${esc(fTime(f.ts))}</td><td class="pl">${esc(fmtPlate(f.plate))}</td><td>${esc(fineVehTxt(f))}</td><td>${esc(f.place||'—')}${f.note?`<div class="pn">Obs.: ${esc(f.note)}</div>`:''}</td><td>${f.items.map(it=>`<div>• <b>${esc(itCode(it))}</b>${it.a?` · art. ${esc(it.a)}`:''} — ${esc(it.desc)}${showVal&&it.g?` <i>(${fmtBRL(it.v)} · ${it.p?it.p+' pts':'sem pontos'})</i>`:''}</div>`).join('')}</td><td class="c">${f.st==='efetivada'?`☑ Lançada${f.stAt?`<div class="pn">${esc(fmtDT(f.stAt))}</div>`:''}`:'☐'}</td></tr>`;
 let body='',n=0,last='';
 for(const f of list){const k=fDay(f.ts);if(sc!=='day'&&k!==last){last=k;body+=`<tr class="dh"><td colspan="7">${esc(cap(fmtDate(k,{weekday:'long',day:'2-digit',month:'long'})))}</td></tr>`}body+=row(f,++n)}
 return `<div class="pr-head"><div><h1>Pré Autuações de Trânsito</h1><div class="pr-sub">Guarda Civil Municipal · Campos dos Goytacazes</div></div><div class="pr-by">${me?`GCM ${esc(me)}`:''}</div></div>
 <div class="pf-meta"><div><span>Período</span><b>${esc(P.title)}</b></div><div><span>Autuações</span><b>${list.length}</b></div><div><span>Infrações</span><b>${nI}</b></div><div><span>Ainda não lançadas</span><b>${pend}</b></div></div>
 ${list.length?`<table class="pf-table"><thead><tr><th>#</th><th>Hora</th><th>Placa</th><th>Veículo</th><th>Local</th><th>Infrações (código · artigo)</th><th>Sistema</th></tr></thead><tbody>${body}</tbody></table>`:'<p><i>Nenhuma pré-autuação neste período.</i></p>'}
 <div class="pr-sign"><div></div><span>${me?`GCM ${esc(me)}`:'Assinatura'}</span></div>
 <div class="pr-foot">Pré-cadastro de apoio, sem valor de auto de infração. Não inclui autuações ignoradas ou excluídas. Emitido em ${new Date().toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'})}</div>`}
function printFines(sc,onlyPend,showVal){
 let root=$('printRoot');if(!root){root=document.createElement('div');root.id='printRoot';document.body.appendChild(root)}
 root.innerHTML=fineSheet(sc,onlyPend,showVal);root.classList.add('pf');
 const st=document.createElement('style');st.id='printPage';st.textContent='@page{size:A4 landscape;margin:10mm}';document.head.appendChild(st);
 const old=document.title;document.title=`Pré Autuações ${isoDate(fineScope(sc).s)}`;
 const back=()=>{document.title=old;root.classList.remove('pf');const s=$('printPage');if(s)s.remove();window.removeEventListener('afterprint',back)};window.addEventListener('afterprint',back);setTimeout(back,60000);
 try{window.print()}catch(e){back();toast('Este navegador não conseguiu abrir a impressão.')}}
function openFinePrint(){
 const close=openModal(`<div class="modal-head"><h2>${IC('print')}Relatório das pré-autuações</h2><button class="icon-btn" id="fpClose" aria-label="Fechar">×</button></div>
 <div class="hint" style="margin-bottom:10px">Gera um único arquivo com todas as autuações do período, sem as ignoradas ou excluídas.</div>
 <div class="form-layout"><div class="form-group full"><span class="lbl">Formato</span><div class="seg" id="fpFmt"><button type="button" class="seg-btn" data-f="phone">📱 PDF para celular</button><button type="button" class="seg-btn" data-f="table">🖥 Tabela A4 (imprimir)</button></div><div class="hint" id="fpFmtHint"></div></div></div>
 <div class="form-layout"><div class="form-group full"><span class="lbl">Período (a partir de ${esc(fmtDate(fv.d))})</span><div class="seg" id="fpSc"><button type="button" class="seg-btn" data-s="day">Dia</button><button type="button" class="seg-btn" data-s="week">Semana</button><button type="button" class="seg-btn" data-s="month">Mês</button></div></div>
 <div class="form-group full"><label style="display:flex;gap:9px;align-items:center;font-weight:500"><input id="fpPend" type="checkbox" style="width:auto"> Só as ainda não efetivadas (pendentes)</label></div>
 <div class="form-group full"><label style="display:flex;gap:9px;align-items:center;font-weight:500"><input id="fpVal" type="checkbox" style="width:auto" checked> Mostrar valor e pontos de cada infração</label></div>
 <div class="form-group full"><div class="hint" id="fpInfo" aria-live="polite"></div></div></div>
 <div class="form-actions"><button class="btn primary" id="fpGo"></button><button class="btn" id="fpCancel">Cancelar</button></div>`);
 let sc=fv.m,fmt='phone';try{fmt=localStorage.getItem('gcm_fine_fmt')||(typeof IS_PHONE!=='undefined'&&IS_PHONE?'phone':'table')}catch(e){}if(fmt!=='table')fmt='phone';
 const paintFmt=()=>{document.querySelectorAll('#fpFmt .seg-btn').forEach(b=>b.classList.toggle('on',b.dataset.f===fmt));$('fpGo').innerHTML=fmt==='phone'?'📄 Gerar PDF':IC('print')+'Imprimir';$('fpFmtHint').textContent=fmt==='phone'?'Página estreita, letra grande e um cartão por autuação (placa, data e hora, veículo, local, infrações, medida e observações). Feito para ler no celular.':'Tabela em A4 paisagem, para imprimir em papel ou ler no computador.'};
 $('fpFmt').addEventListener('click',e=>{const b=e.target.closest('[data-f]');if(!b)return;fmt=b.dataset.f;try{localStorage.setItem('gcm_fine_fmt',fmt)}catch(x){}paintFmt()});paintFmt();
 const paint=()=>{document.querySelectorAll('#fpSc .seg-btn').forEach(b=>b.classList.toggle('on',b.dataset.s===sc));const P=fineScope(sc),n=finesIn(P.s,P.e).filter(f=>fActive(f)&&(!$('fpPend').checked||f.st==='pendente')).length;$('fpInfo').textContent=`${P.title}: ${n} autuaç${n===1?'ão':'ões'} para imprimir.`;$('fpGo').disabled=!n};
 $('fpSc').addEventListener('click',e=>{const b=e.target.closest('[data-s]');if(b){sc=b.dataset.s;paint()}});$('fpPend').onchange=paint;paint();
 $('fpClose').onclick=close;$('fpCancel').onclick=close;$('fpGo').onclick=()=>{const a=sc,p=$('fpPend').checked,v=$('fpVal').checked,fm=fmt;close();setTimeout(()=>fm==='phone'?shareFinesPdf(a,p,v):printFines(a,p,v),80)}}

/* ---------- eventos da página ---------- */
(function(){
 $('fnMode').addEventListener('click',e=>{const b=e.target.closest('[data-m]');if(!b)return;fv.m=b.dataset.m;renderFines()});
 $('fnPrev').onclick=()=>fnShift(-1);$('fnNext').onclick=()=>fnShift(1);$('fnLabel').onclick=()=>{fv.d=isoDate(new Date());renderFines()};
 $('fnNew').onclick=()=>openFineForm(null);$('fnPrint').onclick=openFinePrint;
 let t;$('fnSearch').addEventListener('input',()=>{clearTimeout(t);t=setTimeout(()=>{fv.q=$('fnSearch').value;renderFines()},120)});
 $('fnStatus').onchange=()=>{fv.st=$('fnStatus').value;renderFines()};
 $('page-fines').addEventListener('click',e=>{const b=e.target.closest('[data-fa]');if(!b)return;const id=b.dataset.id,a=b.dataset.fa;
  if(a==='ok')fineSetSt(id,'efetivada','Marcada como efetivada.');
  else if(a==='pend')fineSetSt(id,'pendente','Voltou para pendente.');
  else if(a==='ign')fineIgnore(id);else if(a==='del')fineDelete(id);
  else if(a==='edit')openFineForm(id);
  else if(a==='share')openFineShare(id);
  else if(a==='again'){const f=fineById(id);if(f)openFineForm(null,{plate:f.plate,vtype:f.vtype,color:f.color,make:f.make,model:f.model})}
  else if(a==='okall')fineOkAll()})})();
