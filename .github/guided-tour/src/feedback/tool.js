// The one feedback bar of all our web products. A person says in one press what it is about: a spot, the page, a flow over several pages, the guide or this tool.
// It takes no pictures and reads no fields, only the names of the parts a person marks. What a product does differently stands in its site.js, all words in texts/.
import * as site from './site.js';
import { createSender, tooMany } from './send.js';
import { STYLE, lookOf } from './style.js';
import { detect, readFacts, safeAddress } from './facts.js';
import { watchFaults } from './faults.js';
import { createCare } from './care.js';
import { createTip } from './tip.js';
import { GUIDE, TOOL, componentAt, familyOf } from './parts.js';
import { createEarlier } from './earlier.js';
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

const fresh = () => ({ text: '', marks: [], between: false, reason: '', subject: '', like: [] });
let state = { draft: fresh(), flow: null };
let stores = true;
/** Closed by the reader: for this visit of the page only. Nothing about it is written down. */
let shutHere = false;
try {
  const kept = JSON.parse(localStorage.getItem(KEY) || 'null');
  if (kept?.draft) {
    // Kept before a page had one path only: a saved flow goes on at the same step.
    for (const item of [...kept.draft.marks, ...(kept.flow?.steps ?? []), ...(kept.flow?.flags ?? []).flatMap(flag => flag.marks)]) if (item.path) item.path = safePath(item.path);
    state = { draft: { ...fresh(), ...kept.draft }, flow: kept.flow ?? null };
  }
} catch { stores = false; }
const empty = () => !state.draft.text.trim() && !state.draft.marks.length && !state.draft.like.length;
const save = () => {
  // Nothing stays in this browser but a feedback that is not sent yet.
  try {
    if (state.flow || state.draft.text || !empty()) localStorage.setItem(KEY, JSON.stringify(state)); else localStorage.removeItem(KEY);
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
  if (rest || !SECTIONS.length) return { path, screen: site.pageName(rest) || safeName(safeAddress(rest).split('/').pop().replace(':id', '')) || 'Page' };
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
    page: path, section: sectionOf(screen), about: aboutText(), lines: [...(site.lines?.(empty() ? undefined : state.draft.about) ?? []), ...state.draft.like.map(item => `Like: feedback ${item.no}`)], language: locale(), theme: theme(), width: innerWidth, height: innerHeight, release: bundleName() || version || 'unknown', time: `${new Date().toISOString().slice(0, 16)}Z`,
    ...(({ browser, browserVersion, device }) => ({ system: `${browser} ${browserVersion}`, device }))(detect({ ua: navigator.userAgent, touch: navigator.maxTouchPoints, short: Math.min(screen_.width, screen_.height) })),
  };
};
const screen_ = window.screen;

// ---------------------------------------------------------------- the guide, and what a feedback is about

/** The step or window of the guide that is open: the shared guide says it itself, a product with its own guide says it in site.js. */
function guideNow() {
  const now = window.SenditGuide?.now?.();
  if (now) return now;
  const said = site.guideNow?.();
  if (said !== undefined) return said;
  const own = site.tourStep?.();
  return own ? { at: 'step', title: own, label: String(site.about?.() || '').replace(/^[^:：]{1,12}[:：]\s*/, '') } : null;
}
/** The same in the reader's words, for example "Step 3 of 15". */
function guideWords(now) {
  if (!now) return '';
  if (now.label) return now.label;
  return now.step ? W().guideStep(now.step, now.of) : now.title || W().guideWindow;
}
const guideText = now => (now ? [now.at === 'step' ? '' : now.at === 'chapters' ? 'list of chapters' : 'first window', now.chapter, now.step && `step ${now.step} of ${now.of}`, now.title].filter(Boolean).join(' · ') : '');
/** For the report, in English: what the person chose. */
const aboutText = () => ({ page: 'this whole page', spot: 'a spot on the page', flow: 'a flow over several pages', guide: ['the user guide', guideText(state.draft.guide)].filter(Boolean).join(' · '), tool: 'the feedback tool' })[state.flow ? 'flow' : state.draft.subject] ?? '';
const sectionOf = screen => (state.flow ? screen : state.draft.subject === 'guide' ? ['User guide', guideText(state.draft.guide)].filter(Boolean).join(' · ') : state.draft.subject === 'tool' ? 'Feedback tool' : screen);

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
const skipped = node => root.contains(node) || node.matches('.sgg-dim,.sgg-ring') || node.matches('canvas,html,body') || Boolean(site.IGNORE && node.closest(site.IGNORE));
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
    if (/^[A-Za-z][A-Za-z_-]*\d?$/.test(at.id)) { steps.unshift(`#${CSS.escape(at.id)}`); break; }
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
    selector: node ? selectorOf(node) : '', anchor: owner ? selectorOf(owner) : '', dx: from ? box.x - from.left : box.x, dy: from ? box.y - from.top : box.y, film: filmOf(film ?? (node?.matches('video') ? node : null)), part: site.partId?.(node ?? owner) ?? '', component: componentAt(node ?? owner, site.COMPONENTS),
  };
  if (owner) owners.set(mark, owner);
  return mark;
}

// ---------------------------------------------------------------- the pieces

