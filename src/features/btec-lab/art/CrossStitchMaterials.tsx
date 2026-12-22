import React from 'react';
import { Button } from '@/components/ui/button';
import { LabLaw, LabPanel, LabReadouts, fmt } from '@/features/science-lab/LabKit';
import {
  STARTER_MOTIFS,
  nameForColor,
  symbolForColor,
  threadLength,
} from './stitch-model';

interface Props {
  rows: { color: string; stitches: number }[];
  totalStitches: number;
  totalMeters: number;
  size: { width: number; height: number };
  clothCount: number;
  strands: number;
  onLoadStarter: (id: string) => void;
}

const CrossStitchMaterials: React.FC<Props> = ({
  rows,
  totalStitches,
  totalMeters,
  size,
  clothCount,
  strands,
  onLoadStarter,
}) => (
  <>
    <LabReadouts
      items={[
        { label: 'إجمالي الغرز', value: String(totalStitches) },
        { label: 'عدد الألوان', value: String(rows.length), tone: 'gold' },
        { label: 'المقاس النهائي', value: `${fmt(size.width, 1)}×${fmt(size.height, 1)}`, unit: 'سم', tone: 'success' },
        { label: 'إجمالي الخيط', value: fmt(totalMeters, 2), unit: 'م', tone: 'warning' },
      ]}
    />

    <LabPanel title="12 نقشة هندسية للبداية">
      <p className="mb-3 text-xs leading-relaxed text-muted-foreground">
        اضغط على أي نقشة لوضعها على الشبكة وتعديلها. تختلف أسماء النقوش التراثية من قرية إلى أخرى ومن منطقة إلى أخرى، لذلك تُعرض هنا بأسماء وصفية هندسية.
      </p>
      <div className="flex flex-wrap gap-1.5">
        {STARTER_MOTIFS.map((m) => (
          <Button key={m.id} type="button" size="sm" variant="outline" onClick={() => onLoadStarter(m.id)}>
            {m.name}
          </Button>
        ))}
      </div>
    </LabPanel>

    {rows.length > 0 && (
      <LabPanel title="جدول الخيوط والأطوال المقدّرة">
        <div className="relative overflow-x-auto">
          <table className="w-full min-w-[420px] border-collapse text-right text-xs">
            <thead>
              <tr className="border-b border-border text-muted-foreground">
                <th className="py-2 pe-3 font-bold">اللون</th>
                <th className="px-2 py-2 font-bold">الرمز</th>
                <th className="px-2 py-2 font-bold">الغرز</th>
                <th className="px-2 py-2 font-bold">طول الخيط (م)</th>
                <th className="px-2 py-2 font-bold">شلات 8م</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const meters = threadLength(r.stitches, clothCount, strands);
                return (
                  <tr key={r.color} className="border-b border-border/50">
                    <td className="py-2 pe-3 font-bold text-foreground">
                      <span className="inline-flex items-center gap-2">
                        <span
                          className="inline-block h-4 w-4 rounded border border-border"
                          style={{ backgroundColor: r.color }}
                          aria-hidden
                        />
                        {nameForColor(r.color)}
                      </span>
                    </td>
                    <td className="px-2 py-2 font-bold">{symbolForColor(r.color)}</td>
                    <td className="px-2 py-2 font-mono" dir="ltr">{r.stitches}</td>
                    <td className="px-2 py-2 font-mono" dir="ltr">{fmt(meters, 2)}</td>
                    <td className="px-2 py-2 font-mono" dir="ltr">{fmt(meters / 48, 2)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </LabPanel>
    )}

    <LabLaw
      title="حساب مقاس التطريز وطول الخيط (Thread & Cloth Formula)"
      formulas={[
        'W = (cols / count) × 2.54 cm',
        'L = N × strands × (2√2 + 2) × (0.0254 / count) × 1.25 m',
      ]}
      note="تقطع كل غرزة إكس قطرين في الوجه الأمامي (2√2) وخطين في الوجه الخلفي (2)، ويُضاف هامش 25% لعقد البداية والنهاية والانتقال بين الغرز. تحتوي الشلة القياسية (8 متر × 6 فتلات) على 48 مترا من الفتلة المفردة."
    />
  </>
);

export default CrossStitchMaterials;
