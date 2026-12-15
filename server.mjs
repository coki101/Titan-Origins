import http from 'node:http';
import {readFile} from 'node:fs/promises';
import {randomBytes,createPublicKey,verify,createHash} from 'node:crypto';
import {generate} from './public/model.mjs';
import {DatabaseSync} from 'node:sqlite';
const origin=process.env.APP_ORIGIN||process.env.RENDER_EXTERNAL_URL||'http://localhost:3000';
const pg=process.env.DATABASE_URL;
if(process.env.RENDER&&!pg) throw Error('DATABASE_URL required on Render');
let db, pool;
if(pg){const {Pool}=await import('pg');pool=new Pool({connectionString:pg});await pool.query('CREATE TABLE IF NOT EXISTS worlds (id TEXT PRIMARY KEY, owner TEXT NOT NULL, data TEXT NOT NULL, public INTEGER NOT NULL)');}
else {db=new DatabaseSync(process.env.DB_PATH||'worlds.sqlite');db.exec('CREATE TABLE IF NOT EXISTS worlds (id TEXT PRIMARY KEY, owner TEXT NOT NULL, data TEXT NOT NULL, public INTEGER NOT NULL)');}
async function query(sql,args=[],read=false){if(pool){let i=0;const r=await pool.query(sql.replace(/\?/g,()=>'$'+(++i)),args);return r.rows;}return read?db.prepare(sql).all(...args):db.prepare(sql).run(...args);}
await query('CREATE TABLE IF NOT EXISTS weekly_scores (week TEXT NOT NULL, owner TEXT NOT NULL, world_id TEXT NOT NULL, score INTEGER NOT NULL, snapshot TEXT NOT NULL, PRIMARY KEY(week,owner))');
function weekStart(){const d=new Date();d.setUTCHours(0,0,0,0);d.setUTCDate(d.getUTCDate()-(d.getUTCDay()+6)%7);return d.toISOString().slice(0,10);}
const challenges=new Map(),sessions=new Map();
const token=()=>randomBytes(32).toString('hex');
const alphabet='123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
function decode(s){if(typeof s!=='string'||s.length>44)throw Error('Invalid wallet');let n=0n;for(const c of s){const i=alphabet.indexOf(c);if(i<0)throw Error('Invalid wallet');n=n*58n+BigInt(i);}let h=n.toString(16);if(h.length%2)h='0'+h;return Buffer.concat([Buffer.alloc(s.match(/^1*/)[0].length),n?Buffer.from(h,'hex'):Buffer.alloc(0)]);}
async function body(req){let chunks=[],size=0;for await(const c of req){size+=c.length;if(size>16384)throw Error('Body too large');chunks.push(c);}return JSON.parse(Buffer.concat(chunks).toString());}
const server=http.createServer(async(req,res)=>{
const send=(status,data)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(data));};
try{
const path=new URL(req.url,origin).pathname;
const sid=req.headers.cookie?.match(/(?:^|; )session=([a-f0-9]+)/)?.[1];const session=sessions.get(sid);const owner=session?.expires>Date.now()?session.wallet:null;
if(req.method==='POST'&&req.headers.origin!==origin)return send(403,{error:'Origin rejected'});
if(path==='/healthz')return send(200,{ok:true});
if(path==='/api/challenge'&&req.method==='POST'){const {wallet}=await body(req);if(decode(wallet).length!==32)return send(400,{error:'Invalid wallet'});for(const [k,v] of challenges)if(v.expires<Date.now())challenges.delete(k);if(challenges.size>=10000)return send(429,{error:'Try later'});const nonce=token();const message=origin+'\nTITAN ORIGINS sign in\nWallet: '+wallet+'\nNonce: '+nonce;challenges.set(nonce,{wallet,message,expires:Date.now()+300000});return send(200,{nonce,message});}
if(path==='/api/login'&&req.method==='POST'){const {nonce,signature}=await body(req);const c=challenges.get(nonce);challenges.delete(nonce);if(!c||c.expires<Date.now())return send(401,{error:'Expired challenge'});const key=createPublicKey({key:Buffer.concat([Buffer.from('302a300506032b6570032100','hex'),decode(c.wallet)]),format:'der',type:'spki'});if(!verify(null,Buffer.from(c.message),key,Buffer.from(signature,'base64')))return send(401,{error:'Invalid signature'});const id=token();sessions.set(id,{wallet:c.wallet,expires:Date.now()+86400000});res.setHeader('Set-Cookie','session='+id+'; HttpOnly; SameSite=Strict; Path=/; Max-Age=86400'+(origin.startsWith('https:')?'; Secure':''));return send(200,{wallet:c.wallet});}
if(path==='/api/logout'&&req.method==='POST'){sessions.delete(sid);res.setHeader('Set-Cookie','session=; Max-Age=0; Path=/; HttpOnly; SameSite=Strict');return send(200,{ok:true});}
if(path==='/api/gallery'&&req.method==='GET')return send(200,(await query('SELECT id,owner,data FROM worlds WHERE public=1 LIMIT 50',[],true)).map(r=>({...r,data:JSON.parse(r.data)})));
if(path==='/api/weekly'&&req.method==='GET'){const week=weekStart();const rows=await query('SELECT owner,world_id,score,snapshot FROM weekly_scores WHERE week=? ORDER BY score DESC,owner ASC LIMIT 50',[week],true);return send(200,{week,rows:rows.map(r=>({...r,snapshot:JSON.parse(r.snapshot)}))});}
if(path==='/api/weekly'&&req.method==='POST'){if(!owner)return send(401,{error:'Connect Phantom'});const {id}=await body(req);const [row]=await query('SELECT data FROM worlds WHERE id=? AND owner=? AND public=1',[id,owner],true);if(!row)return send(404,{error:'Publish your world first'});const snapshot=JSON.parse(row.data);const score=generate(snapshot.seed,snapshot.revision).habitability;if(score<65)return send(400,{error:'Minimum habitability is 65'});const week=weekStart();await query('INSERT INTO weekly_scores (week,owner,world_id,score,snapshot) VALUES (?,?,?,?,?) ON CONFLICT(week,owner) DO UPDATE SET world_id=excluded.world_id,score=excluded.score,snapshot=excluded.snapshot WHERE excluded.score>weekly_scores.score',[week,owner,id,score,JSON.stringify(snapshot)]);return send(200,{week,score});}
if(path==='/api/worlds'){if(!owner)return send(401,{error:'Connect Phantom'});if(req.method==='GET')return send(200,(await query('SELECT id,data,public FROM worlds WHERE owner=? LIMIT 100',[owner],true)).map(r=>({...r,data:JSON.parse(r.data)})));if(req.method==='POST'){const {seed,revision=0,name='',publish=false}=await body(req);if(typeof seed!=='string'||seed.length>80||!seed.length||!Number.isInteger(revision)||revision<0||revision>10000||typeof name!=='string'||name.length>80)return send(400,{error:'Invalid world'});const id=createHash('sha256').update(seed).digest('hex');const data={...generate(seed,revision),name};await query('INSERT INTO worlds (id,owner,data,public) VALUES (?,?,?,?) ON CONFLICT(id) DO UPDATE SET data=excluded.data,public=excluded.public WHERE worlds.owner=excluded.owner',[id,owner,JSON.stringify(data),publish===true?1:0]);const [row]=await query('SELECT owner FROM worlds WHERE id=?',[id],true);if(row.owner!==owner)return send(409,{error:'Already claimed'});return send(200,{id,data});}}
if(req.method==='GET'){const files={'/':['landing.html','text/html'],'/app':['index.html','text/html'],'/landing.css':['landing.css','text/css'],'/model.mjs':['model.mjs','text/javascript'],'/app.mjs':['app.mjs','text/javascript'],'/style.css':['style.css','text/css']};if(files[path]){const [file,type]=files[path];const data=await readFile(new URL('./public/'+file,import.meta.url));res.writeHead(200,{'Content-Type':type,'X-Content-Type-Options':'nosniff','Cache-Control':'no-store, max-age=0, must-revalidate','X-Titan-Revision':process.env.RENDER_GIT_COMMIT||'local'});return res.end(data);}}
return send(404,{error:'Not found'});
}catch(e){return send(400,{error:'Request could not be processed'});}
});
server.listen(Number(process.env.PORT||3000),'0.0.0.0');
