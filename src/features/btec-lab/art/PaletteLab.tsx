import React, { useMemo, useRef, useState } from 'react';
import { BookmarkPlus, Download, RotateCcw, ShieldCheck, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  LabChoice,
  LabLayout,
  LabPanel,
  LabReadouts,
  LabSlider,
} from '@/features/science-lab/LabKit';
import { canvasToPng } from '../shared/download';
import { readImage } from '../shared/imageFile';
import { useStored } from '../shared/useStored';
import { colorName, hexToRgb, readableOn } from './color';
import {
  MAX_SAVED_PALETTES,
  SHARED_PALETTES_KEY,
  parseSavedPalettes,
  type SavedPalette,
} from './color-wheel';
import {
  SAMPLE_SCENES,
  describeTemperature,
  extractPalette,
  temperature,
  valueHistogram,
  type PaletteEntry,
  type SampleSceneId,
} from './palette-extract';
import { renderSampleSceneCanvas } from './PaletteScenes';
import { PaletteStage, type PaletteViewMode } from './PaletteStage';
import { PaletteAnalysis } from './PaletteAnalysis';

interface PaletteToolState {
  scene: SampleSceneId;
  count: number;
  valueLevels: number;
  compareScene: SampleSceneId;
  notes: Record<string, string>;
}

const DEFAULT_STATE: PaletteToolState = {
  scene: 'sunset',
  count: 6,
  valueLevels: 4,
  compareScene: 'sea',
  notes: {},
};

const VALID_SCENES: SampleSceneId[] = ['sunset', 'souq', 'desert', 'sea'];

function parsePaletteState(raw: unknown): PaletteToolState | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const scene =
    typeof r.scene === 'string' && VALID_SCENES.includes(r.scene as SampleSceneId)
      ? (r.scene as SampleSceneId)
      : 'sunset';
  const compareScene =
    typeof r.compareScene === 'string' && VALID_SCENES.includes(r.compareScene as SampleSceneId)
      ? (r.compareScene as SampleSceneId)
      : 'sea';
  const count = typeof r.count === 'number' ? Math.min(10, Math.max(3, Math.round(r.count))) : 6;
  const valueLevels =
    typeof r.valueLevels === 'number' ? Math.min(7, Math.max(2, Math.round(r.valueLevels))) : 4;
  const notes: Record<string, string> = {};
  if (r.notes && typeof r.notes === 'object') {
    for (const [k, v] of Object.entries(r.notes as Record<string, unknown>)) {
      if (typeof v === 'string') notes[k] = v.slice(0, 1200);
    }
  }
  return { scene, count, valueLevels, compareScene, notes };
}

interface LoadedImage {
  w: number;
  h: number;
  data: Uint8ClampedArray;
  label: string;
}

const VIEW_OPTIONS = [
  { id: 'eyedropper', label: 'الصورة والقطّارة' },
  { id: 'value', label: 'دراسة القيم' },
  { id: 'temperature', label: 'خريطة الحرارة' },
  { id: 'recolor', label: 'إعادة التلوين' },
  { id: 'compare', label: 'مقارنة صورتين' },
] as const;

function sampleSceneData(scene: SampleSceneId): LoadedImage {
  const canvas = renderSampleSceneCanvas(scene, 600, 390);
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const img = ctx ? ctx.getImageData(0, 0, canvas.width, canvas.height) : new ImageData(600, 390);
  const meta = SAMPLE_SCENES.find((s) => s.id === scene);
  return { w: img.width, h: img.height, data: img.data, label: meta?.label ?? scene };
}

