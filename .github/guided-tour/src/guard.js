// A spotlight explains a control; only a click step authorises it. These
// additional paths are the deliberately supported practice/recovery tasks.
// A step may name extra controls the visitor can use while it is shown (`allow`: a CSS selector), for example the
// input of a field the step asks them to read, or the Profile language menu. Everything else outside the ringed
// control is held, so a stray click cannot change the demo's data mid-tour.
const preference = '[data-testid="theme-toggle"],[data-testid="account-button"],[data-testid="account-profile"],[data-testid="pref-language"]';
export function optionalControl(step, target) {
  return target.closest?.(preference) || (step?.allow && target.closest?.(step.allow));
}

// Capture before native menus, links, assignment handlers and delegated
// events. Scroll, hover, browser shortcuts and programmatic UI recovery are
// not activation. Never copy a click to the suggested action.
export function installGuard(win, doc, getState, control, remind) {
  function guard(event) {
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
