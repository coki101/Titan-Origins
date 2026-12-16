import { hosts } from './system.mjs';
import { mount } from './deck.mjs';
import { engine } from './engine.mjs';
const $ = (id) => document.getElementById(id);
const icons = {
  folder: 'M2 5h8l2 3h10v12H2z M2 11h20',
  wallet: 'M21 7H3v13h18zM3 7l14-4v4M21 12h-6v4h6',
  full: 'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
  orbit: 'M19 12a7 7 0 1 1-14 0 7 7 0 1 1 14 0M5 11C-6 21 9 19 18 13S23 5 17 7',
  spark: 'M12 2Q12 12 2 12Q12 12 12 22Q12 12 22 12Q12 12 12 2M4 3v4M2 5h4',
  center: 'M19 12a7 7 0 1 1-14 0 7 7 0 1 1 14 0M12 1v7m0 8v7M1 12h7m8 0h7',
  pilot: 'M12 2L22 21 12 16 2 21z',
  paths: 'M3 17Q7 5 21 5M6 22Q10 10 23 10M1 11Q5 1 15 1',
  minus: 'M5 12h14',
  plus: 'M5 12h14M12 5v14',
  pause: 'M9 5v14M15 5v14',
  play: 'M6 4l13 8L6 20z',
  camera: 'M2 8h5l2-3h6l2 3h5v13H2zM16 14a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  close: 'M5 5l14 14M5 19L19 5',
  galaxy: 'M12 12C14 6 22 11 19 17S4 24 2 14M12 12C10 18 2 13 5 7S20 0 22 10',
  graph: 'M3 3v18h18M6 15l4-6 5 3 6-8',
};
function icon(b, key) {
  b.querySelector('svg')?.remove();
  b.insertAdjacentHTML(
    'afterbegin',
    '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.6"><path d="' +
      icons[key] +
      '"/></svg>',
  );
  if (b.title) b.setAttribute('aria-label', b.title);
}
document.querySelectorAll('[data-icon]').forEach((b) => icon(b, b.dataset.icon));
let current,
  world,
  paused = false,
  timeout;
