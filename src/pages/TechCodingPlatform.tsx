import React, { useState, useRef, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Link, useSearchParams } from "react-router-dom";
import SafeCodeEditor from "@/components/code/SafeCodeEditor";
import {
  ChevronLeft, Sparkles, Wrench, Bot, Code2, Save, Download, Upload,
  Loader2, Send, Eye, FileCode, RefreshCcw, Copy, Trash2, Cpu, Zap,
} from "lucide-react";
import { PageShell } from "@/components/layout/PageShell";
import { SEO } from "@/components/SEO";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { streamAI } from "@/services/resilientStreamingService";

type Tab = "ai-code" | "fix-code" | "build-platform" | "platform-eval";

const LANGUAGES = [
  { value: "javascript", label: "JavaScript" },
  { value: "typescript", label: "TypeScript" },
  { value: "python", label: "Python" },
  { value: "html", label: "HTML" },
  { value: "css", label: "CSS" },
  { value: "java", label: "Java" },
  { value: "cpp", label: "C++" },
  { value: "csharp", label: "C#" },
  { value: "php", label: "PHP" },
  { value: "go", label: "Go" },
  { value: "rust", label: "Rust" },
  { value: "sql", label: "SQL" },
];

const TAB_ALIASES: Record<string, Tab> = {
  "ai-code": "ai-code",
  "ai-assistant": "ai-code",
  "fix-code": "fix-code",
  "code-fixer": "fix-code",
  "build-platform": "build-platform",
  "platform-eval": "platform-eval",
};

const isGJUPath = () => {
  if (typeof window === "undefined") return false;
  return (window.location.pathname || "").startsWith("/gju");
};

const TechCodingPlatform = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const isGJU = isGJUPath();
  const allowedTabs: Tab[] = isGJU ? ["fix-code", "platform-eval"] : ["ai-code", "fix-code", "build-platform"];
  const requestedTab = searchParams.get("tab");
  const initial: Tab =
    requestedTab && TAB_ALIASES[requestedTab] && allowedTabs.includes(TAB_ALIASES[requestedTab])
      ? TAB_ALIASES[requestedTab]
      : (isGJU ? "fix-code" : "ai-code");
  const [tab, setTab] = useState<Tab>(initial);

  useEffect(() => {
    const t = searchParams.get("tab");
    if (t && TAB_ALIASES[t] && allowedTabs.includes(TAB_ALIASES[t]) && TAB_ALIASES[t] !== tab) {
      setTab(TAB_ALIASES[t]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const changeTab = (newTab: Tab) => {
    setTab(newTab);
    setSearchParams({ tab: newTab }, { replace: true });
  };

  return (
    <PageShell className="max-w-[1400px]">
      <SEO
        title="تعلّم البرمجة | آفاق العلم"
        description="بيئة برمجة متكاملة بالذكاء الاصطناعي: توليد الكود، تصحيحه، وبناء منصات كاملة"
        canonicalUrl="/btec/it/programming"
      />

      <section
        className="afaq-on-color relative mb-8 overflow-hidden rounded-[2.5rem] px-6 py-10 text-white sm:px-12 sm:py-14"
        style={{ background: "linear-gradient(120deg, hsl(var(--primary)), hsl(var(--brand-to)))" }}
      >
        <span aria-hidden className="pointer-events-none absolute inset-0 [mask-image:linear-gradient(to_left,black,transparent_80%)]">
          <span className="afaq-mosaic afaq-mosaic-light block h-full w-full" />
        </span>
        <Cpu aria-hidden className="pointer-events-none absolute -bottom-10 -left-6 h-56 w-56 -rotate-12 text-white/15 sm:h-72 sm:w-72" />
        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <nav aria-label="مسار الصفحة" className="mb-5 flex flex-wrap items-center gap-1.5 text-xs text-white/80">
              <Link to="/" className="hover:text-white">الرئيسية</Link>
              <ChevronLeft className="h-3 w-3" aria-hidden />
              <Link to="/btec" className="hover:text-white">BTEC</Link>
              <ChevronLeft className="h-3 w-3" aria-hidden />
              <Link to="/btec/information-technology" className="hover:text-white">تكنولوجيا المعلومات</Link>
              <ChevronLeft className="h-3 w-3" aria-hidden />
              <span className="text-white">تعلّم البرمجة</span>
            </nav>
            <span
              className="mb-4 grid h-14 w-14 place-items-center rounded-2xl ring-1 ring-white/30 backdrop-blur-sm"
              style={{ backgroundColor: "rgb(255 255 255 / 0.2)" }}
            >
              <Cpu className="h-7 w-7" aria-hidden />
            </span>
            <h1 className="text-3xl font-black leading-tight sm:text-5xl">تعلّم البرمجة</h1>
            <p className="mt-3 text-base leading-relaxed text-white/90 sm:text-lg">
              منصة البرمجة الذكية: توليد الكود، تصحيحه، وبناء منصات كاملة بالذكاء الاصطناعي.
            </p>
          </div>

          <div
            className="inline-flex w-fit items-center gap-2 rounded-full px-4 py-2 ring-1 ring-white/30 backdrop-blur-sm"
            style={{ backgroundColor: "rgb(255 255 255 / 0.16)" }}
          >
            <span className="h-2 w-2 rounded-full bg-success animate-pulse" />
            <span className="text-xs font-bold text-white">AI متصل (Multi-Model)</span>
          </div>
        </div>
      </section>

      {/* Tab switcher */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-wrap gap-3 justify-center mb-8"
      >
        {(
          [
            { id: "ai-code" as Tab, icon: Sparkles, label: "كتابة الكود بالذكاء الاصطناعي" },
            { id: "fix-code" as Tab, icon: Wrench, label: "تصليح الكود" },
            { id: "build-platform" as Tab, icon: Bot, label: "بناء منصة كاملة بالـAI" },
            { id: "platform-eval" as Tab, icon: Sparkles, label: "تقييم المنصات" },
          ] as const
        ).filter((t) => allowedTabs.includes(t.id)).map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => changeTab(t.id)}
              className={`group relative px-6 py-3 rounded-2xl font-bold transition-all duration-300 ${
                active
                  ? "afaq-on-color text-white shadow-lg"
                  : "text-muted-foreground hover:text-foreground bg-card hover:bg-secondary border border-border shadow-sm"
              }`}
            >
              {active && (
                <motion.div
                  layoutId="active-tab"
                  className="absolute inset-0 rounded-2xl bg-gradient-to-r from-brand-from to-brand-to shadow-md"
                  transition={{ type: "spring", stiffness: 300, damping: 30 }}
                />
              )}
              <span className="relative flex items-center gap-2">
                <Icon className="w-5 h-5" />
                {t.label}
              </span>
            </button>
          );
        })}
      </motion.div>

      {/* Content */}
      <div className="pb-6">
        <AnimatePresence mode="wait">
          {tab === "ai-code" && <AICodeStudio key="ai-code" />}
          {tab === "fix-code" && <CodeFixerStudio key="fix-code" />}
          {tab === "build-platform" && <PlatformBuilder key="build-platform" />}
          {tab === "platform-eval" && <PlatformEvaluator key="platform-eval" />}
        </AnimatePresence>
      </div>
    </PageShell>
  );
};

