// Feedback inside a tour (20 Dec 2026): the step card's Feedback button, the end card's link, the context the panel
// shows and copies, the refusals, and the one public form address. The tour itself must not notice any of it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { createTourRunner, safeId, safeStepTitle } from '../src/engine.js';
import { tours } from '../src/tours/index.js';
import { composeNote, refusal, safePath, TEXT_MAX, WORDS } from '../src/feedback/core.js';
import { FLOWS, pageName, partId, SITE, tourContext, tourLines } from '../src/feedback/site.js';

// A stand-in page whose elements remember their listeners, so a button the engine wires can be pressed.
function element(tag = 'div', made = []) {
  const children = new Map();
  const el = {
    tagName: tag.toUpperCase(),
    style: { setProperty() {} },
    dataset: {},
    attributes: {},
    listeners: {},
    className: '',
    textContent: '',
    innerHTML: '',
    tabIndex: 0,
    isConnected: true,
    setAttribute(name, value) { this.attributes[name] = String(value); },
    getAttribute(name) { return this.attributes[name] ?? null; },
    removeAttribute(name) { delete this.attributes[name]; },
    hasAttribute(name) { return name in this.attributes; },
    toggleAttribute(name, on) { if (on) this.attributes[name] = ''; else delete this.attributes[name]; },
    append() {},
    appendChild(node) { return node; },
    remove() { this.isConnected = false; },
    before() {},
    addEventListener(type, fn) { (this.listeners[type] ||= []).push(fn); },
    contains(node) { return node === this; },
    // Only what the markup really has: a [data-sgt="x"] lookup finds a button only when the html carries it.
    querySelector(selector) {
      const want = /data-sgt="([\w-]+)"/.exec(selector)?.[1];
      if (want && !this.innerHTML.includes(`data-sgt="${want}"`)) return null;
      if (!children.has(selector)) children.set(selector, element('button', made));
      return children.get(selector);
    },
    querySelectorAll() { return []; },
    getBoundingClientRect() { return { left: 0, top: 0, width: 0, height: 0 }; },
    getAnimations() { return []; },
    focus() {},
    get offsetWidth() { return 0; },
    get offsetHeight() { return 0; },
  };
  made.push(el);
  return el;
}

function page() {
  const made = [];
  const events = [];
  const body = element('body', made);
  const html = element('html', made);
  html.lang = 'en';
  const doc = {
    body,
    documentElement: html,
    activeElement: body,
    createElement: (tag) => element(tag, made),
    createElementNS: (_, tag) => element(tag, made),
    addEventListener() {},
    removeEventListener() {},
    querySelector: () => null,
    querySelectorAll: () => [],
  };
  const win = {
    document: doc,
    innerWidth: 1440,
    innerHeight: 900,
    location: { href: 'http://x/base/', pathname: '/base/', search: '', assign(url) { win.assigned = url; } },
    history: { state: null, replaceState() {} },
    URLSearchParams,
    CustomEvent: class { constructor(type, init) { this.type = type; this.detail = init?.detail; } },
    PopStateEvent: class { constructor(type) { this.type = type; } },
    dispatchEvent(event) { events.push(event); return true; },
    addEventListener() {},
    removeEventListener() {},
    requestAnimationFrame: () => 1,
    cancelAnimationFrame() {},
    getComputedStyle: () => ({ visibility: 'visible', position: 'static', overflowX: 'visible', overflowY: 'visible', display: 'block' }),
    setTimeout: (fn) => fn(),
  };
  return { win, doc, made, events };
}

const tour = {
  id: 'sample',
  title: 'Sample tour',
  steps: [
    { route: '/', page: 'Home', advanceOn: 'next', prompts: [{ target: 'home-stats', label: 'Numbers', kind: 'callout', text: 'Numbers.' }] },
    { route: '/', page: 'Home', advanceOn: 'next', prompts: [{ target: 'home-list', label: 'List', kind: 'callout', text: 'List.' }] },
  ],
  end: { title: 'Done', text: 'Done.' },
};
const mainTip = (made) => made.filter((el) => el.className === 'sgt-tip sgt-tip--main').at(-1);
const endCard = (made) => made.filter((el) => String(el.className).startsWith('sgt-card sgt-card--end')).at(-1);

