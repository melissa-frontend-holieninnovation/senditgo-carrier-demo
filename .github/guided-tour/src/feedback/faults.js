// Faults a page finds by itself: a part or a picture that did not load, a request that failed twice, an error, a page that stayed empty.
// Nobody writes anything and nothing is stored in the browser. What leaves it: which kind, which file of the build or page address of ours, the
// status, and the browser facts of facts.js. Never the words of an error, an address with values, or anything a person typed.
// It only listens. Requests are read from the browser's own list of what was loaded, so the page's own requests are never touched. Safari does not keep that list: there a page tells how its requests ended with `answered`.
import { readFacts, safeAddress } from './facts.js';

export const KINDS = ['empty', 'script', 'request', 'error', 'picture'];
/** Folders that hold only files we made ourselves. A file from anywhere else could carry a person's or an order's name. */
const FOLDERS = new Set('assets static images pictures videos broll og icons fonts sam-loops walkthrough-v6 toolkit tracking pod-review feedback tour brand tms-official-web-preview front-page senditgo-carrier-demo mock-images'.split(' '));
const FILE = /^[\w-]{1,60}(?:\.[\w-]{1,20}){0,2}\.(?:js|mjs|css|json|png|jpe?g|webp|avif|svg|gif|mp4|webm|woff2?)$/;
const ERRORS = ['Error', 'TypeError', 'ReferenceError', 'RangeError', 'SyntaxError', 'EvalError', 'URIError', 'SecurityError', 'QuotaExceededError', 'InvalidStateError', 'NotFoundError', 'ChunkLoadError'];
/** Of an address only our own page words stay, and the name of a file when it lies in a folder of the build. */
export function placeOf(address, base = 'https://page.invalid/') {
  let url;
  try { url = new URL(address, base); } catch { return ''; }
  const pieces = url.pathname.split('/').filter(Boolean), file = pieces.at(-1) ?? '';
  // A file at the top is one of ours only when it is a script or a style, such as /mockServiceWorker.js.
  const ours = pieces.length === 1 ? /\.(?:js|css)$/.test(file) : pieces.slice(0, -1).every(piece => FOLDERS.has(piece));
  return ours && FILE.test(file) && !/\d{6,}/.test(file) ? file : safeAddress(url.pathname);
}
/** The same check in the page and in the receiver: anything else is gone. A name that was checked once stays as it is. */
export function cleanFault(raw) {
  if (!raw || typeof raw !== 'object' || !KINDS.includes(raw.what)) return null;
  const status = Number.isInteger(raw.status) && raw.status >= 0 && raw.status < 600 ? raw.status : null;
  const where = typeof raw.where === 'string' ? raw.where.slice(0, 300) : '';
  return {
    what: raw.what, status, where: raw.what === 'empty' ? '' : FILE.test(where) && !/\d{6,}/.test(where) ? where : placeOf(where),
    name: ERRORS.includes(raw.name) ? raw.name : '', line: /^\d{1,6}(?::\d{1,7})?$/.test(String(raw.line ?? '')) ? String(raw.line) : '',
  };
}
/** In plain words, for the list. */
export function wordsOf(f) {
  const status = f.status ? `status ${f.status}` : 'no answer';
  return {
    empty: 'The page stayed empty', script: `A part of the page did not load: ${f.where}`, picture: `A picture or film did not load: ${f.where}`,
    request: `A request failed twice: ${f.where} (${status})`, error: `The page reported an error: ${f.name || 'Error'}${f.where ? ` in ${f.where}` : ''}${f.line ? `, line ${f.line}` : ''}`,
  }[f.what];
}

const MOST = 5; // different faults for one visit of a page
/**
 * Watches one page. `send(fault, facts, id)` takes one fault with the facts, `told` learns about every fault at once, for the line that a person sees.
 * `about` gives part, version, language, theme and path, as for a report.
 */
