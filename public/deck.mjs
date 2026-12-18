import { studio } from './studio.mjs';
import { climate, csv } from './science.mjs';
import { stage } from './showcase.mjs';
import { system, hosts } from './system.mjs';
import { reveal, decorate } from './common.mjs';
const $ = (id) => document.getElementById(id);
const paper = 'https://doi.org/10.3847/2041-8213/aec21c';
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
const names = [
  'Solar System',
  'Saturn System',
  'TRAPPIST-1',
  'Kepler-186',
  'Proxima Centauri',
  'LHS 1140',
  'GJ 1214',
  'K2-18',
];
const labels = Object.fromEntries(hosts.map((key, i) => [key, names[i]]));
const atlas = hosts
  .flatMap((key) => system(key))
  .filter((b) => b.seed !== 'SATURN' || !['Titan', 'Sun', 'Saturn', 'Enceladus'].includes(b.name));
function historyStore(key) {
  let entries = [];
  try {
    entries = JSON.parse(localStorage.getItem('cosmos.' + key) || '[]').filter(
      (v) => typeof v.seed === 'string' && Number.isInteger(v.id),
    );
  } catch {}
  const has = (v) => entries.findIndex((e) => e.id === v.id && e.seed === v.seed && e.rev === v.rev);
  return {
    get rows() {
      return entries;
    },
    has: (v) => has(v) >= 0,
    add(v, toggle = false) {
      const index = has(v);
      if (index !== -1) entries.splice(index, 1);
      if (!toggle || index === -1) entries.unshift(v);
      entries = entries.slice(0, 250);
      try {
        localStorage.setItem('cosmos.' + key, JSON.stringify(entries));
      } catch {}
    },
  };
}
const visited = historyStore('visits'),
  saved = historyStore('marks');
