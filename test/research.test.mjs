import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { research } from '../research.mjs';
import { setup } from '../beta.mjs';
async function fixture() {
  const db = new DatabaseSync(':memory:');
  setup(db);
  const api = await research((sql, args = [], read) => db.prepare(sql)[read ? 'all' : 'run'](...args));
  return {
    db,
    call: (action, data = {}, owner = 'A') =>
      api(action, data, owner, (status, data) => ({ status, data }), true),
  };
}
test('legacy generation, concurrent writes, restoration and owner scope', async () => {
  const { call } = await fixture(),
    source = { seed: 'demo', rev: 7 },
    x = { ...source, parent: 0, changes: { 3: 2 } };
  assert.equal((await call('history', source, null)).status, 401);
  for (const changes of [{ 3: 0 }, { 3: -1 }, { 3: NaN }, { 7: 1 }, { 3: 1e-10 }])
    assert.equal((await call('save', { ...x, changes })).status, 400);
  const results = await Promise.all([call('save', x), call('save', x)]);
  assert.deepEqual(results.map((r) => r.status).sort(), [200, 409]);
  assert.equal((await call('history', source, 'B')).data.length, 1);
  await call('save', { ...x, parent: 1, changes: { 3: 2.5 } });
  const { data } = await call('save', { ...source, parent: 2, restore: 0 });
  assert.deepEqual(
    data.map((v) => v.changes),
    [{}, x.changes, { 3: 2.5 }, {}],
  );
  assert.equal(data[3].rev, 7);
});
test('links are snapshots, no private notes shared, expires and revokes', async () => {
  const { db, call } = await fixture();
  const route = { title: 'Route', stops: [{ seed: 'SOL', id: 4, name: 'Titan', note: 'hidden' }] };
  const { id } = (await call('share', route)).data;
  await call('journal', { id, note: 'secret', stage: 1 });
  assert.equal((await call('journal', { id, owner: 'A' }, 'B')).data.note, '');
  assert.equal((await call('room', { id }, 'B')).data.stops[0].note, undefined);
  assert.equal((await call('revoke', { id }, 'B')).status, 403);
  assert.equal((await call('next', { id, step: 0 }, 'B')).status, 403);
  await call('transfer', { id });
  assert.equal((await call('room', { id }, 'B')).data.guide, true);
  await call('revoke', { id });
  assert.equal((await call('room', { id })).status, 410);
  const r = await call('share', route);
  db.exec('UPDATE journeys SET expires=0');
  assert.equal((await call('room', r.data)).status, 410);
});
test('feedback requires consent and discards unrequested fields', async () => {
  const { db, call } = await fixture();
  const x = { seconds: 60, answers: ['B', 'blocked', 'none', 'phone', 'high', 'reading'], note: 'private' };
  assert.equal((await call('report', x)).status, 400);
  assert.equal((await call('report', { ...x, consent: true })).status, 200);
  assert.ok(!db.prepare('SELECT data FROM reports').get().data.includes('private'));
});
