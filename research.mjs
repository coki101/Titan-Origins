import { createHash, randomBytes } from 'node:crypto';
import { hosts, system } from './public/system.mjs';
import { orbits, AU } from './public/science.mjs';
const hash = (v) => createHash('sha256').update(JSON.stringify(v)).digest('hex');
const key = () => randomBytes(24).toString('hex');
export async function research(query) {
  await query(
    'CREATE TABLE IF NOT EXISTS orbit_history (project TEXT, version INTEGER, owner TEXT NOT NULL, data TEXT NOT NULL, PRIMARY KEY(project,version))',
  );
  await query('CREATE TABLE IF NOT EXISTS fieldbooks (owner TEXT PRIMARY KEY, data TEXT NOT NULL)');
  await query(
    'CREATE TABLE IF NOT EXISTS itineraries (id TEXT PRIMARY KEY, owner TEXT NOT NULL, data TEXT NOT NULL)',
  );
  const rooms = new Map();
  setInterval(() => {
    for (const [id, r] of rooms) if (r.expires <= Date.now()) rooms.delete(id);
  }, 60000).unref();
  const read = async (sql, args) => (await query(sql, args, true)).map((r) => JSON.parse(r.data));
  return async function handle(action, owner, d, send) {
    if (!owner) return send(401, { error: 'Connect Phantom or sign into the beta.' });
    const ok = (data) => send(200, data),
      fail = (error, status = 400) => send(status, { error });
    if (action === 'projects')
      return ok(await read('SELECT data FROM orbit_history WHERE owner=? AND version=0', [owner]));
    if (action === 'versions' || action === 'edit') {
      const { seed, rev } = d;
      if (
        typeof seed !== 'string' ||
        !seed.length ||
        seed.length > 80 ||
        !Number.isInteger(rev) ||
        rev < 0 ||
        rev > 10000
      )
        return fail('Invalid system');
      const project = hash([owner, seed, rev]);
      const list = () =>
        read('SELECT data FROM orbit_history WHERE project=? AND owner=? ORDER BY version', [project, owner]);
      const history = await list();
      const initial = {
        seed,
        rev,
        project,
        version: 0,
        parent: null,
        date: new Date().toISOString(),
        changes: {},
        diff: [],
      };
      if (!history.length) history.push(initial);
      if (action === 'versions') return ok(history);
      const last = history.at(-1);
      if (d.project !== project || d.parent !== last.version)
        return fail('Version conflict. Reopen to refresh. Your draft is still here.', 409);
      const restore = d.restore;
      if (restore !== undefined && (!Number.isInteger(restore) || !history[restore]))
        return fail('Unknown version');
      const changes =
        restore === undefined ? { ...last.changes, [d.planet]: d.au } : history[restore].changes;
      let after;
      try {
        after = orbits(seed, rev, changes);
      } catch (e) {
        return fail(e.message);
      }
      const before = orbits(seed, rev, last.changes);
      const diff = after
        .filter((p) => p.distance !== before[p.id].distance)
        .map((p) => ({ name: p.name, from: before[p.id].distance / AU, to: p.distance / AU }));
      if (!diff.length) return fail('No changes to save.');
      const next = { ...initial, version: last.version + 1, parent: last.version, restore, changes, diff };
      const insert = (v) =>
        query(
          'INSERT INTO orbit_history(project,version,owner,data) VALUES(?,?,?,?) ON CONFLICT(project,version) DO NOTHING RETURNING version',
          [project, v.version, owner, JSON.stringify(v)],
          true,
        );
      if (!last.version) await insert(initial);
      if (!(await insert(next)).length) return fail('Version conflict. Reopen to refresh.', 409);
      return ok(await list());
    }
    if (action === 'book') {
      if (d.note !== undefined) {
        if (typeof d.note !== 'string' || d.note.length > 1200 || ![0, 1, 2].includes(d.step))
          return fail('Invalid observation');
        await query(
          'INSERT INTO fieldbooks(owner,data) VALUES(?,?) ON CONFLICT(owner) DO UPDATE SET data=excluded.data',
          [owner, JSON.stringify({ note: d.note, step: d.step })],
        );
      }
      return ok(
        (await read('SELECT data FROM fieldbooks WHERE owner=?', [owner]))[0] ?? { step: 0, note: '' },
      );
    }
    if (action === 'links') return ok(await read('SELECT data FROM itineraries WHERE owner=?', [owner]));
    const valid = (s) => hosts.includes(s?.seed) && Number.isInteger(s.id) && !!system(s.seed)[s.id];
    if (action === 'share') {
      if (
        typeof d.title !== 'string' ||
        !d.title.trim() ||
        d.title.length > 80 ||
        !Array.isArray(d.stops) ||
        !d.stops.length ||
        d.stops.length > 24 ||
        !d.stops.every(valid)
      )
        return fail('Choose a title and 1–24 catalog stops.');
      const route = {
        id: key(),
        title: d.title,
        stops: d.stops.map(({ seed, id }) => ({ seed, id })),
        expires: Date.now() + 7 * 86400000,
      };
      await query('INSERT INTO itineraries VALUES(?,?,?)', [route.id, owner, JSON.stringify(route)]);
      return ok(route);
    }
    if (action === 'revoke') {
      const rows = await query(
        'DELETE FROM itineraries WHERE id=? AND owner=? RETURNING id',
        [d.id, owner],
        true,
      );
      if (!rows.length) return fail('Only the author can revoke.', 403);
      rooms.delete(d.id);
      return ok({});
    }
    if (action !== 'room') return fail('Unknown command');
    const [row] = await query('SELECT owner,data FROM itineraries WHERE id=?', [d.id], true);
    if (!row) return fail('Link unavailable or revoked.', 410);
    const route = JSON.parse(row.data);
    if (route.expires <= Date.now()) return fail('Link expired.', 410);
    if (!route.stops.every(valid)) return fail('A destination is no longer available.', 410);
    const room = rooms.get(d.id) ?? {
      guide: row.owner,
      expires: route.expires,
      index: 0,
      members: new Map(),
    };
    rooms.set(d.id, room);
    for (const [member, time] of room.members)
      if (Date.now() - time > 18000) {
        room.members.delete(member);
        if (member === room.guide) room.guide = room.members.keys().next().value ?? row.owner;
      }
    if (d.leave) {
      room.members.delete(owner);
      if (room.guide === owner) room.guide = room.members.keys().next().value ?? row.owner;
      return ok({});
    }
    room.members.set(owner, Date.now());
    if (d.index !== undefined) {
      if (owner !== room.guide) return fail('Guide only.', 403);
      if (!Number.isInteger(d.index) || !route.stops[d.index]) return fail('Invalid stop');
      room.index = d.index;
    }
    return ok({ ...route, index: room.index, guide: room.guide === owner, present: room.members.size });
  };
}
