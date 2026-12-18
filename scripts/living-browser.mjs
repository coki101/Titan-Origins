import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import assert from 'node:assert/strict';
const base = 'http://127.0.0.1:39761';
const child = spawn(process.execPath, ['server.mjs'], {
  stdio: 'inherit',
  env: {
    ...process.env,
    DATABASE_URL: '',
    TITAN_BETA: '',
    RENDER: '',
    DB_PATH: ':memory:',
    PORT: '39761',
    TITAN_LOCAL: '1',
    APP_ORIGIN: base,
  },
});
let browser;
try {
  browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] });
  const p = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const errors = [];
  p.on('pageerror', (e) => {
    errors.push(e.message);
    console.log(e.message);
  });
  p.on('console', (m) => {
    if (/Shader Error|GL_INVALID|CONTEXT_LOST/.test(m.text())) errors.push(m.text());
  });
  await p.goto(base);
  await p.locator('a[href="/app"]').first().click();
  await p.click('#sortie');
  const click = (op) => p.click('[data-op="' + op + '"]');
  await click('auto');
  await click('descend');
  await click('exit');
  await click('mine');
  await p.waitForFunction(() => document.querySelector('#guide').textContent.includes('Samples 1'));
  console.log(await p.locator('main').innerText());
  console.log(
    'Frame sample',
    await p.evaluate(async () => {
      const gl = document.querySelector('#view').getContext('webgl2');
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const start = performance.now();
      let frames = 0;
      do {
        await new Promise(requestAnimationFrame);
        frames++;
      } while (performance.now() - start < 5000);
      return {
        frames,
        seconds: (performance.now() - start) / 1000,
        renderer: ext && gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),
      };
    }),
  );
  await p.screenshot({ path: 'data/field.png' });
  for (const [width, height] of [
    [390, 844],
    [844, 390],
    [1024, 768],
    [2560, 1440],
    [3440, 1440],
    [3840, 2160],
  ]) {
    await p.setViewportSize({ width, height });
    await p.waitForTimeout(400);
    assert.equal(
      await p.evaluate(() =>
        Array.from(document.querySelectorAll('header,footer,section,#radar')).every((el) => {
          const r = el.getBoundingClientRect();
          return r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight;
        }),
      ),
      true,
    );
    if (width === 390) await p.screenshot({ path: 'data/mobile.png' });
  }
  await p.setViewportSize({ width: 1280, height: 800 });
  const peer = await browser.newPage();
  await peer.goto(p.url());
  await peer.waitForFunction(() => document.querySelector('#link').textContent.includes('2 online'));
  await p.keyboard.down('w');
  await p.waitForTimeout(320);
  await p.keyboard.up('w');
  await click('drive');
  await p.waitForFunction(() => document.querySelector('#phase').textContent === 'rover');
  await p.keyboard.down('w');
  await p.waitForTimeout(180);
  await p.keyboard.up('w');
  await click('exit');
  await p.click('#menu');
  await click('rescue');
  await p.click('#close');
  await click('exit');
  await click('assist');
  await p.waitForFunction(() => document.querySelector('#guide').textContent.includes('Ore 6'));
  await p.click('#menu');
  await click('build');
  await peer.waitForFunction(() => document.querySelector('#colony').textContent.includes('Solar array L1'));
  await click('study');
  await p.waitForFunction(
    () =>
      document.querySelector('#colony').textContent.includes('power') &&
      document.querySelector('#colony').textContent.includes('100% ON'),
  );
  await p.fill('#chat input', 'Ready');
  await p.click('#chat button');
  await peer.waitForFunction(() => document.querySelector('#log').textContent.includes('Ready'));
  await p.click('#close');
  await p.click('#save');
  await p.waitForFunction(() => document.querySelector('#feedback').textContent === 'Progress saved');
  await p.reload();
  await p.waitForFunction(() => document.querySelector('#guide').textContent.includes('Ore 3'));
  await click('board');
  await click('launch');
  await p.waitForFunction(() => document.querySelector('#phase').textContent === 'orbit');
  await peer.close();
  assert.deepEqual(errors, []);
  console.log('Chrome expedition and viewport bounds OK');
} finally {
  await browser?.close();
  child.kill();
}
