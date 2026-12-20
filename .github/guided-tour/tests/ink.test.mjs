// The optional note tool: the loader in index.js, the tab flag, the copied note and the tour guard's exemption.
// Negative controls: each group was run once against a deliberately broken build and failed (see the change notes).
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';

import { installGuard, setToolRoot, inToolRoot, splitParam, toolBoxes, toolHasFocus } from '../src/guard.js';
import {
  composeNote, componentAt, describeMark, pagePath, pageLocale, releaseOf, snapshot, themeOf, unmount, WORDS,
} from '../src/ink.js';

// ---------------------------------------------------------------- loader

// index.js imports './ink.js' only when the tool is on. Swap that one import for a stub that counts.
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
  assert.equal(storage.data.get('sg-ink'), 'on');
  assert.equal(win.replaced.length, 1);
  assert.equal(win.replaced[0].url, '/senditgo-carrier-demo/run-management/order-status/?step=2&lang=zh-TW&q=a%20b+c#x');
  assert.deepEqual(win.replaced[0].state, { usr: null, key: 'k1', idx: 0 }, 'router state is kept');
});

test('loader: the tab flag alone keeps it on after the switch has left the address', async () => {
  const { win, imported } = await loadEntry('remembered', { storage: memoryStorage({ 'sg-ink': 'on' }) });
  assert.equal(imported, 1);
  assert.deepEqual(win.replaced, []);
});

test('loader: ?ink=false keeps Feedback off in this tab after the switch leaves the address', async () => {
  const { win, storage, imported } = await loadEntry('false', { search: '?ink=false', storage: memoryStorage({ 'sg-ink': 'on' }) });
  assert.equal(imported, 0);
  assert.equal(storage.data.get('sg-ink'), 'off');
  assert.equal((await loadEntry('still-off', { storage })).imported, 0);
  assert.equal(win.replaced[0].url, '/senditgo-carrier-demo/run-management/order-status/');
});

test('loader: blocked storage means off, silently', async () => {
  const { imported, win } = await loadEntry('blocked', { search: '?ink=true', blocked: true });
  assert.equal(imported, 0);
  assert.equal(win.mounted, undefined);
  assert.equal(win.replaced.length, 1, 'the switch still leaves the address');
});

test('switch: a reload after Turn off stays off even if the old address still asks for it; a new visit turns it on', async () => {
  const { entry } = await loadEntry('api', {});
  const reload = fakeWindow({ search: '?ink=true', navType: 'reload', storage: memoryStorage({ 'sg-ink': 'off' }) });
  assert.equal(entry.noteToolOn(reload.win), false);
  assert.equal(reload.storage.data.get('sg-ink'), 'off');
  const visit = fakeWindow({ search: '?ink=true', navType: 'navigate', storage: memoryStorage({ 'sg-ink': 'off' }) });
  assert.equal(entry.noteToolOn(visit.win), true);
});

test('Turn off remembers off for the tab and strips a switch left in the address', () => {
  const { win, storage } = fakeWindow({ search: '?tour=roster&ink=true' });
  unmount(win, true);
  assert.equal(storage.data.get('sg-ink'), 'off');
  assert.equal(win.location.search, '?tour=roster');
});

