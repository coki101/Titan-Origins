import { readdirSync, accessSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const sources = [
  'server.mjs',
  'living.mjs',
  'crew.mjs',
  'simulation.mjs',
  'research.mjs',
  'beta.mjs',
  'scripts/beta.mjs',
  ...readdirSync('public')
    .filter((n) => n.endsWith('.mjs'))
    .map((n) => 'public/' + n),
];
for (const f of sources) execFileSync(process.execPath, ['--check', f]);
for (const f of [
  'node_modules/three/build/three.module.min.js',
  'node_modules/three/build/three.core.min.js',
  'node_modules/@fontsource-variable/orbitron/files/orbitron-latin-wght-normal.woff2',
])
  accessSync(f);
console.log('Validated', sources.length, 'modules and local dependencies');
