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

// Feedback inside a tour: the step card's Feedback button opens the same panel as the edge tab, docked beside the card.
const openFeedback = ({ anchor } = {}) => import('./ink.js').then((tool) => tool.openFeedback(window, { anchor }));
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
      showGuides(window, { start: startTour, returnFocus: document.querySelector('[data-testid="account-button"]') || button }), openFeedback);
    // The welcome shows only on Home and never with tour= in the address (even empty or unknown), and follows the
    // demo's own route changes: on a working page a card in the corner could sit on the page's own action.
    const isHome = () => window.location.pathname === basePath || window.location.pathname === `${basePath}index.html`;
    watchWelcome(window, { isHome, start: startTour });
  } catch {
    /* the guides are optional; the demo and the tours work without them */
  }
});

// Discard the legacy switch without propagating it to shared links or changing router state.
try {
  const split = splitParam(window.location.search, 'ink');
  if (split.value !== null)
    window.history.replaceState(window.history.state, '', `${window.location.pathname}${split.query}${window.location.hash}`);
} catch {
  /* Feedback also works where history changes are blocked. */
}
import('./ink.js').then((tool) => tool.mount(window)).catch(() => {});