function toast(message) {
  clearTimeout(timeout);
  const s = $('status');
  (document.querySelector('dialog[open]') || document.body).append(s);
  s.textContent = message;
  timeout = setTimeout(() => (s.textContent = ''), 4500);
}
const colors = [
  '#ffaf48',
  '#f25625',
  '#cd9163',
  '#39cedf',
  '#519aff',
  '#e9b786',
  '#a2ddee',
  '#a9a9ae',
  '#c6beae',
];
function display(b, bodies) {
  current = b;
  world = bodies[0].seed ? bodies[0] : bodies[3];
  $('list').replaceChildren();
  for (const id of !bodies[0].seed && bodies.length === 9
    ? [0, 1, 2, 3, 7, 4, 5, 8, 6]
    : bodies.map((b) => b.id)) {
    const item = bodies[id],
      btn = document.createElement('button');
    btn.style.setProperty('--color', colors[id % colors.length]);
    btn.className = item.parent ? 'moon' : '';
    btn.innerHTML = '<em></em>' + item.name + '<span>' + String(id).padStart(2, '0') + '</span>';
    btn.setAttribute('aria-pressed', id === b.id);
    btn.onclick = () => {
      sim.select(id);
      document.body.classList.remove('nav');
    };
    $('list').append(btn);
  }
  $('designation').textContent =
    (world.seed.startsWith('BUILD~') ? 'Custom · ' + world.seed.split('~').at(-1) : world.seed) +
    '  /  ' +
    String(b.id).padStart(2, '0');
  document.querySelector('#target h1').textContent = b.name;
  $('type').textContent = b.type + (b.rings || (!b.kind && b.id === 5) ? '   ·   Ring system' : '');
  const stats = {
    Mass: b.mass.toExponential(2) + ' kg',
    Radius: b.radius.toLocaleString('en-US') + ' km',
    Gravity: b.gravity.toFixed(2) + ' g',
    [b.exo && b.id ? 'Equilibrium T' : 'Temperature']: b.temperature + ' K',
    [b.exo ? 'Simulated spin' : 'Rotation']: b.day.toFixed(1) + ' h',
  };
  if (b.id)
    Object.assign(stats, {
      'Orbit radius': b.parent
        ? b.distance.toLocaleString('en-US') + ' km'
        : (b.distance / 149597870.7).toFixed(3) + ' AU',
      Period: b.period.toFixed(2) + ' d',
      Speed: ((2 * Math.PI * b.distance) / (b.period * 86400)).toFixed(2) + ' km/s',
      ...(b.kind === 9
        ? { Lakes: 'CH₄ · C₂H₆' }
        : (b.kind ?? b.id) !== 5
          ? { Water: b.exo ? 'Unknown' : b.water + '%' }
          : {}),
    });
  $('stats').replaceChildren();
  for (const [key, value] of Object.entries(stats)) {
    const dt = document.createElement('dt'),
      dd = document.createElement('dd');
    dt.textContent = key;
    dd.textContent = value;
    $('stats').append(dt, dd);
  }
  $('air').innerHTML =
    '<small>' +
    (b.id ? 'Atmosphere' : 'Composition') +
    '</small>' +
    b.air +
    (b === world && b.id === 3 ? ' · ' + b.atmosphere + '% density index' : '');
  $('score').innerHTML =
    b.id && b.habitability !== null
      ? 'Habitability <strong>' +
        b.habitability +
        ' / 100</strong><meter min="0" max="100" value="' +
        b.habitability +
        '"></meter>'
      : '';
  $('maptitle').textContent =
    (b.map
      ? 'Surface imagery'
      : (b.kind ?? b.id) === 5
        ? 'Cloud bands'
        : b.id
          ? 'Topography'
          : 'Plasma field') + '   ↗';
  $('name').placeholder = b.name;
  document.dispatchEvent(
    new CustomEvent('visit', { detail: { seed: world.seed, rev: world.revision, id: b.id, name: b.name } }),
  );
  $('generation').textContent = 'Generation ' + world.revision + ' · ' + b.name;
}
let sim;
try {
  sim = engine($('planet'), $('chart'), $('map'), display);
} catch (e) {
  document.querySelector('.boot')?.remove();
  $('status').textContent = 'WebGL 2 unavailable. Enable graphics acceleration and reload.';
  throw e;
}
function select(seed, rev = 0, id = 3) {
  $('status').textContent = '';
  document.body.prepend($('planet'));
  document.body.classList.remove('bridge', 'clean');
  sim.resize();
  sim.load(seed, rev, id);
  $('evolve').hidden = hosts.includes(seed);
  document.body.classList.remove('bridge', 'nav', 'info');
  window.scrollTo(0, 0);
  sim.enable(true);
  $('seed').value = seed;
  $('name').value = '';
  $('publish').checked = false;
  $('library').close();
}
function randomSeed() {
  return Array.from(crypto.getRandomValues(new Uint32Array(2)), (n) => n.toString(16)).join('-');
}
action('load', () => select($('seed').value.trim() || randomSeed()));
$('seed').onkeydown = (e) => {
  if (e.key === 'Enter') $('load').click();
};
action('evolve', () => select(world.seed, world.revision + 1, current.id));
action('discover', () => {
  select(randomSeed());
  document.body.classList.remove('nav');
});
action('archive', () => {
  if (!world) select('TO-1028');
  $('seed').value = world.seed;
  $('library').showModal();
});
document.querySelectorAll('.close').forEach((b) => (b.onclick = () => b.parentElement.close()));
action('terrain', () => {
  const d = $('survey');
  d.querySelector('canvas').getContext('2d').drawImage($('chart'), 0, 0);
  d.querySelector('h2').textContent = current.name + ' / ' + current.type;
  d.querySelector('p').textContent =
    (!current.id
      ? 'Plasma intensity'
      : (current.kind ?? current.id) === 5
        ? 'Cloud band intensity'
        : 'Relative elevation') +
    ' from low (blue) to high (gold). Equirectangular projection. ' +
    (current.kind === 9
      ? 'The modeled lakes represent liquid hydrocarbons. Water ice forms the bedrock.'
      : (current.kind ?? current.id) === 6
        ? 'Water includes ice.'
        : current.id && (current.kind ?? current.id) !== 5
          ? 'Estimated water content ' + current.water + '%.'
          : '');
  if (current.map)
    d.querySelector('p').textContent =
      'Equirectangular color map. Solar System Scope · CC BY 4.0. NASA-based imagery with reconstructed regions and adjusted colors. This layer shows reflectance and visible features, not measured elevations.';
  d.querySelector('.legend').hidden = !!current.map;
  d.showModal();
});
action('full', async () =>
  document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen(),
);
for (const id of ['info', 'nav'])
  action(id, () => {
    document.body.classList.remove(id === 'info' ? 'nav' : 'info');
    document.body.classList.toggle(id);
  });