async function exportExtractedPalettePng(title: string, palette: PaletteEntry[], temp: number) {
  const width = 1280;
  const height = 640;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.fillStyle = '#f8f7f3';
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = '#18181b';
  ctx.font = 'bold 28px Cairo, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`لوحة ألوان: ${title}`, width - 48, 56);

  ctx.fillStyle = '#52525b';
  ctx.font = '600 16px Cairo, sans-serif';
  ctx.fillText(`الحرارة اللونية: ${describeTemperature(temp)} (${temp.toFixed(2)})`, width - 48, 86);

  // Proportions bar
  const pad = 48;
  const barW = width - pad * 2;
  let cursorX = pad;
  palette.forEach((entry) => {
    const segW = entry.share * barW;
    ctx.fillStyle = entry.hex;
    ctx.fillRect(cursorX, 110, segW, 34);
    cursorX += segW;
  });
  ctx.strokeStyle = 'rgba(0,0,0,0.12)';
  ctx.lineWidth = 2;
  ctx.strokeRect(pad, 110, barW, 34);

  // Swatch cards
  const gap = 12;
  const count = Math.max(1, palette.length);
  const swW = (barW - gap * (count - 1)) / count;
  const swY = 168;
  const swH = 380;

  palette.forEach((entry, idx) => {
    const x = pad + idx * (swW + gap);
    const rgb = hexToRgb(entry.hex) ?? [128, 128, 128];
    ctx.fillStyle = entry.hex;
    ctx.fillRect(x, swY, swW, swH);
    ctx.strokeStyle = 'rgba(0,0,0,0.12)';
    ctx.strokeRect(x, swY, swW, swH);

    ctx.fillStyle = readableOn(rgb);
    ctx.textAlign = 'center';
    ctx.font = 'bold 18px monospace';
    ctx.fillText(entry.hex.toUpperCase(), x + swW / 2, swY + swH - 64);

    ctx.font = 'bold 16px monospace';
    ctx.fillText(`${Math.round(entry.share * 100)}%`, x + swW / 2, swY + swH - 38);

    ctx.font = 'bold 14px Cairo, sans-serif';
    ctx.fillText(colorName(rgb), x + swW / 2, swY + swH - 14);
  });

  ctx.fillStyle = '#71717a';
  ctx.font = '600 14px monospace';
  ctx.textAlign = 'left';
  ctx.fillText(palette.map((e) => e.hex.toUpperCase()).join('  ·  '), pad, height - 30);

  await canvasToPng(canvas, 'extracted-palette.png');
}

