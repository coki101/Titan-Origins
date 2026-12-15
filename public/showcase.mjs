import * as T from '/three.module.js';
import { vertex, fragment, atmosphere, rings } from './engine.mjs';
import { random, system } from './system.mjs';
const rand = random('titan');
const field = new T.Data3DTexture(
  Uint8Array.from({ length: 64 ** 3 }, () => rand() * 255),
  64,
  64,
  64,
);
field.format = T.RedFormat;
field.magFilter = field.minFilter = T.LinearFilter;
field.wrapS = field.wrapT = field.wrapR = T.RepeatWrapping;
field.needsUpdate = true;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
export function stage(canvas, hero) {
  if (!canvas.getContext('webgl2', { alpha: true, antialias: true })) return () => {};
  let index = 3,
    refresh;
  const bodies = system('TO-1028');
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true });
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(42, 1, 0.1, 30);
  camera.position.z = hero ? 5.8 : 4.15;
  const uniforms = {
    field,
    kind: 3,
    chart: false,
    seed: 27,
    sea: 0.59,
    coverage: 0.78,
    clockDay: 0,
    blockSize: 0,
    blockPos: new T.Vector3(),
    centerPos: new T.Vector3(),
  };
  const light = new T.Vector3(-0.88, 0.55, 0.09).normalize();
  const material = new T.ShaderMaterial({
    vertexShader: vertex,
    uniforms: Object.fromEntries(Object.entries(uniforms).map(([k, value]) => [k, { value }])),
    fragmentShader: fragment.replace('L=normalize(-world)', 'L=normalize(vec3(-.88,.55,.09))').replace(
      'gl_FragColor=vec4(col,1.);',
      hero
        ? `
 float n=dot(normalize(world),normalize(vec3(-.88,.55,.09)));
 float outcrop=smoothstep(.43,.58,h+.3*grain);
 vec3 rock=mix(vec3(.28,.11,.041),vec3(.98,.54,.18),outcrop);
 float cloud=fb(q*9.+warp*4.+clockDay*.14);
 rock=mix(rock,vec3(1.,.79,.49),smoothstep(.48,.73,cloud+.5*grain));
 float limb=pow(1.-max(0.,dot(normalize(world),normalize(cameraPosition-world))),3.);
 col=(rock+grain)*(.058+1.23*pow(max(0.,n),.65))+vec3(.021,.016,.018);
 col+=vec3(1.,.55,.18)*limb*(.13+1.1*max(n,0.));
 gl_FragColor=vec4(col,1.);`
        : 'gl_FragColor=vec4(col,1.);',
    ),
  });
  const orb = new T.Mesh(new T.SphereGeometry(1, 128, 96), material);
  scene.add(orb);
  orb.rotation.order = 'ZXY';
  orb.rotation.z = 0.33;
  orb.rotation.x = 0.18;
  const shell = atmosphere(hero ? [1, 0.42, 0.09] : [0.25, 0.58, 1]);
  shell.material.uniforms.lightDir.value.copy(light);
  scene.add(shell);
  const { ringGeo, ringMat } = rings();
  const ring = new T.Mesh(ringGeo, ringMat);
  ring.rotation.x = Math.PI / 2;
  orb.add(ring);
  // The showcase uses a distant light instead of the in-system star at the origin.
  ringMat.fragmentShader = ringMat.fragmentShader
    .replace('a=.78*f', 'a=1.02*f')
    .replace('dot(delta,world)', 'dot(delta,vec3(.88,-.55,-.09))')
    .replace('normalize(world)', 'normalize(vec3(.88,-.55,-.09))');
  let visible = false,
    last = -100,
    turn = 0,
    mx = 0,
    my = 0;
  function render(t) {
    if (!visible || document.hidden || t - last < 40) return;
    last = t;
    turn = reduced ? 0 : t * 0.000048;
    orb.rotation.y = turn + mx;
    orb.rotation.x = 0.18 + my;
    material.uniforms.clockDay.value = turn;
    renderer.render(scene, camera);
  }
  function repaint() {
    const before = visible;
    visible = true;
    last = -100;
    render(performance.now());
    visible = before;
  }
  if (!hero)
    refresh = (b = bodies[index]) => {
      index = b.kind ?? b.id;
      material.uniforms.kind.value = index;
      material.uniforms.seed.value = b.offset;
      material.uniforms.sea.value = 0.29 + b.water * 0.0042;
      material.uniforms.coverage.value = (b.atmosphere ?? 80) / 100;
      ring.visible = !!b.rings || index === 5;
      camera.position.z = ring.visible ? 5.55 : 3.72;
      shell.material.uniforms.hue.value.set(
        ...([1, 2, 5].includes(index) || index === 9 ? [1, 0.42, 0.1] : [0.16, 0.52, 1]),
      );
      repaint();
    };
  if (!hero) refresh();
  new ResizeObserver(() => {
    const n = Math.max(
      1,
      Math.min(hero ? 1200 : 740, Math.ceil(canvas.clientWidth * Math.min(devicePixelRatio, 1.4))),
    );
    renderer.setSize(n, n, false);
    repaint();
  }).observe(canvas);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    repaint();
    renderer.setAnimationLoop(visible && !reduced ? render : null);
  }).observe(canvas);
  if (!reduced)
    canvas.addEventListener('pointermove', (e) => {
      mx = 0.22 * (e.offsetX / canvas.clientWidth - 0.5);
      my = 0.1 * (e.offsetY / canvas.clientHeight - 0.5);
    });
  if (refresh)
    refresh.thumbnails = (nodes, models) => {
      const prior = renderer.getSize(new T.Vector2());
      renderer.setSize(138, 138, false);
      nodes.forEach((node, i) => {
        refresh(models[i]);
        const g = node.getContext('2d');
        node.width = node.height = 112;
        g.drawImage(canvas, 0, 0, 112, 112);
      });
      renderer.setSize(prior.x, prior.y, false);
    };
  return refresh;
}