action('universeView', () => sim.wide(true, true));
action('galaxy', () => sim.wide(true));
action('system', () => sim.wide(false));
action('overview', () => sim.wide(false));
action('center', () => sim.select(current.id));
action('pilot', () => sim.pilot());
action('paths', () => $('paths').setAttribute('aria-pressed', sim.toggle()));
action('minus', () => sim.zoom(1.45));
action('plus', () => sim.zoom(1 / 1.45));
function rate() {
  sim.setSpeed(paused ? 0 : +$('speed').value);
}
$('speed').onchange = rate;
action('pause', () => {
  paused = !paused;
  rate();
  $('pause').title = paused ? 'Resume' : 'Pause';
  icon($('pause'), paused ? 'play' : 'pause');
});
action('export', () => {
  const a = document.createElement('a');
  a.download = 'titan-' + world.seed + '.png';
  a.href = sim.exportPNG();
  a.click();
});
$('hint').textContent = 'Drag to orbit    /    Scroll to zoom    /    Click a body to focus';
new MutationObserver(() => {
  $('hint').textContent =
    $('pilot').ariaPressed === 'true'
      ? 'Drag to look    /    WASD to fly    /    Q E altitude    /    Shift boost'
      : 'Drag to orbit    /    Scroll to zoom    /    Click a body to focus';
}).observe($('pilot'), { attributes: true, attributeFilter: ['aria-pressed'] });

async function api(path, data) {
  const r = await fetch(
    '/api/' + path,
    data === undefined
      ? {}
      : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) },
  );
  const j = await r.json();
  if (!r.ok) throw Error(j.error || 'Request failed');
  return j;
}
function action(id, fn) {
  $(id).addEventListener('click', async () => {
    try {
      await fn();
    } catch (e) {
      toast(e.message);
    }
  });
}
action('wallet', async () => {
  const p = window.phantom?.solana;
  if (!p?.isPhantom) throw Error('Open in Phantom or install the Phantom extension');
  const { publicKey } = await p.connect();
  const wallet = publicKey.toString();
  const { nonce, message } = await api('challenge', { wallet });
  const { signature } = await p.signMessage(new TextEncoder().encode(message), 'utf8');
  await api('login', { nonce, signature: btoa(String.fromCharCode(...signature)) });
  $('wallet').textContent = wallet.slice(0, 5) + '…' + wallet.slice(-4);
  document.dispatchEvent(new Event('signed-in'));
  toast('Authenticated · Solana wallet');
});
action('save', async () => {
  await api('worlds', {
    seed: world.seed,
    revision: world.revision,
    bodyId: current.id,
    name: $('name').value,
    publish: $('publish').checked,
  });
  toast('World saved');
});
async function list(path, container = $('worlds')) {
  const rows = await api(path);
  container.replaceChildren();
  for (const row of rows) {
    const b = document.createElement('button');
    b.textContent = (row.data.name || row.data.seed) + ' · ' + (row.data.bodyName || 'Aurelia');
    b.onclick = () => {
      select(row.data.seed, row.data.revision, row.data.bodyId);
      document.querySelector('dialog[open]')?.close();
      $('publish').checked = !!row.public;
      $('name').value = row.data.name || '';
    };
    container.append(b);
  }
  if (!rows.length) container.textContent = 'No worlds yet';
}
action('gallery', () => list('gallery'));
action('collection', () => list('worlds'));
const controller = mount({ sim, select, api, list, toast });
const params = new URLSearchParams(location.search);
if (params.get('view') === 'engine')
  select('TO-1028', Math.max(0, Math.min(10000, parseInt(params.get('revision')) || 0)));
else {
  controller.home();
  if (params.get('view') === 'community') controller.community();
}
