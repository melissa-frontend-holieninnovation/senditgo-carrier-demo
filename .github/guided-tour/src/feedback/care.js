// The calm line a person sees when a connection is lost: what happened, what is safe, what can be done. The same words and buttons on every site,
// in the colours each site gives. It reads no field and stores nothing.
export const CARE = {
  en: {
    region: 'Connection and reports',
    offline: "You're offline. Reports you send now are saved in this browser and go out when the connection is back.",
    offlineOnly: "You're offline, and this browser can't save reports. Copy your text before you close the page.",
    refused: "One report couldn't be accepted. Change the text and send it again.", change: 'Change it',
    saved: 'Your report is saved and will be sent when the connection is back.',
    savedMany: 'Your reports are saved and will be sent when the connection is back.',
    count: n => (n === 1 ? '1 report waiting' : `${n} reports waiting`),
    notKept: "This browser can't save your report. Copy the text before you close the page.",
    again: 'Send again', copy: 'Copy the text', copied: 'Copied.', select: 'Select the text and copy it.', sending: 'Sending…', still: 'Still no connection. Your report stays saved.',
    sent: n => (n === 1 ? 'Your report has been sent. Thank you.' : `Your ${n} reports have been sent. Thank you.`),
    failed: what => `${what} couldn't be loaded.`, part: 'A part of this page', retry: 'Try again', report: 'Report this',
    added: 'The page, time, browser and the part that failed are added automatically. No personal details.', prefill: what => `${what} couldn't be loaded.`, close: 'Close',
    write: 'Your report', hint: 'Please don\'t write names, phone numbers or other personal details.', send: 'Send', first: 'Write one sentence first.', notTaken: 'Not sent. Leave out email, phone number, passwords and links.',
  },
  'zh-TW': {
    region: '連線與回報狀態',
    offline: '目前沒有網路連線。現在送出的回報會先保存在這個瀏覽器，恢復連線後自動送出。',
    offlineOnly: '目前沒有網路連線，這個瀏覽器也無法保存回報。關閉頁面前請先複製內容。',
    refused: '有一則回報無法接受，請修改文字後再送出。', change: '修改內容',
    saved: '回報已保存，恢復連線後會自動送出。',
    savedMany: '回報都已保存，恢復連線後會自動送出。',
    count: n => `${n} 則回報待送出`,
    notKept: '這個瀏覽器無法保存回報，關閉頁面前請先複製內容。',
    again: '再送一次', copy: '複製內容', copied: '已複製。', select: '請選取文字並複製。', sending: '傳送中…', still: '仍沒有連線，回報會繼續保存。',
    sent: n => (n === 1 ? '回報已送出，謝謝。' : `${n} 則回報都已送出，謝謝。`),
    failed: what => `無法載入${what}。`, part: '頁面的部分內容', retry: '再試一次', report: '回報問題',
    added: '系統會自動附上頁面、時間、瀏覽器和載入失敗的項目，不含個人資料。', prefill: what => `無法載入${what}。`, close: '關閉',
    write: '回報內容', hint: '請勿填寫姓名、電話或其他個人資料。', send: '送出', first: '請先寫一句說明。', notTaken: '尚未送出。請移除電子郵件、電話、密碼和連結。',
  },
};
const STYLE = `.care{position:fixed;left:50%;bottom:max(16px,env(safe-area-inset-bottom));transform:translateX(-50%);z-index:2147483640;box-sizing:border-box;width:min(520px,calc(100vw - 24px));padding:14px 16px;border-radius:var(--care-radius,8px);border:1px solid var(--care-line);background:var(--care-paper);color:var(--care-ink);box-shadow:0 8px 28px rgba(8,20,50,.18);font:500 15px/1.45 var(--care-font,system-ui),"PingFang TC","Noto Sans TC","Microsoft JhengHei",sans-serif}
.care[hidden]{display:none}.care p{margin:0}.care .care-more{margin-top:4px;color:var(--care-quiet);font-size:13px;font-weight:400}
.care-row{display:flex;align-items:center;justify-content:flex-end;flex-wrap:wrap;gap:8px;margin-top:12px}.care-count{margin-inline-end:auto;color:var(--care-quiet);font-size:14px}
.care button{font:inherit;font-size:14px;font-weight:600;min-height:40px;padding:0 14px;border-radius:var(--care-round,6px);border:1px solid var(--care-line);background:transparent;color:var(--care-ink);cursor:pointer;width:auto;letter-spacing:normal;text-transform:none}
.care button.care-main{background:var(--care-main);border-color:var(--care-main);color:var(--care-on)}.care button:focus-visible{outline:2px solid var(--care-main);outline-offset:2px}
.care .care-x{position:absolute;top:6px;right:6px;border:0;min-height:32px;padding:0 10px;font-size:18px;line-height:1}.care .care-x+p{padding-inline-end:28px}
.care textarea{display:block;width:100%;box-sizing:border-box;margin-top:10px;min-height:72px;font:inherit;font-weight:400;color:inherit;background:transparent;border:1px solid var(--care-line);border-radius:6px;padding:8px}
@media (max-width:560px){.care-row{gap:8px}.care-count{flex-basis:100%}.care button{flex:1 1 auto;min-height:44px}.care .care-x{flex:none;min-height:36px}}`;

