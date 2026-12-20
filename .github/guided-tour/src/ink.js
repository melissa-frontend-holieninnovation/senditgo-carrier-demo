// The feedback panel. index.js imports this file only when the current browser tab turned the tool on, or when a
// visitor presses Feedback in a tour's step card.
//
// Feedback opens a small panel: mark a spot, drag an area or keep the whole screen, type what got in the way, then
// Submit feedback or Copy feedback. The text names the page, language, theme, window size, the marked area, the
// control under it, the demo release and the time and, inside a tour, the tour, the step and its title, followed by
// the feedback as typed. It carries no name, email address or account.
//
// Where the opening window hands the page a save function (a private window on the team's own computer), Submit feedback sends the
// text through it and shows the receipt. On the public site Submit feedback copies the text and opens the public
// feedback form (feedback-form.js) in a new tab for the visitor to paste it into. Nothing else leaves the page: no
// network request, no storage other than the tab's on/off flag (written by index.js and by Done), no globals.
//
// It stays out of the guided tour's way: its layers sit below the tour overlay, the tour guard lets events inside
// this tool's own root through (guard.js), and it never starts, advances, restarts or ends a tour. A demo menu closes
// when anything outside it is clicked, so to mark an open menu use Whole screen, or start marking from the keyboard.

import { localeOf } from './engine.js';
import { FEEDBACK_FORM_URL } from './feedback-form.js';
import { setToolRoot, splitParam } from './guard.js';
import { tours } from './tours/index.js';

const KEY = 'sg-ink';
// This file is served from <base>tour/ink.js: the site base is one folder up. The context line shows paths below it.
const SITE_BASE = new URL('..', import.meta.url).pathname;
/** A page path as the visitor reads it: without the site's base folder. */
export const shortPath = (path, base = SITE_BASE) => (base.length > 1 && path.startsWith(base) ? `/${path.slice(base.length)}` : path);
const SWITCH = 'ink';
/** The longest whole text, context included, that a save function accepts. */
export const NOTE_MAX = 1900;
const NAME_MAX = 60;
// A tour value is kept only when it names a real tour (or an old id a tour still answers to).
const TOUR_IDS = new Set(tours.flatMap((tour) => [tour.id, ...(tour.aliases || [])]));
const KEPT_PARAMS = { step: /^\d{1,3}$/, lang: /^[a-z]{2}(-[A-Za-z]{2,4})?$/ };
/** The refusals every way out applies: no email address, credential or link in the feedback. */
export const REFUSED = /(?:bearer\s+|password\s*=|[\w.+-]+@[\w-]+\.[\w.]+|https?:\/\/|www\.|[\x00-\x08\x0b-\x1f])/i;

export const WORDS = {
  en: {
    tab: 'Feedback',
    off: 'Done',
    title: 'Submit feedback',
    about: (c) => `About: ${c.title} · ${c.step ? `step ${c.step} of ${c.total}` : 'end of the tour'} · ${c.path}`,
    modes: 'What to mark',
    spot: 'Mark a spot',
    area: 'Drag an area',
    whole: 'Whole screen',
    note: 'Your feedback',
    placeholder: 'What got in your way?',
    submit: 'Submit feedback',
    copy: 'Copy feedback',
    close: 'Close',
    privacy: "Your feedback goes to the SenditGo team. Please don't include personal details.",
    quiet: 'Submit feedback copies it and opens the feedback form, where you paste it. Copy feedback only copies it.',
    quietNoForm: 'Copy feedback, then paste it to your SenditGo contact.',
    quietSave: 'Submit feedback sends it. Copy feedback only copies it.',
    copied: 'Copied.',
    opened: 'Copied. Paste it into the feedback form that opened in a new tab.',
    openForm: 'Open the feedback form',
    cantSend: "Can't send from here. Copy it and paste it to your SenditGo contact.",
    empty: 'Type your feedback first.',
    refused: 'Use a short description without email, credentials or links.',
    tooLong: 'Keep the feedback under 1,900 characters.',
    blocked: 'Copy was blocked. The feedback is selected below: press Ctrl+C or ⌘C.',
    layer: 'Marking',
    hintSpot: 'Click a spot, or move with the arrow keys (Shift moves 10 px) and press Enter. Esc goes back.',
    hintArea: 'Drag an area, or use the arrow keys (Shift moves 10 px) and press Enter at each corner. Esc goes back.',
    hintCorner: 'Move to the opposite corner and press Enter. Esc goes back.',
    tooSmall: 'Drag an area with a width and a height, or press Esc to go back.',
    markedWhole: 'Marked: whole screen',
    markedSpot: (m) => `Marked: spot ${m.x}, ${m.y}`,
    markedArea: (m) => `Marked: area ${m.x}, ${m.y} · ${m.w} × ${m.h} px`,
    fallback: 'Feedback to copy',
    saving: 'Sending…',
    saved: (id) => `Thanks, feedback sent. · ${id}`,
    kept: (id) => `Kept on this computer · ${id}. It is sent when the connection is back.`,
    unsaved: (why) => `Not sent${why ? `: ${why}` : '.'} Copy feedback still works.`,
  },
  'zh-TW': {
    tab: '意見回饋',
    off: '完成',
    title: '提交意見回饋',
    about: (c) => `關於：${c.title} · ${c.step ? `第 ${c.step}／${c.total} 步` : '導覽結尾'} · ${c.path}`,
    modes: '要標示的範圍',
    spot: '標出位置',
    area: '框選範圍',
    whole: '整個畫面',
    note: '你的意見',
    placeholder: '哪裡讓你卡住？',
    submit: '提交意見回饋',
    copy: '複製意見回饋',
    close: '關閉',
    privacy: '你的意見會送給 SenditGo 團隊，請勿填寫個人資料。',
    quiet: '「提交意見回饋」會複製內容並開啟意見表單，請貼上後送出；「複製意見回饋」只會複製。',
    quietNoForm: '請複製意見回饋，再貼給你的 SenditGo 聯絡人。',
    quietSave: '「提交意見回饋」會送出內容；「複製意見回饋」只會複製。',
    copied: '已複製。',
    opened: '已複製，請貼到新分頁開啟的意見表單。',
    openForm: '開啟意見表單',
    cantSend: '這裡無法直接送出，請複製後貼給你的 SenditGo 聯絡人。',
    empty: '請先輸入你的意見。',
    refused: '請簡短描述，不要包含電子郵件、帳號密碼或連結。',
    tooLong: '意見回饋請少於 1,900 個字元。',
    blocked: '無法自動複製。下方文字已選取，請按 Ctrl+C 或 ⌘C。',
    layer: '標示中',
    hintSpot: '點選一個位置，或用方向鍵移動（按住 Shift 一次移動 10 px）再按 Enter。按 Esc 返回。',
    hintArea: '拖曳框選範圍，或用方向鍵移動（按住 Shift 一次移動 10 px），在兩個對角各按一次 Enter。按 Esc 返回。',
    hintCorner: '移到對角再按 Enter。按 Esc 返回。',
    tooSmall: '框選的範圍需要有寬度和高度，或按 Esc 返回。',
    markedWhole: '已標示：整個畫面',
    markedSpot: (m) => `已標示：位置 ${m.x}, ${m.y}`,
    markedArea: (m) => `已標示：範圍 ${m.x}, ${m.y} · ${m.w} × ${m.h} px`,
    fallback: '要複製的內容',
    saving: '傳送中…',
    saved: (id) => `已送出，謝謝你的回饋。· ${id}`,
    kept: (id) => `已存在這台電腦 · ${id}，連線恢復後會送出。`,
    unsaved: (why) => `未送出${why ? `：${why}` : '。'}仍可使用「複製意見回饋」。`,
  },
};

