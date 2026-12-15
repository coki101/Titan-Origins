import test from 'node:test';
import assert from 'node:assert/strict';
import { period, position, system } from '../public/system.mjs';
import { generate, design } from '../public/model.mjs';
test('Kepler year and satellite periods use parent mass', () => {
  assert.ok(Math.abs(period(149597870.7, 1.989e30) - 365.25) < 0.1);
  assert.ok(Math.abs(system('SOL')[4].period - 15.95) < 0.1);
  assert.ok(Math.abs(system('TRAPPIST-1')[1].period - 6.1) < 0.05);
});
test('Deterministic rotations and orbits close without radial drift', () => {
  for (const seed of [
    'SOL',
    'SATURN',
    'Kepler-186',
    'Proxima Cen',
    'LHS 1140',
    'TRAPPIST-1',
    'TO-1028',
    'A123',
  ]) {
    const bodies = system(seed);
    assert.deepEqual(bodies, system(seed));
    for (const b of bodies.slice(1)) {
      assert.ok(b.mass > 0 && b.gravity > 0 && b.period > 0);
      const p = position(b, 0),
        q = position(b, b.period);
      assert.ok(Math.hypot(...p.map((x, i) => x - q[i])) < 1e-8);
      assert.ok(Math.abs(Math.hypot(...position(b, 195)) - b.orbit) < 1e-8);
      if (b.parent) assert.equal(b.day, b.period * 24);
    }
  }
});
test('Builder settings survive seed reload and remain within bounds', () => {
  const seed = 'BUILD~110~125~299~80~65~2~1~demo';
  const a = system(seed)[3];
  assert.equal(a.radius, 7008);
  assert.equal(a.gravity, 1.25);
  assert.equal(a.water, 80);
  assert.equal(a.temperature, 299);
  assert.equal(a.rings, true);
  assert.equal(a.habitability, generate(seed).habitability);
  assert.notEqual(a.temperature, system(seed, 1)[3].temperature);
  assert.equal(design(seed.replace('110', '-1')), null);
  assert.equal(system('TO-1028')[3].habitability, 81);
});

test('Catalog IDs, orbital parents and physical parameters', () => {
  for (const [seed, count] of Object.entries({
    SOL: 14,
    SATURN: 9,
    'TRAPPIST-1': 8,
    'Kepler-186': 6,
    'Proxima Cen': 3,
    'LHS 1140': 3,
  })) {
    const bodies = system(seed);
    assert.equal(bodies.length, count);
    for (const [i, b] of bodies.entries()) {
      assert.equal(b.id, i);
      if (i) assert.ok(b.parent < i);
      for (const k of ['temperature', 'radius', 'gravity', 'mass', 'day'])
        assert.ok(b[k] > 0 && Number.isFinite(b[k]), b.name + ' ' + k);
    }
  }
  assert.equal(system('TRAPPIST-1')[3].name, 'TRAPPIST-1c');
});
test('System seed reproduces stellar mass, orbital scale and selected moon count', () => {
  for (const n of [0, 1, 2]) {
    const key = 'BUILD~110~125~299~80~65~2~1~demo:0.6:1.35:' + n;
    const a = system(key);
    assert.deepEqual(a, system(key));
    assert.equal(a.length, 7 + n);
    assert.equal(a[0].mass, 0.6 * 1.989e30);
    assert.ok(a[3].distance > 1.2 * 149597870);
    assert.equal(a[3].period, period(a[3].distance, a[0].mass));
  }
});
