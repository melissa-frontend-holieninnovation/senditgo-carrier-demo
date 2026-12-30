// Guides and tours: the list of every tour with this browser's progress, opened from the account card, and the card
// that welcomes a first visit. Both are drawn by the tour overlay; the demo app itself is not changed.
//
// The account card (data-testid="account-card", opened from the account button) gets one more button, Guides and
// tours. It opens a list of the tours that count (progress.js) with a status for each — Not started, In progress
// (continue from step N) or Done — Start or Continue, Start again, "N of 10 done", Reset all guides with a one-line
// confirm, and "Saved on this browser". Neutral styling: not done is never shown as a warning.
//
// A first visit (nothing answered in this browser) gets a small welcome card on the Home page: Take the tour or Skip
// for now. Either answer is remembered and the card never comes back. It is never shown when the address starts a tour
// (?tour=), so a link from a slide goes straight into its tour; starting any tour also counts as an answer. Only Home:
// on a working page a card in the corner can sit on the page's own action (Route Planning's Edit region at 1024 px).
import { localeOf, PUBLIC_LOCALES, stepsOf } from './engine.js';
import { registerGuideNode } from './guard.js';
import { allProgress, answerWelcome, canKeepProgress, resetAllProgress, welcomeAnswered, welcomeRecorded } from './progress.js';
import { tours } from './tours/index.js';

export const GUIDE_WORDS = {
  en: {
    open: 'Guides and tours',
    feedback: 'Feedback',
    title: 'Guides and tours',
    count: (done, total) => `${done} of ${total} done`,
    notStarted: 'Not started',
    inProgress: 'In progress',
    done: 'Done',
    continueFrom: (n) => `Continue from step ${n}`,
    start: 'Start',
    resume: 'Continue',
    again: 'Start again',
    reset: 'Reset all guides',
    confirm: 'Reset every guide on this browser to Not started?',
    confirmYes: 'Reset',
    confirmNo: 'Cancel',
    saved: 'Saved on this browser',
    notSaved: 'Progress wasn’t saved. This browser won’t let the page store it.',
    close: 'Close',
    welcomeTitle: 'Welcome to the SenditGo demo',
    welcomeText: 'A short guided tour walks through a dispatcher’s day. Every guide is also in your profile menu, under Guides and tours.',
    take: 'Take the tour',
    skip: 'Skip for now',
    narrowText: 'The guides need a wider window. Open the demo on a computer, then choose Guides and tours in your profile menu.',
    narrowOk: 'Got it',
  },
  'zh-TW': {
    open: '導覽與教學',
    feedback: '意見回饋',
    title: '導覽與教學',
    count: (done, total) => `已完成 ${done}／${total}`,
    notStarted: '尚未開始',
    inProgress: '進行中',
    done: '已完成',
    continueFrom: (n) => `從第 ${n} 步繼續`,
    start: '開始',
    resume: '繼續',
    again: '重新開始',
    reset: '重設所有導覽',
    confirm: '要把這個瀏覽器上的所有導覽重設為「尚未開始」嗎？',
    confirmYes: '重設',
    confirmNo: '取消',
    saved: '記錄只存在這個瀏覽器',
    notSaved: '未儲存：這個瀏覽器不允許網頁保留記錄',
    close: '關閉',
    welcomeTitle: '第一次使用 SenditGo 示範？',
    welcomeText: '簡短的導覽會帶你看一位調度員的一天。所有導覽也都在個人選單的「導覽與教學」裡。',
    take: '開始導覽',
    skip: '稍後再說',
    narrowText: '導覽需要較寬的視窗。請在電腦上開啟展示，再從個人選單選擇「導覽與教學」。',
    narrowOk: '知道了',
  },
};

/** Every guide needs this width (`minWidth` in the tours): below it none is offered, only where to find them. */
export const GUIDE_WIDTH = Math.min(...tours.map((tour) => tour.minWidth || 0));
const tooNarrow = (win) => win.innerWidth < GUIDE_WIDTH;

/** The first tour a new visitor is offered. */
export const WELCOME_TOUR = 'dispatcher-day';

