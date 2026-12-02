import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, Sprout } from 'lucide-react';
import { fetchClassAlerts, type ClassAlert } from '@/lib/learning/events';
import { alertText } from '@/lib/learning/growth';
import { Panel, SkeletonRows } from './BridgeLayout';

/** Early-warning alerts for the teacher's students (computed nightly from the activity log). */
export function StudentAlertsPanel() {
  const [rows, setRows] = useState<ClassAlert[] | null>(null);
  useEffect(() => { fetchClassAlerts().then(setRows).catch(() => setRows([])); }, []);

  return (
    <Panel title={<span className="flex items-center gap-2"><AlertTriangle className="h-4 w-4 text-warning" />طلاب يحتاجون متابعة</span>}
      action={<span className="text-xs text-muted-foreground">تُحدَّث كل ليلة</span>}>
      {!rows ? <SkeletonRows n={2} /> : rows.length === 0 ? (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <CheckCircle2 className="h-4 w-4 text-success" />
          لا تنبيهات مفتوحة لطلاب صفوفك. تظهر هنا حالات الانقطاع وتراجع الدقة والعلامات المنخفضة.
        </p>
      ) : (
        <ul className="divide-y divide-border">
          {rows.map((a) => (
            <li key={`${a.user_id}|${a.kind}`} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div className="flex min-w-0 items-start gap-3">
                <span className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${a.severity === 'high' ? 'bg-destructive' : 'bg-warning'}`} aria-label={a.severity === 'high' ? 'عاجل' : 'تنبيه'} />
                <div className="min-w-0">
                  <p className="font-semibold">{a.student_name} <span className="text-xs font-normal text-muted-foreground">· {a.grade} {a.section}</span></p>
                  <p className="text-sm text-muted-foreground">{alertText(a, 'adult')}</p>
                </div>
              </div>
              <Link to={`/growth?student=${a.user_id}`} className="flex items-center gap-1 text-sm font-semibold text-primary hover:underline">
                <Sprout className="h-4 w-4" />ملف النمو
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
