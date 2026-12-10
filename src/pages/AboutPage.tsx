import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft, BookMarked, Bot, ChevronLeft, Clapperboard, Compass, ExternalLink, FlaskConical, GraduationCap, HeartHandshake,
  Library, Mail, Phone, School, ShieldCheck, Sparkles, Target, Users, type LucideIcon,
} from 'lucide-react';
import { PageShell } from '@/components/layout/PageShell';
import { SEO } from '@/components/SEO';
import { CONNECTED_PLATFORMS, HOME_FUTURE_PROJECTS, HOME_SECTIONS } from '@/config/platformSections';
import { PLATFORM_VIDEOS } from '@/components/videos/PlatformVideosModal';
import { SUPPORT_PHONE } from '@/components/projects/SupportBand';
import { cn } from '@/lib/utils';

/** /about «من نحن»: who we are, the two platform films, our goal, what's inside, our sources and how to reach us. */

const VALUES: { icon: LucideIcon; title: string; text: string }[] = [
  { icon: BookMarked, title: 'من كتابك', text: 'المساعد والامتحانات والتجارب مربوطة بكتب المنهاج الأردني، مش بمعلومات عامة من الإنترنت.' },
  { icon: FlaskConical, title: 'تتعلم بإيدك', text: 'محاكاة وتجارب وألغاز وتحديات، لأن اللي بتجربه بتفهمه وبتتذكره.' },
  { icon: Users, title: 'الكل شريك', text: 'الطالب والمعلم والأهل على نفس المنصة، كل واحد بمساحته وصلاحياته.' },
  { icon: ShieldCheck, title: 'خصوصية وأمان', text: 'بيانات الطلاب محمية، والذكاء الاصطناعي مساعد مش بديل عن المعلم.' },
];

const AUDIENCE: { icon: LucideIcon; title: string; text: string }[] = [
  { icon: GraduationCap, title: 'الطالب', text: 'من الصفوف الأساسية للتوجيهي وBTEC: يفهم الدرس، يتدرب، يراجع، ويجرّب العلوم.' },
  { icon: School, title: 'المعلم', text: 'امتحانات بنمط الوزارة، متابعة الصف، مبارزات بين الشعب، وصور الحصص.' },
  { icon: HeartHandshake, title: 'ولي الأمر', text: 'متابعة الواجبات والملاحظات وتقدّم ابنه أسبوعياً.' },
];

const SOURCES: { icon: LucideIcon; title: string; text: string; href?: string }[] = [
  { icon: BookMarked, title: 'كتب المنهاج الأردني', text: 'الكتب المدرسية المعتمدة من وزارة التربية والتعليم هي المرجع الأول للمساعد الأردني وبنوك الأسئلة وتجارب المختبر.' },
  { icon: GraduationCap, title: 'مسارات BTEC في الأردن', text: 'معلومات المسارات من شراكة وزارة التربية مع Pearson كما نشرتها وكالة الأنباء الأردنية (بترا).', href: 'https://qualifications.pearson.com/en/campaigns/btec-in-jordan.html' },
  { icon: Library, title: 'مراجع علمية للمحاكاة', text: 'كل محاكاة مبنية على قوانين ومعادلات من الكتب الجامعية والمراجع العلمية، والمعادلات ظاهرة للطالب.' },
  { icon: Bot, title: 'الذكاء الاصطناعي بحدود', text: 'نماذج لغوية عبر بوابة آمنة على خوادمنا، مقيّدة بنصوص الكتاب، مع حدود استخدام يومية. الأرقام والعلامات بتنحسب بالكود مش بالذكاء الاصطناعي.' },
];

