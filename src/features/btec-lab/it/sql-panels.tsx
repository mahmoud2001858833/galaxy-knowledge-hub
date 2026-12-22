import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  KeyRound,
  Link2,
  Loader2,
  Table2,
  WifiOff,
  XCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabPanel } from '@/features/science-lab/LabKit';
import { cn } from '@/lib/utils';
import {
  explainSqlError,
  SCHEMA,
  SQL_CLAUSE_ORDER,
  type SqlClauseId,
  type SqlQueryResult,
} from './sql-data';

interface SqlSchemaBrowserProps {
  activeTable: string;
  running: boolean;
  onSelectTable: (name: string) => void;
  onPreviewTable: (name: string) => void;
}

export const SqlSchemaBrowser: React.FC<SqlSchemaBrowserProps> = ({
  activeTable,
  running,
  onSelectTable,
  onPreviewTable,
}) => {
  const tableMeta = SCHEMA.find((t) => t.name === activeTable) ?? SCHEMA[0];
  return (
    <LabPanel title="مخطط قاعدة البيانات (Schema)">
      <div className="space-y-3">
        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="جداول قاعدة البيانات">
          {SCHEMA.map((t) => (
            <button
              key={t.name}
              type="button"
              role="tab"
              aria-selected={activeTable === t.name}
              onClick={() => onSelectTable(t.name)}
              className={cn(
                'rounded-full border px-2.5 py-1 text-xs font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                activeTable === t.name
                  ? 'border-transparent bg-primary text-primary-foreground'
                  : 'border-border bg-background text-muted-foreground hover:text-foreground',
              )}
            >
              {t.arabicName}
            </button>
          ))}
        </div>

        <div className="rounded-2xl border border-border bg-background p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <code dir="ltr" className="font-mono text-sm font-black text-primary">
                {tableMeta.name}
              </code>
              <span className="ms-1.5 text-xs font-bold text-muted-foreground">
                ({tableMeta.arabicName})
              </span>
            </div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-7 gap-1 text-[11px]"
              disabled={running}
              onClick={() => onPreviewTable(tableMeta.name)}
            >
              <Table2 className="h-3 w-3" aria-hidden />
              عاين 10 صفوف
            </Button>
          </div>
          <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
            {tableMeta.description}
          </p>

          <ul className="mt-2.5 divide-y divide-border text-xs">
            {tableMeta.columns.map((col) => (
              <li key={col.name} className="flex items-start justify-between gap-2 py-1.5">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <code dir="ltr" className="font-mono font-bold text-foreground">
                      {col.name}
                    </code>
                    {col.key === 'PK' && (
                      <span className="inline-flex items-center gap-0.5 rounded bg-gold/20 px-1.5 py-0.5 font-mono text-[10px] font-black text-accent-foreground">
                        <KeyRound className="h-2.5 w-2.5" aria-hidden />
                        PK
                      </span>
                    )}
                    {col.key === 'FK' && (
                      <span
                        title={col.ref}
                        className="inline-flex items-center gap-0.5 rounded bg-primary/15 px-1.5 py-0.5 font-mono text-[10px] font-black text-primary"
                      >
                        <Link2 className="h-2.5 w-2.5" aria-hidden />
                        FK
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-muted-foreground">
                    {col.meaning}
                    {col.ref && (
                      <span dir="ltr" className="ms-1 font-mono text-[10px] text-primary">
                        → {col.ref}
                      </span>
                    )}
                  </div>
                </div>
                <span dir="ltr" className="shrink-0 font-mono text-[10px] text-muted-foreground">
                  {col.type}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </LabPanel>
  );
};

export const SqlClauseBar: React.FC<{ detectedClauses: Set<SqlClauseId> }> = ({ detectedClauses }) => (
  <LabPanel title="الترتيب المنطقي لتنفيذ استعلام SELECT">
    <div
      dir="ltr"
      className="flex flex-wrap items-center gap-1.5"
      aria-label="الترتيب المنطقي لمعالجة جمل SELECT"
    >
      {SQL_CLAUSE_ORDER.map((clause, idx) => {
        const active = detectedClauses.has(clause.id);
        return (
          <React.Fragment key={clause.id}>
            <div
              className={cn(
                'rounded-xl border px-2.5 py-1.5 text-center transition',
                active
                  ? 'border-primary bg-primary text-primary-foreground shadow-sm'
                  : 'border-border bg-background text-muted-foreground',
              )}
            >
              <div className="font-mono text-xs font-black">{clause.id}</div>
              <div
                dir="rtl"
                className={cn(
                  'text-[10px]',
                  active ? 'text-primary-foreground/90' : 'text-muted-foreground',
                )}
              >
                {clause.arabic}
              </div>
            </div>
            {idx < SQL_CLAUSE_ORDER.length - 1 && (
              <span aria-hidden="true" className="font-mono text-xs font-bold text-muted-foreground">
                →
              </span>
            )}
          </React.Fragment>
        );
      })}
    </div>
  </LabPanel>
);

interface SqlResultsPanelProps {
  loadingFirstTime: boolean;
  unavailable: boolean;
  timedOut: boolean;
  queryResult: SqlQueryResult | null;
  checkFeedback: { ok: boolean; message: string } | null;
  hasNextChallenge: boolean;
  onNextChallenge: () => void;
}

export const SqlResultsPanel: React.FC<SqlResultsPanelProps> = ({
  loadingFirstTime,
  unavailable,
  timedOut,
  queryResult,
  checkFeedback,
  hasNextChallenge,
  onNextChallenge,
}) => {
  const explainedSqlErr = queryResult?.error ? explainSqlError(queryResult.error) : null;
  return (
    <LabPanel title="نتيجة الاستعلام">
      <div aria-live="polite" className="space-y-3">
        {loadingFirstTime && (
          <div className="flex items-center gap-2 rounded-2xl border border-primary/30 bg-primary/5 p-3 text-xs font-bold text-foreground">
            <Loader2 className="h-4 w-4 shrink-0 animate-spin text-primary" aria-hidden />
            <span>جار تحميل محرك SQLite للمرة الأولى (حوالي 10 ميغابايت)...</span>
          </div>
        )}

        {unavailable && (
          <div className="flex items-start gap-2.5 rounded-2xl border border-destructive/40 bg-destructive/10 p-3.5 text-sm">
            <WifiOff className="mt-0.5 h-5 w-5 shrink-0 text-destructive" aria-hidden />
            <div>
              <div className="font-black text-destructive">تعذّر تحميل محرك قاعدة البيانات</div>
              <p className="mt-1 text-xs text-muted-foreground">
                تحتاج هذه الأداة إلى اتصال بالإنترنت في المرة الأولى فقط لتحميل محرك SQLite داخل المتصفح.
              </p>
            </div>
          </div>
        )}

        {timedOut && (
          <div className="flex items-start gap-2.5 rounded-2xl border border-destructive/40 bg-destructive/10 p-3.5 text-sm">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-destructive" aria-hidden />
            <div>
              <div className="font-black text-destructive">تجاوز الاستعلام الوقت المسموح</div>
              <p className="mt-1 text-xs text-foreground">
                ربما تسبب الاستعلام بربط متقاطع كبير دون شرط ON. أضف شرط الربط أو LIMIT ثم أعد المحاولة.
              </p>
            </div>
          </div>
        )}

        {checkFeedback && (
          <div
            className={cn(
              'flex flex-wrap items-center justify-between gap-2 rounded-2xl border p-3.5 text-sm font-bold',
              checkFeedback.ok
                ? 'border-success/40 bg-success/10 text-foreground'
                : 'border-warning/40 bg-warning/10 text-foreground',
            )}
          >
            <div className="flex items-center gap-2">
              {checkFeedback.ok ? (
                <CheckCircle2 className="h-5 w-5 shrink-0 text-success" aria-hidden />
              ) : (
                <XCircle className="h-5 w-5 shrink-0 text-destructive" aria-hidden />
              )}
              <span>{checkFeedback.message}</span>
            </div>
            {checkFeedback.ok && hasNextChallenge && (
              <Button type="button" size="sm" onClick={onNextChallenge} className="gap-1">
                التحدي التالي
                <ChevronLeft className="h-4 w-4" aria-hidden />
              </Button>
            )}
          </div>
        )}

        {explainedSqlErr && queryResult?.error && (
          <div className="rounded-2xl border border-destructive/40 bg-destructive/10 p-3.5 text-sm">
            <div className="flex items-start gap-2">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-destructive" aria-hidden />
              <div className="min-w-0 flex-1 space-y-1">
                <div className="font-black text-destructive">{explainedSqlErr.title}</div>
                <p className="text-xs leading-relaxed text-foreground">{explainedSqlErr.text}</p>
                <pre
                  dir="ltr"
                  className="mt-2 overflow-x-auto rounded-xl border border-border bg-background p-2 font-mono text-[11px] text-destructive"
                >
                  {queryResult.error}
                </pre>
              </div>
            </div>
          </div>
        )}

        {queryResult && !queryResult.error && (
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-3 text-xs font-bold text-muted-foreground">
              <span>عدد الصفوف المعروضة: {queryResult.rows.length}</span>
              {queryResult.changed > 0 && (
                <span className="text-success">الصفوف المتأثرة بالتعديل: {queryResult.changed}</span>
              )}
              {queryResult.truncated && (
                <span className="text-warning">تم عرض أول 200 صف فقط.</span>
              )}
            </div>

            {queryResult.columns.length > 0 ? (
              <div className="overflow-x-auto rounded-2xl border border-border bg-background">
                <table className="w-full min-w-[320px] border-collapse text-start text-xs">
                  <thead>
                    <tr className="border-b border-border bg-muted/60">
                      {queryResult.columns.map((col, idx) => (
                        <th
                          key={`${col}-${idx}`}
                          dir="ltr"
                          className="whitespace-nowrap px-3 py-2 text-left font-mono font-black text-foreground"
                        >
                          {col}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {queryResult.rows.length === 0 ? (
                      <tr>
                        <td colSpan={queryResult.columns.length} className="px-3 py-4 text-center text-muted-foreground">
                          لا توجد صفوف تطابق هذا الاستعلام.
                        </td>
                      </tr>
                    ) : (
                      queryResult.rows.map((row, rIdx) => (
                        <tr key={rIdx} className="hover:bg-muted/30">
                          {row.map((cell, cIdx) => (
                            <td key={cIdx} className="whitespace-nowrap px-3 py-2 text-foreground">
                              {cell === null ? (
                                <span dir="ltr" className="rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                                  NULL
                                </span>
                              ) : (
                                String(cell)
                              )}
                            </td>
                          ))}
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="rounded-2xl border border-border bg-background p-3 text-xs text-foreground">
                نُفّذ الأمر بنجاح (عدد الصفوف المتأثرة: {queryResult.changed}). يمكنك إضافة جملة{' '}
                <code dir="ltr" className="font-mono font-bold">SELECT</code> لمعاينة الجدول بعد التعديل.
              </p>
            )}
          </div>
        )}

        {!loadingFirstTime && !unavailable && !timedOut && !queryResult && (
          <p className="text-xs text-muted-foreground">
            اكتب استعلاما واضغط «شغّل الاستعلام» أو «عاين 10 صفوف» من مخطط قاعدة البيانات.
          </p>
        )}
      </div>
    </LabPanel>
  );
};
