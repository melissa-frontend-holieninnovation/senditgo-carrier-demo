import test from 'node:test';
import assert from 'node:assert/strict';
import { practice } from '../tools/practice.mjs';

const path = '/senditgo-carrier-demo/';
const start = new Error('practice started');
const browser = { newContext() { throw start; } };

test('practice accepts both published Carrier sites and the local preview', async () => {
  for (const origin of [
    'https://melissa-frontend-holieninnovation.github.io',
    'https://melissacc213.github.io',
    'http://127.0.0.1:4198',
  ]) {
    await assert.rejects(practice(browser, new URL(path, origin), {}, false), error => error === start);
  }
});

test('practice refuses Fleet, lookalikes and other projects before opening a browser', async () => {
  for (const url of [
    'https://tms.holieninnovation.com.tw' + path,
    'https://tms-dev.holieninnovation.com.tw' + path,
    'https://melissacc213.github.io/senditgo-fleet-demo/',
    'https://melissacc213.github.io' + path + 'other/',
    'https://unrelated.github.io' + path,
    'http://melissacc213.github.io' + path,
    'https://melissacc213.github.io.example.org' + path,
  ]) {
    await assert.rejects(practice(browser, new URL(url), {}, false), /Sample data only/);
  }
});
