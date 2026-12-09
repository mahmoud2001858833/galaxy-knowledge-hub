import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Puzzle, Trophy } from 'lucide-react';
import { PLATFORM_TOOLS, type PlatformPage } from '@/config/platformSections';
import { useReveal } from '@/lib/useReveal';
import { cn } from '@/lib/utils';

/**
 * «أدوات المنصة»: a bento grid. Challenges and puzzles share one large card;
 * the image library, journals and general tools sit beside it. Data: PLATFORM_TOOLS.
 */

const byPath = (path: string) => PLATFORM_TOOLS.find((t) => t.path === path) as PlatformPage;

const ToolCard: React.FC<{ tool: PlatformPage; className?: string; delay: number; shown: boolean }> = ({ tool, className, delay, shown }) => (
  <div data-shown={shown} className={cn('afaq-reveal', className)} style={{ transitionDelay: `${delay}ms` }}>
    <Link
      to={tool.path}
      className="group relative flex h-full flex-col justify-between gap-6 overflow-hidden rounded-[1.75rem] border border-border bg-card p-6 shadow-sm transition hover:-translate-y-1 hover:border-primary/40 hover:shadow-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <span aria-hidden className="absolute left-6 top-6 grid grid-cols-3 gap-1.5 transition-transform duration-500 group-hover:-rotate-6">
        {Array.from({ length: 9 }, (_, i) => (
          <span
            key={i}
            className="h-3 w-3 rotate-45 rounded-[2px]"
            style={{ background: `hsl(var(${['--brand-from', '--gold', '--brand-to'][i % 3]}) / ${[0.5, 0.25, 0.4, 0.15, 0.6, 0.3, 0.2, 0.45, 0.35][i]})` }}
          />
        ))}
      </span>
      <span className="relative flex h-12 w-12 items-center justify-center rounded-2xl bg-accent text-accent-foreground transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
        <tool.icon className="h-6 w-6" aria-hidden />
      </span>
      <span className="relative">
        <span className="block text-lg font-black text-card-foreground">{tool.title}</span>
        <span className="mt-1 block text-sm leading-relaxed text-muted-foreground">{tool.description}</span>
        <span className="mt-3 inline-flex items-center gap-1.5 text-sm font-bold text-primary">
          افتح
          <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1" aria-hidden />
        </span>
      </span>
    </Link>
  </div>
);

const ChallengesCard: React.FC<{ shown: boolean }> = ({ shown }) => {
  const challenges = byPath('/challenges');
  const puzzles = byPath('/subject-puzzles');
  return (
    <div data-shown={shown} className="afaq-reveal lg:col-span-2 lg:row-span-2">
      <div className="relative flex h-full flex-col justify-between gap-8 overflow-hidden rounded-[2rem] bg-gradient-to-br from-brand-from to-brand-to p-7 text-white shadow-xl shadow-brand-to/20 sm:p-9">
        <div aria-hidden className="pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_at_top_left,black,transparent_70%)]">
          <div className="afaq-mosaic afaq-mosaic-light h-full w-full" />
        </div>
        <div className="relative flex items-center gap-3">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/15">
            <Trophy className="h-7 w-7 text-gold" aria-hidden />
          </span>
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/15">
            <Puzzle className="h-7 w-7" aria-hidden />
          </span>
        </div>
        <div className="relative">
          <h3 className="text-3xl font-black leading-tight sm:text-4xl">التحديات والألغاز</h3>
          <p className="mt-3 max-w-md text-base leading-relaxed text-white/85">
            نافس زملاءك بتحدّي الأسبوع ومبارزات الشعب، وحلّ ألغازاً في كل مادة تجمع منها نقاطاً وترتفع في لوحة الصدارة.
          </p>
        </div>
        <div className="relative grid gap-3 sm:grid-cols-2">
          {[challenges, puzzles].map((t) => (
            <Link
              key={t.path}
              to={t.path}
              className="group flex items-center gap-3 rounded-2xl bg-white/10 p-4 ring-1 ring-white/20 backdrop-blur transition hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <t.icon className="h-5 w-5 shrink-0" aria-hidden />
              <span className="min-w-0 flex-1">
                <span className="block font-black">{t.title}</span>
                <span className="line-clamp-2 block text-xs leading-relaxed text-white/75">{t.description}</span>
              </span>
              <ArrowLeft className="h-4 w-4 shrink-0 transition-transform group-hover:-translate-x-1" aria-hidden />
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
};

export const PlatformTools: React.FC = () => {
  const [ref, shown] = useReveal<HTMLDivElement>();
  return (
    <section aria-labelledby="tools-title" className="scroll-mt-24" id="platform-tools">
      <div className="mb-8 flex flex-col items-center gap-3 text-center">
        <span className="rounded-full bg-accent px-3 py-1 text-xs font-bold text-accent-foreground">أدوات المنصة</span>
        <h2 id="tools-title" className="text-3xl font-black tracking-tight sm:text-4xl">
          أدوات ترافقك بكل المواد
        </h2>
      </div>
      <div ref={ref} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:grid-rows-2">
        <ChallengesCard shown={shown} />
        <ToolCard tool={byPath('/visual-library')} shown={shown} delay={90} />
        <ToolCard tool={byPath('/scientific-journal')} shown={shown} delay={180} />
        <ToolCard tool={byPath('/tools')} shown={shown} delay={270} className="sm:col-span-2" />
      </div>
    </section>
  );
};
