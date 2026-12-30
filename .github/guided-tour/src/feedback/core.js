// What a report says and how it is put together. Nothing here touches the page, so all of it is tested on its own. The words are in texts/.
import { safeAddress } from './facts.js';
import { of } from './texts/index.js';
/** What a person types has no limit of its own. Only the whole report has one, the receiver's: see `tooMany` in send.js. */
export const TEXT_MAX = 60_000;
export const MARKS_MAX = 8;
export const STEPS_MAX = 60;
/** The refusals of the Carrier demo: no email address, credential or link in a feedback. */
export const REFUSED = /(?:bearer\s+|password\s*=|[\w.+-]+@[\w-]+\.[\w.]+|https?:\/\/|www\.|[\x00-\x08\x0b-\x1f])/i;
/** Nine or more figures that belong together are a phone number. A date is not. */
export const hasPhone = text => /(?:^|[^\w.])\+?\d(?:[ ()-]{0,2}\d){8,}(?!\w)/.test(String(text).replace(/\d{4}-\d\d-\d\d/g, ' · '));
export const RESULTS = ['works', 'problem', 'not-tested'];
/** Reasons between two steps. The app's starter knows four codes; the web's own go in `webReason`. */
export const REASONS = { 'tap-did-nothing': {}, 'wrong-screen': {}, 'too-many-steps': {}, 'lost-place': { code: 'other' }, slow: { code: 'other' }, other: {} };

export const WORDS = of('bar');

