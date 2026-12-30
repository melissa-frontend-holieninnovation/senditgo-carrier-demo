// Feedback on a running web page: several marks in one feedback, and one report for a whole task.
// It looks and speaks like the Carrier demo's tool. It takes no pictures and reads no fields, only the names of the parts a person marks.
import * as site from './site.js';
import { createSender, tooMany } from './send.js';
import { STYLE } from './style.js';
import { NOTICE, detect, readFacts } from './facts.js';
import { watchFaults } from './faults.js';
import { createCare } from './care.js';
import { createTip } from './tip.js';
import { WHO_WORDS, createWho, fromLine, isTest, signed } from './who.js';
import {
  MARKS_MAX, REASONS, REFUSED, RESULTS, WORDS, clip, composeNote, composeReport, localeOf, missedSteps, nameOfMark, nextNumber, refusal, reportFile, safeName, safePath, visit,
} from './core.js';

// A site may also name its parts itself, add lines about a guided tour, and keep the panel clear of that tour: see the calls to `site.` below.
const { BASE, FLOWS, SECTIONS } = site;
const KEY = `sgn-feedback-2:${BASE}`;
const PART = 'a,button,h1,h2,h3,h4,p,li,dt,dd,img,video,input,textarea,select,label,summary,figcaption,[role=button],[role=tab],[data-testid]';
const doc = document;
const root = doc.createElement('div');

const h = (tag, props = {}, ...children) => {
  const node = doc.createElement(tag);
  for (const [name, value] of Object.entries(props)) {
    if (name.startsWith('on')) node.addEventListener(name.slice(2), value);
    else if (name in node && name !== 'list') node[name] = value;
    else node.setAttribute(name, value);
  }
  node.append(...children.filter(child => child !== null && child !== undefined && child !== false));
  return node;
};
const button = (text, click, props = {}) => h('button', { type: 'button', className: 'sgn-btn', textContent: text, onclick: click, ...props });
const uuid = () => crypto.randomUUID();
const locale = () => site.language?.() ?? localeOf(new URLSearchParams(location.search).get('lang') || doc.documentElement.lang);
const W = () => WORDS[locale()];
const theme = () => (doc.documentElement.dataset.theme === 'dark' ? 'dark' : 'light');

// ---------------------------------------------------------------- what is kept, in this browser only

const fresh = () => ({ text: '', marks: [], between: false, reason: '' });
let state = { draft: fresh(), flow: null };
let stores = true;
/** Closed by the reader: for this visit of the page only. Nothing about it is written down. */
let shutHere = false;
try {
  const kept = JSON.parse(localStorage.getItem(KEY) || 'null');
  if (kept?.draft) {
    // Kept before a page had one path only: a saved flow goes on at the same step.
    for (const item of [...kept.draft.marks, ...(kept.flow?.steps ?? []), ...(kept.flow?.flags ?? []).flatMap(flag => flag.marks)]) if (item.path) item.path = safePath(item.path);
    state = { draft: kept.draft, flow: kept.flow ?? null };
  }
} catch { stores = false; }
const empty = () => !state.draft.text.trim() && !state.draft.marks.length;
const save = () => {
  // Nothing stays in this browser but a feedback that is not sent yet.
  try {
    if (state.flow || state.draft.text || state.draft.marks.length) localStorage.setItem(KEY, JSON.stringify(state)); else localStorage.removeItem(KEY);
    stores = true;
  } catch { stores = false; }
};

if (empty() && !state.flow) save(); // an earlier version left an empty note behind

// ---------------------------------------------------------------- where the reader is

