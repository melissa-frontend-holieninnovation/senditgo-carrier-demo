// What was reported before on this product: number, name, time, state and words. From the address of the product when it has one, otherwise only what this browser sent.
const OWN_MAX = 30;
/** The name stands in its own place, so it is not said again in front of the words. */
const bare = (words, name) => (name && words.startsWith(`${name}: `) ? words.slice(name.length + 2) : words).trim();
/** `address` answers { reports: [{ no, id, at, name, state, words, about }] }, newest first. */
export function createEarlier(win, { address = '', key }) {
  let list = null;
  let state = 'idle'; // idle, loading, ready, failed
  const own = () => { try { const kept = JSON.parse(win.localStorage.getItem(key) || '[]'); return Array.isArray(kept) ? kept : []; } catch { return []; } };
  const tidy = raw => (Array.isArray(raw) ? raw : []).filter(item => item && typeof item.words === 'string' && item.words.trim()).slice(0, 300).map(item => ({
    no: String(item.no ?? item.id ?? '').slice(0, 13), id: String(item.id ?? '').slice(0, 40), at: item.at, name: String(item.name ?? '').slice(0, 30), words: bare(item.words, item.name).slice(0, 4000), about: String(item.about ?? '').slice(0, 120),
    state: ['sent', 'work', 'check', 'done'].includes(item.state) ? item.state : 'sent',
  }));
  return {
    /** False when only this browser's own reports are listed. */
    shared: Boolean(address),
    state: () => state,
    all: () => list ?? tidy(own()),
    async load() {
      if (!address) { list = tidy(own()); state = 'ready'; return; }
      state = 'loading';
      try {
        const answer = await win.fetch(address, { credentials: 'same-origin', referrerPolicy: 'same-origin' });
        if (!answer.ok) throw new Error(String(answer.status));
        list = tidy((await answer.json()).reports);
        state = 'ready';
      } catch { state = list ? 'ready' : 'failed'; }
    },
    /** A report that was just sent stands on top at once. */
    add(item) {
      if (!address) try { win.localStorage.setItem(key, JSON.stringify([item, ...own()].slice(0, OWN_MAX))); } catch { /* this visit only */ }
      list = [...tidy([item]), ...(list ?? tidy(own()).slice(address ? 0 : 1))];
    },
  };
}
