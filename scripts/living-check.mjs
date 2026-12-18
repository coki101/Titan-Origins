import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { WebSocket } from 'ws';
import assert from 'node:assert/strict';
import { setTimeout as wait } from 'node:timers/promises';
import { randomUUID } from 'node:crypto';
import { rmSync } from 'node:fs';
const port = process.env.TEST_DATABASE_URL ? '39763' : '39760',
  origin = 'http://127.0.0.1:' + port,
  file = randomUUID() + '.sqlite',
  seed = randomUUID();
const env = {
  ...process.env,
  PORT: port,
  TITAN_LOCAL: '1',
  APP_ORIGIN: origin,
  DATABASE_URL: process.env.TEST_DATABASE_URL || '',
  DB_PATH: file,
  RENDER: '',
  TITAN_BETA: '',
};
let child;
async function start() {
  child = spawn(process.execPath, ['server.mjs'], { env, stdio: 'inherit' });
  for (let i = 0; i < 80; i++) {
    await wait(100);
    if (child.exitCode !== null) throw Error('server failed');
    if (await fetch(origin + '/healthz').catch(() => false)) return;
  }
  throw Error('timeout');
}
async function stop() {
  if (child?.exitCode === null) {
    child.kill();
    await once(child, 'exit');
  }
}
async function until(fn) {
  for (let i = 0; i < 350; i++) {
    if (fn()) return;
    await wait(60);
  }
  throw Error(String(fn));
}
async function pilot(cookie) {
  cookie ??= (await fetch(origin + '/api/pilot', { method: 'POST', headers: { origin } })).headers
    .get('set-cookie')
    .split(';')[0];
  const s = new WebSocket(origin.replace('http', 'ws') + '/live?seed=' + seed + '&id=3&rev=0', {
    origin,
    headers: { cookie },
  });
  const state = {
    cookie,
    s,
    send: async (op, args = {}) => {
      await wait(160);
      s.send(JSON.stringify({ op, ...args }));
    },
  };
  s.on('message', (data) => Object.assign(state, JSON.parse(data)));
  await until(() => state.p);
  return state;
}
try {
  await start();
  assert.equal(
    (await fetch(origin + '/api/pilot', { method: 'POST', headers: { origin: 'https://example.org' } }))
      .status,
    403,
  );
  const a = await pilot(),
    b = await pilot();
  await until(() => a.peers.length === 2);
  await a.send('input', { drive: 400, turn: 0, x: 20, ore: 100 });
  await wait(200);
  assert.equal(a.p.alt, 160);
  assert.equal(a.p.ore, 0);
  await a.send('chat', { text: 'hello' });
  await until(() => b.chat?.endsWith('hello'));
  await a.send('auto');
  await until(() => a.p.mode === 'orbit');
  await a.send('dock');
  await until(() => a.p.mode === 'docked');
  await a.send('undock');
  await a.send('descend');
  await until(() => a.p.mode === 'landed');
  await a.send('exit');
  await a.send('input', { drive: 1, turn: 0 });
  await wait(240);
  await a.send('input', { drive: 0, turn: 0 });
  await a.send('drive');
  await until(() => a.p.mode === 'rover');
  await a.send('input', { drive: 1, turn: 0 });
  await until(() => a.p.z < -2.1);
  a.s.send(JSON.stringify({ op: 'input', drive: 0, turn: 0 }));
  await a.send('exit');
  await a.send('mine');
  await until(() => a.p.ore === 7);
  await a.send('rescue');
  await until(() => a.p.mode === 'landed');
  await a.send('exit');
  await a.send('assist');
  await until(() => a.p.ore === 6);
  await a.send('build', { type: 0 });
  await until(() => b.world.buildings.length === 1);
  await a.send('study');
  await until(() => b.world.science >= 3);
  await until(() => b.world.cycles > 0 && b.world.power > 0);
  await a.send('save');
  await until(() => a.note === 'Progress saved');
  console.log(
    '2 pilots, input validation, flight, EVA, rover, extraction, crew, construction, shift, research, save OK',
  );
  await stop();
  await start();
  const c = await pilot(a.cookie);
  assert.equal(c.p.ore, 3);
  assert.equal(c.world.buildings.length, 1);
  await c.send('board');
  await c.send('launch');
  await until(() => c.p.mode === 'orbit');
  assert.equal(c.p.done.length, 10);
  console.log('Restart and return to orbit OK', env.DATABASE_URL ? 'PostgreSQL' : 'SQLite');
} finally {
  await stop();
  rmSync(file, { force: true });
}
