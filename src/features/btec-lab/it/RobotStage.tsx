import React from 'react';
import type { Dir, RobotFrame, RobotLevel } from './robot-engine';

interface RobotStageProps {
  level: RobotLevel;
  frame: RobotFrame;
  crashed?: boolean;
}

const DIR_ROTATION: Record<Dir, number> = {
  N: 0,
  E: 90,
  S: 180,
  W: 270,
};

const DIR_AR: Record<Dir, string> = {
  N: 'شمالا',
  E: 'شرقا',
  S: 'جنوبا',
  W: 'غربا',
};

export const RobotStage: React.FC<RobotStageProps> = ({ level, frame, crashed }) => {
  const cell = 56;
  const pad = 28;
  const W = level.width * cell + pad * 2;
  const H = level.height * cell + pad * 2;

  const wallSet = new Set(level.walls.map(([x, y]) => `${x},${y}`));
  const itemSet = new Set(frame.items.map(([x, y]) => `${x},${y}`));
  const dropSet = new Set((level.dropZones ?? []).map(([x, y]) => `${x},${y}`));
  const droppedSet = new Set(frame.dropped.map(([x, y]) => `${x},${y}`));

  const rx = pad + frame.x * cell + cell / 2;
  const ry = pad + frame.y * cell + cell / 2;

  return (
    <div className="space-y-2.5 p-3 sm:p-4">
      {/* Legend */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold text-muted-foreground">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1">
            <span className="h-3 w-3 rounded-sm" style={{ backgroundColor: 'hsl(var(--primary))' }} /> الروبوت
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-3 w-3 rounded-sm" style={{ backgroundColor: 'hsl(var(--success))' }} /> الهدف
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-3 w-3 rotate-45" style={{ backgroundColor: 'hsl(var(--gold))' }} /> عنصر
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-3 w-3 rounded-sm border border-dashed" style={{ borderColor: 'hsl(var(--chart-4))' }} /> موقع تسليم
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-3 w-3 rounded-sm" style={{ backgroundColor: 'hsl(var(--foreground) / 0.78)' }} /> جدار
          </span>
        </div>
        <span className="font-mono text-xs text-foreground" dir="ltr">
          ({frame.x}, {frame.y}) · {DIR_AR[frame.dir]}
        </span>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-border bg-card p-2">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="mx-auto block h-auto w-full max-w-[540px]"
          role="img"
          aria-label={`خريطة الروبوت بحجم ${level.width} في ${level.height}؛ الروبوت عند الإحداثي (${frame.x}، ${frame.y}) متجها ${DIR_AR[frame.dir]}، والهدف عند (${level.goal.x}، ${level.goal.y})`}
        >
          {/* Coordinate indices LTR */}
          {Array.from({ length: level.width }, (_, x) => (
            <text
              key={`cx-${x}`}
              x={pad + x * cell + cell / 2}
              y={18}
              textAnchor="middle"
              fontSize={11}
              fontWeight={700}
              style={{ fill: 'hsl(var(--muted-foreground))' }}
            >
              {x}
            </text>
          ))}
          {Array.from({ length: level.height }, (_, y) => (
            <text
              key={`cy-${y}`}
              x={14}
              y={pad + y * cell + cell / 2 + 4}
              textAnchor="middle"
              fontSize={11}
              fontWeight={700}
              style={{ fill: 'hsl(var(--muted-foreground))' }}
            >
              {y}
            </text>
          ))}

          {/* Grid tiles */}
          {Array.from({ length: level.height }, (_, y) =>
            Array.from({ length: level.width }, (_, x) => {
              const k = `${x},${y}`;
              const isWall = wallSet.has(k);
              const isGoal = x === level.goal.x && y === level.goal.y;
              const isDrop = dropSet.has(k);
              const isDropped = droppedSet.has(k);
              const hasItem = itemSet.has(k);
              const tx = pad + x * cell;
              const ty = pad + y * cell;

              return (
                <g key={k}>
                  <rect
                    x={tx + 2}
                    y={ty + 2}
                    width={cell - 4}
                    height={cell - 4}
                    rx={10}
                    style={{
                      fill: isWall
                        ? 'hsl(var(--foreground) / 0.82)'
                        : isGoal
                          ? 'hsl(var(--success) / 0.16)'
                          : 'hsl(var(--background))',
                      stroke: isGoal ? 'hsl(var(--success))' : 'hsl(var(--border))',
                    }}
                    strokeWidth={isGoal ? 2.2 : 1.2}
                  />

                  {/* Wall brick lines */}
                  {isWall && (
                    <g opacity={0.28}>
                      <line x1={tx + 8} x2={tx + cell - 8} y1={ty + cell / 2} y2={ty + cell / 2} style={{ stroke: 'hsl(var(--background))' }} strokeWidth={1.5} />
                      <line x1={tx + cell / 2} x2={tx + cell / 2} y1={ty + 8} y2={ty + cell / 2} style={{ stroke: 'hsl(var(--background))' }} strokeWidth={1.5} />
                    </g>
                  )}

                  {/* Drop Zone */}
                  {isDrop && (
                    <rect
                      x={tx + 9}
                      y={ty + 9}
                      width={cell - 18}
                      height={cell - 18}
                      rx={7}
                      fill="none"
                      strokeDasharray="4 3"
                      strokeWidth={2}
                      style={{ stroke: isDropped ? 'hsl(var(--success))' : 'hsl(var(--chart-4))' }}
                    />
                  )}

                  {/* Goal Flag */}
                  {isGoal && (
                    <g>
                      <line
                        x1={tx + cell * 0.36}
                        y1={ty + cell * 0.78}
                        x2={tx + cell * 0.36}
                        y2={ty + cell * 0.22}
                        style={{ stroke: 'hsl(var(--success))' }}
                        strokeWidth={2.5}
                        strokeLinecap="round"
                      />
                      <polygon
                        points={`${tx + cell * 0.36},${ty + cell * 0.22} ${tx + cell * 0.76},${ty + cell * 0.36} ${tx + cell * 0.36},${ty + cell * 0.5}`}
                        style={{ fill: 'hsl(var(--success))' }}
                      />
                    </g>
                  )}

                  {/* Collectible gem item */}
                  {hasItem && (
                    <polygon
                      points={`${tx + cell / 2},${ty + 14} ${tx + cell - 14},${ty + cell / 2} ${tx + cell / 2},${ty + cell - 14} ${tx + 14},${ty + cell / 2}`}
                      style={{ fill: 'hsl(var(--gold))', stroke: 'hsl(var(--gold-foreground))' }}
                      strokeWidth={1.5}
                    />
                  )}

                  {/* Dropped item marker */}
                  {isDropped && (
                    <circle
                      cx={tx + cell / 2}
                      cy={ty + cell / 2}
                      r={7}
                      style={{ fill: 'hsl(var(--success))', stroke: 'hsl(var(--card))' }}
                      strokeWidth={2}
                    />
                  )}
                </g>
              );
            }),
          )}

          {/* Friendly Robot */}
          <g
            transform={`translate(${rx}, ${ry}) rotate(${DIR_ROTATION[frame.dir]})`}
            style={{ transition: 'transform 180ms ease-out' }}
          >
            {/* Direction pointer nose */}
            <polygon
              points="0,-24 -7,-14 7,-14"
              style={{ fill: crashed ? 'hsl(var(--destructive))' : 'hsl(var(--gold))' }}
            />
            {/* Body */}
            <rect
              x={-16}
              y={-14}
              width={32}
              height={28}
              rx={9}
              style={{
                fill: crashed ? 'hsl(var(--destructive))' : 'hsl(var(--primary))',
                stroke: 'hsl(var(--card))',
              }}
              strokeWidth={2.5}
            />
            {/* Visor */}
            <rect x={-11} y={-9} width={22} height={10} rx={4} style={{ fill: 'hsl(var(--background))' }} />
            {/* Eyes */}
            <circle cx={-5} cy={-4} r={2.3} style={{ fill: crashed ? 'hsl(var(--destructive))' : 'hsl(var(--chart-1))' }} />
            <circle cx={5} cy={-4} r={2.3} style={{ fill: crashed ? 'hsl(var(--destructive))' : 'hsl(var(--chart-1))' }} />
            {/* Holding badge */}
            {frame.holding > 0 && (
              <circle cx={0} cy={8} r={5} style={{ fill: 'hsl(var(--gold))' }} />
            )}
          </g>
        </svg>
      </div>
    </div>
  );
};
