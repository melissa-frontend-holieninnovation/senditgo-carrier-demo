// Guided tour engine for the carrier demo.
//
// The demo ships as generated files, so the tour runs as an overlay: it finds
// the real controls by their data-testid, draws a ring and a prompt next to
// them, and moves on when the user clicks the highlighted control or the Next
// button. Only the required action and supported practice paths are active,
// and leaving the tour removes everything it added.
//
// A tour never clicks for the visitor, never changes the theme the visitor chose,
// and never ends on Escape (Escape belongs to the demo's own layers). While a tour
// runs it asks the demo to stand its clock still (see freezeDemoClock).

import { runExample } from './run-example.js';
import { installGuard, toolBoxes, toolHasFocus } from './guard.js';
import { toSelector } from './anchors.js';
import { clipTo, computePlacement, showsEnough } from './placement.js';

// A stop's item panel and a linked order hide the parent run overview.
export function runOverview(steps, index) {
  const target = steps[index]?.backToRun - 1;
  return Number.isInteger(target) && target >= 0 && target < index &&
    steps[target]?.prompts[0]?.target === 'rs-read-first' ? target : null;
}

const RING_PAD = 4;
const MISSING_AFTER_MS = 4000;
// The page a guide has just opened on is still loading its map and its lists: more patience there.
const FIRST_MISSING_AFTER_MS = 10000;
// A page that is busy draws no frames. That time is not the visitor's and not the control's: it does not count as missing.
const FRAME_MS = 100;
// A prompt appears once its control stands still, so that it does not jump beside a page that is still arranging itself.
const STILL_MS = 120;
const STILL_AT_MOST_MS = 1200;
// A first step that only opens something may turn out to be done once the page has settled: it waits a little longer.
const FIRST_STILL_MS = 700;
// Nobody waits longer than this without a word.
const SAY_AFTER_MS = 500;
const WRONG_PAGE_AFTER_MS = 1200;
const REOPEN_AFTER_MS = 600;
// How long after a step first takes the focus it takes it back from the page (see tick).
const REFOCUS_WITHIN_MS = 1500;
// Ancestors that have no box of their own to clip with, whatever their overflow says.
const BOXLESS =
  /^(contents|inline|table-row|table-row-group|table-header-group|table-footer-group|table-column|table-column-group)$/;

export const TEXT = {
  next: 'Next',
  finish: 'Finish',
  continue: 'Continue',
  leave: 'Skip',
  guideOnly: 'Guide only. Nothing is saved.',
  clickHint: 'Click the highlighted control to continue.',
  count: (step, total) => `${step} of ${total}`,
  stepLabel: (step, total) => `Tour step ${step} of ${total}`,
  lostTitle: (label) => `Can't find ${label} on this screen`,
  lostBody: 'The tour is waiting for it. Bring it back, or leave the tour.',
  lostHiddenBody: 'It’s on the page but out of view. Show it, or leave the tour.',
  reveal: 'Show it',
  wrongPage: (page) => `This step is on the ${page} page.`,
  goTo: (page) => `Go to ${page}`,
  narrowTitle: 'This tour needs a wider window',
  narrowBody: 'Make the window wider, or open the demo on a computer.',
  startAgain: 'Start again',
  close: 'Close',
  back: 'Back',
  feedback: 'Feedback',
  feedbackLabel: 'Give feedback on this step',
  endFeedback: 'Give feedback on this tour',
};

/**
 * The engine's words in Traditional Chinese (Taiwan). A tour that declares `locales: ['en', 'zh-TW']` is shown in
 * Chinese while the page says it is in Chinese (`<html lang="zh-…">`, which the demo sets from Profile's language),
 * and in English otherwise. Switching the language keeps the step; the step is drawn again in the new words.
 */
export const TEXT_ZH = {
  next: '下一步',
  finish: '完成',
  continue: '繼續',
  leave: '略過',
  guideOnly: '導覽中，不會儲存任何內容',
  clickHint: '點選醒目標示的控制項即可繼續。',
  count: (step, total) => `${step} / ${total}`,
  stepLabel: (step, total) => `導覽步驟 ${step}／${total}`,
  lostTitle: (label) => `在此畫面找不到${label}`,
  lostBody: '導覽正在等待它出現。請讓它回到畫面上，或離開導覽。',
  lostHiddenBody: '它在頁面上，但目前不在可見範圍內。可以顯示位置，或離開導覽。',
  reveal: '顯示位置',
  wrongPage: (page) => `此步驟位於「${page}」頁面。`,
  goTo: (page) => `前往${page}`,
  narrowTitle: '此導覽需要較寬的視窗',
  narrowBody: '請放大視窗，或在電腦上開啟展示。',
  startAgain: '重新開始',
  close: '關閉',
  back: '上一步',
  feedback: '意見回饋',
  feedbackLabel: '對這個步驟提供意見',
  endFeedback: '對這個導覽提供意見',
};

/**
 * The languages the public demo shows. English only since 18 Dec 2026: the demo app's public build is English, so the
 * tours speak English too, offer no language button and never carry or set a page language. The tours' Chinese words
 * (`textZh`, `labelZh`, TEXT_ZH) stay in the files for a later bilingual release; add 'zh-TW' here to bring them back.
 */
export const PUBLIC_LOCALES = ['en'];

/**
 * A control's id as it may leave the page in feedback: the lower-case words of its data-testid up to the first part
 * that carries a number or a capital (an order, a run, a stop or a person), so no record id, name or label text is
 * ever copied. 'os-row-S0170024' gives 'os-row', 'stop-lock-48214-s3' gives 'stop-lock'; nothing usable gives ''.
 */
export function safeId(testid) {
  const words = [];
  for (const part of String(testid || '').split('-')) {
    if (!/^[a-z]{1,24}$/.test(part)) break;
    words.push(part);
  }
  return words.join('-').slice(0, 60).replace(/-$/, '');
}

// The demo's sample people. A step label that names one of them, or carries a record number (an order, a run), is not
// copied into feedback: the step is described by the role of its control instead.
const SAMPLE_PEOPLE = /\b(Liam|Wilson|Noah|Campbell|Olivia|Parker|Sophie|Taylor|Jack|Mitchell|Emma|Imani|Okoye|Dale|Hume|Farah|Aziz|Bao|Nguyen|Kiri|Tane)\b/i;
const RECORD_NUMBER = /\d{3,}/;
const ROLE_OF = {
  'roster-select': 'Driver selection',
  'map-driver': 'Driver on the map',
  'map-stop': 'Stop on the map',
  'map-overlap-option': 'Driver choice',
  'rs-tr': 'Run Sheet',
  'os-open-runsheet': 'Run Sheet',
  'om-overview-plan': 'Run Sheet',
  'os-row': 'Order row',
  'om-replan-run-card': 'Run Sheet card',
  'rs-order-items': 'Order items',
};
/** A step's title as it may leave the page: its reviewed label, or the role of its control when the label is personal. */
export function safeStepTitle(label, target) {
  const text = String(label || '').replace(/\s+/g, ' ').trim();
  if (text && !SAMPLE_PEOPLE.test(text) && !RECORD_NUMBER.test(text) && !/[@/:]/.test(text)) return text.slice(0, 60);
  const id = safeId(target);
  const role = Object.keys(ROLE_OF).find((key) => id === key || id.startsWith(`${key}-`));
  return role ? ROLE_OF[role] : id ? 'Highlighted control' : '';
}
/** Whether a tour is shown in Traditional Chinese at all: the tour has the words and the demo shows the language. */
export const speaksChinese = (tour) => PUBLIC_LOCALES.includes('zh-TW') && (tour?.locales || []).includes('zh-TW');

