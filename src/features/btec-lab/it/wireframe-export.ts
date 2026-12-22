import { token } from '@/features/science-lab/LabKit';
import { canvasToPng } from '../shared/download';
import {
  DEVICE_FRAMES,
  getPalette,
  type WireframeElement,
  type WireframePalette,
  type WireframeProject,
  type WireframeScreen,
} from './wireframe-model';

function getRenderColors(project: WireframeProject): WireframePalette {
  if (project.style === 'medium') return getPalette(project.paletteId);
  return {
    id: project.paletteId,
    label: 'تخطيط منخفض الدقة',
    bg: token('--background'),
    surface: token('--card'),
    primary: token('--foreground'),
    primaryText: token('--card'),
    accent: token('--muted'),
    text: token('--foreground'),
    muted: token('--muted-foreground'),
    border: token('--border'),
  };
}

function roundRectPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function drawElement(
  ctx: CanvasRenderingContext2D,
  el: WireframeElement,
  colors: WireframePalette,
  isLow: boolean,
  dir: 'rtl' | 'ltr',
) {
  const { x, y, w, h, type } = el;
  const fs = el.fontSize ?? 14;
  ctx.save();
  ctx.direction = dir;
  ctx.font = `700 ${fs}px Cairo, sans-serif`;
  ctx.textBaseline = 'middle';

  const alignEdge = dir === 'rtl' ? x + w - 12 : x + 12;
  const textAlign: CanvasTextAlign = dir === 'rtl' ? 'right' : 'left';

  if (type === 'topbar' || type === 'footer') {
    ctx.fillStyle = isLow ? colors.accent : type === 'topbar' ? colors.primary : colors.surface;
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = colors.border;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x, y, w, h);
    ctx.fillStyle = !isLow && type === 'topbar' ? colors.primaryText : colors.text;
    ctx.textAlign = 'center';
    ctx.fillText(el.text, x + w / 2, y + h / 2, w - 24);
  } else if (type === 'bottomnav' || type === 'tabs') {
    ctx.fillStyle = colors.surface;
    roundRectPath(ctx, x, y, w, h, type === 'tabs' ? 10 : 0);
    ctx.fill();
    ctx.strokeStyle = colors.border;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    const items = el.items && el.items.length > 0 ? el.items : ['1', '2', '3'];
    const segW = w / items.length;
    items.forEach((item, i) => {
      const ix = x + i * segW;
      if (i === 0) {
        ctx.fillStyle = colors.accent;
        roundRectPath(ctx, ix + 4, y + 4, segW - 8, h - 8, 8);
        ctx.fill();
      }
      ctx.fillStyle = i === 0 ? colors.primary : colors.muted;
      ctx.textAlign = 'center';
      ctx.font = `700 ${Math.min(fs, 13)}px Cairo, sans-serif`;
      ctx.fillText(item, ix + segW / 2, y + h / 2, segW - 10);
    });
  } else if (type === 'button') {
    ctx.fillStyle = colors.primary;
    roundRectPath(ctx, x, y, w, h, 10);
    ctx.fill();
    ctx.fillStyle = colors.primaryText;
    ctx.textAlign = 'center';
    ctx.fillText(el.text, x + w / 2, y + h / 2, w - 16);
  } else if (type === 'secondary-button') {
    ctx.fillStyle = colors.surface;
    roundRectPath(ctx, x, y, w, h, 10);
    ctx.fill();
    ctx.strokeStyle = colors.primary;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = colors.primary;
    ctx.textAlign = 'center';
    ctx.fillText(el.text, x + w / 2, y + h / 2, w - 16);
  } else if (type === 'input' || type === 'dropdown') {
    ctx.fillStyle = colors.text;
    ctx.textAlign = textAlign;
    ctx.font = `700 ${Math.max(11, fs - 1)}px Cairo, sans-serif`;
    ctx.fillText(el.text || 'حقل', alignEdge, y + 12, w - 16);
    ctx.fillStyle = colors.surface;
    roundRectPath(ctx, x, y + 24, w, Math.max(24, h - 24), 8);
    ctx.fill();
    ctx.strokeStyle = colors.border;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = colors.muted;
    ctx.font = `500 ${Math.max(11, fs - 1)}px Cairo, sans-serif`;
    const innerText = type === 'dropdown' ? (el.items?.[0] ?? 'اختر...') : (el.placeholder ?? 'أدخل النص...');
    ctx.fillText(innerText, alignEdge, y + 24 + Math.max(24, h - 24) / 2, w - 36);
  } else if (type === 'search') {
    ctx.fillStyle = colors.surface;
    roundRectPath(ctx, x, y, w, h, h / 2);
    ctx.fill();
    ctx.strokeStyle = colors.border;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = colors.muted;
    ctx.textAlign = textAlign;
    ctx.font = `500 ${fs}px Cairo, sans-serif`;
    ctx.fillText(el.text, alignEdge, y + h / 2, w - 28);
  } else if (type === 'checkbox' || type === 'switch') {
    const boxX = dir === 'rtl' ? x + w - 28 : x + 8;
    const boxY = y + h / 2 - 10;
    ctx.fillStyle = el.checked ? colors.primary : colors.surface;
    roundRectPath(ctx, boxX, boxY, type === 'switch' ? 32 : 20, 20, type === 'switch' ? 10 : 4);
    ctx.fill();
    ctx.strokeStyle = colors.border;
    ctx.stroke();
    ctx.fillStyle = colors.text;
    ctx.textAlign = textAlign;
    ctx.font = `600 ${fs}px Cairo, sans-serif`;
    ctx.fillText(el.text, dir === 'rtl' ? boxX - 10 : boxX + 38, y + h / 2, w - 50);
  } else if (type === 'heading' || type === 'text') {
    ctx.fillStyle = type === 'heading' ? colors.text : colors.muted;
    ctx.textAlign = textAlign;
    ctx.font = `${type === 'heading' ? 800 : 500} ${fs}px Cairo, sans-serif`;
    ctx.fillText(el.text, alignEdge, y + h / 2, w - 16);
  } else if (type === 'image' || type === 'video' || type === 'map') {
    ctx.fillStyle = colors.accent;
    roundRectPath(ctx, x, y, w, h, 12);
    ctx.fill();
    ctx.strokeStyle = colors.border;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + 8, y + 8);
    ctx.lineTo(x + w - 8, y + h - 8);
    ctx.moveTo(x + w - 8, y + 8);
    ctx.lineTo(x + 8, y + h - 8);
    ctx.strokeStyle = colors.border;
    ctx.stroke();
    ctx.fillStyle = colors.text;
    ctx.textAlign = 'center';
    ctx.fillText(el.text, x + w / 2, y + h / 2, w - 20);
  } else if (type === 'icon') {
    ctx.fillStyle = colors.accent;
    roundRectPath(ctx, x, y, w, h, Math.min(w, h) / 2);
    ctx.fill();
    ctx.strokeStyle = colors.border;
    ctx.stroke();
    ctx.fillStyle = colors.primary;
    ctx.textAlign = 'center';
    ctx.fillText(el.text || '★', x + w / 2, y + h / 2);
  } else if (type === 'progress') {
    ctx.fillStyle = colors.text;
    ctx.textAlign = textAlign;
    ctx.font = `700 ${Math.max(11, fs - 1)}px Cairo, sans-serif`;
    ctx.fillText(el.text, alignEdge, y + 10, w - 16);
    const pct = Math.max(0, Math.min(100, el.progress ?? 60));
    ctx.fillStyle = colors.accent;
    roundRectPath(ctx, x, y + 22, w, 12, 6);
    ctx.fill();
    ctx.fillStyle = colors.primary;
    const fillW = (w * pct) / 100;
    roundRectPath(ctx, dir === 'rtl' ? x + w - fillW : x, y + 22, fillW, 12, 6);
    ctx.fill();
  } else if (type === 'card' || type === 'modal') {
    ctx.fillStyle = colors.surface;
    roundRectPath(ctx, x, y, w, h, 14);
    ctx.fill();
    ctx.strokeStyle = type === 'modal' ? colors.primary : colors.border;
    ctx.lineWidth = type === 'modal' ? 2 : 1.5;
    ctx.stroke();
    ctx.fillStyle = colors.text;
    ctx.textAlign = textAlign;
    ctx.fillText(el.text, alignEdge, y + 24, w - 24);
  } else if (type === 'list' || type === 'table') {
    ctx.fillStyle = colors.surface;
    roundRectPath(ctx, x, y, w, h, 12);
    ctx.fill();
    ctx.strokeStyle = colors.border;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    const items = el.items && el.items.length > 0 ? el.items : [el.text];
    if (type === 'list') {
      const rowH = h / items.length;
      items.forEach((item, idx) => {
        if (idx > 0) {
          ctx.beginPath();
          ctx.moveTo(x, y + idx * rowH);
          ctx.lineTo(x + w, y + idx * rowH);
          ctx.stroke();
        }
        ctx.fillStyle = colors.text;
        ctx.textAlign = textAlign;
        ctx.font = `600 ${Math.min(fs, 13)}px Cairo, sans-serif`;
        ctx.fillText(item, alignEdge, y + idx * rowH + rowH / 2, w - 24);
      });
    } else {
      const cols = items.length;
      const colW = w / cols;
      ctx.fillStyle = colors.accent;
      ctx.fillRect(x + 1, y + 1, w - 2, 32);
      items.forEach((col, ci) => {
        ctx.fillStyle = colors.text;
        ctx.textAlign = 'center';
        ctx.font = `700 ${Math.min(fs, 12)}px Cairo, sans-serif`;
        ctx.fillText(col, x + ci * colW + colW / 2, y + 17, colW - 8);
      });
      for (let r = 1; r <= 2; r++) {
        const ry = y + 32 + r * ((h - 32) / 3);
        ctx.beginPath();
        ctx.moveTo(x, ry);
        ctx.lineTo(x + w, ry);
        ctx.strokeStyle = colors.border;
        ctx.stroke();
      }
    }
  }

  ctx.restore();
}

