import {generate} from './model.mjs';
const $=id=>document.getElementById(id);
let world, texture, angle=0;
const canvas=$('planet'),ctx=canvas.getContext('2d');
function randomSeed(){return Array.from(crypto.getRandomValues(new Uint32Array(3)),n=>n.toString(16)).join('-');}
function makeTexture(w){
 const c=document.createElement('canvas');c.width=2048;c.height=1024;
 const g=c.getContext('2d');let n=0;for(const ch of w.seed)n=Math.imul(n^ch.charCodeAt(0),16777619);n^=w.revision;
 const rnd=()=>{n=(Math.imul(n,1664525)+1013904223)|0;return (n>>>0)/4294967296;};
 g.fillStyle='hsl('+w.hue+' 55% 27%)';g.fillRect(0,0,c.width,c.height);
 for(let i=0;i<3200;i++){const x=rnd()*c.width,y=rnd()*c.height,r=8+rnd()*140;const p=g.createRadialGradient(x,y,0,x,y,r);p.addColorStop(0,'hsla('+((w.hue+35+rnd()*70)%360)+' 55% '+(25+rnd()*45)+'% / .24)');p.addColorStop(1,'transparent');g.fillStyle=p;g.fillRect(x-r,y-r,2*r,2*r);}
 return c;
}
function draw(g,W,H,t){
 g.fillStyle='#030711';g.fillRect(0,0,W,H);
 for(let i=0;i<400;i++){const x=((i*7919)%10007)/10007*W,y=((i*3571)%9973)/9973*H;g.fillStyle='rgba(190,220,255,'+(.15+(i%7)/12)+')';g.fillRect(x,y,W/1400,W/1400);}
 const x=W/2,y=H/2,r=Math.min(W,H)*.32;
 function ring(front){g.save();g.translate(x,y);g.rotate(-.25);g.scale(1,.32);for(let j=0;j<9;j++){g.beginPath();g.arc(0,0,r*(1.23+j*.065),front?0:Math.PI,front?Math.PI:Math.PI*2);g.strokeStyle='hsla('+world.hue+' 35% 75% / '+(.16+j*.015)+')';g.lineWidth=r*.035;g.stroke();}g.restore();}
 if(world.rings)ring(false);
 g.save();g.shadowColor='hsl('+world.hue+' 80% 65%)';g.shadowBlur=r*.13;g.fillStyle='#182e45';g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();g.restore();
 g.save();g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.clip();
 const offset=(t%1+1)%1*texture.width;
 for(let j=0;j<180;j++){const u=(j+.5)/180*2-1;const lon=Math.asin(u)/Math.PI;const sx=((offset+(lon+.5)*texture.width)%texture.width+texture.width)%texture.width;g.drawImage(texture,Math.floor(sx),0,1,texture.height,x-r+j*2*r/180,y-r,2*r/180+1,2*r);}
 const shade=g.createRadialGradient(x-r*.4,y-r*.35,r*.1,x,y,r*1.08);shade.addColorStop(0,'rgba(255,255,255,.18)');shade.addColorStop(.55,'transparent');shade.addColorStop(1,'rgba(0,4,15,.93)');g.fillStyle=shade;g.fillRect(x-r,y-r,2*r,2*r);g.restore();
 if(world.rings)ring(true);
}
function select(seed,revision=0){world=generate(seed,revision);texture=makeTexture(world);$('seed').value=seed;$('designation').textContent='WORLD '+seed+' / GEN '+revision;const dl=$('stats');dl.replaceChildren();for(const [k,v] of Object.entries({Temperature:world.temperature+' K',Water:world.water+'%',Gravity:world.gravity+' g',Atmosphere:world.atmosphere+'%',Habitability:world.habitability+'/100'})){const dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=k;dd.textContent=v;dl.append(dt,dd);}}
function frame(t){angle=t/90000;draw(ctx,canvas.width,canvas.height,angle);requestAnimationFrame(frame);}
async function api(path,data){const r=await fetch('/api/'+path,data===undefined?{}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});const j=await r.json();if(!r.ok)throw Error(j.error||'Request failed');return j;}
function action(id,fn){$(id).addEventListener('click',async()=>{try{await fn();}catch(e){$('status').textContent=e.message;}});}
action('discover',()=>select(randomSeed()));$('seed').addEventListener('change',()=>select($('seed').value.trim()||randomSeed()));action('evolve',()=>select(world.seed,world.revision+1));
action('export',()=>{const c=document.createElement('canvas');c.width=3840;c.height=2160;draw(c.getContext('2d'),3840,2160,angle);c.toBlob(blob=>{if(!blob){$('status').textContent='Export failed';return;}const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='titan-'+world.seed+'.png';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000);},'image/png');});
action('wallet',async()=>{const p=window.phantom?.solana;if(!p?.isPhantom)throw Error('Open in Phantom or install the Phantom extension');const {publicKey}=await p.connect();const wallet=publicKey.toString();const {nonce,message}=await api('challenge',{wallet});const {signature}=await p.signMessage(new TextEncoder().encode(message),'utf8');await api('login',{nonce,signature:btoa(String.fromCharCode(...signature))});$('wallet').textContent=wallet.slice(0,5)+'…'+wallet.slice(-4);$('status').textContent='Authenticated';});
action('save',async()=>{await api('worlds',{seed:world.seed,revision:world.revision,name:$('name').value,publish:$('publish').checked});$('status').textContent='World saved';});
async function list(path){const rows=await api(path);$('worlds').replaceChildren();for(const row of rows){const b=document.createElement('button');b.textContent=row.data.name||row.data.seed;b.onclick=()=>{select(row.data.seed,row.data.revision);$('name').value=row.data.name||'';};$('worlds').append(b);}if(!rows.length)$('worlds').textContent='No worlds yet';}
action('gallery',()=>list('gallery'));action('collection',()=>list('worlds'));
select(randomSeed());requestAnimationFrame(frame);
