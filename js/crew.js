'use strict';
/* ---------- Compartilhar guarnição (v5.7): texto pronto para o WhatsApp ou para copiar ---------- */
const CREW_FMT=[['simples','Simples'],['gcm','Com “GCM”'],['num','Numerada'],['marca','Marcadores'],['completa','Completa']];
const CREW_GREET=[['auto','Automática'],['Bom dia','Bom dia'],['Boa tarde','Boa tarde'],['Boa noite','Boa noite'],['none','Sem saudação']];
const crewAuto=s=>{const h=Number(s.start.slice(0,2));return h<12?'Bom dia':h<18?'Boa tarde':'Boa noite'};
function crewText(s,names,fmt,greet){
 const g=greet==='auto'?crewAuto(s):greet,head=g==='none'?'Guarnição de serviço:':`${g}, guarnição de serviço:`;
 const line=(n,i)=>fmt==='gcm'?`GCM ${n}`:fmt==='num'?`${i+1}. ${n}`:fmt==='marca'?`✅ ${n}`:fmt==='completa'?`${i+1}. GCM ${n}`:n;
 const body=names.map(line).join('\n');
 if(fmt==='completa'){const x=shiftInterval(s),hh=t=>t.endsWith(':00')?t.slice(0,2)+'h':t.replace(':','h');
  return `${head.replace('guarnição de serviço','*guarnição de serviço*')}\n📅 ${cap(fmtDate(s.date,{weekday:'long',day:'2-digit',month:'2-digit'}))} · ${hh(s.start)} às ${hh(s.end)}${x.end-x.start>0&&new Date(x.end).getDate()!==new Date(x.start).getDate()?' (dia seguinte)':''}\n${isCompulsorio(s)?'⭐ RAS compulsório\n':''}${s.location?`📍 ${s.location}\n`:''}\n${body}`}
 return `${head}\n${body}`}
function openCrewDialog(id){
 const s=state.shifts.find(x=>x.id===id);if(!s)return;
 const all=cleanTeam(s.team);if(!all.length){toast('Este plantão não tem grupamento cadastrado.');return}
 const pref=state.settings.crewFmt||{},C={fmt:CREW_FMT.some(f=>f[0]===pref.fmt)?pref.fmt:'simples',greet:CREW_GREET.some(f=>f[0]===pref.greet)?pref.greet:'auto',off:new Set()};
 const close=openModal(`<div class="modal-head"><h2>${IMGIC('equipe')}Guarnição do plantão</h2><button class="icon-btn" id="cwClose" aria-label="Fechar">×</button></div>
 <div class="hint" style="margin-bottom:10px">${cap(fmtDate(s.date,{weekday:'long',day:'2-digit',month:'long'}))} · ${s.start}–${s.end}. Escolha o formato; o texto pode ser editado antes de enviar.</div>
 <div class="lbl" style="font-weight:650;font-size:13px;margin-bottom:6px">Quem entra na lista</div><div class="seg" id="cwNames">${all.map((n,i)=>`<button type="button" class="chip on" data-n="${i}">${esc(n)}</button>`).join('')}</div>
 <div class="lbl" style="font-weight:650;font-size:13px;margin:12px 0 6px">Formato</div><div class="seg" id="cwFmt">${CREW_FMT.map(([k,l])=>`<button type="button" class="chip" data-f="${k}">${l}</button>`).join('')}</div>
 <div class="lbl" style="font-weight:650;font-size:13px;margin:12px 0 6px">Saudação</div><div class="seg" id="cwGreet">${CREW_GREET.map(([k,l])=>`<button type="button" class="chip" data-g="${k}">${l}${k==='auto'?' ('+crewAuto(s)+')':''}</button>`).join('')}</div>
 <div style="margin-top:14px"><label class="lbl" for="cwText" style="font-weight:650;font-size:13px;display:block;margin-bottom:6px">Prévia da mensagem</label><textarea id="cwText" rows="8" style="width:100%;font:inherit;padding:10px;border:1px solid var(--line);border-radius:12px;background:var(--panel);color:var(--text)"></textarea></div>
 <div class="form-actions"><button class="btn primary" id="cwWa">💬 Enviar pelo WhatsApp</button><button class="btn" id="cwCopy">Copiar texto</button><button class="btn" id="cwCancel">Fechar</button></div>`);
 const draw=()=>{const names=all.filter((n,i)=>!C.off.has(i));
  document.querySelectorAll('#cwNames .chip').forEach(b=>b.classList.toggle('on',!C.off.has(Number(b.dataset.n))));
  document.querySelectorAll('#cwFmt .chip').forEach(b=>b.classList.toggle('on',b.dataset.f===C.fmt));
  document.querySelectorAll('#cwGreet .chip').forEach(b=>b.classList.toggle('on',b.dataset.g===C.greet));
  $('cwText').value=names.length?crewText(s,names,C.fmt,C.greet):'';$('cwWa').disabled=$('cwCopy').disabled=!names.length};
 const remember=()=>{state.settings.crewFmt={fmt:C.fmt,greet:C.greet};save()};
 $('cwNames').addEventListener('click',e=>{const b=e.target.closest('[data-n]');if(!b)return;const i=Number(b.dataset.n);C.off.has(i)?C.off.delete(i):C.off.add(i);draw()});
 $('cwFmt').addEventListener('click',e=>{const b=e.target.closest('[data-f]');if(b){C.fmt=b.dataset.f;draw()}});
 $('cwGreet').addEventListener('click',e=>{const b=e.target.closest('[data-g]');if(b){C.greet=b.dataset.g;draw()}});
 $('cwClose').onclick=close;$('cwCancel').onclick=close;
 $('cwCopy').onclick=async()=>{const t=$('cwText').value.trim();if(!t)return;remember();toast(await copyText(t)?'Guarnição copiada.':'Não foi possível copiar. Selecione o texto e copie.')};
 $('cwWa').onclick=()=>{const t=$('cwText').value.trim();if(!t)return;remember();const url='https://wa.me/?text='+encodeURIComponent(t);if(!window.open(url,'_blank'))location.href=url};
 draw()}
