// The full text of a line that is cut: on hover, on keyboard focus and on a tap. One small box for the whole tool, always inside the window.
// `data-tip` marks a line that may be cut. When everything of it can be seen, nothing appears.
const GAP = 6;
const EDGE = 8;
export const isCut = node => node.scrollWidth > node.clientWidth + 1 || node.scrollHeight > node.clientHeight + 1;

export function createTip(root, win = window) {
  const doc = win.document;
  const box = doc.createElement('div');
  box.className = 'sgn-tip';
  box.hidden = true;
  box.setAttribute('aria-hidden', 'true'); // a reader for the blind already gets the whole line
  let at = null;
  let timer = 0;
  const lineOf = target => target?.closest?.('[data-tip]') ?? null;
  const hide = () => { win.clearTimeout(timer); at = null; box.hidden = true; };
  const later = () => { win.clearTimeout(timer); timer = win.setTimeout(hide, 180); }; // time to move onto the box
  function show(node) {
    win.clearTimeout(timer);
    if (!isCut(node)) return hide();
    if (node === at) return undefined;
    at = node;
    box.textContent = node.dataset.tip || node.textContent;
    box.hidden = false;
    box.scrollTop = 0;
    const line = node.getBoundingClientRect();
    const above = line.top - GAP - EDGE;
    const below = win.innerHeight - line.bottom - GAP - EDGE;
    box.style.maxHeight = '';
    const up = box.offsetHeight > below && above > below;
    box.style.maxHeight = `${Math.max(60, Math.min(up ? above : below, win.innerHeight * 0.5, 320))}px`;
    box.style.left = `${Math.max(EDGE, Math.min(line.left, win.innerWidth - box.offsetWidth - EDGE))}px`;
    box.style.top = `${Math.max(EDGE, up ? line.top - GAP - box.offsetHeight : line.bottom + GAP)}px`;
    return undefined;
  }
  root.addEventListener('pointerover', (event) => {
    if (event.pointerType === 'touch') return;
    const node = lineOf(event.target);
    if (node) show(node); else if (box.contains(event.target)) win.clearTimeout(timer); else if (at) later();
  });
  root.addEventListener('pointerout', (event) => { if (event.pointerType !== 'touch' && at && !root.contains(event.relatedTarget)) later(); });
  root.addEventListener('focusin', (event) => { const node = lineOf(event.target); if (node?.matches(':focus-visible')) show(node); else if (at && !box.contains(event.target)) hide(); });
  root.addEventListener('focusout', (event) => { if (event.target === at) later(); });
  root.addEventListener('click', (event) => { const node = lineOf(event.target); if (node) show(node); });
  doc.addEventListener('pointerdown', (event) => { if (at && !box.contains(event.target) && lineOf(event.target) !== at) hide(); }, true);
  root.addEventListener('scroll', (event) => { if (event.target !== box) hide(); }, true);
  root.addEventListener('keydown', (event) => {
    if (!at) return;
    const by = { ArrowDown: 40, ArrowUp: -40, PageDown: box.clientHeight * 0.9, PageUp: -box.clientHeight * 0.9 }[event.key];
    if (event.key === 'Escape') hide(); else if (by && box.scrollHeight > box.clientHeight + 1) box.scrollTop += by; else return;
    event.preventDefault();
    event.stopPropagation();
  }, true);
  /** After something was drawn: a cut line that is no button can be reached with the keyboard, and the box goes with its line. */
  function settle() {
    if (at && (!at.isConnected || !at.getClientRects().length)) hide();
    for (const node of root.querySelectorAll('[data-tip]:not(button)')) {
      const cut = isCut(node);
      if (cut !== node.hasAttribute('tabindex')) { if (cut) node.setAttribute('tabindex', '0'); else node.removeAttribute('tabindex'); }
    }
  }
  root.append(box);
  return { settle, hide };
}
