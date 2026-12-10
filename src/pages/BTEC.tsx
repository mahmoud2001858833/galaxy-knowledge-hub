import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft, Baby, Briefcase, ChevronLeft, Clapperboard, Clock, Cog, Dumbbell, Gamepad2, GraduationCap, HardHat, HeartPulse, Hotel,
  Laptop, Palette, Scissors, Sprout, type LucideIcon,
} from 'lucide-react';
import { PageShell } from '@/components/layout/PageShell';
import { SEO } from '@/components/SEO';
import { SubjectArt, type SubjectArtKind } from '@/components/subjects/SubjectArt';

/**
 * /btec: the BTEC tracks taught in Jordanian public schools (Ministry of Education × Pearson). The two tracks the
 * platform has tools for (IT, Art & Design) open; the rest are listed as «لاحقاً».
 * Track list: Petra news agency, June 2026 (MoE–Pearson partnership through 2031).
 */

interface LiveTrack { id: string; title: string; en: string; text: string; to: string; art: SubjectArtKind; accent: [string, string]; icon: LucideIcon; tools: string[] }
const LIVE: LiveTrack[] = [
  {
    id: 'it', title: 'تكنولوجيا المعلومات', en: 'Information Technology', icon: Laptop, art: 'it', accent: ['--primary', '--brand-to'], to: '/btec/information-technology',
    text: 'تعلّم البرمجة خطوة بخطوة، صلّح كودك بالذكاء الاصطناعي، افهم أساسيات الحاسوب والشبكات، واعرض مشروعك.',
    tools: ['تعلّم البرمجة', 'مصلّح الكود', 'تقنية المعلومات', 'مشاريع الطلبة'],
  },
  {
    id: 'art', title: 'الفن والتصميم', en: 'Art and Design', icon: Palette, art: 'art', accent: ['--chart-5', '--gold'], to: '/btec/art',
    text: 'اعرض أعمالك واسمع رأي الذكاء الاصطناعي فيها، تعرّف على الفنانين، تحدَّ زملاءك، وولّد صوراً بالذكاء الاصطناعي.',
    tools: ['معرض الأعمال', 'قيّم عملك', 'تحدّي فني', 'الفنانون', 'توليد الصور'],
  },
];

const LATER: { title: string; en: string; icon: LucideIcon }[] = [
  { title: 'الهندسة', en: 'Engineering', icon: Cog },
  { title: 'الأعمال', en: 'Business', icon: Briefcase },
  { title: 'الإعلام الإبداعي', en: 'Creative Media', icon: Clapperboard },
  { title: 'الصحة والرعاية الاجتماعية', en: 'Health and Social Care', icon: HeartPulse },
  { title: 'الضيافة والسياحة', en: 'Hospitality and Tourism', icon: Hotel },
  { title: 'الزراعة', en: 'Agriculture', icon: Sprout },
  { title: 'التجميل والعناية بالشعر', en: 'Hair and Beauty', icon: Scissors },
  { title: 'الإنشاءات', en: 'Construction', icon: HardHat },
  { title: 'الرياضة', en: 'Sports', icon: Dumbbell },
  { title: 'الطفولة المبكرة', en: 'Early Childhood', icon: Baby },
  { title: 'الرياضات الإلكترونية', en: 'Esports', icon: Gamepad2 },
];

const FACTS = [
  { n: '١٠', t: 'المستوى الثاني بالصف العاشر' },
  { n: '١١–١٢', t: 'المستوى الثالث على سنتين' },
  { n: '٧٠٪', t: 'من العلامة مشاريع وعمل تطبيقي' },
  { n: '٢', t: 'شهادتان: الوزارة وبيرسون' },
];

