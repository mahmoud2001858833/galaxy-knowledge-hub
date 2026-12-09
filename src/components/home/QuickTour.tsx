import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useReveal } from '@/lib/useReveal';
import { usePerfTier } from '@/contexts/PerfTierContext';
import { cn } from '@/lib/utils';

/**
 * «كيف تستفيد من آفاق العلم؟» as a growth journey: four stages, each a plant one step older than the
 * last (seed → sprout → sapling → the logo's tree), standing on one shared ground line.
 * The plants grow in turn when the section scrolls into view; the highlighted stage moves on by
 * itself (pauses on hover/tap). Inline SVG only. Light tier / reduced motion: static.
 */

const G = 'hsl(var(--brand-from))';
const B = 'hsl(var(--brand-to))';
const Y = 'hsl(var(--gold))';
const SOIL = 'hsl(var(--gold) / 0.35)';

const Leaf: React.FC<{ x: number; y: number; r: number; c: string; s?: number }> = ({ x, y, r, c, s = 1 }) => (
  <path
    d="M0 0 C 6 -6 16 -6 22 0 C 16 6 6 6 0 0 Z"
    fill={c}
    transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}
  />
);

const Tile: React.FC<{ x: number; y: number; c: string; s?: number }> = ({ x, y, c, s = 6 }) => (
  <rect x={x} y={y} width={s} height={s} rx={1} fill={c} transform={`rotate(45 ${x + s / 2} ${y + s / 2})`} />
);

const Seed = () => (
  <>
    <ellipse cx="60" cy="131" rx="34" ry="9" fill={SOIL} />
    <path d="M60 128 q -6 6 -12 8 M60 128 q 5 7 11 9" stroke={G} strokeWidth="1.6" fill="none" strokeLinecap="round" opacity="0.6" />
    <ellipse cx="60" cy="122" rx="9" ry="12" fill={Y} transform="rotate(-18 60 122)" />
    <path d="M57 114 q 3 -4 6 0" stroke="hsl(var(--gold-foreground) / 0.4)" strokeWidth="1.5" fill="none" />
    <Tile x={84} y={96} c={B} s={5} />
    <Tile x={30} y={104} c={G} s={4} />
  </>
);

const Sprout = () => (
  <>
    <ellipse cx="60" cy="131" rx="34" ry="9" fill={SOIL} />
    <path d="M60 130 C 60 116 58 104 60 92" stroke={G} strokeWidth="3.5" fill="none" strokeLinecap="round" />
    <Leaf x={60} y={98} r={-150} c={G} s={1.1} />
    <Leaf x={60} y={94} r={-30} c={B} s={1.1} />
    <Tile x={88} y={84} c={Y} s={5} />
  </>
);

const Sapling = () => (
  <>
    <ellipse cx="60" cy="131" rx="36" ry="9" fill={SOIL} />
    <path d="M60 130 C 61 110 58 86 60 58" stroke={G} strokeWidth="5" fill="none" strokeLinecap="round" />
    <path d="M60 96 C 50 88 44 84 38 76 M60 84 C 70 76 76 72 84 66" stroke={G} strokeWidth="3" fill="none" strokeLinecap="round" />
    <Leaf x={38} y={77} r={-140} c={G} />
    <Leaf x={44} y={84} r={160} c={B} s={0.9} />
    <Leaf x={84} y={66} r={-40} c={G} />
    <Leaf x={76} y={72} r={20} c={B} s={0.9} />
    <Leaf x={60} y={60} r={-100} c={G} s={1.1} />
    <Leaf x={60} y={60} r={-70} c={B} s={1} />
    <Tile x={30} y={56} c={Y} s={5} />
    <Tile x={86} y={48} c={B} s={5} />
    <Tile x={50} y={40} c={G} s={5} />
  </>
);