root.className = 'sgn-root';
root.translate = false;
const bar = h('div', { className: 'sgn-bar', 'data-undim': '' });
/** The first press asks what it is about. What is kept, or a running flow, opens again where it was. */
const press = () => {
  if (!panel.hidden) return state.flow ? close() : shut();
  if (!state.flow && empty()) { state.draft = fresh(); view = 'start'; }
  open();
};
const tab = button('', press, { 'aria-expanded': 'false', 'aria-controls': 'sgn-panel' });
bar.append(tab);
/** On a phone the tab is narrow, so that it covers little. A finger beside it means it as well: 48 px from the edge, as high as the tab or higher. What can be pressed on the page itself always comes first. */
const REACH = 48;
const CONTROL = 'a[href],button,input,select,textarea,label,summary,video,audio,iframe,canvas,[role="button"],[role="link"],[role="tab"],[role="checkbox"],[role="radio"],[role="switch"],[role="option"],[role^="menuitem"],[onclick],[contenteditable],[draggable="true"]';
let touched = null;
/** What takes a press at this place: a control, or the whole part that shows a hand. */
const pressable = (node) => {
  const control = node.closest(CONTROL);
  if (control) return control;
  let at = null;
  for (let part = node; part && part !== doc.body && getComputedStyle(part).cursor === 'pointer'; part = part.parentElement) at = part;
  return at;
};
/** A row or a card of a list: it can be pressed on all of its width, so its very edge may mean the tab. Never a button or a field, however wide. */
const row = (node) => { const box = node.getBoundingClientRect(); return !node.matches('button,input,select,textarea,label,summary,video,audio,iframe,canvas,[role="button"],[contenteditable]') && box.width > innerWidth / 2 && box.height >= 44; };
const besideTab = ({ clientX: x, clientY: y }) => {
  // What really lies under the finger: a browser names the nearest link as the target, also when the finger is beside it.
  const under = doc.elementFromPoint(x, y);
  if (bar.hidden || !panel.hidden || !layer.hidden || !under || root.contains(under) || (pressable(under) && !row(pressable(under)))) return false;
  const box = tab.getBoundingClientRect(), more = Math.max(0, (REACH - box.height) / 2);
  return x <= Math.max(REACH, box.right) && y >= box.top - more && y <= box.bottom + more;
};
addEventListener('touchstart', (event) => { const [one, two] = event.touches; touched = !two && besideTab(one) ? { x: one.clientX, y: one.clientY, at: event.timeStamp } : null; }, { passive: true });
addEventListener('touchend', (event) => {
  const from = touched, [one] = event.changedTouches;
  touched = null;
  // Only a short tap that stays where it began: a finger that scrolls or holds the text means the page.
  if (!from || !event.cancelable || Math.hypot(one.clientX - from.x, one.clientY - from.y) > 10 || event.timeStamp - from.at > 600) return;
  event.preventDefault();
  press();
}, { passive: false });
const panel = h('div', { className: 'sgn-panel', id: 'sgn-panel', hidden: true, role: 'dialog', 'aria-labelledby': 'sgn-title', 'data-lenis-prevent': '', 'data-undim': '' });
const note = h('textarea', { id: 'sgn-note', rows: 3, autocomplete: 'off', oninput: () => { if (view === 'report' && state.flow) { state.flow.note = note.value; reset(); save(); return; } begin(); bind(); state.draft.text = note.value; reset(); save(); if (note.value.length > 15_000) warn(); } });
/** While a flow runs and the panel is away: where the reader is, what is in the report, and how to go on. */
const strip = h('section', { className: 'sgn-walk', hidden: true, 'data-undim': '' });
const status = h('p', { className: 'sgn-status', role: 'status' });
// Who writes: from the personal link, or asked once here. The person always sees the name before sending and can correct it.
const who = createWho(window);
const whoName = h('input', { id: 'sgn-who', type: 'text', maxLength: 30, autocomplete: 'given-name', value: who.person()?.name ?? '', onchange: () => who.set(whoName.value) });
let renaming = false;
/** Asked once. Afterwards the name is shown, and can be changed. */
const whoField = () => {
  const words = WHO_WORDS[locale()];
  const known = who.person();
  if (known && !renaming) return [h('p', { className: 'sgn-from' }, `${W().from} `, h('b', { textContent: known.name }), button(W().change, () => { renaming = true; render(); whoName.focus({ preventScroll: true }); whoName.select(); }, { className: 'sgn-btn sgn-link', 'data-sgn': 'rename' }))];
  return [h('label', { htmlFor: 'sgn-who', textContent: words.label }), whoName, who.person() ? null : h('p', { className: 'sgn-q', textContent: words.hint })];
};
/** The name in the form, or false after asking for it. */
function named(typed) {
  if (isTest(typed)) return null;
  if (who.set(whoName.value)) { renaming = false; return who.person(); }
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
root.append(h('style', { textContent: STYLE + lookOf(site.LOOK) }), pins, bar, strip, panel, layer, live);
/** Every line that can be cut shows all of it: hover, keyboard focus or a tap. */
const tip = createTip(root);

let view = 'start'; // start, single (writing), earlier, choose (guide and tasks), walk, report, sent
let earlierFor = 'start'; // where the list of earlier reports was opened from
let find = '';
let last = null; // what was just sent or saved: { state, number, name }
let once = false; // the first mark opens the form by itself
let step = -1; // the step the reader stands at, in a running flow
let visitNumber = 0;
let added = 0; // the flag that was just put in the report
let sure = false;
let sureUnsent = null; // the reports the person saw when pressing Delete the first time
let retry = false;
let busy = false;
let attempt = 0;
let beside = null; // the tour card whose Feedback button opened the panel
let returnTo = null;
const earlier = createEarlier(window, { address: site.EARLIER ?? '', key: `sgn-own-1:${BASE}` });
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
  sender: outbox, panel: '.sgn-panel:not([hidden])', language: locale, look: site.careLook ?? LOOK, nameOf: site.nameOf, anchor: site.ownRetry, space: site.scroller,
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
  tab.setAttribute('aria-expanded', 'true');
  view = state.flow ? (['report', 'earlier'].includes(view) ? view : 'walk') : ['choose', 'earlier', 'start', 'sent'].includes(view) ? view : 'single';
  if (view === 'start' && !state.flow && !empty()) view = 'single'; // begun before a reload
  if (view === 'single' && !state.draft.subject) state.draft.subject = state.draft.marks.length ? 'spot' : 'page';
  if (state.flow && step < 0) step = state.flow.steps.length - 1;
  // A flag belongs to the screen the reader looks at now, also right after a change.
  if (view === 'walk' && empty()) record(); else render();
  followPins(); // marks kept from before a reload are drawn again with the panel
  if (focus) focusFirst();
}
const focusFirst = () => (panel.querySelector('#sgn-note') ?? panel.querySelector('.sgn-ask .sgn-btn,.sgn-sent .sgn-btn,#sgn-find') ?? panel.querySelector('button'))?.focus({ preventScroll: true });
/** The reader closed it, so it stays closed on the next page and the next visit. */
function shut() {
  shutHere = true;
  close();
}
function close(focus = true) {
  panel.hidden = true;
  tab.setAttribute('aria-expanded', 'false');
  if (view === 'report' || (state.flow && view === 'earlier')) view = 'walk';
  if (view === 'sent' || view === 'earlier') view = 'start';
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
  if (!marks.length) return null;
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
  view = 'choose';
  reset();
  render();
  panel.querySelector('.sgn-guide,.sgn-goal,.sgn-head .sgn-btn').focus({ preventScroll: true });
}

