import React, { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowLeft, HandHeart } from 'lucide-react';
import { HOME_FUTURE_PROJECTS } from '@/config/platformSections';

/** «مشاريع مستقبلية»: the last section of the home page (Damij and لغة الضاد intro pages). */
const LOOK = {
  damij: { gradient: 'linear-gradient(125deg, hsl(var(--chart-4)), hsl(var(--brand-from)))', mark: <HandHeart className="h-44 w-44" /> },
  dad: { gradient: 'linear-gradient(125deg, hsl(var(--brand-to)), hsl(var(--chart-5)))', mark: <span className="font-brand text-[11rem] font-black leading-none">ض</span> },
} as const;

export const FutureProjects: React.FC = () => {
  const { hash } = useLocation();
  // «مشاريع مستقبلية» in the navbar's sections menu links to /#future-projects
  useEffect(() => {
    if (hash !== '#future-projects') return;
    const t = window.setTimeout(() => document.getElementById('future-projects')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 300);
    return () => window.clearTimeout(t);
  }, [hash]);
  return (
  <section aria-labelledby="future-title" className="scroll-mt-24" id="future-projects">
    <div className="mb-8 flex flex-col items-center gap-3 text-center">
      <span className="rounded-full bg-accent px-3 py-1 text-xs font-bold text-accent-foreground">مشاريع مستقبلية</span>
      <h2 id="future-title" className="text-3xl font-black tracking-tight sm:text-4xl">الجاي أكبر</h2>
      <p className="max-w-xl text-muted-foreground">مشروعين بنشتغل عليهم، وبنرحب بكل حدا حابب يدعمهم.</p>
    </div>
    <div className="grid gap-6 md:grid-cols-2">
      {HOME_FUTURE_PROJECTS.map((p) => (
        <Link key={p.id} to={p.path} className="afaq-on-color group relative flex min-h-[18rem] flex-col justify-end overflow-hidden rounded-[2.5rem] p-8 text-white shadow-lg transition duration-300 hover:-translate-y-1 hover:shadow-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          style={{ background: LOOK[p.id].gradient }}>
          <span aria-hidden className="pointer-events-none absolute inset-0 [mask-image:linear-gradient(to_left,black,transparent_80%)]">
            <span className="afaq-mosaic afaq-mosaic-light block h-full w-full" />
          </span>
          <span aria-hidden className="afaq-art-float pointer-events-none absolute -left-6 -top-6 text-white/15 transition-transform duration-700 group-hover:scale-110">{LOOK[p.id].mark}</span>
          <span className="relative w-fit rounded-full bg-white/20 px-3 py-1 text-xs font-bold ring-1 ring-white/30">{p.tagline}</span>
          <h3 className="relative mt-3 font-brand text-4xl font-black sm:text-5xl">{p.title}</h3>
          <p className="relative mt-2 max-w-md text-sm leading-relaxed text-white/90 sm:text-base">{p.description}</p>
          <span className="relative mt-5 inline-flex items-center gap-2 font-black">تعرّف على المشروع <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1" /></span>
        </Link>
      ))}
    </div>
  </section>
);
};
