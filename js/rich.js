'use strict';
/* ---------- Anotações: texto formatado ----------
   Guardamos dois campos em cada plantão:
   - notes     → texto simples (busca, calendário, compatibilidade com backups antigos)
   - notesRich → HTML limpo, só com as marcas permitidas abaixo
   Marcas permitidas: p, br, strong, em, mark, ul/ol/li e span.sz-s / span.sz-l (tamanho).
   Todo HTML (digitado, colado ou vindo de backup) passa por cleanRich(): reconstruímos o
   conteúdo do zero a partir de um modelo, então nada fora da lista sobrevive. */
const RICH_MAX=8000;

/* texto simples → HTML (notas antigas: cada linha vira um parágrafo) */
function textToRich(t){const lines=String(t==null?'':t).replace(/\r\n?/g,'\n').split('\n');while(lines.length&&!lines[lines.length-1].trim())lines.pop();while(lines.length&&!lines[0].trim())lines.shift();return lines.map(l=>l.trim()?`<p>${esc(l)}</p>`:'<p><br></p>').join('')}

/* tamanho (s/l/null) e destaque de um elemento, vindos de <font size>, estilo inline ou <mark> */
function elSize(el){
 if(el.classList&&el.classList.contains('sz-s'))return's';if(el.classList&&el.classList.contains('sz-l'))return'l';
 if(el.tagName==='FONT'&&el.hasAttribute('size')){const n=parseInt(el.getAttribute('size'),10);return n<=2?'s':n>=4?'l':null}
 const fs=(el.style&&el.style.fontSize||'').toLowerCase();if(!fs)return undefined;
 if(/^(xx-small|x-small|small|smaller)$/.test(fs))return's';if(/^(large|x-large|xx-large|xxx-large|larger)$/.test(fs))return'l';
 const m=fs.match(/^([\d.]+)(px|pt)$/);if(m){const px=m[2]==='pt'?m[1]*1.333:+m[1];return px<=13?'s':px>=17?'l':null}
 return undefined}
function elHasBg(el){const st=el.style;if(!st)return false;const v=(st.backgroundColor||st.background||'').toLowerCase().trim();return !!v&&!/^(transparent|none|initial|inherit|unset|rgba\([^)]*,\s*0\))/.test(v)}

/* HTML qualquer → modelo [{t:'p',runs}|{t:'ul'|'ol',items:[runs]}]; run = {x,b,i,m,z} ou {br:1} */
function parseRich(html){
 const doc=new DOMParser().parseFromString('<!doctype html><body>'+String(html||''),'text/html'),blocks=[];
 let cur=null,list=null;
 const BLOCK=/^(p|div|h[1-6]|blockquote|pre|section|article|header|footer|figure|table|tr)$/,SKIP=/^(script|style|template|noscript|iframe|object|embed|svg|math|head|title|meta|link)$/;
 const open=k=>{if(cur&&cur.k===k)return;close();cur={k,runs:[]}};
 const close=()=>{if(!cur)return;if(cur.k==='p')blocks.push({t:'p',runs:cur.runs});else if(list){list.items.push(cur.runs)}cur=null};
 const push=r=>{if(!cur)open('p');cur.runs.push(r)};
 function walk(n,c){
  if(n.nodeType===3){const t=n.nodeValue.replace(/\u200b/g,'').replace(/[\u00a0\s]+/g,' ');if(t&&(t!==' '||(cur&&cur.runs.length)))push({x:t,b:c.b,i:c.i,m:c.m,z:c.z});return}
  if(n.nodeType!==1)return;const tag=n.tagName.toLowerCase();if(SKIP.test(tag))return;
  if(tag==='br'){push({br:1});return}
  if((tag==='ul'||tag==='ol')&&list){close();[...n.childNodes].forEach(k=>walk(k,c));return}
  if(tag==='ul'||tag==='ol'){close();const prev=list;list={t:tag,items:[]};blocks.push(list);[...n.childNodes].forEach(k=>walk(k,c));close();list=prev;return}
  if(tag==='li'){close();if(!list){list={t:'ul',items:[]};blocks.push(list)}cur={k:'li',runs:[]};[...n.childNodes].forEach(k=>walk(k,c));close();return}
  if(BLOCK.test(tag)){if(cur&&cur.k==='li'){if(cur.runs.length&&!cur.runs[cur.runs.length-1].br)cur.runs.push({br:1});[...n.childNodes].forEach(k=>walk(k,c));return}
   close();list=null;open('p');if(/^h[1-6]$/.test(tag)||tag==='th')c={...c,b:true};[...n.childNodes].forEach(k=>walk(k,c));close();return}
  const d={...c};
  if(tag==='b'||tag==='strong'||/^(bold|[6-9]00)$/.test(n.style&&n.style.fontWeight))d.b=true;
  if(tag==='i'||tag==='em'||(n.style&&n.style.fontStyle==='italic'))d.i=true;
  if(tag==='mark'||elHasBg(n))d.m=true;
  const z=elSize(n);if(z!==undefined)d.z=z;
  [...n.childNodes].forEach(k=>walk(k,d))}
 [...doc.body.childNodes].forEach(n=>walk(n,{}));close();
 /* limpeza: junta trechos iguais, tira espaços das pontas, apaga parágrafos vazios das pontas */
 const tidy=runs=>{const out=[];for(const r of runs){const p=out[out.length-1];if(!r.br&&p&&!p.br&&!!p.b===!!r.b&&!!p.i===!!r.i&&!!p.m===!!r.m&&(p.z||null)===(r.z||null))p.x+=r.x;else out.push({...r})}
  while(out.length&&out[0].br)out.shift();while(out.length&&out[out.length-1].br)out.pop();
  if(out.length&&!out[0].br)out[0].x=out[0].x.replace(/^ +/,'');const l=out[out.length-1];if(l&&!l.br)l.x=l.x.replace(/ +$/,'');
  return out.filter(r=>r.br||r.x)};
 const res=[];for(const b of blocks){if(b.t==='p'){res.push({t:'p',runs:tidy(b.runs)})}else{const items=b.items.map(tidy).filter(r=>r.length);if(items.length)res.push({t:b.t,items})}}
 const isEmpty=b=>b.t==='p'&&!b.runs.length;
 while(res.length&&isEmpty(res[0]))res.shift();while(res.length&&isEmpty(res[res.length-1]))res.pop();
 const fin=[];let empt=0;for(const b of res){if(isEmpty(b)){if(++empt>2)continue}else empt=0;fin.push(b)}
 return fin}
