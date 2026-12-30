// Guides and tours (20 Dec 2026): progress kept per browser, done only on the Finish card, a changed tour reopens,
// the list's statuses and count, Reset all, and the first-visit card that never shows on a tour link.
import test from 'node:test';
import assert from 'node:assert/strict';

import { createTourRunner } from '../src/engine.js';
import { GUIDE_WORDS, guideRows, maybeWelcome, WELCOME_TOUR } from '../src/guides.js';
import {
  allProgress, answerWelcome, PREFIX, readProgress, recordProgress, resetAllProgress, stepsSignature, welcomeAnswered, WELCOME_KEY,
} from '../src/progress.js';
import { tours } from '../src/tours/index.js';

function memoryStorage() {
  const data = new Map();
  return {
    data,
    getItem: (k) => (data.has(k) ? data.get(k) : null),
    setItem: (k, v) => data.set(k, String(v)),
    removeItem: (k) => data.delete(k),
  };
}
const browser = () => ({ localStorage: memoryStorage() });
const roster = tours.find((t) => t.id === 'roster');

test('storage: one versioned key per tour holding done, step, time and fingerprint only', () => {
  const win = browser();
  recordProgress(win, 'roster', { step: 3 }, new Date('2026-12-20T05:07:42Z'));
  assert.deepEqual([...win.localStorage.data.keys()], [`${PREFIX}roster`]);
  const saved = JSON.parse(win.localStorage.data.get('sgt:v1:roster'));
  assert.deepEqual(Object.keys(saved).sort(), ['at', 'done', 'sig', 'step']);
  assert.deepEqual(saved, { done: false, step: 3, at: '2026-12-20T05:07Z', sig: stepsSignature(roster) });
  assert.doesNotMatch(JSON.stringify([...win.localStorage.data]), /feedback|note|@|name/i);
});

test('progress: not started, in progress from the last step, done only after the Finish card', () => {
  const win = browser();
  assert.equal(readProgress(win, 'roster').status, 'not-started');
  recordProgress(win, 'roster', { step: 1 });
  recordProgress(win, 'roster', { step: roster.steps.length }); // the last step is not the Finish card
  assert.deepEqual(readProgress(win, 'roster'), { tourId: 'roster', status: 'in-progress', step: roster.steps.length, total: roster.steps.length });
  recordProgress(win, 'roster', { finished: true });
  assert.equal(readProgress(win, 'roster').status, 'done');
  recordProgress(win, 'roster', { step: 2 }); // going through it again keeps it done
  assert.equal(readProgress(win, 'roster').status, 'done');
});

test('progress: an old tour id shares its tour\'s progress; anything else records nothing', () => {
  const win = browser();
  recordProgress(win, 'express-dispatch', { step: 4 });
  assert.equal(readProgress(win, 'replan-orders').step, 4);
  assert.equal(readProgress(win, 'change-driver').step, 4);
  assert.equal(recordProgress(win, 'S0170022', { step: 1 }), false);
  assert.equal(recordProgress(win, '__proto__', { step: 1 }), false);
  assert.deepEqual([...win.localStorage.data.keys()], ['sgt:v1:replan-orders']);
});

test('progress: a tour whose steps changed in a release reads as not done and keeps its last step', () => {
  const win = browser();
  win.localStorage.setItem('sgt:v1:roster', JSON.stringify({ done: true, step: 23, at: 'x', sig: '22-deadbeef' }));
  assert.deepEqual(readProgress(win, 'roster'), { tourId: 'roster', status: 'in-progress', step: Math.min(23, roster.steps.length), total: roster.steps.length });
  win.localStorage.setItem('sgt:v1:roster', '{not json');
  assert.equal(readProgress(win, 'roster').status, 'not-started', 'a damaged entry is not trusted');
});

test('progress: blocked storage means nothing is kept and nothing breaks', () => {
  const blocked = { get localStorage() { throw new Error('SecurityError'); } };
  assert.equal(recordProgress(blocked, 'roster', { step: 1 }), false);
  assert.equal(readProgress(blocked, 'roster').status, 'not-started');
  assert.equal(resetAllProgress(blocked), 0);
  assert.equal(welcomeAnswered(blocked), true, 'no storage: the welcome never nags');
});

