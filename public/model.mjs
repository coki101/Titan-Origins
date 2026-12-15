// Educational model, not a scientific habitability prediction.
export function generate(seed, revision = 0) {
  let n = 2166136261;
  for (const c of String(seed)+":"+revision) n = Math.imul(n ^ c.charCodeAt(0), 16777619);
  const random = () => { n ^= n << 13; n ^= n >>> 17; n ^= n << 5; return (n >>> 0)/4294967296; };
  const temperature = Math.round(180+random()*180);
  const water = Math.round(random()*100);
  const gravity = +(0.3+random()*2.2).toFixed(2);
  const atmosphere = Math.round(random()*100);
  const habitability = Math.round(Math.max(0,100-Math.abs(temperature-288)*0.7-Math.abs(water-65)*0.45-Math.abs(gravity-1)*20-Math.abs(atmosphere-75)*0.3));
  return {seed:String(seed),revision,temperature,water,gravity,atmosphere,habitability,hue:Math.round(random()*360),rings:random()>0.65};
}
