// Progress counts each real tour once (20 Dec 2026): 10 tours with a Finish card; old ids share their tour's progress;
// plain views and stop records on the decks are not tours.
import test from 'node:test';
import assert from 'node:assert/strict';

import { canonicalTourId, PROGRESS_TOURS } from '../src/progress.js';
import { tours } from '../src/tours/index.js';

test('progress: the ten tours with a Finish card, each once', () => {
  assert.deepEqual(PROGRESS_TOURS, [
    'dispatcher-day', 'roster', 'order-management', 'order-status', 'run-sheets',
    'route-planning', 'insight', 'replan-orders', 'roster-auto-assign', 'on-road',
  ]);
  assert.equal(new Set(PROGRESS_TOURS).size, PROGRESS_TOURS.length);
  for (const id of PROGRESS_TOURS) assert.ok(tours.find((t) => t.id === id).end, `${id} has a Finish card`);
});

test('progress: every alias resolves to its tour; anything else has no progress', () => {
  for (const tour of tours) for (const alias of tour.aliases || []) assert.equal(canonicalTourId(alias), tour.id, alias);
  assert.equal(canonicalTourId('express-dispatch'), 'replan-orders');
  assert.equal(canonicalTourId('change-driver'), 'replan-orders');
  for (const notATour of ['', null, undefined, 'map', 'S0170022', '__proto__', 'constructor']) assert.equal(canonicalTourId(notATour), null, String(notATour));
});
