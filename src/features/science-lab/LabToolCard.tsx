import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { LabToolMeta } from './registry';

type CardTool = Pick<LabToolMeta, 'title' | 'description' | 'icon' | 'grades'>;

/** A tool card: gradient icon in the subject's colours, title, one line, grade chip. */
export const LabToolCard: React.FC<{ tool: CardTool; accent: [string, string]; to?: string; onClick?: () => void; active?: boolean; className?: string }> = ({ tool, accent: [a, b], to, onClick, active, className }) => {
  const grad = `linear-gradient(135deg, hsl(var(${a})), hsl(var(${b})))`;
  const body = (
    <>
      <span aria-hidden className="pointer-events-none absolute -left-10 -top-10 h-32 w-32 rounded-full opacity-[0.08] transition-transform duration-500 group-hover:scale-150" style={{ background: grad }} />
      <span className="flex items-start justify-between gap-3">
        <span className="afaq-on-color grid h-12 w-12 shrink-0 place-items-center rounded-2xl text-white shadow-sm transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-105" style={{ background: grad }}>
          <tool.icon className="h-6 w-6" aria-hidden />
        </span>
        <span className="rounded-full border border-border bg-background px-2 py-0.5 text-[10px] font-bold text-muted-foreground">{tool.grades}</span>
      </span>
      <span className="relative mt-4 block font-black text-card-foreground">{tool.title}</span>
      <span className="relative mt-1 block flex-1 text-xs leading-relaxed text-muted-foreground sm:text-sm">{tool.description}</span>
      <span className="relative mt-3 inline-flex items-center gap-1 text-xs font-bold text-primary">
        {active ? 'مفتوحة الآن' : 'افتح الأداة'}<ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-1" aria-hidden />
      </span>
    </>
  );
  const cls = cn(
    'group relative flex flex-col overflow-hidden rounded-3xl border bg-card p-5 text-right shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
    active ? 'border-primary ring-2 ring-primary/30' : 'border-border',
    className,
  );
  return to ? <Link to={to} className={cls}>{body}</Link> : <button type="button" onClick={onClick} aria-pressed={active} className={cls}>{body}</button>;
};
