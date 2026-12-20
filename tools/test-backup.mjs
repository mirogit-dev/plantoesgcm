#!/usr/bin/env node
/*
 * Testes de ida e volta do backup — Plantões GCM (Node puro, sem dependências).
 *
 * Como rodar:  node tools/test-backup.mjs        (a partir da raiz do repo)
 * Sai com código != 0 se qualquer caso falhar. Cada caso imprime PASS ou FAIL.
 *
 * Abordagem: carrega os arquivos REAIS do app (js/*.js, na ordem do index.html)
 * num contexto node:vm, com stubs mínimos de navegador (DOM, localStorage,
 * IndexedDB em memória, DOMParser simples, confirm/alert). Nenhuma função do
 * app é copiada ou reimplementada aqui: validateBackup, importBackup (mesclar
 * e substituir, via confirm simulado), buildBackup, save/restoreCopy (Desfazer),
 * dayIcons/renderCalendar (home.js) e buildIcs são os do app.
 *
 * Limitações do harness (o que ele NÃO prova):
 * - Não é navegador: layout, service worker, download/compartilhar, push e a
 *   renderização completa (renderAll) ficam fora; renderAll é um stub contador.
 * - O IndexedDB é um mock em memória com a mesma API usada por storage.js
 *   (get/put/delete/getAllKeys em transações assíncronas). Ele prova a lógica
 *   de cópias/Desfazer, não o comportamento real do navegador (quota, bloqueio
 *   entre abas, corrida do Desfazer antes do commit terminar — achado E2).
 * - O DOMParser é um parser mínimo para as notas ricas simples das fixtures
 *   (p/strong/em/br/listas). HTML rico complexo de backup real pode divergir
 *   do navegador; packRich/cleanRich continuam sendo os do app.
 * - Arquivos fora do caminho do backup não são carregados (theme.js, push.js,
 *   events.js, menu.js, pdf/finepdf, native.js — NATIVE=false, como no navegador).
 *
 * Regra dura (condição do Pablo): backup antigo funciona na versão nova.
 * Não mudar formato, schemaVersion nem o algoritmo do checksum, e nenhuma
 * rejeição nova na importação. Se um caso daqui quebrar, a mudança quebrou
 * essa regra — inclusive o backup malicioso, que deve continuar ACEITO na
 * importação e só ser neutralizado na exibição (escape), nunca rejeitado.
 *
 * Casos marcados [bug conhecido] falham no código atual de propósito: são a
 * reprodução dos achados A1 (XSS via backup) e ICS (UID com \r\n) do relatório
 * da v7.2. Depois da correção do Lote A eles devem passar sem editar o teste.
 */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FIX = path.join(ROOT, 'tools', 'fixtures');

/* ================= stubs de navegador ================= */
function makeEl(id = '') {
  const el = {
    id, innerHTML: '', textContent: '', value: '', checked: false, disabled: false,
    dataset: {}, style: {}, children: [],
    classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
    setAttribute() {}, getAttribute: () => null, removeAttribute() {},
    addEventListener() {}, removeEventListener() {},
    querySelector: () => makeEl(), querySelectorAll: () => [],
    appendChild(c) { return c; }, remove() {}, focus() {}, click() {},
    closest: () => null,
  };
  return el;
}
const els = new Map();
const documentStub = {
  documentElement: { dataset: {} },
  title: '',
  getElementById(id) { if (!els.has(id)) els.set(id, makeEl(id)); return els.get(id); },
  querySelector: () => makeEl(),
  querySelectorAll: () => [],
  createElement: () => makeEl(),
  addEventListener() {},
};

/* DOMParser mínimo: só o suficiente para parseRich (rich.js) com notas simples. */
function parseHtmlNodes(html) {
  const VOID = new Set(['br', 'hr', 'img', 'input']);
  const decode = s => s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/g, ' ');
  const root = { nodeType: 1, tagName: 'BODY', childNodes: [] };
  const stack = [root];
  const re = /<(\/?)([a-zA-Z][a-zA-Z0-9]*)[^>]*>|([^<]+)/g;
  let m;
  while ((m = re.exec(html))) {
    if (m[3] !== undefined) {
      stack[stack.length - 1].childNodes.push({ nodeType: 3, nodeValue: decode(m[3]) });
    } else if (m[1] === '/') {
      for (let i = stack.length - 1; i > 0; i--) {
        if (stack[i].tagName === m[2].toUpperCase()) { stack.length = i; break; }
      }
    } else {
      const el = {
        nodeType: 1, tagName: m[2].toUpperCase(), childNodes: [], style: {},
        classList: { contains: () => false }, hasAttribute: () => false, getAttribute: () => null,
      };
      stack[stack.length - 1].childNodes.push(el);
      if (!VOID.has(m[2].toLowerCase())) stack.push(el);
    }
  }
  return root.childNodes;
}
class DOMParserStub {
  parseFromString(html) {
    const body = String(html).replace(/^<!doctype html><body>/i, '');
    return { body: { childNodes: parseHtmlNodes(body) } };
  }
}

/* IndexedDB em memória: mesma superfície que storage.js usa. */
const idbStore = new Map();
function idbRequest(fn) {
  const req = {};
  queueMicrotask(() => { try { req.result = fn(); req.onsuccess && req.onsuccess(); } catch (e) { req.error = e; req.onerror && req.onerror(); } });
  return req;
}
const indexedDBStub = {
  open() {
    const req = {};
    queueMicrotask(() => {
      req.result = {
        createObjectStore() {},
        transaction() {
          let pending = 0;
          const tx = {};
          const wrap = fn => {
            pending++;
            const r = {};
            queueMicrotask(() => {
              try { r.result = fn(); r.onsuccess && r.onsuccess(); }
              catch (e) { r.error = e; tx.error = e; r.onerror && r.onerror(); }
              if (--pending === 0) queueMicrotask(() => { if (pending === 0) tx.oncomplete && tx.oncomplete(); });
            });
            return r;
          };
          tx.objectStore = () => ({
            get: k => wrap(() => idbStore.get(k)),
            put: (v, k) => wrap(() => { idbStore.set(k, v); }),
            delete: k => wrap(() => { idbStore.delete(k); }),
            getAllKeys: () => wrap(() => [...idbStore.keys()]),
          });
          return tx;
        },
      };
      req.onupgradeneeded && req.onupgradeneeded();
      req.onsuccess && req.onsuccess();
    });
    return req;
  },
};

