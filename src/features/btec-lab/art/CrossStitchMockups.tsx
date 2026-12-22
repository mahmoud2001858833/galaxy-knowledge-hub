import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabChoice, LabPanel, fmt } from '@/features/science-lab/LabKit';
import { canvasToPng } from '../shared/download';
import { hexToRgb, readableOn } from './color';
import {
  CLOTH_SWATCHES,
  count,
  nameForColor,
  symbolForColor,
  threadLength,
  type StitchGrid,
} from './stitch-model';

type MockupKind = 'cushion' | 'shawl' | 'frame';

interface Props {
  grid: StitchGrid;
  clothId: string;
  clothCount: number;
  strands: number;
}

const PAGE_COLS = 25;
const PAGE_ROWS = 30;

function drawMiniPattern(
  ctx: CanvasRenderingContext2D,
  grid: StitchGrid,
  ox: number,
  oy: number,
  w: number,
  h: number,
) {
  const cell = Math.min(w / grid.cols, h / grid.rows);
  const startX = ox + (w - cell * grid.cols) / 2;
  const startY = oy + (h - cell * grid.rows) / 2;
  const pad = cell * 0.14;
  ctx.lineCap = 'round';
  ctx.lineWidth = Math.max(1, cell * 0.24);
  for (let r = 0; r < grid.rows; r++) {
    for (let c = 0; c < grid.cols; c++) {
      const hex = grid.cells[r * grid.cols + c];
      if (!hex) continue;
      const x = startX + c * cell;
      const y = startY + r * cell;
      ctx.strokeStyle = hex;
      ctx.beginPath();
      ctx.moveTo(x + pad, y + pad);
      ctx.lineTo(x + cell - pad, y + cell - pad);
      ctx.moveTo(x + cell - pad, y + pad);
      ctx.lineTo(x + pad, y + cell - pad);
      ctx.stroke();
    }
  }
}

