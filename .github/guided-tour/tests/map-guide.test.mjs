// The map guide (src/map-guide.html) is bilingual from 16 Dec 2026: an English half and a zh-TW half with the same
// sections, and the tour's guide link opens the reader's half. Design v4 adds Replan Orders and Roster Auto-Assign.
// calibration: deleting the zh-replan section turned 'every section …' red; making guideUrl ignore the locale turned
// 'a Chinese reader …' red; both restored byte-identical (cmp).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { guideUrl } from '../src/engine.js';
import { tours } from '../src/tours/index.js';

const html = readFileSync(new URL('../src/map-guide.html', import.meta.url), 'utf8');
const ids = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]));
const zhStart = html.indexOf('<div id="zh" lang="zh-TW">');
const en = html.slice(0, zhStart);
const zh = html.slice(zhStart);
const text = (part) => part.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

test('every section a tour links to, and every new v4 section, exists in both halves of the guide', () => {
  assert.ok(zhStart > 0, 'the zh-TW half is marked lang="zh-TW"');
  const linked = new Set(tours.flatMap((tour) => tour.steps.map((step) => step.guide)).filter(Boolean));
  assert.ok(linked.size >= 2);
  for (const section of [...linked, 'dispatch', 'replan', 'roster-auto']) {
    assert.ok(ids.has(section), `#${section}`);
    assert.ok(ids.has(`zh-${section}`), `#zh-${section}`);
    assert.ok(en.includes(`id="${section}"`) && zh.includes(`id="zh-${section}"`), `${section} sits in its own half`);
  }
});

test('Replan Orders and Auto-Assign are explained in both languages, as a sample answer, and Change Driver only names the whole-run swap', () => {
  for (const words of ['Replan Orders', 'Cmd (Mac) or Ctrl (Windows)', 'Suggested', 'Split by nearest', 'Keep existing scan', 'Save for later', 'Undo'])
    assert.ok(text(en).includes(words), words);
  for (const words of ['重新安排訂單', 'Cmd（Mac）或 Ctrl（Windows）', '建議', '依最近分配', '沿用原掃描', '稍後處理', '復原'])
    assert.ok(text(zh).includes(words), words);
  for (const words of ['By shift', 'By driver', 'sample answer', 'Fills an open position', 'Skipped', 'Discard Changes'])
    assert.ok(text(en).includes(words), words);
  for (const words of ['依班別', '依司機', '範例結果', '補上空缺名額', '略過', '捨棄變更'])
    assert.ok(text(zh).includes(words), words);
  assert.deepEqual(text(en).match(/Change Driver[^.]*/g), ['Change Driver still gives a whole run to another driver']);
  assert.deepEqual(text(zh).match(/改派司機[^。]*/g), ['改派司機」仍是把整趟運送交給另一位司機']);
  assert.doesNotMatch(zh, /您|計畫/);
});

test('a Chinese reader opens the zh-TW half of the same section; an English reader the English one (negative control)', () => {
  const base = 'https://example.test/demo/tour/engine.js';
  assert.equal(guideUrl('markers', 'zh-TW', base), 'https://example.test/demo/tour/map-guide.html#zh-markers');
  assert.equal(guideUrl('markers', 'en', base), 'https://example.test/demo/tour/map-guide.html#markers');
  const engine = readFileSync(new URL('../src/engine.js', import.meta.url), 'utf8');
  assert.doesNotMatch(engine, /地圖操作說明（英文/, 'the link no longer says the guide is English only');
});