/** A small version of the logo's tree: trunk, branches, mosaic canopy, olives. */
const Tree = () => {
  const tiles: [number, number, string][] = [];
  for (let i = 0; i < 22; i++) {
    const a = Math.PI + (i / 21) * Math.PI;
    const r = 40 + (i % 3) * 6;
    tiles.push([60 + Math.cos(a) * r - 3, 58 + Math.sin(a) * r * 0.85 - 3, [G, Y, B][i % 3]]);
  }
  return (
    <>
      <ellipse cx="60" cy="131" rx="42" ry="9" fill={SOIL} />
      {tiles.map(([x, y, c], i) => (
        <Tile key={i} x={x} y={y} c={c} s={i % 2 ? 6 : 5} />
      ))}
      <path d="M60 130 C 56 112 58 94 60 74" stroke={G} strokeWidth="9" fill="none" strokeLinecap="round" />
      <path
        d="M60 92 C 48 82 38 76 28 66 M60 86 C 72 76 82 70 92 62 M60 78 C 56 66 50 56 44 46 M60 76 C 66 64 72 54 78 46"
        stroke={G}
        strokeWidth="3.5"
        fill="none"
        strokeLinecap="round"
      />
      <path d="M60 128 q -10 4 -18 4 M60 128 q 10 4 18 4" stroke={G} strokeWidth="2.5" fill="none" strokeLinecap="round" />
      <Leaf x={28} y={67} r={-150} c={G} />
      <Leaf x={36} y={74} r={170} c={B} s={0.9} />
      <Leaf x={92} y={62} r={-30} c={G} />
      <Leaf x={84} y={68} r={10} c={B} s={0.9} />
      <Leaf x={44} y={47} r={-120} c={G} />
      <Leaf x={78} y={46} r={-60} c={G} />
      <Leaf x={60} y={58} r={-95} c={B} s={0.9} />
      <circle cx="50" cy="62" r="3" fill={Y} />
      <circle cx="72" cy="58" r="3" fill={Y} />
      <circle cx="40" cy="80" r="2.6" fill={Y} />
    </>
  );
};

const STAGES = [
  { title: 'اختر قسمك', text: 'ستة أقسام: تجارب علمية، منصات علمية وأدبية، جسر التواصل، الذكاء الاصطناعي، وBTEC.', cta: 'شوف الأقسام', to: '#main-sections', Plant: Seed, word: 'البذرة' },
  { title: 'تعلّم من كتابك', text: 'مادتك مرتّبة حسب صفك ووحداتك، ومساعد ذكي يشرح من الكتاب المدرسي نفسه.', cta: 'المواد الدراسية', to: '/subjects', Plant: Sprout, word: 'البرعم' },
  { title: 'جرّب وتحدَّ', text: 'مختبرات تشوف فيها الفكرة بعينك، وألغاز وتحديات بنقاط ولوحة صدارة.', cta: 'المختبرات', to: '/labs', Plant: Sapling, word: 'الغرسة' },
  { title: 'تابع نموّك', text: 'ملف نموّك يبيّن قوتك وما تراجعه بعدها، ويوصل لمعلمك وأهلك عبر جسر التواصل.', cta: 'ملف نموّي', to: '/growth', Plant: Tree, word: 'الشجرة' },
];

const STEP_MS = 3400;

