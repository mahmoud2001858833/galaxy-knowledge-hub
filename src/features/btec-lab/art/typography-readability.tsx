import React from 'react';
import { AlertTriangle, CheckCircle2, XCircle } from 'lucide-react';
import { LabChoice, LabLayout, LabPanel, LabReadouts, LabSlider } from '@/features/science-lab/LabKit';
import { readability, SPECIMEN_SWATCHES, swatchContrast } from './type-scale';

export interface ReadabilitySettings {
  lang: 'ar' | 'en';
  size: number;
  lineHeight: number;
  tracking: number;
  measure: number;
  align: 'right' | 'center' | 'left' | 'justify';
  swatchId: string;
  useKashida: boolean;
}

interface Props {
  settings: ReadabilitySettings;
  onChange: (patch: Partial<ReadabilitySettings>) => void;
}

const AR_TEXT =
  'يعتمد تصميم الملصقات والمطبوعات الواضحة على اختيار حجم مريح للعين، وتباعد أسطر يسمح بوضوح النقاط والصواعد والنوازل، وطول سطر متوازن يمنع إجهاد القارئ عند الانتقال من سطر إلى آخر.';

const EN_TEXT =
  'Clear typography balances font size, line height, line length, and colour contrast. When these four variables work together, readers scan information effortlessly without losing their place between lines.';

