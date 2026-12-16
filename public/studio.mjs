import { system } from './system.mjs';
import { AU, orbits } from './science.mjs';
const $ = (id) => document.getElementById(id);
const option = (text, val) => new Option(text, val);
const button = (parent, text, fn) => {
  const b = document.createElement('button');
  b.textContent = text;
  b.onclick = async () => {
    b.disabled = true;
    try {
      await fn();
    } catch (e) {
      $('feedback').textContent = e.message;
    } finally {
      b.disabled = false;
    }
  };
  $(parent).append(b);
  return b;
};
export function studio({ sim, select, enter, dialog, api, toast, atlas, record }) {
  const call = (op, x = {}) => api('study/' + op, x);
  const show = (title, html) => {
    dialog(title, '<div class="studio">' + html + '<output id="feedback" role="status"></output></div>');
    $('detail').scrollTop = 0;
  };
  const titan = { seed: 'SOL', id: 4, name: 'Titan' },
    exo = { seed: 'TRAPPIST-1', id: 1, name: 'TRAPPIST-1e' };
  let draft = [titan, exo],
    title = 'From Titan to TRAPPIST-1e',
    beta = false;
  api('mode')
    .then((m) => {
      beta = m.beta;
      if (beta) {
        $('wallet').hidden = true;
        $('wallet').disabled = true;
        $('linkWallet').textContent = 'Report issue';
        $('linkWallet').onclick = report;
      }
    })
    .catch(() => {});
  function hub() {
    $('content').insertAdjacentHTML(
      'afterbegin',
      '<div class="studio" id="tools"><output id="feedback" role="status"></output></div>',
    );
    button('tools', 'Guided expedition · Private notes', mission);
    button('tools', 'Plan route & explore together', routes);
    button('tools', 'Orbit editor · Version history', () => edit(record()));
    button('tools', 'My simulated systems', async () => {
      const projects = await call('projects');
      show('My simulations', '<div id="projects"></div>');
      if (!projects.length) $('projects').textContent = 'No versions saved.';
      for (const p of projects) button('projects', p.seed + ' · G' + p.rev, () => edit(p));
    });
    if (beta) button('tools', 'Report issue', report);
    if (roomId) button('tools', 'Return to room', () => room(roomId));
  }
  async function edit({ seed, rev, id }) {
    const params = { seed, rev },
      base = system(seed, rev);
    let list;
    try {
      list = await call('history', params);
    } catch (e) {
      list = [{ version: 0, changes: {} }];
      toast(e.message);
    }
    const head = list.at(-1),
      planets = base.filter((b) => b.id && !b.parent);
    id = planets.some((p) => p.id === id) ? id : planets[0].id;
    const changes = { ...head.changes },
      baseline = orbits(seed, rev, changes);
    select(seed, rev, id);
    sim.wide(false);
    show(
      'Orbit workshop',
      '<small>SIMULATED COPY · G' +
        rev +
        ' · V' +
        head.version +
        '</small><label>Planet<select id="planetId"></select></label><label>Distance in AU<input type="number" step="any" min="0" max="100" id="au"></label><input type="range" aria-label="Orbital distance in AU" id="slide" step="0.00001" min="0.00001"><output id="beforeAfter" aria-live="polite"></output><div id="commit"></div><details open><summary>Version history</summary><div id="versions"></div></details><p>Live preview · compressed visual distances. Circular paths must clear the star, planets and moons. Long-term stability is unknown. Closing returns to the source system.</p>',
    );
    const modal = $('detail');
    modal.classList.add('orbitEditor');
    const reset = () => {
      modal.classList.remove('orbitEditor');
      if (sim.active()[0] === star) sim.preview(base);
    };
    const star = sim.active()[0];
    modal.addEventListener('close', reset, { once: true });
    function preview() {
      const v = $('au').valueAsNumber;
      const next = { ...changes };
      if (v !== baseline[id].distance / AU) next[id] = v;
      try {
        const rows = orbits(seed, rev, next);
        const describe = (b) => (b.distance / AU).toFixed(6) + ' AU · ' + b.period.toFixed(3) + ' d';
        $('beforeAfter').innerText = 'Before  ' + describe(baseline[id]) + '\nPreview  ' + describe(rows[id]);
        sim.preview(rows);
        $('slide').max = Math.max(+$('slide').max, v);
        $('slide').value = v;
        save.disabled = false;
        return next;
      } catch (e) {
        $('beforeAfter').textContent = e.message;
        save.disabled = true;
      }
    }
    function choose() {
      id = +$('planetId').value;
      const a = baseline[id].distance / AU;
      $('slide').max = Math.min(100, Math.max(0.1, 3 * a));
      $('au').value = a;
      preview();
    }
    for (const p of planets) $('planetId').add(option(p.name, p.id));
    $('planetId').value = id;
    $('planetId').onchange = choose;
    $('au').oninput = preview;
    $('slide').oninput = () => {
      $('au').value = $('slide').value;
      preview();
    };
    async function commit(extra) {
      const result = await call('save', { ...params, parent: head.version, ...extra });
      if (!modal.open || !$('versions') || sim.active()[0] !== star) return;
      modal.removeEventListener('close', reset);
      reset();
      await edit({ ...params, id });
    }
    const save = button('commit', 'Save new version', () => {
      const changes = preview();
      if (changes) {
        save.disabled = true;
        return commit({ changes });
      }
    });
    save.className = 'amber';
    button('commit', 'Cancel', () => modal.close());
    for (const v of [...list].reverse()) {
      const rows = orbits(seed, rev, v.changes);
      const previous = v.version ? orbits(seed, rev, list[v.parent].changes) : base;
      const diff = planets
        .filter((p) => rows[p.id].distance !== previous[p.id].distance)
        .map(
          (p) =>
            p.name +
            ' ' +
            (previous[p.id].distance / AU).toFixed(6) +
            ' → ' +
            (rows[p.id].distance / AU).toFixed(6) +
            ' AU',
        );
      const line = document.createElement('p');
      line.textContent =
        'V' +
        v.version +
        ' · ' +
        (v.at?.slice(0, 16) || '') +
        ' ' +
        (v.version ? diff.join(', ') || 'No change' : 'Original') +
        (v.restore != null ? ' · restored V' + v.restore : '');
      $('versions').append(line);
      button('versions', 'Preview V' + v.version, () => {
        sim.preview(rows);
        $('beforeAfter').textContent =
          'V' +
          v.version +
          ' · ' +
          rows[id].name +
          ' · ' +
          rows[id].distance / AU +
          ' AU · ' +
          rows[id].period.toFixed(3) +
          ' d';
        save.disabled = true;
      });
      if (v.version !== head.version)
        button('versions', 'Restore V' + v.version, () => commit({ restore: v.version }));
    }
    choose();
  }
  async function mission() {
    const j = await call('journal');
    const step = j.stage,
      stop = step === 0 ? titan : exo,
      here = record().name === stop.name;
    show(
      'Titan → TRAPPIST-1e',
      '<small>FIELD JOURNAL · ' +
        Math.min(3, step + 1) +
        ' / 3</small><p id="objective"></p><div id="goal"></div><label>Private observation<textarea id="observation" maxlength="1500" rows="3"></textarea></label><div id="journalActions"></div>',
    );
    $('observation').value = j.note;
    $('objective').textContent = [
      'Identify a gas on Titan and save an observation. Hint · inspect Atmosphere.',
      'Inspect the orbital period and climate evidence. Hint · compare the catalog year with Earth’s.',
      'Compare the temperatures. Hint · which value describes the surface?',
      'Expedition complete · Titan’s 94 K is a surface reference. The 249.7 K equilibrium estimate for TRAPPIST-1e does not establish surface conditions or life.',
    ][step];
    const persist = async (stage) => {
      await call('journal', { note: $('observation').value, stage });
      $('feedback').textContent = 'Saved privately';
    };
    if (!here && step < 3)
      button('goal', 'Go to ' + stop.name, async () => {
        await persist(step);
        enter(stop.seed, stop.id);
        toast('Open Missions to resume');
      });
    else if (step < 3) {
      $('goal').innerHTML = [
        '<label>Atmospheric component<select id="answer"><option value="">Select</option><option>Oxygen</option><option>Nitrogen</option><option>Methane</option></select></label>',
        '<p>NASA archive · 0.02925 AU · 6.101 d · equilibrium estimate 249.7 K. Surface conditions unknown.</p><label>Year length<select id="answer"><option value="">Select</option><option>6 days</option><option>365 days</option></select></label>',
        '<label>Surface temperature<select id="answer"><option value="">Select</option><option>TRAPPIST-1e · 249.7 K</option><option>Titan · 94 K</option></select></label>',
      ][step];
      button('journalActions', 'Check & continue', async () => {
        if (
          ![['Nitrogen', 'Methane'], ['6 days'], ['Titan · 94 K']][step].includes($('answer').value) ||
          !$('observation').value.trim()
        )
          throw Error('Check the answer and add an observation.');
        await persist(step + 1);
        await mission();
      });
    }
    button('journalActions', 'Save observation', () => persist(step));
    button('journalActions', 'Pause & explore', async () => {
      await persist(step);
      $('detail').close();
    });
  }
  async function routes() {
    show(
      'Itinerary',
      '<label>Route title<input id="routeTitle" maxlength="80"></label><label>Destination<select id="destination"></select></label><div id="addStop"></div><div id="stops"></div><div id="share"></div><h3>My active links</h3><div id="shared"></div>',
    );
    $('routeTitle').value = title;
    $('routeTitle').oninput = (e) => (title = e.target.value);
    atlas.forEach((p, i) => $('destination').add(option(p.name, i)));
    function draw() {
      $('stops').replaceChildren();
      draft.forEach((p, i) => {
        const line = document.createElement('p');
        line.textContent = i + 1 + ' · ' + p.name;
        $('stops').append(line);
        button('stops', 'Visit', () => enter(p.seed, p.id));
        if (i)
          button('stops', 'Move up', () => {
            draft.splice(i - 1, 0, ...draft.splice(i, 1));
            draw();
          });
        button('stops', 'Remove', () => {
          draft.splice(i, 1);
          draw();
        });
      });
    }
    draw();
    button('addStop', 'Add stop', () => {
      if (draft.length >= 30) throw Error('Maximum 30 stops');
      draft.push(atlas[+$('destination').value]);
      draw();
    });
    button('share', 'Share snapshot · 7 days', async () => {
      const r = await call('share', {
        title,
        stops: draft.map(({ seed, id, name }) => ({ seed, id, name })),
      });
      await room(r.id);
    }).className = 'amber';
    for (const r of await call('routes')) if ($('shared')) button('shared', r.title, () => room(r.id));
  }
  let roomId,
    following = false,
    timer,
    step = -1;
  async function room(id) {
    if (roomId !== id) {
      following = false;
      step = -1;
    }
    clearInterval(timer);
    const state = await call('room', { id });
    roomId = id;
    sessionStorage.setItem('expedition', id);
    show(
      state.title,
      '<small>LIVE EXPEDITION</small><p id="presence" role="status"></p><label>Invitation · expires ' +
        new Date(state.expires).toISOString().slice(0, 10) +
        ' UTC<input readonly id="invite"></label><div id="group"></div><label>My private route notes<textarea id="personal" rows="3" maxlength="1500"></textarea></label><div id="personalActions"></div><div id="routeSteps"></div>',
    );
    $('invite').value = location.origin + '/app#route=' + id;
    $('invite').onclick = (e) => e.target.select();
    const field = $('personal');
    field.disabled = true;
    const j = await call('journal', { id });
    if (field !== $('personal')) return;
    field.value = j.note;
    field.disabled = false;
    const save = () => call('journal', { id, note: $('personal').value, stage: j.stage });
    button('personalActions', 'Save private notes', async () => {
      await save();
      $('feedback').textContent = 'Saved privately';
    });
    const visit = (i) => {
      const p = state.stops[i];
      enter(p.seed, p.id);
    };
    function paint(s) {
      if ($('presence') && $('detail').open) {
        $('presence').textContent =
          s.online +
          ' online · ' +
          (s.guide ? 'You guide' : s.hasGuide ? 'Guide online' : 'Guide away · solo available') +
          ' · ' +
          s.stops[s.step].name;
        if ($('group').dataset.guide !== String(s.guide)) {
          $('group').dataset.guide = s.guide;
          $('group').replaceChildren();
          button('group', 'Copy link', () => navigator.clipboard.writeText($('invite').value));
          button('group', 'Follow group', async () => {
            await save();
            following = true;
            visit(step);
          });
          button('group', 'Free camera', async () => {
            await save();
            following = false;
            $('detail').close();
          });
          if (s.guide) {
            button('group', 'Propose next', async () =>
              paint(await call('next', { id, step: (step + 1) % s.stops.length })),
            );
            button('group', 'Transfer guide', async () => paint(await call('transfer', { id })));
          }
          const leave = () => {
            clearInterval(timer);
            following = false;
            roomId = null;
            sessionStorage.removeItem('expedition');
            $('detail').close();
          };
          button('group', 'Leave room', async () => {
            await call('leave', { id });
            leave();
          });
          if (s.creator)
            button('group', 'Revoke link', async () => {
              await call('revoke', { id });
              leave();
            });
        }
      }
      const moved = step !== s.step;
      step = s.step;
      if (following && moved && !document.querySelector('dialog[open]')) visit(step);
    }
    state.stops.forEach((p, i) =>
      button('routeSteps', (i < j.stage ? '✓ ' : '') + 'Visit ' + p.name, async () => {
        j.stage = i + 1;
        await save();
        following = false;
        visit(i);
      }),
    );
    paint(state);
    timer = setInterval(async () => {
      try {
        const s = await call('room', { id });
        if (roomId === id) paint(s);
      } catch (e) {
        if (roomId !== id) return;
        if ($('presence')) $('presence').textContent = e.message + ' · reconnecting';
        if (/expired|revoked|unavailable/.test(e.message)) {
          clearInterval(timer);
          following = false;
          roomId = null;
          sessionStorage.removeItem('expedition');
          toast(e.message);
        }
      }
    }, 3000);
  }
  function report() {
    show(
      'Report an issue',
      '<p>Optional · no wallet, files or private notes. Study team only, 30 days. Contact your facilitator for deletion.</p><div id="questions"></div><label>Duration (seconds)<input type="number" min="0" max="7200" id="seconds"></label><label><input type="checkbox" id="consent"> I agree to send these answers</label><div id="sendReport"></div>',
    );
    const fields = [
      'Task|A|B|C|D',
      'Outcome|complete|blocked|abandoned',
      'Help|none|hint|guided',
      'Device|phone|desktop|tablet',
      'Severity|low|medium|high|critical',
      'Issue|navigation|reading|saving|privacy|graphics|connection|other',
    ];
    for (const f of fields) {
      const [label, ...opts] = f.split('|');
      $('questions').insertAdjacentHTML(
        'beforeend',
        '<label>' +
          label +
          '<select>' +
          opts.map((o) => '<option>' + o + '</option>').join('') +
          '</select></label>',
      );
    }
    button('sendReport', 'Send report', async () => {
      await call('report', {
        consent: $('consent').checked,
        seconds: $('seconds').valueAsNumber,
        answers: [...$('questions').children].map((l) => l.firstElementChild.value),
      });
      $('detail').close();
      toast('Report saved');
    });
  }
  function openInvitation() {
    const id =
      new URLSearchParams(location.hash.slice(1)).get('route') || sessionStorage.getItem('expedition');
    if (id) {
      sessionStorage.setItem('expedition', id);
      history.replaceState(null, '', location.pathname + location.search);
      room(id).catch((e) => {
        if (/expired|revoked|unavailable/.test(e.message)) sessionStorage.removeItem('expedition');
        toast(e.message);
      });
    }
  }
  window.addEventListener('hashchange', openInvitation);
  document.addEventListener('signed-in', openInvitation);
  openInvitation();
  return { hub, edit };
}