test('engine: each step shown is reported, and done is reported only from the Finish card', () => {
  const seen = [];
  const element = () => ({
    style: { setProperty() {} }, dataset: {}, attributes: {}, className: '', innerHTML: '', isConnected: true,
    setAttribute() {}, getAttribute() { return null; }, removeAttribute() {}, hasAttribute() { return false; }, toggleAttribute() {},
    append() {}, appendChild(n) { return n; }, remove() {}, before() {}, addEventListener() {}, contains() { return false; },
    querySelector() { return element(); }, querySelectorAll() { return []; }, getBoundingClientRect() { return { left: 0, top: 0, width: 0, height: 0 }; },
    getAnimations() { return []; }, focus() {},
  });
  const doc = { body: element(), documentElement: Object.assign(element(), { lang: 'en' }), activeElement: null,
    createElement: element, createElementNS: () => element(), addEventListener() {}, removeEventListener() {}, querySelector: () => null, querySelectorAll: () => [] };
  const win = { document: doc, innerWidth: 1440, innerHeight: 900, location: { href: 'http://x/base/', pathname: '/base/', search: '', assign() {} },
    history: { state: null, replaceState() {} }, URLSearchParams, CustomEvent: class { constructor(t, i) { this.type = t; this.detail = i?.detail; } },
    PopStateEvent: class {}, dispatchEvent() { return true; }, addEventListener() {}, removeEventListener() {}, requestAnimationFrame: () => 1,
    cancelAnimationFrame() {}, getComputedStyle: () => ({ visibility: 'visible', display: 'block' }), setTimeout: (fn) => fn() };
  const tour = { id: 'sample', title: 'S', steps: [
    { route: '/', advanceOn: 'next', prompts: [{ target: 'a', text: 'A' }] },
    { route: '/', advanceOn: 'next', prompts: [{ target: 'b', text: 'B' }] },
  ], end: { title: 'E', text: 'E' } };
  const runner = createTourRunner({ tours: [tour], win, basePath: '/base/', onProgress: (d) => seen.push(d) });
  runner.start('sample');
  runner.next();
  runner.stop(); // Leave tour on the last step: not done
  assert.deepEqual(seen, [{ tourId: 'sample', step: 1 }, { tourId: 'sample', step: 2 }]);
  runner.start('sample');
  runner.next();
  runner.next(); // the Finish card
  assert.deepEqual(seen.at(-1), { tourId: 'sample', finished: true });
  assert.equal(seen.filter((d) => d.finished).length, 1);
});

test('list: ten tours with Not started, In progress (continue from step N) or Done, and the count', () => {
  const win = browser();
  let view = guideRows(win);
  assert.equal(view.rows.length, 10);
  assert.equal(view.count, '0 of 10 done');
  assert.ok(view.rows.every((r) => r.chip === 'Not started' && r.actions.length === 1 && r.actions[0][0] === 'start'));
  recordProgress(win, 'roster', { step: 5 });
  recordProgress(win, 'insight', { finished: true });
  recordProgress(win, 'change-driver', { finished: true });
  view = guideRows(win);
  assert.equal(view.count, '2 of 10 done');
  const by = Object.fromEntries(view.rows.map((r) => [r.tourId, r]));
  assert.equal(by.roster.chip, 'In progress');
  assert.equal(by.roster.detail, 'Continue from step 5');
  assert.deepEqual(by.roster.actions, [['resume', 5], ['again', 1]]);
  assert.equal(by.insight.chip, 'Done');
  assert.deepEqual(by.insight.actions, [['again', 1]]);
  assert.equal(by['replan-orders'].chip, 'Done', 'an old id finished the tour it stands for');
  assert.equal(allProgress(win).done, 2);
});

test('list: Reset all guides clears every tour and keeps the welcome answer', () => {
  const win = browser();
  answerWelcome(win);
  for (const t of tours) recordProgress(win, t.id, { finished: true });
  assert.equal(guideRows(win).count, '10 of 10 done');
  assert.equal(resetAllProgress(win), 10);
  assert.equal(guideRows(win).count, '0 of 10 done');
  assert.deepEqual([...win.localStorage.data.keys()], [WELCOME_KEY]);
});