const runHtml=r=>{if(r.br)return'<br>';let h=esc(r.x);if(r.z)h=`<span class="sz-${r.z}">${h}</span>`;if(r.i)h=`<em>${h}</em>`;if(r.b)h=`<strong>${h}</strong>`;if(r.m)h=`<mark>${h}</mark>`;return h};
function modelToHtml(m){return m.map(b=>b.t==='p'?`<p>${b.runs.length?b.runs.map(runHtml).join(''):'<br>'}</p>`:`<${b.t}>${b.items.map(it=>`<li>${it.map(runHtml).join('')}</li>`).join('')}</${b.t}>`).join('')}
function modelToText(m){const out=[];for(const b of m){if(b.t==='p')out.push(b.runs.map(r=>r.br?'\n':r.x).join(''));else b.items.forEach((it,i)=>out.push((b.t==='ol'?`${i+1}. `:'• ')+it.map(r=>r.br?'\n   ':r.x).join('')))}return out.join('\n')}
const cleanRich=html=>modelToHtml(parseRich(html));
/* devolve {html,text} prontos para guardar */
function packRich(html){const m=parseRich(html),text=modelToText(m).trim();return{html:text?modelToHtml(m):'',text:text.slice(0,RICH_MAX*2)}}
/* HTML para exibir um plantão (usa o formatado; se não houver, converte o texto antigo) */
const noteHtml=s=>s&&(s.notesRich?cleanRich(s.notesRich):(s.notes?textToRich(s.notes):''));
const noteText=s=>s?String(s.notes||(s.notesRich?modelToText(parseRich(s.notesRich)):'')):'';
/* resumo de uma linha para o cartão */
function noteSummary(s,max=150){const t=noteText(s).replace(/\s+/g,' ').trim();return t.length>max?t.slice(0,max).replace(/\s+\S*$/,'')+'…':t}

/* ---------- editor ---------- */
function richEditorHtml(id){
 const B=(c,l,t,x='')=>`<button type="button" class="rt-btn${x}" data-c="${c}" title="${t}" aria-label="${t}">${l}</button>`;
 return `<div class="rt" id="${id}Wrap"><div class="rt-bar" role="toolbar" aria-label="Formatação do texto">
  ${B('bold','<b>N</b>','Negrito')}${B('italic','<i>I</i>','Itálico')}${B('mark','<span class="rt-hl">Dest.</span>','Destacar')}
  <span class="rt-sep"></span>${B('ul','•≡','Lista com marcadores')}${B('ol','1.≡','Lista numerada')}
  <span class="rt-sep"></span>${B('sz-s','<small>A</small>','Texto pequeno')}${B('sz-n','A','Texto padrão')}${B('sz-l','<big>A</big>','Texto grande')}
  <span class="rt-sep"></span>${B('clear','Tx','Limpar formatação')}</div>
  <div class="rt-ed" id="${id}" contenteditable="true" role="textbox" aria-multiline="true" aria-label="Anotações" data-ph="Anotações sobre o plantão…" spellcheck="true"></div>
  <div class="rt-foot"><span class="hint">Enter = novo parágrafo · Shift+Enter = pular linha</span><span class="hint" id="${id}Count"></span></div></div>`}
