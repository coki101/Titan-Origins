import {generate} from './model.mjs';
const $=id=>document.getElementById(id);
let world, texture, angle=0;
const canvas=$('planet'),ctx=canvas.getContext('2d');
function randomSeed(){return Array.from(crypto.getRandomValues(new Uint32Array(3)),n=>n.toString(16)).join('-');}
function makeTexture(w){
 const c=document.createElement('canvas');c.width=1024;c.height=1024;
 return {canvas:c,ctx:c.getContext('2d'),seed:[...w.seed].reduce((a,b)=>Math.imul(a^b.charCodeAt(0),16777619),w.revision+1)};
}
function noise(x,y,z,seed){
 const ix=Math.floor(x),iy=Math.floor(y),iz=Math.floor(z);
 const smooth=t=>t*t*(3-2*t), a=smooth(x-ix),b=smooth(y-iy),c=smooth(z-iz);
 const hash=(i,j,k)=>{let h=Math.imul(i,374761393)^Math.imul(j,668265263)^Math.imul(k,1274126177)^seed;h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967295;};
 const mix=(u,v,t)=>u+(v-u)*t;
 return mix(mix(mix(hash(ix,iy,iz),hash(ix+1,iy,iz),a),mix(hash(ix,iy+1,iz),hash(ix+1,iy+1,iz),a),b),mix(mix(hash(ix,iy,iz+1),hash(ix+1,iy,iz+1),a),mix(hash(ix,iy+1,iz+1),hash(ix+1,iy+1,iz+1),a),b),c);
}
function sphere(t,size){
 const g=texture.ctx,c=texture.canvas;if(c.width!==size)c.width=c.height=size;
 const im=g.createImageData(size,size),d=im.data,cs=Math.cos(t*6.283),sn=Math.sin(t*6.283),seed=texture.seed;
 for(let j=0;j<size;j++)for(let i=0;i<size;i++){
 const x=(i+.5)*2/size-1,y=(j+.5)*2/size-1,q=x*x+y*y;if(q>=1)continue;
 const z=Math.sqrt(1-q),u=x*cs+z*sn,v=z*cs-x*sn;
 let f=0,amp=.52,k=2.7;for(let o=0;o<5;o++){f+=amp*noise(u*k,y*k,v*k,seed);k*=2.13;amp*=.48;}
 const ocean=f<.28+world.water*.0028,cloud=Math.max(0,noise(u*7+9,y*7,v*7,seed+19)-.55)*1.8*world.atmosphere/100;
 const light=.08+.92*Math.max(0,-x*.65-y*.43+z*.63),rim=Math.pow(1-z,3)*world.atmosphere/100;
 const hue=world.hue*Math.PI/180,base=ocean?[18,65,105]:[110+45*Math.cos(hue),105+40*Math.cos(hue-2.1),90+40*Math.cos(hue+2.1)];
 const ice=Math.max(0,(Math.abs(y)-.78)*4),p=(j*size+i)*4;
 for(let ch=0;ch<3;ch++)d[p+ch]=((base[ch]*(.55+f)+cloud*180)*(1-ice)+ice*210)*light+rim*[28,75,110][ch];
 d[p+3]=Math.min(255,(1-Math.sqrt(q))*size*128);
 }g.putImageData(im,0,0);return c;
}
let last=-1;
function draw(g,W,H,t){
 g.fillStyle='#030711';g.fillRect(0,0,W,H);
 const neb=g.createRadialGradient(W*.25,H*.2,0,W*.25,H*.2,W*.65);neb.addColorStop(0,'#14243d');neb.addColorStop(1,'#030711');g.fillStyle=neb;g.fillRect(0,0,W,H);
 for(let i=0;i<900;i++){const x=((i*7919)%10007)/10007*W,y=((i*3571)%9973)/9973*H;g.fillStyle='rgba(190,220,255,'+(.12+(i%7)/12)+')';g.fillRect(x,y,Math.max(1,W/1800),Math.max(1,W/1800));}
 const x=W/2,y=H/2,r=Math.min(W,H)*.36;
 function ring(front){g.save();g.translate(x,y);g.rotate(-.25);g.scale(1,.32);for(let j=0;j<24;j++){g.beginPath();g.arc(0,0,r*(1.23+j*.025),front?0:Math.PI,front?Math.PI:Math.PI*2);g.strokeStyle='hsla('+world.hue+' 25% 75% / '+(.12+j%4*.05)+')';g.lineWidth=r*.014;g.stroke();}g.restore();}
 if(world.rings)ring(false);
 const halo=g.createRadialGradient(x,y,r*.95,x,y,r*1.14);halo.addColorStop(0,'transparent');halo.addColorStop(.27,'rgba(80,160,230,.35)');halo.addColorStop(1,'transparent');g.fillStyle=halo;g.fillRect(x-r*1.14,y-r*1.14,r*2.28,r*2.28);
 const size=W>=3000?1536:384,step=Math.floor(t*180);
 if(last!==step||texture.canvas.width!==size){sphere(t,size);last=step;}
 g.drawImage(texture.canvas,x-r,y-r,r*2,r*2);
 if(world.rings)ring(true);
}
function select(seed,revision=0){world=generate(seed,revision);texture=makeTexture(world);last=-1;$('seed').value=seed;$('designation').textContent='WORLD '+seed+' / GEN '+revision;const dl=$('stats');dl.replaceChildren();for(const [k,v] of Object.entries({Temperature:world.temperature+' K',Water:world.water+'%',Gravity:world.gravity+' g',Atmosphere:world.atmosphere+'%',Habitability:world.habitability+'/100'})){const dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=k;dd.textContent=v;dl.append(dt,dd);}}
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
