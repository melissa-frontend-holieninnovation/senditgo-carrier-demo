import test from 'node:test';
import assert from 'node:assert/strict';
import {routePlanning as tour} from '../src/tours/route-planning.js';
import {validateTours} from '../tools/lib/tour-rules.mjs';

test('Route Planning starts at Edit region, practises a new shift and leaves without saving', () => {
  assert.deepEqual(validateTours([tour]), []);
  assert.deepEqual(tour.locales, ['en', 'zh-TW']);
  const first = tour.steps[0];
  assert.equal(first.prompts[0].target, 'rp-edit-region', 'step 1 is Edit region (design v3 read view first)');
  assert.equal(first.advanceOn, 'click');
  assert.equal(first.skipWhen, 'rp-editor-head');
  assert.match(first.prompts[0].text, /\*\*Edit region\*\*/);
  assert.match(first.prompts[0].textZh, /\*\*編輯區域\*\*/);
  assert.deepEqual(tour.steps.filter(s => s.advanceOn === 'click').map(s => s.prompts[0].target), [
    'rp-edit-region', 'rp-shift-new',
    'css:[data-testid="rp-shift-editor"][data-shift="new"] [data-testid="rp-day-5"]',
    'rp-shift-cancel', 'rp-cancel',
  ]);
  const targets = tour.steps.map(s => s.prompts[0].target);
  assert.ok(targets.indexOf('rp-area-box') > 0 && targets.indexOf('rp-area-box') < targets.indexOf('rp-shift-new'));
  // The staged shift note and the timing words come from the approved wording.
  assert.match(JSON.stringify(tour), /joins the Roster only when the region is updated/);
  assert.match(JSON.stringify(tour), /from the next cut-off/);
  assert.doesNotMatch(JSON.stringify(tour), /Save draft|Save changes to Active|\bin review\b|rp-region-reg-west/);
  for (const s of tour.steps) {
    assert.equal(s.prompts.length, 1);
    assert.match(s.prompts[0].textZh, /[一-鿿]/);
  }
  assert.match(tour.end.text, /Nothing was saved/);
});
