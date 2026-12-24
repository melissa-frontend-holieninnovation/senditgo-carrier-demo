// Sends one feedback to the receiver, which files it as one row in Notion. No key is needed here and none is in the page.
import { ENDPOINT, SITE } from './site.js';

export const receiptOf = id => id.slice(0, 13);

/** The same feedback keeps its number when it is sent again, so a retry never makes a second row. */
export function createSender(win) {
  let last;
  return async ({ marks, ...rest }) => {
    const key = JSON.stringify([rest.kind, rest.note, marks]);
    if (last?.key !== key) last = { key, id: win.crypto.randomUUID() };
    // Plain text, so the browser asks no extra question first. The receiver answers only when the row is in Notion.
    const answer = await win.fetch(ENDPOINT, {
      method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ id: last.id, site: SITE, ...rest }),
      credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(20000),
    });
    if (!answer.ok) throw new Error(`Not filed (${answer.status})`);
    return receiptOf(last.id);
  };
}