/**
 * `sender` is the one of send.js. `report(text)` opens the site's own form with these first words. `look` gives the colours.
 * Without `report` the line has a small form of its own, `write(text, fault)` sends it: for a page that never started.
 * `ownRetry()` is true when the page itself already offers to try again.
 * `nameOf(fault)` says in plain words what the failed part is, for example "The map"; without it the line speaks of a part of the page.
 */
export function createCare(win, { sender, language, look, report, write, nameOf = () => '', ownRetry = () => false, retry = () => win.location.reload(), host = win.document.body }) {
  const doc = win.document, box = doc.createElement('section'), style = doc.createElement('style');
  style.textContent = STYLE;
  box.className = 'care';
  box.hidden = true;
  box.setAttribute('role', 'status');
  let state = null; // {kind: offline | saved | notKept | failed | refused | sent | write, ...}
  let hint = '';
  let shut = '';
  let timer = 0;
  let broken = null; // a page that did not start: said again once nothing else is to be said
  let draft = ''; // words of the small form, when it was closed
  const W = () => CARE[language()] ?? CARE.en;
  const el = (tag, props = {}, ...children) => { const node = Object.assign(doc.createElement(tag), props); node.append(...children.filter(Boolean)); return node; };
  const press = (text, run, main) => el('button', { type: 'button', textContent: text, className: main ? 'care-main' : '', onclick: run });
  async function copy(text) {
    try { await win.navigator.clipboard.writeText(text); hint = W().copied; state = { ...state, text: '' }; } catch { hint = W().select; state = { ...state, text }; }
    draw();
  }
  async function again() {
    hint = W().sending;
    draw();
    const before = sender.waiting();
    await sender.flush(true);
    if (sender.waiting() && sender.waiting() === before && !sender.refused()) { hint = W().still; draw(); }
  }
  function draw() {
    const w = W(), n = sender.waiting();
    box.lang = language();
    box.setAttribute('aria-label', w.region);
    for (const [name, value] of Object.entries(look())) box.style.setProperty(`--care-${name}`, value);
    box.hidden = !state || shut === state.kind;
    if (box.hidden) return void box.replaceChildren();
    const x = el('button', { type: 'button', className: 'care-x', textContent: '×', onclick: () => {
      if (state.kind === 'write') { draft = state.words; state = null; return settle(); }
      if (state.kind === 'failed') broken = null;
      shut = state.kind;
      draw();
    } });
    x.setAttribute('aria-label', w.close);
    const line = text => el('p', { textContent: text }), more = text => text && el('p', { className: 'care-more', textContent: text });
    const row = (...children) => el('div', { className: 'care-row' }, ...children.filter(Boolean));
    const area = () => { if (!state.text) return null; const node = el('textarea', { readOnly: true, value: state.text }); node.setAttribute('aria-label', w.copy); return node; };
    const parts = {
      offline: () => [line(sender.keeps() ? w.offline : w.offlineOnly), row(press(w.report, () => go('', null)))],
      saved: () => [line(n > 1 ? w.savedMany : w.saved), more(hint), area(), row(el('span', { className: 'care-count', textContent: w.count(n) }), press(w.copy, () => copy(sender.texts().join('\n\n'))), press(w.again, again, true))],
      notKept: () => [line(w.notKept), more(hint), area(), row(press(w.copy, () => copy(state.words), true))],
      failed: () => { const what = nameOf(state.fault, language()) || w.part; return [line(w.failed(what)), more(w.added), row(press(w.report, () => { shut = 'failed'; broken = null; draw(); go(w.prefill(what), state.fault); }, ownRetry()), ownRetry() ? null : press(w.retry, retry, true))]; },
      sent: () => [line(w.sent(state.count))],
      refused: () => [line(w.refused), more(hint), area(), row(press(w.copy, () => copy(sender.refused()?.note ?? '')), press(w.change, () => { const item = sender.refused(); if (!item) return settle(); if (report) return report(item.note, null, item.id); ask(item.note, null, item.id); }, true))],
      write: () => {
        const field = el('textarea', { value: state.words, maxLength: 1900, readOnly: Boolean(state.busy), oninput: () => { state.words = field.value; } });
        const label = el('label', {}, w.write, field);
        return [label, more(hint || w.hint), row(Object.assign(press(w.send, deliver, true), { disabled: Boolean(state.busy) }))];
      },
    }[state.kind]();
    box.replaceChildren(...[x, ...parts].filter(Boolean));
  }
  /** The small form of its own. What is typed stays when the line is drawn again. */
  const ask = (words, fault, replaces = '') => { shut = ''; state = { kind: 'write', words: words || draft, fault, replaces }; draft = ''; hint = ''; draw(); box.querySelector('textarea')?.focus({ preventScroll: true }); };
  const go = (words, fault) => (report ? report(words, fault) : ask(words, fault));
  async function deliver() {
    const mine = state, words = state.words.trim(), { fault, replaces } = state;
    if (mine.busy) return;
    if (!words) { hint = W().first; return draw(); }
    mine.busy = true; // one press, one report, and the words stay as they were sent
    hint = W().sending;
    draw();
    const answer = await write(words, fault).catch(() => null);
    mine.busy = false;
    if (replaces && ['sent', 'saved'].includes(answer?.state)) sender.drop([replaces]);
    if (state !== mine) return settle();
    if (answer?.state === 'sent') return show({ kind: 'sent', count: 1 });
    if (answer?.state === 'saved') return show({ kind: 'saved' });
    if (answer?.state === 'refused') { hint = W().notTaken; return draw(); }
    show({ kind: 'notKept', words });
  }
  const show = (next) => {
    if (next?.kind !== state?.kind) { hint = ''; shut = ''; }
    state = next;
    win.clearTimeout(timer);
    if (next?.kind === 'sent') timer = win.setTimeout(() => { if (state === next) { state = null; settle(); } }, 8000);
    draw();
  };
  /** What matters most is shown: a report that is not kept, then one that waits, then the lost connection, then the part that failed. */
  function settle() {
    const n = sender.waiting();
    if (['notKept', 'sent', 'write'].includes(state?.kind)) return draw();
    if (sender.refused()) return show({ kind: 'refused' });
    if (state?.kind === 'failed') return draw();
    if (n) return show({ kind: 'saved' });
    if (win.navigator.onLine === false) return show({ kind: 'offline' });
    show(broken ? { kind: 'failed', fault: broken } : null);
  }
  win.addEventListener('online', () => { if (state?.kind === 'offline') show(null); });
  win.addEventListener('offline', settle);
  host.append(style, box);
  settle();
  return {
    settle, box,
    /** True only when the person really sees it. Words being written are never replaced; a page that did not start comes before a waiting report. */
    failed(fault) {
      const first = fault.what !== 'request';
      if (first) broken = fault;
      if (state && !(first && ['saved', 'offline', 'failed'].includes(state.kind))) return false;
      show({ kind: 'failed', fault });
      return !box.hidden;
    },
    notKept: words => show({ kind: 'notKept', words }),
    kept: () => { if (state?.kind === 'notKept') state = null; },
    sent: (count) => { if (!['write', 'notKept'].includes(state?.kind)) show({ kind: 'sent', count }); },
  };
}
