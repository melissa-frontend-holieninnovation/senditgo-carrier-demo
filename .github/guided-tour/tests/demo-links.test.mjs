// demo-links.json (20 Dec 2026): the decks' demo links. Every tour link names a real tour (or an old id it answers
// to); plain views and stop records are not tours; the published base is the only demo host.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { canonicalTourId } from '../src/progress.js';

const spec = JSON.parse(readFileSync(new URL('../demo-links.json', import.meta.url), 'utf8'));

test('deck links: every tour= names a tour; every path is relative to the one published base', () => {
  assert.equal(spec.base, 'https://melissa-frontend-holieninnovation.github.io/senditgo-carrier-demo/');
  assert.deepEqual(Object.keys(spec.decks).sort(), ['en', 'zh-TW']);
  const tourLinks = new Set();
  for (const link of spec.links) {
    assert.ok(Number.isInteger(link.slide) && link.slide >= 1 && link.slide <= 16, `slide ${link.slide}`);
    assert.ok(link.label && !/^https?:|^www\./.test(link.label), `label ${link.label}`);
    assert.ok(!/^\/|^https?:|lang=/.test(link.path), `path ${link.path} is relative and leaves lang to the deck`);
    const tour = new URLSearchParams(link.path.split('?')[1] || '').get('tour');
    if (tour) {
      assert.ok(canonicalTourId(tour), `${tour} is a tour`);
      tourLinks.add(canonicalTourId(tour));
    }
  }
  assert.equal(tourLinks.size, 10, 'the decks reach all ten tours');
  for (const bad of spec.never) assert.ok(!JSON.stringify(spec.links).includes(bad), bad);
});
