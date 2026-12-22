import React, { useState } from 'react';
import { SpellCheck2 } from 'lucide-react';
import { SEO } from '@/components/SEO';
import { PageHeader, PageShell } from '@/components/layout/PageShell';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { GRADE_AR, SectionTitle, bandClass } from './ui';
import { VERBS, VERB_CHOICES, VERB_QUIZ, type Verb } from './verbs';

const GROUPS: { band: Verb['band']; title: string; text: string }[] = [
  { band: 'P', title: 'أفعال يكثر ورودها في معايير النجاح', text: 'تُظهر أنك تعرف الموضوع وتفهمه.' },
  { band: 'M', title: 'أفعال يكثر ورودها في معايير الجدارة', text: 'تُظهر أنك تربط وتوازن وتختار بسبب.' },
  { band: 'D', title: 'فعل الامتياز', text: 'تُظهر أنك تصدر حكمًا مدعومًا بالأدلة.' },
  { band: 'any', title: 'أفعال العمل التطبيقي', text: 'ترد في كل الدرجات، ويختلف المطلوب في الجودة والاكتمال.' },
];

/** /btec/it/verbs: what each assessment verb asks for, one running example, and a short quiz. */
const VerbsPage: React.FC = () => (
  <PageShell>
    <SEO title="أفعال التقييم في BTEC: صِف واشرح وحلّل وقيّم | آفاق العلم" canonicalUrl="/btec/it/verbs"
      description="ما الفرق بين صِف واشرح وحلّل وقيّم في مهمات BTEC؟ شرح مبسّط لكل فعل مع المثال نفسه في كل مستوى، واختبار قصير للتدريب." />
    <PageHeader title="أفعال التقييم" icon={SpellCheck2} crumbs={[{ label: 'BTEC', to: '/btec' }, { label: 'تكنولوجيا المعلومات', to: '/btec/information-technology' }, { label: 'أفعال التقييم' }]}
      description="أول كلمة في المعيار تحدّد شكل جوابك. كل الأمثلة هنا عن موضوع واحد، كلمات المرور في مختبر المدرسة، لترى كيف يتغيّر الجواب بتغيّر الفعل." />
    {GROUPS.map((g) => (
      <section key={g.band} className="mb-10">
        <SectionTitle aside={g.band !== 'any' && <span className={cn('rounded-full px-3 py-1 text-xs font-bold', bandClass(g.band))}>{GRADE_AR[g.band]}</span>}>{g.title}</SectionTitle>
        <p className="mb-4 text-sm text-muted-foreground">{g.text}</p>
        <dl className="divide-y divide-border rounded-3xl border border-border bg-card">
          {VERBS.filter((v) => v.band === g.band).map((v) => (
            <div key={v.en} className="grid gap-2 p-5 md:grid-cols-[150px_1fr_1.3fr] md:gap-6">
              <dt><span className="block text-xl font-black text-card-foreground">{v.ar}</span><span dir="ltr" className="block text-right text-xs text-muted-foreground">{v.en}</span></dt>
              <dd className="leading-relaxed text-card-foreground">{v.asks}</dd>
              <dd className="rounded-2xl bg-secondary/60 p-3 text-sm leading-relaxed text-muted-foreground"><b className="text-foreground">مثال: </b>{v.example}</dd>
            </div>
          ))}
        </dl>
      </section>
    ))}
    <Quiz />
  </PageShell>
);

const Quiz: React.FC = () => {
  const [at, setAt] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const q = VERB_QUIZ[at];
  const pick = (c: string) => { if (picked) return; setPicked(c); if (c === q.answer) setScore((s) => s + 1); };
  const next = () => { setAt(at + 1); setPicked(null); };
  const restart = () => { setAt(0); setPicked(null); setScore(0); };
  return (
    <section aria-labelledby="quiz" className="mb-6">
      <SectionTitle id="quiz" aside={q && <span className="text-sm text-muted-foreground">{at + 1} من {VERB_QUIZ.length}</span>}>اختبر نفسك</SectionTitle>
      <div className="rounded-3xl border border-border bg-card p-5 sm:p-8">
        {q ? (
          <>
            <p className="text-sm text-muted-foreground">أي فعل يحقّقه هذا الجواب؟ اختر الأعلى.</p>
            <blockquote className="my-5 max-w-3xl text-lg font-semibold leading-loose text-card-foreground">«{q.text}»</blockquote>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {VERB_CHOICES.map((c) => (
                <button key={c} type="button" onClick={() => pick(c)} aria-disabled={!!picked}
                  className={cn('min-h-12 rounded-2xl border text-base font-black transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    !picked ? 'border-border bg-background text-foreground hover:border-primary' : c === q.answer ? 'border-primary bg-primary text-primary-foreground' : c === picked ? 'border-destructive bg-background text-destructive' : 'border-border bg-background text-muted-foreground')}>{c}</button>
              ))}
            </div>
            <div aria-live="polite">
              {picked && (
                <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
                  <p className="leading-relaxed text-muted-foreground"><b className="text-foreground">{picked === q.answer ? 'صحيح. ' : `الجواب: ${q.answer}. `}</b>{q.why}</p>
                  <Button onClick={next} className="rounded-2xl">{at + 1 < VERB_QUIZ.length ? 'السؤال التالي' : 'النتيجة'}</Button>
                </div>
              )}
            </div>
          </>
        ) : (
          <div aria-live="polite" className="flex flex-wrap items-center justify-between gap-4">
            <p className="text-lg text-card-foreground">أجبت عن <b className="text-primary">{score}</b> من {VERB_QUIZ.length} إجابة صحيحة. {score >= 7 ? 'أنت تميّز بين الأفعال جيدًا.' : 'راجع الأمثلة أعلاه ثم أعد المحاولة.'}</p>
            <Button onClick={restart} variant="outline" className="rounded-2xl">أعد الاختبار</Button>
          </div>
        )}
      </div>
    </section>
  );
};

export default VerbsPage;