const STYLE = `
.sgg-root{position:fixed;inset:0;z-index:2147483100;display:flex;align-items:center;justify-content:center;
  background:rgba(3,8,16,.45);
  font-family:var(--font-ui,'Inter Variable',Inter,system-ui,-apple-system,'Segoe UI',sans-serif);font-size:14px;line-height:1.4;
  --sgg-surface:var(--color-bg-surface,#0d1f3c);--sgg-text:var(--color-text-primary,#f2f7ff);
  --sgg-quiet:var(--color-text-secondary,#adbacd);--sgg-border:var(--color-border-control,#5a6b85);
  --sgg-action:var(--color-action,#003df2);--sgg-on-action:var(--color-text-on-action,#f2f7ff);--sgg-focus:var(--color-focus,#7db9ff);
  color:var(--sgg-text)}
.sgg-root *{box-sizing:border-box}
.sgg-root [hidden]{display:none!important}
.sgg-dialog{width:min(560px,calc(100vw - 32px));max-height:calc(100vh - 64px);overflow:auto;padding:20px 24px;
  border:1px solid var(--sgg-border);border-radius:12px;background:var(--sgg-surface);box-shadow:var(--shadow-popover,0 12px 32px -8px rgba(3,8,16,.6))}
.sgg-head{display:flex;align-items:baseline;justify-content:space-between;gap:12px;margin:0 0 12px}
.sgg-head h2{margin:0;font-size:17px;font-weight:700}
.sgg-count{color:var(--sgg-quiet);font-size:13px}
.sgg-list{list-style:none;margin:0;padding:0;border-top:1px solid var(--sgg-border)}
.sgg-row{display:flex;align-items:center;gap:12px;padding:10px 0;border-bottom:1px solid var(--sgg-border)}
.sgg-name{flex:1;min-width:0}
.sgg-name strong{display:block;font-weight:600}
.sgg-state{display:flex;align-items:center;gap:8px;margin-top:2px;color:var(--sgg-quiet);font-size:13px}
.sgg-chip{display:inline-block;padding:1px 8px;border:1px solid var(--sgg-border);border-radius:999px;font-size:12px;color:var(--sgg-text)}
.sgg-actions{display:flex;gap:6px;flex:0 0 auto}
.sgg-btn{min-height:32px;padding:4px 12px;border:1px solid var(--sgg-border);border-radius:6px;font:inherit;font-weight:600;
  color:var(--sgg-text);background:transparent;cursor:pointer;white-space:nowrap}
.sgg-btn--solid{border-color:var(--sgg-action);background:var(--sgg-action);color:var(--sgg-on-action)}
.sgg-root :focus-visible{outline:2px solid var(--sgg-focus);outline-offset:2px}
.sgg-foot{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;margin-top:14px}
.sgg-saved{color:var(--sgg-quiet);font-size:13px}
.sgg-confirm{display:flex;flex-wrap:wrap;align-items:center;gap:8px;width:100%}
.sgg-confirm p{margin:0;flex:1 1 220px}
.sgg-welcome{position:fixed;right:24px;bottom:24px;z-index:2147482700;width:min(360px,calc(100vw - 48px));padding:16px 18px;
  border:1px solid var(--sgg-border);border-radius:12px;background:var(--sgg-surface);color:var(--sgg-text);
  box-shadow:var(--shadow-popover,0 12px 32px -8px rgba(3,8,16,.6));
  font-family:var(--font-ui,'Inter Variable',Inter,system-ui,-apple-system,'Segoe UI',sans-serif);font-size:14px;line-height:1.4;
  --sgg-surface:var(--color-bg-surface,#0d1f3c);--sgg-text:var(--color-text-primary,#f2f7ff);
  --sgg-quiet:var(--color-text-secondary,#adbacd);--sgg-border:var(--color-border-control,#5a6b85);
  --sgg-action:var(--color-action,#003df2);--sgg-on-action:var(--color-text-on-action,#f2f7ff);--sgg-focus:var(--color-focus,#7db9ff)}
.sgg-welcome h2{margin:0 0 6px;font-size:15px;font-weight:700}
.sgg-welcome p{margin:0 0 12px;color:var(--sgg-quiet)}
.sgg-welcome .sgg-actions{justify-content:flex-end}
.sgg-welcome :focus-visible{outline:2px solid var(--sgg-focus);outline-offset:2px}
@media (forced-colors:active){.sgg-dialog,.sgg-welcome,.sgg-btn,.sgg-chip{border:1px solid CanvasText}}
`;

const el = (doc, tag, props = {}, attrs = {}) => {
  const node = doc.createElement(tag);
  Object.assign(node, props);
  for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value);
  return node;
};

export function guideLocale(doc) {
  return PUBLIC_LOCALES.includes('zh-TW') ? localeOf(doc.documentElement.getAttribute('lang')) : 'en';
}

