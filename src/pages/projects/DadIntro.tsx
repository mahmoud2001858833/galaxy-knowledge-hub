import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle, ArrowLeftRight, BookOpen, Boxes, ChevronLeft, Code2, Cpu, Flag, Gauge, Globe2, Languages, Layers, Library,
  Play, Puzzle, Rocket, Sparkles, Terminal, Users, Wrench, type LucideIcon,
} from 'lucide-react';
import { PageShell } from '@/components/layout/PageShell';
import { SEO } from '@/components/SEO';
import { SupportBand } from '@/components/projects/SupportBand';
import { cn } from '@/lib/utils';

/**
 * /projects/dad: intro page for «لغة الضاد», an Arabic programming language (plan: "dad-language-plan.pdf":
 * a professional language written in Rust, aiming at Python's level; blocks close with «انتهى»; Arabic error messages;
 * 26 stages in five phases). Intro only, with a support contact.
 */

const EXAMPLES: { id: string; label: string; code: string; out: string }[] = [
  {
    id: 'hello', label: 'مرحبا يا عالم',
    code: 'اطبع("مرحبا يا عالم!")',
    out: 'مرحبا يا عالم!',
  },
  {
    id: 'if', label: 'الشروط',
    code: 'متغير الدرجة = ٨٢\n\nإذا الدرجة >= ٩٠\n    اطبع("ممتاز")\nوإلا إذا الدرجة >= ٧٥\n    اطبع("جيد جداً")\nوإلا\n    اطبع("ناجح")\nانتهى',
    out: 'جيد جداً',
  },
  {
    id: 'loop', label: 'الحلقات',
    code: 'متغير العلامات = [٧٠، ٨٥، ٩٢]\nمتغير المجموع = ٠\n\nلكل علامة في العلامات\n    المجموع = المجموع + علامة\nانتهى\n\nاطبع("المعدل: {المجموع / ٣}")',
    out: 'المعدل: 82.33',
  },
  {
    id: 'fn', label: 'الدوال',
    code: 'دالة جمع(أ: عدد، ب: عدد) -> عدد\n    أرجع أ + ب\nانتهى\n\nاطبع(جمع(٣، ٤))',
    out: '7',
  },
];

const ERRORS = {
  python: 'Traceback (most recent call last):\n  File "main.py", line 7, in <module>\n    print(total)\nNameError: name \'total\' is not defined',
  dad: 'خطأ في السطر ٧:\n  اطبع(المجموع)\n        ^^^^^^^\nالمتغير «المجموع» لم يُعرَّف بعد.\nهل تقصد «مجموع»؟',
};

const WHY: { icon: LucideIcon; title: string; text: string }[] = [
  { icon: Languages, title: 'حاجز واحد بدل حاجزين', text: 'الطالب العربي بيواجه حاجز التفكير البرمجي وحاجز اللغة الأجنبية مع بعض. ضاد بتشيل الثاني، فيتفرغ عقله للأول.' },
  { icon: AlertTriangle, title: 'رسائل أخطاء بتفهمها', text: 'أصعب لحظة على المبتدئ رسالة خطأ ما بيفهمها. بضاد الخطأ بالعربي، وبيقترح عليك الحل.' },
  { icon: Flag, title: 'سيادة تقنية وهوية', text: 'لما تكتب الشيفرة بلغتك، بتسمّي المفاهيم بأسمائها وبتبني مكتبات وتوثيق عربي أصيل، مش ترجمة.' },
  { icon: Rocket, title: 'احترافية مش لعبة', text: 'الهدف لغة بمستوى Python: سهلة للمبتدئ وقوية كفاية للمحترف، تبني فيها مواقع وأدوات وتحليل بيانات.' },
];

