import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Brush, Eraser, PenTool, Plus, RotateCcw, Trash2, Upload, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabPanel } from '@/features/science-lab/LabKit';
import { type BrushTool, type Stroke, drawStroke, simplify } from './brush';
import { colorName, hexToRgb, isHex } from './color';
import { importImageFile } from './sketchbook-db';
import {
  ENTRY_TYPES,
  STAGES,
  type SketchbookEntry,
  type SketchbookEntryType,
  type SketchbookStage,
  sentenceStats,
  todayIso,
} from './sketchbook-model';

interface SavedPalette {
  name: string;
  colors: string[];
}

const FALLBACK_PALETTES: SavedPalette[] = [
  { name: 'ترابي دافئ', colors: ['#2c1a1d', '#9a463d', '#c96f53', '#e4a672', '#f5d7b2'] },
  { name: 'ساحلي هادئ', colors: ['#1d3557', '#457b9d', '#a8dadc', '#f1faee', '#e63946'] },
  { name: 'غابة وذهب', colors: ['#1b4332', '#2d6a4f', '#52b788', '#d8f3dc', '#d4a373'] },
];

/** Reads saved palettes from `afaq-btec:art-palettes` (shared with ColorWheelLab & PaletteLab). */
function readSavedArtPalettes(): SavedPalette[] {
  try {
    const raw = localStorage.getItem('afaq-btec:art-palettes');
    if (!raw) return FALLBACK_PALETTES;
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return FALLBACK_PALETTES;
    const out: SavedPalette[] = [];
    for (let i = 0; i < parsed.length; i++) {
      const item = parsed[i];
      if (Array.isArray(item)) {
        const cols = item.filter(isHex);
        if (cols.length > 0) out.push({ name: `لوحة محفوظة ${i + 1}`, colors: cols.slice(0, 10) });
      } else if (item && typeof item === 'object') {
        const rec = item as Record<string, unknown>;
        const arr = Array.isArray(rec.colors) ? rec.colors : Array.isArray(rec.hexes) ? rec.hexes : [];
        const cols = arr
          .map((c) => (typeof c === 'string' ? c : c && typeof c === 'object' ? (c as { hex?: string }).hex : null))
          .filter(isHex);
        if (cols.length > 0) {
          out.push({
            name: typeof rec.name === 'string' && rec.name.trim() ? rec.name.trim() : `لوحة محفوظة ${i + 1}`,
            colors: cols.slice(0, 10),
          });
        }
      }
    }
    return out.length > 0 ? out : FALLBACK_PALETTES;
  } catch {
    return FALLBACK_PALETTES;
  }
}

interface Props {
  initialStage: SketchbookStage;
  editingEntry?: SketchbookEntry | null;
  existingImage?: string | null;
  onSave: (entry: SketchbookEntry, newImageDataUrl?: string) => void;
  onCancel: () => void;
}

