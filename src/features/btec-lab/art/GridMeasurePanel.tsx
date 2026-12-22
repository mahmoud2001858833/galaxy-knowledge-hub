import React from 'react';
import { LabChoice, LabPanel, LabReadouts, fmt } from '@/features/science-lab/LabKit';
import { NumberInput } from '../shared/DraftInput';
import {
  GRID_ART_COLORS,
  enlargeRatio,
  sightSizeRatio,
  type MeasureSegment,
} from './grid-transfer';

interface Props {
  activeLine: 'A' | 'B';
  onActiveLineChange: (line: 'A' | 'B') => void;
  lineA: MeasureSegment;
  lineB: MeasureSegment;
  imgW: number;
  imgH: number;
  srcCmW: number;
  srcCmH: number;
  dstCmW: number;
  dstCmH: number;
  onSrcCmW: (v: number) => void;
  onSrcCmH: (v: number) => void;
  onDstCmW: (v: number) => void;
  onDstCmH: (v: number) => void;
  onResetLines: () => void;
}

const inputCls =
  'min-w-0 w-full rounded-xl border border-border bg-background px-2.5 py-1.5 text-left font-mono text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

/** مساعد القياس: نسبة خطين على الصورة (Sight-Size) وحاسبة نسبة التكبير والتصغير. */
export const GridMeasurePanel: React.FC<Props> = ({
  activeLine,
  onActiveLineChange,
  lineA,
  lineB,
  imgW,
  imgH,
  srcCmW,
  srcCmH,
  dstCmW,
  dstCmH,
  onSrcCmW,
  onSrcCmH,
  onDstCmW,
  onDstCmH,
  onResetLines,
}) => {
  const pxA: MeasureSegment = {
    x1: lineA.x1 * imgW,
    y1: lineA.y1 * imgH,
    x2: lineA.x2 * imgW,
    y2: lineA.y2 * imgH,
  };
  const pxB: MeasureSegment = {
    x1: lineB.x1 * imgW,
    y1: lineB.y1 * imgH,
    x2: lineB.x2 * imgW,
    y2: lineB.y2 * imgH,
  };

  const ss = sightSizeRatio(pxA, pxB);
  const enl = enlargeRatio(srcCmW, srcCmH, dstCmW, dstCmH);

  return (
    <div className="space-y-4">
      <LabPanel title="قياس النسبة بين خطين (Sight-Size)">
        <div className="space-y-3">
          <p className="text-xs leading-relaxed text-muted-foreground">
            اختر أحد الخطين ثم اسحب على الصورة لتحديد طول مرجعي (مثل ارتفاع الرأس) ومقارنته بطول آخر (مثل عرض الكتفين).
          </p>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <LabChoice
              label="الخط النشط للرسم"
              value={activeLine}
              onChange={(v) => onActiveLineChange(v as 'A' | 'B')}
              options={[
                { id: 'A', label: 'الخط أ (أزرق)' },
                { id: 'B', label: 'الخط ب (كهرماني)' },
              ]}
            />
            <button
              type="button"
              onClick={onResetLines}
              className="rounded-xl border border-border bg-card px-3 py-1.5 text-xs font-bold text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              إعادة الخطين
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <span
                className="inline-block h-2.5 w-5 rounded-full"
                style={{ backgroundColor: GRID_ART_COLORS.lineA }}
                aria-hidden
              />
              <span>الخط أ:</span>
              <span className="font-mono font-bold text-foreground" dir="ltr">
                {Math.round(ss.lenA)} px
              </span>
            </span>
            <span className="flex items-center gap-1.5">
              <span
                className="inline-block h-2.5 w-5 rounded-full"
                style={{ backgroundColor: GRID_ART_COLORS.lineB }}
                aria-hidden
              />
              <span>الخط ب:</span>
              <span className="font-mono font-bold text-foreground" dir="ltr">
                {Math.round(ss.lenB)} px
              </span>
            </span>
          </div>
          <LabReadouts
            items={[
              {
                label: 'نسبة أ إلى ب',
                value: ss.ratioAtoB > 0 ? `${fmt(ss.ratioAtoB, 2)} : 1` : '—',
                tone: 'primary',
              },
              {
                label: 'نسبة ب إلى أ',
                value: ss.ratioBtoA > 0 ? `${fmt(ss.ratioBtoA, 2)} : 1` : '—',
                tone: 'gold',
              },
              {
                label: 'طول أ من ب',
                value: `${Math.round(ss.percent)}%`,
                tone: 'success',
              },
              {
                label: 'فرق الطول',
                value: fmt(Math.abs(ss.lenA - ss.lenB), 0),
                unit: 'px',
                tone: 'warning',
              },
            ]}
          />
        </div>
      </LabPanel>

      <LabPanel title="حاسبة نسبة التكبير والتصغير (Enlarge Ratio)">
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <label className="space-y-1 text-xs font-bold text-foreground">
              <span>عرض المرجع (سم)</span>
              <NumberInput
                value={srcCmW}
                onNumber={(v) => v > 0 && onSrcCmW(Math.min(500, v))}
                min={1}
                max={500}
                step={0.5}
                dir="ltr"
                className={inputCls}
              />
            </label>
            <label className="space-y-1 text-xs font-bold text-foreground">
              <span>ارتفاع المرجع (سم)</span>
              <NumberInput
                value={srcCmH}
                onNumber={(v) => v > 0 && onSrcCmH(Math.min(500, v))}
                min={1}
                max={500}
                step={0.5}
                dir="ltr"
                className={inputCls}
              />
            </label>
            <label className="space-y-1 text-xs font-bold text-foreground">
              <span>عرض اللوحة (سم)</span>
              <NumberInput
                value={dstCmW}
                onNumber={(v) => v > 0 && onDstCmW(Math.min(500, v))}
                min={1}
                max={500}
                step={0.5}
                dir="ltr"
                className={inputCls}
              />
            </label>
            <label className="space-y-1 text-xs font-bold text-foreground">
              <span>ارتفاع اللوحة (سم)</span>
              <NumberInput
                value={dstCmH}
                onNumber={(v) => v > 0 && onDstCmH(Math.min(500, v))}
                min={1}
                max={500}
                step={0.5}
                dir="ltr"
                className={inputCls}
              />
            </label>
          </div>
          <LabReadouts
            items={[
              { label: 'معامل التكبير', value: `×${fmt(enl.scale, 2)}`, tone: 'primary' },
              { label: 'النسبة المئوية', value: `${Math.round(enl.percent)}%`, tone: 'gold' },
              { label: 'العرض المناسب', value: fmt(enl.fitW, 1), unit: 'سم', tone: 'success' },
              { label: 'الارتفاع المناسب', value: fmt(enl.fitH, 1), unit: 'سم', tone: 'warning' },
            ]}
          />
        </div>
      </LabPanel>
    </div>
  );
};
