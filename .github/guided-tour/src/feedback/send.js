// Sends one feedback to the receiver at Notion, which files it as one row. No key is needed here and none is in the page.
import { ENDPOINT, SITE } from './site.js';

export const receiptOf = id => id.slice(0, 13);

/** The same feedback keeps its number when it is sent again, so a retry never makes a second row. */
export function createSender(win) {
  let last;
  return async ({ marks, ...rest }) => {
    const key = JSON.stringify([rest.kind, rest.note, marks]);
    if (last?.key !== key) last = { key, id: win.crypto.randomUUID() };
    // Plain text and no-cors, because the receiver answers without a word for other websites: a lost connection is noticed, its answer is not.
    await win.fetch(ENDPOINT, {
      method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ id: last.id, site: SITE, ...rest }),
      credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(15000),
    });
    return receiptOf(last.id);
  };
}