test('tour card: a Feedback button sits in the head beside the count, Skip and Next stand below, only when feedback is wired', () => {
  const off = page();
  createTourRunner({ tours: [tour], win: off.win, basePath: '/base/' }).start('sample');
  assert.ok(!mainTip(off.made).innerHTML.includes('data-sgt="feedback"'), 'no button without a feedback handler');

  const on = page();
  createTourRunner({ tours: [tour], win: on.win, basePath: '/base/', onFeedback() {} }).start('sample');
  const markup = mainTip(on.made).innerHTML;
  const head = markup.slice(0, markup.indexOf('</div>'));
  assert.match(head, /Guide only\. Nothing is saved\..*data-sgt="feedback"[^>]*>Feedback<\/button><span class="sgt-tip__count">1 of \d+</, 'what the guide does, Feedback and the count, in the head');
  assert.match(markup.slice(head.length), /data-sgt="leave">Skip<.*data-sgt="next">Next</, 'Skip on the left, Next on the right');
  assert.ok(!head.includes('data-sgt="next"'), 'Next is not in the head');
});

test('tour card: pressing Feedback hands over the card and changes nothing about the tour', () => {
  const asked = [];
  const { win, made, events } = page();
  const runner = createTourRunner({ tours: [tour], win, basePath: '/base/', onFeedback: (detail) => { asked.push(detail); } });
  runner.start('sample');
  runner.next();
  const before = JSON.stringify(runner.current());
  const eventsBefore = events.length;
  const tip = mainTip(made);
  const button = tip.querySelector('[data-sgt="feedback"]');
  for (const fn of button.listeners.click) fn({});
  assert.equal(asked.length, 1);
  assert.equal(asked[0].anchor, tip, 'the panel is docked to this card');
  assert.equal(JSON.stringify(runner.current()), before, 'same tour, same step, not ended');
  assert.equal(events.length, eventsBefore, 'no start, stop or step event');
  assert.equal(win.assigned, undefined, 'no navigation');
});

test('tour card: a feedback handler that throws or rejects does not stop the tour', () => {
  for (const onFeedback of [() => { throw new Error('x'); }, () => Promise.reject(new Error('y'))]) {
    const { win, made } = page();
    const runner = createTourRunner({ tours: [tour], win, basePath: '/base/', onFeedback });
    runner.start('sample');
    const button = mainTip(made).querySelector('[data-sgt="feedback"]');
    assert.doesNotThrow(() => button.listeners.click.forEach((fn) => fn({})));
    assert.equal(runner.current().step, 1);
  }
});

test('end card: one "Give feedback on this tour" link, wired to the same panel', () => {
  const asked = [];
  const { win, made } = page();
  const runner = createTourRunner({ tours: [tour], win, basePath: '/base/', onFeedback: (d) => asked.push(d) });
  runner.start('sample');
  runner.next();
  runner.next();
  const card = endCard(made);
  assert.equal((card.innerHTML.match(/data-sgt="end-feedback"/g) || []).length, 1);
  assert.match(card.innerHTML, />Give feedback on this tour</);
  card.querySelector('[data-sgt="end-feedback"]').listeners.click.forEach((fn) => fn({}));
  assert.equal(asked[0].anchor, card);
  assert.equal(runner.current().ended, true, 'still on the end card');
});

test('context: tour id, title, step of total and the step title; nothing else, and null outside a tour', () => {
  const { win } = page();
  const runner = createTourRunner({ tours: [tour], win, basePath: '/base/', onFeedback() {} });
  assert.equal(runner.context(), null);
  runner.start('sample');
  runner.next();
  assert.deepEqual(runner.context(), { tourId: 'sample', title: 'Sample tour', step: 2, total: 2, target: 'home-list', stepTitle: 'List', ended: false });
  runner.next();
  assert.deepEqual(runner.context(), { tourId: 'sample', title: 'Sample tour', step: null, total: 2, target: '', stepTitle: '', ended: true });
  runner.stop();
  assert.equal(runner.context(), null);
});

