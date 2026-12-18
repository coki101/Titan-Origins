import { living, pilot } from './living.mjs';
import { research } from './research.mjs';
import { gate, setup } from './beta.mjs';
const beta = process.env.TITAN_BETA === '1';
if (beta && (process.env.DATABASE_URL || process.env.RENDER || !process.env.DB_PATH))
  throw Error('Isolated beta database required');
import { token as launch } from './public/token.mjs';
let mintStatus;
async function verifyMint() {
  if (!launch.ca || launch.network !== 'mainnet-beta' || decode(launch.ca).length !== 32) return false;
  if (mintStatus?.expires > Date.now()) return mintStatus.value;
  const response = await fetch('https://api.mainnet-beta.solana.com', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: 1,
      method: 'getAccountInfo',
      params: [launch.ca, { encoding: 'jsonParsed', commitment: 'finalized' }],
    }),
    signal: AbortSignal.timeout(6000),
  });
  const account = (await response.json()).result?.value?.data;
  const value =
    ['spl-token', 'spl-token-2022'].includes(account?.program) &&
    account?.parsed?.type === 'mint' &&
    account.parsed.info?.isInitialized === true;
  mintStatus = { value, expires: Date.now() + 60000 };
  return value;
}
import { gzipSync } from 'node:zlib';
const compressed = new Map();
import { system, hosts } from './public/system.mjs';
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { randomBytes, createPublicKey, verify, createHash } from 'node:crypto';
import { generate } from './public/model.mjs';
import { DatabaseSync } from 'node:sqlite';
const origin = process.env.APP_ORIGIN || process.env.RENDER_EXTERNAL_URL || 'http://localhost:3000';
const pg = process.env.DATABASE_URL;
if (process.env.RENDER && !pg) throw Error('DATABASE_URL required on Render');
let db, pool;
if (pg) {
  const { Pool } = await import('pg');
  pool = new Pool({ connectionString: pg });
  await pool.query(
    'CREATE TABLE IF NOT EXISTS worlds (id TEXT PRIMARY KEY, owner TEXT NOT NULL, data TEXT NOT NULL, public INTEGER NOT NULL)',
  );
} else {
  db = new DatabaseSync(process.env.DB_PATH || 'worlds.sqlite');
  db.exec(
    'CREATE TABLE IF NOT EXISTS worlds (id TEXT PRIMARY KEY, owner TEXT NOT NULL, data TEXT NOT NULL, public INTEGER NOT NULL)',
  );
}
async function query(sql, args = [], read = false) {
  if (pool) {
    let i = 0;
    const r = await pool.query(
      sql.replace(/\?/g, () => '$' + ++i),
      args,
    );
    return r.rows;
  }
  return read ? db.prepare(sql).all(...args) : db.prepare(sql).run(...args);
}
await query(
  'CREATE TABLE IF NOT EXISTS weekly_scores (week TEXT NOT NULL, owner TEXT NOT NULL, world_id TEXT NOT NULL, score INTEGER NOT NULL, snapshot TEXT NOT NULL, PRIMARY KEY(week,owner))',
);
if (beta) setup(db);
const handle = await research(query);
function weekStart() {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
}
const challenges = new Map(),
  sessions = new Map();
