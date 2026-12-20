'use strict';
/* ---------- compartilhar disponibilidade (WhatsApp, só celular) ---------- */
const IS_PHONE=(()=>{try{return matchMedia('(hover: none) and (pointer: coarse)').matches&&Math.min(screen.width,screen.height)<=600}catch(e){return false}})();
const sh={p:'week',s:'',e:''};let shText='';
const shareBtn=()=>IS_PHONE?`<button class="btn small" data-act="share">${IMGIC('whatsapp')}WhatsApp</button>`:'';
function sharePeriod(){const n=new Date();n.setHours(0,0,0,0);let a,b,title;const dm=d=>fmtDate(isoDate(d),{day:'2-digit',month:'2-digit'}),last=b=>{const l=new Date(b);l.setDate(l.getDate()-1);return l};
 if(sh.p==='week'||sh.p==='nextweek'){a=startOfWeek(n);if(sh.p==='nextweek')a.setDate(a.getDate()+7);b=new Date(a);b.setDate(b.getDate()+7);title=`Semana de ${dm(a)} a ${dm(last(b))}`}
 else if(sh.p==='month'||sh.p==='nextmonth'){const k=sh.p==='month'?0:1;a=new Date(n.getFullYear(),n.getMonth()+k,1);b=new Date(n.getFullYear(),n.getMonth()+k+1,1);title=cap(a.toLocaleDateString('pt-BR',{month:'long',year:'numeric'}))}
 else{if(!sh.s||!sh.e)return{err:'Escolha a data inicial e a final.'};a=parseDate(sh.s);b=parseDate(sh.e);if(b<a){const t=a;a=b;b=t}a.setHours(0,0,0,0);b.setHours(0,0,0,0);b.setDate(b.getDate()+1);if((b-a)/DAY>45)return{err:'Período máximo: 45 dias.'};title=`De ${dm(a)} a ${dm(last(b))}`}
 return{a,b,title}}
function buildShareText(){
 const P=sharePeriod();if(P.err)return{err:P.err};
 const today=new Date();today.setHours(0,0,0,0);const from=new Date(Math.max(P.a.getTime(),today.getTime())),busy=state.shifts.filter(isBlocking).map(shiftInterval),hm=m=>`${pad(Math.floor(m/60))}h${m%60?pad(m%60):''}`;
 const lines=[];let nL=0,nP=0,nO=0;
 for(const d=new Date(from);d<P.b;d.setDate(d.getDate()+1)){
  const d0=new Date(d);d0.setHours(0,0,0,0);const s0=d0.getTime(),d1=new Date(d0);d1.setDate(d1.getDate()+1);const s1=d1.getTime(),L=Math.round((s1-s0)/MIN);
  const segs=busy.filter(x=>x.start<s1&&x.end>s0).map(x=>[Math.max(x.start,s0),Math.min(x.end,s1)]).sort((p,q)=>p[0]-q[0]);
  let cur=s0;const free=[];for(const [a,b] of segs){if(a>cur)free.push([cur,a]);cur=Math.max(cur,b)}if(cur<s1)free.push([cur,s1]);
  const wins=free.map(([a,b])=>[Math.round((a-s0)/MIN),Math.round((b-s0)/MIN)]).filter(([a,b])=>b-a>=120);
  let icon,txt;
  if(!segs.length){icon='🟢';txt='livre o dia todo';nL++}
  else if(!wins.length){icon='🔴';txt='ocupado';nO++}
  else{icon='🟡';nP++;txt='livre '+wins.map(([a,b])=>a===0?`até ${hm(b)}`:b>=L?`após ${hm(a)}`:`${hm(a)}–${hm(b)}`).join(' · ')}
  lines.push(`${icon} *${WD[d.getDay()]} ${pad(d.getDate())}/${pad(d.getMonth()+1)}* — ${txt}`)}
 if(!lines.length)return{err:'Não há dias a partir de hoje neste período.'};
 const now=new Date();
 return{text:`📅 *Minha disponibilidade*\n🗓️ ${P.title}\n\n${lines.join('\n')}\n\n🟢 Livres: ${nL}  ·  🟡 Parciais: ${nP}  ·  🔴 Ocupados: ${nO}\n🕒 _Atualizado em ${pad(now.getDate())}/${pad(now.getMonth()+1)} às ${pad(now.getHours())}:${pad(now.getMinutes())}_\n\n✨ Bora combinar algo? 😉`}}
function shRender(){const r=buildShareText(),pv=$('shPrev'),go=$('shGo');$('shCustom').classList.toggle('hidden',sh.p!=='custom');
 document.querySelectorAll('#shSeg .seg-btn').forEach(b=>b.classList.toggle('on',b.dataset.p===sh.p));
 if(r.err){pv.textContent=r.err;go.disabled=true;shText=''}else{pv.textContent=r.text;go.disabled=false;shText=r.text}}
function openShareDialog(){
 const close=openModal(`<div class="modal-head"><h2>${IMGIC('whatsapp')}WhatsApp — compartilhar agenda</h2><button class="icon-btn" id="shClose" aria-label="Fechar">×</button></div>
 <div class="hint" style="margin-bottom:12px">Envia só a <b>disponibilidade</b> (livre, parcial ou ocupado), sem tipo de serviço, local ou observações. Considera os dias a partir de hoje.</div>
 <div class="seg" id="shSeg" role="radiogroup" aria-label="Período">${[['week','Esta semana'],['nextweek','Próxima semana'],['month','Este mês'],['nextmonth','Próximo mês'],['custom','Personalizado']].map(([k,l])=>`<button type="button" class="seg-btn" data-p="${k}">${l}</button>`).join('')}</div>
 <div class="form-layout hidden" id="shCustom" style="margin-top:12px"><div class="form-group"><label for="shStart">De</label><input id="shStart" type="date"></div><div class="form-group"><label for="shEnd">Até</label><input id="shEnd" type="date"></div></div>
 <div style="margin-top:14px"><div class="lbl" style="font-weight:650;font-size:13px;margin-bottom:6px">Prévia da mensagem</div><pre class="share-prev" id="shPrev"></pre></div>
 <div class="form-actions"><button class="btn primary" id="shGo">${IMGIC('whatsapp')}Enviar pelo WhatsApp</button><button class="btn" id="shCancel">Cancelar</button></div>`);
 $('shStart').value=sh.s;$('shEnd').value=sh.e;
 $('shSeg').addEventListener('click',e=>{const b=e.target.closest('[data-p]');if(b){sh.p=b.dataset.p;shRender()}});
 $('shStart').addEventListener('input',()=>{sh.s=$('shStart').value;shRender()});$('shEnd').addEventListener('input',()=>{sh.e=$('shEnd').value;shRender()});
 $('shClose').onclick=close;$('shCancel').onclick=close;
 /* sem 'noopener' nas features: com ele window.open retorna null mesmo abrindo, e o plano B navegaria a própria página; cortar o opener logo após abrir dá a mesma proteção mantendo a detecção de bloqueio */
 $('shGo').onclick=()=>{if(!shText)return;const url='https://wa.me/?text='+encodeURIComponent(shText),w=window.open(url,'_blank');if(w)w.opener=null;else location.href=url};
 shRender()}

