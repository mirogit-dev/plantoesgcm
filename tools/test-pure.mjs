#!/usr/bin/env node
/* Primeira leva de testes puros do Plantões GCM (v7.3).
   Uso: node tools/test-pure.mjs
   Carrega os módulos REAIS (core, pay, components, meta) em node:vm, sem DOM:
   só funções puras de dinheiro, datas/descanso, temas/módulos e meta de RAS.
   Backup tem suíte própria: tools/test-backup.mjs. */
import { readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const __ls = new Map();
const ctx = vm.createContext({ console, Intl, Date, Math, JSON, Set, Map, Number, String, Array, Object,
  localStorage: { getItem: k => (__ls.has(k) ? __ls.get(k) : null),
    setItem: (k, v) => __ls.set(k, String(v)), removeItem: k => __ls.delete(k) } });
ctx.globalThis = ctx;
/* curPay/nowYM são de telas; aqui ligamos nos dados de teste */
ctx.curPay = () => ctx.__pay;
ctx.nowYM = () => '2026-12';
for (const f of ['js/core.js', 'js/icons.js', 'js/pay.js', 'js/components.js', 'js/meta.js', 'js/profile.js']) {
  vm.runInContext(readFileSync(join(ROOT, f), 'utf8'), ctx, { filename: f });
}
const run = code => vm.runInContext(code, ctx);

let pass = 0, fail = 0;
const eq = (got, want, msg) => {
  const g = JSON.stringify(got), w = JSON.stringify(want);
  if (g === w) { pass++; console.log(`ok    ${msg}`); }
  else { fail++; console.log(`FALHA ${msg}: esperado ${w}, veio ${g}`); }
};

/* ---------- temas e módulos (migração de backup antigo) ---------- */
eq(run(`themeId('light')`), 'branco', "tema antigo 'light' vira branco");
eq(run(`themeId('dark')`), 'azul', "tema antigo 'dark' vira azul");
eq(run(`themeId('pmu')`), 'pmu', 'tema novo se mantém');
eq(run(`themeId('romu')`), 'romu', 'tema ROMU se mantém');
eq(run(`themeId('inventado')`), 'branco', 'tema inválido cai no branco');
eq(run(`sanitizeModules(undefined)`), undefined, 'modules ausente = tudo ativo');
eq(run(`sanitizeModules({pay:false,lixo:true,book:'sim'})`),
   { pay: false, rasr: true, book: true, fines: true, stats: true, tro: true },
   'modules: só chaves conhecidas, não-booleano = ativa');

/* ---------- datas e descanso ---------- */
eq(run(`shiftInterval({date:'2026-12-15',start:'07:00',end:'19:00'}).minutes`), 720, 'plantão 07–19 = 12h');
eq(run(`shiftInterval({date:'2026-12-15',start:'07:00',end:'07:00'}).minutes`), 1440, 'plantão 07–07 = 24h');
eq(run(`shiftInterval({date:'2026-12-15',start:'18:00',end:'00:00'}).minutes`), 360, 'plantão 18–00 = 6h');
run(`state.settings.restHours=11`);
eq(run(`getConflicts([
  {id:'a',type:'normal',status:'Previsto',date:'2026-12-15',start:'07:00',end:'19:00'},
  {id:'b',type:'normal',status:'Previsto',date:'2026-12-16',start:'05:00',end:'17:00'}]).map(c=>c.kind)`),
   ['rest'], 'descanso de 10h < 11h é conflito');
eq(run(`getConflicts([
  {id:'a',type:'normal',status:'Previsto',date:'2026-12-15',start:'07:00',end:'19:00'},
  {id:'b',type:'normal',status:'Previsto',date:'2026-12-16',start:'06:00',end:'18:00'}]).length`),
   0, 'descanso de exatamente 11h não é conflito');
eq(run(`getConflicts([
  {id:'a',type:'normal',status:'Previsto',date:'2026-12-15',start:'07:00',end:'19:00'},
  {id:'b',type:'curso',status:'Previsto',date:'2026-12-15',start:'20:00',end:'22:00'}]).length`),
   0, 'curso (avulso) não entra na regra de descanso');

/* ---------- dinheiro: RAS, janela, contracheque ---------- */
run(`__pay=sanitizePay({profiles:[{from:'2000-01',base:200000,riskPct:20,food:40000,rasRate:3600,rasTransit:4000,prevPct:14,vtPct:0,consig:0,other:0}],
  extras:[{id:'e1',ym:'2026-12',kind:'prov',label:'13º',cents:100000},{id:'e2',ym:'2026-12',kind:'desc',label:'Desconto',cents:5000}],
  cortes:{'2026-12':'2026-11-20'}})`);
eq(run(`rasValue({type:'ras',date:'2026-11-10',start:'07:00',end:'15:00'},__pay)`), 28800, 'RAS 8h × R$36 = R$288');
eq(run(`rasValue({type:'ras',date:'2026-11-10',start:'07:00',end:'15:00',transito:true},__pay)`), 32000, 'RAS trânsito 8h × R$40 = R$320');
eq(run(`rasValue({type:'normal',date:'2026-11-10',start:'07:00',end:'15:00'},__pay)`), 0, 'plantão normal não vale RAS');
eq(run(`rasWindow(__pay,'2026-12')`), { from: '2026-11-01', to: '2026-11-20', custom: true }, 'janela de RAS respeita o corte');
eq(run(`rasWindow(__pay,'2027-01').from`), '2026-11-21', 'mês seguinte começa depois do corte');
const st = run(`statement([
  {id:'r1',type:'ras',status:'Realizado',date:'2026-11-10',start:'07:00',end:'15:00'},
  {id:'r2',type:'ras',status:'Realizado',date:'2026-11-25',start:'07:00',end:'15:00'}],__pay,'2026-12','2026-12')`);
eq(st.base, 200000, 'contracheque: base');
eq(st.risk, 40000, 'contracheque: risco 20% da base');
eq(st.rasPaid.cents, 28800, 'contracheque: só o RAS até o corte entra');
eq(st.extraProv, 100000, 'contracheque: extra prov. (13º) entra');
eq(st.extraDesc, 5000, 'contracheque: extra desc. entra');
eq(st.prev, Math.round((200000 + 40000) * 0.14), 'contracheque: previdência 14% de base+risco');
eq(st.net, st.gross - st.disc, 'contracheque: líquido = bruto − descontos');
eq(run(`parseMoney('1.234,56')`), 123456, "parseMoney '1.234,56'");
eq(run(`parseMoney('abc')`), null, 'parseMoney inválido é null');

/* ---------- meta de RAS ---------- */
eq(run(`sanitizeGoal({def:{mode:'money',qty:99,cents:-5},months:{'2026-13':{mode:'qty',qty:3},'2026-12':{mode:'qty',qty:4}}})`),
   { def: { mode: 'money', hours: 594, qty: 60, cents: 0 }, months: { '2026-12': { mode: 'hours', hours: 24, qty: 4, cents: 0 } } },
   'sanitizeGoal: qty antigo converte p/ horas (×6, espelho qty teto 60) e descarta mês inválido');
eq(run(`sanitizeGoal({def:{mode:'hours',hours:96,cents:0},months:{}})`),
   { def: { mode: 'hours', hours: 96, qty: 16, cents: 0 }, months: {} },
   'sanitizeGoal: meta em horas (formato novo) preservada, qty vira espelho');
run(`state.settings.rasGoal={def:{mode:'qty',qty:4,cents:0},months:{}};
     state.settings.includeSpecial=false;
     state.shifts=[{id:'r1',type:'ras',status:'Realizado',date:'2026-12-05',start:'07:00',end:'15:00'},
                   {id:'r2',type:'ras',status:'Previsto',date:'2026-12-20',start:'07:00',end:'15:00'}]`);
const gd = run(`goalData('2026-12')`);
eq([gd.have, gd.planned, gd.missing, gd.met], [480, 480, 960, false], 'v9: meta antiga de 4 RAS vira 24h (×6): conclusão só pelas 8h realizadas, faltam 16h (previsto é informação)');

/* v8.5: 'especial' antigo migra p/ RAS + compulsorio e conta na meta igual */
run(`state.settings.includeSpecial=false;
     state.shifts.push(migrateShiftType({id:'e1',type:'especial',status:'Realizado',date:'2026-12-06',start:'07:00',end:'15:00',location:'Praça',transito:true}),
                       {id:'n1',type:'normal',status:'Realizado',date:'2026-12-07',start:'07:00',end:'15:00'})`);
eq(run(`Object.keys(TYPES)`), ['normal','ras','curso','treino','medico','outros'], 'tipos de cadastro sem especial: normal/RAS/curso/treino/medico/outros (ordem do Pablo v13.7)');
eq(run(`state.shifts.find(s=>s.id==='e1')`),
   {id:'e1',type:'ras',status:'Realizado',date:'2026-12-06',start:'07:00',end:'15:00',location:'Praça',transito:true,compulsorio:true},
   'migração especial -> ras + compulsorio preserva campos e trânsito');
eq(run(`[migrateShiftType({type:'ras'}).compulsorio,migrateShiftType({type:'ras',compulsorio:true}).compulsorio,migrateShiftType({type:'normal',compulsorio:true}).compulsorio,isCompulsorio({type:'ras',compulsorio:true}),isCompulsorio({type:'normal',compulsorio:true})]`),
   [false,true,false,true,false], 'compulsorio: padrão falso no RAS, só vale no RAS');
eq(run(`[countsRas({type:'ras',compulsorio:true}),countsRas({type:'especial'}),countsRas({type:'normal'})]`), [true,false,false], 'countsRas: só RAS (compulsório é marcador, especial não é mais tipo)');
eq(run(`[goalData('2026-12').have,goalData('2026-12').planned,goalData('2026-12').met]`), [960, 480, false], 'v9: compulsório migrado realizado conta (16h realizadas); previsto não conclui a meta de 24h');
eq(run(`goalCard('2026-12').includes('Ajustar')`), false, 'widget da meta sem botão Ajustar');
run(`state.settings.rasGoal={def:{mode:'qty',qty:0,cents:0},months:{}}`);
eq(run(`goalCard('2026-12')`), '', 'sem meta: widget some (inicial limpa)');
eq(run(`goalInvite('2026-12').includes('Defina sua meta')`), true, 'sem meta: convite no RAS a Receber');
eq(run(`goalSummary('2026-12')`), 'Sem meta neste mês — toque para definir', 'resumo do card sem meta');

/* v8.4: "Não quero meta" (rasGoal.off) — desativa sem apagar, desmarcar restaura */
eq(run(`sanitizeGoal({def:{mode:'qty',qty:8,cents:0},months:{}})`),
   { def: { mode: 'hours', hours: 48, qty: 8, cents: 0 }, months: {} },
   'backup antigo sem off: meta qty 8 vira 48h (×6), sem inventar off (meta ativa)');
eq(run(`sanitizeGoal({def:{mode:'qty',qty:8,cents:0},months:{'2026-12':{mode:'qty',qty:5,cents:0}},off:true})`),
   { def: { mode: 'hours', hours: 48, qty: 8, cents: 0 }, months: { '2026-12': { mode: 'hours', hours: 30, qty: 5, cents: 0 } }, off: true },
   'sanitizeGoal preserva off:true e converte os valores guardados p/ horas');
eq(run(`sanitizeGoal({def:{mode:'qty',qty:8,cents:0},months:{},off:'sim'})`).off, undefined,
   'off não-booleano é descartado (só true desativa)');
run(`state.settings.rasGoal={def:{mode:'qty',qty:2,cents:0},months:{'2026-12':{mode:'qty',qty:4,cents:0}},off:true}`);
eq(run(`[goalOff(),goalData('2026-12').goal,goalData('2026-12').met]`), [true, 0, false],
   'desligada: goalData sem meta e sem "meta batida"');
eq(run(`goalCard('2026-12')`), '', 'desligada: widget da inicial some');
eq(run(`goalInvite('2026-12')`), '', 'desligada: sem convite no RAS a Receber');
eq(run(`goalSummary('2026-12')`), 'Meta desativada — toque para reativar', 'resumo discreto da meta desativada');
eq(run(`goalPanelHtml('2026-12').includes('Não quero meta') && !goalPanelHtml('2026-12').includes('Salvar meta')`), true,
   'desligada: painel só com a opção de reativar, sem formulário');
run(`delete state.settings.rasGoal.off`);
eq(run(`[goalOff(),goalFor('2026-12').hours,goalData('2026-12').goal]`), [false, 24, 1440],
   'desmarcar restaura a meta guardada em horas (inclusive a só-deste-mês: 4 RAS = 24h)');
eq(run(`goalPanelHtml('2026-12').includes('Salvar meta') && goalPanelHtml('2026-12').includes('Não quero meta')`), true,
   'ativa: painel com formulário + opção "Não quero meta"');
/* v8.6: estimativa pelo RAS comum (rasRate), checklist no topo, textos em horas */
run(`state.settings.rasGoal={def:{mode:'hours',hours:96,cents:0},months:{}}`);
eq(run(`goalSummary('2026-12')`), 'Meta de dezembro: 96h de RAS', 'resumo fechado em horas');
eq(run(`goalInvite('2026-12').includes('meta mínima')&&goalInvite('2026-12').includes('por horas ou por valor')`), true, 'convite fala em horas');
eq(run(`(()=>{const h=goalPanelHtml('2026-12');return h.indexOf('gOnly')<h.indexOf('gOff')&&h.indexOf('gOff')<h.indexOf('gMode')&&h.includes('Horas de RAS')&&!h.includes('Quantidade de RAS')})()`), true,
   'checklist agrupado no topo (valer-só-mês + não quero meta) antes do formulário em horas');
eq(run(`goalData('2026-12').rate`), run(`profileFor(curPay(),'2026-12').rasRate`), 'estimativa usa rasRate do RAS comum');
run(`state.settings.rasGoal={def:{mode:'money',hours:0,cents:385800},months:{}};
     state.shifts=[{id:'t1',type:'ras',transito:true,status:'Realizado',date:'2026-12-05',start:'07:00',end:'19:00'}]`);
eq(run(`[goalData('2026-12').rate,goalData('2026-12').need]`), [3600, Math.ceil((385800-12*4000)/3600)],
   'trânsito não altera a estimativa: faltam horas do realizado pela taxa comum, não pela média/trânsito');
/* confirmação do Pablo (19/12): meta em VALOR progride pelo valor REAL recebido
   (trânsito paga mais e aproxima/bate mais cedo); só a estimativa usa o RAS comum.
   Meta em HORAS conta horas, independente do valor. */
run(`state.settings.rasGoal={def:{mode:'money',hours:0,cents:12*4000},months:{}}`);
eq(run(`[goalData('2026-12').have,goalData('2026-12').met,goalData('2026-12').need]`), [12*4000, true, 0],
   'meta em valor: 12h de trânsito (taxa maior) bate a meta pelo valor real, antes das horas do RAS comum');
run(`state.settings.rasGoal={def:{mode:'hours',hours:12,cents:0},months:{}}`);
eq(run(`[goalData('2026-12').have,goalData('2026-12').met]`), [720, true],
   'meta em horas: conta as 12h independente do valor (trânsito não acelera nem atrasa)');
/* v8.8: widget da inicial — planejamento em RAS de 6h (dado real do Pablo:
   duração inicial de 6h, sem RAS de 3h), sem bloco Ritmo */
run(`state.settings.rasGoal={def:{mode:'money',hours:0,cents:120000},months:{}};state.shifts=[]`);
eq(run(`[goalPlan(goalData('2026-12')).commonCents,goalPlan(goalData('2026-12')).transitCents,goalPlan(goalData('2026-12')).common,goalPlan(goalData('2026-12')).transit]`),
   [6*3600,6*4000,Math.ceil(120000/(6*3600)),Math.ceil(120000/(6*4000))],
   'planejamento meta valor: RAS de 6h comum/trânsito pelas taxas vigentes (6 comuns ou 5 trânsito p/ R$1.200 nas taxas do teste)');
eq(run(`(()=>{const w=goalWidget('2026-12');return w.includes('Meta mínima financeira')&&w.includes('Planejamento da meta')&&w.includes('6 RAS comuns')&&w.includes('5 RAS trânsito')&&w.includes('Configurações')&&w.includes('duração inicial de 6 horas')&&!w.includes('Ritmo')&&!w.includes('por dia')})()`), true,
   'widget financeiro: planejamento 6h + Configurações, sem Ritmo/ritmo por dia');
run(`state.settings.rasGoal={def:{mode:'hours',hours:96,cents:0},months:{}};
     state.shifts=[{id:'w1',type:'ras',status:'Realizado',date:'2026-12-05',start:'07:00',end:'19:00'},
                   {id:'w2',type:'ras',transito:true,status:'Previsto',date:'2026-12-20',start:'07:00',end:'13:00'}]`);
eq(run(`[goalPlan(goalData('2026-12')).common,goalPlan(goalData('2026-12')).transit]`), [14,14],
   'v9: planejamento meta horas pelo realizado: faltam 84h = 14 RAS de 6h (previsto não abate)');
eq(run(`(()=>{const w=goalWidget('2026-12');return w.includes('Meta mínima em horas')&&w.includes('14 RAS comuns')&&w.includes('1 RAS · 12h')&&w.includes('1 RAS · 6h')&&w.includes('18h')})()`), true,
   'widget horas: chips realizados/previstos/total e equivalente em RAS de 6h');
run(`state.settings.rasGoal={def:{mode:'hours',hours:12,cents:0},months:{}}`);
eq(run(`[goalPlan(goalData('2026-12')),goalWidget('2026-12').includes('Meta batida'),goalWidget('2026-12').includes('Planejamento da meta')]`), [null,true,false],
   'meta batida: conquista sem planejamento');
eq(run(`[goalData(nowYM()).daysLeft,goalWidget(nowYM()).includes('gw-days'),goalData('2020-01').daysLeft,goalWidget('2020-01').includes('gw-days')]`).slice(1),
   [true,null,false], 'chip de dias restantes só no mês corrente');
run(`state.settings.rasGoal={def:{mode:'hours',hours:0,cents:0},months:{}}`);
eq(run(`goalWidget('2026-12')`), '', 'sem meta: widget novo some');
run(`state.settings.rasGoal={def:{mode:'hours',hours:96,cents:0},months:{},off:true}`);
eq(run(`goalWidget('2026-12')`), '', 'Não quero meta: widget novo some');
run(`delete state.settings.rasGoal.off;state.settings.hideValues=true`);
eq(run(`goalWidget('2026-12').includes('R$ •••••')&&!goalWidget('2026-12').includes('216')`), true,
   'esconder valores: widget mascara valores do planejamento');
run(`state.settings.hideValues=false`);

/* v11.6 (Pablo, 20/12): Próximo Plantão reorganizado no padrão do Meta —
   título sem selo repetido, caixinhas Horário/Duração/Local, contagem em
   faixa própria, equipe rotulada sem contagem */
eq(run(`[titleSaysType('Atividade Normal','normal'),titleSaysType('Plantão Normal','normal'),
   titleSaysType('POG','ras'),titleSaysType('RAS POG','ras'),titleSaysType('','normal'),
   titleSaysType('Curso de tiro','curso'),titleSaysType('Tiro','curso'),
   titleSaysType('Normalmente','normal'),titleSaysType('Brasília','ras')]`),
   [true,true,false,true,true,true,false,false,false],
   'v11.6: selo do tipo só quando o título não diz o tipo (palavra inteira)');
{const home=readFileSync(join(ROOT,'js/home.js'),'utf8'),css=readFileSync(join(ROOT,'css/app.css'),'utf8');
 eq([home.includes('class="next-boxes"'),home.includes('<span>Horário</span>'),home.includes('<span>Duração</span>'),
     home.includes("IMGIC('local')"),home.includes('Não informado'),home.includes('copyBtn(up.location)'),
     home.includes('titleSaysType(up.description,up.type)'),home.includes('next-when'),home.includes('next-loc'),
     home.includes("IMGIC('equipe')"),home.includes('data-act="view"'),home.includes('EM ANDAMENTO'),
     home.includes('next-count-nums'),css.includes('.next-count{margin-top:8px;border:1px solid var(--line)'),
     css.includes('.next-box>span{display:block'),home.includes('na equipe')],
    [true,true,true,true,true,true,true,false,false,true,true,true,true,true,true,false],
    'v11.6: caixinhas Horário/Duração/Local c/ copiar e sem-local discreto, sem data repetida, contagem em faixa, equipe rotulada sem contagem, Abrir/EM ANDAMENTO mantidos')}

/* v11.7 (Pablo, 20/12): Próximo Plantão expansível p/ limpar a inicial —
   setinha que gira + aria-expanded, fechado só data/título/contagem
   discreta, preferência em localStorage fora do backup, padrão aberto */
{const home=readFileSync(join(ROOT,'js/home.js'),'utf8'),css=readFileSync(join(ROOT,'css/app.css'),'utf8'),
      ev=readFileSync(join(ROOT,'js/events.js'),'utf8');
 eq([home.includes('data-next-toggle'),home.includes('aria-expanded="${open}"'),
     home.includes('aria-controls="nextDetails"'),home.includes('class="next-chev"'),
     home.includes("const NEXT_OPEN_KEY='gcm_next_open_v1'"),
     home.includes("localStorage.getItem(NEXT_OPEN_KEY)!=='0'"),
     home.includes("localStorage.setItem(NEXT_OPEN_KEY,open?'1':'0')"),
     home.includes('class="next-mini'),home.includes('id="nextDetails"${open?\'\':\' hidden\'}'),
     home.includes('class="next-actions"'),home.includes("querySelectorAll('[data-next-count]')"),
     ev.includes("act==='nexttoggle'"),ev.includes("closest('.next-head,.next-summary')"),
     ev.includes("closest('button,a,[data-act]')"),
     css.includes('.next-card.is-open .next-chev{transform:rotate(90deg)}'),
     css.includes('.next-mini{display:flex'),css.includes('.next-toggle{flex:none;width:38px')],
    [true,true,true,true,true,true,true,true,true,true,true,true,true,true,true,true,true],
    'v11.7: expansível c/ setinha/aria, fechado discreto, aberto c/ detalhes/Abrir, pref. local fora do backup padrão aberto, timer nos dois mostradores, toque no resumo sem duplicar')}
run(`delete state.settings.rasGoal;state.settings.weeklyGoal=2`);
eq(run(`goalFor('2026-12').hours`), 0, 'meta semanal legada padrão (2) continua sem meta');
run(`state.settings.weeklyGoal=3`);
eq(run(`goalFor('2026-12').hours`), 72, 'meta semanal legada 3 vira 3×4×6 = 72h');

/* v9: conclusão da meta SÓ pelo realizado (print do Pablo: realizado
   R$1.157,40 de R$1.200 + 1 previsto 6h mostrava 100%/Meta batida) */
run(`state.settings.rasGoal={def:{mode:'money',hours:0,cents:120000},months:{}};
     state.shifts=[{id:'d1',type:'ras',status:'Realizado',date:'2026-12-02',start:'07:00',end:'13:00'},
                   {id:'d2',type:'ras',status:'Realizado',date:'2026-12-04',start:'07:00',end:'13:00'},
                   {id:'d3',type:'ras',status:'Realizado',date:'2026-12-06',start:'07:00',end:'13:00'},
                   {id:'d4',type:'ras',status:'Realizado',date:'2026-12-08',start:'07:00',end:'13:00'},
                   {id:'d5',type:'ras',status:'Realizado',date:'2026-12-10',start:'07:00',end:'13:00'},
                   {id:'p1',type:'ras',status:'Previsto',date:'2026-12-20',start:'07:00',end:'13:00'}]`);
eq(run(`(()=>{const d=goalData('2026-12');return[d.have,d.planned,d.missing,d.met,d.covers,Math.round(d.pct*100)]})()`),
   [5*6*3600,6*3600,120000-5*6*3600,false,true,90],
   'v9: previsto que cobre não bate a meta: 90% pelo realizado, faltam R$120, covers=true');
eq(run(`(()=>{const w=goalWidget('2026-12');return w.includes('90%')&&w.includes('o previsto cobre, falta realizar')&&w.includes('gw-bar-plan')&&!w.includes('Meta batida')&&w.includes('Previstos')})()`), true,
   'v9: widget mostra faltam + previsto cobre + segmento claro, sem Meta batida');
eq(run(`(()=>{const c=goalCard('2026-12');return c.includes('O previsto cobre')&&!c.includes('Meta batida')})()`), true,
   'v9: card do RAS a Receber também não declara batida com previsto');
run(`state.shifts.find(s=>s.id==='p1').status='Realizado'`);
eq(run(`[goalData('2026-12').met,goalWidget('2026-12').includes('Meta batida')]`), [true,true],
   'v9: ao realizar o previsto, a meta bate de verdade');
run(`state.settings.rasGoal={def:{mode:'hours',hours:24,cents:0},months:{}};
     state.shifts=[{id:'h1',type:'ras',status:'Realizado',date:'2026-12-05',start:'07:00',end:'19:00'},
                   {id:'h2',type:'ras',status:'Previsto',date:'2026-12-20',start:'07:00',end:'19:00'}]`);
eq(run(`(()=>{const d=goalData('2026-12');return[d.have,d.missing,d.met,d.covers]})()`), [720,720,false,true],
   'v9: meta em horas idem: 12h realizadas de 24h, previsto cobre mas não conclui');
eq(run(`goalPanelHtml('2026-12').includes('só o realizado conclui a meta')`), true,
   'v9: aviso do formulário diz que só o realizado conclui');

/* v11.3 (Pablo, 20/12): meta em horas mostra ganhos em R$ discretos —
   estimativas (≈) pelo RAS comum, realizado pelo valor real (trânsito +) */
run(`state.settings.rasGoal={def:{mode:'hours',hours:48,cents:0},months:{}};
     state.shifts=[{id:'m1',type:'ras',status:'Realizado',date:'2026-12-05',start:'07:00',end:'13:00'}]`);
eq(run(`goalHoursMoney(goalData('2026-12'))`), {goalCents:48*3600,doneCents:6*3600,missingCents:42*3600},
   'v11.3: 48h ≈ meta inteira pelo RAS comum, 6h feitos reais, faltam 42h estimadas');
eq(run(`(()=>{const w=goalWidget('2026-12'),c=goalCard('2026-12');
   return[w.includes('gw-money')&&w.includes('Meta ≈ R$ 1.728,00')&&w.includes('feitos R$ 216,00')&&w.includes('faltam ≈ R$ 1.512,00'),
          c.includes('goal-money')&&c.includes('Meta ≈ R$ 1.728,00')&&c.includes('feitos R$ 216,00')]})()`), [true,true],
   'v11.3: widget e card mostram total estimado, feitos reais (sem ≈) e falta estimada');
run(`state.shifts=[{id:'m2',type:'ras',transito:true,status:'Realizado',date:'2026-12-05',start:'07:00',end:'13:00'}]`);
eq(run(`[goalHoursMoney(goalData('2026-12')).doneCents,goalWidget('2026-12').includes('feitos R$ 240,00')]`),
   [6*4000,true], 'v11.3: feitos pelo valor real — trânsito (taxa maior) aparece maior, estimativas seguem no comum');
run(`state.settings.hideValues=true`);
eq(run(`(()=>{const w=goalWidget('2026-12'),c=goalCard('2026-12');
   return[w.includes('Meta ≈ R$ •••••')&&w.includes('feitos R$ •••••')&&!w.includes('1.728')&&!w.includes('240'),
          c.includes('feitos R$ •••••')&&!c.includes('1.728')]})()`), [true,true],
   'v11.3: olho de privacidade mascara todos os valores da linha');
run(`state.settings.hideValues=false;state.settings.rasGoal={def:{mode:'money',hours:0,cents:120000},months:{}}`);
eq(run(`[goalHoursMoney(goalData('2026-12')),goalWidget('2026-12').includes('gw-money'),goalCard('2026-12').includes('goal-money')]`),
   [null,false,false], 'v11.3: meta em R$ inalterada, sem linha duplicada');
run(`state.settings.rasGoal={def:{mode:'hours',hours:6,cents:0},months:{}}`);
eq(run(`(()=>{const w=goalWidget('2026-12');return w.includes('Meta batida')&&w.includes('feitos R$ 240,00')&&!w.includes('faltam ≈')})()`), true,
   'v11.3: meta batida mostra feitos reais, sem "faltam"');

/* v11.5 (Pablo, 20/12): olho esconde as informações do card Meta — R$, horas,
   %, contagens e planejamento; anel/barra zeram; estrutura fica */
run(`state.settings.rasGoal={def:{mode:'hours',hours:48,cents:0},months:{}};
     state.shifts=[{id:'p1',type:'ras',transito:true,status:'Realizado',date:'2026-12-05',start:'07:00',end:'13:00'},
                   {id:'p2',type:'ras',status:'Previsto',date:'2026-12-20',start:'07:00',end:'13:00'}];
     state.settings.hideValues=true`);
eq(run(`(()=>{const w=goalWidget('2026-12'),c=goalCard('2026-12');
   return[w.includes('Meta de RAS')&&w.includes('•••')&&w.includes('R$ •••••')&&w.includes('Planejamento da meta')&&w.includes('Configurações'),
          !/48h|42h|13%|1 RAS|240|1\.728|7 RAS/.test(w),
          c.includes('•••')&&!/48h|42h|240/.test(c),
          goalSummary('2026-12')==='Meta de dezembro: ••• de RAS']})()`), [true,true,true,true],
   'v11.5: meta em horas oculta — sem horas/%/contagens/R$ no widget, card e resumo');
run(`state.settings.rasGoal={def:{mode:'money',hours:0,cents:120000},months:{}}`);
eq(run(`(()=>{const w=goalWidget('2026-12'),c=goalCard('2026-12');
   return[w.includes('•••')&&!/20%|1 RAS|240|1\.200|6 RAS|5 RAS/.test(w),c.includes('•••')&&!/20%|240|1\.200/.test(c)]})()`), [true,true],
   'v11.5: meta em R$ oculta — sem %/contagens/valores/planejamento');
{const ev=readFileSync(join(ROOT,'js/events.js'),'utf8');
 eq(ev.includes("if(page==='home'){renderKpis();renderCalendar()}")&&ev.includes("page==='rasr')renderRasr()")&&ev.includes("page==='pay')renderPay()")&&ev.includes("page==='stats')renderStats()"), true,
   'v11.5/v14.1: alternar o olho re-renderiza na hora inicial/RAS a Receber/Vencimentos/Estatisticas')}
run(`state.settings.hideValues=false`);

/* v9.3: galeria de avatares, sem foto pessoal */
eq(run(`[AVATAR_IDS.length,avatarId('canil'),avatarId('posto-fixo'),avatarId('desconhecido'),avatarId(''),avatarName('pistola-rosa'),avatarName('transito-mulher'),avatarCat('guarda-municipal-homem'),avatarEffective(''),avatarEffective('posto-fixo'),avatarEffective('taser')]`),
   [51,'romu-k9-homem','','','','Pistola Rosa','Trânsito','Base Operacional','guarda-municipal-homem','guarda-municipal-homem','taser'],'avatar: 51 na galeria, legado mapeia, aposentado/desconhecido cai no padrão, rótulo curto');
eq(run(`avatarGridHtml().includes('data-avatar-tab="Grupamentos"')&&avatarGridHtml().includes('data-avatar-tab="Base Operacional"')&&avatarGridHtml().includes('data-avatar-tab="Temáticos"')&&avatarGridHtml().includes('img/avatares/guarda-municipal-homem.webp')&&!avatarGridHtml().includes('Institucionais')`),
   true,'avatar: abas de categoria, só a ativa na grade');
eq(run(`typeof profilePhoto`), 'undefined','avatar: foto pessoal removida');
/* v9.4: bug do print do Pablo — escudo padrão vazando sobre o avatar */
{const prof=readFileSync(join(ROOT,'js/profile.js'),'utf8'),css=readFileSync(join(ROOT,'css/app.css'),'utf8');
 eq([prof.includes("box.textContent='';box.appendChild(img)"),prof.includes("box.textContent='';box.appendChild(shield)")],
    [true,true],'avatar: caixa com um único filho (avatar OU emblema OU escudo), sem sobreposição');
 eq([css.includes('.hero-photo>*{grid-area:1/1'),css.includes('border:3px solid color-mix(in srgb,var(--gold) 82%,var(--brand))')],
    [true,false],'topo: filho único na grade; borda dourada grossa saiu na v10.1 (padronização)');}
/* v9.5/v10.2: avatar do banner abre a página Perfil (Pablo 19/12) */
{const html=readFileSync(join(ROOT,'index.html'),'utf8'),prof=readFileSync(join(ROOT,'js/profile.js'),'utf8'),css=readFileSync(join(ROOT,'css/app.css'),'utf8');
 eq([html.includes('<button type="button" class="hero-photo" id="heroPhoto" aria-label="Abrir perfil"'),
     prof.includes("navigate('profile')"),prof.includes('enterProfile'),prof.includes('profileBack'),
     prof.includes("hero.addEventListener('click',openProfile)"),css.includes('button.hero-photo:focus-visible')],
    [true,true,true,true,true,true],'avatar tocável: botão Abrir perfil leva à página Perfil (voltar retorna)');}
/* v9.7: reflexo (shine) varrendo o avatar do banner, sem bloquear toque nem reduced-motion */
{const css=readFileSync(join(ROOT,'css/app.css'),'utf8'),brand=readFileSync(join(ROOT,'css/brand.css'),'utf8');
 eq([css.includes('button.hero-photo::after'),css.includes('animation:shine 5.5s'),css.includes('pointer-events:none;background:linear-gradient(105deg'),
     brand.includes('@keyframes shine'),css.includes('button.hero-photo::after{display:none}')],
    [true,true,true,true,true],'avatar: reflexo shine periódico recortado, toque livre, some com reduced-motion');}
/* v9.8: 3 itens menores da auditoria v9.7 */
{const html=readFileSync(join(ROOT,'index.html'),'utf8'),meta=readFileSync(join(ROOT,'js/meta.js'),'utf8'),
      rasr=readFileSync(join(ROOT,'js/rasr.js'),'utf8'),css=readFileSync(join(ROOT,'css/app.css'),'utf8');
 eq([html.includes('configurações (incl. avatar escolhido) e cópias internas'),html.includes('foto do perfil'),
     meta.includes('data-m="hours" aria-pressed="false"')&&meta.includes('data-m="money" aria-pressed="false"'),
     meta.includes("b.setAttribute('aria-pressed',String(on))"),
     rasr.includes("behavior:reduced?'auto':'smooth'"),css.includes('.hero-photo-img')],
    [true,false,true,true,true,false],
    'v9.8: Zona de perigo sem foto, aria-pressed na meta, reduced-motion no atalho, CSS morto fora');}
/* v9.1: faixa do topo sem dia de pagamento (varia; decisão do Pablo) */
{const src=readFileSync(join(ROOT,'js/settings.js'),'utf8')+readFileSync(join(ROOT,'js/profile.js'),'utf8');
 eq([src.includes('Previsão do mês'),src.includes('hero-link'),src.includes('nextPayDate'),src.includes('Dias restantes')],[true,true,false,false],
   'faixa do topo: só Previsão do mês + link Vencimentos, sem vencimento/dias restantes');}

/* ---------- filtro da lista: só RAS (v8.5) e período (v8.1) ---------- */
eq(run(`[typeMatch('ras','ras'),typeMatch('normal','ras'),typeMatch('curso','ras'),typeMatch('ras','normal'),typeMatch('ras',''),typeMatch('curso','curso')]`), [true,false,false,false,true,true], 'filtro da lista: RAS é um só, sem ras-todos/especial');
eq(run(`periodRange('mes','','','2026-12-17')`), {from:'2026-12-01',to:'2026-12-31'}, 'Este mês: dezembro inteiro');
eq(run(`periodRange('mes-passado','','','2026-12-17')`), {from:'2026-11-01',to:'2026-11-30'}, 'Mês passado: novembro inteiro');
eq(run(`periodRange('mes-passado','','','2027-01-05')`), {from:'2026-12-01',to:'2026-12-31'}, 'Mês passado em janeiro vira dezembro do ano anterior');
eq(run(`periodRange('mes','','','2028-02-10')`), {from:'2028-02-01',to:'2028-02-29'}, 'Este mês em fevereiro bissexto termina dia 29');
eq(run(`periodRange('custom','2026-11-17','2026-12-31','2026-12-17')`), {from:'2026-11-17',to:'2026-12-31'}, 'Personalizado De/Até exato');
eq(run(`periodRange('custom','2026-12-31','2026-11-17','2026-12-17')`), {from:'2026-11-17',to:'2026-12-31'}, 'De maior que Até troca os limites, sem travar');
eq(run(`periodRange('custom','','','2026-12-17')`), null, 'Personalizado vazio = sem filtro de período');
eq(run(`periodRange('custom','2026-11-17','','2026-12-17')`), {from:'2026-11-17',to:null}, 'Só De preenchido = desde aquela data');
eq(run(`periodRange('','','','2026-12-17')`), null, 'Período todos = sem filtro');
const pr = run(`periodRange('custom','2026-11-17','2026-12-31','2026-12-17')`);
eq(run(`[inPeriod('2026-11-17',${JSON.stringify(pr)}),inPeriod('2026-12-31',${JSON.stringify(pr)}),inPeriod('2026-11-16',${JSON.stringify(pr)}),inPeriod('2027-01-01',${JSON.stringify(pr)})]`), [true,true,false,false], 'Limites do período inclusivos nos dois extremos');

/* ---------- v8.5: compulsório não muda valor; trânsito muda; recortes ---------- */
eq(run(`rasValue({type:'ras',compulsorio:true,date:'2026-11-10',start:'07:00',end:'15:00'},__pay)`), 28800, 'RAS compulsório vale o mesmo que RAS comum (8h × R$36)');
eq(run(`rasValue({type:'ras',compulsorio:true,transito:true,date:'2026-11-10',start:'07:00',end:'15:00'},__pay)`), 32000, 'compulsório + trânsito: quem muda o valor é o trânsito (8h × R$40)');
eq(run(`rasValue({type:'especial',date:'2026-11-10',start:'07:00',end:'15:00'},__pay)`), 0, 'tipo especial removido não calcula (migração converte antes)');
const rr = run(`rasMonth([
  {id:'a',type:'ras',compulsorio:true,transito:true,status:'Realizado',date:'2026-12-05',start:'07:00',end:'15:00'},
  {id:'b',type:'ras',compulsorio:true,status:'Previsto',date:'2026-12-20',start:'07:00',end:'13:00'},
  {id:'c',type:'ras',status:'Realizado',date:'2026-12-06',start:'07:00',end:'15:00'}],__pay,'2026-12')`);
eq([rr.done.count+rr.planned.count, rr.done.cents+rr.planned.cents], [3, 32000+21600+28800], 'rasMonth: total conta cada RAS uma vez (recortes não duplicam)');
eq([rr.done.compCount+rr.planned.compCount, rr.done.compMinutes+rr.planned.compMinutes, rr.done.compCents+rr.planned.compCents],
   [2, 840, 32000+21600], 'recorte compulsórios: quantidade, horas e valor');
eq([rr.done.transitCount+rr.planned.transitCount, rr.done.transitMinutes+rr.planned.transitMinutes, rr.done.transitCents+rr.planned.transitCents],
   [1, 480, 32000], 'recorte trânsito: quantidade, horas e valor (sobrepõe o compulsório)');
eq(run(`rasVariationText('2026-11',100000,'2026-12',115000,false)`), 'De novembro para dezembro: aumento de 15%.', 'variação: aumento percentual com base válida');
eq(run(`rasVariationText('2026-11',100000,'2026-12',90000,false)`), 'De novembro para dezembro: redução de 10%.', 'variação: redução percentual');
eq(run(`rasVariationText('2026-11',0,'2026-12',50000,false)`).includes('sem base para calcular percentual'), true, 'variação: sem base válida não inventa percentual');
eq(run(`rasVariationText('2026-11',0,'2026-12',0,false)`), 'De novembro para dezembro: sem RAS nos dois meses.', 'variação: dois meses zerados');
eq(run(`rasVariationText('2026-11',50000,'2026-12',50000,false)`).includes('sem variação'), true, 'variação: total igual');
eq(run(`rasVariationText('2026-11',100000,'2026-12',115000,true)`).includes('15'), false, 'variação: valores escondidos não vazam percentual');

/* ---------- v8.7: valores do RAS no RAS a Receber (withRasRates) ---------- */
run(`__pay2=sanitizePay({start:'2026-01-05',comm:true,weekly:40,
 profiles:[{from:'2000-01',base:200000,riskPct:20,food:40000,rasRate:3600,rasTransit:4000,prevPct:14,vtPct:0,consig:11100,other:0,nightPct:25,nightFrom:22,nightTo:5,nightPrev:1},
           {from:'2026-06',base:220000,riskPct:20,food:42000,rasRate:3800,rasTransit:4100,prevPct:14,vtPct:0,consig:11100,other:0,nightPct:25,nightFrom:22,nightTo:5,nightPrev:1}],
 extras:[{id:'e1',ym:'2026-12',kind:'prov',label:'13º',cents:100000}],
 cortes:{'2027-01':'2026-12-20'}})`);
eq(run(`(()=>{const p=withRasRates(__pay2,'2026-12',3900,4200);
 return[profileFor(p,'2026-11').rasRate,profileFor(p,'2026-12').rasRate,profileFor(p,'2027-03').rasTransit,p.profiles.length]})()`),
 [3800,3900,4200,3],'editar valores cria perfil do mês navegado, passado intacto, futuro herda');
eq(run(`(()=>{const p=withRasRates(__pay2,'2026-12',3900,4200),pr=profileFor(p,'2026-12');
 return[pr.base,pr.food,pr.consig,pr.nightPct,p.extras.length,p.cortes['2027-01'],p.start]})()`),
 [220000,42000,11100,25,1,'2026-12-20','2026-01-05'],'novo perfil copia demais campos; extras/cortes/start sobrevivem');
eq(run(`(()=>{const p=withRasRates(__pay2,'2026-06',3858,4050);
 return[p.profiles.length,profileFor(p,'2026-05').rasRate,profileFor(p,'2026-06').rasRate,profileFor(p,'2026-06').base]})()`),
 [2,3600,3858,220000],'perfil já começando no mês é atualizado, sem duplicar');
eq(run(`rasValue({type:'ras',date:'2026-11-10',start:'07:00',end:'19:00'},withRasRates(__pay2,'2026-12',3900,4200))`),
 45600,'RAS de mês passado continua na taxa antiga (12h × R$38)');
eq(run(`rasValue({type:'ras',date:'2026-12-10',start:'07:00',end:'19:00'},withRasRates(__pay2,'2026-12',3900,4200))`),
 46800,'RAS do mês editado usa a taxa nova (12h × R$39)');
/* salvar "Meus valores" sem campos de RAS: rec preserva taxas do perfil fonte */
eq(run(`(()=>{const r=profileFor(__pay2,'2026-12');
 const rec={from:'2026-06',base:230000,riskPct:20,food:42000,rasRate:r.rasRate,rasTransit:r.rasTransit,prevPct:14,vtPct:0,consig:0,other:0,nightPct:25,nightFrom:22,nightTo:5,nightPrev:1};
 const p=sanitizePay({...__pay2,profiles:[...__pay2.profiles.filter(x=>x.from!=='2026-06'),rec]});
 const pr=profileFor(p,'2026-12');return[pr.base,pr.rasRate,pr.rasTransit]})()`),
 [230000,3800,4100],'salvar Vencimentos sem campos RAS preserva as taxas (nunca zera)');

/* ---------- v9.6: saudação por tema (greetDisplayName) ---------- */
eq(run(`greetDisplayName('Testador','romu')`), 'ROMU Testador', 'tema ROMU saúda ROMU + nome');
eq(run(`greetDisplayName('Testador','pmu')`), 'PMU Testador', 'tema PMU saúda PMU + nome');
eq(run(`greetDisplayName('Testador','branco')`), 'GCM Testador', 'tema Branco como hoje (GCM)');
eq(run(`greetDisplayName('Testador','azul')`), 'GCM Testador', 'tema Azul como hoje (GCM)');
eq(run(`greetDisplayName('Testador','verde')`), 'GCM Testador', 'tema Verde como hoje (GCM)');
eq(run(`greetDisplayName('GCM Testador','romu')`), 'ROMU Testador', 'prefixo GCM escrito é trocado, não empilhado');
eq(run(`greetDisplayName('PMU Testador','romu')`), 'ROMU Testador', 'prefixo PMU escrito é trocado no ROMU');
eq(run(`greetDisplayName('ROMU Testador','pmu')`), 'PMU Testador', 'prefixo ROMU escrito é trocado no PMU');
eq(run(`greetDisplayName('romu - Testador','branco')`), 'GCM Testador', 'variação minúscula com hífen também troca');
eq(run(`greetDisplayName('G.C.M. Testador','pmu')`), 'PMU Testador', 'variação com pontos também troca');
eq(run(`greetDisplayName('Romulo','romu')`), 'ROMU Romulo', 'nome que só começa parecido (Romulo) não é prefixo');
eq(run(`greetDisplayName('','romu')`), '', 'nome vazio: sem prefixo solto');
eq(run(`greetDisplayName('   ','pmu')`), '', 'nome só espaços: sem prefixo solto');
eq(run(`greetDisplayName(null,'branco')`), '', 'nome ausente: sem prefixo solto');
eq(run(`greetDisplayName('ROMU','romu')`), '', 'nome só o prefixo: sem prefixo solto');
eq(run(`(()=>{const antes=state.settings.userName;greetDisplayName('GCM Testador','romu');return state.settings.userName===antes})()`), true, 'só exibição: nome salvo não muda');


/* ---------- v9.9: card Próximo Plantão (escolha + contador) ---------- */
eq(run(`(()=>{const now=new Date(2026,11,19,19,0).getTime();
 const em={id:'em',type:'normal',status:'Previsto',date:'2026-12-19',start:'07:00',end:'07:00'};
 const prox={id:'prox',type:'ras',status:'Previsto',date:'2026-12-21',start:'07:00',end:'13:00'};
 const feito={id:'feito',type:'normal',status:'Realizado',date:'2026-12-19',start:'07:00',end:'07:00'};
 const passou={id:'passou',type:'normal',status:'Previsto',date:'2026-12-18',start:'07:00',end:'19:00'};
 return[pickNextShift([prox,em,passou],now).id,pickNextShift([prox,feito],now).id,pickNextShift([passou],now)]})()`),
 ['em','prox',null],'em andamento tem prioridade; realizado/passado fora; vazio = null');
eq(run(`(()=>{const x=shiftInterval({date:'2026-12-21',start:'07:00',end:'07:00'});
 const c=nextCountdown(x,new Date(2026,11,19,19,28).getTime());return[c.running,c.d,c.h,c.m]})()`),
 [false,1,11,32],'contador aguardando: 1 dia, 11h, 32min (protótipo)');
eq(run(`(()=>{const x=shiftInterval({date:'2026-12-19',start:'07:00',end:'07:00'});
 const c=nextCountdown(x,new Date(2026,11,19,12,33).getTime());return[c.running,c.d,c.h,c.m,Math.round(c.pct)]})()`),
 [true,0,18,27,23],'em andamento: término em 0d 18h 27min, progresso ~23%');
eq(run(`(()=>{const x=shiftInterval({date:'2026-12-20',start:'00:30',end:'06:30'});
 const c=nextCountdown(x,new Date(2026,11,19,23,45).getTime());return[c.d,c.h,c.m]})()`),
 [0,0,45],'cruzando a meia-noite: faltam 45min');
eq(run(`(()=>{const x=shiftInterval({date:'2026-12-20',start:'07:00',end:'19:00'});
 const c=nextCountdown(x,new Date(2026,11,19,7,0).getTime());return[c.d,c.h,c.m]})()`),
 [1,0,0],'amanhã no mesmo horário: 1 dia exato');
eq(run(`(()=>{const x=shiftInterval({date:'2026-12-19',start:'19:00',end:'07:00'});
 const c=nextCountdown(x,new Date(2026,11,19,18,59,30).getTime());return[c.running,c.m]})()`),
 [false,1],'30s antes: ainda aguardando, 1min (nunca zero antes de começar)');

/* v10: card Próximo Plantão compacto/padronizado (print do Pablo 19/12: grande e fora do padrão) */
{const home=readFileSync(join(ROOT,'js/home.js'),'utf8'),css=readFileSync(join(ROOT,'css/app.css'),'utf8');
 eq([home.includes('class="card-head next-head"'),home.includes("IC('timer')"),home.includes('next-chip'),
     css.includes('.next-card{padding:0'),css.includes('next-cbox'),css.includes('.next-boxes{display:grid;grid-template-columns:repeat(3,minmax(0,1fr))'),
     css.includes('linear-gradient(100deg,var(--brand)'),css.includes('.next-date{flex:none;width:58px')],
    [true,true,true,false,false,true,false,true],
    'v10/v11.6: cabeçalho padrão .card-head, contador em chips, sem faixa de marca, caixinhas alinhadas tipo Meta, data compacta');}

/* v10.1: banner padronizado com os demais cards (Pablo: 'não se comunica com os demais') */
{const html=readFileSync(join(ROOT,'index.html'),'utf8'),css=readFileSync(join(ROOT,'css/app.css'),'utf8');
 eq([html.includes('<div class="card home-hero">'),css.includes('.home-hero{display:grid;gap:0;margin-bottom:var(--home-gap);padding:0;overflow:hidden}'),
     css.includes('border-radius:20px'),css.includes('.hero-strip{display:flex;align-items:center;justify-content:space-between;gap:12px;width:100%;padding:8px 16px 10px;background:transparent;border:0'),
     css.includes('.hero-link{flex:none;display:inline-flex;align-items:center;gap:3px;padding:5px 9px;border-radius:9px;background:var(--panel2);border:1px solid var(--line)'),
     css.includes('font-size:clamp(19px,5vw,23px)'),css.includes('min-height:118px'),css.includes('color-mix(in srgb,var(--panel) 42%,transparent)'),
     css.includes('.hero-greet h1{color:var(--text)'),css.includes('button.hero-photo::after'),css.includes('.home-hero:has(.hero-strip.hidden) .hero-note')],
    [true,true,false,true,true,true,true,true,true,true,true],
    'v10.1/v11.4: moldura .card, faixa integrada, link = .btn.small, saudacao abaixo do banner, veu leve so atras do avatar, shine preservado');}

/* v10.2: anotações do Pablo (print 21:01) — Perfil concentrado, sem logo, avatar maior */
{const html=readFileSync(join(ROOT,'index.html'),'utf8'),css=readFileSync(join(ROOT,'css/app.css'),'utf8'),
 theme=readFileSync(join(ROOT,'js/theme.js'),'utf8'),prof=readFileSync(join(ROOT,'js/profile.js'),'utf8'),
 home=readFileSync(join(ROOT,'js/home.js'),'utf8'),set=readFileSync(join(ROOT,'js/settings.js'),'utf8');
 const profPage=html.slice(html.indexOf('id="page-profile"'),html.indexOf('id="page-settings"'));
 const setPage=html.slice(html.indexOf('id="page-settings"'),html.indexOf('id="page-backup"'));
 eq([html.includes('id="profileBtn"'),html.includes('<span>Perfil</span>'),html.includes('id="themeBtn"'),
     html.includes('<div class="logo"'),profPage.includes('id="cardProfile"'),profPage.includes('id="cardTheme"'),
     profPage.includes('id="avatarGrid"'),setPage.includes('cardProfile'),setPage.includes('cardTheme'),
     theme.includes('openThemePicker'),prof.includes("navigate('profile')"),prof.includes('profileFrom'),
     home.includes('na equipe'),home.includes('Só você'),css.includes('.next-date{flex:none;width:58px'),
     css.includes('.hero-photo{width:101px;height:101px'),css.includes('border:1px solid var(--line);box-shadow:var(--shadow)'),
     set.includes("weekday:'long',day:'numeric',month:'long',year:'numeric'"),set.includes('Campos dos Goytacazes · ')],
    [true,true,false,false,true,true,true,false,false,false,true,true,false,false,true,true,true,true,false],
    'v10.2: botão Perfil, sem logo/popup Tema, nome+avatar+tema no Perfil e fora das Configurações, sem contagem de equipe, data larga, avatar maior c/ borda do tema, subtítulo só data por extenso');}

/* v10.3: nome de guerra no máximo 20 (Pablo, por segurança) — só ao editar */
eq(run(`[NAME_MAX,nameLen('Agente de Teste'),nameLen('A B!'),nameLen('🚓🚓'),warNameTooLong('12345678901234567890'),warNameTooLong('123456789012345678901'),warNameTooLong('🚓'.repeat(20)),warNameTooLong('🚓'.repeat(21))]` ),
   [20,15,4,2,false,true,false,true],
   'v10.3: limite 20 contando espaços/especiais, por code points (emoji conta 1)');
eq(run(`greetDisplayName('Agente de Teste Comprido','azul')`), 'GCM Agente de Teste Comprido',
   'v10.3: saudação com nome antigo >20 continua inteira (sem truncar)');
{const html=readFileSync(join(ROOT,'index.html'),'utf8'),set=readFileSync(join(ROOT,'js/settings.js'),'utf8');
 eq([html.includes('id="setName" type="text" maxlength="20"'),html.includes('id="setNameCount"'),
     set.includes('id="nameIn" type="text" maxlength="20"'),set.includes('id="nameCount"'),
     set.includes('warNameTooLong(nm)'),set.includes('warNameTooLong(n)'),
     set.includes('paintNameCount'),set.includes('Seu nome atual passa de 20 caracteres'),
     set.includes("].slice(0,30).join('')")],
    [true,true,true,true,true,true,true,true,true],
    'v10.3: Perfil e onboarding com maxlength 20, contador x/20 e recusa ao salvar >20; saneamento de import segue 30 (nome antigo não trunca)');}

/* v10.4: avatar do banner ainda maior, borda no tom dos cards (Pablo, print 21:13:
   borda dourada desconectava das demais bordas) */
{const css=readFileSync(join(ROOT,'css/app.css'),'utf8');
 eq([css.includes('.hero-photo{width:101px;height:101px'),css.includes('border:1px solid var(--line);box-shadow:var(--shadow);overflow:hidden}'),
     css.includes('.hero-photo{width:95px;height:95px'),css.includes('.hero-banner{min-height:112px'),
     css.includes('border:3px solid var(--gold)'),css.includes('.hero-photo.has-avatar{box-shadow:var(--shadow)}'),
     css.includes('.hero-photo.has-avatar{box-shadow:0 4px'),css.includes('.profile-photo-prev{width:88px;height:88px;background:var(--panel2);border:1px solid var(--line)'),
     css.includes('button.hero-photo::after'),css.includes('button.hero-photo:focus-visible{outline:3px solid var(--accent)')],
    [true,true,true,true,false,true,false,true,true,true],
    'v10.4: avatar 86px celular/92px desktop, banner acompanha, borda 1px --line + sombra padrão sem anel dourado, prévia do Perfil acompanha, shine/toque preservados');}

/* v10.5: página Perfil — Voltar compacto e resumos em linhas (Pablo, print 22:20) */
{const css=readFileSync(join(ROOT,'css/app.css'),'utf8'),idx=readFileSync(join(ROOT,'index.html'),'utf8'),
      prof=readFileSync(join(ROOT,'js/profile.js'),'utf8'),thm=readFileSync(join(ROOT,'js/theme.js'),'utf8');
 eq([idx.includes('class="btn back-btn" id="profileBack"'),idx.includes('Suas customizações em um só lugar.'),
     idx.includes('<b>👤 Nome e avatar</b>'),idx.includes('<b>👤 Perfil</b>'),
     css.includes('.profile-head .back-btn{flex:none'),css.includes('white-space:nowrap'),
     prof.includes('profileSummaryHtml'),prof.includes("sumLine('Nome de guerra'"),prof.includes("sumLine('Avatar'"),
     prof.includes("sumLine('Tema atual'"),thm.includes('themeSummaryHtml(tid)'),
     prof.includes('Nome de guerra: ${'),css.includes('#page-profile .sum-line em')],
    [true,false,false,false,true,true,true,true,true,true,true,false,true],
    'v10.5: Voltar compacto sem espremer, card Nome de guerra, resumos em linhas com rótulo (nome/avatar/tema atual)');}

/* v10.6: descrições do Perfil em tom descritivo (Pablo) */
{const css=readFileSync(join(ROOT,'css/app.css'),'utf8'),idx=readFileSync(join(ROOT,'index.html'),'utf8'),
      prof=readFileSync(join(ROOT,'js/profile.js'),'utf8');
 eq([idx.includes('Personalizações do usuário: deixe o app com a sua cara.'),
     prof.includes("sumDesc('Seu nome de guerra e o avatar que aparece na tela inicial.')"),
     prof.includes("sumDesc('Escolha o tema de cores do aplicativo.')"),
     prof.includes("sumLine('Nome de guerra'"),prof.includes("sumLine('Tema atual'"),
     css.includes('#page-profile .sum-desc'),idx.includes('class="btn back-btn" id="profileBack"')],
    [true,true,true,true,true,true,true],
    'v10.6: subtítulo Personalizações do usuário, descrições acolhedoras nos cards, resumo atual discreto, Voltar compacto mantido');}

/* v10.7: pop-up de leitura do plantão (Pablo: Abrir não cai direto no editar) */
{const comp=readFileSync(join(ROOT,'js/components.js'),'utf8'),home=readFileSync(join(ROOT,'js/home.js'),'utf8'),
      ev=readFileSync(join(ROOT,'js/events.js'),'utf8'),rr=readFileSync(join(ROOT,'js/rasr.js'),'utf8'),
      css=readFileSync(join(ROOT,'css/app.css'),'utf8');
 eq([comp.includes('function openShiftView(id)'),comp.includes('id="svCancel">Fechar'),comp.includes('id="svEdit"'),
     comp.includes("close();openShiftForm(id)"),comp.includes('EM ANDAMENTO'),comp.includes("moduleOn('rasr')"),
     comp.includes('hideValues'),comp.includes('gcmChips(s.team,s.owner)'),comp.includes('noteHtml(s)'),
     home.includes('data-act="view" data-id="${esc(up.id)}"'),home.includes('>Ver 1º registro'),
     home.includes('data-act="view" data-id="${esc(c.a.id)}"'),ev.includes("act==='view')openShiftView(id)"),
     rr.includes('data-act="view"'),css.includes('.sv-actions .btn{flex:1 1 0;min-height:48px}'),
     comp.includes('data-act="edit" data-id="${esc(s.id)}">${IMGIC(')],
    [true,true,true,true,true,true,true,true,true,true,true,true,true,true,true,true],
    'v10.7: Abrir/Ver/linha RAS abrem leitura completa (contador, valor c/ olho, equipe, anotações), Fechar/Editar embaixo, Editar explícito segue direto');}

/* v10.8: banners com viatura; v11.4: veu leve so atras do avatar, viatura livre */
{const css=readFileSync(join(ROOT,'css/app.css'),'utf8'),sw=readFileSync(join(ROOT,'sw.js'),'utf8');
 eq([css.includes('var(--panel) 42%'),css.includes('var(--panel) 16%'),css.includes('var(--panel) 0%,transparent) 52%'),
     css.includes('var(--panel) 92%'),
     css.includes('background-position:center,right center,center'),
     ['branco','azul','pmu','verde','romu'].every(t=>sw.includes(`img/temas/banner-${t}.webp`))],
    [true,true,true,false,true,true],
    'v10.8/v11.4: veu leve so atras do avatar (42%->0%), sem veu pesado sobre a viatura, 5 banners no precache');}

/* v11.4: saudacao abaixo do banner (Pablo, print anotado) - banner livre, sem balao */
{const css=readFileSync(join(ROOT,'css/app.css'),'utf8'),brand=readFileSync(join(ROOT,'css/brand.css'),'utf8'),
      html=readFileSync(join(ROOT,'index.html'),'utf8');
 const banner=html.slice(html.indexOf('id="heroBanner"'),html.indexOf('class="hero-greet"'));
 eq([banner.includes('id="heroPhoto"'),banner.includes('id="greetTitle"'),banner.includes('id="heroSub"'),
     html.indexOf('class="hero-greet"')>html.indexOf('id="heroBanner"'),
     html.indexOf('class="hero-greet"')<html.indexOf('id="heroStrip"'),
     css.includes('.hero-greet{min-width:0;padding:11px 16px 2px}'),
     css.includes('backdrop-filter:blur(18px)'),css.includes('max-width:min(224px,58%)'),
     css.includes('.hero-sub{margin:2px 0 0;color:var(--muted)'),
     brand.includes('.hero-greet h1{color:var(--text)'),brand.includes('.hero-greet h1{color:#fff'),
     css.includes('button.hero-photo::after'),css.includes('.hero-photo{width:95px;height:95px')],
    [true,false,false,true,true,true,false,false,true,true,false,true,true],
    'v11.4: banner so com avatar tocavel+shine, saudacao/data abaixo em texto do tema sem pilula de vidro, antes da faixa Previsao/Vencimentos');}

/* v11: atualização ativa do PWA sem interromper edição nem entrar em loop */
eq(run(`[SW_UPDATE_CHECK_MS,swUpdateCheckDue(0,1000),swUpdateCheckDue(1000,1000+4*60000),swUpdateCheckDue(1000,1000+5*60000)]`),
   [300000,true,false,true],
   'v11: reg.update na abertura e ao voltar, no máximo a cada 5 min');
eq(run(`[
  swReloadDecision({hadController:false,lastReloadAt:0,now:100000,busy:false}),
  swReloadDecision({hadController:true,lastReloadAt:0,now:100000,busy:false}),
  swReloadDecision({hadController:true,lastReloadAt:0,now:100000,busy:true}),
  swReloadDecision({hadController:true,lastReloadAt:90000,now:100000,busy:false}),
  swReloadDecision({hadController:true,lastReloadAt:30000,now:100000,busy:false})
]`),
   ['ignore','reload','defer','defer','reload'],
   'v11: 1ª instalação não recarrega; edição adia; anti-loop de 60s; depois recarrega');
{const idx=readFileSync(join(ROOT,'index.html'),'utf8'),sw=readFileSync(join(ROOT,'sw.js'),'utf8');
 eq([idx.includes("register('sw.js',{updateViaCache:'none'})"),idx.includes('reg.update()'),
     idx.includes("addEventListener('visibilitychange'"),idx.includes("addEventListener('controllerchange'"),
     idx.includes('hadController=!!navigator.serviceWorker.controller'),
     idx.includes("sessionStorage.getItem('gcm_sw_reload_at')"),
     idx.includes("toast('Nova versão disponível.','Atualizar',doReload)"),
     idx.includes("document.getElementById('modalRoot')"),idx.includes('userEdited=true'),
     sw.includes('self.skipWaiting()'),sw.includes('self.clients.claim()'),
     sw.includes("req.mode==='navigate'"),sw.includes("addEventListener('push'")],
    [true,true,true,true,true,true,true,true,true,true,true,true,true],
    'v11: updateViaCache none, checagem ativa c/ throttle, recarga única segura, toast se editando, skipWaiting/claim/offline/push intactos');}

/* v11.8: avatar do banner +10% e titulo Meta de RAS (19px) padrao dos cards */
{const css=readFileSync(join(ROOT,'css/app.css'),'utf8'),brand=readFileSync(join(ROOT,'css/brand.css'),'utf8'),
      book=readFileSync(join(ROOT,'css/book.css'),'utf8');
 eq([css.includes('--card-title:19px'),css.includes('.card h3{font-size:var(--card-title)'),
     css.includes('.gw-title b{display:block;font-size:var(--card-title)'),
     brand.includes('.set-t>b{font-size:var(--card-title)'),book.includes('.bk-sec h3{margin:0;font-size:var(--card-title)'),
     css.includes('.hero-photo{width:95px;height:95px'),css.includes('.hero-photo{width:101px;height:101px'),
     css.includes('.hero-banner{min-height:112px'),css.includes('.profile-photo-prev{width:88px;height:88px'),
     css.includes('overflow-wrap:anywhere'),brand.includes('.card h3 .i{width:22px')],
    [true,true,true,true,true,true,true,true,true,true,true],
    'v11.8: avatar 86->95px celular/92->101px desktop (+10%), banner acompanha, titulo 19px do Meta padrao via --card-title');}

/* v11.9: calendario limpo, card Hoje, renomeacoes, Meta expansivel */
{const idx=readFileSync(join(ROOT,'index.html'),'utf8'),css=readFileSync(join(ROOT,'css/app.css'),'utf8'),
      home=readFileSync(join(ROOT,'js/home.js'),'utf8'),meta=readFileSync(join(ROOT,'js/meta.js'),'utf8'),
      comp=readFileSync(join(ROOT,'js/components.js'),'utf8'),ev=readFileSync(join(ROOT,'js/events.js'),'utf8'),
      share=readFileSync(join(ROOT,'js/share.js'),'utf8'),forms=readFileSync(join(ROOT,'js/forms.js'),'utf8');
 eq([idx.includes('id="todayCard"'),idx.includes('Possível RAS'),idx.includes('Marcação de RAS'),
     !idx.includes('RAS planejado'),!idx.includes('Agendar RAS'),share.includes('WhatsApp'),
     home.includes('ms-box done'),home.includes("$('todayTitle')"),css.includes('.today-actions'),
     css.includes('.ms-box'),comp.includes('Abrir leitura'),comp.includes('s-main-actions'),
     comp.includes('s-danger'),forms.includes("confirm(`Excluir"),
     meta.includes('GOAL_OPEN_KEY'),meta.includes('data-goal-toggle'),meta.includes('gw-mini'),
     ev.includes("act==='goaltoggle'"),css.includes('.gw.is-open .next-chev')],
    Array(19).fill(true),
    'v11.9: Hoje separado, WhatsApp/Possivel RAS/Marcacao de RAS, caixinhas, acoes agrupadas, Excluir c/ confirmacao, Meta expansivel c/ pref. local');}

/* v12: icones proprios da agenda */
{const idx=readFileSync(join(ROOT,'index.html'),'utf8'),sw=readFileSync(join(ROOT,'sw.js'),'utf8'),
      home=readFileSync(join(ROOT,'js/home.js'),'utf8'),icons=readFileSync(join(ROOT,'js/icons.js'),'utf8'),
      share=readFileSync(join(ROOT,'js/share.js'),'utf8'),marks=readFileSync(join(ROOT,'js/marks.js'),'utf8'),
      rasag=readFileSync(join(ROOT,'js/rasag.js'),'utf8'),brand=readFileSync(join(ROOT,'css/brand.css'),'utf8'),
      nomes=['normal','ras','compulsorio','conflito','feriado','possivel-ras','marcacao-ras','whatsapp'];
 eq([icons.includes('IMGIC'),nomes.every(n=>sw.includes('img/icones/'+n+'.webp')),
     nomes.every(n=>existsSync(join(ROOT,'img/icones/'+n+'.webp'))),
     idx.includes('img/icones/normal.webp'),idx.includes('img/icones/feriado.webp'),
     !idx.includes('🧭 Possível RAS'),!idx.includes('⏰ Marcação de RAS'),
     home.includes("IMGIC('conflito')"),home.includes("IMGIC('compulsorio')"),home.includes('typeImg'),
     share.includes("IMGIC('whatsapp')"),marks.includes("IMGIC('possivel-ras')"),
     rasag.includes("IMGIC('marcacao-ras')"),brand.includes('.day .ico .img-ico{width:19px')],
    Array(14).fill(true),
    'v12: 8 icones proprios (WebP alpha, precache) em marcadores/legenda/botoes, emoji antigo fora');}

/* v12.1: cards expansíveis fechados de verdade compactos (Pablo: Meta
   "quase não minimiza" — .gw-details{display:grid} anulava o hidden) */
{const css=readFileSync(join(ROOT,'css/app.css'),'utf8'),
      meta=readFileSync(join(ROOT,'js/meta.js'),'utf8'),
      home=readFileSync(join(ROOT,'js/home.js'),'utf8'),
      core=readFileSync(join(ROOT,'js/core.js'),'utf8');
 eq([css.includes('.gw-details[hidden]{display:none}'),
     css.includes('.next-details[hidden],.next-mini[hidden]{display:none}'),
     css.includes('.gw.is-closed{padding:9px 12px;gap:0}'),
     css.includes('.gw-head-closed{align-items:center'),
     meta.includes('gw-head-closed'),meta.includes('Meta •••'),
     !meta.includes('da meta</span>'),
     css.includes('.next-card.is-closed{display:grid'),
     css.includes('.next-card.is-closed .next-head h3{display:none}'),
     css.includes('.next-card.is-closed .next-badges{display:none}'),
     css.includes('text-overflow:ellipsis'),
     home.includes("miniNum('d',c.d,'d')"),
     core.includes("APP_VERSION='16.2'")],
    Array(13).fill(true),
    'v12.1: Meta/Proximo fechados em faixa compacta, hidden vencendo display, privacidade/memoria/aria mantidos');}

/* v12.2: Alertas e pendências só aparece com alerta real (Pablo: limpar
   card vazio da inicial); fontes = pendências vencidas + conflitos +
   Possível RAS vencido */
{const home=readFileSync(join(ROOT,'js/home.js'),'utf8'),
      html=readFileSync(join(ROOT,'index.html'),'utf8'),
      core=readFileSync(join(ROOT,'js/core.js'),'utf8');
 eq([html.includes('<article class="card hidden" id="alertsCard">'),
     home.includes("const box=$('alertsList'),pend=ctx.pending,conf=ctx.conf"),
     home.includes("total=pend.length+conf.length+mkOld.length"),
     home.includes("$('alertsCard').classList.toggle('hidden',!total)"),
     home.includes("if(!total){box.innerHTML='';return}"),
     !home.includes('Tudo certo: nenhum conflito'),
     core.includes("APP_VERSION='16.2'")],
    Array(7).fill(true),
    'v12.2: Alertas some sem pendencia/conflito/marcador vencido e aparece com qualquer um');}

/* v12.3: Meta logo abaixo do Próximo Plantão; meta = mínimo, não teto —
   Planejar RAS lista dias mesmo com meta batida, textos esclarecem */
{const home=readFileSync(join(ROOT,'js/home.js'),'utf8'),
      html=readFileSync(join(ROOT,'index.html'),'utf8'),
      meta=readFileSync(join(ROOT,'js/meta.js'),'utf8'),
      core=readFileSync(join(ROOT,'js/core.js'),'utf8');
 eq([html.indexOf('id="nextCard"')<html.indexOf('id="goalCard"')&&html.indexOf('id="goalCard"')<html.indexOf('cal-card'),
     html.indexOf('id="goalCard"')<html.indexOf('id="todayCard"')&&html.indexOf('id="todayCard"')<html.indexOf('id="alertsCard"'),
     !home.includes('metOf(ymOf(ds))'),!home.includes('id="plMet"'),
     home.includes('meta de RAS é o <b>mínimo</b>'),
     meta.includes('Meta mínima em horas'),meta.includes('meta é o mínimo, não o máximo'),
     meta.includes('Planejar RAS continua listando dias livres'),
     core.includes("APP_VERSION='16.2'")],
    Array(9).fill(true),
    'v12.3: Meta abaixo do Proximo; meta minima nao bloqueia Planejar RAS');}

/* v12.4: distancia uniforme entre cards da inicial, sem colar (Pablo:
   Meta fechado colado no Calendario; diminuir um pouco, nao colar) */
{const css=readFileSync(join(ROOT,'css/app.css'),'utf8'),
      core=readFileSync(join(ROOT,'js/core.js'),'utf8');
 eq([css.includes('--home-gap:12px'),
     css.includes('.home-hero{display:grid;gap:0;margin-bottom:var(--home-gap)'),
     css.includes('.home-next{margin-bottom:var(--home-gap)}'),
     css.includes('.home-goal:not(.hidden),#swapCard:not(.hidden){margin-bottom:var(--home-gap)}'),
     css.includes('gap:var(--home-gap);align-items:start'),
     css.includes('.stack{display:grid;gap:var(--home-gap)}'),
     css.includes('.cols>.stack:has(>#alertsCard.hidden){display:none}'),
     core.includes("APP_VERSION='16.2'")],
    Array(8).fill(true),
    'v12.4: espacamento uniforme 12px entre cards da inicial, sem colar em nenhum estado');}

/* v12.5: calendario com no maximo 1 icone principal por dia + "+N"
   (Pablo: varios eventos empilhavam icones e esticavam a celula) */
{const home=readFileSync(join(ROOT,'js/home.js'),'utf8'),
      css=readFileSync(join(ROOT,'css/app.css'),'utf8'),
      core=readFileSync(join(ROOT,'js/core.js'),'utf8');
 eq([home.includes('function dayIcons(ds,blk,sw,byEnd,mkSet,hasAlert)'),
     home.includes("if(hasAlert)return"),
     home.includes('const total=shifts.length+outs.length+ag.length+mk.length'),
     !home.includes('const lim=3'),
     !home.includes('class="da"'),
     css.includes('.day{height:62px;overflow:hidden'),
     css.includes('.dots{display:flex;gap:3px;flex-wrap:nowrap'),
     css.includes('.day{height:56px;padding:4px}'),
     core.includes("APP_VERSION='16.2'")],
    Array(9).fill(true),
    'v12.5/v12.9: total de itens do dia, celula menor de altura fixa');}

/* v12.6: 2o pack de icones (acoes) nos botoes do Hoje/lista, Possivel
   RAS, Marcacao, Planejar RAS e Local; emoji antigo fora onde entra */
{const idx=readFileSync(join(ROOT,'index.html'),'utf8'),sw=readFileSync(join(ROOT,'sw.js'),'utf8'),
      comp=readFileSync(join(ROOT,'js/components.js'),'utf8'),home=readFileSync(join(ROOT,'js/home.js'),'utf8'),
      marks=readFileSync(join(ROOT,'js/marks.js'),'utf8'),rasag=readFileSync(join(ROOT,'js/rasag.js'),'utf8'),
      crew=readFileSync(join(ROOT,'js/crew.js'),'utf8'),tro=readFileSync(join(ROOT,'js/tro.js'),'utf8'),
      core=readFileSync(join(ROOT,'js/core.js'),'utf8'),
      nomes=['equipe','realizado','exportar','anotar','duplicar','editar','excluir','leitura','virar-ras','alarmes','planejar-ras','local'];
 eq([nomes.every(n=>sw.includes('img/icones/'+n+'.webp')),
     nomes.every(n=>existsSync(join(ROOT,'img/icones/'+n+'.webp'))),
     comp.includes("IMGIC('leitura')"),comp.includes("IMGIC('editar')"),comp.includes("IMGIC('excluir')"),
     comp.includes("IMGIC('realizado')"),comp.includes("IMGIC('exportar')"),comp.includes("IMGIC('equipe')"),
     comp.includes("IMGIC('anotar')"),comp.includes("IMGIC('duplicar')"),comp.includes("IMGIC('local')"),
     !comp.includes('👥 Guarnição'),!comp.includes('📝 Anotar'),!comp.includes('👥 Equipe'),
     marks.includes("IMGIC('virar-ras')"),marks.includes("IMGIC('excluir')"),
     rasag.includes("IMGIC('alarmes')"),rasag.includes("IMGIC('editar')"),
     home.includes("IMGIC('planejar-ras')"),!home.includes('🧭 Planejar'),
     crew.includes("IMGIC('equipe')"),tro.includes("IMGIC('anotar')"),
     idx.includes('img/icones/exportar.webp'),
     core.includes("APP_VERSION='16.2'")],
    Array(24).fill(true),
    'v12.6: 12 icones de acoes (WebP alpha, precache) nos botoes, emoji antigo fora');}

/* v12.7: calendario um pouco maior p/ icone e selo +N legiveis
   (Pablo: +2 escondido na celula) */
{const css=readFileSync(join(ROOT,'css/app.css'),'utf8'),
      brand=readFileSync(join(ROOT,'css/brand.css'),'utf8'),
      core=readFileSync(join(ROOT,'js/core.js'),'utf8');
 eq([css.includes('.day{height:62px;overflow:hidden'),
     css.includes('.day{height:56px;padding:4px}'),
     css.includes('.more{font-size:14px;color:var(--text)'),
     css.includes('min-height:19px'),
     brand.includes('.day .ico .img-ico{width:19px;height:19px'),
     brand.includes('.day .comp-star .img-ico{width:12px'),
     core.includes("APP_VERSION='16.2'")],
    Array(7).fill(true),
    'v12.7/v12.9: calendario voltou menor (56/62px), icone 19px');}

/* v12.8: selo +N sem corte — grupo icone+selo centralizado, selo embaixo
   do icone no celular (Pablo: +N cortado na borda direita da celula) */
{const home=readFileSync(join(ROOT,'js/home.js'),'utf8'),
      css=readFileSync(join(ROOT,'css/app.css'),'utf8'),
      brand=readFileSync(join(ROOT,'css/brand.css'),'utf8'),
      core=readFileSync(join(ROOT,'js/core.js'),'utf8');
 eq([!home.includes('ico-group'),
     css.includes('.dots{display:flex;gap:3px;flex-wrap:nowrap;align-items:center;justify-content:center'),
     !css.includes('.ico-group'),
     css.includes('.more-alert{color:#fff;background:var(--danger)'),
     home.includes("if(total>1)return"),
     brand.includes('.day .ico .img-ico{width:19px;height:19px'),
     core.includes("APP_VERSION='16.2'")],
    Array(7).fill(true),
    'v12.8/v12.9: sem grupo icone+selo; +N sozinho centralizado');}

/* v12.9: calendario menor; 2+ itens = icone some, "+N" total em destaque
   centralizado (vermelho com conflito); 1 item = icone; legenda +N */
{const home=readFileSync(join(ROOT,'js/home.js'),'utf8'),
      css=readFileSync(join(ROOT,'css/app.css'),'utf8'),
      idx=readFileSync(join(ROOT,'index.html'),'utf8'),
      core=readFileSync(join(ROOT,'js/core.js'),'utf8');
 eq([home.includes('class="more${hasAlert?\' more-alert\':\'\'}"'),
     home.includes('>+${total}</span>'),
     home.includes("if(hasAlert)return"),
     css.includes('.day{height:56px;padding:4px}'),
     css.includes('.day{height:62px;overflow:hidden'),
     css.includes('.more{font-size:14px'),
     idx.includes('<span class="more" aria-hidden="true">+2</span>vários eventos'),
     core.includes("APP_VERSION='16.2'")],
    Array(8).fill(true),
    'v12.9: calendario menor, +N total em destaque (vermelho se conflito), legenda');}

/* v13: card Hoje — "+ Neste dia" primeiro e primario (estilo Abrir leitura),
   textos de eventos (nao so plantoes) */
{const home=readFileSync(join(ROOT,'js/home.js'),'utf8'),
      idx=readFileSync(join(ROOT,'index.html'),'utf8'),
      core=readFileSync(join(ROOT,'js/core.js'),'utf8');
 eq([idx.indexOf('id="addOnDay"')<idx.indexOf('id="planMark"'),
     idx.includes('class="btn small primary" id="addOnDay"'),
     idx.includes('neste-dia.webp" alt="" aria-hidden="true">+ Neste dia</button>'),
     home.includes('Nenhum evento neste dia. Toque em'),
     home.includes("arr.length+' evento(s)'"),
     core.includes("APP_VERSION='16.2'")],
    Array(6).fill(true),
    'v13: Hoje com + Neste dia primeiro/primario e textos de eventos');}

/* v13.1: icone PNG novo no botao + Neste dia (calendario + verde + estrela) */
{const idx=readFileSync(join(ROOT,'index.html'),'utf8'),
      sw=readFileSync(join(ROOT,'sw.js'),'utf8'),
      core=readFileSync(join(ROOT,'js/core.js'),'utf8');
 eq([idx.includes('<img class="img-ico" src="img/icones/neste-dia.webp" alt="" aria-hidden="true">+ Neste dia</button>'),
     sw.includes("'img/icones/neste-dia.webp'"),
     core.includes("APP_VERSION='16.2'")],
    Array(3).fill(true),
    'v13.1: icone neste-dia no botao, precache, versao 13.2');}

/* v13.2: Treino e Medico (ideia do Pablo) — tipos avulsos fora das contas,
   conflito bloqueante no formulario e proximo horario livre */
eq(run(`[isAvulso({type:'treino'}),isAvulso({type:'medico'}),isAvulso({type:'normal'}),countsRas({type:'treino'})]`),
   [true,true,false,false],'treino/medico avulsos (fora de horas/RAS/meta), plantao nao');
eq(run(`[cleanModalidade('Boxe'),cleanModalidade('x'),cleanMedKind('exame'),cleanMedKind('x'),cleanRemind(120),cleanRemind(999)]`),
   ['Boxe','Outro','exame','consulta',120,1440],'campos treino/medico sanitizados sem rejeitar');
eq(run(`overlapConflicts([
  {id:'p',type:'normal',status:'Previsto',date:'2026-12-21',start:'07:00',end:'19:00'},
  {id:'c',type:'normal',status:'Cancelado',date:'2026-12-21',start:'18:00',end:'20:00'}],
  {type:'treino',status:'Previsto',date:'2026-12-21',start:'18:00',end:'19:00'},null).map(s=>s.id)`),
   ['p'],'treino batendo com plantao = conflito (cancelado nao bloqueia)');
eq(run(`nextFreeSlot([
  {id:'p',type:'normal',status:'Previsto',date:'2026-12-21',start:'07:00',end:'19:00'}],
  {type:'treino',status:'Previsto',date:'2026-12-21',start:'18:00',end:'19:00'},null)`),
   {date:'2026-12-21',start:'19:00',end:'20:00'},'proximo livre apos o plantao, mesma duracao');
eq(run(`repeatDates('2026-12-21',[1,3,5],2)`),
   ['2026-12-23','2026-12-25','2026-12-28','2026-12-30','2027-01-01'],
   'repetir seg/qua/sex por 2 semanas gera as seguintes');
{const forms=readFileSync(join(ROOT,'js/forms.js'),'utf8'),
      core=readFileSync(join(ROOT,'js/core.js'),'utf8'),
      idx=readFileSync(join(ROOT,'index.html'),'utf8');
 eq([forms.includes('id="fTreinoBox"'),forms.includes('id="fMedicoBox"'),
     forms.includes('id="fRepeatBox"'),forms.includes('data-free='),
     forms.includes('NÃO salva'),idx.includes('id="lgTreino"'),idx.includes('id="lgMedico"'),
     idx.includes('<option value="treino">Treino</option>'),
     core.includes("APP_VERSION='16.2'")],
    Array(9).fill(true),
    'v13.2: telas treino/medico, repetir, bloqueio+sugestao, legenda e filtro');}


/* v13.3: Novo/Editar evento vira pagina propria (era popup), Voltar p/ tela
   anterior, cards por secao, Salvar/Cancelar fixos, sair sujo confirma */
{const forms=readFileSync(join(ROOT,'js/forms.js'),'utf8'),
      render=readFileSync(join(ROOT,'js/render.js'),'utf8'),
      idx=readFileSync(join(ROOT,'index.html'),'utf8'),
      css=readFileSync(join(ROOT,'css/app.css'),'utf8'),
      core=readFileSync(join(ROOT,'js/core.js'),'utf8');
 eq([idx.includes('id="page-event"'),idx.includes('id="eventFormRoot"'),
     forms.includes("navigate('event')"),forms.includes('id="eventBack"'),
     !forms.includes('openModal'),forms.includes('eventFrom'),
     forms.includes('eventFormDirty'),forms.includes('Sair sem salvar?'),
     forms.includes('Tipo e categoria'),forms.includes('Quando</h3>'),
     forms.includes('Local e descrição'),forms.includes('ev-actions'),
     render.includes("page==='event'"),render.includes('eventFormDirty()'),
     css.includes('#page-event .ev-actions{position:sticky'),
     core.includes("APP_VERSION='16.2'")],
    Array(16).fill(true),
    'v13.3: Novo evento pagina propria c/ Voltar, cards e confirmacao ao sair');}

/* v13.4: pacote de icones Novo evento (folha 4x3 do Pablo, fundo cinza
   removido c/ alpha): tipos, troca, secoes Quando/Local/Equipe, Salvar */
{const forms=readFileSync(join(ROOT,'js/forms.js'),'utf8'),
      icons=readFileSync(join(ROOT,'js/icons.js'),'utf8'),
      idx=readFileSync(join(ROOT,'index.html'),'utf8'),
      sw=readFileSync(join(ROOT,'sw.js'),'utf8'),
      core=readFileSync(join(ROOT,'js/core.js'),'utf8');
 const novos=['curso','outros','troca','calendario','horario','salvar'];
 eq([icons.includes('for(const k in TYPES)TYPES[k].svg=IMGIC(k)'),
     forms.includes("IMGIC('troca')}Plantão de troca"),
     forms.includes("IMGIC('calendario')}Quando"),
     forms.includes("IMGIC('horario')}Duração rápida"),
     forms.includes("IMGIC('local')}Local e descrição"),
     forms.includes("IMGIC('equipe')}Guarnição"),
     forms.includes("IMGIC('salvar')"),
     idx.includes('img/icones/curso.webp'),idx.includes('img/icones/outros.webp'),
     novos.every(n=>sw.includes(`img/icones/${n}.webp`)),
     core.includes("APP_VERSION='16.2'")],
    Array(11).fill(true),
    'v13.4: icones Novo evento nos tipos/troca/secoes/Salvar + precache');}

/* v13.5: Novo evento Início 07:00 -> duração rápida +6/+8/+12/+24h somada
   ao início -> Término editável; Grupamento vira Guarnição */
{const forms=readFileSync(join(ROOT,'js/forms.js'),'utf8'),
      css=readFileSync(join(ROOT,'css/app.css'),'utf8'),
      core=readFileSync(join(ROOT,'js/core.js'),'utf8');
 const iStart=forms.indexOf('id="fStart"'),iDur=forms.indexOf('id="fDurSeg"'),iEnd=forms.indexOf('id="fEnd"');
 eq([iStart>0&&iStart<iDur&&iDur<iEnd,
     forms.includes("start:'07:00'"),forms.includes('[360,480,720,1440]'),
     forms.includes("t==='ras'?[360]"),forms.includes("t==='normal'?[720,1440]"),
     forms.includes("'+'+(m/60)+'h'"),forms.includes('applyDur'),
     forms.includes("$('fStart').addEventListener('input'"),
     forms.includes("$('fEnd').addEventListener('input'"),
     forms.includes('quickDur=null;paintDur()'),
     !forms.includes('fPresetBox'),forms.includes('Guarnição'),
     !forms.includes('Grupamento'),css.includes('#fDurSeg .chip.active'),
     css.includes('#fDurSeg .chip.suggested'),
     core.includes("APP_VERSION='16.2'")],
    Array(16).fill(true),
    'v13.5: inicio 07:00, duracao rapida +6/+8/+12/+24h, termino editavel, Guarnicao');}

/* v13.6: sub-tela RAS organizada + pacote de icones RAS */
{const forms=readFileSync(join(ROOT,'js/forms.js'),'utf8'),
      idx=readFileSync(join(ROOT,'index.html'),'utf8'),
      sw=readFileSync(join(ROOT,'sw.js'),'utf8'),
      meta=readFileSync(join(ROOT,'js/meta.js'),'utf8'),
      core=readFileSync(join(ROOT,'js/core.js'),'utf8');
 const novos=['transito','valor','meta'];
 eq([forms.includes("IMGIC('compulsorio')"),forms.includes("IMGIC('transito')"),
     forms.includes('não muda o valor'),forms.includes('taxa por hora maior'),
     forms.includes('id="fRasValue"'),forms.includes('rasValue(temp,curPay())'),
     forms.includes("hide?'R$ •••••'"),forms.includes("$('fTransito').addEventListener('change',preview)"),
     idx.includes('img/icones/meta.webp'),idx.includes('img/icones/valor.webp'),
     meta.includes("IMGIC('meta')"),novos.every(n=>sw.includes(`img/icones/${n}.webp`)),
     core.includes("APP_VERSION='16.2'")],
    Array(13).fill(true),
    'v13.6: RAS compulsorio/transito com icone e efeito, valor estimado, precache');}

/* v13.7: ordem das categorias + pacote de icones RAS a Receber + respiro Valores */
{const idx=readFileSync(join(ROOT,'index.html'),'utf8'),
      sw=readFileSync(join(ROOT,'sw.js'),'utf8'),
      rasr=readFileSync(join(ROOT,'js/rasr.js'),'utf8'),
      css=readFileSync(join(ROOT,'css/app.css'),'utf8'),
      core=readFileSync(join(ROOT,'js/core.js'),'utf8');
 const novos=['total','previsto','horas','comparativo','pagamento','cofrinho'];
 eq([core.indexOf("treino:{")<core.indexOf("outros:{"),
     rasr.includes("IMGIC('total')"),rasr.includes("IMGIC('realizado')"),
     rasr.includes("IMGIC('previsto')"),rasr.includes("IMGIC('horas')"),
     rasr.includes("IMGIC('valor')"),rasr.includes("IMGIC('pagamento')"),
     rasr.includes("IMGIC('cofrinho')"),idx.includes('img/icones/comparativo.webp'),
     novos.every(n=>sw.includes(`img/icones/${n}.webp`)&&existsSync(join(ROOT,'img/icones/'+n+'.webp'))),
     css.includes('#cardRasRates .rr-rates-actions{display:flex;gap:8px;margin-top:14px}'),
     core.includes("APP_VERSION='16.2'")],
    Array(12).fill(true),
    'v13.7: ordem Normal/RAS/Curso/Treino/Medico/Outros, icones RAS a Receber, respiro Valores');}

/* v13.8: pacote de icones do menu flutuante */
{const idx=readFileSync(join(ROOT,'index.html'),'utf8'),
      sw=readFileSync(join(ROOT,'sw.js'),'utf8'),
      css=readFileSync(join(ROOT,'css/app.css'),'utf8'),
      core=readFileSync(join(ROOT,'js/core.js'),'utf8');
 const menu={home:'inicio',register:'plantoes',rasr:'total',pay:'vencimentos',book:'livro',tro:'pre-tro',fines:'transito',stats:'comparativo',backup:'backup',settings:'configuracoes'};
 const novos=['inicio','plantoes','vencimentos','livro','pre-tro','backup','configuracoes'];
 eq([Object.entries(menu).every(([pg,ic])=>idx.includes(`data-page="${pg}"`)&&idx.includes(`src="img/icones/${ic}.webp"`)),
     !/<button type="button" class="bubble"[^>]*><span class="ico"><svg/.test(idx),
     idx.includes('id="fineBd"')&&idx.includes('id="troBd"'),
     novos.every(n=>sw.includes(`img/icones/${n}.webp`)&&existsSync(join(ROOT,'img/icones/'+n+'.webp'))),
     css.includes('.bubble .ico .img-ico{width:32px;height:32px'),
     core.includes("APP_VERSION='16.2'")],
    Array(6).fill(true),
    'v13.8: menu com icones PNG, badges preservados, precache dos novos');}

/* v13.9: Vencimentos organizada — Base expansivel, icones, textos revisados */
{const idx=readFileSync(join(ROOT,'index.html'),'utf8'),
      sw=readFileSync(join(ROOT,'sw.js'),'utf8'),
      venc=readFileSync(join(ROOT,'js/vencimentos.js'),'utf8'),
      core=readFileSync(join(ROOT,'js/core.js'),'utf8');
 const novos=['base','risco','previdencia','noturno','vale','liquido','desconto','lancamento','corte-ras','meus-valores'];
 eq([idx.includes('<section class="card pay-base" id="payBase"'),
     idx.includes('id="sumPayBase"')&&idx.includes('id="payBaseChip"')&&idx.includes('id="payBaseBody"'),
     venc.includes("PAYBASE_OPEN_KEY='gcm_paybase_open_v1'")&&venc.includes('setPayBaseOpen'),
     novos.every(n=>venc.includes(`'${n}'`)||idx.includes(`img/icones/${n}.webp`)),
     novos.every(n=>sw.includes(`img/icones/${n}.webp`)&&existsSync(join(ROOT,'img/icones/'+n+'.webp'))),
     venc.includes('calculados <b>integralmente</b>')&&!venc.includes('previsto(s)')&&!venc.includes('plantão(ões)'),
     idx.includes('carga horária semanal configurada'),
     core.includes("APP_VERSION='16.2'")],
    Array(8).fill(true),
    'v13.9: Base de calculo expansivel c/ memoria, icones Vencimentos, textos sem (s)/(oes)');}

/* v14: Base de Calculo card de verdade + icones Vencimentos versionados */
{const idx=readFileSync(join(ROOT,'index.html'),'utf8'),
      sw=readFileSync(join(ROOT,'sw.js'),'utf8'),
      venc=readFileSync(join(ROOT,'js/vencimentos.js'),'utf8'),
      css=readFileSync(join(ROOT,'css/pay.css'),'utf8'),
      core=readFileSync(join(ROOT,'js/core.js'),'utf8');
 const pay=['base','risco','previdencia','noturno','vale','liquido','desconto','lancamento','corte-ras','meus-valores'];
 eq([!idx.includes('<details class="card set-card pay-base"')&&!idx.includes('Saiba mais'),
     idx.includes('id="payBaseHead"')&&idx.includes('aria-expanded="false"')&&idx.includes('aria-controls="payBaseBody"')&&idx.includes('class="pb-chev"'),
     idx.includes('src="img/icones/meus-valores.webp?v=147"')&&idx.includes('src="img/icones/base.webp?v=147"'),
     venc.includes('const PAYIC=')&&venc.includes('.webp?v=147')&&!venc.includes('IMGIC('),
     venc.includes("setAttribute('aria-expanded'")&&venc.includes("$('payBaseBody').hidden=!open"),
     pay.every(n=>sw.includes(`img/icones/${n}.webp?v=147`)&&existsSync(join(ROOT,'img/icones/'+n+'.webp'))),
     css.includes('.pay-base-head{')&&css.includes('.pay-base-body[hidden]{display:none}'),
     core.includes("APP_VERSION='16.2'")],
    Array(8).fill(true),
    'v14: Base card expansivel c/ cabecalho-botao, icones versionados ?v=147');}

/* v14.1: olho de privacidade em Vencimentos/Estatisticas (auditoria pre-merge) */
{const venc=readFileSync(join(ROOT,'js/vencimentos.js'),'utf8'),
      ev=readFileSync(join(ROOT,'js/events.js'),'utf8'),
      core=readFileSync(join(ROOT,'js/core.js'),'utf8');
 const disp=venc.split('/* ---------- lançamentos manuais')[0];
 eq([venc.includes('const pv=c=>')&&venc.includes('const ph=m=>')&&venc.includes('const pp=v=>'),
     !/fmtBRL\(st\./.test(disp)&&disp.includes('pv(st.net)')&&disp.includes('pv(st.gross)'),
     venc.includes('hide?0:ch*b.r/mx')&&venc.includes('valores ocultos'),
     venc.includes("if(payHide())return '<span class=\"delta\">•••</span>'"),
     venc.includes('width:${payHide()?0:'),
     ev.includes("page==='pay')renderPay()")&&ev.includes("page==='stats')renderStats()"),
     core.includes("APP_VERSION='16.2'")],
    Array(7).fill(true),
    'v14.1: olho mascara Vencimentos/Estatisticas e re-renderiza a tela');}

/* v14.2: validadores centrais de data/horario (auditoria externa DATA-01/
   DATA-02/HORA-01) — regex sozinha aceitava 2026-02-31 e 25:90, e o Date
   normalizava p/ outro dia/hora */
eq(['2024-02-29','2026-12-31','2026-04-30','2026-01-01'].map(d=>run(`isValidISODate('${d}')`)),
   [true,true,true,true], 'v14.2: datas reais aceitas (bissexto 2024-02-29 incluído)');
eq(['2025-02-29','2026-02-31','2026-04-31','2026-00-10','2026-13-01','2026-01-00','2026-1-01','31/12/2026',''].map(d=>run(`isValidISODate('${d}')`)),
   Array(9).fill(false), 'v14.2: datas impossíveis rejeitadas (29/02 não bissexto, 31/02, mês 00/13, dia 00)');
eq(run(`[isValidISODate(null),isValidISODate(20261231),isValidISODate(undefined)]`),
   [false,false,false], 'v14.2: data não-string rejeitada');
eq(['00:00','09:05','23:59'].map(t=>run(`isValidTime('${t}')`)),
   [true,true,true], 'v14.2: horários reais aceitos (00:00 a 23:59)');
eq(['24:00','25:00','12:60','99:99','7:00',''].map(t=>run(`isValidTime('${t}')`)),
   Array(6).fill(false), 'v14.2: horários impossíveis rejeitados (24:00, 25:00, 12:60, 99:99)');
eq(run(`[isValidYM('2026-12'),isValidYM('2026-13'),isValidYM('2026-00'),isValidYM('2026-2')]`),
   [true,false,false,false], 'v14.2: mês ISO central (AAAA-MM real)');
eq(run(`isNaN(parseDate('2026-02-31').getTime())`), true,
   'v14.2: parseDate de data impossível NÃO normaliza p/ março (Invalid Date)');
eq(run(`isoDate(parseDate('2024-02-29'))`), '2024-02-29', 'v14.2: parseDate válida faz ida e volta exata');
eq(run(`periodRange('custom','2026-02-31','','2026-12-17')`), null,
   'v14.2: período personalizado com De impossível = sem filtro (não vira março)');
eq(run(`sanitizePay({start:'2026-02-31',profiles:[{from:'2026-13',base:1},{from:'2026-01',base:200000}]}).start`),
   '', 'v14.2: vencimentos — início impossível saneado p/ vazio, sem rejeitar');
eq(run(`sanitizePay({start:'2024-02-29',profiles:[{from:'2026-13',base:1},{from:'2026-01',base:200000}]}).profiles.map(p=>p.from)`),
   ['2026-01'], 'v14.2: vencimentos — vigência de mês impossível descartada, válida fica');
eq(run(`shiftInterval({date:'2026-12-15',start:'18:00',end:'06:00'}).minutes`), 720,
   'v14.2: cruzar a meia-noite continua válido (18h-06h = 12h)');

/* v15.3: card de evento expansivel */
{const comp=readFileSync(join(ROOT,'js/components.js'),'utf8'),ev=readFileSync(join(ROOT,'js/events.js'),'utf8'),css=readFileSync(join(ROOT,'css/app.css'),'utf8'),home=readFileSync(join(ROOT,'js/home.js'),'utf8');
 eq([comp.includes('data-shift-summary')&&comp.includes('aria-expanded')&&comp.includes('s-details'),
     comp.includes('gcm_shift_open_v1')&&!comp.includes('btn small primary" data-act="view"'),
     ev.includes("act==='shifttoggle'"),css.includes('.s-details[hidden]{display:none}')&&css.includes('.s-boxes .next-box-loc{grid-column:1/-1}'),
     home.includes('open:arr.length===1')],Array(5).fill(true),
    'v15.3: card evento expansivel, sem Abrir leitura primary/sombra, local largura total');}

/* v15.4: altura unica botoes card evento + respiro linha Excluir */
{const css=readFileSync(join(ROOT,'css/app.css'),'utf8'),core=readFileSync(join(ROOT,'js/core.js'),'utf8');
 eq([css.includes('.shift .s-actions-sec .btn,.shift .s-danger .btn{display:inline-flex;align-items:center;justify-content:center;min-height:44px'),
     css.includes('.s-danger{margin-top:10px;padding-top:10px}'),
     core.includes("APP_VERSION='16.2'")],Array(3).fill(true),
    'v15.4: botoes de acao do card com altura unica 44px e Excluir descolado da linha');}

/* v15.5: + Neste dia continua primary/azul, sem sombra */
{const css=readFileSync(join(ROOT,'css/app.css'),'utf8'),idx=readFileSync(join(ROOT,'index.html'),'utf8'),core=readFileSync(join(ROOT,'js/core.js'),'utf8');
 eq([idx.includes('class="btn small primary" id="addOnDay"'),
     css.includes('#addOnDay{font-weight:700}'),
     core.includes("APP_VERSION='16.2'")],Array(3).fill(true),
    'v15.5: + Neste dia azul em destaque e sem sombra');}

/* v15.6: nenhum botao primary com sombra, destaque so pela cor */
{const brand=readFileSync(join(ROOT,'css/brand.css'),'utf8'),core=readFileSync(join(ROOT,'js/core.js'),'utf8');
 eq([brand.includes('.btn.primary{background:var(--grad-brand);border-color:transparent;box-shadow:none}'),
     !/\.btn\.primary\{[^}]*box-shadow:(?!none)/.test(brand),
     core.includes("APP_VERSION='16.2'")],Array(3).fill(true),
    'v15.6: todos os botoes primary sem sombra, cor de destaque mantida');}

/* v15.7 desenho C: mini fechado em andamento so horas+min, pontinho vivo sem play, titulo sem vazar */
{const home=readFileSync(join(ROOT,'js/home.js'),'utf8'),css=readFileSync(join(ROOT,'css/app.css'),'utf8'),core=readFileSync(join(ROOT,'js/core.js'),'utf8');
 eq([home.includes('next-live-dot')&&!home.includes('next-live-ico'),
     home.includes("!c.running&&c.d?miniNum('d',c.d,'d'):''"),
     home.includes('c.d*24+c.h'),
     home.includes('▶ EM ANDAMENTO'),
     css.includes('.next-live-dot{flex:none;width:10px;height:10px')&&css.includes('@media(prefers-reduced-motion:reduce){.next-live-dot{animation:none}}'),
     css.includes('grid-template-columns:minmax(0,1fr)'),
     core.includes("APP_VERSION='16.2'")],Array(7).fill(true),
    'v15.7: Proximo minimizado em andamento sem dias, pontinho vivo, titulo contido');}

/* v15.8: Agendamentos Dia/Semana/Mes (padrao Semana), 10/pagina, icone tipo, menu amarelo */
eq(run(`periodRange('dia','','','2026-12-21')`), {from:'2026-12-21',to:'2026-12-21'}, 'v15.8 Dia: so hoje');
eq(run(`periodRange('semana','','','2026-12-21')`), {from:'2026-12-20',to:'2026-12-26'}, 'v15.8 Semana: domingo a sabado da semana atual');
eq(run(`periodRange('todos','','','2026-12-21')`), null, 'v15.8 Todos: sem filtro de periodo');
eq(run(`(()=>{const a=Array.from({length:25},(_,i)=>i+1),p1=paginateList(a,1),p3=paginateList(a,3),px=paginateList(a,99);return[p1.items.length,p1.pages,p3.items,px.page]})()`),
   [10,3,[21,22,23,24,25],3], 'v15.8 paginacao: 10 por pagina, ultima parcial, pagina presa no fim');
{const idx=readFileSync(join(ROOT,'index.html'),'utf8'),css=readFileSync(join(ROOT,'css/app.css'),'utf8'),
  list=readFileSync(join(ROOT,'js/list-stats.js'),'utf8'),comp=readFileSync(join(ROOT,'js/components.js'),'utf8'),
  core=readFileSync(join(ROOT,'js/core.js'),'utf8');
 eq([idx.includes('<h2>Agendamentos</h2>')&&idx.includes('Novo evento')&&idx.includes('<span>Agendamentos</span>')&&!idx.includes('Meus plantões'),
     idx.includes('data-scope="semana"')&&idx.includes('seg-btn on" data-scope="semana"'),
     css.includes('.bubble[data-page="register"]{background:#FFF6D8'),
     list.includes("let listScope='semana',listPage=1")&&list.includes('paginateList(arr,listPage)')&&list.includes('listDayHead')&&list.includes('{icon:true}'),
     comp.includes('s-type-ico')&&comp.includes("IMGIC('compulsorio'"),
     core.includes("APP_VERSION='16.2'")],Array(6).fill(true),
    'v15.8: Agendamentos no menu/tela, Semana padrao, extrato por dia, icone do tipo');}

/* v15.9 bloqueio simples */
{const idx=readFileSync(join(ROOT,'index.html'),'utf8'),lock=readFileSync(join(ROOT,'js/lock.js'),'utf8'),core=readFileSync(join(ROOT,'js/core.js'),'utf8');
 eq([idx.includes('id="lockOverlay"'),idx.includes('Bloqueio do app'),lock.includes("LOCK_KEY='gcm_lock_v1'"),lock.includes('SHA-256'),lock.includes('5*60*1000'),core.includes("APP_VERSION='16.2'")],Array(6).fill(true),'v15.9: bloqueio PIN/biometria, versao');}

/* v16 ordem configuracoes + avatares anime */
{const idx=readFileSync(join(ROOT,'index.html'),'utf8'),prof=readFileSync(join(ROOT,'js/profile.js'),'utf8'),core=readFileSync(join(ROOT,'js/core.js'),'utf8');
 eq([idx.indexOf('id="cardModules"')<idx.indexOf('id="cardNotify"'),idx.indexOf('id="cardNotify"')<idx.indexOf('id="cardLock"'),prof.includes("'guerreiro-anime'"),prof.includes("'heroi-aranha'"),core.includes("APP_VERSION='16.2'")],Array(5).fill(true),'v16: ordem settings, 6 avatares tematicos');}


/* v16.1 icones configuracoes */
{const idx=readFileSync(join(ROOT,'index.html'),'utf8');
 eq(['funcoes','notificacoes','bloqueio','descanso','feriados','suporte'].every(n=>idx.includes('img/icones/'+n+'.webp')),true,'v16.1: icones sticker nas Configuracoes');}


/* v16.2 banner personalizavel */
{const idx=readFileSync(join(ROOT,'index.html'),'utf8'),prof=readFileSync(join(ROOT,'js/profile.js'),'utf8');
 eq([idx.includes('id="cardBanner"'),idx.includes('id="cardAvatar"'),prof.includes('bannerGridHtml'),prof.includes("'campos-amanhecer'")],Array(4).fill(true),'v16.2: Perfil separado e galeria de banners');}

console.log(`\n${pass} passaram, ${fail} falharam.`);
process.exit(fail ? 1 : 0);

