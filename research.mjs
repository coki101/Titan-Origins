import { createHash, randomBytes } from 'node:crypto';
import { hosts, system } from './public/system.mjs';
import { orbits } from './public/science.mjs';
export const hash = (s) => createHash('sha256').update(s).digest('hex');
const key = () => randomBytes(24).toString('hex');
const present = new Map();
export async function research(query) {
  await query(
    'CREATE TABLE IF NOT EXISTS flight_log (owner TEXT, project TEXT, version INTEGER, data TEXT NOT NULL, PRIMARY KEY(owner,project,version))',
  );
  await query(
    'CREATE TABLE IF NOT EXISTS journeys (id TEXT PRIMARY KEY, creator TEXT, guide TEXT, step INTEGER, expires BIGINT, route TEXT)',
  );
  await query(
    'CREATE TABLE IF NOT EXISTS journals (owner TEXT, route TEXT, data TEXT NOT NULL, PRIMARY KEY(owner,route))',
  );
  return async (op, x, owner, send, beta) => {
    if (!owner) return send(401, { error: 'Sign in with Phantom or use your beta invitation.' });
    const ok = (data) => send(200, data),
      fail = (error, status = 400) => send(status, { error });
    const rows = (sql, args) => query(sql, args, true);
    if (op === 'projects') {
      const list = await rows('SELECT data FROM flight_log WHERE owner=? AND version=0', [owner]);
      return ok(list.map((r) => JSON.parse(r.data)));
    }
    if (op === 'history' || op === 'save') {
      const { seed, rev } = x;
      if (
        typeof seed !== 'string' ||
        !seed.length ||
        seed.length > 80 ||
        !Number.isInteger(rev) ||
        rev < 0 ||
        rev > 10000
      )
        return fail('Invalid system');
      const project = hash(JSON.stringify([seed, rev]));
      const base = {
        seed,
        rev,
        project,
        version: 0,
        parent: null,
        at: new Date().toISOString(),
        changes: {},
      };
      const history = async () =>
        (
          await rows('SELECT data FROM flight_log WHERE owner=? AND project=? ORDER BY version', [
            owner,
            project,
          ])
        ).map((r) => JSON.parse(r.data));
      const list = await history();
      if (op === 'history') return ok(list.length ? list : [base]);
      if (x.parent !== list.length - 1 && !(list.length === 0 && x.parent === 0))
        return fail('Newer version exists. Reopen history. Draft kept.', 409);
      const source = x.restore === undefined ? null : list[x.restore];
      if (x.restore !== undefined && (!Number.isInteger(x.restore) || !source))
        return fail('Unknown version');
      const changes = source ? source.changes : x.changes;
      try {
        orbits(seed, rev, changes);
      } catch (e) {
        return fail(e.message);
      }
      const insert = (v) =>
        rows('INSERT INTO flight_log VALUES (?,?,?,?) ON CONFLICT DO NOTHING RETURNING version', [
          owner,
          project,
          v.version,
          JSON.stringify(v),
        ]);
      if (!list.length) await insert(base);
      const result = await insert({
        ...base,
        version: x.parent + 1,
        parent: x.parent,
        restore: x.restore,
        changes,
      });
      if (!result.length) return fail('Version conflict. Reopen history.', 409);
      return ok(await history());
    }
    if (op === 'report' && beta) {
      const options = [
        ['A', 'B', 'C', 'D'],
        ['complete', 'blocked', 'abandoned'],
        ['none', 'hint', 'guided'],
        ['phone', 'desktop', 'tablet'],
        ['low', 'medium', 'high', 'critical'],
        ['navigation', 'reading', 'saving', 'privacy', 'graphics', 'connection', 'other'],
      ];
      if (
        x.consent !== true ||
        !Number.isInteger(x.seconds) ||
        x.seconds < 0 ||
        x.seconds > 7200 ||
        !Array.isArray(x.answers) ||
        x.answers.length !== options.length ||
        options.some((o, i) => !o.includes(x.answers[i]))
      )
        return fail('Consent and valid fields required');
      await query('INSERT INTO reports VALUES (?,?,?)', [
        owner,
        Date.now(),
        JSON.stringify([x.seconds, ...x.answers]),
      ]);
      return ok({ saved: true });
    }
    if (op === 'journal') {
      const route = x.id || 'origins';
      if (typeof route !== 'string' || !/^([a-f0-9]{48}|origins)$/.test(route))
        return fail('Invalid journal');
      if (x.note !== undefined) {
        if (
          typeof x.note !== 'string' ||
          x.note.length > 1500 ||
          !Number.isInteger(x.stage) ||
          x.stage < 0 ||
          x.stage > 30
        )
          return fail('Check observation');
        await query(
          'INSERT INTO journals VALUES (?,?,?) ON CONFLICT(owner,route) DO UPDATE SET data=excluded.data',
          [owner, route, JSON.stringify({ note: x.note, stage: x.stage })],
        );
      }
      const [row] = await rows('SELECT data FROM journals WHERE owner=? AND route=?', [owner, route]);
      return ok(row ? JSON.parse(row.data) : { note: '', stage: 0 });
    }
    const valid = (s) =>
      s && hosts.includes(s.seed) && Number.isInteger(s.id) && system(s.seed)[s.id]?.name === s.name;
    if (op === 'routes')
      return ok(
        (await rows('SELECT id, route FROM journeys WHERE creator=? AND expires>?', [owner, Date.now()])).map(
          (r) => ({ id: r.id, title: JSON.parse(r.route).title }),
        ),
      );
    if (op === 'share') {
      if (
        typeof x.title !== 'string' ||
        !x.title.trim() ||
        x.title.length > 80 ||
        !Array.isArray(x.stops) ||
        !x.stops.length ||
        x.stops.length > 30 ||
        !x.stops.every(valid)
      )
        return fail('Choose 1–30 catalog stops and a title.');
      const id = key(),
        route = {
          title: x.title,
          stops: x.stops.map(({ seed, id, name }) => ({ seed, id, name })),
          created: new Date().toISOString(),
        };
      await query('INSERT INTO journeys VALUES (?,?,?,?,?,?)', [
        id,
        owner,
        owner,
        0,
        Date.now() + 604800000,
        JSON.stringify(route),
      ]);
      return ok({ id });
    }
    if (!['room', 'revoke', 'next', 'transfer', 'leave'].includes(op) || typeof x.id !== 'string')
      return fail('Unknown action');
    const [r] = await rows('SELECT * FROM journeys WHERE id=? AND expires>?', [x.id, Date.now()]);
    if (!r) return fail('Invitation expired or revoked.', 410);
    if (op === 'revoke') {
      if (r.creator !== owner) return fail('Creator only', 403);
      await query('DELETE FROM journeys WHERE id=?', [x.id]);
      present.delete(x.id);
      return ok({});
    }
    const route = JSON.parse(r.route);
    if (!route.stops.every(valid)) return fail('Destination unavailable.', 410);
    const now = Date.now();
    for (const [id, m] of present) {
      for (const [u, t] of m) if (now - t > 15000) m.delete(u);
      if (!m.size) present.delete(id);
    }
    const members = present.get(x.id) || new Map();
    present.set(x.id, members);
    if (op === 'leave') {
      members.delete(owner);
      return ok({});
    }
    members.set(owner, now);
    if (op !== 'room' && r.guide !== owner) return fail('Guide only', 403);
    if (op === 'next') {
      if (!Number.isInteger(x.step) || x.step < 0 || x.step >= route.stops.length)
        return fail('Invalid stop');
      await query('UPDATE journeys SET step=? WHERE id=? AND guide=?', [x.step, x.id, owner]);
      r.step = x.step;
    }
    if (op === 'transfer') {
      const other = [...members.keys()].find((u) => u !== owner);
      if (!other) return fail('No other explorer online');
      await query('UPDATE journeys SET guide=? WHERE id=? AND guide=?', [other, x.id, owner]);
      r.guide = other;
    }
    return ok({
      ...route,
      expires: Number(r.expires),
      step: r.step,
      guide: r.guide === owner,
      creator: r.creator === owner,
      online: members.size,
      hasGuide: members.has(r.guide),
    });
  };
}
