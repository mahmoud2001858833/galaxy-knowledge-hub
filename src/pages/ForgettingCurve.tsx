import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Brain, CalendarCheck, Repeat, Sparkles, TrendingDown } from 'lucide-react';
import { SEO } from '@/components/SEO';
import { PageShell, PageHeader } from '@/components/layout/PageShell';
import { Slider } from '@/components/ui/slider';
import { cn } from '@/lib/utils';

/**
 * «منحنى النسيان» (Ebbinghaus): an interactive model of how a lesson fades and how reviews hold it.
 * Model: retention R(t) = e^(-(t - t_last) / S). Each review brings R back to 100% and multiplies the
 * memory strength S (spacing effect), so later reviews can wait longer. Pure client-side, no data.
 */

const DAYS = 30;
type Difficulty = 'easy' | 'medium' | 'hard';
const BASE_STRENGTH: Record<Difficulty, number> = { easy: 2.2, medium: 1.4, hard: 0.9 };
const DIFF_LABEL: Record<Difficulty, string> = { easy: 'سهلة عليّ', medium: 'متوسطة', hard: 'صعبة عليّ' };
const GROWTH = 2.3; // how much each review strengthens the memory

const PRESETS: { id: string; label: string; days: number[]; hint: string }[] = [
  { id: 'none', label: 'بدون مراجعة', days: [], hint: 'درست مرة وحدة وتركت الدرس' },
  { id: 'spaced', label: 'مراجعة متباعدة', days: [1, 3, 7, 14, 28], hint: 'بعد يوم، 3 أيام، أسبوع، أسبوعين، شهر' },
  { id: 'cram', label: 'ليلة الامتحان', days: [29], hint: 'مراجعة وحدة قبل الامتحان بيوم' },
];

function simulate(reviewDays: number[], diff: Difficulty, steps = DAYS * 8) {
  const sorted = [...reviewDays].sort((a, b) => a - b);
  const pts: { t: number; r: number }[] = [];
  let S = BASE_STRENGTH[diff];
  let last = 0;
  let next = 0;
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * DAYS;
    while (next < sorted.length && sorted[next] <= t) {
      last = sorted[next];
      S *= GROWTH;
      next++;
    }
    pts.push({ t, r: Math.exp(-(t - last) / S) * 100 });
  }
  return pts;
}
const retentionAt = (pts: { t: number; r: number }[], day: number) => pts.reduce((best, p) => (Math.abs(p.t - day) < Math.abs(best.t - day) ? p : best), pts[0]).r;

const W = 640;
const H = 280;
const PAD = { l: 40, r: 14, t: 16, b: 30 };
const x = (t: number) => PAD.l + (t / DAYS) * (W - PAD.l - PAD.r);
const y = (r: number) => PAD.t + (1 - r / 100) * (H - PAD.t - PAD.b);
const path = (pts: { t: number; r: number }[]) => pts.map((p, i) => `${i ? 'L' : 'M'}${x(p.t).toFixed(1)},${y(p.r).toFixed(1)}`).join('');

const fmtDate = (d: Date) => d.toLocaleDateString('ar-JO', { weekday: 'long', day: 'numeric', month: 'long' });