function initRichEditor(id,html,onPrint){
 const ed=$(id),wrap=$(id+'Wrap'),cnt=$(id+'Count');
 try{document.execCommand('defaultParagraphSeparator',false,'p')}catch(e){}
 ed.innerHTML=html&&cleanRich(html)||'<p><br></p>';
 const text=()=>(ed.innerText||'').replace(/[\u00a0\u200b]/g,' ').trim();
 const upd=()=>{const n=text().length;ed.classList.toggle('empty',!n);cnt.textContent=n?`${n}/${RICH_MAX}`:'';cnt.className='hint'+(n>RICH_MAX?' err':'')};
 const cmd=(c,v)=>{try{document.execCommand('styleWithCSS',false,false)}catch(e){}document.execCommand(c,false,v)};
 const anc=(test)=>{const s=getSelection();let n=s&&s.anchorNode;if(n&&n.nodeType===3)n=n.parentNode;while(n&&n!==ed){if(n.nodeType===1&&test(n))return n;n=n.parentNode}return null};
 const inMark=()=>anc(n=>n.tagName==='MARK'||elHasBg(n));
 const curSize=()=>{let n=getSelection().anchorNode;if(n&&n.nodeType===3)n=n.parentNode;while(n&&n!==ed){const z=n.nodeType===1?elSize(n):undefined;if(z!==undefined)return z||'n';n=n.parentNode}return'n'};
 const sync=()=>{if(!ed.contains(getSelection().anchorNode))return;
  const st=c=>{try{return document.queryCommandState(c)}catch(e){return false}},z=curSize(),on={bold:st('bold'),italic:st('italic'),ul:st('insertUnorderedList'),ol:st('insertOrderedList'),mark:!!inMark(),'sz-s':z==='s','sz-n':z==='n','sz-l':z==='l'};
  wrap.querySelectorAll('.rt-btn').forEach(b=>{const o=!!on[b.dataset.c];b.classList.toggle('on',o);b.setAttribute('aria-pressed',o)})};
 /* caret dentro de um destaque: move o cursor para depois dele (dividindo o trecho se estiver no meio) */
 const leaveMark=el=>{const sel=getSelection(),r=sel.getRangeAt(0),tail=document.createRange();tail.setStart(r.startContainer,r.startOffset);tail.setEnd(el,el.childNodes.length);
  const z=document.createTextNode('\u200b');
  if(tail.toString()===''&&!tail.cloneContents().querySelector('img,br')){el.parentNode.insertBefore(z,el.nextSibling)}
  else{const m2=el.cloneNode(false);m2.appendChild(tail.extractContents());el.parentNode.insertBefore(m2,el.nextSibling);el.parentNode.insertBefore(z,m2)}
  const n=document.createRange();n.setStart(z,1);n.collapse(true);sel.removeAllRanges();sel.addRange(n)};
 const act=c=>{ed.focus();
  if(c==='bold'||c==='italic')cmd(c);
  else if(c==='ul')cmd('insertUnorderedList');else if(c==='ol')cmd('insertOrderedList');
  else if(c==='mark'){const m=inMark();if(!m)cmd('hiliteColor','#fff176');else if(getSelection().isCollapsed)leaveMark(m);else cmd('hiliteColor','transparent')}
  else if(c==='sz-s')cmd('fontSize','2');else if(c==='sz-n')cmd('fontSize','3');else if(c==='sz-l')cmd('fontSize','5');
  else if(c==='clear'){cmd('removeFormat');cmd('hiliteColor','transparent');cmd('fontSize','3')}
  upd();sync()};
 wrap.querySelector('.rt-bar').addEventListener('mousedown',e=>{if(e.target.closest('.rt-btn'))e.preventDefault()});
 wrap.querySelector('.rt-bar').addEventListener('click',e=>{const b=e.target.closest('.rt-btn');if(b)act(b.dataset.c)});
 ed.addEventListener('input',upd);
 ed.addEventListener('paste',e=>{e.preventDefault();const t=(e.clipboardData||window.clipboardData).getData('text/plain').replace(/\r\n?/g,'\n');t.split('\n').forEach((l,i)=>{if(i)document.execCommand('insertParagraph');if(l)document.execCommand('insertText',false,l)});upd()});
 ed.addEventListener('drop',e=>e.preventDefault());
 ed.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&!e.shiftKey&&!e.altKey){const k=e.key.toLowerCase();if(k==='b'||k==='i'){e.preventDefault();act(k==='b'?'bold':'italic')}}});
 const onSel=()=>{if(document.activeElement===ed)sync()};document.addEventListener('selectionchange',onSel);
 new MutationObserver(()=>{if(!document.body.contains(ed)){document.removeEventListener('selectionchange',onSel)}}).observe($('modalRoot'),{childList:true});
 upd();
 return{get:()=>packRich(ed.innerHTML),length:()=>text().length}}

