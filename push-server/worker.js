/* Plantões GCM — servidor de lembretes (Cloudflare Worker + D1 + Cron). Arquivo único, sem dependências.
   O servidor NÃO recebe dados do plantão: só a inscrição push do aparelho e, para cada lembrete,
   um código, a antecedência e o horário. O texto é montado no próprio celular (sw.js).

   Configuração no painel do Cloudflare:
     - Binding D1 com o nome  DB   (as tabelas são criadas sozinhas)
     - Cron Trigger            * * * * *
     - Opcional: variável ORIGINS (endereços do app, separados por vírgula)
   As chaves VAPID são geradas no primeiro uso e ficam guardadas no seu banco D1. */

const DEFAULT_ORIGINS = 'https://plantoesgcm.pages.dev';
const PREVIEW_ORIGIN = /^https:\/\/[a-z0-9-]+\.plantoesgcm\.pages\.dev$/;
const PUSH_HOSTS = /(^|\.)(fcm\.googleapis\.com|push\.services\.mozilla\.com|push\.apple\.com|notify\.windows\.com)$/;
const SUBJECT = 'https://plantoesgcm.pages.dev';
const LEADS = [1440, 720, 60];
const MAX_TRIES = 8, RETENTION = 180 * 86400000, PER_MINUTE = 60;
const MAX_REMINDERS = 400, MAX_AHEAD = 130 * 86400000, BATCH = 15, TEST_EVERY = 30000;
const MAX_BODY = 100000, LEGACY_GRACE = 90 * 86400000; // teto do corpo (bytes) e graça das inscrições legadas sem segredo

/* ---------- utilidades ---------- */
const enc = new TextEncoder();
const b64u = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64u = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const concat = (...parts) => { const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0)); let i = 0; for (const p of parts) { out.set(p, i); i += p.length; } return out; };
const hkdf = async (salt, ikm, info, len) => {
  const key = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, key, len * 8));
};

/* ---------- banco ---------- */
let ready = false;
async function setup(env) {
  if (ready) return;
  await env.DB.batch([
    env.DB.prepare('CREATE TABLE IF NOT EXISTS config (name TEXT PRIMARY KEY, value TEXT NOT NULL)'),
    env.DB.prepare('CREATE TABLE IF NOT EXISTS subs (endpoint TEXT PRIMARY KEY, p256dh TEXT NOT NULL, auth TEXT NOT NULL, tested INTEGER NOT NULL DEFAULT 0, updated INTEGER NOT NULL)'),
    env.DB.prepare('CREATE TABLE IF NOT EXISTS reminders (endpoint TEXT NOT NULL, k TEXT NOT NULL, lead INTEGER NOT NULL, at INTEGER NOT NULL, exp INTEGER NOT NULL, PRIMARY KEY (endpoint, k, lead, at))'),
    env.DB.prepare('CREATE INDEX IF NOT EXISTS reminders_at ON reminders (at)'),
  ]);
  // colunas criadas depois da primeira versão; "duplicate column" significa que já existem
  for (const sql of ['ALTER TABLE subs ADD COLUMN secret TEXT', 'ALTER TABLE reminders ADD COLUMN tries INTEGER NOT NULL DEFAULT 0', 'ALTER TABLE subs ADD COLUMN legacy_since INTEGER']) {
    try { await env.DB.prepare(sql).run(); } catch (e) { if (!/duplicate column/i.test(e.message)) throw e; }
  }
  // inscrições anteriores ao segredo por aparelho (secret NULL): marca uma única vez quando são vistas
  // pela primeira vez após esta atualização; passados 90 dias sem o app atual adotá-las, são apagadas
  // no expurgo horário do dispatch. O WHERE legacy_since IS NULL garante que a marca nunca é renovada.
  await env.DB.prepare('UPDATE subs SET legacy_since = ?1 WHERE secret IS NULL AND legacy_since IS NULL').bind(Date.now()).run();
  ready = true;
}

/* ---------- VAPID (identifica este servidor para o serviço push) ---------- */
let vapidCache = null;
async function vapid(env) {
  if (vapidCache) return vapidCache;
  const read = () => env.DB.prepare("SELECT value FROM config WHERE name = 'vapid'").first();
  let row = await read();
  if (!row) {
    const pair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign']);
    const value = JSON.stringify({ jwk: await crypto.subtle.exportKey('jwk', pair.privateKey), pub: b64u(await crypto.subtle.exportKey('raw', pair.publicKey)) });
    await env.DB.prepare("INSERT OR IGNORE INTO config (name, value) VALUES ('vapid', ?1)").bind(value).run();
    row = await read(); // se duas requisições criarem ao mesmo tempo, vale a primeira
  }
  const { jwk, pub } = JSON.parse(row.value);
  const key = await crypto.subtle.importKey('jwk', jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  return (vapidCache = { key, pub });
}

async function vapidHeader(env, endpoint) {
  const { key, pub } = await vapid(env);
  const part = o => b64u(enc.encode(JSON.stringify(o)));
  const data = part({ typ: 'JWT', alg: 'ES256' }) + '.' + part({ aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: SUBJECT });
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, enc.encode(data));
  return `vapid t=${data}.${b64u(sig)}, k=${pub}`;
}

