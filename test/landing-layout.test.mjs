import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../public/landing.html', import.meta.url), 'utf8');
const css = readFileSync(new URL('../public/landing.css', import.meta.url), 'utf8');
const common = readFileSync(new URL('../public/common.mjs', import.meta.url), 'utf8');

test('token controls remain inside the original hero without adding another section', () => {
  const pos = (s) => html.indexOf(s);
  assert.ok(pos('class="hero"') >= 0);
  assert.ok(pos('class="token-dock"') > pos('class="hero"'));
  assert.ok(pos('id="token"') < pos('class="metrics"'));
  assert.ok(pos('class="metrics"') < pos('id="discovery"'));
  assert.equal((html.match(/id="token"/g) ?? []).length, 1);
  assert.doesNotMatch(html, /<section id="token"/);
  assert.match(html, /href="\/roadmap">Roadmap<\/a>/);
});

test('premium token dock retains copy button and distinct Pump.fun and X links', () => {
  for (const id of ['ca', 'copy', 'buy', 'social']) assert.match(html, new RegExp('id="' + id + '"'));
  assert.match(html, /class="token-dock"[\s\S]*class="launch-strip"[\s\S]*class="token-external"/);
  assert.match(css, /\.hero\s*>\s*\.token-dock\s*\{/);
  assert.match(html, /class="ca-label" role="status">CONTRACT ADDRESS/);
  assert.match(html, /id="copy" disabled/);
  assert.match(common, /feedback\('COPIED'\)/);
  assert.match(html, /class="pump-label">BUY \$TITAN/);
  assert.match(css, /overflow-wrap:\s*anywhere/);
  assert.match(css, /word-break:\s*break-all/);
  assert.match(css, /@media\s*\(max-width:\s*740px\)/);
  assert.match(css, /\.hero\s*\.orbit\s*\{\s*top:\s*24%/);
  assert.match(css, /\.token-external\s*\{[^}]*justify-content:\s*space-between/);
  assert.doesNotMatch(html, /OFFICIAL CONTRACT · FULL SOLANA ADDRESS/);
});
