import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  CheckCircle2,
  Download,
  FlipVertical2,
  Grid3X3,
  ImagePlus,
  Maximize2,
  Printer,
  RotateCcw,
  Ruler,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  LabChoice,
  LabLayout,
  LabPanel,
  LabReadouts,
  LabSlider,
  fmt,
} from '@/features/science-lab/LabKit';
import { NumberInput } from '../shared/DraftInput';
import { canvasToPng, downloadText } from '../shared/download';
import { readImage } from '../shared/imageFile';
import { useStored } from '../shared/useStored';
import {
  GRID_ART_COLORS,
  emptyGridSvg,
  gridPlan,
  labels,
  paperSizes,
  processPixels,
  type GridColorId,
  type GridViewMode,
  type MeasureSegment,
  type PaperSize,
} from './grid-transfer';
import { GridMeasurePanel } from './GridMeasurePanel';

type Mode = 'grid' | 'focus' | 'measure';

interface StoredGridState {
  paperId: PaperSize['id'];
  landscape: boolean;
  customCmW: number;
  customCmH: number;
  marginMm: number;
  cells: number;
  diagonals: boolean;
  gridColor: GridColorId;
  gridOpacity: number;
  view: GridViewMode;
  posterLevels: number;
  brightness: number;
  contrast: number;
  upsideDown: boolean;
  doneCells: string[];
  focusCol: number;
  focusRow: number;
  srcCmW: number;
  srcCmH: number;
  dstCmW: number;
  dstCmH: number;
}

const DEFAULT_GRID: StoredGridState = {
  paperId: 'A4',
  landscape: false,
  customCmW: 30,
  customCmH: 40,
  marginMm: 15,
  cells: 6,
  diagonals: false,
  gridColor: 'gridDark',
  gridOpacity: 0.72,
  view: 'original',
  posterLevels: 5,
  brightness: 0,
  contrast: 0,
  upsideDown: false,
  doneCells: [],
  focusCol: 0,
  focusRow: 0,
  srcCmW: 15,
  srcCmH: 20,
  dstCmW: 30,
  dstCmH: 40,
};

const VALID_PAPERS: readonly PaperSize['id'][] = ['A5', 'A4', 'A3', 'A2', 'custom'];
const VALID_VIEWS: readonly GridViewMode[] = ['original', 'grey', 'poster', 'sobel'];
const VALID_COLORS: readonly GridColorId[] = ['gridDark', 'gridLight', 'gridAccent', 'gridCyan'];

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

function parseStoredGrid(raw: unknown): StoredGridState | null {
  if (!raw || typeof raw !== 'object') return null;
  const o = raw as Record<string, unknown>;
  const num = (v: unknown, fb: number, lo: number, hi: number) =>
    typeof v === 'number' && Number.isFinite(v) ? clamp(v, lo, hi) : fb;
  const doneCells = Array.isArray(o.doneCells)
    ? o.doneCells.filter((x): x is string => typeof x === 'string').slice(0, 600)
    : [];
  return {
    paperId: VALID_PAPERS.includes(o.paperId as PaperSize['id'])
      ? (o.paperId as PaperSize['id'])
      : DEFAULT_GRID.paperId,
    landscape: Boolean(o.landscape),
    customCmW: num(o.customCmW, 30, 5, 200),
    customCmH: num(o.customCmH, 40, 5, 200),
    marginMm: num(o.marginMm, 15, 0, 50),
    cells: Math.round(num(o.cells, 6, 2, 24)),
    diagonals: Boolean(o.diagonals),
    gridColor: VALID_COLORS.includes(o.gridColor as GridColorId)
      ? (o.gridColor as GridColorId)
      : DEFAULT_GRID.gridColor,
    gridOpacity: num(o.gridOpacity, 0.72, 0.1, 1),
    view: VALID_VIEWS.includes(o.view as GridViewMode)
      ? (o.view as GridViewMode)
      : DEFAULT_GRID.view,
    posterLevels: Math.round(num(o.posterLevels, 5, 3, 7)),
    brightness: num(o.brightness, 0, -50, 50),
    contrast: num(o.contrast, 0, -50, 50),
    upsideDown: Boolean(o.upsideDown),
    doneCells,
    focusCol: Math.round(num(o.focusCol, 0, 0, 49)),
    focusRow: Math.round(num(o.focusRow, 0, 0, 99)),
    srcCmW: num(o.srcCmW, 15, 1, 500),
    srcCmH: num(o.srcCmH, 20, 1, 500),
    dstCmW: num(o.dstCmW, 30, 1, 500),
    dstCmH: num(o.dstCmH, 40, 1, 500),
  };
}

