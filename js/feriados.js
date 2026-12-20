'use strict';
/* ---------- feriados na agenda (v3.6) ----------
   Calculados no próprio aparelho (funciona offline e vale para qualquer ano).
   Tipos: nac = nacional · est = estadual (RJ) · mun = municipal (Campos) · fac = ponto facultativo · meu = cadastrado por você.
   Para conferir/ajustar os feriados municipais, edite MUNICIPAIS abaixo ou use Configurações → Meus feriados. */
const MUNICIPAIS=[['01-15','Santo Amaro'],['08-06','Santíssimo Salvador']];
const FERIADO_TIPO={nac:'Feriado nacional',est:'Feriado estadual',mun:'Feriado municipal',fac:'Ponto facultativo',meu:'Meu feriado'};
const _hCache=new Map();
function pascoa(y){const a=y%19,b=Math.floor(y/100),c=y%100,d=Math.floor(b/4),e=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3),h=(19*a+b-d-g+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7,m=Math.floor((a+11*h+22*l)/451),mo=Math.floor((h+l-7*m+114)/31),dia=((h+l-7*m+114)%31)+1;return new Date(y,mo-1,dia,12)}
function parseMeus(txt){const out=[];String(txt||'').split(/\r?\n/).forEach(l=>{const m=l.trim().match(/^(\d{1,2})\/(\d{1,2})(?:\/(\d{4}))?\s+(.+)$/);if(!m)return;const d=+m[1],mo=+m[2];if(!isValidISODate(`${m[3]||2024}-${pad(mo)}-${pad(d)}`))return;/* sem ano valida num bissexto: 29/02 anual ok, 31/02 nunca */out.push({md:pad(mo)+'-'+pad(d),y:m[3]?+m[3]:0,name:m[4].trim().slice(0,40)})});return out}
function feriadosDoAno(y){
 const key=y+'|'+(state.settings.holidaysExtra||'');let r=_hCache.get(key);if(r)return r;
 r=new Map();const put=(iso,name,kind)=>{if(!r.has(iso))r.set(iso,{name,kind})};
 const p=pascoa(y),off=n=>{const d=new Date(p);d.setDate(d.getDate()+n);return isoDate(d)};
 [['01-01','Confraternização Universal'],['04-21','Tiradentes'],['05-01','Dia do Trabalho'],['09-07','Independência do Brasil'],['10-12','Nossa Sra. Aparecida'],['11-02','Finados'],['11-15','Proclamação da República'],['11-20','Consciência Negra'],['12-25','Natal']].forEach(([md,n])=>put(`${y}-${md}`,n,'nac'));
 put(off(-2),'Sexta-feira Santa','nac');
 put(`${y}-04-23`,'São Jorge','est');
 MUNICIPAIS.forEach(([md,n])=>put(`${y}-${md}`,n,'mun'));
 parseMeus(state.settings.holidaysExtra).forEach(h=>{if(!h.y||h.y===y)put(`${y}-${h.md}`,h.name,'meu')});
 put(off(-48),'Carnaval','fac');put(off(-47),'Carnaval','fac');put(off(-46),'Quarta de Cinzas (até 14h)','fac');put(off(60),'Corpus Christi','fac');
 _hCache.set(key,r);return r}
function feriadoDe(iso){if(state.settings.showHolidays===false)return null;return feriadosDoAno(+iso.slice(0,4)).get(iso)||null}
function feriadosDoMes(y,m){if(state.settings.showHolidays===false)return[];const out=[];feriadosDoAno(y).forEach((v,k)=>{if(+k.slice(5,7)===m+1)out.push({iso:k,...v})});return out.sort((a,b)=>a.iso<b.iso?-1:1)}
