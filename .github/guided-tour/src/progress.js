// Which tours count in "N of M done", which id each tour link reads and writes progress under, and the progress itself.
// Every tour in tours/index.js with a Finish card counts once. An old id a tour still answers to (its aliases) shares
// that tour's progress. A link that is not a tour (a plain map or list view, or a stop record) has no progress.
//
// Progress is kept in this browser only (localStorage), one versioned key per tour: sgt:v1:<tour id> holding
// { done, step, at, sig } and nothing else — no feedback text, no name, no account. `sig` is a short fingerprint of the
// tour's steps: when a release changes a tour's steps, the tour reads as not done again and keeps its last step.
// sgt:v1:welcome remembers that the first-visit card was answered. Blocked storage means no progress, silently.
import { tours } from './tours/index.js';

/** The tours that count, in the order the demo lists them. */
export const PROGRESS_TOURS = tours.filter((tour) => tour.end && tour.steps?.length).map((tour) => tour.id);

const CANONICAL = new Map(tours.flatMap((tour) => [[tour.id, tour.id], ...(tour.aliases || []).map((alias) => [alias, tour.id])]));

/** The tour id progress is kept under, or null when the id names no tour. */
export const canonicalTourId = (id) => CANONICAL.get(String(id || '')) || null;

export const PREFIX = 'sgt:v1:';
export const WELCOME_KEY = `${PREFIX}welcome`;
const keyOf = (id) => `${PREFIX}${id}`;

/** A short fingerprint of a tour's steps: count, pages and highlighted controls. */
export function stepsSignature(tour) {
  const text = (tour.steps || [])
    .map((step) => {
      const target = step.prompts?.[0]?.target;
      return `${step.route || ''}>${typeof target === 'string' ? target : target?.testid || ''}`;
    })
    .join('|');
  let hash = 5381;
  for (let i = 0; i < text.length; i += 1) hash = ((hash * 33) ^ text.charCodeAt(i)) >>> 0;
  return `${(tour.steps || []).length}-${hash.toString(16)}`;
}

const minute = (date) => `${date.toISOString().slice(0, 16)}Z`;
const storageOf = (win) => {
  try {
    return win.localStorage || null;
  } catch {
    return null;
  }
};

/** What this browser remembers about one tour: { status, step, total } with status not-started | in-progress | done. */
export function readProgress(win, id) {
  const tourId = canonicalTourId(id);
  const tour = tours.find((t) => t.id === tourId);
  if (!tour) return null;
  const total = tour.steps.length;
  let saved = null;
  try {
    saved = JSON.parse(storageOf(win)?.getItem(keyOf(tourId)) || 'null');
  } catch {
    saved = null;
  }
  if (!saved || typeof saved !== 'object') return { tourId, status: 'not-started', step: 0, total };
  const step = Math.min(Math.max(1, Math.floor(Number(saved.step)) || 1), total);
  const current = saved.sig === stepsSignature(tour);
  if (saved.done === true && current) return { tourId, status: 'done', step: total, total };
  return { tourId, status: 'in-progress', step, total };
}

/** Records a step shown, or the Finish card (`finished`). Never writes anything but done, step, time and fingerprint. */
export function recordProgress(win, id, { step, finished = false }, now = new Date()) {
  const tourId = canonicalTourId(id);
  const tour = tours.find((t) => t.id === tourId);
  const store = storageOf(win);
  if (!tour || !store) return false;
  const before = readProgress(win, tourId);
  const sig = stepsSignature(tour);
  const value = finished
    ? { done: true, step: tour.steps.length, at: minute(now), sig }
    : {
        // Going through a done tour again keeps it done; only the step it was left at moves.
        done: before?.status === 'done',
        step: Math.min(Math.max(1, Math.floor(Number(step)) || 1), tour.steps.length),
        at: minute(now),
        sig,
      };
  try {
    store.setItem(keyOf(tourId), JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

/** Every counted tour with its status, and how many are done. */
export function allProgress(win) {
  const rows = PROGRESS_TOURS.map((id) => readProgress(win, id));
  return { rows, done: rows.filter((row) => row.status === 'done').length, total: rows.length };
}

/** Clears every tour's progress on this browser (the first-visit answer stays). */
export function resetAllProgress(win) {
  const store = storageOf(win);
  if (!store) return 0;
  let cleared = 0;
  for (const id of tours.map((t) => t.id)) {
    try {
      if (store.getItem(keyOf(id)) !== null) {
        store.removeItem(keyOf(id));
        cleared += 1;
      }
    } catch {
      /* blocked storage: nothing to clear */
    }
  }
  return cleared;
}

/** True when this browser lets the page keep progress (reading and writing both work). */
export function canKeepProgress(win) {
  const store = storageOf(win);
  if (!store) return false;
  try {
    store.setItem(`${PREFIX}probe`, '1');
    store.removeItem(`${PREFIX}probe`);
    return true;
  } catch {
    return false;
  }
}

export function welcomeAnswered(win) {
  try {
    // A browser that cannot keep the answer would show the card on every visit: never nag there.
    if (!canKeepProgress(win)) return true;
    return Boolean(storageOf(win).getItem(WELCOME_KEY));
  } catch {
    return true; // blocked storage: never nag
  }
}

/** Whether the welcome was answered, read only (no write probe): for checks that run often. */
export function welcomeRecorded(win) {
  try {
    return Boolean(storageOf(win)?.getItem(WELCOME_KEY));
  } catch {
    return false;
  }
}

export function answerWelcome(win, now = new Date()) {
  try {
    storageOf(win)?.setItem(WELCOME_KEY, JSON.stringify({ seen: true, at: minute(now) }));
  } catch {
    /* blocked storage: the card simply comes back next visit */
  }
}