export function watchFaults(win, { send, about, newId, told = () => {}, root = '#root', waitEmpty = 12_000 }) {
  const doc = win.document, known = new Set(), failed = new Map(), waiting = [], own = win.location.origin;
  const ours = (address) => { try { return new URL(address, win.location.href).origin === own; } catch { return false; } };
  /** Always the same number for the same event, so that a lost answer is not counted as a second person. */
  async function deliver(item) {
    for (const wait of [0, 60_000, 300_000]) {
      if (wait) await new Promise(done => win.setTimeout(done, wait));
      if (await send(item.fault, item.facts, item.id).catch(() => false)) return;
    }
    waiting.push(item); // once more when the connection comes back, while this page is open
  }
  win.addEventListener('online', () => { for (const item of waiting.splice(0)) void send(item.fault, item.facts, item.id).catch(() => {}); });
  /** The version of the page can come a moment later than its first fault. */
  async function facts() {
    for (let i = 0; i < 10 && !about().version; i++) await new Promise(done => win.setTimeout(done, 300));
    return readFacts(win, about()).catch(() => null);
  }
  async function found(raw) {
    // The name is checked here, where the whole address is known. Without a connection everything fails: that is not the page's fault.
    const fault = cleanFault({ ...raw, where: raw.where ? placeOf(raw.where, win.location.href) : '' });
    if (!fault || win.navigator.onLine === false) return false;
    const key = JSON.stringify([fault.what, fault.where, fault.status, fault.line]);
    if (known.has(key)) return false;
    known.add(key);
    const shown = told(fault);
    if (known.size <= MOST) void facts().then(all => deliver({ id: newId(), fault, facts: all }));
    return shown;
  }
  win.addEventListener('error', (event) => {
    const node = event.target;
    if (node && node !== win && node.tagName) {
      const address = node.src || node.href || node.currentSrc || '';
      if (typeof address !== 'string' || !address || !ours(address)) return;
      if (/^(?:SCRIPT|LINK)$/.test(node.tagName)) void found({ what: 'script', where: address });
      else if (/^(?:IMG|VIDEO|SOURCE|AUDIO)$/.test(node.tagName)) void found({ what: 'picture', where: address });
    // A notice of the browser itself, such as one about a size that was measured twice, has no error and no line: nothing of ours is broken.
    } else if (event.error && event.lineno > 0 && event.filename && ours(event.filename)) void found({ what: 'error', name: event.error?.name, where: event.filename, line: `${event.lineno}:${event.colno}` });
  }, true);
  win.addEventListener('unhandledrejection', ({ reason }) => {
    const text = String(reason?.message ?? ''), part = /dynamically imported module:? (\S+)/i.exec(text);
    if (part) { if (ours(part[1])) void found({ what: 'script', where: part[1] }); return; }
    const at = /(https?:\/\/\S+?):(\d+):(\d+)/.exec(String(reason?.stack ?? ''));
    if (at && ours(at[1]) && ERRORS.includes(reason?.name) && !/fetch|load failed|network/i.test(text)) void found({ what: 'error', name: reason.name, where: at[1], line: `${at[2]}:${at[3]}` });
  });

  /**
   * The second failure in a row counts: one can be a tunnel or a tap at the wrong moment. The whole address stays here.
   * No answer can also mean that the page itself gave up a request, so the same page address is asked once more, without values or a referrer. Only no answer
   * again counts, only a clear answer clears it, and an address that could name a person is never asked again.
   */
  let asked = 0;
  async function count(address, status) {
    const path = new URL(address, win.location.href).pathname;
    if (status === 404) return; // neither a failure of the server nor a success
    if (status > 0 && status < 500) return void failed.delete(path);
    const times = (failed.get(path) ?? 0) + 1;
    failed.set(path, times);
    if (times < 2) return;
    if (status === 0) {
      if (Date.now() - asked < 60_000) return void failed.set(path, 1);
      asked = Date.now();
      const plain = safeAddress(path) === path.replace(/(.)\/$/, '$1');
      const answer = await win.fetch(plain ? own + path : `${own}/`, { method: 'HEAD', cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer' }).then(got => got.status, () => 0);
      if (answer >= 200 && answer < 400) return void (plain ? failed.delete(path) : failed.set(path, 1));
      if (answer >= 400 && answer < 500) return void failed.set(path, 1); // it says nothing about this request: the next failure asks again
    }
    void found({ what: 'request', where: address, status });
  }

  // The browser's own list says for each file and request how it ended, also for those before this part was there. Older browsers do not say it.
  const Entry = win.PerformanceResourceTiming?.prototype, listed = Boolean(Entry && 'responseStatus' in Entry && win.PerformanceObserver);
  if (listed) {
    const look = (entry) => {
      if (!ours(entry.name)) return;
      const status = entry.responseStatus, kind = entry.initiatorType, bad = status >= 500 || status === 404 || (status === 0 && entry.transferSize === 0 && entry.decodedBodySize === 0);
      if (/^(?:script|link)$/.test(kind)) { if (bad && /\.(?:m?js|css)$/.test(new URL(entry.name).pathname)) void found({ what: 'script', where: entry.name }); return; }
      if (kind !== 'fetch' && kind !== 'xmlhttprequest') return;
      count(entry.name, status);
    };
    try { new win.PerformanceObserver(list => list.getEntries().forEach(look)).observe({ type: 'resource', buffered: true }); } catch { /* this browser does not say it */ }
  }
  // Safari again: our own few scripts are asked for once more, and only a clear no counts.
  const scripts = () => { for (const node of doc.querySelectorAll('script[src]')) if (ours(node.src)) void win.fetch(node.src, { method: 'HEAD', credentials: 'omit' }).then((answer) => { if (answer.status === 404 || answer.status >= 500) void found({ what: 'script', where: node.src }); }, () => {}); };
  const pictures = () => {
    if (!listed) scripts();
    for (const node of doc.images) if (node.complete && !node.naturalWidth && node.currentSrc && node.loading !== 'lazy' && ours(node.currentSrc)) void found({ what: 'picture', where: node.currentSrc });
  };
  if (doc.readyState === 'complete') pictures(); else win.addEventListener('load', pictures, { once: true });
  win.setTimeout(() => { const at = doc.querySelector(root); if (at && !at.innerText?.trim() && !at.querySelector('img,canvas,video,svg,input')) void found({ what: 'empty' }); }, waitEmpty);
  /** For a page whose own request code knows how each request ended. It counts only where the browser does not say it, as in Safari. */
  return { found, answered: (address, status) => { if (!listed && ours(address)) void count(address, status); } };
}
