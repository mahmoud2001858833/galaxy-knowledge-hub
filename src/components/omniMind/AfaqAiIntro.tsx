import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft, BookOpenText, BrainCircuit, ChevronLeft, FileQuestion, FlaskConical, Layers, Loader2, MapIcon, Mic, Sparkles, Table2,
  type LucideIcon,
} from 'lucide-react';
import { PageShell } from '@/components/layout/PageShell';
import { SEO } from '@/components/SEO';

/**
 * What «ذكاء آفاق العلم» is, for everyone who can't open the full assistant yet (it is admin-only while
 * the per-user limits are tuned). Shows what it does and points to the AI tools that are open now.
 */
const ABILITIES: { icon: LucideIcon; title: string; text: string }[] = [
  { icon: BookOpenText, title: 'إجابات من كتبك', text: 'يقرأ كتب المنهاج الأردني المرفوعة ويجاوبك منها مع رقم الصفحة.' },
  { icon: MapIcon, title: 'خرائط ذهنية', text: 'اطلب خريطة لأي درس وعدّلها بإيدك.' },
  { icon: Layers, title: 'بطاقات مراجعة', text: 'بطاقات تعليمية بتنضاف للمراجعة المتباعدة.' },
  { icon: FileQuestion, title: 'اختبارات وأوراق عمل', text: 'أسئلة بنمط الوزارة من الوحدة اللي بتختارها.' },
  { icon: Table2, title: 'جداول ومقارنات', text: 'يرتّب المعلومات بجداول واضحة قابلة للتصدير.' },
  { icon: FlaskConical, title: 'تجارب تفاعلية', text: 'يفتحلك المحاكاة المناسبة للدرس مباشرة.' },
  { icon: Mic, title: 'محادثة صوتية', text: 'احكي معه بصوتك وبيرد عليك بصوت.' },
  { icon: Sparkles, title: 'صور توضيحية', text: 'رسومات تشرح المفهوم بصرياً.' },
];

const OPEN_NOW: { title: string; text: string; to: string }[] = [
  { title: 'مساعد الفيزياء', text: 'من منصة الفيزياء', to: '/physics?tool=assistant' },
  { title: 'مساعد الكيمياء', text: 'من منصة الكيمياء', to: '/chemistry?tool=assistant' },
  { title: 'مساعد الأحياء', text: 'من منصة الأحياء', to: '/biology?tool=assistant' },
  { title: 'مساعد الرياضيات', text: 'يحل المسائل خطوة بخطوة', to: '/mathematics/ai-assistant' },
];

export function AfaqAiIntro({ loading }: { loading?: boolean }) {
  return (
    <PageShell>
      <SEO
        title="ذكاء آفاق العلم: مساعد ذكي من كتب المنهاج الأردني | آفاق العلم"
        description="ذكاء آفاق العلم مساعد تعليمي يجاوب من كتب المنهاج الأردني، ويصنع خرائط ذهنية وبطاقات مراجعة واختبارات بنمط الوزارة وتجارب تفاعلية."
        canonicalUrl="/omni-mind"
      />
      <section
        className="afaq-on-color relative mb-10 overflow-hidden rounded-[2.5rem] px-6 py-10 text-white sm:px-12 sm:py-14"
        style={{ background: 'linear-gradient(120deg, hsl(var(--chart-4)), hsl(var(--brand-to)))' }}
      >
        <span aria-hidden className="pointer-events-none absolute inset-0 [mask-image:linear-gradient(to_left,black,transparent_80%)]">
          <span className="afaq-mosaic afaq-mosaic-light block h-full w-full" />
        </span>
        <BrainCircuit aria-hidden className="pointer-events-none absolute -bottom-10 -left-6 h-64 w-64 -rotate-12 text-white/15" />
        <div className="relative max-w-2xl">
          <nav aria-label="مسار الصفحة" className="mb-5 flex items-center gap-1.5 text-xs text-white/80">
            <Link to="/" className="hover:text-white">الرئيسية</Link>
            <ChevronLeft className="h-3 w-3" aria-hidden />
            <Link to="/ai" className="hover:text-white">الذكاء الاصطناعي</Link>
            <ChevronLeft className="h-3 w-3" aria-hidden />
            <span className="text-white">ذكاء آفاق العلم</span>
          </nav>
          <h1 className="text-4xl font-black leading-tight sm:text-5xl">ذكاء آفاق العلم</h1>
          <p className="mt-3 text-base leading-relaxed text-white/90 sm:text-lg">
            مساعد واحد بيعرف كتبك: بيجاوب من المنهاج، وبيعملك خرائط وبطاقات واختبارات وتجارب، كله بمكان واحد.
          </p>
          <p className="mt-5 inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-2 text-sm font-bold ring-1 ring-white/30">
            {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Sparkles className="h-4 w-4" aria-hidden />}
            {loading ? 'لحظة…' : 'بالتجربة حالياً، وقريباً لكل الطلبة'}
          </p>
        </div>
      </section>

      <h2 className="mb-4 text-xl font-black">شو بيقدر يعمل</h2>
      <div className="mb-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {ABILITIES.map(({ icon: Icon, title, text }, i) => (
          <div key={title} className="afaq-panel-in rounded-3xl border border-border bg-card p-5 shadow-sm" style={{ animationDelay: `${i * 50}ms` }}>
            <span className="grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br from-brand-from to-brand-to text-primary-foreground"><Icon className="h-5 w-5" aria-hidden /></span>
            <h3 className="mt-3 font-bold text-card-foreground">{title}</h3>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{text}</p>
          </div>
        ))}
      </div>

      <h2 className="mb-4 text-xl font-black">جرّب هلأ</h2>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {OPEN_NOW.map((t) => (
          <Link key={t.to} to={t.to} className="group flex items-center justify-between gap-3 rounded-3xl border border-border bg-card p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-primary/40">
            <span>
              <span className="block font-bold text-card-foreground">{t.title}</span>
              <span className="block text-sm text-muted-foreground">{t.text}</span>
            </span>
            <ArrowLeft className="h-4 w-4 text-primary transition-transform group-hover:-translate-x-1" aria-hidden />
          </Link>
        ))}
      </div>
    </PageShell>
  );
}
