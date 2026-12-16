import { period, system } from './system.mjs';
export const AU = 149597870.7;
export function climate(flux, heat, a, b = a) {
  if (
    ![flux, heat, a, b].every(Number.isFinite) ||
    flux <= 0 ||
    heat < 0 ||
    heat > 350 ||
    [a, b].some((x) => x < 0 || x > 99)
  )
    throw Error('Invalid climate inputs');
  const rows = [a, b].map((albedo, i) => {
    const K = ((flux * (1 - albedo / 100)) / (4 * 5.670374419e-8)) ** 0.25 + heat;
    return { scenario: i ? 'B' : 'A', flux_W_m2: flux, albedo_pct: albedo, offset_K: heat, K, C: K - 273.15 };
  });
  const delta = rows[1].K - rows[0].K;
  return rows.map((r) => ({ ...r, delta_B_A_K: delta }));
}
export function csv(rows, world, seed, generation) {
  const utc = new Date().toISOString();
  const data = rows.map((row) => ({ world, seed, generation, ...row, model: 'global-1', utc }));
  const cell = (v) =>
    typeof v === 'number'
      ? v
      : '"' +
        (/^[\s\u0000-\u001f]*[=+@\-＝＋＠－]|^[\t\r\n]/u.test(v) ? "'" : '') +
        String(v).replaceAll('"', '""') +
        '"';
  return (
    [Object.keys(data[0]).join(','), ...data.map((r) => Object.values(r).map(cell).join(','))].join('\r\n') +
    '\r\n'
  );
}
export function orbits(seed, rev, changes) {
  const bodies = system(seed, rev);
  if (!changes || typeof changes !== 'object' || Array.isArray(changes)) throw Error('Invalid changes');
  const planets = bodies.filter((b) => b.id && !b.parent);
  for (const [key, au] of Object.entries(changes)) {
    const p = planets.find((b) => String(b.id) === key);
    if (!p || !Number.isFinite(au) || au <= 0 || au > 100)
      throw Error('Use a planet and a distance above 0 and up to 100 AU.');
    const km = au * AU;
    if (km <= bodies[0].radius + p.radius) throw Error('Orbit intersects the star.');
    if (km !== p.distance) {
      p.orbit *= Math.sqrt(km / p.distance);
      p.distance = km;
      p.period = period(km, bodies[0].mass);
      p.simulated = true;
    }
  }
  for (const p of planets)
    for (const other of planets)
      if (p !== other && Math.abs(p.distance - other.distance) <= p.radius + other.radius)
        throw Error('Overlapping orbit: ' + other.name);
  return bodies;
}
export function applyOrbit(target, source, days) {
  target.phase += 2 * Math.PI * days * (1 / target.period - 1 / source.period);
  for (const k of ['period', 'distance', 'orbit', 'simulated']) target[k] = source[k];
  target.line?.scale.setScalar(target.orbit);
}
