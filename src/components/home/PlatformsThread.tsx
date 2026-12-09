import React from 'react';
import { ArrowLeft } from 'lucide-react';
import {
  CONNECTED_PLATFORMS,
  HOME_THREAD_PLATFORMS,
  connectedPlatformHref,
  type ConnectedPlatform,
} from '@/config/platformSections';
import { useReveal } from '@/lib/useReveal';
import { usePerfTier } from '@/contexts/PerfTierContext';
import { cn } from '@/lib/utils';

/**
 * «منصاتنا»: a golden thread runs down the middle of the page and branches to the four sister
 * platforms (alternating sides on desktop, all on one side on phones). The thread draws itself
 * when it scrolls into view; each card rises in on its own.
 */

/** Per-platform accent, from the logo palette. */
const ACCENT: Record<ConnectedPlatform['id'], string> = {
  future: '--brand-to',
  mudam: '--brand-from',
  story: '--gold',
  khuta: '--chart-5',
  bayan: '--brand-to',
};

const ThreadCard: React.FC<{ p: ConnectedPlatform; index: number }> = ({ p, index }) => {
  const [ref, shown] = useReveal<HTMLLIElement>();
  const href = connectedPlatformHref(p);
  const onLeft = index % 2 === 1; // RTL: col 1 is the right side
  const accent = `hsl(var(${ACCENT[p.id]}))`;
  const Icon = p.icon;

  const body = (
    <>
      <div className="relative aspect-[5/4] overflow-hidden bg-paper">
        <img
          src={`/brand/platforms/${p.id}-800.webp`}
          srcSet={`/brand/platforms/${p.id}-440.webp 440w, /brand/platforms/${p.id}-800.webp 800w`}
          sizes="(min-width: 1024px) 560px, 90vw"
          width={800}
          height={640}
          loading="lazy"
          decoding="async"
          alt={`${p.title}: ${p.description}`}
          className="h-full w-full object-cover transition-transform duration-[1200ms] ease-out group-hover:scale-[1.05]"
        />
        <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-card/90 to-transparent" />
        <span
          className="absolute left-4 top-4 flex h-11 w-11 items-center justify-center rounded-xl bg-card/85 font-brand text-lg font-bold shadow-sm backdrop-blur"
          style={{ color: accent }}
          aria-hidden
          dir="ltr"
        >
          0{index + 1}
        </span>
      </div>
      <div className="flex items-start gap-4 p-5 sm:p-6">
        <span
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-white shadow-md"
          style={{ background: accent }}
        >
          <Icon className="h-6 w-6" aria-hidden />
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="text-xl font-black text-card-foreground">{p.title}</span>
          <span className="text-sm leading-relaxed text-muted-foreground">{p.description}</span>
          <span className="mt-2 inline-flex items-center gap-1.5 text-sm font-bold" style={{ color: href ? accent : undefined }}>
            {href ? (
              <>
                ادخل المنصة
                <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1" aria-hidden />
              </>
            ) : (
              <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs text-muted-foreground">قريباً</span>
            )}
          </span>
        </span>
      </div>
    </>
  );

  const cardClass =
    'group relative block overflow-hidden rounded-[1.75rem] border border-border bg-card shadow-sm transition duration-300';

  return (
    <li ref={ref} className={cn('relative lg:grid lg:grid-cols-2 lg:gap-24', index > 0 && 'lg:-mt-40')}>
      {/* node on the thread */}
      <span
        aria-hidden
        className={cn(
          'absolute right-5 top-1/2 z-10 h-4 w-4 -translate-y-1/2 translate-x-[calc(50%-1px)] rotate-45 rounded-[3px] border-2 border-card shadow transition-transform duration-500 lg:right-1/2',
          shown ? 'scale-100' : 'scale-0',
        )}
        style={{ background: accent }}
      />
      <div
        data-shown={shown}
        className={cn('afaq-reveal relative mr-12 lg:mr-0', onLeft ? 'lg:col-start-2' : 'lg:col-start-1')}
        style={{ transitionDelay: '120ms' }}
      >
        {/* branch from the thread to the card */}
        <span
          aria-hidden
          className={cn(
            'absolute top-1/2 h-[2px] w-7 -translate-y-1/2 lg:w-12',
            onLeft ? 'right-0 translate-x-full' : 'right-0 translate-x-full lg:left-0 lg:right-auto lg:-translate-x-full',
          )}
          style={{ background: `linear-gradient(to left, ${accent}, hsl(var(--gold) / 0.6))` }}
        />
        {href ? (
          <a
            href={href}
            className={cn(cardClass, 'hover:-translate-y-1 hover:shadow-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring')}
          >
            {body}
          </a>
        ) : (
          <div className={cn(cardClass, 'opacity-90')} aria-label={`${p.title}: قريباً`}>
            {body}
          </div>
        )}
      </div>
    </li>
  );
};

export const PlatformsThread: React.FC = () => {
  const [ref, shown] = useReveal<HTMLDivElement>('0px 0px -5% 0px');
  const { isLight } = usePerfTier();
  const items = HOME_THREAD_PLATFORMS.map((id) => CONNECTED_PLATFORMS.find((p) => p.id === id)).filter(
    (p): p is ConnectedPlatform => Boolean(p),
  );

  return (
    <section id="our-platforms" aria-labelledby="platforms-title" className="scroll-mt-24">
      <div className="mb-10 flex flex-col items-center gap-3 text-center">
        <span className="rounded-full bg-accent px-3 py-1 text-xs font-bold text-accent-foreground">منصاتنا</span>
        <h2 id="platforms-title" className="text-3xl font-black tracking-tight sm:text-4xl">
          أربع منصات شقيقة، بحساب واحد
        </h2>
        <p className="max-w-2xl text-muted-foreground">
          كل منصة لها عالمها، وكلها مربوطة بآفاق العلم: تدخل مرة وحدة وتتنقّل بينها.
        </p>
      </div>

      <div ref={ref} className="relative">
        {/* the thread */}
        <div aria-hidden className="pointer-events-none absolute bottom-0 right-5 top-0 w-[2px] lg:right-1/2 lg:translate-x-1/2">
          <div data-shown={shown} className="afaq-thread-line h-full w-full rounded-full bg-gradient-to-b from-brand-from via-gold to-brand-to" />
          {shown && !isLight && (
            <span className="afaq-thread-spark absolute left-1/2 h-14 w-[6px] -translate-x-1/2 rounded-full bg-gradient-to-b from-transparent via-gold to-transparent" />
          )}
          <span className="absolute -top-2 left-1/2 h-3 w-3 -translate-x-1/2 rotate-45 bg-gold" />
        </div>

        <ol className="relative flex flex-col gap-10 py-6 lg:gap-0">
          {items.map((p, i) => (
            <ThreadCard key={p.id} p={p} index={i} />
          ))}
        </ol>
      </div>
    </section>
  );
};
