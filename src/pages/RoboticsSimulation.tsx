import React, { lazy, Suspense, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Blocks, Brain, CheckCircle2, ChevronLeft, Cog, Cpu, Eye, Loader2, Radar, RotateCcw, XCircle, type LucideIcon } from 'lucide-react';
import { PageShell } from '@/components/layout/PageShell';
import { SEO } from '@/components/SEO';
import { SubjectArt } from '@/components/subjects/SubjectArt';
import { cn } from '@/lib/utils';

const ProgramLab = lazy(() => import('@/features/robotLab/ProgramLab').then((m) => ({ default: m.ProgramLab })));
const SensorLab = lazy(() => import('@/features/robotLab/SensorLab').then((m) => ({ default: m.SensorLab })));
const ArmLab = lazy(() => import('@/features/robotLab/ArmLab').then((m) => ({ default: m.ArmLab })));

/**
 * /robotics/simulation: «محاكاة الروبوت». Three labs (block programming with missions, sensors and autonomous
 * driving, a robot arm with forward/inverse kinematics), the sense–think–act idea, and a short quiz.
 */

type LabId = 'program' | 'sensors' | 'arm';
const LABS: { id: LabId; icon: LucideIcon; title: string; text: string }[] = [
  { id: 'program', icon: Blocks, title: 'برمج الروبوت', text: '٦ مهمات بالمكعبات، من أول خطوة للمتاهة الذكية' },
  { id: 'sensors', icon: Radar, title: 'الحساسات والقيادة الذاتية', text: 'تجنّب العوائق، تتبّع الخط، والقيادة اليدوية' },
  { id: 'arm', icon: Cog, title: 'الذراع الآلية', text: 'حرّك المفاصل، انقر على هدف، وانقل المكعبات' },
];

const LOOP: { icon: LucideIcon; title: string; text: string }[] = [
  { icon: Eye, title: 'يحسّ', text: 'الحساسات بتقيس: المسافة، الضوء، اللمس، الخط تحت العجلات.' },
  { icon: Brain, title: 'يفكّر', text: 'المتحكم (البرنامج) بيقارن القراءات بالقواعد وبيقرر شو يعمل.' },
  { icon: Cpu, title: 'يتحرك', text: 'المحركات بتنفّذ: عجلات، مفاصل، قابض. وبعدين بيرجع يحسّ من جديد.' },
];

interface Q { q: string; options: string[]; answer: number; why: string }
const QUESTIONS: Q[] = [
  { q: 'روبوت بعجلين، العجل اليسار أسرع من اليمين. لوين بيلف؟', options: ['لليسار', 'لليمين', 'بيمشي دغري', 'بيرجع لورا'], answer: 1, why: 'الجهة الأسرع بتسبق، فالروبوت بيلف عكسها: لليمين.' },
  { q: 'أي حساس بيستعمله روبوت تتبّع الخط عادةً؟', options: ['حساس حرارة', 'حساس أشعة تحت حمراء', 'ميكروفون', 'حساس رطوبة'], answer: 1, why: 'الخط الأسود بيمتص الأشعة والأرض البيضاء بتعكسها، فالحساس بيفرّق بينهم.' },
  { q: 'شو فايدة مكعب «كرّر»؟', options: ['بيسرّع الروبوت', 'بيختصر الأوامر المتشابهة', 'بيوقف الروبوت', 'بيشحن البطارية'], answer: 1, why: 'بدل ما تكتب نفس الأمر ٨ مرات، بتكتبه مرة وبتحدد عدد التكرار.' },
  { q: 'الحركة العكسية (Inverse Kinematics) هي:', options: ['نحسب مكان رأس الذراع من الزوايا', 'نحسب الزوايا اللازمة لنوصل لنقطة', 'نرجّع الذراع لمكانها', 'نعكس اتجاه المحرك'], answer: 1, why: 'بنعرف وين بدنا نوصل، والمعادلات بتطلّع زاوية كل مفصل.' },
  { q: 'حساس الموجات فوق الصوتية بيقيس المسافة عن طريق:', options: ['لون الجسم', 'زمن رجوع الصدى', 'وزن الجسم', 'درجة الحرارة'], answer: 1, why: 'بيبعت موجة صوتية وبيحسب الزمن لحد ما يرجع صداها: المسافة = السرعة × الزمن ÷ ٢.' },
  { q: 'بالمهمة السادسة، ليش البرنامج بيشتغل مع إنه الروبوت ما بيعرف الطريق؟', options: ['لأنه حفظ المتاهة', 'لأنه بيقرر بكل خطوة من قراءة الحساس', 'لأنه بيمشي عشوائي', 'لأنه أسرع'], answer: 1, why: 'هاد الفرق بين برنامج ثابت وروبوت ذكي: القرار بيتغير حسب اللي بيحسّه.' },
  { q: 'أي ترتيب صحيح لدورة عمل الروبوت؟', options: ['يتحرك ← يحسّ ← يفكّر', 'يحسّ ← يفكّر ← يتحرك', 'يفكّر ← يتحرك ← يحسّ', 'يحسّ ← يتحرك ← يفكّر'], answer: 1, why: 'الحساسات أول، بعدين القرار، بعدين الحركة، وبتتكرر الدورة باستمرار.' },
];

