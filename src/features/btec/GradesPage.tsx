import React from 'react';
import { Link } from 'react-router-dom';
import { Calculator, Lock } from 'lucide-react';
import { SEO } from '@/components/SEO';
import { PageHeader, PageShell } from '@/components/layout/PageShell';
import { cn } from '@/lib/utils';
import { QUALIFICATIONS, outcome, qualification, type Outcome, type Qualification, type UnitGrade } from './grading';
import { GRADE_AR, SectionTitle, Segmented, SourceNote, bandClass } from './ui';
import { unitById, unitsOf } from './units';
import { currentGrade, useBtecProgress } from './useBtecProgress';

const IT = '/btec/information-technology';
const GRADES: UnitGrade[] = ['U', 'P', 'M', 'D'];

/** /btec/it/grades: pick the qualification size and units, set or predict each grade, see the overall grade. */
const GradesPage: React.FC = () => {
  const { progress, update } = useBtecProgress();
  const { level } = progress;
  const size = qualification(progress.size[level] ?? '');
  // Mandatory units are always in; units this size does not offer are left out.
  const chosen = unitsOf(level).filter((u) => size && !size.excluded?.includes(u.n) && (size.mandatory.includes(u.n) || progress.units.includes(u.id)));
  const rows = chosen.map((u) => ({ unit: u, grade: currentGrade(progress, u), byHand: u.id in progress.grades }));
  const result = size ? outcome(size, rows.map((r) => ({ n: r.unit.n, glh: r.unit.glh, grade: r.grade }))) : null;

  const setGrade = (id: string, g: UnitGrade) => update((p) => {
    const grades = { ...p.grades };
    if (grades[id] === g) delete grades[id]; else grades[id] = g;
    return { ...p, grades };
  });
  const toggleUnit = (id: string) => update((p) => ({ ...p, units: p.units.includes(id) ? p.units.filter((x) => x !== id) : [...p.units, id] }));

  return (
    <PageShell>
      <SEO title="حاسبة شهادة BTEC لتكنولوجيا المعلومات | آفاق العلم" canonicalUrl="/btec/it/grades"
        description="احسب درجتك المتوقعة في BTEC لتكنولوجيا المعلومات للمستويين الثاني والثالث حسب جداول بيرسون المنشورة، واعرف ما ينقصك للدرجة التالية." />
      <PageHeader title="حاسبة الشهادة" icon={Calculator} crumbs={[{ label: 'BTEC', to: '/btec' }, { label: 'تكنولوجيا المعلومات', to: IT }, { label: 'حاسبة الشهادة' }]}
        description="اختر حجم شهادتك ووحداتك، وضع درجة كل وحدة أو توقّعها. جرّب: ماذا لو حصلت على امتياز في هذه الوحدة؟" />

      <section aria-labelledby="size" className="mb-10">
        <SectionTitle id="size" aside={<Segmented label="المستوى" value={level} onChange={(v) => update((p) => ({ ...p, level: v }))} options={[{ value: 2, label: 'المستوى الثاني' }, { value: 3, label: 'المستوى الثالث' }]} />}>حجم الشهادة</SectionTitle>
        <p className="mb-4 text-sm text-muted-foreground">إذا لم تعرف حجم شهادتك فاسأل معلمك، فهو يحدّد عدد الوحدات والنقاط المطلوبة.</p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
          {QUALIFICATIONS.filter((q) => q.level === level).map((q) => {
            const on = q.id === size?.id;
            return (
              <button key={q.id} type="button" aria-pressed={on} onClick={() => update((p) => ({ ...p, size: { ...p.size, [level]: q.id } }))}
                className={cn('rounded-2xl border p-4 text-right transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring', on ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card text-card-foreground hover:border-primary/40')}>
                <span className="block font-black">{q.ar}</span>
                <span dir="ltr" className={cn('block text-right text-xs', on ? 'text-primary-foreground/85' : 'text-muted-foreground')}>{q.en}</span>
                <span className={cn('mt-2 block text-xs font-bold', on ? 'text-primary-foreground/85' : 'text-muted-foreground')}>{q.glh} ساعة</span>
              </button>
            );
          })}
        </div>
      </section>

      {size && result && (
        <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="order-2 min-w-0 lg:order-1">
            <section aria-labelledby="grades" className="mb-10">
              <SectionTitle id="grades">درجات وحداتك</SectionTitle>
              <ul className="divide-y divide-border overflow-hidden rounded-3xl border border-border bg-card">
                {rows.map(({ unit: u, grade, byHand }) => (
                  <li key={u.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center">
                    <div className="min-w-0 flex-1">
                      <Link to={`/btec/it/units/${u.id}`} className="font-bold text-card-foreground hover:text-primary hover:underline">{u.n}. {u.title}</Link>
                      <p className="mt-0.5 text-xs text-muted-foreground">{u.glh} ساعة{size.mandatory.includes(u.n) && '، إجبارية'}{grade && !byHand && '، الدرجة من قائمة معاييرك'}</p>
                    </div>
                    <div role="group" aria-label={`درجة وحدة ${u.title}`} className="flex gap-1">
                      {GRADES.map((g) => (
                        <button key={g} type="button" aria-pressed={grade === g} onClick={() => setGrade(u.id, g)}
                          className={cn('min-h-10 flex-1 whitespace-nowrap rounded-xl px-3 text-xs font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring', grade === g ? cn(bandClass(g), g === 'U' && 'ring-1 ring-foreground/40') : 'text-muted-foreground hover:bg-secondary')}>
                          {GRADE_AR[g]}
                        </button>
                      ))}
                    </div>
                  </li>
                ))}
              </ul>
            </section>
            <section aria-labelledby="pick">
              <SectionTitle id="pick">الوحدات الاختيارية</SectionTitle>
              <div className="flex flex-wrap gap-2">
                {unitsOf(level).filter((u) => !size.excluded?.includes(u.n)).map((u) => {
                  const locked = size.mandatory.includes(u.n);
                  const on = locked || progress.units.includes(u.id);
                  return (
                    <button key={u.id} type="button" aria-pressed={on} disabled={locked} onClick={() => toggleUnit(u.id)}
                      className={cn('inline-flex min-h-10 items-center gap-1.5 rounded-2xl border px-3.5 py-2 text-right text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring', on ? 'border-primary bg-accent text-accent-foreground' : 'border-border bg-card text-muted-foreground hover:border-primary/40')}>
                      {locked && <Lock className="h-3.5 w-3.5 shrink-0" aria-label="إجبارية" />}{u.n}. {u.title}
                    </button>
                  );
                })}
              </div>
            </section>
          </div>
          <Result q={size} r={result} />
        </div>
      )}
      <SourceNote level={level} />
    </PageShell>
  );
};

const pointsCount = (n: number) => (n === 1 ? 'نقطة واحدة' : n === 2 ? 'نقطتان' : `${n} ${n <= 10 ? 'نقاط' : 'نقطة'}`);
const names = (level: 2 | 3, ns: number[]) => ns.map((n) => unitById(`l${level}-${n}`)?.title).join('، ');

const Result: React.FC<{ q: Qualification; r: Outcome }> = ({ q, r }) => {
  const max = q.thresholds[q.thresholds.length - 1][1];
  const problem = r.failed === 'mandatory-u' ? 'لا تُمنح الشهادة إذا لم تُجتَز وحدة إجبارية.'
    : r.failed === 'too-many-u' ? (q.uAllowance ? `يُسمح بعدم اجتياز ${q.uAllowance} ساعة فقط من الوحدات الاختيارية في هذا الحجم.` : 'يجب اجتياز كل الوحدات في هذا الحجم.') : null;
  const plan = r.missingMandatory.length ? `تنقصك وحدة إجبارية: ${names(q.level, r.missingMandatory)}.`
    : r.glhLeft > 0 ? `اختر وحدات اختيارية بمجموع ${r.glhLeft} ساعة لتكتمل خطتك.`
    : r.glhLeft < 0 ? `وحداتك تزيد ${-r.glhLeft} ساعة على حجم الشهادة. أزل بعضها ليصحّ الحساب.` : null;
  const headline = plan ? '—' : problem ? 'لا تُمنح' : r.grade ?? (r.low === r.high ? r.low : `${r.low} ← ${r.high}`);
  return (
    <aside className="order-1 rounded-3xl border border-border bg-card p-6 shadow-sm lg:sticky lg:top-24 lg:order-2">
      <h2 className="font-black text-card-foreground">{r.grade && !problem ? 'درجتك المتوقعة' : 'درجتك حتى الآن'}</h2>
      <div aria-live="polite">
        <p className="mt-3 text-4xl font-black text-primary">{r.grade || plan || problem ? <span dir="ltr">{headline}</span> : <>من <span dir="ltr">{r.low}</span> إلى <span dir="ltr">{r.high}</span></>}</p>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          {problem ?? plan ?? (r.ungraded ? `بقي ${r.ungraded} من وحداتك بلا درجة: الأدنى إذا نجحت فيها كلها، والأعلى إذا حصلت على امتياز فيها كلها.` : `مجموع نقاطك ${r.points}.`)}
        </p>
        {r.next && <p className="mt-3 rounded-2xl bg-accent p-3 text-sm leading-relaxed text-accent-foreground">{r.ungraded > 0 && 'إذا نجحت في الباقي، '}تفصلك <b>{pointsCount(r.next.points)}</b> عن <b dir="ltr">{r.next.grade}</b>.</p>}
      </div>
      <h3 className="mb-2 mt-6 text-sm font-bold text-card-foreground">سلّم النقاط</h3>
      <ol className="flex flex-col gap-1.5">
        {[...q.thresholds].reverse().map(([g, min]) => {
          const reached = r.points >= min && !problem;
          return (
            <li key={g} className="flex items-center gap-3 text-sm">
              <b dir="ltr" className={cn('w-16 text-left', reached ? 'text-primary' : 'text-muted-foreground')}>{g}</b>
              <span aria-hidden className="h-2 flex-1 overflow-hidden rounded-full bg-secondary"><span className={cn('block h-full rounded-full', reached ? 'bg-primary' : 'bg-muted-foreground/25')} style={{ width: `${(min / max) * 100}%` }} /></span>
              <span className="w-8 text-muted-foreground">{min}</span>
            </li>
          );
        })}
      </ol>
      <p className="mt-5 border-t border-border pt-3 text-xs leading-relaxed text-muted-foreground">هذه درجة بيرسون فقط. تحويلها إلى علامة في كشف المدرسة تحدّده وزارة التربية والتعليم، فاسأل مدرستك.</p>
    </aside>
  );
};

export default GradesPage;
