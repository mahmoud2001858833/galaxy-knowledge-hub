import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, ChevronLeft, Copy, Loader2, Terminal, Upload, Wrench } from 'lucide-react';
import { PageShell } from '@/components/layout/PageShell';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { SEO } from '@/components/SEO';
import { cn } from '@/lib/utils';
import { diffLines } from '@/features/btec-lab/shared/diffLines';

const LANGUAGES: [string, string][] = [['python', 'Python'], ['javascript', 'JavaScript'], ['html', 'HTML'], ['css', 'CSS'], ['sql', 'SQL'], ['java', 'Java'], ['cpp', 'C++'], ['csharp', 'C#'], ['php', 'PHP'], ['typescript', 'TypeScript']];
const EXT: Record<string, string> = { py: 'python', js: 'javascript', ts: 'typescript', html: 'html', css: 'css', sql: 'sql', java: 'java', cpp: 'cpp', cs: 'csharp', php: 'php' };
const EXAMPLE = 'def average(marks)\n    total = 0\n    for m in marks:\n        total = total + m\n    return total / len(mark)\n\nprint("Average: " + average([80, 75, 92]))';
const MAX = 12_000;

const CodeFixerSection = () => {
  const [code, setCode] = useState('');
  const [language, setLanguage] = useState('python');
  const [errorText, setErrorText] = useState('');
  const [guess, setGuess] = useState('');
  const [sent, setSent] = useState('');
  const [fixedCode, setFixedCode] = useState('');
  const [explanation, setExplanation] = useState('');
  const [loading, setLoading] = useState(false);
  const [problem, setProblem] = useState('');
  const [copied, setCopied] = useState(false);
  const [showFix, setShowFix] = useState(false);
  const diff = useMemo(() => (fixedCode ? diffLines(sent, fixedCode) : []), [sent, fixedCode]);
  const changes = diff.filter((d) => d.kind !== 'same').length;

  const openFile = async (file: File | undefined) => {
    if (!file) return;
    if (file.size > 200_000) { setProblem('الملف كبير. اختر ملفًا أصغر من 200 كيلوبايت.'); return; }
    setCode((await file.text()).slice(0, MAX));
    setLanguage(EXT[file.name.split('.').pop()?.toLowerCase() ?? ''] ?? language);
    setProblem('');
  };

  const fix = async () => {
    if (!code.trim()) { setProblem('الصق الشيفرة أولًا.'); return; }
    setLoading(true);
    setProblem('');
    setFixedCode('');
    setExplanation('');
    setShowFix(false);
    setCopied(false);
    try {
      const { data, error } = await supabase.functions.invoke('dev-assistant-service', { body: { action: 'tech-code-fix', code, language, errorMessage: errorText } });
      if (error || data?.error || (!data?.fixedCode && !data?.analysis)) throw new Error();
      setSent(code);
      setFixedCode(String(data.fixedCode ?? ''));
      setExplanation(String(data.analysis || '').replace(/\*\*|^#+\s*/gm, ''));
    } catch {
      setProblem('تعذّر الوصول إلى المصحّح الآن. تأكد من اتصالك وحاول مرة أخرى.');
    } finally {
      setLoading(false);
    }
  };

  const copy = async () => {
    try { await navigator.clipboard.writeText(fixedCode); setCopied(true); } catch { setProblem('لم يسمح المتصفح بالنسخ. حدّد الشيفرة وانسخها يدويًا.'); }
  };

  return (
    <PageShell>
      <SEO
        title="مصلّح الشيفرة | آفاق العلم"
        description="الصق شيفرتك واعرف سبب الخطأ بالعربية، ثم قارنها بالنسخة المصحّحة سطرًا بسطر. يدعم بايثون وجافاسكربت وHTML وSQL ولغات أخرى."
        canonicalUrl="/btec/it/code-fixer"
      />

      <section
        className="afaq-on-color relative mb-10 overflow-hidden rounded-[2.5rem] px-6 py-10 text-white sm:px-12 sm:py-14"
        style={{ background: 'linear-gradient(120deg, hsl(var(--primary)), hsl(var(--brand-to)))' }}
      >
        <span aria-hidden className="pointer-events-none absolute inset-0 [mask-image:linear-gradient(to_left,black,transparent_80%)]">
          <span className="afaq-mosaic afaq-mosaic-light block h-full w-full" />
        </span>
        <Wrench aria-hidden className="pointer-events-none absolute -bottom-10 -left-6 h-56 w-56 -rotate-12 text-white/15 sm:h-72 sm:w-72" />
        <div className="relative max-w-2xl">
          <nav aria-label="مسار الصفحة" className="mb-5 flex flex-wrap items-center gap-1.5 text-xs text-white/80">
            <Link to="/" className="hover:text-white">الرئيسية</Link>
            <ChevronLeft className="h-3 w-3" aria-hidden />
            <Link to="/btec" className="hover:text-white">BTEC</Link>
            <ChevronLeft className="h-3 w-3" aria-hidden />
            <Link to="/btec/information-technology" className="hover:text-white">تكنولوجيا المعلومات</Link>
            <ChevronLeft className="h-3 w-3" aria-hidden />
            <span className="text-white">مصلّح الشيفرة</span>
          </nav>
          <span
            className="mb-4 grid h-14 w-14 place-items-center rounded-2xl ring-1 ring-white/30 backdrop-blur-sm"
            style={{ backgroundColor: 'rgb(255 255 255 / 0.2)' }}
          >
            <Wrench className="h-7 w-7" aria-hidden />
          </span>
          <h1 className="text-3xl font-black leading-tight sm:text-5xl">مصلّح الشيفرة</h1>
          <p className="mt-3 text-base leading-relaxed text-white/90 sm:text-lg">
            افهم سبب الخطأ أولًا، ثم قارن شيفرتك بالمصحّحة سطرًا بسطر.
          </p>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section aria-label="شيفرتك" className="min-w-0 space-y-4 rounded-3xl border border-border bg-card p-5 shadow-sm">
          <div className="flex flex-wrap items-end gap-3">
            <label className="flex-1 text-sm font-bold text-foreground">لغة البرمجة
              <select value={language} onChange={(e) => setLanguage(e.target.value)} dir="ltr" className="mt-1 block h-10 w-full rounded-xl border border-border bg-background px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring">
                {LANGUAGES.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
              </select>
            </label>
            <label className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl border border-border px-3 text-sm font-bold text-foreground transition hover:bg-secondary focus-within:ring-2 focus-within:ring-ring">
              <Upload className="h-4 w-4" aria-hidden />افتح ملفًا
              <input type="file" accept=".py,.js,.ts,.html,.css,.java,.cpp,.cs,.php,.sql,.txt" className="sr-only" onChange={(e) => { void openFile(e.target.files?.[0]); e.target.value = ''; }} />
            </label>
            <Button type="button" variant="ghost" className="h-10" onClick={() => { setCode(EXAMPLE); setLanguage('python'); setErrorText("SyntaxError: expected ':'"); }}>جرّب مثالًا</Button>
          </div>
          <label className="block text-sm font-bold text-foreground">الشيفرة
            <Textarea value={code} maxLength={MAX} onChange={(e) => setCode(e.target.value)} spellCheck={false} dir="ltr" className="mt-1 min-h-[320px] rounded-2xl border-border bg-background font-mono text-sm font-normal text-foreground" />
          </label>
          <label className="block text-sm font-bold text-foreground">رسالة الخطأ إن وُجدت
            <Input value={errorText} onChange={(e) => setErrorText(e.target.value)} dir="ltr" className="mt-1 rounded-xl border-border bg-background font-mono text-sm font-normal" />
          </label>
          <label className="block text-sm font-bold text-foreground">ما سبب الخطأ في رأيك؟
            <Input value={guess} onChange={(e) => setGuess(e.target.value)} placeholder="خمّن قبل أن تقرأ الشرح" className="mt-1 rounded-xl border-border bg-background text-sm font-normal" />
          </label>
          <Button onClick={fix} disabled={loading} className="w-full rounded-2xl">
            {loading ? <Loader2 className="me-2 h-4 w-4 animate-spin" aria-hidden /> : <Wrench className="me-2 h-4 w-4" aria-hidden />}
            {loading ? 'جارٍ الفحص...' : 'ابحث عن الخطأ'}
          </Button>
          <p role="alert" className={cn('text-sm font-bold text-destructive', !problem && 'hidden')}>{problem}</p>
        </section>

        <section aria-label="النتيجة" aria-live="polite" className="min-w-0 space-y-4">
          {!fixedCode && !explanation ? (
            <div className="space-y-3 rounded-3xl border border-dashed border-border bg-card p-6 text-sm leading-relaxed text-muted-foreground">
              <h2 className="text-lg font-black text-card-foreground">قبل أن تطلب المساعدة</h2>
              <ol className="list-decimal space-y-2 ps-5">
                <li>اقرأ آخر سطر في رسالة الخطأ، ففيه نوع الخطأ.</li>
                <li>اذهب إلى رقم السطر المذكور، وافحص السطر الذي قبله أيضًا.</li>
                <li>اطبع قيمة المتغير قبل السطر الذي يفشل.</li>
                <li>صغّر البرنامج حتى يبقى الجزء الذي يخطئ وحده.</li>
              </ol>
              <Link to="/btec/it/tools/python" className="inline-flex items-center gap-2 font-bold text-primary hover:underline"><Terminal className="h-4 w-4" aria-hidden />شغّل شيفرة بايثون في المختبر</Link>
            </div>
          ) : (
            <>
              <article className="rounded-3xl border border-border bg-card p-5 shadow-sm">
                <h2 className="mb-2 text-lg font-black text-card-foreground">سبب الخطأ</h2>
                {guess.trim() && <p className="mb-3 rounded-2xl bg-accent px-3 py-2 text-sm text-accent-foreground"><b>توقعك:</b> {guess}</p>}
                <p className="whitespace-pre-wrap break-words leading-relaxed text-foreground">{explanation || 'لم يُرفق المصحّح شرحًا. قارن الأسطر المتغيّرة لتعرف السبب.'}</p>
              </article>
              {fixedCode && (showFix ? (
                <article className="overflow-hidden rounded-3xl border border-border bg-card shadow-sm">
                  <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-3">
                    <h2 className="font-black text-card-foreground">المقارنة <span className="text-sm font-bold text-muted-foreground">({changes ? 'الأسطر المظللة تغيّرت' : 'لم يتغيّر شيء'})</span></h2>
                    <Button size="sm" variant="outline" onClick={copy}>{copied ? <Check className="me-1 h-4 w-4" aria-hidden /> : <Copy className="me-1 h-4 w-4" aria-hidden />}{copied ? 'نُسخت' : 'انسخ المصحّحة'}</Button>
                  </div>
                  <pre dir="ltr" className="overflow-x-auto py-3 font-mono text-sm text-foreground">
                    {diff.map((d, i) => (
                      <div key={i} className={cn('min-w-max px-4', d.kind === 'add' && 'bg-success/15', d.kind === 'remove' && 'bg-destructive/10 text-muted-foreground line-through')}>
                        <span aria-hidden className="me-3 inline-block w-3 select-none">{d.kind === 'add' ? '+' : d.kind === 'remove' ? '−' : ''}</span>
                        <span className="sr-only">{d.kind === 'add' ? 'سطر مضاف: ' : d.kind === 'remove' ? 'سطر محذوف: ' : ''}</span>
                        {d.text || ' '}
                      </div>
                    ))}
                  </pre>
                </article>
              ) : (
                <Button variant="outline" className="w-full rounded-2xl" onClick={() => setShowFix(true)}>حاولت بنفسي، أرني الشيفرة المصحّحة</Button>
              ))}
              <p className="text-xs leading-relaxed text-muted-foreground">قد يخطئ الذكاء الاصطناعي. شغّل الشيفرة وتأكد من نتيجتها قبل أن تعتمدها.</p>
            </>
          )}
        </section>
      </div>
    </PageShell>
  );
};

export default CodeFixerSection;
