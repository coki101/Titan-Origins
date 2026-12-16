import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { research } from '../research.mjs';
import { beta } from '../beta.mjs';
import { system, position } from '../public/system.mjs';
import { climate, csv, orbits, applyOrbit, AU } from '../public/science.mjs';
test('Shared energy balance and unrounded CSV', () => {
  const rows = climate(1361, 33, 30, 60);
  assert.equal(rows[0].K.toFixed(2), '287.58');
  assert.ok(rows[1].K < rows[0].K);
  for (const line of csv(rows, 'Test', 'SOL', 0).trim().split('\n').slice(1)) {
    const [f, a, h, k, c, delta] = line.split(',').slice(4, 10).map(Number);
    assert.equal(k, ((f * (1 - a / 100)) / (4 * 5.670374419e-8)) ** 0.25 + h);
    assert.equal(c, k - 273.15);
    assert.equal(delta, rows[1].K - rows[0].K);
  }
  for (const v of [0, 99]) assert.equal(climate(1, 0, v, v)[0].delta_B_A_K, 0);
  for (const v of [-1, 100, NaN, Infinity, '', null]) assert.throws(() => climate(1361, 33, v));
  assert.throws(() => climate(0, 0, 1));
  assert.throws(() => climate(1, -1, 1));
  assert.ok(csv(rows, '=a"b', ' +bad', 0).includes(`"'=a""b","' +bad"`));
});
test('Circular orbits preserve phase, satellites and legacy systems', () => {
  const original = system('Legacy', 2),
    p = original[3],
    newAU = (2 * p.distance) / AU;
  const next = orbits('Legacy', 2, { 3: newAU });
  assert.ok(Math.abs(next[3].period / p.period - Math.sqrt(8)) < 1e-10);
  for (const b of original) if (b.id !== 3) assert.deepEqual(next[b.id], b);
  const angle = (b) => position(b, 129).map((x) => x / b.orbit);
  const before = angle(p);
  applyOrbit(p, next[3], 129);
  angle(p).forEach((x, i) => assert.ok(Math.abs(x - before[i]) < 1e-10));
  for (const au of [0, -1, 0.00001, NaN, Infinity, null, original[2].distance / AU])
    assert.throws(() => orbits('Legacy', 2, { 3: au }));
  assert.throws(() => orbits('Legacy', 2, { 7: 1 }));
  assert.equal(system('SOL')[3].distance, 9.54 * AU);
});
test('Expanded archive preserves destination identities', () => {
  for (const [seed, count] of [
    ['TOI-700', 5],
    ['GJ 1214', 2],
  ]) {
    const bodies = system(seed);
    assert.equal(bodies.length, count);
    for (const p of bodies.slice(1))
      assert.ok(p.distance > 0 && p.period > 0 && p.temperature > 0 && p.radius > 0);
  }
  assert.equal(system('TRAPPIST-1')[1].name, 'TRAPPIST-1e');
});
async function fixture() {
  const db = new DatabaseSync(':memory:');
  const handle = await research((sql, args = [], read) =>
    read ? db.prepare(sql).all(...args) : db.prepare(sql).run(...args),
  );
  return (cmd, d = {}, owner = 'A') => handle(cmd, owner, d, (status, data) => ({ status, data }));
}
test('Private append-only history rejects stale writes and foreign IDs', async () => {
  const api = await fixture(),
    base = { seed: 'Legacy', rev: 0 };
  const {
    data: [zero],
  } = await api('versions', base);
  const edit = { ...base, project: zero.project, parent: 0, planet: 3, au: 2 };
  assert.equal((await api('edit', edit, 'B')).status, 409);
  assert.equal((await api('edit', { ...edit, au: 0 })).status, 400);
  const statuses = await Promise.all([api('edit', edit), api('edit', edit)]);
  assert.deepEqual(statuses.map((x) => x.status).sort(), [200, 409]);
  await api('edit', { ...edit, parent: 1, au: 3 });
  const { data } = await api('edit', { ...edit, parent: 2, restore: 0 });
  assert.deepEqual(
    data.map((x) => x.changes),
    [{}, { 3: 2 }, { 3: 3 }, {}],
  );
  assert.equal((await api('versions', base, 'B')).data.length, 1);
});
test('Snapshot excludes notes and enforces guide, transfer and revocation', async () => {
  const api = await fixture();
  const {
    data: { id },
  } = await api('share', {
    title: 'Pair',
    stops: [
      { seed: 'SOL', id: 4, note: 'secret' },
      { seed: 'TRAPPIST-1', id: 1 },
    ],
  });
  await api('book', { step: 1, note: 'secret' });
  assert.equal((await api('book', {}, 'B')).data.note, '');
  assert.ok(!JSON.stringify(await api('room', { id }, 'B')).includes('secret'));
  assert.equal((await api('room', { id, index: 1 }, 'B')).status, 403);
  assert.equal((await api('room', { id, index: 1 })).data.present, 2);
  await api('room', { id, leave: true });
  assert.equal((await api('room', { id }, 'B')).data.guide, true);
  assert.equal((await api('revoke', { id }, 'B')).status, 403);
  await api('revoke', { id });
  assert.equal((await api('room', { id }, 'B')).status, 410);
});
test('Invitation expiration, enrollment, shutdown and report minimization', async () => {
  const { gate, admin } = beta(mkdtempSync(join(tmpdir(), 'beta-')));
  let cookie = '';
  const request = (path, body) =>
    gate(
      { method: 'POST', headers: { cookie } },
      { setHeader: (_, v) => (cookie = v) },
      path,
      (status) => status,
      () => body,
    );
  const invite = admin('invite', 0.00001);
  await new Promise((resolve) => setTimeout(resolve, 10));
  assert.equal(await request('/join', invite), 403);
  const live = admin('invite');
  admin('close');
  assert.equal(await request('/join', live), 403);
  admin('open');
  assert.equal(await request('/join', live), 200);
  admin('close');
  assert.equal(await request('/api/mode'), 'beta:' + live.id);
  const report = {
    task: 'B',
    seconds: 40,
    result: 'Done',
    help: 'None',
    severity: 'Minor',
    issue: 'Saving',
    device: 'Mobile',
    note: 'secret',
  };
  assert.equal(await request('/api/report', report), 400);
  assert.equal(await request('/api/report', { ...report, consent: true }), 200);
  assert.ok(!admin('reports')[0].data.includes('secret'));
  admin('erase', live.id);
  assert.equal(admin('reports').length, 0);
  admin('off');
  assert.equal(await request('/api/mode'), 503);
  admin('on');
  admin('revoke', live.id);
  assert.equal(await request('/api/mode'), 403);
});
test('Expired snapshots and removed destinations cannot be opened', async () => {
  const db = new DatabaseSync(':memory:');
  const handle = await research((sql, args = [], read) =>
    read ? db.prepare(sql).all(...args) : db.prepare(sql).run(...args),
  );
  for (const [id, expires, seed] of [
    ['expired', Date.now() - 1, 'SOL'],
    ['removed', Date.now() + 60000, 'Unknown'],
  ]) {
    db.prepare('INSERT INTO itineraries VALUES(?,?,?)').run(
      id,
      'A',
      JSON.stringify({ id, expires, stops: [{ seed, id: 1 }] }),
    );
    assert.equal(await handle('room', 'B', { id }, (status) => status), 410);
  }
});
