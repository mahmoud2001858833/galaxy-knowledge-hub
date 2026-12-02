import { Fragment, useCallback, useEffect, useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2, Clock, Download, Loader2, MinusCircle, RefreshCw, XCircle } from "lucide-react";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import * as XLSX from "xlsx";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { gradeSubmission, listSubmissions, type QuestionGrade, type SubmissionRow } from "@/lib/examCreator/api";
import { analyzeItems, FLAG_TEXT, summarize, totalScore, type ASubmission, type ItemStat } from "@/lib/examCreator/itemAnalysis";
import { LETTERS, QTYPE_LABEL, type ExamQuestion } from "@/lib/examCreator/types";

interface Props { open: boolean; onClose: () => void; token: string; title: string; questions: ExamQuestion[] }

const toA = (r: SubmissionRow): ASubmission => ({
  id: r.id, answers: r.answers ?? {}, results: r.results ?? {}, manual_scores: r.manual_scores ?? {}, cls: r.student_info?.class,
});

const pct = (x: number | null) => (x === null ? "—" : `${Math.round(x * 100)}%`);

function GradeIcon({ g }: { g?: QuestionGrade }) {
  if (g === "correct") return <CheckCircle2 className="h-4 w-4 text-success" aria-label="صحيحة" />;
  if (g === "manual") return <Clock className="h-4 w-4 text-warning" aria-label="تصحيح يدوي" />;
  if (g === "blank") return <MinusCircle className="h-4 w-4 text-muted-foreground" aria-label="بلا إجابة" />;
  return <XCircle className="h-4 w-4 text-destructive" aria-label="خاطئة" />;
}

/** p: green in the healthy middle band, warning outside it. */
const pTone = (p: number | null) => (p === null ? "" : p > 0.9 || p < 0.2 ? "text-warning" : "text-success");
const dTone = (d: number | null) => (d === null ? "" : d < 0 ? "text-destructive" : d < 0.2 ? "text-warning" : "text-success");

const chartConfig = { n: { label: "عدد الطلبة", color: "hsl(var(--chart-1))" } } satisfies ChartConfig;

