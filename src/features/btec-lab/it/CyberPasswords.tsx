import React, { useMemo, useState } from 'react';
import { AlertTriangle, Check, Copy, Eye, EyeOff, KeyRound, RefreshCw, ShieldAlert, ShieldCheck, Smartphone } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabChoice, LabLaw, LabPanel, LabReadouts, LabSlider } from '@/features/science-lab/LabKit';
import {
  CRACK_RATE_ASSUMPTIONS,
  PASSPHRASE_WORDS_ALL,
  PASSPHRASE_WORDS_AR,
  PASSPHRASE_WORDS_EN,
  passphrase,
  passwordReport,
} from './cyber-tools';

function cryptoRandomFloat(): number {
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  return buf[0] / 4294967296;
}

function cryptoRandomInt(min: number, max: number): number {
  return min + Math.floor(cryptoRandomFloat() * (max - min + 1));
}

const LEVEL_META = [
  { label: 'ضعيفة جدا', barClass: 'bg-destructive', textClass: 'text-destructive', width: '20%' },
  { label: 'ضعيفة', barClass: 'bg-destructive/80', textClass: 'text-destructive', width: '40%' },
  { label: 'متوسطة', barClass: 'bg-warning', textClass: 'text-warning', width: '60%' },
  { label: 'قوية', barClass: 'bg-primary', textClass: 'text-primary', width: '82%' },
  { label: 'قوية جدا', barClass: 'bg-success', textClass: 'text-success', width: '100%' },
] as const;

const TWO_FA_METHODS = [
  {
    id: 'sms',
    label: 'رسالة نصية SMS',
    security: 'متوسط',
    pros: 'سهل التفعيل ولا يحتاج تطبيقا إضافيا على الهاتف.',
    cons: 'عرضة لهجمات تبديل الشريحة (SIM Swapping) أو التصيّد عند إعادة إرسال الرمز.',
    bestFor: 'أفضل بكثير من عدم وجود تحقق، لكن استبدله بتطبيق مصادقة متى توفر.',
  },
  {
    id: 'totp',
    label: 'تطبيق مصادقة TOTP',
    security: 'عال',
    pros: 'يولّد رمزا مؤقتا كل 30 ثانية داخل جهازك دون الحاجة لشبكة اتصال.',
    cons: 'يجب حفظ رموز الاسترداد الاحتياطية في مكان آمن تحسبا لفقدان الهاتف.',
    bestFor: 'الخيار العملي الأفضل لمعظم حسابات الطلبة والبريد والمنصات التعليمية.',
  },
  {
    id: 'key',
    label: 'مفتاح أمان مادي FIDO2',
    security: 'الأقوى',
    pros: 'مقاوم للتصيّد لأن المفتاح يتحقق تلقائيا من نطاق الموقع الحقيقي قبل التوقيع.',
    cons: 'يحتاج شراء مفتاح مادي (USB أو NFC) أو استخدام مفتاح مرور مدمج في الجهاز (Passkey).',
    bestFor: 'الحسابات الحساسة جدا مثل البريد الرئيسي وإدارة الأنظمة.',
  },
] as const;

const COMPARISON_SAMPLES = [
  { label: 'قصيرة ومعقدة (6 أحرف)', sample: 'P@ss1!' },
  { label: 'شائعة مع سنة (10 أحرف)', sample: 'Jordan2026' },
  { label: 'عبارة عربية من 4 كلمات', sample: 'غيمة-دفتر-نخلة-جسر' },
  { label: 'عبارة إنجليزية من 4 كلمات', sample: 'cedar-lantern-compass-harbor' },
] as const;

