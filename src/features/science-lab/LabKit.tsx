import React, { useId } from 'react';
import { cn } from '@/lib/utils';

/**
 * Shared building blocks for the interactive science tools (المختبر التفاعلي).
 * Every tool = controls on one side, a live stage (SVG/canvas) on the other, readouts and the law under it.
 * All maths is deterministic and runs in the browser; colours come only from design tokens.
 */

export const LabLayout: React.FC<{ controls: React.ReactNode; stage: React.ReactNode; footer?: React.ReactNode }> = ({ controls, stage, footer }) => (
  <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.7fr)]">
    <div className="order-2 space-y-4 lg:order-1">{controls}</div>
    <div className="order-1 space-y-4 lg:order-2">
      <div className="overflow-hidden rounded-3xl border border-border bg-background shadow-inner">{stage}</div>
      {footer}
    </div>
  </div>
);

export const LabPanel: React.FC<{ title?: string; className?: string; children: React.ReactNode }> = ({ title, className, children }) => (
  <section className={cn('rounded-3xl border border-border bg-card p-4 shadow-sm sm:p-5', className)}>
    {title && <h3 className="mb-3 flex items-center gap-2 text-sm font-black text-card-foreground"><span className="h-1.5 w-1.5 rotate-45 bg-gold" aria-hidden />{title}</h3>}
    {children}
  </section>
);

interface SliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onChange: (v: number) => void;
  format?: (v: number) => string;
}

/** A labelled range input with a number box; native <input type="range"> follows the page's RTL direction. */
export const LabSlider: React.FC<SliderProps> = ({ label, value, min, max, step = 1, unit, onChange, format }) => {
  const id = useId();
  const clamp = (v: number) => Math.min(max, Math.max(min, v));
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="text-sm font-bold text-foreground">{label}</label>
        <span className="flex items-center gap-1">
          <input
            type="number"
            inputMode="decimal"
            aria-label={`${label} (رقم)`}
            value={Number.isFinite(value) ? +value.toFixed(4) : ''}
            min={min}
            max={max}
            step={step}
            onChange={(e) => { const v = parseFloat(e.target.value); if (Number.isFinite(v)) onChange(clamp(v)); }}
            className="w-20 rounded-lg border border-border bg-background px-2 py-1 text-left font-mono text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            dir="ltr"
          />
          {unit && <span className="min-w-[2.5rem] text-xs text-muted-foreground">{unit}</span>}
        </span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        aria-valuetext={format ? format(value) : `${value}${unit ? ' ' + unit : ''}`}
        className="h-2 w-full cursor-pointer accent-primary"
      />
    </div>
  );
};

export interface Readout { label: string; value: string; unit?: string; tone?: 'primary' | 'gold' | 'success' | 'warning' | 'destructive' }

const TONE: Record<NonNullable<Readout['tone']>, string> = {
  primary: 'text-primary',
  gold: 'text-gold',
  success: 'text-success',
  warning: 'text-warning',
  destructive: 'text-destructive',
};

const ARABIC = /[\u0621-\u064A]/;

export const LabReadouts: React.FC<{ items: Readout[] }> = ({ items }) => (
  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
    {items.map((r) => (
      <div key={r.label} className="rounded-2xl border border-border bg-card px-3 py-2.5">
        <div className="text-[11px] font-bold text-muted-foreground">{r.label}</div>
        {/* Arabic words read right to left in the page font; numbers and formulas stay LTR and monospaced. */}
        <div
          className={cn('mt-0.5 text-lg font-black', !ARABIC.test(r.value) && 'font-mono', TONE[r.tone ?? 'primary'])}
          dir={ARABIC.test(r.value) ? 'rtl' : 'ltr'}
        >
          {r.value}{r.unit && <span className="ms-1 text-xs font-bold text-muted-foreground">{r.unit}</span>}
        </div>
      </div>
    ))}
  </div>
);

/** The governing law in a highlighted strip, written LTR so formulas read correctly. */
export const LabLaw: React.FC<{ title: string; formulas: string[]; note?: string }> = ({ title, formulas, note }) => (
  <div className="rounded-3xl border border-border bg-accent/40 p-4">
    <div className="text-xs font-black text-accent-foreground">{title}</div>
    <div className="mt-2 flex flex-wrap gap-2" dir="ltr">
      {formulas.map((f) => (
        <code key={f} className="rounded-xl bg-card px-3 py-1.5 font-mono text-sm font-bold text-foreground shadow-sm">{f}</code>
      ))}
    </div>
    {note && <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{note}</p>}
  </div>
);

/** Segmented choice (presets / modes). */
export function LabChoice<T extends string>({ value, options, onChange, label }: { value: T; options: readonly { id: NoInfer<T> | string; label: string }[]; onChange: (v: NoInfer<T>) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-1.5">
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          role="radio"
          aria-checked={value === o.id}
          onClick={() => onChange(o.id as T)}
          className={cn(
            'rounded-full border px-3 py-1.5 text-xs font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
            value === o.id ? 'border-transparent bg-primary text-primary-foreground shadow-sm' : 'border-border bg-card text-muted-foreground hover:text-foreground',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Number formatting for readouts: fixed decimals, scientific for very large/small values. */
export const fmt = (v: number, digits = 2): string => {
  if (!Number.isFinite(v)) return '—';
  const a = Math.abs(v);
  if (a !== 0 && (a >= 1e6 || a < 1e-3)) return v.toExponential(digits);
  return (+v.toFixed(digits)).toString();
};

/** Read a CSS colour token as an hsl() string (for canvas drawing). */
export const token = (name: string, alpha = 1): string => {
  if (typeof window === 'undefined') return 'currentColor';
  const raw = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return raw ? `hsl(${raw} / ${alpha})` : 'currentColor';
};
