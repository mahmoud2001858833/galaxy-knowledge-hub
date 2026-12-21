/**
 * Pure Seerah timeline & chronological ordering game logic.
 * Reads Hijri years 1–11 directly from src/data/hijriEvents.ts without copying or modifying its text.
 * No React imports, no @/ imports.
 */

import { HIJRI_EVENTS, type HijriEvent } from '../../../data/hijriEvents';

export const SEERAH_YEARS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] as const;
export type SeerahYear = (typeof SEERAH_YEARS)[number];

export interface SeerahEvent extends HijriEvent {
  id: string;
  year: SeerahYear;
  indexInYear: number;
}

export interface SeerahYearGroup {
  year: SeerahYear;
  hijriLabel: string;
  gregorianLabel: string;
  events: SeerahEvent[];
}

export const SEERAH_BY_YEAR: readonly SeerahYearGroup[] = SEERAH_YEARS.map((year) => {
  const source = HIJRI_EVENTS[year] ?? [];
  const events: SeerahEvent[] = source.map((ev, indexInYear) => ({
    ...ev,
    id: `h${year}-${indexInYear + 1}`,
    year,
    indexInYear,
  }));
  return {
    year,
    hijriLabel: events[0]?.hijriYear ?? `${year} هـ`,
    gregorianLabel: events[0]?.gregorianYear ?? '',
    events,
  };
});

export const SEERAH_EVENTS: readonly SeerahEvent[] = SEERAH_BY_YEAR.flatMap((g) => g.events);

export type RoundSize = 4 | 5 | 6;

export interface OrderCheckResult {
  correctPositions: number;
  total: number;
  accuracy: number;
  isPerfect: boolean;
  itemStatuses: ('correct' | 'wrong')[];
  expectedOrder: SeerahEvent[];
}

function shuffleWithRng<T>(items: readonly T[], rng: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

function isChronologicallySorted(events: readonly SeerahEvent[]): boolean {
  for (let i = 1; i < events.length; i++) {
    if (events[i].year < events[i - 1].year) return false;
  }
  return true;
}

/**
 * Selects `count` events (4–6) strictly from distinct Hijri years (1–11)
 * and returns them shuffled in a non-sorted order for the chronological ordering game.
 */
export function pickOrderingRound(count: RoundSize, rng: () => number = Math.random): SeerahEvent[] {
  const nonEmptyYears = SEERAH_BY_YEAR.filter((g) => g.events.length > 0);
  const clampedCount = Math.min(count, nonEmptyYears.length);
  const chosenGroups = shuffleWithRng(nonEmptyYears, rng).slice(0, clampedCount);

  const picked = chosenGroups.map((group) => {
    const idx = Math.floor(rng() * group.events.length);
    return group.events[idx];
  });

  let shuffled = shuffleWithRng(picked, rng);
  // Guarantee the puzzle never starts already solved
  if (shuffled.length >= 2 && isChronologicallySorted(shuffled)) {
    shuffled = swapEvents(shuffled, 0, shuffled.length - 1);
  }
  return shuffled;
}

/** Evaluates a learner's ordering against the exact chronological order by Hijri year. */
export function checkEventOrder(ordered: readonly SeerahEvent[]): OrderCheckResult {
  const expectedOrder = [...ordered].sort((a, b) => a.year - b.year);
  const itemStatuses: ('correct' | 'wrong')[] = ordered.map((ev, idx) =>
    ev.year === expectedOrder[idx].year ? 'correct' : 'wrong',
  );
  const correctPositions = itemStatuses.filter((s) => s === 'correct').length;
  const total = ordered.length;
  const accuracy = total === 0 ? 100 : Math.round((correctPositions / total) * 100);
  const isPerfect = total > 0 && correctPositions === total;

  return {
    correctPositions,
    total,
    accuracy,
    isPerfect,
    itemStatuses,
    expectedOrder,
  };
}

export function moveEvent<T>(items: readonly T[], fromIndex: number, toIndex: number): T[] {
  if (
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= items.length ||
    toIndex >= items.length ||
    fromIndex === toIndex
  ) {
    return [...items];
  }
  const copy = [...items];
  const [moved] = copy.splice(fromIndex, 1);
  copy.splice(toIndex, 0, moved);
  return copy;
}

export function swapEvents<T>(items: readonly T[], i: number, j: number): T[] {
  if (i < 0 || j < 0 || i >= items.length || j >= items.length || i === j) {
    return [...items];
  }
  const copy = [...items];
  const tmp = copy[i];
  copy[i] = copy[j];
  copy[j] = tmp;
  return copy;
}

/** Light Arabic normalization for search queries only (never alters displayed data). */
export function normalizeArabicQuery(text: string): string {
  return text
    .trim()
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .toLowerCase();
}

export function searchSeerahEvents(query: string): SeerahEvent[] {
  const norm = normalizeArabicQuery(query);
  if (!norm) return [...SEERAH_EVENTS];
  return SEERAH_EVENTS.filter((ev) => {
    const haystack = normalizeArabicQuery(
      `${ev.title} ${ev.description} ${ev.significance} ${ev.hijriYear}`,
    );
    return haystack.includes(norm);
  });
}
