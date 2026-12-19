// The public demo is English only from 18 Dec 2026 (the app's public build is English): the tours speak English, offer
// no language button, never carry or write a page language and never touch Profile's language, even when an old link
// or a page still asks for Traditional Chinese. The Chinese words stay in the tour files.
// calibration (18 Dec 2026): PUBLIC_LOCALES = ['en', 'zh-TW'] turned every runner case red; restored (cmp).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { createTourRunner, guideUrl, PUBLIC_LOCALES, speaksChinese } from '../src/engine.js';
import { tours } from '../src/tours/index.js';

function element(tag = 'div', made = []) {
  const el = {
    tagName: tag.toUpperCase(), style: { setProperty() {} }, dataset: {}, attributes: {}, children: [], textContent: '',
    innerHTML: '', tabIndex: 0, isConnected: true,
    setAttribute(name, value) { this.attributes[name] = String(value); },
    getAttribute(name) { return this.attributes[name] ?? null; },
    removeAttribute(name) { delete this.attributes[name]; },
    hasAttribute(name) { return name in this.attributes; },
    toggleAttribute(name, on) { if (on) this.attributes[name] = ''; else delete this.attributes[name]; },
    append(...nodes) { this.children.push(...nodes); }, appendChild(node) { this.children.push(node); return node; },
    remove() {}, before() {}, addEventListener() {}, contains(node) { return node === this; },
    querySelector() { return element('div', made); }, querySelectorAll() { return []; },
    getBoundingClientRect() { return { left: 0, top: 0, width: 0, height: 0 }; }, getAnimations() { return []; }, focus() {},
    get offsetWidth() { return 0; }, get offsetHeight() { return 0; },
  };
  made.push(el);
  return el;
}

function page(search, htmlLang) {
  const made = [];
  const writes = [];
  const html = element('html', made);
  html.lang = htmlLang;
  html.attributes.lang = htmlLang;
  const doc = {
    body: element('body', made), documentElement: html, activeElement: null,
    createElement: (tag) => element(tag, made), createElementNS: (_, tag) => element(tag, made),
    addEventListener() {}, removeEventListener() {}, querySelector: () => null, querySelectorAll: () => [],
  };
  const win = {
    document: doc, innerWidth: 1440, innerHeight: 900,
    location: { href: `http://x/base/${search}`, pathname: '/base/', search, assign(url) { win.assigned = url; } },
    history: { state: null, replaceState(_, __, href) { writes.push(href); } },
    URLSearchParams,
    CustomEvent: class { constructor(type, init) { this.type = type; this.detail = init?.detail; } },
    PopStateEvent: class { constructor(type) { this.type = type; } },
    dispatchEvent() { return true; }, addEventListener() {}, removeEventListener() {},
    requestAnimationFrame: () => 1, cancelAnimationFrame() {},
    getComputedStyle: () => ({ visibility: 'visible', position: 'static', overflowX: 'visible', overflowY: 'visible', display: 'block' }),
    setTimeout: (fn) => fn(),
  };
  return { win, made, writes };
}

const sample = {
  id: 'sample', title: 'Sample', titleZh: '範例', locales: ['en', 'zh-TW'],
  steps: [{ route: '/', page: 'Home', advanceOn: 'next', prompts: [{ target: 'home-stats', label: 'Numbers', labelZh: '數字', kind: 'callout', text: 'Numbers here.', textZh: '這裡是數字。' }] }],
  end: { title: 'Done', titleZh: '完成', text: 'Done.', textZh: '完成。' },
};

test('the public languages are English only, and no tour is shown in Chinese', () => {
  assert.deepEqual(PUBLIC_LOCALES, ['en']);
  for (const tour of tours) {
    assert.ok((tour.locales || []).includes('zh-TW'), `${tour.id} keeps its Chinese words in the file`);
    assert.equal(speaksChinese(tour), false, tour.id);
  }
});

for (const [name, search, htmlLang] of [
  ['an old ?lang=zh-TW link', '?tour=sample&lang=zh-TW', 'en'],
  ['a page still marked Chinese', '?tour=sample', 'zh-Hant-TW'],
]) {
  test(`${name}: English prompts, no language button, no language written back, Profile untouched`, () => {
    const { win, made, writes } = page(search, htmlLang);
    const profile = [];
    const runner = createTourRunner({ tours: [sample], win, basePath: '/base/', setProfileLanguage: (l) => profile.push(l) });
    assert.equal(runner.start('sample'), true);
    const html = made.map((el) => el.innerHTML).join('\n');
    assert.match(html, /Numbers here\./, 'the English prompt is drawn');
    assert.doesNotMatch(html, /這裡是數字|data-sgt="language"|繁體中文/, 'no Chinese prompt and no language button');
    assert.deepEqual(writes.filter((href) => /[?&]lang=/.test(href)), [], 'no lang written into the address');
    assert.deepEqual(profile, [], "Profile's language is not touched");
    assert.equal(runner.linkFor('sample'), '/base/?tour=sample', 'tour links carry no lang');
    assert.equal(guideUrl('markers', 'en', 'http://x/base/tour/'), 'http://x/base/tour/map-guide.html#markers');
    runner.stop();
  });
}

test('the map guide shows its English half only; the Chinese half stays in the file, hidden', () => {
  const guide = readFileSync(new URL('../src/map-guide.html', import.meta.url), 'utf8');
  const zhAt = guide.indexOf('<div id="zh" lang="zh-TW"');
  assert.ok(zhAt > 0, 'the Chinese half is still in the file');
  assert.match(guide.slice(zhAt, guide.indexOf('>', zhAt) + 1), /\bhidden\b/, 'and hidden');
  const header = guide.slice(guide.indexOf('<header id="en">'), guide.indexOf('</header>') + 9);
  assert.doesNotMatch(header, /href="#zh"|繁體中文/, 'the English header offers no Chinese version');
  // Old links to the hidden half (#zh-replan, …) land on the same English section.
  const ids = new Set([...guide.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]));
  for (const id of ids) if (id.startsWith('zh-')) assert.ok(ids.has(id.slice(3)), `#${id} has a visible English twin #${id.slice(3)}`);
  assert.match(guide, /id === 'zh' \? 'en' : id\.slice\(3\)/, 'the guide maps #zh and #zh-<section> to the English half');
});
