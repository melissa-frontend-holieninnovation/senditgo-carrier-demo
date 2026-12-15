// A spotlight explains a control; only a click step authorises it. These
// additional paths are the deliberately supported practice/recovery tasks.
const practice = {
  'on-road:2': '[data-testid="order-edit-delivery-fields"] input',
  'on-road:3': '[data-testid="os-edit-cancel"],[data-testid="os-edit-save"],[data-testid="order-edit-delivery-fields"] input',
  'on-road:6': '[data-testid="pending-check-S0170061"],[data-testid="pending-check-S0170062"],[data-testid="om-bar-assign"],[data-testid="pending-section-toggle"]',
  'dispatcher-day:7': '[data-testid^="pending-order-add-"]',
  'order-management:2': '[data-testid="pending-section-toggle"],[data-testid^="pending-order-add-"]',
  'order-management:9': '[data-testid="rail-left-open"], [data-testid="runsheet-section-toggle"], [data-testid="runsheet-filter"] [data-value="idle"], [data-testid^="runsheet-card-"][aria-label$=" free driver" i]',
  'order-status:10': '[data-testid="re-type"],[data-testid="re-qty"],[data-testid="re-comment"],[data-testid="re-form"] textarea,[data-testid="re-add"],[data-testid="re-photos"],.ant-select-dropdown',
  'roster:13': '[data-testid="roster-shifts-save"]',
  'route-planning:5': '[data-testid="rp-shift-name"] input',
  'insight:8': '[data-testid="insight-weekly-view"] button',
  'insight:9': '[data-testid="insight-exports"] button',
  'roster:5': '[data-testid="roster-panel-assign-shifts"]',
  'insight:6': '[data-testid="insight-driver-search"]',
};
const preference = '[data-testid="theme-toggle"],[data-testid="account-button"],[data-testid="account-profile"],[data-testid="pref-language"]';
const shift = '[data-testid="rp-rules-edit"],[data-testid="rp-rules-form"] label,[data-testid="rp-rules-form"] input[type="checkbox"],[data-testid="rp-shift-cancel"]';
function practiceSelector(id, number) {
  return id === 'route-planning' && [8,9].includes(number) ? shift : practice[id + ':' + number];
}
export function optionalControl(id, number, target) {
  const selector = practiceSelector(id, number);
  return target.closest?.(preference) || (selector && target.closest?.(selector));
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
        doc.querySelector('[data-testid="om-placement-bar"],[data-testid="om-assignment-blocked"]')) {
      if (event.type === 'keydown' && ['Escape','Tab'].includes(event.key)) return;
      if (el.closest('[data-testid="om-map-col"],[data-testid="om-placement-bar"],[data-testid="om-assignment-blocked"],.ant-select-dropdown,[data-testid="rail-right-open"]')) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      return;
    }
    const key = event.type === 'keydown';
    if (key && (event.metaKey || event.ctrlKey || event.altKey || event.key === 'Escape')) return;
    const main = !s.card && !s.ended && s.tour.steps[s.index]?.advanceOn === 'click' ? control() : null;
    const inside = s.root.contains(el);
    const optional = optionalControl(s.tour.id, s.index + 1, el);
    if (key && event.key === 'Tab') {
      // Keep the built-in keyboard pair for the stale-selection exercise.
      if (el.closest(preference) || s.root.querySelector('.sgt-practice') ||
          s.tour.steps[s.index]?.practice === 'stale-selection') return;
      const buttons = [...s.root.querySelectorAll('button:not(:disabled),a[href]')].filter(node =>
        node.getClientRects().length && win.getComputedStyle(node).visibility === 'visible');
      const real = main && (main.matches('button,input,a,[tabindex]') ? main : main.querySelector('button,input,a,[tabindex]'));
      if (real) buttons.unshift(real);
      // Include only this step's authorised practice controls. A checkbox can
      // be nested in the labelled target. Re-read enabled state after each edit.
      const selector = !s.card && !s.ended && practiceSelector(s.tour.id, s.index + 1);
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
    // The shift menu is a portal, not a child of the highlighted combobox.
    if (main && s.tour.id === 'express-dispatch' && s.tour.steps[s.index].waitForChoice) {
      const option = el.closest('.ant-select-dropdown .ant-select-item-option:not(.ant-select-item-option-disabled)');
      if (option && option.textContent.includes('NSW PM')) return;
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

