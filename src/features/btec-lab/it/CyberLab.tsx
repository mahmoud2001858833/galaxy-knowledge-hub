import React, { useState } from 'react';
import { CheckSquare, Fingerprint, KeyRound, Lock, MailWarning, Printer, RotateCcw, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabPanel, LabReadouts } from '@/features/science-lab/LabKit';
import { useStored } from '../shared/useStored';
import CyberCiphers from './CyberCiphers';
import CyberHash from './CyberHash';
import CyberPasswords from './CyberPasswords';
import CyberPhishing from './CyberPhishing';

type CyberTab = 'passwords' | 'ciphers' | 'hash' | 'phishing' | 'plan';

interface ProtectionPlan {
  checked: string[];
  studentName: string;
  customGoal: string;
}

const PLAN_ITEMS = [
  { id: 'p1', group: 'الحسابات', text: 'استخدام عبارة مرور فريدة من 14 حرفا على الأقل لكل حساب مهم' },
  { id: 'p2', group: 'الحسابات', text: 'تفعيل التحقق بخطوتين (2FA) عبر تطبيق مصادقة على البريد والمنصة المدرسية' },
  { id: 'p3', group: 'الحسابات', text: 'حفظ رموز الاسترداد الاحتياطية في مكان آمن غير مكشوف' },
  { id: 'p4', group: 'الأجهزة', text: 'تحديث نظام التشغيل والمتصفح فور توفر التحديثات الأمنية' },
  { id: 'p5', group: 'الأجهزة', text: 'قفل الشاشة التلقائي على الهاتف والحاسوب بكلمة مرور أو بصمة' },
  { id: 'p6', group: 'الأجهزة', text: 'تثبيت التطبيقات من المتاجر الرسمية فقط ومراجعة الأذونات' },
  { id: 'p7', group: 'الروابط والتصيّد', text: 'قراءة النطاق الحقيقي في شريط العنوان قبل إدخال أي كلمة مرور' },
  { id: 'p8', group: 'الروابط والتصيّد', text: 'عدم مشاركة رموز التحقق (OTP) مع أي شخص حتى لو ادعى أنه دعم فني' },
  { id: 'p9', group: 'الروابط والتصيّد', text: 'تجنب فتح المرفقات التنفيذية أو ذات الامتداد المزدوج مثل .pdf.exe' },
  { id: 'p10', group: 'الشبكة والنسخ', text: 'تجنب تسجيل الدخول لحسابات حساسة عبر شبكات Wi-Fi عامة غير موثوقة' },
  { id: 'p11', group: 'الشبكة والنسخ', text: 'الاحتفاظ بنسخة احتياطية دورية لمشاريع BTEC على وسيط منفصل' },
  { id: 'p12', group: 'الشبكة والنسخ', text: 'التحقق من بصمة SHA-256 عند تنزيل أدوات برمجية من مصادر خارجية' },
] as const;

const DEFAULT_PLAN: ProtectionPlan = {
  checked: [],
  studentName: '',
  customGoal: '',
};

function parsePlan(raw: unknown): ProtectionPlan | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const validIds = new Set<string>(PLAN_ITEMS.map((i) => i.id));
  const checked = Array.isArray(obj.checked)
    ? obj.checked.filter((x): x is string => typeof x === 'string' && validIds.has(x))
    : [];
  const studentName = typeof obj.studentName === 'string' ? obj.studentName.slice(0, 80) : '';
  const customGoal = typeof obj.customGoal === 'string' ? obj.customGoal.slice(0, 300) : '';
  return { checked, studentName, customGoal };
}

const TABS: readonly { id: CyberTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'passwords', label: 'كلمات المرور', icon: KeyRound },
  { id: 'ciphers', label: 'التشفير', icon: Lock },
  { id: 'hash', label: 'البصمة SHA-256', icon: Fingerprint },
  { id: 'phishing', label: 'كشف التصيّد', icon: MailWarning },
  { id: 'plan', label: 'خطة حمايتي', icon: CheckSquare },
];