const countOf = flow => [W().steps(flow.steps.length), flow.flags.length ? W().flags(flow.flags.length) : ''].filter(Boolean).join(' · ');
/** A section or page in the reader's language, from `LABELS` or `pageLabel` in site.js. */
const wordOf = screen => site.LABELS?.[screen]?.[locale() === 'zh-TW' ? 1 : 0] ?? screen;
const labelNow = () => site.pageLabel?.(locale()) ?? wordOf(place().screen);
/** The name of a page as the reader knows it. The report keeps the English one. */
const nameOfStep = item => item.names?.[locale()] || wordOf(item.screen);
function drawStrip() {
  const w = W();
  const { flow } = state;
  const away = !flow || step < 0 || !panel.hidden || !layer.hidden || shutHere;
  strip.hidden = away;
  if (away) return;
  const at = flow.steps[step];
  const goal = FLOWS.find(item => item.id === flow.id)?.goal[locale() === 'zh-TW' ? 1 : 0];
  const waiting = !empty();
  const line = waiting ? w.waiting(flagAt() + 1) : added ? w.goOn : flow.steps.length > 1 || flow.flags.length ? countOf(flow) : w.begin;
  const had = strip.contains(doc.activeElement) ? doc.activeElement.dataset.sgn : '';
  strip.setAttribute('aria-label', flow.name);
  strip.replaceChildren(
    h('div', { className: 'sgn-top' }, h('b', { textContent: w.walk(step + 1, nameOfStep(at)), 'data-tip': '' }), button('×', () => { shut(); tab.focus({ preventScroll: true }); }, { className: 'sgn-btn sgn-x', 'aria-label': w.hide, title: w.hide, 'data-sgn': 'hide' })),
    ...(goal && flow.steps.length === 1 && !flow.flags.length && !waiting ? [h('p', { className: 'sgn-goalline', textContent: goal })] : []),
    h('p', { className: 'sgn-q', role: 'status', textContent: line }),
    h('div', { className: 'sgn-act' }, button(waiting ? w.goOnFlag : w.flagHere, () => open(), { className: 'sgn-btn sgn-btn--solid', 'data-sgn': 'flag' }), button(w.finish, () => { open(); finish(); }, { 'data-sgn': 'finish' })));
  if (had) strip.querySelector(`[data-sgn=${had}]`)?.focus({ preventScroll: true });
  followPins();
}
/** What goes along by itself, said before it is sent. */
const addedLine = () => h('p', { className: 'sgn-q sgn-small', textContent: `${W().privacy} ${W().added}`, 'data-sgn': 'added' });
const ICONS = {
  spot: '<circle cx="12" cy="12" r="7"/><path d="M12 2v5M12 17v5M2 12h5M17 12h5"/>', page: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>',
  flow: '<rect x="2.500" y="8" width="5" height="8" rx="1"/><rect x="16.500" y="8" width="5" height="8" rx="1"/><path d="M9.500 12h5M12.500 9.500 15 12l-2.500 2.500"/>', guide: '<path d="M12 6.500C10 5 7 4.500 3.500 5v13.500c3.500-.5 6.500 0 8.500 1.500 2-1.500 5-2 8.500-1.500V5c-3.500-.5-6.500 0-8.500 1.500zM12 6.500V20"/>',
  tool: '<path d="M4 5h16v11H11l-4 4v-4H4z"/><path d="M8 9h8M8 12h5"/>', earlier: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7v5l3.500 2"/>', open: '<path d="M12 6.500C10 5 7 4.500 3.500 5v13.500c3.500-.5 6.500 0 8.500 1.500 2-1.500 5-2 8.500-1.500V5c-3.500-.5-6.500 0-8.500 1.500zM12 6.500V20"/>',
};
const icon = (name) => { const box = h('span', { className: 'sgn-icon', 'aria-hidden': 'true' }); box.innerHTML = `<svg viewBox="0 0 24 24">${ICONS[name]}</svg>`; return box; };
const iconButton = (name, title, hint, click, look = '') => h('button', { type: 'button', className: `sgn-btn sgn-choice ${look}`.trim(), onclick: click, 'data-about': name }, icon(name), h('span', { className: 'sgn-words' }, h('b', { textContent: title }), hint ? h('span', { textContent: hint }) : null), h('span', { className: 'sgn-go2', 'aria-hidden': 'true', textContent: '›' }));
let moreOpen = false;
/** The one press that says what it is about. */
function choose(subject) {
  reset();
  if (subject === 'flow') return start(null);
  // Changing the subject keeps what is written and marked.
  state.draft = { ...state.draft, subject, guide: subject === 'guide' ? guideNow() : null };
  if (subject === 'spot') { once = true; return mark('spot'); }
  view = 'single';
  render();
  note.focus({ preventScroll: true });
}
/** What was chosen, with the way to change it. */
const aboutRow = (change) => {
  const w = W(), { subject, guide } = state.draft;
  const more = subject === 'guide' ? guideWords(guide) : subject === 'page' ? labelNow() : '';
  return h('div', { className: 'sgn-is', 'data-sgn': 'subject' }, icon(subject || 'page'), h('span', { className: 'sgn-words' }, h('b', { textContent: w.subject[subject || 'page'] }), more ? h('span', { textContent: more }) : null), button(w.change, change, { className: 'sgn-btn sgn-link' }));
};
const openGuide = () => { shut(); if (window.SenditGuide) window.SenditGuide.open(); else if (site.openGuide) site.openGuide(); else { shutHere = false; chooseFlow(); open(); } };