test('sent text: tour and step lines follow the page line; no name, email or account field exists', () => {
  const lines = tourLines({ tourId: 'roster', title: 'Who works when: the Roster', step: 2, total: 9, target: 'roster-view', stepTitle: 'Roster view' });
  const text = composeNote({ page: '/roster/', lines, section: 'Roster', language: 'en', theme: 'dark', width: 1440, height: 900, release: 'index-x', time: '2026-12-20T05:07Z' }, [], 'The week label is cut off');
  assert.deepEqual(text.split('\n').slice(0, 3), ['Page: /roster/', 'Tour: roster · Who works when: the Roster', 'Step: 2 of 9 · Roster view']);
  const labels = text.split('\n').filter((line) => /^[A-Z][a-z ]+:/.test(line)).map((line) => line.split(':')[0]);
  assert.deepEqual(labels, ['Page', 'Tour', 'Step', 'Section', 'Language', 'Theme', 'Window', 'Marked', 'Demo release', 'Time', 'Feedback']);
  assert.deepEqual(tourLines(null), [], 'outside a tour there are no tour lines');
  assert.deepEqual(tourLines({ tourId: 'x', title: 'T', step: null, total: 4, target: '' }), ['Tour: x · T', 'Step: end of the tour (4 steps)']);
  assert.deepEqual(tourLines({ tourId: 'x', title: 'T', step: 1, total: 4, target: 'roster-select', stepTitle: 'Liam Wilson' }), ['Tour: x · T', 'Step: 1 of 4 · Driver selection'], 'a name given as a title is replaced again');
});

test('context source: only the tour runner on the page, and only for a real tour id', () => {
  assert.equal(tourContext({}), null);
  assert.equal(tourContext({ SenditGoTour: { context: () => { throw new Error('x'); } } }), null);
  assert.equal(tourContext({ SenditGoTour: { context: () => ({ tourId: 'made-up' }) } }), null);
  assert.equal(tourContext({ SenditGoTour: { context: () => ({ tourId: 'roster', step: 1 }) } }).tourId, 'roster');
});

test('refusals: email addresses, credentials and links are refused, and the length is checked on the whole text', () => {
  assert.equal(refusal(''), 'empty');
  assert.equal(refusal('   '), 'empty');
  for (const bad of ['mail me at a.b@example.com', 'see https://example.com', 'www.example.com', 'password=hunter2', 'Bearer abc']) assert.equal(refusal(bad), 'refused', bad);
  assert.equal(refusal('fine', 'x'.repeat(TEXT_MAX + 1)), 'tooLong');
  assert.equal(refusal('The Assign button is hidden behind the map', 'short'), '');
  for (const locale of ['en', 'zh-TW']) { for (const key of ['empty', 'refused']) assert.equal(typeof WORDS[locale][key], 'string'); assert.match(WORDS[locale].tooLong(1234), /1,234/); }
});

