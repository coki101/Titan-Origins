import test from 'node:test';
import assert from 'node:assert/strict';
import { validateLaunchSettings } from '../scripts/configure-token.mjs';

const ca = '11111111111111111111111111111111';
test('valid public address and matching official Pump.fun link', () => {
  assert.doesNotThrow(() => validateLaunchSettings({
    network: 'mainnet-beta', ca, ticker: 'TITAN', buyUrl: 'https://pump.fun/coin/' + ca, xUrl: ''
  }));
});
test('rejects mismatched or untrusted buy links', () => {
  for (const buyUrl of [
    'https://pump.fun/coin/OTHER', 'https://pump.fun.evil.test/coin/' + ca,
    'http://pump.fun/coin/' + ca
  ]) assert.throws(() => validateLaunchSettings({ network: 'mainnet-beta', ca, ticker: '', buyUrl, xUrl: '' }));
});
test('rejects malformed CA and malformed ticker', () => {
  assert.throws(() => validateLaunchSettings({ network: 'mainnet-beta', ca:'bad', ticker:'', buyUrl:'', xUrl:'' }));
  assert.throws(() => validateLaunchSettings({ network: 'mainnet-beta', ca, ticker:'<script>', buyUrl:'', xUrl:'' }));
});
test('accepts unannounced launch without activating any buy link', () => {
  assert.doesNotThrow(() => validateLaunchSettings({ network: 'mainnet-beta', ca:'', ticker:'', buyUrl:'', xUrl:'' }));
});