function pulse() {
  const t = new Date();
  $('utc').textContent = t.toISOString().slice(11, 19) + ' UTC';
}
function badges() {
  $('cosmic').textContent = atlas.length;
  $('nSystems').textContent = hosts.length - 1;
  $('nPlanets').textContent = atlas.filter((b) => b.id && !b.parent).length;
  $('nMoons').textContent = atlas.filter((b) => b.parent).length;
  $('nFound').textContent = visited.rows.length;
  document.querySelector('.mission span').textContent = completed.length + ' / 5';
}
function biology() {
  const c = $('helix'),
    g = c.getContext('2d');
  c.width = 360;
  c.height = 320;
  let last = 0;
  function frame(t) {
    requestAnimationFrame(frame);
    if (t - last < 60 || !c.offsetWidth || document.hidden) return;
    last = t;
    g.clearRect(0, 0, 360, 320);
    g.save();
    g.translate(180, 160);
    g.rotate(-0.8);
    g.shadowColor = '#07c7ff';
    g.shadowBlur = 10;
    for (let x = -214; x <= 214; x += 8) {
      const a = x * 0.03 + t * 0.00054,
        y = Math.sin(a) * 58;
      g.strokeStyle = '#20b7df';
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x, -y);
      g.stroke();
      for (const n of [-1, 1]) {
        g.beginPath();
        g.arc(x, y * n, 5 + Math.cos(a) * n * 2, 0, 2 * Math.PI);
        g.fillStyle = n === 1 ? '#8beeff' : '#28cfff';
        g.fill();
      }
    }
    g.restore();
  }
  requestAnimationFrame(frame);
}
export function mount({ sim, select, list, toast, api }) {
  let seed = 'SOL',
    rev = 0,
    active,
    tab = 0,
    systems = 0;
  const portrait = stage($('portrait'), false);
  const preview = stage($('model'), false);
  const globe = stage($('climate'), false),
    creator = stage($('buildOrb'), false);
  globe({ ...system('TO-1028')[3], rings: false });
  creator({ ...system('Violet')[3], water: 65, rings: false });
  biology();
  badges();
  pulse();
  setInterval(pulse, 1000);
  document.addEventListener('visit', (e) => {
    visited.add(e.detail);
    badges();
  });
  const record = () => ({ seed, rev, id: active.id, name: active.name });
  const tabsInfo = [...document.querySelectorAll('.sections button')];
  let live = false;
  fetch('/api/mode').then(r=>r.json()).then(m=>{
    live = !m.beta;
    if(active) offer(active);
  }).catch(()=>{});
  function offer(b){
    $('sortie').title='Expedition beta · Fly, land and build';
    $('sortie').hidden = !live || !b.id || b.kind === 5 || b.type === 'Gas giant';
    $('sortie').onclick = () => location.assign('/expedition?' + new URLSearchParams({seed,id:b.id,rev}));
    for (const entry of [$('expeditionNav'), $('expeditionCard')]) {
      entry.hidden = !live;
      entry.title = $('sortie').hidden ? 'Play on Titan · no solid surface selected' : 'Land on ' + b.name;
      entry.onclick = () => {
        if ($('sortie').hidden) location.assign('/expedition?seed=SOL&id=4&rev=0');
        else $('sortie').click();
      };
    }
  }
  function read(b) {
    offer(b);
    active = b;
    const titan = b.name === 'Titan' && hosts.includes(seed);
    const solar = seed === 'SOL' || seed === 'SATURN';
    const title = document.querySelector('.vista');
    title.querySelector('h2').textContent = b.name;
    title.querySelector('span').textContent = b.parent
      ? 'Moon of ' + system(seed, rev)[b.parent].name
      : b.type;
    title.querySelector('small').textContent = $('detail').classList.contains('orbitEditor')
      ? 'Simulated'
      : titan
        ? 'NASA · ALMA'
        : b.exo
          ? 'Archive + model'
          : solar
            ? 'Catalog + model'
            : 'Simulated';
    title.style.backgroundImage =
      'linear-gradient(transparent 25%,#010811 100%),url(' +
      (titan ? '/lakes.webp' : b.map ? '/maps/' + b.map + '1024.webp' : b.id ? '/horizon.jpg' : '/sky.jpg') +
      ')';
    $('bookmark').setAttribute('aria-pressed', saved.has(record()));
    $('marker').querySelector('span').textContent = b.name;
    $('launch').textContent = '▶  Explore ' + b.name;
    portrait({ ...b, rings: false });
    const gravity = b.gravity.toFixed(2) + ' g';
    const orbit = b.parent
      ? Math.round(b.distance).toLocaleString('en-US') + ' km'
      : (b.distance / 149597870.7).toFixed(3) + ' AU';
    const temp = Math.round(b.temperature - 273.15) + ' °C';
    const summaries = [
      {
        Diameter: Math.round(b.radius * 2).toLocaleString('en-US') + ' km',
        Gravity: gravity,
        [b.exo ? 'T eq.' : solar ? 'Temperature' : 'Model T']: temp,
        Atmosphere: titan ? 'N₂ · CH₄' : b.air,
        [titan ? 'Compounds' : 'Period']: titan
          ? 'CH₄ · C₂H₆'
          : b.id
            ? b.period.toFixed(2) + ' d'
            : 'Central star',
      },
      {
        'Gas mix': b.air,
        Gravity: gravity,
        [b.exo ? 'T eq.' : 'Model T']: temp,
        Rotation: b.day.toFixed(1) + ' h',
      },
      {
        Radius: b.radius.toLocaleString('en-US') + ' km',
        Orbit: b.id ? orbit : 'Center',
        Gravity: gravity,
        [titan ? 'Lakes' : 'Model']: titan ? 'Hydrocarbons' : b.type,
      },
      {
        'Bulk gases': b.air,
        'Trace species': titan ? 'CH₂NH' : 'Unresolved',
        Mass: b.mass.toExponential(2) + ' kg',
        Temperature: b.temperature + ' K',
      },
    ];
    $('facts').replaceChildren();
    for (const [k, v] of Object.entries(summaries[tab])) {
      const row = document.createElement('div'),
        span = document.createElement('span');
      row.textContent = k;
      span.textContent = v;
      row.append(span);
      $('facts').append(row);
    }
    tabsInfo.forEach((el, i) => el.setAttribute('aria-pressed', i === tab));
    const source = titan
      ? 'https://science.nasa.gov/saturn/moons/titan/facts/'
      : solar
        ? 'https://ssd.jpl.nasa.gov/planets/phys_par.html'
        : 'https://exoplanetarchive.ipac.caltech.edu/';
    const notes = titan
      ? [
          [
            'Organic chemistry detected',
            'Liquid hydrocarbon lakes',
            '<a href="' + paper + '">Methanimine · ALMA ↗</a>',
          ],
          ['Nitrogen-rich atmosphere', 'Methane cycles through clouds', 'Photochemistry forms haze'],
          ['Water ice forms bedrock', 'Methane and ethane rivers', 'Terrain model is illustrative'],
          ['CH₂NH detected with ALMA', 'Prebiotic pathways under study', 'No evidence of life'],
        ][tab]
      : b.exo
        ? [
            'NASA archive · orbital fit',
            b.name === 'K2-18 c' ? 'Minimum mass · estimated radius' : 'Climate and terrain simulated',
            'Atmosphere unconfirmed',
          ]
        : solar
          ? ['Simplified circular orbit', 'Illustrative terrain and spin', 'Adapted visual scale']
          : [
              'Procedural environment',
              'Gravity from mass and radius',
              b.habitability === null
                ? 'Illustrative surface'
                : 'Habitability ' + b.habitability + '/100 · model',
            ];
    $('insights').innerHTML = notes.map((n) => '<div>' + n + '</div>').join('');
    if (hosts.includes(seed)) {
      const link = document.createElement('a');
      link.href = source;
      link.target = '_blank';
      link.rel = 'noopener';
      link.textContent = ' ↗';
      link.title = 'Scientific source';
      $('insights').firstChild.append(link);
    }
    document.querySelectorAll('#insights a').forEach((a) => {
      a.target = '_blank';
      a.rel = 'noopener';
    });
  }
  tabsInfo.forEach(
    (btn, i) =>
      (btn.onclick = () => {
        tab = i;
        read(active);
      }),
  );
  $('bookmark').onclick = () => {
    saved.add(record(), true);
    $('bookmark').setAttribute('aria-pressed', saved.has(record()));
    toast(saved.has(record()) ? 'Bookmark added' : 'Bookmark removed');
  };
  function enter(key = 'SOL', id = null, revision = 0) {
    seed = key;
    rev = revision;
    tab = 0;
    document.querySelector('dialog[open]')?.close();
    document.body.classList.add('bridge');
    $('space').prepend($('planet'));
    sim.enable(true);
    systems = hosts.includes(key) ? hosts.indexOf(key) : hosts.length;
    sim.overview(
      key,
      rev,
      id ?? (key === 'SOL' ? 4 : key === 'SATURN' ? 2 : hosts.includes(key) ? 1 : 3),
      read,
    );
    Array.from($('systems').children).forEach((el, i) => el.setAttribute('aria-pressed', i === systems));
    $('systems').children[systems].scrollIntoView({ block: 'nearest', inline: 'nearest' });
    window.scrollTo(0, 0);
  }
  function home() {
    if (!active) return enter();
    const picked = visited.rows[0];
    if (!document.body.classList.contains('bridge') && picked) enter(picked.seed, picked.id, picked.rev);
    else enter(seed, active.id, rev);
  }
  $('return').onclick = home;
  function travel() {
    select(seed, rev, active.id);
    if (hosts.includes(seed)) earn(0);
  }
  $('launch').onclick = $('marker').onclick = travel;
  const cardLabel = [
    ...hosts.map((h) =>
      h === 'SATURN'
        ? system(h).filter((b) => b.parent).length + ' moons'
        : system(h).filter((b) => b.id && !b.parent).length +
          (system(h).length === 2 ? ' planet' : ' planets'),
    ),
    'Create',
  ];
  [...names, 'Custom System'].forEach((name, i) => {
    const b = document.createElement('button');
    b.innerHTML = '<span>' + name + '</span><small>' + cardLabel[i] + '</small>';
    b.onclick = () => (i === hosts.length ? build() : enter(hosts[i]));
    $('systems').append(b);
  });
  $('back').onclick = () => enter(hosts[(systems + hosts.length - 1) % hosts.length]);
  $('forward').onclick = () => enter(hosts[(systems + 1) % hosts.length]);
  function build() {
    $('workshop').showModal();
    $('radius').focus();
  }
  function openRecord(r) {
    enter(r.seed, r.id, r.rev || 0);
  }
  function directory(title, rows, extra = '') {
    dialog(title, extra + '<div id="rows"></div>');
    if (!rows.length) $('rows').textContent = 'No entries yet.';
    rows.forEach((r) => {
      const b = document.createElement('button');
      b.textContent = r.name + ' · ' + (labels[r.seed] || 'Procedural · ' + r.seed.slice(-12));
      b.onclick = () => openRecord(r);
      $('rows').append(b);
    });
  }
  function simulation() {
    dialog(
      'Atmosphere simulator',
      '<p>Illustrative energy balance for ' +
        active.name +
        '. Adjust the incident flux, reflectivity and heat trapping. The model assumes uniform energy redistribution. Albedo and warming start at illustrative defaults.</p><div id="experiment"></div><output id="result"></output><button id="run">Fly through system</button>',
    );
    const ae = $('experiment');
    const current = sim.active();
    const host = active.parent ? current[active.parent] : active;
    const flux = host.id
      ? 5.670374419e-8 * current[0].temperature ** 4 * (current[0].radius / host.distance) ** 2
      : 1361;
    for (const [label, id, v, min, max] of [
      ['Stellar flux (W/m²)', 'flux', Math.max(1, Math.round(flux)), 1, Math.max(4000, Math.ceil(flux * 2))],
      ['Albedo A (%)', 'albedo', active.albedo ?? 30, 0, 99],
      ['Albedo B (%)', 'albedoB', active.albedo ?? 30, 0, 99],
      ['Greenhouse offset (K)', 'gasHeat', 33, 0, 350],
    ]) {
      ae.insertAdjacentHTML(
        'beforeend',
        '<label>' +
          label +
          ' <output></output><input type="range" min="' +
          min +
          '" max="' +
          max +
          '" id="' +
          id +
          '" value="' +
          v +
          '"></label>',
      );
    }
    ae.oninput = () => {
      for (const i of ae.querySelectorAll('input')) i.previousElementSibling.textContent = i.value;
      const rows = climate(...['flux', 'gasHeat', 'albedo', 'albedoB'].map((id) => $(id).valueAsNumber));
      const max = Math.max(...rows.map((r) => r.temp_K));
      $('result').innerHTML =
        rows
          .map(
            (r) =>
              '<strong>' +
              r.scenario +
              ' · ' +
              r.temp_K.toFixed(2) +
              ' K / ' +
              r.temp_C.toFixed(2) +
              ' °C</strong><meter aria-label="Scenario ' +
              r.scenario +
              ' in kelvin" min="0" max="' +
              max +
              '" value="' +
              r.temp_K +
              '"></meter>',
          )
          .join('') +
        'B − A · ' +
        rows[0].delta_B_A_K.toFixed(2) +
        ' K';
      $('csvExport').onclick = () => {
        const a = document.createElement('a');
        a.download = 'climate.csv';
        a.href = URL.createObjectURL(new Blob([csv(record(), rows)], { type: 'text/csv;charset=utf-8' }));
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      };
    };
    $('result').insertAdjacentHTML(
      'afterend',
      '<p>Higher albedo reflects more light, reducing absorbed energy. Simplified global equilibrium estimates. Both scenarios share flux and warming.</p><div class="row"><button id="resetClimate">Reset</button><button id="csvExport" class="amber">Export CSV</button></div>',
    );
    $('resetClimate').onclick = () => {
      for (const i of ae.querySelectorAll('input')) i.value = i.defaultValue;
      ae.oninput();
    };
    ae.oninput();
    $('run').onclick = () => {
      $('detail').close();
      travel();
      $('system').click();
    };
  }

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
    draft;
  $('terrainSeed').value = key;
  function update() {
    key = $('terrainSeed').value.trim().replace(/[:~]/g, '-') || 'Genesis';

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
    draft = [
      'BUILD',
      r,
      g,
      t,
      w,
      d,
      $('mix').selectedIndex,
      +$('ring').checked,
      [key, $('stellar').value, $('spacing').value, $('lunar').value].join(':'),
    ].join('~');
    const b = system(draft)[3];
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
    $('terrainSeed').value = crypto.randomUUID().slice(0, 8);
    update();
  };
  $('generate').onclick = () => {
    $('workshop').close();
    select(draft);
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
  const tools = studio({ api, sim, select, enter, dialog, toast, atlas, record });
  $('orbits').onclick = () => {
    const a = sim.active(),
      b = a[0].seed ? a[0] : a[3];
    tools.edit({ seed: b.seed, rev: b.revision, id: 3 }).catch((e) => toast(e.message));
  };
  const actions = {
    explore: () => {
      sim.recenter();
      window.scrollTo(0, 0);
    },
    travel,
    build,
    simulation,
    universe: () => sim.wide(true, true),
    galaxy: () => sim.wide(true),
    systems: () => {
      dialog(
        'Star systems',
        '<label>Search systems and destinations<input id="lookup" type="search"></label><div id="rows"></div>',
      );
      $('lookup').oninput = () => {
        const q = $('lookup').value.trim().toLowerCase();
        for (const b of $('rows').children)
          b.hidden = q ? !b.textContent.toLowerCase().includes(q) : b.dataset.body === 'yes';
      };
      for (const r of atlas) {
        const b = document.createElement('button');
        b.textContent = r.name + ' · ' + labels[r.seed];
        b.hidden = true;
        b.dataset.body = 'yes';
        b.onclick = () => openRecord(r);
        $('rows').append(b);
      }
      [...names, 'Custom system'].forEach((name, i) => {
        const b = document.createElement('button');
        b.textContent = name;
        b.onclick = () => {
          $('detail').close();
          i === hosts.length ? build() : enter(hosts[i]);
        };
        $('rows').append(b);
      });
    },
    planets: () =>
      directory(
        'Planet catalog',
        atlas.filter((b) => b.id && !b.parent),
      ),
    moons: () =>
      directory(
        'Natural satellites',
        atlas.filter((b) => b.parent),
      ),
    exo: () =>
      directory(
        'Exoplanets',
        atlas.filter((b) => b.id && b.exo),
      ),
    anomalies: () =>
      directory(
        'Orbital extremes',
        atlas.filter((b) => b.id && b.period < 2),
        '<p>Catalog objects with an orbital period under two Earth days. This is a local filter.</p>',
      ),
    bookmarks: () => directory('Bookmarks', saved.rows),
    mine: () => {
      directory(
        'My discoveries',
        visited.rows,
        '<p>Recent visits on this device</p><div class="row"><button id="private">My worlds</button><button id="public">Community</button></div>',
      );
      $('private').onclick = () => browse('worlds');
      $('public').onclick = () => browse('gallery');
    },
    community: () => browse('gallery'),
    index: () =>
      dialog(
        'Cosmic index',
        '<p>Unique catalog stars, planets and moons, including the Saturn subsystem once. The bar counts catalog entries and your local visits.</p><p>Orbital distances and body sizes use separate display scales. This is an educational simulation.</p><a class="source" href="https://www.solarsystemscope.com/textures/">Maps by Solar System Scope ↗</a><p>NASA-based imagery, resized and converted to WebP under <a class="source" href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>.</p>',
      ),
    network: () =>
      dialog(
        'Solana Mainnet',
        '<p>Connect Phantom to sign a login message and save discoveries. No transaction is required.</p><a href="/#token" class="source">Public token information ↗</a>',
      ),
    recenter: () => sim.recenter(),
    zoomOut: () => sim.zoom(1.25),
    zoomIn: () => sim.zoom(0.8),
    pause: () => {
      $('pause').click();
      $('halt').textContent = $('pause').title === 'Resume' ? '▶' : 'Ⅱ';
      $('halt').title = $('pause').title;
    },
    clean: () => {
      document.body.classList.toggle('clean');
      sim.resize();
    },
    full: () => $('full').click(),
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
    find: () => {
      dialog(
        'Methanimine detected on Titan',
        '<p>ALMA observations from 2024–2026 identified the first stable imine detected on Titan. Researchers are investigating how molecules like CH₂NH might contribute to prebiotic chemistry. This finding does not establish that Titan hosts life.</p><a class="source" href="' +
          paper +
          '">Read the original study ↗</a>',
      );
      $('content').insertAdjacentHTML(
        'beforeend',
        '<div class="row"><button id="recent">Visit log</button><button id="community">Gallery</button></div>',
      );
      $('recent').onclick = actions.mine;
      $('community').onclick = actions.community;
    },
    missions: () => {
      dialog(
        'Mission: Origins',
        goals.map((g, i) => '<p>' + (completed.includes(i) ? '✓' : '○') + ' ' + g + '</p>').join('') +
          '<p>Progress is stored on this device.</p>',
      );
      $('content').insertAdjacentHTML('beforeend', '<button id="medal">Explorer badge</button>');
      $('medal').onclick = actions.rewards;
      tools.hub();
    },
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
  $('rate').innerHTML = $('speed').innerHTML;
  $('rate').onchange = () => {
    $('speed').value = $('rate').value;
    $('speed').onchange();
  };
  $('speed').addEventListener('change', () => ($('rate').value = $('speed').value));
  $('showPanels').onclick = actions.clean;
  new MutationObserver(() => {
    const paused = $('pause').title === 'Resume';
    $('halt').textContent = paused ? '▶' : 'Ⅱ';
    $('halt').title = paused ? 'Resume' : 'Pause';
    $('halt').setAttribute('aria-label', $('halt').title);
  }).observe($('pause'), { attributes: true, attributeFilter: ['title'] });
  addEventListener('keydown', (e) => {
    if (document.querySelector('dialog[open]') || e.target.matches('input,select')) return;
    if (e.code === 'KeyH' || (e.key === 'Escape' && document.body.classList.contains('clean')))
      actions.clean();
    if (e.code === 'KeyG') sim.wide(true);
    if (e.key === '+' || e.key === '=') actions.zoomIn();
    if (e.key === '-') actions.zoomOut();
  });
  reveal();
  return { home, community: actions.community };
}
