import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  reviewEnabled,
  pageLink,
  formatFlags,
  pointAt,
  loadFlags,
} from '../src/feedback.js';

test('the public demo stays clean until the reviewer explicitly opts in', () => {
  assert.equal(reviewEnabled('', false), false);
  assert.equal(reviewEnabled('?tour=roster', false), false);
  assert.equal(reviewEnabled('?feedback=1', false), true);
  assert.equal(reviewEnabled('?feedback=0', true), false);
  assert.equal(reviewEnabled('', true), true);
});

test('the review link retains the page but excludes session and free-text parameters', () => {
  const page = pageLink(
    'https://example.org/demo/run-management/order-management/?view=list&token=private&name=person#secret',
  );
  assert.equal(
    page,
    'https://example.org/demo/run-management/order-management/?view=list&feedback=1',
  );
  assert.equal(
    pageLink('https://example.org/demo/?view=secret'),
    'https://example.org/demo/?feedback=1',
  );
});

test('a pin uses viewport pixels and stays on screen', () => {
  assert.deepEqual(pointAt(174.3, 93.7, 390, 844), [174, 94]);
  assert.deepEqual(pointAt(-1, 848, 390, 844), [0, 843]);
});

test('only the selected flags and safe context go into the ChatGPT handoff', () => {
  const flag = {
    id: 'a1',
    link: 'https://example.org/demo/',
    viewport: '390 × 844',
    language: 'zh-TW',
    theme: 'dark',
    pin: [0, 18],
    at: '2026-12-15',
    revision: 'abc1234',
    note: 'Keep both buttons visible',
    privateKey: 'not for export',
  };
  const copy = formatFlags([flag]);
  for (const word of [
    'Keep both buttons visible',
    '390 × 844',
    'zh-TW',
    'dark',
    '0, 18',
    'abc1234',
  ])
    assert.ok(copy.includes(word));
  assert.ok(!copy.includes('not for export'));
  assert.deepEqual(loadFlags(JSON.stringify([flag])), [flag]);
  assert.throws(() => loadFlags('not JSON'));
  assert.throws(() => loadFlags('[{}]'));
});