const CyberLab: React.FC = () => {
  const [tab, setTab] = useState<CyberTab>('passwords');
  const [plan, setPlan] = useStored<ProtectionPlan>('cyber', DEFAULT_PLAN, parsePlan);
  const [confirmReset, setConfirmReset] = useState(false);

  const togglePlanItem = (id: string) => {
    setPlan((prev) => ({
      ...prev,
      checked: prev.checked.includes(id) ? prev.checked.filter((x) => x !== id) : [...prev.checked, id],
    }));
  };

  const readinessPct = Math.round((plan.checked.length / PLAN_ITEMS.length) * 100);

  return (
    <div className="space-y-5">
      {/* Main interactive area (hidden when printing the protection plan) */}
      <div className="space-y-5 print:hidden">
        <div role="tablist" aria-label="أقسام مختبر الأمن السيبراني" className="flex flex-wrap gap-2">
          {TABS.map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(t.id)}
                className={`inline-flex items-center gap-2 rounded-2xl border px-3.5 py-2 text-xs font-black transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-sm ${
                  active
                    ? 'border-transparent bg-primary text-primary-foreground shadow-sm'
                    : 'border-border bg-card text-muted-foreground hover:text-foreground'
                }`}
              >
                <Icon className="h-4 w-4" aria-hidden />
                {t.label}
                {t.id === 'plan' && (
                  <span className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] ${active ? 'bg-primary-foreground/20' : 'bg-muted'}`}>
                    {plan.checked.length}/{PLAN_ITEMS.length}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {tab === 'passwords' && <CyberPasswords />}
        {tab === 'ciphers' && <CyberCiphers />}
        {tab === 'hash' && <CyberHash />}
        {tab === 'phishing' && <CyberPhishing />}

        {tab === 'plan' && (
          <div className="space-y-5">
            <LabReadouts
              items={[
                { label: 'البنود المطبّقة', value: `${plan.checked.length} / ${PLAN_ITEMS.length}`, tone: 'primary' },
                { label: 'جاهزية الحماية', value: `${readinessPct}%`, tone: readinessPct >= 75 ? 'success' : 'warning' },
                { label: 'البنود المتبقية', value: String(PLAN_ITEMS.length - plan.checked.length), tone: 'gold' },
                { label: 'الحفظ التلقائي', value: 'محلي', tone: 'success' },
              ]}
            />

            <LabPanel title="خطة حمايتي الشخصية (Personal Security Checklist)">
              <div className="space-y-4">
                <p className="text-xs leading-relaxed text-muted-foreground">
                  علّم الخطوات التي طبّقتها فعليا لحماية حساباتك وأجهزتك، ثم اطبع الخطة للاحتفاظ بها أو إرفاقها في ملف إنجازك.
                </p>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="plan-student-name" className="text-xs font-bold text-foreground">اسم الطالب (اختياري للطباعة)</label>
                    <input
                      id="plan-student-name"
                      type="text"
                      value={plan.studentName}
                      onChange={(e) => setPlan((p) => ({ ...p, studentName: e.target.value }))}
                      placeholder="مثال: لين العلي"
                      className="mt-1 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    />
                  </div>
                  <div>
                    <label htmlFor="plan-custom-goal" className="text-xs font-bold text-foreground">إجراء إضافي ألتزم به هذا الأسبوع</label>
                    <input
                      id="plan-custom-goal"
                      type="text"
                      value={plan.customGoal}
                      onChange={(e) => setPlan((p) => ({ ...p, customGoal: e.target.value }))}
                      placeholder="مثال: تفعيل تطبيق المصادقة على بريدي المدرسي"
                      className="mt-1 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    />
                  </div>
                </div>

                <div className="grid gap-3 md:grid-cols-2">
                  {(['الحسابات', 'الأجهزة', 'الروابط والتصيّد', 'الشبكة والنسخ'] as const).map((group) => (
                    <div key={group} className="rounded-2xl border border-border bg-background p-3.5 space-y-2">
                      <div className="flex items-center gap-1.5 text-xs font-black text-primary">
                        <ShieldCheck className="h-4 w-4" aria-hidden />
                        {group}
                      </div>
                      <div className="space-y-2">
                        {PLAN_ITEMS.filter((i) => i.group === group).map((item) => {
                          const isChecked = plan.checked.includes(item.id);
                          return (
                            <label key={item.id} className="flex cursor-pointer items-start gap-2.5 text-xs text-foreground">
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={() => togglePlanItem(item.id)}
                                className="mt-0.5 h-4 w-4 shrink-0 accent-primary"
                              />
                              <span className={isChecked ? 'line-through text-muted-foreground' : ''}>{item.text}</span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                  <Button type="button" onClick={() => window.print()} className="gap-2">
                    <Printer className="h-4 w-4" />
                    طباعة خطة حمايتي
                  </Button>

                  {!confirmReset ? (
                    <Button type="button" variant="outline" onClick={() => setConfirmReset(true)} className="gap-1.5">
                      <RotateCcw className="h-4 w-4" />
                      ابدأ من جديد
                    </Button>
                  ) : (
                    <div className="flex items-center gap-2 rounded-xl border border-destructive/40 bg-destructive/10 px-3 py-1.5 text-xs">
                      <span className="font-bold text-destructive">هل تريد مسح خطة حمايتي؟</span>
                      <Button
                        type="button"
                        size="sm"
                        variant="destructive"
                        onClick={() => {
                          setPlan(DEFAULT_PLAN);
                          setConfirmReset(false);
                        }}
                      >
                        تأكيد المسح
                      </Button>
                      <Button type="button" size="sm" variant="outline" onClick={() => setConfirmReset(false)}>
                        إلغاء
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            </LabPanel>
          </div>
        )}
      </div>

      {/* Print-only clean report for «خطة حمايتي» */}
      <section className="print-sheet hidden print:block space-y-4 p-4 text-foreground" aria-label="نسخة الطباعة لخطة حمايتي">
        <div className="border-b border-border pb-3">
          <h2 className="text-xl font-black">خطة حمايتي السيبرانية الشخصية</h2>
          {plan.studentName && <p className="mt-1 text-sm">الطالب: {plan.studentName}</p>}
          <p className="text-xs text-muted-foreground">
            نسبة الإنجاز: {plan.checked.length} من {PLAN_ITEMS.length} ({readinessPct}%)
          </p>
        </div>
        <ul className="space-y-2 text-sm">
          {PLAN_ITEMS.map((item) => (
            <li key={item.id} className="flex items-start gap-2">
              <span className="font-mono font-bold">{plan.checked.includes(item.id) ? '[✓]' : '[ ]'}</span>
              <span>
                <strong>{item.group}:</strong> {item.text}
              </span>
            </li>
          ))}
        </ul>
        {plan.customGoal && (
          <div className="rounded-xl border border-border p-3 text-sm">
            <strong>إجراء إضافي ألتزم به:</strong> {plan.customGoal}
          </div>
        )}
      </section>
    </div>
  );
};

export default CyberLab;
