import { archive } from './archive.mjs';
export const hosts = [
  'SOL',
  'SATURN',
  'TRAPPIST-1',
  'Kepler-186',
  'Proxima Cen',
  'LHS 1140',
  'GJ 1214',
  'K2-18',
];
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
  if (hosts.includes(seed)) return atlas(seed);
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
  if (custom) {
    const [mass, scale, count] = seed.split('~').at(-1).split(':').slice(1).map(Number);
    if ([0.6, 1, 1.5].includes(mass) && [0.75, 1, 1.35].includes(scale) && [0, 1, 2].includes(count)) {
      bodies.length = 7 + count;
      bodies[0].mass *= mass;
      bodies[0].temperature = Math.round(5772 * Math.sqrt(mass));
      bodies[0].size *= Math.sqrt(mass);
      for (const b of bodies.slice(1))
        if (!b.parent) {
          b.distance *= scale;
          b.period = period(b.distance, bodies[0].mass);
        }
    }
  }
  return bodies;
}
export function position(b, t) {
  const a = b.phase + (2 * Math.PI * t) / b.period;
  return [Math.cos(a) * b.orbit, 0, Math.sin(a) * b.orbit];
}
// Preserve the original body IDs, including TRAPPIST-1e at index 1.
const solar = [
  ['Sun', 0, 0, 0, 0, 1.989e30, 696340, 600, 5772, 'H · He', 0, 11.6, 0],
  ['Mars', 2, 0, 42, 1.524, 6.42e23, 3390, 24.6, 210, 'CO₂ · N₂ · Ar', 0, 6.3, 0.73, 'mars'],
  ['Jupiter', 5, 0, 54, 5.203, 1.898e27, 69911, 9.9, 165, 'H₂ · He', 0, 11.3, 3.12, 'jupiter'],
  ['Saturn', 5, 0, 66, 9.54, 5.683e26, 58232, 10.7, 134, 'H₂ · He', 0, 10.8, -0.54, 'saturn'],
  ['Titan', 9, 3, 28, 1221870, 1.345e23, 2575, 0, 94, 'N₂ · CH₄', 0, 2.65, 2.48],
  ['Enceladus', 6, 3, 23, 238000, 1.08e20, 252, 0, 75, 'Trace vapor', 70, 1.15, -1.8],
  ['Europa', 6, 2, 14, 671100, 4.8e22, 1561, 0, 102, 'Trace O₂', 80, 1.65, 2.38],
  ['Ganymede', 7, 2, 18, 1070400, 1.482e23, 2634, 0, 110, 'Trace O₂', 50, 2, -0.54],
  ['Mercury', 7, 0, 14, 0.3871, 3.301e23, 2439.4, 1407.6, 440, 'Exosphere', 0, 1.8, -2.77, 'mercury'],
  ['Venus', 2, 0, 22, 0.7233, 4.867e24, 6052, 5832, 737, 'CO₂ · N₂', 0, 3, -0.99, 'venus_atmosphere'],
  ['Earth', 3, 0, 34, 1, 5.9722e24, 6371, 23.934, 288, 'N₂ · O₂ · Ar', 71, 7.05, 2.26, 'earth_daymap'],
  ['Uranus', 5, 0, 74, 19.19, 8.681e25, 25362, 17.24, 76, 'H₂ · He · CH₄', 0, 5, -2.05, 'uranus'],
  ['Neptune', 5, 0, 78, 30.07, 1.024e26, 24622, 16.11, 72, 'H₂ · He · CH₄', 0, 5.3, -0.24, 'neptune'],
  ['Moon', 7, 10, 10, 384400, 7.346e22, 1737, 0, 250, 'Exosphere', 0, 1.8, 0.12, 'moon'],
];
function saturnRows() {
  return [
    solar[0],
    ['Saturn', 5, 0, 320, 9.54, 5.683e26, 58232, 10.7, 134, 'H₂ · He', 0, 13, Math.PI, 'saturn'],
    ['Titan', 9, 1, 62, 1221870, 1.345e23, 2575, 0, 94, 'N₂ · CH₄', 0, 5.3, -0.3],
    ['Enceladus', 6, 1, 36, 238000, 1.08e20, 252, 0, 75, 'Trace vapor', 70, 2.4, 2.3],
    ['Mimas', 7, 1, 31, 185900, 3.75e19, 198, 0, 80, 'Trace', 0, 1.7, -1.2],
    ['Tethys', 6, 1, 42, 295000, 6.17e20, 531, 0, 86, 'Trace', 65, 2, -2.6],
    ['Dione', 6, 1, 48, 377700, 1.095e21, 561, 0, 87, 'Trace', 60, 2.3, 0.78],
    ['Rhea', 7, 1, 55, 527200, 2.307e21, 764, 0, 76, 'Trace', 50, 3, 3.19],
    ['Iapetus', 7, 1, 76, 3561700, 1.806e21, 735, 0, 110, 'Trace', 45, 3, -2.1],
  ];
}
export function atlas(seed) {
  const records = archive.filter((p) => p.hostname === seed).sort((a, b) => a.pl_orbper - b.pl_orbper);
  const star = records[0];
  const rows =
    seed === 'SOL'
      ? solar
      : seed === 'SATURN'
        ? saturnRows()
        : [
            [
              seed,
              0,
              0,
              0,
              0,
              star.st_mass * 1.989e30,
              Math.round(star.st_rad * 696340),
              640,
              Math.round(star.st_teff),
              'H · He',
              0,
              10,
              0,
            ],
            ...records.map((p, i) => {
              const kind = p.pl_eqt > 360 ? 1 : p.pl_eqt < 230 ? 6 : p.pl_eqt < 270 ? 3 : 2;
              return [
                p.pl_name
                  .replace('Proxima Cen', 'Proxima Centauri')
                  .replace(/^(TRAPPIST-1|Kepler-186) /, '$1'),
                kind,
                0,
                19 + (i * 59) / Math.max(1, records.length - 1),
                p.pl_orbsmax,
                p.pl_bmasse * 5.9722e24,
                Math.round(p.pl_rade * 6371),
                p.pl_orbper * 24,
                Math.round(p.pl_eqt),
                'Unknown',
                kind === 3 ? 55 : 0,
                Math.min(7, 3 + p.pl_rade * 1.65),
                [0.25, 2.3, -0.4, -2.85, 0.9, -1.3, 3.12][i],
                null,
                p.pl_orbper,
              ];
            }),
          ];
  if (seed === 'TRAPPIST-1') rows.splice(1, 0, ...rows.splice(4, 1));
  const rand = random(seed);
  return rows.map(
    (
      [name, kind, parent, orbit, km, mass, radius, day, temperature, air, water, size, phase, map, P],
      id,
    ) => {
      const distance = parent ? km : km * 149597870.7;
      const year = P ?? period(distance, rows[parent][5]);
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
        map,
        exo: !!star,
        type: !id
          ? 'Star'
          : parent
            ? 'Moon'
            : star
              ? 'Exoplanet'
              : kind === 5
                ? 'Giant planet'
                : 'Terrestrial',
        rings: name === 'Saturn',
        atmosphere: kind === 9 ? 95 : kind === 3 ? 55 : kind === 5 ? 95 : 0,
        gravity: (6.6743e-11 * mass) / (radius * 1000) ** 2 / 9.80665,
        habitability: null,
        phase,
        offset: rand() * 150,
      };
    },
  );
}
