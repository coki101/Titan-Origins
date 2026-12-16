import { DatabaseSync } from 'node:sqlite';
import { randomBytes } from 'node:crypto';
import { hash } from './research.mjs';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
export function setup(db) {
  db.exec(
    "CREATE TABLE IF NOT EXISTS invites (code TEXT PRIMARY KEY, owner TEXT UNIQUE, sid TEXT, expires INTEGER); CREATE TABLE IF NOT EXISTS settings (id INTEGER PRIMARY KEY, mode TEXT); INSERT OR IGNORE INTO settings VALUES (1,'closed'); CREATE TABLE IF NOT EXISTS reports (owner TEXT, created INTEGER, data TEXT)",
  );
}
export async function gate(db, req, res, path, send) {
  const mode = db.prepare('SELECT mode FROM settings').get().mode;
  if (mode === 'off') return send(503, { error: 'Beta offline' });
  if (path === '/join' && req.method === 'POST') {
    let s = '';
    for await (const b of req) {
      s += b;
      if (s.length > 256) return send(400, { error: 'Invalid code' });
    }
    const form = new URLSearchParams(s),
      sid = randomBytes(32).toString('hex');
    const row =
      mode === 'open' &&
      form.get('agree') === 'yes' &&
      db
        .prepare('UPDATE invites SET sid=? WHERE code=? AND expires>? AND sid IS NULL RETURNING owner')
        .get(hash(sid), hash(form.get('code') || ''), Date.now());
    if (!row) return send(403, { error: 'Enrollment closed, consent missing or code unavailable.' });
    res.writeHead(303, {
      'Set-Cookie': 'titanBeta=' + sid + '; HttpOnly; SameSite=Strict; Path=/; Max-Age=604800',
      Location: '/app',
      'Cache-Control': 'no-store',
    });
    res.end();
    return;
  }
  const id = hash(req.headers.cookie?.match(/(?:^|; )titanBeta=([a-f0-9]+)/)?.[1] || '');
  const owner = db.prepare('SELECT owner FROM invites WHERE sid=? AND expires>?').get(id, Date.now())?.owner;
  if (owner) {
    if (['/api/login', '/api/challenge', '/api/mint'].includes(path))
      return send(403, { error: 'Wallet disabled in beta' });
    if (path === '/api/logout') {
      db.prepare('UPDATE invites SET expires=0 WHERE sid=?').run(id);
      return send(200, {});
    }
    return owner;
  }
  if (path.startsWith('/api/')) return send(401, { error: 'Beta access expired or revoked' });
  res.writeHead(200, {
    'Content-Type': 'text/html; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Frame-Options': 'DENY',
  });
  res.end(
    `<!doctype html><html lang="en"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Titan · Private beta</title><style>body{background:#071424;color:#e3f4ff;font:18px/1.6 system-ui;max-width:32rem;margin:10vh auto;padding:24px}h1{color:#ffa74d}input,button{padding:12px;max-width:95%}button{background:#6ce4f9}</style><h1>TITAN / Private beta</h1><p>Participation is voluntary. Use fictional notes only. Local saves are private to your session. Optional structured feedback is for the study team for up to 30 days. Ask your facilitator for deletion. No recording without separate permission.</p><form method="post" action="/join"><label>One-time invitation <input name="code" required autocomplete="off"></label><p><label><input required type="checkbox" name="agree" value="yes"> I consent to participate.</label></p><button>Enter beta</button></form></html>`,
  );
}
export async function cli([action, arg]) {
  mkdirSync('data', { recursive: true });
  const file = resolve('data/titan-beta.sqlite');
  const db = new DatabaseSync(file);
  setup(db);
  if (['open', 'closed', 'off'].includes(action)) db.prepare('UPDATE settings SET mode=?').run(action);
  else if (action === 'invite') {
    const code = randomBytes(20).toString('hex'),
      owner = 'beta-' + randomBytes(8).toString('hex');
    const hours = Number(arg ?? 48);
    if (!(hours > 0 && hours <= 168)) throw Error('Use 0–168 hours');
    db.prepare('INSERT INTO invites VALUES (?,?,NULL,?)').run(
      hash(code),
      owner,
      Math.floor(Date.now() + hours * 3600000),
    );
    console.log({ owner, code });
  } else if (action === 'revoke') db.prepare('UPDATE invites SET expires=0 WHERE owner=?').run(arg);
  else if (action === 'reports') console.table(db.prepare('SELECT * FROM reports').all());
  else if (action === 'erase') {
    if (!/^beta-[a-f0-9]{16}$/.test(arg)) throw Error('Specify participant ID');
    db.exec('BEGIN IMMEDIATE');
    for (const t of ['reports', 'invites', 'journals', 'flight_log', 'weekly_scores', 'worlds', 'journeys'])
      if (db.prepare('SELECT name FROM sqlite_master WHERE name=?').get(t))
        db.prepare(
          'DELETE FROM ' + t + ' WHERE ' + (t === 'journeys' ? 'creator=? OR guide=?' : 'owner=?'),
        ).run(...(t === 'journeys' ? [arg, arg] : [arg]));
    db.exec('COMMIT');
  } else if (action === 'serve') {
    db.close();
    Object.assign(process.env, {
      TITAN_BETA: '1',
      DATABASE_URL: '',
      DB_PATH: file,
      APP_ORIGIN: 'http://127.0.0.1:39752',
      PORT: '39752',
    });
    await import('./server.mjs');
    return;
  } else throw Error('serve | open | closed | off | invite [hours] | revoke ID | erase ID | reports');
  db.close();
}
