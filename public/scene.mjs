import * as T from '/three.module.js';
import { grit, horizon } from './horizon.mjs';
import { random } from './system.mjs';
import { height, ahead, plans } from './field.mjs';
export function scene(b) {
  const renderer = new T.WebGLRenderer({ antialias: true, canvas: document.querySelector('#view') });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.35;
  const stage = new T.Scene(),
    camera = new T.PerspectiveCamera(60, 1, 0.05, 1600);

  stage.add(camera);
  const rand = random(b.key),
    ice = b.ice,
    titan = b.name === 'Titan';
  const soil = titan ? 0x9b5932 : ice ? 0x96aabb : b.wet ? 0x61725a : 0xaf6248;
  const group = (parent = stage, x = 0, y = 0, z = 0) => {
    const g = new T.Group();
    g.position.set(x, y, z);
    parent.add(g);
    return g;
  };
  const mats = new Map();
  function mat(color, glow = false) {
    const key = color + '-' + glow;
    if (!mats.has(key))
      mats.set(
        key,
        glow
          ? new T.MeshBasicMaterial({ color })
          : new T.MeshStandardMaterial({ color, roughness: 0.65, metalness: 0.22 }),
      );
    return mats.get(key);
  }
  const shapes = {
    box: new T.BoxGeometry(),
    ball: new T.SphereGeometry(0.5, 24, 16),
    tube: new T.CylinderGeometry(0.5, 0.5, 1, 16),
    gem: new T.OctahedronGeometry(0.6),
    ring: new T.TorusGeometry(0.5, 0.035, 10, 64),
  };
  const dark = 0x172334,
    white = 0xe0e4df,
    gold = 0xff852c,
    glass = 0x105978,
    cyan = 0x4bfaff;
  function part(parent, shape, color, x, y, z, w, h, d, glow = false) {
    const mesh = new T.Mesh(shapes[shape], mat(color, glow));
    mesh.position.set(x, y, z);
    mesh.scale.set(w, h, d);
    mesh.castShadow = !glow;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }
  const box = (g, ...args) => part(g, 'box', ...args);
  const sky = new T.HemisphereLight(0xffeed9, 0x697897, 1.9),
    sun = new T.DirectionalLight(0xffdeac, 3);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -32, right: 32, top: 32, bottom: -32, near: 1, far: 180 });
  sun.shadow.normalBias = 0.035;
  stage.add(sky, sun, sun.target);
  const land = group(),
    space = group();
  const atmosphere = horizon(land, b);
  const stars = new T.BufferGeometry(),
    pts = [];
  for (let i = 0; i < 4800; i++) {
    const n = new T.Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5).normalize().multiplyScalar(750);
    pts.push(...n.toArray());
  }
  stars.setAttribute('position', new T.Float32BufferAttribute(pts, 3));
  stage.add(
    new T.Points(stars, new T.PointsMaterial({ color: 0xe2edff, size: 1.35, sizeAttenuation: false })),
  );
  const planet = part(space, 'ball', soil, 0, 0, -142, 126, 126, 126);
  planet.geometry = new T.SphereGeometry(0.5, 112, 80);
  planet.material = new T.MeshStandardMaterial({ roughness: 0.95 });
  if (b.map)
    planet.material.map = new T.TextureLoader().load('/maps/' + b.map + '1024.webp', (t) => {
      t.colorSpace = T.SRGBColorSpace;
    });
  else {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 512;
    const ctx = canvas.getContext('2d'),
      im = ctx.createImageData(1024, 512);
    for (let i = 0; i < im.data.length; i += 4) {
      const x = i / 4096,
        y = (((i / 4) % 1024) * Math.PI) / 512;
      let n = 0;
      for (let k = 1; k < 64; k *= 2)
        n +=
          Math.sin(k * x * 0.034 + Math.cos(y * k * 5 + b.phase) * 2 + Math.sin(k * y * 3)) *
          Math.pow(k, -0.58);
      const c = new T.Color(b.wet && !titan && n < -0.2 ? 0x145581 : soil)
        .multiplyScalar(0.7 + n * 0.18 + rand() * 0.1)
        .convertLinearToSRGB();
      im.data.set([255 * c.r, 255 * c.g, 255 * c.b, 255], i);
    }
    ctx.putImageData(im, 0, 0);
    planet.material.map = new T.CanvasTexture(canvas);
    planet.material.map.colorSpace = T.SRGBColorSpace;
  }
  const halo = new T.Mesh(
    planet.geometry,
    new T.ShaderMaterial({
      transparent: true,
      side: T.BackSide,
      blending: T.AdditiveBlending,
      depthWrite: false,
      vertexShader:
        'varying vec3 n,v; void main(){n=normalMatrix*normal;vec4 p=modelViewMatrix*vec4(position,1.);v=-p.xyz;gl_Position=projectionMatrix*p;}',
      fragmentShader:
        'varying vec3 n,v; void main(){float a=pow(max(0.,1.+dot(normalize(v),normalize(n))),7.);gl_FragColor=vec4(.38,.72,1.,a);}',
    }),
  );
  halo.scale.setScalar(1.055);
  planet.add(halo);
  halo.visible = !b.airless;
  const station = group(space, -13, 4, -35);
  part(station, 'ring', white, 0, 0, 0, 12, 12, 12);
  for (let i = 0; i < 3; i++) box(station, dark, 0, 0, 0, 12, 0.45, 0.5).rotation.z = (i * Math.PI) / 3;
  part(station, 'tube', white, 0, 0, 0, 2, 5, 2).rotation.x = Math.PI / 2;
  part(station, 'ring', cyan, 0, 0, 2.54, 1.6, 1.6, 1.6, true);
  const cockpit = group(camera);
  for (const s of [-1, 1]) {
    box(cockpit, dark, 0.72 * s, 0, -0.94, 0.09, 1.6, 0.15).rotation.z = s * 0.36;
    box(cockpit, cyan, 0.67 * s, 0, -0.94, 0.008, 1.6, 0.05, true).rotation.z = s * 0.36;
    box(cockpit, dark, 0.46 * s, -0.41, -0.92, 0.85, 0.22, 0.38).rotation.z = s * 0.17;
    for (let i = 0; i < 6; i++)
      box(
        cockpit,
        i === 0 ? gold : cyan,
        s * (0.21 + i * 0.06),
        -0.33 + i * 0.01,
        -0.72,
        0.035,
        0.015,
        0.02,
        true,
      );
  }

  const tiles = new Map(),
    tileSize = 40;
  const grain = grit(b.key);
  const regolith = new T.MeshStandardMaterial({
    map: grain,
    bumpMap: grain,
    bumpScale: 0.095,
    vertexColors: true,
    roughness: 0.88,
  });
  function tile(i, j, steps) {
    const geometry = new T.PlaneGeometry(tileSize, tileSize, steps, steps);
    geometry.rotateX(-Math.PI / 2);
    const pos = geometry.attributes.position,
      colors = [],
      noise = random(b.key + ':' + i + ':' + j);
    for (let k = 0; k < pos.count; k++) {
      const x = pos.getX(k) + i * tileSize,
        z = pos.getZ(k) + j * tileSize;
      // Shared coarse samples along the four edges prevent cracks across LOD transitions.
      let h = height(b, x, z);
      const interpolate = (q, fn) => {
        const lo = Math.floor(q / 5) * 5;
        return T.MathUtils.lerp(fn(lo), fn(lo + 5), (q - lo) / 5);
      };
      if (Math.abs(pos.getX(k)) === 20) h = interpolate(z, (q) => height(b, x, q));
      if (Math.abs(pos.getZ(k)) === 20) h = interpolate(x, (q) => height(b, q, z));
      pos.setY(k, h);
      const c = new T.Color(soil).multiplyScalar(
        0.61 + noise() * 0.22 + 0.18 * Math.sin(h * 2 + x * 0.08) + 0.12 * Math.cos(z * 0.32),
      );
      colors.push(...c.toArray());
    }
    geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    geometry.computeVertexNormals();
    const mesh = new T.Mesh(geometry, regolith);
    mesh.position.set(i * tileSize, 0, j * tileSize);
    mesh.receiveShadow = true;
    land.add(mesh);
    return { mesh, steps };
  }
  let sector = '';
  function stream(p) {
    const x = Math.round(p.x / tileSize),
      z = Math.round(p.z / tileSize);
    const key = [x, z, quality].join('/');
    if (sector === key) return;
    sector = key;
    const needed = new Set();
    for (let i = x - 4; i <= x + 4; i++)
      for (let j = z - 4; j <= z + 4; j++) {
        const id = i + ',' + j,
          d = Math.max(Math.abs(x - i), Math.abs(z - j));
        const steps = d <= 1 ? [16, 32, 48, 64][quality] : d === 2 ? 16 : 8;
        needed.add(id);
        const current = tiles.get(id);
        if (current?.steps === steps) continue;
        if (current) {
          land.remove(current.mesh);
          current.mesh.geometry.dispose();
        }
        tiles.set(id, tile(i, j, steps));
      }
    for (const [id, { mesh }] of tiles)
      if (!needed.has(id)) {
        land.remove(mesh);
        mesh.geometry.dispose();
        tiles.delete(id);
      }
  }
  if (b.wet && !ice && b.temperature < 325 && !b.airless) {
    const plants = new T.InstancedMesh(new T.ConeGeometry(0.38, 1.9, 6), mat(0x244d38), 430);
    const stem = new T.Object3D();
    let count = 0;
    for (let i = 0; i < 430; i++) {
      const x = rand() * 200 - 100,
        z = rand() * 200 - 100,
        y = height(b, x, z);
      if (y < -1.7 || Math.hypot(x, z) < 16) continue;
      const scale = 0.35 + rand() * 1.25;
      stem.position.set(x, y + 0.76 * scale, z);
      stem.scale.setScalar(scale);
      stem.rotation.z = (rand() - 0.5) * 0.24;
      stem.updateMatrix();
      plants.setMatrixAt(count++, stem.matrix);
    }
    plants.count = count;
    land.add(plants);
  }
  if (b.wet) {
    const water = new T.Mesh(
      new T.PlaneGeometry(330, 330),
      new T.MeshStandardMaterial({
        color: ice && !titan ? 0xb7e5ef : 0x15516a,
        roughness: 0.16,
        metalness: 0.32,
      }),
    );
    water.rotation.x = -Math.PI / 2;
    water.position.y = -2;
    land.add(water);
  }
  const rocks = new T.InstancedMesh(
    new T.DodecahedronGeometry(1),
    mat(new T.Color(soil).multiplyScalar(0.42).getHex()),
    2100,
  );
  const temp = new T.Object3D();
  for (let i = 0; i < rocks.count; i++) {
    const a = rand() * 6.28,
      r = 8 + rand() * 138,
      x = Math.sin(a) * r,
      z = Math.cos(a) * r,
      s = 0.05 + rand() ** 4 * (r > 100 ? 4 : 0.48);
    temp.position.set(x, height(b, x, z), z);
    temp.scale.set(s * 1.6, s, s);
    temp.rotation.set(a, rand() * 3, rand());
    temp.updateMatrix();
    rocks.setMatrixAt(i, temp.matrix);
  }
  land.add(rocks);
  const dust = new T.BufferGeometry(),
    particles = [];
  for (let i = 0; i < 1400; i++) particles.push(rand() * 100 - 50, rand() * 32, rand() * 100 - 50);
  dust.setAttribute('position', new T.Float32BufferAttribute(particles, 3));
  rocks.castShadow = true;
  rocks.receiveShadow = true;
  const weather = new T.Points(dust, new T.PointsMaterial({ size: 0.07, color: 0xffe6c6 }));
  land.add(weather);
  function ship(g) {
    part(g, 'ball', white, 0, 1.45, 0, 2.9, 2, 5.6);
    part(g, 'ball', glass, 0, 1.94, -1, 2.25, 1.55, 3.3);
    for (const s of [-1, 1]) {
      box(g, white, s * 1.65, 1.25, 0.25, 2.5, 0.24, 2.3).rotation.y = -s * 0.48;
      box(g, gold, s * 2.7, 1.35, 1, 0.24, 0.26, 2);
      part(g, 'tube', dark, s * 1.5, 1.3, 1.1, 1, 3, 1).rotation.x = Math.PI / 2;
      part(g, 'ring', cyan, s * 1.5, 1.3, 2.62, 0.8, 0.8, 0.8, true);
      for (const z of [-1, 1]) box(g, dark, s * 0.93, 0.39, z, 0.22, 0.78, 0.28);
    }
  }
  const shuttle = group(land);
  ship(shuttle);
  function buggy() {
    const g = group(land);
    for (const s of [-1, 1]) {
      for (const z of [-0.92, 0, 0.92]) {
        part(g, 'tube', white, s * 1.16, 0.42, z, 0.48, 0.07, 0.48).rotation.z = Math.PI / 2;
        part(g, 'tube', gold, s * 1.21, 0.42, z, 0.24, 0.05, 0.24).rotation.z = Math.PI / 2;
      }
      box(g, dark, s * 0.7, 1.4, -0.97, 0.1, 0.64, 0.14);
      box(g, dark, s * 0.7, 1.4, 0.28, 0.1, 0.64, 0.14);
      box(g, dark, s * 0.64, 1.85, -0.35, 0.055, 0.06, 1.56);
      box(g, dark, s * 0.51, 0.6, 1.35, 0.52, 0.49, 0.14);
      box(g, 0xff531e, s * 0.51, 0.69, 1.43, 0.34, 0.08, 0.04, true);
    }
    for (let i = 0; i < 5; i++) box(g, dark, 0, 1.84, -1 + i * 0.33, 1.34, 0.04, 0.055);
    part(g, 'tube', dark, 0.6, 1.76, 0.94, 0.045, 1.53, 0.045);
    part(g, 'ball', gold, 0.6, 2.54, 0.94, 0.1, 0.1, 0.1, true);
    box(g, white, 0, 0.65, 0, 1.65, 0.62, 2.6);
    box(g, gold, 0, 1, 0, 1.6, 0.18, 2.5);
    box(g, glass, 0, 1.32, -0.35, 1.45, 0.62, 1.35);
    box(g, white, 0, 1.68, -0.35, 1.6, 0.12, 1.6);
    for (const s of [-1, 1]) {
      for (const z of [-0.92, 0, 0.92])
        part(g, 'tube', dark, s * 0.94, 0.42, z, 0.84, 0.42, 0.84).rotation.z = Math.PI / 2;
      box(g, cyan, s * 0.58, 0.78, -1.32, 0.36, 0.15, 0.06, true);
    }
    return g;
  }
  function suit(color) {
    const g = group(land);
    part(g, 'tube', dark, 0, 1.33, 0, 0.49, 0.11, 0.49);
    part(g, 'tube', dark, 0, 0.75, 0, 0.61, 0.12, 0.48);
    for (const s of [-1, 1]) {
      part(g, 'tube', gold, 0.29 * s, 1.57, 0, 0.18, 0.07, 0.18).rotation.z = Math.PI / 2;
      part(g, 'ball', color, s * 0.36, 1.24, 0, 0.29, 0.26, 0.36);
      part(g, 'tube', white, s * 0.21, 1, 0.29, 0.13, 0.46, 0.13);
    }
    box(g, color, 0, 1, 0, 0.56, 0.67, 0.36);
    box(g, dark, 0, 1, 0.24, 0.47, 0.59, 0.22);
    part(g, 'ball', white, 0, 1.57, 0, 0.58, 0.58, 0.58);
    part(g, 'ball', glass, 0, 1.58, -0.12, 0.54, 0.42, 0.48);
    box(g, cyan, 0, 1.14, 0.36, 0.32, 0.045, 0.02, true);
    part(g, 'tube', dark, 0, 1.55, 0, 0.595, 0.08, 0.595);
    part(g, 'tube', gold, 0, 1.51, 0, 0.59, 0.028, 0.59);
    for (const s of [-1, 1]) {
      box(g, dark, s * 0.26, 1.12, 0.18, 0.07, 0.44, 0.08);
      box(g, gold, s * 0.215, 1.12, 0.31, 0.14, 0.08, 0.13);
      part(g, 'tube', dark, s * 0.215, 0.79, 0.29, 0.145, 0.06, 0.145);
    }
    box(g, white, 0, 0.98, 0.359, 0.3, 0.22, 0.035);
    for (let i = 0; i < 4; i++) box(g, dark, 0, 0.91 + i * 0.04, 0.385, 0.22, 0.018, 0.02);
    box(g, gold, 0, 0.804, 0.362, 0.31, 0.043, 0.018);
    const joints = [];
    for (const s of [-1, 1])
      for (const leg of [true, false]) {
        const limb = group(g, s * (leg ? 0.16 : 0.37), leg ? 0.72 : 1.28, 0);
        part(limb, 'tube', color, 0, -0.29, 0, 0.23, 0.55, 0.26);
        part(limb, 'tube', dark, 0, -0.32, 0, 0.24, 0.085, 0.275);
        part(limb, 'tube', gold, 0, -0.48, 0, 0.24, 0.05, 0.27);
        box(limb, dark, 0, -0.61, 0, 0.22, 0.19, 0.28);
        joints.push(limb);
      }
    g.userData.joints = joints;
    return g;
  }
  const models = new Map();
  function place(key, create, v, yaw = 0, motion = 0) {
    if (!models.has(key)) models.set(key, create());
    const g = models.get(key);
    g.visible = true;
    g.position.set(v.x, height(b, v.x, v.z) + (v.jump || 0), v.z);
    g.rotation.y = -yaw;
    g.userData.joints?.forEach(
      (j, i) => (j.rotation.x = Math.sin(performance.now() * 0.009) * motion * ([0, 3].includes(i) ? 1 : -1)),
    );
    return g;
  }
  function facility(type) {
    const g = group(land);
    part(g, 'tube', dark, 0, 0.24, 0, 3.6, 0.48, 3.6);
    const c = [gold, white, 0x49be8a, 0xff7840][type % 4];
    if (!type) {
      box(g, white, 0, 1.1, 0, 0.3, 2, 0.3);
      for (let i = -1; i <= 1; i++) box(g, glass, i * 1.18, 2, 0, 1.12, 0.14, 2.6).rotation.x = 0.4;
    } else {
      part(g, type === 2 ? 'ball' : 'tube', c, 0, 1.25, 0, 3, 2, 3);
      part(g, 'tube', glass, 0, 1.56, 0, 3.04, 0.45, 3.04);
      box(g, dark, 0, 0.95, 1.5, 0.8, 1.65, 0.2);
      for (let i = 0; i < (type % 4) + 1; i++)
        part(g, 'tube', white, i * 0.45 - 0.68, 2.3, 0, 0.24, 0.45 + type * 0.1, 0.24);
    }
    return g;
  }
  const marker = part(land, 'ring', cyan, 0, 0, 0, 3.7, 3.7, 3.7, true);
  marker.rotation.x = Math.PI / 2;
  let quality = 1,
    first = false;
  function resize() {
    renderer.setPixelRatio(Math.min(devicePixelRatio, [0.7, 1, 1.5, 2][quality]));
    renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
  }
  addEventListener('resize', resize);
  resize();
  const fog = new T.FogExp2(0x926443, 0.009);
  return {
    quality(i) {
      quality = i;
      sun.castShadow = i > 0;
      resize();
    },
    camera() {
      first = !first;
    },
    render({ p, world: w, peers }, tag, building) {
      const t = performance.now() / 1000;
      const flying = ['flight', 'orbit', 'docked'].includes(p.mode) || p.alt > 55;
      land.visible = !flying;
      space.visible = flying;
      cockpit.visible = flying || ['ascent', 'descent', 'landed'].includes(p.mode);
      const day = Math.sin(Date.now() / 145000 + b.phase);
      sun.position.set(p.x + (flying ? 40 : -18), flying ? 46 : 26 + day * 16, p.z + (flying ? 24 : -48));
      sun.target.position.set(p.x, 0, p.z);
      sun.intensity = flying ? 3 : 3.8 + day * 1.7;
      sky.intensity = flying ? 1.1 : 2.2 + day * 0.65;
      stage.fog = flying ? null : fog;
      fog.color
        .set(b.airless ? 0x0b1020 : titan ? 0xffb56e : ice ? 0x91b4d2 : 0xb88670)
        .multiplyScalar(0.86 + day * 0.32);
      fog.density = b.airless ? 0.003 : w.cycles % 7 === 5 ? 0.026 : 0.009;
      stage.background = flying ? new T.Color(0x020610) : fog.color;
      if (flying) {
        planet.rotation.y = t * 0.025;
        station.rotation.z = t * 0.1;
        const dock = p.mode === 'docked';
        camera.position.set(dock ? -13 : 0, dock ? 4 : 0, dock ? -29 : Math.max(0, p.alt - 80));
        camera.lookAt(dock ? -13 : Math.sin(p.yaw) * 32, dock ? 4 : 0, -50);
      } else {
        stream(p);
        weather.visible = !b.airless && w.cycles % 7 === 5;
        weather.position.set(p.x + Math.sin(t) * 6, 0, p.z);
        for (const [key, g] of models) {
          if (!g.visible && /^(foot|rover)/.test(key)) {
            land.remove(g);
            models.delete(key);
          } else g.visible = false;
        }
        w.nodes.forEach((v, i) =>
          place(
            'n' + i,
            () => {
              const g = group(land);
              for (let i = -1; i <= 1; i++) {
                const h = i ? 0.84 : 1.36;
                part(g, 'gem', 0x008eae, i * 0.26, h * 0.42, 0, 0.48, h, 0.42).rotation.z = -i * 0.32;
                part(g, 'gem', cyan, i * 0.32, h * 0.65, 0, 0.28, h * 0.93, 0.26, true).rotation.z =
                  -i * 0.32;
              }
              return g;
            },
            v,
          ),
        );
        w.buildings.forEach(
          (f, i) => (place('b' + i, () => facility(f.type), f).scale.y = 0.9 + f.level * 0.12),
        );
        w.agents.forEach((a) => place(a.name, () => suit(gold), a, Math.PI, 0.22));
        if (p.mode !== 'rover') place('car', buggy, p.rover);
        for (const v of peers)
          if (['foot', 'rover'].includes(v.mode) && !(v.tag === tag && first))
            place(
              v.mode + v.tag,
              v.mode === 'rover' ? buggy : () => suit(v.tag === tag ? white : cyan),
              v,
              v.yaw,
              v.speed ? 0.6 : 0,
            );
        const target = ahead(p);
        marker.visible = building;
        marker.position.set(target.x, height(b, target.x, target.z) + 0.15, target.z);
        const vehicle = p.mode === 'rover',
          onboard = cockpit.visible;
        const eye = ahead(p, onboard ? 0 : first ? 0.18 : vehicle ? -7 : camera.aspect < 0.85 ? -6 : -5.1);
        const y = height(b, p.x, p.z) + p.jump + p.alt;
        const blocked = (v) =>
          [0, 0.25, 0.5, 0.75, 1].some(
            (k) => Math.hypot(eye.x + (p.x - eye.x) * k - v.x, eye.z + (p.z - eye.z) * k - v.z) < v.r,
          );
        shuttle.visible = !onboard && !blocked({ x: 0, z: 0, r: 3 });
        if (models.has('car') && blocked({ ...p.rover, r: 1.55 })) models.get('car').visible = false;
        camera.position.set(
          eye.x,
          Math.max(height(b, eye.x, eye.z) + 1, y + (onboard ? 3 : first ? 1.65 : vehicle ? 3.6 : 2.88)),
          eye.z,
        );
        camera.lookAt(target.x, y + (onboard ? 1 : 1.74), target.z);
        atmosphere(camera, fog, day, t);
      }
      renderer.render(stage, camera);
    },
  };
}
