// Who wrote a feedback, in a word people can read. The same file runs on every page with a Feedback button.
// A personal link ends in ?from=Sherl. Without one the form asks for the name once. Either way the person sees the name before sending and can correct it.
const KEY = 'sgn-who-1';
const NAME_MAX = 30;

/** A person's name, or '' for an address, a number, a link or anything else that is not one. */
export const nameOf = (value) => {
  const name = String(value ?? '').replace(/\s+/g, ' ').trim();
  return name.length <= NAME_MAX && /^\p{L}[\p{L}\p{M} .'’()-]*$/u.test(name) && !/\bwww\b/i.test(name) ? name : '';
};

export function createWho(win) {
  let kept = null; // for a browser that keeps nothing
  const read = () => {
    try {
      const saved = JSON.parse(win.localStorage.getItem(KEY));
      const name = nameOf(saved?.name);
      return name ? { name, how: saved.how === 'link' ? 'link' : 'typed' } : kept;
    } catch { return kept; }
  };
  const keep = (person) => {
    kept = person;
    try { win.localStorage.setItem(KEY, JSON.stringify(person)); } catch { /* this visit only */ }
    return person;
  };
  try {
    const here = new URL(win.location.href);
    if (here.searchParams.has('from')) {
      const name = nameOf(here.searchParams.get('from'));
      if (name) keep({ name, how: 'link' });
      // The address is shared further without the name, so that nobody writes as somebody else by accident.
      here.searchParams.delete('from');
      win.history.replaceState(win.history.state, '', here.pathname + here.search + here.hash);
    }
  } catch { /* the form asks */ }
  return {
    person: read,
    /** The name in the form. An unchanged one keeps how it became known. False when it is not a name. */
    set(value) {
      const name = nameOf(value);
      if (!name) return false;
      const now = read();
      if (now?.name !== name) keep({ name, how: 'typed' });
      return true;
    },
  };
}

/** Our own tests carry no name and are never held back. */
export const isTest = (note) => /^TEST\b/.test(String(note).trim());
/** The title of the report: "Sherl: The price is missing". */
export const signed = (person, note) => (person ? `${person.name}: ${note}` : note);
/** The line in the details that says how the name is known. */
export const fromLine = person => (person ? `From: ${person.name} · ${person.how === 'link' ? 'opened with the personal link' : 'wrote the name in the form'}` : 'From: not named');

export const WHO_WORDS = {
  en: { label: 'Your name', hint: 'Shown with your feedback. We ask only once.', missing: 'Please add your name, so we know who wrote this.' },
  'zh-TW': { label: '姓名', hint: '會與意見一起顯示，只需填寫一次。', missing: '請填寫姓名，讓我們知道這是誰的意見。' },
};
