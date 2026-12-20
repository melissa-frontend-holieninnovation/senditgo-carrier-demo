// Entry point of the guided tour. Loaded by one <script type="module"> tag on
// every page of the demo that runs the app (see tools/inject.mjs).
//
// Start a tour with a link:   <site>/?tour=<tour id>          (opens on step 1)
//                             <site>/?tour=<tour id>&step=3   (opens on step 3)
// or from the console:        SenditGoTour.start('<tour id>')
//
// The overlay reads nothing out of the demo's bundle: no file name, checksum or
// minified export of a particular build. The page language travels in the demo's
// own `lang` link parameter, and the theme is whatever the visitor chose.

import { createTourRunner } from './engine.js';
import { showGuides, watchAccountCard, watchTourStarts, watchWelcome } from './guides.js';
import { recordProgress } from './progress.js';
import { tours } from './tours/index.js';
import { splitParam } from './guard.js';

const here = new URL(import.meta.url);
// This file is served from <base>tour/index.js, so the site base is one folder up.
const basePath = here.pathname.replace(/[^/]*\/[^/]*$/, '');

if (!document.querySelector('link[data-senditgo-tour]')) {
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = new URL('./tour.css', here).href;
  link.setAttribute('data-senditgo-tour', '');
  document.head.appendChild(link);
}

// Feedback inside a tour: the step card's Feedback button opens the same panel as the optional tool below, docked
// beside the card. The panel's code loads only when it is asked for.
const openFeedback = ({ anchor }) => import('./ink.js').then((tool) => tool.openFeedback(window, { anchor }));
// Progress is kept in this browser only: done, the step and the time per tour (progress.js).
const onProgress = ({ tourId, step, finished }) => recordProgress(window, tourId, { step, finished });
const runner = createTourRunner({ tours, win: window, basePath, onFeedback: openFeedback, onProgress });
window.SenditGoTour = runner;
// A tour that really starts answers the first-visit welcome, whichever page it starts on (before any tour starts).
try {
  watchTourStarts(window);
} catch {
  /* optional */
}

const params = new URLSearchParams(window.location.search);
const requested = params.get('tour');
const whenReady = (fn) => {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn, { once: true });
  else fn();
};
if (requested) whenReady(() => runner.start(requested, { step: params.get('step') || 1 }));

// Guides and tours in the account card, and the first-visit welcome (never when the address starts a tour).
const startTour = (id, step) => runner.start(id, { step });
whenReady(() => {
  try {
    watchAccountCard(window, (button) =>
      showGuides(window, { start: startTour, returnFocus: document.querySelector('[data-testid="account-button"]') || button }));
    // The welcome shows only on Home and never with tour= in the address (even empty or unknown), and follows the
    // demo's own route changes: on a working page a card in the corner could sit on the page's own action.
    const isHome = () => window.location.pathname === basePath || window.location.pathname === `${basePath}index.html`;
    watchWelcome(window, { isHome, start: startTour });
  } catch {
    /* the guides are optional; the demo and the tours work without them */
  }
});

// An optional, copy-only note tool for one browser tab. It is off unless the address asks for it: then nothing
// is loaded, nothing is added to the page and no listener is installed. The on/off choice is remembered for this
// tab only, and the switch is taken out of the address so a reload or a shared link does not carry it.
const NOTE_SWITCH = 'ink';
const NOTE_KEY = 'sg-ink';

/** Reads and consumes the switch; returns true when the tool should run in this tab. */
export function noteToolOn(win) {
  let split;
  try {
    split = splitParam(win.location.search, NOTE_SWITCH);
  } catch {
    return false;
  }
  const asked = split.value;
  let on = false;
  try {
    const store = win.sessionStorage;
    const reload = win.performance?.getEntriesByType?.('navigation')?.[0]?.type === 'reload';
    // A reload after Turn off keeps it off even if an old address still carries the switch.
    if (asked === 'true' && !(reload && store.getItem(NOTE_KEY) === 'off')) store.setItem(NOTE_KEY, 'on');
    else if (asked === 'false') store.removeItem(NOTE_KEY);
    on = store.getItem(NOTE_KEY) === 'on';
  } catch {
    on = false;
  }
  if (asked !== null) {
    try {
      win.history.replaceState(win.history.state, '', `${win.location.pathname}${split.query}${win.location.hash}`);
    } catch {
      /* the address keeps the switch; the tab flag still decides */
    }
  }
  return on;
}

if (noteToolOn(window))
  import('./ink.js').then((tool) => tool.mount(window)).catch(() => {});