/** Why this feedback cannot be sent or copied as it is, or '' when it can. Checks the whole text. */
export function refusal(typed, whole) {
  if (!String(typed || '').trim()) return 'empty';
  if (REFUSED.test(typed)) return 'refused';
  if (String(whole || typed).length > NOTE_MAX) return 'tooLong';
  return '';
}

// ---------------------------------------------------------------- what the note says (pure, tested)

/** The page's language, by the same rule as the tour: zh… is zh-TW, everything else English. */
export function pageLocale(doc, search) {
  let asked = null;
  try {
    asked = new URLSearchParams(search || '').get('lang');
  } catch {
    asked = null;
  }
  return localeOf(doc.documentElement.getAttribute('lang') || asked);
}

/** Path plus only the tour, step and lang parameters (each checked); never the hash or any other parameter. */
export function pagePath(location, known = TOUR_IDS) {
  const kept = new URLSearchParams();
  let params;
  try {
    params = new URLSearchParams(location.search || '');
  } catch {
    params = new URLSearchParams();
  }
  const tour = params.get('tour');
  if (tour !== null && known.has(tour)) kept.set('tour', tour);
  for (const [name, pattern] of Object.entries(KEPT_PARAMS)) {
    const value = params.get(name);
    if (value !== null && pattern.test(value)) kept.set(name, value);
  }
  const query = kept.toString();
  return `${location.pathname}${query ? `?${query}` : ''}`;
}

const channels = (colour) => {
  const match = /rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,\s/]+([\d.]+%?))?/.exec(String(colour || ''));
  if (!match) return null;
  const alpha = match[4] === undefined ? 1 : match[4].endsWith('%') ? parseFloat(match[4]) / 100 : parseFloat(match[4]);
  return { r: +match[1], g: +match[2], b: +match[3], a: alpha };
};
const luminance = ({ r, g, b }) => {
  const lin = (c) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
};

/** The demo marks its theme as <html data-theme="light|dark">; the page background decides only when that is missing. */
export function themeOf(doc, win) {
  const marked = doc.documentElement.getAttribute('data-theme');
  if (marked === 'light' || marked === 'dark') return marked;
  for (const node of [doc.body, doc.documentElement]) {
    if (!node) continue;
    const colour = channels(win.getComputedStyle(node).backgroundColor);
    if (colour && colour.a > 0) return luminance(colour) > 0.4 ? 'light' : 'dark';
  }
  return 'light';
}

