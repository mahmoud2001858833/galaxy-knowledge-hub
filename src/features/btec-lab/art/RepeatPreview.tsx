import React, { useEffect, useRef, useState } from 'react';
import { Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabChoice } from '@/features/science-lab/LabKit';
import { canvasToPng } from '../shared/download';
import { renderTileToCanvas } from './repeat-render';
import {
  placements,
  seamCheck,
  type Colourway,
  type RepeatKind,
  type SeamReport,
  type TileLayer,
} from './repeat-tile';

export type PreviewMode = 'repeat' | 'fabric' | 'wallpaper' | 'wrap' | 'mug';

function drawRepeatedSurface(
  ctx: CanvasRenderingContext2D,
  tileCanvas: HTMLCanvasElement,
  kind: RepeatKind,
  W: number,
  H: number,
  tileSize: number,
  bg: string,
) {
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  const cols = Math.ceil(W / tileSize) + 2;
  const rows = Math.ceil(H / (kind === 'hex' ? tileSize * 0.75 : tileSize)) + 2;
  const list = placements(kind, cols, rows, tileSize, tileSize);

  for (const p of list) {
    // Shift by -tileSize so brick/half-drop/hex offsets cover x=0 and y=0 completely
    const cx = p.x - tileSize + tileSize / 2;
    const cy = p.y - tileSize + tileSize / 2;
    ctx.save();
    ctx.translate(cx, cy);
    if (p.rot !== 0) ctx.rotate((p.rot * Math.PI) / 180);
    if (p.flipX || p.flipY) ctx.scale(p.flipX ? -1 : 1, p.flipY ? -1 : 1);

    if (kind === 'hex') {
      const r = tileSize / 2;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 3;
        const hx = r * 1.155 * Math.cos(a);
        const hy = r * Math.sin(a);
        if (i === 0) ctx.moveTo(hx, hy);
        else ctx.lineTo(hx, hy);
      }
      ctx.closePath();
      ctx.clip();
    }

    ctx.drawImage(tileCanvas, -tileSize / 2, -tileSize / 2, tileSize + 0.5, tileSize + 0.5);
    ctx.restore();
  }
}

interface Props {
  layers: TileLayer[];
  colourways: Colourway[];
  activeColourwayIdx: number;
  repeatKind: RepeatKind;
  scale: number;
  onSelectColourway: (idx: number) => void;
  onSeamReport: (report: SeamReport) => void;
}

const PREVIEW_W = 640;
const PREVIEW_H = 440;