const PaletteLab: React.FC = () => {
  const [state, setState] = useStored<PaletteToolState>('palette', DEFAULT_STATE, parsePaletteState);
  const [savedPalettes, setSavedPalettes] = useStored<SavedPalette[]>(
    SHARED_PALETTES_KEY,
    [],
    parseSavedPalettes,
  );

  const [view, setView] = useState<PaletteViewMode>('eyedropper');
  const [uploadedPrimary, setUploadedPrimary] = useState<LoadedImage | null>(null);
  const [uploadedCompare, setUploadedCompare] = useState<LoadedImage | null>(null);
  const [uploadError, setUploadError] = useState('');
  const [compareError, setCompareError] = useState('');
  const [paletteTitle, setPaletteTitle] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const primarySource = useMemo<LoadedImage>(
    () => uploadedPrimary ?? sampleSceneData(state.scene),
    [uploadedPrimary, state.scene],
  );

  const compareSource = useMemo<LoadedImage>(
    () => uploadedCompare ?? sampleSceneData(state.compareScene),
    [uploadedCompare, state.compareScene],
  );

  const primaryPalette = useMemo(
    () => extractPalette(primarySource.data, state.count),
    [primarySource.data, state.count],
  );
  const primaryHist = useMemo(() => valueHistogram(primarySource.data, 16), [primarySource.data]);
  const primaryTemp = useMemo(() => temperature(primarySource.data), [primarySource.data]);

  const comparePalette = useMemo(
    () => extractPalette(compareSource.data, state.count),
    [compareSource.data, state.count],
  );
  const compareHist = useMemo(() => valueHistogram(compareSource.data, 16), [compareSource.data]);
  const compareTemp = useMemo(() => temperature(compareSource.data), [compareSource.data]);

  const handlePrimaryFile = async (file: File) => {
    setUploadError('');
    try {
      const canvas = await readImage(file, 720);
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) throw new Error('تعذّر قراءة الصورة.');
      const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const baseName = file.name.replace(/\.[^.]+$/, '').slice(0, 32) || 'صورتك';
      setUploadedPrimary({ w: img.width, h: img.height, data: img.data, label: baseName });
      setStatusMsg(`تم فتح الصورة «${baseName}» محليا على جهازك.`);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'تعذّر فتح الصورة.');
    }
  };

  const handleCompareFile = async (file: File) => {
    setCompareError('');
    try {
      const canvas = await readImage(file, 720);
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) throw new Error('تعذّر قراءة الصورة.');
      const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const baseName = file.name.replace(/\.[^.]+$/, '').slice(0, 32) || 'الصورة الثانية';
      setUploadedCompare({ w: img.width, h: img.height, data: img.data, label: baseName });
    } catch (err) {
      setCompareError(err instanceof Error ? err.message : 'تعذّر فتح الصورة الثانية.');
    }
  };

  const handleSendToWheel = (e: React.FormEvent) => {
    e.preventDefault();
    if (primaryPalette.length === 0) return;
    const name = paletteTitle.trim() || `من صورة: ${primarySource.label}`;
    const colors = primaryPalette.map((p) => p.hex);
    setSavedPalettes((prev) => [{ name, colors }, ...prev].slice(0, MAX_SAVED_PALETTES));
    setPaletteTitle('');
    setStatusMsg(`أُرسلت اللوحة «${name}» إلى قائمة لوحات عجلة الألوان (${Math.min(MAX_SAVED_PALETTES, savedPalettes.length + 1)} / 24).`);
  };

  const handleReset = () => {
    setState(DEFAULT_STATE);
    setUploadedPrimary(null);
    setUploadedCompare(null);
    setUploadError('');
    setCompareError('');
    setView('eyedropper');
    setConfirmReset(false);
    setStatusMsg('أعيدت الأداة إلى الوضع الافتراضي ومسحت الملاحظات.');
  };

  const dominantEntry = primaryPalette[0];
  const dominantName = dominantEntry ? colorName(hexToRgb(dominantEntry.hex) ?? [128, 128, 128]) : '—';

  return (
    <div className="space-y-4">
      {/* Top view switcher + Reset */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-border bg-card p-3 sm:px-4">
        <LabChoice
          label="وضع معاينة الصورة"
          value={view}
          onChange={(v) => setView(v as PaletteViewMode)}
          options={VIEW_OPTIONS}
        />

        {!confirmReset ? (
          <Button type="button" size="sm" variant="outline" onClick={() => setConfirmReset(true)} className="gap-1.5">
            <RotateCcw className="h-3.5 w-3.5" />
            ابدأ من جديد
          </Button>
        ) : (
          <div className="flex items-center gap-1.5 rounded-xl border border-destructive/40 bg-destructive/10 px-2.5 py-1 text-xs">
            <span className="font-bold text-destructive">مسح الصورة والملاحظات؟</span>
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
            <LabPanel title="مصدر الصورة">
              <div className="space-y-3">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif,image/bmp"
                  className="sr-only"
                  aria-label="افتح صورة من جهازك"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void handlePrimaryFile(f);
                    e.target.value = '';
                  }}
                />
                <Button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full gap-2"
                >
                  <Upload className="h-4 w-4" />
                  افتح صورة من جهازك
                </Button>
                <p className="flex items-start gap-1.5 text-[11px] leading-relaxed text-muted-foreground">
                  <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-success" />
                  تُعالج الصورة على جهازك فقط ولا تُرفع إلى أي خادم.
                </p>

                {uploadError && (
                  <div className="rounded-xl border border-destructive/40 bg-destructive/10 p-2 text-xs font-bold text-destructive">
                    {uploadError}
                  </div>
                )}

                <div className="space-y-1.5 pt-1">
                  <div className="text-xs font-bold text-foreground">أو جرّب مشهدا جاهزا:</div>
                  <LabChoice
                    label="مشاهد جاهزة للتجربة"
                    value={uploadedPrimary ? '' : state.scene}
                    onChange={(v) => {
                      setUploadedPrimary(null);
                      setState((prev) => ({ ...prev, scene: v as SampleSceneId }));
                    }}
                    options={SAMPLE_SCENES.map((s) => ({ id: s.id, label: s.label }))}
                  />
                </div>
              </div>
            </LabPanel>

            <LabPanel title="استخراج اللوحة (Palette Extraction)">
              <div className="space-y-3">
                <LabSlider
                  label="عدد الألوان المستخرجة"
                  value={state.count}
                  min={3}
                  max={10}
                  onChange={(v) => setState((prev) => ({ ...prev, count: Math.round(v) }))}
                />
                <p className="text-xs leading-relaxed text-muted-foreground">
                  تستخرج الخوارزمية الألوان الرئيسة في فضاء <span dir="ltr">OKLab</span> الإدراكي بحيث تتوزع الدرجات كما تراها العين.
                </p>
              </div>
            </LabPanel>

            <LabPanel title="تصدير وإرسال إلى عجلة الألوان">
              <form onSubmit={handleSendToWheel} className="space-y-3">
                <div className="space-y-1.5">
                  <label htmlFor="pal-save-name" className="text-xs font-bold text-foreground">
                    اسم اللوحة عند الحفظ
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="pal-save-name"
                      type="text"
                      value={paletteTitle}
                      onChange={(e) => setPaletteTitle(e.target.value)}
                      placeholder={`من صورة: ${primarySource.label}`}
                      maxLength={60}
                      className="min-w-0 flex-1 rounded-xl border border-border bg-background px-3 py-1.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                    />
                    <Button type="submit" size="sm" className="shrink-0 gap-1.5">
                      <BookmarkPlus className="h-4 w-4" />
                      أرسل
                    </Button>
                  </div>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  className="w-full gap-2"
                  disabled={primaryPalette.length === 0}
                  onClick={() =>
                    void exportExtractedPalettePng(
                      paletteTitle.trim() || primarySource.label,
                      primaryPalette,
                      primaryTemp,
                    )
                  }
                >
                  <Download className="h-4 w-4" />
                  تنزيل ورقة اللوحة (PNG مع الرموز)
                </Button>
              </form>
            </LabPanel>
          </>
        }
        stage={
          <PaletteStage
            source={primarySource}
            view={view}
            valueLevels={state.valueLevels}
            onValueLevelsChange={(valueLevels) => setState((prev) => ({ ...prev, valueLevels }))}
            savedPalettes={savedPalettes}
            compareSource={compareSource}
            compareScene={uploadedCompare ? 'upload' : state.compareScene}
            comparePalette={comparePalette}
            compareTemp={compareTemp}
            compareHist={compareHist}
            primaryPalette={primaryPalette}
            primaryTemp={primaryTemp}
            primaryHist={primaryHist}
            onCompareSceneSelect={(scene) => {
              setUploadedCompare(null);
              setState((prev) => ({ ...prev, compareScene: scene }));
            }}
            onCompareFilePick={(f) => void handleCompareFile(f)}
            compareError={compareError}
          />
        }
        footer={
          <>
            <LabReadouts
              items={[
                { label: 'اللون السائد', value: dominantEntry?.hex.toUpperCase() ?? '—' },
                {
                  label: 'نسبة السائد',
                  value: dominantEntry ? `${Math.round(dominantEntry.share * 100)}%` : '—',
                  tone: 'gold',
                },
                {
                  label: 'الحرارة اللونية',
                  value: primaryTemp >= 0 ? `+${primaryTemp.toFixed(2)}` : primaryTemp.toFixed(2),
                  tone: primaryTemp >= 0 ? 'warning' : 'primary',
                },
                {
                  label: 'عدد الألوان',
                  value: String(primaryPalette.length),
                  tone: 'success',
                },
              ]}
            />
            <div className="text-xs text-muted-foreground">
              أقرب وصف للون السائد: <strong className="text-foreground">{dominantName}</strong> · المزاج الحراري:{' '}
              <strong className="text-foreground">{describeTemperature(primaryTemp)}</strong>
            </div>
            <PaletteAnalysis
              palette={primaryPalette}
              histogram={primaryHist}
              temp={primaryTemp}
              sourceLabel={primarySource.label}
              notes={state.notes}
              onNoteChange={(id, val) =>
                setState((prev) => ({ ...prev, notes: { ...prev.notes, [id]: val } }))
              }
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

export default PaletteLab;
