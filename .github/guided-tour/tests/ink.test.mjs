// Feedback: the loader in index.js, legacy links and the tour guard's exemption.
// Negative controls: each group was run once against a deliberately broken build and failed (see the change notes).
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';

import { installGuard, setToolRoot, inToolRoot, splitParam, toolBoxes, toolHasFocus } from '../src/guard.js';

// ---------------------------------------------------------------- loader

// Count the actual loader import and mount.
const STUB = 'test-stub:note-tool';
const loads = [];
registerHooks({
  resolve(specifier, context, next) {
    if (specifier === './ink.js' && String(context.parentURL).includes('/src/index.js')) {
      loads.push(context.parentURL);
      return { url: STUB, shortCircuit: true };
    }
    return next(specifier, context);
  },
  load(url, context, next) {
    if (url === STUB)
      return { format: 'module', shortCircuit: true, source: 'export function mount(win) { win.mounted = (win.mounted || 0) + 1; }' };
    return next(url, context);
  },
});

function memoryStorage(initial = {}) {
  const data = new Map(Object.entries(initial));
  const writes = [];
  return {
    writes,
    data,
    getItem: (k) => (data.has(k) ? data.get(k) : null),
    setItem: (k, v) => { writes.push(['set', k, String(v)]); data.set(k, String(v)); },
    removeItem: (k) => { writes.push(['remove', k]); data.delete(k); },
  };
}

function fakeWindow({ search = '', hash = '', storage = memoryStorage(), navType = 'navigate', blocked = false } = {}) {
  const replaced = [];
  const location = { pathname: '/senditgo-carrier-demo/run-management/order-status/', search, hash };
  const doc = {
    documentElement: { lang: 'en', getAttribute: (n) => (n === 'lang' ? 'en' : null) },
    readyState: 'complete',
    head: { appendChild() {} },
    querySelector: () => ({}), // the tour stylesheet link is already there
    createElement: () => ({ setAttribute() {} }),
    addEventListener() {},
  };
  const win = {
    document: doc,
    location,
    replaced,
    history: {
      state: { usr: null, key: 'k1', idx: 0 },
      replaceState(state, _title, url) {
        replaced.push({ state, url });
        const u = new URL(url, 'http://x');
        location.pathname = u.pathname;
        location.search = u.search;
        location.hash = u.hash;
      },
    },
    performance: { getEntriesByType: () => [{ type: navType }] },
    URLSearchParams,
  };
  Object.defineProperty(win, 'sessionStorage', {
    get() {
      if (blocked) throw new Error('storage blocked');
      return storage;
    },
  });
  return { win, doc, storage };
}

async function loadEntry(name, options) {
  const { win, doc, storage } = fakeWindow(options);
  const saved = { window: globalThis.window, document: globalThis.document };
  globalThis.window = win;
  globalThis.document = doc;
  const before = loads.length;
  try {
    const entry = await import(`../src/index.js?case=${name}`);
    await new Promise((done) => setTimeout(done, 30));
    return { entry, win, storage, imported: loads.length - before };
  } finally {
    globalThis.window = saved.window;
    globalThis.document = saved.document;
  }
}

test('loader: a plain link mounts Feedback without writing storage or changing the address', async () => {
  const { win, storage, imported } = await loadEntry('absent', {});
  assert.equal(imported, 1);
  assert.equal(win.mounted, 1);
  assert.deepEqual(storage.writes, []);
  assert.deepEqual(win.replaced, []);
});

test('loader: ?ink=true imports and mounts the tool and takes only the switch out of the address', async () => {
  const { win, storage, imported } = await loadEntry('on', { search: '?step=2&ink=true&lang=zh-TW&q=a%20b+c', hash: '#x' });
  assert.equal(imported, 1);
  assert.equal(win.mounted, 1);
  assert.deepEqual(storage.writes, []);
  assert.equal(win.replaced.length, 1);
  assert.equal(win.replaced[0].url, '/senditgo-carrier-demo/run-management/order-status/?step=2&lang=zh-TW&q=a%20b+c#x');
  assert.deepEqual(win.replaced[0].state, { usr: null, key: 'k1', idx: 0 }, 'router state is kept');
});

for (const [name, options] of [
  ['old opt-out', { storage: memoryStorage({ 'sg-ink': 'off' }), navType: 'reload' }],
  ['legacy false link', { search: '?ink=false' }],
  ['old opt-out and true link', { search: '?ink=true', storage: memoryStorage({ 'sg-ink': 'off' }), navType: 'reload' }],
  ['blocked storage', { blocked: true }],
]) {
  test(`loader: Feedback stays available with ${name}`, async () => {
    const { win, storage, imported } = await loadEntry(name, options);
    assert.equal(imported, 1);
    assert.equal(win.mounted, 1);
    assert.deepEqual(storage.writes, []);
    assert.equal(win.location.search, '');
  });
}

test('loader: removes an encoded legacy switch and preserves the hash and router state', async () => {
  const { win } = await loadEntry('encoded', { search: '?%69nk=false&x=ok', hash: '#keep' });
  assert.equal(win.replaced.length, 1);
  assert.equal(win.replaced[0].url, '/senditgo-carrier-demo/run-management/order-status/?x=ok#keep');
  assert.deepEqual(win.replaced[0].state, { usr: null, key: 'k1', idx: 0 });
});

