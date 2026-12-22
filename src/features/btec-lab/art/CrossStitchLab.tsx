import React, { useMemo, useRef, useState } from 'react';
import {
  Copy,
  Download,
  ImagePlus,
  Redo2,
  RotateCcw,
  Sparkles,
  Undo2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabChoice, LabLayout, LabPanel, LabSlider } from '@/features/science-lab/LabKit';
import { canvasToPng, downloadCsv } from '../shared/download';
import { readImage } from '../shared/imageFile';
import { useStored } from '../shared/useStored';
import CrossStitchCanvas, { type StitchTool, type ViewMode } from './CrossStitchCanvas';
import CrossStitchMaterials from './CrossStitchMaterials';
import CrossStitchMockups from './CrossStitchMockups';
import {
  CLOTH_SWATCHES,
  STARTER_MOTIFS,
  THREAD_PALETTE,
  buildBorderFrame,
  cloneGrid,
  count,
  createGrid,
  decode,
  drawLine,
  drawRect,
  encode,
  finishedSize,
  floodFill,
  fromImage,
  getCell,
  nameForColor,
  repeatBand,
  shiftGrid,
  stampGrid,
  symbolForColor,
  symmetrize,
  symmetryCoords,
  threadLength,
  trimMotif,
  type StitchGrid,
  type SymmetryMode,
} from './stitch-model';

interface StoredStitch {
  encoded: string;
  clothId: string;
  clothCount: number;
  strands: number;
  doneRows: number;
}

function defaultGrid(): StitchGrid {
  const base = createGrid(30, 30, null);
  const star = STARTER_MOTIFS[0].grid;
  return stampGrid(base, star, Math.floor((30 - star.cols) / 2), Math.floor((30 - star.rows) / 2));
}

const DEFAULT_STORED: StoredStitch = {
  encoded: encode(defaultGrid()),
  clothId: 'linen',
  clothCount: 14,
  strands: 2,
  doneRows: 0,
};

function parseStored(raw: unknown): StoredStitch | null {
  if (!raw || typeof raw !== 'object') return null;
  const o = raw as Record<string, unknown>;
  if (typeof o.encoded !== 'string' || !decode(o.encoded)) return null;
  return {
    encoded: o.encoded,
    clothId: typeof o.clothId === 'string' && CLOTH_SWATCHES.some((c) => c.id === o.clothId) ? o.clothId : 'linen',
    clothCount: typeof o.clothCount === 'number' && [11, 14, 16, 18].includes(o.clothCount) ? o.clothCount : 14,
    strands: typeof o.strands === 'number' && o.strands >= 1 && o.strands <= 6 ? o.strands : 2,
    doneRows: typeof o.doneRows === 'number' && o.doneRows >= 0 ? Math.floor(o.doneRows) : 0,
  };
}

