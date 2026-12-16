import { token } from './token.mjs';
const $ = (id) => document.getElementById(id);
const shapes = {
  eye: 'M2 12Q12-4 22 12Q12 28 2 12M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  galactic:
    'M12 12C14 6 22 11 19 17S4 24 2 14M12 12C10 18 2 13 5 7S20 0 22 10M13 12a1 1 0 1 1-2 0 1 1 0 1 1 2 0',
  flag: 'M4 23V2Q9 0 14 4L21 3V14Q15 16 11 12L4 13',
  target:
    'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M18 12a6 6 0 1 1-12 0 6 6 0 1 1 12 0M12 0v5m0 14v5M0 12h5m14 0h5',
  star: 'M12 2l3 6 7 1-5 5 1 8-6-4-6 4 1-8-5-5 7-1z',
  stars: 'M12 1Q12 12 1 12Q12 12 12 23Q12 12 23 12Q12 12 12 1M3 3l2 2m14 0 2-2M3 21l2-2m14 0 2 2',
  moon: 'M14 2A10 10 0 1 0 22 15A9 9 0 0 1 14 2ZM7 10a1 1 0 1 1-2 0 1 1 0 1 1 2 0M12 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  globe: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12q9-6 20 0M3 17q9-6 18 0M5 6q6-3 14-1',

  home: 'M2 12 12 2l10 10M5 10v11h5v-6h4v6h5V10',
  lab: 'M8 3h8m-6 0v7L4 20q0 1 1 1h14q1 0 1-1L14 10V3M8 14h8',
  orbit: 'M19 12a7 7 0 1 1-14 0 7 7 0 1 1 14 0M5 11C-6 21 9 19 18 13S23 5 17 7',
  gear: 'M4 5l4-2 2 2h4l2-2 4 2-1 4 3 2v3l-3 2 1 3-4 2-2-2h-4l-2 2-4-2 1-3-3-2v-3l3-2zM16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  group:
    'M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M5 21a7 7 0 0 1 14 0M3 6q6 4 0 7M21 6q-6 4 0 7M1 20q0-5 5-5m17 5q0-5-5-5',
  ship: 'M6 13Q10 3 22 2 21 14 11 18ZM8 10H4L1 15h6m7 1v4l-5 3v-6M6 18l-3 3M17 9a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  box: 'M2 7 12 2 22 7v11l-10 5-10-5zM2 7l10 5 10-5M12 12v11M7 5l10 5v5',
  layers: 'M1 7 12 2 23 7 12 12zM1 12l11 5 11-5M1 17l11 5 11-5',
  atom: 'M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0M10 10 5 5m9 5 5-5m-9 9-5 5m9-5 5 5M6 4a2 2 0 1 1-4 0 2 2 0 1 1 4 0M22 4a2 2 0 1 1-4 0 2 2 0 1 1 4 0M6 20a2 2 0 1 1-4 0 2 2 0 1 1 4 0M22 20a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  gift: 'M2 9h20v4H2zM4 13v9h16v-9M12 9v13m0-13C-4 8 9-6 12 9 15-6 28 8 12 9Z',
  pin: 'M12 22Q-3 8 7 4q5-4 10 0 10 4-5 18ZM15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  play: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M10 7l7 5-7 5z',
};
export function decorate() {
  document.querySelectorAll('[data-glyph]').forEach((n) => {
    if (n.querySelector('svg')) return;
    n.insertAdjacentHTML(
      'afterbegin',
      '<svg class="glyph" aria-hidden="true" viewBox="0 0 24 24"><path d="' +
        shapes[n.dataset.glyph] +
        '"/></svg>',
    );
  });
}
decorate();
// Contract and launch links are public, read-only values managed in GitHub token.mjs.
// A real Solana mint and a matching Pump.fun URL are required before enabling purchase.
const base58 = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
const caValid = typeof token.ca === 'string' && base58.test(token.ca);
const buy = $('buy');
if ($('ticker') && /^[A-Za-z0-9]{1,15}$/.test(token.ticker)) {
  $('ticker').textContent = '$' + token.ticker;
  const label = buy?.querySelector('.pump-label');
  if (label) label.textContent = 'BUY $' + token.ticker;
}
if ($('ca') && caValid) {
  $('ca').textContent = token.ca;
  $('ca').classList.add('configured');
  if ($('copy')) {
    $('copy').disabled = false;
    $('copy').title = 'Copy contract address';
    let resetCopy;
    $('copy').onclick = async () => {
      const label = document.querySelector('#token .ca-label');
      const feedback = (message) => {
        clearTimeout(resetCopy);
        label.textContent = message;
        resetCopy = setTimeout(() => { label.textContent = 'CONTRACT ADDRESS'; }, 2200);
      };
      try {
        await navigator.clipboard.writeText(token.ca);
        feedback('COPIED');
      } catch {
        const range = document.createRange();
        range.selectNodeContents($('ca'));
        getSelection()?.removeAllRanges();
        getSelection()?.addRange(range);
        feedback('COPY MANUALLY');
      }
    };
  }
  let pump = null;
  try {
    const u = new URL(token.buyUrl);
    if (u.protocol === 'https:' && !u.username && !u.password && !u.port && u.hostname === 'pump.fun' && u.pathname === '/coin/' + token.ca) pump = u.href;
  } catch { /* No public launch URL yet */ }
  if (pump && buy) {
    fetch('/api/mint', { cache: 'no-store' })
      .then(r => r.json())
      .then(({ verified }) => {
        if (verified === true) {
          buy.href = pump;
          buy.target = '_blank';
          buy.rel = 'noopener noreferrer';
          buy.removeAttribute('aria-disabled');
          buy.removeAttribute('tabindex');
          buy.removeAttribute('title');
        } else {
          buy.title = 'Mint not verified on Solana Mainnet';
        }
      }).catch(() => { buy.title = 'Mint verification unavailable'; });
  }
}
if ($('social')) {
  try {
    const x = new URL(token.xUrl);
    const segments = x.pathname.split('/').filter(Boolean);
    if (x.protocol === 'https:' && !x.username && !x.password && !x.port && x.hostname === 'x.com' && segments.length === 1 &&
        /^[A-Za-z0-9_]{1,15}$/.test(segments[0]) && !x.search && !x.hash) {
      for (const id of ['social', 'footerSocial']) {
        const link = $(id);
        if (!link) continue;
        link.href = x.href;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.removeAttribute('aria-disabled');
        link.removeAttribute('tabindex');
        link.removeAttribute('title');
      }
    }
  } catch { /* No X profile has been configured */ }
}
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
export function reveal() {
  Promise.race([
    Promise.all([
      document.fonts.ready,
      ...Array.from(document.querySelectorAll('img[data-first]'), (img) => img.decode().catch(() => {})),
    ]),
    new Promise((r) => setTimeout(r, 5000)),
  ]).then(() =>
    requestAnimationFrame(() => requestAnimationFrame(() => document.querySelector('.boot')?.remove())),
  );
}
if (!reduced)
  addEventListener('pointermove', (e) => {
    const root = document.documentElement.style;
    root.setProperty('--shift', (e.clientX / innerWidth - 0.5) * 16 + 'px');
    root.setProperty('--rise', (e.clientY / innerHeight - 0.5) * 8 + 'px');
  });
