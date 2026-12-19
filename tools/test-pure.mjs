#!/usr/bin/env node
/* Primeira leva de testes puros do Plantões GCM (v7.3).
   Uso: node tools/test-pure.mjs
   Carrega os módulos REAIS (core, pay, components, meta) em node:vm, sem DOM:
   só funções puras de dinheiro, datas/descanso, temas/módulos e meta de RAS.
   Backup tem suíte própria: tools/test-backup.mjs. */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const ctx = vm.createContext({ console, Intl, Date, Math, JSON, Set, Map, Number, String, Array, Object });
ctx.globalThis = ctx;
/* curPay/nowYM são de telas; aqui ligamos nos dados de teste */
ctx.curPay = () => ctx.__pay;
ctx.nowYM = () => '2026-12';
for (const f of ['js/core.js', 'js/pay.js', 'js/components.js', 'js/meta.js']) {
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
   { def: { mode: 'money', qty: 60, cents: 0 }, months: { '2026-12': { mode: 'qty', qty: 4, cents: 0 } } },
   'sanitizeGoal limita valores e descarta mês inválido');
run(`state.settings.rasGoal={def:{mode:'qty',qty:2,cents:0},months:{}};
     state.settings.includeSpecial=false;
     state.shifts=[{id:'r1',type:'ras',status:'Realizado',date:'2026-12-05',start:'07:00',end:'15:00'},
                   {id:'r2',type:'ras',status:'Previsto',date:'2026-12-20',start:'07:00',end:'15:00'}]`);
const gd = run(`goalData('2026-12')`);
eq([gd.have, gd.missing, gd.met], [2, 0, true], 'meta de 2 RAS cumprida com 1 feito + 1 previsto');

/* v8.5: 'especial' antigo migra p/ RAS + compulsorio e conta na meta igual */
run(`state.settings.includeSpecial=false;
     state.shifts.push(migrateShiftType({id:'e1',type:'especial',status:'Realizado',date:'2026-12-06',start:'07:00',end:'15:00',location:'Praça',transito:true}),
                       {id:'n1',type:'normal',status:'Realizado',date:'2026-12-07',start:'07:00',end:'15:00'})`);
eq(run(`Object.keys(TYPES)`), ['normal','ras','curso','outros'], 'tipos de cadastro sem especial: normal/RAS/curso/outros');
eq(run(`state.shifts.find(s=>s.id==='e1')`),
   {id:'e1',type:'ras',status:'Realizado',date:'2026-12-06',start:'07:00',end:'15:00',location:'Praça',transito:true,compulsorio:true},
   'migração especial -> ras + compulsorio preserva campos e trânsito');
eq(run(`[migrateShiftType({type:'ras'}).compulsorio,migrateShiftType({type:'ras',compulsorio:true}).compulsorio,migrateShiftType({type:'normal',compulsorio:true}).compulsorio,isCompulsorio({type:'ras',compulsorio:true}),isCompulsorio({type:'normal',compulsorio:true})]`),
   [false,true,false,true,false], 'compulsorio: padrão falso no RAS, só vale no RAS');
eq(run(`[countsRas({type:'ras',compulsorio:true}),countsRas({type:'especial'}),countsRas({type:'normal'})]`), [true,false,false], 'countsRas: só RAS (compulsório é marcador, especial não é mais tipo)');
eq(run(`goalData('2026-12').have`), 3, 'meta conta o RAS compulsório migrado (includeSpecial ignorado)');
eq(run(`goalCard('2026-12').includes('Ajustar')`), false, 'widget da meta sem botão Ajustar');
run(`state.settings.rasGoal={def:{mode:'qty',qty:0,cents:0},months:{}}`);
eq(run(`goalCard('2026-12')`), '', 'sem meta: widget some (inicial limpa)');
eq(run(`goalInvite('2026-12').includes('Defina sua meta')`), true, 'sem meta: convite no RAS a Receber');
eq(run(`goalSummary('2026-12')`), 'Sem meta neste mês — toque para definir', 'resumo do card sem meta');

/* v8.4: "Não quero meta" (rasGoal.off) — desativa sem apagar, desmarcar restaura */
eq(run(`sanitizeGoal({def:{mode:'qty',qty:8,cents:0},months:{}})`),
   { def: { mode: 'qty', qty: 8, cents: 0 }, months: {} },
   'backup antigo sem off: sanitize não inventa o campo (meta ativa)');
eq(run(`sanitizeGoal({def:{mode:'qty',qty:8,cents:0},months:{'2026-12':{mode:'qty',qty:5,cents:0}},off:true})`),
   { def: { mode: 'qty', qty: 8, cents: 0 }, months: { '2026-12': { mode: 'qty', qty: 5, cents: 0 } }, off: true },
   'sanitizeGoal preserva off:true e os valores guardados');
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
eq(run(`[goalOff(),goalFor('2026-12').qty,goalData('2026-12').goal]`), [false, 4, 4],
   'desmarcar restaura a meta guardada (inclusive a só-deste-mês)');
eq(run(`goalPanelHtml('2026-12').includes('Salvar meta') && goalPanelHtml('2026-12').includes('Não quero meta')`), true,
   'ativa: painel com formulário + opção "Não quero meta"');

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

console.log(`\n${pass} passaram, ${fail} falharam.`);
process.exit(fail ? 1 : 0);