test('Turn off also strips an encoded switch key and keeps the rest, the hash and the router state', () => {
  const { win } = fakeWindow({ search: '?%69nk=true&x=ok', hash: '#keep' });
  unmount(win, true);
  assert.equal(win.replaced.length, 1);
  assert.equal(win.replaced[0].url, '/senditgo-carrier-demo/run-management/order-status/?x=ok#keep');
  assert.deepEqual(win.replaced[0].state, { usr: null, key: 'k1', idx: 0 });
  const plain = fakeWindow({ search: '?x=ok' });
  unmount(plain.win, true);
  assert.equal(plain.win.replaced.length, 0, 'no switch: the address is left alone');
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

// ---------------------------------------------------------------- the note

// A tiny element tree: real child nodes, so a name can only come from text a person would see.
const text = (value) => ({ nodeType: 3, nodeValue: value });
function node({ testid = null, aria = null, tag = 'div', editable = false, hidden = false, display = 'block', opacity = '1', size = [120, 24],
  value, children = [], labels = null, inTour = false } = {}) {
  const n = {
    nodeType: 1,
    tag,
    parent: null,
    childNodes: children,
    labels,
    isContentEditable: editable,
    style: { display, visibility: 'visible', opacity },
    get parentElement() {
      return n.parent;
    },
    getAttribute: (name) => (name === 'data-testid' ? testid : name === 'aria-label' ? aria : null),
    getBoundingClientRect: () => ({ width: size[0], height: size[1] }),
    matches(css) {
      const parts = css.split(',').map((part) => part.trim());
      if (parts.includes(tag)) return true;
      if (editable && parts.some((part) => part.startsWith('[contenteditable]'))) return true;
      if (hidden && parts.includes('[hidden]')) return true;
      return false;
    },
    closest(css) {
      if (css === '.sgt-root') return inTour ? n : n.parent?.closest(css) || null;
      if (css === '[data-testid]') return testid ? n : n.parent?.closest(css) || null;
      return null;
    },
    get textContent() {
      return children.map((child) => (child.nodeType === 3 ? child.nodeValue : child.textContent)).join('');
    },
  };
  for (const child of children) if (child.nodeType === 1) child.parent = n;
  if (value !== undefined)
    Object.defineProperty(n, 'value', { get() { throw new Error('a typed value was read'); } });
  return n;
}

function fullWindow({ search = '?tour=order-status&step=3&lang=zh-TW&ink=true&token=pk.eyJabc.def&q=secret', hash = '#frag', theme = 'dark', stack = [] } = {}) {
  const scripts = [
    { getAttribute: () => '/senditgo-carrier-demo/map-config.js' },
    { getAttribute: () => '/senditgo-carrier-demo/assets/index-B9c7yWHQ.js' },
  ];
  const doc = {
    documentElement: { getAttribute: (n) => (n === 'lang' ? 'zh-TW' : n === 'data-theme' ? theme : null) },
    body: {},
    querySelectorAll: (css) => (css === 'script[src]' ? scripts : []),
    elementsFromPoint: () => stack,
    defaultView: { getComputedStyle: (n) => n.style || { display: 'block', visibility: 'visible' } },
  };
  return {
    document: doc,
    location: { pathname: '/senditgo-carrier-demo/run-management/order-status/', search, hash },
    innerWidth: 1280,
    innerHeight: 800,
    getComputedStyle: () => ({ backgroundColor: 'rgba(0, 0, 0, 0)' }),
  };
}

test('note: every field is there, labels in English, the feedback exactly as typed', () => {
  const win = fullWindow();
  const typed = '  The <b>Assign</b> label is cut off\nsecond line ';
  const text = snapshot(win, { x: 120, y: 340, w: 200, h: 60 }, 'os-row-S0170024 · "S0170024"', typed, new Date('2026-12-20T05:07:42Z'));
  const lines = text.split('\n');
  assert.deepEqual(lines.slice(0, 9), [
    'Page: /senditgo-carrier-demo/run-management/order-status/?tour=order-status&step=3&lang=zh-TW',
    'Language: zh-TW',
    'Theme: dark',
    'Window: 1280 × 800',
    'Marked: area x 120, y 340, width 200, height 60 (CSS px)',
    'Component: os-row-S0170024 · "S0170024"',
    'Demo release: index-B9c7yWHQ.js',
    'Time: 2026-12-20T05:07Z',
    'Feedback:',
  ]);
  assert.ok(text.endsWith(`Feedback:\n${typed}`), 'the feedback is copied as typed');
  for (const leak of ['ink', 'token', 'pk.', 'secret', '#frag']) assert.ok(!lines[0].includes(leak), `page field leaks ${leak}`);
});

test('note: spot and whole screen read plainly', () => {
  assert.equal(describeMark({ x: 5, y: 9 }), 'spot x 5, y 9 (CSS px)');
  assert.equal(describeMark(null), 'whole screen');
  assert.match(composeNote({ page: '/', language: 'en', theme: 'light', width: 1, height: 2, mark: null, component: '', release: 'x', text: 'n' }), /Component: unknown/);
});

test('page field: only tour, step and lang survive, and only when they look like what they are', () => {
  const at = (search) => pagePath({ pathname: '/p/', search, hash: '#h' });
  assert.equal(at('?tour=roster&step=2&lang=en&ink=true&access_token=abc'), '/p/?tour=roster&step=2&lang=en');
  assert.equal(at('?tour=%3Cimg%20src%3Dx%3E&step=1;alert(1)&lang=%22%3E'), '/p/');
  assert.equal(at('?tour=pk.eyJ1Ijoi.abc'), '/p/', 'a token-like value is dropped');
  assert.equal(at('?tour=sk_test_51Hx0abcDEF&step=2'), '/p/?step=2', 'a word-shaped secret in tour is dropped');
  assert.equal(at('?tour=not-a-tour'), '/p/', 'only real tour ids are kept');
  assert.equal(pagePath({ pathname: '/p/', search: '?tour=old-id' }, new Set(['old-id'])), '/p/?tour=old-id', 'an alias a tour answers to is kept');
  assert.equal(at(''), '/p/');
});

test('language and theme: the attribute the demo sets wins; the background decides only without it', () => {
  const doc = (lang, theme) => ({ documentElement: { getAttribute: (n) => (n === 'lang' ? lang : n === 'data-theme' ? theme : null) }, body: {} });
  assert.equal(pageLocale(doc('zh-TW'), ''), 'zh-TW');
  assert.equal(pageLocale(doc(''), '?lang=zh-TW'), 'zh-TW');
  assert.equal(pageLocale(doc('en'), ''), 'en');
  const bg = (colour) => ({ getComputedStyle: (n) => ({ backgroundColor: n === 'body' ? colour : 'rgba(0, 0, 0, 0)' }) });
  const d = doc('en', null);
  d.body = 'body';
  assert.equal(themeOf(doc('en', 'dark'), bg('rgb(255, 255, 255)')), 'dark', 'attribute beats background');
  assert.equal(themeOf(doc('en', 'light'), bg('rgb(10, 20, 40)')), 'light');
  assert.equal(themeOf(d, bg('rgb(255, 255, 255)')), 'light', 'fallback: bright background');
  assert.equal(themeOf(d, bg('rgb(13, 31, 60)')), 'dark', 'fallback: dark background');
});

test('release: the file name of the app bundle only', () => {
  assert.equal(releaseOf(fullWindow().document), 'index-B9c7yWHQ.js');
  assert.equal(releaseOf({ querySelectorAll: () => [] }), 'unknown');
});

const at = (stack, skip = { contains: () => false }) => componentAt(fullWindow({ stack }).document, { x: 1, y: 1 }, skip);

test('component: the safe id of the nearest data-testid under the mark, skipping the tool and the tour', () => {
  const tool = node();
  const toolRoot = { contains: (n) => n === tool };
  const tip = node({ testid: 'sgt-tip', inTour: true, children: [text('Next')] });
  const field = node({ testid: 'os-search', aria: 'Search orders', tag: 'input', value: 'private text' });
  assert.equal(at([tool, tip, field], toolRoot), 'os-search', 'no label, no typed value');

  const row = node({ testid: 'os-row-S0170024', children: [text('  S0170024 ')] });
  const inner = node({ children: [text('x')] });
  row.childNodes.push(inner);
  inner.parent = row;
  assert.equal(at([inner]), 'os-row', 'the record id is left out');
  assert.equal(at([node({ testid: 'stop-lock-48214-s3' })]), 'stop-lock');
  assert.equal(at([node({ testid: 'om-board', children: [text('x'.repeat(200))] })]), 'om-board');
  assert.equal(at([node({ testid: 'notes', editable: true, children: [text('typed words')] })]), 'notes');
  assert.equal(at([node({ testid: 'Driver-Liam' })]), 'unknown', 'an id that starts with a name gives nothing');
  assert.equal(at([node()]), 'unknown');
  assert.equal(componentAt(fullWindow({ stack: [] }).document, null, toolRoot), 'unknown');
});

test('component: no label, text or value of the page reaches the copied text (call site)', () => {
  // The reviewer's case: a marked control whose accessible label carries an email address and a name.
  const profile = node({ testid: 'profile-button', aria: 'Demo User example@example.test', tag: 'button', children: [text('Liam Wilson')] });
  const label = node({ tag: 'label', children: [text('SECRET_LABEL')] });
  const field = node({ testid: 'ref-field', tag: 'input', value: 'SECRET_VALUE', labels: [label] });
  for (const [stack, id] of [[[profile], 'profile-button'], [[field], 'ref-field']]) {
    const win = fullWindow({ stack });
    const component = componentAt(win.document, { x: 1, y: 1 }, { contains: () => false });
    assert.equal(component, id);
    const copied = snapshot(win, { x: 1, y: 1 }, component, 'harmless feedback');
    assert.doesNotMatch(copied, /@|example\.test|Demo User|Liam|SECRET/, copied);
  }
});

test('words: the tool speaks English and Taiwan Chinese, with the same keys', () => {
  assert.deepEqual(Object.keys(WORDS['zh-TW']).sort(), Object.keys(WORDS.en).sort());
  assert.equal(WORDS.en.title, 'Submit feedback');
  assert.equal(WORDS.en.submit, 'Submit feedback');
  assert.equal(WORDS.en.tab, 'Feedback');
  assert.equal(WORDS.en.off, 'Done');
  assert.equal(WORDS.en.copy, 'Copy feedback');
  assert.equal(WORDS.en.placeholder, 'What got in your way?');
  assert.equal(WORDS.en.cantSend, "Can't send from here. Copy it and paste it to your SenditGo contact.");
  assert.equal(WORDS.en.saved('r1'), 'Thanks, feedback sent. · r1');
  assert.equal(WORDS.en.privacy, "Your feedback goes to the SenditGo team. Please don't include personal details.");
  assert.equal(WORDS['zh-TW'].title, '提交意見回饋');
  assert.equal(WORDS['zh-TW'].tab, '意見回饋');
  assert.equal(WORDS['zh-TW'].off, '完成');
  assert.equal(WORDS['zh-TW'].copy, '複製意見回饋');
  assert.equal(WORDS['zh-TW'].placeholder, '哪裡讓你卡住？');
  assert.equal(WORDS['zh-TW'].cantSend, '這裡無法直接送出，請複製後貼給你的 SenditGo 聯絡人。');
  assert.ok(WORDS['zh-TW'].saved('r1').startsWith('已送出，謝謝你的回饋。'));
  assert.equal(WORDS['zh-TW'].privacy, '你的意見會送給 SenditGo 團隊，請勿填寫個人資料。');
  // The word "flag" (標記) is gone from everything a visitor reads.
  const sample = { title: 'T', step: 2, total: 9, path: '/p/', x: 1, y: 2, w: 3, h: 4 };
  for (const locale of ['en', 'zh-TW'])
    for (const [key, value] of Object.entries(WORDS[locale])) {
      const shown = typeof value === 'function' ? value(key === 'about' ? sample : key.startsWith('marked') ? sample : 'x') : value;
      assert.doesNotMatch(shown, /flag|標記|備註|\bnote\b/i, `${locale}.${key}: ${shown}`);
    }
  // No Simplified-only characters slipped in.
  for (const [key, value] of Object.entries(WORDS['zh-TW']))
    if (typeof value === 'string') assert.doesNotMatch(value, /[这个复记标设关闭输择画区发储时键]/, key);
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

// ---------------------------------------------------------------- what leaves the page

test('outbound: no network call in the tool; the only way out is a save function the opening window hands the page', async () => {
  const { readFileSync } = await import('node:fs');
  const source = readFileSync(new URL('../src/ink.js', import.meta.url), 'utf8').replace(/^\s*\/\/.*$/gm, '');
  for (const word of ['fetch(', 'XMLHttpRequest', 'sendBeacon', 'WebSocket', 'EventSource', 'importScripts', 'http://', 'https://', 'localStorage'])
    assert.ok(!source.includes(word), `ink.js mentions ${word}`);
  const uses = source.match(/__sgtSave/g) || [];
  assert.equal(uses.length, 2, 'read once to test it, once to keep it');
  assert.match(source, /typeof win\.__sgtSave === 'function' \? win\.__sgtSave : null/);
});

test('words: the save lines read plainly in both languages and carry the receipt or the reason', () => {
  for (const locale of ['en', 'zh-TW']) {
    const W = WORDS[locale];
    assert.ok(W.saved('a1b2').includes('a1b2'));
    assert.ok(W.kept('c3d4').includes('c3d4'));
    assert.ok(W.unsaved('too long').includes('too long'));
    assert.ok(!W.unsaved('').includes('undefined'));
    assert.equal(typeof W.submit, 'string');
    assert.equal(typeof W.quietSave, 'string');
  }
});