const BTEC: React.FC = () => (
  <PageShell>
    <SEO
      title="مسارات BTEC في الأردن: تكنولوجيا المعلومات والفن والتصميم | آفاق العلم"
      description="مسارات BTEC في المدارس الأردنية: أدوات تفاعلية لمسار تكنولوجيا المعلومات (تعلّم البرمجة، مصلّح الكود، مشاريع الطلبة) ومسار الفن والتصميم، وباقي المسارات قريباً."
      keywords="BTEC, بتك, مسارات بتك الأردن, تكنولوجيا المعلومات, الفن والتصميم, التعليم المهني, وزارة التربية والتعليم, آفاق العلم"
      canonicalUrl="/btec"
    />

    <section className="afaq-on-color relative mb-8 overflow-hidden rounded-[2.5rem] px-6 py-10 text-white sm:px-12 sm:py-14"
      style={{ background: 'linear-gradient(120deg, hsl(var(--primary)), hsl(var(--brand-from)))' }}>
      <span aria-hidden className="pointer-events-none absolute inset-0 [mask-image:linear-gradient(to_left,black,transparent_80%)]">
        <span className="afaq-mosaic afaq-mosaic-light block h-full w-full" />
      </span>
      <GraduationCap aria-hidden className="pointer-events-none absolute -bottom-10 -left-6 h-64 w-64 -rotate-12 text-white/15" />
      <div className="relative max-w-2xl">
        <nav aria-label="مسار الصفحة" className="mb-5 flex items-center gap-1.5 text-xs text-white/80">
          <Link to="/" className="hover:text-white">الرئيسية</Link>
          <ChevronLeft className="h-3 w-3" aria-hidden />
          <span className="text-white">BTEC</span>
        </nav>
        <h1 className="text-4xl font-black leading-tight sm:text-5xl">مسارات BTEC</h1>
        <p className="mt-3 text-base leading-relaxed text-white/90 sm:text-lg">
          التعليم المهني التطبيقي بمدارس الأردن: تتعلّم بالمشاريع وبتطلع بشهادتين. اختار مسارك، وكل أدواته بمكان واحد.
        </p>
      </div>
    </section>

    <dl className="mb-10 grid grid-cols-2 gap-3 lg:grid-cols-4">
      {FACTS.map((f) => (
        <div key={f.t} className="rounded-3xl border border-border bg-card p-4 text-center shadow-sm">
          <dt className="font-brand text-2xl font-black text-primary">{f.n}</dt>
          <dd className="mt-1 text-sm text-muted-foreground">{f.t}</dd>
        </div>
      ))}
    </dl>

    <h2 className="mb-4 text-xl font-black">المسارات المتاحة على المنصة</h2>
    <div className="mb-12 grid gap-6 md:grid-cols-2">
      {LIVE.map((t, i) => (
        <Link key={t.id} to={t.to} className="afaq-panel-in group flex flex-col overflow-hidden rounded-[2rem] border border-border bg-card shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" style={{ animationDelay: `${i * 80}ms` }}>
          <div className="afaq-on-color relative h-48 overflow-hidden" style={{ background: `linear-gradient(125deg, hsl(var(${t.accent[0]})), hsl(var(${t.accent[1]})))` }}>
            <span aria-hidden className="pointer-events-none absolute inset-0 [mask-image:linear-gradient(to_left,black,transparent_80%)]">
              <span className="afaq-mosaic afaq-mosaic-light block h-full w-full" />
            </span>
            <SubjectArt kind={t.art} className="absolute -bottom-4 left-4 h-52 w-52 text-white/85 transition-transform duration-700 group-hover:scale-105" />
            <span className="absolute right-5 top-5 grid h-12 w-12 place-items-center rounded-2xl bg-white/20 text-white ring-1 ring-white/30"><t.icon className="h-6 w-6" /></span>
            <span className="absolute bottom-4 right-5 text-sm font-bold text-white/85" dir="ltr">{t.en}</span>
          </div>
          <div className="flex flex-1 flex-col gap-4 p-6">
            <div>
              <h3 className="text-2xl font-black text-card-foreground">{t.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{t.text}</p>
            </div>
            <ul className="flex flex-wrap gap-1.5">
              {t.tools.map((x) => <li key={x} className="rounded-full bg-secondary px-2.5 py-1 text-xs font-semibold text-muted-foreground">{x}</li>)}
            </ul>
            <span className="mt-auto inline-flex items-center gap-2 text-sm font-black text-primary">ادخل المسار <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1" /></span>
          </div>
        </Link>
      ))}
    </div>

    <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
      <h2 className="text-xl font-black">باقي مسارات BTEC بالأردن</h2>
      <p className="text-sm text-muted-foreground">بنضيف أدواتها لاحقاً</p>
    </div>
    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {LATER.map((t) => (
        <li key={t.en} className="flex items-center gap-3 rounded-3xl border border-dashed border-border bg-card/60 p-4">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-secondary text-muted-foreground"><t.icon className="h-5 w-5" /></span>
          <span className="min-w-0 flex-1">
            <span className="block truncate font-bold text-foreground">{t.title}</span>
            <span className="block truncate text-xs text-muted-foreground" dir="ltr">{t.en}</span>
          </span>
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-gold/15 px-2 py-0.5 text-[11px] font-bold text-foreground"><Clock className="h-3 w-3" />لاحقاً</span>
        </li>
      ))}
    </ul>
  </PageShell>
);

export default BTEC;