export const QuickTour: React.FC = () => {
  const [ref, shown] = useReveal<HTMLDivElement>();
  const { isLight } = usePerfTier();
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (!shown || isLight || paused) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const t = window.setInterval(() => setActive((a) => (a + 1) % STAGES.length), STEP_MS);
    return () => window.clearInterval(t);
  }, [shown, isLight, paused]);

  return (
    <section aria-labelledby="tour-title" className="scroll-mt-24" id="platform-tour">
      <div className="mb-10 flex flex-col items-center gap-3 text-center">
        <span className="rounded-full bg-accent px-3 py-1 text-xs font-bold text-accent-foreground">كيف تستفيد من آفاق العلم؟</span>
        <h2 id="tour-title" className="text-3xl font-black tracking-tight sm:text-4xl">
          من بذرة… إلى <span className="bg-gradient-to-l from-brand-from to-brand-to bg-clip-text text-transparent">شجرة معرفة</span>
        </h2>
        <p className="max-w-2xl text-muted-foreground">أربع مراحل يمرّ فيها كل طالب على المنصة، وكل مرحلة بتكبّر اللي قبلها.</p>
      </div>

      <div
        ref={ref}
        data-shown={shown}
        className="relative overflow-hidden rounded-[2.25rem] border border-border bg-paper px-4 pb-6 pt-8 shadow-sm sm:px-8"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
      >
        <div aria-hidden className="pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_at_top,black,transparent_60%)]">
          <div className="afaq-mosaic h-full w-full" />
        </div>

        <ol className="relative grid grid-cols-1 gap-4 sm:grid-cols-4 sm:gap-3">
          {/* shared ground line (desktop) with growth progress */}
          <li aria-hidden className="pointer-events-none absolute inset-x-[6%] top-[9.5rem] hidden h-[3px] rounded-full bg-border sm:block">
            <span
              className="absolute inset-y-0 right-0 rounded-full bg-gradient-to-l from-brand-from via-gold to-brand-to transition-[width] duration-700 ease-out"
              style={{ width: `${(active / (STAGES.length - 1)) * 100}%` }}
            />
          </li>

          {STAGES.map(({ title, text, cta, to, Plant, word }, i) => {
            const on = i === active;
            return (
              <li key={title} className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setActive(i);
                    setPaused(true);
                  }}
                  onFocus={() => setActive(i)}
                  aria-current={on ? 'step' : undefined}
                  className={cn(
                    'group flex w-full flex-row items-center gap-4 rounded-[1.5rem] p-3 text-right transition-all duration-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:flex-col sm:items-stretch sm:gap-2 sm:p-4 sm:text-center',
                    on ? 'bg-card shadow-xl' : 'hover:bg-card/60',
                  )}
                >
                  {/* the plant */}
                  <span className="relative mx-auto flex h-28 w-24 shrink-0 items-end justify-center sm:h-36 sm:w-full">
                    <span
                      aria-hidden
                      className={cn('absolute bottom-2 h-20 w-20 rounded-full bg-gold/30 blur-2xl transition-opacity duration-700', on ? 'opacity-100' : 'opacity-0')}
                    />
                    <svg
                      viewBox="0 0 120 140"
                      className={cn(
                        'afaq-grow relative h-full w-auto origin-bottom',
                        on && !isLight && 'afaq-plant-sway',
                      )}
                      style={{ transitionDelay: `${i * 260}ms` }}
                      data-shown={shown}
                      aria-hidden
                    >
                      <Plant />
                    </svg>
                  </span>

                  <span className="flex min-w-0 flex-1 flex-col gap-1.5 sm:items-center sm:pt-3">
                    <span className="flex items-center gap-2 sm:justify-center">
                      <span
                        className={cn(
                          'flex h-7 w-7 rotate-45 items-center justify-center rounded-md text-xs font-black transition-colors duration-500',
                          on ? 'bg-gradient-to-br from-brand-from to-brand-to text-white' : 'bg-muted text-muted-foreground',
                        )}
                      >
                        <span className="-rotate-45">{i + 1}</span>
                      </span>
                      <span className="text-[11px] font-bold tracking-wide text-muted-foreground">{word}</span>
                    </span>
                    <span className={cn('text-lg font-black transition-colors', on ? 'text-foreground' : 'text-foreground/75')}>{title}</span>
                    <span className="text-sm leading-relaxed text-muted-foreground">{text}</span>
                  </span>
                </button>
                {(() => {
                  const cls = cn(
                    'mx-auto mt-1 hidden w-fit items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold text-primary transition-all duration-500 hover:bg-card sm:flex',
                    on ? 'opacity-100' : 'pointer-events-none opacity-0',
                  );
                  const inner = (
                    <>
                      {cta}
                      <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
                    </>
                  );
                  return to.startsWith('#') ? (
                    <a href={to} className={cls} tabIndex={on ? 0 : -1}>
                      {inner}
                    </a>
                  ) : (
                    <Link to={to} className={cls} tabIndex={on ? 0 : -1}>
                      {inner}
                    </Link>
                  );
                })()}
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
};