/** Draws a built-in tonal still-life study so the student can try every filter immediately. */
function makeSampleStudy(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 780;
  c.height = 960;
  const ctx = c.getContext('2d');
  if (!ctx) return c;

  const bg = ctx.createLinearGradient(0, 0, 780, 720);
  bg.addColorStop(0, GRID_ART_COLORS.sampleBgTop);
  bg.addColorStop(1, GRID_ART_COLORS.sampleBgBottom);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 780, 660);

  const tbl = ctx.createLinearGradient(0, 660, 0, 960);
  tbl.addColorStop(0, GRID_ART_COLORS.sampleTable);
  tbl.addColorStop(1, GRID_ART_COLORS.sampleTableShadow);
  ctx.fillStyle = tbl;
  ctx.fillRect(0, 660, 780, 300);

  // Cast shadows
  ctx.fillStyle = 'rgba(32, 20, 14, 0.36)';
  ctx.beginPath();
  ctx.ellipse(425, 765, 210, 48, 0, 0, Math.PI * 2);
  ctx.fill();

  // Clay pitcher
  ctx.strokeStyle = GRID_ART_COLORS.sampleVaseMid;
  ctx.lineWidth = 28;
  ctx.beginPath();
  ctx.arc(465, 440, 78, -Math.PI * 0.45, Math.PI * 0.45);
  ctx.stroke();

  const vg = ctx.createLinearGradient(210, 0, 480, 0);
  vg.addColorStop(0, GRID_ART_COLORS.sampleVaseLight);
  vg.addColorStop(0.55, GRID_ART_COLORS.sampleVaseMid);
  vg.addColorStop(1, GRID_ART_COLORS.sampleVaseDark);
  ctx.fillStyle = vg;
  ctx.beginPath();
  ctx.moveTo(285, 220);
  ctx.lineTo(415, 220);
  ctx.quadraticCurveTo(395, 310, 435, 365);
  ctx.bezierCurveTo(510, 465, 495, 650, 425, 760);
  ctx.lineTo(275, 760);
  ctx.bezierCurveTo(205, 650, 190, 465, 265, 365);
  ctx.quadraticCurveTo(305, 310, 285, 220);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = GRID_ART_COLORS.sampleBgTop;
  ctx.beginPath();
  ctx.ellipse(350, 220, 66, 18, 0, 0, Math.PI * 2);
  ctx.fill();

  // Olive branch behind pitcher
  ctx.strokeStyle = GRID_ART_COLORS.sampleLeaf;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(360, 225);
  ctx.quadraticCurveTo(430, 120, 520, 95);
  ctx.stroke();
  ctx.fillStyle = GRID_ART_COLORS.sampleLeaf;
  const leaves: [number, number, number][] = [
    [415, 165, -0.6],
    [455, 130, -0.3],
    [495, 108, -0.1],
    [445, 185, 0.5],
    [488, 152, 0.4],
  ];
  for (const [lx, ly, ang] of leaves) {
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(ang);
    ctx.beginPath();
    ctx.ellipse(0, 0, 26, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Lemon / pear in foreground
  const fg = ctx.createRadialGradient(515, 710, 14, 540, 745, 84);
  fg.addColorStop(0, GRID_ART_COLORS.sampleFruitLight);
  fg.addColorStop(1, GRID_ART_COLORS.sampleFruitDark);
  ctx.fillStyle = fg;
  ctx.beginPath();
  ctx.ellipse(545, 755, 72, 56, -0.15, 0, Math.PI * 2);
  ctx.fill();

  return c;
}

const DEFAULT_LINE_A: MeasureSegment = { x1: 0.36, y1: 0.23, x2: 0.36, y2: 0.79 };
const DEFAULT_LINE_B: MeasureSegment = { x1: 0.27, y1: 0.54, x2: 0.62, y2: 0.54 };

const GridLab: React.FC = () => {
  const [state, setState] = useStored('grid', DEFAULT_GRID, parseStoredGrid);
  const [mode, setMode] = useState<Mode>('grid');
  const [sourceCanvas, setSourceCanvas] = useState<HTMLCanvasElement>(() => makeSampleStudy());
  const [isCustomImg, setIsCustomImg] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const [activeLine, setActiveLine] = useState<'A' | 'B'>('A');
  const [lineA, setLineA] = useState<MeasureSegment>(DEFAULT_LINE_A);
  const [lineB, setLineB] = useState<MeasureSegment>(DEFAULT_LINE_B);
  const drawingLineRef = useRef<boolean>(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const processedCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const mainCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const focusCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const measureSvgRef = useRef<SVGSVGElement | null>(null);

  const imgW = sourceCanvas.width;
  const imgH = sourceCanvas.height;

  // Compute paper dims in mm
  const { paperW, paperH } = useMemo(() => {
    let w = state.customCmW * 10;
    let h = state.customCmH * 10;
    if (state.paperId !== 'custom') {
      const found = paperSizes.find((p) => p.id === state.paperId) ?? paperSizes[1];
      w = found.wMm;
      h = found.hMm;
    }
    return state.landscape ? { paperW: h, paperH: w } : { paperW: w, paperH: h };
  }, [state.paperId, state.customCmW, state.customCmH, state.landscape]);

  const plan = useMemo(
    () =>
      gridPlan({
        imageW: imgW,
        imageH: imgH,
        paperW,
        paperH,
        margin: state.marginMm,
        cells: state.cells,
      }),
    [imgW, imgH, paperW, paperH, state.marginMm, state.cells],
  );

  const colLabels = useMemo(() => labels(plan.cols), [plan.cols]);
  const cellPx = imgW / plan.cols;
  const safeFocusCol = clamp(state.focusCol, 0, Math.max(0, plan.cols - 1));
  const safeFocusRow = clamp(state.focusRow, 0, Math.max(0, plan.rows - 1));
  const focusKey = `${colLabels[safeFocusCol] ?? 'A'}${safeFocusRow + 1}`;
  const doneSet = useMemo(() => new Set(state.doneCells), [state.doneCells]);
  const totalCells = plan.cols * plan.rows;
  const doneCount = useMemo(() => {
    let n = 0;
    for (let r = 0; r < plan.rows; r++) {
      for (let c = 0; c < plan.cols; c++) {
        if (doneSet.has(`${colLabels[c]}${r + 1}`)) n++;
      }
    }
    return n;
  }, [doneSet, plan.rows, plan.cols, colLabels]);

  // Process pixels whenever source or view filters change
  useEffect(() => {
    const out = document.createElement('canvas');
    out.width = imgW;
    out.height = imgH;
    const octx = out.getContext('2d', { willReadFrequently: true });
    const sctx = sourceCanvas.getContext('2d', { willReadFrequently: true });
    if (!octx || !sctx) return;

    if (
      state.view === 'original' &&
      state.brightness === 0 &&
      state.contrast === 0
    ) {
      octx.drawImage(sourceCanvas, 0, 0);
    } else {
      const imgData = sctx.getImageData(0, 0, imgW, imgH);
      const filtered = processPixels(imgData.data, imgW, imgH, {
        view: state.view,
        levels: state.posterLevels,
        brightness: state.brightness,
        contrast: state.contrast,
      });
      octx.putImageData(new ImageData(new Uint8ClampedArray(filtered), imgW, imgH), 0, 0);
    }
    processedCanvasRef.current = out;

    // Draw into main display canvas
    const main = mainCanvasRef.current;
    if (main) {
      main.width = imgW;
      main.height = imgH;
      const mctx = main.getContext('2d');
      if (mctx) {
        mctx.save();
        if (state.upsideDown) {
          mctx.translate(imgW, imgH);
          mctx.rotate(Math.PI);
        }
        mctx.drawImage(out, 0, 0);
        mctx.restore();
      }
    }

    // Draw into focus cell canvas
    const focus = focusCanvasRef.current;
    if (focus) {
      const size = 480;
      focus.width = size;
      focus.height = size;
      const fctx = focus.getContext('2d');
      if (fctx) {
        fctx.clearRect(0, 0, size, size);
        // Source cell region (accounting for upside-down flip if enabled)
        const sx = state.upsideDown
          ? imgW - (safeFocusCol + 1) * cellPx
          : safeFocusCol * cellPx;
        const sy = state.upsideDown
          ? imgH - (safeFocusRow + 1) * cellPx
          : safeFocusRow * cellPx;
        const drawX = Math.max(0, sx);
        const drawY = Math.max(0, sy);
        const drawW = Math.min(imgW, sx + cellPx) - drawX;
        const drawH = Math.min(imgH, sy + cellPx) - drawY;

        fctx.save();
        if (state.upsideDown) {
          fctx.translate(size, size);
          fctx.rotate(Math.PI);
        }
        if (drawW > 0 && drawH > 0) {
          const dstX = ((drawX - sx) / cellPx) * size;
          const dstY = ((drawY - sy) / cellPx) * size;
          const dstW = (drawW / cellPx) * size;
          const dstH = (drawH / cellPx) * size;
          fctx.drawImage(out, drawX, drawY, drawW, drawH, dstX, dstY, dstW, dstH);
        }
        fctx.restore();

        // Crosshair / diagonals inside focused cell
        fctx.save();
        fctx.strokeStyle = GRID_ART_COLORS[state.gridColor];
        fctx.globalAlpha = state.gridOpacity * 0.7;
        fctx.lineWidth = 1.5;
        fctx.setLineDash([6, 6]);
        fctx.beginPath();
        fctx.moveTo(size / 2, 0);
        fctx.lineTo(size / 2, size);
        fctx.moveTo(0, size / 2);
        fctx.lineTo(size, size / 2);
        if (state.diagonals) {
          fctx.moveTo(0, 0);
          fctx.lineTo(size, size);
          fctx.moveTo(size, 0);
          fctx.lineTo(0, size);
        }
        fctx.stroke();
        fctx.restore();
      }
    }
  }, [
    sourceCanvas,
    imgW,
    imgH,
    state.view,
    state.posterLevels,
    state.brightness,
    state.contrast,
    state.upsideDown,
    state.gridColor,
    state.gridOpacity,
    state.diagonals,
    mode,
    safeFocusCol,
    safeFocusRow,
    cellPx,
  ]);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadError(null);
    try {
      const c = await readImage(file, 1400);
      setSourceCanvas(c);
      setIsCustomImg(true);
      setStatusMsg('تم فتح صورتك محليا. تذكّر أن الصورة لا تُحفَظ في المتصفح.');
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'تعذّر فتح الصورة.');
    }
  };

  const toggleCellDone = (key: string) => {
    setState((prev) => {
      const exists = prev.doneCells.includes(key);
      return {
        ...prev,
        doneCells: exists ? prev.doneCells.filter((k) => k !== key) : [...prev.doneCells, key],
      };
    });
  };

  const moveFocus = (dc: number, dr: number) => {
    setState((prev) => ({
      ...prev,
      focusCol: clamp(safeFocusCol + dc, 0, Math.max(0, plan.cols - 1)),
      focusRow: clamp(safeFocusRow + dr, 0, Math.max(0, plan.rows - 1)),
    }));
  };

  const handleFocusKey = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      moveFocus(1, 0);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      moveFocus(-1, 0);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      moveFocus(0, -1);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      moveFocus(0, 1);
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      toggleCellDone(focusKey);
    }
  };

  const handleExportWithGrid = async () => {
    const proc = processedCanvasRef.current;
    if (!proc) return;
    const scale = Math.max(1, Math.min(2.5, 1800 / Math.max(imgW, imgH)));
    const pad = Math.round(44 * scale);
    const cw = Math.round(imgW * scale);
    const ch = Math.round(imgH * scale);

    const out = document.createElement('canvas');
    out.width = cw + pad * 2;
    out.height = ch + pad * 2;
    const ctx = out.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = GRID_ART_COLORS.printPaper;
    ctx.fillRect(0, 0, out.width, out.height);

    ctx.save();
    ctx.translate(pad, pad);
    if (state.upsideDown) {
      ctx.translate(cw, ch);
      ctx.rotate(Math.PI);
    }
    ctx.drawImage(proc, 0, 0, cw, ch);
    ctx.restore();

    const step = cw / plan.cols;
    ctx.save();
    ctx.translate(pad, pad);
    ctx.strokeStyle = GRID_ART_COLORS[state.gridColor];
    ctx.globalAlpha = state.gridOpacity;
    ctx.lineWidth = Math.max(1.5, 1.8 * scale);

    for (let c = 0; c <= plan.cols; c++) {
      const x = c * step;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, ch);
      ctx.stroke();
    }
    for (let r = 0; r <= plan.rows; r++) {
      const y = Math.min(ch, r * step);
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(cw, y);
      ctx.stroke();
    }
    if (state.diagonals) {
      ctx.setLineDash([6 * scale, 6 * scale]);
      ctx.lineWidth = Math.max(1, scale);
      for (let r = 0; r < plan.rows; r++) {
        const y1 = r * step;
        const y2 = Math.min(ch, y1 + step);
        for (let c = 0; c < plan.cols; c++) {
          const x1 = c * step;
          const x2 = Math.min(cw, x1 + step);
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.moveTo(x2, y1);
          ctx.lineTo(x1, y2);
          ctx.stroke();
        }
      }
    }
    ctx.restore();

    // Labels around margin
    ctx.fillStyle = GRID_ART_COLORS.printInk;
    ctx.font = `bold ${Math.round(16 * scale)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let c = 0; c < plan.cols; c++) {
      ctx.fillText(colLabels[c], pad + (c + 0.5) * step, pad * 0.5);
    }
    ctx.textAlign = 'right';
    for (let r = 0; r < plan.rows; r++) {
      const y = Math.min(ch, r * step + step * 0.5);
      ctx.fillText(String(r + 1), pad - 10 * scale, pad + y);
    }

    try {
      await canvasToPng(out, 'grid-transfer-hd.png');
      setStatusMsg('تم تنزيل الصورة مع الشبكة بدقة عالية.');
    } catch {
      setStatusMsg('تعذّر تنزيل الصورة.');
    }
  };

  const handleDownloadEmptyGrid = () => {
    const svg = emptyGridSvg(plan, paperW, paperH, state.diagonals);
    downloadText(svg, `empty-grid-${state.paperId}.svg`, 'image/svg+xml');
    setStatusMsg('تم تنزيل الشبكة الفارغة بمقاسات الورق (SVG).');
  };

  const handlePrintEmptyGrid = () => {
    const svg = emptyGridSvg(plan, paperW, paperH, state.diagonals);
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    iframe.src = url;
    document.body.appendChild(iframe);
    iframe.onload = () => {
      try {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
      } catch {
        setStatusMsg('استخدم زر تنزيل الشبكة الفارغة (SVG) لطباعتها من جهازك.');
      }
      window.setTimeout(() => {
        iframe.remove();
        URL.revokeObjectURL(url);
      }, 60_000);
    };
  };

  const clientToNorm = (clientX: number, clientY: number) => {
    const svg = measureSvgRef.current;
    if (!svg) return null;
    const r = svg.getBoundingClientRect();
    if (!r.width || !r.height) return null;
    return {
      x: clamp((clientX - r.left) / r.width, 0, 1),
      y: clamp((clientY - r.top) / r.height, 0, 1),
    };
  };

  const resetAll = () => {
    setSourceCanvas(makeSampleStudy());
    setIsCustomImg(false);
    setState(DEFAULT_GRID);
    setLineA(DEFAULT_LINE_A);
    setLineB(DEFAULT_LINE_B);
    setStatusMsg(null);
    setUploadError(null);
    setConfirmReset(false);
  };

  const gridStroke = GRID_ART_COLORS[state.gridColor];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-border bg-card p-3 shadow-sm">
        <LabChoice
          label="وضع شبكة النقل"
          value={mode}
          onChange={(v) => setMode(v as Mode)}
          options={[
            { id: 'grid', label: 'الشبكة الكاملة' },
            { id: 'focus', label: 'تركيز على مربع' },
            { id: 'measure', label: 'القياس والنِسَب' },
          ]}
        />
        <div className="flex items-center gap-2">
          {!confirmReset ? (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setConfirmReset(true)}
              className="gap-1.5"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              ابدأ من جديد
            </Button>
          ) : (
            <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-destructive/40 bg-destructive/10 px-2.5 py-1 text-xs">
              <span className="font-bold text-foreground">مسح الإعدادات والتقدّم؟</span>
              <Button type="button" size="sm" variant="destructive" onClick={resetAll}>
                تأكيد
              </Button>
              <Button type="button" size="sm" variant="outline" onClick={() => setConfirmReset(false)}>
                إلغاء
              </Button>
            </div>
          )}
        </div>
      </div>

      <LabLayout
        controls={
          <>
            <LabPanel title="الصورة المرجعية">
              <div className="space-y-2.5">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif,image/bmp"
                  onChange={handleFile}
                  className="sr-only"
                  aria-label="افتح صورة من جهازك"
                />
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => fileInputRef.current?.click()}
                    className="gap-1.5"
                  >
                    <ImagePlus className="h-4 w-4" />
                    افتح صورتك
                  </Button>
                  {isCustomImg && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setSourceCanvas(makeSampleStudy());
                        setIsCustomImg(false);
                      }}
                    >
                      صورة التدريب
                    </Button>
                  )}
                </div>
                {uploadError && (
                  <p role="alert" className="text-xs font-bold text-destructive">
                    {uploadError}
                  </p>
                )}
                <p className="text-[11px] leading-relaxed text-muted-foreground">
                  لا تُحفَظ الصورة نفسها في المتصفح؛ يُحفَظ تقدّم المربعات وإعدادات الشبكة فقط.
                </p>
              </div>
            </LabPanel>

            <LabPanel title="الورق والشبكة (Grid Transfer)">
              <div className="space-y-3">
                <LabChoice
                  label="مقاس الورق"
                  value={state.paperId}
                  onChange={(v) => setState((p) => ({ ...p, paperId: v as PaperSize['id'] }))}
                  options={paperSizes.map((ps) => ({ id: ps.id, label: ps.id === 'custom' ? 'مخصّص' : ps.id }))}
                />
                {state.paperId === 'custom' && (
                  <div className="grid grid-cols-2 gap-2">
                    <label className="space-y-1 text-xs font-bold text-foreground">
                      <span>العرض (سم)</span>
                      <NumberInput
                        value={state.customCmW}
                        onNumber={(v) => v >= 5 && setState((p) => ({ ...p, customCmW: clamp(v, 5, 200) }))}
                        min={5}
                        max={200}
                        step={0.5}
                        dir="ltr"
                        className="min-w-0 w-full rounded-xl border border-border bg-background px-2.5 py-1.5 text-left font-mono text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      />
                    </label>
                    <label className="space-y-1 text-xs font-bold text-foreground">
                      <span>الارتفاع (سم)</span>
                      <NumberInput
                        value={state.customCmH}
                        onNumber={(v) => v >= 5 && setState((p) => ({ ...p, customCmH: clamp(v, 5, 200) }))}
                        min={5}
                        max={200}
                        step={0.5}
                        dir="ltr"
                        className="min-w-0 w-full rounded-xl border border-border bg-background px-2.5 py-1.5 text-left font-mono text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      />
                    </label>
                  </div>
                )}
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant={state.landscape ? 'default' : 'outline'}
                    onClick={() => setState((p) => ({ ...p, landscape: !p.landscape }))}
                  >
                    {state.landscape ? 'اتجاه أفقي' : 'اتجاه عمودي'}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant={state.diagonals ? 'default' : 'outline'}
                    onClick={() => setState((p) => ({ ...p, diagonals: !p.diagonals }))}
                    className="gap-1.5"
                  >
                    <Grid3X3 className="h-3.5 w-3.5" />
                    أقطار داخلية
                  </Button>
                </div>
                <LabSlider
                  label="عدد الأعمدة"
                  value={state.cells}
                  min={2}
                  max={20}
                  step={1}
                  onChange={(v) => setState((p) => ({ ...p, cells: v }))}
                />
                <LabSlider
                  label="هامش الورق"
                  value={state.marginMm}
                  min={0}
                  max={40}
                  step={1}
                  unit="مم"
                  onChange={(v) => setState((p) => ({ ...p, marginMm: v }))}
                />
                <LabSlider
                  label="وضوح خطوط الشبكة"
                  value={Math.round(state.gridOpacity * 100)}
                  min={15}
                  max={100}
                  step={5}
                  unit="%"
                  onChange={(v) => setState((p) => ({ ...p, gridOpacity: v / 100 }))}
                />
                <LabChoice
                  label="لون الشبكة"
                  value={state.gridColor}
                  onChange={(v) => setState((p) => ({ ...p, gridColor: v as GridColorId }))}
                  options={[
                    { id: 'gridDark', label: 'داكن' },
                    { id: 'gridLight', label: 'أبيض' },
                    { id: 'gridAccent', label: 'أحمر' },
                    { id: 'gridCyan', label: 'سماوي' },
                  ]}
                />
              </div>
            </LabPanel>

            <LabPanel title="رؤية القيم والخطوط">
              <div className="space-y-3">
                <LabChoice
                  label="نمط العرض"
                  value={state.view}
                  onChange={(v) => setState((p) => ({ ...p, view: v as GridViewMode }))}
                  options={[
                    { id: 'original', label: 'أصلي' },
                    { id: 'grey', label: 'رمادي' },
                    { id: 'poster', label: 'درجات مبسّطة' },
                    { id: 'sobel', label: 'حدود الحواف' },
                  ]}
                />
                {state.view === 'poster' && (
                  <LabSlider
                    label="عدد درجات القيم (Posterise)"
                    value={state.posterLevels}
                    min={3}
                    max={7}
                    step={1}
                    onChange={(v) => setState((p) => ({ ...p, posterLevels: v }))}
                  />
                )}
                <LabSlider
                  label="السطوع"
                  value={state.brightness}
                  min={-50}
                  max={50}
                  step={2}
                  onChange={(v) => setState((p) => ({ ...p, brightness: v }))}
                />
                <LabSlider
                  label="التباين"
                  value={state.contrast}
                  min={-50}
                  max={50}
                  step={2}
                  onChange={(v) => setState((p) => ({ ...p, contrast: v }))}
                />
                <Button
                  type="button"
                  size="sm"
                  variant={state.upsideDown ? 'default' : 'outline'}
                  onClick={() => setState((p) => ({ ...p, upsideDown: !p.upsideDown }))}
                  className="gap-1.5"
                >
                  <FlipVertical2 className="h-3.5 w-3.5" />
                  وضع الرسم بالمقلوب (180°)
                </Button>
              </div>
            </LabPanel>

            <LabPanel title="التصدير والطباعة">
              <div className="flex flex-wrap gap-2">
                <Button type="button" size="sm" onClick={handleExportWithGrid} className="gap-1.5">
                  <Download className="h-3.5 w-3.5" />
                  تنزيل مع الشبكة (PNG)
                </Button>
                <Button type="button" size="sm" variant="outline" onClick={handlePrintEmptyGrid} className="gap-1.5">
                  <Printer className="h-3.5 w-3.5" />
                  طباعة شبكة فارغة
                </Button>
                <Button type="button" size="sm" variant="outline" onClick={handleDownloadEmptyGrid} className="gap-1.5">
                  <Download className="h-3.5 w-3.5" />
                  شبكة فارغة (SVG)
                </Button>
              </div>
              {statusMsg && (
                <p aria-live="polite" className="mt-2 text-xs font-bold text-success">
                  {statusMsg}
                </p>
              )}
            </LabPanel>
          </>
        }
        stage={
          <div className="p-2 sm:p-3">
            {mode === 'focus' ? (
              <div
                tabIndex={0}
                onKeyDown={handleFocusKey}
                className="space-y-3 rounded-2xl p-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="rounded-xl bg-primary px-3 py-1 font-mono text-base font-black text-primary-foreground" dir="ltr">
                      {focusKey}
                    </span>
                    <span className="text-xs font-bold text-muted-foreground">
                      القياس على الورق: <span className="font-mono text-foreground" dir="ltr">{fmt(plan.cellMm / 10, 2)}</span> سم
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5" dir="ltr">
                    <Button type="button" size="sm" variant="outline" aria-label="المربع السابق أفقيا" onClick={() => moveFocus(-1, 0)}>
                      <ArrowLeft className="h-4 w-4" />
                    </Button>
                    <Button type="button" size="sm" variant="outline" aria-label="المربع للأعلى" onClick={() => moveFocus(0, -1)}>
                      <ArrowUp className="h-4 w-4" />
                    </Button>
                    <Button type="button" size="sm" variant="outline" aria-label="المربع للأسفل" onClick={() => moveFocus(0, 1)}>
                      <ArrowDown className="h-4 w-4" />
                    </Button>
                    <Button type="button" size="sm" variant="outline" aria-label="المربع التالي أفقيا" onClick={() => moveFocus(1, 0)}>
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>

                <div className="mx-auto max-w-md overflow-hidden rounded-2xl border-2 border-primary bg-muted">
                  <canvas
                    ref={focusCanvasRef}
                    role="img"
                    aria-label={`تركيز على المربع ${focusKey}`}
                    className="block aspect-square w-full"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant={doneSet.has(focusKey) ? 'default' : 'outline'}
                    onClick={() => toggleCellDone(focusKey)}
                    className="gap-1.5"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    {doneSet.has(focusKey) ? 'مُنجَز — اضغط لإلغاء العلامة' : 'تحديد هذا المربع كمنجز'}
                  </Button>
                  <span className="text-xs text-muted-foreground">
                    التقدّم: <strong className="text-foreground">{doneCount}</strong> من {totalCells} مربعا
                  </span>
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                <div
                  className="relative mx-auto overflow-hidden rounded-2xl bg-muted"
                  style={{ aspectRatio: `${imgW} / ${imgH}` }}
                >
                  <canvas
                    ref={mainCanvasRef}
                    role="img"
                    aria-label="الصورة المرجعية مع شبكة النقل"
                    className="block h-full w-full object-contain"
                  />

                  {/* Interactive Grid SVG overlay */}
                  <svg
                    ref={measureSvgRef}
                    viewBox={`0 0 ${imgW} ${imgH}`}
                    className="absolute inset-0 h-full w-full select-none"
                    style={mode === 'measure' ? { touchAction: 'none' } : undefined}
                    onPointerDown={(e) => {
                      if (mode !== 'measure') return;
                      const pt = clientToNorm(e.clientX, e.clientY);
                      if (!pt) return;
                      e.currentTarget.setPointerCapture(e.pointerId);
                      drawingLineRef.current = true;
                      const seg: MeasureSegment = { x1: pt.x, y1: pt.y, x2: pt.x, y2: pt.y };
                      if (activeLine === 'A') setLineA(seg);
                      else setLineB(seg);
                    }}
                    onPointerMove={(e) => {
                      if (mode !== 'measure' || !drawingLineRef.current) return;
                      const pt = clientToNorm(e.clientX, e.clientY);
                      if (!pt) return;
                      if (activeLine === 'A') setLineA((s) => ({ ...s, x2: pt.x, y2: pt.y }));
                      else setLineB((s) => ({ ...s, x2: pt.x, y2: pt.y }));
                    }}
                    onPointerUp={() => {
                      drawingLineRef.current = false;
                    }}
                    onPointerCancel={() => {
                      drawingLineRef.current = false;
                    }}
                    role="img"
                    aria-label={mode === 'measure' ? 'خطوط قياس النسبة على الصورة' : 'شبكة المربعات التفاعلية'}
                  >
                    {/* Clickable cells & completion tint */}
                    {mode === 'grid' &&
                      Array.from({ length: plan.rows }, (_, r) =>
                        Array.from({ length: plan.cols }, (_, c) => {
                          const key = `${colLabels[c]}${r + 1}`;
                          const done = doneSet.has(key);
                          const isSelected = c === safeFocusCol && r === safeFocusRow;
                          const x = c * cellPx;
                          const y = r * cellPx;
                          const h = Math.min(cellPx, imgH - y);
                          return (
                            <g key={key}>
                              <rect
                                x={x}
                                y={y}
                                width={cellPx}
                                height={h}
                                style={
                                  done
                                    ? { fill: 'hsl(var(--success))', fillOpacity: 0.28 }
                                    : isSelected
                                      ? { fill: 'hsl(var(--primary))', fillOpacity: 0.16 }
                                      : { fill: 'transparent' }
                                }
                                className="cursor-pointer"
                                onClick={() => {
                                  setState((p) => ({ ...p, focusCol: c, focusRow: r }));
                                }}
                                onDoubleClick={() => toggleCellDone(key)}
                              />
                              {done && (
                                <text
                                  x={x + cellPx * 0.5}
                                  y={y + h * 0.5}
                                  textAnchor="middle"
                                  dominantBaseline="middle"
                                  fontSize={Math.max(12, cellPx * 0.24)}
                                  fontWeight={900}
                                  style={{ fill: 'hsl(var(--success))' }}
                                  pointerEvents="none"
                                >
                                  ✓
                                </text>
                              )}
                            </g>
                          );
                        }),
                      )}

                    {/* Grid lines */}
                    <g opacity={state.gridOpacity} pointerEvents="none">
                      {Array.from({ length: plan.cols + 1 }, (_, c) => (
                        <line
                          key={`c${c}`}
                          x1={c * cellPx}
                          y1={0}
                          x2={c * cellPx}
                          y2={imgH}
                          style={{ stroke: gridStroke }}
                          strokeWidth={Math.max(1.2, imgW / 600)}
                        />
                      ))}
                      {Array.from({ length: plan.rows + 1 }, (_, r) => {
                        const y = Math.min(imgH, r * cellPx);
                        return (
                          <line
                            key={`r${r}`}
                            x1={0}
                            y1={y}
                            x2={imgW}
                            y2={y}
                            style={{ stroke: gridStroke }}
                            strokeWidth={Math.max(1.2, imgW / 600)}
                          />
                        );
                      })}
                      {state.diagonals &&
                        Array.from({ length: plan.rows }, (_, r) =>
                          Array.from({ length: plan.cols }, (_, c) => {
                            const x1 = c * cellPx;
                            const x2 = Math.min(imgW, x1 + cellPx);
                            const y1 = r * cellPx;
                            const y2 = Math.min(imgH, y1 + cellPx);
                            return (
                              <g key={`d${r}-${c}`}>
                                <line x1={x1} y1={y1} x2={x2} y2={y2} style={{ stroke: gridStroke }} strokeWidth={1} strokeDasharray="6 6" />
                                <line x1={x2} y1={y1} x2={x1} y2={y2} style={{ stroke: gridStroke }} strokeWidth={1} strokeDasharray="6 6" />
                              </g>
                            );
                          }),
                        )}

                      {/* Cell labels */}
                      {colLabels.map((lbl, c) => (
                        <text
                          key={`lblc${lbl}`}
                          x={(c + 0.5) * cellPx}
                          y={Math.max(18, cellPx * 0.18)}
                          textAnchor="middle"
                          fontSize={Math.max(13, Math.min(24, cellPx * 0.18))}
                          fontWeight={800}
                          style={{ fill: gridStroke }}
                        >
                          {lbl}
                        </text>
                      ))}
                      {Array.from({ length: plan.rows }, (_, r) => (
                        <text
                          key={`lblr${r}`}
                          x={Math.max(14, cellPx * 0.14)}
                          y={r * cellPx + Math.min(cellPx, imgH - r * cellPx) * 0.55}
                          fontSize={Math.max(13, Math.min(24, cellPx * 0.18))}
                          fontWeight={800}
                          style={{ fill: gridStroke }}
                        >
                          {r + 1}
                        </text>
                      ))}
                    </g>

                    {/* Sight-size measurement lines */}
                    {mode === 'measure' && (
                      <g pointerEvents="none">
                        <line
                          x1={lineA.x1 * imgW}
                          y1={lineA.y1 * imgH}
                          x2={lineA.x2 * imgW}
                          y2={lineA.y2 * imgH}
                          style={{ stroke: GRID_ART_COLORS.lineA }}
                          strokeWidth={Math.max(3, imgW / 200)}
                          strokeLinecap="round"
                        />
                        <circle cx={lineA.x1 * imgW} cy={lineA.y1 * imgH} r={6} style={{ fill: GRID_ART_COLORS.lineA }} />
                        <circle cx={lineA.x2 * imgW} cy={lineA.y2 * imgH} r={6} style={{ fill: GRID_ART_COLORS.lineA }} />

                        <line
                          x1={lineB.x1 * imgW}
                          y1={lineB.y1 * imgH}
                          x2={lineB.x2 * imgW}
                          y2={lineB.y2 * imgH}
                          style={{ stroke: GRID_ART_COLORS.lineB }}
                          strokeWidth={Math.max(3, imgW / 200)}
                          strokeLinecap="round"
                        />
                        <circle cx={lineB.x1 * imgW} cy={lineB.y1 * imgH} r={6} style={{ fill: GRID_ART_COLORS.lineB }} />
                        <circle cx={lineB.x2 * imgW} cy={lineB.y2 * imgH} r={6} style={{ fill: GRID_ART_COLORS.lineB }} />
                      </g>
                    )}
                  </svg>
                </div>

                {mode === 'grid' && (
                  <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-muted-foreground">
                    <span>
                      المربع المحدد: <strong className="font-mono text-foreground" dir="ltr">{focusKey}</strong> · اضغط مرتين لتحديد الإنجاز
                    </span>
                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => toggleCellDone(focusKey)}
                        className="gap-1.5"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {doneSet.has(focusKey) ? 'إلغاء إنجاز المربع' : `تحديد ${focusKey} كمنجز`}
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => setMode('focus')}
                        className="gap-1.5"
                      >
                        <Maximize2 className="h-3.5 w-3.5" />
                        تركيز على {focusKey}
                      </Button>
                    </div>
                  </div>
                )}

                {mode === 'measure' && (
                  <p className="flex items-center gap-1.5 px-1 text-xs text-muted-foreground">
                    <Ruler className="h-3.5 w-3.5 text-primary" />
                    اسحب على الصورة لرسم {activeLine === 'A' ? 'الخط أ (الأزرق)' : 'الخط ب (الكهرماني)'}.
                  </p>
                )}
              </div>
            )}
          </div>
        }
        footer={
          <div className="space-y-4">
            <LabReadouts
              items={[
                { label: 'طول ضلع المربع', value: fmt(plan.cellMm / 10, 2), unit: 'سم', tone: 'primary' },
                { label: 'أبعاد الشبكة', value: `${plan.cols}×${plan.rows}`, tone: 'gold' },
                {
                  label: 'مساحة الرسم',
                  value: `${fmt(plan.drawW / 10, 1)}×${fmt(plan.drawH / 10, 1)}`,
                  unit: 'سم',
                  tone: 'success',
                },
                { label: 'المربعات المنجزة', value: `${doneCount}/${totalCells}`, tone: 'warning' },
              ]}
            />
            {mode === 'measure' && (
              <GridMeasurePanel
                activeLine={activeLine}
                onActiveLineChange={setActiveLine}
                lineA={lineA}
                lineB={lineB}
                imgW={imgW}
                imgH={imgH}
                srcCmW={state.srcCmW}
                srcCmH={state.srcCmH}
                dstCmW={state.dstCmW}
                dstCmH={state.dstCmH}
                onSrcCmW={(v) => setState((p) => ({ ...p, srcCmW: v }))}
                onSrcCmH={(v) => setState((p) => ({ ...p, srcCmH: v }))}
                onDstCmW={(v) => setState((p) => ({ ...p, dstCmW: v }))}
                onDstCmH={(v) => setState((p) => ({ ...p, dstCmH: v }))}
                onResetLines={() => {
                  setLineA(DEFAULT_LINE_A);
                  setLineB(DEFAULT_LINE_B);
                }}
              />
            )}
          </div>
        }
      />
    </div>
  );
};

export default GridLab;
