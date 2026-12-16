// The runtime contract of design v3 (16 Dec 2026): Escape never ends a tour, the tour never presses the theme switch,
// it asks the demo to stand its clock still while it runs, keeps the page in the reader's language, and old tour ids
// keep working. Driven through createTourRunner with a small stand-in for the page.
//
// calibration: TOUR_ENGINE_UNDER_TEST=<copy of the 47af5a6 engine.js placed in src/> turns the Escape, clock and
// start-event and theme tests red (the old engine left the tour on Escape when the page had the focus, knew no
// clock, and pressed the theme switch to show the demo in light mode).
import test from 'node:test';
import assert from 'node:assert/strict';

const { createTourRunner, findTour, keepPageLanguage, freezeDemoClock } = await import(
  process.env.TOUR_ENGINE_UNDER_TEST || '../src/engine.js'
);

function element(tag = 'div') {
  const el = {
    tagName: tag.toUpperCase(),
    style: { setProperty() {} },
    dataset: {},
    attributes: {},
    children: [],
    textContent: '',
    innerHTML: '',
    tabIndex: 0,
    isConnected: true,
    setAttribute(name, value) { this.attributes[name] = String(value); },
    getAttribute(name) { return this.attributes[name] ?? null; },
    removeAttribute(name) { delete this.attributes[name]; },
    hasAttribute(name) { return name in this.attributes; },
    toggleAttribute(name, on) { if (on) this.attributes[name] = ''; else delete this.attributes[name]; },
    append(...nodes) { this.children.push(...nodes); },
    appendChild(node) { this.children.push(node); return node; },
    remove() {},
    before() {},
    addEventListener() {},
    contains(node) { return node === this; },
    querySelector() { return element(); },
    querySelectorAll() { return []; },
    getBoundingClientRect() { return { left: 0, top: 0, width: 0, height: 0 }; },
    getAnimations() { return []; },
    focus() {},
    get offsetWidth() { return 0; },
    get offsetHeight() { return 0; },
  };
  return el;
}

function page({ search = '', clock = true, frames = 0 } = {}) {
  let framesLeft = frames;
  const listeners = {};
  const events = [];
  const freezes = [];
  const clicks = [];
  const body = element('body');
  const html = element('html');
  html.lang = 'en';
  const doc = {
    body,
    documentElement: html,
    activeElement: body,
    createElement: (tag) => element(tag),
    createElementNS: (_, tag) => element(tag),
    addEventListener(type, fn) { (listeners[type] ||= []).push(fn); },
    removeEventListener(type, fn) { listeners[type] = (listeners[type] || []).filter((f) => f !== fn); },
    querySelector: () => null,
    querySelectorAll: () => [],
  };
  const win = {
    document: doc,
    innerWidth: 1440,
    innerHeight: 900,
    location: { href: `http://x/base/${search}`, pathname: '/base/', search, assign(url) { win.assigned = url; } },
    history: {
      state: null,
      replaceState(_, __, href) {
        const url = new URL(href);
        win.location.href = url.href;
        win.location.search = url.search;
      },
    },
    URLSearchParams,
    CustomEvent: class { constructor(type, init) { this.type = type; this.detail = init?.detail; } },
    PopStateEvent: class { constructor(type) { this.type = type; } },
    dispatchEvent(event) { events.push(event); return true; },
    addEventListener() {},
    removeEventListener() {},
    requestAnimationFrame: (fn) => { if (framesLeft > 0) { framesLeft -= 1; fn(10_000); } return 1; },
    cancelAnimationFrame() {},
    getComputedStyle: () => ({ visibility: 'visible', position: 'static', overflowX: 'visible', overflowY: 'visible', display: 'block' }),
    setTimeout: (fn) => fn(),
    ...(clock ? { __clock: { freeze: (on) => freezes.push(on), now: () => '10:40' } } : {}),
  };
  const press = (key) =>
    (listeners.keydown || []).forEach((fn) =>
      fn({ key, target: doc.activeElement, isTrusted: true, stopPropagation() {}, preventDefault() {} })
    );
  return { win, doc, events, freezes, clicks, press };
}

const tour = {
  id: 'sample',
  aliases: ['old-sample'],
  title: 'Sample',
  locales: ['en', 'zh-TW'],
  steps: [
    { route: '/', page: 'Home', advanceOn: 'next', prompts: [{ target: 'home-stats', label: 'Numbers', kind: 'callout', text: 'Numbers.' }] },
  ],
  end: { title: 'Done', text: 'Done.' },
};

test('Escape never ends a tour, whatever has the focus; only Leave tour does', () => {
  const { win, doc, press } = page();
  const runner = createTourRunner({ tours: [tour], win, basePath: '/base/' });
  assert.equal(runner.start('sample'), true);
  for (const focus of [doc.body, element('button')]) {
    doc.activeElement = focus;
    press('Escape');
    press('Escape');
    assert.ok(runner.current(), 'the tour is still running after Escape');
  }
  runner.stop();
  assert.equal(runner.current(), null);
});

test('the demo clock stands still while a tour runs and runs again when it ends', () => {
  const { win, freezes, events } = page();
  const runner = createTourRunner({ tours: [tour], win, basePath: '/base/' });
  runner.start('sample');
  assert.deepEqual(freezes, [true]);
  assert.equal(events.find((e) => e.type === 'senditgo-tour')?.detail.type, 'start');
  runner.stop();
  assert.deepEqual(freezes, [true, false]);
  assert.equal(events.at(-1).detail.type, 'stop');
  // A build without the hook: the tour still runs, and says so.
  assert.equal(freezeDemoClock({}, true), false);
});

test('the tour never presses the theme switch (it follows the visitor’s theme)', () => {
  const { win, doc } = page({ frames: 2 });
  let pressed = 0;
  const toggle = element('button');
  toggle.click = () => { pressed += 1; };
  toggle.getBoundingClientRect = () => ({ left: 10, top: 10, width: 32, height: 32 });
  doc.querySelectorAll = (selector) => (selector.includes('theme-toggle') ? [toggle] : []);
  html(doc).setAttribute('data-theme', 'dark');
  const runner = createTourRunner({ tours: [tour], win, basePath: '/base/', theme: 'light' });
  runner.start('sample');
  assert.equal(pressed, 0);
  assert.equal(doc.documentElement.getAttribute('data-theme'), 'dark');
  runner.stop();
});
const html = (doc) => doc.documentElement;

test('an old tour id keeps working', () => {
  assert.equal(findTour([tour], 'old-sample'), tour);
  assert.equal(findTour([tour], 'sample'), tour);
  assert.equal(findTour([tour], 'missing'), null);
});

test('the page keeps the reader’s language when an in-app link drops it', () => {
  const { win, events } = page({ search: '?tour=sample' });
  assert.equal(keepPageLanguage(win, 'zh-TW'), true);
  assert.equal(new URLSearchParams(win.location.search).get('lang'), 'zh-TW');
  assert.equal(events.at(-1).type, 'popstate');
  // Already there, or nothing to keep: nothing happens.
  assert.equal(keepPageLanguage(win, 'zh-TW'), false);
  assert.equal(keepPageLanguage(win, null), false);
});
