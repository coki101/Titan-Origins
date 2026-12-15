import { stage } from './showcase.mjs';
import { system } from './system.mjs';
import { reveal, decorate } from './common.mjs';
const $ = (id) => document.getElementById(id);
const paper = 'https://doi.org/10.3847/2041-8213/aec21c';
const destinations = [
  [
    'Titan',
    'Saturn',
    4,
    'Saturn’s enigmatic moon',
    'A world of organic chemistry, liquid hydrocarbons and a complex atmosphere that could reveal key steps in the origin of life.',
  ],
  [
    'Enceladus',
    'Saturn',
    5,
    'An icy satellite',
    'Explore a small world close to Saturn’s rings. Compare its short orbital period with Titan’s.',
  ],
  [
    'Europa',
    'Jupiter',
    6,
    'Ice in motion',
    'Follow Europa through the shadow of Jupiter and compare its orbit with Ganymede’s.',
  ],
  [
    'Ganymede',
    'Jupiter',
    7,
    'A giant moon',
    'Study the scale of this distant satellite in a simulated orbit around Jupiter.',
  ],
  [
    'Mars',
    'Sol',
    1,
    'The red planet',
    'Trace the changing terminator across the rocky surface of a neighboring world.',
  ],
  [
    'TRAPPIST-1e',
    'Exoplanet',
    1,
    'Beyond the Solar System',
    'A rocky exoplanet in a tight orbit. Its climate and surface here are speculative.',
  ],
];
const goals = [
  'Explore a catalog destination',
  'Generate a world',
  'Open the molecular lab',
  'Inspect a surface map',
  'Visit the community gallery',
];
let completed = [];
try {
  completed = JSON.parse(localStorage.getItem('titan.goals') || '[]');
} catch {}
function earn(i) {
  if (!completed.includes(i)) completed.push(i);
  try {
    localStorage.setItem('titan.goals', JSON.stringify(completed));
  } catch {}
  $('deck').querySelector('progress').value = completed.length;
  document.querySelector('.mission span').textContent = completed.length + ' / 5';
}
function dialog(title, markup) {
  $('detail').querySelector('h2').textContent = title;
  $('content').innerHTML = markup;
  $('detail').showModal();
}
export function mount({ sim, select, list, toast }) {
  const home = () => {
    sim.enable(false);
    document.body.classList.add('bridge');
    window.scrollTo(0, 0);
  };
  $('return').onclick = home;
  stage($('backdrop'), true);
  const preview = stage($('model'), false);
  let cursor = 0;
  const catalog = system('SOL');
  const choose = (n) => {
    cursor = (n + 6) % 6;
    const [name, parent, id, title, desc] = destinations[cursor];
    const b = cursor === 5 ? system('TRAPPIST-1')[1] : catalog[id];
    const box = document.querySelector('.feature');
    box.querySelector('h1').textContent = name;
    box.querySelector('h3').textContent = title;
    box.querySelector('p').textContent = desc;
    $('launch').textContent = '▶ Explore ' + name;
    box.classList.toggle('long', name.length > 6);
    const info = cursor
      ? {
          Radius: b.radius.toLocaleString('en-US') + ' km',
          'Surface gravity': b.gravity.toFixed(2) + ' g',
          Period: b.period.toFixed(2) + ' d',
          Parent: cursor === 5 ? 'TRAPPIST-1' : parent,
          Surface: 'Illustrative',
        }
      : {
          Diameter: '≈ 5,150 km',
          Period: '15 d 22 h',
          'Surface temp.': '−179 °C',
          Atmosphere: 'N₂ · CH₄',
          Lakes: 'CH₄ · C₂H₆',
          'Key finding': 'Methanimine',
        };
    $('facts').innerHTML =
      '<h4 data-glyph="orbit">' +
      name +
      ' · ' +
      (cursor ? 'Simulated' : 'Science data') +
      '</h4>' +
      Object.entries(info)
        .map(([k, v]) => '<div>' + k + '<span>' + v + '</span></div>')
        .join('') +
      (cursor
        ? ''
        : '<a class="source" href="https://science.nasa.gov/saturn/moons/titan/facts/" target="_blank" rel="noopener">NASA ↗</a><a class="source" href="' +
          paper +
          '" target="_blank" rel="noopener">ALMA study ↗</a>');
    decorate();
    Array.from($('objects').children).forEach((el, i) => el.setAttribute('aria-pressed', i === cursor));
    if (innerWidth <= 720) $('objects').scrollLeft = Math.max(0, cursor * 85 - 65);
    document
      .querySelector('.scene')
      .style.setProperty('--tone', [0, 193, 166, 210, 345, 135][cursor] + 'deg');
  };
  destinations.forEach(([name, parent], i) => {
    const btn = document.createElement('button');
    btn.innerHTML = '<canvas aria-hidden="true"></canvas>' + name + '<span>(' + parent + ')</span>';
    btn.onclick = () => choose(i);
    $('objects').append(btn);
  });
  preview.thumbnails?.(
    document.querySelectorAll('#objects canvas'),
    destinations.map((d, i) => (i === 5 ? system('TRAPPIST-1')[1] : catalog[d[2]])),
  );
  choose(0);
  $('back').onclick = () => choose(cursor - 1);
  $('forward').onclick = () => choose(cursor + 1);
  $('launch').onclick = () => {
    select(cursor === 5 ? 'TRAPPIST-1' : 'SOL', 0, destinations[cursor][2]);
    earn(0);
  };
  const controls = [
    ['radius', 'Radius', 40, 220, 100, 'raw'],
    ['gravity', 'Gravity', 10, 300, 100, 'raw'],
    ['temp', 'Temperature', 80, 800, 288, 'raw'],
    ['density', 'Density', 0, 100, 78, 'gas'],
    ['water', 'Water', 0, 100, 65, 'rocks'],
  ];
  for (const [id, title, min, max, val, slot] of controls)
    $(slot).insertAdjacentHTML(
      'beforeend',
      '<label>' +
        title +
        '<input id="' +
        id +
        '" type="range" min="' +
        min +
        '" max="' +
        max +
        '" value="' +
        val +
        '"><output></output></label>',
    );
  $('raw').insertAdjacentHTML(
    'beforeend',
    '<label>Atmosphere<select id="quick">' +
      $('mix').innerHTML +
      '</select></label><label>Composition<select id="preset"><option>Custom</option><option>Oceanic</option><option>Rocky</option><option>Frozen</option></select></label>',
  );
  let key = crypto.randomUUID().slice(0, 8),
    seed;
  function update() {
    const values = controls.map(([id]) => +$(id).value);
    const [r, g, t, d, w] = values;
    const formats = [
      (r / 100).toFixed(2) + ' R⊕',
      (g / 100).toFixed(2) + ' g',
      t - 273 + ' °C',
      d + '%',
      w + '%',
    ];
    controls.forEach(([id], i) => ($(id).nextElementSibling.textContent = formats[i]));
    seed = ['BUILD', r, g, t, w, d, $('mix').selectedIndex, +$('ring').checked, key].join('~');
    const b = system(seed)[3];
    preview(b);
    $('life').innerHTML =
      '<h4>Simulated habitability</h4><p>' +
      b.habitability +
      ' / 100</p><meter max="100" value="' +
      b.habitability +
      '"></meter><p>Estimated from gravity, temperature, water and atmospheric density. This score cannot detect life.</p>';
  }
  document.querySelectorAll('.fields input,.fields select').forEach(
    (el) =>
      (el.oninput = () => {
        if (el === $('quick')) $('mix').selectedIndex = el.selectedIndex;
        $('quick').selectedIndex = $('mix').selectedIndex;
        if (el !== $('preset')) $('preset').selectedIndex = 0;
        update();
      }),
  );
  $('preset').onchange = () => {
    const preset = $('preset').selectedIndex;
    const vals = [
      [100, 100, 288, 78, 65],
      [115, 112, 281, 85, 91],
      [70, 55, 390, 10, 4],
      [84, 71, 120, 23, 75],
    ][preset];
    vals.forEach((v, i) => ($(controls[i][0]).value = v));
    $('mix').selectedIndex = $('quick').selectedIndex = [0, 0, 1, 2][preset];
    update();
  };
  $('prior').onclick = () => {
    $('preset').selectedIndex = ($('preset').selectedIndex + 3) % 4;
    $('preset').onchange();
  };
  $('after').onclick = () => {
    $('preset').selectedIndex = ($('preset').selectedIndex + 1) % 4;
    $('preset').onchange();
  };
  $('shuffle').onclick = () => {
    key = crypto.randomUUID().slice(0, 8);
    update();
  };
  $('generate').onclick = () => {
    select(seed);
    earn(1);
  };
  const tabs = [...document.querySelectorAll('.tabs button')];
  tabs.forEach(
    (btn, i) =>
      (btn.onclick = () => {
        tabs.forEach((el, j) => {
          el.setAttribute('aria-pressed', i === j);
          document.querySelector('.fields').children[j].hidden = i !== j;
        });
      }),
  );
  tabs[0].click();
  update();
  $('terrain').addEventListener('click', () => earn(3));
  const browse = async (path) => {
    dialog(path === 'gallery' ? 'Community gallery' : 'My worlds', '<div id="results">Loading worlds…</div>');
    try {
      await list(path, $('results'));
      if (path === 'gallery') earn(4);
    } catch (e) {
      $('results').textContent = e.message;
    }
  };
  const actions = {
    explore: () => {
      choose(0);
      document.querySelector('.scene').scrollIntoView({ block: 'nearest' });
      $('launch').focus();
    },
    mine: () => browse('worlds'),
    community: () => browse('gallery'),
    build: () => {
      $('builder').scrollIntoView({ block: 'nearest' });
      tabs[0].click();
      $('radius').focus();
      $('builder').animate([{ filter: 'brightness(1.7)' }, { filter: 'none' }], { duration: 900 });
    },
    simulation: () => {
      select('TO-1028');
      $('system').click();
    },
    more: () => $('discover').click(),
    wallet: () => $('wallet').click(),
    lab: () => {
      earn(2);
      dialog(
        'Methanimine · CH₂NH',
        '<p>A carbon atom shares a double bond with nitrogen. Two hydrogens bind to carbon and one binds to nitrogen.</p><div id="atomview"></div><p>Carbon in amber · Nitrogen in blue · Hydrogen in white. Schematic model.</p><a class="source" href="' +
          paper +
          '">Thelen et al. · ALMA spectroscopy ↗</a>',
      );
      $('atomview').append(document.querySelector('.molecular canvas'));
    },
    find: () =>
      dialog(
        'Methanimine detected on Titan',
        '<p>ALMA observations from 2024–2026 identified the first stable imine detected on Titan. Researchers are investigating how molecules like CH₂NH might contribute to prebiotic chemistry. This finding does not establish that Titan hosts life.</p><a class="source" href="' +
          paper +
          '">Read the original study ↗</a>',
      ),
    missions: () =>
      dialog(
        'Mission: Origins',
        goals.map((g, i) => '<p>' + (completed.includes(i) ? '✓' : '○') + ' ' + g + '</p>').join('') +
          '<p>Progress is stored on this device.</p>',
      ),
    rewards: () =>
      dialog(
        'Explorer badge',
        completed.length === 5
          ? '<h3>✧ Origins Pathfinder</h3><p>All five objectives complete. This local badge has no monetary value.</p>'
          : '<p>Complete all five Origins objectives to unlock your local Pathfinder badge. ' +
              completed.length +
              ' of 5 complete.</p>',
      ),
  };
  $('detail').addEventListener('close', () => {
    const c = document.querySelector('#atomview canvas');
    if (c) document.querySelector('.molecular').insertBefore(c, document.querySelector('.molecular span'));
  });
  document.querySelectorAll('[data-cmd]').forEach((el) => (el.onclick = actions[el.dataset.cmd]));
  new MutationObserver(() => ($('linkWallet').textContent = $('wallet').textContent)).observe($('wallet'), {
    childList: true,
  });
  document.querySelector('progress').value = completed.length;
  document.querySelector('.mission span').textContent = completed.length + ' / 5';
  reveal();
  return { home, community: actions.community };
}
