import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Download,
  Eye,
  FlipHorizontal2,
  ImagePlus,
  RotateCcw,
  SlidersHorizontal,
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
import { canvasToPng } from '../shared/download';
import { readImage } from '../shared/imageFile';
import { useStored } from '../shared/useStored';
import {
  BUILTIN_SCENES,
  CROP_RATIOS,
  OVERLAY_COLORS,
  OVERLAY_META,
  cropRect,
  nearestPower,
  overlay,
  type BuiltinSceneId,
  type CropRatioId,
  type OverlayColorId,
  type OverlayKind,
  type Point,
} from './composition';
import { applyValueMap, drawBuiltinScene, drawOverlayOnCanvas } from './CompositionSceneDraw';
import { CompositionArrange } from './CompositionArrange';
import { CompositionGuide } from './CompositionGuide';

type LabTab = 'analyze' | 'arrange' | 'guide';

interface StoredComposition {
  tab: LabTab;
  sceneId: BuiltinSceneId;
  overlayKind: OverlayKind;
  overlayStrength: number;
  overlayColor: OverlayColorId;
  spiralOrient: number;
  ratioId: CropRatioId;
  cropScale: number;
  cropFocus: Point;
  rotation: number;
  flipX: boolean;
  squint: boolean;
  valueMap: boolean;
  subject: Point;
  exerciseIndex: number;
}

const DEFAULT_STATE: StoredComposition = {
  tab: 'analyze',
  sceneId: 'wadi-rum',
  overlayKind: 'thirds',
  overlayStrength: 0.78,
  overlayColor: 'white',
  spiralOrient: 0,
  ratioId: '3:2',
  cropScale: 0.88,
  cropFocus: { x: 0.5, y: 0.5 },
  rotation: 0,
  flipX: false,
  squint: false,
  valueMap: false,
  subject: BUILTIN_SCENES[0].defaultSubject,
  exerciseIndex: 0,
};

const VALID_TABS: readonly LabTab[] = ['analyze', 'arrange', 'guide'];
const VALID_OVERLAYS = Object.keys(OVERLAY_META) as OverlayKind[];
const VALID_RATIOS = CROP_RATIOS.map((r) => r.id);
const VALID_COLORS = OVERLAY_COLORS.map((c) => c.id);
const VALID_SCENES = BUILTIN_SCENES.map((s) => s.id);

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

function parseStored(raw: unknown): StoredComposition | null {
  if (!raw || typeof raw !== 'object') return null;
  const o = raw as Record<string, unknown>;
  const pt = (v: unknown, fallback: Point): Point => {
    if (!v || typeof v !== 'object') return fallback;
    const p = v as Record<string, unknown>;
    const x = typeof p.x === 'number' && Number.isFinite(p.x) ? clamp(p.x, 0, 1) : fallback.x;
    const y = typeof p.y === 'number' && Number.isFinite(p.y) ? clamp(p.y, 0, 1) : fallback.y;
    return { x, y };
  };
  return {
    tab: VALID_TABS.includes(o.tab as LabTab) ? (o.tab as LabTab) : DEFAULT_STATE.tab,
    sceneId: VALID_SCENES.includes(o.sceneId as BuiltinSceneId)
      ? (o.sceneId as BuiltinSceneId)
      : DEFAULT_STATE.sceneId,
    overlayKind: VALID_OVERLAYS.includes(o.overlayKind as OverlayKind)
      ? (o.overlayKind as OverlayKind)
      : DEFAULT_STATE.overlayKind,
    overlayStrength:
      typeof o.overlayStrength === 'number' && Number.isFinite(o.overlayStrength)
        ? clamp(o.overlayStrength, 0, 1)
        : DEFAULT_STATE.overlayStrength,
    overlayColor: VALID_COLORS.includes(o.overlayColor as OverlayColorId)
      ? (o.overlayColor as OverlayColorId)
      : DEFAULT_STATE.overlayColor,
    spiralOrient:
      typeof o.spiralOrient === 'number' && Number.isFinite(o.spiralOrient)
        ? ((Math.round(o.spiralOrient) % 8) + 8) % 8
        : 0,
    ratioId: VALID_RATIOS.includes(o.ratioId as CropRatioId)
      ? (o.ratioId as CropRatioId)
      : DEFAULT_STATE.ratioId,
    cropScale:
      typeof o.cropScale === 'number' && Number.isFinite(o.cropScale)
        ? clamp(o.cropScale, 0.25, 1)
        : DEFAULT_STATE.cropScale,
    cropFocus: pt(o.cropFocus, DEFAULT_STATE.cropFocus),
    rotation:
      typeof o.rotation === 'number' && Number.isFinite(o.rotation)
        ? clamp(o.rotation, -15, 15)
        : 0,
    flipX: Boolean(o.flipX),
    squint: Boolean(o.squint),
    valueMap: Boolean(o.valueMap),
    subject: pt(o.subject, DEFAULT_STATE.subject),
    exerciseIndex:
      typeof o.exerciseIndex === 'number' && Number.isFinite(o.exerciseIndex)
        ? clamp(Math.round(o.exerciseIndex), 0, 7)
        : 0,
  };
}

