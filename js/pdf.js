'use strict';
/* ---------- mini gerador de PDF (v4.8): texto vetorial, fontes padrão, páginas de tamanho livre, sem bibliotecas ---------- */
const PDF_W={r:[278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556, 1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556, 333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584, 761, 556, 0, 222, 556, 333, 1000, 556, 556, 333, 1000, 667, 333, 1000, 0, 611, 0, 0, 222, 222, 333, 333, 350, 556, 1000, 333, 1000, 500, 333, 944, 0, 500, 667, 278, 333, 556, 556, 556, 556, 260, 556, 333, 737, 370, 556, 584, 333, 737, 333, 400, 584, 333, 333, 333, 556, 537, 278, 333, 333, 365, 556, 834, 834, 834, 611, 667, 667, 667, 667, 667, 667, 1000, 722, 667, 667, 667, 667, 278, 278, 278, 278, 722, 722, 778, 778, 778, 778, 778, 584, 778, 722, 722, 722, 722, 667, 667, 611, 556, 556, 556, 556, 556, 556, 889, 500, 556, 556, 556, 556, 278, 278, 278, 278, 556, 556, 556, 556, 556, 556, 556, 584, 611, 556, 556, 556, 556, 500, 556, 500],b:[278, 333, 474, 556, 556, 889, 722, 238, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 333, 333, 584, 584, 584, 611, 975, 722, 722, 722, 722, 667, 611, 778, 722, 278, 556, 722, 611, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 333, 278, 333, 584, 556, 333, 556, 611, 556, 611, 556, 333, 611, 611, 278, 278, 556, 278, 889, 611, 611, 611, 611, 389, 556, 333, 611, 556, 778, 556, 556, 500, 389, 280, 389, 584, 761, 556, 0, 278, 556, 500, 1000, 556, 556, 333, 1000, 667, 333, 1000, 0, 611, 0, 0, 278, 278, 500, 500, 350, 556, 1000, 333, 1000, 556, 333, 944, 0, 500, 667, 278, 333, 556, 556, 556, 556, 280, 556, 333, 737, 370, 556, 584, 333, 737, 333, 400, 584, 333, 333, 333, 611, 556, 278, 333, 333, 365, 556, 834, 834, 834, 611, 722, 722, 722, 722, 722, 722, 1000, 722, 667, 667, 667, 667, 278, 278, 278, 278, 722, 722, 778, 778, 778, 778, 778, 584, 778, 722, 722, 722, 722, 667, 667, 611, 556, 556, 556, 556, 556, 556, 889, 556, 556, 556, 556, 556, 278, 278, 278, 278, 611, 611, 611, 611, 611, 611, 611, 584, 611, 611, 611, 611, 611, 556, 611, 556]};
const PDF_MAP={'—':0x97,'–':0x96,'•':0x95,'…':0x85,'“':0x93,'”':0x94,'‘':0x91,'’':0x92,'€':0x80,'™':0x99};
const PDF_SUB={'→':'>','←':'<','≈':'~','✓':'v','≥':'>=','≤':'<=','\u00a0':' ','\u2009':' ','\u202f':' '};
function pdfBytes(str){let o='';for(const ch0 of String(str==null?'':str).normalize('NFC')){const ch=PDF_SUB[ch0]!==undefined?PDF_SUB[ch0]:ch0;for(const c of ch){const k=c.codePointAt(0);
  if(PDF_MAP[c])o+=String.fromCharCode(PDF_MAP[c]);else if(k>=32&&k<=126||k>=160&&k<=255)o+=c;else if(k===9||k===10||k===13)o+=' '}}return o}
