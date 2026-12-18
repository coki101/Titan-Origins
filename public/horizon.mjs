import * as T from '/three.module.js';
import { random } from './system.mjs';

// A tileable, seeded height field for the fine grain beneath the terrain mesh.
export function grit(key) {
  const rand = random(key + '/grit'),
    size = 512,
    pixels = new Uint8Array(size * size * 4);
  const grid = Float32Array.from({ length: 65536 }, () => rand());
  const at = (x, y) => grid[(x & 255) + 256 * (y & 255)];
  function noise(x, y) {
    const i = Math.floor(x),
      j = Math.floor(y),
      u = x - i,
      v = y - j;
    return (
      ((1 - u) * at(i, j) + u * at(i + 1, j)) * (1 - v) + ((1 - u) * at(i, j + 1) + u * at(i + 1, j + 1)) * v
    );
  }
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const dune = Math.sin((y * Math.PI) / 16 + noise(x / 32, y / 32) * 4 + noise(x / 8, y / 8));
      const v = 120 + noise(x / 8, y / 8) * 47 + noise(x / 2, y / 2) * 45 + rand() * 39 + dune * 12;
      const n = 4 * (x + y * size);
      pixels[n] = pixels[n + 1] = pixels[n + 2] = Math.min(255, v);
      pixels[n + 3] = 255;
    }
  const tex = new T.DataTexture(pixels, size, size);
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.repeat.set(6, 6);
  tex.generateMipmaps = true;
  tex.minFilter = T.LinearMipmapLinearFilter;
  tex.magFilter = T.LinearFilter;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

export function horizon(land, b) {
  const titan = b.name === 'Titan';
  const uniforms = {
    haze: { value: new T.Color() },
    zenith: { value: new T.Color(titan ? 0x5d3340 : b.ice ? 0x1e3657 : 0x364969) },
    light: { value: 1 },
    clock: { value: 0 },
  };
  const dome = new T.Mesh(
    new T.SphereGeometry(640, 48, 32),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms,
      vertexShader: `varying vec3 ray;
 void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 ray;uniform vec3 haze,zenith;uniform float light,clock;
 float hash(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
 void main(){
 vec3 d=normalize(ray);float up=max(0.,d.y);
 vec3 c=mix(haze,zenith*light,1.-exp(-up*4.8));
 vec2 uv=d.xz/(up+.09)*vec2(1.7,3.8)+vec2(clock*.013,0.);
 float cloud=.55*noise(uv)+.28*noise(uv*2.1)+.14*noise(uv*4.3)+.07*noise(uv*8.6);
 c+=vec3(1.,.72,.45)*light*smoothstep(.43,.88,cloud)*.28*smoothstep(0.,.16,up);
 float r=distance(d,normalize(vec3(-.26,.105,-1.)));
 c+=vec3(1.,.63,.32)*light*(.42*exp(-r*4.)+1.7*exp(-r*28.)+4.*(1.-smoothstep(.021,.024,r)));
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,
    }),
  );
  dome.renderOrder = -10;
  dome.visible = !b.airless;
  land.add(dome);
  // Deliberately enlarged parent body for the simulated Titan skyline.
  const parent = new T.Group();
  if (titan) {
    land.add(parent);
    const map = new T.TextureLoader().load('/maps/saturn1024.webp');
    map.colorSpace = T.SRGBColorSpace;
    const globe = new T.Mesh(
      new T.SphereGeometry(33, 64, 48),
      new T.MeshStandardMaterial({ map, fog: false, roughness: 1 }),
    );
    parent.add(globe);
    const rings = new T.Mesh(
      new T.RingGeometry(40, 76, 192),
      new T.ShaderMaterial({
        side: T.DoubleSide,
        transparent: true,
        depthWrite: false,
        vertexShader: `varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader: `varying vec3 p;void main(){float r=length(p.xy);float band=.55+.15*sin(r*4.)+.08*cos(r*10.)+.1*sin(r*.45);
 if(r>63.&&r<66.)discard;gl_FragColor=vec4(1.,.82,.62,band*smoothstep(40.,48.,r)*(1.-smoothstep(72.,76.,r)));}`,
      }),
    );
    rings.rotation.x = Math.PI / 2;
    parent.add(rings);
    parent.rotation.order = 'ZXY';
    parent.rotation.z = 0.27;
    parent.rotation.x = 0.14;
  }
  return (camera, fog, day, t) => {
    dome.position.copy(camera.position);
    uniforms.haze.value.copy(fog.color);
    uniforms.clock.value = t;
    uniforms.light.value = 0.74 + 0.32 * day;
    if (titan)
      parent.position.copy(camera.position).add(new T.Vector3(camera.aspect < 0.8 ? 36 : 116, camera.aspect < 0.8 ? 58 : 104, -418));
  };
}