const SCENE_W = 900;
const SCENE_H = 600;

const CompositionLab: React.FC = () => {
  const [state, setState] = useStored('composition', DEFAULT_STATE, parseStored);
  const [uploadedCanvas, setUploadedCanvas] = useState<HTMLCanvasElement | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [compareMode, setCompareMode] = useState(false);
  const [compareSplit, setCompareSplit] = useState(50);
  const [dragTarget, setDragTarget] = useState<'crop' | 'subject'>('crop');
  const [confirmReset, setConfirmReset] = useState(false);
  const [exportStatus, setExportStatus] = useState<string | null>(null);

  const stageCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const compareAfterRef = useRef<HTMLCanvasElement | null>(null);
  const stageWrapRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const dragInfoRef = useRef<{
    kind: 'move-crop' | 'move-subject' | 'resize-crop';
    startX: number;
    startY: number;
    startFocus: Point;
    startSubject: Point;
    startScale: number;
  } | null>(null);

  const sourceW = uploadedCanvas ? uploadedCanvas.width : SCENE_W;
  const sourceH = uploadedCanvas ? uploadedCanvas.height : SCENE_H;

  const currentCrop = useMemo(
    () => cropRect(sourceW, sourceH, state.ratioId, state.cropFocus, state.cropScale),
    [sourceW, sourceH, state.ratioId, state.cropFocus, state.cropScale],
  );

  const overlayShapes = useMemo(
    () => overlay(state.overlayKind, currentCrop.w, currentCrop.h, { orientation: state.spiralOrient }),
    [state.overlayKind, currentCrop.w, currentCrop.h, state.spiralOrient],
  );

  const colorInfo = useMemo(
    () => OVERLAY_COLORS.find((c) => c.id === state.overlayColor) ?? OVERLAY_COLORS[0],
    [state.overlayColor],
  );

  const subjectInCrop = useMemo(() => {
    const sx = state.subject.x * sourceW;
    const sy = state.subject.y * sourceH;
    const relX = clamp(sx - currentCrop.x, 0, currentCrop.w);
    const relY = clamp(sy - currentCrop.y, 0, currentCrop.h);
    return nearestPower({ x: relX, y: relY }, currentCrop.w, currentCrop.h);
  }, [state.subject, sourceW, sourceH, currentCrop]);

  /** Renders source (uploaded photo or built-in scene) with rotation, flip, squint, and value map. */
  const renderTransformed = (
    targetCanvas: HTMLCanvasElement,
    includeTransform: boolean,
    croppedOnly: boolean,
    withOverlay: boolean,
  ) => {
    const ctx = targetCanvas.getContext('2d');
    if (!ctx) return;

    // Step 1: prepare raw source canvas
    const raw = document.createElement('canvas');
    raw.width = sourceW;
    raw.height = sourceH;
    const rctx = raw.getContext('2d');
    if (!rctx) return;
    if (uploadedCanvas) {
      rctx.drawImage(uploadedCanvas, 0, 0);
    } else {
      drawBuiltinScene(rctx, state.sceneId, sourceW, sourceH, state.subject);
    }

    // Step 2: apply rotation + flip + filters into a full-size buffer
    const buf = document.createElement('canvas');
    buf.width = sourceW;
    buf.height = sourceH;
    const bctx = buf.getContext('2d');
    if (!bctx) return;

    bctx.save();
    if (includeTransform) {
      if (state.squint) {
        bctx.filter = 'blur(8px)';
      }
      bctx.translate(sourceW / 2, sourceH / 2);
      if (state.flipX) bctx.scale(-1, 1);
      if (state.rotation !== 0) {
        const rad = (state.rotation * Math.PI) / 180;
        // Auto-zoom slightly so rotated corners stay filled
        const absSin = Math.abs(Math.sin(rad));
        const absCos = Math.abs(Math.cos(rad));
        const fit = Math.max(
          (sourceW * absCos + sourceH * absSin) / sourceW,
          (sourceW * absSin + sourceH * absCos) / sourceH,
        );
        bctx.scale(fit, fit);
        bctx.rotate(rad);
      }
      bctx.translate(-sourceW / 2, -sourceH / 2);
    }
    bctx.drawImage(raw, 0, 0);
    bctx.restore();

    if (includeTransform && state.valueMap) {
      applyValueMap(bctx, sourceW, sourceH);
    }

    // Step 3: output either full frame or cropped region
    if (croppedOnly) {
      const cw = Math.max(1, Math.round(currentCrop.w));
      const ch = Math.max(1, Math.round(currentCrop.h));
      targetCanvas.width = cw;
      targetCanvas.height = ch;
      ctx.clearRect(0, 0, cw, ch);
      ctx.drawImage(
        buf,
        currentCrop.x,
        currentCrop.y,
        currentCrop.w,
        currentCrop.h,
        0,
        0,
        cw,
        ch,
      );
      if (withOverlay) {
        const shapes = overlay(state.overlayKind, cw, ch, { orientation: state.spiralOrient });
        drawOverlayOnCanvas(
          ctx,
          shapes,
          colorInfo.hex,
          colorInfo.shadow,
          state.overlayStrength,
          Math.max(1, cw / 700),
        );
      }
    } else {
      targetCanvas.width = sourceW;
      targetCanvas.height = sourceH;
      ctx.clearRect(0, 0, sourceW, sourceH);
      ctx.drawImage(buf, 0, 0);
    }
  };

  useEffect(() => {
    if (state.tab !== 'analyze') return;
    const canvas = stageCanvasRef.current;
    if (canvas) {
      renderTransformed(canvas, !compareMode, false, false);
    }
    const afterCanvas = compareAfterRef.current;
    if (compareMode && afterCanvas) {
      renderTransformed(afterCanvas, true, true, true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    state.tab,
    state.sceneId,
    state.subject,
    state.rotation,
    state.flipX,
    state.squint,
    state.valueMap,
    state.overlayKind,
    state.overlayStrength,
    state.overlayColor,
    state.spiralOrient,
    currentCrop,
    uploadedCanvas,
    compareMode,
  ]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadError(null);
    try {
      const canvas = await readImage(file, 1400);
      setUploadedCanvas(canvas);
      setDragTarget('crop');
      setState((prev) => ({
        ...prev,
        cropFocus: { x: 0.5, y: 0.5 },
        cropScale: 0.9,
        rotation: 0,
      }));
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'تعذّر فتح الصورة.');
    }
  };

  const handleExport = async (withOverlay: boolean) => {
    const out = document.createElement('canvas');
    renderTransformed(out, true, true, withOverlay);
    try {
      await canvasToPng(
        out,
        withOverlay ? 'composition-crop-grid.png' : 'composition-crop.png',
      );
      setExportStatus(withOverlay ? 'تم تنزيل القص مع الشبكة.' : 'تم تنزيل القص بنجاح.');
    } catch {
      setExportStatus('تعذّر تصدير الصورة.');
    }
  };

  const handlePointerDown = (
    e: React.PointerEvent<SVGSVGElement>,
    kind: 'move-crop' | 'move-subject' | 'resize-crop',
  ) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    dragInfoRef.current = {
      kind,
      startX: e.clientX,
      startY: e.clientY,
      startFocus: state.cropFocus,
      startSubject: state.subject,
      startScale: state.cropScale,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const info = dragInfoRef.current;
    const wrap = stageWrapRef.current;
    if (!info || !wrap) return;
    const rect = wrap.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const dx = (e.clientX - info.startX) / rect.width;
    const dy = (e.clientY - info.startY) / rect.height;

    if (info.kind === 'move-crop') {
      setState((prev) => ({
        ...prev,
        cropFocus: {
          x: clamp(info.startFocus.x + dx, 0, 1),
          y: clamp(info.startFocus.y + dy, 0, 1),
        },
      }));
    } else if (info.kind === 'move-subject') {
      setState((prev) => ({
        ...prev,
        subject: {
          x: clamp(info.startSubject.x + (prev.flipX ? -dx : dx), 0.1, 0.9),
          y: clamp(info.startSubject.y + dy, 0.2, 0.86),
        },
      }));
    } else if (info.kind === 'resize-crop') {
      const delta = (dx + dy) * 0.9;
      setState((prev) => ({
        ...prev,
        cropScale: clamp(info.startScale + delta, 0.25, 1),
      }));
    }
  };

  const nudgeTarget = (dx: number, dy: number) => {
    if (dragTarget === 'subject' && !uploadedCanvas) {
      setState((prev) => ({
        ...prev,
        subject: {
          x: clamp(prev.subject.x + dx, 0.1, 0.9),
          y: clamp(prev.subject.y + dy, 0.2, 0.86),
        },
      }));
    } else {
      setState((prev) => ({
        ...prev,
        cropFocus: {
          x: clamp(prev.cropFocus.x + dx, 0, 1),
          y: clamp(prev.cropFocus.y + dy, 0, 1),
        },
      }));
    }
  };

  const handleStageKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const step = e.shiftKey ? 0.06 : 0.025;
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      nudgeTarget(step, 0);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      nudgeTarget(-step, 0);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      nudgeTarget(0, -step);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      nudgeTarget(0, step);
    } else if (e.key === '+' || e.key === '=') {
      e.preventDefault();
      setState((p) => ({ ...p, cropScale: clamp(p.cropScale + 0.05, 0.25, 1) }));
    } else if (e.key === '-') {
      e.preventDefault();
      setState((p) => ({ ...p, cropScale: clamp(p.cropScale - 0.05, 0.25, 1) }));
    }
  };

  const resetAll = () => {
    setUploadedCanvas(null);
    setUploadError(null);
    setCompareMode(false);
    setExportStatus(null);
    setState(DEFAULT_STATE);
    setConfirmReset(false);
  };

  const activeScene = BUILTIN_SCENES.find((s) => s.id === state.sceneId) ?? BUILTIN_SCENES[0];
  const overlayInfo = OVERLAY_META[state.overlayKind];

  return (
    <div className="space-y-4">
      {/* Top mode switcher + Reset */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-border bg-card p-3 shadow-sm">
        <LabChoice
          label="أقسام مختبر التكوين"
          value={state.tab}
          onChange={(v) => setState((p) => ({ ...p, tab: v as LabTab }))}
          options={[
            { id: 'analyze', label: 'المحلل والقص' },
            { id: 'arrange', label: 'رتّب المشهد (8 تمارين)' },
            { id: 'guide', label: 'الزوايا والتأطير' },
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
              <span className="font-bold text-foreground">إعادة كل الإعدادات؟</span>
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

      {state.tab === 'arrange' && (
        <CompositionArrange
          exerciseIndex={state.exerciseIndex}
          onSelectExercise={(idx) => setState((p) => ({ ...p, exerciseIndex: idx }))}
        />
      )}

      {state.tab === 'guide' && <CompositionGuide />}

      {state.tab === 'analyze' && (
        <LabLayout
          controls={
            <>
              <LabPanel title="الصورة أو المشهد">
                <div className="space-y-3">
                  <div className="flex flex-wrap gap-2">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/gif,image/bmp"
                      onChange={handleFileChange}
                      className="sr-only"
                      aria-label="افتح صورة من جهازك"
                    />
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => fileInputRef.current?.click()}
                      className="gap-1.5"
                    >
                      <ImagePlus className="h-4 w-4" />
                      افتح صورة من جهازك
                    </Button>
                    {uploadedCanvas && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => setUploadedCanvas(null)}
                      >
                        العودة للمشاهد المدمجة
                      </Button>
                    )}
                  </div>
                  {uploadError && (
                    <p role="alert" className="text-xs font-bold text-destructive">
                      {uploadError}
                    </p>
                  )}
                  <p className="text-[11px] leading-relaxed text-muted-foreground">
                    تُعالَج الصورة محليا داخل متصفحك ولا تُرفَع ولا تُحفَظ في التخزين.
                  </p>
                  {!uploadedCanvas && (
                    <div className="space-y-2">
                      <LabChoice
                        label="اختر مشهدا مدمجا"
                        value={state.sceneId}
                        onChange={(v) => {
                          const sc = BUILTIN_SCENES.find((s) => s.id === v) ?? BUILTIN_SCENES[0];
                          setState((p) => ({
                            ...p,
                            sceneId: sc.id,
                            subject: sc.defaultSubject,
                          }));
                        }}
                        options={BUILTIN_SCENES.map((s) => ({ id: s.id, label: s.label }))}
                      />
                      <LabChoice
                        label="ماذا تحرّك على اللوحة"
                        value={dragTarget}
                        onChange={(v) => setDragTarget(v as 'crop' | 'subject')}
                        options={[
                          { id: 'crop', label: 'تحريك إطار القص' },
                          { id: 'subject', label: `تحريك ${activeScene.subjectLabel}` },
                        ]}
                      />
                    </div>
                  )}
                </div>
              </LabPanel>

              <LabPanel title="شبكة التكوين (Overlay)">
                <div className="space-y-3">
                  <LabChoice
                    label="نوع الشبكة"
                    value={state.overlayKind}
                    onChange={(v) => setState((p) => ({ ...p, overlayKind: v as OverlayKind }))}
                    options={VALID_OVERLAYS.map((k) => ({ id: k, label: OVERLAY_META[k].label }))}
                  />
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    <span className="font-mono text-[11px]" dir="ltr">{overlayInfo.en}</span>
                    {' — '}
                    {overlayInfo.note}
                  </p>
                  {(state.overlayKind === 'spiral' || state.overlayKind === 'triangles') && (
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold text-foreground">
                        اتجاه {state.overlayKind === 'spiral' ? 'الحلزون (8 اتجاهات)' : 'المثلثات'}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            setState((p) => ({ ...p, spiralOrient: (p.spiralOrient + 7) % 8 }))
                          }
                        >
                          السابق
                        </Button>
                        <span className="min-w-[2.5rem] text-center font-mono text-xs font-bold text-foreground" dir="ltr">
                          {state.spiralOrient + 1}/8
                        </span>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            setState((p) => ({ ...p, spiralOrient: (p.spiralOrient + 1) % 8 }))
                          }
                        >
                          التالي
                        </Button>
                      </div>
                    </div>
                  )}
                  <LabSlider
                    label="وضوح الشبكة"
                    value={Math.round(state.overlayStrength * 100)}
                    min={0}
                    max={100}
                    step={5}
                    unit="%"
                    onChange={(v) => setState((p) => ({ ...p, overlayStrength: v / 100 }))}
                  />
                  <div>
                    <span className="mb-1.5 block text-xs font-bold text-foreground">لون الشبكة</span>
                    <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="لون الشبكة">
                      {OVERLAY_COLORS.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          role="radio"
                          aria-checked={state.overlayColor === c.id}
                          onClick={() => setState((p) => ({ ...p, overlayColor: c.id }))}
                          className={
                            state.overlayColor === c.id
                              ? 'flex items-center gap-1.5 rounded-full border-2 border-primary bg-card px-2.5 py-1 text-xs font-bold text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
                              : 'flex items-center gap-1.5 rounded-full border border-border bg-card px-2.5 py-1 text-xs font-bold text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
                          }
                        >
                          <span
                            className="h-3 w-3 rounded-full border border-border"
                            style={{ backgroundColor: c.hex }}
                            aria-hidden
                          />
                          {c.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </LabPanel>

              <LabPanel title="القص وتسوية الأفق">
                <div className="space-y-3">
                  <LabChoice
                    label="نسبة القص"
                    value={state.ratioId}
                    onChange={(v) => setState((p) => ({ ...p, ratioId: v as CropRatioId }))}
                    options={CROP_RATIOS.map((r) => ({ id: r.id, label: r.label }))}
                  />
                  <LabSlider
                    label="حجم إطار القص"
                    value={Math.round(state.cropScale * 100)}
                    min={25}
                    max={100}
                    step={1}
                    unit="%"
                    onChange={(v) => setState((p) => ({ ...p, cropScale: v / 100 }))}
                  />
                  <LabSlider
                    label="تسوية الأفق (دوران)"
                    value={state.rotation}
                    min={-15}
                    max={15}
                    step={0.5}
                    unit="°"
                    onChange={(v) => setState((p) => ({ ...p, rotation: v }))}
                  />
                  <div>
                    <span className="mb-1.5 block text-xs font-bold text-muted-foreground">
                      تحريك دقيق بلوحة المفاتيح ({dragTarget === 'subject' && !uploadedCanvas ? activeScene.subjectLabel : 'إطار القص'})
                    </span>
                    <div className="flex items-center gap-1.5" dir="ltr">
                      <Button type="button" size="sm" variant="outline" aria-label="تحريك لليسار" onClick={() => nudgeTarget(-0.04, 0)}>
                        <ArrowLeft className="h-4 w-4" />
                      </Button>
                      <Button type="button" size="sm" variant="outline" aria-label="تحريك للأعلى" onClick={() => nudgeTarget(0, -0.04)}>
                        <ArrowUp className="h-4 w-4" />
                      </Button>
                      <Button type="button" size="sm" variant="outline" aria-label="تحريك للأسفل" onClick={() => nudgeTarget(0, 0.04)}>
                        <ArrowDown className="h-4 w-4" />
                      </Button>
                      <Button type="button" size="sm" variant="outline" aria-label="تحريك لليمين" onClick={() => nudgeTarget(0.04, 0)}>
                        <ArrowRight className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              </LabPanel>

              <LabPanel title="فحص بصري وتصدير">
                <div className="space-y-3">
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant={state.squint ? 'default' : 'outline'}
                      onClick={() => setState((p) => ({ ...p, squint: !p.squint }))}
                      className="gap-1.5"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      نظرة التغميض
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant={state.flipX ? 'default' : 'outline'}
                      onClick={() => setState((p) => ({ ...p, flipX: !p.flipX }))}
                      className="gap-1.5"
                    >
                      <FlipHorizontal2 className="h-3.5 w-3.5" />
                      قلب أفقي
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant={state.valueMap ? 'default' : 'outline'}
                      onClick={() => setState((p) => ({ ...p, valueMap: !p.valueMap }))}
                    >
                      خريطة القيم
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant={compareMode ? 'default' : 'outline'}
                      onClick={() => setCompareMode((c) => !c)}
                      className="gap-1.5"
                    >
                      <SlidersHorizontal className="h-3.5 w-3.5" />
                      مقارنة قبل وبعد
                    </Button>
                  </div>

                  {compareMode && (
                    <LabSlider
                      label="شريط المقارنة (الأصل / بعد القص)"
                      value={compareSplit}
                      min={0}
                      max={100}
                      step={1}
                      unit="%"
                      onChange={setCompareSplit}
                    />
                  )}

                  <div className="flex flex-wrap gap-2 border-t border-border pt-3">
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => handleExport(false)}
                      className="gap-1.5"
                    >
                      <Download className="h-3.5 w-3.5" />
                      تنزيل القص (PNG)
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => handleExport(true)}
                      className="gap-1.5"
                    >
                      <Download className="h-3.5 w-3.5" />
                      تنزيل مع الشبكة
                    </Button>
                  </div>
                  {exportStatus && (
                    <p aria-live="polite" className="text-xs font-bold text-success">
                      {exportStatus}
                    </p>
                  )}
                </div>
              </LabPanel>
            </>
          }
          stage={
            <div className="p-2 sm:p-3">
              <div
                ref={stageWrapRef}
                tabIndex={0}
                onKeyDown={handleStageKeyDown}
                className="relative mx-auto overflow-hidden rounded-2xl bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                style={{ aspectRatio: `${sourceW} / ${sourceH}` }}
              >
                <canvas
                  ref={stageCanvasRef}
                  role="img"
                  aria-label={
                    compareMode
                      ? 'مقارنة بين الصورة الأصلية والصورة بعد القص والتسوية'
                      : `معاينة تكوين الصورة مع ${overlayInfo.label}`
                  }
                  className="block h-full w-full object-contain"
                />

                {compareMode ? (
                  <>
                    <div
                      className="pointer-events-none absolute inset-0 overflow-hidden"
                      style={{ clipPath: `inset(0 ${100 - compareSplit}% 0 0)` }}
                    >
                      <canvas
                        ref={compareAfterRef}
                        className="block h-full w-full object-contain"
                      />
                    </div>
                    <div
                      className="pointer-events-none absolute inset-y-0 w-0.5 bg-primary shadow"
                      style={{ left: `${compareSplit}%` }}
                      aria-hidden
                    />
                    <span className="pointer-events-none absolute start-2 top-2 rounded-full bg-card/90 px-2.5 py-0.5 text-[11px] font-bold text-foreground shadow">
                      بعد القص
                    </span>
                    <span className="pointer-events-none absolute end-2 top-2 rounded-full bg-card/90 px-2.5 py-0.5 text-[11px] font-bold text-foreground shadow">
                      الأصل
                    </span>
                  </>
                ) : (
                  <svg
                    viewBox={`0 0 ${sourceW} ${sourceH}`}
                    className="absolute inset-0 h-full w-full select-none"
                    style={{ touchAction: 'none' }}
                    onPointerMove={handlePointerMove}
                    onPointerUp={() => {
                      dragInfoRef.current = null;
                    }}
                    onPointerCancel={() => {
                      dragInfoRef.current = null;
                    }}
                    onPointerDown={(e) =>
                      handlePointerDown(
                        e,
                        dragTarget === 'subject' && !uploadedCanvas ? 'move-subject' : 'move-crop',
                      )
                    }
                    role="img"
                    aria-label={`إطار القص وشبكة ${overlayInfo.label}`}
                  >
                    {/* Darkened outer mask outside crop */}
                    <defs>
                      <mask id="compCropMask">
                        <rect x={0} y={0} width={sourceW} height={sourceH} fill="white" />
                        <rect
                          x={currentCrop.x}
                          y={currentCrop.y}
                          width={currentCrop.w}
                          height={currentCrop.h}
                          fill="black"
                        />
                      </mask>
                    </defs>
                    <rect
                      x={0}
                      y={0}
                      width={sourceW}
                      height={sourceH}
                      style={{ fill: 'hsl(var(--foreground))' }}
                      fillOpacity={0.48}
                      mask="url(#compCropMask)"
                    />

                    {/* Overlay lines clipped inside crop */}
                    <g
                      transform={`translate(${currentCrop.x}, ${currentCrop.y})`}
                      opacity={state.overlayStrength}
                      pointerEvents="none"
                    >
                      {overlayShapes.map((s, idx) => {
                        const sw = (s.weight ?? 1) * Math.max(1.5, sourceW / 550);
                        if (s.kind === 'line') {
                          return (
                            <g key={idx}>
                              <line
                                x1={s.x1}
                                y1={s.y1}
                                x2={s.x2}
                                y2={s.y2}
                                style={{ stroke: colorInfo.shadow }}
                                strokeWidth={sw + 2}
                                strokeDasharray={s.dashed ? '8 6' : undefined}
                              />
                              <line
                                x1={s.x1}
                                y1={s.y1}
                                x2={s.x2}
                                y2={s.y2}
                                style={{ stroke: colorInfo.hex }}
                                strokeWidth={sw}
                                strokeDasharray={s.dashed ? '8 6' : undefined}
                              />
                            </g>
                          );
                        }
                        if (s.kind === 'path') {
                          return (
                            <g key={idx}>
                              <path
                                d={s.d}
                                fill="none"
                                style={{ stroke: colorInfo.shadow }}
                                strokeWidth={sw + 2}
                              />
                              <path
                                d={s.d}
                                fill="none"
                                style={{ stroke: colorInfo.hex }}
                                strokeWidth={sw}
                              />
                            </g>
                          );
                        }
                        return (
                          <circle
                            key={idx}
                            cx={s.cx}
                            cy={s.cy}
                            r={s.r}
                            fill="none"
                            style={{ stroke: colorInfo.hex }}
                            strokeWidth={sw}
                          />
                        );
                      })}
                    </g>

                    {/* Crop border & resize corner handle */}
                    <rect
                      x={currentCrop.x}
                      y={currentCrop.y}
                      width={currentCrop.w}
                      height={currentCrop.h}
                      fill="none"
                      style={{ stroke: colorInfo.hex }}
                      strokeWidth={Math.max(2, sourceW / 400)}
                      className="cursor-move"
                    />
                    <rect
                      x={currentCrop.x + currentCrop.w - Math.max(16, sourceW * 0.024)}
                      y={currentCrop.y + currentCrop.h - Math.max(16, sourceW * 0.024)}
                      width={Math.max(16, sourceW * 0.024)}
                      height={Math.max(16, sourceW * 0.024)}
                      rx={3}
                      style={{ fill: 'hsl(var(--primary))', stroke: 'hsl(var(--primary-foreground))' }}
                      strokeWidth={2}
                      className="cursor-nwse-resize"
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        const svg = e.currentTarget.ownerSVGElement;
                        if (svg) svg.setPointerCapture(e.pointerId);
                        dragInfoRef.current = {
                          kind: 'resize-crop',
                          startX: e.clientX,
                          startY: e.clientY,
                          startFocus: state.cropFocus,
                          startSubject: state.subject,
                          startScale: state.cropScale,
                        };
                      }}
                    />

                    {/* Draggable handle for built-in scene subject */}
                    {!uploadedCanvas && dragTarget === 'subject' && (
                      <circle
                        cx={(state.flipX ? 1 - state.subject.x : state.subject.x) * sourceW}
                        cy={state.subject.y * sourceH}
                        r={Math.max(16, sourceW * 0.022)}
                        fill="none"
                        strokeDasharray="6 4"
                        strokeWidth={3}
                        style={{ stroke: 'hsl(var(--gold))' }}
                        className="cursor-grab"
                      />
                    )}
                  </svg>
                )}
              </div>
              <p className="mt-2 px-1 text-xs text-muted-foreground">
                اسحب إطار القص مباشرة على الصورة، أو اضغط داخل اللوحة واستخدم مفاتيح الأسهم و(+ / -) للتحكم بلوحة المفاتيح.
              </p>
            </div>
          }
          footer={
            <div className="space-y-3">
              <LabReadouts
                items={[
                  {
                    label: 'أبعاد القص',
                    value: `${Math.round(currentCrop.w)}×${Math.round(currentCrop.h)}`,
                    unit: 'px',
                  },
                  {
                    label: 'النسبة الفعلية',
                    value: fmt(currentCrop.w / Math.max(1, currentCrop.h), 2),
                    tone: 'gold',
                  },
                  {
                    label: 'ميل الأفق',
                    value: `${fmt(state.rotation, 1)}°`,
                    tone: state.rotation === 0 ? 'success' : 'warning',
                  },
                  {
                    label: 'البعد عن نقطة قوة',
                    value: `${Math.round(subjectInCrop.normDist * 100)}%`,
                    tone: subjectInCrop.normDist < 0.12 ? 'success' : 'primary',
                  },
                ]}
              />
              <LabPanel title="تذكير فني">
                <p className="text-xs leading-relaxed text-muted-foreground">
                  الشبكات أدوات للتفكير البصري وليست قواعد إلزامية. جرّب «نظرة التغميض» و«خريطة القيم» لرؤية توازن الكتل الفاتحة والداكنة بوضوح، و«القلب الأفقي» لاكتشاف أي خلل في التوازن اعتادت عليه عينك.
                </p>
              </LabPanel>
            </div>
          }
        />
      )}
    </div>
  );
};

export default CompositionLab;