/** The rows the list shows: the tour's title, its status line and the actions it offers. Pure, for the tests. */
export function guideRows(win, locale = 'en') {
  const W = GUIDE_WORDS[locale];
  const { rows, done, total } = allProgress(win);
  return {
    count: W.count(done, total),
    rows: rows.map((row) => {
      const tour = tours.find((t) => t.id === row.tourId);
      const title = locale === 'zh-TW' && tour.titleZh ? tour.titleZh : tour.title;
      if (row.status === 'done') return { ...row, title, chip: W.done, detail: '', actions: [['again', 1]] };
      if (row.status === 'in-progress')
        return { ...row, title, chip: W.inProgress, detail: W.continueFrom(Math.max(1, row.step - (tour.steps.length - stepsOf(tour)))), actions: [['resume', row.step], ['again', 1]] };
      return { ...row, title, chip: W.notStarted, detail: '', actions: [['start', 1]] };
    }),
  };
}

let openDialog = null;

/** Opens the list. `start(id, step)` starts a tour; `returnFocus` gets the keyboard back on close. */
export function showGuides(win, { start, returnFocus } = {}) {
  if (openDialog) return openDialog;
  const doc = win.document;
  const locale = guideLocale(doc);
  const W = GUIDE_WORDS[locale];
  const root = el(doc, 'div', { className: 'sgg-root' }, { 'data-sgt-guides': '', translate: 'no', lang: locale });
  root.append(el(doc, 'style', { textContent: STYLE }));
  const dialog = el(doc, 'div', { className: 'sgg-dialog' }, { role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'sgg-title' });
  const head = el(doc, 'div', { className: 'sgg-head' });
  const title = el(doc, 'h2', { id: 'sgg-title', textContent: W.title });
  const count = el(doc, 'span', { className: 'sgg-count' }, { 'data-sgg': 'count' });
  head.append(title, count);
  const list = el(doc, 'ul', { className: 'sgg-list' });
  const foot = el(doc, 'div', { className: 'sgg-foot' });
  const saved = el(doc, 'span', { className: 'sgg-saved' }, { 'data-sgg': 'saved' });
  const reset = el(doc, 'button', { type: 'button', className: 'sgg-btn', textContent: W.reset }, { 'data-sgg': 'reset' });
  const close = el(doc, 'button', { type: 'button', className: 'sgg-btn', textContent: W.close }, { 'data-sgg': 'close' });
  const confirm = el(doc, 'div', { className: 'sgg-confirm', hidden: true }, { role: 'group', 'data-sgg': 'confirm' });
  const yes = el(doc, 'button', { type: 'button', className: 'sgg-btn sgg-btn--solid', textContent: W.confirmYes }, { 'data-sgg': 'reset-yes' });
  const no = el(doc, 'button', { type: 'button', className: 'sgg-btn', textContent: W.confirmNo }, { 'data-sgg': 'reset-no' });
  confirm.append(el(doc, 'p', { textContent: W.confirm }), yes, no);
  const right = el(doc, 'div', { className: 'sgg-actions' });
  right.append(reset, close);
  foot.append(saved, right, confirm);
  if (tooNarrow(win)) foot.prepend(el(doc, 'p', { className: 'sgg-saved', textContent: W.narrowText }));
  dialog.append(head, list, foot);
  root.append(dialog);

  function render() {
    saved.textContent = canKeepProgress(win) ? W.saved : W.notSaved;
    const view = guideRows(win, locale);
    count.textContent = view.count;
    list.replaceChildren(
      ...view.rows.map((row) => {
        const item = el(doc, 'li', { className: 'sgg-row' }, { 'data-tour': row.tourId, 'data-status': row.status });
        const name = el(doc, 'div', { className: 'sgg-name' });
        const state = el(doc, 'div', { className: 'sgg-state' });
        state.append(el(doc, 'span', { className: 'sgg-chip', textContent: row.chip }));
        if (row.detail) state.append(el(doc, 'span', { textContent: row.detail }));
        name.append(el(doc, 'strong', { textContent: row.title }), state);
        const actions = el(doc, 'div', { className: 'sgg-actions' });
        row.actions.forEach(([kind, step], i) => {
          const button = el(doc, 'button', { type: 'button', className: i === 0 && kind !== 'again' ? 'sgg-btn sgg-btn--solid' : 'sgg-btn', textContent: W[kind] },
            { 'data-sgg': kind, 'aria-label': `${W[kind]}: ${row.title}` });
          button.addEventListener('click', () => {
            dismiss(false);
            start?.(row.tourId, step);
          });
          actions.append(button);
        });
        item.append(name, actions);
        return item;
      })
    );
  }
  function dismiss(restore = true) {
    unregister();
    root.remove();
    doc.removeEventListener('keydown', onKey, true);
    openDialog = null;
    if (restore) returnFocus?.focus?.({ preventScroll: true });
  }
  function onKey(event) {
    if (!root.isConnected) return;
    if (event.key === 'Tab') {
      // The list is modal: the keyboard stays inside it until it closes.
      const stops = [...dialog.querySelectorAll('button')].filter((b) => !b.closest('[hidden]'));
      if (!stops.length) return;
      const first = stops[0];
      const last = stops[stops.length - 1];
      const inside = dialog.contains(doc.activeElement);
      const wrapTo = (target) => {
        event.preventDefault();
        target.focus({ preventScroll: true });
        target.scrollIntoView?.({ block: 'nearest' });
      };
      if (event.shiftKey && (doc.activeElement === first || !inside)) wrapTo(last);
      else if (!event.shiftKey && (doc.activeElement === last || !inside)) wrapTo(first);
      return;
    }
    if (event.key !== 'Escape') return;
    event.preventDefault();
    event.stopPropagation();
    if (!confirm.hidden) {
      confirm.hidden = true;
      reset.focus({ preventScroll: true });
    } else dismiss();
  }
  reset.addEventListener('click', () => {
    confirm.hidden = false;
    no.focus({ preventScroll: true });
  });
  no.addEventListener('click', () => {
    confirm.hidden = true;
    reset.focus({ preventScroll: true });
  });
  yes.addEventListener('click', () => {
    resetAllProgress(win);
    confirm.hidden = true;
    render();
    reset.focus({ preventScroll: true });
  });
  close.addEventListener('click', () => dismiss());
  root.addEventListener('click', (event) => {
    if (event.target === root) dismiss();
  });
  doc.addEventListener('keydown', onKey, true);
  render();
  doc.body.appendChild(root);
  const unregister = registerGuideNode(root);
  (list.querySelector('button') || close).focus({ preventScroll: true });
  openDialog = { root, render, dismiss };
  return openDialog;
}