/* ---------- leitura e impressão ---------- */
function printSheet(s){
 const me=s.owner||state.settings.userName,x=shiftInterval(s),t=TYPES[s.type],team=cleanTeam(s.team),html=noteHtml(s);
 const row=(l,v)=>v?`<div class="pr-row"><span>${l}</span><b>${esc(v)}</b></div>`:'';
 return `<div class="pr-head"><div><h1>Anotações</h1><div class="pr-sub">Guarda Civil Municipal · Campos dos Goytacazes</div></div><div class="pr-by">${me?`GCM ${esc(me)}`:''}</div></div>
 <div class="pr-grid">${row('Data',cap(fmtDate(s.date,{weekday:'long',day:'2-digit',month:'long',year:'numeric'})))}${row('Horário',`${s.start} às ${s.end} (${fmtH(x.minutes)})`)}${row('Tipo',t.label+(isCompulsorio(s)?' compulsório ⭐':'')+(s.transito&&s.type==='ras'?' · Trânsito':''))}${row('Situação',s.status)}${row('Local',s.location)}${row('Descrição',s.description)}${row('Guarnição',team.map(n=>'GCM '+n).join(', '))}</div>
 <div class="pr-body rt-view">${html||'<p><i>Sem anotações.</i></p>'}</div>
 <div class="pr-sign"><div></div><span>${me?`GCM ${esc(me)}`:'Assinatura'}</span></div>
 <div class="pr-foot">Emitido em ${new Date().toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'})}</div>`}
function printOccurrence(s){
 let root=$('printRoot');if(!root){root=document.createElement('div');root.id='printRoot';document.body.appendChild(root)}
 root.innerHTML=printSheet(s);
 const old=document.title;document.title=`Anotações ${s.date}`;
 const back=()=>{document.title=old;window.removeEventListener('afterprint',back)};window.addEventListener('afterprint',back);setTimeout(back,60000);
 try{window.print()}catch(e){back();toast('Este navegador não conseguiu abrir a impressão.')}}
function openReader(id){
 const s=state.shifts.find(v=>v.id===id);if(!s)return;
 const x=shiftInterval(s),t=TYPES[s.type];
 const close=openModal(`<div class="modal-head"><h2>📄 Anotações</h2><button class="icon-btn" id="rdClose" aria-label="Fechar">×</button></div>
 <div class="rd-meta"><div class="s-title">${esc(s.description||t.label)}<span class="badge t-${s.type}">${t.svg}${t.label}</span>${compBadge(s)}${s.transito&&s.type==='ras'?'<span class="badge b-transito">'+IMGIC('transito')+'Trânsito</span>':''}</div><div class="s-meta">${esc(fmtDate(s.date,{weekday:'short',day:'2-digit',month:'2-digit',year:'numeric'}))} · ${s.start}–${s.end} · ${esc(s.location||'Local não informado')}</div>${gcmChips(s.team,s.owner)}</div>
 <div class="rt-view rd-body">${noteHtml(s)||'<p class="muted">Nenhuma anotação neste plantão.</p>'}</div>
 <div class="form-actions"><button class="btn primary" id="rdPrint">${IC('print')}Imprimir</button><button class="btn" id="rdEdit">${IC('edit')}Editar</button><button class="btn" id="rdCancel">Fechar</button></div>`);
 $('rdClose').onclick=close;$('rdCancel').onclick=close;$('rdPrint').onclick=()=>printOccurrence(s);$('rdEdit').onclick=()=>{close();openShiftForm(id)}}
/* bloco do Registro dentro do cartão: resumo + botões */
function noteBlock(s){
 const t=noteText(s).trim();if(!t)return'';
 const sum=noteSummary(s),more=sum!==t.replace(/\s+/g,' ')||/\n/.test(t)||!!s.notesRich&&/<(strong|em|mark|ul|ol|span)/.test(s.notesRich);
 return `<div class="note-box"><div class="note-lbl">📄 Anotações</div><div class="note-sum">${esc(sum)}</div><div class="s-actions"><button class="btn small" data-act="read" data-id="${esc(s.id)}">${more?'Ler completo':'Ler anotações'}</button><button class="btn small" data-act="print" data-id="${esc(s.id)}">${IC('print')}Imprimir</button></div></div>`}
