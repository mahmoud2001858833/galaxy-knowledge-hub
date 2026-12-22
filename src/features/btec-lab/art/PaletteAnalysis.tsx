import React, { useState } from 'react';
import { Check, Copy, Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabPanel } from '@/features/science-lab/LabKit';
import { downloadText } from '../shared/download';
import { colorName, hexToRgb, readableOn, rgbToHsl, rgbToOklch } from './color';
import {
  ANALYSIS_QUESTIONS,
  describeTemperature,
  type PaletteEntry,
} from './palette-extract';

interface PaletteAnalysisProps {
  palette: PaletteEntry[];
  histogram: number[];
  temp: number;
  sourceLabel: string;
  notes: Record<string, string>;
  onNoteChange: (id: string, value: string) => void;
}

export const PaletteAnalysis: React.FC<PaletteAnalysisProps> = ({
  palette,
  histogram,
  temp,
  sourceLabel,
  notes,
  onNoteChange,
}) => {
  const [copiedHex, setCopiedHex] = useState<string | null>(null);
  const [copyError, setCopyError] = useState('');

  const handleCopyHex = (hex: string) => {
    setCopyError('');
    if (!navigator.clipboard?.writeText) {
      setCopyError('تعذّر النسخ التلقائي على هذا المتصفح.');
      return;
    }
    navigator.clipboard
      .writeText(hex.toUpperCase())
      .then(() => {
        setCopiedHex(hex);
        window.setTimeout(() => setCopiedHex((cur) => (cur === hex ? null : cur)), 1600);
      })
      .catch(() => {
        setCopyError('تعذّر النسخ إلى الحافظة.');
      });
  };

  const handleDownloadNotes = () => {
    const lines = [
      `تحليل لوحة الألوان — ${sourceLabel}`,
      `الألوان المستخرجة: ${palette.map((e) => `${e.hex.toUpperCase()} (${Math.round(e.share * 100)}%)`).join(' ، ')}`,
      `درجة الحرارة اللونية: ${describeTemperature(temp)} (${temp.toFixed(2)})`,
      '',
      ...ANALYSIS_QUESTIONS.map((q) => `${q.prompt}\n${notes[q.id]?.trim() || '—'}\n`),
    ];
    downloadText(lines.join('\n'), 'palette-analysis-notes.txt');
  };

  const maxHist = Math.max(0.01, ...histogram);
  const tempPosPct = Math.round(((temp + 1) / 2) * 100);

  return (
    <div className="space-y-4">
      {/* Proportions bar + Extracted Swatches */}
      <LabPanel title="شريط النسب والألوان المستخرجة (Proportions & Swatches)">
        {palette.length === 0 ? (
          <p className="text-xs text-muted-foreground">لم يُعثر على بكسلات مرئية في هذه الصورة.</p>
        ) : (
          <div className="space-y-3">
            <div
              className="flex h-8 w-full overflow-hidden rounded-2xl border border-border"
              role="img"
              aria-label={`شريط نسب الألوان المستخرجة: ${palette
                .map((e) => `${colorName(hexToRgb(e.hex) ?? [128, 128, 128])} ${Math.round(e.share * 100)}%`)
                .join('، ')}`}
            >
              {palette.map((entry) => {
                const pct = Math.round(entry.share * 100);
                const rgb = hexToRgb(entry.hex) ?? [128, 128, 128];
                return (
                  <div
                    key={entry.hex}
                    style={{
                      width: `${Math.max(2, entry.share * 100)}%`,
                      backgroundColor: entry.hex,
                      color: readableOn(rgb),
                    }}
                    className="flex items-center justify-center font-mono text-[10px] font-black"
                    dir="ltr"
                    title={`${entry.hex.toUpperCase()} — ${pct}%`}
                  >
                    {pct >= 10 ? `${pct}%` : ''}
                  </div>
                );
              })}
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
              {palette.map((entry) => {
                const rgb = hexToRgb(entry.hex) ?? [128, 128, 128];
                const [h, s, l] = rgbToHsl(rgb);
                const [okL] = rgbToOklch(rgb);
                const fg = readableOn(rgb);
                const isCopied = copiedHex === entry.hex;
                return (
                  <button
                    key={entry.hex}
                    type="button"
                    onClick={() => handleCopyHex(entry.hex)}
                    className="flex flex-col justify-between rounded-2xl border border-border bg-background p-2.5 text-right transition hover:border-primary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <div
                      className="flex h-12 items-start justify-between rounded-xl border border-border/50 p-2"
                      style={{ backgroundColor: entry.hex, color: fg }}
                    >
                      <span className="font-mono text-[11px] font-black" dir="ltr">
                        {Math.round(entry.share * 100)}%
                      </span>
                      {isCopied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5 opacity-80" />}
                    </div>
                    <div className="mt-2 space-y-0.5">
                      <div className="text-xs font-black text-foreground">
                        {isCopied ? 'تم النسخ' : colorName(rgb)}
                      </div>
                      <div className="font-mono text-[11px] font-bold text-primary" dir="ltr">
                        {entry.hex.toUpperCase()}
                      </div>
                      <div className="font-mono text-[10px] text-muted-foreground" dir="ltr">
                        HSL {Math.round(h)}° {Math.round(s * 100)}% {Math.round(l * 100)}% · L{Math.round(okL * 100)}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
            {copyError && <p className="text-xs text-destructive">{copyError}</p>}
          </div>
        )}
      </LabPanel>

      {/* Value Histogram & Temperature Meter */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <LabPanel title="المدرج التكراري للقيم (Value Histogram)">
          <svg
            viewBox="0 0 320 120"
            className="block h-auto w-full"
            role="img"
            aria-label="المدرج التكراري لتوزيع السطوع من الداكن إلى الفاتح"
          >
            <line x1={12} y1={98} x2={308} y2={98} className="stroke-border" strokeWidth={1.5} />
            {histogram.map((v, idx) => {
              const barW = 296 / histogram.length - 3;
              const x = 12 + idx * (296 / histogram.length) + 1.5;
              const barH = Math.max(3, (v / maxHist) * 82);
              return (
                <rect
                  key={idx}
                  x={x}
                  y={98 - barH}
                  width={Math.max(4, barW)}
                  height={barH}
                  rx={3}
                  className="fill-primary/80"
                />
              );
            })}
            <text x={14} y={114} className="fill-muted-foreground text-[10px] font-bold">
              ظلال داكنة
            </text>
            <text x={160} y={114} textAnchor="middle" className="fill-muted-foreground text-[10px] font-bold">
              درجات متوسطة
            </text>
            <text x={306} y={114} textAnchor="end" className="fill-muted-foreground text-[10px] font-bold">
              إضاءة فاتحة
            </text>
          </svg>
        </LabPanel>

        <LabPanel title="ميزان الحرارة اللونية (Colour Temperature)">
          <div className="space-y-3 pt-1">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-foreground">{describeTemperature(temp)}</span>
              <span className="font-mono text-sm font-black text-primary" dir="ltr">
                {temp >= 0 ? `+${temp.toFixed(2)}` : temp.toFixed(2)}
              </span>
            </div>

            <div className="relative h-5 rounded-full border border-border bg-muted">
              <div
                className="h-full rounded-full"
                style={{
                  background:
                    'linear-gradient(to left, hsl(var(--destructive)), hsl(var(--warning)), hsl(var(--muted)), hsl(var(--primary)))',
                }}
              />
              <div
                className="absolute top-1/2 h-7 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-card bg-foreground shadow"
                style={{ left: `${tempPosPct}%` }}
                aria-hidden
              />
            </div>

            <div className="flex justify-between text-[11px] font-bold text-muted-foreground">
              <span>بارد (<span dir="ltr">-1</span>)</span>
              <span>متوازن (<span dir="ltr">0</span>)</span>
              <span>دافئ (<span dir="ltr">+1</span>)</span>
            </div>

            <p className="text-xs leading-relaxed text-muted-foreground">
              القيم الموجبة تدل على غلبة البرتقالي والأحمر والأصفر، والسالبة تدل على غلبة الأزرق والسماوي.
            </p>
          </div>
        </LabPanel>
      </div>

      {/* BTEC Evidence Analysis Notes */}
      <LabPanel title="ملاحظات التحليل البصري (تُحفظ محليا لمشروعك)">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs leading-relaxed text-muted-foreground">
              أجب عن هذه الأسئلة التوجيهية بأسلوبك الخاص لتنظيم فقرة التحليل اللوني في ملف أدلتك.
            </p>
            <Button type="button" size="sm" variant="outline" onClick={handleDownloadNotes} className="gap-1.5">
              <Download className="h-3.5 w-3.5" />
              تنزيل الملاحظات
            </Button>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {ANALYSIS_QUESTIONS.map((q) => (
              <div key={q.id} className="space-y-1.5">
                <label htmlFor={`pal-note-${q.id}`} className="block text-xs font-bold text-foreground">
                  {q.prompt}
                </label>
                <textarea
                  id={`pal-note-${q.id}`}
                  rows={2}
                  value={notes[q.id] ?? ''}
                  onChange={(e) => onNoteChange(q.id, e.target.value)}
                  placeholder={q.placeholder}
                  className="w-full rounded-xl border border-border bg-background p-2.5 text-xs leading-relaxed text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>
            ))}
          </div>
        </div>
      </LabPanel>
    </div>
  );
};
