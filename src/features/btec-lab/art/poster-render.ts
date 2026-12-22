/**
 * Canvas 2D exporter for PosterLab. Executes pure draw ops from poster-model.ts
 * at screen size or exact 300 dpi print resolution (2480x3508 for A4), with optional bleed and crop marks.
 */
import {
  buildDrawPlan,
  fontFamilyFor,
  POSTER_SIZES,
  type DrawOpsOptions,
  type OrnamentElement,
  type PosterDoc,
  type ShapeElement,
  type TextElement,
} from './poster-model';
import { canvasToPng } from '../shared/download';

function loadImage(src: string): Promise<HTMLImageElement | null> {
  if (!src) return Promise.resolve(null);
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function roundedRectPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const rad = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function drawShape(ctx: CanvasRenderingContext2D, el: ShapeElement) {
  const { w, h } = el;
  ctx.beginPath();
  if (el.shape === 'rect') {
    roundedRectPath(ctx, -w / 2, -h / 2, w, h, el.radius);
  } else if (el.shape === 'circle') {
    ctx.ellipse(0, 0, w / 2, h / 2, 0, 0, Math.PI * 2);
  } else if (el.shape === 'triangle') {
    ctx.moveTo(0, -h / 2);
    ctx.lineTo(w / 2, h / 2);
    ctx.lineTo(-w / 2, h / 2);
    ctx.closePath();
  } else if (el.shape === 'line') {
    ctx.moveTo(-w / 2, 0);
    ctx.lineTo(w / 2, 0);
  } else if (el.shape === 'star') {
    const spikes = 5;
    const outerR = Math.min(w, h) / 2;
    const innerR = outerR * 0.44;
    for (let i = 0; i < spikes * 2; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const ang = (i * Math.PI) / spikes - Math.PI / 2;
      const px = Math.cos(ang) * r;
      const py = Math.sin(ang) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  } else if (el.shape === 'arrow') {
    const hw = w / 2;
    const hh = h / 2;
    const shaftH = hh * 0.42;
    const headX = hw - Math.min(w * 0.35, h);
    ctx.moveTo(-hw, -shaftH);
    ctx.lineTo(headX, -shaftH);
    ctx.lineTo(headX, -hh);
    ctx.lineTo(hw, 0);
    ctx.lineTo(headX, hh);
    ctx.lineTo(headX, shaftH);
    ctx.lineTo(-hw, shaftH);
    ctx.closePath();
  } else if (el.shape === 'wave') {
    const steps = 40;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const px = -w / 2 + t * w;
      const py = Math.sin(t * Math.PI * 4) * (h * 0.38);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
  }

  if (el.fill && el.shape !== 'line' && el.shape !== 'wave') {
    ctx.fillStyle = el.fill;
    ctx.fill();
  }
  if (el.stroke && el.strokeWidth > 0) {
    ctx.strokeStyle = el.stroke;
    ctx.lineWidth = el.strokeWidth;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
  } else if ((el.shape === 'line' || el.shape === 'wave') && el.fill) {
    ctx.strokeStyle = el.fill;
    ctx.lineWidth = Math.max(3, el.strokeWidth);
    ctx.lineCap = 'round';
    ctx.stroke();
  }
}

function drawOrnament(ctx: CanvasRenderingContext2D, el: OrnamentElement) {
  const { w, h } = el;
  ctx.strokeStyle = el.color;
  ctx.fillStyle = el.color;
  ctx.lineWidth = el.strokeWidth;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (el.ornament === 'corner-frame') {
    const c = Math.min(w, h) * 0.14;
    const hw = w / 2;
    const hh = h / 2;
    ctx.strokeRect(-hw + 8, -hh + 8, w - 16, h - 16);
    const corners: [number, number, number, number][] = [
      [-hw, -hh, 1, 1],
      [hw, -hh, -1, 1],
      [hw, hh, -1, -1],
      [-hw, hh, 1, -1],
    ];
    for (const [cx, cy, sx, sy] of corners) {
      ctx.beginPath();
      ctx.moveTo(cx, cy + sy * c);
      ctx.lineTo(cx, cy);
      ctx.lineTo(cx + sx * c, cy);
      ctx.stroke();
    }
  } else if (el.ornament === 'star-8') {
    const s = Math.min(w, h) * 0.68;
    ctx.strokeRect(-s / 2, -s / 2, s, s);
    ctx.save();
    ctx.rotate(Math.PI / 4);
    ctx.strokeRect(-s / 2, -s / 2, s, s);
    ctx.restore();
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.24, 0, Math.PI * 2);
    ctx.stroke();
  } else if (el.ornament === 'divider') {
    const hw = w / 2;
    ctx.beginPath();
    ctx.moveTo(-hw, 0);
    ctx.lineTo(-18, 0);
    ctx.moveTo(18, 0);
    ctx.lineTo(hw, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(10, 0);
    ctx.lineTo(0, 10);
    ctx.lineTo(-10, 0);
    ctx.closePath();
    ctx.fill();
  } else if (el.ornament === 'arch') {
    const hw = w / 2;
    const hh = h / 2;
    const r = Math.min(hw, h * 0.45);
    ctx.beginPath();
    ctx.moveTo(-hw, hh);
    ctx.lineTo(-hw, -hh + r);
    ctx.quadraticCurveTo(-hw, -hh, 0, -hh);
    ctx.quadraticCurveTo(hw, -hh, hw, -hh + r);
    ctx.lineTo(hw, hh);
    ctx.stroke();
  } else if (el.ornament === 'dots-grid') {
    const cols = 6;
    const rows = 4;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const px = -w / 2 + ((c + 0.5) / cols) * w;
        const py = -h / 2 + ((r + 0.5) / rows) * h;
        ctx.beginPath();
        ctx.arc(px, py, Math.max(2.5, el.strokeWidth * 1.3), 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const out: string[] = [];
  const paragraphs = text.split('\n');
  for (const para of paragraphs) {
    if (!para.trim()) {
      out.push('');
      continue;
    }
    const words = para.split(/\s+/);
    let line = words[0] ?? '';
    for (let i = 1; i < words.length; i++) {
      const candidate = `${line} ${words[i]}`;
      if (ctx.measureText(candidate).width <= maxWidth) {
        line = candidate;
      } else {
        out.push(line);
        line = words[i];
      }
    }
    out.push(line);
  }
  return out;
}

function drawText(ctx: CanvasRenderingContext2D, el: TextElement) {
  const { w, h } = el;
  if (el.bg) {
    roundedRectPath(ctx, -w / 2, -h / 2, w, h, 10);
    ctx.fillStyle = el.bg;
    ctx.fill();
  }
  ctx.direction = el.dir;
  ctx.font = `${el.weight} ${el.size}px ${fontFamilyFor(el.font)}`;
  ctx.textBaseline = 'top';

  const padX = el.bg ? 12 : 4;
  const padY = el.bg ? 8 : 2;
  const maxW = Math.max(24, w - padX * 2);
  const lines = wrapLines(ctx, el.text, maxW);
  const stepY = el.size * el.lineHeight;

  const anchorX = el.align === 'center' ? 0 : el.align === 'right' ? w / 2 - padX : -w / 2 + padX;
  ctx.textAlign = el.align;

  lines.forEach((line, i) => {
    const y = -h / 2 + padY + i * stepY;
    if (el.outlineColor && el.outlineWidth > 0) {
      ctx.strokeStyle = el.outlineColor;
      ctx.lineWidth = el.outlineWidth * 2;
      ctx.lineJoin = 'round';
      ctx.strokeText(line, anchorX, y);
    }
    ctx.fillStyle = el.color;
    ctx.fillText(line, anchorX, y);
  });
}

export async function exportPosterPng(
  doc: PosterDoc,
  mode: 'screen' | 'print',
  options: DrawOpsOptions = {},
): Promise<void> {
  const spec = POSTER_SIZES[doc.size] ?? POSTER_SIZES['a4-p'];
  const plan = buildDrawPlan(doc, options);
  const scale = mode === 'print' ? spec.printW / spec.w : 1;

  const outW = Math.round(plan.width * scale);
  const outH = Math.round(plan.height * scale);

  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas');

  // White paper behind crop marks if enabled
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, outW, outH);

  // Preload images
  const images = new Map<string, HTMLImageElement | null>();
  for (const op of plan.ops) {
    if (op.kind === 'image' && op.el.src && !images.has(op.el.id)) {
      images.set(op.el.id, await loadImage(op.el.src));
    }
  }

  ctx.save();
  ctx.scale(scale, scale);

  for (const op of plan.ops) {
    if (op.kind === 'bg') {
      ctx.fillStyle = op.color;
      ctx.fillRect(op.x, op.y, op.w, op.h);
    } else if (op.kind === 'crop-marks') {
      const { trimX, trimY, trimW, trimH, markLen, offset } = op;
      ctx.save();
      ctx.strokeStyle = '#111111';
      ctx.lineWidth = 1.2;
      const lines: [number, number, number, number][] = [
        // Top-left
        [trimX - offset - markLen, trimY, trimX - offset, trimY],
        [trimX, trimY - offset - markLen, trimX, trimY - offset],
        // Top-right
        [trimX + trimW + offset, trimY, trimX + trimW + offset + markLen, trimY],
        [trimX + trimW, trimY - offset - markLen, trimX + trimW, trimY - offset],
        // Bottom-left
        [trimX - offset - markLen, trimY + trimH, trimX - offset, trimY + trimH],
        [trimX, trimY + trimH + offset, trimX, trimY + trimH + offset + markLen],
        // Bottom-right
        [trimX + trimW + offset, trimY + trimH, trimX + trimW + offset + markLen, trimY + trimH],
        [trimX + trimW, trimY + trimH + offset, trimX + trimW, trimY + trimH + offset + markLen],
      ];
      ctx.beginPath();
      for (const [x1, y1, x2, y2] of lines) {
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
      }
      ctx.stroke();
      ctx.restore();
    } else {
      const el = op.el;
      ctx.save();
      ctx.globalAlpha = el.opacity;
      ctx.translate(op.ox + el.x + el.w / 2, op.oy + el.y + el.h / 2);
      if (el.rotation) ctx.rotate((el.rotation * Math.PI) / 180);

      if (op.kind === 'shape') {
        drawShape(ctx, op.el);
      } else if (op.kind === 'ornament') {
        drawOrnament(ctx, op.el);
      } else if (op.kind === 'image') {
        const img = images.get(op.el.id);
        if (img) {
          ctx.save();
          roundedRectPath(ctx, -el.w / 2, -el.h / 2, el.w, el.h, op.el.radius);
          ctx.clip();
          const ratio = op.el.fit === 'cover'
            ? Math.max(el.w / img.naturalWidth, el.h / img.naturalHeight)
            : Math.min(el.w / img.naturalWidth, el.h / img.naturalHeight);
          const dw = img.naturalWidth * ratio;
          const dh = img.naturalHeight * ratio;
          ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh);
          ctx.restore();
        }
      } else if (op.kind === 'text') {
        drawText(ctx, op.el);
      }
      ctx.restore();
    }
  }

  ctx.restore();

  const suffix = mode === 'print' ? `${doc.size}-300dpi` : `${doc.size}-screen`;
  await canvasToPng(canvas, `poster-${suffix}.png`);
}
