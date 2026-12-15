import { generate, design } from './model.mjs';
export function random(key) {
  let n = 1779033703;
  for (const c of key) n = Math.imul(n ^ c.charCodeAt(0), 3432918353);
  return () => {
    n ^= n << 13;
    n ^= n >>> 17;
    n ^= n << 5;
    return (n >>> 0) / 4294967296;
  };
}
export const period = (km, mass) => (2 * Math.PI * Math.sqrt(km ** 3 / (6.6743e-20 * mass))) / 86400;
export function system(seed, revision = 0) {
  if (['SOL', 'TRAPPIST-1'].includes(seed)) return atlas(seed);
  const custom = design(seed);
  const home = generate(seed, revision),
    rand = random(seed + ':' + revision);
  const bodies = [];
  function add(name, type, size, orbit, km, mass, radius, day, air, temperature, water = 0, parent = 0) {
    const id = bodies.length,
      distance = parent ? km : km * 149597870.7;
    const gravity = (6.6743e-11 * mass) / (radius * 1000) ** 2 / 9.80665;
    const b = {
      name,
      type,
      size,
      orbit,
      distance,
      mass,
      radius,
      day,
      air,
      temperature,
      water,
      parent,
      gravity,
      habitability: 0,
      period: id ? period(distance, bodies[parent].mass) : 0,
      phase: rand() * Math.PI * 2,
      offset: rand() * 150,
      id,
    };
    if (id === 3) {
      Object.assign(b, home);
      if (custom) b.size = Math.min(1.95, (radius / 6371) * 1.45);
    } else if (id && air !== 'Vacuum' && id !== 5)
      b.habitability = Math.max(
        0,
        Math.round(
          100 - Math.abs(temperature - 288) * 0.7 - Math.abs(water - 65) * 0.45 - Math.abs(gravity - 1) * 20,
        ),
      );
    bodies.push(b);
  }
  add('Helion', 'Star', 4, 0, 0, 1.989e30, 696340, 600, 'H 74% · He 26%', 5772);
  const scale = 0.94 + rand() * 0.12;
  add('Pyra', 'Volcanic', 0.65, 10, 0.29 * scale, 3.8e24, 5290, 47, 'SO₂ 82% · CO₂ 18%', 910);
  add('Oros', 'Rocky', 0.86, 17, 0.64 * scale, 4.7e24, 5910, 32, 'CO₂ 96% · N₂ 4%', 412);
  const r = custom?.radius ?? Math.round(5600 + rand() * 2000);
  add(
    'Aurelia',
    home.water >= 50 ? 'Oceanic' : 'Terrestrial',
    1.45,
    27,
    scale,
    (home.gravity * 9.80665 * (r * 1000) ** 2) / 6.6743e-11,
    r,
    22 + rand() * 9,
    home.atmosphere ? (custom?.air ?? 'N₂ 77% · O₂ 21% · Ar 2%') : 'Vacuum',
  );
  add('Nereis', 'Oceanic', 1.13, 39, 1.46 * scale, 7e24, 6830, 28, 'N₂ 80% · CO₂ 20%', 280, 96);
  add('Vesper', 'Gas giant', 3.4, 64, 5.2 * scale, 1.89e27, 69911, 10, 'H₂ 90% · He 10%', 129);
  add('Iskra', 'Ice world', 1.25, 85, 9 * scale, 1.4e25, 8000, 19, 'N₂ 94% · CH₄ 6%', 93, 72);
  add('Lune', 'Moon', 0.38, 4.8, 201000, 7e22, 1700, 0, 'Vacuum', 244, 0, 3);
  add('Rhea', 'Moon', 0.55, 8.6, 650000, 1e23, 2010, 0, 'Vacuum', 106, 0, 5);
  for (const b of bodies) if (b.parent) b.day = b.period * 24;
  return bodies;
}
export function position(b, t) {
  const a = b.phase + (2 * Math.PI * t) / b.period;
  return [Math.cos(a) * b.orbit, 0, Math.sin(a) * b.orbit];
}
// Educational subsets. All render scales, unmeasured surface fields and temperatures are illustrative.
export function atlas(seed) {
  const rows =
    seed === 'TRAPPIST-1'
      ? [
          ['TRAPPIST-1', 0, 0, 0, 0, 1.77e29, 83000, 79, 2550, 'H · He', 0, 3],
          ['TRAPPIST-1e', 3, 0, 22, 0.02925, 4.133e24, 5861, 146.4, 251, 'Unknown', 45, 1.2],
        ]
      : [
          ['Sun', 0, 0, 0, 0, 1.989e30, 696340, 600, 5772, 'H · He', 0, 4],
          ['Mars', 2, 0, 19, 1.524, 6.42e23, 3390, 24.6, 210, 'CO₂ · N₂ · Ar', 0, 1.1],
          ['Jupiter', 5, 0, 43, 5.203, 1.898e27, 69911, 9.9, 165, 'H₂ · He', 0, 3.8],
          ['Saturn', 5, 0, 78, 9.54, 5.683e26, 58232, 10.7, 134, 'H₂ · He', 0, 3.2],
          ['Titan', 9, 3, 12, 1221870, 1.345e23, 2575, 0, 94, 'N₂ · CH₄', 0, 1.1],
          ['Enceladus', 6, 3, 8, 238000, 1.08e20, 252, 0, 75, 'Trace vapor', 70, 0.55],
          ['Europa', 6, 2, 7, 671100, 4.8e22, 1561, 0, 102, 'Trace O₂', 80, 0.75],
          ['Ganymede', 7, 2, 11, 1070400, 1.482e23, 2634, 0, 110, 'Trace O₂', 50, 1],
        ];
  const rand = random(seed);
  return rows.map(([name, kind, parent, orbit, km, mass, radius, day, temperature, air, water, size], id) => {
    const distance = parent ? km : km * 149597870.7;
    const year = period(distance, rows[parent][5]);
    return {
      seed,
      revision: 0,
      id,
      name,
      kind,
      parent,
      orbit,
      distance,
      mass,
      radius,
      day: day || year * 24,
      period: year,
      temperature,
      air,
      water,
      size,
      type: !id ? 'Star' : parent ? 'Moon' : kind === 5 ? 'Gas giant' : 'Terrestrial',
      rings: name === 'Saturn',
      atmosphere: kind === 9 ? 95 : kind === 3 ? 55 : 0,
      gravity: (6.6743e-11 * mass) / (radius * 1000) ** 2 / 9.80665,
      habitability: null,
      phase: rand() * Math.PI * 2 + (parent ? 1.12 : 0),
      offset: rand() * 150,
    };
  });
}
