import React, { useEffect, useMemo, useRef, useState } from 'react';
import { RotateCcw, ShieldCheck, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  LabChoice,
  LabLaw,
  LabLayout,
  LabPanel,
  LabReadouts,
} from '@/features/science-lab/LabKit';
import { readImage } from '../shared/imageFile';
import { useStored } from '../shared/useStored';
import {
  SAMPLE_SCENES,
  extractPalette,
  type SampleSceneId,
} from './palette-extract';
import { renderSampleSceneCanvas } from './PaletteScenes';
import {
  CMYK_PLATES,
  TECHNIQUE_GUIDES,
  type PrintMode,
} from './print-separate';
import {
  exportCanvasWithRegistrationMarks,
  renderDitherToCanvas,
  renderHalftoneToCanvas,
  renderLinocutToCanvas,
  renderScreenToCanvas,
  type DitherRenderOpts,
  type HalftoneRenderOpts,
  type LinocutRenderOpts,
  type ScreenInkLayer,
  type ScreenRenderOpts,
} from './PrintExport';
import { PrintModesPanel } from './PrintModesPanel';
import { PrintStudioGuide } from './PrintStudioGuide';

interface ImageBuffers {
  previewW: number;
  previewH: number;
  previewData: Uint8ClampedArray;
  fullW: number;
  fullH: number;
  fullData: Uint8ClampedArray;
  label: string;
}

interface StoredPrintState {
  mode: PrintMode;
  scene: SampleSceneId;
  checked: Record<string, boolean>;
}

const DEFAULT_STORED: StoredPrintState = {
  mode: 'screen',
  scene: 'souq',
  checked: {},
};

const VALID_MODES: PrintMode[] = ['screen', 'halftone', 'linocut', 'dither'];
const VALID_SCENES: SampleSceneId[] = ['sunset', 'souq', 'desert', 'sea'];

function parseStoredPrint(raw: unknown): StoredPrintState | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const mode =
    typeof r.mode === 'string' && VALID_MODES.includes(r.mode as PrintMode)
      ? (r.mode as PrintMode)
      : 'screen';
  const scene =
    typeof r.scene === 'string' && VALID_SCENES.includes(r.scene as SampleSceneId)
      ? (r.scene as SampleSceneId)
      : 'souq';
  const checked: Record<string, boolean> = {};
  if (r.checked && typeof r.checked === 'object') {
    for (const [k, v] of Object.entries(r.checked as Record<string, unknown>)) {
      if (typeof v === 'boolean') checked[k] = v;
    }
  }
  return { mode, scene, checked };
}

function makeBuffersFromCanvas(fullCanvas: HTMLCanvasElement, label: string): ImageBuffers {
  const fullCtx = fullCanvas.getContext('2d', { willReadFrequently: true });
  const fullImg = fullCtx
    ? fullCtx.getImageData(0, 0, fullCanvas.width, fullCanvas.height)
    : new ImageData(fullCanvas.width, fullCanvas.height);

  // Reduced working preview (~380px max side) keeps interactive sliders responsive on phones
  const scale = Math.min(1, 380 / Math.max(fullCanvas.width, fullCanvas.height));
  const pw = Math.max(1, Math.round(fullCanvas.width * scale));
  const ph = Math.max(1, Math.round(fullCanvas.height * scale));
  const pCanvas = document.createElement('canvas');
  pCanvas.width = pw;
  pCanvas.height = ph;
  const pCtx = pCanvas.getContext('2d', { willReadFrequently: true });
  if (pCtx) pCtx.drawImage(fullCanvas, 0, 0, pw, ph);
  const pImg = pCtx ? pCtx.getImageData(0, 0, pw, ph) : new ImageData(pw, ph);

  return {
    previewW: pw,
    previewH: ph,
    previewData: pImg.data,
    fullW: fullImg.width,
    fullH: fullImg.height,
    fullData: fullImg.data,
    label,
  };
}

function buildSampleBuffers(scene: SampleSceneId): ImageBuffers {
  const full = renderSampleSceneCanvas(scene, 960, 624);
  const meta = SAMPLE_SCENES.find((s) => s.id === scene);
  return makeBuffersFromCanvas(full, meta?.label ?? scene);
}

