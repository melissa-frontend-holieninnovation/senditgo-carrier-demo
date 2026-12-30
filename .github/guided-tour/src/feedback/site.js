// What the Carrier demo is made of. The other files in this folder are the shared feedback tool and stay as they are;
// everything the demo needs differently is here.
//
// The tool stays out of a guided tour's way: its layers sit below the tour, the tour's guard lets events inside its
// own root through (guard.js), and it never starts, advances, restarts or ends a tour. A demo menu closes when anything
// outside it is clicked, so to mark an open menu use Whole screen, or start marking from the keyboard.
import { localeOf, safeId, safeStepTitle, stepsOf } from '../engine.js';
import { setToolRoot } from '../guard.js';
import { tours } from '../tours/index.js';

/** Which list the feedback goes to, and the receiver that files it there. The page policy allows this address only. */
export const SITE = 'carrier';
export const ENDPOINT = 'https://senditgo-review-feedback.review-feedback-receiver.workers.dev/feedback';
/** The site's base folder; this file is served from <base>tour/feedback/. */
export const BASE = new URL('../..', import.meta.url).pathname;
export const OPEN_AT_START = false;
/** The demo's screens each fill the window: nothing to tell apart by scrolling. */
export const SECTIONS = [];

const SCREENS = [
  [/^(?:index\.html)?$/, 'Home'],
  [/^run-management\/route-planning/, 'Route Planning'],
  [/^run-management\/order-management/, 'Order Management'],
  [/^run-management\/run-sheets\/./, 'Run Sheet details'],
  [/^run-management\/run-sheets/, 'Run Sheets'],
  [/^run-management\/order-status\/./, 'Order details'],
  [/^run-management\/order-status/, 'Order Status'],
  [/^roster\/driver-leave/, 'Driver Leave'],
  [/^roster/, 'Roster'],
  [/^insight/, 'Insight'],
  [/^action/, 'Action'],
  [/^notification/, 'Notifications'],
  [/^fleets\/[^/]+\/drivers\/./, 'Driver details'],
  [/^fleets\/[^/]+\/drivers/, 'Drivers'],
  [/^fleets\/[^/]+\/vehicles/, 'Vehicles'],
  [/^fleets\/[^/]+\/warehouses/, 'Warehouses'],
  [/^fleets/, 'Fleets'],
  [/^permissions/, 'Permissions'],
  [/^profile/, 'Profile'],
  [/^settings/, 'Settings'],
];
/** The screen's own name; never a part of the address, which can carry a record number. */
export const pageName = rest => SCREENS.find(([path]) => path.test(rest))?.[1] ?? 'Another screen';

/** Ready flows, a dispatcher's own tasks. The goal is shown; the expected screens appear only in the report. */
export const FLOWS = [
  { id: 'carrier-day', name: ['Plan and send a day', '規劃並派出一天的路線'], goal: ['Take today from open orders to drivers on the road.', '把今天的訂單從待處理帶到司機上路。'], steps: ['Home', 'Route Planning', 'Order Management', 'Run Sheets', 'Order Status'] },
  { id: 'carrier-replan', name: ['Move orders to another driver', '把訂單移給另一位司機'], goal: ['A driver cannot finish. Give the open orders to someone else.', '有司機送不完，把未完成的訂單交給別人。'], steps: ['Order Management', 'Run Sheets'] },
  { id: 'carrier-find', name: ['Answer a customer', '回覆客戶'], goal: ['Find one order and say where it is.', '找到一張訂單，說明目前的狀況。'], steps: ['Order Status', 'Order details'] },
  { id: 'carrier-leave', name: ['Cover a day off', '安排請假代班'], goal: ['A driver is off tomorrow. Record it and see who can work.', '有司機明天請假。登記請假並找出可以上班的人。'], steps: ['Roster', 'Driver Leave'] },
];

/** Every guide of the demo can be started again from the feedback panel. The list with the progress stays in the profile menu. */
export const GUIDES = tours.map((tour) => ({
  name: [tour.title, tour.titleZh ?? tour.title],
  goal: [`${stepsOf(tour)} steps`, `${stepsOf(tour)} 個步驟`],
  isNew: tour.isNew === true,
  start: () => globalThis.SenditGoTour?.start(tour.id, { step: 1 }),
}));

