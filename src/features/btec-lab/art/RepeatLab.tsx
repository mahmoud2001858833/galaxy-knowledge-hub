import React, { useCallback, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Redo2,
  RotateCcw,
  Trash2,
  TriangleAlert,
  Undo2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabChoice, LabLaw, LabLayout, LabPanel, LabReadouts, LabSlider } from '@/features/science-lab/LabKit';
import { useStored } from '../shared/useStored';
import { isHex } from './color';
import RepeatPreview from './RepeatPreview';
import RepeatTileCanvas, { type RepeatTool } from './RepeatTileCanvas';
import {
  DEFAULT_COLOURWAYS,
  REPEAT_GUIDE,
  STAMP_LIST,
  createEmptyLayers,
  createStarterLayers,
  type Colourway,
  type RepeatKind,
  type SeamReport,
  type TileItem,
  type TileLayer,
} from './repeat-tile';

interface StoredRepeat {
  layers: TileLayer[];
  colourways: Colourway[];
  colourwayIdx: number;
  repeatKind: RepeatKind;
  scale: number;
}

const VALID_KINDS = new Set<string>(['grid', 'brick', 'half-drop', 'mirror', 'rotate', 'hex']);

function defaultState(): StoredRepeat {
  return {
    layers: createStarterLayers(),
    colourways: DEFAULT_COLOURWAYS.map((c) => ({ ...c, swatches: [...c.swatches] as [string, string, string, string, string] })),
    colourwayIdx: 0,
    repeatKind: 'half-drop',
    scale: 120,
  };
}

function parseStored(raw: unknown): StoredRepeat | null {
  if (!raw || typeof raw !== 'object') return null;
  const o = raw as Record<string, unknown>;
  if (!Array.isArray(o.layers) || o.layers.length !== 3) return null;
  const layers: TileLayer[] = [];
  for (let i = 0; i < 3; i++) {
    const l = o.layers[i] as Record<string, unknown> | undefined;
    if (!l || typeof l !== 'object' || !Array.isArray(l.items)) return null;
    layers.push({
      id: typeof l.id === 'string' ? l.id : `layer-${i + 1}`,
      name: typeof l.name === 'string' ? l.name : `الطبقة ${i + 1}`,
      visible: typeof l.visible === 'boolean' ? l.visible : true,
      opacity: typeof l.opacity === 'number' && Number.isFinite(l.opacity) ? Math.min(1, Math.max(0.1, l.opacity)) : 1,
      items: l.items.slice(0, 250) as TileItem[],
    });
  }
  const cw = Array.isArray(o.colourways) && o.colourways.length === 4
    ? (o.colourways as Colourway[]).map((c, idx) => {
        const fb = DEFAULT_COLOURWAYS[idx];
        return {
          id: fb.id,
          name: fb.name,
          en: fb.en,
          bg: isHex(c?.bg) ? c.bg : fb.bg,
          swatches: Array.isArray(c?.swatches) && c.swatches.length === 5 && c.swatches.every(isHex)
            ? ([...c.swatches] as [string, string, string, string, string])
            : ([...fb.swatches] as [string, string, string, string, string]),
        };
      })
    : defaultState().colourways;
  return {
    layers,
    colourways: cw,
    colourwayIdx: typeof o.colourwayIdx === 'number' && o.colourwayIdx >= 0 && o.colourwayIdx < 4 ? Math.floor(o.colourwayIdx) : 0,
    repeatKind: typeof o.repeatKind === 'string' && VALID_KINDS.has(o.repeatKind) ? (o.repeatKind as RepeatKind) : 'half-drop',
    scale: typeof o.scale === 'number' && Number.isFinite(o.scale) ? Math.min(220, Math.max(60, o.scale)) : 120,
  };
}

