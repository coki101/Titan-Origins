import { randomBytes, createHash } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const digest = (s) => createHash('sha256').update(s).digest('hex');
const random = () => randomBytes(24).toString('hex');
export function beta(dir) {
  const db = new DatabaseSync(resolve(dir, 'access.sqlite'));
  db.exec(`CREATE TABLE IF NOT EXISTS passes(id TEXT PRIMARY KEY, code TEXT UNIQUE, session TEXT UNIQUE, expires INTEGER);
 CREATE TABLE IF NOT EXISTS settings(id INTEGER PRIMARY KEY,active INTEGER,enroll INTEGER);
 INSERT OR IGNORE INTO settings VALUES(1,1,1);
 CREATE TABLE IF NOT EXISTS reports(owner TEXT,created INTEGER,data TEXT)`);
  const sql = (s) => db.prepare(s);
  function clean() {
    sql('DELETE FROM reports WHERE created<?').run(Date.now() - 30 * 86400000);
  }
  function admin(cmd, arg) {
    clean();
    if (cmd === 'invite') {
      const minutes = Number(arg ?? 1440);
      if (!(minutes > 0 && minutes <= 43200)) throw Error('Use 1–43200 minutes');
      const id = random().slice(0, 12),
        code = random();
      sql('INSERT INTO passes VALUES(?,?,NULL,?)').run(id, digest(code), Date.now() + minutes * 60000);
      return { id, code };
    }
    if (cmd === 'revoke') return sql('DELETE FROM passes WHERE id=?').run(arg);
    if (cmd === 'erase') return sql('DELETE FROM reports WHERE owner=?').run(arg);
    if (cmd === 'reports') return sql('SELECT * FROM reports').all();
    const switches = new Map([
      ['close', 'enroll=0'],
      ['open', 'enroll=1'],
      ['off', 'active=0'],
      ['on', 'active=1'],
    ]);
    if (!switches.has(cmd))
      throw Error('invite [minutes] | revoke ID | close | open | off | on | reports | erase ID');
    return sql('UPDATE settings SET ' + switches.get(cmd)).run();
  }
  async function gate(req, res, path, send, body) {
    const state = sql('SELECT * FROM settings').get();
    if (!state.active) return send(503, { error: 'Beta offline' });
    if (path === '/join' && req.method === 'POST') {
      const { code } = await body(req);
      const sid = random();
      if (
        !state.enroll ||
        typeof code !== 'string' ||
        !sql('UPDATE passes SET session=?,code=NULL WHERE code=? AND expires>? AND session IS NULL').run(
          digest(sid),
          digest(code),
          Date.now(),
        ).changes
      )
        return send(403, { error: 'Enrollment closed or invalid invitation' });
      res.setHeader('Set-Cookie', 'beta=' + sid + '; HttpOnly; SameSite=Strict; Path=/; Max-Age=2592000');
      return send(200, { ok: true });
    }
    const sid = req.headers.cookie?.match(/(?:^|; *)beta=([a-f0-9]+)/)?.[1];
    const pass =
      sid && sql('SELECT id FROM passes WHERE session=? AND expires>?').get(digest(sid), Date.now());
    if (!pass) {
      if (path.startsWith('/api/')) return send(403, { error: 'Invitation required or expired' });
      res.writeHead(401, { 'Content-Type': 'text/html;charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(
        `<!doctype html><meta name="viewport" content="width=device-width"><title>Titan · Closed beta</title><body style="background:#051322;color:#9befff;font:18px system-ui;margin:10%"><h1>TITAN / Closed beta</h1><form><label>Individual invitation <input required autocomplete="off" type="password"></label> <button>Enter beta</button><p role="alert"></p></form><script>document.querySelector('form').onsubmit=async e=>{e.preventDefault();const r=await fetch('/join',{method:'POST',body:JSON.stringify({code:document.querySelector('input').value.trim()})});if(r.ok)location.reload();else document.querySelector('p').textContent=(await r.json()).error}</script>`,
      );
      return;
    }
    if (['/api/challenge', '/api/login', '/api/mint', '/api/weekly'].includes(path))
      return send(403, { error: 'Disabled in beta' });
    if (path === '/api/report' && req.method === 'POST') {
      const d = await body(req);
      const fields = {
        task: ['A', 'B', 'C', 'D'],
        result: ['Done', 'Stopped', 'Blocked'],
        help: ['None', 'Hint', 'Guided'],
        device: ['Mobile', 'Desktop', 'Tablet'],
        severity: ['Minor', 'Major', 'Blocking', 'Privacy or loss'],
        issue: ['Navigation', 'Readability', 'Loading', 'Saving', 'Group', 'Other'],
      };
      if (
        d.consent !== true ||
        !Number.isInteger(d.seconds) ||
        d.seconds < 0 ||
        d.seconds > 7200 ||
        Object.keys(fields).some((k) => !fields[k].includes(d[k]))
      )
        return send(400, { error: 'Check consent and report fields' });
      clean();
      sql('INSERT INTO reports VALUES(?,?,?)').run(
        pass.id,
        Date.now(),
        JSON.stringify(
          Object.fromEntries([...Object.keys(fields), 'seconds', 'consent'].map((k) => [k, d[k]])),
        ),
      );
      return send(200, { id: pass.id });
    }
    return 'beta:' + pass.id;
  }
  return { admin, gate, clean };
}
if (pathToFileURL(process.argv[1]).href === import.meta.url)
  console.log(beta(process.env.BETA_DIR || 'data').admin(...process.argv.slice(2)));