/**
 * Adds Guides and tours to the account card whenever the demo opens it, and Feedback under it. On a phone every screen
 * reaches the left edge, so Feedback's edge tab would stand on text: there it is this button instead (tour.css shows
 * it, feedback/style.js hides the tab, both at 599 px). Returns a function that stops watching.
 */
export function watchAccountCard(win, open, openFeedback) {
  const doc = win.document;
  function add() {
    const card = doc.querySelector('[data-testid="account-card"]');
    if (!card || card.querySelector('[data-sgt-guides]')) return;
    const profile = card.querySelector('[data-testid="account-profile"]');
    const W = GUIDE_WORDS[guideLocale(doc)];
    const row = profile?.parentElement && profile.parentElement !== card ? profile.parentElement : null;
    // Looks like the card's own buttons (same class and roles), on a row of its own above them.
    const addButton = (textContent, mark, margin, onClick) => {
      const button = el(doc, 'button', { type: 'button', textContent }, { 'data-sgt-guides': mark });
      if (profile) {
        button.className = profile.className;
        for (const name of ['data-kind', 'data-button-role']) if (profile.hasAttribute(name)) button.setAttribute(name, profile.getAttribute(name));
      }
      button.style.width = '100%';
      button.style.margin = margin;
      button.addEventListener('click', () => onClick(button));
      if (row) row.before(button);
      else card.append(button);
      registerGuideNode(button);
    };
    addButton(W.open, 'open', '8px 0', open);
    if (openFeedback)
      addButton(W.feedback, 'feedback', '0 0 8px', () => {
        // The card closes first, so it is not in the way of the panel; closing the panel returns to the account button.
        const account = doc.querySelector('[data-testid="account-button"]');
        account?.click();
        account?.focus({ preventScroll: true });
        openFeedback();
      });
  }
  const watch = win.MutationObserver ? new win.MutationObserver(add) : null;
  watch?.observe(doc.body, { childList: true, subtree: true });
  add();
  return () => watch?.disconnect();
}

