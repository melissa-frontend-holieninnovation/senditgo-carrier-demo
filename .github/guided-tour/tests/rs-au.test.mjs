import { test } from 'node:test';
import assert from 'node:assert/strict';
import { patchRS } from '../tools/lib/rs-au.mjs';
import { runSheets } from '../src/tours/run-sheets.js';
import { orderStatus } from '../src/tours/order-status.js';

test('Run Sheets explains the handoff; only Order Status owns the proof panel', () => {
  const guide=JSON.stringify(runSheets);
  assert.doesNotMatch(guide,/rs-proof/);
  assert.ok(guide.includes('rs-open-order-S0170044'));
  assert.ok(guide.includes('Open in Order Status'));
  assert.ok(guide.includes('簽收證明'));
  assert.ok(orderStatus.steps.some(s=>s.route.endsWith('/order-status/S0170005') && s.prompts.some(p=>p.target==='os-pod')));
  assert.equal(runSheets.steps.at(-1).prompts[0].target,'os-exceptions');
});

test('Run Sheets adapter refuses an incomplete or unfamiliar bundle', () => {
  assert.throws(()=>patchRS('/* no verified run sheet code */'), /Run Sheets/);
});