test('words: English and Taiwan Chinese with the same keys; neutral, never a warning', () => {
  assert.deepEqual(Object.keys(GUIDE_WORDS['zh-TW']).sort(), Object.keys(GUIDE_WORDS.en).sort());
  assert.equal(GUIDE_WORDS.en.open, 'Guides and tours');
  assert.equal(GUIDE_WORDS['zh-TW'].open, '導覽與教學');
  assert.equal(GUIDE_WORDS.en.saved, 'Saved on this browser');
  assert.equal(GUIDE_WORDS.en.take, 'Take the tour');
  assert.equal(GUIDE_WORDS['zh-TW'].take, '開始導覽');
  assert.equal(GUIDE_WORDS.en.skip, 'Skip for now');
  assert.equal(GUIDE_WORDS['zh-TW'].skip, '稍後再說');
  assert.equal(GUIDE_WORDS.en.reset, 'Reset all guides');
  assert.equal(GUIDE_WORDS['zh-TW'].again, '重新開始');
  for (const value of Object.values(GUIDE_WORDS.en)) if (typeof value === 'string') assert.doesNotMatch(value, /warning|overdue|missed|!|incomplete/i);
});

test('welcome: never on a tour link, never twice, and a blocked page breaks nothing', () => {
  const made = [];
  const node = () => ({ append() {}, remove() {}, addEventListener() {}, setAttribute() {}, style: {} });
  const doc = { documentElement: { getAttribute: () => 'en' }, body: { appendChild: (n) => made.push(n) }, createElement: () => node() };
  const win = Object.assign(browser(), { document: doc, addEventListener() {}, removeEventListener() {} });
  assert.equal(maybeWelcome(win, { tourRequested: true }), null, 'a tour link goes straight into its tour');
  assert.equal(made.length, 0);
  assert.ok(maybeWelcome(win, { tourRequested: false }), 'a first plain visit sees the card');
  answerWelcome(win);
  assert.equal(maybeWelcome(win, { tourRequested: false }), null, 'answered once, never again');
  assert.equal(WELCOME_TOUR, 'dispatcher-day');
  const other = Object.assign(browser(), { document: doc, addEventListener() {}, removeEventListener() {} });
  assert.equal(maybeWelcome(other, { tourRequested: false, onHome: false }), null, 'not on a working page');
  assert.ok(maybeWelcome(other, { tourRequested: false, onHome: true }), 'on Home');
});

test('guard: only registered guide elements pass during a tour; a lookalike with the same marks does not', async () => {
  const { installGuard, registerGuideNode, inGuideNode } = await import('../src/guard.js');
  const listeners = {};
  const win = { addEventListener: (n, fn) => { listeners[n] = fn; }, getComputedStyle: () => ({ visibility: 'visible' }) };
  const doc = { activeElement: null, querySelector: () => null, querySelectorAll: () => [] };
  const root = { hasAttribute: () => false, querySelector: () => null, querySelectorAll: () => [], contains: () => false };
  installGuard(win, doc, () => ({ root, tour: { steps: [{ advanceOn: 'click' }] }, index: 0 }), () => null, () => {});
  const node = (marked) => ({ nodeType: 1, closest: (css) => (marked && css.includes('data-sgt-guides') ? {} : null), matches: () => false });
  const send = (target, type = 'click', key) => {
    let held = false;
    listeners[type]({ target, type, key, isTrusted: true, preventDefault() { held = true; }, stopImmediatePropagation() {} });
    return held;
  };
  const inside = node(false);
  const owner = { isConnected: true, contains: (n) => n === inside };
  const unregister = registerGuideNode(owner);
  try {
    assert.equal(send(inside), false, 'a click in the registered list passes');
    assert.equal(send(inside, 'keydown', 'Tab'), false, 'Tab in the list is left to the list');
    assert.equal(send(node(true)), true, 'an app element carrying data-sgt-guides is still held');
  } finally {
    unregister();
  }
  assert.equal(inGuideNode(inside), false, 'gone once unregistered');
  assert.equal(send(inside), true);
});

test('storage that cannot write: no welcome nagging, and the list says progress is not saved', async () => {
  const { canKeepProgress } = await import('../src/progress.js');
  const readonly = { localStorage: { getItem: () => null, setItem() { throw new Error('QuotaExceededError'); }, removeItem() {} } };
  assert.equal(canKeepProgress(readonly), false);
  assert.equal(welcomeAnswered(readonly), true);
  assert.equal(canKeepProgress(browser()), true);
  assert.equal(GUIDE_WORDS.en.notSaved, 'Progress wasn’t saved. This browser won’t let the page store it.');
  assert.ok(GUIDE_WORDS['zh-TW'].notSaved);
});