export default function ExamResultsDialog({ open, onClose, token, title, questions }: Props) {
  const [rows, setRows] = useState<SubmissionRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const [saving, setSaving] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true); setErr("");
    try { setRows(await listSubmissions(token)); } catch (e) { setErr(e instanceof Error ? e.message : "تعذّر التحميل"); } finally { setLoading(false); }
  }, [token]);
  useEffect(() => { if (open) void load(); }, [open, load]);

  const aSubs = useMemo(() => rows.map(toA), [rows]);
  const items = useMemo(() => analyzeItems(questions, aSubs), [questions, aSubs]);
  const summary = useMemo(() => summarize(questions, aSubs, items), [questions, aSubs, items]);
  const flagged = items.filter((x) => x.flags.some((f) => f !== "ungraded"));
  const pendingTotal = rows.reduce((a, r) => a + (r.manual_pending || 0), 0);

  const grade = async (r: SubmissionRow, qid: number, score: number) => {
    setSaving(`${r.id}:${qid}`);
    try {
      const res = await gradeSubmission(token, r.id, { [qid]: score });
      setRows((all) => all.map((x) => (x.id === r.id ? { ...x, ...res } : x)));
    } catch (e) {
      setErr(e instanceof Error ? e.message : "تعذّر حفظ التصحيح");
    } finally {
      setSaving(null);
    }
  };

  const exportXlsx = () => {
    const wb = XLSX.utils.book_new();
    const results = rows.map((r) => {
      const a = toA(r);
      const line: Record<string, string | number> = {
        "الطالب": r.student_name, "الصف/الشعبة": r.student_info?.class ?? "",
        "العلامة": Math.round(totalScore(a, questions) * 100) / 100, "من": questions.length,
        "بانتظار التصحيح": r.manual_pending || 0,
        "الزمن (دقيقة)": r.time_taken_seconds != null ? Math.round(r.time_taken_seconds / 60) : "",
        "وقت التسليم": new Date(r.submitted_at).toLocaleString("ar"),
      };
      questions.forEach((q, i) => { line[`س${i + 1}`] = r.answers?.[String(q.id)] ?? ""; });
      return line;
    });
    const analysis = questions.map((q, i) => {
      const it = items[i];
      return {
        "السؤال": i + 1, "النوع": QTYPE_LABEL[q.type], "الوحدة": q.unit ?? "", "نص السؤال": q.question,
        "معامل الصعوبة": it.p ?? "", "معامل التمييز": it.d ?? "", "بلا إجابة": it.blank,
        "ملاحظات": it.flags.map((f) => FLAG_TEXT[f]).join("؛ "),
      };
    });
    for (const [name, data] of [["النتائج", results], ["تحليل الأسئلة", analysis]] as const) {
      const ws = XLSX.utils.json_to_sheet(data as object[]);
      ws["!views"] = [{ RTL: true }];
      XLSX.utils.book_append_sheet(wb, ws, name);
    }
    XLSX.writeFile(wb, `نتائج - ${title}.xlsx`);
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] max-w-5xl overflow-y-auto" dir="rtl">
        <DialogHeader><DialogTitle>نتائج: {title}</DialogTitle></DialogHeader>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" onClick={load} disabled={loading}><RefreshCw className="ml-1 h-4 w-4" />تحديث</Button>
          <Button size="sm" variant="outline" onClick={exportXlsx} disabled={!rows.length}><Download className="ml-1 h-4 w-4" />تصدير Excel</Button>
        </div>
        {loading && <Loader2 className="mx-auto h-6 w-6 animate-spin" />}
        {err && <p className="text-sm text-destructive">{err}</p>}
        {!loading && !err && rows.length === 0 && <p className="py-6 text-center text-muted-foreground">لا توجد تسليمات بعد.</p>}

        {rows.length > 0 && (
          <Tabs defaultValue="summary" dir="rtl">
            <TabsList>
              <TabsTrigger value="summary">الملخّص</TabsTrigger>
              <TabsTrigger value="items">تحليل الأسئلة{flagged.length ? ` (${flagged.length})` : ""}</TabsTrigger>
              <TabsTrigger value="students">الطلبة ({rows.length}){pendingTotal ? ` · ${pendingTotal} للتصحيح` : ""}</TabsTrigger>
            </TabsList>

            {/* ── الملخّص ── */}
            <TabsContent value="summary" className="space-y-4">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {([
                  ["عدد الطلبة", String(summary.n)],
                  ["المتوسط", `${summary.mean} / ${summary.max}`],
                  ["الوسيط", `${summary.median} / ${summary.max}`],
                  ["الثبات (ألفا)", summary.reliability === null ? "—" : String(summary.reliability)],
                ] as const).map(([k, v]) => (
                  <div key={k} className="rounded-2xl border border-border bg-card p-3">
                    <p className="text-xs text-muted-foreground">{k}</p>
                    <p className="text-xl font-bold">{v}</p>
                  </div>
                ))}
              </div>
              <div className="rounded-2xl border border-border bg-card p-3">
                <p className="mb-2 text-sm font-semibold">توزيع العلامات</p>
                <ChartContainer config={chartConfig} className="h-48 w-full">
                  <BarChart data={summary.bands.map((n, i) => ({ band: `${i * 10}–${i === 9 ? 100 : i * 10 + 9}%`, n }))}>
                    <CartesianGrid vertical={false} />
                    <XAxis dataKey="band" tickLine={false} axisLine={false} fontSize={11} />
                    <YAxis allowDecimals={false} width={24} tickLine={false} axisLine={false} />
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <Bar dataKey="n" fill="var(--color-n)" radius={6} />
                  </BarChart>
                </ChartContainer>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-2xl border border-border bg-card p-3 text-sm">
                  <p className="mb-2 font-semibold">حسب الشعبة</p>
                  {summary.byClass.map((c) => (
                    <div key={c.cls} className="flex justify-between border-b border-border py-1 last:border-0">
                      <span>{c.cls} <span className="text-xs text-muted-foreground">({c.n})</span></span><b>{c.meanPct}%</b>
                    </div>
                  ))}
                </div>
                <div className="rounded-2xl border border-border bg-card p-3 text-sm">
                  <p className="mb-2 font-semibold">حسب الوحدة (متوسط الصعوبة)</p>
                  {summary.byUnit.map((u) => (
                    <div key={u.unit} className="flex justify-between border-b border-border py-1 last:border-0">
                      <span className="truncate">{u.unit} <span className="text-xs text-muted-foreground">({u.questions} س)</span></span>
                      <b className={pTone(u.p)}>{pct(u.p)}</b>
                    </div>
                  ))}
                </div>
              </div>
              {summary.n < 6 && (
                <p className="text-xs text-muted-foreground">معامل التمييز والثبات يحتاجان 6 طلبة على الأقل ليكونا ذوي معنى.</p>
              )}
            </TabsContent>

            {/* ── تحليل الأسئلة ── */}
            <TabsContent value="items" className="space-y-3">
              <p className="text-xs text-muted-foreground">
                معامل الصعوبة = نسبة من أجاب صحيحاً (المثالي بين 30% و80%). معامل التمييز = الفرق بين أعلى 27% وأدنى 27% من الطلبة
                (0.3 فأكثر جيد، أقل من 0.2 ضعيف، والسالب يعني غالباً خطأً في مفتاح الإجابة).
              </p>
              {questions.map((q, i) => <ItemCard key={q.id} q={q} i={i} it={items[i]} />)}
            </TabsContent>

            {/* ── الطلبة ── */}
            <TabsContent value="students">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead><tr className="border-b border-border text-right">
                    <th className="p-2">الطالب</th><th className="p-2">الصف</th><th className="p-2">العلامة</th>
                    <th className="p-2">للتصحيح</th><th className="p-2">الزمن</th><th />
                  </tr></thead>
                  <tbody>
                    {rows.map((r) => (
                      <Fragment key={r.id}>
                        <tr className="border-b border-border">
                          <td className="p-2 font-medium">{r.student_name}{r.user_id && <Badge variant="secondary" className="mr-2 text-[10px]">حساب</Badge>}</td>
                          <td className="p-2">{r.student_info?.class ?? ""}</td>
                          <td className="p-2">{Math.round(totalScore(toA(r), questions) * 100) / 100} / {questions.length}</td>
                          <td className="p-2">{r.manual_pending ? <span className="text-warning">{r.manual_pending} سؤال</span> : "—"}</td>
                          <td className="p-2">{r.time_taken_seconds != null ? `${Math.round(r.time_taken_seconds / 60)} د` : ""}</td>
                          <td className="p-2"><Button size="sm" variant="ghost" onClick={() => setOpenId(openId === r.id ? null : r.id)}>{openId === r.id ? "إخفاء" : r.manual_pending ? "صحّح" : "الإجابات"}</Button></td>
                        </tr>
                        {openId === r.id && (
                          <tr><td colSpan={6} className="bg-muted/30 p-3">
                            <div className="space-y-2">
                              {questions.map((q, i) => {
                                const g = r.results?.[String(q.id)];
                                const manual = q.type === "short_answer" || q.type === "essay";
                                const given = r.manual_scores?.[String(q.id)];
                                return (
                                  <div key={q.id} className="space-y-1 rounded-xl border border-border bg-background p-2 text-xs">
                                    <div className="flex items-start gap-2 font-semibold"><GradeIcon g={g} />{i + 1}) [{QTYPE_LABEL[q.type]}] {q.question}</div>
                                    <div>إجابة الطالب: <b className="whitespace-pre-line">{r.answers?.[String(q.id)] || "—"}</b></div>
                                    {q.answer && <div className="text-success">الإجابة النموذجية: {q.answer}</div>}
                                    {manual && (
                                      <div className="flex flex-wrap items-center gap-1.5 pt-1">
                                        <span className="text-muted-foreground">علامة هذا السؤال:</span>
                                        {[0, 0.5, 1].map((v) => (
                                          <Button key={v} size="sm" variant={given === v ? "default" : "outline"} className="h-7 px-3"
                                            disabled={saving === `${r.id}:${q.id}`} onClick={() => grade(r, q.id, v)}>
                                            {v === 0.5 ? "½" : v}
                                          </Button>
                                        ))}
                                        {saving === `${r.id}:${q.id}` && <Loader2 className="h-4 w-4 animate-spin" />}
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          </td></tr>
                        )}
                      </Fragment>
                    ))}
                  </tbody>
                </table>
              </div>
            </TabsContent>
          </Tabs>
        )}
      </DialogContent>
    </Dialog>
  );
}

function ItemCard({ q, i, it }: { q: ExamQuestion; i: number; it: ItemStat }) {
  const issues = it.flags.filter((f) => f !== "ungraded");
  return (
    <div className={cn("space-y-2 rounded-2xl border bg-card p-3 text-sm", issues.length ? "border-warning/50" : "border-border")}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <p className="min-w-0 flex-1 font-semibold">{i + 1}) {q.question}</p>
        <div className="flex shrink-0 gap-3 text-xs">
          <span>الصعوبة <b className={pTone(it.p)}>{pct(it.p)}</b></span>
          <span>التمييز <b className={dTone(it.d)}>{it.d === null ? "—" : it.d}</b></span>
          {it.blank > 0 && <span className="text-muted-foreground">بلا إجابة {it.blank}</span>}
        </div>
      </div>
      {it.options && (
        <div className="grid gap-1 sm:grid-cols-2">
          {it.options.map((o, k) => (
            <div key={k} className={cn("flex justify-between rounded-lg border px-2 py-1 text-xs", o.isKey ? "border-success/50 bg-success/10" : "border-border")}>
              <span className="truncate">{LETTERS[k] ?? k + 1}. {o.option}{o.isKey && " ✓"}</span>
              <span className="text-muted-foreground">{o.count} (أعلى {o.upper} · أدنى {o.lower})</span>
            </div>
          ))}
        </div>
      )}
      {it.flags.map((f) => (
        <p key={f} className={cn("flex items-center gap-1.5 text-xs", f === "negative_discrimination" ? "text-destructive" : "text-warning")}>
          <AlertTriangle className="h-3.5 w-3.5 shrink-0" />{FLAG_TEXT[f]}
        </p>
      ))}
    </div>
  );
}
