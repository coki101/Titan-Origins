import test from 'node:test';
import assert from 'node:assert/strict';
import { destination, plans, deposits, height } from '../public/field.mjs';
import { act, evolve, expedition, move, recruit } from '../simulation.mjs';
const b = destination('SOL', 4, 0);
test('Catalog aliases share Titan, stars and giants cannot land', () => {
  assert.deepEqual(destination('SATURN', 2, 7), b);
  for (const id of [0, 2, 3, 11, 12, 100]) assert.equal(destination('SOL', id, 0), undefined);
  assert.equal(destination('seed', 5, 0), undefined);
  assert.deepEqual(deposits(b), deposits(destination('SOL', 4, 0)));
  assert.notEqual(height(b, 50, 12), height(destination('SOL', 1, 0), 50, 12));
});
test('Crew cannot extract twice from a shared vein or build with forged costs', () => {
  const w = expedition(b),
    a = recruit(),
    c = recruit();
  for (const p of [a, c]) {
    act(w, b, p, 'mine');
    assert.equal(p.ore, 0);
    p.mode = 'landed';
    act(w, b, p, 'exit');
  }
  w.nodes = [{ x: 0, z: -5 }];
  act(w, b, a, 'mine');
  act(w, b, c, 'mine');
  assert.equal(a.ore, 7);
  assert.equal(c.ore, 0);
  for (const type of [-1, 12, '0', {}, null]) act(w, b, a, 'build', type);
  assert.equal(w.buildings.length, 0);
  act(w, b, a, 'build', 0);
  act(w, b, a, 'build', 1);
  assert.equal(w.buildings.length, 1);
  assert.equal(a.ore, 4);
  act(w, b, a, 'upgrade');
  assert.equal(w.buildings[0].level, 2);
});
test('Offline shifts are bounded, deterministic and power gates operation', () => {
  const w = expedition(b, 0);
  w.buildings = plans.map((_, type) => ({ type, x: type * 5, z: 20, hp: 100, level: 1 }));
  evolve(w, b, 15000);
  assert.equal(w.buildings[1].online, true);
  assert.equal(w.buildings[11].online, false);
  const clone = structuredClone(w);
  evolve(w, b, 1e12);
  evolve(clone, b, 1e12);
  evolve(w, b, 1e12);
  assert.deepEqual(w, clone);
  assert.equal(w.cycles, 5761);
});
test('Movement is bounded by the server, buildings stop the rover', () => {
  const p = { ...recruit(), mode: 'rover', z: -3 },
    w = expedition(b);
  w.buildings.push({ x: 0, z: -6 });
  for (let i = 0; i < 500; i++) move(w, b, p, [1, 0, true], 0.05);
  assert.ok(p.z >= -4.15 && p.z < -3);
});

import { advisor } from '../crew.mjs';
test('Crew advice is opt-in, rate limited and cannot grant arbitrary resources', async () => {
  assert.equal(advisor({}), null);
  const w = expedition(b),
    p = { ...recruit(), mode: 'foot', z: -2.5 };
  const fake = async () => ({
    ok: true,
    json: async () => ({
      choices: [{ message: { content: JSON.stringify({ reply: 'Surveying', task: 'Survey', ore: 999 }) } }],
    }),
  });
  const talk = advisor(
    {
      CREW_URL: 'https://example.invalid',
      CREW_MODEL: 'fixture',
      CREW_KEY: 'test',
      CREW_CALLS_PER_HOUR: '1',
    },
    fake,
  );
  assert.match(await talk(w, p, 'Survey'), /Surveying/);
  assert.equal(w.ore, 0);
  assert.match(await talk(w, p, 'Survey'), /limit/);
});
