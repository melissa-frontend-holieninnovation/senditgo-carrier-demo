// "Opening the guide": said at once after a press, and on the page a guide link opens, until the guide itself stands there.
// A plain script of its own, before everything else, so that it also speaks while the rest of a slow page is loading.
(() => {
  const GIVE_UP = 20000;
  const words = {
    en: { opening: 'Opening the guide…', waiting: 'The guide is waiting for this page…', failed: 'The guide did not open.', again: 'Try again' },
    'zh-TW': { opening: '正在開啟導覽…', waiting: '導覽正在等待這個畫面…', failed: '導覽沒有開啟。', again: '再試一次' },
  };
  let box = null;
  let timer = 0;
  let later = 0;
  function show(kind = 'opening', locale = 'en') {
    const W = words[locale] || words.en;
    if (!box) {
      box = document.createElement('div');
      box.setAttribute('role', 'status');
      box.setAttribute('data-sgt-opening', '');
      box.setAttribute('translate', 'no');
      box.style.cssText = 'position:fixed;left:50%;top:72px;transform:translateX(-50%);z-index:2147483200;display:flex;align-items:center;gap:12px;max-width:calc(100vw - 32px);' +
        "box-sizing:border-box;padding:12px 18px;border-radius:10px;background:#003df2;color:#fff;box-shadow:0 8px 28px rgba(3,8,16,.45);font:600 15px/1.4 'Inter Variable',Inter,system-ui,-apple-system,'Segoe UI',sans-serif";
    }
    if (box.dataset.kind !== kind || box.lang !== locale) {
      box.dataset.kind = kind;
      box.lang = locale;
      box.textContent = W[kind];
      if (kind === 'failed') {
        const again = document.createElement('button');
        again.type = 'button';
        again.textContent = W.again;
        again.style.cssText = 'font:inherit;min-height:36px;padding:0 12px;border:1px solid #fff;border-radius:8px;background:transparent;color:inherit;cursor:pointer';
        again.addEventListener('click', () => window.location.reload());
        box.append(again);
      }
    }
    if (!box.isConnected) (document.body || document.documentElement).append(box);
    clearTimeout(later);
    clearTimeout(timer);
    // The page never came: say so, with a way on.
    if (kind === 'opening') timer = setTimeout(() => show('failed', locale), GIVE_UP);
  }
  /** Only when the guide does not stand there in a moment, so that nothing flashes. */
  function soon(kind, locale) {
    clearTimeout(later);
    if (!box?.isConnected) later = setTimeout(() => show(kind, locale), 300);
  }
  function hide() {
    clearTimeout(later);
    clearTimeout(timer);
    box?.remove();
  }
  window.__sgtOpening = { show, soon, hide, showing: () => Boolean(box?.isConnected) };
  try {
    if (new URLSearchParams(window.location.search).get('tour')) show();
  } catch {
    /* the guide speaks for itself later */
  }
})();
