import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Accessibility, BookOpenCheck, Brain, ChevronLeft, Ear, Eye, GraduationCap, HandHeart, Hand, HeartPulse, Scale, School,
  ShieldCheck, Sparkles, Stethoscope, Users, type LucideIcon,
} from 'lucide-react';
import { PageShell } from '@/components/layout/PageShell';
import { SEO } from '@/components/SEO';
import { SupportBand } from '@/components/projects/SupportBand';
import { cn } from '@/lib/utils';

/**
 * /projects/damij: an intro-only page for «دامج» (inclusive education for students with disabilities).
 * Deliberately shows the idea and goals only; none of the Damij platform itself is linked from here.
 */

const GROUPS: { icon: LucideIcon; title: string; text: string }[] = [
  { icon: Brain, title: 'اضطراب طيف التوحد', text: 'جداول بصرية وقصص اجتماعية وروتين يومي واضح يخفف القلق ويساعد على التواصل.' },
  { icon: Sparkles, title: 'فرط الحركة وتشتت الانتباه', text: 'مهام قصيرة بمؤقتات ومكافآت فورية، وبيئة تعلم أهدأ تساعد على التركيز.' },
  { icon: Hand, title: 'الصمّ وضعاف السمع', text: 'ترجمة بلغة الإشارة الأردنية، وقاموس إشارات، ودروس مرئية مع نصوص.' },
  { icon: Eye, title: 'المكفوفون وضعاف البصر', text: 'برايل رقمي، وقراءة صوتية، ووصف ذكي للصور والمحيط.' },
  { icon: Ear, title: 'صعوبات التعلم', text: 'قراءة مساندة، وخطوط وأحجام قابلة للتعديل، وتمارين متدرجة لكل طالب.' },
  { icon: Accessibility, title: 'الإعاقات الحركية', text: 'تحكم بالصوت ولوحة مفاتيح مبسطة، وكل زر يوصله الطالب بسهولة.' },
];

const GOALS = [
  { n: '٠١', title: 'كل طالب بصف واحد', text: 'نعطي الطالب من أصحاب الهمم أدوات تخليه يتعلم مع زملائه بنفس الصف، مش بمعزل عنهم.' },
  { n: '٠٢', title: 'المعلم مش لحاله', text: 'أدوات جاهزة للمعلم لتكييف الدرس والواجب والامتحان حسب احتياج كل طالب، بدون تعقيد.' },
  { n: '٠٣', title: 'الأهل شركاء', text: 'متابعة يومية لتقدم الطفل ونصائح عملية بالبيت، بلغة بسيطة وواضحة.' },
  { n: '٠٤', title: 'علم موثوق', text: 'كل أداة مبنية على مراجع علمية معتمدة، وللدعم مش للتشخيص: القرار دايماً للمختص.' },
];

const PRINCIPLES: { icon: LucideIcon; title: string; text: string }[] = [
  { icon: Accessibility, title: 'تصميم شامل', text: 'كل واجهة بتتكيف مع القدرات الحسية والحركية والإدراكية من أول لحظة.' },
  { icon: Stethoscope, title: 'مرجعية علمية', text: 'مبنية على معايير معترف فيها عالمياً، مع مصادر واضحة.' },
  { icon: HeartPulse, title: 'احترام الإنسان', text: 'لغة محايدة وصور لائقة، والتركيز على قدرات الطالب مش على إعاقته.' },
  { icon: ShieldCheck, title: 'خصوصية أولاً', text: 'بيانات الأطفال محمية، وما بتطلع إلا لمين لازم يشوفها.' },
];

const AUDIENCE: { icon: LucideIcon; title: string }[] = [
  { icon: GraduationCap, title: 'الطلاب' }, { icon: School, title: 'المعلمون' }, { icon: Users, title: 'الأهل' },
  { icon: Stethoscope, title: 'الأخصائيون' }, { icon: Scale, title: 'المدارس الدامجة' }, { icon: BookOpenCheck, title: 'الباحثون' },
];

