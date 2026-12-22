import React, { useMemo, useState } from 'react';
import { Binary, Cpu, HardDrive, MemoryStick, Monitor, Network, Power, Send, ToggleLeft, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * «تقنية المعلومات»: interactive fundamentals for the BTEC IT track: number systems (toggle bits), logic gates
 * (live truth tables), computer components (input → process → output), and how a message travels a network (layers).
 */

type Tab = 'numbers' | 'gates' | 'hardware' | 'network';
const TABS: { id: Tab; icon: LucideIcon; label: string }[] = [
  { id: 'numbers', icon: Binary, label: 'الأنظمة العددية' },
  { id: 'gates', icon: ToggleLeft, label: 'البوابات المنطقية' },
  { id: 'hardware', icon: Cpu, label: 'مكوّنات الحاسوب' },
  { id: 'network', icon: Network, label: 'كيف تنتقل الرسالة' },
];

/* ── number systems ── */
const Numbers: React.FC = () => {
  const [bits, setBits] = useState<number[]>([0, 0, 1, 0, 1, 0, 1, 1]);
  const value = bits.reduce((s, b, i) => s + b * 2 ** (7 - i), 0);
  const setValue = (v: number) => {
    const n = Math.max(0, Math.min(255, Math.floor(v) || 0));
    setBits(Array.from({ length: 8 }, (_, i) => (n >> (7 - i)) & 1));
  };
  return (
    <div className="space-y-5">
      <p className="text-sm leading-relaxed text-muted-foreground">يتعامل الحاسوب مع 0 و1 فقط (بت). كل 8 بتات تساوي بايتًا، ويمثّل البايت أي عدد من 0 إلى 255. اضغط على أي بت لتقلبه:</p>
      <div className="flex justify-center gap-1.5 sm:gap-2" dir="ltr">
        {bits.map((b, i) => (
          <button key={i} type="button" onClick={() => setBits(bits.map((x, j) => (j === i ? 1 - x : x)))} aria-label={`البت ${2 ** (7 - i)}: ${b}`}
            className="flex flex-col items-center gap-1">
            <span className={cn('grid h-12 w-9 place-items-center rounded-xl font-mono text-xl font-black transition sm:h-14 sm:w-12',
              b ? 'bg-primary text-primary-foreground shadow-md' : 'bg-secondary text-muted-foreground')}>{b}</span>
            <span className="font-mono text-[11px] text-muted-foreground">{2 ** (7 - i)}</span>
          </button>
        ))}
      </div>
      <div className="grid gap-3 sm:grid-cols-4" dir="ltr">
        <label className="rounded-2xl bg-secondary/70 p-3 text-center">
          <span className="block text-xs font-bold text-muted-foreground">عشري (10)</span>
          <input type="number" min={0} max={255} value={value} onChange={(e) => setValue(Number(e.target.value))}
            className="mt-1 w-full bg-transparent text-center font-mono text-2xl font-black text-foreground outline-none" />
        </label>
        {[
          ['ثنائي (2)', bits.join('')],
          ['ست عشري (16)', value.toString(16).toUpperCase().padStart(2, '0')],
          ['ثماني (8)', value.toString(8)],
        ].map(([l, v]) => (
          <div key={l} className="rounded-2xl bg-secondary/70 p-3 text-center">
            <span className="block text-xs font-bold text-muted-foreground">{l}</span>
            <span className="mt-1 block font-mono text-2xl font-black text-foreground">{v}</span>
          </div>
        ))}
      </div>
      <p className="rounded-2xl bg-primary/10 px-3 py-2 text-sm text-foreground" dir="rtl">
        الحساب: {bits.map((b, i) => (b ? 2 ** (7 - i) : null)).filter((x) => x !== null).join(' + ') || '0'} = <b>{value}</b>
        {value >= 32 && value < 127 && <> · بالحرف (ASCII): <b className="font-mono" dir="ltr">{String.fromCharCode(value)}</b></>}
      </p>
    </div>
  );
};

/* ── logic gates ── */
type Gate = 'AND' | 'OR' | 'NOT' | 'XOR' | 'NAND' | 'NOR';
const GATES: Record<Gate, { ar: string; fn: (a: number, b: number) => number; text: string }> = {
  AND: { ar: 'و', fn: (a, b) => a & b, text: 'الخرج 1 إذا كان المدخلان كلاهما 1.' },
  OR: { ar: 'أو', fn: (a, b) => a | b, text: 'الخرج 1 إذا كان أحد المدخلين على الأقل 1.' },
  NOT: { ar: 'نفي', fn: (a) => 1 - a, text: 'تعكس المدخل: 1 يصبح 0، و0 يصبح 1.' },
  XOR: { ar: 'أو الحصرية', fn: (a, b) => a ^ b, text: 'الخرج 1 إذا اختلف المدخلان.' },
  NAND: { ar: 'نفي و', fn: (a, b) => 1 - (a & b), text: 'عكس AND. ويمكن بناء أي دارة منطقية من بوابات NAND وحدها.' },
  NOR: { ar: 'نفي أو', fn: (a, b) => 1 - (a | b), text: 'عكس OR.' },
};
const Gates: React.FC = () => {
  const [gate, setGate] = useState<Gate>('AND');
  const [a, setA] = useState(1);
  const [b, setB] = useState(0);
  const g = GATES[gate];
  const out = g.fn(a, b);
  const one = gate === 'NOT';
  const Switch = ({ v, set, label }: { v: number; set: (n: number) => void; label: string }) => (
    <button type="button" onClick={() => set(1 - v)} className="flex items-center gap-2" aria-label={`${label} = ${v}`}>
      <span className="text-sm font-black text-foreground" dir="ltr">{label}</span>
      <span className={cn('relative h-7 w-12 rounded-full transition', v ? 'bg-primary' : 'bg-secondary')} dir="ltr">
        <span className={cn('absolute top-1 h-5 w-5 rounded-full bg-card shadow transition-all', v ? 'left-6' : 'left-1')} />
      </span>
      <span className="font-mono font-bold">{v}</span>
    </button>
  );
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="البوابة">
        {(Object.keys(GATES) as Gate[]).map((k) => (
          <button key={k} type="button" role="radio" aria-checked={gate === k} onClick={() => setGate(k)}
            className={cn('rounded-full px-3 py-1.5 font-mono text-sm font-bold transition', gate === k ? 'bg-primary text-primary-foreground' : 'border border-border bg-secondary text-muted-foreground hover:text-foreground')}>
            {k}
          </button>
        ))}
      </div>
      <div className="grid items-center gap-5 md:grid-cols-[1fr_auto_1fr]">
        <div className="space-y-3">
          <Switch v={a} set={setA} label="A" />
          {!one && <Switch v={b} set={setB} label="B" />}
        </div>
        <div className="grid h-24 w-32 place-items-center rounded-[2rem] bg-gradient-to-br from-brand-from to-brand-to text-center text-primary-foreground shadow-lg">
          <span><span className="block font-mono text-2xl font-black">{gate}</span><span className="text-xs">{g.ar}</span></span>
        </div>
        <div className="flex items-center gap-3">
          <span className={cn('grid h-16 w-16 place-items-center rounded-full font-mono text-2xl font-black transition', out ? 'bg-gold text-gold-foreground shadow-[0_0_30px_hsl(var(--gold)/0.6)]' : 'bg-secondary text-muted-foreground')}>{out}</span>
          <span className="text-sm text-muted-foreground">{out ? 'المصباح مضاء' : 'المصباح مطفأ'}</span>
        </div>
      </div>
      <p className="text-sm text-foreground">{g.text}</p>
      <table className="w-full max-w-xs overflow-hidden rounded-2xl text-center font-mono text-sm" dir="ltr">
        <thead className="bg-secondary"><tr>{one ? <th className="py-1.5">A</th> : <><th className="py-1.5">A</th><th>B</th></>}<th>OUT</th></tr></thead>
        <tbody>
          {(one ? [[0, 0], [1, 0]] : [[0, 0], [0, 1], [1, 0], [1, 1]]).map(([x, y]) => {
            const cur = x === a && (one || y === b);
            return (
              <tr key={`${x}${y}`} className={cn('border-t border-border', cur && 'bg-primary/10 font-black')}>
                <td className="py-1.5">{x}</td>{!one && <td>{y}</td>}<td>{g.fn(x, y)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};

/* ── hardware ── */
const PARTS: { icon: LucideIcon; name: string; en: string; role: string; kind: 'in' | 'proc' | 'store' | 'out' }[] = [
  { icon: Send, name: 'أجهزة الإدخال', en: 'Input', role: 'لوحة المفاتيح، الفأرة، الميكروفون، الكاميرا: تُدخل البيانات.', kind: 'in' },
  { icon: Cpu, name: 'المعالج', en: 'CPU', role: 'ينفّذ التعليمات، مليارات منها في الثانية. تُقاس سرعة ساعته بوحدة GHz.', kind: 'proc' },
  { icon: MemoryStick, name: 'الذاكرة العشوائية', en: 'RAM', role: 'سريعة ومؤقتة: فيها البرامج المفتوحة الآن، وتُمحى عند إطفاء الجهاز.', kind: 'store' },
  { icon: HardDrive, name: 'وحدة التخزين', en: 'SSD / HDD', role: 'دائمة: تبقى ملفاتك وبرامجك بعد إطفاء الجهاز.', kind: 'store' },
  { icon: Monitor, name: 'أجهزة الإخراج', en: 'Output', role: 'الشاشة، السماعات، الطابعة: تعرض النتيجة.', kind: 'out' },
  { icon: Power, name: 'مزوّد الطاقة واللوحة الأم', en: 'PSU & Motherboard', role: 'تصل اللوحة الأم القطع بعضها ببعض، ويغذّيها مزوّد الطاقة بالكهرباء.', kind: 'proc' },
];
const Hardware: React.FC = () => {
  const [sel, setSel] = useState(1);
  const tone = { in: '--chart-4', proc: '--primary', store: '--gold', out: '--chart-5' } as const;
  return (
    <div className="space-y-5">
      <p className="text-sm text-muted-foreground">يعمل كل حاسوب بالدورة نفسها: إدخال ← معالجة وتخزين ← إخراج. اضغط على أي قطعة:</p>
      <div className="grid gap-3 sm:grid-cols-3">
        {PARTS.map((p, i) => (
          <button key={p.en} type="button" onClick={() => setSel(i)}
            className={cn('flex items-center gap-3 rounded-2xl border p-3 text-start transition', sel === i ? 'border-primary bg-primary/10' : 'border-border bg-card hover:border-primary/40')}>
            <span className="afaq-on-color grid h-11 w-11 shrink-0 place-items-center rounded-xl text-white" style={{ background: `hsl(var(${tone[p.kind]}))` }}><p.icon className="h-5 w-5" /></span>
            <span><span className="block text-sm font-black text-foreground">{p.name}</span><span className="block font-mono text-xs text-muted-foreground" dir="ltr">{p.en}</span></span>
          </button>
        ))}
      </div>
      <p className="rounded-2xl bg-secondary/70 px-4 py-3 text-sm leading-relaxed text-foreground"><b>{PARTS[sel].name}:</b> {PARTS[sel].role}</p>
    </div>
  );
};

/* ── network layers ── */
const LAYERS = [
  { name: 'التطبيق', en: 'Application', what: 'يجهّز المتصفح أو تطبيق المراسلة رسالتك (HTTP, DNS).' },
  { name: 'النقل', en: 'Transport', what: 'تُقسم الرسالة إلى قطع مرقّمة، ويُتحقق من وصولها كاملة (TCP).' },
  { name: 'الشبكة', en: 'Internet', what: 'تحمل كل قطعة عنواني المرسل والمستقبل (IP)، ويختار الموجّه الطريق.' },
  { name: 'الربط المادي', en: 'Link', what: 'تتحوّل القطع إلى إشارات كهربائية أو ضوئية أو لاسلكية.' },
];
const NetworkLayers: React.FC = () => {
  const [step, setStep] = useState(0);
  const total = LAYERS.length * 2;
  const down = step < LAYERS.length;
  const layer = down ? step : total - 1 - step;
  const msg = 'مرحبا';
  const wrapped = useMemo(() => {
    const parts = ['HTTP', 'TCP', 'IP', 'WiFi'].slice(0, layer + 1);
    return parts.reduce((inner, h) => `[${h} ${inner}]`, msg);
  }, [layer]);
  return (
    <div className="space-y-5">
      <p className="text-sm text-muted-foreground">عندما ترسل «{msg}» إلى زميلك تنزل الرسالة عبر الطبقات في جهازك، وتضيف كل طبقة غلافًا، ثم تصعد عبر الطبقات في جهازه:</p>
      <div className="grid gap-4 sm:grid-cols-2">
        {[0, 1].map((side) => (
          <div key={side} className="rounded-2xl border border-border p-3">
            <p className="mb-2 text-center text-xs font-bold text-muted-foreground">{side === 0 ? 'جهازك (إرسال)' : 'جهاز زميلك (استقبال)'}</p>
            <ol className="space-y-1.5">
              {LAYERS.map((l, i) => {
                const active = (side === 0) === down && i === layer;
                return (
                  <li key={l.en} className={cn('flex items-center justify-between rounded-xl px-3 py-2 text-sm transition', active ? 'bg-primary text-primary-foreground shadow' : 'bg-secondary/70 text-foreground')}>
                    <span className="font-bold">{l.name}</span><span className="font-mono text-xs opacity-80" dir="ltr">{l.en}</span>
                  </li>
                );
              })}
            </ol>
          </div>
        ))}
      </div>
      <div className="rounded-2xl bg-secondary/70 p-3">
        <p className="font-mono text-sm text-foreground" dir="ltr">{wrapped}</p>
        <p className="mt-1 text-sm text-muted-foreground">{down ? 'إرسال' : 'استقبال'} · {LAYERS[layer].name}: {LAYERS[layer].what}</p>
      </div>
      <div className="flex gap-2">
        <button type="button" onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0} className="rounded-2xl border border-border px-4 py-2 text-sm font-bold disabled:opacity-40">السابق</button>
        <button type="button" onClick={() => setStep((s) => (s + 1) % total)} className="rounded-2xl bg-primary px-4 py-2 text-sm font-bold text-primary-foreground">{step === total - 1 ? 'من البداية' : 'التالي'}</button>
        <span className="self-center text-xs font-bold text-muted-foreground">{step + 1}/{total}</span>
      </div>
    </div>
  );
};

const ITFundamentals: React.FC = () => {
  const [tab, setTab] = useState<Tab>('numbers');
  return (
    <div className="space-y-5">
      <div className="flex gap-2 overflow-x-auto pb-1" role="tablist">
        {TABS.map((t) => (
          <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)}
            className={cn('inline-flex shrink-0 items-center gap-2 rounded-2xl px-4 py-2 text-sm font-bold transition', tab === t.id ? 'bg-primary text-primary-foreground' : 'border border-border bg-card text-muted-foreground hover:text-foreground')}>
            <t.icon className="h-4 w-4" />{t.label}
          </button>
        ))}
      </div>
      <div role="tabpanel" key={tab} className="afaq-panel-in">
        {tab === 'numbers' && <Numbers />}
        {tab === 'gates' && <Gates />}
        {tab === 'hardware' && <Hardware />}
        {tab === 'network' && <NetworkLayers />}
      </div>
    </div>
  );
};

export default ITFundamentals;
