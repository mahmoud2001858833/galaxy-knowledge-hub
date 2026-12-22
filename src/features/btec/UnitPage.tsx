import React from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { AlertTriangle, ArrowLeft, ArrowRight, Check, ClipboardList, FileText } from 'lucide-react';
import { SEO } from '@/components/SEO';
import { PageHeader, PageShell } from '@/components/layout/PageShell';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { gradeFromCriteria, nextGrade } from './grading';
import { useUnitContent, type UnitContent } from './content';
import { BandBars, Code, GRADE_AR, SectionTitle, SourceNote, Text, bandClass, criteriaCount } from './ui';
import { unitById, unitsOf, type BtecUnit } from './units';
import { toolsForUnit } from './unitTools';
import { doneIn, useBtecProgress } from './useBtecProgress';

const IT = '/btec/information-technology';

/** /btec/it/units/:unitId: one unit's aims and criteria in plain Arabic, an evidence checklist and a practice brief. */
const UnitPage: React.FC = () => {
  const { unitId } = useParams();
  const unit = unitById(unitId);
  return unit ? <Unit key={unit.id} unit={unit} /> : <Navigate to={IT} replace />;
};

const Unit: React.FC<{ unit: BtecUnit }> = ({ unit }) => {
  const content = useUnitContent(unit);
  const { progress, update, ready } = useBtecProgress();
  const evidence = progress.evidence[unit.id] ?? {};
  const done = doneIn(progress, unit.id);
  const levelAr = unit.level === 2 ? 'المستوى الثاني' : 'المستوى الثالث';

  const setEvidence = (change: (e: Record<string, string>) => Record<string, string>) =>
    update((p) => ({ ...p, evidence: { ...p.evidence, [unit.id]: change({ ...p.evidence[unit.id] }) } }));
  const toggle = (code: string) => setEvidence((e) => { if (code in e) delete e[code]; else e[code] = ''; return e; });
  const note = (code: string, text: string) => setEvidence((e) => { e[code] = text; return e; });

  const all = unitsOf(unit.level);
  const at = all.indexOf(unit);
  const prev = all[at - 1];
  const next = all[at + 1];
  const tools = toolsForUnit(unit.id);

  return (
    <PageShell>
      <SEO
        title={`${unit.title}: الوحدة ${unit.n} من BTEC ${levelAr} | آفاق العلم`}
        description={`معايير النجاح والجدارة والامتياز في وحدة ${unit.title} (${unit.en}) بلغة بسيطة، مع قائمة متابعة ومهمة تدريبية.`}
        canonicalUrl={`/btec/it/units/${unit.id}`}
      />
      <PageHeader
        title={unit.title}
        description={typeof content === 'object' && content ? content.summary : undefined}
        crumbs={[{ label: 'BTEC', to: '/btec' }, { label: 'تكنولوجيا المعلومات', to: IT }, { label: `${levelAr}، الوحدة ${unit.n}` }]}
      />
      <div className="-mt-4 mb-8 flex flex-wrap items-center gap-2 text-xs font-bold">
        <span dir="ltr" className="text-sm font-semibold text-muted-foreground">Unit {unit.n}: {unit.en}</span>
        <span className="rounded-full bg-secondary px-2.5 py-1 text-muted-foreground">{unit.glh} ساعة تعلّم</span>
        {unit.set && <span className="rounded-full bg-gold/20 px-2.5 py-1 text-foreground">تضع بيرسون مهمتها ويصحّحها معلمك</span>}
      </div>

      {content === 'error' ? (
        <p role="alert" className="rounded-3xl border border-border bg-card p-6 text-muted-foreground">تعذّر تحميل محتوى الوحدة. تحقّق من اتصالك ثم أعد تحميل الصفحة.</p>
      ) : !content || !ready ? (
        <Skeleton className="h-96 rounded-3xl" />
      ) : (
        <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_300px]">
          <div className="min-w-0">
            <Checklist unit={unit} content={content} evidence={evidence} onToggle={toggle} onNote={note} />
            <Practice content={content} />
          </div>
          <aside className="flex flex-col gap-4 lg:sticky lg:top-24">
            <Standing unit={unit} done={done} />
            {tools.length > 0 && (
              <nav aria-label="أدوات تساعدك في هذه الوحدة" className="rounded-3xl border border-border bg-card p-5">
                <h2 className="mb-3 font-black text-card-foreground">أدوات تساعدك</h2>
                <ul className="flex flex-col gap-1">
                  {tools.map((t) => (
                    <li key={t.to}>
                      <Link to={t.to} className="group flex items-center gap-3 rounded-2xl p-2 transition hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-accent text-accent-foreground"><t.icon className="h-4 w-4" aria-hidden /></span>
                        <span><span className="block text-sm font-bold text-card-foreground">{t.title}</span><span className="block text-xs text-muted-foreground">{t.text}</span></span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            )}
          </aside>
        </div>
      )}

      <nav aria-label="التنقل بين الوحدات" className="mt-10 grid gap-3 sm:grid-cols-2">
        {prev ? <Neighbour unit={prev} label="الوحدة السابقة" /> : <span className="hidden sm:block" />}
        {next && <Neighbour unit={next} label="الوحدة التالية" forward />}
      </nav>
      <SourceNote level={unit.level} />
    </PageShell>
  );
};

const Neighbour: React.FC<{ unit: BtecUnit; label: string; forward?: boolean }> = ({ unit, label, forward }) => (
  <Link to={`/btec/it/units/${unit.id}`} className={cn('flex items-center gap-3 rounded-2xl border border-border bg-card p-4 transition hover:border-primary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring', forward && 'flex-row-reverse text-left')}>
    {forward ? <ArrowLeft className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden /> : <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />}
    <span className="min-w-0"><span className="block text-xs text-muted-foreground">{label}</span><span className="block truncate font-bold text-card-foreground">{unit.title}</span></span>
  </Link>
);

/** Where the student stands now, and exactly which criteria the next grade still needs. */
const Standing: React.FC<{ unit: BtecUnit; done: ReadonlySet<string> }> = ({ unit, done }) => {
  const grade = gradeFromCriteria(unit.codes, done);
  const next = nextGrade(unit.codes, done);
  return (
    <section aria-label="موقعك في الوحدة" className="rounded-3xl border border-border bg-card p-5">
      <h2 className="font-black text-card-foreground">موقعك الآن</h2>
      <p aria-live="polite" className="mb-4 mt-3 flex items-center gap-3">
        <span className={cn('rounded-2xl px-4 py-2 text-lg font-black', bandClass(grade))}>{grade === 'U' ? 'قبل النجاح' : GRADE_AR[grade]}</span>
        <span className="text-sm text-muted-foreground">{done.size} من {criteriaCount(unit.codes.length)}</span>
      </p>
      <BandBars codes={unit.codes} done={done} />
      {next ? (
        <div className="mt-4">
          <p className="mb-2 text-sm text-muted-foreground">ينقصك لدرجة <b className="text-foreground">{GRADE_AR[next.grade]}</b>:</p>
          <ul className="flex flex-wrap gap-1.5">
            {next.missing.map((c) => <li key={c}><a href={`#c-${c}`} className="rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"><Code code={c} /></a></li>)}
          </ul>
        </div>
      ) : <p className="mt-4 text-sm leading-relaxed text-muted-foreground">علّمت على كل معايير الوحدة. راجع أدلتك مع معلمك قبل التسليم.</p>}
      <p className="mt-4 border-t border-border pt-3 text-xs leading-relaxed text-muted-foreground">تقدير من علاماتك أنت، ومحفوظ على هذا الجهاز فقط. معلمك هو من يقرّر الدرجة.</p>
    </section>
  );
};

/** «BC.D2» belongs to aims B and C. */
const groupTitle = (letters: string, aims: Record<string, string>) =>
  letters.length === 1 ? { head: `الهدف ${letters}`, text: aims[letters] } : { head: `الهدفان ${letters.split('').join(' و')} معًا`, text: 'معايير تُقاس على عملك في الهدفين كاملًا.' };

const Checklist: React.FC<{ unit: BtecUnit; content: UnitContent; evidence: Record<string, string>; onToggle: (c: string) => void; onNote: (c: string, t: string) => void }> = ({ unit, content, evidence, onToggle, onNote }) => {
  const groups = [...new Set(unit.codes.map((c) => c.split('.')[0]))].sort((a, b) => a[0].localeCompare(b[0]) || a.length - b.length);
  return (
    <section aria-labelledby="criteria" className="mb-12">
      <SectionTitle id="criteria">المطلوب منك</SectionTitle>
      <p className="mb-5 text-sm leading-relaxed text-muted-foreground">علّم على المعيار حين يصبح دليله جاهزًا، واكتب أين تجده: اسم الملف أو رقم الصفحة أو الدقيقة في التسجيل.</p>
      <div className="flex flex-col gap-6">
        {groups.map((g) => {
          const { head, text } = groupTitle(g, content.aims);
          return (
            <section key={g} className="overflow-hidden rounded-3xl border border-border bg-card">
              <header className="border-b border-border bg-secondary/50 px-5 py-4">
                <h3 className="font-black text-card-foreground">{head}</h3>
                <p className="mt-0.5 text-sm leading-relaxed text-muted-foreground">{text}</p>
              </header>
              <ul className="divide-y divide-border">
                {unit.codes.filter((c) => c.split('.')[0] === g).map((c) => {
                  const on = c in evidence;
                  return (
                    <li key={c} id={`c-${c}`} className="scroll-mt-24 px-5 py-4 target:bg-accent/40">
                      <label className="flex cursor-pointer items-start gap-3">
                        <input type="checkbox" checked={on} onChange={() => onToggle(c)} className="peer sr-only" />
                        <span aria-hidden className={cn('mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-lg border-2 transition peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2', on ? 'border-primary bg-primary text-primary-foreground' : 'border-muted-foreground/40')}>{on && <Check className="h-4 w-4" />}</span>
                        <Code code={c} className="mt-0.5" />
                        <span className="leading-relaxed text-card-foreground"><Text>{content.criteria[c]}</Text></span>
                      </label>
                      {on && (
                        <div className="mr-9 mt-3">
                          <Input value={evidence[c]} onChange={(e) => onNote(c, e.target.value)} maxLength={160} aria-label={`مكان دليل المعيار ${c}`} placeholder="أين الدليل؟ مثال: التقرير، صفحة 4" className="h-10 rounded-xl" />
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>
    </section>
  );
};

const Practice: React.FC<{ content: UnitContent }> = ({ content: { practice, evidence, mistakes } }) => (
  <>
    <section aria-labelledby="practice" className="mb-12">
      <SectionTitle id="practice">مهمة تدريبية</SectionTitle>
      <div className="rounded-3xl border border-border bg-card p-5 sm:p-7">
        <p className="mb-3 inline-flex items-center gap-2 rounded-full bg-gold/20 px-3 py-1 text-xs font-bold text-foreground"><ClipboardList className="h-3.5 w-3.5" aria-hidden />للتدريب فقط، وليست مهمتك الرسمية</p>
        <h3 className="text-lg font-black text-card-foreground">{practice.title}</h3>
        <p className="mt-2 leading-loose text-muted-foreground"><Text>{practice.scenario}</Text></p>
        <ol className="mt-6 flex flex-col gap-5">
          {practice.tasks.map((t, i) => (
            <li key={t.text} className="flex gap-4">
              <span aria-hidden className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-primary text-sm font-black text-primary-foreground">{i + 1}</span>
              <div>
                <p className="leading-relaxed text-card-foreground"><Text>{t.text}</Text></p>
                <p className="mt-2 flex flex-wrap gap-1.5">{t.codes.map((c) => <Code key={c} code={c} />)}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
    <div className="grid gap-8 md:grid-cols-2">
      <section aria-labelledby="evidence">
        <h2 id="evidence" className="mb-3 text-lg font-black text-foreground">أدلة يمكنك تسليمها</h2>
        <ul className="flex flex-col gap-2.5">
          {evidence.map((e) => <li key={e} className="flex gap-2.5 text-sm leading-relaxed text-muted-foreground"><FileText className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden /><span><Text>{e}</Text></span></li>)}
        </ul>
      </section>
      <section aria-labelledby="mistakes">
        <h2 id="mistakes" className="mb-3 text-lg font-black text-foreground">أخطاء تُضيّع الدرجة</h2>
        <ul className="flex flex-col gap-2.5">
          {mistakes.map((m) => <li key={m} className="flex gap-2.5 text-sm leading-relaxed text-muted-foreground"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden /><span><Text>{m}</Text></span></li>)}
        </ul>
      </section>
    </div>
  </>
);

export default UnitPage;