const finder = h('input', { id: 'sgn-find', type: 'search', autocomplete: 'off', oninput: () => { find = finder.value; render(); } });
/** The list of earlier reports, from the first window or while writing. */
async function showEarlier(from) {
  earlierFor = from;
  find = finder.value = '';
  view = 'earlier';
  reset();
  const asked = earlier.load();
  render();
  focusFirst();
  await asked;
  if (view === 'earlier') { render(); if (!panel.contains(doc.activeElement)) focusFirst(); }
}
const timeOf = (at) => { const date = new Date(at); return Number.isNaN(+date) ? '' : date.toLocaleString(locale() === 'zh-TW' ? 'zh-TW' : 'en-AU', { day: 'numeric', month: locale() === 'zh-TW' ? 'numeric' : 'short', hour: '2-digit', minute: '2-digit', hour12: false }); };
function earlierList() {
  const w = W();
  const all = earlier.all();
  if (earlier.state() === 'loading' && !all.length) return [h('p', { className: 'sgn-q', role: 'status', textContent: w.earlierLoad })];
  if (earlier.state() === 'failed') return [h('p', { role: 'status', textContent: w.earlierNo }), h('div', { className: 'sgn-act' }, button(w.retry, () => showEarlier(earlierFor), { className: 'sgn-btn sgn-btn--solid' }))];
  if (!all.length) return [h('p', { textContent: w.earlierNone })];
  const words = find.toLowerCase().split(/\s+/).filter(Boolean);
  const shown = all.filter(item => words.every(word => `${item.no} ${item.name} ${item.words}`.toLowerCase().includes(word)));
  finder.placeholder = w.earlierFind;
  finder.setAttribute('aria-label', w.earlierFind);
  return [h('p', { className: 'sgn-q sgn-first', textContent: earlier.shared ? w.earlierHint : w.earlierOwn }), all.length > 4 || find ? finder : null,
    shown.length ? h('ul', { className: 'sgn-old' }, ...shown.slice(0, 60).map((item) => {
      const chosen = state.draft.like.some(other => other.no === item.no);
      return h('li', {}, h('p', { className: 'sgn-oldtop' }, h('b', { textContent: item.no }), h('span', { textContent: `${item.name || w.noName} · ${timeOf(item.at)}` }), h('span', { className: 'sgn-tag', 'data-state': item.state, textContent: w.states[item.state] })),
        h('p', { className: 'sgn-oldwords', textContent: item.words, 'data-tip': '' }),
        button(chosen ? w.likeUsed : w.likeUse, () => useEarlier(item), { className: 'sgn-btn sgn-link', 'aria-pressed': String(chosen), 'aria-label': `${chosen ? w.likeUsed : w.likeUse}: ${item.no}` }));
    })) : h('p', { className: 'sgn-q', textContent: w.earlierNothing })];
}
/** The report being written keeps its words and marks; this one goes along as the example. */
function useEarlier(item) {
  const { draft } = state;
  begin();
  if (!draft.like.some(other => other.no === item.no)) draft.like = [...draft.like, { no: item.no, id: item.id, name: item.name, words: item.words.slice(0, 90) }].slice(-5);
  if (!draft.subject && !state.flow) draft.subject = 'page';
  view = state.flow ? (earlierFor === 'report' ? 'report' : 'walk') : 'single';
  save();
  render();
  note.focus({ preventScroll: true });
}
/** Draws the panel for what is going on now. `focus` is the value of the choice that was just pressed. */
function render(focus) {
  const w = W();
  const { draft, flow } = state;
  root.lang = locale();
  root.dataset.theme = theme();
  tab.textContent = flow && step >= 0 ? w.tabStep(step + 1) : w.tab;
  if (view !== 'report' && note.value !== draft.text) note.value = draft.text;
  drawStrip();
  if (panel.hidden) return;
  /** Title, a way back and the cross, at the same place in every window. */
  const head = (text, back) => h('div', { className: 'sgn-head' }, back ? button('‹', back, { className: 'sgn-btn sgn-back', 'aria-label': w.back, title: w.back }) : null, h('h2', { id: 'sgn-title', textContent: text }),
    button('×', () => (state.flow ? close() : shut()), { className: 'sgn-btn sgn-x', 'aria-label': w.close, title: w.close, 'data-sgn': 'close' }));
  const about = aboutLine();
  const toStart = () => { view = 'start'; reset(); render(); focusFirst(); };
  const tools = () => h('div', { className: 'sgn-row', role: 'group', 'aria-label': w.modes },
    button(draft.marks.length ? w.spotMore : w.spot, () => mark('spot')), button(w.area, () => mark('area')));
  /** Earlier reports chosen as an example, and the way to them. */
  const likes = () => h('div', { className: 'sgn-like' }, ...draft.like.map(item => h('span', { className: 'sgn-chip' }, h('span', { textContent: `${w.likeLine(item.no)}${item.name ? ` · ${item.name}` : ''} · ${item.words}`, 'data-tip': '' }),
    button('×', () => { draft.like = draft.like.filter(other => other !== item); reset(); save(); render(); }, { className: 'sgn-btn sgn-x', 'aria-label': w.likeRemove(item.no) }))),
  h('p', { className: 'sgn-likeask' }, h('span', { textContent: w.like }), button(w.likeAdd, () => showEarlier(view), { className: 'sgn-btn sgn-link', 'data-sgn': 'like' })));
  const placeholder = { guide: w.placeholderGuide, tool: w.placeholderTool }[flow ? '' : draft.subject] ?? (draft.marks.length > 1 ? w.placeholderMany : w.placeholder);
  if (note.placeholder !== placeholder) note.placeholder = placeholder;
  const kept = stores ? null : h('p', { className: 'sgn-q', textContent: w.noStore });
  const unsent = outbox.waiting();
  /** What is written down here and not sent yet. */
  const waitingLine = unsent ? h('div', { className: 'sgn-foot', 'data-sgn': 'waiting' }, h('p', { className: 'sgn-q', textContent: w.unsent(unsent) }), h('div', { className: 'sgn-row' },
    button(w.sendNow, async () => { say('saving'); if (!(await outbox.flush(true)).length) say('stillWaiting'); }), button(sureUnsent ? w.sure : w.dropUnsent, () => { if (sureUnsent) outbox.drop(sureUnsent); sureUnsent = sureUnsent ? null : outbox.ids(); render(); }))) : null;
  const deliver = kind => button(retry ? w.retry : w.submit, () => submit(kind), { className: 'sgn-btn sgn-btn--solid', disabled: busy, 'data-sgn': 'submit' });
  const hasGuide = Boolean(window.SenditGuide || GUIDES.length || site.openGuide);
  let parts;
  if (view === 'start') {
    const open = guideNow();
    const rows = ['spot', 'page', 'flow', ...(hasGuide || open ? ['guide'] : []), 'tool'];
    // Somebody who presses Feedback in the middle of the guide mostly means the guide.
    if (open) { rows.splice(rows.indexOf('guide'), 1); rows.unshift('guide'); }
    const hint = { spot: matchMedia('(pointer:coarse)').matches ? w.hint.spotTouch : w.hint.spot, page: w.hint.page(labelNow()), flow: w.hint.flow, guide: open ? w.hint.guideNow(guideWords(open)) : w.hint.guide, tool: w.hint.tool };
    parts = [head(w.title), h('p', { className: 'sgn-lab sgn-first', textContent: w.ask, id: 'sgn-asked' }),
      h('div', { className: 'sgn-ask', role: 'group', 'aria-labelledby': 'sgn-asked' }, ...rows.map(value => iconButton(value, w.subject[value], hint[value], () => choose(value)))),
      status, waitingLine,
      h('div', { className: 'sgn-foot' }, iconButton('earlier', earlier.state() === 'ready' && earlier.all().length ? w.earlierCount(earlier.all().length) : w.earlier, earlier.shared ? w.earlierAll : w.earlierMine, () => showEarlier('start'), 'sgn-plain'),
        hasGuide && !open ? iconButton('open', w.openGuide, '', openGuide, 'sgn-plain') : null)];
  } else if (view === 'earlier') {
    parts = [head(w.earlier, () => { view = earlierFor; reset(); render(); focusFirst(); }), ...earlierList()];
  } else if (view === 'sent' && last) {
    const saved = last.state === 'saved';
    parts = [head(saved ? w.savedTitle : w.sentTitle), h('div', { className: 'sgn-sent', 'data-state': last.state },
      h('p', { className: 'sgn-number', textContent: saved ? w.savedNumber(last.number) : w.sentNumber(last.number), 'data-sgn': 'number' }),
      h('p', { textContent: saved ? w.savedWhy : `${last.name ? w.sentThanks(last.name) : w.sentThanksPlain} ${w.sentWhere}` }),
      h('div', { className: 'sgn-act' }, button(w.close, shut, { className: 'sgn-btn sgn-btn--solid', 'data-sgn': 'close2' }), button(w.another, toStart))), status, saved ? waitingLine : null];
  } else if (view === 'choose') {
    const now = locale() === 'zh-TW' ? 1 : 0;
    parts = [head(GUIDES.length ? w.guides : w.subject.flow, toStart),
      ...(GUIDES.length ? [h('p', { className: 'sgn-q sgn-first', textContent: w.guideAbout }),
        ...GUIDES.map(item => h('button', { type: 'button', className: 'sgn-btn sgn-guide', onclick: () => showGuide(item), 'data-sgn': 'guide' }, item.name[now], ...(item.isNew ? [' ', h('em', { textContent: w.isNew })] : []), h('span', { textContent: item.goal[now] })))] : []),
      ...(FLOWS.length ? [h('p', { className: 'sgn-lab', textContent: w.tasks }), ...FLOWS.map(item => h('button', { type: 'button', className: 'sgn-btn sgn-goal', onclick: () => start(item) }, item.name[now], h('span', { textContent: item.goal[now] })))] : [])];
  } else if (view === 'walk' && flow) {
    const index = flagAt();
    const at = flow.steps[index];
    const here = flow.flags.filter(flag => shownAt(flag) === at.id);
    const more = h('details', { className: 'sgn-more', open: moreOpen || draft.between, ontoggle: (event) => { moreOpen = event.target.open; } }, h('summary', { textContent: w.more }),
      h('p', { className: 'sgn-lab', textContent: w.result }), choices(w.result, RESULTS.map(value => [value, w.results[value]]), at.result, value => setResult(at, value)),
      ...(index ? [h('p', { className: 'sgn-lab', textContent: w.about }), choices(w.about, [[false, w.here], [true, w.between(index, index + 1)]], draft.between, value => { draft.between = value; })] : []),
      ...(draft.between && index ? [h('p', { className: 'sgn-lab', textContent: w.reason }), choices(w.reason, Object.keys(REASONS).map(value => [value, w.reasons[value]]), draft.reason, value => { draft.reason = value; })] : []));
    parts = [head(w.walk(index + 1, nameOfStep(at))),
      here.length ? h('ol', { className: 'sgn-list', 'aria-label': w.already, style: 'margin-bottom:8px' }, ...here.map(flagRow)) : null,
      h('label', { htmlFor: 'sgn-note', textContent: w.note, className: 'sgn-first' }), note, marksList(), tools(), more,
      h('div', { className: 'sgn-act' }, button(w.add, () => addFlag(), { className: 'sgn-btn sgn-btn--solid' }), button(w.keep, () => close()), empty() ? button(w.finish, finish) : button(w.clear, () => { state.draft = fresh(); reset(); drawPins(); record(); })),
      status, kept];
  } else if (view === 'report' && flow) {
    const missed = missedSteps(flow, FLOWS);
    note.placeholder = w.placeholderFlow;
    if (note.value !== (flow.note ?? '')) note.value = flow.note ?? '';
    parts = [head(w.report, () => close()), h('p', { className: 'sgn-q sgn-first', textContent: countOf(flow) }),
      h('ol', { className: 'sgn-list' }, ...flow.steps.flatMap((item, index) => [
        h('li', { className: 'sgn-step' }, h('span', { className: 'sgn-num', textContent: index + 1 }), h('span', { textContent: nameOfStep(item), style: 'flex:1;min-width:0;overflow-wrap:anywhere' }),
          item.result === 'not-tested' ? null : h('span', { className: 'sgn-tag', textContent: w.results[item.result] }),
          flow.steps.length > 1 && !flow.flags.some(flag => flag.stepId === item.id || flag.toStepId === item.id) && button('×', () => removeStep(index), { className: 'sgn-btn sgn-x', 'aria-label': w.removeStep(index + 1) })),
        ...flow.flags.filter(flag => shownAt(flag) === item.id).map(flagRow),
      ])),
      missed.length ? h('p', { className: 'sgn-q', textContent: w.missed(missed.join(', ')) }) : null,
      h('label', { htmlFor: 'sgn-note', textContent: w.note }), note, likes(), ...whoField(), addedLine(),
      h('div', { className: 'sgn-act' }, deliver('flow'), button(w.keep, () => close())),
      status, waitingLine,
      h('div', { className: 'sgn-foot' }, h('div', { className: 'sgn-row' }, button(w.file, saveFile), button(sure ? w.sure : w.drop, dropFlow))), kept];
  } else {
    parts = [head(w.title, toStart), aboutRow(toStart), marksList(),
      ['guide', 'tool'].includes(draft.subject) ? null : tools(),
      h('label', { htmlFor: 'sgn-note', textContent: w.note }), note, likes(), ...whoField(), addedLine(),
      h('div', { className: 'sgn-act' }, deliver('note'), empty() ? null : button(w.clear, () => { state.draft = { ...fresh(), subject: draft.subject === 'spot' ? 'page' : draft.subject, guide: draft.guide }; reset(); save(); drawPins(); render(); note.focus({ preventScroll: true }); })),
      status, waitingLine, kept];
  }
  const scrolled = panel.scrollTop;
  const typing = doc.activeElement === note;
  const naming = doc.activeElement === whoName;
  const finding = doc.activeElement === finder;
  if (about && ['single', 'walk'].includes(view) && draft.subject !== 'guide') parts.splice(1, 0, h('p', { className: 'sgn-about', textContent: about, 'data-sgn': 'about' }));
  panel.replaceChildren(...parts.filter(Boolean));
  panel.scrollTop = scrolled;
  if (typing) note.focus({ preventScroll: true });
  if (naming) whoName.focus({ preventScroll: true });
  if (finding && finder.isConnected) finder.focus({ preventScroll: true });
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
  // On a phone the box of a guide step has its own Feedback button: the tab would lie on it.
  bar.hidden = !strip.hidden || (small && (!panel.hidden || !layer.hidden || window.SenditGuide?.now?.()?.at === 'step'));
  bar.style.bottom = `${Math.max(64, taken + 12)}px`;
  const low = small ? taken + 12 : Math.max(64, taken + 12);
  panel.style.bottom = `${low}px`;
  // The open panel says the same itself.
  if (care) { care.box.style.visibility = panel.hidden && layer.hidden ? '' : 'hidden'; }
  panel.style.maxHeight = `${innerHeight - low - 64}px`;
  strip.style.bottom = `${small ? low : Math.max(20, taken + 12)}px`;
  tool.style.bottom = `${taken + (small ? 12 : 20)}px`;
  const boxes = site.obstacles?.() ?? window.SenditGuide?.rects?.() ?? [];
  if (!small) { if (site.obstacles || boxes.length) keepClear(boxes, low); } else for (const box of boxes.filter(item => !item.lit)) {
    // On a phone the tab goes below or above a window of the guide, never on it.
    const own = bar.getBoundingClientRect();
    if (!own.height || box.top > own.bottom + 4 || box.bottom < own.top - 4) continue;
    if (innerHeight - box.bottom > own.height + 12) bar.style.bottom = `${Math.max(6, innerHeight - box.bottom - own.height - 8)}px`;
    else if (box.top > own.height + 20) bar.style.bottom = `${innerHeight - box.top + 8}px`;
  }
  tip.settle();
}
/** Beside a guided tour's card, never on it or on the control it points at: the tallest free place, nearest first. */
function keepClear(boxes, low) {
  const tall = bar.offsetHeight;
  const covered = bottom => boxes.some(box => !box.lit && box.left < 30 && box.right > 0 && box.top < innerHeight - bottom + 4 && box.bottom > innerHeight - bottom - tall - 4);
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
  live.textContent = W().markAdded(mark.n, nameOfMark(mark, W()));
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
    // A held section shows other things in the same place later on: there a mark belongs to its own moment of the page.
    const along = box && Math.abs(box.top + scrollY - (mark.y - mark.dy) - mark.scroll) < 3;
    const near = along || Math.abs(scrollY - mark.scroll / mark.tall * pageHeight()) < innerHeight * (mark.selector ? 1.2 : 0.35);
    const seen = box && near && box.width > 0 && (!owner || opacity(owner) > 0.15);
    if (!seen) { if (!node.hidden) node.hidden = true; continue; }
    const left = mark.selector ? box.left : box.left + mark.dx;
    const top = mark.selector ? box.top : box.top + mark.dy;
    const cut = cutOff(owner, left + (mark.w ? (mark.selector ? box.width : mark.w) / 2 : 0), top + (mark.w ? (mark.selector ? box.height : mark.h) / 2 : 0));
    if (node.hidden !== cut) node.hidden = cut; // never hidden and shown again within one frame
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
/** The nearest box around this place that scrolls by itself, or nothing when the page does. */
function scrollerAt(x, y, dx = 1, dy = 1) {
  for (let node = doc.elementsFromPoint(x, y).find(item => !root.contains(item)); node && node !== doc.body && node !== doc.documentElement; node = node.parentElement) {
    const style = getComputedStyle(node);
    if ((dy && /auto|scroll/.test(style.overflowY) && node.scrollHeight > node.clientHeight + 1) || (dx && /auto|scroll/.test(style.overflowX) && node.scrollWidth > node.clientWidth + 1)) return node;
  }
  return null;
}
/** Moves a list or a drawer under this place. False when the page itself should move. */
function moveBox(place, dx, dy) {
  for (let node = scrollerAt(place.x, place.y, dx, dy); node && node !== doc.body && node !== doc.documentElement; node = node.parentElement) {
    const [x, y] = [node.scrollLeft, node.scrollTop];
    if (/auto|scroll/.test(getComputedStyle(node).overflow)) node.scrollBy({ left: dx, top: dy, behavior: 'instant' });
    if (node.scrollLeft !== x || node.scrollTop !== y) return true;
  }
  return false;
}
const originOf = box => (box ? { x: box.getBoundingClientRect().left - box.scrollLeft, y: box.getBoundingClientRect().top - box.scrollTop } : { x: -scrollX, y: -scrollY });
/** The first corner stays on its place of the page while the page or a list moves. */
const hold = (point) => { const box = scrollerAt(point.x, point.y); return { ...point, box, origin: originOf(box) }; };
const held = (from) => { const now = originOf(from.box); return { x: from.x + now.x - from.origin.x, y: from.y + now.y - from.origin.y }; };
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
  if (corner) put(outline, boxOf(held(corner), at));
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
  once = false;
  // Escape or Write without a mark: back to the question, nothing was chosen yet.
  if (!state.flow && state.draft.subject === 'spot' && !state.draft.marks.length && !state.draft.text) { state.draft = fresh(); view = 'start'; } else if (!state.flow) view = 'single';
  delete doc.documentElement.dataset.sgnMarking;
  layer.hidden = true;
  bar.inert = false;
  corner = null;
  open();
}
function pick(point) {
  const { part, film } = partAt(point.x, point.y);
  const same = state.draft.marks.find(item => part && item.selector && ownerOf(item) === part);
  // A press never removes a mark: only its own × or Undo does.
  if (same) live.textContent = W().alreadyMarked(same.n);
  else if (part) { const box = part.getBoundingClientRect(); addMark(makeMark(kindOf(part), { x: box.left, y: box.top, w: box.width, h: box.height }, part)); }
  else addMark(makeMark('spot', point, null, film));
  if (once && state.draft.marks.length) { once = false; return stopMarking(); }
  setHint();
  if (same) hint.textContent = W().alreadyMarked(same.n);
  else if (state.draft.marks.length >= MARKS_MAX) hint.textContent = W().limit;
}
function takeArea(box) {
  corner = null;
  if (box.w > 5 && box.h > 5) addMark(makeMark('area', box, null, partAt(box.x + box.w / 2, box.y + box.h / 2).film));
  paint();
  if (once && state.draft.marks.length) { once = false; return stopMarking(); }
  setHint();
}
const setCorner = (point) => {
  if (corner) return takeArea(boxOf(held(corner), point));
  corner = hold(point);
  paint();
  setHint();
};
const pointOf = event => ({ x: Math.min(innerWidth - 1, Math.max(0, event.clientX)), y: Math.min(innerHeight - 1, Math.max(0, event.clientY)) });
const onTool = event => tool.contains(event.target);
let drag = null;
let looking = 0;
/** Once per frame, however many moves the pointer reports. */
function look() {
  cancelAnimationFrame(looking);
  looking = requestAnimationFrame(() => {
    if (layer.hidden) return;
    if (drag?.moved) put(outline, boxOf(held(drag.from), at));
    else if (!drag) paint(mode === 'spot' ? partAt(at.x, at.y).part : null);
  });
}
layer.addEventListener('pointerdown', (event) => {
  if (onTool(event) || event.button || !event.isPrimary) return;
  coarse = event.pointerType === 'touch';
  if (!coarse) { event.preventDefault(); layer.setPointerCapture(event.pointerId); }
  layer.focus({ preventScroll: true });
  cross.hidden = true;
  pointer = event.pointerId;
  drag = { from: hold(pointOf(event)), moved: false };
});
layer.addEventListener('pointermove', (event) => {
  if (!event.isPrimary || (onTool(event) && !drag)) return void paint();
  at = pointOf(event);
  if (drag && Math.hypot(at.x - drag.from.x, at.y - drag.from.y) > (coarse ? 10 : 4)) drag.moved = true;
  if (!coarse) look();
});
layer.addEventListener('pointerup', (event) => {
  if (!drag || event.pointerId !== pointer) return;
  const { from, moved } = drag;
  const end = pointOf(event);
  drag = null;
  at = end;
  if (moved && !coarse) { corner = null; takeArea(boxOf(held(from), end)); } else if (!moved && mode === 'area') setCorner(end);
  else if (!moved) { pick(end); paint(); }
});
for (const name of ['pointercancel', 'lostpointercapture']) layer.addEventListener(name, () => { if (drag) { drag = null; paint(); } });
addEventListener('scroll', () => { if (!layer.hidden && !coarse) look(); else if (!layer.hidden) paint(); }, { passive: true, capture: true });
// A finger moves the page by itself; a list or a drawer under it is moved here.
let finger = null;
layer.addEventListener('touchstart', (event) => {
  const { clientX: x, clientY: y } = event.touches[0];
  finger = !onTool(event) && scrollerAt(x, y, 0, 1) ? { x, y } : null;
}, { passive: true });
layer.addEventListener('touchmove', (event) => {
  if (!finger) return;
  event.preventDefault();
  const { clientX: x, clientY: y } = event.touches[0];
  moveBox(finger, 0, finger.y - y);
  finger = { x, y };
}, { passive: false });
layer.addEventListener('wheel', (event) => {
  if (event.ctrlKey || onTool(event)) return;
  const by = event.deltaMode === 1 ? 32 : event.deltaMode === 2 ? innerHeight : 1;
  if (moveBox(pointOf(event), event.deltaX * by, event.deltaY * by)) { event.preventDefault(); event.stopPropagation(); }
}, { passive: false });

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
  const page = { PageUp: -0.9, PageDown: 0.9 }[event.key];
  if (page) { if (moveBox(at, 0, page * innerHeight)) event.preventDefault(); return; }
  // Typing is writing: the note opens with what was typed.
  if ((event.key.length === 1 && event.key !== ' ') || event.isComposing || event.keyCode === 229) return stopMarking();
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
  if (result.added && site.pageLabel) flow.steps[result.index].names = { en: site.pageLabel('en'), 'zh-TW': site.pageLabel('zh-TW') };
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
  note.focus({ preventScroll: true });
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
  view = 'start';
  reset();
  save();
  drawPins();
  render();
  focusFirst();
}

