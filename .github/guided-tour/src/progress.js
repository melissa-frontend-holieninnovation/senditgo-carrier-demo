// Which tours count in "N of M done", and which id each tour link reads and writes progress under.
// Every tour in tours/index.js with a Finish card counts once. An old id a tour still answers to (its aliases) shares
// that tour's progress. A link that is not a tour (a plain map or list view, or a stop record) has no progress.
import { tours } from './tours/index.js';

/** The tours that count, in the order the demo lists them. */
export const PROGRESS_TOURS = tours.filter((tour) => tour.end && tour.steps?.length).map((tour) => tour.id);

const CANONICAL = new Map(tours.flatMap((tour) => [[tour.id, tour.id], ...(tour.aliases || []).map((alias) => [alias, tour.id])]));

/** The tour id progress is kept under, or null when the id names no tour. */
export const canonicalTourId = (id) => CANONICAL.get(String(id || '')) || null;
