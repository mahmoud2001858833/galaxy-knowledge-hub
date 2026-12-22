import React from 'react';
import { cn } from '@/lib/utils';
import type { UnitGrade } from './grading';

export const GRADE_AR: Record<UnitGrade, string> = { U: 'لم تُجتَز', P: 'نجاح', M: 'جدارة', D: 'امتياز' };

const BAND = {
  P: 'bg-primary text-primary-foreground',
  M: 'bg-gold text-gold-foreground',
  D: 'bg-foreground text-background',
  U: 'bg-secondary text-secondary-foreground',
} as const;

export const bandClass = (g: UnitGrade) => BAND[g];

/** A criterion code such as «A.P1», coloured by its band. */
export const Code: React.FC<{ code: string; className?: string }> = ({ code, className }) => (
  <span dir="ltr" className={cn('inline-flex shrink-0 items-center rounded-lg px-2 py-0.5 font-mono text-xs font-bold', BAND[code.split('.')[1][0] as 'P' | 'M' | 'D'], className)}>{code}</span>
);

/** «12 معيارًا», «10 معايير». */
export const criteriaCount = (n: number) => (n >= 3 && n <= 10 ? `${n} معايير` : `${n} معيارًا`);

/** Arabic text whose English terms in brackets keep their order and stay on one line. */
export const Text: React.FC<{ children: string }> = ({ children }) => (
  <>{children.split(/([A-Za-z][A-Za-z0-9 .,/&+#-]*[A-Za-z0-9+#])/).map((t, i) => (i % 2 ? <bdi key={i} dir="ltr" className={t.length <= 28 ? 'whitespace-nowrap' : undefined}>{t}</bdi> : t))}</>
);

/** How much of each band is done: three short bars, Pass then Merit then Distinction. */
export const BandBars: React.FC<{ codes: string[]; done: ReadonlySet<string>; className?: string }> = ({ codes, done, className }) => (
  <span className={cn('flex gap-1.5', className)} role="img"
    aria-label={(['P', 'M', 'D'] as const).map((b) => { const c = codes.filter((x) => x.split('.')[1][0] === b); return `${GRADE_AR[b]} ${c.filter((x) => done.has(x)).length} من ${c.length}`; }).join('، ')}>
    {(['P', 'M', 'D'] as const).map((b) => {
      const all = codes.filter((c) => c.split('.')[1][0] === b);
      const n = all.filter((c) => done.has(c)).length;
      return (
        <span key={b} className="h-1.5 overflow-hidden rounded-full bg-secondary" style={{ flex: all.length }}>
          <span className={cn('block h-full rounded-full transition-[width] duration-500', BAND[b])} style={{ width: `${all.length ? (n / all.length) * 100 : 0}%` }} />
        </span>
      );
    })}
  </span>
);

export const SectionTitle: React.FC<{ id?: string; children: React.ReactNode; aside?: React.ReactNode }> = ({ id, children, aside }) => (
  <div className="mb-4 flex flex-wrap items-center gap-3">
    <h2 id={id} className="flex items-center gap-3 text-xl font-black text-foreground"><span className="h-2 w-2 rotate-45 bg-gold" aria-hidden />{children}</h2>
    <span aria-hidden className="h-px flex-1 bg-border" />
    {aside}
  </div>
);

/** A row of choices where exactly one is on. */
export function Segmented<T extends string | number>({ label, value, options, onChange }: { label: string; value: T; options: { value: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <div role="group" aria-label={label} className="inline-flex rounded-2xl border border-border bg-card p-1">
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={o.value === value} onClick={() => onChange(o.value)}
          className={cn('min-h-10 rounded-xl px-4 text-sm font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring', o.value === value ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground')}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export const SPEC_URL = {
  2: 'https://qualifications.pearson.com/content/dam/pdf/btec-international-level-2/information-technology/2022/specification-and-sample-assessments/information-technology-specification.pdf',
  3: 'https://qualifications.pearson.com/content/dam/pdf/btec-international-level-3/it/specification-and-sample-assessments/btec-international-level-3-it-specification.pdf',
} as const;

export const SourceNote: React.FC<{ level: 2 | 3 }> = ({ level }) => (
  <p className="mt-10 rounded-2xl border border-border bg-card p-4 text-xs leading-relaxed text-muted-foreground">
    الوحدات والمعايير والنقاط مأخوذة من{' '}
    <a href={SPEC_URL[level]} target="_blank" rel="noreferrer" className="font-bold text-primary hover:underline">مواصفات بيرسون الرسمية للمستوى {level === 2 ? 'الثاني' : 'الثالث'}</a>
    ، والشرح العربي من صياغة آفاق العلم للمساعدة على الفهم. الصفحة أداة تنظيم للطالب وليست تابعة لبيرسون أو لوزارة التربية والتعليم، والدرجة المعتمدة هي التي يعلنها معلمك.
  </p>
);