const Quiz: React.FC = () => {
  const [seed, setSeed] = useState(0);
  const qs = useMemo(() => [...QUESTIONS].sort(() => Math.random() - 0.5).slice(0, 5), [seed]); // eslint-disable-line react-hooks/exhaustive-deps
  const [picked, setPicked] = useState<Record<number, number>>({});
  const done = Object.keys(picked).length === qs.length;
  const score = qs.reduce((s, q, i) => s + (picked[i] === q.answer ? 1 : 0), 0);
  return (
    <div className="space-y-3">
      {qs.map((q, i) => (
        <fieldset key={`${seed}-${q.q}`} className="rounded-3xl border border-border bg-card p-4 shadow-sm">
          <legend className="sr-only">سؤال {i + 1}</legend>
          <p className="mb-3 font-bold text-card-foreground">{i + 1}. {q.q}</p>
          <div className="grid gap-2 sm:grid-cols-2">
            {q.options.map((o, j) => {
              const chosen = picked[i] === j;
              const show = picked[i] !== undefined;
              return (
                <button key={o} type="button" disabled={show} onClick={() => setPicked((p) => ({ ...p, [i]: j }))}
                  className={cn('rounded-2xl border px-3 py-2 text-start text-sm font-semibold transition',
                    !show && 'border-border hover:border-primary/40',
                    show && j === q.answer && 'border-success bg-success/10 text-success',
                    show && chosen && j !== q.answer && 'border-destructive bg-destructive/10 text-destructive',
                    show && !chosen && j !== q.answer && 'border-border opacity-60')}>
                  {o}
                </button>
              );
            })}
          </div>
          {picked[i] !== undefined && (
            <p className="mt-2 flex items-start gap-1.5 text-sm text-muted-foreground">
              {picked[i] === q.answer ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" /> : <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />}
              {q.why}
            </p>
          )}
        </fieldset>
      ))}
      {done && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-primary/10 p-4">
          <p className="font-black text-foreground">نتيجتك: {score} من {qs.length} {score === qs.length ? '🏆' : ''}</p>
          <button type="button" onClick={() => { setPicked({}); setSeed((s) => s + 1); }} className="inline-flex items-center gap-1.5 rounded-2xl bg-primary px-4 py-2 text-sm font-bold text-primary-foreground">
            <RotateCcw className="h-4 w-4" /> أسئلة جديدة
          </button>
        </div>
      )}
    </div>
  );
};