const LESSONS: { icon: LucideIcon; problem: string; fix: string }[] = [
  { icon: Library, problem: 'غياب المكتبات', fix: 'مكتبة قياسية عربية واسعة، وجسر لـ Python يفتح آلاف المكتبات الجاهزة.' },
  { icon: Wrench, problem: 'ضعف الأدوات', fix: 'خادم لغة (LSP)، ومحرر خاص، وإضافة VS Code، ورسائل أخطاء احترافية من أول يوم.' },
  { icon: ArrowLeftRight, problem: 'مشاكل الاتجاه', fix: 'صياغة بتقلل الرموز، ومحرر بيتحكم بالعرض، وتنسيق تلقائي بيحط الرموز بمكانها.' },
  { icon: Users, problem: 'مشروع الفرد الواحد', fix: 'مفتوح المصدر من البداية، بشيفرة نظيفة واختبارات ووثائق، ومستخدمين حقيقيين من المدارس.' },
  { icon: Gauge, problem: 'الأداء والجدية', fix: 'مترجم مكتوب بلغة Rust، وآلة افتراضية (bytecode) سريعة، مش مجرد ترجمة كلمات فوق لغة ثانية.' },
];

const PHASES: { key: string; title: string; icon: LucideIcon; stages: string[] }[] = [
  { key: 'أ', title: 'النواة', icon: Cpu, stages: ['التأسيس', 'المحلل اللفظي', 'شجرة الصياغة والمحلل النحوي', 'نظام التشخيص ورسائل الأخطاء', 'المفسّر الشجري: اللغة بتشتغل!'] },
  { key: 'ب', title: 'لغة كاملة', icon: Code2, stages: ['الدوال والنطاقات والإغلاقات', 'هياكل البيانات والنصوص', 'الاستثناءات', 'الأصناف والكائنات', 'الوحدات والاستيراد', 'سطر الأوامر والـ REPL والمنسّق'] },
  { key: 'ج', title: 'الأداء', icon: Gauge, stages: ['المترجم إلى Bytecode', 'الآلة الافتراضية', 'إدارة الذاكرة وجامع المهملات'] },
  { key: 'د', title: 'القوة', icon: Boxes, stages: ['المكتبة القياسية', 'الميزات المتقدمة', 'البرمجة المتزامنة'] },
  { key: 'هـ', title: 'النظام البيئي', icon: Globe2, stages: ['خادم اللغة (LSP)', 'المحرر والملعب على الويب', 'إضافة VS Code', 'الجسر إلى Python', 'مدير الحزم', 'الأداء المتقدم', 'الاختبار الشامل والأمان', 'التوثيق والتعليم', 'الإصدار ١٫٠', 'المجتمع والاستدامة'] },
];

const TYPES = [
  ['صحيح', '٤٢'], ['عشري', '٣٫١٤'], ['نص', '"مرحبا"'], ['منطقي', 'صح / خطأ'], ['عدم', 'عدم'], ['قائمة', '[١، ٢، ٣]'],
];

/** The hero's code window: types the program, then "runs" it. */
function TypingWindow() {
  const src = 'متغير الاسم = "سارة"\nإذا الاسم != ""\n    اطبع("أهلاً يا {الاسم}")\nانتهى';
  const [n, setN] = useState(0);
  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) { setN(src.length + 30); return; }
    const id = window.setInterval(() => setN((x) => (x > src.length + 40 ? 0 : x + 1)), 70);
    return () => window.clearInterval(id);
  }, [src.length]);
  const done = n > src.length + 6;
  return (
    <div className="w-full max-w-md overflow-hidden rounded-3xl bg-foreground text-background shadow-2xl ring-1 ring-white/20" aria-hidden>
      <div className="flex items-center gap-1.5 border-b border-background/10 px-4 py-2.5">
        {[0, 1, 2].map((i) => <span key={i} className="h-2.5 w-2.5 rounded-full bg-background/30" />)}
        <span className="ms-auto font-mono text-xs text-background/60" dir="ltr">برنامج.ضاد</span>
      </div>
      <pre dir="rtl" className="min-h-[8.5rem] whitespace-pre-wrap px-5 py-4 text-right font-sans text-sm font-semibold leading-7">{src.slice(0, n)}<span className="afaq-art-bubble inline-block h-4 w-2 translate-y-0.5 bg-gold" /></pre>
      <div dir="rtl" className={cn('border-t border-background/10 px-5 py-3 font-sans text-sm transition-opacity duration-500', done ? 'opacity-100' : 'opacity-0')}>
        <span className="text-gold">◂</span> أهلاً يا سارة
      </div>
    </div>
  );
}

