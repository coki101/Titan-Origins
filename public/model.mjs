// Educational model, not a scientific habitability prediction.
export function generate(seed, revision = 0) {
  let n = 2166136261;
  for (const c of String(seed) + ':' + revision) n = Math.imul(n ^ c.charCodeAt(0), 16777619);
  const random = () => {
    n ^= n << 13;
    n ^= n >>> 17;
    n ^= n << 5;
    return (n >>> 0) / 4294967296;
  };
  let temperature = Math.round(180 + random() * 180);
  let water = Math.round(random() * 100);
  let gravity = +(0.3 + random() * 2.2).toFixed(2);
  let atmosphere = Math.round(random() * 100);
  const custom = design(String(seed));
  if (custom && !revision) ({ temperature, water, gravity, atmosphere } = custom);
  const habitability = Math.round(
    Math.max(
      0,
      100 -
        Math.abs(temperature - 288) * 0.7 -
        Math.abs(water - 65) * 0.45 -
        Math.abs(gravity - 1) * 20 -
        Math.abs(atmosphere - 75) * 0.3,
    ),
  );
  return {
    seed: String(seed),
    revision,
    temperature,
    water,
    gravity,
    atmosphere,
    habitability,
    hue: Math.round(random() * 360),
    rings: custom?.rings ?? random() > 0.65,
  };
}
export function design(seed) {
  const a = seed.split('~');
  if (a.length !== 9 || a[0] !== 'BUILD' || !a[8]) return null;
  const [r, g, t, w, d, air, rings] = a.slice(1, 8).map(Number);
  if (
    ![r, g, t, w, d, air, rings].every(Number.isInteger) ||
    r < 40 ||
    r > 220 ||
    g < 10 ||
    g > 300 ||
    t < 80 ||
    t > 800 ||
    w < 0 ||
    w > 100 ||
    d < 0 ||
    d > 100 ||
    air < 0 ||
    air > 3 ||
    rings < 0 ||
    rings > 1
  )
    return null;
  return {
    radius: Math.round((6371 * r) / 100),
    gravity: g / 100,
    temperature: t,
    water: w,
    atmosphere: d,
    air: ['N₂ · O₂', 'CO₂ · N₂', 'N₂ · CH₄', 'H₂ · He'][air],
    rings: !!rings,
  };
}