const RoboticsSimulation: React.FC = () => {
  const [params, setParams] = useSearchParams();
  const lab = (LABS.find((l) => l.id === params.get('lab'))?.id ?? 'program') as LabId;
  const setLab = (id: LabId) => setParams((p) => { const n = new URLSearchParams(p); n.set('lab', id); return n; }, { replace: true });

  return (
    <PageShell className="max-w-[1400px]">
      <SEO
        title="محاكاة الروبوت: برمجة بالمكعبات وحساسات وذراع آلية | آفاق العلم"
        description="مختبر روبوتات تفاعلي بالعربي: برمج روبوتاً بالمكعبات عبر ٦ مهمات، شغّل حساسات المسافة وتتبّع الخط، وحرّك ذراعاً آلية بالحركة الأمامية والعكسية."
        keywords="محاكاة روبوت, برمجة الروبوت بالمكعبات, روبوت تتبع الخط, تجنب العوائق, الذراع الآلية, الحركة العكسية, آفاق العلم"
        canonicalUrl="/robotics/simulation"
      />

      <section className="afaq-on-color relative mb-8 overflow-hidden rounded-[2.5rem] px-6 py-9 text-white sm:px-12 sm:py-12"
        style={{ background: 'linear-gradient(120deg, hsl(var(--brand-to)), hsl(var(--brand-from)))' }}>
        <span aria-hidden className="pointer-events-none absolute inset-0 [mask-image:linear-gradient(to_left,black,transparent_80%)]">
          <span className="afaq-mosaic afaq-mosaic-light block h-full w-full" />
        </span>
        <SubjectArt kind="robotArm" className="pointer-events-none absolute -bottom-6 left-2 hidden h-56 w-56 text-white/80 sm:block" />
        <div className="relative max-w-2xl">
          <nav aria-label="مسار الصفحة" className="mb-5 flex flex-wrap items-center gap-1.5 text-xs text-white/80">
            <Link to="/" className="hover:text-white">الرئيسية</Link>
            <ChevronLeft className="h-3 w-3" aria-hidden />
            <Link to="/ai" className="hover:text-white">الذكاء الاصطناعي</Link>
            <ChevronLeft className="h-3 w-3" aria-hidden />
            <Link to="/robotics" className="hover:text-white">الروبوتات</Link>
            <ChevronLeft className="h-3 w-3" aria-hidden />
            <span className="text-white">محاكاة الروبوت</span>
          </nav>
          <h1 className="text-4xl font-black leading-tight sm:text-5xl">مختبر الروبوت</h1>
          <p className="mt-3 text-base leading-relaxed text-white/90 sm:text-lg">برمج روبوتك، شغّل حساساته، وحرّك ذراعه. كل اللي بتتعلمه هون هو نفسه اللي بيشغّل روبوتات المصانع والمسابقات.</p>
        </div>
      </section>

      <div className="mb-6 grid gap-3 sm:grid-cols-3" role="tablist" aria-label="المختبرات">
        {LABS.map((l) => (
          <button key={l.id} type="button" role="tab" aria-selected={lab === l.id} onClick={() => setLab(l.id)}
            className={cn('group flex items-center gap-3 rounded-3xl border p-4 text-start transition',
              lab === l.id ? 'afaq-on-color border-transparent bg-gradient-to-br from-brand-from to-brand-to text-white shadow-lg' : 'border-border bg-card hover:-translate-y-0.5 hover:border-primary/40')}>
            <span className={cn('grid h-11 w-11 shrink-0 place-items-center rounded-2xl', lab === l.id ? 'bg-white/20' : 'bg-primary/10 text-primary')}><l.icon className="h-5 w-5" /></span>
            <span>
              <span className="block font-black">{l.title}</span>
              <span className={cn('block text-xs', lab === l.id ? 'text-white/85' : 'text-muted-foreground')}>{l.text}</span>
            </span>
          </button>
        ))}
      </div>

      <Suspense fallback={<div className="grid h-80 place-items-center"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>}>
        <div role="tabpanel" key={lab} className="afaq-panel-in">
          {lab === 'program' && <ProgramLab />}
          {lab === 'sensors' && <SensorLab />}
          {lab === 'arm' && <ArmLab />}
        </div>
      </Suspense>

      <section className="mt-12">
        <h2 className="mb-4 text-xl font-black">كيف بيفكّر الروبوت؟</h2>
        <ol className="grid gap-3 md:grid-cols-3">
          {LOOP.map((s, i) => (
            <li key={s.title} className="flex gap-4 rounded-3xl border border-border bg-card p-5 shadow-sm">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-brand-from to-brand-to text-primary-foreground"><s.icon className="h-6 w-6" /></span>
              <span>
                <span className="block font-black text-card-foreground">{i + 1}. {s.title}</span>
                <span className="mt-1 block text-sm leading-relaxed text-muted-foreground">{s.text}</span>
              </span>
            </li>
          ))}
        </ol>
      </section>

      <section className="mt-12">
        <h2 className="mb-4 text-xl font-black">اختبر فهمك</h2>
        <Quiz />
      </section>
    </PageShell>
  );
};

export default RoboticsSimulation;
