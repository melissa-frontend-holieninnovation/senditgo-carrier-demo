import test from 'node:test';
import assert from 'node:assert/strict';
import {routePlanning as tour} from '../src/tours/route-planning.js';
import {validateTours} from '../tools/lib/tour-rules.mjs';

test('The delivery area comes first, then a new shift, a day change and a safe exit', () => {
  assert.deepEqual(validateTours([tour]), []);
  assert.deepEqual(tour.locales, ['en', 'zh-TW']);
  assert.deepEqual(tour.steps.filter(s => s.advanceOn === 'click').map(s => s.prompts[0].target), [
    'rp-region-reg-west', 'rp-shift-new', 'css:[data-testid="rp-shift-editor"][data-shift="new"] [data-testid="rp-day-5"]', 'rp-shift-cancel'
  ]);
  const targets = tour.steps.map(s => s.prompts[0].target);
  assert.ok(targets.indexOf('rp-area-box') > 0 && targets.indexOf('rp-area-box') < targets.indexOf('rp-shift-new'));
  assert.equal(tour.steps.find(s => s.prompts[0].target === 'rp-shift-rules').unavailable.nextStep, tour.steps.at(-1).id);
  for (const s of tour.steps) {
    assert.equal(s.prompts.length,1);
    assert.match(s.prompts[0].textZh, /[\u4E00-\u9FFF]/);
  }
});

test('A compact laptop opens the Regions drawer before selecting the area', async () => {
  const prior = globalThis.window;
  try {
    globalThis.window = {matchMedia: q => ({matches: q === '(max-width: 1279px)'})};
    const {routePlanning: compact} = await import('../src/tours/route-planning.js?narrow');
    assert.deepEqual(validateTours([compact]), []);
    assert.equal(compact.steps[0].prompts[0].target, 'rp-regions-toggle');
    assert.equal(compact.steps[0].skipWhen, 'rp-region-reg-west');
    assert.deepEqual(compact.steps.slice(1), tour.steps);
  } finally {
    if (prior === undefined) delete globalThis.window;
    else globalThis.window = prior;
  }
});