test('switch split: keys are compared decoded, every other part stays as written', () => {
  assert.deepEqual(splitParam('?a=1&%69nk=true&b=%20c+d', 'ink'), { value: 'true', query: '?a=1&b=%20c+d' });
  assert.deepEqual(splitParam('?ink', 'ink'), { value: '', query: '' });
  assert.deepEqual(splitParam('?a=%E0%A4%A', 'ink'), { value: null, query: '?a=%E0%A4%A' });
  assert.deepEqual(splitParam('', 'ink'), { value: null, query: '' });
});

test('dimming: with no tool mounted there is nothing to leave undimmed', () => {
  setToolRoot(null);
  assert.deepEqual(toolBoxes(), []);
  const box = { getBoundingClientRect: () => ({ left: 0, top: 10, width: 26, height: 170 }) };
  const empty = { getBoundingClientRect: () => ({ left: 0, top: 0, width: 0, height: 0 }) };
  setToolRoot({ isConnected: true, contains: () => false, querySelectorAll: (css) => (css === '[data-undim]' ? [box, empty] : []) });
  try {
    assert.equal(toolBoxes().length, 1, 'only shown boxes');
  } finally {
    setToolRoot(null);
  }
});

// ---------------------------------------------------------------- the tour guard

function guardFixture({ placementBar = false } = {}) {
  const listeners = {};
  const win = {
    addEventListener: (name, fn) => { listeners[name] = fn; },
    getComputedStyle: () => ({ visibility: 'visible' }),
  };
  const doc = {
    activeElement: null,
    querySelector: (css) => (placementBar && css.includes('om-placement-bar') ? {} : null),
    querySelectorAll: () => [],
  };
  const tourRoot = { hasAttribute: () => false, querySelector: () => null, querySelectorAll: () => [], contains: () => false };
  const state = { root: tourRoot, tour: { steps: [{ advanceOn: 'click' }] }, index: 0 };
  let reminded = 0;
  installGuard(win, doc, () => state, () => null, () => { reminded += 1; });
  const element = (lookalike = false) => ({
    nodeType: 1,
    closest: (css) => (lookalike && css.includes('data-ink-root') ? {} : null),
    matches: () => false,
  });
  function send(target, type = 'click', key) {
    let blocked = false;
    listeners[type]({ target, type, key, isTrusted: true, preventDefault() { blocked = true; }, stopImmediatePropagation() {} });
    return blocked;
  }
  return { send, element, doc, reminded: () => reminded };
}

test('guard: inside the mounted tool everything passes, outside it stays held', () => {
  const g = guardFixture();
  const inside = g.element();
  const demo = g.element();
  const tool = { isConnected: true, contains: (n) => n === inside };
  setToolRoot(tool);
  try {
    for (const type of ['pointerdown', 'mousedown', 'click', 'dblclick']) assert.equal(g.send(inside, type), false, type);
    for (const key of ['Enter', ' ', 'Tab', 'Escape', 'ArrowDown', 'a']) assert.equal(g.send(inside, 'keydown', key), false, key);
    assert.equal(g.reminded(), 0, 'the tool never triggers a tour reminder');
    assert.equal(g.send(demo, 'click'), true, 'a demo click is still held');
    assert.equal(g.reminded(), 1);
  } finally {
    setToolRoot(null);
  }
});

test('guard: a lookalike attribute, a removed tool or no tool gets no exemption', () => {
  const g = guardFixture();
  const lookalike = g.element(true);
  assert.equal(g.send(lookalike, 'click'), true, 'data-ink-root on a demo element is not the tool');
  const inside = g.element();
  const tool = { isConnected: false, contains: (n) => n === inside };
  setToolRoot(tool);
  try {
    assert.equal(g.send(inside, 'click'), true, 'a detached tool root exempts nothing');
  } finally {
    setToolRoot(null);
  }
  assert.equal(g.send(inside, 'click'), true, 'no tool mounted: unchanged tour behaviour');
  assert.equal(inToolRoot(window_like()), false);
});
const window_like = () => ({ nodeType: undefined });

test('guard: the exemption comes first, also while the map placement bar holds the page', () => {
  const g = guardFixture({ placementBar: true });
  const inside = g.element();
  const demo = g.element();
  setToolRoot({ isConnected: true, contains: (n) => n === inside });
  try {
    assert.equal(g.send(inside, 'click'), false);
    assert.equal(g.send(inside, 'keydown', 'Enter'), false);
    assert.equal(g.send(demo, 'click'), true, 'the placement bar still holds demo clicks');
  } finally {
    setToolRoot(null);
  }
});

test('focus: the tour can tell when the keyboard is in the tool', () => {
  const inside = { nodeType: 1 };
  setToolRoot({ isConnected: true, contains: (n) => n === inside });
  try {
    assert.equal(toolHasFocus({ activeElement: inside }), true);
    assert.equal(toolHasFocus({ activeElement: { nodeType: 1 } }), false);
    assert.equal(toolHasFocus({ activeElement: null }), false);
  } finally {
    setToolRoot(null);
  }
});