const DadIntro: React.FC = () => {
  const [ex, setEx] = useState(0);
  const [ran, setRan] = useState(false);
  const [errSide, setErrSide] = useState<'python' | 'dad'>('python');
  const E = EXAMPLES[ex];

  return (
    <PageShell className="flex flex-col gap-16 sm:gap-20">
      <SEO
        title="لغة الضاد: لغة برمجة عربية احترافية | مشاريع آفاق العلم المستقبلية"
        description="لغة الضاد مشروع لغة برمجة عربية احترافية بمستوى Python، مترجمها مكتوب بلغة Rust، برسائل أخطاء عربية ومكتبة قياسية وأدوات حديثة. تعرّف على الفكرة والخطة وادعم المشروع."
        keywords="لغة الضاد, لغة برمجة عربية, البرمجة بالعربي, ضاد, Rust, Python, آفاق العلم"
        canonicalUrl="/projects/dad"
      />

      {/* hero */}
      <section className="afaq-on-color relative overflow-hidden rounded-[2.5rem] px-6 py-12 text-white sm:px-12 sm:py-16"
        style={{ background: 'linear-gradient(125deg, hsl(var(--brand-to)), hsl(var(--primary)) 60%, hsl(var(--chart-5)))' }}>
        <span aria-hidden className="pointer-events-none absolute inset-0 [mask-image:linear-gradient(to_left,black,transparent_85%)]">
          <span className="afaq-mosaic afaq-mosaic-light block h-full w-full" />
        </span>
        <span aria-hidden className="pointer-events-none absolute -bottom-16 -left-6 select-none font-brand text-[16rem] font-black leading-none text-white/10">ض</span>
        <div className="relative grid items-center gap-10 lg:grid-cols-2">
          <div>
            <nav aria-label="مسار الصفحة" className="mb-6 flex items-center gap-1.5 text-xs text-white/80">
              <Link to="/" className="hover:text-white">الرئيسية</Link><ChevronLeft className="h-3 w-3" aria-hidden />
              <span>مشاريع مستقبلية</span><ChevronLeft className="h-3 w-3" aria-hidden /><span className="text-white">لغة الضاد</span>
            </nav>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-bold ring-1 ring-white/30"><Sparkles className="h-3.5 w-3.5" /> مشروع مستقبلي</span>
            <h1 className="mt-4 font-brand text-5xl font-black leading-tight sm:text-7xl">لغة الضاد</h1>
            <p className="mt-3 text-xl font-bold text-white/95 sm:text-2xl">لغة برمجة عربية احترافية، من الصفر لمستوى Python</p>
            <p className="mt-3 max-w-xl text-base leading-relaxed text-white/90">
              مش ترجمة كلمات ولا لعبة تعليمية: لغة حقيقية بمترجم مكتوب بـ Rust، ورسائل أخطاء بالعربي، ومكتبات وأدوات حديثة، يبني فيها الطالب العربي برامج فعلية.
            </p>
          </div>
          <div className="flex justify-center lg:justify-end"><TypingWindow /></div>
        </div>
      </section>

      {/* why */}
      <section>
        <div className="mb-6 text-center">
          <p className="font-brand text-sm font-black text-primary">ليش لغة برمجة عربية؟</p>
          <h2 className="mt-2 text-3xl font-black sm:text-4xl">«كل المبرمجين بتعلموا الإنجليزية، ليش نتعب؟»</h2>
          <p className="mx-auto mt-3 max-w-2xl text-muted-foreground">سؤال مشروع، والجواب مش عاطفي بس:</p>
        </div>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {WHY.map((w, i) => (
            <li key={w.title} className="afaq-panel-in rounded-3xl border border-border bg-card p-6 shadow-sm" style={{ animationDelay: `${i * 70}ms` }}>
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-brand-from to-brand-to text-primary-foreground"><w.icon className="h-6 w-6" /></span>
              <p className="mt-4 text-lg font-black">{w.title}</p>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{w.text}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* try it: examples */}
      <section className="grid gap-6 lg:grid-cols-[18rem_minmax(0,1fr)]">
        <div>
          <p className="font-brand text-sm font-black text-primary">شكل اللغة</p>
          <h2 className="mt-2 text-3xl font-black">بتقرأها كأنها جملة</h2>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            الكتلة بتبدأ بكلمتها المفتاحية وبتنتهي بـ <code className="rounded bg-secondary px-1.5 font-bold text-foreground">انتهى</code>، فالشيفرة بتضل سليمة حتى لو نسختها من واتساب أو ملف وورد.
            والرموز الرياضية (+ − × ÷) بتضل زي ما هي لأنها عالمية.
          </p>
          <div className="mt-4 flex flex-wrap gap-2" role="tablist" aria-label="أمثلة">
            {EXAMPLES.map((x, i) => (
              <button key={x.id} type="button" role="tab" aria-selected={ex === i} onClick={() => { setEx(i); setRan(false); }}
                className={cn('rounded-full px-3 py-1.5 text-sm font-bold transition', ex === i ? 'bg-primary text-primary-foreground' : 'border border-border bg-card text-muted-foreground hover:text-foreground')}>
                {x.label}
              </button>
            ))}
          </div>
        </div>
        <div className="overflow-hidden rounded-3xl bg-foreground text-background shadow-xl">
          <div className="flex items-center justify-between border-b border-background/10 px-5 py-3">
            <span className="font-mono text-xs text-background/60">{E.label}.ضاد</span>
            <button type="button" onClick={() => setRan(true)} className="inline-flex items-center gap-1.5 rounded-xl bg-gold px-3 py-1.5 text-xs font-black text-gold-foreground transition hover:opacity-90">
              <Play className="h-3.5 w-3.5" /> شغّل
            </button>
          </div>
          <pre key={E.id} dir="rtl" className="afaq-panel-in whitespace-pre-wrap px-6 py-5 text-right font-sans text-base font-semibold leading-8">{E.code}</pre>
          <div className="border-t border-background/10 bg-background/5 px-6 py-4 text-sm" aria-live="polite">
            <span className="text-background/50">الناتج: </span>
            {ran ? <span className="afaq-panel-in inline-block font-bold text-gold">{E.out}</span> : <span className="text-background/40">اضغط «شغّل»</span>}
          </div>
        </div>
      </section>

      {/* errors compare */}
      <section className="rounded-[2.5rem] border border-border bg-secondary/40 p-6 sm:p-10">
        <div className="mb-6 flex flex-col items-center gap-3 text-center">
          <h2 className="text-2xl font-black sm:text-3xl">نفس الغلطة، رسالتين</h2>
          <div className="inline-flex rounded-2xl border border-border bg-card p-1" role="tablist">
            {(['python', 'dad'] as const).map((s) => (
              <button key={s} type="button" role="tab" aria-selected={errSide === s} onClick={() => setErrSide(s)}
                className={cn('rounded-xl px-4 py-1.5 text-sm font-bold transition', errSide === s ? 'bg-primary text-primary-foreground' : 'text-muted-foreground')}>
                {s === 'python' ? 'Python' : 'لغة الضاد'}
              </button>
            ))}
          </div>
        </div>
        <pre key={errSide} dir={errSide === 'python' ? 'ltr' : 'rtl'}
          className={cn('afaq-panel-in mx-auto max-w-2xl whitespace-pre-wrap rounded-2xl bg-foreground px-6 py-5 text-sm leading-7 text-background', errSide === 'python' ? 'text-left font-mono' : 'text-right font-sans font-semibold')}>
          {ERRORS[errSide]}
        </pre>
        <p className="mx-auto mt-4 max-w-xl text-center text-sm text-muted-foreground">لغة بتقولك «المتغير لم يُعرَّف بعد، هل تقصد…؟» بتغيّر تجربة المبتدئ بالكامل.</p>
      </section>

      {/* types */}
      <section>
        <h2 className="mb-5 text-center text-2xl font-black sm:text-3xl">الأنواع الأساسية</h2>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {TYPES.map(([n, e]) => (
            <li key={n} className="rounded-3xl border border-border bg-card p-4 text-center shadow-sm">
              <p className="font-black text-primary">{n}</p>
              <p className="mt-1 text-sm font-semibold text-muted-foreground">{e}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* lessons */}
      <section>
        <div className="mb-6 text-center">
          <p className="font-brand text-sm font-black text-primary">تعلمنا من اللي قبلنا</p>
          <h2 className="mt-2 text-3xl font-black sm:text-4xl">ليش ما نجحت اللغات العربية السابقة؟</h2>
        </div>
        <ul className="space-y-3">
          {LESSONS.map((l, i) => (
            <li key={l.problem} className="grid items-center gap-3 rounded-3xl border border-border bg-card p-4 shadow-sm sm:grid-cols-[3rem_14rem_1fr]">
              <span className="font-brand text-3xl font-black text-primary/30">{String(i + 1).padStart(2, '0')}</span>
              <span className="flex items-center gap-2 font-black"><l.icon className="h-5 w-5 text-destructive" />{l.problem}</span>
              <span className="text-sm leading-relaxed text-muted-foreground"><b className="text-success">الحل: </b>{l.fix}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* roadmap */}
      <section>
        <div className="mb-6 text-center">
          <p className="font-brand text-sm font-black text-primary">الخطة</p>
          <h2 className="mt-2 text-3xl font-black sm:text-4xl">٢٧ مرحلة بخمس محطات</h2>
          <p className="mx-auto mt-3 max-w-2xl text-muted-foreground">كل مرحلة إلها شروط انتقال لازم تتحقق كلها قبل اللي بعدها، عشان ما نبني فوق أساس مهتز.</p>
        </div>
        <ol className="relative grid gap-4 lg:grid-cols-5">
          {PHASES.map((p, i) => (
            <li key={p.key} className="afaq-panel-in flex flex-col rounded-3xl border border-border bg-card p-5 shadow-sm" style={{ animationDelay: `${i * 90}ms` }}>
              <div className="flex items-center gap-3">
                <span className="grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br from-brand-from to-brand-to text-primary-foreground"><p.icon className="h-5 w-5" /></span>
                <span><span className="block text-xs font-bold text-muted-foreground">المحطة ({p.key})</span><span className="block font-black">{p.title}</span></span>
              </div>
              <ul className="mt-4 space-y-1.5 text-sm">
                {p.stages.map((s) => <li key={s} className="flex gap-2 text-muted-foreground"><Layers className="mt-1 h-3.5 w-3.5 shrink-0 text-primary/60" />{s}</li>)}
              </ul>
            </li>
          ))}
        </ol>
        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          {[
            { icon: Cpu, t: 'المترجم بلغة Rust', d: 'سرعة وأمان ذاكرة من الأساس' },
            { icon: Terminal, t: 'ملعب على الويب', d: 'تجرّب اللغة من المتصفح بدون تثبيت' },
            { icon: Puzzle, t: 'جسر إلى Python', d: 'استخدم مكتبات Python من داخل ضاد' },
          ].map((x) => (
            <div key={x.t} className="flex items-center gap-3 rounded-3xl bg-secondary/60 p-4">
              <x.icon className="h-6 w-6 shrink-0 text-primary" />
              <span><span className="block font-black">{x.t}</span><span className="text-sm text-muted-foreground">{x.d}</span></span>
            </div>
          ))}
        </div>
        <p className="mt-6 flex items-center justify-center gap-2 text-sm text-muted-foreground"><BookOpen className="h-4 w-4" /> الخطة الكاملة مكتوبة بدليل بناء من ٢٣٩ صفحة: المواصفات، والمعمارية، والمراحل، والملاحق.</p>
      </section>

      <SupportBand project="لغة الضاد" />
    </PageShell>
  );
};

export default DadIntro;
