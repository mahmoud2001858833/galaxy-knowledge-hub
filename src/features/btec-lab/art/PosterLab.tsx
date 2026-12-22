import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileJson,
  FolderOpen,
  ImagePlus,
  LayoutTemplate,
  Redo2,
  RotateCcw,
  Shapes,
  Sparkles,
  Type,
  Undo2,
  Wrench,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabChoice, LabPanel } from '@/features/science-lab/LabKit';
import { useToolPractice } from '@/features/science-lab/toolPracticeContext';
import { downloadText } from '../shared/download';
import { readImage } from '../shared/imageFile';
import { useStored } from '../shared/useStored';
import {
  applyTheme,
  parseDoc,
  POSTER_SIZES,
  POSTER_THEMES,
  review,
  type PosterDoc,
  type PosterElement,
  type PosterSizeId,
} from './poster-model';
import { FIX_CHALLENGES, POSTER_TEMPLATES, type FixChallenge } from './poster-templates';
import { exportPosterPng } from './poster-render';
import { PosterStage } from './poster-stage';
import { PosterInspector, ThemeQuickBar } from './poster-inspector';

type PosterTab = 'editor' | 'templates' | 'before-after';

function cloneDoc(doc: PosterDoc): PosterDoc {
  return JSON.parse(JSON.stringify(doc)) as PosterDoc;
}

/** Strips large base64 images (> 100 KB) before saving to localStorage so storage stays under 200 KB. */
function stripLargeImagesForStorage(doc: PosterDoc): PosterDoc {
  return {
    ...doc,
    elements: doc.elements.map((el) =>
      el.type === 'image' && el.src.length > 100_000 ? { ...el, src: '' } : el,
    ),
  };
}

const DEFAULT_DOC: PosterDoc = cloneDoc(POSTER_TEMPLATES[0].doc);

