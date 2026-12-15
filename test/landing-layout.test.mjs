import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../public/landing.html', import.meta.url), 'utf8');
const css = readFileSync(new URL('../public/landing.css', import.meta.url), 'utf8');

test('CA is inside the hero and never becomes a section between hero and metrics', () => {
  const pos = (s) => html.indexOf(s);
  assert.ok(pos('class="hero"') >= 0);
  assert.ok(pos('id="token"') > pos('class="hero"'));
  assert.ok(pos('id="token"') < pos('class="metrics"'));
  assert.ok(pos('class="metrics"') < pos('id="discovery"'));
  assert.equal((html.match(/id="token"/g) ?? []).length, 1);
  assert.match(html, /href="\/roadmap">Roadmap<\/a>/);
});

test('responsive CA remains complete and does not displace main sections', () => {
  for (const id of ['ca', 'copy', 'buy', 'social']) assert.match(html, new RegExp('id="' + id + '"'));
  assert.match(css, /\.token-dock\s*>\s*#token\.launch-strip\s*\{/);
  assert.match(css, /position:\s*absolute/);
  assert.match(css, /overflow-wrap:\s*anywhere/);
  assert.match(css, /word-break:\s*break-all/);
  assert.match(css, /@media\s*\(max-width:\s*740px\)/);
  assert.match(css, /top:24%;left:83%;width:64%/);
  assert.match(html, /<\/section>\s*<div class="token-external"/);
  assert.doesNotMatch(html, /OFFICIAL CONTRACT · FULL SOLANA ADDRESS/);
  assert.match(css, /left:4%;right:4%;bottom:10px;grid-template-columns:minmax\(0,1fr\)/);
  assert.match(html, /class="token-dock"/);
  assert.doesNotMatch(css, /main\s*>\s*#token\.launch-strip\s*\{/);
});