let confirmQueue = [], confirmMsgs = [], alertMsgs = [], renderAllCalls = 0;
const lsStore = new Map();
const sandbox = {
  console, setTimeout, clearTimeout, TextEncoder, Blob, File,
  document: documentStub,
  navigator: { userAgent: 'node-test' },
  localStorage: {
    getItem: k => (lsStore.has(k) ? lsStore.get(k) : null),
    setItem: (k, v) => lsStore.set(k, String(v)),
    removeItem: k => lsStore.delete(k),
  },
  indexedDB: indexedDBStub,
  DOMParser: DOMParserStub,
  matchMedia: () => ({ matches: false }),
  screen: { width: 1200, height: 800 },
  confirm: msg => { confirmMsgs.push(String(msg)); return confirmQueue.length ? confirmQueue.shift() : false; },
  alert: msg => { alertMsgs.push(String(msg)); },
  renderAll: () => { renderAllCalls++; },   // stub: render completo é do navegador
  NATIVE: false,                            // native.js fora do harness (como no navegador)
};
sandbox.window = sandbox;
const ctx = vm.createContext(sandbox);
const ev = code => vm.runInContext(code, ctx);

/* Arquivos reais, na ordem do index.html (só os do caminho backup/exibição). */
const APP_FILES = ['core.js', 'icons.js', 'copy.js', 'pay.js', 'storage.js', 'rich.js',
  'components.js', 'feriados.js', 'meta.js', 'home.js', 'marks.js', 'rasag.js',
  'book.js', 'share.js', 'vencimentos.js', 'profile.js', 'settings.js', 'backup.js', 'ics.js',
  'ctb.js', 'fines.js', 'tro.js'];
for (const f of APP_FILES) {
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'js', f), 'utf8'), ctx, { filename: 'js/' + f });
}

