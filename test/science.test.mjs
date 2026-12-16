import test from 'node:test';
import assert from 'node:assert/strict';
import { climate, csv, orbits, AU, applyOrbit } from '../public/science.mjs';
import { system, position, hosts } from '../public/system.mjs';
test('climate CSV is reproducible and neutralizes formula text', () => {
  const rows = climate(1361, 33, 30, 60);
  assert.ok(rows[1].temp_K < rows[0].temp_K);
  assert.equal(climate(1361, 33, 99, 99)[0].delta_B_A_K, 0);
  assert.ok(climate(1, 0, 0, 99)[1].temp_K > 0);
  for (const x of [NaN, Infinity, -1, 100, '30']) assert.throws(() => climate(1, 0, x, 0));
  assert.throws(() => climate(0, 0, 0, 0));
  assert.match(csv({ seed: '=x', name: '"A,B"', rev: 0 }, rows), /"'=x"/);
  const [_, a, b] = csv({ seed: 'SOL', name: 'Earth', rev: 0 }, rows).trim().split('\r\n');
  for (const row of [a, b]) {
    const [f, x, h, k, c] = row.split(',').slice(4, 9).map(Number);
    assert.equal(k, ((f * (1 - x / 100)) / (4 * 5.670374419e-8)) ** 0.25 + h);
    assert.equal(c, k - 273.15);
  }
});
test('orbital edits preserve phase, satellites and independent planets', () => {
  const a = system('demo'),
    b = orbits('demo', 0, { 3: (a[3].distance * 2) / AU });
  assert.ok(Math.abs(b[3].period / a[3].period - Math.sqrt(8)) < 1e-10);
  for (const p of a) if (p.id !== 3) assert.deepEqual(p, b[p.id]);
  const p = a[3],
    before = position(p, 115)[0] / p.orbit;
  p.line = { scale: { setScalar() {} } };
  applyOrbit(p, b[3], 115);
  assert.ok(Math.abs(position(p, 115)[0] / p.orbit - before) < 1e-10);
  for (const x of [NaN, null, Infinity, -1, 0, 0.001, a[4].distance / AU])
    assert.throws(() => orbits('demo', 0, { 3: x }));
  assert.throws(() => orbits('demo', 0, { 7: 1 }));
  for (const seed of hosts) assert.deepEqual(orbits(seed, 0, {}), system(seed));
});
