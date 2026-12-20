#!/usr/bin/env node
/* Conferência pré-publicação do Plantões GCM (v7.3).
   Uso: node tools/check.mjs   (da raiz do repo ou de qualquer pasta)
   Sem dependências. Não fixa números de versão: confere consistência entre
   APP_VERSION (X.X), ?v= do index/sw e nome do cache do service worker,
   precache × referências, arquivos existentes, ids duplicados e sintaxe. */
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = f => readFileSync(join(ROOT, f), 'utf8');
let fails = 0;
const ok = (cond, msg) => { console.log(`${cond ? 'ok  ' : 'FALHA'} ${msg}`); if (!cond) fails++; };

const index = read('index.html');
const sw = read('sw.js');
const core = read('js/core.js');

/* versão X.X (regra do Pablo: 6.8, 6.9, 7, 7.1 … sem terceiro dígito nem .0) */
const appVer = (core.match(/APP_VERSION='([^']+)'/) || [])[1] || '';
ok(/^\d+(\.\d)?$/.test(appVer) && !/\.0$/.test(appVer), `APP_VERSION no formato X.X: '${appVer}'`);

/* ?v= uniforme no index e no sw */
const vIndex = [...index.matchAll(/\?v=(\d+)/g)].map(m => m[1]);
const vSw = [...sw.matchAll(/\?v=(\d+)/g)].map(m => m[1]);
const vAll = new Set([...vIndex, ...vSw]);
ok(vAll.size === 1, `?v= uniforme (index ${vIndex.length}x, sw ${vSw.length}x): ${[...vAll].join(', ') || 'nenhum'}`);
const v = [...vAll][0];

/* cache coerente com o ?v= */
const cache = (sw.match(/const CACHE='([^']+)'/) || [])[1] || '';
ok(cache === `plantoes-gcm-v${v}`, `cache do SW coerente: '${cache}' (esperado plantoes-gcm-v${v})`);

/* precache × referências do HTML */
const shell = [...(sw.match(/const SHELL=\[([^\]]+)\]/) || [])[1].matchAll(/'([^']+)'/g)].map(m => m[1]);
const refs = [...index.matchAll(/(?:src|href)="((?:css|js)\/[^"]+)"/g)].map(m => m[1]);
const shellSet = new Set(shell);
for (const r of refs) ok(shellSet.has(r), `referência no precache: ${r}`);
for (const sItem of shell) {
  const path = sItem.split('?')[0];
  if (path === './') continue;
  ok(existsSync(join(ROOT, path)), `arquivo do precache existe: ${sItem}`);
  if (/^(css|js)\//.test(path)) ok(refs.includes(sItem), `precache referenciado no HTML: ${sItem}`);
}

/* imagens/ícones referenciados no HTML, CSS e manifest existem */
const imgRefs = new Set();
for (const m of index.matchAll(/(?:src|href)="((?:img|icons)\/[^"]+)"/g)) imgRefs.add(m[1]);
for (const css of readdirSync(join(ROOT, 'css'))) {
  for (const m of read(join('css', css)).matchAll(/url\('?\.\.\/([^')]+)'?\)/g)) imgRefs.add(m[1]);
}
try {
  const manifest = JSON.parse(read('manifest.webmanifest'));
  for (const ic of manifest.icons || []) imgRefs.add(ic.src);
} catch { ok(false, 'manifest.webmanifest é JSON válido'); }
for (const r of imgRefs) ok(existsSync(join(ROOT, r.split('?')[0])), `imagem referenciada existe: ${r}`);

/* ids duplicados no index */
const ids = [...index.matchAll(/ id="([^"]+)"/g)].map(m => m[1]);
const dup = ids.filter((x, i) => ids.indexOf(x) !== i);
ok(dup.length === 0, `ids sem duplicar no index (${ids.length} ids)${dup.length ? ': ' + [...new Set(dup)].join(', ') : ''}`);

/* sintaxe de todo o JS publicado + worker */
const jsFiles = [
  ...readdirSync(join(ROOT, 'js')).filter(f => f.endsWith('.js')).map(f => join('js', f)),
  'sw.js', join('push-server', 'worker.js'),
];
for (const f of jsFiles) {
  try { execFileSync(process.execPath, ['--check', join(ROOT, f)], { stdio: 'pipe' }); }
  catch (e) { ok(false, `sintaxe ${f}: ${String(e.stderr || e.message).split('\n')[0]}`); }
}
ok(true, `sintaxe conferida em ${jsFiles.length} arquivos JS`);

console.log(fails ? `\n${fails} conferência(s) falharam.` : '\nTudo certo para publicar.');
process.exit(fails ? 1 : 0);
