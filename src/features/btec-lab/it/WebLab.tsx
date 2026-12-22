import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  Lightbulb,
  Play,
  RotateCcw,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabChoice, LabPanel, LabReadouts } from '@/features/science-lab/LabKit';
import { useToolPractice } from '@/features/science-lab/toolPracticeContext';
import { cn } from '@/lib/utils';
import { downloadText } from '../shared/download';
import { useStored } from '../shared/useStored';
import {
  auditPage,
  buildExportHtml,
  buildPreviewDocument,
  checkPage,
  normalizeHtmlForAudit,
  type WebCheckResult,
} from './web-check';
import { STARTER_PROJECTS, WEB_LESSONS, type WebCodeBundle } from './web-lessons';
import {
  WebAuditAndCheckPanels,
  WebPreviewAndConsole,
  type ConsoleEntry,
  type DeviceWidth,
} from './web-panels';

type WebMode = 'lessons' | 'projects';
type EditorTab = 'html' | 'css' | 'js';

interface StoredWebState {
  mode: WebMode;
  lessonIdx: number;
  projectId: string;
  lessonCode: Record<string, WebCodeBundle>;
  projectCode: Record<string, WebCodeBundle>;
  completed: string[];
}

const DEFAULT_WEB_STATE: StoredWebState = {
  mode: 'lessons',
  lessonIdx: 0,
  projectId: STARTER_PROJECTS[0].id,
  lessonCode: {},
  projectCode: {},
  completed: [],
};

function isBundle(v: unknown): v is WebCodeBundle {
  if (!v || typeof v !== 'object') return false;
  const o = v as Record<string, unknown>;
  return (
    typeof o.html === 'string' &&
    typeof o.css === 'string' &&
    typeof o.js === 'string' &&
    o.html.length + o.css.length + o.js.length <= 45_000
  );
}

function parseStoredWeb(raw: unknown): StoredWebState | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const mode: WebMode = r.mode === 'projects' ? 'projects' : 'lessons';
  const lessonIdx =
    typeof r.lessonIdx === 'number' && r.lessonIdx >= 0 && r.lessonIdx < WEB_LESSONS.length
      ? Math.floor(r.lessonIdx)
      : 0;
  const projectId =
    typeof r.projectId === 'string' && STARTER_PROJECTS.some((p) => p.id === r.projectId)
      ? r.projectId
      : STARTER_PROJECTS[0].id;
  const lessonCode: Record<string, WebCodeBundle> = {};
  if (r.lessonCode && typeof r.lessonCode === 'object') {
    for (const [k, v] of Object.entries(r.lessonCode as Record<string, unknown>)) {
      if (isBundle(v)) lessonCode[k] = v;
    }
  }
  const projectCode: Record<string, WebCodeBundle> = {};
  if (r.projectCode && typeof r.projectCode === 'object') {
    for (const [k, v] of Object.entries(r.projectCode as Record<string, unknown>)) {
      if (isBundle(v)) projectCode[k] = v;
    }
  }
  const completed = Array.isArray(r.completed)
    ? r.completed.filter((id): id is string => typeof id === 'string')
    : [];
  return { mode, lessonIdx, projectId, lessonCode, projectCode, completed };
}