/** 'zh-TW' when the page's language is Chinese, else 'en'. */
export const localeOf = (lang) => (/^zh\b/i.test(String(lang || '')) ? 'zh-TW' : 'en');

/** The current link wins, then the tour's opening choice, then the page. */
export const localeFrom = (pageLang, search, openingChoice) => {
  const asked = new URLSearchParams(String(search || '')).get('lang');
  return localeOf(asked || openingChoice || pageLang);
};

/** Keep the current route, filters and router state. A document navigation loses unsaved edits. */
export function setPageLanguage(win, language) {
  const url = new URL(win.location.href);
  if (url.searchParams.get('lang') === language) return;
  url.searchParams.set('lang', language);
  const { state } = win.history;
  win.history.replaceState(state, '', url.href);
  // replaceState alone does not notify the demo's router.
  win.dispatchEvent(new win.PopStateEvent('popstate', { state }));
}

/**
 * A tour text in the page's language: `item[key + 'Zh']` for Chinese when the tour has it, else `item[key]`.
 */
export const pick = (item, key, locale) =>
  locale === 'zh-TW' && item && typeof item[`${key}Zh`] === 'string'
    ? item[`${key}Zh`]
    : item && item[key];

const escapeHtml = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (char) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[
        char
      ]
  );

/** Escapes text and turns **words** into bold, the only formatting tour text uses. */
export const richText = (value) =>
  escapeHtml(value).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');

/** "/senditgo-carrier-demo/run-management/run-sheets/" with base "/senditgo-carrier-demo/" becomes "/run-management/run-sheets". */
export function routeOf(pathname, basePath) {
  let path = pathname.startsWith(basePath)
    ? pathname.slice(basePath.length - 1)
    : pathname;
  if (path.length > 1 && path.endsWith('/')) path = path.slice(0, -1);
  return path || '/';
}

// Changes to optional controls can change the narration without a step change.
// Update once per visible change, not once per animation frame.
export function syncSpeech(live, words) {
  const plain = words.replace(/\*\*/g, '');
  if (live.textContent !== plain) live.textContent = plain;
}

let maskSequence = 0;

/** The map guide section for a step, in the reader's language: `#markers`, or `#zh-markers` in its zh-TW half. */
export function guideUrl(section, locale, base) {
  return new URL('map-guide.html#' + (locale === 'zh-TW' ? 'zh-' : '') + section, base).href;
}

/** Steps a tour has for a person: a first step that only leads to its page (`way`) is not one of them. */
export const stepsOf = (tour) => tour.steps.length - (tour.steps[0]?.way ? 1 : 0);

/** A tour by its id, or by an old id it still answers to (`aliases`), so old links keep working. */
export function findTour(tours, id) {
  return (
    tours.find((item) => item.id === id) ||
    tours.find((item) => (item.aliases || []).includes(id)) ||
    null
  );
}

/**
 * Stand the demo clock still while a tour runs, so a stop does not lock half way through a step (and let it run again
 * when the tour ends). The demo exposes `window.__clock.freeze(on)` (setClockFrozen) where it allows it; the tour also
 * announces itself with the `senditgo-tour` start and stop events, which a build can listen to instead.
 * Returns true when the demo took the request.
 */
export function freezeDemoClock(win, on) {
  const clock = win && win.__clock;
  if (!clock || typeof clock.freeze !== 'function') return false;
  try {
    clock.freeze(Boolean(on));
    return true;
  } catch {
    return false;
  }
}

/**
 * The tour keeps the page in the reader's language. The demo reads its own `lang` link parameter, and some in-app
 * links drop it; put it back (without a reload, keeping router state) when the tour has a language to keep.
 */
export function keepPageLanguage(win, wanted) {
  if (!wanted) return false;
  const asked = new win.URLSearchParams(win.location.search).get('lang');
  if (asked && localeOf(asked) === localeOf(wanted)) return false;
  setPageLanguage(win, wanted);
  return true;
}

/**
 * The tour shows the demo in whatever theme the visitor has; it never presses the theme switch.
 * `setProfileLanguage`, when given, also stores a language choice in the demo's Profile.
 */
