// Sends one feedback to the receiver, which files it as one row in our list. No key is needed here and none is in the page.
// A feedback is written down in this browser before it is sent and forgotten when the receiver confirms its number.
// Until then it goes again by itself, always under the same number, so it is never filed twice.
import { ENDPOINT, SITE } from './site.js';

export const receiptOf = id => id.slice(0, 13);
export const UNSENT_MAX = 20;
/** One try takes at most 20 seconds here and 12 in the receiver. Nobody starts another one for the same feedback before that is over. */
const TRY = 20_000;
const BUSY = 30_000;
const WAITS = [15_000, 60_000, 300_000, 900_000];
/** The receiver takes 60,000 characters with the number and the list's name, in every language: it counts characters, not bytes. A longer one would come back after the person has gone. */
export const BODY_MAX = 59_900;
const plain = (body) => { const rest = { ...body }; delete rest.marks; return rest; }; // the marks are told in the text already
/** How many characters are too many for one report, 0 when it fits. Those of a note count twice: they are in the note and in the text. `spare` keeps room for facts not known yet. */
export const tooMany = (body, spare = 0) => {
  const over = JSON.stringify(plain(body)).length + spare - BODY_MAX;
  return over > 0 ? Math.ceil(over / (body.kind === 'note' ? 2 : 1)) : 0;
};

const newId = (win) => {
  if (win.crypto.randomUUID) return win.crypto.randomUUID();
  const bytes = win.crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 15) | 64;
  bytes[8] = (bytes[8] & 63) | 128;
  return [...bytes].map((byte, i) => ([4, 6, 8, 10].includes(i) ? '-' : '') + byte.toString(16).padStart(2, '0')).join('');
};
const within = (time) => {
  if (AbortSignal.timeout) return AbortSignal.timeout(time);
  const stop = new AbortController();
  setTimeout(() => stop.abort(), time);
  return stop.signal;
};

const sound = item => item && typeof item.id === 'string' && item.body && typeof item.body === 'object';