const WebLab: React.FC = () => {
  const practice = useToolPractice();
  const [state, setState] = useStored<StoredWebState>('web', DEFAULT_WEB_STATE, parseStoredWeb);

  const [tab, setTab] = useState<EditorTab>('html');
  const [device, setDevice] = useState<DeviceWidth>('desktop');
  const [showHint, setShowHint] = useState(false);
  const [showSolution, setShowSolution] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [checkResults, setCheckResults] = useState<WebCheckResult[] | null>(null);
  const [consoleLogs, setConsoleLogs] = useState<ConsoleEntry[]>([]);
  const [runSeq, setRunSeq] = useState(1);
  const [escapeArmed, setEscapeArmed] = useState(false);

  const iframeRef = useRef<HTMLIFrameElement>(null);
  const editorRef = useRef<HTMLTextAreaElement>(null);
  const logSeqRef = useRef(0);
  const channelId = useId();
  const editorId = useId();
  const lessonSelectId = useId();

  const lesson = WEB_LESSONS[state.lessonIdx] ?? WEB_LESSONS[0];
  const project = STARTER_PROJECTS.find((p) => p.id === state.projectId) ?? STARTER_PROJECTS[0];
  const completedSet = useMemo(() => new Set(state.completed), [state.completed]);

  const activeBundle: WebCodeBundle =
    state.mode === 'lessons'
      ? (state.lessonCode[lesson.id] ?? lesson.starter)
      : (state.projectCode[project.id] ?? project.code);

  const [debouncedBundle, setDebouncedBundle] = useState<WebCodeBundle>(activeBundle);

  // 500 ms debounce before updating live preview
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedBundle(activeBundle);
      setConsoleLogs([]);
    }, 500);
    return () => window.clearTimeout(timer);
  }, [activeBundle]);

  // Listen to postMessage ONLY from this iframe's window
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (!iframeRef.current || event.source !== iframeRef.current.contentWindow) return;
      const data = event.data as Record<string, unknown> | null;
      if (!data || data.__btecWebConsole !== true || data.channel !== channelId) return;
      const rawLevel = data.level;
      const level: ConsoleEntry['level'] =
        rawLevel === 'info' || rawLevel === 'warn' || rawLevel === 'error' ? rawLevel : 'log';
      const text = typeof data.text === 'string' ? data.text : String(data.text ?? '');
      setConsoleLogs((prev) => {
        if (prev.length >= 100) return prev;
        logSeqRef.current += 1;
        return [...prev, { id: logSeqRef.current, level, text }];
      });
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [channelId]);

  const setActiveBundle = (next: WebCodeBundle) => {
    if (state.mode === 'lessons') {
      setState((prev) => ({
        ...prev,
        lessonCode: { ...prev.lessonCode, [lesson.id]: next },
      }));
    } else {
      setState((prev) => ({
        ...prev,
        projectCode: { ...prev.projectCode, [project.id]: next },
      }));
    }
  };

  const updateCurrentTab = (val: string) => {
    setActiveBundle({ ...activeBundle, [tab]: val });
  };

  const parsedDoc = useMemo(() => {
    const parser = new DOMParser();
    return parser.parseFromString(normalizeHtmlForAudit(activeBundle.html), 'text/html');
  }, [activeBundle.html]);

  const auditIssues = useMemo(() => auditPage(parsedDoc), [parsedDoc]);
  const errorCount = auditIssues.filter((i) => i.level === 'error').length;
  const warningCount = auditIssues.filter((i) => i.level === 'warning').length;

  const previewDoc = useMemo(
    () => buildPreviewDocument(debouncedBundle.html, debouncedBundle.css, debouncedBundle.js, channelId),
    [debouncedBundle, channelId],
  );

  const handleRunNow = () => {
    setDebouncedBundle(activeBundle);
    setConsoleLogs([]);
    setRunSeq((n) => n + 1);
  };

  const handleCheck = () => {
    if (state.mode !== 'lessons') return;
    const res = checkPage(parsedDoc, activeBundle.css, activeBundle.js, lesson.rules);
    setCheckResults(res);
    const passed = res.length > 0 && res.every((r) => r.ok);
    practice.attempt(lesson.id, passed);
    if (passed && !completedSet.has(lesson.id)) {
      setState((prev) => ({
        ...prev,
        completed: prev.completed.includes(lesson.id) ? prev.completed : [...prev.completed, lesson.id],
      }));
    }
  };

  const selectLesson = (idx: number) => {
    const safe = Math.max(0, Math.min(WEB_LESSONS.length - 1, idx));
    setState((prev) => ({ ...prev, mode: 'lessons', lessonIdx: safe }));
    setCheckResults(null);
    setShowHint(false);
    setShowSolution(false);
    setDebouncedBundle(state.lessonCode[WEB_LESSONS[safe].id] ?? WEB_LESSONS[safe].starter);
    setConsoleLogs([]);
  };

  const selectProject = (id: string) => {
    const target = STARTER_PROJECTS.find((p) => p.id === id);
    if (!target) return;
    setState((prev) => ({ ...prev, mode: 'projects', projectId: id }));
    setCheckResults(null);
    setDebouncedBundle(state.projectCode[id] ?? target.code);
    setConsoleLogs([]);
  };

  const handleResetAll = () => {
    setState(DEFAULT_WEB_STATE);
    setDebouncedBundle(WEB_LESSONS[0].starter);
    setCheckResults(null);
    setConsoleLogs([]);
    setShowHint(false);
    setShowSolution(false);
    setConfirmReset(false);
  };

  const handleEditorKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Escape') {
      setEscapeArmed(true);
      return;
    }
    if (e.key === 'Tab') {
      if (escapeArmed) {
        setEscapeArmed(false);
        return;
      }
      e.preventDefault();
      const el = e.currentTarget;
      const start = el.selectionStart;
      const end = el.selectionEnd;
      const cur = activeBundle[tab];
      updateCurrentTab(cur.slice(0, start) + '  ' + cur.slice(end));
      window.requestAnimationFrame(() => {
        if (editorRef.current) {
          editorRef.current.selectionStart = start + 2;
          editorRef.current.selectionEnd = start + 2;
        }
      });
      return;
    }
    if (escapeArmed) setEscapeArmed(false);
  };

  const pct = Math.round((state.completed.length / WEB_LESSONS.length) * 100);

  return (
    <div className="space-y-4">
      <LabPanel className="p-3.5 sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <LabChoice
            label="وضع محرر المواقع"
            value={state.mode}
            onChange={(m) => {
              setState((prev) => ({ ...prev, mode: m }));
              setCheckResults(null);
            }}
            options={[
              { id: 'lessons', label: `الدروس (${WEB_LESSONS.length} درسا)` },
              { id: 'projects', label: 'مشاريع جاهزة (3 مشاريع)' },
            ]}
          />

          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-border bg-muted/60 px-3 py-1 text-xs font-bold text-foreground">
              الدروس المنجزة: {state.completed.length} / {WEB_LESSONS.length} ({pct}%)
            </span>
            <Button type="button" size="sm" variant="outline" onClick={() => setConfirmReset(true)} className="gap-1.5">
              <RotateCcw className="h-3.5 w-3.5" aria-hidden />
              ابدأ من جديد
            </Button>
          </div>
        </div>

        {confirmReset && (
          <div
            role="alertdialog"
            aria-label="تأكيد إعادة الضبط"
            className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-warning/40 bg-warning/10 p-3 text-sm"
          >
            <p className="font-bold text-foreground">
              هل تريد مسح جميع الصفحات المحفوظة وإعادة التقدم إلى الصفر؟
            </p>
            <div className="flex items-center gap-2">
              <Button type="button" size="sm" variant="destructive" onClick={handleResetAll}>
                نعم، ابدأ من جديد
              </Button>
              <Button type="button" size="sm" variant="outline" onClick={() => setConfirmReset(false)}>
                إلغاء
              </Button>
            </div>
          </div>
        )}
      </LabPanel>

      {state.mode === 'lessons' ? (
        <LabPanel title={lesson.title}>
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <label htmlFor={lessonSelectId} className="text-xs font-bold text-muted-foreground">
                اختر الدرس:
              </label>
              <select
                id={lessonSelectId}
                value={state.lessonIdx}
                onChange={(e) => selectLesson(Number(e.target.value))}
                className="min-w-0 flex-1 rounded-xl border border-border bg-background px-3 py-1.5 text-sm font-bold text-foreground focus:outline-none focus:ring-2 focus:ring-ring sm:max-w-md"
              >
                {WEB_LESSONS.map((l, idx) => (
                  <option key={l.id} value={idx}>
                    {completedSet.has(l.id) ? '✓ ' : ''}
                    {l.title}
                  </option>
                ))}
              </select>
              <div className="flex items-center gap-1">
                <Button type="button" size="sm" variant="outline" disabled={state.lessonIdx === 0} onClick={() => selectLesson(state.lessonIdx - 1)} aria-label="الدرس السابق">
                  <ChevronRight className="h-4 w-4" aria-hidden />
                </Button>
                <Button type="button" size="sm" variant="outline" disabled={state.lessonIdx >= WEB_LESSONS.length - 1} onClick={() => selectLesson(state.lessonIdx + 1)} aria-label="الدرس التالي">
                  <ChevronLeft className="h-4 w-4" aria-hidden />
                </Button>
              </div>
            </div>

            <p className="text-xs font-bold text-primary">الهدف: {lesson.goal}</p>
            <div className="space-y-1 text-sm leading-relaxed text-foreground">
              {lesson.explain.map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </div>
            <p className="rounded-2xl border border-primary/25 bg-primary/5 p-3 text-sm font-bold text-foreground">
              المطلوب: {lesson.prompt}
            </p>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  if (!showHint) practice.skip(lesson.id);
                  setShowHint((v) => !v);
                }}
                className="gap-1.5"
              >
                <Lightbulb className="h-3.5 w-3.5" aria-hidden />
                {showHint ? 'إخفاء التلميح' : 'تلميح'}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  if (!showSolution) practice.skip(lesson.id);
                  setShowSolution((v) => !v);
                }}
                className="gap-1.5"
              >
                <Eye className="h-3.5 w-3.5" aria-hidden />
                {showSolution ? 'إخفاء الحل' : 'إظهار الحل'}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => {
                  setActiveBundle(lesson.starter);
                  setCheckResults(null);
                }}
                className="gap-1.5"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden />
                استعادة البداية
              </Button>
            </div>

            {showHint && (
              <div className="rounded-2xl border border-gold/40 bg-accent/50 p-3 text-xs leading-relaxed text-foreground">
                <span className="font-black text-accent-foreground">تلميح: </span>
                {lesson.hint}
              </div>
            )}

            {showSolution && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border bg-muted/50 p-3 text-xs">
                <span className="font-bold text-foreground">
                  يمكنك تحميل الحل النموذجي في تبويبات HTML وCSS وJS لتفحص كيف يعمل.
                </span>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setActiveBundle(lesson.solution);
                    setDebouncedBundle(lesson.solution);
                  }}
                >
                  تحميل الحل إلى المحرر
                </Button>
              </div>
            )}
          </div>
        </LabPanel>
      ) : (
        <LabPanel title="مشاريع بداية كاملة ومتجاوبة">
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            {STARTER_PROJECTS.map((p) => {
              const active = p.id === project.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => selectProject(p.id)}
                  className={cn(
                    'rounded-2xl border p-3.5 text-start transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    active ? 'border-primary bg-primary/10 text-foreground' : 'border-border bg-background text-foreground hover:border-primary/40',
                  )}
                >
                  <div className="text-sm font-black">{p.title}</div>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{p.description}</p>
                </button>
              );
            })}
          </div>
          <div className="mt-3 flex justify-end">
            <Button type="button" size="sm" variant="ghost" onClick={() => setActiveBundle(project.code)} className="gap-1.5">
              <RotateCcw className="h-3.5 w-3.5" aria-hidden />
              استعادة المشروع الأصلي
            </Button>
          </div>
        </LabPanel>
      )}

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <LabPanel title="محرر الشيفرة (HTML / CSS / JS)">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div role="tablist" aria-label="ملفات الصفحة" className="flex gap-1.5">
                {(['html', 'css', 'js'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    role="tab"
                    aria-selected={tab === t}
                    onClick={() => setTab(t)}
                    dir="ltr"
                    className={cn(
                      'rounded-full border px-3.5 py-1 font-mono text-xs font-black uppercase transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                      tab === t
                        ? 'border-transparent bg-primary text-primary-foreground'
                        : 'border-border bg-background text-muted-foreground hover:text-foreground',
                    )}
                  >
                    {t}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <Button type="button" size="sm" onClick={handleRunNow} className="gap-1">
                  <Play className="h-3.5 w-3.5" aria-hidden />
                  شغّل
                </Button>
                {state.mode === 'lessons' && (
                  <Button type="button" size="sm" variant="secondary" onClick={handleCheck} className="gap-1 border border-primary/30">
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />
                    تحقّق
                  </Button>
                )}
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    downloadText(
                      buildExportHtml(activeBundle.html, activeBundle.css, activeBundle.js),
                      `${state.mode === 'lessons' ? lesson.id : project.id}.html`,
                      'text/html',
                    )
                  }
                  className="gap-1"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden />
                  تنزيل .html
                </Button>
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor={editorId} className="sr-only">
                محرر {tab.toUpperCase()}
              </label>
              <textarea
                ref={editorRef}
                id={editorId}
                dir="ltr"
                spellCheck={false}
                autoCapitalize="off"
                autoCorrect="off"
                rows={16}
                value={activeBundle[tab]}
                onChange={(e) => updateCurrentTab(e.target.value)}
                onKeyDown={handleEditorKeyDown}
                onBlur={() => setEscapeArmed(false)}
                className="min-h-[22rem] w-full resize-y rounded-2xl border border-border bg-background p-3.5 font-mono text-xs leading-6 text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
                <span>
                  تتحدث المعاينة تلقائيا بعد نصف ثانية. اضغط{' '}
                  <kbd className="rounded border border-border bg-muted px-1 py-0.5 font-mono" dir="ltr">Esc</kbd> ثم{' '}
                  <kbd className="rounded border border-border bg-muted px-1 py-0.5 font-mono" dir="ltr">Tab</kbd> للخروج من المحرر.
                </span>
                {escapeArmed && (
                  <span className="font-bold text-primary" role="status" aria-live="polite">
                    اضغط Tab الآن لمغادرة المحرر
                  </span>
                )}
              </div>
            </div>
          </div>
        </LabPanel>

        <WebPreviewAndConsole
          device={device}
          onDeviceChange={setDevice}
          runSeq={runSeq}
          previewDoc={previewDoc}
          iframeRef={iframeRef}
          consoleLogs={consoleLogs}
          onClearConsole={() => setConsoleLogs([])}
        />
      </div>

      <WebAuditAndCheckPanels
        showLessonCheck={state.mode === 'lessons'}
        checkResults={checkResults}
        hasNextLesson={state.lessonIdx + 1 < WEB_LESSONS.length}
        onNextLesson={() => selectLesson(state.lessonIdx + 1)}
        auditIssues={auditIssues}
      />

      <LabReadouts
        items={[
          { label: 'دروس الويب', value: `${state.completed.length}/${WEB_LESSONS.length}`, tone: 'primary' },
          { label: 'أخطاء الوصول', value: String(errorCount), tone: errorCount > 0 ? 'destructive' : 'success' },
          { label: 'التنبيهات', value: String(warningCount), tone: warningCount > 0 ? 'warning' : 'success' },
          { label: 'رسائل السجل', value: String(consoleLogs.length), tone: 'gold' },
        ]}
      />
    </div>
  );
};

export default WebLab;
