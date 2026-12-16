import * as T from '/three.module.js';
export function surfaces(renderer, dirty) {
  const loader = new T.TextureLoader();
  const small = matchMedia('(max-width:760px)').matches;
  const max = renderer.capabilities.maxTextureSize;
  const high = !small && max >= 8192 && (navigator.deviceMemory ?? 4) >= 8;
  const cache = new Map();
  let active = null;
  function get(file, done) {
    if (cache.has(file)) {
      cache
        .get(file)
        .then(done)
        .catch(() => {});
      return;
    }
    const request = loader.loadAsync('/maps/' + file + '.webp').then((texture) => {
      texture.wrapS = T.RepeatWrapping;
      texture.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
      return texture;
    });
    cache.set(file, request);
    request.then(done).catch(() => cache.delete(file));
  }
  function assign(b, slot, file) {
    get(file, (tex) => {
      if (!b.retired) {
        b.mesh.material.uniforms[slot].value = tex;
        dirty();
      }
    });
  }
  function assignSurface(b, level) {
    const handle = b.map + level;
    get(handle, (tex) => {
      if (b.retired || level > b.limit || level < b.loaded) return;
      const u = b.mesh.material.uniforms;
      b.loaded = level;
      u.colorField.value = tex;
      u.mapped.value = true;
      dirty();
    });
  }
  function release() {
    if (!active) return;
    const b = active;
    b.limit = 1024;
    b.loaded = 0;
    if (!b.retired) assignSurface(b, 1024);
    for (const k of [4096, 8192]) {
      const key = b.map + k;
      cache
        .get(key)
        ?.then((tex) => tex.dispose())
        .catch(() => {});
      cache.delete(key);
    }
    active = null;
  }
  return {
    base(b) {
      if (!b.map) return;
      b.limit = 1024;
      b.loaded = 0;
      assignSurface(b, 1024);
      if (b.name === 'Earth') {
        for (const [slot, name] of [
          ['normalField', 'normal'],
          ['roughness', 'specular'],
          ['cloudField', 'earth_clouds1024'],
          ['night', 'earth_nightmap1024'],
        ])
          assign(b, slot, name);
      }
    },
    focus(b, close) {
      if (active !== b) release();
      if (!b?.map || max < 4096 || small || ['neptune', 'uranus'].includes(b.map)) return;
      active = b;
      const level =
        close && high && ['mercury', 'mars', 'earth_daymap', 'moon'].includes(b.map) ? 8192 : 4096;
      if (level > b.limit) {
        b.limit = level;
        assignSurface(b, level);
      }
    },
    reset() {
      active = null;
      for (const task of cache.values()) task.then((texture) => texture.dispose()).catch(() => {});
      cache.clear();
    },
    release,
  };
}