// CH2=NH, schematic planar geometry rotating about its vertical axis.
for (const canvas of document.querySelectorAll('.molecule')) {
  const g = canvas.getContext('2d');
  canvas.width = 440;
  canvas.height = 300;
  let active = true,
    handle,
    last = -100;
  function draw(t) {
    if (!active) return;
    if (!reduced) handle = requestAnimationFrame(draw);
    if (t - last < 48) return;
    last = t;
    const angle = Math.sin(t * 0.00065) * 0.85;
    g.clearRect(0, 0, 440, 300);
    const points = [
      [-60, 0, 48, '#ff7608'],
      [58, 0, 44, '#128cff'],
      [-130, -96, 25, '#b3deff'],
      [-130, 96, 25, '#b3deff'],
      [130, -96, 25, '#b3deff'],
    ].map(([x, y, r, c]) => {
      const k = 545 / (600 + x * Math.sin(angle));
      return [220 + k * (x * Math.cos(angle) * 0.95 - y * 0.3), 150 + k * (y * 0.95 + x * 0.3), k * r, c];
    });
    for (const [a, b, d] of [
      [0, 1, -10],
      [0, 1, 10],
      [0, 2, 0],
      [0, 3, 0],
      [1, 4, 0],
    ]) {
      for (const [w, c] of [
        [18, '#193d67'],
        [11, '#529fcc'],
        [4, 'white'],
      ]) {
        g.lineWidth = w;
        g.strokeStyle = c;
        g.beginPath();
        g.moveTo(points[a][0], points[a][1] + d);
        g.lineTo(points[b][0], points[b][1] + d);
        g.stroke();
      }
    }
    for (const [x, y, r, c] of points) {
      const grad = g.createRadialGradient(x - r * 0.36, y - r * 0.4, 0, x, y, r);
      for (const [n, col] of [
        [0, 'white'],
        [0.29, c],
        [0.8, '#061122'],
        [0.93, c],
        [1, 'white'],
      ])
        grad.addColorStop(n, col);
      g.shadowBlur = 22;
      g.shadowColor = c;
      g.fillStyle = grad;
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fill();
      g.shadowBlur = 0;
    }
  }
  draw(0);
  new IntersectionObserver(([e]) => {
    active = e.isIntersecting;
    cancelAnimationFrame(handle);
    draw(performance.now());
  }).observe(canvas);
}
