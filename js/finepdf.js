'use strict';
/* ---------- PDF das pré-autuações para leitura no celular (v4.8): um cartão por autuação, letra grande ---------- */
const FP={W:312,H:567,M:14,ink:'#111827',mut:'#4B5563',soft:'#6B7280',line:'#D1D5DB',bg:'#F3F4F6',
 g:{L:'#2563EB',M:'#B45309',G:'#C2410C',GG:'#B91C1C'},st:{pendente:'#B45309',efetivada:'#047857'}};
function buildFinesPdf(sc,onlyPend,showVal){
 const P=fineScope(sc),me=state.settings.userName,list=finesIn(P.s,P.e).filter(f=>fActive(f)&&(!onlyPend||f.st==='pendente')).sort((x,y)=>x.ts-y.ts);
 const doc=new MiniPDF(),{W,H,M}=FP,CW=W-2*M,nI=list.reduce((n,f)=>n+f.items.length,0),pend=list.filter(f=>f.st==='pendente').length;
 const lh=s=>s*1.3;
 /* ---- um item de infração: desenha em (x,y) ou só mede (dry) e devolve a altura ---- */
 function item(it,i,n,x,y,w,dry){
  let cy=y;const T=(xx,yy,s,sz,b,c,a)=>{if(!dry)doc.text(xx,yy,s,sz,b,c,a)};
  const gc=it.g?FP.g[it.g]:FP.mut;
  T(x+9,cy+11,itCode(it),13,true,FP.ink);
  const cw=doc.width(itCode(it),13,true);
  if(it.a)T(x+9+cw+6,cy+10.5,'Art. '+it.a,9.5,false,FP.mut);
  if(it.g){const lab=CTB_GN[it.g],cwid=doc.width(lab,8,true)+12;if(!dry){doc.rect(x+w-cwid,cy,cwid,16,{r:4,fill:gc});doc.text(x+w-cwid/2,cy+11.2,lab,8,true,'#FFFFFF','center')}}
  cy+=22;
  for(const l of doc.wrap(it.desc,w-9,10.5,true)){T(x+9,cy+9,l,10.5,true,FP.ink);cy+=lh(10.5)}
  cy+=3;
  if(showVal&&it.g){
   const hw=(w-9)/2;
   T(x+9,cy+7,'VALOR',7,true,FP.soft);T(x+9+hw,cy+7,'PONTOS',7,true,FP.soft);
   const vt=fmtBRL(it.v)+(it.x>1?' (x'+it.x+')':'');
   T(x+9,cy+20,vt,12.5,true,FP.ink);T(x+9+hw,cy+20,it.p?String(it.p):'não computável',it.p?12.5:10.5,true,FP.ink);
   cy+=27}
  const field=(lab,val,col,bold)=>{if(!val)return;T(x+9,cy+7,lab,7,true,FP.soft);cy+=9;for(const l of doc.wrap(val,w-9,9.5,!!bold)){T(x+9,cy+9,l,9.5,!!bold,col||FP.ink);cy+=lh(9.5)}cy+=2};
  field('MEDIDA ADMINISTRATIVA',it.m);
  field('PENALIDADE ADICIONAL',it.s);
  const inf=[it.inf,it.ct==='A'?'só mediante abordagem':it.ct==='S'?'possível sem abordagem':''].filter(Boolean).join(' · ');
  field('INFRATOR',inf);
  if(it.cr)field('ATENÇÃO',it.cr==='sim'?'Pode configurar crime de trânsito':'Pode configurar crime de trânsito ('+it.cr.replace(/\s*do CTB\.?/,'')+')',FP.g.GG,true);
  if(it.cp&&!it.cp.includes('M'))field('COMPETÊNCIA','Não é de competência do órgão municipal (conforme o manual)',FP.g.M,true);
  const h=cy-y;
  if(!dry)doc.rect(x,y,3,h-2,{fill:gc});
  return h}
 /* ---- um cartão de autuação ---- */
 function card(f,y,dry){
  const x0=M,pad=10,ix=x0+pad+4,iw=CW-2*pad-4;let cy=y+pad;const T=(xx,yy,s,sz,b,c,a)=>{if(!dry)doc.text(xx,yy,s,sz,b,c,a)};
  const plate=fmtPlate(f.plate),pw=doc.width(plate,21,true)+22,sc2=FP.st[f.st]||FP.mut;
  if(!dry){doc.rect(ix,cy,pw,32,{r:6,stroke:FP.ink,lw:1.8,fill:'#FFFFFF'});doc.text(ix+pw/2,cy+23,plate,21,true,FP.ink,'center')}
  const lab=f.st==='efetivada'?'LANÇADA':'PENDENTE',cw=doc.width(lab,8.5,true)+14;
  if(!dry){doc.rect(ix+iw-cw,cy+2,cw,18,{r:5,stroke:sc2,lw:1.2});doc.text(ix+iw-cw/2,cy+14.3,lab,8.5,true,sc2,'center')}
  if(f.st==='efetivada'&&f.stAt)T(ix+iw,cy+31,fmtDT(f.stAt),7.5,false,FP.soft,'right');
  cy+=32+11;
  T(ix,cy+11,`${fmtDate(fDay(f.ts))}  às  ${fTime(f.ts)}`,14,true,FP.ink);cy+=21;
  const veh=fineVehTxt(f);
  if(veh&&veh!=='—'){for(const l of doc.wrap(veh,iw,11,false)){T(ix,cy+10,l,11,false,FP.mut);cy+=lh(11)}}
  cy+=5;
  T(ix,cy+7,'LOCAL',7,true,FP.soft);cy+=9;
  for(const l of doc.wrap(f.place||'Local não informado',iw,10.5,false)){T(ix,cy+9.5,l,10.5,false,FP.ink);cy+=lh(10.5)}
  if(f.lat!=null&&f.lat!==''){const url=`https://www.google.com/maps?q=${f.lat},${f.lon}`,lt='Abrir no mapa';T(ix,cy+9,lt,9.5,true,'#1D4ED8');if(!dry){doc.line(ix,cy+11,ix+doc.width(lt,9.5,true),cy+11,'#1D4ED8',.6);doc.link(ix,cy-1,doc.width(lt,9.5,true),14,url)}cy+=15}
  cy+=4;
  const n=f.items.length;
  f.items.forEach((it,i)=>{
   if(!dry)doc.line(ix,cy+3,ix+iw,cy+3,FP.line,.7);cy+=9;
   if(n>1)T(ix,cy+6,`INFRAÇÃO ${i+1} DE ${n}`,7,true,FP.soft),cy+=9;
   cy+=item(it,i,n,ix,cy,iw,dry)+4});
  if(!n){T(ix,cy+10,'Sem infrações cadastradas.',10,false,FP.mut);cy+=16}
  if(showVal&&n>1){const tv=f.items.reduce((t,i)=>t+(i.v||0),0),tp=f.items.reduce((t,i)=>t+(i.p||0),0);
   if(!dry){doc.line(ix,cy+3,ix+iw,cy+3,FP.line,.7)}cy+=10;T(ix,cy+10,'TOTAL',8,true,FP.soft);T(ix+iw,cy+11,`${fmtBRL(tv)}  ·  ${tp} ponto${tp===1?'':'s'}`,11.5,true,FP.ink,'right');cy+=19}
  if(f.note){
   cy+=4;const lines=doc.wrap(f.note,iw-14,10.5,false),bh=lines.length*lh(10.5)+26;
   if(!dry){doc.rect(ix,cy,iw,bh,{r:5,fill:FP.bg});doc.text(ix+7,cy+12,'OBSERVAÇÕES DO AGENTE',7,true,FP.soft)}
   let ty=cy+14;for(const l of lines){T(ix+7,ty+10,l,10.5,false,FP.ink);ty+=lh(10.5)}cy+=bh+2}
  cy+=pad;const h=cy-y;
  if(!dry){doc.rect(x0,y,4,h,{r:2,fill:sc2});doc.rect(x0,y,CW,h,{r:7,stroke:'#6B7280',lw:.9})}
  return h}
 /* ---- montagem: primeiro planeja (medindo), depois desenha; cada página cresce se o cartão for maior ---- */
 const headH=M+21+15+(me?15:0)+46+44,footRoom=16,signH=28+26+34;
 const plan=[];let cur={items:[],used:headH};plan.push(cur);let last='';
 const fits=(h)=>cur.used+h<=H-M-footRoom;
 const place=(it)=>{if(!fits(it.h)&&cur.items.length){cur={items:[],used:M};plan.push(cur)}cur.items.push(it);cur.used+=it.h};
 for(const f of list){const k=fDay(f.ts),h=card(f,0,true)+10;let band=null;
  if(sc!=='day'&&k!==last){last=k;band={k,h:26}}
  place({f,h:h+(band?band.h:0),band,ch:h})}
 const signLines=doc.wrap(`Pré-cadastro de apoio, sem valor de auto de infração. Não inclui autuações ignoradas ou excluídas. Emitido em ${new Date().toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'})}.`,CW,8,false);
 const sh=signH+signLines.length*10.5;place({sign:true,h:sh});
 plan.forEach((pl,pi)=>{
  const ph=Math.max(H,Math.ceil(pl.used+M+footRoom));doc.addPage(W,ph);let y=M;
  if(pi===0){
   doc.text(M,y+14,'Pré Autuações de Trânsito',16,true,FP.ink);y+=21;
   doc.text(M,y+9,'Guarda Civil Municipal · Campos dos Goytacazes',9.5,false,FP.mut);y+=15;
   if(me){doc.text(M,y+9,'Agente: GCM '+me,9.5,true,FP.ink);y+=15}
   doc.rect(M,y+2,CW,38,{r:6,fill:FP.bg});doc.text(M+9,y+14,'PERÍODO',7,true,FP.soft);
   doc.text(M+9,y+28,doc.wrap(P.title,CW-18,12,true)[0],12,true,FP.ink);y+=46;
   const bw=(CW-12)/3;[['AUTUAÇÕES',list.length],['INFRAÇÕES',nI],['PENDENTES',pend]].forEach(([l,v],i)=>{const bx=M+i*(bw+6);doc.rect(bx,y,bw,34,{r:6,stroke:FP.line,lw:1});doc.text(bx+9,y+11,l,7,true,FP.soft);doc.text(bx+9,y+27,String(v),15,true,FP.ink)});y+=44}
  for(const it of pl.items){
   if(it.sign){y+=28;doc.line(M+30,y,W-M-30,y,FP.ink,.8);doc.text(W/2,y+12,me?'GCM '+me:'Assinatura',9.5,false,FP.mut,'center');y+=26;for(const l of signLines){doc.text(M,y+8,l,8,false,FP.soft);y+=10.5}continue}
   if(it.band){doc.rect(M,y,CW,20,{r:5,fill:'#E5E7EB'});doc.text(M+9,y+14,cap(fmtDate(it.band.k,{weekday:'long',day:'2-digit',month:'long'})),10.5,true,FP.ink);y+=26}
   card(it.f,y,false);y+=it.ch}
  doc.text(W/2,ph-9,`Plantões GCM · página ${pi+1} de ${plan.length}`,7.5,false,FP.soft,'center')});
 return doc.build('Pré Autuações · '+P.title)}
async function shareFinesPdf(sc,onlyPend,showVal){
 const blob=buildFinesPdf(sc,onlyPend,showVal),P=fineScope(sc),tag=sc==='day'?isoDate(P.s):sc==='week'?'semana-'+isoDate(P.s):'mes-'+isoDate(P.s).slice(0,7);
 const ok=await saveFile(blob,`pre-autuacoes-${tag}.pdf`,'Pré Autuações');if(ok)toast('PDF das pré-autuações pronto.')}