/* ---------- criptografia da mensagem (RFC 8291, aes128gcm) ---------- */
export async function encrypt(payload, p256dh, authSecret) {
  const uaPublic = unb64u(p256dh), auth = unb64u(authSecret);
  const uaKey = await crypto.subtle.importKey('raw', uaPublic, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const local = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const asPublic = new Uint8Array(await crypto.subtle.exportKey('raw', local.publicKey));
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: uaKey }, local.privateKey, 256));
  const ikm = await hkdf(auth, shared, concat(enc.encode('WebPush: info\0'), uaPublic, asPublic), 32);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(salt, ikm, enc.encode('Content-Encoding: aes128gcm\0'), 16);
  const nonce = await hkdf(salt, ikm, enc.encode('Content-Encoding: nonce\0'), 12);
  const aes = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  const body = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, aes, concat(enc.encode(payload), new Uint8Array([2]))));
  return concat(salt, new Uint8Array([0, 0, 16, 0, asPublic.length]), asPublic, body);
}

async function sendPush(env, sub, message, ttlSeconds) {
  const res = await fetch(sub.endpoint, {
    method: 'POST',
    headers: {
      Authorization: await vapidHeader(env, sub.endpoint),
      'Content-Encoding': 'aes128gcm',
      'Content-Type': 'application/octet-stream',
      TTL: String(Math.max(60, Math.floor(ttlSeconds))),
      Urgency: 'high',
    },
    body: await encrypt(JSON.stringify(message), sub.p256dh, sub.auth),
    signal: AbortSignal.timeout(10000), // serviço push travado não segura o lote nem o /test
  });
  return res.status;
}

const forget = (env, endpoint) => env.DB.batch([
  env.DB.prepare('DELETE FROM reminders WHERE endpoint = ?1').bind(endpoint),
  env.DB.prepare('DELETE FROM subs WHERE endpoint = ?1').bind(endpoint),
]);

/* ---------- validação ---------- */
function validSub(s) {
  try {
    const u = new URL(s.endpoint);
    // sem credenciais embutidas nem porta fora do padrão (a URL normaliza :443 para vazio)
    return u.protocol === 'https:' && !u.username && !u.password && !u.port && PUSH_HOSTS.test(u.hostname) && s.endpoint.length <= 1000 &&
      unb64u(s.keys.p256dh).length === 65 && unb64u(s.keys.auth).length === 16;
  } catch { return false; }
}
function cleanReminders(list, now) {
  if (!Array.isArray(list)) return null;
  const seen = new Set();
  return list.filter(r => r && typeof r.k === 'string' && r.k.length >= 1 && r.k.length <= 80 && LEADS.includes(r.lead) &&
    Number.isInteger(r.at) && Number.isInteger(r.exp) && r.at > now && r.at < now + MAX_AHEAD && r.exp - r.at === r.lead * 60000)
    .sort((a, b) => a.at - b.at)
    .filter(r => { const id = JSON.stringify([r.k, r.lead, r.at]); if (seen.has(id)) return false; seen.add(id); return true; }) // duplicado não ocupa vaga nem infla o count
    .slice(0, MAX_REMINDERS)
    .map(r => ({ k: r.k, lead: r.lead, at: r.at, exp: r.exp }));
}
/* lê o corpo com teto: recusa pelo Content-Length e, sem ele, para de ler ao passar do limite
   (não baixa o pedido inteiro para só depois medir). Retorna null se passar de MAX_BODY bytes. */
async function readLimited(request) {
  const declared = Number(request.headers.get('Content-Length'));
  if (Number.isFinite(declared) && declared > MAX_BODY) return null;
  if (!request.body) return '';
  const reader = request.body.getReader(), chunks = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.length;
    if (total > MAX_BODY) { try { await reader.cancel(); } catch {} return null; }
    chunks.push(value);
  }
  const bytes = new Uint8Array(total);
  let i = 0; for (const c of chunks) { bytes.set(c, i); i += c.length; }
  return new TextDecoder().decode(bytes);
}