export function createSender(win, { key = `sgn-unsent-1:${SITE}`, endpoint = ENDPOINT, site = SITE, changed = () => {} } = {}) {
  // A page and its receiver at the same address: the receiver knows its reader by a cookie and takes reports of its own pages only.
  const sameAddress = (() => { try { return new URL(endpoint, win.location.href).origin === win.location.origin; } catch { return false; } })();
  const manner = sameAddress ? { credentials: 'same-origin', referrerPolicy: 'same-origin' } : { credentials: 'omit', referrerPolicy: 'no-referrer' };
  const numbers = {}; // the number a receiver gives, for example 1051; one that gives none has the receipt
  let last; // only for a browser that keeps nothing
  let timer = 0;
  let quiet = 0; // after a failed try, also when this browser could not write that down
  // One entry for each report, so that two tabs never write over each other's.
  const own = id => `${key}:${id}`;
  const numberOf = id => numbers[id] ?? receiptOf(id);
  const read = () => {
    try {
      const store = win.localStorage;
      const names = Array.from({ length: store.length }, (_, i) => store.key(i)).filter(name => name?.startsWith(`${key}:`));
      return names.map((name) => { try { return JSON.parse(store.getItem(name)); } catch { return null; } }).filter(sound).sort((a, b) => a.at - b.at);
    } catch { return []; }
  };
  const one = (id) => { try { return JSON.parse(win.localStorage.getItem(own(id))); } catch { return null; } };
  /** False when this browser keeps nothing or has no room left. Only what can be read back counts as saved. */
  const keep = (item) => { try { const text = JSON.stringify(item); win.localStorage.setItem(own(item.id), text); return win.localStorage.getItem(own(item.id)) === text; } catch { return false; } };
  const forget = (id) => { try { win.localStorage.removeItem(own(id)); } catch { /* it keeps nothing */ } };
  // Saved by the first version of this part, all in one entry.
  try {
    const before = JSON.parse(win.localStorage.getItem(key) || '[]');
    if (Array.isArray(before) && before.filter(sound).every(keep)) win.localStorage.removeItem(key);
  } catch { /* nothing was saved */ }
  const update = (id, more) => { const item = one(id); if (item) keep({ ...item, ...more }); };

  async function post(id, body) {
    let answer;
    try {
      // Plain text, so the browser asks no extra question first. The receiver answers only when the row is in the list.
      answer = await win.fetch(endpoint, {
        method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ id, site, ...body }),
        ...manner, redirect: 'error', signal: within(TRY),
      });
    } catch { return 'later'; }
    if (answer.ok) {
      const said = await answer.json().catch(() => null);
      if (said?.receipt !== receiptOf(id)) return 'later';
      if (Number.isSafeInteger(said.number)) numbers[id] = String(said.number);
      return 'sent';
    }
    return [400, 403, 413].includes(answer.status) ? 'refused' : 'later';
  }

  async function tryOne(id) {
    const run = async () => {
      const item = one(id);
      if (!item) return 'gone';
      if (Date.now() < (item.busy ?? 0)) return 'busy';
      update(id, { busy: Date.now() + BUSY });
      const result = await post(id, item.body);
      if (result !== 'sent') quiet = Date.now() + WAITS[0];
      if (result === 'sent') forget(id);
      else {
        const tries = (item.tries ?? 0) + 1;
        update(id, { busy: 0, tries, next: Date.now() + WAITS[Math.min(tries, WAITS.length) - 1], stopped: result === 'refused' });
      }
      return result;
    };
    // Two tabs never send the same one at the same moment.
    const locks = win.navigator?.locks;
    return locks ? locks.request(own(id), { ifAvailable: true }, lock => (lock ? run() : 'busy')) : run();
  }

  function plan() {
    win.clearTimeout(timer);
    const open = read().filter(item => !item.stopped);
    if (!open.length) return;
    const next = Math.min(...open.map(item => Math.max(item.next ?? 0, item.busy ?? 0, quiet)));
    timer = win.setTimeout(() => flush(), Math.min(Math.max(next - Date.now(), 0) + 50, 900_000));
  }

  /**
   * Sends what waits. `now` is a person's press or a new connection: it does not wait for the next turn.
   * What the receiver has refused goes again only when a person asks for it.
   */
  async function flush(now = false, refused = now) {
    const sent = [];
    for (const item of read()) {
      if ((item.stopped && !refused) || (!now && Date.now() < (item.next ?? 0))) continue;
      if (await tryOne(item.id) === 'sent') sent.push(numberOf(item.id));
    }
    plan();
    if (sent.length || now || read().some(item => item.stopped)) changed(sent);
    return sent;
  }

  /** `sent` with its number, `saved` when it waits here, `tooLong`, `refused` or `failed` when the text must stay in the form. */
  async function send(body) {
    const rest = plain(body);
    const over = tooMany(body);
    if (over) return { state: 'tooLong', over, receipt: '' };
    // The same number only for exactly the same report. Only its time may differ.
    const words = JSON.stringify([body.kind, body.note, body.marks, body.page, String(body.text).replace(/^Time: .*$/m, '')]);
    const id = last?.words === words ? last.id : newId(win);
    const stored = read().length < UNSENT_MAX && keep({ id, body: rest, marks: body.marks, at: Date.now() });
    last = stored ? undefined : { words, id };
    const result = stored ? await tryOne(id) : await post(id, rest);
    if (result === 'sent') last = undefined;
    // The receiver does not take it as it is: back to the person, who still sees the text.
    if (stored && result === 'refused') forget(id);
    plan();
    return { state: result === 'sent' ? 'sent' : result === 'refused' ? 'refused' : stored ? 'saved' : 'failed', receipt: numberOf(id), id };
  }
  /** One that was refused only later: its words and marks go back into the form, where they can be changed. */
  function takeBack() {
    const item = read().find(other => other.stopped && other.body.kind === 'note');
    if (item) forget(item.id);
    return item ? { note: item.body.note, marks: item.marks ?? [] } : null;
  }

  /** A fault the page found by itself. True when it is in the list. Nothing of it stays in the browser. */
  const sendFault = async (fault, facts, id) => await post(id, { kind: 'fault', fault, facts }) === 'sent';

  /** What was refused, still kept: it is given up only when the changed words are sent or saved. */
  const refused = () => { const item = read().find(other => other.stopped && other.body.kind === 'note'); return item ? { id: item.id, note: item.body.note } : null; };

  win.addEventListener?.('online', () => flush(true, false));
  win.addEventListener?.('storage', (event) => { if (event.key?.startsWith(`${key}:`)) { plan(); changed([]); } });
  plan();
  /** Can this browser save a report now? Tried with the room a long report needs, so that nothing is promised to a browser that is full. */
  const keeps = () => {
    const name = `${key}?`;
    try { win.localStorage.setItem(name, 'x'.repeat(12_000)); return win.localStorage.getItem(name)?.length === 12_000; } catch { return false; } finally { try { win.localStorage.removeItem(name); } catch { /* it keeps nothing */ } }
  };
  return { send, sendFault, keeps, newId: () => newId(win), refused, flush, takeBack, waiting: () => read().length, texts: () => read().map(item => item.body.note), ids: () => read().map(item => item.id), drop: (ids) => { ids.forEach(forget); plan(); } };
}