const pageHeight = () => Math.max(1, doc.documentElement.scrollHeight - innerHeight);
function place() {
  const full = location.pathname.replace(/\/index\.html$/, '/');
  const rest = full.startsWith(BASE) ? full.slice(BASE.length).replace(/\/$/, '') : full;
  const path = safePath(location.pathname);
  if (rest || !SECTIONS.length) return { path, screen: site.pageName(rest) || safeName(rest.split('/').pop()) || 'Page' };
  let screen = SECTIONS[0][1];
  let nearest = -Infinity;
  for (const [selector, name] of SECTIONS) {
    const node = doc.querySelector(selector);
    // The footer waits unseen behind the whole page, so only what can be seen counts.
    if (!node?.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    const { top } = node.getBoundingClientRect();
    // It is uncovered from below: until then the section before it is what the reader sees.
    if (name === SECTIONS.at(-1)[1] && doc.querySelector(SECTIONS.at(-2)?.[0])?.getBoundingClientRect().bottom > innerHeight / 2) continue;
    if (top <= innerHeight / 2 && top >= nearest) { nearest = top; screen = name; }
  }
  // The end of the page belongs to the last section, however short it is.
  if (scrollY >= pageHeight() - 4) screen = SECTIONS.at(-1)[1];
  return { path, screen };
}
/** The version of the page, asked for at the start so that it is known without a connection too. */
let version = '';
Promise.resolve(site.version?.()).then((found) => { version = found || ''; }).catch(() => {});
const bundleName = () => [...doc.querySelectorAll('script[src],link[rel=modulepreload]')].map(node => /assets\/(index-[\w-]+)\.js/.exec(node.src || node.href)?.[1]).find(Boolean) ?? '';
const aboutNow = () => ({ part: site.part?.() ?? site.SITE, version: version || bundleName(), language: locale(), theme: theme(), path: site.address?.() });
const factsNow = () => readFacts(window, aboutNow());
const context = () => {
  const { path, screen } = place();
  return {
    page: path, section: screen, lines: site.lines?.(empty() ? undefined : state.draft.about) ?? [], language: locale(), theme: theme(), width: innerWidth, height: innerHeight, release: bundleName() || version || 'unknown', time: `${new Date().toISOString().slice(0, 16)}Z`,
    ...(({ browser, browserVersion, device }) => ({ system: `${browser} ${browserVersion}`, device }))(detect({ ua: navigator.userAgent, touch: navigator.maxTouchPoints, short: Math.min(screen_.width, screen_.height) })),
  };
};
const screen_ = window.screen;

// ---------------------------------------------------------------- the part under a point

const opacity = (node) => {
  let all = 1;
  for (let at = node; at && at !== doc.body; at = at.parentElement) all *= +getComputedStyle(at).opacity;
  return all;
};
const solid = (node) => {
  if (node.matches('video,img')) return true;
  const alpha = /rgba\(.*,\s*([\d.]+)\)$/.exec(getComputedStyle(node).backgroundColor);
  return getComputedStyle(node).backgroundColor !== 'transparent' && (!alpha || +alpha[1] > 0.9);
};
const skipped = node => root.contains(node) || node.matches('canvas,html,body') || Boolean(site.IGNORE && node.closest(site.IGNORE));
/** Walks down from the top, as the eye does: the first visible part, or else the plain spot and the film behind it. */
function partAt(x, y) {
  let film = null;
  for (const node of doc.elementsFromPoint(x, y)) {
    if (skipped(node)) continue;
    if (opacity(node) < 0.2) continue;
    const part = node.closest(PART);
    if (part) {
      const box = part.getBoundingClientRect();
      if (box.width * box.height < innerWidth * innerHeight * 0.55 && box.width > 5 && box.height > 5) return { part };
    }
    if (node.matches('video')) film = node;
    if (solid(node)) break;
  }
  return { film };
}
function selectorOf(node) {
  const steps = [];
  for (let at = node; at && at !== doc.body && steps.length < 9; at = at.parentElement) {
    if (at.id && !/\d{3,}|^:/.test(at.id)) { steps.unshift(`#${CSS.escape(at.id)}`); break; }
    const own = at.dataset.testid;
    if (/^[a-z][a-z-]*$/.test(own ?? '') && doc.querySelectorAll(`[data-testid="${own}"]`).length === 1) { steps.unshift(`[data-testid="${own}"]`); break; }
    const same = [...at.parentElement.children].filter(other => other.tagName === at.tagName);
    steps.unshift(at.tagName.toLowerCase() + (same.length > 1 ? `:nth-of-type(${same.indexOf(at) + 1})` : ''));
  }
  return steps.join(' > ');
}
const kindOf = node => (node.matches('h1,h2,h3,h4') ? 'heading' : node.matches('button,summary,[role=button],[role=tab]') ? 'button' : node.matches('a') ? 'link'
  : node.matches('input,textarea,select,label') ? 'field' : node.matches('video') ? 'film' : node.matches('img') ? 'picture' : node.matches('p,li,dt,dd,figcaption') ? 'text' : 'part');
/** A part's own words, never those of a form. */
const nameOf = (node, max) => (site.partId || node.closest('form,[contenteditable],input,textarea,select') ? '' : safeName(node.getAttribute('aria-label') || node.getAttribute('alt') || (node.matches('video') ? '' : node.innerText), max));
const filmOf = node => (node?.currentSrc ? `${node.currentSrc.split('/').pop().split('?')[0]} at ${node.currentTime.toFixed(1)} s` : '');

/** Scrolled out of a list or a drawer: the part is still there, but nobody can see it. */
function cutOff(node, x, y) {
  for (let at = node?.parentElement; at && at !== doc.body; at = at.parentElement) {
    if (getComputedStyle(at).overflow === 'visible') continue;
    const box = at.getBoundingClientRect();
    if (box.width && (x < box.left || x > box.right || y < box.top || y > box.bottom)) return true;
  }
  return false;
}
/** The element each mark belongs to: marks move with it, and hide when it is gone. */
const owners = new WeakMap();
function ownerOf(mark) {
  let node = owners.get(mark);
  if (!node?.isConnected && mark.anchor) {
    try { node = doc.querySelector(mark.anchor); } catch { node = null; }
    if (node) owners.set(mark, node);
  }
  return node?.isConnected ? node : null;
}
function makeMark(kind, box, node, film) {
  const { path, screen } = place();
  const owner = node ?? doc.elementsFromPoint(box.x + (box.w ?? 0) / 2, box.y + (box.h ?? 0) / 2).find(at => !skipped(at) && opacity(at) >= 0.2) ?? null;
  const from = owner?.getBoundingClientRect();
  const mark = {
    n: nextNumber(state.draft.marks), kind, text: node ? nameOf(node) : '', full: node ? nameOf(node, 400) : '', path, section: screen, at: Math.round(Math.min(1, scrollY / pageHeight()) * 1000) / 10, scroll: Math.round(scrollY), tall: Math.round(pageHeight()),
    x: Math.round(box.x), y: Math.round(box.y), ...(box.w ? { w: Math.round(box.w), h: Math.round(box.h) } : {}), window: `${innerWidth} x ${innerHeight}`,
    selector: node ? selectorOf(node) : '', anchor: owner ? selectorOf(owner) : '', dx: from ? box.x - from.left : box.x, dy: from ? box.y - from.top : box.y, film: filmOf(film ?? (node?.matches('video') ? node : null)), part: site.partId?.(node ?? owner) ?? '',
  };
  if (owner) owners.set(mark, owner);
  return mark;
}

// ---------------------------------------------------------------- the pieces

root.className = 'sgn-root';
root.translate = false;
const bar = h('div', { className: 'sgn-bar', 'data-undim': '' });
const tab = button('', () => (panel.hidden ? open() : state.flow ? close() : shut()), { 'aria-expanded': 'false', 'aria-controls': 'sgn-panel' });
bar.append(tab);
const panel = h('div', { className: 'sgn-panel', id: 'sgn-panel', hidden: true, role: 'dialog', 'aria-labelledby': 'sgn-title', 'data-lenis-prevent': '', 'data-undim': '' });
const note = h('textarea', { id: 'sgn-note', rows: 3, autocomplete: 'off', oninput: () => { begin(); bind(); state.draft.text = note.value; reset(); save(); if (note.value.length > 15_000) warn(); } });
/** While a flow runs and the panel is away: where the reader is, what is in the report, and how to go on. */
const strip = h('section', { className: 'sgn-walk', hidden: true, 'data-undim': '' });
const status = h('p', { className: 'sgn-status', role: 'status' });
// Who writes: from the personal link, or asked once here. The person always sees the name before sending and can correct it.
const who = createWho(window);
const whoName = h('input', { id: 'sgn-who', type: 'text', maxLength: 30, autocomplete: 'given-name', value: who.person()?.name ?? '', onchange: () => who.set(whoName.value) });
const whoField = () => {
  const words = WHO_WORDS[locale()];
  return [h('label', { htmlFor: 'sgn-who', textContent: words.label }), whoName, who.person() ? null : h('p', { className: 'sgn-q', textContent: words.hint })];
};
/** The name in the form, or false after asking for it. */
function named(typed) {
  if (isTest(typed)) return null;
  if (who.set(whoName.value)) return who.person();
  status.textContent = WHO_WORDS[locale()].missing;
  whoName.focus({ preventScroll: true });
  return false;
}
const pins = h('div', { 'aria-hidden': 'true' });
const outline = h('div', { className: 'sgn-box', hidden: true });
const cross = h('div', { className: 'sgn-cross', hidden: true });
const live = h('p', { className: 'sgn-live', 'aria-live': 'polite' });
const count = h('b');
const hint = h('span', { className: 'sgn-hint' });
const keys = h('span', { className: 'sgn-live', id: 'sgn-keys' });
const undoButton = button('', undo);
const doneButton = button('', () => stopMarking(), { className: 'sgn-btn sgn-btn--solid' });
const tool = h('div', { className: 'sgn-tool', 'data-undim': '' }, count, hint, undoButton, doneButton);
const layer = h('div', { className: 'sgn-layer', hidden: true, tabIndex: 0, role: 'application', 'aria-describedby': 'sgn-keys' }, keys, outline, cross, tool);
root.append(h('style', { textContent: STYLE }), pins, bar, strip, panel, layer, live);
/** Every line that can be cut shows all of it: hover, keyboard focus or a tap. */
const tip = createTip(root);

let view = 'single'; // single, choose, walk, report
let step = -1; // the step the reader stands at, in a running flow
let visitNumber = 0;
let added = 0; // the flag that was just put in the report
let brief = false; // at the start on a window without room beside the text: only the first choices
let sure = false;
let sureUnsent = null; // the reports the person saw when pressing Delete the first time
let retry = false;
let busy = false;
let attempt = 0;
let beside = null; // the tour card whose Feedback button opened the panel
let returnTo = null;
const outbox = createSender(window, {
  key: `sgn-unsent-1:${BASE}`,
  changed: (sent) => {
    const words = state.draft.text || state.draft.marks.length ? null : outbox.takeBack();
    if (words) { state.draft.text = words.note; state.draft.marks = words.marks; save(); drawPins(); }
    render();
    if (words) say('notTaken'); else if (sent.length) say('lateSent', sent.join(', '));
    if (sent.length) care?.sent(sent.length); else care?.settle();
  },
});

/** The calm line for a lost connection. A site shows it when its own file says so. */
const LOOK = () => (theme() === 'dark'
  ? { paper: '#10182b', ink: '#f2f6ff', quiet: '#aab6cf', line: '#3a4866', main: '#3d72ff', on: '#fff' }
  : { paper: '#fff', ink: '#0b1833', quiet: '#56627a', line: '#aebbd2', main: '#003df2', on: '#fff' });
let found = null; // what the page had found when the person pressed Report this
const care = site.SHOW_LOSS ? createCare(window, {
  sender: outbox, panel: '.sgn-panel:not([hidden])', language: locale, look: site.careLook ?? LOOK, nameOf: site.nameOf,
  report: (words, fault) => { found = fault ?? null; if (words && !state.draft.text) { state.draft.text = words; save(); } open(); },
}) : null;
const faults = site.FIND_FAULTS === false ? null : watchFaults(window, { send: outbox.sendFault, newId: outbox.newId, about: aboutNow, told: fault => (['empty', 'script', 'request'].includes(fault.what) ? care?.failed(fault) ?? false : false) });

/** A page tells here how its own requests ended, for browsers that do not say it themselves. */
export const requestAnswered = (address, status) => faults?.answered(address, status);

function say(key, ...args) {
  const word = key ? W()[key] : '';
  status.textContent = typeof word === 'function' ? word(...args) : word;
  if (key) status.scrollIntoView({ block: 'nearest' });
}
/** Said while typing, so that nobody writes on for nothing. The text itself is never cut. */
function warn() {
  const over = excess();
  if (over) say('tooLong', over);
}
function reset() {
  attempt += 1;
  retry = false;
  sure = false;
  say('');
}

// ---------------------------------------------------------------- the panel

function open(focus = true) {
  panel.hidden = false;
  shutHere = false;
  if (focus) brief = false;
  tab.setAttribute('aria-expanded', 'true');
  view = state.flow ? (view === 'report' ? 'report' : 'walk') : view === 'choose' ? 'choose' : 'single';
  if (state.flow && step < 0) step = state.flow.steps.length - 1;
  // A flag belongs to the screen the reader looks at now, also right after a change.
  if (view === 'walk' && empty()) record(); else render();
  if (focus) (panel.querySelector('#sgn-note') ?? panel.querySelector('button'))?.focus({ preventScroll: true });
}
/** The reader closed it, so it stays closed on the next page and the next visit. */
function shut() {
  shutHere = true;
  close();
}
function close(focus = true) {
  panel.hidden = true;
  tab.setAttribute('aria-expanded', 'false');
  if (view === 'report') view = 'walk';
  render();
  position();
  if (focus) (returnTo?.isConnected ? returnTo : strip.hidden ? tab : strip.querySelector('[data-sgn=flag]')).focus({ preventScroll: true });
  beside = returnTo = null;
}

/** In the list a part has its whole name. What is sent keeps the short one. */
const wholeName = mark => nameOfMark({ ...mark, text: mark.full || mark.text }, W());
const marksList = () => {
  const { marks } = state.draft;
  const w = W();
  if (!marks.length) return h('p', { className: 'sgn-q', textContent: w.markedWhole });
  return h('ol', { className: 'sgn-list' }, ...marks.map(mark => h('li', {},
    h('span', { className: 'sgn-num', textContent: mark.n }),
    button(wholeName(mark), () => goTo(mark), { className: 'sgn-btn sgn-go', 'aria-label': `${w.goTo(mark.n)}: ${wholeName(mark)}`, 'data-tip': '' }),
    button('×', () => { removeMark(mark); panel.querySelector('#sgn-note')?.focus({ preventScroll: true }); }, { className: 'sgn-btn sgn-x', 'aria-label': w.remove(mark.n) }))));
};
const choices = (label, entries, chosen, pick) => h('div', { className: 'sgn-row', role: 'group', 'aria-label': label },
  ...entries.map(([value, text]) => button(text, () => { pick(value); reset(); save(); render(value); }, { 'aria-pressed': String(value === chosen), 'data-v': String(value) })));

/** The three answers of a step in the report, all in sight. A press changes only this row. */
const resultRow = (item, label) => {
  const row = h('div', { className: 'sgn-row', role: 'group', 'aria-label': label }, ...RESULTS.map(value => button(W().results[value], () => {
    setResult(item, value);
    reset();
    save();
    for (const other of row.children) other.setAttribute('aria-pressed', String(other.dataset.result === value));
  }, { 'aria-pressed': String(value === item.result), 'data-result': value })));
  return row;
};
/** A flag about the way between two steps is listed where the reader wrote it: at the step the way led to. */
const shownAt = flag => flag.toStepId ?? flag.stepId;
const flagRow = (flag) => {
  const w = W();
  const nth = id => state.flow.steps.findIndex(item => item.id === id) + 1;
  return h('li', { className: 'sgn-flag' }, h('span', { textContent: `F${flag.number}`, style: 'font-weight:700' }),
    h('span', { textContent: `${flag.toStepId ? `${nth(flag.stepId)} → ${nth(flag.toStepId)}, ${w.reasons[flag.reason]}: ` : ''}${flag.note}${flag.marks.length ? ` (${w.count(flag.marks.length)})` : ''}`, 'data-tip': '' }),
    button('×', () => removeFlag(flag), { className: 'sgn-btn sgn-x', 'aria-label': w.removeFlag(flag.number) }));
};
/** The guides of this product, the new ones first. A site names them in site.js: { name, goal, isNew, start } or { name, goal, isNew, href }. */
const GUIDES = [...(site.GUIDES ?? [])].sort((a, b) => Number(!!b.isNew) - Number(!!a.isNew));
/** The feedback being written stays. The panel makes room for the guide. */
function showGuide(guide) {
  shut();
  if (guide.start) guide.start(); else location.assign(guide.href);
}
function chooseFlow() {
  brief = false;
  view = 'choose';
  reset();
  render();
  panel.querySelector('.sgn-guide,.sgn-goal').focus({ preventScroll: true });
}

function drawStrip() {
  const w = W();
  const { flow } = state;
  const away = !flow || step < 0 || !panel.hidden || !layer.hidden || shutHere;
  strip.hidden = away;
  if (away) return;
  const at = flow.steps[step];
  const goal = FLOWS.find(item => item.id === flow.id)?.goal[locale() === 'zh-TW' ? 1 : 0];
  const waiting = !empty();
  const line = waiting ? w.waiting(flagAt() + 1) : added ? w.goOn(added) : flow.steps.length > 1 || flow.flags.length ? w.steps(flow.steps.length, flow.flags.length) : w.begin;
  const had = strip.contains(doc.activeElement) ? doc.activeElement.dataset.sgn : '';
  strip.setAttribute('aria-label', flow.name);
  strip.replaceChildren(
    h('div', { className: 'sgn-top' }, h('b', { textContent: w.walk(step + 1, at.screen), 'data-tip': '' }), button('×', () => { shut(); tab.focus({ preventScroll: true }); }, { className: 'sgn-btn sgn-x', 'aria-label': w.hide, title: w.hide, 'data-sgn': 'hide' })),
    ...(goal && flow.steps.length === 1 && !flow.flags.length && !waiting ? [h('p', { className: 'sgn-goalline', textContent: goal })] : []),
    h('p', { className: 'sgn-q', role: 'status', textContent: line }),
    h('div', { className: 'sgn-act' }, button(waiting ? w.goOnFlag : w.flagHere, () => open(), { className: 'sgn-btn sgn-btn--solid', 'data-sgn': 'flag' }), button(w.finish, () => { open(); finish(); }, { 'data-sgn': 'finish' })));
  if (had) strip.querySelector(`[data-sgn=${had}]`)?.focus({ preventScroll: true });
  followPins();
}
/** What goes along by itself, said before it is sent. */
const addedLine = () => h('p', { className: 'sgn-q', textContent: NOTICE[locale()], 'data-sgn': 'added' });
/** Draws the panel for what is going on now. `focus` is the value of the choice that was just pressed. */
function render(focus) {
  const w = W();
  const { draft, flow } = state;
  root.lang = locale();
  root.dataset.theme = theme();
  tab.textContent = flow && step >= 0 ? w.tabStep(step + 1) : w.tab;
  note.placeholder = w.placeholder;
  if (note.value !== draft.text) note.value = draft.text;
  drawStrip();
  if (panel.hidden) return;
  const title = text => h('h2', { id: 'sgn-title', textContent: text });
  const about = aboutLine();
  const writing = () => [
    h('div', { className: 'sgn-row', role: 'group', 'aria-label': w.modes },
      button(w.spot, () => mark('spot')), button(w.area, () => mark('area')), button(w.whole, () => { addMark(makeMark('screen', { x: 0, y: 0 })); render(); })),
    marksList(),
    h('label', { htmlFor: 'sgn-note', textContent: w.note }), note,
    h('p', { className: 'sgn-q', textContent: w.privacy }),
    addedLine(),
  ];
  const kept = h('p', { className: 'sgn-q', textContent: stores ? w.kept : w.noStore });
  const unsent = outbox.waiting();
  /** What is written down here and not sent yet. */
  const waitingLine = unsent ? h('div', { className: 'sgn-foot', 'data-sgn': 'waiting' }, h('p', { className: 'sgn-q', textContent: w.unsent(unsent) }), h('div', { className: 'sgn-row' },
    button(w.sendNow, async () => { say('saving'); if (!(await outbox.flush(true)).length) say('stillWaiting'); }), button(sureUnsent ? w.sure : w.dropUnsent, () => { if (sureUnsent) outbox.drop(sureUnsent); sureUnsent = sureUnsent ? null : outbox.ids(); render(); }))) : null;
  const deliver = kind => button(retry ? w.retry : w.submit, () => submit(kind), { className: 'sgn-btn sgn-btn--solid', disabled: busy, 'data-sgn': 'submit' });
  let parts;
  if (brief && view === 'single') {
    parts = [title(w.title),
      h('div', { className: 'sgn-row', role: 'group', 'aria-label': w.modes },
        button(w.spot, () => mark('spot')), button(w.area, () => mark('area')), button(w.whole, () => { brief = false; addMark(makeMark('screen', { x: 0, y: 0 })); open(); })),
      h('div', { className: 'sgn-act' }, button(w.note, () => open()), button(GUIDES.length ? w.guides : w.flow, chooseFlow), button(w.close, shut, { 'data-sgn': 'close' }))];
  } else if (view === 'choose') {
    const now = locale() === 'zh-TW' ? 1 : 0;
    parts = [title(GUIDES.length ? w.guides : w.flow),
      ...(GUIDES.length ? [h('p', { className: 'sgn-lab', textContent: w.guide }), h('p', { className: 'sgn-q', style: 'margin:0 0 10px', textContent: w.guideAbout }),
        ...GUIDES.map(item => button('', () => showGuide(item), { className: 'sgn-btn sgn-guide', 'data-sgn': 'guide' })), h('p', { className: 'sgn-lab', textContent: w.flow })] : []),
      h('p', { className: 'sgn-q', style: 'margin:0 0 10px', textContent: w.flowAbout }),
      ...FLOWS.map(item => button('', () => start(item), { className: 'sgn-btn sgn-goal' })), button('', () => start(null), { className: 'sgn-btn sgn-goal' }),
      h('div', { className: 'sgn-act' }, button(w.back, () => { view = 'single'; render(); panel.querySelector('#sgn-note').focus({ preventScroll: true }); }))];
    const zh = locale() === 'zh-TW' ? 1 : 0;
    parts.filter(node => node.classList.contains('sgn-guide')).forEach((node, index) => {
      const item = GUIDES[index];
      node.append(item.name[now], ...(item.isNew ? [' ', h('em', { textContent: w.isNew })] : []), h('span', { textContent: item.goal[now] }));
    });
    parts.filter(node => node.classList.contains('sgn-goal')).forEach((node, index) => {
      const item = FLOWS[index];
      node.append(item ? item.name[zh] : w.free, h('span', { textContent: item ? item.goal[zh] : w.freeGoal }));
    });
  } else if (view === 'walk' && flow) {
    const index = flagAt();
    const at = flow.steps[index];
    const here = flow.flags.filter(flag => shownAt(flag) === at.id);
    parts = [title(w.walk(index + 1, at.screen)),
      here.length ? h('ol', { className: 'sgn-list', 'aria-label': w.already, style: 'margin-bottom:8px' }, ...here.map(flagRow)) : null,
      h('p', { className: 'sgn-lab', textContent: w.result, style: 'margin-top:0' }), choices(w.result, RESULTS.map(value => [value, w.results[value]]), at.result, value => setResult(at, value)),
      ...(index ? [h('p', { className: 'sgn-lab', textContent: w.about }), choices(w.about, [[false, w.here], [true, w.between(index, index + 1)]], draft.between, value => { draft.between = value; })] : []),
      ...(draft.between && index ? [h('p', { className: 'sgn-lab', textContent: w.reason }), choices(w.reason, Object.keys(REASONS).map(value => [value, w.reasons[value]]), draft.reason, value => { draft.reason = value; })] : []),
      ...writing(),
      h('div', { className: 'sgn-act' }, button(w.add, () => addFlag(), { className: 'sgn-btn sgn-btn--solid' }), button(w.keep, () => close()), empty() ? null : button(w.clear, () => { state.draft = fresh(); reset(); drawPins(); record(); }), empty() ? button(w.finish, finish) : null),
      status, h('div', { className: 'sgn-foot' }, h('div', { className: 'sgn-row' }, button(w.step, () => record(true), { disabled: !empty() }))), kept];
  } else if (view === 'report' && flow) {
    const missed = missedSteps(flow, FLOWS);
    parts = [title(`${w.report} · ${flow.name}`), h('p', { className: 'sgn-q', style: 'margin:0 0 8px', textContent: w.steps(flow.steps.length, flow.flags.length) }),
      h('ol', { className: 'sgn-list' }, ...flow.steps.flatMap((item, index) => [
        h('li', { className: 'sgn-step' }, h('span', { className: 'sgn-num', textContent: index + 1 }), h('span', { textContent: item.screen, style: 'flex:1;min-width:0;overflow-wrap:anywhere' }),
          flow.steps.length > 1 && !flow.flags.some(flag => flag.stepId === item.id || flag.toStepId === item.id) && button('×', () => removeStep(index), { className: 'sgn-btn sgn-x', 'aria-label': w.removeStep(index + 1) }),
          resultRow(item, `${w.walk(index + 1, item.screen)}. ${w.result}`)),
        ...flow.flags.filter(flag => shownAt(flag) === item.id).map(flagRow),
      ])),
      missed.length ? h('p', { className: 'sgn-q', textContent: w.missed(missed.join(', ')) }) : null,
      addedLine(), ...whoField(),
      h('div', { className: 'sgn-act' }, deliver('flow'), button(w.file, saveFile)),
      status, waitingLine,
      h('div', { className: 'sgn-foot' }, h('div', { className: 'sgn-row' }, button(w.keep, () => close()), button(sure ? w.sure : w.drop, dropFlow))), kept];
  } else {
    parts = [title(w.title), ...writing(), ...whoField(),
      h('div', { className: 'sgn-act' }, deliver('note'),
        (draft.text || draft.marks.length) ? button(w.clear, () => { state.draft = fresh(); reset(); save(); render(); note.focus({ preventScroll: true }); }) : null, button(w.close, shut, { 'data-sgn': 'close' })),
      status, waitingLine, h('p', { className: 'sgn-q', textContent: w.quiet }), kept,
      h('div', { className: 'sgn-foot' }, h('div', { className: 'sgn-row' }, button(GUIDES.length ? w.guides : w.flow, chooseFlow)))];
  }
  const scrolled = panel.scrollTop;
  const typing = doc.activeElement === note;
  const naming = doc.activeElement === whoName;
  if (about) parts.splice(1, 0, h('p', { className: 'sgn-about', textContent: about, 'data-sgn': 'about' }));
  panel.replaceChildren(...parts.filter(Boolean));
  panel.scrollTop = scrolled;
  if (typing) note.focus({ preventScroll: true });
  if (naming) whoName.focus({ preventScroll: true });
  if (focus !== undefined) panel.querySelector(`[data-v="${focus}"]`)?.focus({ preventScroll: true });
  position();
}
/** Clear of whatever is fixed to the bottom of the page, such as the cookie notice. */
function position() {
  let taken = 0;
  for (const node of doc.elementsFromPoint(6, innerHeight - 6)) {
    if (root.contains(node)) continue;
    let at = node;
    while (at && at !== doc.body && getComputedStyle(at).position !== 'fixed') at = at.parentElement;
    const box = at && at !== doc.body ? at.getBoundingClientRect() : null;
    if (box && box.top > innerHeight * 0.5) { taken = innerHeight - box.top; break; }
  }
  const small = innerWidth <= 560 || matchMedia('(pointer:coarse)').matches;
  bar.hidden = !strip.hidden || (small && (!panel.hidden || !layer.hidden));
  bar.style.bottom = `${Math.max(64, taken + 12)}px`;
  const low = small ? taken + 12 : Math.max(64, taken + 12);
  panel.style.bottom = `${low}px`;
  // The open panel says the same itself.
  if (care) { care.box.style.visibility = panel.hidden && layer.hidden ? '' : 'hidden'; }
  panel.style.maxHeight = `${innerHeight - low - 64}px`;
  strip.style.bottom = `${small ? low : Math.max(20, taken + 12)}px`;
  tool.style.bottom = `${taken + (small ? 12 : 20)}px`;
  if (site.obstacles && !small) keepClear(site.obstacles(), low);
  tip.settle();
}
/** Beside a guided tour's card, never on it or on the control it points at: the tallest free place, nearest first. */
function keepClear(boxes, low) {
  const tall = bar.offsetHeight;
  const covered = bottom => boxes.some(box => box.left < 30 && box.right > 0 && box.top < innerHeight - bottom + 4 && box.bottom > innerHeight - bottom - tall - 4);
  for (let bottom = Math.max(64, low); covered(bottom) && bottom < innerHeight - tall - 60;) bar.style.bottom = `${bottom += 12}px`;
  if (!strip.hidden) {
    // Left, or right when a tour's card stands there; with no room for either, the tab is enough.
    const free = side => { strip.dataset.side = side; const own = strip.getBoundingClientRect(); return !boxes.some(box => box.left < own.right + 8 && box.right > own.left - 8 && box.top < own.bottom + 8 && box.bottom > own.top - 8); };
    const room = free('left') || free('right');
    strip.style.visibility = room ? '' : 'hidden';
    if (!room) bar.hidden = false;
  }
  for (const side of ['left', 'top', 'bottom', 'width']) panel.style[side] = side === 'bottom' ? `${low}px` : '';
  if (panel.hidden || !boxes.length) return;
  const card = beside?.isConnected ? beside.getBoundingClientRect() : null;
  let best = null;
  for (const width of [372, 320, 272]) {
    panel.style.width = `${width}px`;
    const wanted = Math.min(panel.scrollHeight + 2, innerHeight - 76);
    for (const left of [40, innerWidth - width - 16, ...boxes.flatMap(box => [box.right + 12, box.left - width - 12])]) {
      if (left < 32 || left + width > innerWidth - 8) continue;
      const inWay = boxes.filter(box => box.left < left + width + 8 && box.right > left - 8).sort((a, b) => a.top - b.top);
      let from = 64;
      for (const box of [...inWay, { top: innerHeight, bottom: innerHeight }]) {
        const room = Math.min(box.top - 12, innerHeight - 12) - from;
        if (room > 60) {
          const height = Math.min(room, wanted);
          const top = card ? Math.min(Math.max(from, card.top), from + room - height) : from + room - height;
          const away = card ? Math.abs(left + width / 2 - card.left - card.width / 2) + Math.abs(top + height / 2 - card.top - card.height / 2) : left;
          const score = Math.min(1, height / wanted) * 10000 - away;
          if (!best || score > best.score) best = { score, left, top, room: height, width, whole: height >= wanted };
        }
        from = Math.max(from, box.bottom + 12);
      }
    }
    if (best?.whole) break;
  }
  if (!best) { panel.style.width = ''; return; }
  panel.style.width = `${best.width}px`;
  panel.style.left = `${best.left}px`;
  panel.style.top = `${best.top}px`;
  panel.style.bottom = 'auto';
  panel.style.maxHeight = `${best.room}px`;
}

// ---------------------------------------------------------------- marks

function addMark(mark) {
  if (state.draft.marks.length >= MARKS_MAX) { live.textContent = hint.textContent = W().limit; say('limit'); return false; }
  begin();
  bind(true);
  state.draft.marks.push(mark);
  attempt += 1;
  save();
  live.textContent = W().added(mark.n, nameOfMark(mark, W()));
  drawPins();
  return true;
}
function removeMark(mark) {
  state.draft.marks = state.draft.marks.filter(item => item !== mark);
  reset();
  save();
  live.textContent = W().removed(mark.n);
  drawPins();
  render();
}
function undo() {
  const last = state.draft.marks.at(-1);
  if (corner) { corner = null; paint(); setHint(); } else if (last) { removeMark(last); setHint(); }
  layer.focus({ preventScroll: true });
}
/** Back to the moment a mark was made. On another page the browser goes there; the feedback is kept. */
function goTo(mark) {
  if (mark.path !== safePath(location.pathname)) {
    if (mark.path.includes('withheld')) return;
    // The page's own link keeps an app running; loading the address would start it again.
    const link = [...doc.querySelectorAll('a[href]')].find(item => !item.hash && item.pathname.replace(/\/$/, '') === mark.path.replace(/\/$/, '') && item.origin === location.origin);
    if (link) link.click(); else location.assign(mark.path);
    return;
  }
  if (!SECTIONS.length) return void ownerOf(mark)?.scrollIntoView({ block: 'nearest' });
  const target = Math.round(mark.scroll / mark.tall * pageHeight());
  // Smoothed scrolling that is still settling would pull the page back: let it end first.
  let waits = 0;
  const jump = () => {
    if (doc.documentElement.classList.contains('lenis-smooth') && waits++ < 60) return setTimeout(jump, 60);
    window.scrollTo({ top: target, behavior: 'instant' });
  };
  jump();
}
let pinned = [];
function drawPins() {
  // In a flow the flags already in the report stay on their screens, so the reader sees what is done when coming back.
  const all = [...(state.flow?.flags ?? []).flatMap(flag => flag.marks.map(mark => [mark, `F${flag.number}`])), ...state.draft.marks.map(mark => [mark, mark.n])];
  pinned = all.filter(([mark]) => mark.kind !== 'screen').map(([mark, name]) => {
    const node = h('div', { className: `sgn-box${mark.w ? '' : ' sgn-box--spot'}${name === mark.n ? '' : ' sgn-box--in'}`, hidden: true }, h('span', { className: 'sgn-num', textContent: name }));
    return { mark, node };
  });
  pins.replaceChildren(...pinned.map(pin => pin.node));
  followPins();
}
let following = 0;
function followPins() {
  cancelAnimationFrame(following);
  const showing = pinned.length && (!panel.hidden || !layer.hidden || !strip.hidden);
  pins.hidden = !showing;
  if (!showing) return;
  const here = safePath(location.pathname);
  for (const { mark, node } of pinned) {
    const owner = mark.path === here ? ownerOf(mark) : null;
    const box = owner?.getBoundingClientRect() ?? (mark.path === here && !mark.anchor ? { left: 0, top: 0, width: 1 } : null);
    // A held section shows other things in the same place later on: a mark belongs to its own moment of the page.
    const near = Math.abs(scrollY - mark.scroll / mark.tall * pageHeight()) < innerHeight * (mark.selector ? 1.2 : 0.35);
    const seen = box && near && box.width > 0 && (!owner || opacity(owner) > 0.15);
    node.hidden = !seen;
    if (!seen) continue;
    const left = mark.selector ? box.left : box.left + mark.dx;
    const top = mark.selector ? box.top : box.top + mark.dy;
    node.hidden = cutOff(owner, left + (mark.w ? (mark.selector ? box.width : mark.w) / 2 : 0), top + (mark.w ? (mark.selector ? box.height : mark.h) / 2 : 0));
    node.style.left = `${left}px`;
    node.style.top = `${top}px`;
    if (mark.w) {
      node.style.width = `${mark.selector ? box.width : mark.w}px`;
      node.style.height = `${mark.selector ? box.height : mark.h}px`;
    }
  }
  following = requestAnimationFrame(followPins);
}

let mode = '';
let corner = null;
let pointer = null;
let at = { x: 0, y: 0 };
let coarse = false;
const boxOf = (a, b) => ({ x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(a.x - b.x), h: Math.abs(a.y - b.y) });
const put = (node, box) => {
  node.hidden = !box;
  if (!box) return;
  for (const [side, value] of [['left', box.x], ['top', box.y], ['width', box.w], ['height', box.h]]) node.style[side] = `${value}px`;
};
function setHint(key) {
  const w = W();
  hint.textContent = w[key ?? (corner ? 'hintCorner' : `${mode === 'area' ? 'hintArea' : 'hintSpot'}${coarse ? 'Touch' : ''}`)];
  count.textContent = w.count(state.draft.marks.length);
  undoButton.textContent = w.undo;
  undoButton.disabled = !state.draft.marks.length && !corner;
  doneButton.textContent = w.done;
}
function paint(part) {
  if (corner) put(outline, boxOf(corner, at));
  else if (part) { const box = part.getBoundingClientRect(); put(outline, { x: box.left, y: box.top, w: box.width, h: box.height }); } else put(outline, null);
  cross.style.left = `${at.x}px`;
  cross.style.top = `${at.y}px`;
}
function mark(kind) {
  mode = kind;
  corner = pointer = null;
  coarse = matchMedia('(pointer:coarse)').matches;
  at = { x: innerWidth / 2, y: innerHeight / 2 };
  layer.setAttribute('aria-label', W().layer);
  keys.textContent = W().keys;
  panel.hidden = true;
  bar.inert = true;
  layer.hidden = false;
  drawStrip();
  cross.hidden = true;
  doc.documentElement.dataset.sgnMarking = '';
  position();
  setHint();
  paint();
  drawPins();
  layer.focus({ preventScroll: true });
}
function stopMarking() {
  delete doc.documentElement.dataset.sgnMarking;
  layer.hidden = true;
  bar.inert = false;
  corner = null;
  open();
}
function pick(point) {
  const { part, film } = partAt(point.x, point.y);
  const same = state.draft.marks.find(item => part && item.selector && ownerOf(item) === part);
  if (same) removeMark(same);
  else if (part) { const box = part.getBoundingClientRect(); addMark(makeMark(kindOf(part), { x: box.left, y: box.top, w: box.width, h: box.height }, part)); }
  else addMark(makeMark('spot', point, null, film));
  if (state.draft.marks.length < MARKS_MAX || same) setHint(); else { setHint(); hint.textContent = W().limit; }
}
function takeArea(box) {
  corner = null;
  if (box.w > 5 && box.h > 5) addMark(makeMark('area', box, null, partAt(box.x + box.w / 2, box.y + box.h / 2).film));
  paint();
  setHint();
}
const setCorner = (point) => {
  if (corner) return takeArea(boxOf(corner, point));
  corner = { ...point };
  paint();
  setHint();
};
const pointOf = event => ({ x: Math.min(innerWidth - 1, Math.max(0, event.clientX)), y: Math.min(innerHeight - 1, Math.max(0, event.clientY)) });
const onTool = event => tool.contains(event.target);
let drag = null;
let looking = 0;
layer.addEventListener('pointerdown', (event) => {
  if (onTool(event) || event.button || !event.isPrimary) return;
  coarse = event.pointerType === 'touch';
  if (!coarse) { event.preventDefault(); layer.setPointerCapture(event.pointerId); }
  layer.focus({ preventScroll: true });
  cross.hidden = true;
  pointer = event.pointerId;
  drag = { from: pointOf(event), moved: false };
});
layer.addEventListener('pointermove', (event) => {
  if (!event.isPrimary || (onTool(event) && !drag)) return void paint();
  at = pointOf(event);
  if (drag && Math.hypot(at.x - drag.from.x, at.y - drag.from.y) > (coarse ? 10 : 4)) drag.moved = true;
  if (drag?.moved && !coarse) return put(outline, boxOf(drag.from, at));
  if (coarse || drag) return;
  cancelAnimationFrame(looking);
  looking = requestAnimationFrame(() => { if (!layer.hidden && !drag) paint(mode === 'spot' ? partAt(at.x, at.y).part : null); });
});
layer.addEventListener('pointerup', (event) => {
  if (!drag || event.pointerId !== pointer) return;
  const { from, moved } = drag;
  const end = pointOf(event);
  drag = null;
  at = end;
  if (moved && !coarse) { corner = null; takeArea(boxOf(from, end)); } else if (!moved && mode === 'area') setCorner(end);
  else if (!moved) { pick(end); paint(); }
});
for (const name of ['pointercancel', 'lostpointercapture']) layer.addEventListener(name, () => { if (drag) { drag = null; paint(); } });
addEventListener('scroll', () => { if (!layer.hidden && !drag) { corner = null; paint(); setHint(); } }, { passive: true });

let stop = -1;
/** Every part a person can see now, in reading order: what the arrow keys go through. */
const visibleParts = () => [...doc.querySelectorAll(PART)].filter((node) => {
  if (root.contains(node) || node.parentElement?.closest(PART)) return false;
  const box = node.getBoundingClientRect();
  if (box.bottom < 0 || box.top > innerHeight || box.width < 6 || box.height < 6) return false;
  return partAt(Math.min(innerWidth - 2, Math.max(1, box.left + box.width / 2)), Math.min(innerHeight - 2, Math.max(1, box.top + box.height / 2))).part === node;
}).map(node => [node, node.getBoundingClientRect()]).sort(([, a], [, b]) => (Math.abs(a.top - b.top) > 12 ? a.top - b.top : a.left - b.left)).map(([node]) => node);
layer.addEventListener('keydown', (event) => {
  if (event.metaKey || event.ctrlKey || event.altKey) return;
  if (event.key === 'Escape') {
    event.preventDefault();
    event.stopPropagation();
    if (corner) { corner = null; paint(); setHint(); } else stopMarking();
    return;
  }
  if (onTool(event)) return;
  const move = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
  if (event.key === 'Enter') {
    event.preventDefault();
    if (event.repeat) return;
    if (mode === 'area') setCorner(at); else pick(at);
  } else if (move) {
    event.preventDefault();
    cross.hidden = false;
    if (mode === 'spot' && !event.shiftKey) {
      const parts = visibleParts();
      const now = parts.indexOf(partAt(at.x, at.y).part);
      stop = parts.length ? ((now < 0 ? (move[0] + move[1] > 0 ? -1 : 0) : now) + move[0] + move[1] + parts.length) % parts.length : -1;
      if (stop < 0) return;
      const box = parts[stop].getBoundingClientRect();
      at = { x: Math.min(innerWidth - 2, Math.max(1, box.left + box.width / 2)), y: Math.min(innerHeight - 2, Math.max(1, box.top + box.height / 2)) };
      paint(parts[stop]);
      live.textContent = nameOfMark({ kind: kindOf(parts[stop]), text: nameOf(parts[stop]) }, W());
    } else {
      const by = event.shiftKey ? 10 : 1;
      at = { x: Math.min(innerWidth - 1, Math.max(0, at.x + move[0] * by)), y: Math.min(innerHeight - 1, Math.max(0, at.y + move[1] * by)) };
      paint(mode === 'spot' ? partAt(at.x, at.y).part : null);
    }
  }
});

// ---------------------------------------------------------------- a flow

const now = () => new Date().toISOString();
const localTime = () => {
  const date = new Date();
  const zone = -date.getTimezoneOffset();
  const two = value => String(Math.abs(Math.trunc(value))).padStart(2, '0');
  return `${new Date(date.getTime() + zone * 60000).toISOString().slice(0, 16).replace('T', ' ')} ${zone < 0 ? '-' : '+'}${two(zone / 60)}:${two(zone % 60)}`;
};
function start(item) {
  const time = now();
  state.flow = { report: uuid(), run: uuid(), id: item?.id ?? uuid(), name: item ? item.name[0] : 'Free walk', created: time, time, steps: [], flags: [], gone: [], goneFlags: {} };
  state.draft.between = false;
  visitNumber = 0;
  step = -1;
  added = 0;
  shutHere = false;
  view = 'walk';
  record();
  reset();
  close();
}
/** The step a flag goes to: where it was begun, also when the reader has gone on since. */
function flagAt() {
  const begun = empty() ? -1 : state.flow.steps.findIndex(item => item.id === state.draft.step);
  return begun < 0 ? step : begun;
}
/** The first mark or letter also ties the feedback to the guide's step it was begun in, wherever the guide goes on to. */
function begin() { if (empty()) state.draft.about = site.where?.() ?? null; }
const aboutLine = () => site.about?.(empty() ? undefined : state.draft.about);
/** The first mark or letter ties the flag to its screen. Typing draws nothing new, or a Chinese word being composed would break. */
function bind(look = false) {
  if (!state.flow || view === 'report' || !empty()) return;
  if (look) record();
  state.draft.step = state.flow.steps[step].id;
}
/** Adds the place where the reader is as a step, or goes back to the step it already is. */
function record(force = false) {
  const { flow } = state;
  const result = visit(flow, { ...place(), visit: visitNumber }, FLOWS.find(item => item.id === flow.id)?.steps, uuid(), now(), force);
  if (!result) { live.textContent = W().full; say('full'); return; }
  if (result.index !== step) { added = 0; state.draft.between = false; state.draft.reason = ''; }
  step = result.index;
  save();
  drawPins();
  render();
}
function setResult(item, value) {
  item.result = value;
  item.resultTime = state.flow.time = now();
}
function addFlag(quiet = false) {
  const { flow, draft } = state;
  const index = flagAt();
  const between = draft.between && index > 0;
  const why = refusal(draft.text);
  const over = why ? 0 : excess();
  if (over) { say('tooLong', over); note.focus({ preventScroll: true }); return false; }
  if (why) { say(why); note.focus({ preventScroll: true }); return false; }
  if (between && !draft.reason) { say('pick'); return false; }
  const item = flow.steps[between ? index - 1 : index];
  const time = now();
  const number = flow.flags.reduce((most, flag) => Math.max(most, flag.number), 0) + 1;
  flow.flags.push({
    number, id: uuid(), stepId: item.id, ...(between ? { toStepId: flow.steps[index].id, reason: draft.reason } : {}), note: draft.text.trim(), marks: draft.marks,
    size: `${innerWidth} x ${innerHeight}`, scroll: Math.round(scrollY), theme: theme(), local: localTime(), edited: time,
  });
  if (item.result === 'not-tested') setResult(item, 'problem');
  flow.time = time;
  state.draft = fresh();
  save();
  drawPins();
  // Back to the page: the strip says the flag is in, and the next screen can come.
  if (!quiet) { added = number; reset(); close(); }
  return true;
}
function finish() {
  if ((state.draft.text.trim() || state.draft.marks.length) && !addFlag(true)) return;
  view = 'report';
  reset();
  render();
  panel.scrollTop = 0;
  panel.querySelector('[data-result][aria-pressed=true]')?.focus({ preventScroll: true });
}
function removeStep(index) {
  const [gone] = state.flow.steps.splice(index, 1);
  state.flow.gone.push(gone.id);
  state.flow.time = now();
  step = Math.min(step, state.flow.steps.length - 1);
  reset();
  save();
  render();
}
function removeFlag(flag) {
  state.flow.flags = state.flow.flags.filter(item => item !== flag);
  state.flow.goneFlags[flag.id] = state.flow.time = now();
  added = 0;
  reset();
  save();
  drawPins();
  render();
}
function dropFlow() {
  if (!sure) { sure = true; return render(); }
  state = { draft: fresh(), flow: null };
  step = -1;
  view = 'single';
  reset();
  save();
  drawPins();
  render();
  note.focus({ preventScroll: true });
}

// A step is a section somebody rests at for a moment, or another page. Passing by adds nothing.
let lastPath = location.pathname;
let lastY = scrollY;
let still = Date.now();
setInterval(() => {
  if (root.dataset.theme !== theme() || root.lang !== locale()) render();
  if (!panel.hidden && layer.hidden && !busy && (panel.querySelector('[data-sgn=about]')?.textContent ?? '') !== (aboutLine() || '')) render();
  position();
  const moved = Math.abs(scrollY - lastY) > 3;
  lastY = scrollY;
  if (moved) still = Date.now();
  if (location.pathname !== lastPath) {
    lastPath = location.pathname;
    visitNumber += 1;
    still = Date.now() - 500; // another page counts after half a second
    drawPins();
  }
  if (!state.flow || view === 'report' || !layer.hidden || doc.hidden || (!panel.hidden && !empty()) || Date.now() - still < 1000) return;
  const here = place();
  const current = state.flow.steps[step];
  if (current?.screen !== here.screen || current.path !== here.path || current.visit !== visitNumber) record();
}, 250);

// ---------------------------------------------------------------- sending

/** What goes to the receiver. All words of a flow are in its text, so its note is only the beginning of them and becomes the title. */
function bodyOf(kind, person, typed, flow, facts, about = context()) {
  const lined = { ...about, lines: [...(isTest(typed) ? [] : [fromLine(person)]), ...(about.lines ?? [])] };
  const flags = flow?.flags.map(flag => flag.note).join(' / ');
  return {
    kind, text: kind === 'flow' ? composeReport(flow, lined, FLOWS) : composeNote(lined, state.draft.marks, signed(person, typed)), facts, ...(found ? { fault: found } : {}), page: about.page, language: about.language, marks: state.draft.marks,
    tourStep: site.tourStep?.(empty() ? undefined : state.draft.about) ?? '',
    note: signed(person, kind === 'flow' ? clip(`${flow.name}${flags ? `: ${flags}` : ''}`, 1000) : typed), section: kind === 'flow' ? '' : about.section,
    reason: kind === 'flow' ? [...new Set(flow.flags.map(flag => WORDS.en.reasons[flag.reason]).filter(Boolean))].join(', ') : '',
  };
}
/** How many characters are too many, with the flag that is being written and room for the browser's facts. */
function excess() {
  const { flow, draft } = state;
  const person = who.person() ?? { name: 'x'.repeat(30), how: 'typed' };
  if (!flow) return tooMany(bodyOf('note', person, note.value.trim(), null, null), 3000);
  const writing = { number: 999, stepId: flow.steps[flagAt()]?.id, note: draft.text.trim(), marks: draft.marks };
  return tooMany(bodyOf('flow', person, '', { ...flow, flags: [...flow.flags, writing] }, null), 3000);
}
async function submit(kind) {
  if (busy) return;
  const { flow } = state;
  const about = context();
  const typed = note.value.trim();
  // What may not be sent is said first, then who writes.
  const early = kind === 'flow' ? '' : refusal(typed);
  if (early) { say(early); note.focus({ preventScroll: true }); return; }
  const person = named(typed || flow?.name || '');
  if (person === false) return;
  // The words are fixed here, at the press: what is typed while the browser answers is not sent with them.
  const body = bodyOf(kind, person, typed, flow, null, about);
  const { text } = body;
  const over = tooMany(body);
  if (over) { say('tooLong', over); if (kind === 'note') note.focus({ preventScroll: true }); return; }
  const why = refusal(kind === 'flow' ? flow.name : typed) || (REFUSED.test(text.replaceAll('\n', ' ')) ? 'refused' : '');
  if (why) { say(why); if (kind === 'note') note.focus({ preventScroll: true }); return; }
  const mine = (attempt += 1);
  busy = true;
  retry = false;
  render();
  say('saving');
  let answer;
  try {
    answer = await outbox.send({ ...body, facts: await factsNow().catch(() => null) });
  } catch { /* nothing arrived: the feedback stays and can be sent again */ }
  busy = false;
  const away = answer?.state === 'sent' || answer?.state === 'saved';
  if (mine !== attempt) return render(); // changed while it was being sent: what is new stays
  if (away) found = null;
  if (answer?.state === 'failed') care?.notKept(typed || text); else care?.kept();
  care?.settle();
  if (away) {
    state = { draft: fresh(), flow: null };
    step = -1;
    view = 'single';
    save();
    drawPins();
  } else retry = true;
  render();
  say({ sent: 'sent', saved: 'saved', refused: 'notTaken', tooLong: 'tooLong' }[answer?.state] ?? 'failed', answer?.over ?? answer?.receipt);
}
function saveFile() {
  const file = new Blob([JSON.stringify(reportFile(state.flow, context(), FLOWS), null, 2)], { type: 'application/json' });
  const link = h('a', { href: URL.createObjectURL(file), download: `web-flow-report-${state.flow.created.slice(0, 10)}.json` });
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 4000);
  say('savedFile');
}