/* a chave do aparelho precisa ser um ponto válido da curva, senão o envio falharia para sempre */
async function validKey(p256dh) {
  try { await crypto.subtle.importKey('raw', unb64u(p256dh), { name: 'ECDH', namedCurve: 'P-256' }, false, []); return true; }
  catch { return false; }
}
/* segredo criado pelo app em cada aparelho: só quem o tem altera, testa ou apaga a inscrição */
const validSecret = s => typeof s === 'string' && s.length >= 20 && s.length <= 100;
const digest = async s => b64u(await crypto.subtle.digest('SHA-256', enc.encode(s)));
/* freio simples por endereço de rede (vale por instância do Worker) */
const hits = new Map();
function tooMany(ip, now) {
  if (hits.size > 5000) hits.clear();
  const h = hits.get(ip);
  if (!h || now - h.since > 60000) { hits.set(ip, { since: now, n: 1 }); return false; }
  return ++h.n > PER_MINUTE;
}

/* ---------- API usada pelo app ---------- */
const allowedOrigin = (env, origin) => !!origin &&
  ((env.ORIGINS || DEFAULT_ORIGINS).split(',').map(s => s.trim()).includes(origin) || PREVIEW_ORIGIN.test(origin));

async function handle(request, env) {
  const origin = request.headers.get('Origin');
  const cors = allowedOrigin(env, origin) ? { 'Access-Control-Allow-Origin': origin, Vary: 'Origin' } : {};
  const reply = (body, status = 200) => Response.json(body, { status, headers: cors });
  const path = new URL(request.url).pathname;

  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: { ...cors, 'Access-Control-Allow-Methods': 'GET, POST', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '86400' } });
  if (request.method === 'GET' && path === '/') return new Response('Servidor de lembretes do Plantões GCM: no ar.', { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  if (!cors['Access-Control-Allow-Origin']) return reply({ error: 'origem não autorizada' }, 403);

  await setup(env);
  if (request.method === 'GET' && path === '/key') return reply({ key: (await vapid(env)).pub });
  if (request.method !== 'POST') return reply({ error: 'não encontrado' }, 404);

  const text = await readLimited(request);
  if (text === null) return reply({ error: 'pedido grande demais' }, 413);
  let body;
  try { body = JSON.parse(text); } catch { return reply({ error: 'JSON inválido' }, 400); }
  if (!body || typeof body !== 'object') return reply({ error: 'JSON inválido' }, 400);
  const now = Date.now();
  if (tooMany(request.headers.get('CF-Connecting-IP') || '?', now)) return reply({ error: 'muitos pedidos; aguarde um minuto' }, 429);
  if (!validSecret(body.secret)) return reply({ error: 'atualize o app e tente de novo' }, 400);
  const secret = await digest(body.secret);
  const endpoint = path === '/sync' ? body.subscription && body.subscription.endpoint : body.endpoint;
  if (typeof endpoint !== 'string') return reply({ error: 'dados inválidos' }, 400);
  const owner = await env.DB.prepare('SELECT secret FROM subs WHERE endpoint = ?1').bind(endpoint).first();
  if (owner && owner.secret && owner.secret !== secret) return reply({ error: 'aparelho não autorizado' }, 403);

  if (path === '/sync') {
    const sub = body.subscription, list = cleanReminders(body.reminders, now);
    if (!validSub(sub) || !list || !(await validKey(sub.keys.p256dh))) return reply({ error: 'dados inválidos' }, 400);
    // apaga só os futuros: um lembrete que já venceu e ainda vai sair no próximo minuto é preservado
    await env.DB.batch([
      env.DB.prepare('INSERT INTO subs (endpoint, p256dh, auth, updated, secret) VALUES (?1, ?2, ?3, ?4, ?5) ON CONFLICT (endpoint) DO UPDATE SET p256dh = ?2, auth = ?3, updated = ?4, secret = ?5, legacy_since = NULL')
        .bind(sub.endpoint, sub.keys.p256dh, sub.keys.auth, now, secret),
      env.DB.prepare('DELETE FROM reminders WHERE endpoint = ?1 AND at > ?2').bind(sub.endpoint, now),
      env.DB.prepare("INSERT OR IGNORE INTO reminders (endpoint, k, lead, at, exp) SELECT ?1, json_extract(value, '$.k'), json_extract(value, '$.lead'), json_extract(value, '$.at'), json_extract(value, '$.exp') FROM json_each(?2)")
        .bind(sub.endpoint, JSON.stringify(list)),
    ]);
    // count real: lembretes futuros efetivamente gravados para este aparelho depois do lote
    // (duplicado, inválido ou cortado pelo teto não conta como confirmado)
    const saved = await env.DB.prepare('SELECT COUNT(*) AS n FROM reminders WHERE endpoint = ?1 AND at > ?2').bind(sub.endpoint, now).first();
    return reply({ ok: true, count: saved ? saved.n : 0 });
  }

  if (path === '/unsubscribe') { await forget(env, body.endpoint); return reply({ ok: true }); }

  if (path === '/test') {
    const sub = await env.DB.prepare('SELECT * FROM subs WHERE endpoint = ?1').bind(body.endpoint).first();
    if (!sub) return reply({ error: 'aparelho não registrado' }, 404);
    if (now - sub.tested < TEST_EVERY) return reply({ error: 'aguarde alguns segundos para testar de novo' }, 429);
    await env.DB.prepare('UPDATE subs SET tested = ?2 WHERE endpoint = ?1').bind(sub.endpoint, now).run();
    const status = await sendPush(env, sub, { test: true }, 300);
    if (status === 404 || status === 410) await forget(env, sub.endpoint);
    return status < 300 ? reply({ ok: true }) : reply({ error: 'o serviço push recusou o envio (' + status + ')' }, 502);
  }
  return reply({ error: 'não encontrado' }, 404);
}

/* ---------- envio agendado ---------- */
export async function dispatch(env, now = Date.now()) {
  await setup(env);
  await env.DB.prepare('DELETE FROM reminders WHERE exp <= ?1').bind(now).run(); // evento já começou: não avisa mais
  if (now % 3600000 < 60000) { // uma vez por hora: expurgos de retenção e de inscrições legadas
    await env.DB.batch([
      // sem sincronizar há 180 dias
      env.DB.prepare('DELETE FROM reminders WHERE endpoint IN (SELECT endpoint FROM subs WHERE updated < ?1)').bind(now - RETENTION),
      env.DB.prepare('DELETE FROM subs WHERE updated < ?1').bind(now - RETENTION),
      // legada sem segredo há mais de 90 dias desde a marca do primeiro deploy com legacy_since:
      // quem não atualizou o app nesse prazo perde a inscrição (basta atualizar e reativar)
      env.DB.prepare('DELETE FROM reminders WHERE endpoint IN (SELECT endpoint FROM subs WHERE secret IS NULL AND legacy_since IS NOT NULL AND legacy_since < ?1)').bind(now - LEGACY_GRACE),
      env.DB.prepare('DELETE FROM subs WHERE secret IS NULL AND legacy_since IS NOT NULL AND legacy_since < ?1').bind(now - LEGACY_GRACE),
    ]);
  }
  const { results } = await env.DB.prepare(
    'SELECT r.endpoint, r.k, r.lead, r.at, r.exp, s.p256dh, s.auth FROM reminders r JOIN subs s ON s.endpoint = r.endpoint WHERE r.at <= ?1 ORDER BY r.tries, r.at LIMIT ?2',
  ).bind(now, BATCH).all();
  const done = [], failed = [], gone = new Set();
  await Promise.all(results.map(async r => {
    try {
      const status = await sendPush(env, r, { k: r.k, lead: r.lead, at: r.at }, (r.exp - now) / 1000);
      if (status === 404 || status === 410) gone.add(r.endpoint);
      else if (status < 300) done.push(r);
      else failed.push(r); // tenta de novo, depois dos que nunca falharam
      if (status >= 300) console.log('push', status);
    } catch (e) { failed.push(r); console.log('falha no envio', e.message); }
  }));
  if (failed.length) {
    const where = 'endpoint = ?1 AND k = ?2 AND lead = ?3 AND at = ?4';
    await env.DB.batch(failed.map(r => env.DB.prepare('UPDATE reminders SET tries = tries + 1 WHERE ' + where).bind(r.endpoint, r.k, r.lead, r.at)));
    await env.DB.prepare('DELETE FROM reminders WHERE tries >= ?1').bind(MAX_TRIES).run();
  }
  if (done.length) await env.DB.batch(done.map(r => env.DB.prepare('DELETE FROM reminders WHERE endpoint = ?1 AND k = ?2 AND lead = ?3 AND at = ?4').bind(r.endpoint, r.k, r.lead, r.at)));
  for (const endpoint of gone) await forget(env, endpoint);
  return done.length;
}

export default {
  async fetch(request, env) {
    try { return await handle(request, env); }
    catch (e) {
      console.log(e.stack || e.message);
      const origin = request.headers.get('Origin');
      return new Response('erro no servidor', { status: 500, headers: allowedOrigin(env, origin) ? { 'Access-Control-Allow-Origin': origin } : {} });
    }
  },
  async scheduled(event, env, ctx) { ctx.waitUntil(dispatch(env)); },
};