export const SketchbookEntryForm: React.FC<Props> = ({
  initialStage,
  editingEntry,
  existingImage,
  onSave,
  onCancel,
}) => {
  const [stage, setStage] = useState<SketchbookStage>(editingEntry?.stage ?? initialStage);
  const [type, setType] = useState<SketchbookEntryType>(editingEntry?.type ?? 'note');
  const [title, setTitle] = useState(editingEntry?.title ?? '');
  const [body, setBody] = useState(editingEntry?.body ?? '');
  const [date, setDate] = useState(editingEntry?.date ?? todayIso());
  const [tags, setTags] = useState<string[]>(editingEntry?.tags ?? []);
  const [tagDraft, setTagDraft] = useState('');

  // Picture state
  const [imageId, setImageId] = useState(editingEntry?.imageId ?? '');
  const [imagePreview, setImagePreview] = useState(existingImage ?? '');
  const [isOwnWork, setIsOwnWork] = useState(editingEntry?.isOwnWork ?? false);
  const [source, setSource] = useState(editingEntry?.source ?? '');
  const [author, setAuthor] = useState(editingEntry?.author ?? '');
  const [uploadError, setUploadError] = useState('');

  // Sketch state
  const [strokes, setStrokes] = useState<Stroke[]>(editingEntry?.strokes ?? []);
  const [sketchTool, setSketchTool] = useState<BrushTool>('pen');
  const [sketchColor, setSketchColor] = useState('#1e293b');
  const sketchCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const livePtsRef = useRef<[number, number, number][] | null>(null);

  // Palette state
  const savedPalettes = useMemo(() => readSavedArtPalettes(), []);
  const [paletteName, setPaletteName] = useState(editingEntry?.paletteName ?? savedPalettes[0].name);
  const [colors, setColors] = useState<string[]>(editingEntry?.colors ?? savedPalettes[0].colors);
  const [newSwatch, setNewSwatch] = useState('#3b5dc9');

  // Material experiment state
  const [material, setMaterial] = useState(editingEntry?.material ?? '');
  const [method, setMethod] = useState(editingEntry?.method ?? '');
  const [result, setResult] = useState(editingEntry?.result ?? '');
  const [nextStep, setNextStep] = useState(editingEntry?.nextStep ?? '');

  // Artist study state
  const [artistName, setArtistName] = useState(editingEntry?.artistName ?? '');
  const [artworkTitle, setArtworkTitle] = useState(editingEntry?.artworkTitle ?? '');
  const [year, setYear] = useState(editingEntry?.year ?? '');
  const [analysis, setAnalysis] = useState(editingEntry?.analysis ?? '');
  const [influence, setInfluence] = useState(editingEntry?.influence ?? '');

  // Feedback & Reflection state
  const [reviewer, setReviewer] = useState(editingEntry?.reviewer ?? '');
  const [strengths, setStrengths] = useState(editingEntry?.strengths ?? '');
  const [weaknesses, setWeaknesses] = useState(editingEntry?.weaknesses ?? '');
  const [improvements, setImprovements] = useState(editingEntry?.improvements ?? '');
  const [actionTaken, setActionTaken] = useState(editingEntry?.actionTaken ?? '');

  const stageMeta = STAGES.find((s) => s.id === stage) ?? STAGES[0];
  const combinedText = [body, analysis, result, strengths, weaknesses, improvements].filter(Boolean).join(' ');
  const stats = useMemo(() => sentenceStats(combinedText), [combinedText]);

  // Draw sketch canvas
  const renderSketch = useCallback((live?: Stroke | null) => {
    const canvas = sketchCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, 420, 250);
    ctx.fillStyle = '#fcfbf7';
    ctx.fillRect(0, 0, 420, 250);
    const layer = document.createElement('canvas');
    layer.width = 420;
    layer.height = 250;
    const lctx = layer.getContext('2d');
    if (lctx) {
      for (const s of strokes) drawStroke(lctx, s);
      if (live) drawStroke(lctx, live);
      ctx.drawImage(layer, 0, 0);
    }
  }, [strokes]);

  useEffect(() => {
    if (type === 'sketch') renderSketch(null);
  }, [type, renderSketch]);

  const toSketchPt = (e: React.PointerEvent<HTMLCanvasElement>): [number, number, number] => {
    const box = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - box.left) / box.width) * 420;
    const y = ((e.clientY - box.top) / box.height) * 250;
    const p = e.pressure && e.pressure > 0 ? e.pressure : 0.5;
    return [Number(x.toFixed(1)), Number(y.toFixed(1)), Number(p.toFixed(2))];
  };

  const addTag = () => {
    const clean = tagDraft.trim().slice(0, 24);
    if (!clean || tags.includes(clean) || tags.length >= 10) return;
    setTags([...tags, clean]);
    setTagDraft('');
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError('');
    try {
      const saved = await importImageFile(file);
      setImageId(saved.id);
      setImagePreview(saved.dataUrl);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'تعذّر فتح الصورة.');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const finalTags = tagDraft.trim() && !tags.includes(tagDraft.trim()) ? [...tags, tagDraft.trim().slice(0, 24)] : tags;
    const entry: SketchbookEntry = {
      id: editingEntry?.id ?? `e-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      stage,
      type,
      title: title.trim() || ENTRY_TYPES.find((t) => t.id === type)?.name || 'إدخال جديد',
      body: body.trim(),
      date,
      tags: finalTags,
      boardPos: editingEntry?.boardPos ?? { x: 24 + (Math.floor(Math.random() * 4) * 180), y: 24 + (Math.floor(Math.random() * 2) * 160) },
      ...(type === 'picture' ? { imageId, isOwnWork, source: source.trim(), author: author.trim() } : {}),
      ...(type === 'sketch' ? { strokes } : {}),
      ...(type === 'palette' ? { paletteName: paletteName.trim(), colors } : {}),
      ...(type === 'material' ? { material: material.trim(), method: method.trim(), result: result.trim(), nextStep: nextStep.trim() } : {}),
      ...(type === 'artist' ? { artistName: artistName.trim(), artworkTitle: artworkTitle.trim(), year: year.trim(), source: source.trim(), analysis: analysis.trim(), influence: influence.trim() } : {}),
      ...(type === 'feedback' ? { reviewer: reviewer.trim(), strengths: strengths.trim(), improvements: improvements.trim(), actionTaken: actionTaken.trim() } : {}),
      ...(type === 'reflection' ? { strengths: strengths.trim(), weaknesses: weaknesses.trim(), nextStep: nextStep.trim() } : {}),
    };
    onSave(entry, type === 'picture' && imagePreview ? imagePreview : undefined);
  };

  return (
    <LabPanel title={editingEntry ? 'تعديل الإدخال' : 'إضافة توثيق جديد في دفتر الفنان'}>
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Stage, Type, Date */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="space-y-1">
            <label htmlFor="entry-stage" className="text-xs font-bold text-muted-foreground">
              المرحلة
            </label>
            <select
              id="entry-stage"
              value={stage}
              onChange={(e) => setStage(e.target.value as SketchbookStage)}
              className="w-full rounded-xl border border-border bg-background px-2.5 py-2 text-xs font-bold text-foreground"
            >
              {STAGES.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.en})
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label htmlFor="entry-type" className="text-xs font-bold text-muted-foreground">
              نوع التوثيق
            </label>
            <select
              id="entry-type"
              value={type}
              onChange={(e) => setType(e.target.value as SketchbookEntryType)}
              className="w-full rounded-xl border border-border bg-background px-2.5 py-2 text-xs font-bold text-foreground"
            >
              {ENTRY_TYPES.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} ({t.en})
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label htmlFor="entry-date" className="text-xs font-bold text-muted-foreground">
              التاريخ
            </label>
            <input
              id="entry-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              dir="ltr"
              className="w-full rounded-xl border border-border bg-background px-2.5 py-2 font-mono text-xs text-foreground"
            />
          </div>
        </div>

        {/* Guiding questions for the selected stage */}
        <div className="rounded-2xl border border-border bg-accent/35 p-3 text-xs">
          <div className="font-black text-accent-foreground">أسئلة توجيهية لمرحلة «{stageMeta.name}» (صف ← اشرح ← حلّل ← قيّم):</div>
          <ul className="mt-1.5 grid grid-cols-1 gap-1 text-muted-foreground sm:grid-cols-2">
            <li><strong>صف:</strong> {stageMeta.prompts.describe}</li>
            <li><strong>اشرح:</strong> {stageMeta.prompts.explain}</li>
            <li><strong>حلّل:</strong> {stageMeta.prompts.analyse}</li>
            <li><strong>قيّم:</strong> {stageMeta.prompts.evaluate}</li>
          </ul>
        </div>

        {/* Title */}
        <div className="space-y-1">
          <label htmlFor="entry-title" className="text-xs font-bold text-muted-foreground">
            عنوان الإدخال
          </label>
          <input
            id="entry-title"
            type="text"
            required
            placeholder="مثال: تجربة الألوان المائية على ورق خشن"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full min-w-0 rounded-xl border border-border bg-background px-3 py-2 text-xs font-bold text-foreground"
          />
        </div>

        {/* Type-specific inputs */}
        {type === 'picture' && (
          <div className="space-y-3 rounded-2xl border border-border bg-background p-3.5">
            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-primary px-3 py-2 text-xs font-bold text-primary-foreground">
                <Upload className="h-3.5 w-3.5" />
                اختر صورة من جهازك (تُصغّر تلقائيا إلى 1000 px)
                <input type="file" accept="image/png,image/jpeg,image/webp" onChange={handleFileChange} className="sr-only" />
              </label>
              <label className="flex items-center gap-2 text-xs font-bold text-foreground">
                <input
                  type="checkbox"
                  checked={isOwnWork}
                  onChange={(e) => setIsOwnWork(e.target.checked)}
                  className="h-4 w-4 accent-primary"
                />
                هذه الصورة من تصويري أو رسمي الشخصي
              </label>
            </div>
            {uploadError && <p className="text-xs font-bold text-destructive">{uploadError}</p>}
            {imagePreview && (
              <img
                src={imagePreview}
                alt={title || 'معاينة الصورة'}
                className="max-h-48 rounded-xl border border-border object-contain"
              />
            )}
            {!isOwnWork && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <label htmlFor="pic-author" className="text-xs font-bold text-muted-foreground">
                    اسم الفنان / المصوّر (مطلوب للصور غير الشخصية)
                  </label>
                  <input
                    id="pic-author"
                    type="text"
                    value={author}
                    onChange={(e) => setAuthor(e.target.value)}
                    placeholder="اسم صاحب العمل"
                    className="w-full min-w-0 rounded-xl border border-border bg-card px-3 py-1.5 text-xs text-foreground"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="pic-source" className="text-xs font-bold text-muted-foreground">
                    المصدر (كتاب، متحف، موقع)
                  </label>
                  <input
                    id="pic-source"
                    type="text"
                    value={source}
                    onChange={(e) => setSource(e.target.value)}
                    placeholder="الرابط أو اسم الكتاب / المتحف"
                    className="w-full min-w-0 rounded-xl border border-border bg-card px-3 py-1.5 text-xs text-foreground"
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {type === 'sketch' && (
          <div className="space-y-2 rounded-2xl border border-border bg-background p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                {(['pen', 'brush', 'eraser'] as BrushTool[]).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setSketchTool(t)}
                    className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1 text-xs font-bold ${
                      sketchTool === t ? 'border-transparent bg-primary text-primary-foreground' : 'border-border bg-card text-muted-foreground'
                    }`}
                  >
                    {t === 'pen' && <PenTool className="h-3 w-3" />}
                    {t === 'brush' && <Brush className="h-3 w-3" />}
                    {t === 'eraser' && <Eraser className="h-3 w-3" />}
                    {t === 'pen' ? 'قلم' : t === 'brush' ? 'فرشاة' : 'ممحاة'}
                  </button>
                ))}
                <input
                  type="color"
                  aria-label="لون الرسم السريع"
                  value={sketchColor}
                  onChange={(e) => setSketchColor(e.target.value)}
                  className="h-7 w-8 cursor-pointer rounded border border-border bg-transparent"
                />
              </div>
              <div className="flex gap-1.5">
                <Button type="button" size="sm" variant="outline" disabled={strokes.length === 0} onClick={() => setStrokes((s) => s.slice(0, -1))}>
                  <RotateCcw className="h-3.5 w-3.5" />
                </Button>
                <Button type="button" size="sm" variant="outline" disabled={strokes.length === 0} onClick={() => setStrokes([])}>
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
            <canvas
              ref={sketchCanvasRef}
              width={420}
              height={250}
              role="img"
              aria-label="لوحة الرسم السريع داخل دفتر الفنان"
              style={{ touchAction: 'none', maxWidth: '100%', height: 'auto' }}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                const pt = toSketchPt(e);
                livePtsRef.current = [pt];
                renderSketch({ points: [pt], color: sketchColor, size: 3.5, tool: sketchTool });
              }}
              onPointerMove={(e) => {
                if (!livePtsRef.current) return;
                const pt = toSketchPt(e);
                livePtsRef.current.push(pt);
                renderSketch({ points: livePtsRef.current, color: sketchColor, size: 3.5, tool: sketchTool });
              }}
              onPointerUp={() => {
                const pts = livePtsRef.current;
                livePtsRef.current = null;
                if (!pts || pts.length === 0) return;
                setStrokes((prev) => [...prev, { points: simplify(pts, 1.8), color: sketchColor, size: 3.5, tool: sketchTool }]);
              }}
              className="mx-auto block cursor-crosshair rounded-xl border border-border"
            />
          </div>
        )}

        {type === 'palette' && (
          <div className="space-y-3 rounded-2xl border border-border bg-background p-3.5">
            <div className="flex flex-wrap items-center gap-2">
              <label htmlFor="sbk-pal-pick" className="text-xs font-bold text-muted-foreground">
                استورد من لوحاتك المحفوظة (art-palettes)
              </label>
              <select
                id="sbk-pal-pick"
                defaultValue=""
                onChange={(e) => {
                  const found = savedPalettes[Number(e.target.value)];
                  if (!found) return;
                  setPaletteName(found.name);
                  setColors([...found.colors]);
                }}
                className="rounded-xl border border-border bg-card px-2.5 py-1.5 text-xs font-bold text-foreground"
              >
                <option value="">اختر لوحة...</option>
                {savedPalettes.map((p, idx) => (
                  <option key={`${p.name}-${idx}`} value={idx}>
                    {p.name} ({p.colors.length} ألوان)
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-wrap gap-2">
              {colors.map((hex, i) => {
                const rgb = hexToRgb(hex);
                return (
                  <div key={`${hex}-${i}`} className="flex items-center gap-1.5 rounded-xl border border-border bg-card px-2 py-1 text-xs">
                    <span className="h-5 w-5 rounded border border-border" style={{ backgroundColor: hex }} />
                    <span>{rgb ? colorName(rgb) : ''}</span>
                    <code className="font-mono text-[10px] text-muted-foreground" dir="ltr">
                      {hex}
                    </code>
                    <button
                      type="button"
                      aria-label={`حذف اللون ${hex}`}
                      onClick={() => setColors((c) => c.filter((_, idx) => idx !== i))}
                      className="text-muted-foreground hover:text-destructive"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                );
              })}
            </div>
            <div className="flex items-center gap-2">
              <input
                type="color"
                aria-label="إضافة لون مخصص"
                value={newSwatch}
                onChange={(e) => setNewSwatch(e.target.value)}
                className="h-8 w-9 cursor-pointer rounded border border-border bg-transparent"
              />
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={colors.length >= 10}
                onClick={() => setColors((c) => [...c, newSwatch])}
              >
                إضافة لون للوحة
              </Button>
            </div>
          </div>
        )}

        {type === 'material' && (
          <div className="grid grid-cols-1 gap-3 rounded-2xl border border-border bg-background p-3.5 sm:grid-cols-2">
            <div className="space-y-1">
              <label htmlFor="mat-name" className="text-xs font-bold text-muted-foreground">الخامة والأدوات (Material)</label>
              <input id="mat-name" type="text" value={material} onChange={(e) => setMaterial(e.target.value)} placeholder="ورق قطني، فحم، ألوان أكريليك..." className="w-full min-w-0 rounded-xl border border-border bg-card px-3 py-1.5 text-xs text-foreground" />
            </div>
            <div className="space-y-1">
              <label htmlFor="mat-method" className="text-xs font-bold text-muted-foreground">طريقة التطبيق (How)</label>
              <input id="mat-method" type="text" value={method} onChange={(e) => setMethod(e.target.value)} placeholder="طبقات خفيفة متدرجة مع دمج..." className="w-full min-w-0 rounded-xl border border-border bg-card px-3 py-1.5 text-xs text-foreground" />
            </div>
            <div className="space-y-1">
              <label htmlFor="mat-res" className="text-xs font-bold text-muted-foreground">النتيجة الفعلية (Result)</label>
              <textarea id="mat-res" rows={2} value={result} onChange={(e) => setResult(e.target.value)} className="w-full rounded-xl border border-border bg-card p-2 text-xs text-foreground" />
            </div>
            <div className="space-y-1">
              <label htmlFor="mat-next" className="text-xs font-bold text-muted-foreground">الخطوة التالية (What Next)</label>
              <textarea id="mat-next" rows={2} value={nextStep} onChange={(e) => setNextStep(e.target.value)} className="w-full rounded-xl border border-border bg-card p-2 text-xs text-foreground" />
            </div>
          </div>
        )}

        {type === 'artist' && (
          <div className="grid grid-cols-1 gap-3 rounded-2xl border border-border bg-background p-3.5 sm:grid-cols-2">
            <div className="space-y-1">
              <label htmlFor="art-name" className="text-xs font-bold text-muted-foreground">اسم الفنان (Artist)</label>
              <input id="art-name" type="text" value={artistName} onChange={(e) => setArtistName(e.target.value)} className="w-full min-w-0 rounded-xl border border-border bg-card px-3 py-1.5 text-xs text-foreground" />
            </div>
            <div className="space-y-1">
              <label htmlFor="art-work" className="text-xs font-bold text-muted-foreground">اسم العمل وسنته</label>
              <div className="flex gap-2">
                <input id="art-work" type="text" value={artworkTitle} onChange={(e) => setArtworkTitle(e.target.value)} placeholder="عنوان العمل" className="min-w-0 flex-1 rounded-xl border border-border bg-card px-3 py-1.5 text-xs text-foreground" />
                <input aria-label="سنة العمل" type="text" value={year} onChange={(e) => setYear(e.target.value)} placeholder="السنة" dir="ltr" className="w-20 rounded-xl border border-border bg-card px-2 py-1.5 font-mono text-xs text-foreground" />
              </div>
            </div>
            <div className="space-y-1 sm:col-span-2">
              <label htmlFor="art-src" className="text-xs font-bold text-muted-foreground">المصدر المرجعي (للقائمة المرجعية)</label>
              <input id="art-src" type="text" value={source} onChange={(e) => setSource(e.target.value)} placeholder="اسم الكتاب أو المعرض أو الرابط" className="w-full min-w-0 rounded-xl border border-border bg-card px-3 py-1.5 text-xs text-foreground" />
            </div>
            <div className="space-y-1">
              <label htmlFor="art-an" className="text-xs font-bold text-muted-foreground">تحليل الأسلوب والعناصر</label>
              <textarea id="art-an" rows={2} value={analysis} onChange={(e) => setAnalysis(e.target.value)} className="w-full rounded-xl border border-border bg-card p-2 text-xs text-foreground" />
            </div>
            <div className="space-y-1">
              <label htmlFor="art-inf" className="text-xs font-bold text-muted-foreground">كيف سيؤثر في مشروعي؟</label>
              <textarea id="art-inf" rows={2} value={influence} onChange={(e) => setInfluence(e.target.value)} className="w-full rounded-xl border border-border bg-card p-2 text-xs text-foreground" />
            </div>
          </div>
        )}

        {type === 'feedback' && (
          <div className="grid grid-cols-1 gap-3 rounded-2xl border border-border bg-background p-3.5 sm:grid-cols-2">
            <div className="space-y-1 sm:col-span-2">
              <label htmlFor="fb-rev" className="text-xs font-bold text-muted-foreground">اسم الزميل أو المعلم</label>
              <input id="fb-rev" type="text" value={reviewer} onChange={(e) => setReviewer(e.target.value)} className="w-full min-w-0 rounded-xl border border-border bg-card px-3 py-1.5 text-xs text-foreground" />
            </div>
            <div className="space-y-1">
              <label htmlFor="fb-str" className="text-xs font-bold text-muted-foreground">ما الذي أعجبه في العمل؟</label>
              <textarea id="fb-str" rows={2} value={strengths} onChange={(e) => setStrengths(e.target.value)} className="w-full rounded-xl border border-border bg-card p-2 text-xs text-foreground" />
            </div>
            <div className="space-y-1">
              <label htmlFor="fb-imp" className="text-xs font-bold text-muted-foreground">ما الذي اقترح تحسينه؟</label>
              <textarea id="fb-imp" rows={2} value={improvements} onChange={(e) => setImprovements(e.target.value)} className="w-full rounded-xl border border-border bg-card p-2 text-xs text-foreground" />
            </div>
            <div className="space-y-1 sm:col-span-2">
              <label htmlFor="fb-act" className="text-xs font-bold text-muted-foreground">قراري بعد الملاحظات</label>
              <input id="fb-act" type="text" value={actionTaken} onChange={(e) => setActionTaken(e.target.value)} className="w-full min-w-0 rounded-xl border border-border bg-card px-3 py-1.5 text-xs text-foreground" />
            </div>
          </div>
        )}

        {type === 'reflection' && (
          <div className="grid grid-cols-1 gap-3 rounded-2xl border border-border bg-background p-3.5 sm:grid-cols-2">
            <div className="space-y-1">
              <label htmlFor="ref-str" className="text-xs font-bold text-muted-foreground">نقاط القوة (Strengths)</label>
              <textarea id="ref-str" rows={2} value={strengths} onChange={(e) => setStrengths(e.target.value)} className="w-full rounded-xl border border-border bg-card p-2 text-xs text-foreground" />
            </div>
            <div className="space-y-1">
              <label htmlFor="ref-wk" className="text-xs font-bold text-muted-foreground">نقاط الضعف والتحديات (Weaknesses)</label>
              <textarea id="ref-wk" rows={2} value={weaknesses} onChange={(e) => setWeaknesses(e.target.value)} className="w-full rounded-xl border border-border bg-card p-2 text-xs text-foreground" />
            </div>
            <div className="space-y-1 sm:col-span-2">
              <label htmlFor="ref-next" className="text-xs font-bold text-muted-foreground">ما الذي سأطوره لاحقا؟</label>
              <input id="ref-next" type="text" value={nextStep} onChange={(e) => setNextStep(e.target.value)} className="w-full min-w-0 rounded-xl border border-border bg-card px-3 py-1.5 text-xs text-foreground" />
            </div>
          </div>
        )}

        {/* General notes + sentence length counter */}
        <div className="space-y-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="entry-body" className="text-xs font-bold text-muted-foreground">
              شرحك وتحليلك بكلماتك الخاصة
            </label>
            <span className="text-[11px] font-bold text-muted-foreground">
              {stats.words} كلمة · {stats.sentences} جملة · متوسط {stats.avgWordsPerSentence} كلمة/جملة
            </span>
          </div>
          <textarea
            id="entry-body"
            rows={3}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="اكتب وصفا موجزا ثم اشرح قرارك وحلّل نتيجته..."
            className="w-full rounded-xl border border-border bg-background p-3 text-xs leading-relaxed text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>

        {/* Tags (added explicitly without splitting while typing) */}
        <div className="space-y-2">
          <label htmlFor="entry-tag-input" className="text-xs font-bold text-muted-foreground">
            الوسوم (Tags)
          </label>
          <div className="flex flex-wrap items-center gap-2">
            <input
              id="entry-tag-input"
              type="text"
              value={tagDraft}
              onChange={(e) => setTagDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addTag();
                }
              }}
              placeholder="أضف وسما واضغط Enter"
              className="min-w-0 flex-1 rounded-xl border border-border bg-background px-3 py-1.5 text-xs text-foreground sm:max-w-[220px]"
            />
            <Button type="button" size="sm" variant="outline" onClick={addTag} className="gap-1">
              <Plus className="h-3.5 w-3.5" />
              إضافة وسم
            </Button>
            {tags.map((tg) => (
              <span key={tg} className="inline-flex items-center gap-1 rounded-full bg-accent px-2.5 py-0.5 text-[11px] font-bold text-accent-foreground">
                #{tg}
                <button type="button" aria-label={`حذف الوسم ${tg}`} onClick={() => setTags(tags.filter((x) => x !== tg))}>
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap gap-2 pt-1">
          <Button type="submit">{editingEntry ? 'حفظ التعديل' : 'إضافة إلى الدفتر'}</Button>
          <Button type="button" variant="outline" onClick={onCancel}>
            إلغاء
          </Button>
        </div>
      </form>
    </LabPanel>
  );
};
