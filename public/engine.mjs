import { applyOrbit } from './science.mjs';
import { cosmos } from './cosmos.mjs';
import { surfaces } from './materials.mjs';
import * as T from '/three.module.js';
import { system, random, position } from './system.mjs';
const V = T.Vector3,
  tau = 2 * Math.PI;
const fragment = `
precision highp sampler3D;
uniform sampler3D field;
uniform float seed,sea,clockDay,blockSize,coverage;
uniform vec3 centerPos,blockPos;
uniform int kind;
uniform bool chart;
varying vec3 point,world;
varying vec2 coords;
float noise3(vec3 p){return texture(field,(p+seed)/64.).r;}
float fb(vec3 p){
 float a=.5,v=0.;
 for(int i=0;i<8;i++){v+=a*noise3(p);p=p*2.091+vec3(7,11,15);a*=.5;}
 return v;
}
void main(){
 vec3 q=normalize(point);
 if(chart){
 float a=coords.x*6.283185,b=(coords.y-.5)*3.141593;
 q=vec3(-cos(a)*cos(b),sin(b),sin(a)*cos(b));
 }
 float warp=fb(q*3.1);
 float h=fb(q*4.6+warp*2.);
 float crag=fb(q*110.);
 float detail=fb(q*730.);
 float grain=(crag-.5)*.4+(detail-.5)*.25;
 float lat=abs(q.y);
 vec3 tint=vec3(.18,.67,1.);
 vec3 col;
 float glow=0.,wet=0.;
 if(kind==0){
 float flame=fb(q*14.+clockDay*4.+h*3.);
 col=mix(vec3(.83,.065,.002),vec3(1.,.94,.39),smoothstep(.29,.72,flame+grain));
 col+=.44*pow(1.-abs(dot(normalize(world),normalize(cameraPosition-world))),3.);
 }else if(kind==5){
 float band=q.y*68.+h*3.+crag*.3;
 h=.5+.24*sin(band)+.12*sin(3.2*band)+.1*sin(6.*band);
 col=mix(vec3(.42,.21,.13),vec3(1.,.91,.73),h)+grain;
 tint=vec3(1.,.63,.37);
 }else if(kind==3||kind==4){
 float coast=smoothstep(sea-.002,sea+.002,h);
 wet=1.-coast;
 vec3 water=mix(vec3(.009,.058,.17),vec3(.02,.64,.74),pow(smoothstep(sea-.18,sea,h),3.));
 vec3 land=mix(vec3(.94,.64,.31),vec3(.08,.26,.18),smoothstep(sea,sea+.038,h));
 land=mix(land,vec3(.77,.39,.17),smoothstep(sea+.04,sea+.16,h));
 col=mix(water+grain*.32,land+grain,coast);
 col=mix(col,vec3(.91,.97,1.)+grain,smoothstep(.86,.95,lat+grain*.6+h*.09));
 vec3 wind=q*11.+warp*4.+vec3(clockDay*.29,0,0);
 float clouds=fb(wind+fb(wind*1.6)*2.);
 col=mix(col,vec3(.98,.99,1.),coverage*smoothstep(.51,.73,clouds+grain*.44)*.87);
 }else{
 col=mix(vec3(.22,.14,.12),vec3(.95,.58,.35),smoothstep(.29,.72,h))+grain;
 tint=vec3(.95,.36,.15);
 if(kind==1){glow=1.-smoothstep(.002,.021,abs(h-.48));col*=.27;}
 if(kind==6){col=mix(vec3(.13,.4,.59),vec3(.94,.99,1.),smoothstep(.33,.56,h))+grain;tint=vec3(.4,.8,1.);}
 if(kind==9){col=mix(vec3(.32,.11,.015),vec3(1.,.72,.24),smoothstep(.17,.85,.58*h+.42*fb(q*6.+clockDay*.05)+grain*.22));tint=vec3(1.,.65,.27);}
 if(kind==7||kind==8){col=vec3(h*.93+grain);tint=vec3(.09);}
 }
 if(chart){
 if(kind==0)h=fb(q*14.+clockDay*4.+h*3.);
 vec3 low=mix(vec3(.018,.064,.13),vec3(.03,.46,.55),smoothstep(.24,sea,h));
 vec3 high=mix(vec3(.23,.71,.67),vec3(1.,.85,.56),smoothstep(sea,.75,h));
 col=mix(low,high,step(sea,h))+.12*step(.91,fract(h*21.));
 }else if(kind!=0){
 vec3 N=normalize(world-centerPos);
 if(kind!=5){
 vec3 slope=normalize(cross(dFdx(world+N*(h+grain)*.001),dFdy(world+N*(h+grain)*.001)));
 N=normalize(mix(N,slope,.26*(1.-wet)));
 }
 vec3 L=normalize(-world),E=normalize(cameraPosition-world);
 float proj=dot(blockPos-world,L);
 float shadow=blockSize>0.&&proj>0.&&proj<length(world)?1.-smoothstep(blockSize*.7,blockSize*1.2,length(blockPos-world-proj*L)):0.;
 float light=max(0.,dot(N,L))*(1.-shadow);
 float edge=pow(1.-max(0.,dot(N,E)),3.);
 col=col*(.058+1.23*pow(light,.69))+vec3(.008,.015,.032);
 col+=vec3(.97,.37,.075)*pow(max(dot(N,L),0.),.6)*edge*.85;col+=tint*edge*(.14+light*1.45)+wet*.68*light*pow(max(0.,dot(reflect(-L,N),E)),36.);
 col+=glow*vec3(1.,.28,.018);
 }
 gl_FragColor=vec4(col,1.);
}`;
// Use the same height field for the survey and the near-surface mesh.
const terrainVertex =
  fragment.slice(0, fragment.indexOf('void main()')) +
  `
uniform bool relief;
void main(){
 point=position;
 coords=uv;
 vec3 v=position;
 if(relief&&!chart&&kind!=0&&kind!=5){
  vec3 q=normalize(position);
  float h=fb(q*4.6+fb(q*3.1)*2.);
  float hill=kind==3||kind==4?max(h-sea,0.):h-.43;
  v*=1.+.011*hill;
 }
 world=(modelMatrix*vec4(v,1.)).xyz;
 gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}`;