let toldAbout = '';
// A step is a section somebody rests at for a moment, or another page. Passing by adds nothing.
/** An app keeps one address for several pages: there another name is another page. */
const pathNow = () => (SECTIONS.length ? location.pathname : `${location.pathname} ${place().screen}`);
let lastPath = pathNow();
let lastY = scrollY;
let still = Date.now();
setInterval(() => {
  if (root.dataset.theme !== theme() || root.lang !== locale()) render();
  // The guide went on while the window is open: what it says about the guide goes on too.
  if (!panel.hidden && layer.hidden && !busy) { const at = JSON.stringify([aboutLine() || '', view === 'start' ? guideNow() : '']); if (at !== toldAbout) { toldAbout = at; render(); } }
  position();
  const moved = Math.abs(scrollY - lastY) > 3;
  lastY = scrollY;
  if (moved) still = Date.now();
  if (pathNow() !== lastPath) {
    lastPath = pathNow();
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

/** The shared parts under the marks, for our own search. Beside the text, never in it: people read the text. */
const partsOf = marks => marks.filter(mark => mark.component).map(mark => ({ n: mark.n, ...mark.component }));
/**
 * What leaves this browser: of an address only our own page words, everything else is ":id". An order, a product, an email or a key never goes along.
 * The address itself stays here, so that a mark on another page is found again.
 */
const outPath = path => (path ? (site.reportPath ?? safeAddress)(path) : path);
const outMark = mark => ({ ...mark, path: outPath(mark.path) });
const outFlow = flow => flow && { ...flow, steps: flow.steps.map(step => ({ ...step, path: outPath(step.path) })), flags: flow.flags.map(flag => ({ ...flag, marks: flag.marks.map(outMark) })) };
/** What goes to the receiver. All words of a flow are in its text, so its note is only the beginning of them and becomes the title. */
function bodyOf(kind, person, typed, walked, facts, now = context()) {
  const draft = { ...state.draft, marks: state.draft.marks.map(outMark) }, flow = outFlow(walked), about = { ...now, page: outPath(now.page) };
  const lined = { ...about, lines: [...(isTest(typed) ? [] : [fromLine(person)]), ...(about.lines ?? [])] };
  const words = flow ? [flow.note?.trim(), ...flow.flags.map(flag => flag.note)].filter(Boolean).join(' / ') : '';
  const guide = flow ? null : draft.guide;
  const own = draft.subject === 'tool' ? [{ id: TOOL, family: familyOf(TOOL) }] : draft.subject === 'guide' ? [{ id: GUIDE, family: familyOf(GUIDE) }] : [];
  return {
    kind, text: kind === 'flow' ? composeReport(flow, lined, FLOWS) : composeNote(lined, draft.marks, signed(person, typed)), facts, ...(found ? { fault: found } : {}), page: about.page, language: about.language, marks: draft.marks,
    tourStep: guide ? guideText(guide) : site.tourStep?.(empty() ? undefined : draft.about) ?? '',
    note: signed(person, kind === 'flow' ? clip(flow.name === 'Free walk' ? words : `${flow.name}${words ? `: ${words}` : ''}`, 1000) : typed), section: kind === 'flow' ? '' : about.section,
    reason: kind === 'flow' ? [...new Set(flow.flags.map(flag => WORDS.en.reasons[flag.reason]).filter(Boolean))].join(', ') : '',
    subject: kind === 'flow' ? 'flow' : draft.subject || 'page', from: person ? { name: person.name, how: person.how } : null, version, window: [innerWidth, innerHeight],
    components: kind === 'flow' ? flow.flags.flatMap(flag => partsOf(flag.marks)) : [...partsOf(draft.marks), ...own],
    ...(guide ? { guide: { at: guide.at, chapter: guide.chapter ?? '', step: guide.step ?? 0, of: guide.of ?? 0, title: guide.title ?? '', id: guide.id ?? '' } } : {}),
    ...(draft.like.length ? { like: draft.like.map(({ no, id }) => ({ no, id })) } : {}),
    ...(kind === 'flow' ? { steps: flow.steps.map(({ screen, path, result }, index) => ({ n: index + 1, section: screen, page: path, result })) } : {}),
  };
}
/** How many characters are too many, with the flag that is being written and room for the browser's facts. */
function excess() {
  const { flow, draft } = state;
  const person = who.person() ?? { name: 'x'.repeat(30), how: 'typed' };
  if (!flow) return tooMany(bodyOf('note', person, note.value.trim(), null, null), 3000);
  if (view === 'report') return tooMany(bodyOf('flow', person, '', flow, null), 3000);
  const writing = { number: 999, stepId: flow.steps[flagAt()]?.id, note: draft.text.trim(), marks: draft.marks };
  return tooMany(bodyOf('flow', person, '', { ...flow, flags: [...flow.flags, writing] }, null), 3000);
}
async function submit(kind) {
  if (busy) return;
  const { flow } = state;
  const about = context();
  const typed = note.value.trim();
  // What may not be sent is said first, then who writes.
  const early = kind === 'flow' && !typed ? '' : refusal(typed);
  if (early) { say(early); note.focus({ preventScroll: true }); return; }
  // Somebody who walked the pages and wrote nothing at all has nothing to send yet.
  if (kind === 'flow' && !typed && !flow.flags.length) { say('empty'); note.focus({ preventScroll: true }); return; }
  const person = named(typed || flow?.flags[0]?.note || '');
  if (person === false) return;
  // The words are fixed here, at the press: what is typed while the browser answers is not sent with them.
  const body = bodyOf(kind, person, typed, flow, null, about);
  const { text } = body;
  const over = tooMany(body);
  if (over) { say('tooLong', over); note.focus({ preventScroll: true }); return; }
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
    last = { state: answer.state, number: answer.receipt, name: person?.name ?? '' };
    if (answer.state === 'sent') earlier.add({ no: answer.receipt, id: answer.id, at: new Date().toISOString(), name: person?.name ?? '', state: 'sent', words: typed || body.note });
    state = { draft: fresh(), flow: null };
    step = -1;
    view = 'sent';
    say('');
    save();
    drawPins();
    render();
    focusFirst();
    live.textContent = answer.state === 'sent' ? W().sent(answer.receipt) : W().saved(answer.receipt);
    return;
  }
  retry = true;
  render();
  say({ sent: 'sent', saved: 'saved', refused: 'notTaken', tooLong: 'tooLong' }[answer?.state] ?? 'failed', answer?.over ?? answer?.receipt);
}
function saveFile() {
  const file = new Blob([JSON.stringify(reportFile(outFlow(state.flow), context(), FLOWS), null, 2)], { type: 'application/json' });
  const link = h('a', { href: URL.createObjectURL(file), download: `web-flow-report-${state.flow.created.slice(0, 10)}.json` });
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 4000);
  say('savedFile');
}

addEventListener('resize', position);
// Somebody who simply starts to type means this page.
panel.addEventListener('keydown', (event) => { if (view === 'start' && event.key.length === 1 && event.key !== ' ' && !event.metaKey && !event.ctrlKey && !event.altKey) choose('page'); });
panel.addEventListener('keydown', (event) => { if (event.key === 'Escape') { event.stopPropagation(); if (state.flow) close(); else shut(); } });
if (state.flow) { step = state.flow.steps.length - 1; visitNumber = Math.max(0, ...state.flow.steps.map(item => item.visit)) + (state.flow.steps.at(-1)?.path === safePath(location.pathname) ? 0 : 1); view = 'walk'; }
doc.body.append(root);
site.setup?.(root, position);
/** For a button elsewhere on the page, such as the one on a guided tour's card. */
export function openFeedback({ anchor, about } = {}) {
  beside = anchor ?? null;
  returnTo = doc.activeElement === doc.body ? null : doc.activeElement;
  if (!state.flow && empty()) {
    const now = guideNow();
    state.draft = fresh();
    if (about === 'guide' || (now && anchor)) { state.draft.subject = 'guide'; state.draft.guide = now; view = 'single'; } else view = 'start';
  }
  open();
}
drawPins();
render();
position();
// A review page may start with the window open, without taking the cursor. It closes when the reader goes on without using it.
if (site.OPEN_AT_START && !shutHere && !state.flow && empty()) {
  view = 'start';
  open(false);
  const leave = () => {
    if (scrollY < innerHeight / 2) return;
    removeEventListener('scroll', leave);
    if (!panel.hidden && view === 'start' && !panel.contains(doc.activeElement)) close(false);
  };
  addEventListener('scroll', leave, { passive: true });
}
// Known at once when somebody opens the list. A receiver without a list has only what this browser sent.
if (earlier.shared) setTimeout(() => earlier.load().then(() => { if (view === 'start' && !panel.hidden) render(); }), 1500);
/** For a guide or a page of ours: where the open windows of the tool stand, and whether somebody is using it. */
window.SenditFeedback = { open: openFeedback, place: position, busy: () => !panel.hidden || !layer.hidden, answered: requestAnswered, failed: async (what, where) => Boolean(await faults?.found({ what, where })), root };
