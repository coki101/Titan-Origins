import { scene } from './scene.mjs';
import { destination, plans, range, pad, stages, nearest } from './field.mjs';
const $ = (id) => document.getElementById(id),
  q = new URLSearchParams(location.search);
const b = destination(q.get('seed'), Number(q.get('id')), Number(q.get('rev')));
let socket, state, tag, mode, timer, audio, volume, engine;
const keys = new Set(),
  panel = document.querySelector('aside');
function note(s) {
  $('note').textContent = s;
  clearTimeout(timer);
  timer = setTimeout(() => ($('note').textContent = ''), 3500);
}
function send(op, data = {}) {
  if (socket?.readyState === 1) socket.send(JSON.stringify({ op, ...data }));
}
const actions = {
  flight: ['auto'],
  orbit: ['descend', 'dock'],
  docked: ['undock'],
  descent: ['auto'],
  landed: ['exit', 'launch'],
  ascent: ['auto'],
  foot: ['mine', 'drive', 'assist', 'board', 'jump'],
  rover: ['exit', 'board'],
};
const labels = {
  exit: 'Disembark',
  auto: 'Autopilot',
  descend: 'Land',
  launch: 'Lift off',
  mine: 'Extract',
  assist: 'Assist crew',
  drive: 'Drive',
  board: 'Board ship',
};
function show({ world: w, p, peers }) {
  $('link').textContent = tag + ' · ' + peers.length + ' online';
  $('phase').textContent = p.mode + (p.auto ? ' / auto' : '');
  if (mode !== p.mode) {
    mode = p.mode;
    $('actions').replaceChildren(
      ...actions[mode].map((op) => {
        const el = document.createElement('button');
        el.dataset.op = op;
        el.textContent = labels[op] || op;
        return el;
      }),
    );
  }
  $('telemetry').textContent =
    'X ' +
    p.x.toFixed(1) +
    '  Z ' +
    p.z.toFixed(1) +
    '  ALT ' +
    (p.alt + p.jump).toFixed(1) +
    ' m · ' +
    p.speed.toFixed(1) +
    ' m/s · ' +
    b.temperature +
    ' K · ' +
    b.gravity.toFixed(2) +
    ' g';
  $('vitals').textContent = [
    'O₂ ' + Math.ceil(p.o2),
    'HP ' + Math.ceil(p.hp),
    'Energy ' + Math.ceil(p.energy),
    'Fuel ' + Math.ceil(p.fuel),
  ].join(' · ');
  $('guide').textContent = ['flight', 'ascent', 'descent'].includes(mode)
    ? 'Hold W or tap Autopilot · S to brake'
    : mode === 'foot' || mode === 'rover'
      ? 'Ship ' + Math.round(range(p, pad)) + ' m · Ore ' + p.ore + ' · Samples ' + p.samples
      : mode === 'landed'
        ? 'Touchdown · exit to explore'
        : mode === 'orbit'
          ? 'Orbit · dock to refuel'
          : 'Fuel tanks full';
  $('bag').textContent =
    p.ore +
    ' minerals · ' +
    p.samples +
    ' samples · ' +
    (w.science >= 10 ? 'Enhanced drill' : 'Standard drill');
  $('missions').textContent = stages.map((s, i) => (p.done.includes(i) ? '✓ ' : '○ ') + s).join(' · ');
  $('colony').textContent =
    'Shift ' +
    w.cycles +
    ' · ' +
    w.pop +
    ' settlers · ' +
    w.food +
    ' food · ' +
    w.power +
    ' power · ' +
    w.ore +
    ' ore · ' +
    w.alloy +
    ' alloy · ' +
    w.science +
    ' research. ' +
    w.buildings
      .map((f) => plans[f.type][0] + ' L' + f.level + ' / ' + f.hp + '% ' + (f.online ? 'ON' : 'OFF'))
      .join(' · ');
  const a = nearest(w.agents, p);
  $('crew').textContent =
    a.name +
    ' · ' +
    a.job +
    ' · ' +
    range(a, p).toFixed(1) +
    ' m · ' +
    a.goal +
    ' · ' +
    a.energy +
    ' energy · ' +
    a.trust +
    ' trust';
  const ctx = $('radar').getContext('2d');
  ctx.clearRect(0, 0, 154, 154);
  ctx.save();
  ctx.translate(77, 77);
  ctx.fillStyle = '#061521cc';
  ctx.strokeStyle = '#89e9ff88';
  for (const r of [75, 50, 25]) {
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    if (r === 75) {
      ctx.fill();
      ctx.clip();
    }
    ctx.stroke();
  }
  ctx.rotate(p.yaw);
  function dot(v, color, s = 4) {
    ctx.fillStyle = color;
    ctx.fillRect((v.x - p.x) * 2 - s / 2, (v.z - p.z) * 2 - s / 2, s, s);
  }
  w.nodes.forEach((n) => dot(n, 'cyan'));
  w.agents.forEach((v) => dot(v, 'orange'));
  w.buildings.forEach((f) => dot(f, 'lime', 6));
  peers.filter((v) => v.tag !== tag).forEach((v) => dot(v, 'pink', 6));
  dot(p.rover, 'yellow', 6);
  dot(pad, 'white', 7);
  ctx.restore();
  ctx.fillStyle = 'white';
  ctx.fillText('▲', 72, 80);
  if (engine) engine.frequency.value = 45 + Math.abs(p.speed) * 2;
}
function connect() {
  const u = new URL('/live' + location.search, location.href);
  u.protocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
  socket = new WebSocket(u);
  socket.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.hello) {
      tag = m.hello;
      $('talk').hidden = !m.ai;
    }
    if (m.p) {
      state = m;
      show(m);
    }
    if (m.note) {
      note(m.note);
      $('feedback').textContent = m.note;
    }
    if (m.chat) {
      $('log').textContent = ($('log').textContent + ' ' + m.chat).slice(-600);
      note(m.chat);
    }
  };
  socket.onclose = (e) => {
    $('link').textContent = e.code === 4001 ? 'Active in another tab' : 'Disconnected';
    if (e.code === 1013) $('link').textContent = 'Destination at capacity';
    if (![4001, 1013, 1008].includes(e.code)) setTimeout(connect, 2500);
  };
}
async function start() {
  if (!b) throw Error('Choose a rocky planet or moon in Mission Control.');
  $('name').textContent = b.name;
  $('science').textContent =
    b.air +
    ' · ' +
    b.temperature +
    ' K · ' +
    b.gravity.toFixed(2) +
    ' g · water index ' +
    b.water +
    ' · ' +
    (b.habitability == null ? 'Catalog + model' : 'Model suitability ' + b.habitability + '/100') +
    '. Simulated samples do not imply life.';
  const view = scene(b);
  if (!(await fetch('/api/pilot', { method: 'POST' })).ok) throw Error('Cannot start guest session');
  plans.forEach(([name, cost, power], i) =>
    $('plan').add(new Option(name + ' · ' + cost + ' ore / ' + power + ' power', i)),
  );
  connect();
  $('menu').onclick = () => (panel.hidden = !panel.hidden);
  $('close').onclick = () => (panel.hidden = true);
  $('hide').onclick = () => {
    const main = document.querySelector('main');
    main.hidden = !main.hidden;
  };
  $('save').onclick = () => send('save');
  $('camera').onclick = () => view.camera();
  $('full').onclick = () =>
    document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.();
  $('quality').onchange = (e) => view.quality(e.target.selectedIndex);
  $('sound').onclick = () => {
    if (!audio) {
      audio = new AudioContext();
      engine = audio.createOscillator();
      volume = audio.createGain();
      volume.gain.value = 0;
      engine.connect(volume).connect(audio.destination);
      engine.start();
    }
    volume.gain.value = volume.gain.value ? 0 : 0.05;
    $('sound').textContent = volume.gain.value ? 'Audio on' : 'Audio off';
  };
  document.onclick = (e) => {
    const op = e.target.dataset.op;
    if (op) send(op, { type: Number($('plan').value) });
  };
  for (const id of ['chat', 'talk'])
    $(id).onsubmit = (e) => {
      e.preventDefault();
      const input = e.target.querySelector('input');
      send(id, { text: input.value });
      input.value = '';
    };
  for (const el of document.querySelectorAll('[data-key]')) {
    el.onpointerdown = (e) => {
      el.setPointerCapture(e.pointerId);
      keys.add(el.dataset.key);
    };
    el.onlostpointercapture = () => keys.delete(el.dataset.key);
  }
  window.onkeydown = (e) => {
    if (e.target.matches('input,select') || e.repeat) return;
    const k = e.key.toLowerCase();
    keys.add(k);
    if (k === 'c') view.camera();
    if (k === 'h') $('hide').click();
    if (k === ' ') {
      e.preventDefault();
      send('jump');
    }
    if (k === 'escape') panel.hidden = true;
  };
  window.onkeyup = (e) => keys.delete(e.key.toLowerCase());
  window.onblur = () => keys.clear();
  setInterval(
    () =>
      send('input', {
        drive: keys.has('w') - keys.has('s'),
        turn: keys.has('d') - keys.has('a'),
        boost: keys.has('shift'),
      }),
    90,
  );
  function frame() {
    if (state) view.render(state, tag, !panel.hidden && mode === 'foot');
    requestAnimationFrame(frame);
  }
  frame();
}
start().catch((e) => {
  $('link').textContent = e.message;
  console.error(e);
});
