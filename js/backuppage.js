'use strict';
/* ---------- menu Backup (v4.6): backup, importação, planilhas, lembrete e segurança dos dados ---------- */
async function saveFile(blob,name,title){
 if(NATIVE)return nativeSave(blob,name);
 try{const f=new File([blob],name,{type:blob.type});if(navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f],title:title||name});return true}}catch(e){if(e&&e.name==='AbortError')return false}
 const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);return true}
/* ---------- planilhas (CSV para Excel/Google Planilhas) ---------- */
const csvCell=v=>{let t=String(v==null?'':v).replace(/\r?\n/g,' ').trim();if(/^[=+\-@\t]/.test(t)&&!/^-?\d+([.,]\d+)?$/.test(t))t="'"+t;return /[";\r\n]/.test(t)?'"'+t.replace(/"/g,'""')+'"':t};
const csvMoney=c=>(c/100).toFixed(2).replace('.',',');
const csvFile=(rows)=>new Blob(['﻿'+rows.map(r=>r.map(csvCell).join(';')).join('\r\n')+'\r\n'],{type:'text/csv;charset=utf-8'});
function bkRange(p){const n=new Date(),y=n.getFullYear(),m=n.getMonth(),d=x=>isoDate(x);
 if(p==='month')return[d(new Date(y,m,1)),d(new Date(y,m+1,1)),'mes-atual'];
 if(p==='prev')return[d(new Date(y,m-1,1)),d(new Date(y,m,1)),'mes-anterior'];
 if(p==='year')return[d(new Date(y,0,1)),d(new Date(y+1,0,1)),String(y)];
 return['0000-00-00','9999-99-99','tudo']}
async function exportShiftsCsv(p){
 const [a,b,tag]=bkRange(p),pay=curPay(),list=sortedShifts(state.shifts.filter(s=>s.date>=a&&s.date<b));
 if(!list.length){toast('Nenhum plantão neste período.');return}
 const rows=[['Data','Dia','Tipo','Início','Fim','Horas','Local','Descrição','Situação','Compulsório','Trânsito','Valor RAS (R$)','Grupamento','Observações']];
 for(const s of list){const x=shiftInterval(s),v=rasValue(s,pay);rows.push([fmtDate(s.date),WD[parseDate(s.date).getDay()],TYPES[s.type].label,s.start,s.end,(x.minutes/60).toFixed(2).replace('.',','),s.location,s.description,s.status,isCompulsorio(s)?'Sim':'',s.transito&&s.type==='ras'?'Sim':'',v?csvMoney(v):'',(s.team||[]).join(', '),s.notes||''])}
 if(await saveFile(csvFile(rows),`plantoes-gcm-plantoes-${tag}.csv`,'Plantões GCM'))toast(`Planilha com ${list.length} plantão(ões) pronta.`)}
async function exportFinesCsv(p){
 const [a,b,tag]=bkRange(p),list=(state.fines||[]).filter(f=>{const d=isoDate(new Date(f.ts));return d>=a&&d<b}).sort((x,y)=>x.ts-y.ts);
 if(!list.length){toast('Nenhuma pré-autuação neste período.');return}
 const rows=[['Data','Hora','Placa','Veículo','Cor','Marca / modelo','Local','Latitude','Longitude','Situação','Códigos','Infrações','Valor total (R$)','Pontos','Observações']];
 for(const f of list){const its=f.items||[],d=new Date(f.ts);rows.push([fmtDate(isoDate(d)),fTime(f.ts),fmtPlate(f.plate),f.vtype&&VT[f.vtype]?VT[f.vtype].l:'',f.color,[f.make,f.model].filter(Boolean).join(' '),f.place,f.lat==null?'':f.lat,f.lon==null?'':f.lon,FST[f.st]||f.st,its.map(itCode).join(' | '),its.map(i=>i.desc).join(' | '),csvMoney(its.reduce((t,i)=>t+(i.v||0),0)),its.reduce((t,i)=>t+(i.p||0),0),f.note||''])}
 if(await saveFile(csvFile(rows),`plantoes-gcm-autuacoes-${tag}.csv`,'Pré Autuações'))toast(`Planilha com ${list.length} pré-autuação(ões) pronta.`)}
/* ---------- tela ---------- */
function bkState(){const s=state.settings,last=s.lastBackup||0,n=state.shifts.length,f=(state.fines||[]).length+(state.book||[]).length+(state.tro||[]).length;
 if(!last)return n+f?{k:'none',t:'Nenhum backup feito ainda',d:`${n+f} registro(s) existem só neste aparelho.`}:{k:'empty',t:'Sem dados para guardar',d:'Cadastre plantões e volte aqui para fazer o primeiro backup.'};
 const days=Math.floor((Date.now()-last)/DAY),when=days===0?'hoje':days===1?'ontem':`há ${days} dias`;
 return dataHash()===s.lastBackupHash?{k:'ok',t:'Backup em dia',d:`Último backup ${when}, sem alterações desde então.`}:{k:'warn',t:'Há alterações sem backup',d:`Último backup ${when}. Faça um novo para não perder o que mudou.`}}
function renderBackup(){
 if(!$('bkStatus'))return;const st=bkState(),s=state.settings,n=state.shifts.length,f=(state.fines||[]).length,bl=(state.book||[]).length,tr=(state.tro||[]).length;
 const ico={ok:'check',warn:'warn',none:'warn',empty:'shield'}[st.k];
 $('bkStatus').innerHTML=`<div class="bk-badge ${st.k}">${IC(ico)}</div><div class="bk-txt"><b>${esc(st.t)}</b><span>${esc(st.d)}</span></div>`;
 $('bkMeta').innerHTML=`<div class="bk-stat"><b>${n}</b><span>${plural(n,'plantão','plantões')}</span></div><div class="bk-stat"><b>${f}</b><span>${plural(f,'pré-autuação','pré-autuações')}</span></div><div class="bk-stat"><b>${bl}</b><span>${plural(bl,'registro do livro','registros do livro')}</span></div><div class="bk-stat"><b>${tr}</b><span>${plural(tr,'anotação do Pré TRO','anotações do Pré TRO')}</span></div><div class="bk-stat"><b>${s.lastBackup?new Date(s.lastBackup).toLocaleDateString('pt-BR'):'—'}</b><span>último backup</span></div>`;
 $('bkEvery').value=String(s.backupEvery==null?14:s.backupEvery);
 $('bkNow').disabled=!(n+f+bl+tr);fillStorageInfo()}
function bkConfirmUndo(){if(!confirm('Voltar à versão anterior à última alteração?\n\nO estado atual fica guardado nas cópias internas.'))return;undoLastChange()}
async function bkClear(){
 if(!confirm('ATENÇÃO: isso apagará todos os plantões, pré-autuações, livro, anotações do Pré TRO, configurações, a foto do perfil e também as cópias internas deste aparelho. Faça um backup antes, se quiser preservá-los. Continuar?'))return;
 if(!confirm('Confirmação final: apagar permanentemente os dados?'))return;
 if(typeof pushWipe==='function')await pushWipe();/* desinscreve, avisa o servidor e apaga as chaves gcm_push_* */
 try{localStorage.removeItem(STORE)}catch(e){}
 await wipeAllData();/* aguarda a fila de escrita e apaga estado + cópias internas */
 state={shifts:[],settings:{...DEFAULTS},fines:[],book:[],tro:[]};unlockSave();save();await writeChain;/* estado novo gravado antes de anunciar a limpeza */
 nameOpen=false;nameSkipped=false;/* aparelho como novo: as boas-vindas podem aparecer de novo */
 applyTheme();renderAll();toast('Dados locais limpos.')}
(function(){
 const pg=$('page-backup');if(!pg)return;
 pg.addEventListener('click',e=>{const b=e.target.closest('[data-bk]');if(!b)return;const a=b.dataset.bk;
  if(a==='now')exportBackup().then(renderBackup);
  else if(a==='import')$('bkFile').click();
  else if(a==='verify')$('bkVerifyFile').click();
  else if(a==='undo')bkConfirmUndo();
  else if(a==='csvShift')exportShiftsCsv($('bkPeriod').value);
  else if(a==='csvFine')exportFinesCsv($('bkPeriod').value);
  else if(a==='copies')openCopies();
  else if(a==='persist')pedirProtecao();
  else if(a==='clear')bkClear()});
 $('bkFile').onchange=e=>importBackup(e);$('bkVerifyFile').onchange=verifyBackup;
 $('bkEvery').onchange=()=>{state.settings.backupEvery=Number($('bkEvery').value);state.settings.backupSnoozeUntil=0;save();toast($('bkEvery').value==='0'?'Lembrete de backup desligado.':'Lembrete atualizado.')};
})();