const DamijIntro: React.FC = () => {
  const [g, setG] = useState(0);
  const G = GROUPS[g];
  return (
    <PageShell className="flex flex-col gap-16 sm:gap-20">
      <SEO
        title="دامج: تعليم دامج لأصحاب الهمم | مشاريع آفاق العلم المستقبلية"
        description="دامج مشروع مستقبلي من آفاق العلم لتعليم دامج لأصحاب الهمم في المدارس الأردنية: التوحد، فرط الحركة، لغة الإشارة، البرايل وضعف البصر. تعرّف على أهدافه وادعمه."
        keywords="دامج, التعليم الدامج, أصحاب الهمم, التوحد, لغة الإشارة الأردنية, برايل, آفاق العلم"
        canonicalUrl="/projects/damij"
      />

      {/* hero */}
      <section className="afaq-on-color relative overflow-hidden rounded-[2.5rem] px-6 py-12 text-white sm:px-12 sm:py-20"
        style={{ background: 'linear-gradient(125deg, hsl(var(--chart-4)), hsl(var(--brand-from)) 55%, hsl(var(--brand-to)))' }}>
        <span aria-hidden className="pointer-events-none absolute inset-0 [mask-image:linear-gradient(to_left,black,transparent_85%)]">
          <span className="afaq-mosaic afaq-mosaic-light block h-full w-full" />
        </span>
        <HandHeart aria-hidden className="afaq-art-float pointer-events-none absolute -bottom-12 -left-8 h-80 w-80 -rotate-12 text-white/15" />
        <div className="relative max-w-2xl">
          <nav aria-label="مسار الصفحة" className="mb-6 flex items-center gap-1.5 text-xs text-white/80">
            <Link to="/" className="hover:text-white">الرئيسية</Link><ChevronLeft className="h-3 w-3" aria-hidden />
            <span>مشاريع مستقبلية</span><ChevronLeft className="h-3 w-3" aria-hidden /><span className="text-white">دامج</span>
          </nav>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-bold ring-1 ring-white/30"><Sparkles className="h-3.5 w-3.5" /> مشروع مستقبلي</span>
          <h1 className="mt-4 font-brand text-6xl font-black leading-none sm:text-8xl">دامج</h1>
          <p className="mt-4 text-xl font-bold text-white/95 sm:text-2xl">تعليم بيتسع للكل</p>
          <p className="mt-3 text-base leading-relaxed text-white/90 sm:text-lg">
            منصة بنحلم فيها تخلي كل طالب من أصحاب الهمم بالأردن يتعلم بصفه ومع زملائه، بأدوات بتفهم احتياجه وبتحترم قدراته.
          </p>
        </div>
      </section>

      {/* why */}
      <section className="grid items-center gap-8 lg:grid-cols-2">
        <div>
          <p className="font-brand text-sm font-black text-primary">ليش دامج؟</p>
          <h2 className="mt-2 text-3xl font-black leading-tight sm:text-4xl">طالب مختلف، مش طالب أقل</h2>
          <p className="mt-4 text-base leading-relaxed text-muted-foreground">
            آلاف الطلاب بالأردن عندهم احتياجات تعلم مختلفة، وكثير منهم ما بلاقي أداة بالعربي بتناسبه. المعلم بيحاول لحاله، والأهل ما بعرفوا من وين يبدأوا.
            دامج فكرته بسيطة: نجمع الأدوات اللي بتساعد هالطلاب بمكان واحد، بالعربي، ومبنية على العلم.
          </p>
        </div>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {AUDIENCE.map((a, i) => (
            <li key={a.title} className="afaq-panel-in flex flex-col items-center gap-2 rounded-3xl border border-border bg-card p-4 text-center shadow-sm" style={{ animationDelay: `${i * 60}ms` }}>
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-primary/10 text-primary"><a.icon className="h-6 w-6" /></span>
              <span className="text-sm font-bold">{a.title}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* groups: interactive */}
      <section>
        <div className="mb-6 text-center">
          <p className="font-brand text-sm font-black text-primary">لمين؟</p>
          <h2 className="mt-2 text-3xl font-black sm:text-4xl">ست فئات، ست احتياجات</h2>
        </div>
        <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-2" role="tablist" aria-label="الفئات">
            {GROUPS.map((x, i) => (
              <button key={x.title} type="button" role="tab" aria-selected={g === i} onClick={() => setG(i)}
                className={cn('flex items-center gap-2 rounded-2xl border p-3 text-start text-sm font-bold transition',
                  g === i ? 'border-primary bg-primary text-primary-foreground shadow' : 'border-border bg-card hover:border-primary/40')}>
                <x.icon className="h-5 w-5 shrink-0" /><span>{x.title}</span>
              </button>
            ))}
          </div>
          <div key={g} role="tabpanel" className="afaq-panel-in relative overflow-hidden rounded-[2rem] border border-border bg-card p-8 shadow-sm">
            <G.icon aria-hidden className="absolute -left-6 -top-6 h-40 w-40 text-primary/10" />
            <span className="relative grid h-16 w-16 place-items-center rounded-3xl bg-gradient-to-br from-brand-from to-brand-to text-primary-foreground shadow-lg"><G.icon className="h-8 w-8" /></span>
            <h3 className="relative mt-5 text-2xl font-black">{G.title}</h3>
            <p className="relative mt-2 text-base leading-relaxed text-muted-foreground">{G.text}</p>
          </div>
        </div>
      </section>

      {/* goals */}
      <section>
        <div className="mb-6 text-center">
          <p className="font-brand text-sm font-black text-primary">أهدافنا</p>
          <h2 className="mt-2 text-3xl font-black sm:text-4xl">شو بدنا نحقق؟</h2>
        </div>
        <ol className="grid gap-4 md:grid-cols-2">
          {GOALS.map((x) => (
            <li key={x.n} className="flex gap-4 rounded-3xl border border-border bg-card p-6 shadow-sm">
              <span className="font-brand text-4xl font-black leading-none text-primary/30">{x.n}</span>
              <span><span className="block text-lg font-black">{x.title}</span><span className="mt-1 block text-sm leading-relaxed text-muted-foreground">{x.text}</span></span>
            </li>
          ))}
        </ol>
      </section>

      {/* principles */}
      <section className="rounded-[2.5rem] border border-border bg-secondary/40 p-6 sm:p-10">
        <h2 className="mb-6 text-center text-2xl font-black sm:text-3xl">المبادئ اللي ما منتنازل عنها</h2>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PRINCIPLES.map((p) => (
            <li key={p.title} className="rounded-3xl bg-card p-5 shadow-sm">
              <p.icon className="h-7 w-7 text-primary" />
              <p className="mt-3 font-black">{p.title}</p>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{p.text}</p>
            </li>
          ))}
        </ul>
      </section>

      <SupportBand project="دامج" />
    </PageShell>
  );
};

export default DamijIntro;