/** The first-visit card. Shown only on Home, when nothing was answered in this browser and the address starts no tour. */
export function maybeWelcome(win, { tourRequested, onHome = true, start, storageChecked = false }) {
  // storageChecked: the caller already knows storage works and the card is unanswered (no second write probe).
  if (tourRequested || !onHome || (storageChecked ? welcomeRecorded(win) : welcomeAnswered(win))) return null;
  const doc = win.document;
  const locale = guideLocale(doc);
  const W = GUIDE_WORDS[locale];
  const card = el(doc, 'div', { className: 'sgg-welcome' }, { role: 'dialog', 'aria-modal': 'false', 'aria-labelledby': 'sgg-welcome-title', 'data-sgt-guides': 'welcome', translate: 'no', lang: locale });
  card.append(el(doc, 'style', { textContent: STYLE }));
  card.append(el(doc, 'h2', { id: 'sgg-welcome-title', textContent: W.welcomeTitle }), el(doc, 'p', { textContent: tooNarrow(win) ? W.narrowText : W.welcomeText }));
  const actions = el(doc, 'div', { className: 'sgg-actions' });
  const skip = el(doc, 'button', { type: 'button', className: 'sgg-btn', textContent: tooNarrow(win) ? W.narrowOk : W.skip }, { 'data-sgg': 'skip' });
  const take = el(doc, 'button', { type: 'button', className: 'sgg-btn sgg-btn--solid', textContent: W.take }, { 'data-sgg': 'take' });
  actions.append(...(tooNarrow(win) ? [skip] : [skip, take]));
  card.append(actions);
  let unregister = () => {};
  // Takes the card down without an answer (the visitor moved off Home): its listener and registration go with it.
  const dispose = () => {
    card.remove();
    unregister();
    win.removeEventListener('senditgo-tour', onTour);
  };
  const done = () => {
    answerWelcome(win);
    dispose();
  };
  card.dispose = dispose;
  // A tour that starts while the card is up takes its place (watchTourStarts records the answer on every page).
  const onTour = (event) => {
    if (event?.detail?.type === 'start') done();
  };
  win.addEventListener('senditgo-tour', onTour);
  skip.addEventListener('click', done);
  take.addEventListener('click', () => {
    done();
    start?.(WELCOME_TOUR, 1);
  });
  doc.body.appendChild(card);
  unregister = registerGuideNode(card);
  return card;
}

/**
 * Keeps the first-visit card in step with the page the visitor is on, including the demo's own route changes (no
 * reload) and Back and Forward: shown on Home while unanswered and no tour= is in the address, taken down anywhere
 * else without counting as an answer. A route change redraws the page, so the check runs from a DOM observer before
 * the next paint, and on popstate; it does work only when the address changed. Storage is probed once, at the start.
 * Stops once the card is answered. Returns a function that stops it.
 */
export function watchWelcome(win, { isHome, start }) {
  if (welcomeAnswered(win)) return () => {};
  const doc = win.document;
  let card = null;
  let seen = '';
  let stopped = false;
  const tourInAddress = () => {
    try {
      return new win.URLSearchParams(win.location.search).has('tour');
    } catch {
      return true;
    }
  };
  function check(force = false) {
    if (stopped) return;
    const where = `${win.location.pathname}${win.location.search}`;
    if (!force && where === seen && (card === null || card.isConnected)) return;
    seen = where;
    if (welcomeRecorded(win)) return stop();
    const wanted = isHome() && !tourInAddress();
    if (wanted && !card?.isConnected) card = maybeWelcome(win, { tourRequested: false, onHome: true, start, storageChecked: true });
    else if (!wanted && card) {
      card.dispose(); // navigating away is not an answer
      card = null;
    }
  }
  const onChange = () => check();
  const observer = win.MutationObserver ? new win.MutationObserver(onChange) : null;
  observer?.observe(doc.body, { childList: true, subtree: true });
  win.addEventListener('popstate', onChange);
  function stop() {
    stopped = true;
    observer?.disconnect();
    win.removeEventListener('popstate', onChange);
    if (card?.isConnected) card.dispose();
    card = null;
  }
  check(true);
  return stop;
}

/** Every tour that really starts, on any page, counts as the answer to the welcome card. */
export function watchTourStarts(win) {
  const onTour = (event) => {
    if (event?.detail?.type === 'start' && !welcomeAnswered(win)) answerWelcome(win);
  };
  win.addEventListener('senditgo-tour', onTour);
  return () => win.removeEventListener('senditgo-tour', onTour);
}
