import { climate, csv, orbits, AU } from './science.mjs';
import { hosts, system } from './system.mjs';
const $ = (id) => document.getElementById(id);
function button(parent, text, fn) {
  const b = document.createElement('button');
  b.textContent = text;
  b.onclick = fn;
  parent.append(b);
  return b;
}
export function compare(root, name, seed, rev) {
  root.insertAdjacentHTML(
    'beforeend',
    '<label><input id="ab" type="checkbox"> Compare A / B</label><label hidden id="second">Albedo B (%) <output></output><input id="reflect" type="range" min="0" max="99"></label>',
  );
  $('result').insertAdjacentHTML(
    'afterend',
    '<div id="bars"></div><div class="row"><button id="resetLab">Reset</button><button hidden id="csv">Download CSV</button></div>',
  );
  const inputs = [...root.querySelectorAll('input[type=range]')];
  let rows;
  function render() {
    const both = $('ab').checked;
    $('second').hidden = $('csv').hidden = !both;
    for (const i of inputs) i.previousElementSibling.textContent = i.value;
    rows = climate(+$('flux').value, +$('gasHeat').value, +$('albedo').value, +$('reflect').value);
    $('result').textContent = both
      ? 'B − A = ' + rows[0].delta_B_A_K.toFixed(2) + ' K'
      : 'Simulated temperature ' +
        rows[0].K.toFixed(2) +
        ' K · Earth-temperature similarity ' +
        Math.max(0, Math.round(100 - Math.abs(rows[0].K - 288) * 0.7)) +
        '% · not a life prediction';
    $('bars').innerHTML = both
      ? rows
          .map(
            (r) =>
              '<p>' +
              r.scenario +
              ' · ' +
              r.K.toFixed(2) +
              ' K / ' +
              r.C.toFixed(2) +
              ' °C</p><div style="width:' +
              (100 * r.K) / Math.max(...rows.map((x) => x.K)) +
              '%"></div>',
          )
          .join('') +
        '<p>Higher albedo reflects more light, leaving less energy to absorb. Simplified global equilibrium + warming offset. No inference about life.</p>'
      : '';
  }
  root.oninput = (e) => {
    if (e.target === $('ab')) $('reflect').value = $('albedo').value;
    render();
  };
  $('resetLab').onclick = () => {
    for (const i of inputs) i.value = i.defaultValue;
    $('reflect').value = $('albedo').value;
    render();
  };
  $('csv').onclick = () => {
    const link = document.createElement('a');
    link.download = 'titan-climate.csv';
    link.href = URL.createObjectURL(
      new Blob([csv(rows, name, seed, rev)], { type: 'text/csv;charset=utf-8' }),
    );
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 3000);
  };
  render();
}
export function field({ dialog, sim, record, enter, api, toast, atlas }) {
  const call = (cmd, data = {}) => api('field/' + cmd, data);
  const safe =
    (fn) =>
    async (...args) => {
      try {
        await fn(...args);
      } catch (e) {
        toast(e.message);
      }
    };
  const panel = (name, html) => {
    dialog(name, '<div class="field">' + html + '</div>');
    $('detail').scrollTop = 0;
  };
  async function edit() {
    const { seed, rev, id } = record(),
      base = { seed, rev };
    let history = await call('versions', base);
    const projects = await call('projects');
    panel(
      'Orbit history',
      '<p id="project"></p><label>Planet <select id="bodySelect"></select></label><label>Distance (AU)<input type="number" step="any" id="au" max="100" min="0"><input aria-label="Orbital distance" id="orbitSlide" type="range" min=".000001" step=".000001"></label><output id="change" aria-live="polite"></output><div class="row"><button id="cancelOrbit">Cancel</button><button id="commitOrbit">Save new version</button></div><p>Live preview · Circular orbits, compressed display scale. Checks star and planet overlap only. Long-term stability unknown. Climate stays at baseline.</p><div id="history"></div><h3>My systems</h3><div id="projects"></div>',
    );
    const box = $('detail');
    box.classList.add('orbitEditor');
    if (matchMedia('(max-width:900px)').matches) $('space').scrollIntoView({ block: 'start' });
    const pick = $('bodySelect'),
      num = $('au'),
      slider = $('orbitSlide'),
      save = $('commitOrbit');
    for (const b of system(seed, rev)) if (b.id && !b.parent) pick.add(new Option(b.name, b.id));
    pick.value = String(system(seed, rev)[id]?.parent || id || 1);
    let models,
      busy = false;
    const revert = () => sim.preview(models, +pick.value);
    box.addEventListener(
      'close',
      () => {
        box.classList.remove('orbitEditor');
        if (sim.active()[0] === star && !box.open) sim.preview(models, id);
      },
      { once: true },
    );
    const star = sim.active()[0];
    function preview() {
      const planet = +pick.value,
        b = models[planet],
        au = num.valueAsNumber;
      save.disabled = true;
      try {
        const next = orbits(seed, rev, { ...history.at(-1).changes, [planet]: au });
        const p = next[planet];
        sim.preview(next, planet);
        $('change').textContent =
          (b.distance / AU).toFixed(6) +
          ' → ' +
          au.toFixed(6) +
          ' AU · ' +
          b.period.toFixed(4) +
          ' → ' +
          p.period.toFixed(4) +
          ' days';
        save.disabled = busy || Math.abs(b.distance - p.distance) < 1e-7;
      } catch (e) {
        revert();
        $('change').textContent = e.message;
      }
    }
    function choose() {
      const value = models[+pick.value].distance / AU;
      slider.max = Math.min(100, Math.max(value * 3, 0.1));
      slider.value = num.value = value;
      revert();
      $('change').textContent = value.toFixed(6) + ' AU · ' + models[+pick.value].period.toFixed(4) + ' days';
      save.disabled = true;
    }
    async function commit(data) {
      if (busy) return;
      busy = true;
      save.disabled = true;
      const { project, version } = history.at(-1);
      try {
        history = await call('edit', { ...base, project, parent: version, ...data });
        if (box.open && $('bodySelect') === pick) {
          draw();
          toast('Private version saved');
        }
      } catch (e) {
        save.disabled = false;
        toast(e.message);
      } finally {
        busy = false;
      }
    }
    function draw() {
      const latest = history.at(-1);
      models = orbits(seed, rev, latest.changes);
      $('project').textContent =
        (hosts.includes(seed) ? 'Simulated copy · ' : 'Private · ') +
        seed +
        ' / G' +
        rev +
        ' / v' +
        latest.version;
      $('history').replaceChildren();
      for (const h of history.slice().reverse()) {
        const label =
          'v' +
          h.version +
          ' · ' +
          h.date.slice(0, 16).replace('T', ' ') +
          ' UTC ' +
          h.diff.map((d) => d.name + ' ' + d.from.toFixed(5) + ' → ' + d.to.toFixed(5) + ' AU').join(', ');
        button($('history'), (h === latest ? 'Current ' : 'Restore ') + label, () =>
          commit({ restore: h.version }),
        ).disabled = h === latest;
      }
      choose();
    }
    for (const p of projects)
      button($('projects'), p.seed + ' / G' + p.rev, () => {
        enter(p.seed, 1, p.rev);
        setTimeout(safe(edit), 50);
      });
    pick.onchange = choose;
    slider.oninput = () => {
      num.value = slider.value;
      preview();
    };
    num.oninput = () => {
      slider.max = Math.min(100, Math.max(+slider.max, +num.value));
      slider.value = num.value;
      preview();
    };
    $('cancelOrbit').onclick = () => box.close();
    save.onclick = () => commit({ planet: +pick.value, au: num.valueAsNumber });
    draw();
  }

  const mission = [
    { seed: 'SOL', id: 4 },
    { seed: 'TRAPPIST-1', id: 1 },
  ];
  const label = (s) => system(s.seed)[s.id].name;
  const visit = (s) => enter(s.seed, s.id);
  let stops = [...mission],
    title = 'From Titan to TRAPPIST-1e',
    room,
    following = false,
    position = -1;
  const url = (id) => location.origin + '/app#route=' + id;
  const linkId = () => new URLSearchParams(location.hash.slice(1)).get('route');
  function group() {
    if (!$('presence') || !room) return;
    $('presence').textContent =
      room.title +
      ' · ' +
      room.present +
      ' online · ' +
      (room.guide ? 'Guide' : 'Explorer') +
      ' · ' +
      label(room.stops[room.index]);
    $('follow').textContent = following ? 'Explore freely' : 'Follow guide';
    const fingerprint = room.id + ':' + room.guide;
    if ($('shared').dataset.controls === fingerprint && $('shared').childElementCount) return;
    $('shared').dataset.controls = fingerprint;
    $('shared').replaceChildren();
    room.stops.forEach((s, i) => {
      button($('shared'), 'Visit ' + label(s), () => {
        following = false;
        visit(s);
      });
      if (room.guide)
        button(
          $('shared'),
          'Propose ' + (i + 1),
          safe(() => sync({ index: i })),
        );
    });
  }
  async function sync(data = {}) {
    const id = linkId();
    if (!id) return;
    const next = await call('room', { id, ...data });
    if (id !== linkId()) return;
    room = next;
    group();
    if (following && position !== room.index) {
      if (
        $('detail').open &&
        (!$('team') || $('team').hidden || $('observation').value !== $('observation').defaultValue)
      ) {
        following = false;
        group();
        toast('Group moved. Finish your draft and follow again.');
        return;
      }
      position = room.index;
      visit(room.stops[position]);
    }
  }
  setInterval(async () => {
    if (!linkId()) return;
    try {
      await sync();
    } catch (e) {
      if ($('presence')) $('presence').textContent = 'Offline · ' + e.message;
      else if (room) toast(e.message);
      room = null;
      position = -1;
      $('shared')?.replaceChildren();
    }
  }, 4000);
  async function routes() {
    const book = await call('book');
    panel(
      'Expeditions',
      '<div id="team" hidden><h3>Private room</h3><p id="presence" role="status"></p><button id="follow">Follow guide</button><button id="leave">Leave room</button><div id="shared"></div></div><h3 id="objective"></h3><p id="hint"></p><div id="task"></div><label>Private observation<textarea id="observation" maxlength="1200"></textarea></label><button id="note">Save note</button><button id="pauseTrip">Pause & explore</button><hr><h3>Plan a route</h3><label>Title<input id="routeTitle" maxlength="80"></label><label>Catalog stop<select id="dest"></select></label><button id="addStop">Add stop</button><div id="itinerary"></div><button id="shareRoute">Share snapshot</button><p>Anyone with the link and access to the app can join for seven days. Notes stay private.</p><div id="links"></div>',
    );
    if (linkId()) {
      $('team').hidden = false;
      $('follow').onclick = safe(async () => {
        following = !following;
        position = -1;
        await sync();
      });
      $('leave').onclick = safe(async () => {
        await call('room', { id: linkId(), leave: true });
        history.replaceState(null, '', location.pathname);
        room = null;
        following = false;
        position = -1;
        $('team').hidden = true;
      });
      try {
        await sync();
      } catch (e) {
        $('presence').textContent = e.message;
      }
    }
    const current = record(),
      step = book.step,
      target = mission[step],
      here = target && label(target) === current.name;
    $('observation').defaultValue = $('observation').value = book.note;
    async function save(step) {
      await call('book', { step, note: $('observation').value.trim() });
      $('observation').defaultValue = $('observation').value;
      toast('Observation saved');
    }
    $('note').onclick = safe(() => save(step));
    $('pauseTrip').onclick = safe(async () => {
      await save(step);
      following = false;
      $('detail').close();
    });
    $('objective').textContent = [
      '01 / Titan · Identify a gas',
      '02 / TRAPPIST-1e · Assess the climate',
      '✓ Expedition complete',
    ][step];
    $('hint').textContent = [
      'Check Atmosphere on Titan. Choose a gas and record your observation.',
      'Inspect the orbital period and climate evidence below. Which temperature is known?',
      'Titan: 94 K at the surface. TRAPPIST-1e: ' +
        system('TRAPPIST-1')[1].temperature +
        ' K equilibrium estimate. Atmospheric warming may change the surface temperature. Neither value establishes life.',
    ][step];
    if (target && !here)
      button($('task'), 'Resume at ' + label(target), () => {
        following = false;
        visit(target);
      });
    if (here) {
      const p = system(target.seed)[target.id];
      $('task').innerHTML = step
        ? '<p>Period ' +
          p.period.toFixed(3) +
          ' days · ' +
          (p.distance / AU).toFixed(4) +
          ' AU. The archive models energy balance. Surface conditions remain uncertain.</p><label>Evidence<select id="answer"><option>Select</option><option>Measured surface</option><option>Estimated equilibrium</option></select></label>'
        : '<label>Atmospheric component<select id="answer"><option>Select</option><option>Nitrogen</option><option>Methane</option><option>Oxygen as the main gas</option></select></label>';
      button(
        $('task'),
        'Complete stop',
        safe(async () => {
          const n = $('answer').selectedIndex;
          if (step ? n !== 2 : ![1, 2].includes(n) || !$('observation').value.trim())
            return toast('Check the evidence and observation.');
          await save(step + 1);
          await routes();
        }),
      );
    }
    $('routeTitle').value = title;
    $('routeTitle').oninput = (e) => (title = e.target.value);
    atlas.forEach((b, i) => $('dest').add(new Option(b.name + ' · ' + b.seed, i)));
    function preview() {
      $('itinerary').replaceChildren();
      stops.forEach((s, i) => {
        const row = document.createElement('div');
        $('itinerary').append(row);
        button(row, i + 1 + ' · ' + label(s), () => visit(s));
        for (const [text, delta] of [
          ['↑', -1],
          ['↓', 1],
        ]) {
          const b = button(row, text, () => {
            stops.splice(i + delta, 0, ...stops.splice(i, 1));
            preview();
          });
          b.disabled = !stops[i + delta];
          b.ariaLabel = 'Move ' + label(s) + (delta < 0 ? ' up' : ' down');
        }
        button(row, 'Remove', () => {
          stops.splice(i, 1);
          preview();
        });
      });
    }
    $('addStop').onclick = () => {
      const { seed, id } = atlas[$('dest').selectedIndex];
      stops.push({ seed, id });
      preview();
    };
    preview();
    async function links() {
      const area = $('links'),
        items = await call('links');
      area.replaceChildren();
      for (const r of items.reverse()) {
        const input = document.createElement('input');
        input.readOnly = true;
        input.ariaLabel = 'Invitation link';
        input.value = url(r.id);
        input.onclick = () => input.select();
        area.append(input);
        button(
          area,
          'Join · ' + r.title,
          safe(async () => {
            following = false;
            position = -1;
            location.hash = 'route=' + r.id;
            await routes();
          }),
        );
        button(
          area,
          'Revoke',
          safe(async () => {
            await call('revoke', { id: r.id });
            await links();
            if (linkId() === r.id) {
              history.replaceState(null, '', location.pathname);
              room = null;
              following = false;
              $('team').hidden = true;
            }
          }),
        );
      }
    }
    $('shareRoute').onclick = safe(async () => {
      await call('share', { title, stops });
      await links();
      $('links').scrollIntoView();
    });
    await links();
  }
  api('mode')
    .then(({ beta }) => {
      if (!beta) return;
      $('report').hidden = false;
      $('report').onclick = () => {
        const fields = {
          task: ['A', 'B', 'C', 'D'],
          result: ['Done', 'Stopped', 'Blocked'],
          help: ['None', 'Hint', 'Guided'],
          device: ['Mobile', 'Desktop', 'Tablet'],
          severity: ['Minor', 'Major', 'Blocking', 'Privacy or loss'],
          issue: ['Navigation', 'Readability', 'Loading', 'Saving', 'Group', 'Other'],
        };
        panel(
          'Report issue',
          '<form id="feedback">' +
            Object.entries(fields)
              .map(
                ([k, opts]) =>
                  '<label>' +
                  k +
                  '<select name="' +
                  k +
                  '">' +
                  opts.map((o) => '<option>' + o + '</option>').join('') +
                  '</select></label>',
              )
              .join('') +
            '<label>Duration (seconds)<input name="seconds" type="number" min="0" max="7200" required></label><label><input type="checkbox" required> I consent to sharing these fields and my participant ID with the beta moderator for 30 days. Ask them to delete by ID.</label><button>Send report</button></form>',
        );
        $('feedback').onsubmit = safe(async (e) => {
          e.preventDefault();
          const d = Object.fromEntries(new FormData(e.target));
          const { id } = await api('report', { ...d, seconds: +d.seconds, consent: true });
          panel('Report received', '<p>Deletion ID: ' + id + '</p>');
        });
      };
    })
    .catch(() => {});
  if (linkId()) setTimeout(safe(routes), 200);
  return { edit: safe(edit), routes: safe(routes) };
}