export const TypographyReadability: React.FC<Props> = ({ settings, onChange }) => {
  const swatch = SPECIMEN_SWATCHES.find((s) => s.id === settings.swatchId) ?? SPECIMEN_SWATCHES[0];
  const ratio = swatchContrast(swatch.fg, swatch.bg);
  const report = readability({
    size: settings.size,
    lineHeight: settings.lineHeight,
    measure: settings.measure,
    contrast: ratio,
    lang: settings.lang,
  });

  const isAr = settings.lang === 'ar';
  const arTrackingBroken = isAr && settings.tracking > 0;

  return (
    <LabLayout
      controls={
        <>
          <LabPanel title="إعدادات النص">
            <div className="space-y-4">
              <div className="space-y-1.5">
                <div className="text-xs font-bold text-muted-foreground">لغة النص</div>
                <LabChoice
                  label="لغة النص للمعاينة"
                  value={settings.lang}
                  onChange={(lang) =>
                    onChange({
                      lang,
                      align: lang === 'ar' ? 'right' : 'left',
                      tracking: lang === 'ar' ? 0 : settings.tracking,
                    })
                  }
                  options={[
                    { id: 'ar', label: 'عربي (RTL)' },
                    { id: 'en', label: 'إنجليزي (LTR)' },
                  ]}
                />
              </div>

              <LabSlider label="حجم الخط (Size)" value={settings.size} min={11} max={28} step={1} unit="px" onChange={(size) => onChange({ size })} />
              <LabSlider label="تباعد الأسطر (Leading)" value={settings.lineHeight} min={1.0} max={2.3} step={0.05} onChange={(lineHeight) => onChange({ lineHeight })} />
              <LabSlider label="طول السطر (Measure)" value={settings.measure} min={25} max={95} step={1} unit="حرف" onChange={(measure) => onChange({ measure })} />
              <LabSlider
                label="تباعد الحروف (Tracking)"
                value={settings.tracking}
                min={-1}
                max={8}
                step={0.5}
                unit="px"
                onChange={(tracking) => onChange({ tracking })}
              />

              <div className="space-y-1.5">
                <div className="text-xs font-bold text-muted-foreground">المحاذاة (Alignment)</div>
                <LabChoice
                  label="محاذاة النص"
                  value={settings.align}
                  onChange={(align) => onChange({ align })}
                  options={[
                    { id: 'right', label: 'يمين' },
                    { id: 'center', label: 'وسط' },
                    { id: 'left', label: 'يسار' },
                    { id: 'justify', label: 'ضبط' },
                  ]}
                />
              </div>

              <div className="space-y-1.5">
                <div className="text-xs font-bold text-muted-foreground">لوحة التباين (ألوان العيّنة)</div>
                <div className="grid grid-cols-1 gap-1.5">
                  {SPECIMEN_SWATCHES.map((sw) => {
                    const active = sw.id === swatch.id;
                    return (
                      <button
                        key={sw.id}
                        type="button"
                        onClick={() => onChange({ swatchId: sw.id })}
                        className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                          active ? 'border-primary bg-primary/10 text-foreground' : 'border-border bg-background text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <span
                            className="inline-flex h-5 w-8 items-center justify-center rounded border border-border text-[10px] font-black"
                            style={{ backgroundColor: sw.bg, color: sw.fg }}
                          >
                            أA
                          </span>
                          {sw.label}
                        </span>
                        <span className="font-mono text-[11px]" dir="ltr">
                          {swatchContrast(sw.fg, sw.bg)}:1
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </LabPanel>
        </>
      }
      stage={
        <div className="space-y-4 p-4 sm:p-6">
          <div
            className="overflow-x-auto rounded-2xl border border-border p-5 transition-colors"
            style={{ backgroundColor: swatch.bg, color: swatch.fg }}
          >
            <p
              dir={isAr ? 'rtl' : 'ltr'}
              style={{
                fontSize: `${settings.size}px`,
                lineHeight: settings.lineHeight,
                letterSpacing: `${settings.tracking}px`,
                textAlign: settings.align,
                maxWidth: `${settings.measure}ch`,
                marginInline: settings.align === 'center' ? 'auto' : undefined,
              }}
              className="font-medium"
            >
              {isAr ? AR_TEXT : EN_TEXT}
            </p>
          </div>

          {arTrackingBroken && (
            <div className="flex items-start gap-2.5 rounded-2xl border border-destructive/50 bg-destructive/10 p-3.5 text-xs text-foreground" aria-live="polite">
              <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" aria-hidden />
              <div>
                <div className="font-black">تنبيه عربي مهم: تباعد الحروف يكسر اتصال الكلمات</div>
                <p className="mt-1 leading-relaxed text-muted-foreground">
                  زدت <span dir="ltr" className="font-mono">letter-spacing</span> بمقدار <span dir="ltr" className="font-mono">{settings.tracking}px</span> على نص عربي، فانفصلت الحروف المتصلة وتشوه شكل الكلمة. أعد التباعد إلى <span dir="ltr" className="font-mono">0</span> واستخدم الكشيدة عند الحاجة لإطالة الكلمة.
                </p>
              </div>
            </div>
          )}

          {/* Dedicated Arabic Tracking vs Kashida visual demonstration */}
          <div className="rounded-2xl border border-border bg-card p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-black text-foreground">مقارنة عملية: لماذا لا نستخدم تباعد الحروف في العربية؟</div>
              <LabChoice
                label="عرض الكشيدة"
                value={settings.useKashida ? 'kashida' : 'normal'}
                onChange={(v) => onChange({ useKashida: v === 'kashida' })}
                options={[
                  { id: 'normal', label: 'كلمة عادية' },
                  { id: 'kashida', label: 'مع الكشيدة' },
                ]}
              />
            </div>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-destructive/40 bg-destructive/5 p-3">
                <div className="flex items-center gap-1.5 text-[11px] font-black text-destructive">
                  <XCircle className="h-3.5 w-3.5" aria-hidden />
                  خطأ: تباعد حروف (Letter-spacing)
                </div>
                <div className="mt-2 text-center text-2xl font-bold text-foreground" style={{ letterSpacing: '6px' }}>
                  تصميم جميل
                </div>
                <p className="mt-1.5 text-[11px] text-muted-foreground">تنقطع الوصلات بين الحروف وتظهر فراغات تفكك الكلمة.</p>
              </div>
              <div className="rounded-xl border border-success/40 bg-success/5 p-3">
                <div className="flex items-center gap-1.5 text-[11px] font-black text-success">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />
                  صحيح: الكشيدة (التطويل المتصل)
                </div>
                <div className="mt-2 text-center text-2xl font-bold text-foreground">
                  {settings.useKashida ? 'تصمـــيم جمـــيل' : 'تصميم جميل'}
                </div>
                <p className="mt-1.5 text-[11px] text-muted-foreground">تطول الكلمة مع بقاء الحروف متصلة على خط السطر.</p>
              </div>
            </div>
          </div>
        </div>
      }
      footer={
        <div className="space-y-3">
          <LabReadouts
            items={[
              { label: 'نتيجة سهولة القراءة', value: `${report.score}/100`, tone: report.score >= 80 ? 'success' : report.score >= 60 ? 'warning' : 'destructive' },
              { label: 'التباين اللوني', value: `${ratio}:1`, tone: ratio >= 4.5 ? 'success' : 'destructive' },
              { label: 'طول السطر', value: String(settings.measure), unit: 'حرف', tone: settings.measure >= 45 && settings.measure <= 75 ? 'primary' : 'warning' },
              { label: 'تباعد الأسطر', value: settings.lineHeight.toFixed(2), tone: 'gold' },
            ]}
          />

          <LabPanel title={`تقييم القراءة الفوري — ${report.verdict}`}>
            <ul className="space-y-2" aria-live="polite">
              {report.notes.map((n, idx) => (
                <li key={idx} className="flex items-start gap-2 text-xs leading-relaxed text-foreground">
                  {n.level === 'good' && <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden />}
                  {n.level === 'warn' && <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden />}
                  {n.level === 'bad' && <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" aria-hidden />}
                  <span>{n.text}</span>
                </li>
              ))}
            </ul>
          </LabPanel>
        </div>
      }
    />
  );
};
