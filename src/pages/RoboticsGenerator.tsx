import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { PageShell } from "@/components/layout/PageShell";
import { SEO } from "@/components/SEO";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Bot,
  Sparkles,
  ArrowRight,
  ChevronLeft,
  Loader2,
  Cpu,
  Cog,
  Zap,
  Code2,
  ShoppingCart,
  ListChecks,
  ShieldAlert,
  Rocket,
  Download,
  Copy,
  ExternalLink,
  Wrench,
} from "lucide-react";

type Component = {
  name: string;
  quantity: string;
  price: string;
  purpose: string;
  shopUrl?: string;
};

type RobotSpec = {
  robotName: string;
  summary: string;
  category: string;
  difficulty: string;
  estimatedCost: string;
  buildTime: string;
  components: Component[];
  mechanicalDesign: {
    frame: string;
    actuators: string;
    sensors: string;
    powerSystem: string;
  };
  electricalSchema: string;
  code: { language: string; filename: string; content: string };
  assemblySteps: string[];
  safetyTips: string[];
  futureUpgrades: string[];
};

const examples = [
  "روبوت يسقي النباتات تلقائياً عند جفاف التربة",
  "روبوت تنظيف منزلي يتجنب العقبات",
  "روبوت يتعرف على الوجوه ويرحّب بالضيوف",
  "روبوت طائر صغير لمراقبة المزروعات",
  "روبوت يتبع الخط لمسابقة المدرسة",
  "ذراع آلية تفرز القطع حسب اللون",
  "روبوت يساعد الكفيف ينبّهه للعوائق بالاهتزاز",
  "روبوت يقيس جودة الهواء بالصف ويعرضها على شاشة",
];

/** Choices that turn a one-line idea into a buildable brief (sent as extra lines of the idea). */
const LEVELS = ["مبتدئ", "متوسط", "متقدم"] as const;
const BOARDS = ["Arduino Uno", "ESP32", "Raspberry Pi", "micro:bit", "اختاره إنت"] as const;
const BUDGETS = ["حتى 20 دينار", "حتى 50 دينار", "حتى 100 دينار", "بدون حد"] as const;
const HISTORY_KEY = "robotGen:history";
type Saved = { at: number; idea: string; spec: RobotSpec };
const loadHistory = (): Saved[] => {
  try { return JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]"); } catch { return []; }
};

