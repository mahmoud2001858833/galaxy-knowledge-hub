import { useEffect, useState } from 'react';
import type { BtecUnit } from './units';

/** The Arabic explanation of one unit, written in our own words from Pearson's published criteria. */
export interface UnitContent {
  summary: string;
  aims: Record<string, string>;
  criteria: Record<string, string>;
  practice: { title: string; scenario: string; tasks: { text: string; codes: string[] }[] };
  evidence: string[];
  mistakes: string[];
}

type Level = Record<string, UnitContent>;
const load = (level: 2 | 3): Promise<Level> =>
  (level === 2 ? import('./content/l2.json') : import('./content/l3.json')).then((m) => m.default as unknown as Level);

export function useUnitContent(unit: BtecUnit): UnitContent | null | 'error' {
  const [state, setState] = useState<{ id: string; value: UnitContent | 'error' } | null>(null);
  useEffect(() => {
    let live = true;
    load(unit.level).then(
      (all) => { if (live) setState({ id: unit.id, value: all[unit.n] ?? 'error' }); },
      () => { if (live) setState({ id: unit.id, value: 'error' }); },
    );
    return () => { live = false; };
  }, [unit]);
  return state?.id === unit.id ? state.value : null;
}