const ForgettingCurve: React.FC = () => {
  const [diff, setDiff] = useState<Difficulty>('medium');
  const [reviews, setReviews] = useState<number[]>(PRESETS[1].days);
  const [examDay, setExamDay] = useState(21);
  const [hover, setHover] = useState<number | null>(null);

  const withReviews = useMemo(() => simulate(reviews, diff), [reviews, diff]);
  const noReviews = useMemo(() => simulate([], diff), [diff]);
  const atExam = Math.round(retentionAt(withReviews, examDay));
  const atExamNone = Math.round(retentionAt(noReviews, examDay));
  const activePreset = PRESETS.find((p) => p.days.length === reviews.length && p.days.every((d) => reviews.includes(d)))?.id;

  const toggleDay = (d: number) => setReviews((r) => (r.includes(d) ? r.filter((v) => v !== d) : [...r, d].sort((a, b) => a - b)));

  const today = new Date();
  const plan = reviews.filter((d) => d <= examDay).map((d) => {
    const date = new Date(today);
    date.setDate(today.getDate() + d);
    return { d, date };
  });

  const verdict =
    atExam >= 80 ? { text: 'ممتاز! المعلومة ثابتة يوم الامتحان', tone: 'text-success' }
      : atExam >= 50 ? { text: 'مقبول، بس مراجعة إضافية قبل الامتحان بترفعها', tone: 'text-warning' }
      : { text: 'رح تنسى معظم الدرس، زيد المراجعات', tone: 'text-destructive' };

  const hoverR = hover !== null ? retentionAt(withReviews, hover) : null;

  return (
    <PageShell>
      <SEO
        title="منحنى النسيان: متى تراجع قبل ما تنسى؟ | آفاق العلم"
        description="جرّب منحنى النسيان لإبنغهاوس بشكل تفاعلي: شوف كيف تتلاشى المعلومة مع الأيام، وكيف المراجعة المتباعدة بتثبتها لحد يوم الامتحان، واطلع بخطة مراجعة بتواريخها."
        canonicalUrl="/forgetting-curve"
      />
      <PageHeader
        title="منحنى النسيان"
        description="الدماغ بينسى بسرعة بعد الدرس، وكل مراجعة بتبطّئ النسيان. جرّب بنفسك واطلع بخطة مراجعة."
        icon={TrendingDown}
        crumbs={[{ label: 'الرئيسية', to: '/' }, { label: 'نظّم دراستك', to: '/organize' }, { label: 'منحنى النسيان' }]}
      />

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        {/* chart */}
        <section className="rounded-[2rem] border border-border bg-card p-4 shadow-sm sm:p-6">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-black text-card-foreground">نسبة ما تتذكره من الدرس</h2>
            <div className="flex items-center gap-4 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5"><span className="h-1 w-5 rounded-full bg-gradient-to-l from-brand-from to-brand-to" />مع المراجعة</span>
              <span className="inline-flex items-center gap-1.5"><span className="h-0.5 w-5 border-t-2 border-dashed border-muted-foreground" />بدون مراجعة</span>
            </div>
          </div>
          <svg
            viewBox={`0 0 ${W} ${H}`}
            className="h-auto w-full touch-none select-none"
            role="img"
            aria-label={`منحنى النسيان: يوم الامتحان تتذكر ${atExam}% مع المراجعة و${atExamNone}% بدونها`}
            onPointerMove={(e) => {
              const box = e.currentTarget.getBoundingClientRect();
              const px = ((e.clientX - box.left) / box.width) * W;
              const t = ((px - PAD.l) / (W - PAD.l - PAD.r)) * DAYS;
              setHover(t >= 0 && t <= DAYS ? Math.round(t * 2) / 2 : null);
            }}
            onPointerLeave={() => setHover(null)}
          >
            <defs>
              <linearGradient id="fc-line" x1="0" x2="1">
                <stop offset="0" stopColor="hsl(var(--brand-from))" />
                <stop offset="1" stopColor="hsl(var(--brand-to))" />
              </linearGradient>
              <linearGradient id="fc-fill" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0" stopColor="hsl(var(--brand-to))" stopOpacity="0.22" />
                <stop offset="1" stopColor="hsl(var(--brand-to))" stopOpacity="0" />
              </linearGradient>
            </defs>
            {[0, 25, 50, 75, 100].map((r) => (
              <g key={r}>
                <line x1={PAD.l} x2={W - PAD.r} y1={y(r)} y2={y(r)} stroke="hsl(var(--border))" strokeWidth="1" />
                <text x={PAD.l - 8} y={y(r) + 4} textAnchor="end" fontSize="11" fill="hsl(var(--muted-foreground))">{r}%</text>
              </g>
            ))}
            {[0, 7, 14, 21, 28].map((d) => (
              <text key={d} x={x(d)} y={H - 8} textAnchor="middle" fontSize="11" fill="hsl(var(--muted-foreground))">{d === 0 ? 'الدرس' : `يوم ${d}`}</text>
            ))}
            {/* exam day */}
            <line x1={x(examDay)} x2={x(examDay)} y1={PAD.t} y2={H - PAD.b} stroke="hsl(var(--gold))" strokeWidth="2" strokeDasharray="5 4" />
            <text x={x(examDay)} y={PAD.t + 10} textAnchor="middle" fontSize="11" fontWeight="700" fill="hsl(var(--gold))">الامتحان</text>
            {/* curves */}
            <path d={path(noReviews)} fill="none" stroke="hsl(var(--muted-foreground))" strokeWidth="2" strokeDasharray="6 5" opacity="0.7" />
            <path d={`${path(withReviews)}L${x(DAYS)},${y(0)}L${x(0)},${y(0)}Z`} fill="url(#fc-fill)" />
            <path d={path(withReviews)} fill="none" stroke="url(#fc-line)" strokeWidth="3.5" strokeLinejoin="round" />
            {reviews.map((d) => (
              <g key={d}>
                <circle cx={x(d)} cy={y(100)} r="6" fill="hsl(var(--card))" stroke="hsl(var(--brand-from))" strokeWidth="3" />
              </g>
            ))}
            {hover !== null && hoverR !== null && (
              <g pointerEvents="none">
                <line x1={x(hover)} x2={x(hover)} y1={PAD.t} y2={H - PAD.b} stroke="hsl(var(--foreground))" strokeOpacity="0.25" />
                <circle cx={x(hover)} cy={y(hoverR)} r="5" fill="hsl(var(--brand-to))" />
                <rect x={Math.min(x(hover) + 8, W - 112)} y={Math.max(y(hoverR) - 34, 4)} width="104" height="28" rx="8" fill="hsl(var(--popover))" stroke="hsl(var(--border))" />
                <text x={Math.min(x(hover) + 60, W - 60)} y={Math.max(y(hoverR) - 15, 23)} textAnchor="middle" fontSize="12" fontWeight="700" fill="hsl(var(--popover-foreground))">
                  يوم {hover}: {Math.round(hoverR)}%
                </text>
              </g>
            )}
          </svg>

          {/* review days */}
          <div className="mt-4">
            <p className="mb-2 text-sm font-bold text-foreground">أيام المراجعة <span className="font-normal text-muted-foreground">(اضغط على يوم لإضافته أو حذفه)</span></p>
            <div className="grid grid-cols-10 gap-1.5 sm:grid-cols-[repeat(15,minmax(0,1fr))]">
              {Array.from({ length: DAYS }, (_, i) => i + 1).map((d) => {
                const on = reviews.includes(d);
                return (
                  <button
                    key={d}
                    type="button"
                    aria-pressed={on}
                    aria-label={`مراجعة في اليوم ${d}`}
                    onClick={() => toggleDay(d)}
                    className={cn(
                      'h-8 rounded-lg text-xs font-bold tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                      on ? 'bg-primary text-primary-foreground' : d === examDay ? 'bg-gold/20 text-foreground' : 'bg-secondary text-muted-foreground hover:text-foreground',
                    )}
                  >
                    {d}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* controls + result */}
        <aside className="flex flex-col gap-4">
          <div className="rounded-[2rem] bg-gradient-to-br from-brand-from to-brand-to p-6 text-white shadow-lg">
            <p className="text-sm text-white/85">يوم الامتحان (اليوم {examDay}) رح تتذكر</p>
            <p className="mt-1 text-6xl font-black tabular-nums">{atExam}%</p>
            <p className="mt-2 text-sm text-white/85">بدون مراجعة: {atExamNone}% فقط</p>
          </div>
          <p className={cn('rounded-2xl border border-border bg-card px-4 py-3 text-sm font-bold', verdict.tone)}>{verdict.text}</p>

          <div className="rounded-[2rem] border border-border bg-card p-5 shadow-sm">
            <p className="mb-2 text-sm font-bold text-foreground">جرّب خطة جاهزة</p>
            <div className="flex flex-col gap-2">
              {PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setReviews(p.days)}
                  aria-pressed={activePreset === p.id}
                  className={cn(
                    'rounded-2xl border px-3 py-2 text-right transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    activePreset === p.id ? 'border-primary bg-primary/10' : 'border-border hover:border-primary/40',
                  )}
                >
                  <span className="block text-sm font-bold text-foreground">{p.label}</span>
                  <span className="block text-xs text-muted-foreground">{p.hint}</span>
                </button>
              ))}
            </div>

            <p className="mb-2 mt-5 text-sm font-bold text-foreground">المادة بالنسبة إلك</p>
            <div className="grid grid-cols-3 gap-1.5 rounded-2xl bg-secondary p-1">
              {(Object.keys(DIFF_LABEL) as Difficulty[]).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDiff(d)}
                  aria-pressed={diff === d}
                  className={cn('rounded-xl py-1.5 text-xs font-bold transition-colors', diff === d ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground')}
                >
                  {DIFF_LABEL[d]}
                </button>
              ))}
            </div>

            <p className="mb-3 mt-5 text-sm font-bold text-foreground">الامتحان بعد {examDay} يوم</p>
            <Slider min={3} max={DAYS} step={1} value={[examDay]} onValueChange={([v]) => setExamDay(v)} aria-label="يوم الامتحان" />
          </div>
        </aside>
      </div>

      {/* plan */}
      <section className="mt-6 grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="rounded-[2rem] border border-border bg-card p-5 shadow-sm sm:p-6">
          <h2 className="mb-1 flex items-center gap-2 font-black text-card-foreground">
            <CalendarCheck className="h-5 w-5 text-primary" aria-hidden />
            خطتك إذا درست الدرس اليوم
          </h2>
          <p className="mb-4 text-sm text-muted-foreground">المراجعة الأولى أقصر شي (10 دقايق)، وكل مراجعة بعدها أقصر من اللي قبلها.</p>
          {plan.length === 0 ? (
            <p className="rounded-2xl bg-secondary px-4 py-3 text-sm text-muted-foreground">ما في مراجعات قبل الامتحان. اختر «مراجعة متباعدة» أو اضغط على أيام.</p>
          ) : (
            <ol className="relative space-y-3 border-r-2 border-border pr-5">
              {plan.map(({ d, date }, i) => (
                <li key={d} className="relative">
                  <span className="absolute -right-[1.65rem] top-1 grid h-5 w-5 place-items-center rounded-full bg-primary text-[10px] font-black text-primary-foreground">{i + 1}</span>
                  <p className="text-sm font-bold text-foreground">{fmtDate(date)}</p>
                  <p className="text-xs text-muted-foreground">بعد {d === 1 ? 'يوم واحد' : d === 2 ? 'يومين' : `${d} ${d <= 10 ? 'أيام' : 'يوماً'}`} من الدرس · {Math.max(5, 15 - i * 3)} دقائق تقريباً</p>
                </li>
              ))}
            </ol>
          )}
        </div>
        <div className="flex flex-col gap-3">
          {[
            { icon: Brain, t: 'استرجع ما تقرأ', d: 'غطّ الملخص واكتب اللي بتتذكره، بعدين قارن. أقوى من إعادة القراءة.' },
            { icon: Sparkles, t: 'اربط بمعلومة بتعرفها', d: 'المعلومة المربوطة بقصة أو مثال بتعيش أطول.' },
            { icon: Repeat, t: 'خلّي المنصة تذكّرك', d: 'المراجعة المتباعدة بتعمللك الجدول وبتذكرك كل يوم.' },
          ].map((tip) => (
            <div key={tip.t} className="flex gap-3 rounded-2xl border border-border bg-card p-4">
              <tip.icon className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden />
              <div>
                <p className="text-sm font-bold text-foreground">{tip.t}</p>
                <p className="text-xs leading-relaxed text-muted-foreground">{tip.d}</p>
              </div>
            </div>
          ))}
          <Link to="/spaced-repetition" className="inline-flex items-center justify-center gap-2 rounded-2xl bg-primary px-4 py-3 text-sm font-bold text-primary-foreground transition hover:bg-primary/90">
            ابدأ المراجعة المتباعدة
            <ArrowLeft className="h-4 w-4" aria-hidden />
          </Link>
        </div>
      </section>
    </PageShell>
  );
};

export default ForgettingCurve;
