import React from 'react';
import { Link } from 'react-router-dom';
import { Calculator, FileCheck2, SpellCheck2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { qualification } from './grading';
import { unitsOf } from './units';
import { BandBars, criteriaCount, GRADE_AR, SectionTitle, Segmented, SourceNote, bandClass } from './ui';
import { currentGrade, doneIn, useBtecProgress } from './useBtecProgress';

const HELPERS = [
  { to: '/btec/it/grades', icon: Calculator, title: 'حاسبة الشهادة', text: 'اختر وحداتك واعرف درجتك المتوقعة وما ينقصك للدرجة التالية' },
  { to: '/btec/it/verbs', icon: SpellCheck2, title: 'أفعال التقييم', text: 'الفرق بين «صِف» و«حلّل» و«قيّم»، مع أمثلة واختبار قصير' },
];

const RULES = [
  { t: 'الدرجات تتراكم', d: 'لا تُحتسب الجدارة قبل تحقيق كل معايير النجاح، ولا الامتياز قبل تحقيق كل معايير الجدارة.' },
  { t: 'فرصة تحسين واحدة', d: 'قد يوافق المدقق الداخلي في مدرستك على إعادة تسليم واحدة خلال 15 يوم عمل من استلام النتيجة، بشرط أن تكون قد سلّمت في الموعد.' },
  { t: 'المحاولة الجديدة بحدّ النجاح', d: 'إذا لم تنجح بعد إعادة التسليم فقد تُمنح مهمة جديدة في حالات استثنائية، وأعلى درجة فيها هي النجاح.' },
  { t: 'العمل عملك', d: 'العمل غير الأصيل لا يُقبل ولا يُمنح فرصة إعادة. استعمل الأدوات لتفهم، واكتب بنفسك، واذكر مصادرك.' },
];

/** The unit map on the IT track page: level, units with the student's progress, helpers and the rules. */
export const UnitMap: React.FC = () => {
  const { progress, update } = useBtecProgress();
  const { level } = progress;
  const size = qualification(progress.size[level] ?? '');
  const mandatory = size?.mandatory ?? [1];

  return (
    <>
      <section aria-labelledby="btec-units" className="mb-12">
        <SectionTitle id="btec-units" aside={
          <Segmented label="المستوى" value={level} onChange={(v) => update((p) => ({ ...p, level: v }))}
            options={[{ value: 2, label: 'المستوى الثاني' }, { value: 3, label: 'المستوى الثالث' }]} />
        }>وحداتك ومعاييرها</SectionTitle>
        <p className="mb-5 max-w-3xl text-sm leading-relaxed text-muted-foreground">
          {level === 2 ? 'المستوى الثاني في الصف العاشر.' : 'المستوى الثالث في الصفين الحادي عشر والثاني عشر.'}{' '}
          تختار كل مدرسة بعض هذه الوحدات، فاسأل معلمك عن وحداتك. افتح الوحدة لترى المطلوب منك بلغة بسيطة، وعلّم على كل معيار أنجزت دليله.
        </p>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {unitsOf(level).map((u) => {
            const done = doneIn(progress, u.id);
            const grade = currentGrade(progress, u);
            return (
              <li key={u.id}>
                <Link to={`/btec/it/units/${u.id}`} className="group flex h-full flex-col rounded-3xl border border-border bg-card p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  <span className="flex items-start gap-3">
                    <span className="font-brand text-3xl font-black leading-none text-primary">{u.n}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-black leading-snug text-card-foreground">{u.title}</span>
                      <span className="mt-1 block text-xs leading-snug text-muted-foreground" dir="ltr" style={{ textAlign: 'right' }}>{u.en}</span>
                    </span>
                    {grade && <span className={cn('shrink-0 rounded-full px-2.5 py-1 text-xs font-bold', bandClass(grade))}>{GRADE_AR[grade]}</span>}
                  </span>
                  <span className="mb-4 mt-3 flex flex-wrap gap-1.5 text-[11px] font-bold">
                    <span className="rounded-full bg-secondary px-2 py-0.5 text-muted-foreground">{u.glh} ساعة</span>
                    {mandatory.includes(u.n) && <span className="rounded-full bg-accent px-2 py-0.5 text-accent-foreground">إجبارية</span>}
                    {u.set && <span className="rounded-full bg-gold/20 px-2 py-0.5 text-foreground">مهمتها من بيرسون</span>}
                  </span>
                  <span className="mt-auto block">
                    <BandBars codes={u.codes} done={done} />
                    <span className="mt-2 block text-xs text-muted-foreground">{done.size > 0 && `${done.size} من `}{criteriaCount(u.codes.length)}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-label="أدوات الدرجات" className="mb-12 grid gap-3 md:grid-cols-2">
        {HELPERS.map((h) => (
          <Link key={h.to} to={h.to} className="group flex items-center gap-4 rounded-3xl border border-border bg-card p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-accent text-accent-foreground transition-colors group-hover:bg-primary group-hover:text-primary-foreground"><h.icon className="h-6 w-6" aria-hidden /></span>
            <span><span className="block font-black text-card-foreground">{h.title}</span><span className="mt-0.5 block text-sm leading-relaxed text-muted-foreground">{h.text}</span></span>
          </Link>
        ))}
      </section>

      <section aria-labelledby="btec-rules" className="mb-12">
        <SectionTitle id="btec-rules">قواعد تحفظ درجتك</SectionTitle>
        <ul className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
          {RULES.map((r) => (
            <li key={r.t} className="flex gap-3">
              <FileCheck2 className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden />
              <span><b className="block text-foreground">{r.t}</b><span className="mt-0.5 block text-sm leading-relaxed text-muted-foreground">{r.d}</span></span>
            </li>
          ))}
        </ul>
        <SourceNote level={level} />
      </section>
    </>
  );
};
