import test from 'node:test';
import assert from 'node:assert/strict';
import { tours } from '../src/tours/index.js';

test('every published guide includes Chinese instructions, labels and a completion screen', () => {
  for (const tour of tours) {
    assert(tour.locales?.includes('zh-TW'), tour.id);
    for (const item of [tour, tour.end, ...tour.steps, ...tour.steps.flatMap(s => s.prompts)]) {
      for (const key of ['title','page','text','label']) {
        if (item[key]) assert(item[key + 'Zh']?.trim(), tour.id + ': ' + item[key]);
      }
    }
  }
});

test('completion of optional demo actions leads to a reachable step', () => {
  const route = tours.find(t => t.id === 'route-planning');
  for (const control of ['css:[data-testid="rp-shift-editor"][data-shift="new"] [data-testid="rp-times"]', 'rp-shift-staged-note']) {
    const current = route.steps.find(s => s.prompts[0].target === control);
    assert.match(current.unavailable.when, /rp-shift-editor"\]\[data-shift="new"\]/);
    assert.equal(route.steps.find(s => s.id === current.unavailable.nextStep).prompts[0].target, 'rp-footer');
  }
  const status = tours.find(t => t.id === 'order-status');
  const form = status.steps.findIndex(s => s.prompts[0].target === 're-type');
  assert.match(status.steps[form].skipWhen, /re-entry-0/);
  assert.equal(status.steps[form+1].prompts[0].target, 're-close');
});

import { localeFrom } from '../src/engine.js';

test('a tour link survives app navigation until the visitor chooses a profile language', () => {
  assert.equal(localeFrom('en', '', 'zh-TW'), 'zh-TW');
  assert.equal(localeFrom('zh-Hant-TW', '?lang=en', 'zh-TW'), 'en');
  assert.equal(localeFrom('en', '', null), 'en');
  assert.equal(localeFrom('zh-Hant-TW', '', null), 'zh-TW');
});
