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
import { tours } from './tours/index.js';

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

const runner = createTourRunner({ tours, win: window, basePath });
window.SenditGoTour = runner;

const params = new URLSearchParams(window.location.search);
const requested = params.get('tour');
if (requested) {
  const begin = () =>
    runner.start(requested, { step: params.get('step') || 1 });
  if (document.readyState === 'loading')
    document.addEventListener('DOMContentLoaded', begin, { once: true });
  else begin();
}
