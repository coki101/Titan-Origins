import { advisor } from './crew.mjs';
import { WebSocketServer } from 'ws';
import { createHash, randomBytes } from 'node:crypto';
import { destination } from './public/field.mjs';
import { expedition, recruit, act, move, evolve, work } from './simulation.mjs';
const digest = (s) => createHash('sha256').update(s).digest('hex');
const cookie = (req) => req.headers.cookie?.match(/(?:^|; *)titanPilot=([a-f0-9]{64})(?:;|$)/)?.[1];
export function pilot(req, res, origin) {
  if (!cookie(req))
    res.setHeader(
      'Set-Cookie',
      'titanPilot=' +
        randomBytes(32).toString('hex') +
        '; Path=/; Max-Age=31536000; SameSite=Strict; HttpOnly' +
        (origin.startsWith('https:') ? '; Secure' : ''),
    );
}
export async function living(server, query, origin) {
  await query('CREATE TABLE IF NOT EXISTS living_rooms (id TEXT PRIMARY KEY, snapshot TEXT NOT NULL)');
  // Bound anonymous room growth on the single-instance beta service.
  const known = new Set((await query('SELECT id FROM living_rooms', [], true)).map((row) => row.id));
  let newGuests = 0,
    newRooms = 0;
  setInterval(() => {
    newGuests = 0;
    newRooms = 0;
  }, 60000).unref();
  const talk = advisor(),
    rooms = new Map(),
    ws = new WebSocketServer({ noServer: true, maxPayload: 1024 });
  function room(b) {
    if (!rooms.has(b.key)) {
      const pending = query('SELECT snapshot FROM living_rooms WHERE id=?', [b.key], true).then((rows) => {
        const w = rows.length ? JSON.parse(rows[0].snapshot) : expedition(b);
        evolve(w, b, Date.now());
        return { b, w, clients: new Map(), tail: Promise.resolve() };
      });
      rooms.set(b.key, pending);
      pending.catch(() => rooms.delete(b.key));
    }
    return rooms.get(b.key);
  }
  function save(r) {
    const data = JSON.stringify(r.w);
    const saved = r.tail.then(() =>
      query(
        'INSERT INTO living_rooms(id,snapshot) VALUES (?,?) ON CONFLICT(id) DO UPDATE SET snapshot=excluded.snapshot',
        [r.b.key, data],
      ),
    );
    r.tail = saved.catch((e) => console.error('Expedition save failed', e.code));
    return saved;
  }
  server.on('upgrade', (req, socket, head) => {
    let u;
    try {
      u = new URL(req.url, origin);
    } catch {
      return socket.destroy();
    }
    const q = u.searchParams;
    if (!cookie(req) || req.headers.origin !== origin) return socket.destroy();
    const b = destination(q.get('seed'), Number(q.get('id')), Number(q.get('rev')));
    if (u.pathname !== '/live' || !b || ws.clients.size >= 128 || (!rooms.has(b.key) && rooms.size >= 64))
      return socket.destroy();
    ws.handleUpgrade(req, socket, head, (s) => join(s, b, digest(cookie(req))).catch(() => s.close(1011)));
  });
  async function join(s, b, id) {
    s.on('error', () => s.terminate());
    if (!known.has(b.key)) {
      if (newRooms >= 20 || known.size >= 2048) return s.close(1013);
      newRooms++;
      known.add(b.key);
    }
    const r = await room(b);
    if (s.readyState !== 1) return;
    const { clients, w } = r;
    if (!w.players[id]) {
      if (newGuests >= 60 || Object.keys(w.players).length >= 256) return s.close(1013);
      newGuests++;
    }
    clients.get(id)?.s.close(4001);
    const p = (w.players[id] ??= recruit());
    evolve(w, b, Date.now());
    const c = { s, p, tag: digest(id + b.key).slice(0, 6), input: [0, 0, false], last: 0 };
    clients.set(id, c);
    const send = (data) => {
      if (s.readyState === 1 && s.bufferedAmount < 200000) s.send(JSON.stringify(data));
    };
    c.send = send;
    send({ hello: c.tag, ai: !!talk });
    s.on('pong', () => (c.missed = false));
    let start = 0,
      n = 0,
      lastSave = 0,
      lastChat = 0,
      lastAction = 0,
      credits = 4;
    s.on('message', (raw) => {
      if (clients.get(id) !== c) return;
      const now = Date.now();
      if (now - start >= 1000) {
        n = 0;
        start = now;
      }
      if (++n > 40) return s.close(1008);
      let m;
      try {
        m = JSON.parse(raw.toString());
      } catch {
        return s.close(1008);
      }
      if (typeof m?.op !== 'string') return;
      if (m.op === 'input') {
        if ([-1, 0, 1].includes(m.drive) && [-1, 0, 1].includes(m.turn)) {
          c.input = [m.drive, m.turn, m.boost === true];
          c.last = now;
        }
        return;
      }
      credits = Math.min(4, credits + (now - lastAction) / 120);
      lastAction = now;
      if (credits < 1) return send({ note: 'Slow down' });
      credits--;
      if (m.op === 'talk' && talk) return talk(w, p, m.text).then((note) => send({ note }));
      if (m.op === 'save' && now - lastSave < 1500) return send({ note: 'Wait before saving again' });
      if (m.op === 'save') lastSave = now;
      if (m.op === 'save')
        return save(r).then(
          () => send({ note: 'Progress saved' }),
          () => send({ note: 'Save failed' }),
        );
      if (m.op === 'chat' && typeof m.text === 'string') {
        if (now - lastChat < 1000) return send({ note: 'Wait before sending another message' });
        lastChat = now;
        for (const other of clients.values()) {
          other.send({ chat: c.tag + ' · ' + m.text.slice(0, 150) });
          if (clients.size > 1 && !other.p.done.includes(8)) other.p.done.push(8);
        }
        return;
      }
      send({ note: act(w, b, p, m.op, m.type) });
    });
    s.on('close', () => {
      if (clients.get(id) !== c) return;
      clients.delete(id);
      save(r).catch(() => {});
    });
  }
  let tick = 0;
  setInterval(() => {
    tick++;
    for (const [key, pending] of rooms)
      pending
        .then((r) => {
          const { clients, w, b } = r;
          if (!clients.size) {
            if (!r.idle) r.idle = Date.now();
            if (Date.now() - r.idle > 15000 && !r.evicting) {
              r.evicting = true;
              save(r)
                .then(() => {
                  if (!clients.size && rooms.get(key) === pending) rooms.delete(key);
                })
                .catch(() => {})
                .finally(() => (r.evicting = false));
            }
            return;
          }
          r.idle = 0;
          evolve(w, b, Date.now());
          work(w, 0.05);
          const peers = [];
          for (const c of clients.values()) {
            if (tick % 400 === 0 && c.s.readyState === 1) {
              if (c.missed) {
                c.s.terminate();
                continue;
              }
              c.missed = true;
              c.s.ping();
            }
            const p = c.p;
            move(w, b, p, Date.now() - c.last < 350 ? c.input : [0, 0, false], 0.05);
            const { x, z, mode, yaw, jump, speed } = p;
            peers.push({ x, z, mode, yaw, jump, speed, tag: c.tag });
          }
          if (tick % 2 === 0) {
            const { players, ...world } = w;
            for (const c of clients.values()) c.send({ world, peers, p: c.p });
          }
          if (tick % 100 === 0) save(r).catch(() => {});
        })
        .catch(() => console.error('Room tick failed'));
  }, 50).unref();
}