const PosterLab: React.FC = () => {
  const { attempt } = useToolPractice();
  const [tab, setTab] = useState<PosterTab>('editor');
  const [storedDoc, setStoredDoc] = useStored<PosterDoc>('poster', DEFAULT_DOC, parseDoc);
  const [doc, setDoc] = useState<PosterDoc>(() => cloneDoc(storedDoc));
  const [history, setHistory] = useState<PosterDoc[]>([]);
  const [future, setFuture] = useState<PosterDoc[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [multiSelect, setMultiSelect] = useState(false);
  const [showGuides, setShowGuides] = useState(true);
  const [bleedAndCrop, setBleedAndCrop] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [activeFix, setActiveFix] = useState<FixChallenge | null>(null);
  const [previewAfterId, setPreviewAfterId] = useState<string | null>(null);

  const imgInputRef = useRef<HTMLInputElement | null>(null);
  const jsonInputRef = useRef<HTMLInputElement | null>(null);

  const commitDoc = (next: PosterDoc) => {
    setHistory((h) => [...h.slice(-39), doc]);
    setFuture([]);
    setDoc(next);
    setStoredDoc(stripLargeImagesForStorage(next));
  };

  const undo = () => {
    if (history.length === 0) return;
    const prev = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setFuture((f) => [doc, ...f.slice(0, 39)]);
    setDoc(prev);
    setStoredDoc(stripLargeImagesForStorage(prev));
  };

  const redo = () => {
    if (future.length === 0) return;
    const next = future[0];
    setFuture((f) => f.slice(1));
    setHistory((h) => [...h.slice(-39), doc]);
    setDoc(next);
    setStoredDoc(stripLargeImagesForStorage(next));
  };

  // Keyboard shortcuts: arrow nudging, Undo/Redo, Delete
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) return;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
        return;
      }
      if (selectedIds.length === 0) return;
      const step = e.shiftKey ? 10 : 2;
      if (e.key === 'ArrowLeft') { e.preventDefault(); nudge(-step, 0); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); nudge(step, 0); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); nudge(0, -step); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); nudge(0, step); }
      else if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        deleteSelected();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const nudge = (dx: number, dy: number) => {
    if (selectedIds.length === 0) return;
    const next: PosterDoc = {
      ...doc,
      elements: doc.elements.map((el) =>
        selectedIds.includes(el.id) && !el.locked ? { ...el, x: el.x + dx, y: el.y + dy } : el,
      ),
    };
    commitDoc(next);
  };

  const updateElement = (id: string, patch: Partial<PosterElement>) => {
    const next: PosterDoc = {
      ...doc,
      elements: doc.elements.map((el) => (el.id === id ? ({ ...el, ...patch } as PosterElement) : el)),
    };
    commitDoc(next);
  };

  const addText = () => {
    const spec = POSTER_SIZES[doc.size];
    const theme = POSTER_THEMES.find((t) => t.id === doc.themeId) ?? POSTER_THEMES[0];
    const id = `txt-${Date.now()}`;
    const el: PosterElement = {
      id,
      type: 'text',
      name: `نص ${doc.elements.length + 1}`,
      text: 'عنوان أو نص جديد',
      font: 'Cairo',
      weight: 700,
      size: 28,
      lineHeight: 1.4,
      align: 'right',
      dir: 'rtl',
      color: theme.ink,
      bg: '',
      outlineColor: '',
      outlineWidth: 0,
      x: Math.round(spec.w * 0.2),
      y: Math.round(spec.h * 0.35),
      w: Math.round(spec.w * 0.6),
      h: 72,
      rotation: 0,
      opacity: 1,
      role: 'ink',
    };
    commitDoc({ ...doc, elements: [...doc.elements, el] });
    setSelectedIds([id]);
  };

  const addShape = () => {
    const spec = POSTER_SIZES[doc.size];
    const theme = POSTER_THEMES.find((t) => t.id === doc.themeId) ?? POSTER_THEMES[0];
    const id = `shp-${Date.now()}`;
    const el: PosterElement = {
      id,
      type: 'shape',
      name: `شكل ${doc.elements.length + 1}`,
      shape: 'rect',
      fill: theme.primary,
      stroke: '',
      strokeWidth: 0,
      radius: 18,
      x: Math.round(spec.w * 0.3),
      y: Math.round(spec.h * 0.35),
      w: 220,
      h: 140,
      rotation: 0,
      opacity: 0.9,
      role: 'primary',
    };
    commitDoc({ ...doc, elements: [...doc.elements, el] });
    setSelectedIds([id]);
  };

  const addOrnament = () => {
    const spec = POSTER_SIZES[doc.size];
    const theme = POSTER_THEMES.find((t) => t.id === doc.themeId) ?? POSTER_THEMES[0];
    const id = `orn-${Date.now()}`;
    const el: PosterElement = {
      id,
      type: 'ornament',
      name: `زخرفة ${doc.elements.length + 1}`,
      ornament: 'star-8',
      color: theme.accent,
      strokeWidth: 3,
      x: Math.round(spec.w * 0.38),
      y: Math.round(spec.h * 0.38),
      w: 140,
      h: 140,
      rotation: 0,
      opacity: 0.85,
      role: 'accent',
    };
    commitDoc({ ...doc, elements: [...doc.elements, el] });
    setSelectedIds([id]);
  };

  const handleImageFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);
    try {
      const c = await readImage(file, 900);
      const dataUrl = c.toDataURL('image/jpeg', 0.82);
      const spec = POSTER_SIZES[doc.size];
      const w = Math.round(spec.w * 0.45);
      const h = Math.round((c.height / c.width) * w);
      const id = `img-${Date.now()}`;
      const el: PosterElement = {
        id,
        type: 'image',
        name: file.name.slice(0, 28) || 'صورة محلية',
        src: dataUrl,
        fit: 'cover',
        radius: 14,
        x: Math.round((spec.w - w) / 2),
        y: Math.round((spec.h - h) / 2),
        w,
        h: Math.min(Math.round(spec.h * 0.5), h),
        rotation: 0,
        opacity: 1,
      };
      commitDoc({ ...doc, elements: [...doc.elements, el] });
      setSelectedIds([id]);
      setStatusMsg('أُضيفت الصورة محليا داخل الملصق.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'تعذر قراءة الصورة.');
    } finally {
      e.target.value = '';
    }
  };

  const duplicateSelected = () => {
    if (selectedIds.length === 0) return;
    const copies: PosterElement[] = [];
    const newIds: string[] = [];
    for (const el of doc.elements) {
      if (selectedIds.includes(el.id)) {
        const nid = `${el.type}-${Date.now()}-${copies.length}`;
        copies.push({ ...el, id: nid, name: `${el.name} (نسخة)`, x: el.x + 18, y: el.y + 18, locked: false });
        newIds.push(nid);
      }
    }
    commitDoc({ ...doc, elements: [...doc.elements, ...copies] });
    setSelectedIds(newIds);
  };

  const deleteSelected = () => {
    if (selectedIds.length === 0) return;
    const nextEls = doc.elements.filter((el) => !selectedIds.includes(el.id) || el.locked);
    commitDoc({ ...doc, elements: nextEls });
    setSelectedIds([]);
  };

  const moveLayer = (id: string, dir: 'up' | 'down') => {
    const idx = doc.elements.findIndex((e) => e.id === id);
    if (idx < 0) return;
    const target = dir === 'up' ? idx + 1 : idx - 1;
    if (target < 0 || target >= doc.elements.length) return;
    const copy = [...doc.elements];
    const [item] = copy.splice(idx, 1);
    copy.splice(target, 0, item);
    commitDoc({ ...doc, elements: copy });
  };

  const handleExportPng = async (mode: 'screen' | 'print') => {
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      await exportPosterPng(doc, mode, { bleed: bleedAndCrop, cropMarks: bleedAndCrop });
      const spec = POSTER_SIZES[doc.size];
      setStatusMsg(
        mode === 'print'
          ? `تم تنزيل الملصق بدقة الطباعة (${spec.printW}×${spec.printH} px)${bleedAndCrop ? ' مع الهوامش وعلامات القص' : ''}.`
          : 'تم تنزيل الملصق بدقة الشاشة.',
      );
    } catch {
      setErrorMsg('تعذر تصدير الصورة؛ جرّب مرة أخرى.');
    }
  };

  const handleSaveJson = () => {
    downloadText(JSON.stringify(doc, null, 2), `poster-${doc.size}.json`, 'application/json');
    setStatusMsg('تم حفظ ملف المشروع بصيغة JSON.');
  };

  const handleOpenJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);
    try {
      const text = await file.text();
      const parsed = parseDoc(JSON.parse(text));
      if (!parsed) {
        setErrorMsg('ملف المشروع غير صالح أو تالف.');
        return;
      }
      commitDoc(parsed);
      setSelectedIds([]);
      setActiveFix(null);
      setStatusMsg(`تم فتح المشروع «${parsed.title}».`);
    } catch {
      setErrorMsg('تعذر قراءة ملف JSON؛ تأكد أنه ملف مشروع ملصق صالح.');
    } finally {
      e.target.value = '';
    }
  };

  const loadTemplate = (tplDoc: PosterDoc) => {
    commitDoc(cloneDoc(tplDoc));
    setSelectedIds([]);
    setActiveFix(null);
    setTab('editor');
    setStatusMsg(`تم تحميل القالب «${tplDoc.title}».`);
  };

  const startFixChallenge = (ch: FixChallenge) => {
    commitDoc(cloneDoc(ch.before));
    setSelectedIds([]);
    setActiveFix(ch);
    setTab('editor');
    setStatusMsg(`بدأت تمرين الإصلاح: ${ch.title}`);
  };

  const checkFixChallenge = () => {
    if (!activeFix) return;
    const issues = review(doc);
    const ok = issues.length === 0;
    attempt(`poster-fix-${activeFix.id}`, ok);
    setStatusMsg(
      ok
        ? `ممتاز: أصلحت كل مشكلات «${activeFix.title}» واجتاز الملصق الفحص بالكامل.`
        : `لا تزال هناك ${issues.length} ملاحظات في لوحة «فحص التصميم» — راجعها وأصلحها ثم أعد التحقق.`,
    );
  };

  const resetPoster = () => {
    const fresh = cloneDoc(DEFAULT_DOC);
    setDoc(fresh);
    setStoredDoc(fresh);
    setHistory([]);
    setFuture([]);
    setSelectedIds([]);
    setActiveFix(null);
    setConfirmReset(false);
    setStatusMsg('تم البدء من جديد بالقالب الافتراضي.');
  };

  const spec = POSTER_SIZES[doc.size];

  return (
    <div className="space-y-4">
      {/* Top mode switcher + reset */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <LabChoice
          label="أقسام مصمّم الملصقات"
          value={tab}
          onChange={setTab}
          options={[
            { id: 'editor', label: 'مساحة التصميم' },
            { id: 'templates', label: `القوالب (${POSTER_TEMPLATES.length})` },
            { id: 'before-after', label: `قبل وبعد (${FIX_CHALLENGES.length})` },
          ]}
        />

        <div className="flex items-center gap-2">
          {confirmReset ? (
            <div className="flex items-center gap-2 rounded-full border border-destructive/40 bg-destructive/10 px-3 py-1 text-xs">
              <span className="font-bold text-foreground">مسح التصميم والبدء من جديد؟</span>
              <Button type="button" size="sm" variant="destructive" className="h-7 px-2.5 text-xs" onClick={resetPoster}>
                نعم، ابدأ من جديد
              </Button>
              <Button type="button" size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={() => setConfirmReset(false)}>
                إلغاء
              </Button>
            </div>
          ) : (
            <Button type="button" variant="outline" size="sm" onClick={() => setConfirmReset(true)} className="gap-1.5">
              <RotateCcw className="h-3.5 w-3.5" />
              ابدأ من جديد
            </Button>
          )}
        </div>
      </div>

      {/* Active Before/After Fix Banner */}
      {activeFix && tab === 'editor' && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gold/50 bg-accent/50 p-3.5 text-xs">
          <div className="space-y-0.5">
            <div className="font-black text-accent-foreground">تمرين إصلاح: {activeFix.title}</div>
            <p className="text-foreground">{activeFix.problemSummary}</p>
            <p className="text-muted-foreground">{activeFix.fixExplanation}</p>
          </div>
          <div className="flex items-center gap-2">
            <Button type="button" size="sm" onClick={checkFixChallenge} className="gap-1.5">
              <CheckCircle2 className="h-4 w-4" />
              تحقق من الإصلاح
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={() => setActiveFix(null)}>
              إنهاء التمرين
            </Button>
          </div>
        </div>
      )}

      {tab === 'editor' && (
        <div className="space-y-4">
          {/* Toolbar */}
          <LabPanel>
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <Button type="button" size="sm" onClick={addText} className="gap-1.5"><Type className="h-4 w-4" />أضف نصا</Button>
                <Button type="button" size="sm" variant="outline" onClick={addShape} className="gap-1.5"><Shapes className="h-4 w-4" />شكل</Button>
                <Button type="button" size="sm" variant="outline" onClick={addOrnament} className="gap-1.5"><Sparkles className="h-4 w-4" />زخرفة</Button>
                <input ref={imgInputRef} type="file" accept="image/png,image/jpeg,image/webp" onChange={handleImageFile} className="sr-only" />
                <Button type="button" size="sm" variant="outline" onClick={() => imgInputRef.current?.click()} className="gap-1.5">
                  <ImagePlus className="h-4 w-4" />صورة
                </Button>

                <span className="h-5 w-px bg-border" aria-hidden />

                <Button type="button" size="icon" variant="outline" className="h-8 w-8" disabled={history.length === 0} onClick={undo} aria-label="تراجع">
                  <Undo2 className="h-4 w-4" />
                </Button>
                <Button type="button" size="icon" variant="outline" className="h-8 w-8" disabled={future.length === 0} onClick={redo} aria-label="إعادة">
                  <Redo2 className="h-4 w-4" />
                </Button>

                <Button
                  type="button"
                  size="sm"
                  variant={multiSelect ? 'default' : 'outline'}
                  onClick={() => setMultiSelect((v) => !v)}
                  className="text-xs"
                >
                  تحديد متعدد
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={showGuides ? 'secondary' : 'outline'}
                  onClick={() => setShowGuides((v) => !v)}
                  className="text-xs"
                >
                  الهامش الآمن
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={bleedAndCrop ? 'secondary' : 'outline'}
                  onClick={() => setBleedAndCrop((v) => !v)}
                  className="text-xs"
                >
                  زيادة القص والعلامات (Bleed)
                </Button>

                <div className="ms-auto flex flex-wrap items-center gap-2">
                  <label htmlFor="poster-size-select" className="sr-only">مقاس الملصق</label>
                  <select
                    id="poster-size-select"
                    value={doc.size}
                    onChange={(e) => commitDoc({ ...doc, size: e.target.value as PosterSizeId })}
                    className="rounded-xl border border-border bg-background px-2.5 py-1.5 text-xs font-bold text-foreground"
                  >
                    {Object.values(POSTER_SIZES).map((sz) => (
                      <option key={sz.id} value={sz.id}>{sz.label}</option>
                    ))}
                  </select>

                  <div className="flex items-center gap-1 rounded-xl border border-border bg-background px-2 py-1">
                    <label htmlFor="poster-bg-color" className="text-[11px] font-bold text-muted-foreground">الخلفية</label>
                    <input
                      id="poster-bg-color"
                      type="color"
                      value={doc.background}
                      onChange={(e) => commitDoc({ ...doc, background: e.target.value })}
                      className="h-6 w-7 cursor-pointer rounded border border-border"
                    />
                  </div>
                </div>
              </div>

              {/* Theme colours & Export row */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
                <ThemeQuickBar
                  activeThemeId={doc.themeId}
                  onPick={(tid) => {
                    const th = POSTER_THEMES.find((t) => t.id === tid);
                    if (th) commitDoc(applyTheme(doc, th));
                  }}
                />
                <div className="flex flex-wrap items-center gap-1.5">
                  <Button type="button" size="sm" onClick={() => handleExportPng('print')} className="gap-1.5 text-xs">
                    <Download className="h-3.5 w-3.5" />
                    تصدير طباعة 300 dpi ({spec.printW}×{spec.printH})
                  </Button>
                  <Button type="button" size="sm" variant="outline" onClick={() => handleExportPng('screen')} className="gap-1.5 text-xs">
                    <Download className="h-3.5 w-3.5" />
                    PNG للشاشة
                  </Button>
                  <Button type="button" size="sm" variant="outline" onClick={handleSaveJson} className="gap-1.5 text-xs">
                    <FileJson className="h-3.5 w-3.5" />
                    حفظ JSON
                  </Button>
                  <input ref={jsonInputRef} type="file" accept="application/json,.json" onChange={handleOpenJson} className="sr-only" />
                  <Button type="button" size="sm" variant="outline" onClick={() => jsonInputRef.current?.click()} className="gap-1.5 text-xs">
                    <FolderOpen className="h-3.5 w-3.5" />
                    فتح JSON
                  </Button>
                </div>
              </div>

              {(statusMsg || errorMsg) && (
                <div aria-live="polite" className="text-xs font-bold">
                  {statusMsg && <span className="text-success">{statusMsg}</span>}
                  {errorMsg && <span className="text-destructive">{errorMsg}</span>}
                </div>
              )}
            </div>
          </LabPanel>

          {/* Main editor grid: Stage + Inspector (becomes bottom panel on phone naturally via order-2) */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
            <div className="rounded-3xl border border-border bg-card shadow-inner">
              <div className="flex items-center justify-between border-b border-border px-4 py-2 text-[11px] font-bold text-muted-foreground">
                <span>{doc.title} — {spec.label}</span>
                <span className="font-mono" dir="ltr">{spec.printW} × {spec.printH} px (300 dpi)</span>
              </div>
              <PosterStage
                doc={doc}
                selectedIds={selectedIds}
                multiSelect={multiSelect}
                showGuides={showGuides}
                showBleed={bleedAndCrop}
                onSelect={setSelectedIds}
                onLiveChange={(elements) => setDoc((d) => ({ ...d, elements }))}
                onCommit={(elements) => commitDoc({ ...doc, elements })}
              />
            </div>

            <PosterInspector
              doc={doc}
              selectedIds={selectedIds}
              onSelect={setSelectedIds}
              onUpdateElement={updateElement}
              onNudge={nudge}
              onDuplicate={duplicateSelected}
              onDelete={deleteSelected}
              onMoveLayer={moveLayer}
            />
          </div>
        </div>
      )}

      {tab === 'templates' && (
        <LabPanel title="اختر قالبا لتبدأ منه (12 قالبا أصليا)">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {POSTER_TEMPLATES.map((tpl) => {
              const s = POSTER_SIZES[tpl.doc.size];
              return (
                <div key={tpl.id} className="flex flex-col justify-between gap-3 rounded-2xl border border-border bg-background p-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-black text-foreground">{tpl.title}</span>
                      <span className="rounded-full bg-accent px-2.5 py-0.5 text-[11px] font-bold text-accent-foreground">{tpl.category}</span>
                    </div>
                    <div
                      className="flex h-28 items-center justify-center rounded-xl border border-border p-3 text-center"
                      style={{ backgroundColor: tpl.doc.background }}
                    >
                      <div className="space-y-1">
                        <div
                          className="text-sm font-black"
                          style={{ color: POSTER_THEMES.find((t) => t.id === tpl.doc.themeId)?.primary ?? '#1E4E68' }}
                        >
                          {tpl.title}
                        </div>
                        <div
                          className="text-[11px] font-bold"
                          style={{ color: POSTER_THEMES.find((t) => t.id === tpl.doc.themeId)?.ink ?? '#17252E' }}
                        >
                          {s.label} · {tpl.doc.elements.length} عناصر
                        </div>
                      </div>
                    </div>
                  </div>
                  <Button type="button" size="sm" onClick={() => loadTemplate(tpl.doc)} className="w-full gap-1.5">
                    <LayoutTemplate className="h-4 w-4" />
                    استخدم هذا القالب
                  </Button>
                </div>
              );
            })}
          </div>
        </LabPanel>
      )}

      {tab === 'before-after' && (
        <LabPanel title="قبل وبعد: 5 ملصقات ضعيفة للتشخيص والإصلاح">
          <div className="space-y-4">
            <p className="text-xs leading-relaxed text-muted-foreground">
              افتح أي ملصق ضعيف في مساحة التصميم، وراقب تنبيهات «فحص التصميم» ثم أصلح العيوب بيدك واضغط «تحقق من الإصلاح». يمكنك أيضا مقارنة النسخة قبل الإصلاح وبعده.
            </p>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {FIX_CHALLENGES.map((ch) => {
                const beforeIssues = review(ch.before);
                const showAfter = previewAfterId === ch.id;
                const previewDoc = showAfter ? ch.after : ch.before;
                return (
                  <div key={ch.id} className="flex flex-col justify-between gap-3 rounded-2xl border border-border bg-background p-4">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-sm font-black text-foreground">{ch.title}</h3>
                        <span className="rounded-full bg-destructive/10 px-2.5 py-0.5 text-[11px] font-bold text-destructive">
                          {beforeIssues.length} عيوب
                        </span>
                      </div>
                      <p className="text-xs leading-relaxed text-muted-foreground">{ch.problemSummary}</p>

                      <div className="rounded-xl border border-border bg-card p-2">
                        <div className="mb-1.5 flex items-center justify-between text-[11px] font-bold">
                          <span className={showAfter ? 'text-success' : 'text-destructive'}>
                            {showAfter ? 'بعد الإصلاح (سليم)' : 'قبل الإصلاح (به عيوب)'}
                          </span>
                          <button
                            type="button"
                            onClick={() => setPreviewAfterId(showAfter ? null : ch.id)}
                            className="text-primary underline"
                          >
                            {showAfter ? 'اعرض «قبل»' : 'قارن بـ «بعد»'}
                          </button>
                        </div>
                        <div className="pointer-events-none mx-auto max-w-[240px]">
                          <PosterStage
                            doc={previewDoc}
                            selectedIds={[]}
                            multiSelect={false}
                            showGuides
                            showBleed={false}
                            onSelect={() => {}}
                            onLiveChange={() => {}}
                            onCommit={() => {}}
                          />
                        </div>
                      </div>

                      <p className="text-[11px] leading-relaxed text-foreground">
                        <strong className="text-primary">شرح الإصلاح:</strong> {ch.fixExplanation}
                      </p>
                    </div>

                    <Button type="button" size="sm" onClick={() => startFixChallenge(ch)} className="w-full gap-1.5">
                      <Wrench className="h-4 w-4" />
                      افتحه وأصلحه بنفسك
                    </Button>
                  </div>
                );
              })}
            </div>
          </div>
        </LabPanel>
      )}
    </div>
  );
};

export default PosterLab;