const AboutPage: React.FC = () => {
  const [film, setFilm] = useState(0);
  const V = PLATFORM_VIDEOS[film];
  return (
    <PageShell className="flex flex-col gap-16 sm:gap-20">
      <SEO
        title="من نحن | آفاق العلم: منصة تعليمية أردنية تفاعلية"
        description="تعرّف على آفاق العلم: منصة تعليمية أردنية للطالب والمعلم وولي الأمر. شاهد الفيلم الرسمي وفيلم الزيارة الميدانية، واعرف أهدافنا ومصادرنا وكيف تتواصل معنا."
        keywords="من نحن, آفاق العلم, منصة تعليمية أردنية, المنهاج الأردني, عن المنصة"
        canonicalUrl="/about"
      />

      {/* hero */}
      <section className="afaq-on-color relative overflow-hidden rounded-[2.5rem] px-6 py-12 text-white sm:px-12 sm:py-16"
        style={{ background: 'linear-gradient(120deg, hsl(var(--brand-from)), hsl(var(--brand-to)))' }}>
        <span aria-hidden className="pointer-events-none absolute inset-0 [mask-image:linear-gradient(to_left,black,transparent_85%)]">
          <span className="afaq-mosaic afaq-mosaic-light block h-full w-full" />
        </span>
        <img src="/brand/afaq/logo-nav@2x.webp" alt="" aria-hidden className="afaq-art-float pointer-events-none absolute -bottom-6 -left-4 h-64 w-auto opacity-15" />
        <div className="relative max-w-2xl">
          <nav aria-label="مسار الصفحة" className="mb-6 flex items-center gap-1.5 text-xs text-white/80">
            <Link to="/" className="hover:text-white">الرئيسية</Link><ChevronLeft className="h-3 w-3" aria-hidden /><span className="text-white">من نحن</span>
          </nav>
          <h1 className="font-brand text-5xl font-black leading-tight sm:text-7xl">آفاق العلم</h1>
          <p className="mt-3 text-xl font-bold text-white/95 sm:text-2xl">منصة تعليمية أردنية ذكية للطالب والمعلم والمدرسة</p>
          <p className="mt-3 text-base leading-relaxed text-white/90 sm:text-lg">
            بنساعد الطالب يتعلم المنهاج الأردني بفهم، وبنساعد المعلم يبني امتحاناته ويتابع صفه، وبنقرّب العلوم بمختبرات تفاعلية.
          </p>
          <a href="#films" className="mt-6 inline-flex items-center gap-2 rounded-2xl bg-white/20 px-5 py-2.5 font-bold ring-1 ring-white/30 transition hover:bg-white/30">
            <Clapperboard className="h-4 w-4" /> شاهد أفلامنا
          </a>
        </div>
      </section>

      {/* goal */}
      <section className="grid items-center gap-8 lg:grid-cols-[1fr_1.1fr]">
        <div>
          <p className="font-brand text-sm font-black text-primary">هدفنا</p>
          <h2 className="mt-2 text-3xl font-black leading-tight sm:text-4xl">كل صفحة لازم تجاوب «نعم» على سؤال واحد</h2>
          <blockquote className="mt-5 rounded-3xl border-s-4 border-primary bg-primary/5 p-5 text-lg font-bold leading-relaxed text-foreground">
            هل بتساعد طالب أو معلم أردني يتعلم أو يعلّم؟
          </blockquote>
          <p className="mt-4 leading-relaxed text-muted-foreground">
            هاد المعيار اللي بنرتب فيه المنصة: اللي بيخدم التعلم والتعليم بيكون بالأقسام الرئيسية، والأفكار الأكبر بتكون مشاريع مستقبلية.
          </p>
        </div>
        <ul className="grid gap-3 sm:grid-cols-2">
          {VALUES.map((v, i) => (
            <li key={v.title} className="afaq-panel-in rounded-3xl border border-border bg-card p-5 shadow-sm" style={{ animationDelay: `${i * 60}ms` }}>
              <span className="grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br from-brand-from to-brand-to text-primary-foreground"><v.icon className="h-5 w-5" /></span>
              <p className="mt-3 font-black">{v.title}</p>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{v.text}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* films */}
      <section id="films" className="scroll-mt-24">
        <div className="mb-6 text-center">
          <p className="font-brand text-sm font-black text-primary">أفلامنا</p>
          <h2 className="mt-2 text-3xl font-black sm:text-4xl">شوف المنصة بعينك</h2>
        </div>
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <div className="overflow-hidden rounded-[2rem] border border-border bg-foreground shadow-xl">
            {/* key: swapping films reloads the player; preload metadata keeps weak connections light */}
            <video key={V.id} controls playsInline preload="metadata" className="aspect-video w-full bg-foreground" aria-label={V.title}>
              <source src={V.src} type="video/mp4" />
            </video>
          </div>
          <div className="flex flex-col gap-3" role="tablist" aria-label="الأفلام">
            {PLATFORM_VIDEOS.map((v, i) => (
              <button key={v.id} type="button" role="tab" aria-selected={film === i} onClick={() => setFilm(i)}
                className={cn('rounded-3xl border p-4 text-start transition', film === i ? 'border-primary bg-primary/10 shadow' : 'border-border bg-card hover:border-primary/40')}>
                <span className="flex items-center gap-2 text-xs font-bold text-primary"><v.icon className="h-4 w-4" />{v.orderLabel}</span>
                <span className="mt-1 block font-black leading-snug text-foreground">{v.title}</span>
                <span className="mt-1 block text-xs leading-relaxed text-muted-foreground">{v.description}</span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* audience */}
      <section>
        <h2 className="mb-6 text-center text-3xl font-black sm:text-4xl">لمين المنصة؟</h2>
        <ul className="grid gap-4 md:grid-cols-3">
          {AUDIENCE.map((a) => (
            <li key={a.title} className="rounded-3xl border border-border bg-card p-6 text-center shadow-sm">
              <a.icon className="mx-auto h-10 w-10 text-primary" />
              <p className="mt-3 text-xl font-black">{a.title}</p>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{a.text}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* what's inside */}
      <section>
        <div className="mb-6 text-center">
          <p className="font-brand text-sm font-black text-primary">شو في جوّا؟</p>
          <h2 className="mt-2 text-3xl font-black sm:text-4xl">{HOME_SECTIONS.length} أقسام و{CONNECTED_PLATFORMS.length} منصات شقيقة</h2>
        </div>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {HOME_SECTIONS.map((s) => (
            <li key={s.id}>
              <Link to={s.path} className="group flex h-full flex-col rounded-3xl border border-border bg-card p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md">
                <s.icon className="h-7 w-7 text-primary" />
                <p className="mt-3 font-black">{s.title}</p>
                <p className="mt-1 line-clamp-3 text-xs leading-relaxed text-muted-foreground">{s.tagline}</p>
                <span className="mt-auto pt-3 text-xs font-bold text-primary">ادخل <ArrowLeft className="inline h-3 w-3 transition-transform group-hover:-translate-x-1" /></span>
              </Link>
            </li>
          ))}
          <li className="rounded-3xl border border-dashed border-border bg-secondary/40 p-5">
            <Compass className="h-7 w-7 text-primary" />
            <p className="mt-3 font-black">منصاتنا الشقيقة</p>
            <ul className="mt-2 space-y-1 text-xs text-muted-foreground">{CONNECTED_PLATFORMS.map((p) => <li key={p.id}>• {p.title}: {p.description}</li>)}</ul>
          </li>
        </ul>
      </section>

      {/* sources */}
      <section className="rounded-[2.5rem] border border-border bg-secondary/40 p-6 sm:p-10">
        <div className="mb-6 text-center">
          <p className="font-brand text-sm font-black text-primary">مصادرنا</p>
          <h2 className="mt-2 text-3xl font-black">من وين بنجيب المعلومة؟</h2>
        </div>
        <ul className="grid gap-4 md:grid-cols-2">
          {SOURCES.map((s) => (
            <li key={s.title} className="flex gap-4 rounded-3xl bg-card p-5 shadow-sm">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-primary/10 text-primary"><s.icon className="h-5 w-5" /></span>
              <span>
                <span className="block font-black">{s.title}</span>
                <span className="mt-1 block text-sm leading-relaxed text-muted-foreground">{s.text}</span>
                {s.href && <a href={s.href} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline">المصدر <ExternalLink className="h-3 w-3" /></a>}
              </span>
            </li>
          ))}
        </ul>
      </section>

      {/* future + contact */}
      <section className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-3xl border border-border bg-card p-6 shadow-sm">
          <h2 className="flex items-center gap-2 text-xl font-black"><Sparkles className="h-5 w-5 text-primary" />مشاريعنا الجاية</h2>
          <ul className="mt-4 space-y-2">
            {HOME_FUTURE_PROJECTS.map((p) => (
              <li key={p.id}>
                <Link to={p.path} className="flex items-center justify-between gap-3 rounded-2xl bg-secondary/60 px-4 py-3 transition hover:bg-secondary">
                  <span><span className="block font-black">{p.title}</span><span className="text-xs text-muted-foreground">{p.tagline}</span></span>
                  <ArrowLeft className="h-4 w-4 text-primary" />
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div className="afaq-on-color rounded-3xl bg-gradient-to-br from-brand-from to-brand-to p-6 text-white shadow-lg">
          <h2 className="flex items-center gap-2 text-xl font-black"><Target className="h-5 w-5" />تواصل معنا</h2>
          <p className="mt-2 text-sm text-white/90">عندك سؤال، ملاحظة، أو بدك تتعاون معنا كمدرسة أو جهة داعمة؟</p>
          <div className="mt-5 flex flex-col gap-2 sm:flex-row">
            <a href="tel:+962776608977" className="inline-flex items-center justify-center gap-2 rounded-2xl bg-white px-5 py-2.5 font-bold text-foreground"><Phone className="h-4 w-4" /><span dir="ltr">{SUPPORT_PHONE}</span></a>
            <Link to="/contact" className="inline-flex items-center justify-center gap-2 rounded-2xl border border-white/40 px-5 py-2.5 font-bold hover:bg-white/10"><Mail className="h-4 w-4" />نموذج التواصل</Link>
          </div>
        </div>
      </section>
    </PageShell>
  );
};

export default AboutPage;
