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

console.log(`\n${pass} passaram, ${fail} falharam.`);
process.exit(fail ? 1 : 0);