addEventListener('resize', position);
panel.addEventListener('keydown', (event) => { if (event.key === 'Escape') { event.stopPropagation(); if (state.flow) close(); else shut(); } });
if (state.flow) { step = state.flow.steps.length - 1; visitNumber = Math.max(0, ...state.flow.steps.map(item => item.visit)) + (state.flow.steps.at(-1)?.path === safePath(location.pathname) ? 0 : 1); view = 'walk'; }
doc.body.append(root);
site.setup?.(root, position);
/** For a button elsewhere on the page, such as the one on a guided tour's card. */
export function openFeedback({ anchor } = {}) {
  beside = anchor ?? null;
  returnTo = doc.activeElement === doc.body ? null : doc.activeElement;
  open();
}
drawPins();
render();
position();
// A review page starts with the panel open, without taking the cursor. A running flow stays out of the way.
if (site.OPEN_AT_START && !shutHere && !state.flow) {
  brief = innerWidth < 1900 && !state.draft.text && !state.draft.marks.length;
  open(false);
  // Further down it would stand on the headlines: whoever scrolls on without using it keeps the first choices only.
  const shrink = () => {
    if (scrollY < innerHeight / 2) return;
    removeEventListener('scroll', shrink);
    if (panel.hidden || brief || view !== 'single' || state.draft.text || state.draft.marks.length || panel.contains(doc.activeElement)) return;
    brief = true;
    render();
  };
  addEventListener('scroll', shrink, { passive: true });
}
