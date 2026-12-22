import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  Monitor,
  ShieldCheck,
  Smartphone,
  Tablet,
  Terminal,
  Trash2,
  XCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabPanel } from '@/features/science-lab/LabKit';
import { cn } from '@/lib/utils';
import type { WebAuditIssue, WebCheckResult } from './web-check';

export type DeviceWidth = 'phone' | 'tablet' | 'desktop';

export interface ConsoleEntry {
  id: number;
  level: 'log' | 'info' | 'warn' | 'error';
  text: string;
}

const DEVICE_WIDTH_PX: Record<DeviceWidth, string> = {
  phone: '375px',
  tablet: '768px',
  desktop: '100%',
};

interface WebPreviewAndConsoleProps {
  device: DeviceWidth;
  onDeviceChange: (d: DeviceWidth) => void;
  runSeq: number;
  previewDoc: string;
  iframeRef: React.RefObject<HTMLIFrameElement>;
  consoleLogs: ConsoleEntry[];
  onClearConsole: () => void;
}

export const WebPreviewAndConsole: React.FC<WebPreviewAndConsoleProps> = ({
  device,
  onDeviceChange,
  runSeq,
  previewDoc,
  iframeRef,
  consoleLogs,
  onClearConsole,
}) => (
  <div className="space-y-4">
    <LabPanel title="المعاينة المباشرة (Live Preview)">
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div role="radiogroup" aria-label="عرض جهاز المعاينة" className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'phone', label: 'هاتف 375', Icon: Smartphone },
                { id: 'tablet', label: 'لوحي 768', Icon: Tablet },
                { id: 'desktop', label: 'حاسوب', Icon: Monitor },
              ] as const
            ).map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={device === id}
                onClick={() => onDeviceChange(id)}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  device === id
                    ? 'border-transparent bg-primary text-primary-foreground'
                    : 'border-border bg-background text-muted-foreground hover:text-foreground',
                )}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden />
                {label}
              </button>
            ))}
          </div>
          <span dir="ltr" className="font-mono text-[11px] text-muted-foreground">
            {DEVICE_WIDTH_PX[device]}
          </span>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-border bg-muted/40 p-2">
          <div
            className="mx-auto overflow-hidden rounded-xl border border-border bg-card shadow-sm transition-[width] motion-reduce:transition-none"
            style={{ width: DEVICE_WIDTH_PX[device], maxWidth: device === 'desktop' ? '100%' : undefined }}
          >
            <iframe
              key={runSeq}
              ref={iframeRef}
              title="معاينة صفحة الطالب"
              sandbox="allow-scripts"
              srcDoc={previewDoc}
              className="block h-[360px] w-full border-0"
            />
          </div>
        </div>
      </div>
    </LabPanel>

    <LabPanel title="وحدة التحكم (Console)">
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
            <Terminal className="h-3.5 w-3.5" aria-hidden />
            الحد الأقصى 100 رسالة لكل تشغيل ({consoleLogs.length}/100)
          </span>
          {consoleLogs.length > 0 && (
            <Button type="button" size="sm" variant="ghost" onClick={onClearConsole} className="h-7 gap-1 text-xs">
              <Trash2 className="h-3.5 w-3.5" aria-hidden />
              مسح
            </Button>
          )}
        </div>

        <div
          dir="ltr"
          aria-live="polite"
          className="max-h-40 min-h-[4.5rem] overflow-y-auto rounded-xl border border-border bg-background p-2.5 font-mono text-xs"
        >
          {consoleLogs.length === 0 ? (
            <p dir="rtl" className="text-muted-foreground">
              ستظهر هنا رسائل console.log وأخطاء جافاسكربت عند تشغيل الصفحة.
            </p>
          ) : (
            <ul className="space-y-1">
              {consoleLogs.map((entry) => (
                <li
                  key={entry.id}
                  className={cn(
                    'break-words rounded px-1.5 py-0.5',
                    entry.level === 'error' && 'bg-destructive/10 text-destructive',
                    entry.level === 'warn' && 'bg-warning/10 text-warning',
                    entry.level !== 'error' && entry.level !== 'warn' && 'text-foreground',
                  )}
                >
                  <span className="me-1.5 uppercase opacity-70">[{entry.level}]</span>
                  {entry.text}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </LabPanel>
  </div>
);

interface WebAuditAndCheckProps {
  showLessonCheck: boolean;
  checkResults: WebCheckResult[] | null;
  hasNextLesson: boolean;
  onNextLesson: () => void;
  auditIssues: WebAuditIssue[];
}

export const WebAuditAndCheckPanels: React.FC<WebAuditAndCheckProps> = ({
  showLessonCheck,
  checkResults,
  hasNextLesson,
  onNextLesson,
  auditIssues,
}) => {
  const allChecksPassed = checkResults !== null && checkResults.every((r) => r.ok);
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      {showLessonCheck && (
        <LabPanel title="نتائج فحص الدرس">
          <div aria-live="polite" className="space-y-2.5">
            {checkResults === null ? (
              <p className="text-xs text-muted-foreground">
                اضغط «تحقّق» لفحص استيفاء صفحتك لشروط الدرس الحالي.
              </p>
            ) : (
              <>
                <div
                  className={cn(
                    'flex flex-wrap items-center justify-between gap-2 rounded-2xl border p-3 text-sm font-black',
                    allChecksPassed
                      ? 'border-success/40 bg-success/10 text-foreground'
                      : 'border-warning/40 bg-warning/10 text-foreground',
                  )}
                >
                  <span className="inline-flex items-center gap-2">
                    {allChecksPassed ? (
                      <CheckCircle2 className="h-5 w-5 text-success" aria-hidden />
                    ) : (
                      <XCircle className="h-5 w-5 text-destructive" aria-hidden />
                    )}
                    {allChecksPassed
                      ? 'أحسنت! استوفت صفحتك جميع متطلبات الدرس.'
                      : 'بقي بعض المتطلبات لإكمال الدرس.'}
                  </span>
                  {allChecksPassed && hasNextLesson && (
                    <Button type="button" size="sm" onClick={onNextLesson} className="gap-1">
                      الدرس التالي
                      <ChevronLeft className="h-4 w-4" aria-hidden />
                    </Button>
                  )}
                </div>

                <ul className="space-y-1.5 text-xs">
                  {checkResults.map((r, idx) => (
                    <li key={idx} className="flex items-start gap-2 text-foreground">
                      {r.ok ? (
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden />
                      ) : (
                        <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" aria-hidden />
                      )}
                      <span>{r.message}</span>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        </LabPanel>
      )}

      <LabPanel
        title="فحص البنية وسهولة الوصول (Accessibility Audit)"
        className={!showLessonCheck ? 'lg:col-span-2' : undefined}
      >
        <div className="space-y-2.5">
          {auditIssues.length === 0 ? (
            <div className="flex items-center gap-2 rounded-2xl border border-success/40 bg-success/10 p-3 text-xs font-bold text-foreground">
              <ShieldCheck className="h-5 w-5 shrink-0 text-success" aria-hidden />
              <span>ممتاز! لم يُرصد أي خلل في بنية HTML أو قواعد سهولة الوصول الأساسية.</span>
            </div>
          ) : (
            <ul className="space-y-2 text-xs">
              {auditIssues.map((issue, idx) => (
                <li
                  key={idx}
                  className={cn(
                    'rounded-2xl border p-3',
                    issue.level === 'error'
                      ? 'border-destructive/40 bg-destructive/10'
                      : 'border-warning/40 bg-warning/10',
                  )}
                >
                  <div className="flex items-start gap-2">
                    {issue.level === 'error' ? (
                      <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" aria-hidden />
                    ) : (
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden />
                    )}
                    <div className="space-y-0.5">
                      <div className="font-black text-foreground">
                        {issue.level === 'error' ? 'خطأ: ' : 'تنبيه: '}
                        {issue.message}
                      </div>
                      <p className="text-muted-foreground">{issue.tip}</p>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </LabPanel>
    </div>
  );
};