test('one receiver address, in one file, and no key or token anywhere in the site code', () => {
  const read = (name) => readFileSync(new URL(`../src/${name}`, import.meta.url), 'utf8');
  for (const name of ['feedback/site.js', 'feedback/tool.js', 'feedback/core.js', 'feedback/send.js', 'ink.js', 'engine.js', 'index.js']) {
    const source = read(name);
    assert.doesNotMatch(source, /secret_[A-Za-z0-9]|ntn_[A-Za-z0-9]|Bearer [A-Za-z0-9]|Authorization|\/v1\/(pages|blocks|databases)/, name);
    if (name.startsWith('feedback/')) assert.equal((source.replace(/https\?:/g, '').match(/https:\/\//g) || []).length, name === 'feedback/site.js' ? 1 : 0, name);
    if (name !== 'feedback/send.js') assert.doesNotMatch(source, /fetch\(|XMLHttpRequest|sendBeacon|WebSocket|EventSource/, name);
  }
  assert.equal(SITE, 'carrier');
});

test('screens: every screen has a name that carries no record, and every step of a ready flow is a real screen', () => {
  assert.deepEqual(['', 'roster', 'roster/driver-leave', 'run-management/route-planning', 'run-management/order-status', 'run-management/order-status/S0170044', 'fleets/nsw-metro/drivers/drv-01', 'something/else/123'].map(pageName),
    ['Home', 'Roster', 'Driver Leave', 'Route Planning', 'Order Status', 'Order details', 'Driver details', 'Another screen']);
  const known = ['', 'roster', 'roster/driver-leave', 'run-management/route-planning', 'run-management/order-management', 'run-management/run-sheets', 'run-management/order-status', 'run-management/order-status/x'].map(pageName);
  for (const flow of FLOWS) for (const step of flow.steps) assert.ok(known.includes(step), `${flow.id}: ${step}`);
});

test('a marked part is told by the safe id of its control only', () => {
  const at = (testid) => partId({ closest: () => (testid ? { getAttribute: () => testid } : null) });
  assert.deepEqual([at('os-search'), at('os-row-S0170024'), at('stop-lock-48214-s3'), at('Driver-Liam'), at('')], ['os-search', 'os-row', 'stop-lock', '', '']);
  assert.equal(partId(null), '');
});

test('step titles: every step of every tour is named by a safe id, never by its label (a label can name a person)', () => {
  const names = /Liam|Sophie|Jack|Olivia|Noah|Emma|Wilson|Mitchell|Parker|Campbell|Imani|Dale|[A-Z][a-z]+ [A-Z][a-z]+/;
  let checked = 0;
  for (const tour of tours) {
    const { win } = page();
    const runner = createTourRunner({ tours: [tour], win, basePath: '/base/', onFeedback() {} });
    win.location.pathname = '/base/';
    for (let i = 0; i < tour.steps.length; i += 1) {
      const main = tour.steps[i].prompts[0];
      const target = typeof main.target === 'string' ? main.target : main.target?.testid;
      const id = safeId(target);
      assert.match(id, /^([a-z]+(-[a-z]+)*)?$/, `${tour.id} step ${i + 1}: ${id}`);
      assert.doesNotMatch(id, names, `${tour.id} step ${i + 1}`);
      checked += 1;
    }
    assert.ok(runner);
  }
  assert.ok(checked > 100, `${checked} steps checked`);
  // Roster step 4 is the reviewer's case: its label names a driver.
  const roster = tours.find((t) => t.id === 'roster');
  const step4 = roster.steps[3].prompts[0];
  const { win } = page();
  win.location.pathname = '/base/roster/';
  const runner = createTourRunner({ tours: [roster], win, basePath: '/base/', onFeedback() {} });
  assert.equal(step4.label, 'Liam Wilson', 'the fixture really names a driver');
  runner.start('roster', { step: 4 });
  const c = runner.context();
  assert.ok(c, `the tour runs on this page (assigned ${win.assigned})`);
  assert.equal(c.step, 4);
  assert.equal(c.target, 'roster-select');
  assert.equal(c.stepTitle, 'Driver selection');
  assert.doesNotMatch(JSON.stringify(c), names, JSON.stringify(c));
});

test('step titles: reviewed labels stay, personal ones become the control\'s role, and every step has one', () => {
  assert.equal(safeStepTitle('Roster view', 'roster-view'), 'Roster view');
  assert.equal(safeStepTitle('Liam Wilson', 'roster-select'), 'Driver selection');
  assert.equal(safeStepTitle('Sophie Taylor’s stop 3', 'map-stop'), 'Stop on the map');
  assert.equal(safeStepTitle('Run Sheet 48213', 'rs-tr-drv'), 'Run Sheet');
  assert.equal(safeStepTitle('S0170024', 'os-row'), 'Order row');
  assert.equal(safeStepTitle('Stop 2', 'rs-stop'), 'Stop 2', 'a stop number is not a record');
  assert.equal(safeStepTitle('mail a@b.example', 'x-y'), 'Highlighted control');
  const names = /Liam|Sophie|Jack|Olivia|Noah|Wilson|Mitchell|Parker|Campbell|Taylor|\d{3,}/;
  const titles = new Set();
  for (const tour of tours)
    tour.steps.forEach((step, i) => {
      const main = step.prompts[0];
      const raw = typeof main.target === 'string' ? main.target : main.target?.testid || '';
      const target = raw.startsWith('css:') ? /data-testid[\^$*~|]?=["']([^"']+)["']/.exec(raw)?.[1] || '' : raw;
      const title = safeStepTitle(main.label, target);
      assert.ok(title, `${tour.id} step ${i + 1} has a title`);
      assert.doesNotMatch(title, names, `${tour.id} step ${i + 1}: ${title}`);
      titles.add(title);
    });
  assert.ok(titles.has('Driver selection') && titles.has('Stop on the map') && titles.has('Order row'));
});

test('page path: an address or a record number in the path, plain or percent-encoded, is withheld', () => {
  assert.equal(safePath('/senditgo-carrier-demo/roster/'), '/senditgo-carrier-demo/roster');
  // Only our own page words stay, so the report still says which page it was.
  for (const bad of ['/x/a@b.example/', '/x/a%40b.example/', '/x/%E0%A4%A/', '/x/www.example.org/']) assert.equal(safePath(bad), '/:id/:id', bad);
  assert.equal(safePath('/run-management/order-status/S0170044'), '/run-management/order-status/:id');
});
