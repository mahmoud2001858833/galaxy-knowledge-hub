import React, { useMemo, useRef, useState } from 'react';
import { CheckCircle2, Download, Eraser, TriangleAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabPanel } from '@/features/science-lab/LabKit';
import { downloadSvg, svgToPng } from '../shared/download';
import { analyzeKuficGrid, KUFIC_STARTERS } from './islamic-geometry';

interface Props {
  cols: number;
  rows: number;
  cells: boolean[];
  onChange: (next: boolean[]) => void;
}

const CELL = 26;

const IslamicPatternKufic: React.FC<Props> = ({ cols, rows, cells, onChange }) => {
  const svgRef = useRef<SVGSVGElement>(null);
  const [drawValue, setDrawValue] = useState<boolean | null>(null);
  const [cursor, setCursor] = useState<{ r: number; c: number }>({ r: 2, c: 2 });
  const [showCheck, setShowCheck] = useState(true);

  const report = useMemo(() => analyzeKuficGrid(cells, cols, rows), [cells, cols, rows]);

  const setCell = (r: number, c: number, val: boolean) => {
    if (r < 0 || r >= rows || c < 0 || c >= cols) return;
    const idx = r * cols + c;
    if (cells[idx] === val) return;
    const next = [...cells];
    next[idx] = val;
    onChange(next);
  };

  const cellFromPointer = (e: React.PointerEvent<SVGSVGElement>): { r: number; c: number } | null => {
    const el = svgRef.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    const x = ((e.clientX - rect.left) / rect.width) * (cols * CELL);
    const y = ((e.clientY - rect.top) / rect.height) * (rows * CELL);
    const c = Math.floor(x / CELL);
    const r = Math.floor(y / CELL);
    if (r < 0 || r >= rows || c < 0 || c >= cols) return null;
    return { r, c };
  };

  const loadStarter = (id: string) => {
    const s = KUFIC_STARTERS.find((k) => k.id === id);
    if (!s) return;
    const next = Array.from({ length: cols * rows }, () => false);
    for (let r = 0; r < Math.min(rows, s.rows); r++) {
      for (let c = 0; c < Math.min(cols, s.cols); c++) {
        next[r * cols + c] = s.pattern[r]?.[c] === '#';
      }
    }
    onChange(next);
  };

  const handleKeyDown = (e: React.KeyboardEvent<SVGSVGElement>) => {
    let { r, c } = cursor;
    if (e.key === 'ArrowUp') { e.preventDefault(); r = Math.max(0, r - 1); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); r = Math.min(rows - 1, r + 1); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); c = Math.min(cols - 1, c + 1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); c = Math.max(0, c - 1); }
    else if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      setCell(r, c, !cells[r * cols + c]);
      return;
    } else return;
    setCursor({ r, c });
  };

  const W = cols * CELL;
  const H = rows * CELL;

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)]">
      <div className="space-y-4">
        <LabPanel title="نماذج بداية (كلمات يومية)">
          <p className="mb-3 text-xs leading-relaxed text-muted-foreground">
            في الخط الكوفي المربع (Square Kufic) يكون سمك الخط والفراغ الأبيض بين الحروف متساويين بمقدار مربع واحد.
          </p>
          <div className="flex flex-wrap gap-2">
            {KUFIC_STARTERS.map((s) => (
              <Button key={s.id} type="button" size="sm" variant="outline" onClick={() => loadStarter(s.id)}>
                {s.label}
              </Button>
            ))}
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="gap-1.5"
              onClick={() => onChange(Array.from({ length: cols * rows }, () => false))}
            >
              <Eraser className="h-3.5 w-3.5" />
              امسح الشبكة
            </Button>
          </div>
        </LabPanel>

        <LabPanel title="فحص توازن السواد والبياض">
          <div className="space-y-3" aria-live="polite">
            <div className="flex items-start gap-2 rounded-2xl border border-border bg-background p-3">
              {report.balanced ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" />
              ) : (
                <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
              )}
              <p className="text-xs leading-relaxed text-foreground">{report.summary}</p>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl border border-border bg-background p-2">
                <div className="text-[11px] text-muted-foreground">مربعات مملوءة</div>
                <div className="font-mono text-base font-black text-primary" dir="ltr">{report.filled}</div>
              </div>
              <div className="rounded-xl border border-border bg-background p-2">
                <div className="text-[11px] text-muted-foreground">نسبة السواد</div>
                <div className="font-mono text-base font-black text-foreground" dir="ltr">{report.ratioPct}%</div>
              </div>
              <div className="rounded-xl border border-border bg-background p-2">
                <div className="text-[11px] text-muted-foreground">ملاحظات</div>
                <div className="font-mono text-base font-black text-warning" dir="ltr">
                  {report.thickBlocks + report.diagonalTouches}
                </div>
              </div>
            </div>

            <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-foreground">
              <input
                type="checkbox"
                checked={showCheck}
                onChange={(e) => setShowCheck(e.target.checked)}
                className="h-4 w-4 accent-primary"
              />
              إظهار نقاط الملاحظة على الشبكة
            </label>
          </div>
        </LabPanel>

        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="gap-1.5"
            onClick={() => svgRef.current && downloadSvg(svgRef.current, 'square-kufic.svg')}
          >
            <Download className="h-4 w-4" />
            حفظ SVG
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="gap-1.5"
            onClick={() => svgRef.current && void svgToPng(svgRef.current, 'square-kufic.png', 1600)}
          >
            <Download className="h-4 w-4" />
            حفظ PNG
          </Button>
        </div>
      </div>

      <div className="rounded-3xl border border-border bg-background p-4 shadow-inner">
        <p className="mb-2 text-xs text-muted-foreground">
          اضغط واسحب لتلوين المربعات أو مسحها، أو استعمل الأسهم ومفتاح المسافة بلوحة المفاتيح.
        </p>
        <svg
          ref={svgRef}
          viewBox={`0 0 ${W} ${H}`}
          tabIndex={0}
          role="img"
          aria-label={`شبكة الخط الكوفي المربع بمقاس ${cols} في ${rows}، فيها ${report.filled} مربعا مملوءا`}
          className="mx-auto block h-auto w-full max-w-[600px] cursor-crosshair rounded-xl border border-border focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          style={{ touchAction: 'none' }}
          onKeyDown={handleKeyDown}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            const hit = cellFromPointer(e);
            if (!hit) return;
            const nextVal = !cells[hit.r * cols + hit.c];
            setDrawValue(nextVal);
            setCursor(hit);
            setCell(hit.r, hit.c, nextVal);
          }}
          onPointerMove={(e) => {
            if (drawValue === null) return;
            const hit = cellFromPointer(e);
            if (hit) {
              setCursor(hit);
              setCell(hit.r, hit.c, drawValue);
            }
          }}
          onPointerUp={() => setDrawValue(null)}
          onPointerCancel={() => setDrawValue(null)}
        >
          <rect x={0} y={0} width={W} height={H} className="fill-card" />
          {cells.map((filled, idx) => {
            const r = Math.floor(idx / cols);
            const c = idx % cols;
            return (
              <rect
                key={idx}
                x={c * CELL}
                y={r * CELL}
                width={CELL}
                height={CELL}
                className={filled ? 'fill-foreground stroke-border/40' : 'fill-card stroke-border/60'}
                strokeWidth={0.8}
              />
            );
          })}

          {showCheck &&
            report.issues.map((issue, i) => (
              <rect
                key={i}
                x={issue.c * CELL + 2}
                y={issue.r * CELL + 2}
                width={CELL * 2 - 4}
                height={CELL * 2 - 4}
                fill="none"
                style={{ stroke: issue.kind === 'thick-block' ? 'hsl(var(--destructive))' : 'hsl(var(--warning))' }}
                strokeWidth={2.2}
                strokeDasharray={issue.kind === 'diagonal-touch' ? '4 3' : undefined}
                pointerEvents="none"
              />
            ))}

          {/* Keyboard focus cursor */}
          <rect
            x={cursor.c * CELL + 1.5}
            y={cursor.r * CELL + 1.5}
            width={CELL - 3}
            height={CELL - 3}
            fill="none"
            style={{ stroke: 'hsl(var(--primary))' }}
            strokeWidth={2}
            pointerEvents="none"
          />
        </svg>
      </div>
    </div>
  );
};

export default IslamicPatternKufic;
