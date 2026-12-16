import { system, period } from './system.mjs';
export const AU = 149597870.7;
export function climate(flux, heat, a, b) {
  if (
    ![flux, heat, a, b].every(Number.isFinite) ||
    flux <= 0 ||
    heat < 0 ||
    heat > 350 ||
    [a, b].some((x) => x < 0 || x > 99)
  )
    throw RangeError('Check climate inputs');
  const temperatures = [a, b].map((x) => ((flux * (1 - x / 100)) / (4 * 5.670374419e-8)) ** 0.25 + heat);
  if (!temperatures.every(Number.isFinite)) throw RangeError('Flux too high');
  return temperatures.map((k, i) => ({
    scenario: i ? 'B' : 'A',
    flux_W_m2: flux,
    albedo_pct: i ? b : a,
    greenhouse_K: heat,
    temp_K: k,
    temp_C: k - 273.15,
    delta_B_A_K: temperatures[1] - temperatures[0],
  }));
}
export function csv({ name, seed, rev }, rows) {
  const utc = new Date().toISOString();
  const data = rows.map((r) => ({
    world: name,
    system: seed,
    generation: rev,
    ...r,
    model: 'balance-v1',
    utc,
  }));
  const field = (v) =>
    typeof v === 'number'
      ? v
      : '"' + (/^[\s]*[=+@-]|^[\t\r\n]/.test(v) ? "'" : '') + v.replaceAll('"', '""') + '"';
  return (
    [Object.keys(data[0]).join(','), ...data.map((row) => Object.values(row).map(field).join(','))].join(
      '\r\n',
    ) + '\r\n'
  );
}
export function orbits(seed, rev, changes) {
  const all = system(seed, rev);
  if (!changes || Array.isArray(changes) || typeof changes !== 'object') throw Error('Invalid orbit set');
  const planets = all.filter((b) => b.id && !b.parent);
  for (const [key, au] of Object.entries(changes)) {
    const p = planets.find((b) => String(b.id) === key);
    if (!p || !Number.isFinite(au) || au <= 0 || au > 100)
      throw Error('Choose a planet and enter more than 0 and up to 100 AU.');
    const d = au * AU;
    p.orbit *= Math.sqrt(d / p.distance);
    p.distance = d;
    p.period = period(d, all[0].mass);
  }
  const extent = (p) =>
    Math.max(p.radius, ...all.filter((b) => b.parent === p.id).map((b) => b.distance + b.radius));
  for (const p of planets) {
    if (p.distance <= all[0].radius + extent(p)) throw Error('Orbit crosses the star.');
    if (planets.some((q) => q !== p && Math.abs(q.distance - p.distance) <= extent(q) + extent(p)))
      throw Error('Orbit overlaps a planet or its moons.');
  }
  return all;
}
export function applyOrbit(b, p, days) {
  b.phase += Math.PI * 2 * days * (1 / b.period - 1 / p.period);
  Object.assign(b, { distance: p.distance, period: p.period, orbit: p.orbit });
  b.line.scale.setScalar(b.orbit);
}
