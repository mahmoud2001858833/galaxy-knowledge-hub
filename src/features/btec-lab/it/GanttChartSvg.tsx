import React from 'react';
import {
  addUtcDays,
  diffUtcDays,
  getUtcDayOfWeek,
  type GanttTaskInput,
  type ScheduledTask,
} from './gantt-schedule';

export type ZoomMode = 'day' | 'week';

interface GanttChartSvgProps {
  svgRef: React.RefObject<SVGSVGElement>;
  tasks: GanttTaskInput[];
  scheduled: ScheduledTask[];
  delayedScheduled?: ScheduledTask[] | null;
  projectStart: string;
  projectEnd: string;
  workdays: number[];
  holidays: string[];
  todayIso: string;
  zoom: ZoomMode;
  highlightTaskId?: string | null;
}

const DAY_NAMES_SHORT = ['أح', 'إث', 'ثل', 'أر', 'خم', 'جم', 'سب'];

export const GanttChartSvg: React.FC<GanttChartSvgProps> = ({
  svgRef,
  tasks,
  scheduled,
  delayedScheduled,
  projectStart,
  projectEnd,
  workdays,
  holidays,
  todayIso,
  zoom,
  highlightTaskId,
}) => {
  const byId = new Map(scheduled.map((s) => [s.id, s]));
  const delayedById = new Map((delayedScheduled ?? []).map((s) => [s.id, s]));

  // Find visual end across both base and delayed schedules
  let maxEnd = projectEnd;
  if (delayedScheduled) {
    for (const s of delayedScheduled) {
      if (diffUtcDays(maxEnd, s.end) > 0) maxEnd = s.end;
    }
  }
  const calendarSpan = Math.max(7, diffUtcDays(projectStart, maxEnd) + 3);
  const colW = zoom === 'day' ? 32 : 16;
  const labelW = 190;
  const headerH = 48;
  const rowH = 38;
  const bottomPad = 26;
  const chartW = labelW + calendarSpan * colW + 24;
  const chartH = headerH + Math.max(1, tasks.length) * rowH + bottomPad;

  const workdaySet = new Set(workdays);
  const holidaySet = new Set(holidays);
  const days = Array.from({ length: calendarSpan }, (_, i) => addUtcDays(projectStart, i));

  const xOfDate = (iso: string) => labelW + diffUtcDays(projectStart, iso) * colW;
  const rowIndexById = new Map(tasks.map((t, i) => [t.id, i]));

  const todayOffset = diffUtcDays(projectStart, todayIso);
  const showTodayLine = todayOffset >= 0 && todayOffset < calendarSpan;

  return (
    <div className="overflow-x-auto rounded-2xl border border-border bg-card" dir="ltr">
      <svg
        ref={svgRef}
        viewBox={`0 0 ${chartW} ${chartH}`}
        width={chartW}
        height={chartH}
        className="block min-w-full"
        role="img"
        aria-label={`مخطط جانت يعرض ${tasks.length} مهام من ${projectStart} حتى ${projectEnd} مع إبراز المسار الحرج والاعتماديات`}
      >
        <defs>
          {/* Pattern for critical path bars so colour is not the only signal */}
          <pattern id="gantt-critical-hatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="8" height="8" style={{ fill: 'hsl(var(--destructive))' }} fillOpacity={0.85} />
            <line x1="0" y1="0" x2="0" y2="8" style={{ stroke: 'hsl(var(--card))' }} strokeWidth="2.5" strokeOpacity={0.35} />
          </pattern>
          {/* Pattern for holiday shading */}
          <pattern id="gantt-holiday-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)">
            <rect width="6" height="6" style={{ fill: 'hsl(var(--warning))' }} fillOpacity={0.14} />
            <line x1="0" y1="0" x2="0" y2="6" style={{ stroke: 'hsl(var(--warning))' }} strokeWidth="1.2" strokeOpacity={0.35} />
          </pattern>
          {/* Arrowhead marker for dependencies */}
          <marker id="gantt-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" style={{ fill: 'hsl(var(--muted-foreground))' }} />
          </marker>
          <marker id="gantt-arrow-crit" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" style={{ fill: 'hsl(var(--destructive))' }} />
          </marker>
        </defs>

        {/* Background */}
        <rect x={0} y={0} width={chartW} height={chartH} style={{ fill: 'hsl(var(--card))' }} />

        {/* Header bar */}
        <rect x={0} y={0} width={chartW} height={headerH} style={{ fill: 'hsl(var(--muted))' }} />
        <text
          x={labelW - 12}
          y={28}
          textAnchor="end"
          style={{ fill: 'hsl(var(--foreground))' }}
          fontSize={12}
          fontWeight={800}
        >
          المهمة (المدة / الفائض)
        </text>

        {/* Day columns, weekend shading, holiday shading */}
        {days.map((iso, i) => {
          const x = labelW + i * colW;
          const dow = getUtcDayOfWeek(iso);
          const isWeekend = !workdaySet.has(dow);
          const isHoliday = holidaySet.has(iso);
          const showLabel = zoom === 'day' || dow === 0 || i === 0;
          const dayNum = iso.slice(8, 10);
          const monthNum = iso.slice(5, 7);

          return (
            <g key={iso}>
              {isHoliday ? (
                <rect x={x} y={headerH} width={colW} height={chartH - headerH - bottomPad} fill="url(#gantt-holiday-hatch)" />
              ) : isWeekend ? (
                <rect x={x} y={headerH} width={colW} height={chartH - headerH - bottomPad} style={{ fill: 'hsl(var(--muted))' }} fillOpacity={0.55} />
              ) : null}

              <line
                x1={x}
                x2={x}
                y1={headerH}
                y2={chartH - bottomPad}
                style={{ stroke: 'hsl(var(--border))' }}
                strokeWidth={dow === 0 ? 1.2 : 0.6}
              />

              {showLabel && (
                <g>
                  <text
                    x={x + colW / 2}
                    y={18}
                    textAnchor="middle"
                    style={{ fill: 'hsl(var(--muted-foreground))' }}
                    fontSize={9}
                    fontWeight={700}
                  >
                    {zoom === 'day' ? DAY_NAMES_SHORT[dow] : `${dayNum}/${monthNum}`}
                  </text>
                  {zoom === 'day' && (
                    <text
                      x={x + colW / 2}
                      y={35}
                      textAnchor="middle"
                      style={{ fill: isWeekend || isHoliday ? 'hsl(var(--muted-foreground))' : 'hsl(var(--foreground))' }}
                      fontSize={10}
                      fontWeight={700}
                      direction="ltr"
                    >
                      {dayNum}
                    </text>
                  )}
                </g>
              )}
            </g>
          );
        })}

        {/* Row horizontal lines and task labels */}
        {tasks.map((t, rowIdx) => {
          const y = headerH + rowIdx * rowH;
          const s = byId.get(t.id);
          const isHighlighted = highlightTaskId === t.id;
          return (
            <g key={t.id}>
              {isHighlighted && (
                <rect x={0} y={y} width={chartW} height={rowH} style={{ fill: 'hsl(var(--accent))' }} fillOpacity={0.35} />
              )}
              <line x1={0} x2={chartW} y1={y + rowH} y2={y + rowH} style={{ stroke: 'hsl(var(--border))' }} strokeWidth={0.8} />
              <text
                x={labelW - 10}
                y={y + 16}
                textAnchor="end"
                style={{ fill: s?.critical ? 'hsl(var(--destructive))' : 'hsl(var(--foreground))' }}
                fontSize={11}
                fontWeight={s?.critical ? 800 : 700}
              >
                {t.name.length > 22 ? `${t.name.slice(0, 22)}…` : t.name}
              </text>
              <text
                x={labelW - 10}
                y={y + 30}
                textAnchor="end"
                style={{ fill: 'hsl(var(--muted-foreground))' }}
                fontSize={9.5}
              >
                {t.days === 0 ? 'معلم (0)' : `${t.days}ي`} · فائض {s?.slack ?? 0} {s?.critical ? '· حرج' : ''}
              </text>
            </g>
          );
        })}

        {/* Label divider line */}
        <line x1={labelW} x2={labelW} y1={0} y2={chartH - bottomPad} style={{ stroke: 'hsl(var(--border))' }} strokeWidth={1.5} />

        {/* Dependency arrows */}
        {tasks.map((t) => {
          const targetSched = byId.get(t.id);
          const targetRow = rowIndexById.get(t.id);
          if (!targetSched || targetRow === undefined) return null;

          return t.after.map((depId) => {
            const depTask = tasks.find((x) => x.id === depId);
            const depSched = byId.get(depId);
            const depRow = rowIndexById.get(depId);
            if (!depSched || depRow === undefined || !depTask) return null;

            const startX = depTask.days === 0
              ? xOfDate(depSched.end) + colW * 0.5 + 8
              : xOfDate(depSched.end) + colW;
            const startY = headerH + depRow * rowH + rowH / 2;
            const endX = t.days === 0
              ? xOfDate(targetSched.start) + colW * 0.5 - 8
              : xOfDate(targetSched.start);
            const endY = headerH + targetRow * rowH + rowH / 2;
            const midX = startX + 8;
            const isCritEdge = depSched.critical && targetSched.critical && depSched.ef === targetSched.es;

            const d = endX >= startX + 10
              ? `M ${startX} ${startY} L ${midX} ${startY} L ${midX} ${endY} L ${endX} ${endY}`
              : `M ${startX} ${startY} L ${startX + 8} ${startY} L ${startX + 8} ${startY + (endY > startY ? 12 : -12)} L ${endX - 8} ${startY + (endY > startY ? 12 : -12)} L ${endX - 8} ${endY} L ${endX} ${endY}`;

            return (
              <path
                key={`${depId}->${t.id}`}
                d={d}
                fill="none"
                style={{ stroke: isCritEdge ? 'hsl(var(--destructive))' : 'hsl(var(--muted-foreground))' }}
                strokeWidth={isCritEdge ? 1.8 : 1.1}
                strokeOpacity={isCritEdge ? 0.9 : 0.65}
                markerEnd={isCritEdge ? 'url(#gantt-arrow-crit)' : 'url(#gantt-arrow)'}
              />
            );
          });
        })}

        {/* Task bars + milestones + what-if ghost bars */}
        {tasks.map((t, rowIdx) => {
          const s = byId.get(t.id);
          if (!s) return null;
          const yCenter = headerH + rowIdx * rowH + rowH / 2;
          const barH = 20;
          const barY = yCenter - barH / 2;
          const donePct = Math.max(0, Math.min(100, t.done ?? 0));

          const delayed = delayedById.get(t.id);
          const moved = delayed && (delayed.start !== s.start || delayed.end !== s.end);

          if (t.days === 0) {
            const cx = xOfDate(s.start) + colW / 2;
            const r = 8;
            const delayedCx = delayed ? xOfDate(delayed.start) + colW / 2 : cx;
            return (
              <g key={`bar-${t.id}`}>
                {moved && (
                  <polygon
                    points={`${delayedCx},${yCenter - r} ${delayedCx + r},${yCenter} ${delayedCx},${yCenter + r} ${delayedCx - r},${yCenter}`}
                    fill="none"
                    style={{ stroke: 'hsl(var(--warning))' }}
                    strokeWidth={2}
                    strokeDasharray="3 2"
                  />
                )}
                <polygon
                  points={`${cx},${yCenter - r} ${cx + r},${yCenter} ${cx},${yCenter + r} ${cx - r},${yCenter}`}
                  style={{
                    fill: s.critical ? 'hsl(var(--destructive))' : 'hsl(var(--gold))',
                    stroke: 'hsl(var(--card))',
                  }}
                  strokeWidth={1.8}
                />
              </g>
            );
          }

          const x1 = xOfDate(s.start);
          const x2 = xOfDate(s.end) + colW;
          const width = Math.max(colW, x2 - x1);
          const progressW = (width * donePct) / 100;

          const dx1 = delayed ? xOfDate(delayed.start) : x1;
          const dx2 = delayed ? xOfDate(delayed.end) + colW : x2;
          const dWidth = Math.max(colW, dx2 - dx1);

          return (
            <g key={`bar-${t.id}`}>
              {moved && (
                <rect
                  x={dx1}
                  y={barY - 2}
                  width={dWidth}
                  height={barH + 4}
                  rx={6}
                  style={{ fill: 'hsl(var(--warning))', stroke: 'hsl(var(--warning))' }}
                  fillOpacity={0.2}
                  strokeWidth={1.8}
                  strokeDasharray="4 3"
                />
              )}
              <rect
                x={x1}
                y={barY}
                width={width}
                height={barH}
                rx={6}
                fill={s.critical ? 'url(#gantt-critical-hatch)' : 'hsl(var(--primary))'}
                fillOpacity={s.critical ? 1 : 0.82}
                style={{ stroke: s.critical ? 'hsl(var(--destructive))' : 'hsl(var(--primary))' }}
                strokeWidth={s.critical ? 2 : 1}
              />
              {donePct > 0 && (
                <rect
                  x={x1}
                  y={barY + barH - 5}
                  width={progressW}
                  height={5}
                  rx={2.5}
                  style={{ fill: 'hsl(var(--success))' }}
                />
              )}
              {width >= 44 && (
                <text
                  x={x1 + width / 2}
                  y={yCenter + 3.5}
                  textAnchor="middle"
                  style={{ fill: 'hsl(var(--primary-foreground))' }}
                  fontSize={9.5}
                  fontWeight={800}
                  direction="ltr"
                >
                  {donePct > 0 ? `${donePct}%` : `${t.days}d`}
                </text>
              )}
            </g>
          );
        })}

        {/* Today line */}
        {showTodayLine && (
          <g>
            <line
              x1={xOfDate(todayIso) + colW / 2}
              x2={xOfDate(todayIso) + colW / 2}
              y1={headerH}
              y2={chartH - bottomPad}
              style={{ stroke: 'hsl(var(--gold))' }}
              strokeWidth={2}
              strokeDasharray="4 3"
            />
            <text
              x={xOfDate(todayIso) + colW / 2}
              y={chartH - 8}
              textAnchor="middle"
              style={{ fill: 'hsl(var(--gold))' }}
              fontSize={10}
              fontWeight={800}
            >
              اليوم
            </text>
          </g>
        )}

        {/* Legend at bottom */}
        <g transform={`translate(${labelW + 8}, ${chartH - 12})`}>
          <rect x={0} y={-8} width={14} height={9} rx={2} fill="url(#gantt-critical-hatch)" style={{ stroke: 'hsl(var(--destructive))' }} strokeWidth={1} />
          <text x={20} y={0} style={{ fill: 'hsl(var(--muted-foreground))' }} fontSize={9.5} fontWeight={700}>مسار حرج</text>

          <rect x={84} y={-8} width={14} height={9} rx={2} style={{ fill: 'hsl(var(--primary))' }} />
          <text x={104} y={0} style={{ fill: 'hsl(var(--muted-foreground))' }} fontSize={9.5} fontWeight={700}>مهمة عادية</text>

          <rect x={176} y={-8} width={14} height={9} rx={2} style={{ fill: 'hsl(var(--muted))' }} />
          <text x={196} y={0} style={{ fill: 'hsl(var(--muted-foreground))' }} fontSize={9.5} fontWeight={700}>عطلة أسبوعية</text>

          <rect x={282} y={-8} width={14} height={9} rx={2} fill="url(#gantt-holiday-hatch)" style={{ stroke: 'hsl(var(--warning))' }} strokeWidth={0.8} />
          <text x={302} y={0} style={{ fill: 'hsl(var(--muted-foreground))' }} fontSize={9.5} fontWeight={700}>عطلة مضافة</text>
        </g>
      </svg>
    </div>
  );
};