test('a tour that starts on any page answers the welcome', async () => {
  const { watchTourStarts } = await import('../src/guides.js');
  const handlers = [];
  const win = Object.assign(browser(), { addEventListener: (n, fn) => handlers.push(fn), removeEventListener() {} });
  watchTourStarts(win);
  handlers.forEach((fn) => fn({ detail: { type: 'stop' } }));
  assert.equal(welcomeAnswered(win), false, 'leaving a tour is not an answer by itself');
  handlers.forEach((fn) => fn({ detail: { type: 'start', tourId: 'roster' } }));
  assert.equal(welcomeAnswered(win), true);
});

test('index: the welcome is watched by route; tour starts are heard before a linked tour starts', async () => {
  const { readFileSync } = await import('node:fs');
  const source = readFileSync(new URL('../src/index.js', import.meta.url), 'utf8');
  assert.match(source, /watchWelcome\(window, \{ isHome, start: startTour \}\)/);
  assert.match(source, /const isHome = \(\) => window\.location\.pathname === basePath/);
  assert.ok(source.indexOf('watchTourStarts(window)') < source.indexOf('runner.start(requested'), 'listening before a linked tour starts');
});

test('welcome follows in-app navigation: off Home it goes without an answer, back on Home it returns, answered it stays gone', async () => {
  const { watchWelcome } = await import('../src/guides.js');
  const appended = [];
  const node = () => { const n = { isConnected: false, children: [], append() {}, addEventListener(t, fn) { if (t === 'click') n.onclick = fn; }, setAttribute() {}, style: {}, remove() { n.isConnected = false; } }; return n; };
  const doc = { documentElement: { getAttribute: () => 'en' }, body: { appendChild: (n) => { n.isConnected = true; appended.push(n); } }, createElement: () => node() };
  let tick = null;
  const win = Object.assign(browser(), {
    document: doc, location: { pathname: '/base/', search: '' }, URLSearchParams,
    addEventListener() {}, removeEventListener() {},
    MutationObserver: class { constructor(fn) { tick = fn; } observe() {} disconnect() { tick = null; } },
  });
  const shown = () => appended.filter((n) => n.isConnected).length;
  watchWelcome(win, { isHome: () => win.location.pathname === '/base/' });
  assert.equal(shown(), 1, 'Home: the card');
  win.location.pathname = '/base/run-management/route-planning/'; tick();
  assert.equal(shown(), 0, 'Route Planning by the rail: no card');
  assert.equal(welcomeAnswered(win), false, 'leaving Home is not an answer');
  win.location.pathname = '/base/'; tick();
  assert.equal(shown(), 1, 'Back on Home: the card again');
  win.location.search = '?tour=roster'; tick();
  assert.equal(shown(), 0, 'a tour in the address takes it down');
  win.location.search = ''; tick();
  assert.equal(shown(), 1);
  answerWelcome(win); win.location.pathname = '/base/x/'; tick?.();
  assert.equal(shown(), 0, 'answered: gone');
  assert.equal(tick, null, 'and the watch stops');

  // A plain visit that starts on a working page gets the card when it reaches Home in the app.
  appended.length = 0;
  const win2 = Object.assign(browser(), { document: doc, location: { pathname: '/base/roster/', search: '' }, URLSearchParams,
    addEventListener() {}, removeEventListener() {}, MutationObserver: class { constructor(fn) { tick = fn; } observe() {} disconnect() { tick = null; } } });
  watchWelcome(win2, { isHome: () => win2.location.pathname === '/base/' });
  assert.equal(shown(), 0, 'Roster first: no card');
  win2.location.pathname = '/base/'; tick();
  assert.equal(shown(), 1, 'Home reached in the app: the card');
});

test('a first step that only leads to its page is not counted: Replan Orders has 17 steps for a person, and says so everywhere', async () => {
  const { stepsOf } = await import('../src/engine.js');
  const { tours: all } = await import('../src/tours/index.js');
  const { GUIDES } = await import('../src/feedback/site.js');
  const replan = all.find((tour) => tour.id === 'replan-orders');
  assert.deepEqual([replan.steps.length, stepsOf(replan)], [18, 17]);
  assert.deepEqual(all.filter((tour) => tour.steps.some((step) => step.way)).map((tour) => tour.id), ['replan-orders']);
  assert.ok(GUIDES.some((guide) => guide.goal[0] === '17 steps') && !GUIDES.some((guide) => guide.goal[0] === '18 steps'));
});
