import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ChevronDown } from 'lucide-react';
import { AfaqLogo3D } from './AfaqLogo3D';

/** Gold ornament under the name: a line, a mosaic diamond, a line (the logo's tiles). */
const Ornament: React.FC<{ className?: string }> = ({ className }) => (
  <svg viewBox="0 0 240 16" className={className} aria-hidden>
    <line x1="0" y1="8" x2="100" y2="8" stroke="hsl(var(--gold))" strokeWidth="1.5" strokeLinecap="round" />
    <rect x="106" y="2" width="12" height="12" transform="rotate(45 112 8)" fill="hsl(var(--brand-from))" />
    <rect x="122" y="2" width="12" height="12" transform="rotate(45 128 8)" fill="hsl(var(--gold))" />
    <line x1="140" y1="8" x2="240" y2="8" stroke="hsl(var(--gold))" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

/**
 * Home hero: the 3D logo on the right, the platform name on the left (RTL: the logo comes first).
 * Brand name in Reem Kufi, loaded in index.html for just these glyphs.
 */
export const HomeHero: React.FC = () => (
  <section className="relative overflow-hidden rounded-[2.5rem] border border-border bg-paper">
    <div aria-hidden className="pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_at_center,black_25%,transparent_72%)]">
      <div className="afaq-mosaic h-full w-full" />
    </div>
    <div aria-hidden className="pointer-events-none absolute -top-40 left-10 h-96 w-96 rounded-full bg-brand-to/10 blur-3xl" />
    <div aria-hidden className="pointer-events-none absolute -bottom-40 right-10 h-96 w-96 rounded-full bg-brand-from/10 blur-3xl" />

    <div className="relative grid items-center gap-6 px-5 pb-10 pt-8 sm:px-10 lg:grid-cols-2 lg:gap-10 lg:px-16 lg:py-16">
      {/* right (RTL first): the logo */}
      <div className="mx-auto w-[54%] max-w-[230px] sm:max-w-[300px] lg:w-full lg:max-w-[420px]">
        <AfaqLogo3D />
      </div>

      {/* left: the name */}
      <div className="flex flex-col items-center gap-5 text-center lg:items-start lg:text-right">
        <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card/70 px-4 py-1.5 text-xs font-semibold text-muted-foreground backdrop-blur">
          <span className="h-2 w-2 rotate-45 bg-gold" aria-hidden />
          منصة تعليمية أردنية · مدرسة عنبه الثانوية الشاملة للبنين
        </span>

        <div className="flex flex-col items-center gap-3 lg:items-start">
          <h1 className="font-brand bg-gradient-to-l from-brand-from to-brand-to bg-clip-text pb-2 text-6xl font-bold leading-[1.25] text-transparent sm:text-7xl lg:text-8xl">
            آفاق العلم
          </h1>
          <Ornament className="h-4 w-48 sm:w-60" />
          <span dir="ltr" className="text-[11px] font-semibold uppercase tracking-[0.45em] text-muted-foreground">
            Afaq Al-Ilm
          </span>
        </div>

        <p className="max-w-lg text-base leading-loose text-muted-foreground sm:text-lg">
          شجرة معرفة جذورها في كتابك المدرسي: دروس المنهاج الأردني مع مساعد ذكي، ومختبرات تفاعلية، وامتحانات بنمط الوزارة،
          ومنصات شقيقة بحساب واحد.
        </p>

        <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
          <Link
            to="/learn"
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-l from-brand-from to-brand-to px-7 py-3.5 font-bold text-white shadow-lg shadow-brand-to/20 transition hover:opacity-95 hover:shadow-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            ابدأ التعلّم
            <ArrowLeft className="h-4 w-4" aria-hidden />
          </Link>
          <a
            href="#our-platforms"
            className="inline-flex items-center justify-center gap-2 rounded-2xl border border-border bg-card/80 px-7 py-3.5 font-bold transition hover:border-gold hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            اكتشف منصاتنا
            <ChevronDown className="h-4 w-4" aria-hidden />
          </a>
        </div>
      </div>
    </div>
  </section>
);