function makeInksFromPixels(data: Uint8ClampedArray, count: number): ScreenInkLayer[] {
  const extracted = extractPalette(data, count);
  const fallback = ['#18181b', '#c1121f', '#e9c46a', '#1d5c63', '#e76f51', '#f4f1de'];
  const list = extracted.length > 0 ? extracted.map((e) => e.hex) : fallback.slice(0, count);
  while (list.length < count) {
    list.push(fallback[list.length % fallback.length]);
  }
  return list.slice(0, count).map((hex, i) => ({
    id: `ink-${i + 1}`,
    hex,
    visible: true,
  }));
}

const MODE_OPTIONS = [
  { id: 'screen', label: 'شاشة حريرية' },
  { id: 'halftone', label: 'نقاط نصفية' },
  { id: 'linocut', label: 'لينوكت' },
  { id: 'dither', label: 'تنقيط' },
] as const;

const DEFAULT_HALFTONE: HalftoneRenderOpts = {
  cmykMode: false,
  cell: 8,
  angle: 45,
  shape: 'dot',
  singleInkHex: '#18181b',
  cmykVisible: { c: true, m: true, y: true, k: true },
};

const DEFAULT_LINOCUT: LinocutRenderOpts = {
  threshold: 48,
  invert: false,
  mirror: false,
  inkHex: '#18181b',
  paperHex: '#f8f6f0',
};

const DEFAULT_DITHER: DitherRenderOpts = {
  contrast: 110,
  brightness: 0,
  inkHex: '#18181b',
  paperHex: '#f8f6f0',
};