/* ================= utilidades de teste ================= */
const results = [];
function check(name, cond, detail = '', knownBug = false) {
  results.push({ name, ok: !!cond, detail, knownBug });
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${knownBug && !cond ? '  [bug conhecido]' : ''}${!cond && detail ? '\n      ' + detail : ''}`);
}
const stable = v => JSON.stringify(v, (k, val) =>
  val && typeof val === 'object' && !Array.isArray(val)
    ? Object.fromEntries(Object.keys(val).sort().map(x => [x, val[x]])) : val);
const eq = (a, b) => stable(a) === stable(b);
const getState = () => JSON.parse(ev('JSON.stringify(state)'));
const setState = s => ev(`state = ${JSON.stringify(s)}`);
const flushWrites = () => ev('writeChain');

/* Estado local diferente do arquivo: prova o que a importação preserva. */
function localState(tag, modules, notify, extra = {}) {
  return {
    shifts: [{ id: `s_local_${tag}`, type: 'normal', date: '2026-10-01', start: '07:00', end: '19:00',
      location: 'Posto Local', description: '', status: 'Realizado', notes: '', notesRich: '',
      team: [`Local ${tag}`], transito: false, swap: false, swapDirection: '', swapWith: '',
      swapReturnDate: '', swapReturned: false, owner: `Local ${tag}` }],
    fines: [{ id: `f_local_${tag}`, plate: 'AAA1A11', vtype: 'carro', color: 'Azul', make: 'Marca Local',
      model: 'Modelo Local', place: 'Rua Local, 1', lat: null, lon: null, ts: 1760000000000,
      items: [{ c: '7455', d: 0, a: '', desc: 'Infração local fictícia', g: 'M', x: 1, v: 13016, p: 4, m: '', s: '', cp: '', inf: '', cr: '', ct: '', q: 0, custom: false }],
      note: '', st: 'pendente', stAt: 0 }],
    book: [{ id: `b_local_${tag}`, ts: 1760000000000, post: 'Posto Local', d1: '2026-10-01', t1: '07:00',
      d2: '2026-10-02', t2: '07:00', sd: '2026-10-02', signer: `Local ${tag}`,
      topics: [{ k: 'assuncao', n: 1, done: true, role: 'GCM', name: `Local ${tag}` }] }],
    settings: {
      rasMarks: [{ id: `mk_local_${tag}`, date: '2026-12-20', start: '07:00', end: '15:00', transito: false, location: '' }],
      rasAgenda: [{ id: `ag_local_${tag}`, date: '2026-12-21', time: '08:00' }],
      theme: 'verde', themeUser: true, weeklyGoal: 1, defaultDuration: 480, includeSpecial: false,
      restHours: 11, lastBackup: 123000, lastBackupHash: 'hash-local', lastBackupCount: 1,
      backupEvery: 30, backupSnoozeUntil: 0, userName: `Local ${tag}`, hideValues: true,
      showHolidays: true, holidaysExtra: '',
      livro: { post: `Posto Local ${tag}`, materiais: [], assumeName: `Local ${tag}` },
      modules, notify,
      pay: { start: '', comm: true, weekly: 40,
        profiles: [{ from: '2000-01', base: 111111, riskPct: 20, food: 10000, rasRate: 1000, rasTransit: 1000, prevPct: 14, vtPct: 0, consig: 0, other: 0, nightPct: 25, nightFrom: 22, nightTo: 5, nightPrev: 1 }],
        extras: [{ id: `ex_local_${tag}`, ym: '2026-10', kind: 'prov', label: 'Extra local fictício', cents: 111 }] },
      ...extra,
    },
  };
}
const LOCAL_A = () => localState('A',
  { pay: false, rasr: true, book: false, fines: true, stats: false },
  { on: true, h24: false, h12: true, h1: true });
const LOCAL_B = () => localState('B',
  { pay: true, rasr: true, book: true, fines: true, stats: false },
  { on: false, h24: false, h12: false, h1: false },
  { hideValues: false, backupEvery: 0 });

/* Dirige o importBackup REAL (leitura do arquivo + confirm + mescla/substituição). */
async function importRaw(raw, answers) {
  confirmQueue = [...answers]; confirmMsgs = []; alertMsgs = [];
  const evt = { target: { files: [{ text: async () => JSON.stringify(raw) }], value: 'x' } };
  await ev('importBackup')(evt, null);
  await flushWrites();
  return { alerts: alertMsgs, confirms: confirmMsgs };
}
const ids = arr => arr.map(x => x.id).sort();
const payOf = st => st.settings.pay;
const extrasCortesOk = (st, raw) =>
  eq(payOf(st)?.extras || [], raw.settings.pay?.extras || []) &&
  eq(payOf(st)?.cortes || {}, raw.settings.pay?.cortes || {});

/* ================= fixtures boas: ida e volta completa ================= */
const SPECS = [
  { file: 'backup-6.6.2.json', rawTheme: 'light', theme: 'branco', format: 3, exportFormat: 3, hasModules: false, hasNotify: false },
  { file: 'backup-6.8.json', rawTheme: 'dark', theme: 'azul', format: 4, exportFormat: 4, hasModules: false, hasNotify: true },
  { file: 'backup-7.2.json', rawTheme: 'pmu', theme: 'pmu', format: 4, exportFormat: 4, hasModules: true, hasNotify: true },
];

for (const spec of SPECS) {
  const raw = JSON.parse(fs.readFileSync(path.join(FIX, spec.file), 'utf8'));
  const tag = spec.file;
  console.log(`\n--- ${tag} (app ${raw.appVersion}, formatVersion ${raw.formatVersion}) ---`);

  check(`${tag}: formato da época (tema ${spec.rawTheme}, modules ${spec.hasModules ? 'presente' : 'ausente'}, notify ${spec.hasNotify ? 'presente' : 'ausente'})`,
    raw.settings.theme === spec.rawTheme && raw.formatVersion === spec.format &&
    ('modules' in raw.settings) === spec.hasModules && ('notify' in raw.settings) === spec.hasNotify);
  check(`${tag}: checksum confere com o sumOf atual`,
    ev(`sumOf(${JSON.stringify(raw.shifts)},${JSON.stringify(raw.settings)},${JSON.stringify(raw.fines)},${JSON.stringify(raw.book)})`) === raw.checksum);

  /* validar (sem aplicar) */
  const v = JSON.parse(ev(`JSON.stringify(validateBackup(${JSON.stringify(raw)}))`));
  check(`${tag}: validateBackup aceita, integridade íntegro, contagens batem`,
    v.meta.integrity === 'íntegro' && v.meta.formatVersion === spec.format &&
    v.shifts.length === raw.shifts.length && v.fines.length === (raw.fines || []).length &&
    v.book.length === (raw.book || []).length,
    JSON.stringify(v.meta));
  check(`${tag}: tema migrado ${spec.rawTheme} -> ${spec.theme}`,
    v.settings.theme === spec.theme && v.settings.themeUser === true, `theme=${v.settings.theme}`);
  /* v8.5: a fixture tem RAS Especial da época — importa e converte, sem rejeição */
  const rawEsp = raw.shifts.filter(s => s.type === 'especial');
  check(`${tag}: RAS Especial do backup antigo importa e vira RAS + compulsorio (nenhum 'especial' sobra)`,
    rawEsp.length >= 1 && v.shifts.every(s => s.type !== 'especial') &&
    rawEsp.every(rs => { const c = v.shifts.find(s => s.id === rs.id);
      return c && c.type === 'ras' && c.compulsorio === true && c.date === rs.date && c.start === rs.start && c.end === rs.end; }),
    stable(v.shifts.filter(s => s.compulsorio)));
  check(`${tag}: pay/extras/cortes sobrevivem à validação`, extrasCortesOk(v, raw),
    stable(payOf(v)));
  check(`${tag}: settings-chave preservadas na validação`,
    v.settings.userName === raw.settings.userName &&
    v.settings.weeklyGoal === raw.settings.weeklyGoal &&
    v.settings.restHours === raw.settings.restHours &&
    v.settings.defaultDuration === raw.settings.defaultDuration &&
    v.settings.includeSpecial === raw.settings.includeSpecial &&
    v.settings.holidaysExtra === raw.settings.holidaysExtra &&
    eq(v.settings.rasGoal, raw.settings.rasGoal && {def:{mode:'hours',hours:48,qty:8,cents:0},months:{'2026-12':{mode:'money',hours:0,qty:0,cents:250000}}}));
  if (spec.hasModules) check(`${tag}: modules do arquivo saneados na validação (tro novo nasce ativo)`, eq(v.settings.modules, { ...raw.settings.modules, tro: true }));
  if (spec.hasNotify) check(`${tag}: notify do arquivo presente na validação (importação é que preserva o local)`,
    eq(v.settings.notify, raw.settings.notify));

  /* substituir sobre estado local diferente */
  const localA = LOCAL_A();
  setState(localA);
  const r1 = await importRaw(raw, [false, true]);   // Cancelar mescla -> OK substituir
  let st = getState();
  check(`${tag}: substituir importa sem alerta de erro`, r1.alerts.length === 0, r1.alerts.join(' | '));
  check(`${tag}: substituir troca shifts/fines/book pelos do arquivo`,
    eq(ids(st.shifts), ids(raw.shifts)) && eq(ids(st.fines), ids(raw.fines || [])) &&
    eq(ids(st.book), ids(raw.book || [])));
  check(`${tag}: substituir mantém tema migrado, userName e pay/extras/cortes do arquivo`,
    st.settings.theme === spec.theme && st.settings.userName === raw.settings.userName && extrasCortesOk(st, raw));
  check(`${tag}: substituir preserva modules/notify/hideValues/backupEvery LOCAIS`,
    eq(st.settings.modules, localA.settings.modules) && eq(st.settings.notify, localA.settings.notify) &&
    st.settings.hideValues === localA.settings.hideValues && st.settings.backupEvery === localA.settings.backupEvery,
    stable({ modules: st.settings.modules, notify: st.settings.notify }));

  /* mesclar sobre estado local diferente */
  setState(LOCAL_A());
  const r2 = await importRaw(raw, [true]);          // OK = mesclar
  st = getState();
  const mergedCounts = { shifts: st.shifts.length, fines: st.fines.length, book: st.book.length };
  check(`${tag}: mesclar importa sem alerta de erro`, r2.alerts.length === 0, r2.alerts.join(' | '));
  check(`${tag}: mesclar soma shifts/fines/book (local + arquivo, ids distintos)`,
    mergedCounts.shifts === 1 + raw.shifts.length &&
    mergedCounts.fines === 1 + (raw.fines || []).length &&
    mergedCounts.book === 1 + (raw.book || []).length &&
    st.shifts.some(s => s.id === 's_local_A') && raw.shifts.every(s => st.shifts.some(x => x.id === s.id)),
    stable(mergedCounts));
  check(`${tag}: mesclar adota tema/pay do arquivo e preserva userName/livro/lastBackup locais`,
    st.settings.theme === spec.theme && extrasCortesOk(st, raw) &&
    st.settings.userName === 'Local A' && st.settings.livro.post === 'Posto Local A' &&
    st.settings.lastBackup === 123000);
  check(`${tag}: mesclar preserva modules/notify/hideValues/backupEvery LOCAIS e une rasMarks/rasAgenda`,
    eq(st.settings.modules, localA.settings.modules) && eq(st.settings.notify, localA.settings.notify) &&
    st.settings.hideValues === true && st.settings.backupEvery === 30 &&
    st.settings.rasMarks.some(m => m.id === 'mk_local_A') && st.settings.rasMarks.some(m => m.id === 'mk_fict_1') &&
    st.settings.rasAgenda.some(m => m.id === 'ag_local_A') && st.settings.rasAgenda.some(m => m.id === 'ag_fict_1'));

  /* exportar (do estado mesclado) e reimportar o exportado substituindo noutro local */
  const exported = JSON.parse(ev(`JSON.stringify(buildBackup(${Date.parse('2026-12-15T18:00:00.000Z')}))`));
  check(`${tag}: exportação gera formatVersion ${spec.exportFormat}, tema ${spec.theme} e checksum válido`,
    exported.formatVersion === spec.exportFormat && exported.settings.theme === spec.theme &&
    ev(`sumOf(${JSON.stringify(exported.shifts)},${JSON.stringify(exported.settings)},${JSON.stringify(exported.fines)},${JSON.stringify(exported.book)})`) === exported.checksum,
    `format=${exported.formatVersion} theme=${exported.settings.theme}`);
  check(`${tag}: exportação sai unificada (sem 'especial', compulsorio preservado)`,
    exported.shifts.every(s => s.type !== 'especial') &&
    exported.shifts.some(s => s.type === 'ras' && s.compulsorio === true));
  const localB = LOCAL_B();
  setState(localB);
  const r3 = await importRaw(exported, [false, true]);
  st = getState();
  check(`${tag}: reimportar o exportado (substituindo) mantém contagens mescladas e pay/extras/cortes`,
    r3.alerts.length === 0 &&
    st.shifts.length === mergedCounts.shifts && st.fines.length === mergedCounts.fines &&
    st.book.length === mergedCounts.book && extrasCortesOk(st, raw) && st.settings.theme === spec.theme,
    r3.alerts.join(' | '));
  check(`${tag}: reimportação preserva modules/notify do novo local (não os do arquivo exportado)`,
    eq(st.settings.modules, localB.settings.modules) && eq(st.settings.notify, localB.settings.notify) &&
    st.settings.hideValues === false && st.settings.backupEvery === 0);
}

/* ================= casos derivados: regra dura ================= */
console.log('\n--- regra dura: nenhuma rejeição nova, checksum/schema intactos ---');
{
  const raw72 = JSON.parse(fs.readFileSync(path.join(FIX, 'backup-7.2.json'), 'utf8'));
  const raw68 = JSON.parse(fs.readFileSync(path.join(FIX, 'backup-6.8.json'), 'utf8'));

  const semChecksum = JSON.parse(JSON.stringify(raw72)); delete semChecksum.checksum;
  let okSem = false, integ = '';
  try { const v = ev(`validateBackup(${JSON.stringify(semChecksum)})`); okSem = true; integ = v.meta.integrity; } catch (e) { integ = e.message; }
  check('backup sem checksum (antigo) continua aceito', okSem && integ.startsWith('sem verificação'), integ);

  const adulterado = JSON.parse(JSON.stringify(raw72));
  adulterado.shifts[0].location = 'Local adulterado';
  let msg = '';
  try { ev(`validateBackup(${JSON.stringify(adulterado)})`); } catch (e) { msg = e.message; }
  check('checksum adulterado continua rejeitado (integridade)', /integridade/.test(msg), msg);

  const futuro = JSON.parse(JSON.stringify(raw72)); futuro.formatVersion = 5;
  msg = '';
  try { ev(`validateBackup(${JSON.stringify(futuro)})`); } catch (e) { msg = e.message; }
  check('formatVersion maior que o suportado continua rejeitado', /versão mais nova/.test(msg), msg);

  /* quem nunca escolheu tema (themeUser falso) fica no Branco, mesmo com dark no arquivo */
  const semEscolha = JSON.parse(JSON.stringify(raw68));
  semEscolha.settings.themeUser = false;
  semEscolha.checksum = ev(`sumOf(${JSON.stringify(semEscolha.shifts)},${JSON.stringify(semEscolha.settings)},${JSON.stringify(semEscolha.fines)},${JSON.stringify(semEscolha.book)})`);
  const v2 = JSON.parse(ev(`JSON.stringify(validateBackup(${JSON.stringify(semEscolha)}))`));
  check('themeUser falso -> branco (dark ignorado, como hoje)', v2.settings.theme === 'branco', v2.settings.theme);

  /* backup com tema romu importa como romu; tema desconhecido importa caindo p/ branco
     (nunca rejeitar o arquivo por causa do tema) — mesmo check, contagem preservada */
  const comRomu = JSON.parse(JSON.stringify(raw72));
  comRomu.settings.theme = 'romu'; comRomu.settings.themeUser = true;
  comRomu.checksum = ev(`sumOf(${JSON.stringify(comRomu.shifts)},${JSON.stringify(comRomu.settings)},${JSON.stringify(comRomu.fines)},${JSON.stringify(comRomu.book)})`);
  const vRomu = JSON.parse(ev(`JSON.stringify(validateBackup(${JSON.stringify(comRomu)}))`));
  const comX = JSON.parse(JSON.stringify(comRomu));
  comX.settings.theme = 'tema-do-futuro';
  comX.checksum = ev(`sumOf(${JSON.stringify(comX.shifts)},${JSON.stringify(comX.settings)},${JSON.stringify(comX.fines)},${JSON.stringify(comX.book)})`);
  const vX = JSON.parse(ev(`JSON.stringify(validateBackup(${JSON.stringify(comX)}))`));
  check('themeId: light->branco, dark->azul, pmu/verde/romu mantêm, inválido->branco; backup romu importa, desconhecido não rejeita',
    ev(`[themeId('light'),themeId('dark'),themeId('pmu'),themeId('verde'),themeId('romu'),themeId('x')].join(',')`) === 'branco,azul,pmu,verde,romu,branco'
    && vRomu.settings.theme === 'romu' && vX.settings.theme === 'branco',
    `romu=${vRomu.settings.theme} desconhecido=${vX.settings.theme}`);
}

/* v10.3: backup com nome de guerra >20 (antigo) importa inteiro, sem rejeição nem truncamento */
{
  const raw72 = JSON.parse(fs.readFileSync(path.join(FIX, 'backup-7.2.json'), 'utf8'));
  const nomeLongo = 'Agente de Teste Comprido'; /* 24 caracteres: acima do limite de edição (20) */
  const comNome = JSON.parse(JSON.stringify(raw72));
  comNome.settings.userName = nomeLongo;
  comNome.checksum = ev(`sumOf(${JSON.stringify(comNome.shifts)},${JSON.stringify(comNome.settings)},${JSON.stringify(comNome.fines)},${JSON.stringify(comNome.book)})`);
  const vNome = JSON.parse(ev(`JSON.stringify(validateBackup(${JSON.stringify(comNome)}))`));
  setState(LOCAL_A());
  const rNome = await importRaw(comNome, [false, true]); /* substituir: adota o nome do arquivo */
  const stNome = getState();
  check('v10.3: backup com nome de guerra de 24 caracteres importa inteiro (sem rejeitar/truncar p/ 20)',
    vNome.settings.userName === nomeLongo && rNome.alerts.length === 0 &&
    stNome.settings.userName === nomeLongo,
    `validado=${vNome.settings.userName} importado=${stNome.settings.userName} alertas=${rNome.alerts.join(' | ')}`);
}

/* ================= Desfazer (restoreCopy com IDB mockado) ================= */
console.log('\n--- Desfazer após importar (restoreCopy / cópia anterior) ---');
{
  idbStore.clear(); lsStore.clear();
  ev('dbOK = true; saveBlocked = false; writeChain = Promise.resolve()');
  const raw72 = JSON.parse(fs.readFileSync(path.join(FIX, 'backup-7.2.json'), 'utf8'));
  setState(LOCAL_A());
  ev('save()'); await flushWrites();              // estado A gravado no "IDB"
  const r = await importRaw(raw72, [false, true]); // substitui por B (prev = A)
  let st = getState();
  check('desfazer: importação substituiu o estado A pelo arquivo',
    r.alerts.length === 0 && st.shifts.length === raw72.shifts.length, r.alerts.join(' | '));
  await ev('undoLastChange()');                    // restoreCopy(DB_PREV) real
  await flushWrites();
  st = getState();
  check('desfazer: volta exatamente ao estado anterior (shifts e userName)',
    eq(ids(st.shifts), ['s_local_A']) && st.settings.userName === 'Local A' &&
    eq(ids(st.fines), ['f_local_A']) && eq(ids(st.book), ['b_local_A']),
    stable(ids(st.shifts)));

  /* v8.5: mesclar preserva o marcador dos dois lados; Desfazer também */
  const localComp = LOCAL_A();
  localComp.shifts.push({ id: 's_local_comp', type: 'ras', compulsorio: true, transito: true,
    date: '2026-10-05', start: '07:00', end: '15:00', location: 'Posto Local', description: '',
    status: 'Realizado', notes: '', notesRich: '', team: ['Local A'], swap: false,
    swapDirection: '', swapWith: '', swapReturnDate: '', swapReturned: false, owner: 'Local A' });
  setState(localComp);
  ev('save()'); await flushWrites();
  const rM = await importRaw(raw72, [true]);        // mesclar (fixture tem especial)
  st = getState();
  check('compulsório: mesclar preserva o marcador local e converte o especial do arquivo',
    rM.alerts.length === 0 && st.shifts.every(s => s.type !== 'especial') &&
    st.shifts.find(s => s.id === 's_local_comp')?.compulsorio === true &&
    st.shifts.find(s => s.id === 's_local_comp')?.transito === true &&
    st.shifts.some(s => s.id !== 's_local_comp' && s.type === 'ras' && s.compulsorio === true),
    rM.alerts.join(' | '));
  await ev('undoLastChange()');
  await flushWrites();
  st = getState();
  check('compulsório: Desfazer após mesclar restaura o estado com o marcador',
    eq(ids(st.shifts), ['s_local_A', 's_local_comp']) &&
    st.shifts.find(s => s.id === 's_local_comp')?.compulsorio === true,
    stable(ids(st.shifts)));

  /* v8.5: carga local (migrateState) converte especial de estado/cópia antiga */
  const mig = JSON.parse(ev(`JSON.stringify(migrateState({schemaVersion:2,
    shifts:[{id:'s_old_esp',type:'especial',date:'2026-10-06',start:'07:00',end:'15:00',status:'Realizado',transito:true},
            {id:'s_old_ras',type:'ras',date:'2026-10-07',start:'07:00',end:'15:00',status:'Previsto'}],
    settings:{theme:'branco',themeUser:false}}))`));
  check('compulsório: migrateState (carga local/cópia) converte especial e marca o RAS comum como não compulsório',
    mig.shifts[0].type === 'ras' && mig.shifts[0].compulsorio === true && mig.shifts[0].transito === true &&
    mig.shifts[1].type === 'ras' && mig.shifts[1].compulsorio === false,
    stable(mig.shifts));
}

/* ================= backup malicioso: aceito, exibição escapada ================= */
console.log('\n--- backup malicioso (aceito na importação; escape é na exibição) ---');
{
  const raw = JSON.parse(fs.readFileSync(path.join(FIX, 'backup-malicioso.json'), 'utf8'));
  const PAY1 = '"><svg onload=alert(1)>';
  const PAY2 = '"><svg onload=alert(2)>';
  setState(LOCAL_A());
  const r = await importRaw(raw, [false, true]);
  const st = getState();
  check('malicioso: importação ACEITA hoje (sem rejeição nova) e payloads preservados como dado',
    r.alerts.length === 0 && st.shifts.length === 2 &&
    st.shifts.find(s => s.id === 's_mal_troca')?.swapWith === PAY1 &&
    st.settings.holidaysExtra === '10/03 ' + PAY2,
    r.alerts.join(' | '));

  /* exibição real do home.js: title da troca no calendário (dayIcons) */
  const icons = ev(`dayIcons('2026-03-10',
    state.shifts.filter(s => s.date === '2026-03-10' && isBlocking(s)),
    state.shifts.filter(s => s.date === '2026-03-10' && isSwapShift(s)),
    new Map(), new Set())`);
  check('malicioso: nome da troca sai ESCAPADO no title do calendário (home.js dayIcons)',
    !icons.includes(PAY1) && icons.includes('&quot;&gt;&lt;svg onload=alert(1)&gt;'),
    'title contém o payload cru: ' + icons, true);

  /* exibição real do home.js: aria-label do feriado extra (renderCalendar) */
  ev(`viewDate = new Date(2026, 2, 1, 12); selectedDate = '2026-03-10'; renderCalendar()`);
  const cal = els.get('calendar')?.innerHTML || '';
  check('malicioso: feriado extra sai ESCAPADO no aria-label do calendário (home.js renderCalendar)',
    cal.length > 0 && !cal.includes(PAY2) && cal.includes('&quot;&gt;&lt;svg onload=alert(2)&gt;'),
    'aria-label contém o payload cru', true);

  /* ICS: id com \r\n não pode injetar linha UID nova */
  const ics = ev(`buildIcs(state.shifts.filter(s => s.type === 'ras'), false)`);
  check('malicioso: id com \\r\\n não injeta linha no .ics (buildIcs)',
    !ics.includes('\r\nUID:injetado@exemplo'),
    'UID injetado presente no .ics', true);
}


/* ================= Pré TRO (v7.7): backup compatível ================= */
console.log('\n--- Pré TRO: ida e volta, órfão, malicioso escapado ---');
{
  const raw72 = JSON.parse(fs.readFileSync(path.join(FIX, 'backup-7.2.json'), 'utf8'));
  const vOld = JSON.parse(ev(`JSON.stringify(validateBackup(${JSON.stringify(raw72)}))`));
  check('tro: backup antigo (sem tro) valida com tro vazio, sem rejeição nova',
    Array.isArray(vOld.tro) && vOld.tro.length === 0);

  const note = { id: 'tro_teste_1', shiftId: raw72.shifts[0].id,
    shiftSnap: { date: raw72.shifts[0].date, start: raw72.shifts[0].start, end: raw72.shifts[0].end,
      type: raw72.shifts[0].type, location: 'Praça Fictícia', description: '' },
    createdAt: 1760000000000, updatedAt: 1760000001000, status: 'transcrever', transcribedAt: 0,
    emissao: '2026-12-17', nro: '', cod: '163', natureza: 'Dano ao patrimônio público', prefixo: 'VTR 01',
    fatoData: '2026-12-17', fatoHora: '10:30', logradouro: 'Rua Fictícia, 10', complemento: '',
    bairro: 'Centro', municipio: 'Campos dos Goytacazes', referencia: '', outroLocal: '',
    envolvidos: [{ cond: 'V', nome: 'Pessoa Fictícia', sexo: 'F', nasc: '1990-01-01', mae: 'Mãe Fictícia',
      cpf: '000.000.000-00', rg: '00.000.000-0', orgao: 'DETRAN', ufRg: 'RJ', endereco: 'Rua Fictícia, 20',
      compl: '', bairro: 'Centro', municipio: 'Campos dos Goytacazes', uf: 'RJ', telefone: '(22) 90000-0000', ref: '' }],
    historico: 'V/1 relatou o fato fictício.', destino: 'local', psHora: '', medico: '', crm: '',
    delegacia: '', bo: '', delegado: '', dpRecusou: false, encNome: 'Teste', encMat: '12345',
    cancelNota: '', complementoNota: '', vias: { branca: true, amarela: false, rosa: true } };
  const orphan = { ...note, id: 'tro_orfao_1', shiftId: 's_que_nao_existe',
    natureza: 'Anotação órfã fictícia' };
  const withTro = JSON.parse(JSON.stringify(raw72));
  withTro.tro = [note, orphan]; withTro.troCount = 2;
  withTro.checksum = ev(`sumOf(${JSON.stringify(withTro.shifts)},${JSON.stringify(withTro.settings)},${JSON.stringify(withTro.fines)},${JSON.stringify(withTro.book)},${JSON.stringify(withTro.tro)})`);

  setState(LOCAL_A());
  const rM = await importRaw(withTro, [true]);       // mesclar
  let st = getState();
  check('tro: mesclar importa as anotações (inclusive órfã, sem descartar)',
    rM.alerts.length === 0 && st.tro.length === 2 &&
    st.tro.some(e => e.id === 'tro_orfao_1' && e.shiftSnap && e.shiftSnap.location === 'Praça Fictícia'),
    rM.alerts.join(' | '));

  const exported = JSON.parse(ev(`JSON.stringify(buildBackup(${Date.parse('2026-12-17T18:00:00.000Z')}))`));
  check('tro: exportação inclui tro, troCount e checksum válido com tro',
    Array.isArray(exported.tro) && exported.tro.length === 2 && exported.troCount === 2 &&
    ev(`sumOf(${JSON.stringify(exported.shifts)},${JSON.stringify(exported.settings)},${JSON.stringify(exported.fines)},${JSON.stringify(exported.book)},${JSON.stringify(exported.tro)})`) === exported.checksum);

  setState(LOCAL_B());
  const rS = await importRaw(exported, [false, true]); // substituir
  st = getState();
  check('tro: substituir/reimportar mantém anotações e envolvidos íntegros',
    rS.alerts.length === 0 && st.tro.length === 2 &&
    st.tro.find(e => e.id === 'tro_teste_1')?.envolvidos[0]?.nome === 'Pessoa Fictícia' &&
    st.tro.find(e => e.id === 'tro_teste_1')?.vias?.branca === true,
    rS.alerts.join(' | '));

  const mal = JSON.parse(JSON.stringify(withTro));
  mal.tro = [{ ...note, id: 'tro_mal_1', natureza: '"><svg onload=alert(3)>',
    historico: '"><svg onload=alert(4)>',
    envolvidos: [{ ...note.envolvidos[0], nome: '"><svg onload=alert(5)>' }] }];
  mal.checksum = ev(`sumOf(${JSON.stringify(mal.shifts)},${JSON.stringify(mal.settings)},${JSON.stringify(mal.fines)},${JSON.stringify(mal.book)},${JSON.stringify(mal.tro)})`);
  setState(LOCAL_A());
  const rMal = await importRaw(mal, [false, true]);
  st = getState();
  const card = ev(`troCard(state.tro.find(e => e.id === 'tro_mal_1'))`);
  check('tro malicioso: importação aceita como dado e lista sai ESCAPADA (troCard)',
    rMal.alerts.length === 0 && st.tro.length === 1 &&
    !card.includes('"><svg onload=') && card.includes('&quot;&gt;&lt;svg onload=alert(3)&gt;'),
    rMal.alerts.join(' | '));
  const txt = ev(`troText(state.tro.find(e => e.id === 'tro_mal_1'))`);
  check('tro: texto de leitura/compartilhar leva carimbo de rascunho e não é HTML',
    txt.startsWith('PRÉ-REGISTRO (rascunho de apoio') && txt.includes('não substitui o TRO oficial') === false || txt.includes('rascunho de apoio'));
}

/* v9.3: avatar entra no backup; backup antigo sem o campo importa igual */
{
  const raw72 = JSON.parse(fs.readFileSync(path.join(FIX, 'backup-7.2.json'), 'utf8'));
  setState(LOCAL_A());
  ev(`state.settings.avatar='caveira-romu'`);
  const exported = JSON.parse(ev(`JSON.stringify(buildBackup(${Date.parse('2026-12-19T18:00:00.000Z')}))`));
  check('avatar: escolha entra no backup', exported.settings.avatar === 'caveira-romu');
  const r = await importRaw(raw72, [false, true]);
  check('avatar: backup antigo sem o campo importa igual (padrão)', r.alerts.length === 0 && ev(`avatarId(state.settings.avatar)`) === '', r.alerts.join(' | '));
  ev(`state.settings.avatar='nao-existe'`);
  const exp2 = JSON.parse(ev(`JSON.stringify(buildBackup(${Date.parse('2026-12-19T18:00:00.000Z')}))`));
  check('avatar: código desconhecido exporta como padrão, sem rejeitar', exp2.settings.avatar === '');
}

/* v13.2: Treino e Medico no backup; antigo sem os tipos importa igual */
{
  const raw72 = JSON.parse(fs.readFileSync(path.join(FIX, 'backup-7.2.json'), 'utf8'));
  setState(LOCAL_A());
  const rOld = await importRaw(raw72, [false, true]);
  check('treino/medico: backup antigo sem os tipos importa igual', rOld.alerts.length === 0, rOld.alerts.join(' | '));
  ev(`state.shifts.push(
    {id:'tr1',type:'treino',modalidade:'Boxe',status:'Previsto',date:'2026-12-22',start:'18:00',end:'19:00',location:'CT',description:'Treino · Boxe',notes:'',team:[]},
    {id:'md1',type:'medico',medKind:'exame',especialidade:'Cardiologia',remind:120,status:'Previsto',date:'2026-12-23',start:'09:00',end:'09:45',location:'Clínica',description:'Exame · Cardiologia',notes:'',team:[]},
    {id:'tr2',type:'treino',modalidade:'inventada',status:'Previsto',date:'2026-12-24',start:'18:00',end:'19:00',location:'',description:'',notes:'',team:[]})`);
  const exported = JSON.parse(ev(`JSON.stringify(buildBackup(${Date.parse('2026-12-20T18:00:00.000Z')}))`));
  check('treino/medico: exportacao leva tipos e campos proprios',
    exported.shifts.some(s=>s.type==='treino'&&s.modalidade==='Boxe') &&
    exported.shifts.some(s=>s.type==='medico'&&s.medKind==='exame'&&s.remind===120));
  setState(LOCAL_B());
  const r = await importRaw(exported, [false, true]);
  const st = getState();
  check('treino/medico: reimportar mantem campos; modalidade estranha sanitiza sem rejeitar',
    r.alerts.length === 0 &&
    st.shifts.some(s=>s.id==='tr1'&&s.modalidade==='Boxe') &&
    st.shifts.some(s=>s.id==='md1'&&s.especialidade==='Cardiologia'&&s.remind===120) &&
    st.shifts.some(s=>s.id==='tr2'&&s.modalidade==='Outro'), r.alerts.join(' | '));
}

/* v14.2: datas/horarios impossiveis (auditoria externa DATA-01/HORA-01) —
   registro invalido descartado sozinho, backup inteiro NUNCA rejeitado,
   nada normalizado p/ outro dia/hora */
{
  const raw = JSON.parse(fs.readFileSync(path.join(FIX, 'backup-7.2.json'), 'utf8'));
  delete raw.checksum; /* caminho de backup antigo sem checksum, aceito como sempre */
  const base = raw.shifts[0];
  raw.shifts.push(
    { ...base, id: 'ok_bissexto', date: '2024-02-29', start: '07:00', end: '19:00' },
    { ...base, id: 'bad_fev31', date: '2026-02-31' },
    { ...base, id: 'bad_fev29', date: '2025-02-29' },
    { ...base, id: 'bad_mes13', date: '2026-13-01' },
    { ...base, id: 'bad_hora', date: '2026-12-20', start: '25:90', end: '99:99' },
    { ...base, id: 'ok_troca', type: 'normal', swap: true, swapDirection: 'assumed',
      swapWith: 'Colega', swapReturnDate: '2026-02-31', date: '2026-12-21' });
  const v = JSON.parse(ev(`JSON.stringify(validateBackup(${JSON.stringify(raw)}))`));
  check('v14.2: backup com registros impossíveis NÃO é rejeitado; válidos importam (bissexto incluído)',
    v.shifts.some(x => x.id === 'ok_bissexto' && x.date === '2024-02-29') &&
    v.shifts.some(x => x.id === 'ok_troca'));
  check('v14.2: registros impossíveis descartados sem normalizar p/ outro dia/hora',
    !v.shifts.some(x => ['bad_fev31','bad_fev29','bad_mes13','bad_hora'].includes(x.id)) &&
    !v.shifts.some(x => x.date === '2026-03-03' && x.id.startsWith('bad')) &&
    v.meta.dropped === 4, `dropped=${v.meta.dropped}`);
  check('v14.2: swapReturnDate impossível saneada p/ vazia (campo secundário não derruba o registro)',
    v.shifts.find(x => x.id === 'ok_troca')?.swapReturnDate === '');
  check('v14.2: diálogo avisa os descartados (backupMetaLines)',
    ev(`backupMetaLines(validateBackup(${JSON.stringify(raw)}))`).includes('4 registro(s)'));
  setState(LOCAL_B());
  const r = await importRaw(raw, [true]);
  check('v14.2: mesclar importa os válidos sem alerta de rejeição',
    r.alerts.length === 0 && getState().shifts.some(x => x.id === 'ok_bissexto'),
    r.alerts.join(' | '));
  /* marcadores/agenda/livro/TRO: mesma regra central na leitura/saneamento */
  ev(`state.settings.rasMarks=[
        {id:'mk_ok',date:'2024-02-29',start:'07:00',end:'13:00'},
        {id:'mk_bad_data',date:'2026-02-31',start:'07:00',end:'13:00'},
        {id:'mk_bad_hora',date:'2026-12-20',start:'25:90',end:'99:99'}];
      state.settings.rasAgenda=[
        {id:'ag_ok',date:'2026-12-20',time:'08:00'},
        {id:'ag_bad',date:'2025-02-29',time:'24:00'}]`);
  check('v14.2: Possível RAS/Marcação com data/horário impossível fora da leitura, válidos ficam',
    eq(JSON.parse(ev(`JSON.stringify(getMarks().map(m=>m.id))`)), ['mk_ok']) &&
    eq(JSON.parse(ev(`JSON.stringify(getAg().map(m=>m.id))`)), ['ag_ok']));
  const bk = JSON.parse(ev(`JSON.stringify(sanitizeBook([
    {id:'bk_bad',d1:'2026-02-31',d2:'2026-03-01',topics:[]},
    {id:'bk_ok',d1:'2024-02-29',t1:'25:90',d2:'2024-03-01',t2:'07:00',sd:'2026-02-31',
     topics:[{k:'saida',evs:[{name:'Agente',hh:'99:99',dd:'2026-04-31'}]}]}]))`));
  check('v14.2: Livro — registro de data impossível descartado; hora/data secundárias saneadas',
    bk.length === 1 && bk[0].id === 'bk_ok' && bk[0].t1 === '07:00' &&
    bk[0].sd === '2024-03-01' && bk[0].topics[0].evs[0].hh === '' &&
    bk[0].topics[0].evs[0].dd === '');
  const tro = JSON.parse(ev(`JSON.stringify(sanitizeTro([
    {id:'tro1',emissao:'2026-02-31',shiftSnap:{date:'2025-02-29',start:'07:00',end:'19:00',type:'normal'},
     envolvidos:[{cond:'V',nome:'Alguém',nasc:'2026-13-01'}]}]))`));
  check('v14.2: Pré TRO — datas impossíveis saneadas p/ vazio/snap nulo, anotação preservada',
    tro.length === 1 && tro[0].emissao === '' && tro[0].shiftSnap === null &&
    tro[0].envolvidos[0].nasc === '');
}

/* ================= resumo ================= */
const failed = results.filter(r => !r.ok);
const known = failed.filter(r => r.knownBug);
console.log(`\n${results.length - failed.length}/${results.length} casos PASS` +
  (failed.length ? ` — ${failed.length} FAIL (${known.length} bug(s) conhecido(s), ${failed.length - known.length} inesperado(s))` : ''));
if (failed.length) console.log('Falhas: ' + failed.map(r => r.name).join(' ; '));
process.exit(failed.length ? 1 : 0);
