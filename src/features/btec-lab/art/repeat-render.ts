import { token } from '@/features/science-lab/LabKit';
import {
  type Colourway,
  type StampKind,
  type TileItem,
  type TileLayer,
} from './repeat-tile';

function drawStampShape(
  ctx: CanvasRenderingContext2D,
  stamp: StampKind,
  cx: number,
  cy: number,
  r: number,
  rotDeg: number,
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((rotDeg * Math.PI) / 180);

  if (stamp === 'dot') {
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
  } else if (stamp === 'triangle') {
    ctx.beginPath();
    for (let i = 0; i < 3; i++) {
      const a = -Math.PI / 2 + (i * 2 * Math.PI) / 3;
      const x = r * Math.cos(a);
      const y = r * Math.sin(a);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
  } else if (stamp === 'star') {
    ctx.beginPath();
    const spikes = 8;
    for (let i = 0; i < spikes * 2; i++) {
      const rad = i % 2 === 0 ? r : r * 0.44;
      const a = -Math.PI / 2 + (i * Math.PI) / spikes;
      const x = rad * Math.cos(a);
      const y = rad * Math.sin(a);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
  } else if (stamp === 'leaf') {
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.bezierCurveTo(r * 0.82, -r * 0.45, r * 0.78, r * 0.55, 0, r);
    ctx.bezierCurveTo(-r * 0.78, r * 0.55, -r * 0.82, -r * 0.45, 0, -r);
    ctx.closePath();
    ctx.fill();
    ctx.globalCompositeOperation = 'source-atop';
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = Math.max(1.2, r * 0.08);
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.75);
    ctx.lineTo(0, r * 0.78);
    ctx.stroke();
  } else if (stamp === 'wave') {
    ctx.lineWidth = Math.max(2, r * 0.28);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-r, 0);
    ctx.bezierCurveTo(-r * 0.5, -r * 0.75, 0, -r * 0.75, 0, 0);
    ctx.bezierCurveTo(0, r * 0.75, r * 0.5, r * 0.75, r, 0);
    ctx.stroke();
  }

  ctx.restore();
}

function drawItemWrapped(
  ctx: CanvasRenderingContext2D,
  item: TileItem,
  size: number,
  colourway: Colourway,
  layerOpacity: number,
) {
  const color = item.colorSlot === -1 ? colourway.bg : colourway.swatches[item.colorSlot % colourway.swatches.length];
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, item.opacity * layerOpacity));
  ctx.fillStyle = color;
  ctx.strokeStyle = color;

  for (let ox = -1; ox <= 1; ox++) {
    for (let oy = -1; oy <= 1; oy++) {
      const dx = ox * size;
      const dy = oy * size;
      if (item.type === 'stamp') {
        const px = item.x * size + dx;
        const py = item.y * size + dy;
        const r = item.size * size;
        if (px + r * 1.5 < 0 || px - r * 1.5 > size || py + r * 1.5 < 0 || py - r * 1.5 > size) continue;
        drawStampShape(ctx, item.stamp, px, py, r, item.rot);
      } else {
        const pts = item.points;
        if (pts.length === 0) continue;
        const baseW = item.size * size;
        if (pts.length === 1) {
          const p = pts[0];
          ctx.beginPath();
          ctx.arc(p.x * size + dx, p.y * size + dy, Math.max(1, baseW * p.p * 0.5), 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          for (let i = 1; i < pts.length; i++) {
            const a = pts[i - 1];
            const b = pts[i];
            const w = Math.max(1.2, baseW * ((a.p + b.p) * 0.5));
            ctx.lineWidth = w;
            ctx.beginPath();
            ctx.moveTo(a.x * size + dx, a.y * size + dy);
            ctx.lineTo(b.x * size + dx, b.y * size + dy);
            ctx.stroke();
          }
        }
      }
    }
  }
  ctx.restore();
}

/**
 * Renders the 3 layers + active colourway into a canvas at `sizePx x sizePx`.
 */
export function renderTileToCanvas(
  canvas: HTMLCanvasElement,
  layers: TileLayer[],
  colourway: Colourway,
  sizePx: number,
  liveItem?: { layerIndex: number; item: TileItem } | null,
  showGuides = false,
  cursor?: { x: number; y: number } | null,
) {
  if (canvas.width !== sizePx || canvas.height !== sizePx) {
    canvas.width = sizePx;
    canvas.height = sizePx;
  }
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return;

  ctx.fillStyle = colourway.bg;
  ctx.fillRect(0, 0, sizePx, sizePx);

  layers.forEach((layer, idx) => {
    if (!layer.visible) return;
    for (const item of layer.items) {
      drawItemWrapped(ctx, item, sizePx, colourway, layer.opacity);
    }
    if (liveItem && liveItem.layerIndex === idx) {
      drawItemWrapped(ctx, liveItem.item, sizePx, colourway, layer.opacity);
    }
  });

  if (showGuides) {
    ctx.save();
    ctx.strokeStyle = 'rgba(128,128,128,0.35)';
    ctx.lineWidth = 1;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(sizePx / 2, 0);
    ctx.lineTo(sizePx / 2, sizePx);
    ctx.moveTo(0, sizePx / 2);
    ctx.lineTo(sizePx, sizePx / 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  if (cursor) {
    ctx.save();
    ctx.strokeStyle = token('--primary');
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cursor.x * sizePx, cursor.y * sizePx, 7, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}
