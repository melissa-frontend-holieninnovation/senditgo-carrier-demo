// A spotlight explains a control; only a click step authorises it. These
// additional paths are the deliberately supported practice/recovery tasks.
// A step may name extra controls the visitor can use while it is shown (`allow`: a CSS selector), for example the
// input of a field the step asks them to read, or the Profile language menu. Everything else outside the ringed
// control is held, so a stray click cannot change the demo's data mid-tour.
const preference = '[data-testid="theme-toggle"],[data-testid="account-button"],[data-testid="account-profile"],[data-testid="pref-language"]';
export function optionalControl(step, target) {
  return target.closest?.(preference) || inGuideNode(target) || (step?.allow && target.closest?.(step.allow));
}

// Guides and tours registers its own elements here (its button in the account card, its list, the welcome card) and
// takes them out when they go. Only those exact elements pass, never an element that merely carries the same marks.
const guideNodes = new Set();
export function registerGuideNode(node) {
  if (node) guideNodes.add(node);
  return () => guideNodes.delete(node);
}
export function inGuideNode(node) {
  if (!node || typeof node.nodeType !== 'number') return false;
  for (const owner of guideNodes) {
    if (!owner.isConnected) guideNodes.delete(owner);
    else if (owner.contains(node)) return true;
  }
  return false;
}

// The optional note tool registers its own root here while it is mounted (and null when it goes). Only that exact
// element is let through below, never any element that merely carries the same attribute. With no tool mounted
// nothing changes.
let toolRoot = null;
export function setToolRoot(node) {
  toolRoot = node || null;
}
export function inToolRoot(node) {
  return Boolean(toolRoot && toolRoot.isConnected && node && typeof node.nodeType === 'number' && toolRoot.contains(node));
}
/** True while the keyboard focus is inside the note tool: the tour then leaves the focus where it is. */
export function toolHasFocus(doc) {
  return inToolRoot(doc.activeElement);
}
/** The note tool's visible boxes that the tour's dimming leaves clear (none when no tool is mounted). */
export function toolBoxes() {
  if (!toolRoot || !toolRoot.isConnected) return [];
  return [...toolRoot.querySelectorAll('[data-undim]')]
    .map((node) => node.getBoundingClientRect())
    .filter((box) => box.width > 0 && box.height > 0);
}

/**
 * Splits a raw query string into the value of one parameter (keys compared decoded, so %69nk is ink) and the other
 * parts exactly as written. Shared by the loader in index.js and by the note tool's Turn off.
 */
export function splitParam(search, name) {
  let value = null;
  const kept = [];
  for (const part of String(search || '').replace(/^\?/, '').split('&')) {
    if (!part) continue;
    let key = part.split('=')[0];
    try {
      key = decodeURIComponent(key.replace(/\+/g, ' '));
    } catch {
      /* keep the raw key */
    }
    if (key === name) value = part.includes('=') ? part.slice(part.indexOf('=') + 1) : '';
    else kept.push(part);
  }
  return { value, query: kept.length ? `?${kept.join('&')}` : '' };
}

// Capture before native menus, links, assignment handlers and delegated
// events. Scroll, hover, browser shortcuts and programmatic UI recovery are
// not activation. Never copy a click to the suggested action.
export function installGuard(win, doc, getState, control, remind) {
  function guard(event) {
    // The feedback panel and the registered guide elements handle their own clicks and keys (Tab included).
    if (inToolRoot(event.target) || inGuideNode(event.target)) return;
    const s = getState();
    if (!s || !event.isTrusted || event.defaultPrevented) return;
    const el = event.target;
    if (!el || !el.closest) return;
    if (s.root.hasAttribute('data-editing-assignment') ||
        doc.querySelector('[data-testid="om-placement-bar"]')) {
      if (event.type === 'keydown' && ['Escape','Tab'].includes(event.key)) return;
      if (el.closest('[data-testid="om-map-col"],[data-testid="om-placement-bar"],.ant-select-dropdown,[data-testid="rail-right-open"]')) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      return;
    }
    const key = event.type === 'keydown';
    if (key && (event.metaKey || event.ctrlKey || event.altKey || event.key === 'Escape')) return;
    const main = !s.card && !s.ended && s.tour.steps[s.index]?.advanceOn === 'click' ? control() : null;
    const inside = s.root.contains(el);
    const step = s.tour.steps[s.index];
    const optional = !s.card && !s.ended && optionalControl(step, el);
    if (key && event.key === 'Tab') {
      // Keep the built-in keyboard pair for the stale-selection exercise.
      if (el.closest(preference) || s.root.querySelector('.sgt-practice') ||
          step?.practice === 'stale-selection') return;
      const buttons = [...s.root.querySelectorAll('button:not(:disabled),a[href]')].filter(node =>
        node.getClientRects().length && win.getComputedStyle(node).visibility === 'visible');
      const real = main && (main.matches('button,input,a,[tabindex]') ? main : main.querySelector('button,input,a,[tabindex]'));
      if (real) buttons.unshift(real);
      // Include only this step's authorised practice controls. A checkbox can
      // be nested in the labelled target. Re-read enabled state after each edit.
      const selector = !s.card && !s.ended && step?.allow;
      if (selector) {
        const scope = ':is(' + selector + ')';
        for (const node of doc.querySelectorAll(scope + ', ' + scope + ' :is(button,input,select,textarea,a[href],[tabindex])')) {
          if (node.tabIndex < 0 || node.closest(':disabled,[aria-disabled="true"],[inert],[hidden],[aria-hidden="true"]') ||
              !node.getClientRects().length || win.getComputedStyle(node).visibility !== 'visible' || buttons.includes(node)) continue;
          buttons.push(node);
        }
      }
      if (!buttons.length) return;
      const i = buttons.indexOf(doc.activeElement);
      event.preventDefault();
      const next = i < 0 ? (event.shiftKey ? buttons.length - 1 : 0)
        : (i + buttons.length + (event.shiftKey ? -1 : 1)) % buttons.length;
      buttons[next].focus({preventScroll:s.root.contains(buttons[next])});
      return;
    }
    if (inside || main?.contains(el) || optional) return;
    if (key && !['Enter',' ','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key)) return;
    if (key && event.key.startsWith('Arrow') && !el.closest('input,select,button,[role="radio"]')) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (event.type !== 'mousedown' && event.type !== 'touchstart') remind();
  }
  const events = ['pointerdown','mousedown','touchstart','click','auxclick','dblclick','keydown'];
  for (const name of events) win.addEventListener(name, guard, {capture:true, passive:false});
  return () => { for (const name of events) win.removeEventListener(name, guard, true); };
}
