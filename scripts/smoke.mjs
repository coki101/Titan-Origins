import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { generateKeyPairSync, sign } from 'node:crypto';
import assert from 'node:assert/strict';
const base = 'http://127.0.0.1:39751';
const child = spawn(process.execPath, ['server.mjs'], {
  stdio: 'inherit',
  env: { ...process.env, DATABASE_URL: '', RENDER: '', DB_PATH: ':memory:', PORT: '39751', APP_ORIGIN: base },
});
let browser;
try {
  browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] });
  const p = await browser.newPage({ viewport: { width: 1200, height: 800 } });
  const errors = [];
  p.on('pageerror', (err) => errors.push(err.message));
  p.on('console', (m) => {
    if (/Shader Error|GL_INVALID|WebGL: CONTEXT_LOST/.test(m.text())) errors.push(m.text());
  });
  const click = (s) => p.locator(s).first().click(),
    value = (s) => p.locator(s).first().innerText();
  const wait = (ms) => p.waitForTimeout(ms);
  const post = (path, data, origin = base) =>
    fetch(base + '/api/' + path, {
      method: 'POST',
      headers: { Origin: origin, 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
  assert.equal((await post('worlds', {})).status, 401);
  assert.equal((await post('challenge', {}, 'http://invalid.local')).status, 403);
  assert.equal((await post('login', { nonce: 'invalid', signature: '' })).status, 401);
  assert.equal((await fetch(base + '/server.mjs')).status, 404);
  // Inspect the Three.js meshes only in the isolated browser test.
  await p.route('**/app.mjs', async (route) => {
    const response = await route.fetch();
    await route.fulfill({
      response,
      body:
        (await response.text()) +
        '\nwindow.readEngineForTest=()=>sim.active().map(b=>[b.name,b.mesh.rotation.y,...b.mesh.position.toArray()])',
    });
  });

  await p.goto(base);
  await p.waitForSelector('.boot', { state: 'detached' });
  await click('nav a[href="/roadmap"]');
  await p.waitForSelector('.card');
  assert.equal(await p.locator('.card li.done').count(), 13);
  for (const language of ['en', 'es']) {
    if (language === 'es') await click('#lang');
    assert.equal(await p.locator('html').getAttribute('lang'), language);
    for (const button of await p.locator('.card button').all()) {
      await button.press('Enter');
      await p.waitForSelector('dialog[open]');
      assert.equal(
        await p.locator('dialog li').count(),
        await button.evaluate((b) => b.closest('.card').querySelectorAll('li').length),
      );
      await p.keyboard.press('Escape');
    }
  }
  await click('#home');
  await p.waitForSelector('.boot', { state: 'detached' });
  await click('#learn');
  await p.keyboard.press('Escape');
  for (const b of await p.locator('#modes button').all()) await b.click();
  await click('#watch');
  await wait(600);
  await click('#replay');
  await p.keyboard.press('Escape');
  await click('header a[href="/app"]');
  await p.waitForSelector('.boot', { state: 'detached' });
  for (const cmd of [
    'mine',
    'find',
    'lab',
    'missions',
    'systems',
    'planets',
    'moons',
    'exo',
    'anomalies',
    'bookmarks',
    'network',
    'index',
  ]) {
    await click('[data-cmd="' + cmd + '"]');
    await p.waitForSelector('#detail[open]');
    await p.keyboard.press('Escape');
  }
  await click('[data-cmd="simulation"]');
  const prev = await value('#result');
  await p.locator('#albedo').press('ArrowRight');
  assert.notEqual(await value('#result'), prev);
  await p.keyboard.press('Escape');
  await click('#bookmark');
  await click('[data-cmd="bookmarks"]');
  assert.match(await value('#rows'), /Titan/);
  await click('#rows button');
  await click('#forward');
  await click('#back');
  for (const [i, title] of [
    'Titan',
    'Titan',
    'TRAPPIST-1e',
    'Kepler-186b',
    'Proxima Centauri d',
    'LHS 1140 c',
    'GJ 1214 b',
    'K2-18 c',
  ].entries()) {
    await p.locator('#systems button').nth(i).click();
    await wait(1550);
    const readFrame = () => p.evaluate(() => window.readEngineForTest());
    const start = await readFrame();
    await wait(480);
    const end = await readFrame();
    assert.equal(start.length, [14, 9, 8, 6, 3, 3, 2, 3][i]);
    for (let n = 0; n < start.length; n++) {
      assert.notEqual(start[n][1], end[n][1], start[n][0] + ' rotation');
      if (n > 0) assert.notDeepEqual(start[n].slice(2), end[n].slice(2), start[n][0] + ' orbit');
    }
    console.log('Animated', start.map((b) => b[0]).join(', '));

    assert.equal(await value('.vista h2'), title);
    for (const tab of await p.locator('.sections button').all()) await tab.click();
    await click('#launch');
    assert.equal(await value('#target h1'), title);
    await click('#return');
  }
  await click('#systems button');
  await click('[data-cmd="clean"]');
  await click('#showPanels');
  await click('#halt');
  await wait(300);
  const frozen = await p.evaluate(() => window.readEngineForTest());
  const time = await value('#elapsed');
  await wait(350);
  assert.equal(time, await value('#elapsed'));
  assert.deepEqual(frozen, await p.evaluate(() => window.readEngineForTest()));
  await click('#halt');
  await click('[data-cmd="build"]');
  console.log('Universe navigation, catalog, science tabs, bookmark and energy model passed');
  await click('#after');
  await click('#prior');
  for (const tab of await p.locator('.tabs button').all()) await tab.click();
  await p.selectOption('#stellar', '.6');
  await p.selectOption('#spacing', '1.35');
  await p.selectOption('#lunar', '1');
  await click('#generate');
  assert.equal(await p.locator('#list button').count(), 8);
  await click('#terrain');
  await p.keyboard.press('Escape');
  await click('#pause');
  await wait(350);
  const clock = await value('#clock');
  await wait(450);
  assert.equal(await value('#clock'), clock);
  await p.selectOption('#speed', '1');
  await click('#pause');
  await p.waitForFunction((clock) => document.querySelector('#clock').textContent !== clock, clock);
  await click('#pause');
  for (const [cmd, label] of [
    ['galaxy', 'Galaxy'],
    ['system', 'System'],
  ]) {
    await click('#' + cmd);
    await p.waitForFunction((label) => document.querySelector('#mode').textContent === label, label);
  }
  await click('#center');
  await wait(1750);
  await click('#paths');
  await click('#minus');
  await click('#plus');
  await click('#pilot');
  await p.keyboard.down('w');
  await wait(350);
  await p.keyboard.up('w');
  assert.equal(await value('#mode'), 'Free flight');
  await click('#pilot');
  await click('#full');
  await p.waitForFunction(() => !!document.fullscreenElement);
  await click('#full');
  await click('#archive');
  await click('#evolve');
  assert.match(await p.locator('#generation').textContent(), /Generation 1/);
  await click('#discover');
  await click('#archive');
  await p.fill('#seed', 'TO-1028');
  await click('#load');
  console.log('Simulation controls passed');
  const { publicKey, privateKey } = generateKeyPairSync('ed25519');
  const bytes = publicKey.export({ type: 'spki', format: 'der' }).subarray(-32);
  let n = BigInt('0x' + bytes.toString('hex')),
    key = '';
  while (n) {
    key = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz'[Number(n % 58n)] + key;
    n /= 58n;
  }
  for (const b of bytes) {
    if (b) break;
    key = '1' + key;
  }
  const challenge = await (await post('challenge', { wallet: key })).json();
  assert.equal((await post('login', { nonce: challenge.nonce, signature: 'AA==' })).status, 401);
  assert.equal(
    (
      await post('login', {
        nonce: challenge.nonce,
        signature: sign(null, Buffer.from(challenge.message), privateKey).toString('base64'),
      })
    ).status,
    401,
  );
  await p.exposeFunction('testSign', (a) => Array.from(sign(null, Buffer.from(a), privateKey)));
  await p.evaluate(
    (key) =>
      (window.phantom = {
        solana: {
          isPhantom: true,
          connect: async () => ({ publicKey: key }),
          signMessage: async (a) => ({ signature: await window.testSign([...a]) }),
        },
      }),
    key,
  );
  await click('#wallet');
  await p.waitForFunction(() => document.querySelector('#status').textContent.includes('Authenticated'));
  await p.locator('#list button').nth(4).click();
  await click('#archive');
  await p.fill('#name', 'Test moon');
  await p.check('#publish');
  await click('#save');
  await p.waitForFunction(() => document.querySelector('#status').textContent === 'World saved');
  await click('#collection');
  await p.waitForSelector('#worlds button');
  await click('#gallery');
  await wait(300);
  await click('#worlds button');
  assert.equal(await value('#target h1'), 'Lune');
  console.log('Ed25519 login, replay rejection, collection, public gallery passed');
  const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 60000 }), click('#export')]);
  const buf = readFileSync(await dl.path());
  assert.deepEqual([buf.readUInt32BE(16), buf.readUInt32BE(20)], [3840, 2160]);
  await p.setViewportSize({ width: 390, height: 844 });
  await click('#nav');
  await p.locator('#list button').nth(3).click();
  await click('#info');
  await click('#terrain');
  await p.keyboard.press('Escape');
  await click('#info');
  assert.deepEqual(errors, []);
  console.log('4K download and mobile HUD passed');
} finally {
  await browser?.close();
  child.kill();
}