export const localeOf = (lang) => (/^zh/i.test(lang || '') ? 'zh-TW' : 'en');
export const clip = (text, max) => {
  const flat = String(text || '').replace(/\s+/g, ' ').trim();
  return flat.length > max ? `${flat.slice(0, max - 1)}…` : flat;
};
/** Text split for its animation is in the page twice, once to see and once to hear: keep one. */
export const once = (text) => {
  const flat = String(text || '').replace(/\s+/g, ' ').trim();
  for (const half of [Math.floor(flat.length / 2), Math.ceil(flat.length / 2)]) {
    if (half > 3 && flat.slice(0, half).trim() === flat.slice(half).trim()) return flat.slice(0, half).trim();
  }
  return flat;
};
/** A name read from the page, or '' when it holds anything a feedback must not carry. */
export const safeName = (text, max = 40) => {
  const name = clip(once(text), max).replace(/["“”]/g, '');
  return REFUSED.test(name) || CODE.test(name) || /\d{6,}/.test(name.replace(/[\s()+-]/g, '')) ? '' : name;
};
/** The number of an order, a product or a document: letters with two or more figures, such as S0170057 or PAD-CER-001. */
const CODE = /(?:^|[^\w-])(?=[\w-]*[A-Za-z])(?=[\w-]*\d{2})[A-Za-z0-9][\w-]*/;
/**
 * The page's path only: no query and no hash. When the path itself holds an address or a long number, only our own page words of it stay.
 * A menu link may lack the final slash that a reload adds: both are the same page, and so is its index.html.
 */
export const safePath = (pathname) => {
  let plain = pathname;
  try { plain = decodeURIComponent(pathname); } catch { return safeAddress(pathname); }
  if (/[%@]/.test(plain) || REFUSED.test(plain) || /\d{5,}|[0-9a-f]{8}-[0-9a-f]{4}/i.test(plain)) return safeAddress(pathname);
  return pathname.replace(/\/index\.html$/, '/').replace(/(.)\/$/, '$1');
};

export function refusal(typed, whole = typed, max = TEXT_MAX) {
  if (!String(typed || '').trim()) return 'empty';
  if (REFUSED.test(typed) || hasPhone(typed)) return 'refused';
  return whole.length > max ? 'tooLong' : '';
}

/** The number for a new mark. Numbers never move up: the text may already say "2". */
export const nextNumber = (marks) => marks.reduce((most, mark) => Math.max(most, mark.n), 0) + 1;

export const nameOfMark = (mark, W) => `${W.kinds[mark.kind]}${mark.text ? ` ${W.quoted(mark.text)}` : ''}`;

export function markLine(mark, page) {
  const box = mark.kind === 'screen' ? '' : mark.w ? ` · x ${mark.x}, y ${mark.y}, ${mark.w} × ${mark.h}` : ` · x ${mark.x}, y ${mark.y}`;
  return [
    `${mark.n} ${nameOfMark(mark, WORDS.en)}`, mark.path === page ? '' : mark.path, mark.section, `${mark.at}% down the page${box}`,
    mark.film ? `film ${mark.film}` : '', mark.part ? `part ${mark.part}` : '', mark.selector ? clip(mark.selector, 60) : '',
  ].filter(Boolean).join(' · ');
}

/** The text that is sent. Field names stay English, as in the Carrier demo; the feedback is exactly as typed. */
export function composeNote(c, marks, text) {
  return [
    `Page: ${c.page}`, ...(c.about ? [`About: ${c.about}`] : []), ...(c.lines ?? []), `Section: ${c.section}`, `Language: ${c.language}`, `Theme: ${c.theme}`, `Window: ${c.width} × ${c.height}`,
    ...(marks.length ? [`Marked: ${marks.length}`, ...marks.map(mark => markLine(mark, c.page))] : ['Marked: whole screen']),
    `Demo release: ${c.release}`, `Time: ${c.time}`, 'Feedback:', text,
  ].join('\n');
}

// ---------------------------------------------------------------- a flow

export const missedSteps = (flow, flows) => {
  const plan = flows.find(item => item.id === flow.id)?.steps ?? [];
  return plan.filter(name => !flow.steps.some(step => step.screen === name));
};

/**
 * Where the reader now is, as a step. Reading back up picks the step that is already there; a new page is always a new step.
 * Returns the flow's new current index and whether a step was added, or null when the report is full.
 */
export function visit(flow, place, plan, id, now, force = false) {
  const known = force ? -1 : flow.steps.findLastIndex(step => step.screen === place.screen && step.path === place.path && step.visit === place.visit);
  if (known >= 0) return { index: known, added: false };
  if (flow.steps.length >= STEPS_MAX) return null;
  const order = plan?.indexOf(place.screen) ?? -1;
  const planned = `${flow.id}.${order + 1}`;
  const free = order >= 0 && !flow.steps.some(step => step.id === planned) && !(flow.gone ?? []).includes(planned);
  flow.steps.push({ id: free ? planned : id, screen: place.screen, path: place.path, visit: place.visit, result: 'not-tested', resultTime: now });
  flow.time = now;
  return { index: flow.steps.length - 1, added: true };
}

export function composeReport(flow, c, flows) {
  const problems = flow.steps.filter(step => step.result === 'problem').length;
  const lines = [`Flow: ${flow.name} | ${flow.steps.length} steps | ${problems} ${problems === 1 ? 'problem' : 'problems'}`];
  flow.steps.forEach((step, index) => {
    lines.push(`${index + 1} ${step.screen}: ${step.result.replace('-', ' ')}`);
    for (const flag of flow.flags.filter(item => item.stepId === step.id)) {
      if (flag.toStepId) lines.push(`${index + 1} > ${flow.steps.findIndex(item => item.id === flag.toStepId) + 1} F${flag.number} ${WORDS.en.reasons[flag.reason]}: ${flag.note}`);
      else lines.push(`  F${flag.number}: ${flag.note}`);
      for (const mark of flag.marks) lines.push(`    ${markLine(mark, step.path)}`);
    }
  });
  const missed = missedSteps(flow, flows);
  if (missed.length) lines.push(WORDS.en.missed(missed.join(', ')));
  if (flow.note?.trim()) lines.push('Feedback:', flow.note.trim());
  lines.push(...(c.lines ?? []), `Language: ${c.language}`, `Theme: ${c.theme}`, `Window: ${c.width} × ${c.height}`, `Browser: ${c.system}, ${c.device}`, `Demo release: ${c.release}`, `Time: ${c.time}`);
  return lines.join('\n');
}

/** The report in the app's format, version 1, with the web's own fields added. */
export function reportFile(flow, c, flows, uuid) {
  const plan = flows.find(item => item.id === flow.id)?.steps ?? [];
  const steps = flow.steps.map(({ id, screen, path }) => ({ id, screen, path }));
  plan.forEach((screen, index) => {
    const id = `${flow.id}.${index + 1}`;
    if (!steps.some(step => step.id === id) && !(flow.gone ?? []).includes(id)) steps.push({ id, screen, path: '' });
  });
  const at = id => steps.findIndex(step => step.id === id);
  return {
    format: 'app-flow-feedback', formatVersion: 1, id: flow.report, created: flow.created, updated: flow.time,
    flow: { id: flow.id, name: flow.name, time: flow.time, steps },
    runs: [{
      id: flow.run, date: flow.created.slice(0, 10), time: flow.created, reviewer: 'Web review', platform: 'web', device: c.device, system: c.system,
      lang: c.language, theme: c.theme, build: c.release,
      steps: Object.fromEntries(flow.steps.map(step => [step.id, { result: step.result, resultTime: step.resultTime }])),
    }],
    flags: flow.flags.map((flag) => {
      const from = at(flag.stepId);
      const first = flag.marks[0];
      const mark = !first || first.kind === 'screen' ? null
        : first.w ? { kind: 'area', x: first.x, y: first.y, w: first.w, h: first.h } : { kind: 'spot', x: first.x, y: first.y };
      return {
        number: flag.number, id: flag.id, time: flag.local, page: `${flow.name} / ${from + 1} ${steps[from].screen}`, mark, size: flag.size, scroll: first?.scroll ?? flag.scroll,
        lang: c.language, theme: flag.theme, build: c.release, note: flag.note, flow: flow.name, step: from + 1, screen: steps[from].screen,
        result: flow.steps.find(step => step.id === flag.stepId).result,
        ...(flag.toStepId ? { toStep: at(flag.toStepId) + 1, toScreen: steps[at(flag.toStepId)].screen, reason: REASONS[flag.reason].code ?? flag.reason, ...(REASONS[flag.reason].code ? { webReason: flag.reason } : {}) } : {}),
        platform: 'web', device: c.device, system: c.system, reviewer: 'Web review', runId: flow.run, stepId: flag.stepId, ...(flag.toStepId ? { toStepId: flag.toStepId } : {}),
        edited: flag.edited, past: [], otherNotes: [], marks: flag.marks,
      };
    }),
    removedSteps: flow.gone ?? [], removedFlags: flow.goneFlags ?? {}, covers: {}, pictures: {},
  };
}
