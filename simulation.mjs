import { height, range, plans, pad, ahead, nearest, deposits } from './public/field.mjs';
export function expedition(body, now = Date.now()) {
  return {
    tick: now,
    buildings: [],
    nodes: deposits(body),
    food: 20,
    ore: 0,
    science: 0,
    alloy: 0,
    pop: 1,
    cycles: 0,
    power: 0,
    players: {},
    agents: [
      'Engineer',
      'Miner',
      'Bot',
      'Farmer',
      'Pilot',
      'Scientist',
      'Explorer',
      'Settler',
      'Researcher',
    ].map((job, i) => ({
      job,
      name: ['Iris', 'Sol', 'Nix', 'Ari', 'Vega', 'Luz', 'Tao', 'Jun', 'Aster'][i],
      x: -3 - i * 1.6,
      z: -1 - i,
      trust: 0,
      energy: 100,
      memory: [],
      cargo: 0,
      goal: 'Survey',
      pace: 1 + i * 0.11,
    })),
  };
}
export function recruit() {
  return {
    mode: 'flight',
    x: 0,
    z: 0,
    yaw: 0,
    alt: 160,
    speed: 0,
    fuel: 100,
    energy: 100,
    hp: 100,
    o2: 100,
    ore: 0,
    samples: 0,
    done: [],
    rover: { x: 3, z: -2 },
    jump: 0,
    vy: 0,
    auto: false,
  };
}
function earn(p, id) {
  if (!p.done.includes(id)) p.done.push(id);
}
export function evolve(w, b, now) {
  // Replay a bounded number of 15 s shifts, including when a room reopens.
  let count = Math.min(5760, Math.floor((now - w.tick) / 15000));
  if (count <= 0) return;
  w.tick = now - ((now - w.tick) % 15000);
  while (count--) {
    w.cycles++;
    if (w.cycles % 40 === 0) w.nodes = deposits(b).filter((n) => w.buildings.every((f) => range(f, n) > 3));
    const storm = !b.airless && w.cycles % 7 === 5;
    w.power = 0;
    let beds = 1,
      capacity = 40;
    const output = {};
    for (const f of w.buildings) {
      if (storm) f.hp = Math.max(0, f.hp - 1);
      const [, , power, key] = plans[f.type];
      f.online = f.hp > 0 && power >= 0;
      if (f.online) w.power += power * f.level * (storm ? 0.5 : 1);
      if (f.online && key === 'storage') capacity += 50 * f.level;
    }
    for (const f of w.buildings) {
      const [, , power, key] = plans[f.type];
      if (power >= 0) continue;
      f.online = !!f.hp && w.power + power * f.level >= 0;
      if (f.online) {
        w.power += power * f.level;
        output[key] = (output[key] || 0) + f.level;
      }
    }
    beds += (output.beds || 0) * 4;
    w.food = Math.min(capacity, Math.max(0, w.food + (output.food || 0) * 5 - w.pop));
    w.ore = Math.min(capacity, w.ore + (output.ore || 0) * (1 + (output.efficiency || 0)));
    const refined = Math.min(output.alloy || 0, Math.floor(w.ore / 2));
    w.ore -= 2 * refined;
    w.alloy += refined;
    const sold = Math.min(w.alloy, output.trade || 0);
    w.alloy -= sold;
    w.food = Math.min(capacity, w.food + sold * 3);
    w.science += (output.science || 0) * (1 + (output.signal || 0));
    if (w.food > 5 && w.pop < beds && w.cycles % 3 === 0) w.pop++;
    if (w.food === 0 && w.pop > 1) w.pop--;
    for (const a of w.agents) {
      a.energy += a.energy < 15 ? 80 : -5;
      if (a.goal === 'Rest') a.energy = Math.min(100, a.energy + 10);
      if (a.goal === 'Harvest') w.food = Math.min(capacity, w.food + 2);
      if (a.goal === 'Mine') a.cargo++;
      if (a.goal === 'Study') w.science++;
      if (a.goal === 'Repair') {
        const f = w.buildings.find((f) => f.hp < 100);
        if (f) f.hp += 1;
      }
      if (a.cargo >= 4) {
        w.ore = Math.min(capacity, w.ore + a.cargo);
        a.cargo = 0;
      }
    }
    if (w.ore >= 12 && w.buildings.length < 20) {
      const x = 12 + w.buildings.length * 4,
        z = 10;
      if (w.buildings.every((f) => range(f, { x, z }) > 3)) {
        w.ore -= 12;
        w.buildings.push({ x, z, type: [0, 1, 2][w.buildings.length % 3], level: 1, hp: 100, online: false });
      }
    }
  }
}
export function work(w, dt) {
  for (const [i, a] of w.agents.entries()) {
    let target = w.buildings.find((f) => f.hp < 100);
    a.goal =
      a.energy < 15
        ? 'Rest'
        : i === 0 && target
          ? 'Repair'
          : i === 1 || i === 2
            ? 'Mine'
            : i === 3 && w.food < 20
              ? 'Harvest'
              : i === 5 || i === 8
                ? 'Study'
                : 'Survey';
    if (a.assignment?.until > w.cycles && a.energy >= 15) a.goal = a.assignment.task;
    if (a.goal === 'Mine') target = nearest(w.nodes, a);
    else if (a.goal !== 'Repair') target = null;
    target ??= { x: -3 - i * 2, z: -2 + Math.sin(w.cycles + i) * 3 };
    const d = Math.max(1, range(target, a));
    a.x += ((target.x - a.x) * dt * a.pace) / d;
    a.z += ((target.z - a.z) * dt * a.pace) / d;
  }
}
export function move(w, b, p, input, dt) {
  const [drive, turn, boost] = input;
  p.yaw = (p.yaw + turn * dt * 1.85) % (2 * Math.PI);
  if (['flight', 'descent', 'ascent'].includes(p.mode)) {
    p.speed = p.auto ? 22 : Math.max(0, Math.min(36, p.speed + drive * dt * 24));
    if (p.fuel <= 0) p.speed = 5;
    p.alt += p.speed * dt * (p.mode === 'ascent' ? 1 : -1);
    p.fuel = Math.max(0, p.fuel - p.speed * dt * 0.12);
    if ((p.alt >= 80 && p.mode === 'ascent') || (p.alt <= 80 && p.mode === 'flight')) {
      if (p.mode === 'ascent') earn(p, 9);
      earn(p, 0);
      Object.assign(p, { mode: 'orbit', alt: 80, speed: 0, auto: false });
    } else if (p.alt <= 0) {
      earn(p, 1);
      Object.assign(p, { mode: 'landed', alt: 0, speed: 0, auto: false, yaw: 0 });
    }
    return;
  }
  if (!['foot', 'rover'].includes(p.mode)) return;
  const foot = p.mode === 'foot';
  p.speed = drive * (foot ? (boost && p.energy > 1 ? 7 : 3.6) : 12);
  const next = ahead(p, p.speed * dt);
  if (
    range(next, pad) < 100 &&
    range(next, pad) > 1.65 &&
    w.buildings.every((f) => range(next, f) > 1.85) &&
    (!b.wet || height(b, next.x, next.z) > -2)
  ) {
    Object.assign(p, next);
    if (!foot) p.rover = { ...next };
    else if (drive) earn(p, 2);
  } else p.speed = 0;
  p.vy -= 9.81 * b.gravity * dt;
  p.jump = Math.max(0, p.jump + p.vy * dt);
  if (!p.jump) p.vy = 0;
  p.energy = Math.min(100, Math.max(0, p.energy + dt * (boost && drive ? -5 : 2)));
  if (foot) p.o2 = Math.max(0, p.o2 - dt * 0.17);
  else p.o2 = Math.min(100, p.o2 + dt * 3);
  if (!p.o2) p.hp = Math.max(0, p.hp - dt * 3);
  if (!p.hp) rescue(p);
}
function rescue(p) {
  Object.assign(p, {
    x: 0,
    z: 0,
    mode: 'landed',
    yaw: 0,
    hp: 100,
    o2: 100,
    energy: 100,
    speed: 0,
    jump: 0,
    vy: 0,
  });
}
export function act(w, b, p, op, type) {
  const near = (v) => v && range(v, p) < 5;
  if (op === 'auto' && ['flight', 'descent', 'ascent'].includes(p.mode)) {
    p.auto = !p.auto;
    return 'Guidance changed';
  }
  if (op === 'dock' && p.mode === 'orbit') {
    p.mode = 'docked';
    p.fuel = 100;
    return 'Station connected · refuelled';
  }
  if (op === 'undock' && p.mode === 'docked') {
    p.mode = 'orbit';
    return 'Released';
  }
  if (op === 'descend' && p.mode === 'orbit') {
    p.mode = 'descent';
    p.auto = true;
    return 'Approach locked';
  }
  if (op === 'launch' && p.mode === 'landed') {
    p.mode = 'ascent';
    p.auto = true;
    return 'Climbing';
  }
  if (op === 'exit' && p.mode === 'landed') {
    p.mode = 'foot';
    p.z = -2.5;
    return 'Suit sealed';
  }
  if (op === 'exit' && p.mode === 'rover') {
    p.mode = 'foot';
    p.speed = 0;
    return 'On foot';
  }
  if (!['foot', 'rover'].includes(p.mode)) return 'Unavailable';
  if (op === 'rescue') {
    rescue(p);
    return 'Recovered at ship';
  }
  if (op === 'board' && near(pad)) {
    rescue(p);
    if (w.buildings.some((f) => f.type === 6 && f.online)) p.fuel = 100;
    return 'Aboard';
  }
  if (p.mode !== 'foot') return 'Exit rover first';
  if (op === 'drive' && near(p.rover)) {
    p.mode = 'rover';
    Object.assign(p, p.rover, { jump: 0, vy: 0 });
    earn(p, 3);
    return 'Rover online';
  }
  if (op === 'jump' && !p.jump) {
    p.vy = 4;
    return 'Jump';
  }
  if (op === 'mine') {
    const n = nearest(w.nodes, p);
    if (!near(n)) return 'Find a cyan deposit within 5 m';
    w.nodes.splice(w.nodes.indexOf(n), 1);
    p.ore += w.science >= 10 ? 10 : 7;
    p.samples++;
    earn(p, 4);
    return 'Minerals and sample acquired';
  }
  if (op === 'study' && p.samples) {
    p.samples--;
    w.science += 3;
    earn(p, 7);
    return (b.ice ? 'Ice-rich regolith' : 'Silicate regolith') + ' · simulated sample · +3 research';
  }
  if (op === 'assist') {
    const a = nearest(w.agents, p);
    if (!near(a)) return 'Approach a crew member';
    const supplied = p.ore > 0;
    if (supplied) {
      p.ore--;
      a.cargo++;
      a.trust++;
      earn(p, 5);
      a.memory = [...a.memory.slice(-4), w.cycles];
    }
    return (
      a.name +
      ' / ' +
      a.job +
      ' · ' +
      a.goal +
      ' · trust ' +
      a.trust +
      ' · ' +
      (supplied ? 'supplies received' : 'bring minerals')
    );
  }
  if (op === 'build' && Number.isInteger(type) && plans[type]) {
    const site = ahead(p),
      cost = plans[type][1];
    if (p.ore < cost) return 'Insufficient minerals';
    if (
      w.buildings.length >= 64 ||
      range(site, pad) < 5 ||
      range(site, pad) > 96 ||
      range(site, p.rover) < 3 ||
      w.buildings.some((f) => range(f, site) < 4) ||
      (b.wet && height(b, site) < -2)
    )
      return 'Site blocked · turn or move';
    p.ore -= cost;
    w.buildings.push({ ...site, type, hp: 100, level: 1, online: false });
    earn(p, 6);
    return 'Built · grid updates next shift';
  }
  const f = nearest(w.buildings, p);
  if (near(f) && p.ore >= 2) {
    if (op === 'repair' && f.hp < 100) {
      f.hp = 100;
      p.ore -= 2;
      return 'Repaired';
    }
    if (op === 'upgrade' && f.level < 3) {
      f.level++;
      p.ore -= 2;
      return 'Upgraded';
    }
  }
  return 'Check range and inventory';
}