const RepeatLab: React.FC = () => {
  const [state, setState] = useStored<StoredRepeat>('art/repeat', defaultState, parseStored);
  const [history, setHistory] = useState<TileLayer[][]>([]);
  const [future, setFuture] = useState<TileLayer[][]>([]);
  const [activeLayerIdx, setActiveLayerIdx] = useState(2);
  const [tool, setTool] = useState<RepeatTool>('brush');
  const [colorSlot, setColorSlot] = useState(0);
  const [brushSize, setBrushSize] = useState(6);
  const [brushOpacity, setBrushOpacity] = useState(1);
  const [stampRotation, setStampRotation] = useState(0);
  const [showGuides, setShowGuides] = useState(true);
  const [confirmReset, setConfirmReset] = useState(false);
  const [seamReport, setSeamReport] = useState<SeamReport | null>(null);

  const colourway = state.colourways[state.colourwayIdx] ?? state.colourways[0];

  const commitLayers = useCallback((nextLayers: TileLayer[]) => {
    setState((prev) => {
      setHistory((h) => [...h.slice(-29), prev.layers]);
      setFuture([]);
      return { ...prev, layers: nextLayers };
    });
  }, [setState]);

  const handleAddItem = useCallback((item: TileItem) => {
    const next = state.layers.map((layer, idx) =>
      idx === activeLayerIdx ? { ...layer, items: [...layer.items.slice(-240), item] } : layer,
    );
    commitLayers(next);
  }, [state.layers, activeLayerIdx, commitLayers]);

  const undo = () => {
    if (history.length === 0) return;
    const prev = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setFuture((f) => [state.layers, ...f.slice(0, 29)]);
    setState((s) => ({ ...s, layers: prev }));
  };

  const redo = () => {
    if (future.length === 0) return;
    const next = future[0];
    setFuture((f) => f.slice(1));
    setHistory((h) => [...h.slice(-29), state.layers]);
    setState((s) => ({ ...s, layers: next }));
  };

  const updateBackground = (hex: string) => {
    if (!isHex(hex)) return;
    setState((prev) => ({
      ...prev,
      colourways: prev.colourways.map((c, i) => (i === prev.colourwayIdx ? { ...c, bg: hex } : c)),
    }));
  };

  const updateSwatch = (slotIdx: number, hex: string) => {
    if (!isHex(hex)) return;
    setState((prev) => ({
      ...prev,
      colourways: prev.colourways.map((c, i) => {
        if (i !== prev.colourwayIdx) return c;
        const swatches = [...c.swatches] as [string, string, string, string, string];
        swatches[slotIdx] = hex;
        return { ...c, swatches };
      }),
    }));
  };

  const totalItems = state.layers.reduce((sum, l) => sum + l.items.length, 0);
  const currentGuide = REPEAT_GUIDE.find((g) => g.id === state.repeatKind)!;

  return (
    <div className="space-y-4">
      <LabLayout
        controls={
          <>
            <LabPanel title="بلاطة التصميم (Seamless Tile)">
              <div className="space-y-3">
                <RepeatTileCanvas
                  layers={state.layers}
                  activeLayerIdx={activeLayerIdx}
                  colourway={colourway}
                  tool={tool}
                  colorSlot={colorSlot}
                  brushSize={brushSize}
                  brushOpacity={brushOpacity}
                  stampRotation={stampRotation}
                  showGuides={showGuides}
                  onAddItem={handleAddItem}
                />

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-1.5">
                    <Button type="button" size="sm" variant="outline" disabled={history.length === 0} onClick={undo} className="gap-1">
                      <Undo2 className="h-3.5 w-3.5" />
                      تراجع
                    </Button>
                    <Button type="button" size="sm" variant="outline" disabled={future.length === 0} onClick={redo} className="gap-1">
                      <Redo2 className="h-3.5 w-3.5" />
                      إعادة
                    </Button>
                  </div>

                  {!confirmReset ? (
                    <Button type="button" size="sm" variant="outline" className="gap-1.5" onClick={() => setConfirmReset(true)}>
                      <RotateCcw className="h-3.5 w-3.5" />
                      ابدأ من جديد
                    </Button>
                  ) : (
                    <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-destructive/40 bg-destructive/10 px-2 py-1 text-xs">
                      <span className="font-bold">تفريغ البلاطة؟</span>
                      <Button
                        type="button"
                        size="sm"
                        variant="destructive"
                        className="h-7 px-2 text-xs"
                        onClick={() => {
                          setHistory([]);
                          setFuture([]);
                          setState((s) => ({ ...s, layers: createEmptyLayers() }));
                          setConfirmReset(false);
                        }}
                      >
                        نعم، فارغة
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="h-7 px-2 text-xs"
                        onClick={() => {
                          setHistory([]);
                          setFuture([]);
                          setState(defaultState());
                          setConfirmReset(false);
                        }}
                      >
                        المثال الافتراضي
                      </Button>
                      <Button type="button" size="sm" variant="outline" className="h-7 px-2 text-xs" onClick={() => setConfirmReset(false)}>
                        إلغاء
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            </LabPanel>

            <LabPanel title="أداة الرسم والأختام">
              <div className="space-y-3">
                <LabChoice
                  label="أداة الرسم أو الختم"
                  value={tool}
                  onChange={setTool}
                  options={[
                    { id: 'brush', label: 'فرشاة ضغط' },
                    { id: 'eraser', label: 'ممحاة' },
                    ...STAMP_LIST.map((s) => ({ id: s.id, label: `ختم: ${s.label}` })),
                  ]}
                />

                <LabSlider
                  label={tool === 'brush' || tool === 'eraser' ? 'حجم الفرشاة' : 'حجم الختم'}
                  value={brushSize}
                  min={2}
                  max={18}
                  step={1}
                  onChange={setBrushSize}
                />
                <LabSlider
                  label="الشفافية"
                  value={Math.round(brushOpacity * 100)}
                  min={20}
                  max={100}
                  step={5}
                  unit="%"
                  onChange={(v) => setBrushOpacity(v / 100)}
                />
                {tool !== 'brush' && tool !== 'eraser' && (
                  <LabSlider
                    label="دوران الختم"
                    value={stampRotation}
                    min={0}
                    max={345}
                    step={15}
                    unit="°"
                    onChange={setStampRotation}
                  />
                )}

                <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-foreground">
                  <input
                    type="checkbox"
                    checked={showGuides}
                    onChange={(e) => setShowGuides(e.target.checked)}
                    className="h-4 w-4 accent-primary"
                  />
                  إظهار محاور منتصف البلاطة
                </label>
              </div>
            </LabPanel>

            <LabPanel title="ألوان النسخة النشطة والخلفية">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2" role="radiogroup" aria-label="اختر لون الرسم">
                  {colourway.swatches.map((hex, i) => (
                    <div key={i} className="flex flex-col items-center gap-1">
                      <button
                        type="button"
                        role="radio"
                        aria-checked={colorSlot === i}
                        aria-label={`لون ${i + 1}`}
                        onClick={() => {
                          setColorSlot(i);
                          if (tool === 'eraser') setTool('brush');
                        }}
                        className={`h-9 w-9 rounded-full border-2 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                          colorSlot === i ? 'scale-110 border-primary ring-2 ring-primary/40' : 'border-border'
                        }`}
                        style={{ backgroundColor: hex }}
                      />
                      <label className="cursor-pointer text-[10px] text-muted-foreground">
                        <span className="sr-only">تعديل لون {i + 1}</span>
                        <input
                          type="color"
                          value={hex}
                          onChange={(e) => updateSwatch(i, e.target.value)}
                          className="h-4 w-6 cursor-pointer rounded border-0 bg-transparent p-0"
                        />
                      </label>
                    </div>
                  ))}
                </div>

                <label className="flex items-center justify-between gap-2 rounded-xl border border-border bg-background px-3 py-2 text-xs font-bold text-foreground">
                  <span>لون خلفية البلاطة</span>
                  <input
                    type="color"
                    aria-label="لون خلفية البلاطة"
                    value={colourway.bg}
                    onChange={(e) => updateBackground(e.target.value)}
                    className="h-6 w-10 cursor-pointer rounded border border-border bg-transparent"
                  />
                </label>
              </div>
            </LabPanel>

            <LabPanel title="الطبقات الثلاث (3 Layers)">
              <div className="space-y-2">
                {state.layers.map((layer, idx) => (
                  <div
                    key={layer.id}
                    className={`flex items-center justify-between gap-2 rounded-2xl border px-3 py-2 text-xs transition ${
                      idx === activeLayerIdx ? 'border-primary bg-primary/10' : 'border-border bg-background'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setActiveLayerIdx(idx)}
                      className="min-w-0 flex-1 text-right font-bold text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {layer.name} ({layer.items.length})
                    </button>
                    <div className="flex items-center gap-1">
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        className="h-7 w-7 p-0"
                        aria-label={layer.visible ? `إخفاء ${layer.name}` : `إظهار ${layer.name}`}
                        onClick={() =>
                          setState((prev) => ({
                            ...prev,
                            layers: prev.layers.map((l, i) => (i === idx ? { ...l, visible: !l.visible } : l)),
                          }))
                        }
                      >
                        {layer.visible ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5 text-muted-foreground" />}
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        className="h-7 w-7 p-0"
                        aria-label={`مسح محتوى ${layer.name}`}
                        disabled={layer.items.length === 0}
                        onClick={() =>
                          commitLayers(
                            state.layers.map((l, i) => (i === idx ? { ...l, items: [] } : l)),
                          )
                        }
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </LabPanel>

            <LabPanel title="إعدادات التكرار وفحص الفواصل">
              <div className="space-y-3">
                <LabChoice
                  label="نوع التكرار"
                  value={state.repeatKind}
                  onChange={(k) => setState((s) => ({ ...s, repeatKind: k }))}
                  options={REPEAT_GUIDE.map((g) => ({ id: g.id, label: g.name }))}
                />
                <LabSlider
                  label="مقياس التكرار (Scale)"
                  value={state.scale}
                  min={64}
                  max={210}
                  step={4}
                  unit="px"
                  onChange={(v) => setState((s) => ({ ...s, scale: v }))}
                />

                {seamReport && (
                  <div
                    className="rounded-2xl border border-border bg-background p-3 text-xs"
                    aria-live="polite"
                  >
                    <div className="flex items-center justify-between gap-2 font-bold">
                      <span className="inline-flex items-center gap-1.5 text-foreground">
                        {seamReport.seamless ? (
                          <CheckCircle2 className="h-4 w-4 text-success" />
                        ) : (
                          <TriangleAlert className="h-4 w-4 text-warning" />
                        )}
                        {seamReport.verdict}
                      </span>
                      <span className="font-mono font-black text-primary" dir="ltr">
                        {seamReport.score}/100
                      </span>
                    </div>
                    <p className="mt-1.5 leading-relaxed text-muted-foreground">{seamReport.advice}</p>
                  </div>
                )}
              </div>
            </LabPanel>
          </>
        }
        stage={
          <RepeatPreview
            layers={state.layers}
            colourways={state.colourways}
            activeColourwayIdx={state.colourwayIdx}
            repeatKind={state.repeatKind}
            scale={state.scale}
            onSelectColourway={(idx) => setState((s) => ({ ...s, colourwayIdx: idx }))}
            onSeamReport={setSeamReport}
          />
        }
        footer={
          <>
            <LabReadouts
              items={[
                { label: 'نوع التكرار', value: currentGuide.name },
                { label: 'سلاسة الحواف', value: seamReport ? `${seamReport.score}%` : '—', tone: seamReport?.seamless ? 'success' : 'warning' },
                { label: `النسخة اللونية (${colourway.name})`, value: `${state.colourwayIdx + 1}/4`, tone: 'gold' },
                { label: 'العناصر المرسومة', value: String(totalItems) },
              ]}
            />

            <LabPanel title="دليل أنواع التكرار ومجالات استخدامها (Repeat Patterns Guide)">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {REPEAT_GUIDE.map((g) => (
                  <div
                    key={g.id}
                    className={`rounded-2xl border p-3 text-xs ${
                      g.id === state.repeatKind ? 'border-primary bg-primary/5' : 'border-border bg-background'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-black text-foreground">{g.name}</span>
                      <span className="font-mono text-[10px] text-muted-foreground" dir="ltr">
                        {g.en}
                      </span>
                    </div>
                    <p className="mt-1.5 leading-relaxed text-muted-foreground">{g.summary}</p>
                    <p className="mt-1.5 font-bold text-foreground">الاستخدام الأنسب: {g.bestFor}</p>
                  </div>
                ))}
              </div>
            </LabPanel>

            <LabLaw
              title="قاعدة الالتفاف السلس (Seamless Wrap-Around Rule)"
              formulas={[
                'x′ = x ± W,  y′ = y ± H',
                'brick: x_odd = x + W/2',
                'half-drop: y_odd = y + H/2',
              ]}
              note="لإلغاء الفواصل المرئية بين البلاطات المتجاورة، كل عنصر يقطع الحافة اليمنى يجب أن يظهر امتداده على الحافة اليسرى بالمقدار نفسه، وكذلك بين الحافتين العليا والسفلى."
            />
          </>
        }
      />
    </div>
  );
};

export default RepeatLab;
