import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  BookMarked,
  Download,
  Edit3,
  FolderPlus,
  HardDrive,
  LayoutGrid,
  List,
  Plus,
  Printer,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabPanel, LabReadouts } from '@/features/science-lab/LabKit';
import { downloadText } from '../shared/download';
import { useStored } from '../shared/useStored';
import { deleteImage, getImages, saveImage } from './sketchbook-db';
import {
  ENTRY_TYPES,
  STAGES,
  type SketchbookBackup,
  type SketchbookEntry,
  type SketchbookProject,
  type SketchbookStage,
  type SketchbookStore,
  TEACHER_CHECKLIST,
  bibliography,
  createStarterProject,
  missing,
  parseBackup,
  parseStore,
  progress,
} from './sketchbook-model';
import { SketchbookEntryForm } from './SketchbookEntryForm';
import {
  SketchSvgPreview,
  SketchbookMoodboard,
  SketchbookPrintView,
  SketchbookReflectionQuiz,
} from './SketchbookBoardAndPrint';

const SketchbookLab: React.FC = () => {
  const [store, setStore] = useStored<SketchbookStore>(
    'sketchbook',
    () => {
      const first = createStarterProject();
      return { activeProjectId: first.id, projects: [first] };
    },
    parseStore,
  );

  const [view, setView] = useState<'timeline' | 'board'>('timeline');
  const [stageFilter, setStageFilter] = useState<'all' | SketchbookStage>('all');
  const [tagFilter, setTagFilter] = useState<string>('all');
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<SketchbookEntry | null>(null);
  const [images, setImages] = useState<Record<string, string>>({});
  const [newProjName, setNewProjName] = useState('');
  const [showNewProj, setShowNewProj] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [confirmDeleteProj, setConfirmDeleteProj] = useState(false);
  const [notice, setNotice] = useState('');

  const project =
    store.projects.find((p) => p.id === store.activeProjectId) ?? store.projects[0];

  // Load IndexedDB pictures for the active project
  const imageIdsKey = project.entries
    .map((e) => e.imageId)
    .filter((id): id is string => Boolean(id))
    .join(',');

  useEffect(() => {
    let active = true;
    const ids = imageIdsKey ? imageIdsKey.split(',') : [];
    if (ids.length === 0) {
      setImages({});
      return;
    }
    getImages(ids).then((loaded) => {
      if (active) setImages(loaded);
    });
    return () => {
      active = false;
    };
  }, [imageIdsKey, project.id]);

  const updateProject = (updater: (p: SketchbookProject) => SketchbookProject) => {
    setStore((prev) => ({
      ...prev,
      projects: prev.projects.map((p) => (p.id === project.id ? updater(p) : p)),
    }));
  };

  const prog = useMemo(() => progress(project), [project]);
  const missingList = useMemo(() => missing(project), [project]);
  const bibList = useMemo(() => bibliography(project), [project]);

  const allTags = useMemo(() => {
    const s = new Set<string>();
    project.entries.forEach((e) => e.tags.forEach((t) => s.add(t)));
    return Array.from(s);
  }, [project.entries]);

  const visibleEntries = useMemo(() => {
    return project.entries
      .filter((e) => (stageFilter === 'all' ? true : e.stage === stageFilter))
      .filter((e) => (tagFilter === 'all' ? true : e.tags.includes(tagFilter)))
      .slice()
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [project.entries, stageFilter, tagFilter]);

  const handleSaveEntry = (entry: SketchbookEntry, newImageDataUrl?: string) => {
    if (entry.imageId && newImageDataUrl) {
      setImages((prev) => ({ ...prev, [entry.imageId!]: newImageDataUrl }));
    }
    updateProject((p) => {
      const exists = p.entries.some((e) => e.id === entry.id);
      return {
        ...p,
        entries: exists ? p.entries.map((e) => (e.id === entry.id ? entry : e)) : [entry, ...p.entries],
      };
    });
    setAdding(false);
    setEditing(null);
    setNotice('تم حفظ الإدخال في دفتر الفنان.');
  };

  const handleDeleteEntry = async (entry: SketchbookEntry) => {
    if (entry.imageId) await deleteImage(entry.imageId);
    updateProject((p) => ({ ...p, entries: p.entries.filter((e) => e.id !== entry.id) }));
    setNotice('تم حذف الإدخال.');
  };

  const exportBackupJson = async () => {
    const ids = project.entries.map((e) => e.imageId).filter((id): id is string => Boolean(id));
    const imgMap = await getImages(ids);
    const backup: SketchbookBackup = { version: 1, project, images: imgMap };
    downloadText(JSON.stringify(backup, null, 2), `sketchbook-${project.title.slice(0, 24)}.json`, 'application/json');
    setNotice('تم تنزيل نسخة احتياطية كاملة (بما فيها الصور) بصيغة JSON.');
  };

  const importBackupFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 20 * 1024 * 1024) {
      setNotice('حجم ملف النسخة الاحتياطية كبير جدا.');
      return;
    }
    try {
      const text = await file.text();
      const parsed = parseBackup(JSON.parse(text));
      if (!parsed) {
        setNotice('ملف النسخة الاحتياطية غير صالح أو تالف.');
        return;
      }
      // Restore images into IndexedDB
      for (const [id, dataUrl] of Object.entries(parsed.images)) {
        await saveImage(id, dataUrl);
      }
      const importedProject: SketchbookProject = {
        ...parsed.project,
        id: `proj-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      };
      setStore((prev) => ({
        activeProjectId: importedProject.id,
        projects: [importedProject, ...prev.projects],
      }));
      setImages(parsed.images);
      setNotice(`تم استيراد مشروع «${importedProject.title}» مع صوره بنجاح.`);
    } catch {
      setNotice('تعذّر قراءة ملف النسخة الاحتياطية.');
    }
  };

  const currentGuide = STAGES.find((s) => s.id === (stageFilter === 'all' ? 'brief' : stageFilter)) ?? STAGES[0];

  return (
    <div className="space-y-5">
      <style>{`
        @media print {
          body * { visibility: hidden; }
          .sketchbook-print-area, .sketchbook-print-area * { visibility: visible; }
          .sketchbook-print-area { position: absolute; inset: 0; padding: 12mm; background: white; color: black; }
          .sketchbook-print-card { break-inside: avoid; }
        }
      `}</style>

      {/* Local-only storage disclaimer & backup recommendation */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-warning/50 bg-warning/10 px-4 py-3 text-xs print:hidden">
        <div className="flex items-start gap-2 font-bold text-foreground">
          <HardDrive className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
          <span>
            تنبيه مهم: يُحفظ دفترك وصوره محليا داخل هذا المتصفح فقط ولا يُرفع إلى أي خادم. نزّل «نسخة احتياطية (JSON)» بانتظام لفتح عملك على جهاز آخر أو حفظه من المسح.
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <Button type="button" size="sm" variant="outline" onClick={exportBackupJson} className="gap-1.5">
            <Download className="h-3.5 w-3.5" />
            نسخة احتياطية JSON
          </Button>
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-border bg-card px-3 py-1.5 text-xs font-bold text-foreground hover:bg-muted">
            <Upload className="h-3.5 w-3.5" />
            استيراد نسخة
            <input type="file" accept="application/json" onChange={importBackupFile} className="sr-only" />
          </label>
          <Button type="button" size="sm" onClick={() => window.print()} className="gap-1.5">
            <Printer className="h-3.5 w-3.5" />
            طباعة الملف
          </Button>
        </div>
      </div>

      {/* Project switcher bar */}
      <LabPanel title="مشاريعي في دفتر الفنان" className="print:hidden">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="sbk-proj-select" className="text-xs font-bold text-muted-foreground">
              المشروع الحالي
            </label>
            <select
              id="sbk-proj-select"
              value={project.id}
              onChange={(e) => {
                setStore((prev) => ({ ...prev, activeProjectId: e.target.value }));
                setStageFilter('all');
                setTagFilter('all');
                setAdding(false);
                setEditing(null);
              }}
              className="rounded-xl border border-border bg-background px-3 py-1.5 text-xs font-black text-foreground"
            >
              {store.projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title} ({p.entries.length} إدخال)
                </option>
              ))}
            </select>

            <Button type="button" size="sm" variant="outline" onClick={() => setShowNewProj((v) => !v)} className="gap-1">
              <FolderPlus className="h-3.5 w-3.5" />
              مشروع جديد
            </Button>

            {store.projects.length > 1 && !confirmDeleteProj && (
              <Button type="button" size="sm" variant="ghost" onClick={() => setConfirmDeleteProj(true)} className="text-destructive">
                حذف المشروع
              </Button>
            )}
            {confirmDeleteProj && (
              <div className="flex items-center gap-1.5 rounded-xl border border-destructive/40 bg-destructive/10 px-2.5 py-1 text-xs">
                <span className="font-bold">حذف «{project.title}»؟</span>
                <Button
                  type="button"
                  size="sm"
                  variant="destructive"
                  onClick={() => {
                    setStore((prev) => {
                      const remaining = prev.projects.filter((p) => p.id !== project.id);
                      const fallback = remaining.length > 0 ? remaining : [createStarterProject()];
                      return { activeProjectId: fallback[0].id, projects: fallback };
                    });
                    setConfirmDeleteProj(false);
                  }}
                >
                  تأكيد
                </Button>
                <Button type="button" size="sm" variant="outline" onClick={() => setConfirmDeleteProj(false)}>
                  إلغاء
                </Button>
              </div>
            )}
          </div>

          {showNewProj && (
            <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-border bg-background p-2.5">
              <input
                type="text"
                aria-label="اسم المشروع الجديد"
                value={newProjName}
                onChange={(e) => setNewProjName(e.target.value)}
                placeholder="اسم المشروع الجديد..."
                className="min-w-0 flex-1 rounded-xl border border-border bg-card px-3 py-1.5 text-xs font-bold text-foreground"
              />
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  const created = createStarterProject(newProjName.trim() || `مشروع فني ${store.projects.length + 1}`);
                  setStore((prev) => ({ activeProjectId: created.id, projects: [created, ...prev.projects] }));
                  setNewProjName('');
                  setShowNewProj(false);
                  setNotice(`تم إنشاء مشروع «${created.title}».`);
                }}
              >
                إنشاء
              </Button>
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex items-center gap-2">
              <label htmlFor="proj-title-edit" className="shrink-0 text-xs font-bold text-muted-foreground">
                العنوان
              </label>
              <input
                id="proj-title-edit"
                type="text"
                value={project.title}
                onChange={(e) => updateProject((p) => ({ ...p, title: e.target.value }))}
                className="min-w-0 flex-1 rounded-xl border border-border bg-background px-3 py-1.5 text-xs font-bold text-foreground"
              />
            </div>
            <div className="flex items-center gap-2">
              <label htmlFor="proj-theme-edit" className="shrink-0 text-xs font-bold text-muted-foreground">
                الموضوع / الفكرة
              </label>
              <input
                id="proj-theme-edit"
                type="text"
                value={project.theme}
                onChange={(e) => updateProject((p) => ({ ...p, theme: e.target.value }))}
                className="min-w-0 flex-1 rounded-xl border border-border bg-background px-3 py-1.5 text-xs text-foreground"
              />
            </div>
          </div>
        </div>
      </LabPanel>

      {/* Progress & Controls */}
      <div className="space-y-4 print:hidden">
        <LabReadouts
          items={[
            { label: 'المراحل المغطاة', value: `${prog.completedStages}/${prog.totalStages}` },
            { label: 'نسبة التغطية', value: `${prog.percent}%`, tone: 'success' },
            { label: 'إجمالي الإدخالات', value: String(project.entries.length), tone: 'gold' },
            { label: 'ملاحظات النواقص', value: String(missingList.length), tone: missingList.length > 0 ? 'warning' : 'success' },
          ]}
        />

        {/* Stage strip & View toggle */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-3xl border border-border bg-card p-3 shadow-sm">
          <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="تصفية حسب مراحل التصميم">
            <button
              type="button"
              role="tab"
              aria-selected={stageFilter === 'all'}
              onClick={() => setStageFilter('all')}
              className={`rounded-full border px-3 py-1 text-xs font-bold ${
                stageFilter === 'all' ? 'border-transparent bg-primary text-primary-foreground' : 'border-border bg-background text-muted-foreground'
              }`}
            >
              الكل ({project.entries.length})
            </button>
            {STAGES.map((st) => (
              <button
                key={st.id}
                type="button"
                role="tab"
                aria-selected={stageFilter === st.id}
                onClick={() => setStageFilter(st.id)}
                className={`rounded-full border px-3 py-1 text-xs font-bold ${
                  stageFilter === st.id ? 'border-transparent bg-primary text-primary-foreground' : 'border-border bg-background text-muted-foreground'
                }`}
              >
                {st.name} ({prog.byStage[st.id]})
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <Button type="button" size="sm" onClick={() => { setEditing(null); setAdding(true); }} className="gap-1">
              <Plus className="h-3.5 w-3.5" />
              توثيق جديد
            </Button>
            <Button
              type="button"
              size="sm"
              variant={view === 'timeline' ? 'secondary' : 'outline'}
              onClick={() => setView('timeline')}
              className="gap-1"
            >
              <List className="h-3.5 w-3.5" />
              الخط الزمني
            </Button>
            <Button
              type="button"
              size="sm"
              variant={view === 'board' ? 'secondary' : 'outline'}
              onClick={() => setView('board')}
              className="gap-1"
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              لوحة الإلهام
            </Button>
          </div>
        </div>

        {notice && (
          <div aria-live="polite" className="rounded-2xl border border-border bg-accent/40 px-4 py-2 text-xs font-bold text-accent-foreground">
            {notice}
          </div>
        )}

        {(adding || editing) && (
          <SketchbookEntryForm
            initialStage={stageFilter === 'all' ? 'research' : stageFilter}
            editingEntry={editing}
            existingImage={editing?.imageId ? images[editing.imageId] : undefined}
            onSave={handleSaveEntry}
            onCancel={() => {
              setAdding(false);
              setEditing(null);
            }}
          />
        )}

        {/* Main Content: Timeline or Moodboard */}
        {view === 'board' ? (
          <SketchbookMoodboard
            entries={visibleEntries}
            images={images}
            onMoveEntry={(id, boardPos) =>
              updateProject((p) => ({
                ...p,
                entries: p.entries.map((e) => (e.id === id ? { ...e, boardPos } : e)),
              }))
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.5fr_1fr]">
            {/* Timeline entries */}
            <div className="space-y-3">
              {allTags.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  <span className="font-bold text-muted-foreground">تصفية بالوسم:</span>
                  <button
                    type="button"
                    onClick={() => setTagFilter('all')}
                    className={`rounded-full px-2.5 py-0.5 font-bold ${tagFilter === 'all' ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}
                  >
                    الكل
                  </button>
                  {allTags.map((tg) => (
                    <button
                      key={tg}
                      type="button"
                      onClick={() => setTagFilter(tg)}
                      className={`rounded-full px-2.5 py-0.5 font-bold ${tagFilter === tg ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}
                    >
                      #{tg}
                    </button>
                  ))}
                </div>
              )}

              {visibleEntries.length === 0 ? (
                <LabPanel>
                  <p className="text-xs text-muted-foreground">
                    لا توجد إدخالات في هذا القسم بعد. اضغط «توثيق جديد» لإضافة ملاحظة أو صورة أو تجربة.
                  </p>
                </LabPanel>
              ) : (
                visibleEntries.map((entry) => {
                  const st = STAGES.find((s) => s.id === entry.stage);
                  const tp = ENTRY_TYPES.find((t) => t.id === entry.type);
                  const img = entry.imageId ? images[entry.imageId] : undefined;
                  return (
                    <article key={entry.id} className="space-y-2.5 rounded-3xl border border-border bg-card p-4 shadow-sm">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
                            <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-primary">{st?.name}</span>
                            <span className="rounded-full bg-muted px-2.5 py-0.5 text-muted-foreground">{tp?.name}</span>
                            <span className="font-mono text-muted-foreground" dir="ltr">{entry.date}</span>
                          </div>
                          <h3 className="text-sm font-black text-foreground">{entry.title}</h3>
                        </div>
                        <div className="flex gap-1">
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            aria-label={`تعديل ${entry.title}`}
                            onClick={() => {
                              setEditing(entry);
                              setAdding(false);
                            }}
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            aria-label={`حذف ${entry.title}`}
                            onClick={() => handleDeleteEntry(entry)}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </div>

                      {img && <img src={img} alt={entry.title} className="max-h-64 rounded-2xl border border-border object-contain" />}
                      {entry.type === 'sketch' && <SketchSvgPreview strokes={entry.strokes} />}
                      {entry.type === 'palette' && entry.colors && (
                        <div className="flex flex-wrap gap-1.5">
                          {entry.colors.map((c, idx) => (
                            <div key={`${c}-${idx}`} className="flex items-center gap-1.5 rounded-xl border border-border bg-background px-2 py-1 text-[11px]">
                              <span className="h-4 w-4 rounded" style={{ backgroundColor: c }} />
                              <code className="font-mono" dir="ltr">{c}</code>
                            </div>
                          ))}
                        </div>
                      )}

                      {entry.type === 'material' && (
                        <div className="grid grid-cols-1 gap-2 rounded-2xl bg-background p-3 text-xs sm:grid-cols-2">
                          {entry.material && <div><strong>الخامة:</strong> {entry.material}</div>}
                          {entry.method && <div><strong>الطريقة:</strong> {entry.method}</div>}
                          {entry.result && <div><strong>النتيجة:</strong> {entry.result}</div>}
                          {entry.nextStep && <div><strong>التالي:</strong> {entry.nextStep}</div>}
                        </div>
                      )}

                      {entry.type === 'artist' && (
                        <div className="space-y-1 rounded-2xl bg-background p-3 text-xs">
                          <div><strong>الفنان:</strong> {entry.artistName} — {entry.artworkTitle} {entry.year}</div>
                          {entry.analysis && <div><strong>التحليل:</strong> {entry.analysis}</div>}
                          {entry.influence && <div><strong>الأثر في مشروعي:</strong> {entry.influence}</div>}
                        </div>
                      )}

                      {(entry.type === 'feedback' || entry.type === 'reflection') && (
                        <div className="space-y-1 rounded-2xl bg-background p-3 text-xs">
                          {entry.reviewer && <div><strong>المُقيّم:</strong> {entry.reviewer}</div>}
                          {entry.strengths && <div><strong>نقاط القوة:</strong> {entry.strengths}</div>}
                          {entry.weaknesses && <div><strong>نقاط الضعف:</strong> {entry.weaknesses}</div>}
                          {entry.improvements && <div><strong>مقترحات التحسين:</strong> {entry.improvements}</div>}
                          {entry.actionTaken && <div><strong>الإجراء المتّخذ:</strong> {entry.actionTaken}</div>}
                        </div>
                      )}

                      {entry.body && <p className="whitespace-pre-wrap text-xs leading-relaxed text-foreground">{entry.body}</p>}

                      {entry.type === 'picture' && (
                        <div className="text-[11px] text-muted-foreground">
                          {entry.isOwnWork ? (
                            <span className="font-bold text-success">عمل شخصي للطالب</span>
                          ) : (
                            <span>
                              المؤلف: <strong>{entry.author || 'غير مذكور'}</strong> · المصدر: <strong>{entry.source || 'غير مذكور'}</strong>
                            </span>
                          )}
                        </div>
                      )}

                      {entry.tags.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {entry.tags.map((tg) => (
                            <span key={tg} className="rounded-full bg-accent px-2 py-0.5 text-[10px] font-bold text-accent-foreground">
                              #{tg}
                            </span>
                          ))}
                        </div>
                      )}
                    </article>
                  );
                })
              )}
            </div>

            {/* Right sidebar: Guiding Questions, Missing Items, Bibliography, Teacher Checklist */}
            <div className="space-y-4">
              <LabPanel title={`أسئلة مرحلة «${currentGuide.name}»`}>
                <ul className="space-y-1.5 text-xs leading-relaxed text-muted-foreground">
                  <li><strong className="text-foreground">1. صف (Describe):</strong> {currentGuide.prompts.describe}</li>
                  <li><strong className="text-foreground">2. اشرح (Explain):</strong> {currentGuide.prompts.explain}</li>
                  <li><strong className="text-foreground">3. حلّل (Analyse):</strong> {currentGuide.prompts.analyse}</li>
                  <li><strong className="text-foreground">4. قيّم (Evaluate):</strong> {currentGuide.prompts.evaluate}</li>
                </ul>
              </LabPanel>

              <LabPanel title="فحص النواقص (تذكير ذاتي)">
                {missingList.length === 0 ? (
                  <p className="text-xs font-bold text-success">رائع! كل المراحل السبع مغطاة والصور المرجعية موثقة.</p>
                ) : (
                  <ul className="space-y-1.5 text-xs text-foreground">
                    {missingList.map((m) => (
                      <li key={m} className="flex items-start gap-1.5 rounded-xl border border-warning/40 bg-warning/10 p-2">
                        <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-warning" />
                        <span>{m}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </LabPanel>

              <LabPanel title="قائمة المراجع (Bibliography)">
                {bibList.length === 0 ? (
                  <p className="text-xs text-muted-foreground">ستظهر هنا المصادر تلقائيا عند إضافة صور مرجعية أو دراسات فنانين.</p>
                ) : (
                  <ol className="list-decimal space-y-1.5 ps-4 text-xs leading-relaxed text-foreground">
                    {bibList.map((b) => (
                      <li key={b}>{b}</li>
                    ))}
                  </ol>
                )}
              </LabPanel>

              <LabPanel title="قائمة مراجعة لمناقشتها مع المعلم">
                <p className="mb-2 text-[11px] font-bold text-muted-foreground">
                  <BookMarked className="me-1 inline h-3.5 w-3.5 text-gold" />
                  هذه القائمة أداة تنظيمية للمناقشة مع معلمك وليست معايير تقييم رسمية لـ BTEC.
                </p>
                <div className="space-y-2">
                  {TEACHER_CHECKLIST.map((item) => {
                    const checked = project.checklistDone.includes(item.id);
                    return (
                      <label key={item.id} className="flex items-start gap-2 text-xs text-foreground">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            updateProject((p) => ({
                              ...p,
                              checklistDone: checked
                                ? p.checklistDone.filter((x) => x !== item.id)
                                : [...p.checklistDone, item.id],
                            }))
                          }
                          className="mt-0.5 h-4 w-4 accent-primary"
                        />
                        <span className={checked ? 'line-through text-muted-foreground' : ''}>{item.text}</span>
                      </label>
                    );
                  })}
                </div>

                {/* Reset with inline confirmation */}
                <div className="mt-4 border-t border-border pt-3">
                  {!confirmReset ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => setConfirmReset(true)}
                      className="w-full gap-1.5 text-destructive hover:text-destructive"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      ابدأ من جديد (مسح هذا المشروع)
                    </Button>
                  ) : (
                    <div className="space-y-2 rounded-xl border border-destructive/40 bg-destructive/10 p-2.5 text-xs">
                      <p className="font-bold text-foreground">هل تريد مسح كل إدخالات المشروع الحالي؟</p>
                      <div className="flex gap-2">
                        <Button
                          type="button"
                          size="sm"
                          variant="destructive"
                          onClick={() => {
                            const fresh = createStarterProject(project.title, project.theme);
                            updateProject(() => ({ ...fresh, id: project.id }));
                            setConfirmReset(false);
                            setNotice('تم تصفير المشروع الحالي.');
                          }}
                        >
                          نعم، ابدأ من جديد
                        </Button>
                        <Button type="button" size="sm" variant="outline" onClick={() => setConfirmReset(false)}>
                          إلغاء
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              </LabPanel>
            </div>
          </div>
        )}

        <SketchbookReflectionQuiz />
      </div>

      <SketchbookPrintView project={project} images={images} />
    </div>
  );
};

export default SketchbookLab;