export function createTourRunner({
  tours,
  win = window,
  basePath = '/',
  setProfileLanguage,
  // Opens the feedback panel beside the given tour card. It never starts, advances, restarts or ends the tour.
  onFeedback,
  // Told each step shown and the Finish card, to keep this browser's progress. Never changes the tour.
  onProgress,
  // False while the look of the tour is still loading: nothing is drawn before it is there.
  ready = () => true,
}) {
  const doc = win.document;
  let state = null;

  // Navigation rewrites <html lang> from the profile and strips the query.
  // That is not a user language choice. Keep the tour link's locale in memory.
  const locale = () => {
    if (!state || !speaksChinese(state.tour)) return 'en';
    if (state.readIn) return state.readIn;
    return localeFrom(doc.documentElement.lang, win.location.search, state.asked);
  };
  /** The language the address asks for (the demo's own `lang` parameter), or null. */
  const askedLocale = () => {
    const asked = new win.URLSearchParams(win.location.search).get('lang');
    return asked ? localeOf(asked) : null;
  };
  /** The short line that stands until a step or a notice does (opening.js). */
  const opening = (kind) => { if (kind) win.__sgtOpening?.show(kind, locale()); else win.__sgtOpening?.hide(); };
  const T = () => (locale() === 'zh-TW' ? TEXT_ZH : TEXT);
  const say = (item, key) => pick(item, key, locale());
  /** The number a person reads. Steps that were done before anything was shown do not count: the first one read is always 1. */
  const numberOf = (index) => Math.max(1, index + 1 - state.passed);
  const totalOf = () => state.tour.steps.length - state.passed;

  const currentStep = () =>
    state && !state.ended ? state.tour.steps[state.index] : null;
  const viewport = () => ({ width: win.innerWidth, height: win.innerHeight });
  const onRoute = (step) =>
    !step.route || routeOf(win.location.pathname, basePath) === step.route;

  /**
   * What the tour is showing right now, mirrored on the overlay as data-state and data-step:
   *   waiting  a step is chosen but its control is not on screen yet; nothing is drawn or said
   *   step     the prompts of the step are on screen
   *   unavailable  the screen confirms this step has no data to show
   *   lost     the "can't find it" or "wrong page" notice
   *   narrow   the "wider window" notice
   *   end      the end page
   * Every change except "waiting" is read out to screen readers (`spoken`) and sent out as a
   * `senditgo-tour` event. A step that turns out to be done already therefore never counts as shown.
   */
  function setPhase(phase, spoken = '') {
    if (!state) return;
    syncSpeech(state.live, spoken);
    if (state.phase === phase) return;
    state.phase = phase;
    state.root.setAttribute('data-state', phase);
    state.root.setAttribute(
      'data-step',
      state.ended ? 'end' : String(state.index + 1)
    );
    if (phase === 'waiting') return;
    state.opened = true;
    if (phase === 'step') state.shown = true;
    opening();
    win.dispatchEvent(
      new win.CustomEvent('senditgo-tour', {
        detail: {
          type: phase,
          tourId: state.tour.id,
          step: state.ended ? null : state.index + 1,
        },
      })
    );
  }

  /**
   * The part of an element the user can actually see: its box cut down by the window and by every
   * ancestor that scrolls or clips. Null when too little of it shows to point at.
   */
  function visiblePart(element, box, view) {
    const full = {
      left: box.left,
      top: box.top,
      width: box.width,
      height: box.height,
    };
    let part = clipTo(full, {
      left: 0,
      top: 0,
      width: view.width,
      height: view.height,
    });
    let node = element;
    let style = win.getComputedStyle(node);
    while (part && style.position !== 'fixed') {
      // Only the containing-block chain clips: an absolutely positioned box escapes the ancestors in between.
      const parent =
        style.position === 'absolute' ? node.offsetParent : node.parentElement;
      if (!parent || parent === doc.body || parent === doc.documentElement)
        break;
      node = parent;
      style = win.getComputedStyle(node);
      const axes = {
        x: style.overflowX !== 'visible',
        y: style.overflowY !== 'visible',
      };
      const clips =
        (axes.x || axes.y) &&
        !BOXLESS.test(style.display) &&
        node instanceof win.HTMLElement;
      if (clips) {
        const frame = node.getBoundingClientRect();
        part = clipTo(
          part,
          {
            left: frame.left + node.clientLeft,
            top: frame.top + node.clientTop,
            width: node.clientWidth,
            height: node.clientHeight,
          },
          axes
        );
      }
    }
    return showsEnough(full, part) ? part : null;
  }

  /**
   * The first element matching the selector that the user can see, with the part of it that shows.
   * When none shows, the first one that exists comes back with `rect: null` (it may need scrolling to).
   * The tour's own markup is ignored.
   */
  function locate(selector, view = viewport()) {
    let hidden = null;
    for (const element of doc.querySelectorAll(selector)) {
      const box = element.getBoundingClientRect();
      const exists =
        !(state && state.root.contains(element)) &&
        box.width > 0 &&
        box.height > 0 &&
        win.getComputedStyle(element).visibility !== 'hidden';
      if (exists) {
        const rect = visiblePart(element, box, view);
        if (rect) return { element, rect };
        hidden = hidden || { element, rect: null };
      }
    }
    return hidden;
  }

  const find = (selector) => {
    const hit = locate(selector);
    return hit ? hit.element : null;
  };

  const seen = (selector) => {
    const hit = locate(selector);
    return Boolean(hit && hit.rect);
  };

  function urlFor(tour, stepNumber) {
    const step = tour.steps[stepNumber - 1];
    const route =
      step.route && step.route !== '/' ? `${step.route.slice(1)}/` : '';
    const query =
      stepNumber > 1
        ? `?tour=${tour.id}&step=${stepNumber}`
        : `?tour=${tour.id}`;
    // A page reload loses the demo's in-memory language, so a Chinese page carries it in the link (the demo's own
    // `lang` parameter): the reader stays in the language they chose.
    // The address wins (the page may not have applied it yet when the tour redirects), then the page's language.
    if (!PUBLIC_LOCALES.includes('zh-TW')) return `${basePath}${route}${query}`;
    const asked = state?.readIn || new win.URLSearchParams(win.location.search).get('lang');
    const lang = asked
      ? `&lang=${encodeURIComponent(asked)}`
      : localeOf(doc.documentElement.getAttribute('lang')) === 'zh-TW' ||
          (state && state.asked === 'zh-TW')
        ? '&lang=zh-TW'
        : '';
    return `${basePath}${route}${query}${lang}`;
  }

  function mount() {
    const maskId = `sgt-mask-${(maskSequence += 1)}`;
    const root = doc.createElement('div');
    root.className = 'sgt-root';
    root.setAttribute('data-senditgo-tour-root', '');
    root.setAttribute('data-tour', state.tour.id);
    // The tour writes its own words in the page's language; a page translator must leave them alone.
    root.setAttribute('translate', 'no');
    root.innerHTML =
      `<svg class="sgt-dim" aria-hidden="true" focusable="false"><defs><mask id="${maskId}">` +
      '<rect x="0" y="0" width="100%" height="100%" fill="#fff"></rect></mask></defs>' +
      `<rect class="sgt-dim__fill" x="0" y="0" width="100%" height="100%" mask="url(#${maskId})"></rect></svg>` +
      '<div class="sgt-live" role="status" aria-live="polite"></div>';
    doc.body.appendChild(root);
    state.root = root;
    state.unguard = installGuard(win, doc, () => state,
      () => state?.prompts[0] && locate(state.prompts[0].selector)?.element, remind);
    state.mask = root.querySelector('mask');
    state.live = root.querySelector('.sgt-live');
    doc.addEventListener('keydown', onKeydown, true);
    doc.addEventListener('click', onClick, true);
    doc.addEventListener('pointerdown', onVisitorInput, true);
    doc.addEventListener('focusin', onFocusTaken, true);
    if (win.MutationObserver) {
      state.langWatch = new win.MutationObserver(relocalise);
      state.langWatch.observe(doc.documentElement, {
        attributes: true,
        attributeFilter: ['lang'],
      });
    }
    if (state.asked) setProfileLanguage?.(state.asked);
    state.locale = locale();
    root.lang = state.locale;
    state.frame = win.requestAnimationFrame(tick);
  }

  /** The page's language changed: draw the same step (or end page) again in the new words. */
  function relocalise() {
    if (!state) return;
    // Back from Profile can restore a link with the previous language.
    if (state.readIn && askedLocale() && askedLocale() !== state.readIn)
      setPageLanguage(win, state.readIn);
    const now = locale();
    if (now === state.locale) return;
    state.locale = now;
    state.root.lang = now;
    if (state.ended) {
      if (state.card) state.card.remove();
      state.card = null;
      showEnd();
    } else show(state.index, { stay: true });
  }

  function clearStep() {
    for (const item of state.prompts) {
      item.ring.remove();
      item.tip.remove();
      item.choiceHole?.remove();
      item.hole.remove();
    }
    state.root.removeAttribute('data-reminded');
    state.prompts = [];
    if (state.card) {
      state.card.remove();
      state.card = null;
    }
    state.missingFor = 0;
    state.still = null;
    state.scrolled = false;
    state.focused = false;
    state.focusedAt = 0;
    state.focusTarget = null;
    state.visitorActed = false;
  }

  function addSelectionPractice(tip, nextButton) {
    const group = doc.createElement('div');
    group.className = 'sgt-practice';
    group.setAttribute('role', 'group');
    const chinese = locale() === 'zh-TW';
    group.setAttribute('aria-label', chinese ? '練習選取' : 'Practice selection');
    group.innerHTML = chinese ?
      '<strong>練習選取</strong>' +
      '<ul><li><b>範例 01</b><span>可指派</span></li>' +
      '<li data-sgt="unavailable-order"><b>範例 02</b><span id="sgt-example-reason">無法指派 · 已由他人指派</span>' +
      '<button type="button" aria-describedby="sgt-example-reason">移出練習清單</button></li></ul>' +
      '<p role="status" tabindex="-1"></p>' :
      '<strong>Practice selection</strong>' +
      '<ul><li><b>Example 01</b><span>Available</span></li>' +
      '<li data-sgt="unavailable-order"><b>Example 02</b><span id="sgt-example-reason">Unavailable · Assigned elsewhere</span>' +
      '<button type="button" aria-describedby="sgt-example-reason">Remove from example</button></li></ul>' +
      '<p role="status" tabindex="-1"></p>';
    const row = group.querySelector('[data-sgt="unavailable-order"]');
    const remove = row.querySelector('button');
    const result = group.querySelector('[role="status"]');
    // Safari can skip native buttons when full keyboard navigation is off.
    // Keep both directions inside this pair reachable and leave the exits native.
    tip.addEventListener('keydown', (event) => {
      if (event.key !== 'Tab' || event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.target === nextButton && event.shiftKey) {
        event.preventDefault();
        (remove.isConnected ? remove : result).focus();
      } else if ((event.target === remove || event.target === result) && !event.shiftKey) {
        event.preventDefault();
        nextButton.focus();
      }
    });
    remove.addEventListener('click', () => {
      const keepFocus = doc.activeElement === remove;
      row.remove();
      result.textContent = chinese ? '已移除範例 02，範例 01 仍選取中。' : 'Example 02 removed. Example 01 is still selected.';
      if (keepFocus) result.focus({ preventScroll: true });
    });
    tip.querySelector('.sgt-tip__foot').before(group);
  }

  function instruction(step) {
    if (step.untick) return locale() === 'zh-TW' ? '取消勾選這筆訂單，繼續下一步。' : 'Clear the highlighted tick to continue.';
    const label = say(step.prompts[0], 'label');
    if (!label) return T().clickHint;
    return locale() === 'zh-TW' ? '點選「' + label + '」繼續。' : 'Select ' + label + ' to continue.';
  }

  function remind() {
    if (!state || Date.now() - (state.lastHint || 0) < 550) return;
    state.lastHint = Date.now();
    const item = state.prompts[0];
    if (!item?.visible || state.card) return;
    const cue = item.tip.querySelector('[data-sgt="next"]') || item.ring;
    // Replaying the short cue must not move the hit area or run an action.
    for (const animation of cue.getAnimations({subtree:true})) {
      animation.currentTime = 0;
      animation.play();
    }
    const target = state.focusTarget;
    if (target?.isConnected) target.focus({preventScroll:true});
    syncSpeech(state.live, '');
    state.root.setAttribute('data-reminded','');
    const root = state.root;
    win.setTimeout(() => root.removeAttribute('data-reminded'), 900);
  }

  function buildPrompt(prompt, position, step, stepNumber, total) {
    const main = position === 0;
    const ring = doc.createElement('div');
    ring.className = `sgt-ring${main && step.advanceOn === 'click' ? ' sgt-ring--pulse' : ''}`;
    ring.setAttribute('aria-hidden', 'true');

    const tip = doc.createElement('div');
    tip.className = `sgt-tip${main ? ' sgt-tip--main' : ''}`;
    const textId = `sgt-text-${stepNumber}-${position}`;
    const text = say(prompt, 'text');
    const W = T();
    const seen = numberOf(stepNumber - 1);
    const all = totalOf();
    if (main) {
      const clickStep = step.advanceOn === 'click';
      tip.setAttribute('role', 'dialog');
      tip.setAttribute('aria-modal', 'false');
      tip.setAttribute('aria-label', W.stepLabel(seen, all));
      tip.setAttribute('aria-describedby', textId);
      tip.tabIndex = -1;
      const skip = `<button type="button" class="sgt-btn sgt-btn--ghost sgt-btn--skip" data-sgt="leave">${W.leave}</button>`;
      tip.innerHTML =
        `<div class="sgt-tip__head"><span class="sgt-tip__only">${W.guideOnly}</span>` +
        (speaksChinese(state.tour) ?
          `<button type="button" class="sgt-language" data-sgt="language" lang="${state.locale==='zh-TW'?'en':'zh-TW'}" aria-label="${state.locale==='zh-TW'?'Switch page and guide to English':'將畫面和導覽切換為繁體中文'}">${state.locale==='zh-TW'?'English':'繁體中文'}</button>` : '') +
        (onFeedback ? `<button type="button" class="sgt-tip__feedback" data-sgt="feedback" aria-label="${W.feedbackLabel}">${W.feedback}</button>` : '') +
        `<span class="sgt-tip__count">${W.count(seen, all)}</span></div>` +
        `<p class="sgt-tip__text" id="${textId}">${richText(text)}</p>${
          clickStep
            ? `<p class="sgt-tip__hint">${escapeHtml(instruction(step))}</p><div class="sgt-tip__foot">${skip}</div>`
            : `<div class="sgt-tip__foot">${skip}${
                state.tour.back && seen > 1
                  ? `<button type="button" class="sgt-btn sgt-btn--ghost sgt-btn--back" data-sgt="back">${W.back}</button>`
                  : ''
              }<button type="button" class="sgt-btn" data-sgt="next">${stepNumber === total ? W.finish : W.next}</button></div>`
        }<span class="sgt-tip__arrow" aria-hidden="true"></span>`;
      tip
        .querySelector('[data-sgt="leave"]')
        .addEventListener('click', () => stop());
      tip.querySelector('[data-sgt="feedback"]')?.addEventListener('click', () => askFeedback(tip));
      tip.querySelector('[data-sgt="language"]')?.addEventListener('click', () => {
        state.readIn = locale() === 'zh-TW' ? 'en' : 'zh-TW';
        setPageLanguage(win, state.readIn);
        setProfileLanguage?.(state.readIn);
        relocalise();
      });
      const nextButton = tip.querySelector('[data-sgt="next"]');
      if (nextButton) {
        if (step.practiceTask) {
          const practice = doc.createElement('a');
          practice.className = 'sgt-guide-link sgt-related';
          practice.href = runExample(step.practiceTask, state.locale);
          practice.target = '_blank';
          practice.rel = 'noopener';
          practice.textContent = step.practiceTask === 'transfer'
            ? (state.locale === 'zh-TW' ? '開啟 Sophie 的運送計劃 48214 ↗' : 'Open Sophie’s Run Sheet 48214 ↗')
            : (state.locale === 'zh-TW' ? '開啟訂單管理地圖 ↗' : 'Open the Order Management map ↗');
          tip.querySelector('.sgt-tip__foot').before(practice);
        }
        const related = step.relatedTour && tours.find(t => t.id === step.relatedTour);
        if (related) {
          const jump = doc.createElement('a');
          jump.className = 'sgt-guide-link sgt-related';
          jump.href = urlFor(related, 1);
          jump.textContent = say(related, 'title') + ' →';
          tip.querySelector('.sgt-tip__foot').before(jump);
        }
        if (step.guide) {
          const link = doc.createElement('a');
          // The guide is bilingual (16 Dec 2026): a Chinese reader lands on the same section of its zh-TW half.
          link.href = guideUrl(step.guide, state.locale, import.meta.url);
          link.target = '_blank';
          link.rel = 'noopener';
          link.textContent = state.locale === 'zh-TW' ? '地圖操作說明 ↗' : 'Map controls guide ↗';
          link.setAttribute('aria-label', state.locale === 'zh-TW' ? '地圖操作說明（另開分頁）' : 'Map controls guide (opens in a new tab)');
          link.className = 'sgt-guide-link';
          nextButton.before(link);
        }
        nextButton.addEventListener('click', () => next());
        const backButton = tip.querySelector('[data-sgt="back"]');
        if (backButton) backButton.addEventListener('click', () => back());
        if (step.practice === 'stale-selection') addSelectionPractice(tip, nextButton);
      }
    } else {
      tip.setAttribute('role', 'note');
      tip.innerHTML = `<p class="sgt-tip__text" id="${textId}">${richText(text)}</p><span class="sgt-tip__arrow" aria-hidden="true"></span>`;
    }

    const hole = doc.createElementNS('http://www.w3.org/2000/svg', 'rect');
    hole.setAttribute('fill', '#000');
    hole.setAttribute('rx', '7');
    state.mask.appendChild(hole);
    state.root.append(ring, tip);
    return {
      prompt,
      selector: toSelector(prompt.target),
      ring,
      tip,
      hole,
      key: '',
      visible: false,
    };
  }

  /** True when what the step asks the user to open is on screen already. */
  const alreadyDone = (step) =>
    Boolean(step.skipWhen && onRoute(step) && seen(toSelector(step.skipWhen)));

  function show(index, { stay = false } = {}) {
    const total = state.tour.steps.length;
    // Skip steps whose result is already there (for example a panel the user left open).
    while (!stay && index < total && alreadyDone(state.tour.steps[index])) {
      if (!state.shown && index === state.passed) state.passed += 1;
      index += 1;
    }
    if (index >= total) {
      showEnd();
      return;
    }
    clearStep();
    state.ended = false;
    state.index = index;
    progress({ step: index + 1 });
    const step = state.tour.steps[index];
    state.prompts = step.prompts.map((prompt, position) =>
      buildPrompt(prompt, position, step, index + 1, total)
    );
    state.phase = null;
    setPhase('waiting');
  }

  /** What a screen reader hears for the step on screen: its number and the prompts that are shown. */
  function stepSpoken(step) {
    const shown = state.prompts
      .filter((item) => item.visible)
      .map((item) => say(item.prompt, 'text'));
    const hint = step.advanceOn === 'click' ? [instruction(step)] : [];
    return [
      `${T().stepLabel(numberOf(state.index), totalOf())}.`,
      ...shown,
      ...hint,
    ].join(' ');
  }

  function setVisible(item, visible) {
    if (item.visible === visible) return;
    item.visible = visible;
    item.ring.toggleAttribute('data-placed', visible);
    item.tip.toggleAttribute('data-placed', visible);
    if (!visible) {
      item.key = '';
      item.hole.setAttribute('width', '0');
      item.hole.setAttribute('height', '0');
    }
  }

  /** The element itself when it takes the focus, else the first control inside it that does. */
  function focusableIn(element) {
    const focusable =
      'a[href], button, input, select, textarea, [tabindex]:not([tabindex="-1"])';
    return element.matches(focusable)
      ? element
      : element.querySelector(focusable) || element;
  }

  function focusStep(step, mainElement) {
    if (state.focused) return;
    state.focused = true;
    if (!state.focusedAt) state.focusedAt = Date.now();
    const nextButton = state.prompts[0].tip.querySelector('[data-sgt="next"]');
    // On a click step the user has to activate the real control, so it gets the focus:
    // Enter or Space then works for keyboard users exactly as a click does. A ringed label
    // around a native control (a checkbox row) hands the focus to the control inside it.
    const target =
      step.advanceOn === 'click' ? focusableIn(mainElement) : nextButton;
    state.focusTarget = target;
    // Someone typing in the note tool keeps their place; the step's control still answers Tab and a click.
    if (toolHasFocus(doc)) return;
    try {
      target.focus({ preventScroll: true });
      if (doc.activeElement !== target)
        state.prompts[0].tip.focus({ preventScroll: true });
    } catch {
      /* focus is a convenience; the tour works without it */
    }
  }

  function showCard(kind, html, wire) {
    if (state.card && state.card.dataset.kind === kind) return;
    if (state.card) state.card.remove();
    const card = doc.createElement('div');
    card.className = `sgt-card sgt-card--${kind}`;
    card.dataset.kind = kind;
    card.innerHTML = html;
    state.root.appendChild(card);
    state.card = card;
    wire(card);
  }

  /** Removes the notice of the given kind, if it is the one on screen. */
  function dropCard(kind) {
    if (!state.card || state.card.dataset.kind !== kind) return false;
    state.card.remove();
    state.card = null;
    return true;
  }

  function showNarrow() {
    if (state.card && state.card.dataset.kind === 'narrow') return;
    showCard(
      'narrow',
      `<p class="sgt-card__title">${T().narrowTitle}</p><p class="sgt-card__text">${T().narrowBody}</p>` +
        `<div class="sgt-card__actions"><button type="button" class="sgt-btn sgt-btn--ghost" data-sgt="leave">${T().leave}</button></div>`,
      (card) => {
        card
          .querySelector('[data-sgt="leave"]')
          .addEventListener('click', () => stop());
      }
    );
    setPhase('narrow', `${T().narrowTitle}. ${T().narrowBody}`);
  }

  function showLost(step) {
    const TEXT = T();
    const zh = locale() === 'zh-TW';
    const wrongPage = !onRoute(step);
    const own = say(step.prompts[0], 'label');
    const label = own
      ? zh
        ? `「${own}」`
        : `“${own}”`
      : zh
        ? '下一個控制項'
        : 'the next control';
    const page = say(step, 'page') || 'right';
    // The control is on the page but scrolled out of view (the visitor scrolled a panel on): offer to show it.
    const hidden = !wrongPage && Boolean(find(state.prompts[0].selector));
    const body = hidden ? TEXT.lostHiddenBody : TEXT.lostBody;
    if (state.card && state.card.dataset.kind === 'lost' && state.card.dataset.hidden !== String(hidden)) dropCard('lost');
    showCard(
      'lost',
      `<p class="sgt-card__title">${escapeHtml(wrongPage ? TEXT.wrongPage(page) : TEXT.lostTitle(label))}</p>${
        wrongPage ? '' : `<p class="sgt-card__text">${body}</p>`
      }<div class="sgt-card__actions">${
        wrongPage
          ? `<button type="button" class="sgt-btn sgt-btn--solid" data-sgt="go">${escapeHtml(TEXT.goTo(page))}</button>`
          : hidden
            ? `<button type="button" class="sgt-btn sgt-btn--solid" data-sgt="reveal">${escapeHtml(TEXT.reveal)}</button>`
            : ''
      }<button type="button" class="sgt-btn sgt-btn--ghost" data-sgt="leave">${TEXT.leave}</button></div>`,
      (card) => {
        card.dataset.hidden = String(hidden);
        card
          .querySelector('[data-sgt="leave"]')
          .addEventListener('click', () => stop());
        const go = card.querySelector('[data-sgt="go"]');
        if (go)
          go.addEventListener('click', () =>
            win.location.assign(urlFor(state.tour, state.index + 1))
          );
        const reveal = card.querySelector('[data-sgt="reveal"]');
        if (reveal)
          reveal.addEventListener('click', () => {
            const element = state && find(state.prompts[0].selector);
            if (element) element.scrollIntoView({ block: 'center', inline: 'nearest' });
          });
      }
    );
    setPhase(
      'lost',
      wrongPage
        ? TEXT.wrongPage(page)
        : `${TEXT.lostTitle(label)}. ${body}`
    );
  }

  // A missing control alone can mean a broken selector or an unfinished render.
  // Offer the alternate path only when the page also displays its configured empty state.
  function canBypass(step) {
    return Boolean(
      step.unavailable &&
        onRoute(step) &&
        find(toSelector(step.unavailable.when))
    );
  }

  function showUnavailable(step) {
    const TEXT = T();
    const { action, nextStep } = step.unavailable;
    const message = say(step.unavailable, 'message');
    const label = action === 'finish' ? TEXT.finish : TEXT.continue;
    showCard(
      'unavailable',
      `<p class="sgt-card__text" id="sgt-unavailable-text">${escapeHtml(message)}</p>` +
        `<div class="sgt-card__actions"><button type="button" class="sgt-btn sgt-btn--solid" data-sgt="continue">${label}</button>` +
        `<button type="button" class="sgt-btn sgt-btn--ghost" data-sgt="leave">${TEXT.leave}</button></div>`,
      (card) => {
        card.setAttribute('role', 'dialog');
        card.setAttribute('aria-labelledby', 'sgt-unavailable-text');
        card
          .querySelector('[data-sgt="leave"]')
          .addEventListener('click', () => stop());
        const button = card.querySelector('[data-sgt="continue"]');
        button.addEventListener('click', () => {
          if (
            currentStep() !== step ||
            !canBypass(step) ||
            find(state.prompts[0].selector)
          )
            return;
          if (action === 'finish') showEnd();
          else show(state.tour.steps.findIndex((item) => item.id === nextStep));
        });
        if (!toolHasFocus(doc)) button.focus({ preventScroll: true });
      }
    );
    setPhase('unavailable', message);
  }

  function showEnd() {
    clearStep();
    state.ended = true;
    progress({ finished: true }); // the only place a tour becomes done
    const TEXT = T();
    const end = { title: say(state.tour.end, 'title'), text: say(state.tour.end, 'text') };
    showCard(
      'end',
      `<h2 class="sgt-card__heading" id="sgt-end-title">${richText(end.title)}</h2>` +
        `<p class="sgt-card__text">${richText(end.text)}</p>` +
        (onFeedback ? `<p class="sgt-card__feedback"><button type="button" class="sgt-link" data-sgt="end-feedback">${TEXT.endFeedback}</button></p>` : '') +
        '<div class="sgt-card__actions">' +
        `<button type="button" class="sgt-btn sgt-btn--ghost" data-sgt="restart">${TEXT.startAgain}</button>` +
        `<button type="button" class="sgt-btn sgt-btn--solid" data-sgt="close">${TEXT.close}</button></div>`,
      (card) => {
        card.setAttribute('role', 'dialog');
        card.setAttribute('aria-modal', 'false');
        card.setAttribute('aria-labelledby', 'sgt-end-title');
        card
          .querySelector('[data-sgt="close"]')
          .addEventListener('click', () => stop());
        card
          .querySelector('[data-sgt="restart"]')
          .addEventListener('click', () => restart());
        card.querySelector('[data-sgt="end-feedback"]')?.addEventListener('click', () => askFeedback(card));
        if (!toolHasFocus(doc)) card.querySelector('[data-sgt="close"]').focus({ preventScroll: true });
      }
    );
    setPhase('end', `${end.title}. ${end.text}`);
  }

  function progress(detail) {
    if (!onProgress) return;
    try {
      onProgress({ tourId: state.tour.id, ...detail });
    } catch {
      /* progress is optional; the tour carries on */
    }
  }

  /** Hands the card to the feedback panel; nothing about the tour changes. */
  function askFeedback(anchor) {
    if (!state || !onFeedback) return;
    try {
      const pending = onFeedback({ anchor });
      if (pending && typeof pending.catch === 'function') pending.catch(() => {});
    } catch {
      /* feedback is optional; the tour carries on */
    }
  }

  /**
   * What the feedback panel says the feedback is about. Read-only, no personal data: the step is named by its
   * highlighted control's safe id, never by its label (a label can name a person or a record).
   */
  function context() {
    if (!state) return null;
    const main = state.ended ? null : state.tour.steps[state.index]?.prompts[0];
    const raw = main ? (typeof main.target === 'string' ? main.target : main.target?.testid) || '' : '';
    // A css: target names its control inside the selector; the first data-testid in it is the one to use.
    const target = raw.startsWith('css:') ? /data-testid[\^$*~|]?=["']([^"']+)["']/.exec(raw)?.[1] || '' : raw;
    return {
      tourId: state.tour.id,
      title: say(state.tour, 'title'),
      step: state.ended ? null : numberOf(state.index),
      total: totalOf(),
      target: safeId(target),
      stepTitle: main ? safeStepTitle(say(main, 'label'), target) : '',
      ended: state.ended,
    };
  }

  function restart() {
    const first = state.tour.steps[0];
    if (!state.tour.restartFresh && onRoute(first)) {
      Object.assign(state, { shown: false, pressed: false, first: 0, passed: 0 });
      show(0);
    }
    else win.location.assign(urlFor(state.tour, 1));
  }

  function next() {
    if (!state || state.ended) return;
    if (state.index + 1 >= state.tour.steps.length) showEnd();
    else show(state.index + 1);
  }

  /**
   * One step back (tours with `back: true`). A step whose result is on screen already (a tab that is open) would
   * move straight on again, so Back passes over it to the step before.
   */
  function back() {
    if (!state || state.ended || state.index <= state.passed) return;
    const summary = runOverview(state.tour.steps, state.index);
    if (summary !== null) {
      // The run summary is behind the stop the visitor opened. The tour does not press the demo's own Back for
      // them: it reopens the summary step from its link.
      win.location.assign(urlFor(state.tour, summary + 1));
      return;
    }
    let index = state.index - 1;
    while (index > state.passed && alreadyDone(state.tour.steps[index])) index -= 1;
    show(index, { stay: true });
  }

  // A note tool someone has open stays readable: its boxes are cut out of the dimming, the prompts stay on top.
  function clearToolBoxes() {
    const boxes = toolBoxes();
    const holes = state.toolHoles || (state.toolHoles = []);
    while (holes.length < boxes.length) {
      const hole = doc.createElementNS('http://www.w3.org/2000/svg', 'rect');
      hole.setAttribute('fill', '#000');
      hole.setAttribute('rx', '8');
      state.mask.appendChild(hole);
      holes.push(hole);
    }
    holes.forEach((hole, index) => {
      const box = boxes[index] || { left: 0, top: 0, width: 0, height: 0 };
      const next = { x: String(box.left), y: String(box.top), width: String(box.width), height: String(box.height) };
      // Writing the same place again would paint the whole window on every frame.
      for (const name of Object.keys(next)) if (hole.getAttribute(name) !== next[name]) hole.setAttribute(name, next[name]);
    });
  }

  function tick(now) {
    if (!state) return;
    state.frame = win.requestAnimationFrame(tick);
    const gone = Math.max(0, now - (state.lastTick ?? now));
    const passed = Math.min(FRAME_MS, gone);
    state.lastTick = now;
    if (!ready()) return;
    if (state.root.style.visibility) state.root.style.visibility = '';
    clearToolBoxes();
    keepPageLanguage(win, state.readIn || state.asked);
    // An optional, real assignment takes priority over the teaching overlay.
    // Return to this exact step after Cancel or the demo's own response.
    const editing = !!doc.querySelector('[data-testid="om-placement-bar"]');
    if (editing) {
      if (!state.root.hasAttribute('data-editing-assignment')) {
        // The native draft status is now the only instruction.
        syncSpeech(state.live, '');
        for (const item of state.prompts) setVisible(item, false);
        state.root.setAttribute('data-editing-assignment', '');
        state.visitorActed = true;
      }
      return;
    }
    state.root.removeAttribute('data-editing-assignment');
    const step = currentStep();
    if (!step) return;
    const view = viewport();

    // Below this width the pages are laid out differently and some of the controls are not there.
    if (state.tour.minWidth && view.width < state.tour.minWidth) {
      for (const item of state.prompts) setVisible(item, false);
      showNarrow();
      return;
    }
    if (dropCard('narrow')) setPhase('waiting');

    // A step that asks for something to be opened is over as soon as that thing is on screen,
    // whichever way it got there: the highlighted control, a menu that opens on hover, the keyboard.
    if (alreadyDone(step)) {
      // Done by the page itself while it was still arriving, not by the visitor: the next one is the first.
      if (state.index === state.passed && (!state.shown || (!state.pressed && state.index === state.first))) state.passed += 1;
      next();
      return;
    }

    const found = state.prompts.map((item) => onRoute(step) ? locate(item.selector, view) : null);

    const main = found[0];
    const inView = Boolean(main && main.rect);
    if (inView && state.phase === 'waiting') {
      const place = [main.rect.left, main.rect.top, main.rect.width, main.rect.height].map(Math.round).join();
      if (!state.still) state.still = { place, stood: 0, all: 0 };
      state.still.all += gone;
      state.still.stood = state.still.place === place ? state.still.stood + gone : 0;
      state.still.place = place;
      if (state.still.stood < (!state.shown && step.skipWhen ? FIRST_STILL_MS : STILL_MS) && state.still.all < STILL_AT_MOST_MS) return;
    }
    const mainShown = inView;
    if (main && !mainShown && !state.scrolled) {
      // Once per step; after that the user is free to scroll away.
      state.scrolled = true;
      main.element.scrollIntoView({ block: 'center', inline: 'nearest' });
    }

    // Include the painted border, not just the DOM bounds. Secondary
    // annotations may not obscure an earlier cue, its target, or Next.
    const padded = (box, pad) => ({left:box.left-pad, top:box.top-pad,
      width:box.width+2*pad, height:box.height+2*pad});
    const overlaps = (a,b) => a.left < b.left+b.width && b.left < a.left+a.width &&
      a.top < b.top+b.height && b.top < a.top+a.height;
    const placed = [];
    const occupied = [];
    state.prompts.forEach((item, position) => {
      const hit = found[position];
      if (!mainShown || !hit || !hit.rect) {
        setVisible(item, false);
        return;
      }
      const tipSize = {
        width: item.tip.offsetWidth,
        height: item.tip.offsetHeight,
      };
      // What the prompt must keep clear of: the other controls of this step and the prompts placed before it.
      let menu;
      const avoid = [
        ...(menu ? [padded(menu, 6)] : []),
        ...found
          .filter((other, index) => other && other.rect && index !== position)
          .map((other) => padded(other.rect, 8)),
        ...placed,
      ];
      // Everything the position depends on. It is worked out again only when one of these changes.
      const key = [hit.rect, tipSize, view, ...avoid]
        .map((box) =>
          [box.left || 0, box.top || 0, box.width, box.height]
            .map(Math.round)
            .join(',')
        )
        .join(';');
      if (key !== item.key) {
        item.key = key;
        const ring = {
          left: hit.rect.left - RING_PAD,
          top: hit.rect.top - RING_PAD,
          width: hit.rect.width + RING_PAD * 2,
          height: hit.rect.height + RING_PAD * 2,
        };
        Object.assign(item.ring.style, {
          left: `${ring.left}px`,
          top: `${ring.top}px`,
          width: `${ring.width}px`,
          height: `${ring.height}px`,
        });
        for (const [name, value] of Object.entries({
          x: ring.left,
          y: ring.top,
          width: ring.width,
          height: ring.height,
        }))
          item.hole.setAttribute(name, String(value));
        const spot = computePlacement({
          target: ring,
          tip: tipSize,
          viewport: view,
          prefer: item.prompt.side || 'bottom',
          gap: 16,
          margin: 12,
          avoid,
        });
        item.tip.style.left = `${spot.left}px`;
        item.tip.style.top = `${spot.top}px`;
        item.tip.setAttribute('data-side', spot.side);
        item.tip.style.setProperty(
          '--sgt-arrow-left',
          spot.arrow && spot.arrow.left !== undefined
            ? `${spot.arrow.left}px`
            : '50%'
        );
        item.tip.style.setProperty(
          '--sgt-arrow-top',
          spot.arrow && spot.arrow.top !== undefined
            ? `${spot.arrow.top}px`
            : '50%'
        );
        item.spot = {
          left: spot.left,
          top: spot.top,
          width: tipSize.width,
          height: tipSize.height,
        };
      }
      const frame = padded(hit.rect, RING_PAD + 3);
      if (position && (occupied.some(box => overlaps(box, frame) || overlaps(box, item.spot)) ||
          overlaps(frame, item.spot))) {
        item.hole.setAttribute('width', '0');
        item.hole.setAttribute('height', '0');
        item.key = '';
        setVisible(item, false);
        return;
      }
      occupied.push(padded(item.spot, 8), padded(frame, 3));
      placed.push(padded(item.spot, 8));
      setVisible(item, true);
    });

    if (mainShown) {
      state.missingFor = 0;
      if (dropCard('unavailable') || dropCard('lost')) state.focused = false;
      // A dialog of the app that closes just after the step began hands the focus back to
      // where it was opened from (the page, or another control now in that place): take it
      // back, for a short while only and never after the visitor has pressed or clicked.
      const active = doc.activeElement;
      if (
        state.focused &&
        !state.visitorActed &&
        Date.now() - state.focusedAt < REFOCUS_WITHIN_MS &&
        active !== state.focusTarget &&
        !(active && state.root.contains(active))
      )
        state.focused = false;
      setPhase('step', stepSpoken(step));
      focusStep(step, main.element);
      return;
    }

    // During transitions never read a previous instruction or an orphaned note.
    if (state.phase === 'step') setPhase('waiting');
    // The control of this step is not on screen (yet).
    state.missingFor += passed;
    const { missingFor } = state;
    if (missingFor > SAY_AFTER_MS && state.phase === 'waiting') opening(state.opened ? 'waiting' : 'opening');
    if (!main && canBypass(step)) {
      if (missingFor > REOPEN_AFTER_MS) {
        for (const item of state.prompts) setVisible(item, false);
        showUnavailable(step);
      }
      return;
    }
    if (dropCard('unavailable')) {
      state.focused = false;
      setPhase('waiting');
    }
    // The user closed what the step before had opened (a menu, a panel): ask for it again.
    const earlier = state.index > 0 ? state.tour.steps[state.index - 1] : null;
    if (
      !main &&
      earlier &&
      earlier.skipWhen &&
      missingFor > REOPEN_AFTER_MS &&
      onRoute(earlier) &&
      !alreadyDone(earlier) &&
      seen(toSelector(earlier.prompts[0].target))
    ) {
      show(state.index - 1);
      return;
    }
    if (missingFor > (onRoute(step) ? (state.opened ? MISSING_AFTER_MS : FIRST_MISSING_AFTER_MS) : WRONG_PAGE_AFTER_MS))
      showLost(step);
  }

  function onClick(event) {
    const choice = event.target.closest?.('[data-testid="pref-language"] [data-value]')?.dataset.value;
    if (state && speaksChinese(state.tour) && (choice === 'en' || choice === 'zh-TW')) {
      state.asked = null;
      state.readIn = choice;
      // Also handle choosing the existing profile value (no lang mutation).
      win.setTimeout(relocalise, 0);
    }
    const step = currentStep();
    if (!step || step.advanceOn !== 'click') return;
    const element = find(state.prompts[0].selector);
    if (!element || !element.contains(event.target)) return;
    // Let the app handle the click first; the next step then waits for whatever it opens.
    win.setTimeout(() => {
      if (state && currentStep() === step) next();
    }, 0);
  }

  /** A dialog of the app that is closing hands the focus back to the page: the step takes it again at once, not a frame later. */
  function onFocusTaken(event) {
    if (!state?.focused || state.visitorActed || state.phase !== 'step' || Date.now() - state.focusedAt > REFOCUS_WITHIN_MS) return;
    const wanted = state.focusTarget;
    if (!wanted?.isConnected || event.target === wanted || state.root.contains(event.target) || Date.now() - (state.tookBack || 0) < 50) return;
    state.tookBack = Date.now();
    wanted.focus({ preventScroll: true });
  }

  /** Any press or click of the visitor's own: the step stops taking the focus back. */
  function onVisitorInput() {
    if (state) state.visitorActed = state.pressed = true;
  }

  // Escape belongs to the demo: it closes one of the demo's layers (a tooltip, a menu, a card, a panel) and never
  // ends the tour. The tour is left with its own Leave tour button, or Close on the end page.
  function onKeydown() {
    onVisitorInput();
  }

  function stop() {
    if (!state) return;
    const finished = state;
    state = null;
    win.cancelAnimationFrame(finished.frame);
    if (finished.langWatch) finished.langWatch.disconnect();
    doc.removeEventListener('keydown', onKeydown, true);
    doc.removeEventListener('click', onClick, true);
    doc.removeEventListener('pointerdown', onVisitorInput, true);
    doc.removeEventListener('focusin', onFocusTaken, true);
    finished.unguard();
    finished.root.remove();
    freezeDemoClock(win, false);
    opening();
    win.dispatchEvent(
      new win.CustomEvent('senditgo-tour', {
        detail: { type: 'stop', tourId: finished.tour.id, step: null },
      })
    );
  }

  /**
   * Starts a tour. `step` is 1-based. When the step belongs to another page the browser is sent
   * there with the tour in the address, and the tour starts once that page has loaded.
   */
  function start(id, { step = 1 } = {}) {
    const tour = findTour(tours, id);
    if (!tour) return false;
    const stepNumber = Math.min(
      Math.max(1, Math.floor(Number(step)) || 1),
      tour.steps.length
    );
    if (!onRoute(tour.steps[stepNumber - 1])) {
      opening('opening');
      win.location.assign(urlFor(tour, stepNumber));
      return true;
    }
    stop();
    state = {
      tour,
      asked: speaksChinese(tour) ? askedLocale() : null,
      index: 0,
      ended: false,
      prompts: [],
      card: null,
      root: null,
      mask: null,
      live: null,
      frame: 0,
      missingFor: 0,
      still: null,
      opened: false,
      shown: false,
      pressed: false,
      first: stepNumber - 1,
      passed: stepNumber > 1 && tour.steps[0].way ? 1 : 0,
      scrolled: false,
      focused: false,
      phase: null,
    };
    freezeDemoClock(win, true);
    win.dispatchEvent(
      new win.CustomEvent('senditgo-tour', {
        detail: { type: 'start', tourId: tour.id, step: stepNumber },
      })
    );
    mount();
    if (!ready()) state.root.style.visibility = 'hidden';
    opening('opening');
    show(stepNumber - 1);
    return true;
  }

  return {
    start,
    stop,
    next,
    list: () =>
      tours.map((tour) => ({
        id: tour.id,
        title: tour.title,
        steps: tour.steps.length,
      })),
    linkFor: (id) => {
      const tour = findTour(tours, id);
      return tour ? urlFor(tour, 1) : null;
    },
    context,
    current: () =>
      state
        ? {
            tourId: state.tour.id,
            step: state.ended ? null : state.index + 1,
            ended: state.ended,
          }
        : null,
  };
}
