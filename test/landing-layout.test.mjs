import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../public/landing.html', import.meta.url), 'utf8');
const css = readFileSync(new URL('../public/landing.css', import.meta.url), 'utf8');

test('official CA remains below community, never between hero and metrics', () => {
  const pos = (s) => html.indexOf(s);
  assert.ok(pos('class="hero"') >= 0);
  assert.ok(pos('class="metrics"') > pos('class="hero"'));
  assert.ok(pos('id="community"') > pos('class="metrics"'));
  assert.ok(pos('id="token"') > pos('id="community"'));
  assert.ok(pos('id="token"') < pos('</main>'));
  assert.equal((html.match(/id="token"/g) ?? []).length, 1);
  assert.match(html, /href="\/roadmap">Roadmap<\/a>/);
});

test('CA and external launch actions retain their IDs and responsive flow', () => {
  for (const id of ['ca', 'copy', 'buy', 'social']) assert.match(html, new RegExp('id="' + id + '"'));
  assert.match(css, /main\s*>\s*#token\.launch-strip\s*\{/);
  assert.match(css, /position:\s*relative/);
  assert.match(css, /clear:\s*both/);
  assert.match(css, /overflow-wrap:\s*anywhere/);
  assert.match(css, /@media\s*\(max-width:\s*740px\)/);
  assert.doesNotMatch(css, /\.hero\s+#token\.launch-strip\s*\{/);
});
