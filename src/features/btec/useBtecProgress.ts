import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { gradeFromCriteria, type Level, type UnitGrade } from './grading';
import type { BtecUnit } from './units';

/**
 * What the student ticks in the BTEC pages, kept in this browser only and per account (school
 * computers are shared). It is the student's own record: the real grade is the teacher's.
 */
export interface BtecProgress {
  level: Level;
  /** The chosen size of the qualification for each level. */
  size: Partial<Record<Level, string>>;
  /** Units the student takes, by id. */
  units: string[];
  /** Criteria with evidence, by unit id: code → where the evidence is (may be empty). */
  evidence: Record<string, Record<string, string>>;
  /** Grades set by hand in the calculator; they win over the grade worked out from the criteria. */
  grades: Record<string, UnitGrade>;
}

const EMPTY: BtecProgress = { level: 2, size: {}, units: [], evidence: {}, grades: {} };
const key = (uid: string | null) => `afaq:btec-it:${uid ?? 'guest'}`;
const isMap = (v: unknown): v is Record<string, never> => !!v && typeof v === 'object' && !Array.isArray(v);

function read(uid: string | null): BtecProgress {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(key(uid)) ?? 'null');
    if (!isMap(v)) return EMPTY;
    const p = v as unknown as Partial<BtecProgress>;
    return {
      level: p.level === 3 ? 3 : 2,
      size: isMap(p.size) ? p.size : {},
      units: Array.isArray(p.units) ? p.units.filter((x) => typeof x === 'string') : [],
      evidence: isMap(p.evidence) ? p.evidence : {},
      grades: isMap(p.grades) ? p.grades : {},
    };
  } catch { return EMPTY; }
}

export function useBtecProgress() {
  // undefined = the account is not known yet
  const [uid, setUid] = useState<string | null | undefined>(undefined);
  const [progress, setProgress] = useState<BtecProgress>(EMPTY);

  useEffect(() => {
    let live = true;
    const use = (id: string | null) => { if (live) { setUid(id); setProgress(read(id)); } };
    supabase.auth.getSession().then(({ data }) => use(data.session?.user.id ?? null), () => use(null));
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_IN' || event === 'SIGNED_OUT') use(session?.user.id ?? null);
    });
    return () => { live = false; subscription.unsubscribe(); };
  }, []);

  const update = useCallback((change: (p: BtecProgress) => BtecProgress) => {
    if (uid === undefined) return;
    // Read again first: another tab may have saved since.
    const next = change(read(uid));
    try { localStorage.setItem(key(uid), JSON.stringify(next)); } catch { /* storage is full or blocked: keep it for this visit */ }
    setProgress(next);
  }, [uid]);

  return { progress, update, ready: uid !== undefined };
}

export const doneIn = (p: BtecProgress, unitId: string): ReadonlySet<string> => new Set(Object.keys(p.evidence[unitId] ?? {}));

/** The unit's grade: set by hand, else from the criteria; null while its Pass criteria are not all met. */
export function currentGrade(p: BtecProgress, unit: BtecUnit): UnitGrade | null {
  const set = p.grades[unit.id];
  if (set) return set;
  const g = gradeFromCriteria(unit.codes, doneIn(p, unit.id));
  return g === 'U' ? null : g;
}