/* ============================== AI CODE STUDIO ============================== */
const AICodeStudio = () => {
  const [language, setLanguage] = useState("javascript");
  const [prompt, setPrompt] = useState("");
  const [code, setCode] = useState("// اكتب وصفاً للكود الذي تريده وسيقوم الذكاء الاصطناعي بتوليده هنا\n");
  const [explanation, setExplanation] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPreview, setShowPreview] = useState(true);
  const [projectTitle, setProjectTitle] = useState("");
  const [saving, setSaving] = useState(false);

  const generate = async () => {
    if (!prompt.trim()) return toast.error("اكتب وصفاً للكود");
    setLoading(true);
    try {
      const sysPrompt = `أنت مهندس برمجيات خبير. المطلوب توليد كود برمجي احترافي وكامل بلغة ${language} بناءً على طلب المستخدم.
قم بإرجاع كائن JSON صالح فقط بالشكل التالي:
{
  "code": "الكود البرمجي الكامل هنا جاهز للتشغيل",
  "explanation": "شرح واضح ومختصر باللغة العربية لكيفية عمل الكود"
}`;

      const raw = await streamAI({
        messages: [
          { role: "system", content: sysPrompt },
          { role: "user", content: `اللغة: ${language}\nالطلب: ${prompt}\n${code && !code.startsWith("//") ? `الكود الحالي:\n${code}` : ""}` }
        ],
        temperature: 0.3,
      });

      const cleaned = (typeof raw === "string" ? raw : (raw as { text?: string })?.text ?? "").replace(/```json\s*/gi, "").replace(/```\s*/g, "").trim();
      const jsonMatch = cleaned.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        setCode(parsed.code || "");
        setExplanation(parsed.explanation || "");
      } else {
        setCode(cleaned);
        setExplanation("تم توليد الكود بنجاح.");
      }
      toast.success("تم توليد الكود ✨");
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "فشل التوليد");
    } finally {
      setLoading(false);
    }
  };

  const saveAsProject = async () => {
    if (!projectTitle.trim()) return toast.error("أدخل اسم المشروع");
    setSaving(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        toast.error("سجل الدخول أولاً لحفظ المشروع");
        navigate_to_auth();
        return;
      }
      const { data: project, error } = await supabase
        .from("ai_builder_projects")
        .insert({ title: projectTitle, description: prompt, user_id: user.id, project_type: "code" })
        .select()
        .single();
      if (error) throw error;

      const ext = language === "javascript" ? "js" : language === "typescript" ? "ts" : language;
      await supabase.from("ai_builder_files").insert({
        project_id: project.id,
        user_id: user.id,
        file_name: `main.${ext}`,
        file_path: `/main.${ext}`,
        file_type: language,
        content: code,
      });
      toast.success("تم حفظ المشروع بنجاح 🚀");
      setProjectTitle("");
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "فشل الحفظ");
    } finally {
      setSaving(false);
    }
  };

  const navigate_to_auth = () => (window.location.href = "/auth");

  const downloadCode = () => {
    const ext = language === "javascript" ? "js" : language === "typescript" ? "ts" : language;
    const blob = new Blob([code], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `code.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const isPreviewable = ["html", "css", "javascript", "typescript", "python"].includes(language);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="grid lg:grid-cols-[420px_1fr] gap-6"
    >
      {/* Left: AI prompt panel */}
      <div className="space-y-4">
        <div className="rounded-3xl border border-border bg-card p-6 shadow-sm">
          <div className="flex items-center gap-3 mb-4">
            <div className="afaq-on-color w-10 h-10 rounded-2xl bg-gradient-to-br from-brand-from to-brand-to text-white flex items-center justify-center shadow-sm">
              <Sparkles className="w-5 h-5" />
            </div>
            <h2 className="text-lg font-bold text-card-foreground">مساعد البرمجة الذكي</h2>
          </div>

          <label className="text-xs text-muted-foreground mb-1 block font-semibold">لغة البرمجة</label>
          <Select value={language} onValueChange={setLanguage}>
            <SelectTrigger className="bg-background border-border text-foreground mb-4">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="bg-popover border-border text-popover-foreground">
              {LANGUAGES.map((l) => (
                <SelectItem key={l.value} value={l.value}>{l.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <label className="text-xs text-muted-foreground mb-1 block font-semibold">وصف ما تريده</label>
          <Textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="مثال: دالة تحسب أعداد فيبوناتشي بطريقة العودية مع memoization"
            className="bg-background border-border text-foreground min-h-[120px] resize-none mb-4 rounded-2xl"
          />

          <Button
            onClick={generate}
            disabled={loading}
            className="w-full rounded-2xl bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Zap className="w-4 h-4" />}
            <span className="mr-2">{loading ? "جارٍ التوليد..." : "توليد الكود"}</span>
          </Button>
        </div>

        {explanation && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="rounded-3xl border border-border bg-card p-5 shadow-sm"
          >
            <h3 className="text-sm font-bold text-primary mb-2">شرح الكود</h3>
            <p className="text-sm text-muted-foreground whitespace-pre-wrap leading-relaxed">{explanation}</p>
          </motion.div>
        )}

        {/* Save as project */}
        <div className="rounded-3xl border border-border bg-card p-5 space-y-3 shadow-sm">
          <h3 className="text-sm font-bold flex items-center gap-2 text-card-foreground">
            <Save className="w-4 h-4 text-primary" /> رفع كمشروع
          </h3>
          <Input
            value={projectTitle}
            onChange={(e) => setProjectTitle(e.target.value)}
            placeholder="اسم المشروع"
            className="bg-background border-border text-foreground rounded-2xl"
          />
          <Button
            onClick={saveAsProject}
            disabled={saving}
            variant="outline"
            className="w-full rounded-2xl border-primary/30 bg-primary/10 text-primary hover:bg-primary/20"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
            <span className="mr-2">حفظ كمشروع</span>
          </Button>
        </div>
      </div>

      {/* Right: Editor + Preview */}
      <div className="rounded-3xl border border-border bg-foreground text-background overflow-hidden shadow-sm">
        <div className="flex items-center justify-between px-4 py-3 border-b border-background/15">
          <div className="flex items-center gap-2">
            <FileCode className="w-4 h-4 text-primary" />
            <span className="text-sm font-medium">main.{language === "javascript" ? "js" : language === "typescript" ? "ts" : language}</span>
          </div>
          <div className="flex items-center gap-2">
            {isPreviewable && (
              <Button size="sm" variant="ghost" onClick={() => setShowPreview((v) => !v)} className="text-background/80 hover:text-background hover:bg-background/10">
                <Eye className="w-4 h-4 ml-1" />
                {showPreview ? "إخفاء المعاينة" : "معاينة حية"}
              </Button>
            )}
            <Button size="sm" variant="ghost" onClick={downloadCode} className="text-background/80 hover:text-background hover:bg-background/10">
              <Download className="w-4 h-4" />
            </Button>
          </div>
        </div>

        <div className={`grid ${showPreview && isPreviewable ? "md:grid-cols-2" : "grid-cols-1"} divide-x divide-background/15`}>
          <div className="h-[600px]">
            <SafeCodeEditor
              height="600px"
              language={language}
              value={code}
              onChange={(v) => setCode(v || "")}
              theme="vs-dark"
              options={{
                fontSize: 14,
                minimap: { enabled: false },
                fontLigatures: true,
                smoothScrolling: true,
                cursorBlinking: "smooth",
                scrollBeyondLastLine: false,
                padding: { top: 16 },
              }}
            />
          </div>
          {showPreview && isPreviewable && <LivePreview code={code} language={language} />}
        </div>
      </div>
    </motion.div>
  );
};

/* ============================== LIVE PREVIEW ============================== */
const LivePreview = ({ code, language }: { code: string; language: string }) => {
  const [src, setSrc] = useState("");
  const [runKey, setRunKey] = useState(0);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  const buildSrc = (lang: string, src: string) => {
    const base = `<!doctype html><html><head><meta charset="utf-8"><style>
      body{background:hsl(231 41% 7%);color:hsl(233 21% 92%);font-family:ui-monospace,SFMono-Regular,Menlo,monospace;padding:16px;margin:0;line-height:1.6}
      #__console{white-space:pre-wrap;font-size:13px}
      #__console .err{color:hsl(0 100% 71%)}
      #__console .warn{color:hsl(43 100% 70%)}
      #__console .info{color:hsl(199 95% 74%)}
      #__app{margin-top:12px}
      .py-loading{color:hsl(255 92% 76%);display:flex;align-items:center;gap:8px}
      .py-loading::before{content:"";width:14px;height:14px;border:2px solid hsl(255 92% 76%);border-top-color:transparent;border-radius:50%;display:inline-block;animation:spin 0.8s linear infinite}
      @keyframes spin{to{transform:rotate(360deg)}}
    </style></head><body>`;
    const consoleSetup = `
      const __out=document.createElement('div');__out.id='__console';document.body.appendChild(__out);
      const __print=(cls,args)=>{const line=document.createElement('div');if(cls)line.className=cls;line.textContent=args.map(a=>{try{return typeof a==='object'?JSON.stringify(a,null,2):String(a)}catch(e){return String(a)}}).join(' ');__out.appendChild(line)};
      const __origConsole=window.console;
      window.console={log:(...a)=>__print('',a),error:(...a)=>__print('err',a),warn:(...a)=>__print('warn',a),info:(...a)=>__print('info',a)};
      window.addEventListener('error',e=>__print('err',['Error:',e.message]));
      window.addEventListener('unhandledrejection',e=>__print('err',['Promise:',e.reason]));
    `;

    if (lang === "html") {
      return src;
    }
    if (lang === "css") {
      return `${base}<style>${src}</style>
        <div style="background:hsl(0 0% 100%);color:hsl(0 0% 7%);padding:20px;border-radius:8px;margin-bottom:12px">
          <h1>عنوان رئيسي</h1>
          <p>فقرة نموذجية لاختبار التصميم.</p>
          <button>زر</button> <a href="#">رابط</a>
          <ul><li>عنصر ١</li><li>عنصر ٢</li></ul>
        </div></body></html>`;
    }
    if (lang === "javascript") {
      return `${base}<div id="app"></div><script>${consoleSetup}try{${src}}catch(e){console.error(e.message)}</script></body></html>`;
    }
    if (lang === "typescript") {
      return `${base}<div id="app"></div>
        <script src="https://unpkg.com/@babel/standalone@7.24.7/babel.min.js"></script>
        <script>${consoleSetup}try{const __js=Babel.transform(${JSON.stringify(src)},{presets:['typescript'],filename:'f.ts'}).code;(0,eval)(__js)}catch(e){console.error(e.message)}</script></body></html>`;
    }
    if (lang === "python") {
      return `${base}<div class="py-loading">جارٍ تحميل بيئة Python...</div>
        <script src="https://cdn.jsdelivr.net/pyodide/v0.26.2/full/pyodide.js"></script>
        <script>${consoleSetup}
          (async()=>{
            try{
              const py=await loadPyodide();
              document.querySelector('.py-loading')?.remove();
              py.setStdout({batched:s=>console.log(s)});
              py.setStderr({batched:s=>console.error(s)});
              await py.runPythonAsync(${JSON.stringify(src)});
            }catch(e){console.error(e.message||e)}
          })();
        </script></body></html>`;
    }
    return base + "</body></html>";
  };

  useEffect(() => {
    setSrc(buildSrc(language, code));
  }, [code, language, runKey]);

  return (
    <div className="flex flex-col h-[600px] bg-foreground text-background">
      <div className="flex items-center justify-between px-3 py-2 border-b border-background/15">
        <span className="text-xs text-background/70 flex items-center gap-1.5">
          <Eye className="w-3.5 h-3.5" /> معاينة حية {language === "python" && "(Pyodide)"}
        </span>
        <Button
          size="sm"
          variant="ghost"
          onClick={() => setRunKey((k) => k + 1)}
          className="h-7 text-xs text-background/80 hover:text-background hover:bg-background/10"
        >
          <RefreshCcw className="w-3 h-3 ml-1" /> تشغيل
        </Button>
      </div>
      <iframe
        ref={iframeRef}
        srcDoc={src}
        title="preview"
        sandbox="allow-scripts"
        className="flex-1 w-full bg-background"
      />
    </div>
  );
};

/* ============================== CODE FIXER ============================== */
const CodeFixerStudio = () => {
  const [language, setLanguage] = useState("javascript");
  const [code, setCode] = useState("");
  const [errMsg, setErrMsg] = useState("");
  const [fixed, setFixed] = useState("");
  const [analysis, setAnalysis] = useState("");
  const [loading, setLoading] = useState(false);

  const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const text = await f.text();
    setCode(text);
    toast.success(`تم رفع ${f.name}`);
  };

  const fix = async () => {
    if (!code.trim()) return toast.error("ألصق الكود أو ارفع ملفاً");
    setLoading(true);
    try {
      // كانت التعليمات تنبعت عبر مسار بيحوّلها لرسالة مستخدم، فيرجع رد مش JSON و«JSON.parse» يفشل
      // والمحرر يضل أسود (ملاحظة المدقق 6أ). dev-assistant-service (tech-code-fix) مجرّبة وبترجع الحقول جاهزة.
      const { data, error } = await supabase.functions.invoke("dev-assistant-service", {
        body: { action: "tech-code-fix", code, language, errorMessage: errMsg },
      });
      if (error || data?.error) {
        let reason = data?.error ?? "";
        try { const j = await (error as { context?: Response } | null)?.context?.json(); reason = j?.error ?? reason; } catch { /* ignore */ }
        throw new Error(reason || "ما قدرنا نوصل لمصحح الكود، جرّب بعد شوي.");
      }
      if (!data?.fixedCode && !data?.analysis) throw new Error("ما رجع المصحح أي نتيجة، جرّب مرة ثانية.");
      setFixed(String(data.fixedCode ?? ""));
      setAnalysis(String(data.analysis || "تم تصحيح الكود."));
      toast.success("تم تحليل وتصحيح الكود ✨");
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "فشل التصحيح");
    } finally {
      setLoading(false);
    }
  };

  const copyFixed = async () => {
    await navigator.clipboard.writeText(fixed);
    toast.success("تم النسخ");
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="space-y-6"
    >
      <div className="rounded-3xl border border-border bg-card p-6 shadow-sm">
        <div className="flex items-center gap-3 mb-4">
          <div
            className="afaq-on-color w-10 h-10 rounded-2xl text-white flex items-center justify-center shadow-sm"
            style={{ background: "linear-gradient(135deg, hsl(var(--gold)), hsl(var(--chart-5)))" }}
          >
            <Wrench className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-card-foreground">تصليح الكود الذكي</h2>
            <p className="text-xs text-muted-foreground">ارفع ملفاً أو ألصق الكود وسيقوم الذكاء الاصطناعي بتحليله وتصحيحه</p>
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-4 mb-4">
          <Select value={language} onValueChange={setLanguage}>
            <SelectTrigger className="bg-background border-border text-foreground">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="bg-popover border-border text-popover-foreground">
              {LANGUAGES.map((l) => (
                <SelectItem key={l.value} value={l.value}>{l.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <label className="cursor-pointer">
            <input type="file" accept=".js,.ts,.py,.html,.css,.java,.cpp,.cs,.php,.go,.rs,.sql,.txt" onChange={onFile} className="hidden" />
            <div className="bg-background border border-border hover:border-primary/50 rounded-2xl px-4 py-2 text-sm flex items-center gap-2 justify-center text-muted-foreground hover:text-foreground transition">
              <Upload className="w-4 h-4" /> رفع ملف
            </div>
          </label>

          <Button
            onClick={fix}
            disabled={loading}
            className="rounded-2xl bg-primary text-primary-foreground hover:bg-primary/90"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCcw className="w-4 h-4" />}
            <span className="mr-2">{loading ? "جارٍ التحليل..." : "صحّح الكود"}</span>
          </Button>
        </div>

        <Input
          value={errMsg}
          onChange={(e) => setErrMsg(e.target.value)}
          placeholder="رسالة الخطأ (اختياري)"
          className="bg-background border-border text-foreground rounded-2xl"
        />
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="rounded-3xl border border-border bg-foreground text-background overflow-hidden shadow-sm">
          <div className="px-4 py-3 border-b border-background/15 flex items-center justify-between">
            <span className="text-sm font-medium text-background/80">الكود الأصلي</span>
            {code && (
              <Button size="sm" variant="ghost" onClick={() => setCode("")} className="text-background/70 hover:text-destructive hover:bg-background/10">
                <Trash2 className="w-3.5 h-3.5" />
              </Button>
            )}
          </div>
          <SafeCodeEditor
            height="450px"
            language={language}
            value={code}
            onChange={(v) => setCode(v || "")}
            theme="vs-dark"
            options={{ fontSize: 13, minimap: { enabled: false }, padding: { top: 12 } }}
          />
        </div>

        <div className="rounded-3xl border border-warning/40 bg-foreground text-background overflow-hidden shadow-sm">
          <div className="px-4 py-3 border-b border-background/15 flex items-center justify-between">
            <span className="text-sm font-medium text-warning">الكود المصحّح</span>
            {fixed && (
              <Button size="sm" variant="ghost" onClick={copyFixed} className="text-background/80 hover:text-background hover:bg-background/10">
                <Copy className="w-3.5 h-3.5" />
              </Button>
            )}
          </div>
          <SafeCodeEditor
            height="450px"
            language={language}
            value={fixed}
            theme="vs-dark"
            options={{ fontSize: 13, minimap: { enabled: false }, readOnly: true, padding: { top: 12 } }}
          />
        </div>
      </div>

      {analysis && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="rounded-3xl border border-warning/30 bg-warning/10 p-6"
        >
          <h3 className="text-sm font-bold text-warning mb-3 flex items-center gap-2">
            <Sparkles className="w-4 h-4" /> التحليل والإصلاحات
          </h3>
          <p className="text-sm text-foreground whitespace-pre-wrap leading-relaxed">{analysis}</p>
        </motion.div>
      )}
    </motion.div>
  );
};

/* ============================== PLATFORM BUILDER ============================== */
function wrapWithSafeShell(raw: string): string {
  if (!raw) return "";
  let html = raw.trim();
  html = html.replace(/^```(?:html)?\s*/i, "").replace(/```\s*$/i, "").trim();

  const baseStyle = `<style id="__safe_shell__">html,body{background:hsl(0 0% 100%);color:hsl(222 47% 11%);margin:0;min-height:100vh;font-family:'Cairo','Segoe UI',system-ui,sans-serif;-webkit-font-smoothing:antialiased}body:empty::before{content:'جارٍ تشغيل المنصة...';display:flex;align-items:center;justify-content:center;min-height:100vh;color:hsl(263 83% 58%);font-size:1.1rem;font-weight:700}img{max-width:100%}</style>`;
  const viewport = `<meta name="viewport" content="width=device-width,initial-scale=1">`;
  const cairo = `<link href="https://fonts.googleapis.com/css2?family=Cairo:wght@300;400;600;700;900&display=swap" rel="stylesheet">`;

  if (/<head[^>]*>/i.test(html)) {
    html = html.replace(/<head([^>]*)>/i, `<head$1>${viewport}${cairo}${baseStyle}`);
  } else if (/<html[^>]*>/i.test(html)) {
    html = html.replace(/<html([^>]*)>/i, `<html$1><head>${viewport}${cairo}${baseStyle}</head>`);
  } else {
    html = `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8">${viewport}${cairo}${baseStyle}</head><body>${html}</body></html>`;
  }
  return html;
}

