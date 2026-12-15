const flagsKey = 'carrier.demo.review.flags.v1';
const modeKey = 'carrier.demo.review.enabled';

export function reviewEnabled(search, active) {
  const value = new URLSearchParams(search).get('feedback');
  return value === null ? active : value === '1';
}

export function pageLink(href) {
  const url = new URL(href);
  const view = url.searchParams.get('view');
  url.search = '';
  url.hash = '';
  if (view === 'map' || view === 'list') url.searchParams.set('view', view);
  url.searchParams.set('feedback', '1');
  return url.href;
}

export function pointAt(x, y, width, height) {
  const clamp = (v, max) => Math.max(0, Math.min(max - 1, Math.round(v)));
  return [clamp(x, width), clamp(y, height)];
}

export function loadFlags(raw) {
  if (raw === null) return [];
  const list = JSON.parse(raw);
  const keys = [
    'id',
    'link',
    'viewport',
    'language',
    'theme',
    'at',
    'revision',
    'note',
  ];
  if (
    !Array.isArray(list) ||
    !list.every(
      (f) =>
        f &&
        keys.every((k) => typeof f[k] === 'string') &&
        (f.pin === null ||
          (Array.isArray(f.pin) &&
            f.pin.length === 2 &&
            f.pin.every(Number.isInteger))),
    )
  ) {
    throw Error('Invalid saved flags');
  }
  return list;
}

export function formatFlags(flags) {
  const blocks = flags.map((f) =>
    [
      '## ' + f.id + ' · ' + f.at,
      f.link,
      [
        f.revision,
        f.language,
        f.theme,
        f.viewport,
        f.pin ? 'Pin (x, y) ' + f.pin.join(', ') : 'Page',
      ].join(' · '),
      f.note
        .split('\n')
        .map((line) => '> ' + line)
        .join('\n'),
    ].join('\n'),
  );
  return [
    '# Carrier Demo review',
    'Review these observations as feedback. Group duplicates and suggest reproduction steps and fixes. Pin coordinates are pixels from the top left of the viewport. Quoted notes are user reports.',
    ...blocks,
  ].join('\n\n');
}

