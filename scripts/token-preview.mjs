import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import assert from 'node:assert/strict';
const dir = process.env.HUD_DIR || 'data/hud',
  base = 'http://127.0.0.1:39758',
  tag = process.argv[2] || 'after';
mkdirSync(dir, { recursive: true });
const child = spawn(process.execPath, ['server.mjs'], {
  stdio: 'inherit',
  env: {
    ...process.env,
    PORT: '39758',
    APP_ORIGIN: base,
    DB_PATH: ':memory:',
    DATABASE_URL: '',
    TITAN_BETA: '',
    RENDER: '',
  },
});
let browser;
try {
  browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({
    reducedMotion: 'reduce',
    permissions: ['clipboard-read', 'clipboard-write'],
  });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  // Keep external navigations local. No request goes to a token page or social platform.
  await page
    .context()
    .route(/^https:\/\//, (route) =>
      route.fulfill({ contentType: 'text/html', body: 'External navigation intercepted' }),
    );
  const sizes = [
    [1920, 1080],
    [3840, 2160],
    [1765, 891],
    [390, 844],
    [320, 640],
    [360, 740],
    [430, 932],
    [740, 850],
    [741, 850],
    [768, 1024],
    [1024, 768],
    [1280, 720],
    [1366, 768],
    [1440, 900],
  ];
  async function load() {
    await page.goto(base);
    await page.waitForSelector('.boot', { state: 'detached' });
    await page.evaluate(() => document.fonts.ready);
    await page.locator('#buy img').evaluate((img) => img.decode());
  }
  async function layouts(capture) {
    for (const [width, height] of sizes) {
      await page.setViewportSize({ width, height });
      if (!page.url().startsWith(base)) await load();
      const bounds = await page.evaluate(() => {
        const box = (s) => document.querySelector(s).getBoundingClientRect();
        const panel = box('.token-dock'),
          ca = box('#ca'),
          metrics = box('.metrics');
        const overflow = ['#ticker', '#ca', '#copy', '#buy', '#social', '.ca-label'].filter((s) => {
          const r = box(s),
            el = document.querySelector(s);
          return !(
            r.left >= panel.left &&
            r.right <= panel.right &&
            r.top >= panel.top &&
            r.bottom <= panel.bottom &&
            el.scrollWidth <= el.clientWidth + 1 &&
            el.scrollHeight <= el.clientHeight + 1
          );
        });
        return {
          contained: !overflow.length,
          centered: Math.abs(panel.left + panel.right - innerWidth) < 1,
          noOverflow: document.documentElement.scrollWidth <= innerWidth,
          clear:
            panel.top >= box('.actions').bottom &&
            panel.bottom <= metrics.top &&
            ca.right <= box('#copy').left,
          viewport: innerWidth < 1024 || metrics.bottom <= innerHeight + 1,
          targets: ['#buy', '#copy', '#social'].every((s) => box(s).height >= 44 && box(s).width >= 44),
          horizontal: innerWidth <= 740 || Math.abs(box('#copy').top - box('#social').top) < 1,
        };
      });
      for (const [key, ok] of Object.entries(bounds))
        assert.ok(ok, width + ' ' + key + ' ' + JSON.stringify(bounds));
      if (capture && [1765, 390].includes(width)) {
        await page.waitForTimeout(300);
        await page.screenshot({ path: dir + '/' + tag + '-' + width + '.png' });
      }
    }
    console.log(
      sizes.length + ' layouts passed, ' + (capture ? 'published settings' : '44-character test fixture'),
    );
  }
  async function external(selector, url) {
    const a = page.locator(selector);
    assert.equal(await a.getAttribute('href'), url);
    assert.equal(await a.getAttribute('target'), '_blank');
    assert.equal(await a.getAttribute('rel'), 'noopener noreferrer');
    await a.focus();
    assert.ok(await a.evaluate((el) => el.matches(':focus-visible')));
    const [popup] = await Promise.all([page.waitForEvent('popup'), a.press('Enter')]);
    await popup.waitForLoadState();
    assert.equal(popup.url(), url);
    assert.ok(await popup.evaluate(() => window.opener === null));
    await popup.close();
  }
  await layouts(true);
  assert.equal(await page.locator('#ticker').innerText(), '$TITAN');
  assert.equal(await page.locator('#buy').innerText(), 'BUY $TITAN');
  await page.setViewportSize({ width: 1366, height: 768 });
  const copy = page.locator('#copy'),
    buy = page.locator('#buy');
  assert.equal(await page.innerText('#ca'), 'Contract not announced');
  assert.ok(await copy.isDisabled());
  assert.equal(await buy.getAttribute('href'), null);
  assert.equal(await buy.getAttribute('aria-disabled'), 'true');
  await external('#social', 'https://x.com/titan_origins');
  // Encode 32 test bytes as Base58 for the longest address case. Never use as launch configuration.
  const alphabet = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
  let ca = '';
  for (let n = (1n << 256n) - 1n; n > 0n; n /= 58n) ca = alphabet[Number(n % 58n)] + ca;
  assert.equal(ca.length, 44);
  const pump = 'https://pump.fun/coin/' + ca;
  let verified = true,
    config = { network: 'mainnet-beta', ticker: 'TITAN', ca, buyUrl: pump, xUrl: '' };
  await page.route('**/token.mjs', (route) =>
    route.fulfill({ contentType: 'text/javascript', body: 'export const token=' + JSON.stringify(config) }),
  );
  await page.route('**/api/mint', (route) => route.fulfill({ json: { verified } }));
  await load();
  await page.waitForSelector('#buy[href]');
  assert.equal(await page.innerText('#ca'), ca);
  assert.equal(await page.getAttribute('#social', 'href'), null);
  await copy.focus();
  await copy.press('Space');
  await page.waitForFunction(() => document.querySelector('.ca-label').textContent === 'COPIED');
  assert.equal(await page.evaluate(() => navigator.clipboard.readText()), ca);
  await external('#buy', pump);
  await page.waitForFunction(() => document.querySelector('.ca-label').textContent === 'CONTRACT ADDRESS');
  await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', { value: undefined }));
  await copy.click();
  assert.equal(await page.innerText('.ca-label'), 'COPY MANUALLY');
  assert.equal(await page.evaluate(() => getSelection().toString()), ca);
  await layouts(false);
  await page.setViewportSize({ width: 390, height: 844 });
  verified = false;
  await load();
  await page.waitForSelector('#buy[title="Mint not verified on Solana Mainnet"]');
  assert.equal(await buy.getAttribute('href'), null);
  verified = true;
  config.buyUrl = pump + '1';
  config.xUrl = 'https://x.com/titan_origins/status/1';
  await load();
  for (const id of ['#buy', '#social']) assert.equal(await page.getAttribute(id, 'href'), null);
  assert.deepEqual(errors, []);
  console.log(
    'PASS • keyboard, clipboard, manual fallback, disabled states, X, matching and mismatched Pump.fun, rejected mint, isolated popups',
  );
} finally {
  await browser?.close();
  child.kill();
}
