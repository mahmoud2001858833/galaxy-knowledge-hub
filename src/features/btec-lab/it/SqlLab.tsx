import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Database,
  Download,
  Eye,
  Lightbulb,
  Loader2,
  Play,
  RotateCcw,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabChoice, LabPanel, LabReadouts } from '@/features/science-lab/LabKit';
import { useToolPractice } from '@/features/science-lab/toolPracticeContext';
import { cn } from '@/lib/utils';
import { downloadCsv } from '../shared/download';
import { isPythonLoaded, runPython } from '../shared/python';
import { useStored } from '../shared/useStored';
import {
  buildQuery,
  CHALLENGES,
  compareResults,
  detectSqlClauses,
  FREE_SQL_EXAMPLES,
  parseQueryOutput,
  SCHEMA,
  SETUP,
  type SqlQueryResult,
} from './sql-data';
import { SqlHighlightEditor } from './sql-editor';
import { SqlClauseBar, SqlResultsPanel, SqlSchemaBrowser } from './sql-panels';

type SqlMode = 'challenges' | 'free';

interface StoredSqlState {
  mode: SqlMode;
  level: 1 | 2 | 3 | 4;
  challengeId: string;
  sqlByChallenge: Record<string, string>;
  completed: string[];
  freeSql: string;
}

const DEFAULT_SQL_STATE: StoredSqlState = {
  mode: 'challenges',
  level: 1,
  challengeId: CHALLENGES[0].id,
  sqlByChallenge: {},
  completed: [],
  freeSql: FREE_SQL_EXAMPLES[0].sql,
};

function parseStoredSql(raw: unknown): StoredSqlState | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const mode: SqlMode = r.mode === 'free' ? 'free' : 'challenges';
  const level = r.level === 1 || r.level === 2 || r.level === 3 || r.level === 4 ? r.level : 1;
  const challengeId =
    typeof r.challengeId === 'string' && CHALLENGES.some((c) => c.id === r.challengeId)
      ? r.challengeId
      : CHALLENGES[0].id;
  const sqlByChallenge: Record<string, string> = {};
  if (r.sqlByChallenge && typeof r.sqlByChallenge === 'object') {
    for (const [k, v] of Object.entries(r.sqlByChallenge as Record<string, unknown>)) {
      if (typeof v === 'string' && v.length <= 10_000) sqlByChallenge[k] = v;
    }
  }
  const completed = Array.isArray(r.completed)
    ? r.completed.filter((id): id is string => typeof id === 'string')
    : [];
  const freeSql =
    typeof r.freeSql === 'string' && r.freeSql.length <= 20_000
      ? r.freeSql
      : DEFAULT_SQL_STATE.freeSql;
  return { mode, level, challengeId, sqlByChallenge, completed, freeSql };
}

const LEVEL_LABELS: Record<1 | 2 | 3 | 4, string> = {
  1: 'المستوى 1: الأساسيات',
  2: 'المستوى 2: التصفية والتجميع',
  3: 'المستوى 3: الربط والفرعية',
  4: 'المستوى 4: تعديل البيانات',
};

