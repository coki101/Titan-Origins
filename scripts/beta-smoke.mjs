import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { beta } from '../beta.mjs';
const dir = mkdtempSync(join(tmpdir(), 'titan-')),
  base = 'http://127.0.0.1:39753',
  out = process.env.EVIDENCE || dir;
mkdirSync(out, { recursive: true });
const { admin } = beta(dir);
const child = spawn(process.execPath, ['server.mjs'], {
  stdio: 'inherit',
  env: { ...process.env, DATABASE_URL: '', RENDER: '', BETA_DIR: dir, APP_ORIGIN: base, PORT: '39753' },
});
let browser;
const errors = [];
try {
  browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] });
  const session = async (mobile = false) => {
    const viewport = mobile ? { width: 390, height: 844 } : { width: 1200, height: 800 };
    const c = await browser.newContext({
      recordVideo: process.env.RECORD ? { dir: out, size: viewport } : undefined,
      viewport,
      hasTouch: mobile,
      isMobile: mobile,
    });
    const pass = admin('invite');
    const joinBeta = (code) => c.request.post(base + '/join', { headers: { Origin: base }, data: { code } });
    assert.equal((await joinBeta(pass.code)).status(), 200);
    assert.equal((await joinBeta(pass.code)).status(), 403);
    const p = await c.newPage();
    p.setDefaultTimeout(75000);
    p.on('pageerror', (e) => {
      errors.push(e.message);
      console.error(e.message);
    });
    p.on('console', (m) => {
      if (/Shader Error|GL_INVALID|CONTEXT_LOST/.test(m.text())) errors.push(m.text());
    });
    const start = Date.now();
    await p.goto(base + '/app');
    await p.waitForSelector('.boot', { state: 'detached' });
    console.log('ready', viewport.width, Date.now() - start);
    const click = (s) => (mobile ? p.tap(s) : p.click(s));
    const shot = (name) =>
      p.screenshot({ path: join(out, name + (mobile ? '-mobile' : '-desktop') + '.png') });
    if (process.env.GROUP_ONLY) return { p, c, pass, click, shot, viewport };
    await shot('deck');
    await click('.simcard');
    await click('#ab');
    await p.locator('#flux').fill('1361');
    await p.locator('#reflect').fill('60');
    await p.locator('#csv').scrollIntoViewIfNeeded();
    await shot('lab');
    const [file] = await Promise.all([p.waitForEvent('download'), click('#csv')]);
    await file.saveAs(join(out, 'example.csv'));
    for (const line of readFileSync(await file.path(), 'utf8')
      .trim()
      .split('\n')
      .slice(1))
      assert.ok((await p.innerText('#bars')).includes(Number(line.split(',')[7]).toFixed(2)));
    await p.keyboard.press('Escape');
    await click('[data-cmd=edit]');
    await p.fill('#au', '12');
    await shot('orbit');
    await click('#cancelOrbit');
    await click('[data-cmd=edit]');
    await p.waitForSelector('#detail[open] #au');
    assert.equal(await p.inputValue('#au'), '9.54');
    for (const [i, value] of ['12', '13'].entries()) {
      await p.fill('#au', value);
      await click('#commitOrbit');
      await p.waitForSelector('#project:text("v' + (i + 1) + '")');
    }
    await p.reload();
    await p.waitForSelector('.boot', { state: 'detached' });
    await click('[data-cmd=edit]');
    await click('#history button:text("Restore v0")');
    await p.waitForSelector('#project:text("v3")');
    await p.waitForSelector('#detail[open] #au');
    assert.equal(await p.inputValue('#au'), '9.54');
    assert.equal(await p.locator('#history button').count(), 4);
    await p.keyboard.press('Escape');
    console.log('orbit and climate passed', viewport.width);
    return { p, c, pass, click, shot, viewport };
  };
  const a = await session(),
    b = await session(true);
  const routes = '[data-cmd=routes]';
  await a.click('#systems button:first-child');
  console.log('group start');
  await a.click(routes);
  await a.p.fill('#observation', 'Nitrogen A');
  await a.p.selectOption('#answer', { index: 1 });
  await a.click('button:text("Complete stop")');
  await a.p.waitForSelector('#objective:text("02")');
  await a.click('button:text("Resume at TRAPPIST-1e")');
  await a.click(routes);
  await a.p.selectOption('#detail[open] #answer', { index: 2 });
  await a.click('button:text("Complete stop")');
  await a.p.waitForSelector('#objective:text("Expedition complete")');
  await a.click('#shareRoute');
  const url = await a.p.locator('#links input').inputValue();
  await a.click('#links button:text("Join")');
  console.log('shared');
  await b.p.goto(url);
  await b.p.reload();
  await b.p.waitForSelector('#observation');
  assert.equal(await b.p.inputValue('#observation'), '');
  console.log('joined');
  await b.p.fill('#observation', 'Methane B');
  await b.click('#note');
  await b.p.waitForSelector('#status:text("Observation saved")');
  await a.p.waitForSelector('#presence:text("2 online")');
  await Promise.all([a.shot('group'), b.shot('group')]);
  console.log('pair verified');
  await b.click('#follow');
  await a.click('#shared button:text("Propose 2")');
  await b.p.waitForSelector('.vista h2:text("TRAPPIST-1e")');
  console.log('followed');
  await b.c.setOffline(true);
  await b.p.waitForTimeout(5000);
  await b.c.setOffline(false);
  await b.p.reload();
  await b.p.waitForSelector('#presence:text("TRAPPIST-1e")');
  assert.equal(await b.p.inputValue('#observation'), 'Methane B');
  assert.equal(await a.p.inputValue('#observation'), 'Nitrogen A');
  await a.click('#links button:text("Revoke")');
  await b.p.waitForSelector('#presence:text("revoked")');
  admin('revoke', b.pass.id);
  assert.equal((await b.c.request.get(base + '/api/mode')).status(), 403);
  await a.p.keyboard.press('Escape');
  await a.click('#report');
  await a.p.fill('#feedback input[name=seconds]', '90');
  await a.p.check('#feedback input[type=checkbox]');
  await a.click('#feedback button');
  await a.p.waitForSelector('#detail h2:text("Report received")');
  assert.equal(admin('reports').length, 1);
  await a.p.keyboard.press('Escape');
  await a.click('.create');
  await a.click('#generate');
  await a.click('#return');
  await a.click('[data-cmd=edit]');
  await a.p.waitForSelector('#project:text("BUILD~")');
  await a.p.selectOption('#bodySelect', '3');
  const au = Number(await a.p.inputValue('#au'));
  await a.p.fill('#au', String(2 * au));
  await a.click('#commitOrbit');
  await a.p.waitForSelector('#project:text("v1")');
  await a.p.reload();
  await a.p.waitForSelector('.boot', { state: 'detached' });
  await a.click('[data-cmd=edit]');
  await a.click('#projects button:text("BUILD~")');
  await a.p.waitForSelector('#detail[open] #project:text("BUILD~")');
  await a.p.selectOption('#bodySelect', '3');
  assert.ok(Math.abs(Number(await a.p.inputValue('#au')) - 2 * au) < 1e-8);
  console.log('Report and custom project recovery passed');
  assert.deepEqual(errors, []);
  console.log('Two sessions, notes, live stop, reconnect and revocation passed.');
} finally {
  for (const c of browser?.contexts() ?? []) await c.close();
  await browser?.close();
  child.kill();
}