function pdfEsc(b){let o='';for(let i=0;i<b.length;i++){const c=b.charCodeAt(i);o+=c===40||c===41||c===92?'\\'+b[i]:c>126?'\\'+c.toString(8).padStart(3,'0'):b[i]}return o}
const pdfCol=h=>{h=h.replace('#','');return [0,2,4].map(i=>(parseInt(h.substr(i,2),16)/255).toFixed(3)).join(' ')};
class MiniPDF{
 constructor(){this.pages=[];this.cur=null}
 addPage(w,h){this.cur={w,h,ops:[],links:[]};this.pages.push(this.cur);return this.cur}
 width(s,size,bold){const t=PDF_W[bold?'b':'r'],b=pdfBytes(s);let w=0;for(let i=0;i<b.length;i++){const c=b.charCodeAt(i);w+=(t[c-32]||0)}return w*size/1000}
 wrap(s,maxW,size,bold){const out=[];for(const para of String(s==null?'':s).split(/\r?\n/)){const words=para.split(/\s+/).filter(Boolean);let line='';
   if(!words.length){out.push('');continue}
   for(let w of words){
    while(this.width(w,size,bold)>maxW){let k=w.length;while(k>1&&this.width(w.slice(0,k),size,bold)>maxW)k--;if(line){out.push(line);line=''}out.push(w.slice(0,k));w=w.slice(k)}
    const t=line?line+' '+w:w;if(this.width(t,size,bold)<=maxW)line=t;else{out.push(line);line=w}}
   if(line)out.push(line)}return out}
 text(x,y,s,size,bold,color,align){const p=this.cur;let X=x;if(align==='right')X=x-this.width(s,size,bold);else if(align==='center')X=x-this.width(s,size,bold)/2;
  p.ops.push(`BT /${bold?'F2':'F1'} ${size} Tf ${pdfCol(color||'#111827')} rg ${X.toFixed(2)} ${(p.h-y).toFixed(2)} Td (${pdfEsc(pdfBytes(s))}) Tj ET`)}
 rect(x,y,w,h,o){o=o||{};const p=this.cur,Y=p.h-y-h,r=Math.min(o.r||0,w/2,h/2);let d;
  if(r>0){const k=r*0.5523;d=`${(x+r).toFixed(2)} ${Y.toFixed(2)} m ${(x+w-r).toFixed(2)} ${Y.toFixed(2)} l ${(x+w-r+k).toFixed(2)} ${Y.toFixed(2)} ${(x+w).toFixed(2)} ${(Y+r-k).toFixed(2)} ${(x+w).toFixed(2)} ${(Y+r).toFixed(2)} c ${(x+w).toFixed(2)} ${(Y+h-r).toFixed(2)} l ${(x+w).toFixed(2)} ${(Y+h-r+k).toFixed(2)} ${(x+w-r+k).toFixed(2)} ${(Y+h).toFixed(2)} ${(x+w-r).toFixed(2)} ${(Y+h).toFixed(2)} c ${(x+r).toFixed(2)} ${(Y+h).toFixed(2)} l ${(x+r-k).toFixed(2)} ${(Y+h).toFixed(2)} ${x.toFixed(2)} ${(Y+h-r+k).toFixed(2)} ${x.toFixed(2)} ${(Y+h-r).toFixed(2)} c ${x.toFixed(2)} ${(Y+r).toFixed(2)} l ${x.toFixed(2)} ${(Y+r-k).toFixed(2)} ${(x+r-k).toFixed(2)} ${Y.toFixed(2)} ${(x+r).toFixed(2)} ${Y.toFixed(2)} c h`}
  else d=`${x.toFixed(2)} ${Y.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re`;
  let op=o.fill&&o.stroke?'B':o.fill?'f':'S';
  p.ops.push(`q ${o.fill?pdfCol(o.fill)+' rg ':''}${o.stroke?pdfCol(o.stroke)+' RG '+(o.lw||1)+' w ':''}${d} ${op} Q`)}
 line(x1,y1,x2,y2,color,lw){const p=this.cur;p.ops.push(`q ${pdfCol(color||'#9CA3AF')} RG ${lw||.6} w ${x1.toFixed(2)} ${(p.h-y1).toFixed(2)} m ${x2.toFixed(2)} ${(p.h-y2).toFixed(2)} l S Q`)}
 link(x,y,w,h,url){const p=this.cur;p.links.push([x,p.h-y-h,x+w,p.h-y,url])}
 build(title){
  const objs=[];const add=s=>{objs.push(s);return objs.length};
  const cat=add('');const pagesId=add('');const f1=add('<</Type/Font/Subtype/Type1/BaseFont/Helvetica/Encoding/WinAnsiEncoding>>'),f2=add('<</Type/Font/Subtype/Type1/BaseFont/Helvetica-Bold/Encoding/WinAnsiEncoding>>');
  const kids=[];
  for(const p of this.pages){const body=p.ops.join('\n'),cid=add(`<</Length ${body.length}>>\nstream\n${body}\nendstream`);
   const ann=p.links.map(l=>add(`<</Type/Annot/Subtype/Link/Rect[${l[0].toFixed(1)} ${l[1].toFixed(1)} ${l[2].toFixed(1)} ${l[3].toFixed(1)}]/Border[0 0 0]/A<</S/URI/URI(${pdfEsc(pdfBytes(l[4]))})>>>>`));
   kids.push(add(`<</Type/Page/Parent ${pagesId} 0 R/MediaBox[0 0 ${p.w.toFixed(2)} ${p.h.toFixed(2)}]/Resources<</Font<</F1 ${f1} 0 R/F2 ${f2} 0 R>>>>/Contents ${cid} 0 R${ann.length?`/Annots[${ann.map(a=>a+' 0 R').join(' ')}]`:''}>>`))}
  objs[cat-1]=`<</Type/Catalog/Pages ${pagesId} 0 R>>`;objs[pagesId-1]=`<</Type/Pages/Count ${kids.length}/Kids[${kids.map(k=>k+' 0 R').join(' ')}]>>`;
  const info=add(`<</Title(${pdfEsc(pdfBytes(title||'Documento'))})/Producer(Plantoes GCM)>>`);
  let out='%PDF-1.4\n%\xE2\xE3\xCF\xD3\n';const off=[];
  objs.forEach((s,i)=>{off.push(out.length);out+=`${i+1} 0 obj\n${s}\nendobj\n`});
  const xr=out.length;out+=`xref\n0 ${objs.length+1}\n0000000000 65535 f \n`+off.map(o=>String(o).padStart(10,'0')+' 00000 n \n').join('')+`trailer\n<</Size ${objs.length+1}/Root ${cat} 0 R/Info ${info} 0 R>>\nstartxref\n${xr}\n%%EOF`;
  const u=new Uint8Array(out.length);for(let i=0;i<out.length;i++)u[i]=out.charCodeAt(i)&255;return new Blob([u],{type:'application/pdf'})}
}