const vertex = `varying vec3 point,world;varying vec2 coords;void main(){point=position;coords=uv;world=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);}`;

export function rings() {
  const ringGeo = new T.RingGeometry(1.24, 2.03, 256);
  const ringMat = new T.ShaderMaterial({
    vertexShader: vertex,
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
    fragmentShader: `
 varying vec3 point,world;
 void main(){
 float r=length(point);
 float f=.52+.19*sin(310.*r)+.13*sin(78.*r)+.1*sin(937.*r);
 float a=1.54*f*smoothstep(1.24,1.4,r)*(1.-smoothstep(1.77,2.03,r));
 if(r>1.67&&r<1.705)a*=.08;
 vec3 delta=world-modelMatrix[3].xyz;
 float shade=dot(delta,world)>0.&&length(cross(delta,normalize(world)))<length(modelMatrix[0].xyz)?.16:1.;
 gl_FragColor=vec4(vec3(1.,.72,.46)*(.67+f*.42)*shade,a);
 }`.replace('varying vec3', 'uniform mat4 modelMatrix; varying vec3'),
  });

  return { ringGeo, ringMat };
}
export { fragment, vertex };
// Integrate a spherical, exponentially thinning atmosphere along each viewing ray.
export function atmosphere(color) {
  const mat = new T.ShaderMaterial({
    vertexShader: vertex,
    side: T.FrontSide,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { lightDir: { value: new V(-1, 0.5, 0.15).normalize() }, hue: { value: new V(...color) } },
    fragmentShader: `
 uniform mat4 modelMatrix;
 uniform vec3 lightDir,hue;
 varying vec3 world;
 void main(){
 float radius=length(modelMatrix[0].xyz);
 vec3 ray=normalize(world-cameraPosition);
 vec3 eye=(cameraPosition-modelMatrix[3].xyz)/radius;
 float t=-dot(eye,ray);
 vec3 closest=eye+ray*t;
 float d2=dot(closest,closest);
 float exitD=sqrt(max(0.,1.21-d2));
 float start=max(0.,t-exitD);
 float finish=d2<1.?t-sqrt(1.-d2):t+exitD;
 float stepD=max(0.,finish-start)/8.;
 float sum=0.;
 for(int i=0;i<8;i++){
 vec3 p=eye+ray*(start+stepD*(float(i)+.5));
 float density=exp(-max(0.,length(p)-1.)*56.);
 sum+=density*stepD*(.025+smoothstep(-.23,.52,dot(lightDir,normalize(p))));
 }
 gl_FragColor=vec4(hue,sum*2.7);
 }`,
  });
  return new T.Mesh(new T.SphereGeometry(1.1, 96, 64), mat);
}
export function engine(canvas, chart, map, notify) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: false });
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(43, 1, 0.002, 36000);
  function loadSky() {
    if (scene.background) return;
    const sky = new T.TextureLoader().load('/sky.jpg', () => {
      dirty = true;
    });
    sky.colorSpace = T.SRGBColorSpace;
    sky.mapping = T.EquirectangularReflectionMapping;
    scene.backgroundIntensity = 0.18;
    scene.background = sky;
  }
  const rand = random('titan'),
    noise = new T.Data3DTexture(
      Uint8Array.from({ length: 64 ** 3 }, () => rand() * 256),
      64,
      64,
      64,
    );
  noise.format = T.RedFormat;
  noise.wrapS = noise.wrapT = noise.wrapR = T.RepeatWrapping;
  noise.magFilter = noise.minFilter = T.LinearFilter;
  noise.needsUpdate = true;
  const terrain = new T.SphereGeometry(1, 512, 256);
  const geometry = new T.SphereGeometry(1, 112, 72),
    low = new T.SphereGeometry(1, 40, 28);
  const orbits = new T.Group();
  scene.add(orbits);
  const circle = new T.BufferGeometry().setFromPoints(
    Array.from({ length: 256 }, (_, i) => new V(Math.cos((tau * i) / 256), 0, Math.sin((tau * i) / 256))),
  );
  const lines = new T.LineBasicMaterial({
    transparent: true,
    opacity: 0.64,
    color: 0x0eb4fe,
    depthWrite: false,
  });
  const space = cosmos(scene, noise);
  const textures = surfaces(renderer, () => {
    dirty = true;
    if (!browsing && selected?.map) refreshChart = true;
  });
  let refreshChart = false;
  let browsing = false,
    highlight,
    card,
    anchor,
    previousSeed,
    previousRevision;
  const compact = () => Math.min(camera.aspect / 2.05, 1);
  function panorama(immediate = false, galaxy = false, universe = false) {
    fly();
    if (immediate) flight = null;
    anchor = bodies[0].seed === 'SATURN' && !galaxy && !universe ? bodies[1] : bodies[0];
    range = universe ? 14500 : galaxy ? 2700 : Math.min(300, 106 / compact());
    el = universe ? 0.76 : galaxy ? 1.18 : 0.377;
    az = galaxy ? 0.3 : 0;
  }
  const surfaceFragment = fragment
    .replace(
      'gl_FragColor=vec4(col,1.);',
      'if(chart&&mapped)col=texture(colorField,coords).rgb;gl_FragColor=vec4(col,1.);',
    )
    .replace(
      'uniform bool chart;',
      `
 uniform bool chart,mapped,earth,overview;
 uniform sampler2D colorField,night,roughness,cloudField,normalField;
 `,
    )
    .replace(
      'vec3 N=normalize(world-centerPos);',
      `
 vec3 N=normalize(world-centerPos);
 float haze=0.;
 if(mapped){
 col=texture(colorField,coords).rgb;
 col=max(vec3(.002),(col-.28)*1.15+.28);
 col=mix(vec3(dot(col,vec3(.299,.587,.114))),col,1.24);
 if(earth){
 wet=texture(roughness,coords).r;col*=vec3(.88,1.02,1.23);
 vec3 bump=texture(normalField,coords).rgb*2.-1.;
 vec3 tangent=normalize(cross(vec3(0.,1.,0.),N));
 N=normalize(N+.19*(tangent*bump.x+cross(N,tangent)*bump.y));
 haze=texture(cloudField,coords+vec2(.036*clockDay,0.)).r;
 col=mix(col,vec3(1.),haze*.16);
 tint=vec3(.11,.47,1.);
 }else if(kind==5&&col.b>col.r)tint=vec3(.12,.75,1.);
 }
 `,
    )
    .replace(
      'col=col*(.058+1.23*pow(light,.69))',
      `
 if(overview)light=max(light,.89*max(0.,dot(N,normalize(E+vec3(-.6,.64,0.))))*(1.-shadow*.62));
 col=col*(.08+1.16*pow(light,.7))`,
    )
    .replace(
      'col+=glow*',
      `
 if(earth)col+=texture(night,coords).rgb*(1.-smoothstep(0.,.16,light))*(1.-haze);
 col+=glow*`,
    );
  const { ringGeo, ringMat } = rings();
  const corona = new T.Mesh(
    new T.PlaneGeometry(34, 34),
    new T.ShaderMaterial({
      vertexShader: vertex,
      uniforms: { time: { value: 0 } },
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      fragmentShader: `
 uniform float time;varying vec2 coords;
 void main(){vec2 p=coords-.5;float a=atan(p.y,p.x);float r=length(p)*8.5;
 float f=sin(21.*a+sin(11.*a+time)*4.+time)+sin(57.*a+time*3.);
 float intensity=exp(-max(0.,r-.985)*(6.+1.72*f))+.24*exp(-r*1.12)+.37*exp(-abs(p.y)*200.);
 gl_FragColor=vec4(1.,.48,.13,intensity*(1.-smoothstep(1.6,2.1,r)));}`,
    }),
  );
  scene.add(corona);

  const spiral = space.cloud(
    52000,
    (i) => {
      const r = rand() ** 1.3,
        a = 5 * Math.log(1 + r * 4) + ((i % 3) * tau) / 3 + (rand() - 0.5) * (0.64 + rand() ** 3 * 5);
      const k = 0.07 + rand() ** 2 * 0.48,
        x = r * 1200,
        blue = rand() > 0.21;
      return [
        Math.cos(a) * x + (rand() - 0.5) * 109,
        (rand() - 0.5) * (145 - r * 96),
        Math.sin(a) * x + (rand() - 0.5) * 109,
        k * (blue ? 1 - 0.66 * r : 1.55),
        k * (0.52 - 0.26 * r),
        k * (blue ? 0.44 + 1.55 * r : 0.23),
        1 + rand() ** 5 * 8,
      ];
    },
    4140,
  );
  let bodies = [],
    selected,
    days = 0,
    speed = 0.02,
    free = false,
    az = 0,
    el = 0.23,
    range = 6,
    flight,
    show = true;
  const focus = new V(),
    target = new V(),
    keys = new Set();
  const plane = new T.Mesh(new T.PlaneGeometry(2, 2)),
    ortho = new T.OrthographicCamera(-1, 1, 1, -1, 0, 2);
  ortho.position.z = 1;
  let scaled = false,
    dirty = true,
    previousAspect;
  function resize(w = canvas.clientWidth, h = canvas.clientHeight, d = Math.min(devicePixelRatio, 1.5)) {
    dirty = true;
    if (!w || !h) return;
    if (arguments.length === 0 && selected && !free && previousAspect && range > selected.size * 2) {
      const ratio = range > 110 ? 1 : 0.71;
      range *= Math.max(1, ratio / (w / h)) / Math.max(1, ratio / previousAspect);
    }
    if (
      arguments.length === 0 &&
      browsing &&
      anchor &&
      range < 360 &&
      previousAspect &&
      camera.aspect !== w / h
    )
      range = Math.min(300, 106 / Math.min(1, w / h / 2.05));
    if (arguments.length === 0) previousAspect = w / h;
    if (arguments.length === 0) scaled = false;
    if (arguments.length === 0) d = Math.min(d, Math.sqrt(4300000 / (w * h)));
    renderer.setSize(Math.round(w * d), Math.round(h * d), false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  addEventListener('resize', () => resize());
  resize();
  new ResizeObserver(() => {
    if (canvas.clientWidth && canvas.clientHeight) resize();
  }).observe(canvas);
  function scan() {
    refreshChart = false;
    const b = selected;
    plane.material = b.mesh.material;
    const u = plane.material.uniforms;
    u.chart.value = true;
    renderer.setSize(chart.width, chart.height, false);
    renderer.render(plane, ortho);
    chart.getContext('2d').drawImage(canvas, 0, 0);
    u.chart.value = false;
    resize();
  }
  function load(seed, revision, id = 3, overview = false) {
    if (previousSeed === seed && previousRevision === revision && bodies.length) {
      browsing = overview;
      const point = bodies[id] || bodies[1];
      if (overview) {
        highlight = selected = point;
        panorama();
        textures.release();
      } else select(point.id);
      return;
    }
    const change = browsing && previousSeed !== seed;
    previousRevision = revision;
    previousSeed = seed;
    browsing = overview;
    anchor = null;
    textures.reset();

    for (const b of bodies) {
      b.retired = true;
      scene.remove(b.mesh);
      b.cloud?.material.dispose();
      b.shell?.geometry.dispose();
      b.shell?.material.dispose();
      b.mesh.material.dispose();
    }
    orbits.clear();
    bodies = system(seed, revision);
    days = 0;
    corona.scale.setScalar(bodies[0].size / 4);
    for (const b of bodies) {
      const k = b.kind ?? b.id;
      const uniforms = {
        mapped: false,
        earth: b.name === 'Earth',
        overview,
        colorField: null,
        night: null,
        roughness: null,
        cloudField: null,
        normalField: null,
        relief: false,
        field: noise,
        seed: b.offset,
        sea: [3, 4].includes(k) ? 0.29 + b.water * 0.0042 : 0.48,
        coverage: k === 3 ? b.atmosphere / 100 : 1,
        clockDay: 0,
        kind: k,
        chart: false,
        centerPos: new V(),
        blockSize: 0,
        blockPos: new V(),
      };
      const mat = new T.ShaderMaterial({
        uniforms: Object.fromEntries(Object.entries(uniforms).map(([k, value]) => [k, { value }])),
        vertexShader: terrainVertex,
        fragmentShader: surfaceFragment,
      });
      b.mesh = new T.Mesh(geometry, mat);
      b.mesh.scale.setScalar(b.size);
      b.mesh.rotation.order = 'ZXY';
      b.mesh.rotation.z = b.parent ? 0 : b.name === 'Saturn' ? 0.35 : -0.29;
      scene.add(b.mesh);
      textures.base(b);
      if (b.name === 'Earth') b.spin = 2.7;
      if (b.id && (k < 7 || k === 9) && b.atmosphere !== 0) {
        b.shell = atmosphere([1, 2, 5, 9].includes(k) ? [1, 0.42, 0.1] : [0.16, 0.52, 1]);
        b.mesh.add(b.shell);
      }
      if (b.orbit) {
        b.line = new T.LineLoop(circle, lines);
        b.line.scale.setScalar(b.orbit);
        orbits.add(b.line);
      }
      if (b.name === 'Earth') {
        const layer = new T.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          vertexShader: vertex,
          uniforms: { cloud: b.mesh.material.uniforms.cloudField, daylight: { value: new V() } },
          fragmentShader: `
 varying vec2 coords;varying vec3 world;uniform sampler2D cloud;uniform vec3 daylight;
 void main(){float c=texture(cloud,coords).r;float sun=max(0.,dot(normalize(world-daylight),normalize(-world)));gl_FragColor=vec4(vec3(.94,.98,1.)*(.06+sun),.75*c); }`,
        });
        b.cloud = new T.Mesh(geometry, layer);
        b.cloud.scale.setScalar(1.009);
        b.mesh.add(b.cloud);
      }
      if (b.rings || (!b.kind && b.id === 5)) {
        const ring = new T.Mesh(ringGeo, ringMat);
        ring.rotation.x = Math.PI / 2;
        b.mesh.add(ring);
      }
    }
    update();
    if (browsing) {
      selected = highlight = bodies[id] || bodies[1];
      panorama(true);
      if (change) {
        flight = {
          start: performance.now(),
          from: anchor.mesh.position.clone().add(new V(35, 170, 510)),
          look: anchor.mesh.position.clone(),
        };
      }
    } else select(bodies[id] ? id : 1, true);
  }
  function update() {
    for (const b of bodies) {
      const p = b.mesh.position,
        u = b.mesh.material.uniforms;
      if (b.id) {
        const center = bodies[b.parent].mesh.position;
        p.set(...position(b, days)).add(center);
        b.line.position.copy(center);
      }
      u.centerPos.value.copy(p);
      b.shell?.material.uniforms.lightDir.value.copy(p).normalize().negate();
      b.mesh.rotation.y = b.parent
        ? -b.phase - (days * tau) / b.period
        : (b.spin || 0) + ((days * 24 * tau) / b.day) * (['Venus', 'Uranus'].includes(b.name) ? -1 : 1);
      if (b.cloud) {
        b.cloud.rotation.y = -tau * days * 0.036;
        b.cloud.material.uniforms.daylight.value.copy(p);
      }
      u.clockDay.value = days;
    }
    for (const b of bodies.slice(1)) {
      let nearest = Infinity;
      const p = b.mesh.position,
        u = b.mesh.material.uniforms,
        L = p.clone().normalize().negate();
      u.blockSize.value = 0;
      for (const other of bodies.slice(1)) {
        const v = other.mesh.position.clone().sub(p),
          t = v.dot(L);
        if (t <= 0 || t >= p.length()) continue;
        const dist = v.cross(L).length() - other.size;
        if (dist < nearest) {
          nearest = dist;
          u.blockSize.value = other.size;
          u.blockPos.value.copy(other.mesh.position);
        }
      }
    }
    space.update(days, previousSeed);
    spiral.rotation.y = days * 0.14;
    corona.material.uniforms.time.value = days * 63;
  }
  function fly() {
    dirty = true;
    flight = { start: performance.now(), from: camera.position.clone(), look: focus.clone() };
    free = false;
    keys.clear();
  }
  function select(id, instant = false) {
    anchor = null;
    selected = bodies[id];
    fly();
    if (instant) flight = null;
    const p = selected.mesh.position;
    az = id ? Math.atan2(-p.x, -p.z) + 1.08 : 0;
    el = 0.12;
    range = selected.size * Math.max(5.15, 3.65 / camera.aspect);
    scan();
    notify(selected, bodies);
  }
  function wide(galactic, universe = false) {
    if (browsing) {
      panorama(false, galactic, universe);
      return;
    }
    anchor = null;
    fly();
    selected = bodies[0];
    range = (universe ? 14500 : galactic ? 2550 : 242) / Math.min(1, camera.aspect);
    el = galactic ? 1.12 : 0.94;
    az = 0.3;
    scan();
    notify(selected, bodies);
  }
  function zoom(factor) {
    dirty = true;
    if (free) {
      camera.translateZ((factor - 1) * Math.max(0.05, clearance()));
      return;
    }
    range = T.MathUtils.clamp(range * factor, (anchor || selected).size * 1.006, 17000);
  }
  function clearance() {
    return Math.min(...bodies.map((b) => camera.position.distanceTo(b.mesh.position) - b.size));
  }
  function pilot() {
    dirty = true;
    if (free) {
      if (browsing) panorama();
      else select(selected.id);
      return;
    }
    flight = null;
    free = true;
    camera.rotation.reorder('YXZ');
  }
  const g = map.getContext('2d'),
    ray = new T.Raycaster();
  function radar() {
    g.clearRect(0, 0, 320, 220);
    const scale =
      previousSeed === 'SATURN' ? 1.19 : Math.min(1.19, 100 / Math.max(...bodies.map((b) => b.orbit)));
    for (const b of bodies) {
      const p = b.mesh.position;
      const base = previousSeed === 'SATURN' ? bodies[1].mesh.position : new V();
      if (previousSeed === 'SATURN' && !b.id) continue;
      const r = (b.name === 'Saturn' && previousSeed === 'SATURN' ? 0 : b.orbit) * scale;
      b.x = 160 + (p.x - base.x) * scale;
      b.y = 110 + (p.z - base.z) * scale;
      if (previousSeed === 'SATURN' || !b.parent) {
        g.strokeStyle = '#89bedd4a';
        g.beginPath();
        g.ellipse(160, 110, r, r, 0, 0, tau);
        g.stroke();
      }
      g.fillStyle = b === selected ? '#ffae55' : b.id ? '#afcddd' : '#ffb666';
      g.beginPath();
      g.arc(b.x, b.y, b.id ? 4 : 7, 0, tau);
      g.fill();
      if (b === selected) {
        g.strokeStyle = '#ffae55';
        g.beginPath();
        g.arc(b.x, b.y, 10, 0, tau);
        g.stroke();
      }
    }
  }
  map.onclick = (e) => {
    const dist = (b) =>
      Math.hypot(b.x - (e.offsetX * 320) / map.clientWidth, b.y - (e.offsetY * 220) / map.clientHeight);
    const b = bodies.filter((b) => Number.isFinite(b.x)).sort((a, b) => dist(a) - dist(b))[0];
    if (dist(b) < 20) select(b.id);
  };
  const pointers = new Map();
  let moved = false;
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, e);
    moved = pointers.size > 1;
  };
  canvas.onpointermove = (e) => {
    const prev = pointers.get(e.pointerId);
    if (!prev) return;
    const dx = e.clientX - prev.clientX,
      dy = e.clientY - prev.clientY;
    pointers.set(e.pointerId, e);
    if (pointers.size === 2) {
      const other = [...pointers.values()].find((x) => x !== e);
      const dist = (x) => Math.hypot(other.clientX - x.clientX, other.clientY - x.clientY) || 1;
      zoom(dist(prev) / dist(e));
      return;
    }
    if (!dx && !dy) return;
    moved = true;
    dirty = true;
    if (free) {
      camera.rotation.y -= dx * 0.005;
      camera.rotation.x = T.MathUtils.clamp(camera.rotation.x - dy * 0.005, -1.56, 1.56);
    } else {
      az -= dx * 0.006;
      el = T.MathUtils.clamp(el + dy * 0.006, -1.56, 1.56);
    }
  };
  canvas.onpointercancel = (e) => pointers.delete(e.pointerId);
  canvas.onpointerup = (e) => {
    pointers.delete(e.pointerId);
    if (moved) return;
    if (camera.position.length() > 850 && browsing) {
      panorama(false, camera.position.length() > 5600);
      return;
    }

    const rect = canvas.getBoundingClientRect();
    ray.setFromCamera(
      {
        x: (2 * (e.clientX - rect.left)) / rect.width - 1,
        y: 1 - (2 * (e.clientY - rect.top)) / rect.height,
      },
      camera,
    );
    const hit = ray.intersectObjects(
      bodies.map((b) => b.mesh),
      false,
    )[0];
    if (hit) {
      const id = bodies.findIndex((b) => b.mesh === hit.object);
      if (browsing) {
        highlight = bodies[id];
        card(highlight);
        dirty = true;
      } else select(id);
    }
  };
  canvas.onwheel = (e) => {
    e.preventDefault();
    zoom(Math.exp(T.MathUtils.clamp(e.deltaY * 0.0015, -0.6, 0.6)));
  };
  addEventListener('keydown', (e) => {
    if (enabled && !document.querySelector('dialog[open]')) keys.add(e.code);
  });
  addEventListener('keyup', (e) => keys.delete(e.code));
  addEventListener('blur', () => keys.clear());
  let last = performance.now();
  let enabled = false,
    slow = 0;
  function frame(now) {
    if (!enabled || document.hidden) return;
    if (now - last > 45 && speed) slow++;
    else slow = 0;
    if (slow === 18 && !scaled) {
      scaled = true;
      resize(
        canvas.clientWidth,
        canvas.clientHeight,
        Math.min(devicePixelRatio, 1, Math.sqrt(2100000 / (canvas.clientWidth * canvas.clientHeight))),
      );
      slow = 0;
    }
    const dt = Math.max(0, Math.min(0.25, (now - last) / 1000));
    last = now;
    if (!dirty && !free && !flight && !speed && !keys.size) return;
    dirty = false;
    if (refreshChart && !browsing) scan();
    days += dt * speed;
    update();
    if (!free) {
      az += dt * (Number(keys.has('ArrowLeft')) - Number(keys.has('ArrowRight')));
      el = T.MathUtils.clamp(
        el + dt * (Number(keys.has('ArrowUp')) - Number(keys.has('ArrowDown'))),
        -1.56,
        1.56,
      );
    }
    if (free) {
      const step = Math.max(0.08, clearance()) * dt * (keys.has('ShiftLeft') ? 4 : 1);
      const axis = (a, b) => Number(keys.has(a)) - Number(keys.has(b));
      camera.translateX(axis('KeyD', 'KeyA') * step);
      camera.translateZ(axis('KeyS', 'KeyW') * step);
      camera.translateY(axis('KeyE', 'KeyQ') * step);
      for (const b of bodies) {
        const p = b.mesh.position;
        if (p.distanceTo(camera.position) < b.size * 1.006)
          camera.position
            .sub(p)
            .setLength(b.size * 1.006)
            .add(p);
      }
      camera.getWorldDirection(focus).multiplyScalar(Math.max(1, clearance())).add(camera.position);
    } else {
      focus.copy((anchor || selected).mesh.position);
      target.setFromSphericalCoords(range, Math.PI / 2 - el, az).add(focus);
      if (flight) {
        const t = T.MathUtils.smootherstep(now - flight.start, 0, 1450);
        focus.lerp(flight.look, 1 - t);
        target.lerp(flight.from, 1 - t);
        target.y +=
          Math.sin(t * Math.PI) * Math.min(36, flight.from.distanceTo(selected.mesh.position) * 0.22);
        if (t === 1) flight = null;
      }
      camera.position.copy(target);
      camera.lookAt(focus);
      if (!flight && !anchor && selected.id && (selected.kind ?? selected.id) !== 5)
        camera.rotateX(1.37 * (1 - T.MathUtils.smoothstep(range / selected.size, 1.006, 1.19)));
    }
    corona.quaternion.copy(camera.quaternion);
    const distance = camera.position.length();
    spiral.visible = distance > 525;

    if (!browsing && !free && !anchor && range < selected.size * 12) space.belt.visible = false;
    space.far.visible = distance > 5100;

    orbits.visible = show && distance < 800;
    camera.near = Math.max(0.0005, Math.min(1, clearance() * 0.01));
    camera.updateProjectionMatrix();
    for (const b of bodies) {
      const near = camera.position.distanceTo(b.mesh.position) < 1.9 * b.size;
      b.mesh.geometry = near
        ? terrain
        : camera.position.distanceTo(b.mesh.position) > b.size * 38
          ? low
          : geometry;
      b.mesh.material.uniforms.relief.value = near;
      if (b.cloud) b.cloud.visible = camera.position.distanceTo(b.mesh.position) > b.size * 1.014;
      if (b.line)
        b.line.visible =
          (free || !!anchor || selected !== b || range > 10 * b.size) &&
          !(browsing && previousSeed === 'SATURN' && b.id === 1);
      b.mesh.material.uniforms.overview.value = browsing && range > 54;
    }
    textures.focus(browsing || range > 100 ? null : selected, range < selected.size * 2);
    renderer.render(scene, camera);
    if (browsing) {
      const tag = document.getElementById('marker');
      const p = highlight.mesh.position.clone().project(camera);
      tag.hidden = p.z > 1 || p.z < 0 || Math.abs(p.x) > 0.98 || Math.abs(p.y) > 0.97 || distance > 900;
      if (!tag.hidden) {
        tag.style.left = (p.x + 1) * 50 + '%';
        tag.style.top = (1 - p.y) * 50 + '%';
      }
      document.getElementById('elapsed').textContent = 'D + ' + days.toFixed(3);
    } else radar();
    document.getElementById('clock').textContent = 'D + ' + days.toFixed(3);
    document.getElementById('mode').textContent = free
      ? 'Free flight'
      : distance > 5600
        ? 'Universe'
        : distance > 800
          ? 'Galaxy'
          : range > 110
            ? 'System'
            : range < selected.size * 1.14
              ? 'Surface'
              : 'Orbit';
    const pilot = document.getElementById('pilot');
    if (pilot.ariaPressed !== String(free)) pilot.setAttribute('aria-pressed', free);
  }
  renderer.setAnimationLoop(frame);
  return {
    overview(seed, rev, id, onPick) {
      card = onPick;
      resize();
      load(seed, rev, id, true);
      card(highlight);
      return bodies;
    },
    mark(id) {
      highlight = bodies[id];
      card(highlight);
      dirty = true;
    },
    preview(rows) {
      for (const b of bodies) if (b.id && !b.parent) applyOrbit(b, rows[b.id], days);
      dirty = true;
      update();
      if (browsing) card(highlight);
      else notify(selected, bodies);
    },
    active() {
      return bodies;
    },
    recenter() {
      panorama();
    },
    resize,
    enable(v) {
      enabled = v;
      if (v) loadSky();
      dirty = true;
      last = performance.now();
    },
    load,
    select,
    zoom,
    wide,
    pilot,
    setSpeed: (s) => (speed = s),
    toggle: () => {
      dirty = true;
      return (show = !show);
    },
    exportPNG() {
      resize(3840, 2160, 1);
      renderer.render(scene, camera);
      try {
        return canvas.toDataURL();
      } finally {
        resize();
      }
    },
  };
}