const SqlLab: React.FC = () => {
  const practice = useToolPractice();
  const [state, setState] = useStored<StoredSqlState>('sql', DEFAULT_SQL_STATE, parseStoredSql);

  const [activeTable, setActiveTable] = useState<string>(SCHEMA[0].name);
  const [running, setRunning] = useState(false);
  const [loadingFirstTime, setLoadingFirstTime] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const [timedOut, setTimedOut] = useState(false);
  const [queryResult, setQueryResult] = useState<SqlQueryResult | null>(null);
  const [checkFeedback, setCheckFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [showSolution, setShowSolution] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const mountedRef = useRef(true);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const editorId = useId();
  const challengeSelectId = useId();

  const completedSet = useMemo(() => new Set(state.completed), [state.completed]);
  const levelChallenges = useMemo(
    () => CHALLENGES.filter((c) => c.level === state.level),
    [state.level],
  );
  const challenge = useMemo(
    () => CHALLENGES.find((c) => c.id === state.challengeId) ?? CHALLENGES[0],
    [state.challengeId],
  );
  const challengeIdx = useMemo(
    () => CHALLENGES.findIndex((c) => c.id === challenge.id),
    [challenge.id],
  );

  const currentSql =
    state.mode === 'challenges'
      ? (state.sqlByChallenge[challenge.id] ?? '')
      : state.freeSql;

  const setCurrentSql = (next: string) => {
    if (state.mode === 'challenges') {
      setState((prev) => ({
        ...prev,
        sqlByChallenge: { ...prev.sqlByChallenge, [challenge.id]: next },
      }));
    } else {
      setState((prev) => ({ ...prev, freeSql: next }));
    }
  };

  const detectedClauses = useMemo(() => new Set(detectSqlClauses(currentSql)), [currentSql]);

  const selectChallenge = (id: string) => {
    const target = CHALLENGES.find((c) => c.id === id);
    if (!target) return;
    setState((prev) => ({ ...prev, mode: 'challenges', level: target.level, challengeId: target.id }));
    setQueryResult(null);
    setCheckFeedback(null);
    setShowHint(false);
    setShowSolution(false);
  };

  const executeSql = async (sqlText: string): Promise<SqlQueryResult | null> => {
    if (!isPythonLoaded()) setLoadingFirstTime(true);
    setUnavailable(false);
    setTimedOut(false);

    const script = buildQuery(sqlText, SETUP);
    const res = await runPython(script, { packages: ['sqlite3'], limitMs: 10_000 });
    if (!mountedRef.current) return null;
    setLoadingFirstTime(false);

    if (res.unavailable) {
      setUnavailable(true);
      return null;
    }
    if (res.timedOut) {
      setTimedOut(true);
      return null;
    }
    return parseQueryOutput(res.out);
  };

  const handleRun = async (overrideSql?: string) => {
    if (running) return;
    const sqlToRun = (overrideSql ?? currentSql).trim();
    if (!sqlToRun) return;
    setRunning(true);
    setCheckFeedback(null);
    const parsed = await executeSql(sqlToRun);
    if (!mountedRef.current) return;
    setRunning(false);
    if (parsed) setQueryResult(parsed);
  };

  const handleCheck = async () => {
    if (running || state.mode !== 'challenges') return;
    const studentSql = currentSql.trim();
    if (!studentSql) {
      setCheckFeedback({ ok: false, message: 'اكتب استعلام SQL أولا ثم اضغط «تحقّق».' });
      return;
    }
    setRunning(true);
    const studentBundle = challenge.verify ? `${studentSql};\n${challenge.verify}` : studentSql;
    const refBundle = challenge.verify ? `${challenge.solution};\n${challenge.verify}` : challenge.solution;

    const studentRes = await executeSql(studentBundle);
    if (!mountedRef.current) return;
    if (!studentRes) {
      setRunning(false);
      return;
    }
    setQueryResult(studentRes);

    if (studentRes.error) {
      setRunning(false);
      setCheckFeedback({ ok: false, message: 'أصلح خطأ الاستعلام أولا ثم أعد التحقق.' });
      practice.attempt(challenge.id, false);
      return;
    }

    const refRes = await executeSql(refBundle);
    if (!mountedRef.current) return;
    setRunning(false);
    if (!refRes) return;

    const cmp = compareResults(studentRes, refRes, challenge.ordered);
    setCheckFeedback(cmp);
    practice.attempt(challenge.id, cmp.ok);

    if (cmp.ok && !completedSet.has(challenge.id)) {
      setState((prev) => ({
        ...prev,
        completed: prev.completed.includes(challenge.id)
          ? prev.completed
          : [...prev.completed, challenge.id],
      }));
    }
  };

  const handleResetAll = () => {
    setState(DEFAULT_SQL_STATE);
    setQueryResult(null);
    setCheckFeedback(null);
    setShowHint(false);
    setShowSolution(false);
    setConfirmReset(false);
  };

  const pct = Math.round((state.completed.length / CHALLENGES.length) * 100);

  return (
    <div className="space-y-4">
      <LabPanel className="p-3.5 sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <LabChoice
            label="وضع مختبر قواعد البيانات"
            value={state.mode}
            onChange={(m) => {
              setState((prev) => ({ ...prev, mode: m }));
              setCheckFeedback(null);
            }}
            options={[
              { id: 'challenges', label: `التحديات (${CHALLENGES.length} تحديا)` },
              { id: 'free', label: 'استعلام حر' },
            ]}
          />

          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-border bg-muted/60 px-3 py-1 text-xs font-bold text-foreground">
              المُنجَز: {state.completed.length} / {CHALLENGES.length} ({pct}%)
            </span>
            <Button type="button" size="sm" variant="outline" onClick={() => setConfirmReset(true)} className="gap-1.5">
              <RotateCcw className="h-3.5 w-3.5" aria-hidden />
              ابدأ من جديد
            </Button>
          </div>
        </div>

        <p className="mt-2.5 text-xs text-muted-foreground">
          <Database className="me-1 inline h-3.5 w-3.5 text-primary" aria-hidden />
          يبدأ كل تشغيل من نسخة جديدة تماما من قاعدة بيانات «متجر المدرسة» (SQLite)، لذلك تعود البيانات إلى أصلها عند كل تشغيل جديد.
        </p>

        {confirmReset && (
          <div
            role="alertdialog"
            aria-label="تأكيد إعادة الضبط"
            className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-warning/40 bg-warning/10 p-3 text-sm"
          >
            <p className="font-bold text-foreground">
              هل تريد مسح جميع الاستعلامات المحفوظة وإعادة التقدم إلى الصفر؟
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

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[310px_minmax(0,1fr)]">
        <div className="space-y-4">
          <SqlSchemaBrowser
            activeTable={activeTable}
            running={running}
            onSelectTable={setActiveTable}
            onPreviewTable={(name) => handleRun(`SELECT * FROM ${name} LIMIT 10;`)}
          />

          {state.mode === 'challenges' && (
            <LabPanel title="التحديات حسب المستوى">
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-1.5">
                  {([1, 2, 3, 4] as const).map((lvl) => {
                    const list = CHALLENGES.filter((c) => c.level === lvl);
                    const done = list.filter((c) => completedSet.has(c.id)).length;
                    return (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => {
                          if (list[0]) selectChallenge(list[0].id);
                        }}
                        className={cn(
                          'rounded-xl border px-2.5 py-2 text-start text-xs font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                          state.level === lvl
                            ? 'border-primary bg-primary/10 text-primary'
                            : 'border-border bg-background text-muted-foreground hover:text-foreground',
                        )}
                      >
                        <div>مستوى {lvl}</div>
                        <div className="mt-0.5 font-mono text-[11px]">
                          {done}/{list.length}
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="lg:hidden">
                  <label htmlFor={challengeSelectId} className="mb-1 block text-xs font-bold text-muted-foreground">
                    اختر التحدي ({LEVEL_LABELS[state.level]})
                  </label>
                  <select
                    id={challengeSelectId}
                    value={challenge.id}
                    onChange={(e) => selectChallenge(e.target.value)}
                    className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm font-bold text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                  >
                    {levelChallenges.map((c, idx) => (
                      <option key={c.id} value={c.id}>
                        {completedSet.has(c.id) ? '✓ ' : ''}
                        {idx + 1}. {c.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="hidden max-h-72 space-y-1 overflow-y-auto pe-1 lg:block">
                  <div className="mb-1 text-[11px] font-bold text-muted-foreground">
                    {LEVEL_LABELS[state.level]}
                  </div>
                  {levelChallenges.map((c, idx) => {
                    const done = completedSet.has(c.id);
                    const active = c.id === challenge.id;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => selectChallenge(c.id)}
                        className={cn(
                          'flex w-full items-center justify-between gap-2 rounded-xl border px-2.5 py-2 text-start text-xs font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                          active
                            ? 'border-primary bg-primary/10 text-primary'
                            : 'border-transparent text-foreground hover:bg-muted/60',
                        )}
                      >
                        <span className="truncate">
                          {idx + 1}. {c.title}
                        </span>
                        {done && <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-success" aria-hidden />}
                      </button>
                    );
                  })}
                </div>
              </div>
            </LabPanel>
          )}
        </div>

        <div className="space-y-4">
          {state.mode === 'challenges' ? (
            <LabPanel title={`تحدي ${challengeIdx + 1}: ${challenge.title}`}>
              <div className="space-y-3">
                <p className="rounded-2xl border border-primary/25 bg-primary/5 p-3.5 text-sm font-bold leading-relaxed text-foreground">
                  {challenge.prompt}
                </p>

                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      if (!showHint) practice.skip(challenge.id);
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
                      if (!showSolution) practice.skip(challenge.id);
                      setShowSolution((v) => !v);
                    }}
                    className="gap-1.5"
                  >
                    <Eye className="h-3.5 w-3.5" aria-hidden />
                    {showSolution ? 'إخفاء الحل' : 'إظهار الحل'}
                  </Button>
                  {challenge.ordered && (
                    <span className="rounded-full bg-accent px-2.5 py-1 text-[11px] font-bold text-accent-foreground">
                      الترتيب مطلوب في هذا التحدي
                    </span>
                  )}
                </div>

                {showHint && (
                  <div className="rounded-2xl border border-gold/40 bg-accent/50 p-3 text-xs leading-relaxed text-foreground">
                    <span className="font-black text-accent-foreground">تلميح: </span>
                    {challenge.hint}
                  </div>
                )}

                {showSolution && (
                  <div className="rounded-2xl border border-border bg-muted/50 p-3">
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <span className="text-xs font-black text-foreground">الحل المرجعي</span>
                      <Button type="button" size="sm" variant="outline" className="h-7 text-xs" onClick={() => setCurrentSql(challenge.solution)}>
                        نسخ إلى المحرر
                      </Button>
                    </div>
                    <pre dir="ltr" className="overflow-x-auto font-mono text-xs leading-6 text-foreground">
                      {challenge.solution}
                    </pre>
                  </div>
                )}
              </div>
            </LabPanel>
          ) : (
            <LabPanel title="استعلامات نموذجية جاهزة">
              <div className="flex flex-wrap gap-2">
                {FREE_SQL_EXAMPLES.map((ex) => (
                  <Button
                    key={ex.title}
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setCurrentSql(ex.sql);
                      setQueryResult(null);
                    }}
                  >
                    {ex.title}
                  </Button>
                ))}
              </div>
            </LabPanel>
          )}

          <SqlClauseBar detectedClauses={detectedClauses} />

          <LabPanel>
            <div className="space-y-3">
              <SqlHighlightEditor
                id={editorId}
                label="محرر استعلامات SQL"
                value={currentSql}
                onChange={setCurrentSql}
                placeholder="SELECT name, price FROM products ORDER BY price DESC;"
              />

              <div className="flex flex-wrap items-center gap-2">
                <Button type="button" onClick={() => handleRun()} disabled={running} className="gap-1.5">
                  {running ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Play className="h-4 w-4" aria-hidden />}
                  شغّل الاستعلام
                </Button>
                {state.mode === 'challenges' && (
                  <Button type="button" variant="secondary" onClick={handleCheck} disabled={running} className="gap-1.5 border border-primary/30">
                    <CheckCircle2 className="h-4 w-4" aria-hidden />
                    تحقّق من الحل
                  </Button>
                )}
                {queryResult && queryResult.columns.length > 0 && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() =>
                      downloadCsv(
                        [
                          queryResult.columns,
                          ...queryResult.rows.map((r) => r.map((c) => (c === null ? '' : c))),
                        ],
                        'sql-result.csv',
                      )
                    }
                    className="gap-1.5"
                  >
                    <Download className="h-4 w-4" aria-hidden />
                    تصدير CSV
                  </Button>
                )}
              </div>
            </div>
          </LabPanel>

          <SqlResultsPanel
            loadingFirstTime={loadingFirstTime}
            unavailable={unavailable}
            timedOut={timedOut}
            queryResult={queryResult}
            checkFeedback={checkFeedback}
            hasNextChallenge={challengeIdx + 1 < CHALLENGES.length}
            onNextChallenge={() => selectChallenge(CHALLENGES[challengeIdx + 1].id)}
          />

          {state.mode === 'challenges' && (
            <div className="flex items-center justify-between gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={challengeIdx <= 0}
                onClick={() => selectChallenge(CHALLENGES[challengeIdx - 1].id)}
                className="gap-1"
              >
                <ChevronRight className="h-4 w-4" aria-hidden />
                التحدي السابق
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={challengeIdx >= CHALLENGES.length - 1}
                onClick={() => selectChallenge(CHALLENGES[challengeIdx + 1].id)}
                className="gap-1"
              >
                التحدي التالي
                <ChevronLeft className="h-4 w-4" aria-hidden />
              </Button>
            </div>
          )}
        </div>
      </div>

      <LabReadouts
        items={[
          { label: 'عدد الجداول', value: String(SCHEMA.length), tone: 'primary' },
          { label: 'التحديات المنجزة', value: `${state.completed.length}/${CHALLENGES.length}`, tone: 'success' },
          { label: 'نسبة الإنجاز', value: `${pct}%`, tone: 'gold' },
          { label: 'المستوى الحالي', value: String(state.level), tone: 'warning' },
        ]}
      />
    </div>
  );
};

export default SqlLab;
