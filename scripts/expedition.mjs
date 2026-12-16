import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import { DatabaseSync } from 'node:sqlite';
import { setup } from '../beta.mjs';
import { hash } from '../research.mjs';
import { randomUUID } from 'node:crypto';
import { mkdirSync, unlinkSync } from 'node:fs';
import assert from 'node:assert/strict';
const dir = process.env.EVIDENCE || 'data/evidence';
mkdirSync(dir, { recursive: true });
const file = dir + '/' + randomUUID() + '.sqlite',
  db = new DatabaseSync(file);
setup(db);
db.exec("UPDATE settings SET mode='open'");
const base = 'http://127.0.0.1:39753';
const child = spawn(process.execPath, ['server.mjs'], {
  stdio: 'inherit',
  env: {
    ...process.env,
    TITAN_BETA: '1',
    APP_ORIGIN: base,
    PORT: '39753',
    DATABASE_URL: '',
    RENDER: '',
    DB_PATH: file,
  },
});
let browser;
const errors = [];
try {
  browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] });
  const login = async (owner, mobile = false, record = false) => {
    const code = randomUUID();
    db.prepare('INSERT INTO invites VALUES (?,?,NULL,?)').run(hash(code), owner, Date.now() + 3600000);
    const ctx = await browser.newContext({
      viewport: mobile ? { width: 390, height: 844 } : { width: 1366, height: 850 },
      hasTouch: mobile,
      recordVideo: record ? { dir, size: { width: 840, height: 524 } } : undefined,
    });
    const join = () =>
      ctx.request.post(base + '/join', {
        headers: { Origin: base },
        form: { code, agree: 'yes' },
        maxRedirects: 0,
      });
    assert.equal((await join()).status(), 303);
    assert.equal((await join()).status(), 403);
    const p = await ctx.newPage();
    p.setDefaultTimeout(45000);
    p.on('pageerror', (e) => {
      errors.push(e.message);
      console.log(e.message);
    });
    p.on('console', (m) => {
      if (/Shader Error|GL_INVALID|CONTEXT_LOST/.test(m.text())) errors.push(m.text());
    });
    await p.goto(base + '/app');
    await p.waitForSelector('.vista h2:not(:empty)');
    console.log(owner, 'loaded', await p.evaluate(() => performance.now()));
    return p;
  };
  const btn = (p, name) => p.getByRole('button', { name, exact: true }).first().click();
  const hub = (p) => p.locator('[data-cmd=missions]').first().click();
  const close = (p) => p.keyboard.press('Escape');
  const shot = async (p, name) => {
    await p.waitForTimeout(500);
    await p.screenshot({ path: dir + '/' + name + '.png' });
  };
  const study = (p, op, data = {}) =>
    p.request.post(base + '/api/study/' + op, { headers: { Origin: base }, data });
  const p = await login('test');
  await p.locator('[data-cmd=simulation]').first().click();
  await p.locator('#flux').fill('1361');
  await p.locator('#albedoB').fill('60');
  await shot(p, 'climate');
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#csvExport')]);
  await dl.saveAs(dir + '/climate.csv');
  await close(p);
  await p.click('[data-cmd=systems]');
  await p.fill('#lookup', 'K2-18 b');
  await p.locator('#rows button:visible').first().click();
  await p.waitForFunction(() => document.querySelector('.vista h2').textContent === 'K2-18 b');
  await p.locator('[data-cmd=build]').first().click();
  await p.click('#generate');
  await p.click('#orbits');
  await p.fill('#au', '2');
  await shot(p, 'orbit');
  await btn(p, 'Save new version');
  await p.waitForSelector('text=Preview V1');
  await p.fill('#au', '2.3');
  await btn(p, 'Save new version');
  await p.waitForSelector('text=Preview V2');
  await p.reload();
  await hub(p);
  await btn(p, 'My simulated systems');
  await p.click('#projects button');
  await btn(p, 'Restore V0');
  await p.waitForSelector('text=Preview V3');
  assert.equal(await p.locator('#versions button').count(), 7);
  await close(p);
  await p.context().close();
  console.log('Version history OK');
  const m = await login('mobile', true);
  await m.locator('[data-cmd=simulation]').first().tap();
  await m.locator('#albedoB').press('ArrowRight');
  await shot(m, 'mobile');
  await close(m);
  await hub(m);
  await btn(m, 'Orbit editor · Version history');
  await m.fill('#au', '1.9');
  await shot(m, 'mobile-orbit');
  await btn(m, 'Cancel');
  await m.click('#return');
  await hub(m);
  await btn(m.locator('#tools'), 'Report issue');
  await m.fill('#seconds', '42');
  await m.check('#consent');
  await btn(m, 'Send report');
  await m.waitForSelector('#detail', { state: 'hidden' });
  assert.equal(db.prepare('SELECT count(*) n FROM reports').get().n, 1);
  await m.context().close();
  const a = await login('guide', false, true);
  await hub(a);
  await btn(a, 'Guided expedition · Private notes');
  await a.selectOption('#answer', { label: 'Nitrogen' });
  await a.fill('#observation', 'Test A');
  await btn(a, 'Check & continue');
  await btn(a, 'Go to TRAPPIST-1e');
  await hub(a);
  await btn(a, 'Guided expedition · Private notes');
  await a.selectOption('#answer', { label: '6 days' });
  await btn(a, 'Check & continue');
  await a.selectOption('#answer', { label: 'Titan · 94 K' });
  await btn(a, 'Check & continue');
  await a.waitForSelector('text=Expedition complete', { state: 'visible' });
  await close(a);
  await hub(a);
  await btn(a, 'Plan route & explore together');
  await btn(a, 'Share snapshot · 7 days');
  const link = await a.inputValue('#invite'),
    id = link.split('=').pop();
  await a.fill('#personal', 'Guide sample');
  await btn(a, 'Save private notes');
  const b = await login('guest', false, true);
  await b.goto(link);
  console.log('Opening invite');
  await b.waitForSelector('#personal');
  console.log('Joined');
  assert.equal(await b.inputValue('#personal'), '');
  assert.equal((await study(b, 'next', { id, step: 1 })).status(), 403);
  await b.fill('#personal', 'Guest sample');
  await btn(b, 'Save private notes');
  await b.waitForSelector('text=Saved privately');
  await btn(b, 'Follow group');
  await btn(a, 'Propose next');
  await b.waitForFunction(() => document.querySelector('.vista h2').textContent === 'TRAPPIST-1e');
  console.log('Followed');
  await b.context().setOffline(true);
  await b.waitForTimeout(3500);
  await b.context().setOffline(false);
  await b.reload();
  await b.waitForFunction(() => document.querySelector('#personal')?.value === 'Guest sample');
  assert.equal(await a.inputValue('#personal'), 'Guide sample');
  await shot(b, 'room');
  await btn(a, 'Transfer guide');
  await b.waitForSelector('text=Propose next');
  await btn(a, 'Revoke link');
  assert.equal((await study(b, 'room', { id })).status(), 410);
  const fresh = randomUUID();
  db.prepare('INSERT INTO invites VALUES (?,?,NULL,?)').run(hash(fresh), 'third', Date.now() + 60000);
  const redeem = () =>
    a.request.post(base + '/join', {
      headers: { Origin: base },
      form: { code: fresh, agree: 'yes' },
      maxRedirects: 0,
    });
  db.exec("UPDATE settings SET mode='closed'");
  assert.equal((await redeem()).status(), 403);
  assert.equal((await study(b, 'journal')).status(), 200);
  db.exec("UPDATE settings SET mode='open'; UPDATE invites SET expires=1 WHERE owner='third'");
  assert.equal((await redeem()).status(), 403);
  db.exec("UPDATE invites SET expires=0 WHERE owner='guest'");
  assert.equal((await study(b, 'journal')).status(), 401);
  assert.equal((await study(a, 'journal')).status(), 200);
  db.exec("UPDATE settings SET mode='off'");
  assert.equal((await study(a, 'journal')).status(), 503);
  for (const [page, name] of [
    [a, 'guide'],
    [b, 'guest'],
  ]) {
    const video = page.video();
    await page.context().close();
    await video.saveAs(dir + '/' + name + '.webm');
    await video.delete();
  }
  assert.deepEqual(errors, []);
  console.log('Mission, route, privacy, reconnect, transfer, revocation and beta shutdown OK');
} finally {
  await browser?.close();
  child.kill();
  db.close();
  await new Promise((r) => setTimeout(r, 350));
  unlinkSync(file);
}