/** File name of the demo's own app bundle, from the page's script tag (nothing is fetched). */
export function releaseOf(doc) {
  for (const script of doc.querySelectorAll('script[src]')) {
    const match = /(?:^|\/)assets\/(index-[\w-]+\.js)(?:[?#].*)?$/.exec(script.getAttribute('src') || '');
    if (match) return match[1];
  }
  return 'unknown';
}

const clip = (text, max = NAME_MAX) => {
  const flat = String(text || '').replace(/\s+/g, ' ').trim();
  return flat.length > max ? `${flat.slice(0, max - 1)}…` : flat;
};
// Never read from these: form fields (their default text and options), editable text, and anything not shown.
const UNREAD = 'input, textarea, select, option, [contenteditable]:not([contenteditable="false"]), [hidden], ' +
  '[aria-hidden="true"], script, style, template, noscript';
const unseen = (node, win) => {
  if (node.isContentEditable || node.matches('[contenteditable]:not([contenteditable="false"]), [hidden], [aria-hidden="true"]')) return true;
  const style = win?.getComputedStyle?.(node);
  return Boolean(style && (style.display === 'none' || style.visibility === 'hidden' || style.visibility === 'collapse' ||
    Number(style.opacity) === 0));
};
const unread = (node, win) => {
  if (node.matches(UNREAD) || unseen(node, win)) return true;
  const box = node.getBoundingClientRect?.();
  return Boolean(box && box.width <= 1 && box.height <= 1);
};
// The element itself must be readable, and no ancestor may be hidden, invisible or editable (editability and
// opacity are not always visible on the element itself).
const readableFrom = (node, win) => {
  if (unread(node, win)) return false;
  for (let up = node.parentElement; up && up !== up.ownerDocument?.body; up = up.parentElement)
    if (unseen(up, win)) return false;
  return true;
};

/** Text a person can see in this element, leaving out form fields, editable text and hidden parts. */
export function visibleText(node, win) {
  if (!readableFrom(node, win)) return '';
  let out = '';
  const walk = (parent) => {
    for (const child of parent.childNodes || []) {
      if (out.length > 4 * NAME_MAX) return;
      if (child.nodeType === 3) out += child.nodeValue;
      else if (child.nodeType === 1 && !unread(child, win)) walk(child);
    }
  };
  walk(node);
  return out.replace(/\s+/g, ' ').trim();
}

/** A name a person would recognise: aria-label, its label, or its own short visible text. Never a typed value. */
function nameOf(node, win) {
  const label = node.getAttribute('aria-label');
  if (label && label.trim()) return clip(label);
  const labels = node.labels ? [...node.labels].map((item) => visibleText(item, win)).join(' ') : '';
  if (labels.trim()) return clip(labels);
  if (unread(node, win)) return '';
  const text = visibleText(node, win);
  return text && text.length <= NAME_MAX ? text : '';
}

/** The nearest data-testid under a point, skipping this tool and the tour overlay. */
export function componentAt(doc, point, skip) {
  if (!point || typeof doc.elementsFromPoint !== 'function') return 'unknown';
  for (const node of doc.elementsFromPoint(point.x, point.y)) {
    if ((skip && skip.contains(node)) || node.closest('.sgt-root')) continue;
    const owner = node.closest('[data-testid]');
    if (!owner) return 'unknown';
    const id = clip(owner.getAttribute('data-testid'));
    const name = nameOf(owner, doc.defaultView);
    return name && name !== id ? `${id} · "${name}"` : id;
  }
  return 'unknown';
}

export function describeMark(mark) {
  if (!mark) return 'whole screen';
  if (mark.w) return `area x ${mark.x}, y ${mark.y}, width ${mark.w}, height ${mark.h} (CSS px)`;
  return `spot x ${mark.x}, y ${mark.y} (CSS px)`;
}

/** The tour lines: id, step and the step's title, from the tour runner's own context (never from the page). */
export function tourLines(c) {
  if (!c || !c.tourId) return [];
  const id = clip(c.tourId);
  const title = clip(c.title);
  const step = c.step ? `${c.step} of ${c.total}` : `end of the tour (${c.total} steps)`;
  const label = clip(c.label);
  return [`Tour: ${id}${title ? ` · ${title}` : ''}`, `Step: ${step}${label ? ` · ${label}` : ''}`];
}

/** The text that is copied or sent. Field labels stay English; the feedback is exactly as typed. */
export function composeNote(f) {
  return [
    `Page: ${f.page}`,
    ...tourLines(f.tour),
    `Language: ${f.language}`,
    `Theme: ${f.theme}`,
    `Window: ${f.width} × ${f.height}`,
    `Marked: ${describeMark(f.mark)}`,
    `Component: ${f.component || 'unknown'}`,
    `Demo release: ${f.release}`,
    ...(f.time ? [`Time: ${f.time}`] : []),
    'Feedback:',
    f.text,
  ].join('\n');
}

/** The running tour's context, read from the tour runner on this page, or null outside a tour. */
export function tourContext(win) {
  try {
    const c = win.SenditGoTour?.context?.();
    return c && typeof c.tourId === 'string' && TOUR_IDS.has(c.tourId) ? c : null;
  } catch {
    return null;
  }
}

/** The time to the minute, in UTC, so a reader in any office can order the feedback. */
export const minuteOf = (date) => `${date.toISOString().slice(0, 16)}Z`;

export function snapshot(win, mark, component, text, now = new Date()) {
  const doc = win.document;
  return composeNote({
    page: pagePath(win.location),
    tour: tourContext(win),
    language: pageLocale(doc, win.location.search),
    theme: themeOf(doc, win),
    width: win.innerWidth,
    height: win.innerHeight,
    mark,
    component,
    release: releaseOf(doc),
    time: minuteOf(now),
    text,
  });
}

// ---------------------------------------------------------------- the look

const STYLE = `
.sgn-root{position:fixed;top:0;left:0;width:0;height:0;z-index:2147482900;
  --sgn-action:var(--color-action,#003df2);--sgn-on-action:var(--color-text-on-action,#f2f7ff);
  --sgn-surface:var(--color-bg-surface,#0d1f3c);--sgn-text:var(--color-text-primary,#f2f7ff);
  --sgn-quiet:var(--color-text-secondary,#adbacd);--sgn-border:var(--color-border-control,#5a6b85);
  --sgn-focus:var(--color-focus,#7db9ff);
  font-family:var(--font-ui,'Inter Variable',Inter,system-ui,-apple-system,'Segoe UI',sans-serif);font-size:14px;line-height:1.4;
  color:var(--sgn-text)}
.sgn-root *{box-sizing:border-box}
.sgn-root [hidden]{display:none!important}
/* A narrow tab on the left edge, above the rail's Settings button: no tour points at this strip. */
.sgn-bar{position:fixed;left:0;bottom:64px;display:flex;flex-direction:row-reverse;gap:4px;padding:3px 1px;
  writing-mode:vertical-rl;transform:rotate(180deg);
  border:1px solid var(--sgn-border);border-right:0;border-radius:8px 0 0 8px;background:var(--sgn-surface);
  box-shadow:var(--shadow-popover,0 4px 12px rgba(3,8,16,.35));z-index:2147482900}
.sgn-root:lang(zh) .sgn-bar{transform:none;flex-direction:row;text-orientation:upright;border:1px solid var(--sgn-border);border-left:0;border-radius:0 8px 8px 0}
.sgn-bar .sgn-btn{padding:10px 0;min-height:24px;min-width:24px;width:24px;line-height:22px;font-size:13px;letter-spacing:.02em}
.sgn-btn{min-height:28px;min-width:24px;padding:3px 10px;border:1px solid transparent;border-radius:6px;font:inherit;font-weight:600;
  color:var(--sgn-text);background:transparent;cursor:pointer;white-space:nowrap}
.sgn-btn:hover{border-color:var(--sgn-border)}
.sgn-btn[aria-pressed="true"],.sgn-btn[aria-expanded="true"]{border-color:var(--sgn-action);box-shadow:inset 0 0 0 1px var(--sgn-action)}
.sgn-btn--solid{background:var(--sgn-action);color:var(--sgn-on-action)}
.sgn-root :focus-visible{outline:2px solid var(--sgn-focus);outline-offset:2px}
.sgn-panel{position:fixed;width:372px;max-width:calc(100vw - 32px);max-height:calc(100vh - 72px);overflow:auto;
  padding:14px 16px;border:1px solid var(--sgn-border);border-radius:10px;background:var(--sgn-surface);
  box-shadow:var(--shadow-popover,0 12px 32px -8px rgba(3,8,16,.6));z-index:2147482900}
.sgn-panel h2{margin:0 0 10px;font-size:15px;font-weight:700}
.sgn-modes{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 8px}
.sgn-modes .sgn-btn{border-color:var(--sgn-border)}
.sgn-marked,.sgn-quiet,.sgn-status,.sgn-privacy{margin:6px 0 0;color:var(--sgn-quiet);font-size:13px}
.sgn-about{margin:0 0 8px;padding:4px 8px;border:1px solid var(--sgn-border);border-radius:6px;font-size:12px;color:var(--sgn-quiet);overflow-wrap:anywhere}
.sgn-form{display:inline-block;margin:6px 0 0;color:var(--sgn-text);font-size:13px;font-weight:600;text-decoration:underline;text-underline-offset:3px}
.sgn-panel textarea::placeholder{color:var(--sgn-quiet);opacity:1}
.sgn-status{color:var(--sgn-text)}
.sgn-status:empty{display:none}
.sgn-panel label{display:block;margin:10px 0 4px;font-weight:600}
.sgn-panel textarea{display:block;width:100%;min-height:84px;resize:vertical;padding:6px 8px;border:1px solid var(--sgn-border);
  border-radius:6px;font:inherit;color:var(--sgn-text);background:transparent}
.sgn-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}
.sgn-actions .sgn-btn{flex:0 0 auto}
.sgn-panel--compact{width:372px;padding:10px 12px}
.sgn-panel--compact h2{margin-bottom:6px}
.sgn-panel--compact .sgn-modes{flex-wrap:nowrap;gap:4px;margin-bottom:4px}
.sgn-panel--compact .sgn-modes .sgn-btn{padding:3px 7px;font-size:13px}
.sgn-panel--compact label{margin-top:6px}
.sgn-panel--compact textarea{min-height:52px;height:52px}
.sgn-panel--compact .sgn-actions{margin-top:6px}
.sgn-fallback{margin-top:8px;min-height:120px;font-size:12px}
.sgn-layer{position:fixed;inset:0;cursor:crosshair;background:rgba(0,0,0,.04);z-index:2147482900;touch-action:none}
.sgn-layer:focus-visible{outline-offset:-3px}
.sgn-hint{position:fixed;top:56px;left:50%;transform:translateX(-50%);max-width:min(560px,calc(100vw - 32px));margin:0;
  padding:8px 12px;border:1px solid var(--sgn-border);border-radius:8px;background:var(--sgn-surface);color:var(--sgn-text);
  pointer-events:none}
.sgn-cross{position:fixed;width:0;height:0;pointer-events:none}
.sgn-cross::before,.sgn-cross::after{content:"";position:absolute;background:var(--sgn-action);box-shadow:0 0 0 1px #fff}
.sgn-cross::before{left:-10px;top:-1px;width:20px;height:2px}
.sgn-cross::after{left:-1px;top:-10px;width:2px;height:20px}
.sgn-box{position:fixed;pointer-events:none;border:2px solid var(--sgn-action);box-shadow:0 0 0 1px #fff;
  background:color-mix(in srgb,var(--sgn-action) 12%,transparent)}
.sgn-box--spot{width:22px;height:22px;margin:-11px 0 0 -11px;border-radius:50%}
.sgn-outline{z-index:2147482800}
@media (forced-colors:active){
  .sgn-bar,.sgn-panel,.sgn-hint{border:1px solid CanvasText}
  .sgn-btn{border:1px solid ButtonText}
  .sgn-box,.sgn-cross::before,.sgn-cross::after{border-color:Highlight;background:transparent;box-shadow:none;forced-color-adjust:none;outline:2px solid Highlight}
  .sgn-root :focus-visible{outline:2px solid Highlight}
}
@media (prefers-reduced-motion:reduce){.sgn-root *{transition:none!important;animation:none!important}}
`;

// ---------------------------------------------------------------- the tool

let current = null;

const el = (doc, tag, props = {}, attrs = {}) => {
  const node = doc.createElement(tag);
  Object.assign(node, props);
  for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value);
  return node;
};
const overlap = (a, b) =>
  Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) *
  Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));

