import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  ClipboardPaste,
  Copy,
  Download,
  Eye,
  FileJson,
  GitBranch,
  Grid3X3,
  Image as ImageIcon,
  Pencil,
  Plus,
  Redo2,
  RotateCcw,
  Trash2,
  Undo2,
  Upload,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabChoice, LabPanel, LabReadouts } from '@/features/science-lab/LabKit';
import { useStored } from '../shared/useStored';
import { downloadText } from '../shared/download';
import {
  DEVICE_FRAMES,
  WIREFRAME_PALETTES,
  WIREFRAME_TEMPLATES,
  createElement,
  getTemplateProject,
  mirror,
  parseProject,
  review,
  type DeviceFrame,
  type StyleMode,
  type WireframeComponentType,
  type WireframeElement,
  type WireframePaletteId,
  type WireframeProject,
} from './wireframe-model';
import { exportAllScreensPng, exportScreenPng } from './wireframe-export';
import { WireframeStage } from './WireframeStage';
import { WireframeFlow } from './WireframeFlow';
import {
  WireframeInspectorPanel,
  WireframeLayersPanel,
  WireframePalettePanel,
  WireframeReviewPanel,
} from './WireframePanels';

const MAX_HISTORY = 40;

const WireframeLab: React.FC = () => {
  const [project, setProject] = useStored<WireframeProject>(
    'wireframe',
    () => getTemplateProject('homework'),
    parseProject,
  );

  const [activeScreenId, setActiveScreenId] = useState<string>(() => project.screens[0]?.id ?? '');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [viewMode, setViewMode] = useState<'design' | 'preview' | 'flow'>('design');
  const [showHotspots, setShowHotspots] = useState(true);
  const [showGrid, setShowGrid] = useState(true);
  const [confirmReset, setConfirmReset] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [clipboard, setClipboard] = useState<WireframeElement[]>([]);
  const [navTrail, setNavTrail] = useState<string[]>([]);

  const [past, setPast] = useState<WireframeProject[]>([]);
  const [future, setFuture] = useState<WireframeProject[]>([]);
  const idCounter = useRef(100);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const nextId = (prefix: string) => {
    idCounter.current += 1;
    return `${prefix}-${idCounter.current}-${Math.floor(performance.now() % 10000)}`;
  };

  const activeScreen = useMemo(
    () => project.screens.find((s) => s.id === activeScreenId) ?? project.screens[0],
    [project.screens, activeScreenId],
  );

  useEffect(() => {
    if (activeScreen && activeScreen.id !== activeScreenId) {
      setActiveScreenId(activeScreen.id);
    }
  }, [activeScreen, activeScreenId]);

  const commitProject = useCallback(
    (updater: (prev: WireframeProject) => WireframeProject, recordHistory = true) => {
      setProject((prev) => {
        const next = updater(prev);
        if (recordHistory) {
          setPast((p) => [...p.slice(-(MAX_HISTORY - 1)), prev]);
          setFuture([]);
        }
        return next;
      });
    },
    [setProject],
  );

  const undo = useCallback(() => {
    setPast((p) => {
      if (p.length === 0) return p;
      const previous = p[p.length - 1];
      setFuture((f) => [project, ...f.slice(0, MAX_HISTORY - 1)]);
      setProject(previous);
      setSelectedIds([]);
      return p.slice(0, -1);
    });
  }, [project, setProject]);

  const redo = useCallback(() => {
    setFuture((f) => {
      if (f.length === 0) return f;
      const next = f[0];
      setPast((p) => [...p.slice(-(MAX_HISTORY - 1)), project]);
      setProject(next);
      setSelectedIds([]);
      return f.slice(1);
    });
  }, [project, setProject]);

  const updateActiveElements = useCallback(
    (updater: (els: WireframeElement[]) => WireframeElement[], recordHistory = true) => {
      if (!activeScreen) return;
      commitProject(
        (prev) => ({
          ...prev,
          screens: prev.screens.map((s) =>
            s.id === activeScreen.id ? { ...s, elements: updater(s.elements) } : s,
          ),
        }),
        recordHistory,
      );
    },
    [activeScreen, commitProject],
  );

  const addComponent = useCallback(
    (type: WireframeComponentType, x?: number, y?: number) => {
      const frame = DEVICE_FRAMES[project.device];
      const count = activeScreen?.elements.length ?? 0;
      const defaultX = x ?? 16 + ((count * 8) % 48);
      const defaultY = y ?? 72 + ((count * 24) % Math.max(120, frame.h - 200));
      const el = createElement(type, defaultX, defaultY, nextId('el'), frame.w);
      updateActiveElements((els) => [...els, el], true);
      setSelectedIds([el.id]);
      setStatusMsg(`أُضيف مكون «${el.text}» إلى الشاشة.`);
    },
    [project.device, activeScreen, updateActiveElements],
  );

  const patchElement = useCallback(
    (id: string, patch: Partial<WireframeElement>) => {
      updateActiveElements(
        (els) => els.map((e) => (e.id === id ? { ...e, ...patch } : e)),
        true,
      );
    },
    [updateActiveElements],
  );

  const nudgeSelected = useCallback(
    (dx: number, dy: number) => {
      if (selectedIds.length === 0) return;
      updateActiveElements(
        (els) =>
          els.map((e) =>
            selectedIds.includes(e.id) && !e.locked ? { ...e, x: e.x + dx, y: e.y + dy } : e,
          ),
        true,
      );
    },
    [selectedIds, updateActiveElements],
  );

  const copySelected = useCallback(() => {
    if (!activeScreen || selectedIds.length === 0) return;
    const picked = activeScreen.elements.filter((e) => selectedIds.includes(e.id));
    setClipboard(picked.map((e) => ({ ...e, items: e.items ? [...e.items] : undefined })));
    setStatusMsg(`نُسخ ${picked.length} عنصر.`);
  }, [activeScreen, selectedIds]);

  const pasteClipboard = useCallback(() => {
    if (clipboard.length === 0) return;
    const clones = clipboard.map((e) => ({
      ...e,
      id: nextId('el'),
      x: e.x + 16,
      y: e.y + 16,
      locked: false,
      items: e.items ? [...e.items] : undefined,
    }));
    updateActiveElements((els) => [...els, ...clones], true);
    setSelectedIds(clones.map((c) => c.id));
    setStatusMsg(`لُصق ${clones.length} عنصر.`);
  }, [clipboard, updateActiveElements]);

  const duplicateSelected = useCallback(() => {
    if (!activeScreen || selectedIds.length === 0) return;
    const clones = activeScreen.elements
      .filter((e) => selectedIds.includes(e.id))
      .map((e) => ({
        ...e,
        id: nextId('el'),
        x: e.x + 16,
        y: e.y + 16,
        locked: false,
        items: e.items ? [...e.items] : undefined,
      }));
    updateActiveElements((els) => [...els, ...clones], true);
    setSelectedIds(clones.map((c) => c.id));
  }, [activeScreen, selectedIds, updateActiveElements]);

  const deleteSelected = useCallback(() => {
    if (selectedIds.length === 0) return;
    updateActiveElements((els) => els.filter((e) => !selectedIds.includes(e.id)), true);
    setSelectedIds([]);
  }, [selectedIds, updateActiveElements]);

  // Keyboard shortcuts for design mode (arrow keys, copy/paste, undo/redo, delete)
  useEffect(() => {
    if (viewMode !== 'design') return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return;
      }
      const mod = e.metaKey || e.ctrlKey;
      if (mod && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
        return;
      }
      if (mod && e.key.toLowerCase() === 'c') {
        e.preventDefault();
        copySelected();
        return;
      }
      if (mod && e.key.toLowerCase() === 'v') {
        e.preventDefault();
        pasteClipboard();
        return;
      }
      if (selectedIds.length === 0) return;
      const step = e.shiftKey ? 1 : project.gridSize || 8;
      if (e.key === 'ArrowUp') { e.preventDefault(); nudgeSelected(0, -step); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); nudgeSelected(0, step); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); nudgeSelected(step, 0); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); nudgeSelected(-step, 0); }
      else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); deleteSelected(); }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [viewMode, selectedIds, project.gridSize, nudgeSelected, deleteSelected, copySelected, pasteClipboard, undo, redo]);

  const issues = useMemo(() => review(project), [project]);
  const selectedElements = useMemo(
    () => (activeScreen ? activeScreen.elements.filter((e) => selectedIds.includes(e.id)) : []),
    [activeScreen, selectedIds],
  );

  const handleToggleDir = () => {
    const frameW = DEVICE_FRAMES[project.device].w;
    commitProject((prev) => ({
      ...prev,
      dir: prev.dir === 'rtl' ? 'ltr' : 'rtl',
      screens: prev.screens.map((s) => mirror(s, frameW)),
    }));
    setStatusMsg(project.dir === 'rtl' ? 'تم عكس جميع الشاشات إلى الاتجاه الإنجليزي (LTR).' : 'تم عكس جميع الشاشات إلى الاتجاه العربي (RTL).');
  };

  const handleDeviceChange = (device: DeviceFrame) => {
    const w = DEVICE_FRAMES[device].w;
    commitProject((prev) => ({
      ...prev,
      device,
      screens: prev.screens.map((s) => ({ ...s, width: w })),
    }));
  };

  const handleAddScreen = () => {
    const id = nextId('scr');
    const frameW = DEVICE_FRAMES[project.device].w;
    const num = project.screens.length + 1;
    commitProject((prev) => ({
      ...prev,
      screens: [
        ...prev.screens,
        {
          id,
          name: `شاشة ${num}`,
          width: frameW,
          elements: [
            createElement('topbar', 0, 0, nextId('el'), frameW),
          ],
        },
      ],
    }));
    setActiveScreenId(id);
    setSelectedIds([]);
  };

  const handleDeleteScreen = (id: string) => {
    if (project.screens.length <= 1) return;
    commitProject((prev) => {
      const nextScreens = prev.screens.filter((s) => s.id !== id);
      if (activeScreenId === id && nextScreens[0]) {
        setActiveScreenId(nextScreens[0].id);
      }
      return { ...prev, screens: nextScreens };
    });
    setSelectedIds([]);
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseProject(text);
      if (!parsed) {
        setStatusMsg('تعذّر فتح الملف: صيغة مشروع JSON غير صالحة.');
        return;
      }
      commitProject(() => parsed);
      setActiveScreenId(parsed.screens[0].id);
      setSelectedIds([]);
      setStatusMsg(`تم استيراد المشروع «${parsed.name}» بنجاح.`);
    } catch {
      setStatusMsg('تعذّرت قراءة الملف المختار.');
    }
  };

  const handleExportJson = () => {
    downloadText(JSON.stringify(project, null, 2), `wireframe-project.json`, 'application/json');
    setStatusMsg('تم تنزيل ملف المشروع بصيغة JSON.');
  };

  const handleExportPng = async (all: boolean) => {
    if (!activeScreen) return;
    try {
      if (all) await exportAllScreensPng(project);
      else await exportScreenPng(project, activeScreen);
      setStatusMsg(all ? 'تم تصدير جميع الشاشات بصيغة PNG.' : 'تم تصدير الشاشة الحالية بصيغة PNG.');
    } catch {
      setStatusMsg('تعذّر تصدير الصورة.');
    }
  };

  const totalLinks = useMemo(
    () => project.screens.reduce((acc, s) => acc + s.elements.filter((e) => Boolean(e.linkTo)).length, 0),
    [project.screens],
  );

  return (
    <div className="space-y-4">
      {/* Top Workspace Bar */}
      <LabPanel>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <LabChoice
              label="وضع العرض"
              value={viewMode}
              onChange={(m) => {
                setViewMode(m);
                if (m === 'preview' && activeScreen) setNavTrail([activeScreen.id]);
              }}
              options={[
                { id: 'design', label: 'التصميم' },
                { id: 'preview', label: 'عرض تفاعلي' },
                { id: 'flow', label: 'تدفق المستخدم' },
              ]}
            />
            <LabChoice
              label="مقاس الجهاز"
              value={project.device}
              onChange={handleDeviceChange}
              options={[
                { id: 'phone', label: 'هاتف 375' },
                { id: 'tablet', label: 'لوحي 768' },
                { id: 'desktop', label: 'حاسوب 1280' },
              ]}
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <Button type="button" size="sm" variant="outline" onClick={undo} disabled={past.length === 0} title="تراجع (Ctrl+Z)" aria-label="تراجع">
              <Undo2 className="h-4 w-4" />
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={redo} disabled={future.length === 0} title="إعادة (Ctrl+Shift+Z)" aria-label="إعادة">
              <Redo2 className="h-4 w-4" />
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={copySelected} disabled={selectedIds.length === 0} title="نسخ" aria-label="نسخ المحدد">
              <Copy className="h-4 w-4" />
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={pasteClipboard} disabled={clipboard.length === 0} title="لصق" aria-label="لصق">
              <ClipboardPaste className="h-4 w-4" />
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={handleToggleDir} className="gap-1.5">
              <ArrowLeftRight className="h-3.5 w-3.5" />
              <span dir="ltr" className="font-mono text-xs">{project.dir.toUpperCase()}</span>
            </Button>
            <Button
              type="button"
              size="sm"
              variant={showGrid ? 'secondary' : 'outline'}
              onClick={() => setShowGrid((g) => !g)}
              aria-pressed={showGrid}
              title="إظهار أو إخفاء الشبكة"
            >
              <Grid3X3 className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Templates, Fidelity, Palette & Export Row */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-muted-foreground">قالب جاهز:</span>
            {WIREFRAME_TEMPLATES.map((tpl) => (
              <Button
                key={tpl.id}
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  const next = getTemplateProject(tpl.id);
                  commitProject(() => next);
                  setActiveScreenId(next.screens[0].id);
                  setSelectedIds([]);
                  setStatusMsg(`تم تحميل قالب «${tpl.label}».`);
                }}
              >
                {tpl.label}
              </Button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <LabChoice
              label="مستوى الدقة البصرية"
              value={project.style}
              onChange={(style: StyleMode) => commitProject((p) => ({ ...p, style }))}
              options={[
                { id: 'low', label: 'منخفض الدقة (Low-Fi)' },
                { id: 'medium', label: 'متوسط الدقة (Mid-Fi)' },
              ]}
            />
            {project.style === 'medium' && (
              <div className="flex items-center gap-1" role="radiogroup" aria-label="لوحة الألوان للتصميم">
                {WIREFRAME_PALETTES.map((pal) => (
                  <button
                    key={pal.id}
                    type="button"
                    role="radio"
                    aria-checked={project.paletteId === pal.id}
                    aria-label={pal.label}
                    title={pal.label}
                    onClick={() => commitProject((p) => ({ ...p, paletteId: pal.id as WireframePaletteId }))}
                    className={`h-6 w-6 rounded-full border-2 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                      project.paletteId === pal.id ? 'scale-110 border-foreground' : 'border-border'
                    }`}
                    style={{ backgroundColor: pal.primary }}
                  />
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Export & Reset bar */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <Button type="button" size="sm" variant="outline" onClick={() => void handleExportPng(false)} className="gap-1.5">
              <ImageIcon className="h-3.5 w-3.5" /> PNG للشاشة
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={() => void handleExportPng(true)} className="gap-1.5">
              <Download className="h-3.5 w-3.5" /> PNG لكل الشاشات
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={handleExportJson} className="gap-1.5">
              <FileJson className="h-3.5 w-3.5" /> حفظ JSON
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={() => fileInputRef.current?.click()} className="gap-1.5">
              <Upload className="h-3.5 w-3.5" /> فتح JSON
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={(e) => void handleImportJson(e)}
              className="hidden"
              aria-label="اختيار ملف JSON لمشروع مخطط الشاشات"
            />
          </div>

          <div className="flex items-center gap-2">
            {confirmReset ? (
              <div className="flex items-center gap-1.5 rounded-xl border border-destructive/40 bg-destructive/10 px-2.5 py-1 text-xs">
                <span className="font-bold text-destructive">مسح المشروع الحالي؟</span>
                <Button
                  type="button"
                  size="sm"
                  variant="destructive"
                  onClick={() => {
                    const fresh = getTemplateProject('homework');
                    setProject(fresh);
                    setActiveScreenId(fresh.screens[0].id);
                    setSelectedIds([]);
                    setPast([]);
                    setFuture([]);
                    setConfirmReset(false);
                    setStatusMsg('تمت إعادة المشروع إلى البداية.');
                  }}
                >
                  نعم، ابدأ من جديد
                </Button>
                <Button type="button" size="sm" variant="outline" onClick={() => setConfirmReset(false)}>
                  إلغاء
                </Button>
              </div>
            ) : (
              <Button type="button" size="sm" variant="outline" onClick={() => setConfirmReset(true)} className="gap-1.5">
                <RotateCcw className="h-3.5 w-3.5" /> ابدأ من جديد
              </Button>
            )}
          </div>
        </div>

        {statusMsg && (
          <p className="mt-2 text-xs font-bold text-primary" aria-live="polite">
            {statusMsg}
          </p>
        )}
      </LabPanel>

      {/* Screen Tabs Strip */}
      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-border bg-card px-3 py-2">
        <span className="text-xs font-black text-muted-foreground">الشاشات:</span>
        {project.screens.map((scr) => {
          const active = scr.id === activeScreen?.id;
          return (
            <div
              key={scr.id}
              className={`flex items-center gap-1 rounded-xl border px-2 py-1 text-xs font-bold ${
                active ? 'border-primary bg-primary/10 text-primary' : 'border-border bg-background text-foreground'
              }`}
            >
              <button
                type="button"
                onClick={() => {
                  setActiveScreenId(scr.id);
                  setSelectedIds([]);
                }}
                className="px-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {scr.name}
              </button>
              {active && viewMode === 'design' && (
                <input
                  type="text"
                  aria-label="تعديل اسم الشاشة"
                  value={scr.name}
                  onChange={(e) =>
                    commitProject((prev) => ({
                      ...prev,
                      screens: prev.screens.map((s) => (s.id === scr.id ? { ...s, name: e.target.value } : s)),
                    }))
                  }
                  className="w-24 rounded border border-border bg-card px-1.5 py-0.5 text-[11px] font-bold text-foreground"
                />
              )}
              {project.screens.length > 1 && viewMode === 'design' && (
                <button
                  type="button"
                  onClick={() => handleDeleteScreen(scr.id)}
                  aria-label={`حذف الشاشة ${scr.name}`}
                  className="rounded p-0.5 text-muted-foreground hover:text-destructive"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              )}
            </div>
          );
        })}
        {viewMode === 'design' && (
          <Button type="button" size="sm" variant="outline" onClick={handleAddScreen} className="gap-1">
            <Plus className="h-3.5 w-3.5" /> شاشة جديدة
          </Button>
        )}
      </div>

      {/* Main Content Area */}
      {viewMode === 'flow' ? (
        <div className="overflow-hidden rounded-3xl border border-border bg-background shadow-inner">
          <WireframeFlow
            project={project}
            activeScreenId={activeScreen?.id ?? ''}
            onSelectScreen={(id) => {
              setActiveScreenId(id);
              setViewMode('design');
            }}
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,280px)_minmax(0,1fr)_minmax(0,290px)]">
          {/* Left Panel: Component Palette & Layers */}
          {viewMode === 'design' ? (
            <div className="order-2 space-y-4 xl:order-1">
              <WireframePalettePanel onAddComponent={(type) => addComponent(type)} />
              {activeScreen && (
                <WireframeLayersPanel
                  elements={activeScreen.elements}
                  selectedIds={selectedIds}
                  onSelect={(id, multi) =>
                    setSelectedIds((prev) =>
                      multi
                        ? prev.includes(id)
                          ? prev.filter((x) => x !== id)
                          : [...prev, id]
                        : [id],
                    )
                  }
                  onMoveOrder={(id, delta) => {
                    updateActiveElements((els) => {
                      const idx = els.findIndex((e) => e.id === id);
                      const nextIdx = idx + delta;
                      if (idx < 0 || nextIdx < 0 || nextIdx >= els.length) return els;
                      const copy = [...els];
                      const [item] = copy.splice(idx, 1);
                      copy.splice(nextIdx, 0, item);
                      return copy;
                    }, true);
                  }}
                  onToggleLock={(id) =>
                    updateActiveElements(
                      (els) => els.map((e) => (e.id === id ? { ...e, locked: !e.locked } : e)),
                      true,
                    )
                  }
                  onDelete={(id) => {
                    updateActiveElements((els) => els.filter((e) => e.id !== id), true);
                    setSelectedIds((prev) => prev.filter((x) => x !== id));
                  }}
                />
              )}
            </div>
          ) : (
            <div className="order-2 space-y-4 xl:order-1">
              <LabPanel title="العرض التفاعلي (Prototype)">
                <div className="space-y-3 text-xs text-muted-foreground">
                  <p className="leading-relaxed">
                    اضغط على أي زر أو بطاقة مرتبطة داخل الشاشة للانتقال إلى الشاشة التالية كما يفعل المستخدم الحقيقي.
                  </p>
                  <label className="flex items-center gap-2 font-bold text-foreground">
                    <input
                      type="checkbox"
                      checked={showHotspots}
                      onChange={(e) => setShowHotspots(e.target.checked)}
                      className="h-4 w-4 accent-primary"
                    />
                    إبراز المناطق التفاعلية المرتبطة
                  </label>
                  {navTrail.length > 1 && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        const prevTrail = navTrail.slice(0, -1);
                        setNavTrail(prevTrail);
                        setActiveScreenId(prevTrail[prevTrail.length - 1]);
                      }}
                    >
                      رجوع إلى الشاشة السابقة
                    </Button>
                  )}
                  <Button type="button" size="sm" onClick={() => setViewMode('design')} className="w-full gap-1.5">
                    <Pencil className="h-3.5 w-3.5" /> العودة إلى التعديل
                  </Button>
                </div>
              </LabPanel>
            </div>
          )}

          {/* Center Stage */}
          <div className="order-1 overflow-hidden rounded-3xl border border-border bg-background shadow-inner xl:order-2">
            {activeScreen && (
              <WireframeStage
                project={project}
                screen={activeScreen}
                selectedIds={selectedIds}
                interactiveMode={viewMode === 'preview'}
                showHotspots={showHotspots}
                showGrid={showGrid}
                onSelectIds={setSelectedIds}
                onUpdateElements={updateActiveElements}
                onNavigateScreen={(targetId) => {
                  if (project.screens.some((s) => s.id === targetId)) {
                    setActiveScreenId(targetId);
                    setNavTrail((t) => [...t, targetId]);
                  }
                }}
                onDropNewComponent={(type, x, y) => addComponent(type, x, y)}
              />
            )}
          </div>

          {/* Right Panel: Inspector & Usability Review */}
          <div className="order-3 space-y-4">
            {viewMode === 'design' && (
              <WireframeInspectorPanel
                selected={selectedElements}
                screens={project.screens}
                activeScreenId={activeScreen?.id ?? ''}
                onPatchElement={patchElement}
                onDuplicateSelected={duplicateSelected}
                onDeleteSelected={deleteSelected}
                onNudgeSelected={nudgeSelected}
              />
            )}
            <WireframeReviewPanel
              issues={issues}
              onJumpToIssue={(screenId, elementId) => {
                setViewMode('design');
                setActiveScreenId(screenId);
                setSelectedIds(elementId ? [elementId] : []);
              }}
            />
          </div>
        </div>
      )}

      {/* Summary Readouts */}
      <LabReadouts
        items={[
          { label: 'عدد الشاشات', value: String(project.screens.length) },
          { label: 'عناصر الشاشة الحالية', value: String(activeScreen?.elements.length ?? 0), tone: 'gold' },
          { label: 'الروابط بين الشاشات', value: String(totalLinks), tone: 'success' },
          { label: 'ملاحظات المراجعة', value: String(issues.length), tone: issues.length === 0 ? 'success' : 'warning' },
        ]}
      />

      <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1"><Eye className="h-3.5 w-3.5" /> جرّب العرض التفاعلي قبل التصدير للتأكد من عدم وجود شاشات مسدودة.</span>
        <span className="inline-flex items-center gap-1"><GitBranch className="h-3.5 w-3.5" /> راجع خريطة تدفق المستخدم للتحقق من مسار التنقل الكامل.</span>
      </div>
    </div>
  );
};

export default WireframeLab;
