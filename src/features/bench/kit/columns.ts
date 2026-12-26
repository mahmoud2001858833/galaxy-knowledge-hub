import type { LabDef } from './types';
import { fmt } from './format';

export interface Column { id: string; label: string; unit?: string; show: (x: number | string | undefined) => string }

/** Heading and number format of a table column, whether it is something set or something read. */
export function columnOf(def: LabDef, id: string): Column {
  const r = def.readings.find((q) => q.id === id);
  if (r) return { id, label: r.label, unit: r.unit, show: (x) => fmt(x, r.digits ?? 2) };
  const p = def.params.find((q) => q.id === id);
  if (p?.kind === 'range') return { id, label: p.label, unit: p.unit, show: (x) => fmt(x, p.digits ?? decimals(p.step)) };
  if (p?.kind === 'choice') return { id, label: p.label, show: (x) => p.options.find((o) => o.value === x)?.label ?? String(x ?? '—') };
  return { id, label: p?.label ?? id, show: (x) => String(x ?? '—') };
}
export const decimals = (step: number) => { const s = String(step); return s.includes('.') ? s.split('.')[1].length : 0; };