/** Adds the tool to the page. Safe to call twice. */
export function mount(win, { panelOnly = false } = {}) {
  if (current) return current;
  const doc = win.document;
  const words = () => WORDS[pageLocale(doc, win.location.search)];

  const root = el(doc, 'div', { className: 'sgn-root' }, { 'data-ink-root': '', translate: 'no' });
  root.append(el(doc, 'style', { textContent: STYLE }));

  const bar = el(doc, 'div', { className: 'sgn-bar' }, { role: 'group', 'data-undim': '' });
  const flag = el(doc, 'button', { type: 'button', className: 'sgn-btn' }, { 'aria-expanded': 'false', 'aria-controls': 'sgn-panel' });
  const off = el(doc, 'button', { type: 'button', className: 'sgn-btn' });
  bar.append(flag, off);
  // Opened from a tour's step card, the tool is the panel alone: no tab on the edge, and closing it removes the tool.
  bar.hidden = panelOnly;

  const panel = el(doc, 'div', { className: 'sgn-panel', id: 'sgn-panel', hidden: true },
    { role: 'dialog', 'aria-modal': 'false', 'aria-labelledby': 'sgn-title', 'data-undim': '' });
  const title = el(doc, 'h2', { id: 'sgn-title' });
  const about = el(doc, 'p', { className: 'sgn-about', hidden: true }, { 'data-sgn': 'about' });
  const modes = el(doc, 'div', { className: 'sgn-modes' }, { role: 'group' });
  const spotBtn = el(doc, 'button', { type: 'button', className: 'sgn-btn' }, { 'aria-pressed': 'false' });
  const areaBtn = el(doc, 'button', { type: 'button', className: 'sgn-btn' }, { 'aria-pressed': 'false' });
  const wholeBtn = el(doc, 'button', { type: 'button', className: 'sgn-btn' }, { 'aria-pressed': 'true' });
  modes.append(spotBtn, areaBtn, wholeBtn);
  const marked = el(doc, 'p', { className: 'sgn-marked' });
  const label = el(doc, 'label', { htmlFor: 'sgn-note' });
  const note = el(doc, 'textarea', { id: 'sgn-note', maxLength: NOTE_MAX, rows: 4 }, { autocomplete: 'off' });
  const privacy = el(doc, 'p', { className: 'sgn-privacy', id: 'sgn-privacy' });
  note.setAttribute('aria-describedby', 'sgn-privacy');
  const actions = el(doc, 'div', { className: 'sgn-actions' });
  // Submit feedback sends only in a window that hands the page a save function before it loads (a private
  // window on the team's own computer). On the public site it copies the feedback and opens the public feedback form; without a form it copies.
  const saver = typeof win.__sgtSave === 'function' ? win.__sgtSave : null;
  const form = saver ? '' : FEEDBACK_FORM_URL;
  const submitBtn = el(doc, 'button', { type: 'button', className: 'sgn-btn sgn-btn--solid' }, { 'data-sgn': 'submit' });
  const copyBtn = el(doc, 'button', { type: 'button', className: 'sgn-btn' }, { 'data-sgn': 'copy' });
  const closeBtn = el(doc, 'button', { type: 'button', className: 'sgn-btn' }, { 'data-sgn': 'close' });
  actions.append(submitBtn, copyBtn, closeBtn);
  const status = el(doc, 'p', { className: 'sgn-status' }, { role: 'status', 'aria-live': 'polite' });
  const formLink = form ? el(doc, 'a', { className: 'sgn-form', href: form, target: '_blank', rel: 'noopener noreferrer', hidden: true }, { 'data-sgn': 'form' }) : null;
  const fallback = el(doc, 'textarea', { className: 'sgn-fallback', readOnly: true, hidden: true }, { autocomplete: 'off' });
  const quiet = el(doc, 'p', { className: 'sgn-quiet' });
  panel.append(title, about, modes, marked, label, note, privacy, actions, status, ...(formLink ? [formLink] : []), fallback, quiet);

  const outline = el(doc, 'div', { className: 'sgn-box sgn-outline', hidden: true }, { 'aria-hidden': 'true' });
  const layer = el(doc, 'div', { className: 'sgn-layer', hidden: true, tabIndex: 0 },
    { role: 'application', 'aria-describedby': 'sgn-hint' });
  const hint = el(doc, 'p', { className: 'sgn-hint', id: 'sgn-hint' }, { 'data-undim': '' });
  const cross = el(doc, 'div', { className: 'sgn-cross' }, { 'aria-hidden': 'true' });
  const preview = el(doc, 'div', { className: 'sgn-box', hidden: true }, { 'aria-hidden': 'true' });
  layer.append(hint, preview, cross);
  root.append(outline, bar, panel, layer);

  const s = { mode: '', mark: null, component: 'unknown', cross: null, anchor: null, pointer: null, side: 'bottom-left', copies: 0, hintKey: 'hintSpot', dock: null };

  function relabel() {
    const W = words();
    root.setAttribute('lang', pageLocale(doc, win.location.search));
    flag.textContent = W.tab;
    off.textContent = W.off;
    bar.setAttribute('aria-label', W.title);
    title.textContent = W.title;
    showAbout();
    modes.setAttribute('aria-label', W.modes);
    spotBtn.textContent = W.spot;
    areaBtn.textContent = W.area;
    wholeBtn.textContent = W.whole;
    label.textContent = W.note;
    note.placeholder = W.placeholder;
    privacy.textContent = W.privacy;
    submitBtn.textContent = W.submit;
    copyBtn.textContent = W.copy;
    closeBtn.textContent = W.close;
    if (formLink) formLink.textContent = `${W.openForm} ↗`;
    quiet.textContent = saver ? W.quietSave : form ? W.quiet : W.quietNoForm;
    layer.setAttribute('aria-label', W.layer);
    fallback.setAttribute('aria-label', W.fallback);
    hint.textContent = W[s.hintKey];
    showMarked();
    if (status.dataset.key) status.textContent = wordFor(W, status.dataset.key, status.dataset.arg);
  }
  /** The read-only line saying which tour and step the feedback is about; hidden outside a tour. */
  function showAbout() {
    const c = tourContext(win);
    const text = c ? words().about({ ...c, title: clip(c.title), path: shortPath(pagePath(win.location)) }) : '';
    if (about.textContent !== text) about.textContent = text;
    about.hidden = !c;
  }
  const wordFor = (W, key, arg) => (typeof W[key] === 'function' ? W[key](arg || '') : W[key]);
  /** Scrolls only the panel (never the page) so a line that just changed is in its visible part. */
  function reveal(node, below = node) {
    if (panel.hidden || node.hidden) return;
    const top = node.offsetTop - 8;
    const bottom = below.offsetTop + below.offsetHeight + 8;
    if (top < panel.scrollTop) panel.scrollTop = top;
    else if (bottom > panel.scrollTop + panel.clientHeight) panel.scrollTop = Math.min(top, bottom - panel.clientHeight);
  }
  function say(key, arg = '') {
    status.dataset.key = key || '';
    status.dataset.arg = arg;
    status.textContent = key ? wordFor(words(), key, arg) : '';
    placePanel(); // the panel's height changed
    if (key) reveal(status);
  }
  function showMarked() {
    const W = words();
    const m = s.mark;
    marked.textContent = !m ? W.markedWhole : m.w ? W.markedArea(m) : W.markedSpot(m);
    spotBtn.setAttribute('aria-pressed', String(Boolean(m && !m.w)));
    areaBtn.setAttribute('aria-pressed', String(Boolean(m && m.w)));
    wholeBtn.setAttribute('aria-pressed', String(!m));
  }
  function drawBox(box, m) {
    if (!m) {
      box.hidden = true;
      return;
    }
    box.classList.toggle('sgn-box--spot', !m.w);
    box.style.left = `${m.x}px`;
    box.style.top = `${m.y}px`;
    box.style.width = m.w ? `${m.w}px` : '';
    box.style.height = m.h ? `${m.h}px` : '';
    box.hidden = false;
  }

  // The panel opens beside the tab and moves to another corner when a running tour rings a control under it.
  // Where the panel may sit. A running tour's rings and prompts are never covered, in any state of the panel
  // (after marking, after Copy, with the copy fallback open): each spot is measured for the height it has free of
  // them, full size first, then compact. A panel taller than its free height scrolls inside; if no spot has
  // usable room the panel folds away (the feedback is kept) until the Feedback tab is pressed again. Opened from a
  // tour card, the panel first tries to stand right beside that card, so the step stays in view.
  const SPOTS = ['bottom-left', 'top-left', 'bottom-right', 'top-right', 'top-centre', 'bottom-centre'];
  const GAP = 8;
  const MIN_HEIGHT = 120;
  /** The narrower panel, tried only when the usual width has no spot clear of the tour and the page's keep-clear areas. */
  const NARROW_WIDTH = 260;
  const shown = (selector) => [...doc.querySelectorAll(selector)]
    .map((node) => node.getBoundingClientRect())
    .filter((r) => r.width > 0 && r.height > 0);
  /** The spot's left edge and the height it has free, growing down from the top or up from the bottom. */
  function room(spot, width, obstacles) {
    const w = win.innerWidth;
    const h = win.innerHeight;
    const left = spot.endsWith('left') ? 40 : spot.endsWith('right') ? w - width - 16 : Math.round((w - width) / 2);
    const across = obstacles.filter((o) => o.right > left - GAP && o.left < left + width + GAP);
    if (spot.startsWith('top')) {
      const top = 56;
      const limit = across.filter((o) => o.bottom > top - GAP).reduce((m, o) => Math.min(m, o.top - GAP), h - 16);
      return { left, top, free: Math.max(0, limit - top) };
    }
    // Bottom spots stop level with the tab, clear of the rail's Settings button below it.
    const bottom = h - 64;
    const limit = across.filter((o) => o.top < bottom + GAP).reduce((m, o) => Math.max(m, o.bottom + GAP), 56);
    return { left, bottom, free: Math.max(0, bottom - limit) };
  }
  // The tour's rings, prompts and cards, and any area the page asks to keep clear (a form being edited and its actions).
  const tourBoxes = () => shown('.sgt-root .sgt-ring, .sgt-root .sgt-tip[data-placed], .sgt-root .sgt-card, [data-keep-clear]');
  // The tab keeps its place above Settings unless a prompt, ring or card of the tour covers it; then it moves up
  // its own rail to the nearest free stretch, and back down once the way is clear. With no free stretch it stays.
  const TAB_BOTTOM = 64;
  function placeBar() {
    bar.style.bottom = '';
    const obstacles = tourBoxes();
    const box = bar.getBoundingClientRect();
    const clearAt = (bottom) => {
      const top = win.innerHeight - bottom - box.height;
      return !obstacles.some((o) => o.left < box.right + GAP && o.right > box.left - GAP && o.top < top + box.height + GAP && o.bottom > top - GAP);
    };
    if (!obstacles.length || clearAt(TAB_BOTTOM)) return;
    for (let bottom = TAB_BOTTOM + GAP; win.innerHeight - bottom - box.height >= 56; bottom += GAP)
      if (clearAt(bottom)) {
        bar.style.bottom = `${bottom}px`;
        return;
      }
  }
  // Follow the tour as it draws: called after each change to the tour's layer, before that frame is painted.
  let layoutKey = '';
  function follow() {
    const key = [win.innerWidth, win.innerHeight, panel.hidden,
      ...tourBoxes().map((r) => [r.left, r.top, r.width, r.height].map(Math.round).join(','))].join('|');
    if (key === layoutKey) return;
    layoutKey = key;
    showAbout();
    placeBar();
    placePanel();
  }

  /** Beside the tour card it was opened from: right, left, below or above, clear of every ring, prompt and card. */
  function dockSpot(obstacles) {
    // The tour may move on while the panel is open (Next in the card); the panel follows the card on screen now.
    if (s.dock && !s.dock.isConnected) s.dock = doc.querySelector('.sgt-root .sgt-tip--main[data-placed], .sgt-root .sgt-card');
    const card = s.dock;
    if (!card || !card.isConnected) return null;
    const c = card.getBoundingClientRect();
    if (!c.width || !c.height) return null;
    panel.classList.remove('sgn-panel--compact');
    panel.style.width = '';
    const box = panel.getBoundingClientRect();
    const w = win.innerWidth;
    const h = win.innerHeight;
    const fitTop = (top) => Math.max(56, Math.min(top, h - 16 - box.height));
    const tries = [
      { left: c.right + GAP, top: fitTop(c.top) },
      { left: c.left - GAP - box.width, top: fitTop(c.top) },
      { left: Math.max(16, Math.min(c.left, w - 16 - box.width)), top: c.bottom + GAP },
      { left: Math.max(16, Math.min(c.left, w - 16 - box.width)), top: c.top - GAP - box.height },
    ];
    for (const t of tries) {
      const r = { left: t.left, top: t.top, right: t.left + box.width, bottom: t.top + box.height };
      if (r.left < 16 || r.right > w - 16 || r.top < 56 || r.bottom > h - 16) continue;
      if (obstacles.some((o) => o.left < r.right + GAP && o.right > r.left - GAP && o.top < r.bottom + GAP && o.bottom > r.top - GAP)) continue;
      return t;
    }
    return null;
  }

  function placePanel() {
    if (panel.hidden) return;
    const obstacles = tourBoxes();
    const docked = dockSpot(obstacles);
    if (docked) {
      panel.style.maxHeight = '';
      panel.style.left = `${Math.round(docked.left)}px`;
      panel.style.top = `${Math.round(docked.top)}px`;
      return;
    }
    const order = [s.side, ...SPOTS.filter((spot) => spot !== s.side)];
    const keepScroll = panel.scrollTop;
    panel.style.maxHeight = '';
    let choice = null;
    // The usual width first; where nothing fits beside an area to keep clear (a narrow window), a narrower panel next.
    for (const narrow of [false, true]) {
      panel.style.width = narrow ? `${NARROW_WIDTH}px` : '';
      let roomiest = null;
      for (const compact of [false, true]) {
        panel.classList.toggle('sgn-panel--compact', compact);
        const box = panel.getBoundingClientRect();
        for (const spot of order) {
          const r = room(spot, box.width, obstacles);
          if (!choice && r.free >= box.height) choice = { spot, compact, narrow, r, height: box.height };
          if (compact && (!roomiest || r.free > roomiest.r.free)) roomiest = { spot, compact, narrow, r, height: Math.min(box.height, r.free) };
        }
        if (choice) break;
      }
      if (!choice && roomiest && roomiest.r.free >= MIN_HEIGHT) choice = roomiest;
      if (choice) break;
    }
    if (!choice) {
      // Nowhere to stand without covering the tour: fold away and hand the keyboard back to the tab.
      const hadFocus = panel.contains(doc.activeElement);
      collapse();
      if (hadFocus) flag.focus({ preventScroll: true });
      return;
    }
    panel.classList.toggle('sgn-panel--compact', choice.compact);
    panel.style.width = choice.narrow ? `${NARROW_WIDTH}px` : '';
    s.side = choice.spot;
    panel.style.maxHeight = `${Math.floor(Math.min(choice.height, choice.r.free))}px`;
    panel.style.left = `${choice.r.left}px`;
    panel.style.top = `${choice.r.top !== undefined ? choice.r.top : choice.r.bottom - Math.min(choice.height, choice.r.free)}px`;
    panel.scrollTop = keepScroll;
  }

  function openPanel() {
    panel.hidden = false;
    flag.setAttribute('aria-expanded', 'true');
    placePanel();
  }
  function collapse() {
    panel.hidden = true;
    flag.setAttribute('aria-expanded', 'false');
  }
  function clearAll() {
    s.copies += 1; // a copy still in flight must not bring this note back
    s.mark = null;
    s.component = 'unknown';
    note.value = '';
    fallback.value = '';
    fallback.hidden = true;
    drawBox(outline, null);
    say('');
    showMarked();
  }

  const clamp = (n, max) => Math.min(max - 1, Math.max(0, Math.round(n)));
  const pointOf = (event) => ({ x: clamp(event.clientX, win.innerWidth), y: clamp(event.clientY, win.innerHeight) });
  const rectOf = (a, b) => ({ x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(a.x - b.x) + 1, h: Math.abs(a.y - b.y) + 1 });

  function drawPreview() {
    cross.style.left = `${s.cross.x}px`;
    cross.style.top = `${s.cross.y}px`;
    drawBox(preview, s.anchor ? rectOf(s.anchor, s.cross) : null);
  }
  function setHint(key) {
    s.hintKey = key;
    hint.textContent = words()[key];
  }
  function begin(kind) {
    bar.inert = true; // while marking, the tab cannot take the focus or a click
    s.mode = kind;
    s.anchor = null;
    s.pointer = null;
    s.cross = { x: Math.floor(win.innerWidth / 2), y: Math.floor(win.innerHeight / 2) };
    setHint(kind === 'area' ? 'hintArea' : 'hintSpot');
    say('');
    panel.hidden = true;
    drawBox(outline, null);
    layer.hidden = false;
    drawPreview();
    layer.focus({ preventScroll: true });
  }
  // Leaves marking. `focusTarget` false: the focus already went somewhere else and stays there.
  function back(focusTarget, kind = s.mode) {
    if (s.pointer !== null && layer.hasPointerCapture?.(s.pointer)) layer.releasePointerCapture(s.pointer);
    s.mode = '';
    s.anchor = null;
    s.pointer = null;
    layer.hidden = true;
    bar.inert = false;
    drawBox(preview, null);
    drawBox(outline, s.mark);
    showMarked();
    openPanel();
    if (focusTarget !== false) (focusTarget || (kind === 'area' ? areaBtn : spotBtn)).focus({ preventScroll: true });
  }
  function choose(mark) {
    const kind = s.mode;
    s.mode = ''; // before the layer hides, so its focus leaving is not read as a cancel
    s.mark = mark;
    layer.hidden = true; // out of the way while the control under the mark is looked up
    s.component = componentAt(doc, mark.w ? { x: mark.x + Math.floor(mark.w / 2), y: mark.y + Math.floor(mark.h / 2) } : mark, root);
    back(note, kind);
  }

  layer.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 || !event.isPrimary || s.pointer !== null) return;
    event.preventDefault();
    layer.focus({ preventScroll: true });
    s.pointer = event.pointerId;
    layer.setPointerCapture?.(event.pointerId);
    s.cross = pointOf(event);
    s.anchor = s.cross;
    drawPreview();
  });
  layer.addEventListener('pointermove', (event) => {
    if (!s.mode || (s.pointer !== null && event.pointerId !== s.pointer) || !event.isPrimary) return;
    s.cross = pointOf(event);
    drawPreview();
  });
  layer.addEventListener('pointerup', (event) => {
    if (s.pointer === null || event.pointerId !== s.pointer) return;
    const start = s.anchor;
    const end = pointOf(event);
    s.pointer = null;
    // A click marks a spot; a drag marks an area.
    if (Math.abs(end.x - start.x) < 4 && Math.abs(end.y - start.y) < 4) choose(start);
    else choose(rectOf(start, end));
  });
  // Focus left the marking layer (a tour prompt, Shift+Tab to the page): stop marking, leave the focus there.
  layer.addEventListener('focusout', (event) => {
    if (!s.mode || (event.relatedTarget && layer.contains(event.relatedTarget))) return;
    back(false);
  });
  layer.addEventListener('pointercancel', () => {
    if (s.pointer !== null) back();
  });
  // The browser can drop the capture mid-drag (the window lost focus): start the drag again rather than hang.
  layer.addEventListener('lostpointercapture', (event) => {
    if (s.pointer === null || event.pointerId !== s.pointer) return;
    s.pointer = null;
    s.anchor = null;
    drawPreview();
  });
  layer.addEventListener('keydown', (event) => {
    if (!s.mode || event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      back();
      return;
    }
    if (s.pointer !== null) return;
    if (event.key === 'Enter') {
      event.preventDefault();
      if (event.repeat) return;
      if (s.mode !== 'area') return choose({ ...s.cross });
      if (!s.anchor) {
        s.anchor = { ...s.cross };
        setHint('hintCorner');
        drawPreview();
        return;
      }
      const area = rectOf(s.anchor, s.cross);
      if (area.w < 2 || area.h < 2) {
        s.anchor = null;
        setHint('tooSmall');
        drawPreview();
        return;
      }
      choose(area);
      return;
    }
    const step = event.shiftKey ? 10 : 1;
    const delta = { ArrowRight: [step, 0], ArrowLeft: [-step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[event.key];
    if (!delta) return;
    event.preventDefault();
    s.cross = { x: clamp(s.cross.x + delta[0], win.innerWidth), y: clamp(s.cross.y + delta[1], win.innerHeight) };
    drawPreview();
  });

  flag.addEventListener('click', () => {
    if (!panel.hidden) return collapse();
    openPanel();
    note.focus({ preventScroll: true });
  });
  spotBtn.addEventListener('click', () => begin('spot'));
  areaBtn.addEventListener('click', () => begin('area'));
  wholeBtn.addEventListener('click', () => {
    s.mark = null;
    s.component = 'unknown';
    drawBox(outline, null);
    showMarked();
  });
  closeBtn.addEventListener('click', () => {
    clearAll();
    if (panelOnly) {
      // Back to the tour card the panel was opened from; the tour is on the same step.
      const back = s.dock;
      unmount(win, false);
      back?.querySelector?.('[data-sgt="feedback"], [data-sgt="end-feedback"]')?.focus({ preventScroll: true });
      return;
    }
    collapse();
    flag.focus({ preventScroll: true });
  });
  /** The text to copy or send, or null after saying why it cannot go as it is. */
  function ready() {
    const text = snapshot(win, s.mark, s.component, note.value);
    const why = refusal(note.value, text);
    if (why) {
      say(why);
      note.focus({ preventScroll: true });
      return null;
    }
    return text;
  }
  /** Copies inside the click; `then(true|false)` once the browser answers. The fallback box opens on refusal. */
  function copy(text, after) {
    const attempt = (s.copies += 1);
    const stillCurrent = () => attempt === s.copies && current?.root === root;
    let pending = null;
    try {
      pending = win.navigator.clipboard.writeText(text); // no await before this: it must run inside the click
    } catch {
      pending = null;
    }
    const refused = () => {
      if (!stillCurrent()) return;
      fallback.value = text;
      fallback.hidden = false;
      fallback.focus({ preventScroll: true });
      fallback.select();
      after(false);
      reveal(status, fallback);
    };
    if (!pending || typeof pending.then !== 'function') return refused();
    pending.then(() => {
      if (!stillCurrent()) return;
      fallback.hidden = true;
      after(true);
    }, refused);
  }
  copyBtn.addEventListener('click', () => {
    const text = ready();
    if (text !== null) copy(text, (ok) => say(ok ? 'copied' : 'blocked'));
  });
  submitBtn.addEventListener('click', () => {
    if (saver) return send();
    const text = ready();
    if (text === null) return;
    if (!form) return copy(text, (ok) => say(ok ? 'cantSend' : 'blocked'));
    copy(text, (ok) => {
      if (formLink) formLink.hidden = false;
      if (!ok) return say('blocked');
      // The form opens in a new tab only once the text is on the clipboard; the link stays for a blocked pop-up.
      try {
        win.open(form, '_blank', 'noopener,noreferrer');
      } catch {
        /* the link below opens it */
      }
      say('opened');
      reveal(status, formLink || status);
    });
  });
  function send() {
    const text = ready();
    if (text === null) return;
    if (submitBtn.getAttribute('aria-busy') === 'true') return;
    const attempt = (s.copies += 1);
    const stillCurrent = () => attempt === s.copies && current?.root === root;
    const nonce = win.crypto?.randomUUID ? win.crypto.randomUUID() : '';
    const mark = s.mark ? { x: s.mark.x, y: s.mark.y, w: s.mark.w || 1, h: s.mark.h || 1 } : null;
    submitBtn.setAttribute('aria-busy', 'true');
    fallback.hidden = true;
    say('saving');
    const done = (key, arg) => {
      submitBtn.removeAttribute('aria-busy');
      if (stillCurrent()) say(key, String(arg || '').slice(0, 160));
    };
    let pending;
    try {
      pending = Promise.resolve(saver({ note: text, nonce, mark }));
    } catch {
      pending = Promise.reject(new Error('refused'));
    }
    pending.then((result) => {
      if (result && typeof result.receipt === 'string' && result.receipt) done('saved', result.receipt);
      else if (result && typeof result.id === 'string' && result.id) done('kept', result.id);
      else done('unsaved', result && typeof result.error === 'string' ? result.error : '');
    }, () => done('unsaved', ''));
  }
  off.addEventListener('click', () => unmount(win, true));

  const onResize = () => follow();
  win.addEventListener('resize', onResize);
  const langWatch = win.MutationObserver ? new win.MutationObserver(relabel) : null;
  langWatch?.observe(doc.documentElement, { attributes: true, attributeFilter: ['lang'] });
  // The tour's layer is watched for what moves its rings and prompts; a new layer is picked up when one is added.
  const tourWatch = win.MutationObserver ? new win.MutationObserver(follow) : null;
  let watched = null;
  function watchTour() {
    const layer = doc.querySelector('.sgt-root');
    if (layer !== watched) {
      tourWatch?.disconnect();
      watched = layer;
      if (layer) tourWatch?.observe(layer, { subtree: true, childList: true, attributes: true,
        attributeFilter: ['style', 'class', 'hidden', 'data-placed', 'data-state', 'data-step'] });
    }
    follow();
  }
  const layerWatch = win.MutationObserver ? new win.MutationObserver(watchTour) : null;
  layerWatch?.observe(doc.body, { childList: true });
  // Fallback for anything the observers miss.
  const ringWatch = win.setInterval(() => { placeBar(); placePanel(); }, 400);

  relabel();
  doc.body.appendChild(root);
  setToolRoot(root);
  watchTour();
  current = {
    root,
    /** Opens the panel beside a tour card (or where it usually stands) and puts the keyboard in the feedback box. */
    open(card) {
      s.dock = card && card.isConnected ? card : null;
      showAbout();
      openPanel();
      note.focus({ preventScroll: true });
    },
    teardown() {
      s.copies += 1;
      win.removeEventListener('resize', onResize);
      langWatch?.disconnect();
      tourWatch?.disconnect();
      layerWatch?.disconnect();
      win.clearInterval(ringWatch);
    },
  };
  return current;
}

/** Removes the tool. With `remember`, this tab stays off until the address turns it on again. */
export function unmount(win, remember) {
  if (current) {
    current.teardown();
    current.root.remove();
    current = null;
  }
  setToolRoot(null);
  if (!remember) return;
  try {
    win.sessionStorage.setItem(KEY, 'off');
  } catch {
    /* blocked storage: the tool is off for this page anyway */
  }
  try {
    const split = splitParam(win.location.search, SWITCH);
    if (split.value !== null)
      win.history.replaceState(win.history.state, '', `${win.location.pathname}${split.query}${win.location.hash}`);
  } catch {
    /* nothing to tidy */
  }
}

/** Feedback from a tour card: opens the panel docked beside the card, mounting the panel alone if the tool is off. */
export function openFeedback(win, { anchor } = {}) {
  const tool = current || mount(win, { panelOnly: true });
  tool.open(anchor);
  return tool;
}