function drawScreenToContext(
  ctx: CanvasRenderingContext2D,
  project: WireframeProject,
  screen: WireframeScreen,
  offsetX: number,
  offsetY: number,
) {
  const frame = DEVICE_FRAMES[project.device];
  const colors = getRenderColors(project);
  const isLow = project.style === 'low';

  ctx.save();
  ctx.translate(offsetX, offsetY);

  // Screen background
  ctx.fillStyle = colors.bg;
  roundRectPath(ctx, 0, 0, frame.w, frame.h, 16);
  ctx.fill();
  ctx.strokeStyle = colors.border;
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.save();
  roundRectPath(ctx, 0, 0, frame.w, frame.h, 16);
  ctx.clip();
  for (const el of screen.elements) {
    drawElement(ctx, el, colors, isLow, project.dir);
  }
  ctx.restore();

  ctx.restore();
}

export async function exportScreenPng(project: WireframeProject, screen: WireframeScreen): Promise<void> {
  const frame = DEVICE_FRAMES[project.device];
  const scale = project.device === 'desktop' ? 1.5 : 2;
  const pad = 24;
  const headerH = 36;
  const canvas = document.createElement('canvas');
  canvas.width = Math.round((frame.w + pad * 2) * scale);
  canvas.height = Math.round((frame.h + pad * 2 + headerH) * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.scale(scale, scale);
  ctx.fillStyle = token('--muted');
  ctx.fillRect(0, 0, frame.w + pad * 2, frame.h + pad * 2 + headerH);

  ctx.fillStyle = token('--foreground');
  ctx.font = '800 16px Cairo, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${project.name} — ${screen.name}`, (frame.w + pad * 2) / 2, pad + 14);

  drawScreenToContext(ctx, project, screen, pad, pad + headerH);
  const safeName = screen.name.replace(/[^\p{L}\p{N}_-]+/gu, '_') || 'screen';
  await canvasToPng(canvas, `wireframe-${safeName}.png`);
}

export async function exportAllScreensPng(project: WireframeProject): Promise<void> {
  const frame = DEVICE_FRAMES[project.device];
  const count = project.screens.length;
  const gap = 36;
  const pad = 32;
  const headerH = 44;
  const cols = project.device === 'desktop' ? 1 : Math.min(count, 3);
  const rows = Math.ceil(count / cols);
  const totalW = pad * 2 + cols * frame.w + (cols - 1) * gap;
  const totalH = pad * 2 + rows * (frame.h + headerH) + (rows - 1) * gap;
  const scale = totalW > 1800 ? 1 : 1.5;

  const canvas = document.createElement('canvas');
  canvas.width = Math.round(totalW * scale);
  canvas.height = Math.round(totalH * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.scale(scale, scale);
  ctx.fillStyle = token('--muted');
  ctx.fillRect(0, 0, totalW, totalH);

  project.screens.forEach((scr, i) => {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const sx = pad + col * (frame.w + gap);
    const sy = pad + row * (frame.h + headerH + gap);
    ctx.fillStyle = token('--foreground');
    ctx.font = '800 16px Cairo, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${i + 1}. ${scr.name}`, sx + frame.w / 2, sy + 20);
    drawScreenToContext(ctx, project, scr, sx, sy + headerH);
  });

  await canvasToPng(canvas, `wireframe-all-screens.png`);
}