const CyberPasswords: React.FC = () => {
  // Intentionally NEVER persisted in localStorage or logged.
  const [pw, setPw] = useState('');
  const [visible, setVisible] = useState(true);

  const [wordLang, setWordLang] = useState<'ar' | 'en' | 'mix'>('ar');
  const [wordCount, setWordCount] = useState(4);
  const [sep, setSep] = useState<'-' | '_' | '.' | ' '>('-');
  const [addNum, setAddNum] = useState(false);
  const [generated, setGenerated] = useState(() => passphrase(PASSPHRASE_WORDS_AR, 4, cryptoRandomFloat, '-'));
  const [copied, setCopied] = useState(false);

  const [twoFa, setTwoFa] = useState<'sms' | 'totp' | 'key'>('totp');

  const report = useMemo(() => passwordReport(pw), [pw]);
  const meta = LEVEL_META[report.level];

  const comparisons = useMemo(
    () => COMPARISON_SAMPLES.map((item) => ({ ...item, rep: passwordReport(item.sample) })),
    [],
  );

  const generateNew = (
    nextLang: 'ar' | 'en' | 'mix' = wordLang,
    nextCount: number = wordCount,
    nextSep: '-' | '_' | '.' | ' ' = sep,
    nextAddNum: boolean = addNum,
  ) => {
    const list = nextLang === 'ar' ? PASSPHRASE_WORDS_AR : nextLang === 'en' ? PASSPHRASE_WORDS_EN : PASSPHRASE_WORDS_ALL;
    const base = passphrase(list, nextCount, cryptoRandomFloat, nextSep);
    const suffix = nextAddNum ? `${nextSep}${cryptoRandomInt(10, 99)}` : '';
    setGenerated(base + suffix);
    setCopied(false);
  };

  const genReport = useMemo(() => passwordReport(generated), [generated]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(generated);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const activeTwoFa = TWO_FA_METHODS.find((m) => m.id === twoFa) ?? TWO_FA_METHODS[1];

  return (
    <div className="space-y-5">
      <div
        role="note"
        className="flex items-start gap-3 rounded-2xl border border-warning/40 bg-warning/10 p-3.5 text-sm text-foreground"
      >
        <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-warning" aria-hidden />
        <div>
          <p className="font-black">لا تكتب كلمة مرورك الحقيقية؛ جرّب كلمة مشابهة.</p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            يجري الفحص محليا داخل متصفحك فقط، ولا تُحفظ كلمة المرور في الذاكرة المحلية ولا تُرسل إلى أي خادم.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Live Password Strength Meter */}
        <LabPanel title="فاحص قوة كلمة المرور (Password Strength)">
          <div className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="cyber-pw-input" className="text-sm font-bold text-foreground">
                أدخل كلمة مرور تجريبية لفحصها
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="cyber-pw-input"
                  type={visible ? 'text' : 'password'}
                  value={pw}
                  onChange={(e) => setPw(e.target.value)}
                  autoComplete="off"
                  spellCheck={false}
                  placeholder="مثال تجريبي: غيمة-42-نخلة-جسر"
                  className="w-full rounded-xl border border-input bg-background px-3 py-2 font-mono text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  dir="auto"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={() => setVisible((v) => !v)}
                  aria-label={visible ? 'إخفاء النص' : 'إظهار النص'}
                >
                  {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </Button>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                <span className="text-xs text-muted-foreground">جرّب سريعا:</span>
                {['P@ssw0rd', 'Amman2026', 'qwerty1234', 'غيمة-دفتر-نخلة-جسر'].map((sample) => (
                  <button
                    key={sample}
                    type="button"
                    onClick={() => setPw(sample)}
                    className="rounded-full border border-border bg-background px-2.5 py-0.5 text-xs font-bold text-foreground transition hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {sample}
                  </button>
                ))}
                {pw && (
                  <button
                    type="button"
                    onClick={() => setPw('')}
                    className="rounded-full border border-border px-2.5 py-0.5 text-xs text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    مسح
                  </button>
                )}
              </div>
            </div>

            {/* Meter bar */}
            <div className="space-y-1.5" aria-live="polite">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className={meta.textClass}>
                  التقييم: {meta.label} ({report.level}/4)
                </span>
                <span className="font-mono text-muted-foreground" dir="ltr">
                  {report.bits} bits
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted">
                <div
                  className={`h-full rounded-full motion-safe:transition-all ${meta.barClass}`}
                  style={{ width: pw ? meta.width : '0%' }}
                />
              </div>
            </div>

            <LabReadouts
              items={[
                { label: 'الإنتروبيا الفعالة', value: String(report.bits), unit: 'بت', tone: report.level >= 3 ? 'success' : 'warning' },
                { label: 'الطول', value: String(Array.from(pw).length), unit: 'حرف', tone: 'primary' },
                { label: 'التخمين عبر الإنترنت', value: report.crack.online, tone: 'gold' },
                { label: 'التخمين المحلي السريع', value: report.crack.offline, tone: report.level >= 3 ? 'success' : 'destructive' },
              ]}
            />

            <div className="rounded-2xl border border-border bg-background p-3 text-xs text-muted-foreground space-y-1">
              <div className="font-bold text-foreground">افتراضات حساب زمن التخمين:</div>
              <p>• عبر الإنترنت: {CRACK_RATE_ASSUMPTIONS.onlineLabel}.</p>
              <p>• محلي سريع (Offline): {CRACK_RATE_ASSUMPTIONS.offlineLabel}.</p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2" aria-live="polite">
              <div className="rounded-2xl border border-border bg-background p-3">
                <div className="mb-1.5 flex items-center gap-1.5 text-xs font-black text-destructive">
                  <AlertTriangle className="h-3.5 w-3.5" aria-hidden />
                  نقاط الضعف المرصودة ({report.issues.length})
                </div>
                {report.issues.length === 0 ? (
                  <p className="text-xs text-success">لم يُرصد أي نمط ضعيف شائع في هذه العينة.</p>
                ) : (
                  <ul className="space-y-1 text-xs text-muted-foreground list-disc ps-4">
                    {report.issues.map((issue) => (
                      <li key={issue}>{issue}</li>
                    ))}
                  </ul>
                )}
              </div>
              <div className="rounded-2xl border border-border bg-background p-3">
                <div className="mb-1.5 flex items-center gap-1.5 text-xs font-black text-success">
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden />
                  نصائح للتحسين
                </div>
                <ul className="space-y-1 text-xs text-muted-foreground list-disc ps-4">
                  {report.tips.map((tip) => (
                    <li key={tip}>{tip}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </LabPanel>

        {/* Strong Passphrase Maker */}
        <LabPanel title="مولّد عبارات المرور القوية (Passphrase Generator)">
          <div className="space-y-4">
            <p className="text-xs leading-relaxed text-muted-foreground">
              يختار المولّد كلمات مستقلة باستخدام <code dir="ltr" className="font-mono text-foreground">crypto.getRandomValues</code>{' '}
              من قاموس مدمج يضم {PASSPHRASE_WORDS_ALL.length} كلمة عربية وإنجليزية.
            </p>

            <div className="space-y-2">
              <div className="text-xs font-bold text-foreground">لغة الكلمات</div>
              <LabChoice
                label="اختر لغة كلمات عبارة المرور"
                value={wordLang}
                onChange={(v) => {
                  setWordLang(v);
                  generateNew(v, wordCount, sep, addNum);
                }}
                options={[
                  { id: 'ar', label: `عربية (${PASSPHRASE_WORDS_AR.length})` },
                  { id: 'en', label: `إنجليزية (${PASSPHRASE_WORDS_EN.length})` },
                  { id: 'mix', label: `مختلطة (${PASSPHRASE_WORDS_ALL.length})` },
                ]}
              />
            </div>

            <LabSlider
              label="عدد الكلمات"
              value={wordCount}
              min={3}
              max={7}
              step={1}
              unit="كلمات"
              onChange={(n) => {
                setWordCount(n);
                generateNew(wordLang, n, sep, addNum);
              }}
            />

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="text-xs font-bold text-foreground">الفاصل</div>
                <LabChoice
                  label="الفاصل بين الكلمات"
                  value={sep}
                  onChange={(v) => {
                    setSep(v);
                    generateNew(wordLang, wordCount, v, addNum);
                  }}
                  options={[
                    { id: '-', label: 'شرطة (-)' },
                    { id: '_', label: 'سفلية (_)' },
                    { id: '.', label: 'نقطة (.)' },
                    { id: ' ', label: 'مسافة' },
                  ]}
                />
              </div>
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-foreground">
                <input
                  type="checkbox"
                  checked={addNum}
                  onChange={(e) => {
                    setAddNum(e.target.checked);
                    generateNew(wordLang, wordCount, sep, e.target.checked);
                  }}
                  className="h-4 w-4 accent-primary"
                />
                إضافة رقم عشوائي من خانتين
              </label>
            </div>

            <div className="rounded-2xl border border-primary/30 bg-primary/5 p-4 space-y-3">
              <div className="break-all font-mono text-base font-black text-foreground" dir="auto">
                {generated}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                <span>الإنتروبيا المقدّرة: <strong className="text-primary" dir="ltr">{genReport.bits} bits</strong></span>
                <span>زمن التخمين المحلي: <strong className="text-foreground">{genReport.crack.offline}</strong></span>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button type="button" size="sm" onClick={() => generateNew()} className="gap-1.5">
                  <RefreshCw className="h-3.5 w-3.5" />
                  توليد عبارة جديدة
                </Button>
                <Button type="button" size="sm" variant="outline" onClick={handleCopy} className="gap-1.5">
                  {copied ? <Check className="h-3.5 w-3.5 text-success" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? 'تم النسخ' : 'نسخ'}
                </Button>
                <Button type="button" size="sm" variant="outline" onClick={() => setPw(generated)} className="gap-1.5">
                  <KeyRound className="h-3.5 w-3.5" />
                  افحصها في الأعلى
                </Button>
              </div>
            </div>
          </div>
        </LabPanel>
      </div>

      {/* Length vs Complexity Comparison */}
      <LabPanel title="الطول مقابل التعقيد (Length vs Complexity)">
        <p className="mb-3 text-xs leading-relaxed text-muted-foreground">
          كلمة مرور قصيرة مليئة بالرموز أصعب في التذكر لكنها أسهل في الكسر من عبارة طويلة مكونة من 4 كلمات عشوائية. قارن بين العينات الآتية:
        </p>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[540px] border-collapse text-right text-xs">
            <thead>
              <tr className="border-b border-border text-muted-foreground">
                <th className="py-2 pe-3 font-bold">النوع</th>
                <th className="py-2 px-3 font-bold">العينة</th>
                <th className="py-2 px-3 font-bold">الطول</th>
                <th className="py-2 px-3 font-bold">الإنتروبيا</th>
                <th className="py-2 px-3 font-bold">كسر محلي (Offline)</th>
                <th className="py-2 ps-3 font-bold">التقييم</th>
              </tr>
            </thead>
            <tbody>
              {comparisons.map((c) => {
                const lv = LEVEL_META[c.rep.level];
                return (
                  <tr key={c.sample} className="border-b border-border/60 last:border-0">
                    <td className="py-2.5 pe-3 font-bold text-foreground">{c.label}</td>
                    <td className="py-2.5 px-3 font-mono text-foreground" dir="auto">{c.sample}</td>
                    <td className="py-2.5 px-3 font-mono text-muted-foreground" dir="ltr">{Array.from(c.sample).length}</td>
                    <td className="py-2.5 px-3 font-mono font-bold text-primary" dir="ltr">{c.rep.bits} bits</td>
                    <td className="py-2.5 px-3 text-foreground">{c.rep.crack.offline}</td>
                    <td className={`py-2.5 ps-3 font-black ${lv.textClass}`}>{lv.label}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </LabPanel>

      {/* Two-step Verification (2FA) */}
      <LabPanel title="التحقق بخطوتين (Two-Step Verification / 2FA)">
        <div className="space-y-3">
          <p className="text-xs leading-relaxed text-muted-foreground">
            حتى لو سُرّبت كلمة مرورك، يمنع التحقق بخطوتين المهاجم من الدخول لأنه يطلب عاملا ثانيا تملكه أنت وحدك: شيئا تعرفه (كلمة المرور) + شيئا تملكه (هاتفك أو مفتاح الأمان).
          </p>
          <LabChoice
            label="قارن طرق التحقق بخطوتين"
            value={twoFa}
            onChange={setTwoFa}
            options={TWO_FA_METHODS.map((m) => ({ id: m.id, label: m.label }))}
          />
          <div className="rounded-2xl border border-border bg-background p-4 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 font-black text-foreground">
                <Smartphone className="h-4 w-4 text-primary" aria-hidden />
                {activeTwoFa.label}
              </span>
              <span className="rounded-full bg-primary/10 px-2.5 py-0.5 font-bold text-primary">
                مستوى الحماية: {activeTwoFa.security}
              </span>
            </div>
            <p><strong className="text-success">الميزة:</strong> {activeTwoFa.pros}</p>
            <p><strong className="text-warning">الحدود:</strong> {activeTwoFa.cons}</p>
            <p className="text-muted-foreground"><strong>متى تختاره:</strong> {activeTwoFa.bestFor}</p>
          </div>
        </div>
      </LabPanel>

      <LabLaw
        title="قاعدة حساب الإنتروبيا"
        formulas={['H = L × log₂(N)', 'عدد المحاولات الوسطي ≈ 2^(H - 1)']}
        note="حيث L طول كلمة المرور و N حجم مجموعة الأحرف. زيادة الطول تضاعف الاحتمالات أسّيا، بينما الأنماط الشائعة تخفض الإنتروبيا الفعلية بشدة."
      />
    </div>
  );
};

export default CyberPasswords;
