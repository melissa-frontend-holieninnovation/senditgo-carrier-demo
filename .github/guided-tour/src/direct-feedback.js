// Review-window endpoint. Republish the client and its page policy together if the tunnel changes.
export const ENDPOINT = 'https://lease-incomplete-wife-november.trycloudflare.com/feedback';

export function createSender(win) {
  let last;
  return async (text, note, retry = false) => {
    const context = text.slice(0, -('\nFeedback:\n' + note).length);
    const key = context.replace(/\nTime: [^\n]+$/, '') + '\nFeedback:\n' + note;
    if (!last || (!retry && last.key !== key)) last = { key, body: JSON.stringify({ id: win.crypto.randomUUID(), context, note }) };
    const attempt = last;
    const body = attempt.body;
    const post = async () => {
      const response = await win.fetch(ENDPOINT, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body,
        credentials: 'omit', redirect: 'error', referrerPolicy: 'no-referrer',
        signal: AbortSignal.timeout(5000),
      });
      if (!attempt.uncertain && [400, 403, 404, 405, 413, 415, 429, 503].includes(response.status))
        return { state: 'refused' };
      if (![200, 202].includes(response.status)) throw new Error('Unavailable');
      const { state, receipt } = await response.json();
      if (!/^[0-9a-f]{8}-[0-9a-f]{4}$/.test(receipt) ||
          !(response.status === 200 ? state === 'sent' : ['received', 'pending'].includes(state)))
        throw new Error('Unconfirmed receipt');
      attempt.uncertain = true; // A subsequent refusal cannot undo an earlier acceptance.
      return { state, receipt };
    };
    try {
      return await post();
    } catch (error) {
      attempt.uncertain = true;
      // A dropped response may have followed a successful insert. Reuse the same id and original context.
      if (!(error instanceof TypeError) && error.name !== 'TimeoutError') throw error;
      return post();
    }
  };
}
