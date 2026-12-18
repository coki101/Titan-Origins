import { system, random, hosts } from './system.mjs';
export function destination(seed, id, rev) {
  if (
    !seed ||
    seed.length > 128 ||
    !Number.isInteger(id) ||
    !Number.isInteger(rev) ||
    rev < 0 ||
    rev > 1000000
  )
    return;
  if (hosts.includes(seed)) rev = 0;
  if (seed === 'SATURN' && id >= 1 && id <= 3) {
    seed = 'SOL';
    id += 2;
  }
  const b = system(seed, rev)[id];
  if (!b?.id || b.kind === 5 || b.type === 'Gas giant') return;
  const key = JSON.stringify([seed, id, rev]),
    rand = random(key);
  return {
    ...b,
    key,
    phase: rand() * 8,
    ice: b.temperature < 260,
    wet: b.name === 'Titan' || b.water > 28,
    airless: /Vacuum|Exosphere|Trace/.test(b.air),
  };
}
export function height(b, x, z) {
  const p = b.phase,
    r = Math.hypot(x, z),
    d = Math.hypot(x - 44, z + 28);
  return (
    Math.min(1, Math.max(0, (r - 16) / 55)) *
    ((7 * Math.sin(x * 0.045 + p) * Math.cos(z * 0.067) +
      3 * Math.sin(z * 0.09 + p) +
      1.2 * Math.cos(x * 0.21 + z * 0.13) +
      0.38 * Math.sin(z * 0.5) * Math.cos(x * 0.55)) /
      Math.sqrt(Math.max(0.45, b.gravity)) +
      5 * Math.exp(-(((d - 15) / 4) ** 2)) -
      7 * Math.exp(-((d * d) / 150)) +
      Math.max(0, r - 100) * 0.3)
  );
}
export const plans = [
  // name, mineral cost, power, output
  ['Solar array', 3, 8, 'power'],
  ['Habitat', 4, -1, 'beds'],
  ['Greenhouse', 4, -2, 'food'],
  ['Mine', 5, -2, 'ore'],
  ['Refinery', 6, -3, 'alloy'],
  ['Lab', 5, -2, 'science'],
  ['Hangar', 6, -1, 'fuel'],
  ['Depot', 4, 0, 'storage'],
  ['Relay', 5, -1, 'signal'],
  ['Observatory', 7, -3, 'science'],
  ['Command', 8, -3, 'efficiency'],
  ['Freight port', 8, -3, 'trade'],
];
export const range = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const pad = { x: 0, z: 0 };
export function deposits(b) {
  const rand = random(b.key + 'ore');
  return [
    { x: 0, z: -5 },
    { x: -6, z: -5 },
    { x: 7, z: -7 },
    ...Array.from({ length: 85 }, () => ({ x: rand() * 180 - 90, z: rand() * 180 - 90 })),
  ].filter((v) => range(v, pad) > 4 && (!b.wet || height(b, v.x, v.z) > -2));
}
export function ahead(p, d = 4) {
  return { x: p.x + d * Math.sin(p.yaw), z: p.z - d * Math.cos(p.yaw) };
}
export function nearest(items, p) {
  return items.reduce((a, b) => (!a || range(b, p) < range(a, p) ? b : a), null);
}
export const stages = [
  'Reach orbit',
  'Land',
  'Walk',
  'Drive',
  'Extract',
  'Assist',
  'Build',
  'Analyse',
  'Cooperate',
  'Return to orbit',
];
