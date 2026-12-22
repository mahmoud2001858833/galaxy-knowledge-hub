import React from 'react';
import { LabPanel, LabReadouts } from '@/features/science-lab/LabKit';
import { EYE_GAME_LIST, type EyeGameId, type EyeLevel } from './eye-games';

export interface EyeSkillStat {
  level: EyeLevel;
  scores: number[]; // last 12 session averages
  best: number;
  sessions: number;
}

interface Props {
  stats: Partial<Record<EyeGameId, EyeSkillStat>>;
  totalRounds: number;
  onStartGame: (id: EyeGameId) => void;
}

/** رسم بياني لتقدّم الطالب في المهارات البصرية العشر. */
export const EyeProgress: React.FC<Props> = ({ stats, totalRounds, onStartGame }) => {
  const rows = EYE_GAME_LIST.map((g, idx) => {
    const st = stats[g.id];
    const recent = st?.scores ?? [];
    const avg = recent.length
      ? Math.round(recent.reduce((a, b) => a + b, 0) / recent.length)
      : 0;
    const latest = recent.length ? recent[recent.length - 1] : 0;
    return { ...g, avg, latest, best: st?.best ?? 0, level: st?.level ?? 1, sessions: st?.sessions ?? 0, chartVar: `--chart-${(idx % 5) + 1}` };
  });

  const played = rows.filter((r) => r.sessions > 0);
  const overallAvg = played.length
    ? Math.round(played.reduce((s, r) => s + r.avg, 0) / played.length)
    : 0;

  const chartH = 220;
  const barW = 34;
  const gap = 14;
  const padX = 24;
  const svgW = padX * 2 + rows.length * (barW + gap);

  return (
    <div className="space-y-4">
      <LabReadouts
        items={[
          { label: 'متوسط الدقة العام', value: `${overallAvg}%`, tone: overallAvg >= 80 ? 'success' : 'primary' },
          { label: 'مهارات مجرّبة', value: `${played.length}/10`, tone: 'gold' },
          { label: 'إجمالي الجولات', value: String(totalRounds), tone: 'primary' },
          { label: 'أعلى مستوى واصل', value: String(Math.max(1, ...rows.map((r) => r.level))), tone: 'success' },
        ]}
      />

      <LabPanel title="مخطط دقة المهارات العشر">
        <div className="overflow-x-auto">
          <svg
            viewBox={`0 0 ${svgW} ${chartH + 34}`}
            className="min-w-[460px] w-full"
            role="img"
            aria-label="رسم بياني بالأعمدة يوضح متوسط دقة الطالب في المهارات البصرية العشر"
          >
            {[0, 25, 50, 75, 100].map((v) => {
              const y = chartH - (v / 100) * (chartH - 24) - 10;
              return (
                <g key={v}>
                  <line x1={padX} x2={svgW - padX} y1={y} y2={y} className="stroke-border" strokeDasharray={v === 80 ? '4 4' : undefined} />
                  <text x={padX - 6} y={y + 4} textAnchor="end" className="fill-muted-foreground text-[10px] font-mono">
                    {v}
                  </text>
                </g>
              );
            })}
            {/* 80% mastery threshold line */}
            <line
              x1={padX}
              x2={svgW - padX}
              y1={chartH - 0.8 * (chartH - 24) - 10}
              y2={chartH - 0.8 * (chartH - 24) - 10}
              style={{ stroke: 'hsl(var(--success))' }}
              strokeDasharray="5 4"
              strokeWidth={1.5}
            />
            {rows.map((r, i) => {
              const x = padX + i * (barW + gap) + 6;
              const h = (r.avg / 100) * (chartH - 24);
              const y = chartH - h - 10;
              return (
                <g key={r.id}>
                  <rect
                    x={x}
                    y={y}
                    width={barW}
                    height={Math.max(3, h)}
                    rx={6}
                    style={{ fill: `hsl(var(${r.chartVar}))` }}
                    opacity={r.sessions > 0 ? 0.9 : 0.25}
                  />
                  <text x={x + barW / 2} y={y - 6} textAnchor="middle" className="fill-foreground text-[10px] font-mono font-bold">
                    {r.sessions > 0 ? `${r.avg}` : '—'}
                  </text>
                  <text x={x + barW / 2} y={chartH + 12} textAnchor="middle" className="fill-muted-foreground text-[10px] font-bold">
                    {i + 1}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
          {rows.map((r, idx) => (
            <div
              key={r.id}
              className="flex items-center justify-between gap-2 rounded-2xl border border-border bg-background px-3 py-2"
            >
              <div className="min-w-0">
                <div className="text-xs font-bold text-foreground">
                  {idx + 1}. {r.name}
                </div>
                <div className="text-[11px] text-muted-foreground">
                  المستوى {r.level} · الأفضل <span className="font-mono" dir="ltr">{r.best}%</span> · {r.sessions} جلسات
                </div>
              </div>
              <button
                type="button"
                onClick={() => onStartGame(r.id)}
                className="shrink-0 rounded-xl border border-border bg-card px-3 py-1.5 text-xs font-bold text-primary hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                تدرّب
              </button>
            </div>
          ))}
        </div>
      </LabPanel>
    </div>
  );
};