const PrintLab: React.FC = () => {
  const [stored, setStored] = useStored<StoredPrintState>('print', DEFAULT_STORED, parseStoredPrint);
  const [uploadedBuffers, setUploadedBuffers] = useState<ImageBuffers | null>(null);
  const [uploadError, setUploadError] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [showOriginal, setShowOriginal] = useState(false);

  const buffers = useMemo<ImageBuffers>(
    () => uploadedBuffers ?? buildSampleBuffers(stored.scene),
    [uploadedBuffers, stored.scene],
  );

  const [screenOpts, setScreenOpts] = useState<ScreenRenderOpts>(() => ({
    inks: makeInksFromPixels(buffers.previewData, 4),
    soloId: null,
    misregistration: 0,
    overprint: false,
    paperHex: '#f8f6f0',
  }));
  const [halftoneOpts, setHalftoneOpts] = useState<HalftoneRenderOpts>(DEFAULT_HALFTONE);
  const [linocutOpts, setLinocutOpts] = useState<LinocutRenderOpts>(DEFAULT_LINOCUT);
  const [ditherOpts, setDitherOpts] = useState<DitherRenderOpts>(DEFAULT_DITHER);
  const [linoStats, setLinoStats] = useState({ coverage: 0, thinPct: 0, warning: false });

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Schedule preview rendering asynchronously so rapid slider drags never lock the UI
  useEffect(() => {
    setProcessing(true);
    const timer = window.setTimeout(() => {
      const canvas = previewCanvasRef.current;
      if (!canvas) {
        setProcessing(false);
        return;
      }

      if (showOriginal) {
        canvas.width = buffers.previewW;
        canvas.height = buffers.previewH;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.putImageData(
            new ImageData(new Uint8ClampedArray(buffers.previewData), buffers.previewW, buffers.previewH),
            0,
            0,
          );
        }
        setProcessing(false);
        return;
      }

      if (stored.mode === 'screen') {
        renderScreenToCanvas(canvas, buffers.previewData, buffers.previewW, buffers.previewH, screenOpts);
      } else if (stored.mode === 'halftone') {
        renderHalftoneToCanvas(canvas, buffers.previewData, buffers.previewW, buffers.previewH, halftoneOpts);
      } else if (stored.mode === 'linocut') {
        const res = renderLinocutToCanvas(
          canvas,
          buffers.previewData,
          buffers.previewW,
          buffers.previewH,
          linocutOpts,
        );
        setLinoStats({
          coverage: Math.round(res.inkCoverage * 100),
          thinPct: Math.round(res.thinDetailRatio * 1000) / 10,
          warning: res.warning,
        });
      } else {
        renderDitherToCanvas(canvas, buffers.previewData, buffers.previewW, buffers.previewH, ditherOpts);
      }
      setProcessing(false);
    }, 16);

    return () => window.clearTimeout(timer);
  }, [buffers, stored.mode, screenOpts, halftoneOpts, linocutOpts, ditherOpts, showOriginal]);

  const handleFilePick = async (file: File) => {
    setUploadError('');
    try {
      const fullCanvas = await readImage(file, 1200);
      const label = file.name.replace(/\.[^.]+$/, '').slice(0, 32) || 'صورتك';
      const nextBuffers = makeBuffersFromCanvas(fullCanvas, label);
      setUploadedBuffers(nextBuffers);
      setScreenOpts((prev) => ({
        ...prev,
        soloId: null,
        inks: makeInksFromPixels(nextBuffers.previewData, prev.inks.length),
      }));
      setStatusMsg(`فتحت الصورة «${label}» محليا (${nextBuffers.fullW}×${nextBuffers.fullH}).`);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'تعذّر فتح الصورة.');
    }
  };

  const handleSceneChange = (scene: SampleSceneId) => {
    const nextBuffers = buildSampleBuffers(scene);
    setUploadedBuffers(null);
    setStored((prev) => ({ ...prev, scene }));
    setScreenOpts((prev) => ({
      ...prev,
      soloId: null,
      inks: makeInksFromPixels(nextBuffers.previewData, prev.inks.length),
    }));
  };

  const handleAutoExtractInks = (count: number) => {
    setScreenOpts((prev) => ({
      ...prev,
      soloId: null,
      inks: makeInksFromPixels(buffers.previewData, count),
    }));
  };

  const runFullExport = async (
    task: (offscreen: HTMLCanvasElement) => Promise<void>,
    doneMsg: string,
  ) => {
    setExporting(true);
    setStatusMsg('يتم تجهيز الطبقة بالحجم الكامل مع علامات التطابق...');
    // Yield a tick so status updates before full-res rasterization
    await new Promise((r) => window.setTimeout(r, 20));
    try {
      const offscreen = document.createElement('canvas');
      await task(offscreen);
      setStatusMsg(doneMsg);
    } catch {
      setStatusMsg('تعذّر تصدير ملف PNG. جرّب مرة أخرى.');
    } finally {
      setExporting(false);
    }
  };

  const handleExportComposite = () =>
    void runFullExport(async (offscreen) => {
      const scaleRatio = buffers.fullW / Math.max(1, buffers.previewW);
      if (stored.mode === 'screen') {
        renderScreenToCanvas(offscreen, buffers.fullData, buffers.fullW, buffers.fullH, {
          ...screenOpts,
          misregistration: Math.round(screenOpts.misregistration * scaleRatio),
        });
        await exportCanvasWithRegistrationMarks(
          offscreen,
          'screenprint-composite.png',
          `شاشة حريرية — ${buffers.label}`,
          `${buffers.fullW}x${buffers.fullH}px · ${screenOpts.inks.length} inks`,
        );
      } else if (stored.mode === 'halftone') {
        renderHalftoneToCanvas(offscreen, buffers.fullData, buffers.fullW, buffers.fullH, {
          ...halftoneOpts,
          cell: Math.max(4, Math.round(halftoneOpts.cell * scaleRatio)),
        });
        await exportCanvasWithRegistrationMarks(
          offscreen,
          halftoneOpts.cmykMode ? 'halftone-cmyk.png' : 'halftone-mono.png',
          `نقاط نصفية — ${buffers.label}`,
          halftoneOpts.cmykMode
            ? `CMYK 15/75/0/45 deg · ${buffers.fullW}x${buffers.fullH}px`
            : `${halftoneOpts.angle} deg · ${halftoneOpts.shape} · ${buffers.fullW}x${buffers.fullH}px`,
        );
      } else if (stored.mode === 'linocut') {
        renderLinocutToCanvas(offscreen, buffers.fullData, buffers.fullW, buffers.fullH, linocutOpts);
        await exportCanvasWithRegistrationMarks(
          offscreen,
          linocutOpts.mirror ? 'linocut-block-mirrored.png' : 'linocut-print.png',
          `لينوكت (${linocutOpts.mirror ? 'لوح النحت معكوس' : 'الطبعة النهائية'}) — ${buffers.label}`,
          `Threshold ${linocutOpts.threshold}% · ${buffers.fullW}x${buffers.fullH}px`,
          linocutOpts.inkHex,
        );
      } else {
        renderDitherToCanvas(offscreen, buffers.fullData, buffers.fullW, buffers.fullH, ditherOpts);
        await exportCanvasWithRegistrationMarks(
          offscreen,
          'dither-floyd-steinberg.png',
          `تنقيط فلويد وستاينبرغ — ${buffers.label}`,
          `Contrast ${ditherOpts.contrast}% · ${buffers.fullW}x${buffers.fullH}px`,
          ditherOpts.inkHex,
        );
      }
    }, 'تم تنزيل الطبعة الكاملة مع علامات التطابق.');

  const handleExportScreenLayer = (idx: number, filmPositive: boolean) =>
    void runFullExport(async (offscreen) => {
      const ink = screenOpts.inks[idx];
      if (!ink) return;
      renderScreenToCanvas(offscreen, buffers.fullData, buffers.fullW, buffers.fullH, screenOpts, {
        onlyLayerIndex: idx,
        filmPositive,
      });
      await exportCanvasWithRegistrationMarks(
        offscreen,
        `screen-layer-${idx + 1}${filmPositive ? '-film' : ''}.png`,
        `شاشة حريرية · طبقة ${idx + 1} (${filmPositive ? 'فيلم أسود للتعريض' : ink.hex.toUpperCase()})`,
        `Layer ${idx + 1}/${screenOpts.inks.length} · ${ink.hex.toUpperCase()} · ${buffers.fullW}x${buffers.fullH}px`,
        ink.hex,
      );
    }, `تم تنزيل الطبقة ${idx + 1} مع علامات التطابق.`);

  const handleExportCmykPlate = (plateId: 'c' | 'm' | 'y' | 'k', filmPositive: boolean) =>
    void runFullExport(async (offscreen) => {
      const plate = CMYK_PLATES.find((p) => p.id === plateId);
      if (!plate) return;
      const scaleRatio = buffers.fullW / Math.max(1, buffers.previewW);
      renderHalftoneToCanvas(
        offscreen,
        buffers.fullData,
        buffers.fullW,
        buffers.fullH,
        { ...halftoneOpts, cell: Math.max(4, Math.round(halftoneOpts.cell * scaleRatio)) },
        plateId,
        filmPositive,
      );
      await exportCanvasWithRegistrationMarks(
        offscreen,
        `halftone-${plateId}${filmPositive ? '-film' : ''}.png`,
        `لوح ${plate.label} · زاوية ${plate.angle}°`,
        `CMYK ${plateId.toUpperCase()} · ${plate.angle} deg · ${buffers.fullW}x${buffers.fullH}px`,
        plate.hex,
      );
    }, `تم تنزيل لوح ${plateId.toUpperCase()} مع علامات التطابق.`);

  const handleExportLinocutBlock = () =>
    void runFullExport(async (offscreen) => {
      renderLinocutToCanvas(offscreen, buffers.fullData, buffers.fullW, buffers.fullH, {
        ...linocutOpts,
        mirror: true,
      });
      await exportCanvasWithRegistrationMarks(
        offscreen,
        'linocut-carving-block-mirrored.png',
        `مخطط لوح النحت المعكوس — ${buffers.label}`,
        `Mirrored for carving · Threshold ${linocutOpts.threshold}% · ${buffers.fullW}x${buffers.fullH}px`,
        linocutOpts.inkHex,
      );
    }, 'تم تنزيل مخطط لوح النحت المعكوس.');

  const handleReset = () => {
    const fresh = buildSampleBuffers(DEFAULT_STORED.scene);
    setUploadedBuffers(null);
    setStored(DEFAULT_STORED);
    setScreenOpts({
      inks: makeInksFromPixels(fresh.previewData, 4),
      soloId: null,
      misregistration: 0,
      overprint: false,
      paperHex: '#f8f6f0',
    });
    setHalftoneOpts(DEFAULT_HALFTONE);
    setLinocutOpts(DEFAULT_LINOCUT);
    setDitherOpts(DEFAULT_DITHER);
    setShowOriginal(false);
    setConfirmReset(false);
    setStatusMsg('أعيد مختبر الطباعة إلى الوضع الافتراضي.');
  };

  const guide = TECHNIQUE_GUIDES[stored.mode];

  return (
    <div className="space-y-4">
      {/* Mode switcher + Reset */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-border bg-card p-3 sm:px-4">
        <LabChoice
          label="اختر تقنية الطباعة الفنية"
          value={stored.mode}
          onChange={(v) => setStored((prev) => ({ ...prev, mode: v as PrintMode }))}
          options={MODE_OPTIONS}
        />

        {!confirmReset ? (
          <Button type="button" size="sm" variant="outline" onClick={() => setConfirmReset(true)} className="gap-1.5">
            <RotateCcw className="h-3.5 w-3.5" />
            ابدأ من جديد
          </Button>
        ) : (
          <div className="flex items-center gap-1.5 rounded-xl border border-destructive/40 bg-destructive/10 px-2.5 py-1 text-xs">
            <span className="font-bold text-destructive">إعادة ضبط الطباعة؟</span>
            <Button type="button" size="sm" variant="destructive" className="h-7 px-2 text-xs" onClick={handleReset}>
              نعم
            </Button>
            <Button type="button" size="sm" variant="outline" className="h-7 px-2 text-xs" onClick={() => setConfirmReset(false)}>
              إلغاء
            </Button>
          </div>
        )}
      </div>

      <LabLayout
        controls={
          <>
            <LabPanel title="مصدر التصميم">
              <div className="space-y-3">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif,image/bmp"
                  className="sr-only"
                  aria-label="افتح صورتك لفصل طبقات الطباعة"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void handleFilePick(f);
                    e.target.value = '';
                  }}
                />
                <Button type="button" onClick={() => fileInputRef.current?.click()} className="w-full gap-2">
                  <Upload className="h-4 w-4" />
                  افتح صورة من جهازك
                </Button>
                <p className="flex items-start gap-1.5 text-[11px] leading-relaxed text-muted-foreground">
                  <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-success" />
                  تتم المعالجة وفصل الطبقات على جهازك فقط.
                </p>
                {uploadError && (
                  <div className="rounded-xl border border-destructive/40 bg-destructive/10 p-2 text-xs font-bold text-destructive">
                    {uploadError}
                  </div>
                )}
                <div className="space-y-1.5">
                  <div className="text-xs font-bold text-foreground">أو اختر مشهدا جاهزا:</div>
                  <LabChoice
                    label="مشاهد جاهزة للطباعة"
                    value={uploadedBuffers ? '' : stored.scene}
                    onChange={(v) => handleSceneChange(v as SampleSceneId)}
                    options={SAMPLE_SCENES.map((s) => ({ id: s.id, label: s.label }))}
                  />
                </div>
              </div>
            </LabPanel>

            <PrintModesPanel
              mode={stored.mode}
              screenOpts={screenOpts}
              onScreenChange={setScreenOpts}
              onAutoExtractInks={handleAutoExtractInks}
              halftoneOpts={halftoneOpts}
              onHalftoneChange={setHalftoneOpts}
              linocutOpts={linocutOpts}
              onLinocutChange={setLinocutOpts}
              linocutWarning={linoStats.warning}
              linocutThinPct={linoStats.thinPct}
              ditherOpts={ditherOpts}
              onDitherChange={setDitherOpts}
            />
          </>
        }
        stage={
          <div className="space-y-3 p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-black text-foreground">
                معاينة {guide.name} — {buffers.label}
                {stored.mode === 'linocut' && (
                  <span className="ms-2 rounded-full bg-accent px-2 py-0.5 text-[10px] font-bold text-accent-foreground">
                    {linocutOpts.mirror ? 'لوح النحت (معكوس)' : 'الطبعة النهائية'}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                {processing && <span className="text-[11px] font-bold text-muted-foreground">يتم التحديث...</span>}
                <Button
                  type="button"
                  size="sm"
                  variant={showOriginal ? 'default' : 'outline'}
                  onClick={() => setShowOriginal((v) => !v)}
                >
                  {showOriginal ? 'اعرض نتيجة الطباعة' : 'قارن بالأصل'}
                </Button>
              </div>
            </div>

            <div className="overflow-hidden rounded-2xl border border-border bg-card p-2">
              <canvas
                ref={previewCanvasRef}
                role="img"
                aria-label={`معاينة تقنية ${guide.name} لصورة ${buffers.label}`}
                className="mx-auto block h-auto w-full rounded-xl"
              />
            </div>

            <p className="text-[11px] text-muted-foreground">
              تُعرض المعاينة بدقة مخففة (<span dir="ltr">{buffers.previewW}×{buffers.previewH}</span>) لاستجابة فورية، بينما يتم التصدير بالدقة الكاملة (<span dir="ltr">{buffers.fullW}×{buffers.fullH}</span>) مع علامات التطابق.
            </p>
          </div>
        }
        footer={
          <>
            <LabReadouts
              items={[
                { label: 'التقنية', value: guide.name },
                { label: 'دقة التصدير', value: `${buffers.fullW}×${buffers.fullH}`, unit: 'px', tone: 'gold' },
                stored.mode === 'screen'
                  ? { label: 'عدد الطبقات', value: String(screenOpts.inks.length), tone: 'success' }
                  : stored.mode === 'halftone'
                    ? {
                        label: 'الزاوية / الشبكة',
                        value: halftoneOpts.cmykMode ? 'CMYK' : `${halftoneOpts.angle}°`,
                        tone: 'success',
                      }
                    : stored.mode === 'linocut'
                      ? { label: 'تغطية الحبر', value: `${linoStats.coverage}%`, tone: linoStats.warning ? 'warning' : 'success' }
                      : { label: 'التباين', value: `${ditherOpts.contrast}%`, tone: 'success' },
                {
                  label: 'الانزياح / العتبة',
                  value:
                    stored.mode === 'screen'
                      ? `${screenOpts.misregistration}px`
                      : stored.mode === 'halftone'
                        ? `${halftoneOpts.cell}px`
                        : stored.mode === 'linocut'
                          ? `${linocutOpts.threshold}%`
                          : `${ditherOpts.brightness >= 0 ? '+' : ''}${ditherOpts.brightness}%`,
                  tone: 'warning',
                },
              ]}
            />

            <PrintStudioGuide
              mode={stored.mode}
              screenInks={screenOpts.inks}
              halftoneOpts={halftoneOpts}
              checkedSteps={stored.checked}
              onToggleCheck={(key) =>
                setStored((prev) => ({
                  ...prev,
                  checked: { ...prev.checked, [key]: !prev.checked[key] },
                }))
              }
              exporting={exporting}
              onExportComposite={handleExportComposite}
              onExportScreenLayer={handleExportScreenLayer}
              onExportCmykPlate={handleExportCmykPlate}
              onExportLinocutBlock={handleExportLinocutBlock}
            />

            <LabLaw
              title="زوايا الطباعة رباعية الألوان ونموذج CMYK"
              formulas={[
                'C = 15° · M = 75° · Y = 0° · K = 45°',
                'K = 1 − max(R, G, B)',
                'Floyd–Steinberg: 7/16 · 3/16 · 5/16 · 1/16',
              ]}
              note="تستخدم زوايا مختلفة لألواح CMYK الأربعة لتتداخل النقاط في ورديات دقيقة بدلا من تكوين خطوط تموج مزعجة (Moiré)."
            />
          </>
        }
      />

      <div aria-live="polite" className="min-h-[1.25rem] text-xs font-bold text-primary">
        {statusMsg}
      </div>
    </div>
  );
};

export default PrintLab;