const CrossStitchMockups: React.FC<Props> = ({ grid, clothId, clothCount, strands }) => {
  const [mockup, setMockup] = useState<MockupKind>('cushion');
  const [exportMsg, setExportMsg] = useState('');
  const mockupRef = useRef<HTMLCanvasElement>(null);

  const cloth = CLOTH_SWATCHES.find((c) => c.id === clothId) ?? CLOTH_SWATCHES[0];

  const pageLayout = useMemo(() => {
    const pagesX = Math.max(1, Math.ceil(grid.cols / PAGE_COLS));
    const pagesY = Math.max(1, Math.ceil(grid.rows / PAGE_ROWS));
    return { pagesX, pagesY, totalPages: pagesX * pagesY + 1 }; // +1 for key sheet
  }, [grid.cols, grid.rows]);

  useEffect(() => {
    const canvas = mockupRef.current;
    if (!canvas) return;
    const W = 520;
    const H = 380;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    canvas.style.width = '100%';
    canvas.style.height = 'auto';

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.save();
    ctx.scale(dpr, dpr);

    // Neutral studio backdrop
    const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
    bgGrad.addColorStop(0, '#e5e0d8');
    bgGrad.addColorStop(1, '#cfc7ba');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    if (mockup === 'cushion') {
      // Drop shadow
      ctx.fillStyle = 'rgba(0,0,0,0.16)';
      ctx.beginPath();
      ctx.ellipse(W / 2, H - 36, 150, 22, 0, 0, Math.PI * 2);
      ctx.fill();

      // Puffy square pillow silhouette
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(125, 62);
      ctx.quadraticCurveTo(W / 2, 42, 395, 62);
      ctx.quadraticCurveTo(415, H / 2 - 5, 395, 318);
      ctx.quadraticCurveTo(W / 2, 338, 125, 318);
      ctx.quadraticCurveTo(105, H / 2 - 5, 125, 62);
      ctx.closePath();
      ctx.fillStyle = cloth.bg;
      ctx.fill();
      ctx.clip();

      // Embroidery in center
      drawMiniPattern(ctx, grid, 148, 86, 224, 208);

      // Soft pillow cushion shading
      const rad = ctx.createRadialGradient(W / 2 - 30, 145, 30, W / 2, H / 2, 200);
      rad.addColorStop(0, 'rgba(255,255,255,0.12)');
      rad.addColorStop(0.65, 'rgba(0,0,0,0)');
      rad.addColorStop(1, 'rgba(0,0,0,0.28)');
      ctx.fillStyle = rad;
      ctx.fillRect(100, 40, 320, 310);

      // Piped border
      ctx.strokeStyle = cloth.weave;
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.restore();
    } else if (mockup === 'shawl') {
      // Draped shawl rectangle with fringes
      ctx.fillStyle = 'rgba(0,0,0,0.12)';
      ctx.fillRect(66, 98, 398, 204);

      ctx.fillStyle = cloth.bg;
      ctx.fillRect(60, 90, 400, 200);

      // Fringes left & right
      ctx.strokeStyle = cloth.weave;
      ctx.lineWidth = 2;
      for (let y = 96; y <= 284; y += 8) {
        ctx.beginPath();
        ctx.moveTo(60, y);
        ctx.lineTo(36, y);
        ctx.moveTo(460, y);
        ctx.lineTo(484, y);
        ctx.stroke();
      }

      // Repeat pattern across shawl band
      drawMiniPattern(ctx, grid, 78, 108, 175, 164);
      drawMiniPattern(ctx, grid, 267, 108, 175, 164);

      // Fabric fold shadows
      const folds = ctx.createLinearGradient(60, 0, 460, 0);
      folds.addColorStop(0, 'rgba(0,0,0,0.16)');
      folds.addColorStop(0.22, 'rgba(255,255,255,0.1)');
      folds.addColorStop(0.45, 'rgba(0,0,0,0.12)');
      folds.addColorStop(0.7, 'rgba(255,255,255,0.1)');
      folds.addColorStop(1, 'rgba(0,0,0,0.18)');
      ctx.fillStyle = folds;
      ctx.fillRect(60, 90, 400, 200);
    } else {
      // Wooden wall frame
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.fillRect(118, 42, 296, 306);

      // Outer wood frame
      ctx.fillStyle = '#5c3a21';
      ctx.fillRect(110, 34, 300, 310);
      ctx.strokeStyle = '#3b2413';
      ctx.lineWidth = 4;
      ctx.strokeRect(110, 34, 300, 310);

      // Cream mat board
      ctx.fillStyle = '#f6f2ea';
      ctx.fillRect(132, 56, 256, 266);

      // Inner bevel shadow
      ctx.fillStyle = cloth.bg;
      ctx.fillRect(154, 78, 212, 222);
      ctx.strokeStyle = 'rgba(0,0,0,0.18)';
      ctx.lineWidth = 2;
      ctx.strokeRect(154, 78, 212, 222);

      drawMiniPattern(ctx, grid, 164, 88, 192, 202);
    }

    ctx.restore();
  }, [grid, mockup, cloth]);

  const exportA4Page = async (px: number, py: number) => {
    // A4 aspect at 150 DPI: 1240 x 1754
    const W = 1240;
    const H = 1754;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, W, H);

    const startC = px * PAGE_COLS;
    const endC = Math.min(grid.cols, startC + PAGE_COLS);
    const startR = py * PAGE_ROWS;
    const endR = Math.min(grid.rows, startR + PAGE_ROWS);
    const cols = endC - startC;
    const rows = endR - startR;

    ctx.fillStyle = '#0f172a';
    ctx.font = '700 28px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`مخطط التطريز - صفحة (${px + 1}, ${py + 1}) من ${pageLayout.pagesX * pageLayout.pagesY}`, W - 70, 82);

    ctx.font = '600 18px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`Cols ${startC + 1}-${endC} | Rows ${startR + 1}-${endR} | ${clothCount} ct`, 70, 82);

    const marginX = 110;
    const marginY = 140;
    const cell = Math.min((W - marginX * 2) / cols, (H - marginY - 120) / rows, 44);

    for (let r = 0; r < rows; r++) {
      const gr = startR + r;
      const y = marginY + r * cell;
      for (let c = 0; c < cols; c++) {
        const gc = startC + c;
        const x = marginX + c * cell;
        const hex = grid.cells[gr * grid.cols + gc];
        if (hex) {
          ctx.fillStyle = hex;
          ctx.fillRect(x, y, cell, cell);
          const rgb = hexToRgb(hex) ?? [128, 128, 128];
          ctx.fillStyle = readableOn(rgb);
          ctx.font = `700 ${Math.floor(cell * 0.56)}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(symbolForColor(hex), x + cell / 2, y + cell / 2);
        }
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 1;
        ctx.strokeRect(x, y, cell, cell);
      }
    }

    // Bold 10th lines
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.6;
    for (let c = 0; c <= cols; c++) {
      if ((startC + c) % 10 === 0) {
        const x = marginX + c * cell;
        ctx.beginPath();
        ctx.moveTo(x, marginY);
        ctx.lineTo(x, marginY + rows * cell);
        ctx.stroke();
      }
    }
    for (let r = 0; r <= rows; r++) {
      if ((startR + r) % 10 === 0) {
        const y = marginY + r * cell;
        ctx.beginPath();
        ctx.moveTo(marginX, y);
        ctx.lineTo(marginX + cols * cell, y);
        ctx.stroke();
      }
    }

    // Row & col numbers
    ctx.fillStyle = '#334155';
    ctx.font = '700 16px monospace';
    ctx.textAlign = 'center';
    for (let c = 0; c < cols; c++) {
      if ((startC + c + 1) % 5 === 0 || c === 0) {
        ctx.fillText(String(startC + c + 1), marginX + (c + 0.5) * cell, marginY - 18);
      }
    }
    ctx.textAlign = 'right';
    for (let r = 0; r < rows; r++) {
      if ((startR + r + 1) % 5 === 0 || r === 0) {
        ctx.fillText(String(startR + r + 1), marginX - 12, marginY + (r + 0.5) * cell + 5);
      }
    }

    await canvasToPng(canvas, `cross-stitch-A4-p${px + 1}-${py + 1}.png`);
    setExportMsg(`تم حفظ صفحة A4 (${px + 1}-${py + 1}).`);
  };

  const exportA4KeyPage = async () => {
    const W = 1240;
    const H = 1754;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = '#0f172a';
    ctx.font = '700 32px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('مفتاح الرموز وأطوال الخيوط (A4)', W - 80, 95);

    const rows = count(grid);
    let y = 170;
    ctx.font = '700 22px sans-serif';
    ctx.fillText('الرمز واللون', W - 80, y);
    ctx.fillText('عدد الغرز', 580, y);
    ctx.fillText('طول الخيط (م)', 340, y);
    y += 22;
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(80, y);
    ctx.lineTo(W - 80, y);
    ctx.stroke();
    y += 45;

    for (const row of rows) {
      ctx.fillStyle = row.color;
      ctx.fillRect(W - 130, y - 28, 40, 40);
      const rgb = hexToRgb(row.color) ?? [128, 128, 128];
      ctx.fillStyle = readableOn(rgb);
      ctx.font = '700 24px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(symbolForColor(row.color), W - 110, y);

      ctx.fillStyle = '#0f172a';
      ctx.font = '600 22px sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(nameForColor(row.color), W - 150, y);

      ctx.font = '700 22px monospace';
      ctx.textAlign = 'right';
      ctx.fillText(String(row.stitches), 580, y);
      ctx.fillText(fmt(threadLength(row.stitches, clothCount, strands), 2), 340, y);
      y += 58;
    }

    await canvasToPng(canvas, 'cross-stitch-A4-key.png');
    setExportMsg('تم حفظ صفحة مفتاح الرموز بصيغة A4.');
  };

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <LabPanel title="معاينة على قطع جاهزة (Mock-ups)">
        <div className="space-y-3">
          <LabChoice
            label="نوع القطعة للمعاينة"
            value={mockup}
            onChange={setMockup}
            options={[
              { id: 'cushion', label: 'وسادة' },
              { id: 'shawl', label: 'شال' },
              { id: 'frame', label: 'إطار خشبي' },
            ]}
          />
          <canvas
            ref={mockupRef}
            role="img"
            aria-label={`معاينة التطريز على ${mockup === 'cushion' ? 'وسادة' : mockup === 'shawl' ? 'شال' : 'إطار خشبي'}`}
            className="block w-full rounded-2xl border border-border"
          />
        </div>
      </LabPanel>

      <LabPanel title="تصدير مخطط متعدد الصفحات (A4 Print Chart)">
        <div className="space-y-3">
          <p className="text-xs leading-relaxed text-muted-foreground">
            يقسّم المخطط الكبير تلقائيا إلى صفحات <span dir="ltr">A4</span> (25×30 غرزة لكل صفحة) مع خطوط كل عشر غرز، بالإضافة إلى صفحة مستقلة لمفتاح الرموز وأطوال الخيوط.
          </p>
          <div className="text-xs font-bold text-foreground">
            عدد الصفحات المطلوبة: {pageLayout.totalPages} ({pageLayout.pagesX * pageLayout.pagesY} للغرز + صفحة المفتاح)
          </div>
          <div className="flex flex-wrap gap-2">
            {Array.from({ length: pageLayout.pagesY }, (_, py) =>
              Array.from({ length: pageLayout.pagesX }, (_, px) => (
                <Button
                  key={`${px}-${py}`}
                  type="button"
                  size="sm"
                  variant="outline"
                  className="gap-1.5"
                  onClick={() => void exportA4Page(px, py)}
                >
                  <Printer className="h-3.5 w-3.5" />
                  صفحة ({px + 1}، {py + 1})
                </Button>
              )),
            )}
            <Button type="button" size="sm" className="gap-1.5" onClick={() => void exportA4KeyPage()}>
              <Download className="h-3.5 w-3.5" />
              صفحة مفتاح الرموز (A4)
            </Button>
          </div>
          {exportMsg && (
            <p className="text-xs font-bold text-success" aria-live="polite">
              {exportMsg}
            </p>
          )}
        </div>
      </LabPanel>
    </div>
  );
};

export default CrossStitchMockups;