const Choice: React.FC<{ label: string; options: readonly string[]; value: string; onChange: (v: string) => void; disabled?: boolean }> = ({ label, options, value, onChange, disabled }) => (
  <div>
    <p className="mb-1.5 text-xs font-bold text-muted-foreground">{label}</p>
    <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button key={o} type="button" role="radio" aria-checked={value === o} disabled={disabled} onClick={() => onChange(o)}
          className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${value === o ? "bg-primary text-primary-foreground" : "border border-border bg-secondary text-muted-foreground hover:border-primary/40 hover:text-foreground"}`}>
          {o}
        </button>
      ))}
    </div>
  </div>
);

const RoboticsGenerator: React.FC = () => {
  const [idea, setIdea] = useState("");
  const [loading, setLoading] = useState(false);
  const [spec, setSpec] = useState<RobotSpec | null>(null);
  const [level, setLevel] = useState<string>(LEVELS[0]);
  const [board, setBoard] = useState<string>(BOARDS[0]);
  const [budget, setBudget] = useState<string>(BUDGETS[1]);
  const [history, setHistory] = useState<Saved[]>(loadHistory);
  const { toast } = useToast();

  const generate = async () => {
    if (idea.trim().length < 5) {
      toast({
        title: "أدخل وصفاً أطول",
        description: "صف فكرة الروبوت بـ 5 أحرف على الأقل",
        variant: "destructive",
      });
      return;
    }
    setLoading(true);
    setSpec(null);
    try {
      const { data, error } = await supabase.functions.invoke(
        "robotics-generator",
        {
          body: {
            idea: `${idea.trim()}\n\nمستوى الطالب: ${level}. لوحة التحكم: ${board === "اختاره إنت" ? "اختر الأنسب" : board}. الميزانية: ${budget}${budget === "بدون حد" ? "" : " أردني"}. اكتب الشرح بالعربي المبسّط وخلي القطع متوفرة بالأردن قدر الإمكان.`,
          },
        }
      );
      if (error) throw error;
      const payload = data as (RobotSpec & { error?: string }) | null;
      if (payload?.error) throw new Error(payload.error);
      setSpec(payload);
      if (payload) {
        const next = [{ at: Date.now(), idea: idea.trim(), spec: payload }, ...history.filter((h) => h.spec.robotName !== payload.robotName)].slice(0, 6);
        setHistory(next);
        try { localStorage.setItem(HISTORY_KEY, JSON.stringify(next)); } catch { /* storage full: keep in memory */ }
      }
      toast({ title: "تم توليد الروبوت بنجاح ✨" });
    } catch (e: unknown) {
      toast({
        title: "تعذّر التوليد",
        description: e instanceof Error ? e.message : "حاول لاحقاً",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const copyCode = () => {
    if (!spec) return;
    navigator.clipboard.writeText(spec.code.content);
    toast({ title: "تم نسخ الكود" });
  };

  const downloadCode = () => {
    if (!spec) return;
    const blob = new Blob([spec.code.content], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = spec.code.filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const downloadFullSpec = () => {
    if (!spec) return;
    const blob = new Blob([JSON.stringify(spec, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${spec.robotName.replace(/\s+/g, "_")}_specs.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <PageShell>
      <SEO
        title="مولّد الروبوتات بالذكاء الاصطناعي | آفاق العلم"
        description="صف فكرة الروبوت بالعربية واحصل على مخططات كاملة، كود Arduino، وقائمة مكونات بأسعار حقيقية."
        canonicalUrl="/robotics/generator"
      />

      {/* Hero */}
      <section
        className="afaq-on-color relative mb-10 overflow-hidden rounded-[2.5rem] px-6 py-10 text-white sm:px-12 sm:py-14"
        style={{ background: "linear-gradient(120deg, hsl(var(--gold)), hsl(var(--chart-5)))" }}
      >
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0 [mask-image:linear-gradient(to_left,black,transparent_80%)]"
        >
          <span className="afaq-mosaic afaq-mosaic-light block h-full w-full" />
        </span>
        <Bot
          aria-hidden
          className="pointer-events-none absolute -bottom-10 -left-6 h-56 w-56 -rotate-12 text-white/15 sm:h-72 sm:w-72"
        />
        <div className="relative max-w-3xl">
          <nav
            aria-label="مسار الصفحة"
            className="mb-5 flex flex-wrap items-center gap-1.5 text-xs text-white/80"
          >
            <Link to="/" className="hover:text-white transition-colors">
              الرئيسية
            </Link>
            <ChevronLeft className="h-3 w-3" aria-hidden />
            <Link to="/ai" className="hover:text-white transition-colors">
              الذكاء الاصطناعي
            </Link>
            <ChevronLeft className="h-3 w-3" aria-hidden />
            <Link to="/robotics" className="hover:text-white transition-colors">
              الروبوتات
            </Link>
            <ChevronLeft className="h-3 w-3" aria-hidden />
            <span className="text-white font-semibold">مولّد الروبوتات</span>
          </nav>

          <div className="mb-4 flex flex-wrap items-center gap-3">
            <span
              className="grid h-14 w-14 place-items-center rounded-2xl ring-1 ring-white/30 backdrop-blur-sm"
              style={{ backgroundColor: "hsl(0 0% 100% / 0.2)" }}
            >
              <Bot className="h-7 w-7" aria-hidden />
            </span>
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 ring-1 ring-white/30 backdrop-blur-sm"
              style={{ backgroundColor: "hsl(0 0% 100% / 0.16)" }}
            >
              <Sparkles className="h-4 w-4 text-white" aria-hidden />
              <span className="text-xs font-bold text-white">مدعوم بـ Gemini 2.5 Pro</span>
            </motion.div>
          </div>

          <motion.h1
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.08 }}
            className="text-3xl font-black leading-tight sm:text-5xl"
          >
            مولّد الروبوتات بالذكاء الاصطناعي
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.16 }}
            className="mt-3 max-w-2xl text-base leading-relaxed text-white/90 sm:text-lg"
          >
            صف فكرة روبوتك بالعربية واحصل على مخططات هندسية كاملة، كود Arduino قابل للتنفيذ،
            وقائمة مكونات بأسعار حقيقية وروابط شراء.
          </motion.p>

          <div className="mt-5">
            <Link
              to="/robotics"
              className="inline-flex items-center gap-2 rounded-2xl px-4 py-2 text-xs font-bold text-white ring-1 ring-white/30 backdrop-blur-sm transition hover:opacity-90"
              style={{ backgroundColor: "hsl(0 0% 100% / 0.16)" }}
            >
              <ArrowRight className="h-4 w-4" aria-hidden />
              <span>العودة إلى الروبوتات</span>
            </Link>
          </div>
        </div>
      </section>

      {/* Input */}
      <section className="mb-10">
        <div className="mx-auto max-w-3xl">
          <Card className="rounded-3xl border border-border bg-card p-6 shadow-sm sm:p-8">
            <label className="mb-3 block text-sm font-bold text-foreground">
              صف فكرة الروبوت بالتفصيل
            </label>
            <Textarea
              value={idea}
              onChange={(e) => setIdea(e.target.value)}
              placeholder="مثال: روبوت ذكي يتجول في المنزل ويتعرف على الوجوه، وعند رؤية شخص غريب يرسل تنبيهاً للهاتف..."
              className="min-h-[140px] rounded-2xl border-border bg-secondary text-base text-foreground placeholder:text-muted-foreground resize-none"
              disabled={loading}
            />

            <div className="mt-4 flex flex-wrap gap-2">
              {examples.map((ex) => (
                <button
                  key={ex}
                  type="button"
                  onClick={() => setIdea(ex)}
                  disabled={loading}
                  className="rounded-full border border-border bg-secondary px-3 py-1.5 text-xs font-medium text-muted-foreground transition hover:border-primary/40 hover:bg-accent hover:text-foreground"
                >
                  {ex}
                </button>
              ))}
            </div>

            <div className="mt-6 grid gap-4 sm:grid-cols-3">
              <Choice label="مستواك" options={LEVELS} value={level} onChange={setLevel} disabled={loading} />
              <Choice label="لوحة التحكم" options={BOARDS} value={board} onChange={setBoard} disabled={loading} />
              <Choice label="الميزانية" options={BUDGETS} value={budget} onChange={setBudget} disabled={loading} />
            </div>

            <Button
              onClick={generate}
              disabled={loading}
              size="lg"
              className="mt-6 h-14 w-full rounded-2xl bg-primary text-base font-bold text-primary-foreground hover:bg-primary/90"
            >
              {loading ? (
                <>
                  <Loader2 className="ml-2 h-5 w-5 animate-spin" />
                  يبني الذكاء الاصطناعي روبوتك...
                </>
              ) : (
                <>
                  <Sparkles className="ml-2 h-5 w-5" />
                  ولّد المواصفات الكاملة
                </>
              )}
            </Button>
          </Card>

          {history.length > 0 && (
            <div className="mt-6">
              <p className="mb-2 text-sm font-black text-foreground">تصاميمي السابقة</p>
              <div className="flex flex-wrap gap-2">
                {history.map((h) => (
                  <button key={h.at} type="button" onClick={() => { setSpec(h.spec); setIdea(h.idea); }}
                    className={`inline-flex items-center gap-1.5 rounded-2xl border px-3 py-2 text-xs font-bold transition ${spec?.robotName === h.spec.robotName ? "border-primary bg-primary/10 text-primary" : "border-border bg-card text-foreground hover:border-primary/40"}`}>
                    <Bot className="h-3.5 w-3.5" />{h.spec.robotName}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Results */}
      <AnimatePresence>
        {spec && (
          <motion.section
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            className="pb-6"
          >
            <div className="mx-auto max-w-6xl space-y-6">
              {/* Title card */}
              <Card className="relative overflow-hidden rounded-3xl border border-border bg-card p-6 shadow-sm sm:p-8">
                <span
                  aria-hidden
                  className="pointer-events-none absolute inset-x-0 top-0 h-1.5 bg-gradient-to-l from-brand-from to-brand-to"
                />
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-[260px] flex-1">
                    <h2 className="mb-2 text-2xl font-black text-foreground sm:text-4xl">
                      {spec.robotName}
                    </h2>
                    <p className="mb-4 text-base text-muted-foreground sm:text-lg">
                      {spec.summary}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <Badge
                        variant="outline"
                        style={{
                          backgroundColor: "hsl(var(--chart-4) / 0.12)",
                          borderColor: "hsl(var(--chart-4) / 0.3)",
                          color: "hsl(var(--chart-4))",
                        }}
                      >
                        {spec.category}
                      </Badge>
                      <Badge
                        variant="outline"
                        style={{
                          backgroundColor: "hsl(var(--chart-1) / 0.12)",
                          borderColor: "hsl(var(--chart-1) / 0.3)",
                          color: "hsl(var(--chart-1))",
                        }}
                      >
                        {spec.difficulty}
                      </Badge>
                      <Badge
                        variant="outline"
                        className="border-success/30 bg-success/10 text-success"
                      >
                        💰 {spec.estimatedCost}
                      </Badge>
                      <Badge
                        variant="outline"
                        className="border-warning/30 bg-warning/10 text-warning"
                      >
                        ⏱ {spec.buildTime}
                      </Badge>
                    </div>
                  </div>
                  <Button
                    onClick={downloadFullSpec}
                    variant="outline"
                    className="rounded-xl border-border text-foreground hover:bg-secondary"
                  >
                    <Download className="ml-2 h-4 w-4" />
                    تنزيل المواصفات
                  </Button>
                </div>
              </Card>

              {/* Mechanical Design */}
              <Card className="rounded-3xl border border-border bg-card p-6 shadow-sm">
                <div className="mb-4 flex items-center gap-3">
                  <Cog className="h-6 w-6 text-primary" />
                  <h3 className="text-xl font-bold text-foreground">التصميم الميكانيكي</h3>
                </div>
                <div className="grid gap-4 md:grid-cols-2">
                  {[
                    { label: "الهيكل", val: spec.mechanicalDesign.frame, icon: Wrench },
                    { label: "المحركات", val: spec.mechanicalDesign.actuators, icon: Cog },
                    { label: "الحساسات", val: spec.mechanicalDesign.sensors, icon: Cpu },
                    { label: "نظام الطاقة", val: spec.mechanicalDesign.powerSystem, icon: Zap },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="rounded-2xl border border-border bg-secondary p-4"
                    >
                      <div className="mb-2 flex items-center gap-2 text-primary">
                        <item.icon className="h-4 w-4" />
                        <span className="text-sm font-semibold">{item.label}</span>
                      </div>
                      <p className="text-sm leading-relaxed text-muted-foreground">{item.val}</p>
                    </div>
                  ))}
                </div>
              </Card>

              {/* Electrical schema */}
              <Card className="rounded-3xl border border-border bg-card p-6 shadow-sm">
                <div className="mb-4 flex items-center gap-3">
                  <Zap className="h-6 w-6 text-warning" />
                  <h3 className="text-xl font-bold text-foreground">المخطط الكهربائي</h3>
                </div>
                <div className="whitespace-pre-line rounded-2xl border border-border bg-secondary p-5 text-sm leading-loose text-foreground">
                  {spec.electricalSchema}
                </div>
              </Card>

              {/* Components */}
              <Card className="rounded-3xl border border-border bg-card p-6 shadow-sm">
                <div className="mb-4 flex items-center gap-3">
                  <ShoppingCart className="h-6 w-6 text-success" />
                  <h3 className="text-xl font-bold text-foreground">
                    قائمة المكونات ({spec.components.length})
                  </h3>
                </div>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {spec.components.map((c, i) => (
                    <div
                      key={i}
                      className="rounded-2xl border border-border bg-secondary p-4 transition hover:border-primary/40"
                    >
                      <div className="mb-2 flex items-start justify-between gap-2">
                        <h4 className="font-bold text-foreground">{c.name}</h4>
                        <Badge
                          variant="outline"
                          className="border-success/30 bg-success/10 text-success"
                        >
                          ×{c.quantity}
                        </Badge>
                      </div>
                      <p className="mb-2 text-xs text-muted-foreground">{c.purpose}</p>
                      <div className="flex items-center justify-between border-t border-border pt-2">
                        <span className="text-sm font-semibold text-success">{c.price}</span>
                        {c.shopUrl && (
                          <a
                            href={c.shopUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                          >
                            شراء <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </Card>

              {/* Code */}
              <Card className="rounded-3xl border border-border bg-card p-6 shadow-sm">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <Code2 className="h-6 w-6" style={{ color: "hsl(var(--chart-4))" }} />
                    <div>
                      <h3 className="text-xl font-bold text-foreground">{spec.code.filename}</h3>
                      <p className="text-xs text-muted-foreground">{spec.code.language}</p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={copyCode}
                      className="rounded-xl border-border text-foreground hover:bg-secondary"
                    >
                      <Copy className="ml-1 h-3 w-3" /> نسخ
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={downloadCode}
                      className="rounded-xl border-border text-foreground hover:bg-secondary"
                    >
                      <Download className="ml-1 h-3 w-3" /> تنزيل
                    </Button>
                  </div>
                </div>
                <pre
                  dir="ltr"
                  className="max-h-[500px] overflow-x-auto overflow-y-auto rounded-2xl border border-border bg-secondary p-5 font-mono text-sm leading-relaxed text-foreground"
                >
                  <code>{spec.code.content}</code>
                </pre>
              </Card>

              {/* Assembly */}
              <Card className="rounded-3xl border border-border bg-card p-6 shadow-sm">
                <div className="mb-4 flex items-center gap-3">
                  <ListChecks className="h-6 w-6 text-primary" />
                  <h3 className="text-xl font-bold text-foreground">خطوات التجميع</h3>
                </div>
                <ol className="space-y-3">
                  {spec.assemblySteps.map((s, i) => (
                    <li
                      key={i}
                      className="flex gap-3 rounded-2xl border border-border bg-secondary p-3.5"
                    >
                      <span className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
                        {i + 1}
                      </span>
                      <span className="text-sm leading-relaxed text-foreground">{s}</span>
                    </li>
                  ))}
                </ol>
              </Card>

              {/* Safety + Future */}
              <div className="grid gap-6 md:grid-cols-2">
                <Card className="rounded-3xl border border-destructive/30 bg-card p-6 shadow-sm">
                  <div className="mb-4 flex items-center gap-3">
                    <ShieldAlert className="h-6 w-6 text-destructive" />
                    <h3 className="text-xl font-bold text-foreground">نصائح الأمان</h3>
                  </div>
                  <ul className="space-y-2">
                    {spec.safetyTips.map((t, i) => (
                      <li key={i} className="flex gap-2 text-sm text-foreground">
                        <span className="text-destructive">⚠</span>
                        <span>{t}</span>
                      </li>
                    ))}
                  </ul>
                </Card>

                <Card className="rounded-3xl border border-success/30 bg-card p-6 shadow-sm">
                  <div className="mb-4 flex items-center gap-3">
                    <Rocket className="h-6 w-6 text-success" />
                    <h3 className="text-xl font-bold text-foreground">ترقيات مستقبلية</h3>
                  </div>
                  <ul className="space-y-2">
                    {spec.futureUpgrades.map((u, i) => (
                      <li key={i} className="flex gap-2 text-sm text-foreground">
                        <span className="text-success">🚀</span>
                        <span>{u}</span>
                      </li>
                    ))}
                  </ul>
                </Card>
              </div>
            </div>
          </motion.section>
        )}
      </AnimatePresence>
    </PageShell>
  );
};

export default RoboticsGenerator;