const RepeatPreview: React.FC<Props> = ({
  layers,
  colourways,
  activeColourwayIdx,
  repeatKind,
  scale,
  onSelectColourway,
  onSeamReport,
}) => {
  const [mode, setMode] = useState<PreviewMode>('repeat');
  const [exportMsg, setExportMsg] = useState('');
  const previewRef = useRef<HTMLCanvasElement>(null);
  const tileOffscreenRef = useRef<HTMLCanvasElement | null>(null);
  const miniRefs = useRef<(HTMLCanvasElement | null)[]>([]);

  const colourway = colourways[activeColourwayIdx] ?? colourways[0];

  // Render active tile offscreen, run seamCheck, and paint live preview / mock-up
  useEffect(() => {
    if (!tileOffscreenRef.current) {
      tileOffscreenRef.current = document.createElement('canvas');
    }
    const tileCanvas = tileOffscreenRef.current;
    renderTileToCanvas(tileCanvas, layers, colourway, 192);

    const tctx = tileCanvas.getContext('2d', { willReadFrequently: true });
    if (tctx) {
      const img = tctx.getImageData(0, 0, 192, 192);
      onSeamReport(seamCheck({ data: img.data, width: 192, height: 192 }, repeatKind));
    }

    const canvas = previewRef.current;
    if (!canvas) return;
    canvas.width = PREVIEW_W;
    canvas.height = PREVIEW_H;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const tileSize = Math.max(48, Math.round(scale));

    if (mode === 'repeat') {
      drawRepeatedSurface(ctx, tileCanvas, repeatKind, PREVIEW_W, PREVIEW_H, tileSize, colourway.bg);
    } else if (mode === 'fabric') {
      // Draped fabric with vertical waves and lighting
      drawRepeatedSurface(ctx, tileCanvas, repeatKind, PREVIEW_W, PREVIEW_H, tileSize, colourway.bg);
      const folds = 6;
      const grad = ctx.createLinearGradient(0, 0, PREVIEW_W, 0);
      for (let i = 0; i <= folds * 2; i++) {
        const stop = i / (folds * 2);
        grad.addColorStop(stop, i % 2 === 0 ? 'rgba(0,0,0,0.24)' : 'rgba(255,255,255,0.14)');
      }
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, PREVIEW_W, PREVIEW_H);
      // Subtle diagonal fabric sheen
      const topShadow = ctx.createLinearGradient(0, 0, 0, PREVIEW_H);
      topShadow.addColorStop(0, 'rgba(0,0,0,0.16)');
      topShadow.addColorStop(0.25, 'rgba(0,0,0,0)');
      topShadow.addColorStop(1, 'rgba(0,0,0,0.22)');
      ctx.fillStyle = topShadow;
      ctx.fillRect(0, 0, PREVIEW_W, PREVIEW_H);
    } else if (mode === 'wallpaper') {
      // Room wall (top 76%) + baseboard + wooden floor
      const wallH = Math.round(PREVIEW_H * 0.76);
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, PREVIEW_W, wallH);
      ctx.clip();
      drawRepeatedSurface(ctx, tileCanvas, repeatKind, PREVIEW_W, wallH, Math.max(40, Math.round(tileSize * 0.72)), colourway.bg);
      // Soft ambient room shading
      const wallLight = ctx.createRadialGradient(PREVIEW_W * 0.5, 40, 30, PREVIEW_W * 0.5, wallH * 0.6, 420);
      wallLight.addColorStop(0, 'rgba(255,255,255,0.14)');
      wallLight.addColorStop(1, 'rgba(0,0,0,0.26)');
      ctx.fillStyle = wallLight;
      ctx.fillRect(0, 0, PREVIEW_W, wallH);
      ctx.restore();

      // Baseboard trim
      ctx.fillStyle = '#f1ede6';
      ctx.fillRect(0, wallH, PREVIEW_W, 18);
      ctx.fillStyle = 'rgba(0,0,0,0.14)';
      ctx.fillRect(0, wallH + 18, PREVIEW_W, 4);

      // Floor
      const floorGrad = ctx.createLinearGradient(0, wallH + 22, 0, PREVIEW_H);
      floorGrad.addColorStop(0, '#9e7c58');
      floorGrad.addColorStop(1, '#7a5c3d');
      ctx.fillStyle = floorGrad;
      ctx.fillRect(0, wallH + 22, PREVIEW_W, PREVIEW_H - wallH - 22);

      // Minimal sofa silhouette at bottom for scale cue
      ctx.fillStyle = '#3c454e';
      ctx.fillRect(150, wallH - 58, 340, 76);
      ctx.fillStyle = '#2c333a';
      ctx.fillRect(138, wallH - 36, 364, 54);
    } else if (mode === 'wrap') {
      // Studio backdrop + 3D gift box wrapped in the student's pattern
      const bgGrad = ctx.createLinearGradient(0, 0, 0, PREVIEW_H);
      bgGrad.addColorStop(0, '#ece8e1');
      bgGrad.addColorStop(1, '#d3cbc0');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, PREVIEW_W, PREVIEW_H);

      // Drop shadow
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.beginPath();
      ctx.ellipse(PREVIEW_W / 2 + 8, 368, 175, 24, 0, 0, Math.PI * 2);
      ctx.fill();

      // Front face
      ctx.save();
      ctx.beginPath();
      ctx.rect(155, 130, 270, 230);
      ctx.clip();
      drawRepeatedSurface(ctx, tileCanvas, repeatKind, PREVIEW_W, PREVIEW_H, Math.max(44, Math.round(tileSize * 0.78)), colourway.bg);
      ctx.restore();

      // Side shaded face
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(425, 130);
      ctx.lineTo(485, 92);
      ctx.lineTo(485, 322);
      ctx.lineTo(425, 360);
      ctx.closePath();
      ctx.clip();
      drawRepeatedSurface(ctx, tileCanvas, repeatKind, PREVIEW_W, PREVIEW_H, Math.max(44, Math.round(tileSize * 0.78)), colourway.bg);
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.fillRect(425, 90, 65, 275);
      ctx.restore();

      // Top lid face
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(155, 130);
      ctx.lineTo(215, 92);
      ctx.lineTo(485, 92);
      ctx.lineTo(425, 130);
      ctx.closePath();
      ctx.clip();
      drawRepeatedSurface(ctx, tileCanvas, repeatKind, PREVIEW_W, PREVIEW_H, Math.max(44, Math.round(tileSize * 0.78)), colourway.bg);
      ctx.fillStyle = 'rgba(255,255,255,0.14)';
      ctx.fillRect(150, 90, 340, 45);
      ctx.restore();

      // Ribbon band in first accent colour
      const ribbon = colourway.swatches[1];
      ctx.fillStyle = ribbon;
      ctx.fillRect(274, 130, 32, 230);
      ctx.fillRect(155, 228, 270, 26);
      ctx.beginPath();
      ctx.moveTo(274, 130);
      ctx.lineTo(334, 92);
      ctx.lineTo(366, 92);
      ctx.lineTo(306, 130);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.18)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(155, 130, 270, 230);
    } else {
      // Ceramic mug mock-up with cylindrical shading
      const bgGrad = ctx.createLinearGradient(0, 0, 0, PREVIEW_H);
      bgGrad.addColorStop(0, '#eeeae3');
      bgGrad.addColorStop(1, '#d7cfc4');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, PREVIEW_W, PREVIEW_H);

      // Table shadow
      ctx.fillStyle = 'rgba(0,0,0,0.16)';
      ctx.beginPath();
      ctx.ellipse(315, 366, 135, 20, 0, 0, Math.PI * 2);
      ctx.fill();

      // Mug handle
      ctx.strokeStyle = '#f8f6f2';
      ctx.lineWidth = 22;
      ctx.beginPath();
      ctx.arc(432, 228, 56, -Math.PI * 0.45, Math.PI * 0.45);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(0,0,0,0.12)';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Mug cylinder body
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(195, 102);
      ctx.lineTo(435, 102);
      ctx.lineTo(428, 345);
      ctx.quadraticCurveTo(315, 376, 202, 345);
      ctx.closePath();
      ctx.fillStyle = '#f8f6f2';
      ctx.fill();
      ctx.clip();

      // Printed wrap area
      ctx.save();
      ctx.beginPath();
      ctx.rect(195, 128, 240, 200);
      ctx.clip();
      drawRepeatedSurface(ctx, tileCanvas, repeatKind, PREVIEW_W, PREVIEW_H, Math.max(46, Math.round(tileSize * 0.72)), colourway.bg);
      ctx.restore();

      // Cylindrical lighting & glossy highlight
      const cyl = ctx.createLinearGradient(195, 0, 435, 0);
      cyl.addColorStop(0, 'rgba(0,0,0,0.28)');
      cyl.addColorStop(0.22, 'rgba(255,255,255,0.22)');
      cyl.addColorStop(0.32, 'rgba(255,255,255,0.02)');
      cyl.addColorStop(0.76, 'rgba(0,0,0,0.04)');
      cyl.addColorStop(1, 'rgba(0,0,0,0.34)');
      ctx.fillStyle = cyl;
      ctx.fillRect(190, 95, 250, 285);
      ctx.restore();

      // Rim ellipse
      ctx.fillStyle = '#edeae4';
      ctx.beginPath();
      ctx.ellipse(315, 102, 120, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#d6d0c6';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }, [layers, colourway, repeatKind, scale, mode, onSeamReport]);

  // Render all 4 colourway comparison thumbnails
  useEffect(() => {
    const tmp = document.createElement('canvas');
    colourways.forEach((cw, i) => {
      const mini = miniRefs.current[i];
      if (!mini) return;
      renderTileToCanvas(tmp, layers, cw, 96);
      mini.width = 160;
      mini.height = 100;
      const ctx = mini.getContext('2d');
      if (!ctx) return;
      drawRepeatedSurface(ctx, tmp, repeatKind, 160, 100, 44, cw.bg);
    });
  }, [layers, colourways, repeatKind]);

  const exportSingleTile = async () => {
    const out = document.createElement('canvas');
    renderTileToCanvas(out, layers, colourway, 1024);
    await canvasToPng(out, `repeat-tile-${colourway.id}.png`);
    setExportMsg('تم حفظ البلاطة المفردة بدقة 1024×1024 بكسل.');
  };

  const exportFullSheet = async () => {
    const tile = document.createElement('canvas');
    renderTileToCanvas(tile, layers, colourway, 320);
    const sheet = document.createElement('canvas');
    sheet.width = 1600;
    sheet.height = 1200;
    const ctx = sheet.getContext('2d');
    if (!ctx) return;
    drawRepeatedSurface(ctx, tile, repeatKind, 1600, 1200, Math.round(scale * 2.4), colourway.bg);
    await canvasToPng(sheet, `repeat-sheet-${repeatKind}-${colourway.id}.png`);
    setExportMsg('تم حفظ لوحة التكرار الكاملة بدقة 1600×1200 بكسل.');
  };

  return (
    <div className="space-y-4 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <LabChoice
          label="نوع المعاينة"
          value={mode}
          onChange={setMode}
          options={[
            { id: 'repeat', label: 'معاينة التكرار' },
            { id: 'fabric', label: 'قماش' },
            { id: 'wallpaper', label: 'ورق جدران' },
            { id: 'wrap', label: 'ورق تغليف' },
            { id: 'mug', label: 'كوب' },
          ]}
        />
        <div className="flex flex-wrap gap-1.5">
          <Button type="button" size="sm" variant="outline" className="gap-1.5" onClick={() => void exportSingleTile()}>
            <Download className="h-3.5 w-3.5" />
            البلاطة PNG
          </Button>
          <Button type="button" size="sm" className="gap-1.5" onClick={() => void exportFullSheet()}>
            <Download className="h-3.5 w-3.5" />
            لوحة كاملة PNG
          </Button>
        </div>
      </div>

      <canvas
        ref={previewRef}
        role="img"
        aria-label={`معاينة حية للنمط المتكرر بأسلوب ${repeatKind} على ${mode === 'repeat' ? 'سطح كامل' : mode === 'fabric' ? 'قماش' : mode === 'wallpaper' ? 'ورق جدران' : mode === 'wrap' ? 'ورق تغليف' : 'كوب'}`}
        className="block h-auto w-full rounded-2xl border border-border shadow-inner"
      />

      {exportMsg && (
        <p className="text-xs font-bold text-success" aria-live="polite">
          {exportMsg}
        </p>
      )}

      {/* 4 Colourways live comparison strip */}
      <div className="space-y-2">
        <div className="text-xs font-black text-foreground">
          النسخ اللونية الأربع لنفس النمط (Colourways) — اضغط للتبديل:
        </div>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {colourways.map((cw, idx) => (
            <button
              key={cw.id}
              type="button"
              onClick={() => onSelectColourway(idx)}
              aria-pressed={idx === activeColourwayIdx}
              className={`overflow-hidden rounded-2xl border-2 bg-card text-right transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                idx === activeColourwayIdx ? 'border-primary shadow-sm' : 'border-border hover:border-primary/50'
              }`}
            >
              <canvas
                ref={(el) => {
                  miniRefs.current[idx] = el;
                }}
                className="block h-auto w-full"
                aria-hidden
              />
              <div className="px-2.5 py-1.5">
                <div className="text-xs font-bold text-foreground">{cw.name}</div>
                <div className="mt-1 flex gap-1">
                  {cw.swatches.map((hex, si) => (
                    <span
                      key={si}
                      className="h-2.5 w-2.5 rounded-full border border-border/60"
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default RepeatPreview;