const CrossStitchLab: React.FC = () => {
  const [stored, setStored] = useStored<StoredStitch>('art/cross-stitch', DEFAULT_STORED, parseStored);
  const grid = useMemo(() => decode(stored.encoded) ?? defaultGrid(), [stored.encoded]);

  const [history, setHistory] = useState<string[]>([]);
  const [future, setFuture] = useState<string[]>([]);
  const [tool, setTool] = useState<StitchTool>('stitch');
  const [activeColor, setActiveColor] = useState<string>(THREAD_PALETTE[0].hex);
  const [symmetry, setSymmetry] = useState<SymmetryMode>('none');
  const [viewMode, setViewMode] = useState<ViewMode>('cloth');
  const [cellSize, setCellSize] = useState(18);
  const [clipboard, setClipboard] = useState<StitchGrid | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [imgCols, setImgCols] = useState(36);
  const [imgColorLimit, setImgColorLimit] = useState(8);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const commitGrid = (next: StitchGrid, recordUndo = true) => {
    const enc = encode(next);
    if (enc === stored.encoded) return;
    if (recordUndo) {
      setHistory((h) => [...h.slice(-39), stored.encoded]);
      setFuture([]);
    }
    setStored((prev) => ({
      ...prev,
      encoded: enc,
      doneRows: Math.min(prev.doneRows, next.rows),
    }));
  };

  const undo = () => {
    if (history.length === 0) return;
    const prevEnc = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setFuture((f) => [stored.encoded, ...f.slice(0, 39)]);
    setStored((s) => ({ ...s, encoded: prevEnc }));
  };

  const redo = () => {
    if (future.length === 0) return;
    const nextEnc = future[0];
    setFuture((f) => f.slice(1));
    setHistory((h) => [...h.slice(-39), stored.encoded]);
    setStored((s) => ({ ...s, encoded: nextEnc }));
  };

  const handlePointAction = (x: number, y: number, isStart: boolean) => {
    if (tool === 'pick') {
      const c = getCell(grid, x, y);
      if (c) {
        setActiveColor(c);
        setTool('stitch');
        setStatusMsg(`تم التقاط اللون: ${nameForColor(c)}`);
      }
      return;
    }
    if (tool === 'fill') {
      commitGrid(floodFill(grid, x, y, activeColor));
      return;
    }
    if (tool === 'stamp') {
      if (!clipboard) {
        setStatusMsg('انسخ نقشة أولا بزر «نسخ النقشة» ثم اضغط للصقها.');
        return;
      }
      commitGrid(stampGrid(grid, clipboard, x - Math.floor(clipboard.cols / 2), y - Math.floor(clipboard.rows / 2)));
      return;
    }
    if (tool === 'stitch' || tool === 'erase') {
      const val = tool === 'erase' ? null : activeColor;
      const pts = symmetryCoords(x, y, grid.cols, grid.rows, symmetry);
      const next = cloneGrid(grid);
      let changed = false;
      for (const [px, py] of pts) {
        const idx = py * next.cols + px;
        if (next.cells[idx] !== val) {
          next.cells[idx] = val;
          changed = true;
        }
      }
      if (changed) commitGrid(next, isStart);
    }
  };

  const handleCommitLine = (x0: number, y0: number, x1: number, y1: number) => {
    let next = drawLine(grid, x0, y0, x1, y1, activeColor);
    if (symmetry !== 'none') next = symmetrize(next, symmetry);
    commitGrid(next);
  };

  const handleCommitRect = (x0: number, y0: number, x1: number, y1: number) => {
    let next = drawRect(grid, x0, y0, x1, y1, activeColor, false);
    if (symmetry !== 'none') next = symmetrize(next, symmetry);
    commitGrid(next);
  };

  const loadStarter = (id: string) => {
    const motif = STARTER_MOTIFS.find((m) => m.id === id);
    if (!motif) return;
    const cols = Math.max(grid.cols, motif.grid.cols + 4);
    const rows = Math.max(grid.rows, motif.grid.rows + 4);
    const blank = createGrid(cols, rows, null);
    const placed = stampGrid(
      blank,
      motif.grid,
      Math.floor((cols - motif.grid.cols) / 2),
      Math.floor((rows - motif.grid.rows) / 2),
    );
    commitGrid(placed);
    setStatusMsg(`تم وضع نقشة «${motif.name}» في الوسط.`);
  };

  const handleBuildBand = () => {
    const m = trimMotif(grid);
    if (count(m).length === 0) {
      setStatusMsg('ارسم وحدة صغيرة أولا ثم كررها كشريط.');
      return;
    }
    const band = repeatBand(m, 3, 2);
    const targetCols = Math.min(60, Math.max(band.cols + 2, grid.cols));
    const targetRows = Math.min(60, Math.max(band.rows + 4, grid.rows));
    const base = createGrid(targetCols, targetRows, null);
    commitGrid(stampGrid(base, band, Math.floor((targetCols - band.cols) / 2), Math.floor((targetRows - band.rows) / 2)));
    setStatusMsg('تم تكرار الوحدة في شريط أفقي من ثلاث نسخ.');
  };

  const handleBuildFrame = () => {
    const m = trimMotif(grid);
    if (count(m).length === 0) {
      setStatusMsg('ارسم وحدة صغيرة أولا ثم اصنع منها إطارا بزوايا.');
      return;
    }
    const framed = buildBorderFrame(m, 14, 14, 1);
    commitGrid(framed);
    setStatusMsg('تم بناء إطار كامل مع تدوير الزوايا الأربع.');
  };

  const handleImagePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setErrorMsg('');
    try {
      const imgCanvas = await readImage(file, 400);
      const ratio = imgCanvas.height / imgCanvas.width;
      const targetCols = Math.max(12, Math.min(60, imgCols));
      const targetRows = Math.max(12, Math.min(60, Math.round(targetCols * ratio)));
      const small = document.createElement('canvas');
      small.width = targetCols;
      small.height = targetRows;
      const sctx = small.getContext('2d', { willReadFrequently: true });
      if (!sctx) throw new Error('المتصفح لا يدعم معالجة الصور.');
      sctx.drawImage(imgCanvas, 0, 0, targetCols, targetRows);
      const data = sctx.getImageData(0, 0, targetCols, targetRows).data;
      const paletteSubset = THREAD_PALETTE.slice(0, imgColorLimit).map((t) => t.hex);
      const converted = fromImage(data, targetCols, targetRows, paletteSubset);
      commitGrid(converted);
      setStatusMsg(`تم تحويل الصورة إلى مخطط غرز بمقاس ${targetCols}×${targetRows}.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'تعذّر تحويل الصورة.');
    }
  };

  const stats = useMemo(() => {
    const rows = count(grid);
    const totalStitches = rows.reduce((s, r) => s + r.stitches, 0);
    const totalMeters = rows.reduce((s, r) => s + threadLength(r.stitches, stored.clothCount, stored.strands), 0);
    const size = finishedSize(grid.cols, grid.rows, stored.clothCount);
    let doneStitches = 0;
    for (let r = 0; r < Math.min(stored.doneRows, grid.rows); r++) {
      for (let c = 0; c < grid.cols; c++) {
        if (grid.cells[r * grid.cols + c]) doneStitches++;
      }
    }
    const progressPct = totalStitches > 0 ? Math.round((doneStitches / totalStitches) * 100) : 0;
    return { rows, totalStitches, totalMeters, size, doneStitches, progressPct };
  }, [grid, stored.clothCount, stored.strands, stored.doneRows]);

  const exportCsvTable = () => {
    const header = ['اللون', 'الرمز', 'عدد الغرز', 'طول الخيط (متر)', 'عدد الشلات (8م × 6 خيوط)'];
    const body = stats.rows.map((r) => {
      const m = threadLength(r.stitches, stored.clothCount, stored.strands);
      return [nameForColor(r.color), symbolForColor(r.color), r.stitches, Number(m.toFixed(2)), Number((m / 48).toFixed(2))];
    });
    downloadCsv([header, ...body], 'cross-stitch-threads.csv');
    setStatusMsg('تم حفظ جدول الخيوط بصيغة CSV.');
  };

  const resizeGrid = (cols: number, rows: number) => {
    const next = createGrid(cols, rows, null);
    const ox = Math.floor((cols - grid.cols) / 2);
    const oy = Math.floor((rows - grid.rows) / 2);
    commitGrid(stampGrid(next, grid, ox, oy));
  };

  return (
    <div className="space-y-4">
      <LabLayout
        controls={
          <>
            <LabPanel title="أدوات الرسم والتماثل">
              <div className="space-y-3">
                <LabChoice
                  label="أداة التطريز"
                  value={tool}
                  onChange={setTool}
                  options={[
                    { id: 'stitch', label: 'غرزة' },
                    { id: 'erase', label: 'ممحاة' },
                    { id: 'line', label: 'خط' },
                    { id: 'rect', label: 'مستطيل' },
                    { id: 'fill', label: 'تعبئة' },
                    { id: 'pick', label: 'التقاط لون' },
                    { id: 'move', label: 'تحريك' },
                    { id: 'stamp', label: 'لصق نقشة' },
                  ]}
                />

                <div className="flex flex-wrap gap-1.5">
                  <Button type="button" size="sm" variant="outline" disabled={history.length === 0} onClick={undo} className="gap-1">
                    <Undo2 className="h-3.5 w-3.5" />
                    تراجع
                  </Button>
                  <Button type="button" size="sm" variant="outline" disabled={future.length === 0} onClick={redo} className="gap-1">
                    <Redo2 className="h-3.5 w-3.5" />
                    إعادة
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="gap-1"
                    onClick={() => {
                      setClipboard(trimMotif(grid));
                      setTool('stamp');
                      setStatusMsg('تم نسخ النقشة الحالية. اضغط على الشبكة للصقها.');
                    }}
                  >
                    <Copy className="h-3.5 w-3.5" />
                    نسخ النقشة
                  </Button>
                </div>

                <div className="space-y-1.5">
                  <div className="text-xs font-bold text-muted-foreground">التماثل أثناء الرسم (Symmetry):</div>
                  <LabChoice
                    label="وضع التماثل"
                    value={symmetry}
                    onChange={setSymmetry}
                    options={[
                      { id: 'none', label: 'بلا' },
                      { id: 'horizontal', label: 'أفقي' },
                      { id: 'vertical', label: 'عمودي' },
                      { id: 'both', label: 'رباعي' },
                      { id: 'rotate4', label: 'دوران 4×' },
                      { id: 'diagonal', label: 'قطري' },
                    ]}
                  />
                  {symmetry !== 'none' && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="gap-1.5"
                      onClick={() => commitGrid(symmetrize(grid, symmetry))}
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      طبّق التماثل على الغرز الموجودة
                    </Button>
                  )}
                </div>

                {tool === 'move' && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-xs text-muted-foreground">تحريك بالزر:</span>
                    <Button type="button" size="sm" variant="outline" onClick={() => commitGrid(shiftGrid(grid, 0, -1))}>أعلى</Button>
                    <Button type="button" size="sm" variant="outline" onClick={() => commitGrid(shiftGrid(grid, 0, 1))}>أسفل</Button>
                    <Button type="button" size="sm" variant="outline" onClick={() => commitGrid(shiftGrid(grid, 1, 0))}>يمين</Button>
                    <Button type="button" size="sm" variant="outline" onClick={() => commitGrid(shiftGrid(grid, -1, 0))}>يسار</Button>
                  </div>
                )}
              </div>
            </LabPanel>

            <LabPanel title="ألوان الخيوط (مستوحاة من التطريز التراثي)">
              <div className="space-y-2.5">
                <div className="grid grid-cols-8 gap-1.5" role="radiogroup" aria-label="اختر لون الخيط">
                  {THREAD_PALETTE.map((t) => (
                    <button
                      key={t.hex}
                      type="button"
                      role="radio"
                      aria-checked={activeColor === t.hex}
                      aria-label={t.name}
                      title={t.name}
                      onClick={() => {
                        setActiveColor(t.hex);
                        if (tool === 'erase' || tool === 'pick') setTool('stitch');
                      }}
                      className={`flex h-8 w-8 items-center justify-center rounded-lg border-2 text-xs font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                        activeColor === t.hex ? 'scale-110 border-primary ring-2 ring-primary/40' : 'border-border'
                      }`}
                      style={{ backgroundColor: t.hex }}
                    >
                      <span className="sr-only">{t.name}</span>
                    </button>
                  ))}
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-foreground">اللون النشط: {nameForColor(activeColor)}</span>
                  <span className="rounded-md border border-border bg-background px-1.5 py-0.5 text-xs font-bold">
                    الرمز: {symbolForColor(activeColor)}
                  </span>
                </div>
              </div>
            </LabPanel>

            <LabPanel title="إعدادات القماش والعرض">
              <div className="space-y-3">
                <LabChoice
                  label="طريقة العرض"
                  value={viewMode}
                  onChange={setViewMode}
                  options={[
                    { id: 'cloth', label: 'غرز X على قماش' },
                    { id: 'symbols', label: 'رموز للطباعة' },
                  ]}
                />
                <LabChoice
                  label="لون القماش"
                  value={stored.clothId}
                  onChange={(id) => setStored((s) => ({ ...s, clothId: id }))}
                  options={CLOTH_SWATCHES.map((c) => ({ id: c.id, label: c.name }))}
                />
                <LabChoice
                  label="كثافة قماش الإيتامين (Aida Count)"
                  value={String(stored.clothCount)}
                  onChange={(v) => setStored((s) => ({ ...s, clothCount: Number(v) }))}
                  options={[
                    { id: '11', label: '11 غرزة/إنش' },
                    { id: '14', label: '14 غرزة/إنش' },
                    { id: '16', label: '16 غرزة/إنش' },
                    { id: '18', label: '18 غرزة/إنش' },
                  ]}
                />
                <LabSlider
                  label="عدد فتلات الخيط (Strands)"
                  value={stored.strands}
                  min={1}
                  max={6}
                  step={1}
                  onChange={(v) => setStored((s) => ({ ...s, strands: v }))}
                />
                <LabSlider label="تكبير الشبكة" value={cellSize} min={10} max={28} step={2} unit="px" onChange={setCellSize} />
                <div className="space-y-1">
                  <div className="text-xs font-bold text-muted-foreground">مقاس اللوحة:</div>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      [20, 20],
                      [30, 30],
                      [40, 30],
                      [50, 40],
                    ].map(([c, r]) => (
                      <Button
                        key={`${c}x${r}`}
                        type="button"
                        size="sm"
                        variant={grid.cols === c && grid.rows === r ? 'default' : 'outline'}
                        onClick={() => resizeGrid(c, r)}
                      >
                        <span dir="ltr">{c}×{r}</span>
                      </Button>
                    ))}
                  </div>
                </div>
              </div>
            </LabPanel>

            <LabPanel title="بناء شريط وإطار أو استيراد صورة">
              <div className="space-y-3">
                <div className="flex flex-wrap gap-2">
                  <Button type="button" size="sm" variant="outline" onClick={handleBuildBand}>
                    تكرار كشريط (×3)
                  </Button>
                  <Button type="button" size="sm" variant="outline" onClick={handleBuildFrame}>
                    بناء إطار بزوايا
                  </Button>
                </div>

                <div className="space-y-2 rounded-2xl border border-border bg-background p-3">
                  <div className="text-xs font-bold text-foreground">تحويل صورة إلى مخطط تطريز:</div>
                  <LabSlider label="عرض المخطط" value={imgCols} min={16} max={56} step={4} unit="غرزة" onChange={setImgCols} />
                  <LabSlider label="عدد الألوان" value={imgColorLimit} min={4} max={14} step={1} onChange={setImgColorLimit} />
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    className="sr-only"
                    aria-label="اختر صورة لتحويلها إلى مخطط تطريز"
                    onChange={(e) => void handleImagePick(e)}
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="gap-1.5"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <ImagePlus className="h-4 w-4" />
                    اختر صورة من جهازك
                  </Button>
                  {errorMsg && (
                    <p className="text-xs font-bold text-destructive" aria-live="polite">
                      {errorMsg}
                    </p>
                  )}
                </div>
              </div>
            </LabPanel>
          </>
        }
        stage={
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-card px-4 py-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  className="gap-1.5"
                  onClick={() => canvasRef.current && void canvasToPng(canvasRef.current, 'cross-stitch-pattern.png')}
                >
                  <Download className="h-3.5 w-3.5" />
                  حفظ PNG
                </Button>
                <Button type="button" size="sm" variant="outline" className="gap-1.5" onClick={exportCsvTable}>
                  <Download className="h-3.5 w-3.5" />
                  جدول الخيوط CSV
                </Button>
              </div>

              {!confirmReset ? (
                <Button type="button" size="sm" variant="outline" className="gap-1.5" onClick={() => setConfirmReset(true)}>
                  <RotateCcw className="h-3.5 w-3.5" />
                  ابدأ من جديد
                </Button>
              ) : (
                <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-destructive/40 bg-destructive/10 px-2 py-1 text-xs">
                  <span className="font-bold">مسح اللوحة؟</span>
                  <Button
                    type="button"
                    size="sm"
                    variant="destructive"
                    className="h-7 px-2 text-xs"
                    onClick={() => {
                      setHistory([]);
                      setFuture([]);
                      setStored({ ...DEFAULT_STORED, encoded: encode(createGrid(30, 30, null)) });
                      setConfirmReset(false);
                      setStatusMsg('تم تفريغ لوحة التطريز.');
                    }}
                  >
                    نعم
                  </Button>
                  <Button type="button" size="sm" variant="outline" className="h-7 px-2 text-xs" onClick={() => setConfirmReset(false)}>
                    إلغاء
                  </Button>
                </div>
              )}
            </div>

            <CrossStitchCanvas
              grid={grid}
              tool={tool}
              activeColor={activeColor}
              viewMode={viewMode}
              clothId={stored.clothId}
              cellSize={cellSize}
              doneRows={stored.doneRows}
              onPointAction={handlePointAction}
              onCommitLine={handleCommitLine}
              onCommitRect={handleCommitRect}
              onShift={(dx, dy) => commitGrid(shiftGrid(grid, dx, dy))}
              canvasRef={canvasRef}
            />

            {/* Row progress tracker */}
            <div className="border-t border-border bg-card px-4 py-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-bold text-foreground">
                  متابعة التطريز (الصفوف المنجزة): {stored.doneRows} من {grid.rows} ({stats.progressPct}%)
                </div>
                <div className="flex items-center gap-1.5">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={stored.doneRows <= 0}
                    onClick={() => setStored((s) => ({ ...s, doneRows: Math.max(0, s.doneRows - 1) }))}
                  >
                    صف سابق
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    disabled={stored.doneRows >= grid.rows}
                    onClick={() => setStored((s) => ({ ...s, doneRows: Math.min(grid.rows, s.doneRows + 1) }))}
                  >
                    أنجزت صفا
                  </Button>
                </div>
              </div>
              {statusMsg && (
                <p className="mt-2 text-xs font-bold text-success" aria-live="polite">
                  {statusMsg}
                </p>
              )}
            </div>
          </div>
        }
        footer={
          <CrossStitchMaterials
            rows={stats.rows}
            totalStitches={stats.totalStitches}
            totalMeters={stats.totalMeters}
            size={stats.size}
            clothCount={stored.clothCount}
            strands={stored.strands}
            onLoadStarter={loadStarter}
          />
        }
      />

      <CrossStitchMockups
        grid={grid}
        clothId={stored.clothId}
        clothCount={stored.clothCount}
        strands={stored.strands}
      />
    </div>
  );
};

export default CrossStitchLab;