const PlatformBuilder = () => {
  const [messages, setMessages] = useState<{ role: "user" | "assistant"; content: string }[]>([]);
  const [input, setInput] = useState("");
  const [html, setHtml] = useState("");
  const [loading, setLoading] = useState(false);
  const [projectTitle, setProjectTitle] = useState("");
  const [saving, setSaving] = useState(false);
  const [, setPreviewError] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const safeHtml = useMemo(() => wrapWithSafeShell(html), [html]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  const send = async () => {
    if (!input.trim()) return;
    const userMsg = { role: "user" as const, content: input };
    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setInput("");
    setLoading(true);

    try {
      const sysPrompt = `أنت مهندس واجهات ومطور منصات ويب محترف. قم ببناء تطبيق ويب تفاعلي متكامل بملف HTML واحد (يتضمن TailwindCSS عبر CDN وJavaScript تفاعلي كامل وتصميم عربي عصري اتجاه RTL).
أرجع كود HTML الكامل فقط بدون أي شرح خارجه.`;

      const generatedHtml = await streamAI({
        messages: [
          { role: "system", content: sysPrompt },
          ...messages.slice(-4).map(m => ({ role: m.role, content: m.content })),
          { role: "user", content: `ابنِ أو حدّث المنصة التالية بالكامل كملف HTML تفاعلي واحد:\n${userMsg.content}` }
        ],
        temperature: 0.4,
      });

      const cleanedHtml = (typeof generatedHtml === "string" ? generatedHtml : (generatedHtml as { text?: string })?.text ?? "").replace(/^```(?:html)?\s*/i, "").replace(/```\s*$/i, "").trim();
      setHtml(cleanedHtml);
      setMessages([
        ...newMessages,
        { role: "assistant", content: "تم بناء المنصة بنجاح! شاهد المعاينة التفاعلية الحية على اليسار، ويمكنك طلب أي تعديلات إضافية." },
      ]);
      toast.success("تم البناء 🎉");
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "فشل البناء";
      toast.error(msg);
      setMessages([...newMessages, { role: "assistant", content: `حدث خطأ: ${msg}` }]);
    } finally {
      setLoading(false);
    }
  };

  const saveProject = async () => {
    if (!html) return toast.error("ابنِ المنصة أولاً");
    if (!projectTitle.trim()) return toast.error("أدخل اسم المشروع");
    setSaving(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        toast.error("سجل الدخول لحفظ المشروع");
        window.location.href = "/auth";
        return;
      }
      const { data: project, error } = await supabase
        .from("ai_builder_projects")
        .insert({
          title: projectTitle,
          description: messages[0]?.content || "منصة مولّدة بالذكاء الاصطناعي",
          user_id: user.id,
          project_type: "platform",
        })
        .select()
        .single();
      if (error) throw error;

      await supabase.from("ai_builder_files").insert({
        project_id: project.id,
        user_id: user.id,
        file_name: "index.html",
        file_path: "/index.html",
        file_type: "html",
        content: html,
      });
      toast.success("تم حفظ المنصة بنجاح 🚀");
      setProjectTitle("");
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "فشل الحفظ");
    } finally {
      setSaving(false);
    }
  };

  const downloadHtml = () => {
    const blob = new Blob([safeHtml], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "platform.html";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="space-y-4"
    >
      {/* Capabilities banner */}
      <div className="rounded-3xl border border-border bg-card p-4 shadow-sm">
        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          <span className="font-bold text-card-foreground">قدرات المنصة المُولّدة:</span>
          <span className="px-3 py-1 rounded-full bg-secondary text-secondary-foreground border border-border font-semibold">🗄️ قاعدة بيانات</span>
          <span className="px-3 py-1 rounded-full bg-success/10 text-success border border-success/20 font-semibold">🔐 تسجيل دخول</span>
          <span className="px-3 py-1 rounded-full bg-primary/10 text-primary border border-primary/20 font-semibold">🤖 مساعد AI</span>
          <span className="px-3 py-1 rounded-full bg-warning/10 text-warning border border-warning/20 font-semibold">🐍 Python</span>
          <span className="px-3 py-1 rounded-full bg-accent text-accent-foreground border border-border font-semibold">⚙️ C++</span>
          <span className="px-3 py-1 rounded-full bg-secondary text-secondary-foreground border border-border font-semibold">📱 Responsive</span>
        </div>
      </div>

      <div className="grid lg:grid-cols-[380px_1fr] gap-4">
        {/* Chat panel */}
        <div className="rounded-3xl border border-border bg-card flex flex-col h-[760px] shadow-sm">
          <div className="p-5 border-b border-border flex items-center gap-3">
            <div className="afaq-on-color w-10 h-10 rounded-2xl bg-gradient-to-br from-brand-from to-brand-to text-white flex items-center justify-center shadow-sm">
              <Bot className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-card-foreground">باني المنصات الذكي</h2>
              <p className="text-xs text-muted-foreground">صف منصتك وسأبنيها كاملة</p>
            </div>
          </div>

          <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3">
            {messages.length === 0 && (
              <div className="text-center py-8 text-muted-foreground text-sm space-y-3">
                <Bot className="w-12 h-12 mx-auto mb-3 opacity-30" />
                <p className="font-semibold text-foreground">اكتب وصفاً لمنصتك</p>
                <div className="text-xs space-y-2 text-right bg-secondary/60 rounded-2xl p-3 border border-border text-muted-foreground">
                  <p className="text-primary font-bold">أمثلة:</p>
                  <p>• منصة لإدارة المهام مع AI لاقتراح الأولويات</p>
                  <p>• متجر إلكتروني بسلة مشتريات وقاعدة منتجات</p>
                  <p>• منصة تعليم برمجة بمحرر Python و C++</p>
                  <p>• شبكة اجتماعية مصغرة بمنشورات ومحادثات</p>
                </div>
              </div>
            )}
            {messages.map((m, i) => (
              <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm ${
                    m.role === "user"
                      ? "bg-primary text-primary-foreground"
                      : "bg-secondary border border-border text-foreground"
                  }`}
                >
                  {m.content}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex justify-start">
                <div className="bg-secondary border border-border rounded-2xl px-4 py-2.5 text-sm flex items-center gap-2 text-foreground">
                  <Loader2 className="w-4 h-4 animate-spin text-primary" />
                  جارٍ بناء المنصة الكاملة...
                </div>
              </div>
            )}
          </div>

          <div className="p-4 border-t border-border space-y-2">
            <div className="flex gap-2">
              <Textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    send();
                  }
                }}
                placeholder="اوصف منصتك بالتفصيل..."
                className="bg-background border-border text-foreground min-h-[70px] resize-none rounded-2xl"
              />
              <Button
                onClick={send}
                disabled={loading}
                className="bg-primary text-primary-foreground hover:bg-primary/90 self-end rounded-2xl shadow-sm"
              >
                <Send className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>

        {/* Preview panel */}
        <div className="rounded-3xl border border-border bg-card overflow-hidden flex flex-col h-[760px] shadow-sm">
          <div className="px-4 py-3 border-b border-border flex items-center justify-between bg-secondary/40 text-foreground">
            <div className="flex items-center gap-2">
              <Eye className="w-4 h-4 text-primary" />
              <span className="text-sm font-medium">معاينة حية تفاعلية</span>
              {html && (
                <span className="text-xs text-success bg-success/10 px-2 py-0.5 rounded-full border border-success/20">
                  ● جاهزة
                </span>
              )}
            </div>
            {html && (
              <div className="flex gap-2 items-center">
                <Input
                  value={projectTitle}
                  onChange={(e) => setProjectTitle(e.target.value)}
                  placeholder="اسم المشروع"
                  className="bg-background border-border text-foreground h-8 w-44 text-xs rounded-xl"
                />
                <Button size="sm" onClick={saveProject} disabled={saving} variant="outline" className="border-primary/30 bg-primary/10 text-primary hover:bg-primary/20">
                  {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                </Button>
                <Button size="sm" variant="ghost" onClick={downloadHtml} className="text-muted-foreground hover:text-foreground" title="تحميل HTML">
                  <Download className="w-3.5 h-3.5" />
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    const blob = new Blob([safeHtml], { type: "text/html;charset=utf-8" });
                    const url = URL.createObjectURL(blob);
                    const w = window.open(url, "_blank");
                    if (!w) {
                      const w2 = window.open("", "_blank");
                      if (w2) { w2.document.open(); w2.document.write(safeHtml); w2.document.close(); }
                    }
                    setTimeout(() => URL.revokeObjectURL(url), 60_000);
                  }}
                  className="text-muted-foreground hover:text-foreground"
                  title="فتح في نافذة جديدة"
                >
                  <Eye className="w-3.5 h-3.5" />
                </Button>
              </div>
            )}
          </div>
          {html ? (
            <div className="flex-1 bg-secondary/50 p-4 overflow-auto">
              <div className="bg-card rounded-2xl overflow-hidden shadow-md border border-border h-full flex flex-col">
                <div className="flex items-center gap-2 px-3 py-2 bg-secondary border-b border-border flex-shrink-0">
                  <div className="flex gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-destructive/70" />
                    <span className="w-2.5 h-2.5 rounded-full bg-warning/70" />
                    <span className="w-2.5 h-2.5 rounded-full bg-success/70" />
                  </div>
                  <div className="flex-1 mx-3 px-3 py-1 rounded-md bg-card border border-border text-[10px] text-muted-foreground font-mono truncate" dir="ltr">
                    preview · ai-platform.local
                  </div>
                </div>
                <iframe
                  key={safeHtml.length}
                  srcDoc={safeHtml}
                  sandbox="allow-scripts allow-same-origin allow-forms allow-modals allow-popups"
                  title="platform-preview"
                  className="flex-1 w-full bg-background border-0"
                  onLoad={() => setPreviewError(false)}
                />
              </div>
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-muted-foreground p-8">
              <Code2 className="w-20 h-20 mb-4 opacity-40" />
              <p className="text-sm font-semibold text-foreground mb-2">المعاينة الحية ستظهر هنا</p>
              <p className="text-xs text-center max-w-md leading-relaxed">
                ستحصل على منصة كاملة بقاعدة بيانات محلية، تسجيل دخول، مساعد AI مدمج،
                ومحرر يُنفّذ Python و C++ مباشرة في المتصفح.
              </p>
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
};

/* ============================== PLATFORM EVALUATOR ============================== */
const PlatformEvaluator = () => {
  const [url, setUrl] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{
    score: number;
    strengths: string[];
    weaknesses: string[];
    suggestions: string[];
    summary: string;
  } | null>(null);

  const evaluate = async () => {
    if (!description.trim() || description.trim().length < 20) {
      toast.error("اكتب وصفاً للمنصة (20 حرف على الأقل)");
      return;
    }
    setLoading(true);
    setResult(null);
    try {
      const prompt = `قيّم منصة الويب التالية بشكل احترافي وحيادي.\n\nالرابط: ${url || "غير محدد"}\nالوصف: ${description}\n\nأعد JSON صارم بهذا الشكل بدون أي شرح:\n{\n  "score": رقم من 0 إلى 100,\n  "strengths": ["نقطة قوة 1", ...],\n  "weaknesses": ["نقطة ضعف 1", ...],\n  "suggestions": ["اقتراح تحسين 1", ...],\n  "summary": "ملخص نهائي بالعربية في 2-3 جمل"\n}\n\nركّز على: تجربة المستخدم، التصميم، الأداء، إمكانية الوصول، القيمة الفعلية، الاحترافية.`;

      const raw = await streamAI({
        messages: [{ role: "user", content: prompt }],
        temperature: 0.3,
      });

      const cleaned = String(raw).replace(/```json|```/g, "").trim();
      const jsonMatch = cleaned.match(/\{[\s\S]*\}/);
      setResult(JSON.parse(jsonMatch ? jsonMatch[0] : cleaned));
      toast.success("تم تقييم المنصة بنجاح");
    } catch (e: unknown) {
      console.error(e);
      toast.error("تعذّر التقييم: " + (e instanceof Error ? e.message : "خطأ غير معروف"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="max-w-3xl mx-auto space-y-6"
    >
      <div className="rounded-3xl border border-border bg-card p-6 shadow-sm">
        <div className="flex items-center gap-3 mb-4">
          <div className="afaq-on-color w-10 h-10 rounded-2xl bg-gradient-to-br from-brand-from to-brand-to text-white flex items-center justify-center shadow-sm">
            <Sparkles className="w-5 h-5" />
          </div>
          <h2 className="text-xl font-bold text-card-foreground">تقييم المنصات بالذكاء الاصطناعي</h2>
        </div>
        <p className="text-muted-foreground text-sm mb-6">
          أدخل رابط منصتك ووصفها لتحصل على تقييم احترافي شامل مع نقاط القوة والضعف واقتراحات التحسين.
        </p>

        <label className="text-xs text-muted-foreground mb-1 block font-semibold">رابط المنصة (اختياري)</label>
        <Input
          dir="ltr"
          placeholder="https://example.com"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          className="bg-background border-border text-foreground mb-4 rounded-2xl"
        />

        <label className="text-xs text-muted-foreground mb-1 block font-semibold">وصف المنصة وأهدافها</label>
        <Textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="مثال: منصة تعليمية للأطفال تركز على تعلّم الرياضيات بأسلوب تفاعلي..."
          className="bg-background border-border text-foreground min-h-[140px] resize-none mb-4 rounded-2xl"
        />

        <Button
          onClick={evaluate}
          disabled={loading}
          className="w-full rounded-2xl bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
          <span className="mr-2">{loading ? "جارٍ التقييم..." : "قيّم منصتي الآن"}</span>
        </Button>
      </div>

      {result && (
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
          <div className="rounded-3xl border border-primary/30 bg-primary/10 p-8 text-center">
            <div className="text-7xl font-black bg-gradient-to-r from-brand-from to-brand-to bg-clip-text text-transparent">
              {result.score}/100
            </div>
            <p className="text-foreground mt-3 leading-relaxed font-medium">{result.summary}</p>
          </div>

          <div className="rounded-3xl border border-success/30 bg-success/10 p-6">
            <h3 className="text-base font-bold text-success mb-3">✓ نقاط القوة</h3>
            <ul className="space-y-2 text-foreground text-sm">
              {result.strengths?.map((s, i) => <li key={i}>• {s}</li>)}
            </ul>
          </div>

          <div className="rounded-3xl border border-warning/30 bg-warning/10 p-6">
            <h3 className="text-base font-bold text-warning mb-3">⚠ نقاط تحتاج تحسين</h3>
            <ul className="space-y-2 text-foreground text-sm">
              {result.weaknesses?.map((s, i) => <li key={i}>• {s}</li>)}
            </ul>
          </div>

          <div className="rounded-3xl border border-primary/30 bg-primary/10 p-6">
            <h3 className="text-base font-bold text-primary mb-3">💡 اقتراحات التحسين</h3>
            <ul className="space-y-2 text-foreground text-sm">
              {result.suggestions?.map((s, i) => <li key={i}>• {s}</li>)}
            </ul>
          </div>
        </motion.div>
      )}
    </motion.div>
  );
};

export default TechCodingPlatform;
