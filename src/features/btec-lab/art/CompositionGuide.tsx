import React, { useState } from 'react';
import { LabChoice, LabPanel } from '@/features/science-lab/LabKit';
import { FRAMING_GUIDE, type FramingGuideItem } from './composition';

const FramingDiagram: React.FC<{ id: string }> = ({ id }) => {
  const strokeMain = 'hsl(var(--foreground))';
  const accent = 'hsl(var(--primary))';
  const soft = 'hsl(var(--muted-foreground))';
  const gold = 'hsl(var(--gold))';

  return (
    <svg
      viewBox="0 0 180 112"
      className="h-auto w-full rounded-xl border border-border bg-background"
      role="img"
      aria-label={`رسم توضيحي لنمط ${id}`}
    >
      {/* Horizon baseline */}
      {id === 'wide' && (
        <>
          <line x1={8} y1={72} x2={172} y2={72} stroke={soft} strokeWidth={1.2} />
          <path d="M12,72 L46,42 L76,72 M108,72 L138,48 L168,72" fill="none" stroke={soft} strokeWidth={1.3} />
          <circle cx={62} cy={62} r={3.5} fill={accent} />
          <line x1={62} y1={66} x2={62} y2={78} stroke={accent} strokeWidth={2.5} />
          <circle cx={142} cy={24} r={8} fill={gold} opacity={0.75} />
        </>
      )}
      {id === 'medium' && (
        <>
          <line x1={8} y1={62} x2={172} y2={62} stroke={soft} strokeWidth={1} strokeDasharray="4 4" />
          <circle cx={90} cy={38} r={13} fill={accent} />
          <path d="M68,108 L74,56 Q90,50 106,56 L112,108 Z" fill={accent} opacity={0.85} />
        </>
      )}
      {id === 'closeup' && (
        <>
          <circle cx={90} cy={56} r={34} fill={accent} opacity={0.22} stroke={accent} strokeWidth={2.5} />
          <circle cx={78} cy={50} r={3.5} fill={strokeMain} />
          <circle cx={102} cy={50} r={3.5} fill={strokeMain} />
          <path d="M78,68 Q90,76 102,68" fill="none" stroke={strokeMain} strokeWidth={2.5} strokeLinecap="round" />
        </>
      )}
      {id === 'natural-frame' && (
        <>
          <path d="M8,108 L8,8 L172,8 L172,108 L142,108 L142,46 Q142,22 90,22 Q38,22 38,46 L38,108 Z" fill={soft} opacity={0.25} stroke={strokeMain} strokeWidth={1.6} />
          <circle cx={90} cy={62} r={8} fill={accent} />
          <path d="M78,104 L82,72 L98,72 L102,104 Z" fill={accent} />
        </>
      )}
      {id === 'eye-level' && (
        <>
          <line x1={12} y1={52} x2={168} y2={52} stroke={gold} strokeWidth={1.6} strokeDasharray="5 4" />
          <circle cx={126} cy={52} r={10} fill={accent} />
          <path d="M116,96 L118,64 L134,64 L136,96 Z" fill={accent} opacity={0.85} />
          <rect x={26} y={44} width={22} height={16} rx={3} fill="none" stroke={strokeMain} strokeWidth={2} />
          <line x1={48} y1={52} x2={112} y2={52} stroke={strokeMain} strokeWidth={1.8} />
        </>
      )}
      {id === 'low-angle' && (
        <>
          <polygon points="96,14 148,14 162,98 84,98" fill={accent} opacity={0.22} stroke={accent} strokeWidth={2} />
          <rect x={24} y={76} width={22} height={16} rx={3} fill="none" stroke={strokeMain} strokeWidth={2} />
          <line x1={46} y1={78} x2={116} y2={28} stroke={gold} strokeWidth={2} />
          <polygon points="116,28 106,29 111,36" fill={gold} />
        </>
      )}
      {id === 'high-angle' && (
        <>
          <ellipse cx={126} cy={84} rx={24} ry={10} fill={accent} opacity={0.25} stroke={accent} strokeWidth={2} />
          <circle cx={126} cy={80} r={7} fill={accent} />
          <rect x={24} y={18} width={22} height={16} rx={3} fill="none" stroke={strokeMain} strokeWidth={2} />
          <line x1={46} y1={32} x2={114} y2={74} stroke={gold} strokeWidth={2} />
          <polygon points="114,74 104,73 109,66" fill={gold} />
        </>
      )}
    </svg>
  );
};

/** دليل الزوايا والتأطير: يعرض الخيارات البصرية بأمثلة مرسومة كخيارات لا كقوانين جامدة. */
export const CompositionGuide: React.FC = () => {
  const [filter, setFilter] = useState<'all' | 'framing' | 'angle'>('all');

  const items: readonly FramingGuideItem[] =
    filter === 'all'
      ? FRAMING_GUIDE
      : FRAMING_GUIDE.filter((item) => item.category === filter);

  return (
    <div className="space-y-4">
      <LabPanel title="قواعد التكوين خيارات لا قوانين">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="max-w-2xl text-xs leading-relaxed text-muted-foreground">
            تساعدك الزوايا وأحجام اللقطات على توجيه إحساس المشاهد. كسر أي قاعدة بوعي وسبب واضح جزء أصيل من العمل الفني، وليس خطأ.
          </p>
          <LabChoice
            label="تصفية الدليل"
            value={filter}
            onChange={(v) => setFilter(v as 'all' | 'framing' | 'angle')}
            options={[
              { id: 'all', label: 'الكل (7)' },
              { id: 'framing', label: 'التأطير واللقطة' },
              { id: 'angle', label: 'زاوية الكاميرا' },
            ]}
          />
        </div>
      </LabPanel>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => (
          <article
            key={item.id}
            className="flex flex-col gap-3 rounded-3xl border border-border bg-card p-4 shadow-sm"
          >
            <FramingDiagram id={item.id} />
            <div>
              <div className="flex items-baseline justify-between gap-2">
                <h4 className="text-sm font-black text-card-foreground">{item.title}</h4>
                <span className="font-mono text-[11px] text-muted-foreground" dir="ltr">
                  {item.en}
                </span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-foreground">{item.effect}</p>
              <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                <strong className="text-foreground">متى تستخدمها: </strong>
                {item.whenToUse}
              </p>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
};
