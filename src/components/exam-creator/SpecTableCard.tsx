import { useMemo } from "react";
import { Table2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { buildSpecTable, LEVEL_AR, LEVELS, pct } from "@/lib/examCreator/specTable";
import type { GeneratedExam } from "@/lib/examCreator/types";

/** The achieved specification table (units × knowledge levels), next to the teacher's plan. */
export default function SpecTableCard({ exam }: { exam: GeneratedExam }) {
  const t = useMemo(() => buildSpecTable(exam.questions, exam.meta.levels), [exam.questions, exam.meta.levels]);
  if (!t.total || (!exam.meta.levels && t.totals.none === t.total)) return null;
  const cols = [...LEVELS, ...(t.hasUnclassified ? (["none"] as const) : [])];
  const label = (c: (typeof cols)[number]) => (c === "none" ? "غير مصنّف" : LEVEL_AR[c]);

  return (
    <Card className="space-y-3 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 font-bold"><Table2 className="h-4 w-4 text-primary" />جدول المواصفات</h3>
        <span className="text-xs text-muted-foreground">يُصدَّر مع نموذج الإجابة. عدّل مستوى أي سؤال من زر «تعديل».</span>
      </div>

      <div className="grid gap-2 sm:grid-cols-4">
        {LEVELS.map((l) => {
          const s = t.levelShare[l];
          const drift = s.planned !== null && Math.abs(s.actual - s.planned) >= 0.1;
          return (
            <div key={l} className="rounded-xl border border-border bg-muted/30 p-3">
              <div className="flex items-baseline justify-between text-sm">
                <span className="font-semibold">{LEVEL_AR[l]}</span>
                <span className={drift ? "font-bold text-warning" : "font-bold"}>{pct(s.actual)}</span>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted" aria-hidden>
                <div className="h-full rounded-full bg-primary" style={{ width: pct(s.actual) }} />
              </div>
              {s.planned !== null && <div className="mt-1 text-[11px] text-muted-foreground">المخطط: {pct(s.planned)}</div>}
            </div>
          );
        })}
      </div>

      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="w-full text-center text-sm">
          <thead className="bg-muted/60">
            <tr>
              <th className="px-3 py-2 text-right font-semibold">الوحدة</th>
              {cols.map((c) => <th key={c} className="px-2 py-2 font-semibold">{label(c)}</th>)}
              <th className="px-2 py-2 font-semibold">المجموع</th>
              <th className="px-2 py-2 font-semibold">النسبة</th>
            </tr>
          </thead>
          <tbody>
            {t.rows.map((r) => (
              <tr key={r.unit} className="border-t border-border">
                <td className="max-w-[14rem] truncate px-3 py-1.5 text-right" title={r.unit}>{r.unit}</td>
                {cols.map((c) => <td key={c} className="px-2 py-1.5 tabular-nums">{r.cells[c] || "–"}</td>)}
                <td className="px-2 py-1.5 font-bold tabular-nums">{r.total}</td>
                <td className="px-2 py-1.5 tabular-nums text-muted-foreground">{pct(r.share)}</td>
              </tr>
            ))}
            <tr className="border-t border-border bg-muted/40 font-bold">
              <td className="px-3 py-1.5 text-right">المجموع</td>
              {cols.map((c) => <td key={c} className="px-2 py-1.5 tabular-nums">{t.totals[c] || "–"}</td>)}
              <td className="px-2 py-1.5 tabular-nums">{t.total}</td>
              <td className="px-2 py-1.5">100%</td>
            </tr>
          </tbody>
        </table>
      </div>
    </Card>
  );
}