const token = () => randomBytes(32).toString('hex');
const alphabet = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
function decode(s) {
  if (typeof s !== 'string' || s.length > 44) throw Error('Invalid wallet');
  let n = 0n;
  for (const c of s) {
    const i = alphabet.indexOf(c);
    if (i < 0) throw Error('Invalid wallet');
    n = n * 58n + BigInt(i);
  }
  let h = n.toString(16);
  if (h.length % 2) h = '0' + h;
  return Buffer.concat([Buffer.alloc(s.match(/^1*/)[0].length), n ? Buffer.from(h, 'hex') : Buffer.alloc(0)]);
}
async function body(req) {
  let chunks = [],
    size = 0;
  for await (const c of req) {
    size += c.length;
    if (size > 16384) throw Error('Body too large');
    chunks.push(c);
  }
  return JSON.parse(Buffer.concat(chunks).toString());
}
const server = http.createServer(async (req, res) => {
  const send = (status, data) => {
    res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify(data));
  };
  try {
    const path = new URL(req.url, origin).pathname;
    const sid = req.headers.cookie?.match(/(?:^|; )session=([a-f0-9]+)/)?.[1];
    const session = sessions.get(sid);
    let owner = session?.expires > Date.now() ? session.wallet : null;
    if (req.method === 'POST' && req.headers.origin !== origin)
      return send(403, { error: 'Origin rejected' });
    if (beta) {
      owner = await gate(db, req, res, path, send);
      if (!owner) return;
    }
    if (!beta && path === '/api/pilot' && req.method === 'POST') {
      pilot(req, res, origin);
      return send(200, { ok: true });
    }
    if (path === '/api/mode') return send(200, { beta });
    if (path.startsWith('/api/study/') && req.method === 'POST')
      return await handle(path.slice(11), await body(req), owner, send, beta);
    if (path === '/api/mint' && req.method === 'GET') return send(200, { verified: await verifyMint() });
    if (path === '/healthz') return send(200, { ok: true });
    if (path === '/api/challenge' && req.method === 'POST') {
      const { wallet } = await body(req);
      if (decode(wallet).length !== 32) return send(400, { error: 'Invalid wallet' });
      for (const [k, v] of challenges) if (v.expires < Date.now()) challenges.delete(k);
      if (challenges.size >= 10000) return send(429, { error: 'Try later' });
      const nonce = token();
      const message = origin + '\nTITAN ORIGINS sign in\nWallet: ' + wallet + '\nNonce: ' + nonce;
      challenges.set(nonce, { wallet, message, expires: Date.now() + 300000 });
      return send(200, { nonce, message });
    }
    if (path === '/api/login' && req.method === 'POST') {
      const { nonce, signature } = await body(req);
      const c = challenges.get(nonce);
      challenges.delete(nonce);
      if (!c || c.expires < Date.now()) return send(401, { error: 'Expired challenge' });
      const key = createPublicKey({
        key: Buffer.concat([Buffer.from('302a300506032b6570032100', 'hex'), decode(c.wallet)]),
        format: 'der',
        type: 'spki',
      });
      if (!verify(null, Buffer.from(c.message), key, Buffer.from(signature, 'base64')))
        return send(401, { error: 'Invalid signature' });
      const id = token();
      sessions.set(id, { wallet: c.wallet, expires: Date.now() + 86400000 });
      res.setHeader(
        'Set-Cookie',
        'session=' +
          id +
          '; HttpOnly; SameSite=Strict; Path=/; Max-Age=86400' +
          (origin.startsWith('https:') ? '; Secure' : ''),
      );
      return send(200, { wallet: c.wallet });
    }
    if (path === '/api/logout' && req.method === 'POST') {
      sessions.delete(sid);
      res.setHeader('Set-Cookie', 'session=; Max-Age=0; Path=/; HttpOnly; SameSite=Strict');
      return send(200, { ok: true });
    }
    if (path === '/api/gallery' && req.method === 'GET')
      return send(
        200,
        (await query('SELECT id,owner,data FROM worlds WHERE public=1 LIMIT 50', [], true)).map((r) => ({
          ...r,
          data: JSON.parse(r.data),
        })),
      );
    if (path === '/api/weekly' && req.method === 'GET') {
      const week = weekStart();
      const rows = await query(
        'SELECT owner,world_id,score,snapshot FROM weekly_scores WHERE week=? ORDER BY score DESC,owner ASC LIMIT 50',
        [week],
        true,
      );
      return send(200, { week, rows: rows.map((r) => ({ ...r, snapshot: JSON.parse(r.snapshot) })) });
    }
    if (path === '/api/weekly' && req.method === 'POST') {
      if (!owner) return send(401, { error: 'Connect Phantom' });
      const { id } = await body(req);
      const [row] = await query(
        'SELECT data FROM worlds WHERE id=? AND owner=? AND public=1',
        [id, owner],
        true,
      );
      if (!row) return send(404, { error: 'Publish your world first' });
      const snapshot = JSON.parse(row.data);
      if (hosts.includes(snapshot.seed) || snapshot.seed.startsWith('BUILD~') || (snapshot.bodyId ?? 3) !== 3)
        return send(400, { error: 'Only Aurelia qualifies' });
      const score = generate(snapshot.seed, snapshot.revision).habitability;
      if (score < 65) return send(400, { error: 'Minimum habitability is 65' });
      const week = weekStart();
      await query(
        'INSERT INTO weekly_scores (week,owner,world_id,score,snapshot) VALUES (?,?,?,?,?) ON CONFLICT(week,owner) DO UPDATE SET world_id=excluded.world_id,score=excluded.score,snapshot=excluded.snapshot WHERE excluded.score>weekly_scores.score',
        [week, owner, id, score, JSON.stringify(snapshot)],
      );
      return send(200, { week, score });
    }
    if (path === '/api/worlds') {
      if (!owner) return send(401, { error: 'Connect Phantom' });
      if (req.method === 'GET')
        return send(
          200,
          (await query('SELECT id,data,public FROM worlds WHERE owner=? LIMIT 100', [owner], true)).map(
            (r) => ({ ...r, data: JSON.parse(r.data) }),
          ),
        );
      if (req.method === 'POST') {
        const { seed, revision = 0, bodyId = 3, name = '', publish = false } = await body(req);
        if (
          !Number.isInteger(bodyId) ||
          bodyId < 0 ||
          bodyId > 24 ||
          typeof seed !== 'string' ||
          seed.length > 80 ||
          !seed.length ||
          !Number.isInteger(revision) ||
          revision < 0 ||
          revision > 10000 ||
          typeof name !== 'string' ||
          name.length > 80
        )
          return send(400, { error: 'Invalid world' });
        const selected = system(seed, revision)[bodyId];
        if (!selected) return send(400, { error: 'Invalid body' });
        const id = createHash('sha256')
          .update(bodyId === 3 ? seed : JSON.stringify([seed, bodyId]))
          .digest('hex');
        const data = {
          ...generate(seed, revision),
          bodyId,
          bodyName: selected.name,
          name,
          temperature: selected.temperature,
          gravity: selected.gravity,
          habitability: selected.habitability,
          water: selected.water,
        };
        await query(
          'INSERT INTO worlds (id,owner,data,public) VALUES (?,?,?,?) ON CONFLICT(id) DO UPDATE SET data=excluded.data,public=excluded.public WHERE worlds.owner=excluded.owner',
          [id, owner, JSON.stringify(data), publish === true ? 1 : 0],
        );
        const [row] = await query('SELECT owner FROM worlds WHERE id=?', [id], true);
        if (row.owner !== owner) return send(409, { error: 'Already claimed' });
        return send(200, { id, data });
      }
    }
    if (req.method === 'GET') {
      const files = {
        '/cosmos.mjs': ['cosmos.mjs', 'text/javascript'],
        '/materials.mjs': ['materials.mjs', 'text/javascript'],
        '/science.mjs': ['science.mjs', 'text/javascript'],
        '/studio.mjs': ['studio.mjs', 'text/javascript'],
        '/archive.mjs': ['archive.mjs', 'text/javascript'],
        '/explore.webp': ['explore.webp', 'image/webp'],
        '/basin.webp': ['basin.webp', 'image/webp'],
        '/suit.webp': ['suit.webp', 'image/webp'],
        '/rover.webp': ['rover.webp', 'image/webp'],
        '/lakes.webp': ['lakes.webp', 'image/webp'],
        '/station.webp': ['station.webp', 'image/webp'],
        '/icon.svg': ['icon.svg', 'image/svg+xml'],
        '/common.mjs': ['common.mjs', 'text/javascript'],
        '/common.css': ['common.css', 'text/css'],
        '/pump.svg': ['pump.svg', 'image/svg+xml'],
        '/token.mjs': ['token.mjs', 'text/javascript'],
        '/showcase.mjs': ['showcase.mjs', 'text/javascript'],
        '/deck.mjs': ['deck.mjs', 'text/javascript'],
        '/deck.css': ['deck.css', 'text/css'],
        '/titan.svg': ['titan.svg', 'image/svg+xml'],
        '/orbitron.woff2': [
          '../node_modules/@fontsource-variable/orbitron/files/orbitron-latin-wght-normal.woff2',
          'font/woff2',
        ],
        '/landing.mjs': ['landing.mjs', 'text/javascript'],
        '/horizon.jpg': ['horizon.jpg', 'image/jpeg'],
        '/expedition.jpg': ['expedition.jpg', 'image/jpeg'],
        '/sky.jpg': ['sky.jpg', 'image/jpeg'],
        '/system.mjs': ['system.mjs', 'text/javascript'],
        '/engine.mjs': ['engine.mjs', 'text/javascript'],
        '/three.module.js': ['../node_modules/three/build/three.module.min.js', 'text/javascript'],
        '/three.core.min.js': ['../node_modules/three/build/three.core.min.js', 'text/javascript'],
        '/roadmap': ['roadmap.html', 'text/html'],
        '/roadmap.css': ['roadmap.css', 'text/css'],
        '/roadmap.mjs': ['roadmap.mjs', 'text/javascript'],
        '/': ['landing.html', 'text/html'],
        '/expedition': ['expedition.html','text/html'],
        '/field.mjs': ['field.mjs','text/javascript'],
        '/horizon.mjs': ['horizon.mjs','text/javascript'],
        '/scene.mjs': ['scene.mjs','text/javascript'],
        '/flight.mjs': ['flight.mjs','text/javascript'],
        '/flight.css': ['flight.css','text/css'],
        '/app': ['index.html', 'text/html'],
        '/landing.css': ['landing.css', 'text/css'],
        '/model.mjs': ['model.mjs', 'text/javascript'],
        '/app.mjs': ['app.mjs', 'text/javascript'],
        '/style.css': ['style.css', 'text/css'],
      };
      if (/^\/maps\/[a-z_0-9]+\.webp$/.test(path)) files[path] = [path.slice(1), 'image/webp'];
      if (files[path]) {
        const [file, type] = files[path];
        const compress = type.startsWith('text/') && /\bgzip\b/.test(req.headers['accept-encoding'] || '');
        let data = compress ? compressed.get(file) : null;
        if (!data) {
          data = await readFile(new URL('./public/' + file, import.meta.url));
          if (compress) {
            data = gzipSync(data);
            compressed.set(file, data);
          }
        }
        if (compress) res.setHeader('Content-Encoding', 'gzip');
        res.setHeader('Vary', 'Accept-Encoding');
        res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
        res.setHeader('X-Frame-Options', 'DENY');
        res.writeHead(200, {
          'Content-Type': type,
          'X-Content-Type-Options': 'nosniff',
          'Cache-Control': path.startsWith('/maps/')
            ? 'public, max-age=86400'
            : 'no-store, max-age=0, must-revalidate',
          'X-Titan-Revision': process.env.RENDER_GIT_COMMIT || 'local',
        });
        return res.end(data);
      }
    }
    return send(404, { error: 'Not found' });
  } catch (e) {
    return send(400, { error: 'Request could not be processed' });
  }
});
if (!beta) await living(server, query, origin);
server.listen(Number(process.env.PORT || 3000), beta || process.env.TITAN_LOCAL === '1' ? '127.0.0.1' : '0.0.0.0');
