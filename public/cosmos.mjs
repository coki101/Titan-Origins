import * as T from '/three.module.js';
import { random } from './system.mjs';
const tau = Math.PI * 2;
export function cosmos(scene, noise) {
  const rng = random('stellar atlas');
  const group = new T.Group();
  scene.add(group);
  // Stars are drawn with a soft diffraction core and perspective falloff.
  function cloud(count, point, scale) {
    const positions = [],
      colors = [],
      sizes = [];
    for (let i = 0; i < count; i++) {
      const [x, y, z, r, g, b, s] = point(i);
      positions.push(x, y, z);
      colors.push(r, g, b);
      sizes.push(s);
    }
    const geo = new T.BufferGeometry();
    for (const [name, arr, k] of [
      ['position', positions, 3],
      ['hue', colors, 3],
      ['pixel', sizes, 1],
    ])
      geo.setAttribute(name, new T.Float32BufferAttribute(arr, k));
    const material = new T.ShaderMaterial({
      uniforms: { scale: { value: scale } },
      vertexShader: `attribute vec3 hue;attribute float pixel;varying vec3 col;uniform float scale;
 void main(){vec4 v=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*v;
 gl_PointSize=clamp(pixel*scale/max(1.,-v.z),1.,48.);col=hue;}`,
      fragmentShader: `varying vec3 col;
 void main(){vec2 p=gl_PointCoord*2.-1.;float r=dot(p,p);float a=exp(-r*5.)+.72*exp(-r*30.)+.15*exp(-abs(p.x*p.y)*95.)*(1.-smoothstep(.0,.98,r));gl_FragColor=vec4(col,a);}`,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
    });
    const points = new T.Points(geo, material);
    group.add(points);
    return points;
  }
  const stars = cloud(
    13500,
    () => {
      const r = 280 + rng() * 2100,
        a = rng() * tau,
        b = Math.acos(2 * rng() - 1);
      const l = rng() ** 4 + 0.15;
      return [
        r * Math.cos(a) * Math.sin(b),
        r * Math.cos(b),
        r * Math.sin(a) * Math.sin(b),
        l * (0.55 + rng() * 0.45),
        l * 0.8,
        l,
        1 + rng() ** 9 * 5,
      ];
    },
    1400,
  );

  const far = cloud(
    24500,
    () => {
      const r = 19500,
        a = rng() * tau,
        b = Math.acos(2 * rng() - 1),
        l = 0.04 + rng() ** 4 * 0.45;
      return [
        r * Math.cos(a) * Math.sin(b),
        r * Math.cos(b),
        r * Math.sin(a) * Math.sin(b),
        l,
        l * 0.8,
        l * 1.3,
        1 + rng() ** 8 * 6,
      ];
    },
    29000,
  );
  const islands = [];
  for (const [x, y, z, S, tilt] of [
    [-389, -73, -645, 184, 0.19],
    [345, -116, -910, 94, -0.32],
    [1690, 1540, 850, 360, -0.7],
    [-3900, 550, -2100, 1400, 0.9],
    [3400, 200, -4600, 1580, 0.65],
    [1300, -400, 5300, 1260, -0.7],
    [-6900, -900, 2400, 1670, -0.44],
    [6500, 100, 1800, 1890, 0.8],
    [-5500, -4600, -1800, 840, 0.5],
  ]) {
    const galaxy = cloud(
      8700,
      (i) => {
        const r = rng() ** 1.55,
          scatter = 0.08 + 0.4 * rng() ** 4,
          a = r * 7.2 + ((i % 3) * tau) / 3 + scatter * (rng() - 0.5) * 5;
        const t = rng() * 0.49 + 0.18;
        return [
          r * Math.sin(a) + 0.045 * (rng() - 0.5),
          (0.1 - r * 0.07) * (rng() - 0.5),
          r * Math.cos(a) + 0.05 * (rng() - 0.5),
          t * (1.4 - r),
          t * (0.67 - r * 0.34),
          t * (0.52 + r),
          1 + rng() ** 4 * 5,
        ];
      },
      3.05 * S,
    );
    const plane = new T.Group();
    plane.position.set(x, y, z);
    plane.rotation.z = tilt;
    plane.rotation.x = 0.44;
    if (Math.abs(x) > 5000) far.add(plane);
    else group.add(plane);
    plane.add(galaxy);
    galaxy.scale.setScalar(S);
    islands.push(galaxy);
  }
  // Integrate an animated density field through the dust shell, independent of the star positions.
  const nebula = new T.Mesh(
    new T.SphereGeometry(2900, 48, 32),
    new T.ShaderMaterial({
      uniforms: { field: { value: noise }, epoch: { value: 0 } },
      side: T.BackSide,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `precision highp sampler3D;uniform sampler3D field;uniform float epoch;varying vec3 p;
 float n(vec3 x){return texture(field,x/64.).r;}
 void main(){vec3 v=normalize(p);float total=0.;
 for(int i=0;i<5;i++){
 vec3 q=v*(5.2+.22*float(i))+vec3(3.2,epoch,8.);
 q+=n(q*1.6)*.8;
 float d=.45*n(q)+.26*n(q*2.7)+.16*n(q*6.)+.09*n(q*15.)+.04*n(q*42.);
 total+=smoothstep(.49,.74,d)*.2;
 }
 vec3 tint=mix(vec3(.09,.32,.71),vec3(.69,.17,.52),smoothstep(.28,.65,n(v*5.)));
 float a=pow(total,1.35)*.99;
 gl_FragColor=vec4(tint,a);}`,
    }),
  );
  nebula.renderOrder = -5;
  group.add(nebula);
  const belt = new T.Group();
  scene.add(belt);
  const rock = new T.DodecahedronGeometry(1, 0);
  const mat = new T.MeshStandardMaterial({ roughness: 0.96, flatShading: true, vertexColors: false });
  const dummy = new T.Object3D();
  scene.add(new T.PointLight(0xffcd9c, 18000, 260), new T.AmbientLight(0x9abbee, 0.34));
  for (let i = 0; i < 10; i++) {
    const batch = new T.InstancedMesh(rock, mat, 265);
    for (let j = 0; j < batch.count; j++) {
      const r = 45 + i * 0.67 + rng(),
        a = rng() * tau,
        s = 0.042 + 0.32 * rng() ** 6;
      dummy.position.set(r * Math.cos(a), (rng() - 0.5) * 1.6, r * Math.sin(a));
      dummy.rotation.set(rng() * 6, rng() * 6, rng() * 6);
      dummy.scale.set(s, s * (0.42 + rng()), s * (0.68 + rng()));
      dummy.updateMatrix();
      batch.setMatrixAt(j, dummy.matrix);
      batch.setColorAt(j, new T.Color().setHSL(0.07, 0.17, 0.23 + rng() * 0.54));
    }
    belt.add(batch);
  }
  const comet = cloud(
    680,
    (i) => {
      const r = i / 680,
        s = r * 1.35;
      return [
        r * 19,
        (rng() - 0.5) * s,
        (rng() - 0.5) * s,
        0.3 * (1 - r),
        0.7 * (1 - r),
        1 - r,
        0.35 + rng(),
      ];
    },
    175,
  );
  const meteors = Array.from({ length: 5 }, () => {
    const streak = new T.Line(
      new T.BufferGeometry().setFromPoints([new T.Vector3(), new T.Vector3(7, 3, -2)]),
      new T.LineBasicMaterial({ color: 0xbce9ff, transparent: true }),
    );
    scene.add(streak);
    return streak;
  });
  return {
    belt,
    cloud,
    far,
    update(t, seed) {
      stars.rotation.y = t * 0.00024;
      islands.forEach((g, i) => (g.rotation.y = t * (0.17 + 0.05 * i)));
      nebula.material.uniforms.epoch.value = t * 0.042;
      belt.visible =
        seed === 'SOL' || !['SATURN', 'Kepler-186', 'Proxima Cen', 'TRAPPIST-1', 'LHS 1140','TOI-700','GJ 1214'].includes(seed);
      belt.children.forEach((g, i) => (g.rotation.y = (-tau * t) / (365.25 * (2.1 + i * 0.12) ** 1.5)));
      const a = t * 0.3 + 0.65;
      comet.position.set(82 * Math.cos(a), 16 + 10 * Math.sin(a), 81 * Math.sin(a) - 73);
      comet.rotation.y = Math.atan2(-comet.position.z, comet.position.x);
      meteors.forEach((m, i) => {
        const f = (t * 2.6 + i * 0.21) % 1;
        m.visible = f < 0.16;
        m.material.opacity = Math.max(0, Math.sin((f / 0.16) * Math.PI));
        m.position.set(90 - i * 44 - f * 520, 15 + i * 8 - f * 240, -122 + i * 7);
      });
    },
  };
}