/** The demo's colour and typeface, for the shared look of the tool. */
export const LOOK = { main: '#033be9', on: '#fff', radius: '8px', title: "'Magistral','Saira','Inter Variable'", titleStyle: 'italic' };

/** The language the demo shows wins over an old link's. */
export const language = () => localeOf(document.documentElement.getAttribute('lang') || new URLSearchParams(location.search).get('lang'));

/** Never picked and never read: the guided tour's own layer. */
export const IGNORE = '.sgt-root';
/** A part is told by its safe control id only. No label, text or value of the page is read: a label can name a person. */
export const partId = node => safeId(node?.closest?.('[data-testid]')?.getAttribute('data-testid'));

// ---------------------------------------------------------------- the guided tour the feedback was given in

const TOUR_IDS = new Set(tours.flatMap(tour => [tour.id, ...(tour.aliases || [])]));
/** The running tour's context, from the tour runner on this page (never the page's text), or null outside a tour. */
export function tourContext(win = window) {
  try {
    const context = win.SenditGoTour?.context?.();
    return context && typeof context.tourId === 'string' && TOUR_IDS.has(context.tourId) ? context : null;
  } catch {
    return null;
  }
}
export function tourLines(c) {
  if (!c?.tourId) return [];
  const step = c.step ? `${c.step} of ${c.total}` : `end of the tour (${c.total} steps)`;
  const named = safeStepTitle(c.stepTitle, c.target);
  return [`Tour: ${c.tourId}${c.title ? ` · ${c.title}` : ''}`, `Step: ${step}${named ? ` · ${named}` : ''}`];
}
/** The step a feedback is about: the one it was begun in (kept by the tool), or else the one on the screen. */
export const where = () => tourContext();
export const lines = (kept = tourContext()) => tourLines(kept);
export const tourStep = (kept) => lines(kept).map(line => line.replace(/^\w+: /, '')).join(' · ');
export function about(c = tourContext()) {
  if (!c) return '';
  return language() === 'zh-TW' ? `關於：${c.title} · ${c.step ? `第 ${c.step}／${c.total} 步` : '導覽結尾'}` : `About: ${c.title} · ${c.step ? `step ${c.step} of ${c.total}` : 'end of the tour'}`;
}

/** For the subject "The user guide": the open step with its number, or the first window. */
export function guideNow() {
  if (document.querySelector('.sgs')) return { at: 'hello', id: 'hello', title: '', chapter: '', label: language() === 'zh-TW' ? '第一個視窗' : 'First window' };
  const c = tourContext();
  if (!c) return null;
  return { at: 'step', id: `${c.tourId}/${c.step || 'end'}`, chapter: c.title, step: c.step || undefined, of: c.step ? c.total : undefined, title: c.step ? safeStepTitle(c.stepTitle, c.target) : 'end of the tour', label: about(c).replace(/^[^:：]{1,12}[:：]\s*/, '') };
}

/** What the open panel must not cover: the tour's cards and rings, and parts of the demo that ask for it. */
export const obstacles = () => [...document.querySelectorAll('.sgt-root .sgt-ring[data-placed], .sgt-root .sgt-tip[data-placed], .sgt-root .sgt-card, [data-keep-clear]')]
  .map(node => node.getBoundingClientRect()).filter(box => box.width > 0 && box.height > 0);

/** Hands the tool's root to the tour's guard, and places the panel again before the tour's next step is painted. */
export function setup(root, place) {
  root.setAttribute('data-ink-root', '');
  setToolRoot(root);
  const steps = new MutationObserver(place);
  let watched = null;
  const watch = () => {
    const layer = document.querySelector('.sgt-root');
    if (layer !== watched) {
      steps.disconnect();
      watched = layer;
      if (layer) steps.observe(layer, { subtree: true, childList: true, attributes: true, attributeFilter: ['style', 'class', 'hidden', 'data-placed', 'data-state', 'data-step'] });
    }
    place();
  };
  new MutationObserver(watch).observe(document.body, { childList: true });
  watch();
}