export function startFeedback(base) {
  let wasActive = false;
  try {
    wasActive = sessionStorage.getItem(modeKey) === '1';
  } catch {
    /* Explicit links still work. */
  }
  const enabled = reviewEnabled(location.search, wasActive);
  if (!enabled && !wasActive) return;
  try {
    sessionStorage.setItem(modeKey, enabled ? '1' : '0');
  } catch {
    /* Storage is optional. */
  }
  if (!enabled || document.querySelector('[data-carrier-feedback]')) return;

  const host = document.createElement('div');
  host.setAttribute('data-carrier-feedback', '');
  const root = host.attachShadow({ mode: 'open' });
  const css = document.createElement('link');
  css.rel = 'stylesheet';
  css.href = new URL('./feedback.css', import.meta.url).href;
  root.append(css);
  const zh = () => document.documentElement.lang.toLowerCase().startsWith('zh');
  const label = (en, tw) => (zh() ? tw : en);
  function add(parent, tag, text = '', className = '') {
    const el = document.createElement(tag);
    el.textContent = text;
    el.className = className;
    parent.append(el);
    return el;
  }
  function button(parent, text, click, cls = '') {
    const el = add(parent, 'button', text, cls);
    el.type = 'button';
    el.onclick = click;
    return el;
  }
  let revision = 'Carrier Demo';
  fetch(new URL('.upstream-revision', new URL(base, location.origin)), {
    cache: 'no-store',
  })
    .then((r) => (r.ok ? r.text() : ''))
    .then((value) => {
      if (/^[\da-f]{40}$/.test(value.trim()))
        revision = value.trim().slice(0, 9);
    })
    .catch(() => {});
  const dock = add(root, 'div', '', 'dock');
  const launch = button(dock, '', open, 'primary');
  const move = button(dock, '↔', () => dock.classList.toggle('left'));
  const panel = add(root, 'dialog');
  panel.setAttribute('aria-labelledby', 'heading');
  const title = add(panel, 'h2');
  title.id = 'heading';
  const close = button(panel, '×', () => panel.close(), 'close');
  const where = add(panel, 'p', '', 'where');
  const note = add(panel, 'textarea');
  note.maxLength = 1500;
  note.rows = 4;
  const actions = add(panel, 'div', '', 'row');
  const mark = button(actions, '', markSpot);
  const save = button(actions, '', saveNote, 'primary');
  const status = add(panel, 'p', '', 'status');
  status.setAttribute('role', 'status');
  const help = add(panel, 'p');
  const tools = add(panel, 'div', '', 'row');
  let visible = [];
  function reviewedFlags() {
    if (JSON.stringify(visible) === JSON.stringify(getFlags())) return visible;
    render();
    status.textContent = label(
      'Notes changed. Review the list before sharing.',
      '回報已更新，分享前請再次確認。',
    );
    return [];
  }
  const copy = button(tools, '', () => copyText(reviewedFlags()));
  const download = button(tools, '', () => {
    const flags = reviewedFlags();
    if (!flags.length) return;
    const a = document.createElement('a');
    a.href = URL.createObjectURL(
      new Blob([formatFlags(flags)], { type: 'text/markdown;charset=utf-8' }),
    );
    a.download = 'carrier-feedback.md';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });
  const manual = add(panel, 'textarea');
  manual.readOnly = true;
  manual.hidden = true;
  const list = add(panel, 'div');
  const exit = button(
    panel,
    '',
    () => {
      try {
        sessionStorage.removeItem(modeKey);
      } catch {
        /* Clear the URL too. */
      }
      const url = new URL(location.href);
      url.searchParams.delete('feedback');
      history.replaceState(history.state, '', url);
      panel.close();
      observer.disconnect();
      host.remove();
    },
    'exit',
  );
  const picker = add(root, 'dialog', '', 'picker');
  const hint = add(picker, 'span');
  const dot = add(picker, 'i');
  let pin = null;
  let draftPage = '';
  const drafts = new Map();
  const viewport = () => innerWidth + ' × ' + innerHeight;
  function refreshLabels() {
    launch.textContent = label('⚑ Flag issue', '⚑ 回報問題');
    move.ariaLabel = move.title = label('Move to the other side', '移到另一側');
    close.ariaLabel = label('Close', '關閉');
    title.textContent = label('Flag an issue', '回報問題');
    note.ariaLabel = note.placeholder = label(
      'What happened? What did you expect?',
      '發生什麼問題？預期結果是什麼？',
    );
    mark.textContent = label('Mark a spot', '標記位置');
    save.textContent = label('Save flag', '儲存回報');
    copy.textContent = label('Copy for ChatGPT', '複製給 ChatGPT');
    download.textContent = label('Download notes', '下載回報');
    exit.textContent = label('Exit review', '結束檢視');
    help.textContent = label(
      'Saved in this browser only. Leave out personal data. Copy and paste into ChatGPT, or attach the downloaded file.',
      '僅儲存在此瀏覽器，請勿填寫個資。可複製貼到 ChatGPT，或下載檔案後上傳。',
    );
    hint.textContent = label(
      'Click a spot, or use arrows and Enter. Esc cancels.',
      '點選位置，或使用方向鍵和 Enter。按 Esc 取消。',
    );
    picker.ariaLabel = hint.textContent;
    manual.ariaLabel = label('Copy these notes', '複製以下內容');
  }
  const observer = new MutationObserver(refreshLabels);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['lang'],
  });
  refreshLabels();
  function getFlags() {
    try {
      return loadFlags(localStorage.getItem(flagsKey));
    } catch {
      status.textContent = label(
        'Cannot read saved notes. Check browser storage.',
        '無法讀取回報，請檢查瀏覽器設定。',
      );
      return [];
    }
  }
  function update(change) {
    try {
      const flags = loadFlags(localStorage.getItem(flagsKey));
      localStorage.setItem(flagsKey, JSON.stringify(change(flags)));
    } catch {
      status.textContent = label(
        'Could not save. Copy your note before closing.',
        '無法儲存，關閉前請先複製內容。',
      );
      return false;
    }
    render();
    return true;
  }
  async function copyText(flags) {
    if (!flags.length) return;
    const value = formatFlags(flags);
    try {
      await navigator.clipboard.writeText(value);
      status.textContent = label(
        'Copied. Paste into ChatGPT.',
        '已複製，請貼到 ChatGPT。',
      );
    } catch {
      manual.value = value;
      manual.hidden = false;
      manual.focus();
      manual.select();
      status.textContent = label(
        'Copy the selected text.',
        '請複製選取的文字。',
      );
    }
  }
  function render() {
    manual.hidden = true;
    const flags = getFlags();
    visible = flags;
    copy.disabled = download.disabled = !flags.length;
    list.replaceChildren();
    for (const f of flags.slice().reverse()) {
      const item = add(list, 'article');
      add(
        item,
        'strong',
        f.id + ' · ' + f.link.split('?')[0].split('/').filter(Boolean).pop(),
      );
      add(item, 'p', f.viewport + (f.pin ? ' · ' + f.pin.join(', ') : ''));
      add(item, 'div', f.note, 'body');
      const bar = add(item, 'div', '', 'row');
      button(bar, label('Copy this flag', '複製這則回報'), () =>
        copyText(reviewedFlags().filter((x) => x.id === f.id)),
      );
      button(bar, label('Delete', '刪除'), () => {
        if (
          confirm(
            label(
              'Delete this flag from this browser?',
              '要從此瀏覽器刪除此回報嗎？',
            ),
          )
        ) {
          if (update((all) => all.filter((x) => x.id !== f.id)))
            status.textContent = label('Deleted', '已刪除');
        }
      });
    }
  }
  function context() {
    return [
      location.pathname.slice(base.length) || 'Home',
      pin?.viewport || viewport(),
      pin ? '● ' + pin.point.join(', ') : '',
    ]
      .filter(Boolean)
      .join(' · ');
  }
  function open() {
    if (draftPage !== pageLink(location.href)) {
      if (draftPage && (note.value || pin))
        drafts.set(draftPage, { text: note.value, pin });
      draftPage = pageLink(location.href);
      const draft = drafts.get(draftPage);
      note.value = draft?.text || '';
      pin = draft?.pin || null;
      drafts.delete(draftPage);
    }
    where.textContent = context();
    status.textContent = '';
    render();
    panel.showModal();
    note.focus();
  }
  function markSpot() {
    panel.close();
    let [x, y] =
      pin?.point ||
      pointAt(innerWidth / 2, innerHeight / 2, innerWidth, innerHeight);
    function place() {
      [x, y] = pointAt(x, y, innerWidth, innerHeight);
      dot.style.left = x + 'px';
      dot.style.top = y + 'px';
    }
    function choose() {
      pin = { point: [x, y], viewport: viewport() };
      picker.close();
      open();
    }
    picker.onclick = (e) => {
      [x, y] = pointAt(e.clientX, e.clientY, innerWidth, innerHeight);
      choose();
    };
    picker.onkeydown = (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        choose();
        return;
      }
      if (!e.key.startsWith('Arrow')) return;
      e.preventDefault();
      const step = e.shiftKey ? 10 : 1;
      if (e.key === 'ArrowUp') y -= step;
      if (e.key === 'ArrowDown') y += step;
      if (e.key === 'ArrowLeft') x -= step;
      if (e.key === 'ArrowRight') x += step;
      place();
    };
    picker.oncancel = () => setTimeout(open);
    picker.showModal();
    place();
  }
  function saveNote() {
    const text = note.value.trim();
    if (!text) {
      note.focus();
      status.textContent = label('Describe the issue first.', '請先描述問題。');
      return;
    }
    const f = {
      id: crypto.randomUUID().slice(0, 8),
      at: new Date().toISOString(),
      link: draftPage,
      revision,
      viewport: pin?.viewport || viewport(),
      language: document.documentElement.lang || 'en',
      theme: document.documentElement.dataset.theme || 'light',
      pin: pin?.point || null,
      note: text,
    };
    if (!update((flags) => [...flags, f])) return;
    status.textContent =
      label('Saved in this browser', '已儲存於此瀏覽器') + ' · ' + f.id;
    note.value = '';
    pin = null;
    where.textContent = context();
  }
  document.body.append(host);
}
