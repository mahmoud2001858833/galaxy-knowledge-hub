import React, { useId, useMemo, useState } from 'react';
import { CalendarDays, Moon, Sparkles, Star } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabChoice, LabLaw, LabLayout, LabPanel, LabReadouts } from '@/features/science-lab/LabKit';
import {
  HIJRI_MONTHS,
  WEEKDAYS_AR,
  formatGregorianArabicUTC,
  formatHijriArabic,
  fromHijri,
  getYearOccasions,
  hijriMonthLength,
  toHijri,
  type HijriDate,
} from './hijri';

type ConvertMode = 'g2h' | 'h2g';

function todayUtcIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function parseIsoUtc(iso: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return null;
  const y = Number(match[1]);
  const m = Number(match[2]);
  const d = Number(match[3]);
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (
    Number.isNaN(dt.getTime()) ||
    dt.getUTCFullYear() !== y ||
    dt.getUTCMonth() !== m - 1 ||
    dt.getUTCDate() !== d
  ) {
    return null;
  }
  return dt;
}

function dateToUtcIso(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

const HijriConverterLab: React.FC = () => {
  const gregId = useId();
  const hYearId = useId();
  const hMonthId = useId();
  const hDayId = useId();

  const initialIso = useMemo(() => todayUtcIso(), []);
  const initialHijri = useMemo(() => {
    const dt = parseIsoUtc(initialIso) ?? new Date();
    return toHijri(dt);
  }, [initialIso]);

  const [mode, setMode] = useState<ConvertMode>('g2h');
  const [gregIso, setGregIso] = useState<string>(initialIso);
  const [hYear, setHYear] = useState<number>(initialHijri.y);
  const [hMonth, setHMonth] = useState<number>(initialHijri.m);
  const [hDay, setHDay] = useState<number>(initialHijri.d);

  const resolved = useMemo<{
    gregorian: Date | null;
    hijri: HijriDate;
    invalidMessage: string | null;
  }>(() => {
    if (mode === 'g2h') {
      const g = parseIsoUtc(gregIso);
      if (!g) {
        return {
          gregorian: null,
          hijri: { y: hYear, m: hMonth, d: hDay },
          invalidMessage: 'يرجى إدخال تاريخ ميلادي صحيح.',
        };
      }
      return { gregorian: g, hijri: toHijri(g), invalidMessage: null };
    }

    const g = fromHijri(hYear, hMonth, hDay);
    if (!g) {
      const len = hYear >= 1 && hYear <= 2500 && hMonth >= 1 && hMonth <= 12 ? hijriMonthLength(hYear, hMonth) : 30;
      const monthName = HIJRI_MONTHS[hMonth - 1]?.name ?? String(hMonth);
      return {
        gregorian: null,
        hijri: { y: hYear, m: hMonth, d: hDay },
        invalidMessage:
          hDay === 30 && len === 29
            ? `شهر ${monthName} لعام ${hYear} هـ يتكون من 29 يوماً فقط وفق تقويم أم القرى.`
            : 'التاريخ الهجري خارج النطاق المدعوم في تقويم أم القرى؛ جرّب سنة بين 1356 و1500 هـ.',
      };
    }
    return { gregorian: g, hijri: { y: hYear, m: hMonth, d: hDay }, invalidMessage: null };
  }, [mode, gregIso, hYear, hMonth, hDay]);

  const activeMonthInfo = HIJRI_MONTHS[resolved.hijri.m - 1] ?? HIJRI_MONTHS[0];
  const monthDays = useMemo(() => hijriMonthLength(resolved.hijri.y, resolved.hijri.m), [resolved.hijri.y, resolved.hijri.m]);
  const occasions = useMemo(() => getYearOccasions(resolved.hijri.y), [resolved.hijri.y]);

  const handleResetToday = () => {
    const iso = todayUtcIso();
    const dt = parseIsoUtc(iso) ?? new Date();
    const h = toHijri(dt);
    setGregIso(iso);
    setHYear(h.y);
    setHMonth(h.m);
    setHDay(h.d);
  };

  const handleSwitchMode = (nextMode: ConvertMode) => {
    if (nextMode === 'h2g' && resolved.gregorian) {
      setHYear(resolved.hijri.y);
      setHMonth(resolved.hijri.m);
      setHDay(resolved.hijri.d);
    } else if (nextMode === 'g2h' && resolved.gregorian) {
      setGregIso(dateToUtcIso(resolved.gregorian));
    }
    setMode(nextMode);
  };

  const handleJumpToMonth = (monthNum: number) => {
    const targetYear = resolved.hijri.y;
    const targetDay = Math.min(resolved.hijri.d, hijriMonthLength(targetYear, monthNum));
    setHYear(targetYear);
    setHMonth(monthNum);
    setHDay(targetDay);
    setMode('h2g');
  };

  return (
    <LabLayout
      controls={
        <>
          <LabPanel title="اتجاه التحويل">
            <div className="space-y-3">
              <LabChoice
                label="اختر اتجاه التحويل بين التقويمين"
                value={mode}
                onChange={handleSwitchMode}
                options={[
                  { id: 'g2h', label: 'ميلادي ← هجري' },
                  { id: 'h2g', label: 'هجري ← ميلادي' },
                ]}
              />
              <Button type="button" variant="outline" size="sm" onClick={handleResetToday} className="w-full gap-2">
                <CalendarDays className="h-4 w-4" aria-hidden />
                العودة إلى تاريخ اليوم
              </Button>
            </div>
          </LabPanel>

          <LabPanel title={mode === 'g2h' ? 'أدخل التاريخ الميلادي' : 'أدخل التاريخ الهجري'}>
            {mode === 'g2h' ? (
              <div className="space-y-2">
                <label htmlFor={gregId} className="block text-sm font-bold text-foreground">
                  التاريخ الميلادي
                </label>
                <input
                  id={gregId}
                  type="date"
                  value={gregIso}
                  onChange={(e) => {
                    if (e.target.value) setGregIso(e.target.value);
                  }}
                  className="w-full rounded-xl border border-border bg-background px-3 py-2 font-mono text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                  dir="ltr"
                />
                <p className="text-xs text-muted-foreground">
                  يُحسب المقابل الهجري فوراً وفق تقويم أم القرى القياسي.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="space-y-1">
                  <label htmlFor={hYearId} className="block text-xs font-bold text-foreground">
                    السنة الهجرية
                  </label>
                  <input
                    id={hYearId}
                    type="number"
                    inputMode="numeric"
                    min={1356}
                    max={1500}
                    value={hYear}
                    onChange={(e) => {
                      const v = parseInt(e.target.value, 10);
                      if (Number.isFinite(v)) setHYear(v);
                    }}
                    className="w-full rounded-xl border border-border bg-background px-3 py-2 font-mono text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                    dir="ltr"
                  />
                </div>

                <div className="space-y-1">
                  <label htmlFor={hMonthId} className="block text-xs font-bold text-foreground">
                    الشهر الهجري
                  </label>
                  <select
                    id={hMonthId}
                    value={hMonth}
                    onChange={(e) => setHMonth(Number(e.target.value))}
                    className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm font-bold text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                  >
                    {HIJRI_MONTHS.map((m) => (
                      <option key={m.number} value={m.number}>
                        {m.number} — {m.name}
                        {m.sacred ? ' (شهر حرام)' : ''}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label htmlFor={hDayId} className="block text-xs font-bold text-foreground">
                    اليوم (1 – 30)
                  </label>
                  <select
                    id={hDayId}
                    value={hDay}
                    onChange={(e) => setHDay(Number(e.target.value))}
                    className="w-full rounded-xl border border-border bg-background px-3 py-2 font-mono text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                    dir="ltr"
                  >
                    {Array.from({ length: 30 }, (_, i) => i + 1).map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}
          </LabPanel>

          <div
            role="note"
            className="rounded-2xl border border-gold/40 bg-accent/50 p-3.5 text-xs font-bold leading-relaxed text-accent-foreground"
          >
            تنبيه: يعتمد التحويل على تقويم أم القرى الفلكي، أما دخول الأشهر الهجرية شرعاً فيعتمد على رؤية الهلال والإعلان الرسمي من الجهات المختصة.
          </div>
        </>
      }
      stage={
        <div className="space-y-5 p-4 sm:p-6">
          {/* نتيجة التحويل */}
          <div aria-live="polite">
            {resolved.invalidMessage ? (
              <div className="rounded-2xl border border-destructive/40 bg-destructive/10 p-4 text-sm font-bold text-destructive">
                {resolved.invalidMessage}
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-2xl border-2 border-primary/40 bg-primary/5 p-4">
                  <div className="flex items-center justify-between gap-2 text-xs font-bold text-muted-foreground">
                    <span className="flex items-center gap-1.5">
                      <Moon className="h-4 w-4 text-primary" aria-hidden />
                      التاريخ الهجري (أم القرى)
                    </span>
                    {activeMonthInfo.sacred && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-accent px-2 py-0.5 text-[11px] font-black text-accent-foreground">
                        <Star className="h-3 w-3" aria-hidden />
                        من الأشهر الحرم
                      </span>
                    )}
                  </div>
                  <div className="mt-2 text-xl font-black text-primary sm:text-2xl">
                    {formatHijriArabic(resolved.hijri)}
                  </div>
                  <p className="mt-1.5 text-xs text-muted-foreground">{activeMonthInfo.summary}</p>
                </div>

                <div className="rounded-2xl border border-border bg-card p-4">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-muted-foreground">
                    <CalendarDays className="h-4 w-4 text-gold" aria-hidden />
                    التاريخ الميلادي المقابل
                  </div>
                  <div className="mt-2 text-xl font-black text-foreground sm:text-2xl">
                    {resolved.gregorian ? formatGregorianArabicUTC(resolved.gregorian) : '—'}
                  </div>
                  {resolved.gregorian && (
                    <div className="mt-1.5 font-mono text-xs text-muted-foreground" dir="ltr">
                      {dateToUtcIso(resolved.gregorian)}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* الأشهر الهجرية الاثنا عشر وتمييز الأشهر الحرم */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-black text-foreground">
                الأشهر الهجرية الاثنا عشر لعام {resolved.hijri.y} هـ
              </h3>
              <span className="inline-flex items-center gap-1 text-xs font-bold text-muted-foreground">
                <span className="inline-block h-2.5 w-2.5 rounded-full bg-gold" aria-hidden />
                الأشهر الحرم الأربعة: ذو القعدة، ذو الحجة، محرّم، رجب
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
              {HIJRI_MONTHS.map((m) => {
                const isSelected = resolved.hijri.m === m.number;
                return (
                  <button
                    key={m.number}
                    type="button"
                    onClick={() => handleJumpToMonth(m.number)}
                    className={
                      isSelected
                        ? 'rounded-2xl border-2 border-primary bg-primary/10 px-3 py-2.5 text-right transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
                        : m.sacred
                          ? 'rounded-2xl border border-gold/50 bg-accent/40 px-3 py-2.5 text-right transition hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
                          : 'rounded-2xl border border-border bg-card px-3 py-2.5 text-right transition hover:border-primary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
                    }
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-mono text-[11px] font-bold text-muted-foreground">
                        {m.number}
                      </span>
                      {m.sacred && (
                        <span className="rounded-full bg-gold/25 px-1.5 py-0.5 text-[10px] font-black text-accent-foreground">
                          حرام
                        </span>
                      )}
                    </div>
                    <div className="mt-1 text-sm font-black text-foreground">{m.name}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* أبرز المناسبات الإسلامية في السنة الهجرية المختارة */}
          <div className="space-y-2.5">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-gold" aria-hidden />
              <h3 className="text-sm font-black text-foreground">
                أبرز المناسبات في عام {resolved.hijri.y} هـ
              </h3>
            </div>
            <div className="overflow-x-auto rounded-2xl border border-border bg-card">
              <table className="w-full min-w-[320px] border-collapse text-right text-xs">
                <thead>
                  <tr className="border-b border-border bg-muted/50 text-muted-foreground">
                    <th className="px-3 py-2.5 font-black">المناسبة</th>
                    <th className="px-3 py-2.5 font-black">التاريخ الهجري</th>
                    <th className="px-3 py-2.5 font-black">المقابل الميلادي (تقريبي)</th>
                  </tr>
                </thead>
                <tbody>
                  {occasions.map((occ) => (
                    <tr key={occ.id} className="border-b border-border/60 last:border-b-0">
                      <td className="px-3 py-2.5">
                        <div className="font-bold text-foreground">{occ.name}</div>
                        <div className="text-[11px] text-muted-foreground">{occ.note}</div>
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 font-bold text-primary">
                        {occ.hijriDay} {HIJRI_MONTHS[occ.hijriMonth - 1]?.name}
                      </td>
                      <td className="px-3 py-2.5 text-muted-foreground">
                        {occ.gregorian ? formatGregorianArabicUTC(occ.gregorian) : 'خارج نطاق أم القرى'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      }
      footer={
        <>
          <LabReadouts
            items={[
              { label: 'السنة الهجرية', value: String(resolved.hijri.y), unit: 'هـ' },
              { label: 'طول الشهر المختار', value: String(monthDays), unit: 'يوماً', tone: 'gold' },
              {
                label: 'يوم الأسبوع',
                value: resolved.gregorian ? WEEKDAYS_AR[resolved.gregorian.getUTCDay()] : '—',
                tone: 'success',
              },
              {
                label: 'نوع الشهر',
                value: activeMonthInfo.sacred ? 'شهر حرام' : 'شهر عادي',
                tone: 'warning',
              },
            ]}
          />
          <LabLaw
            title="العلاقة بين التقويم الهجري القمري والتقويم الميلادي الشمسي"
            formulas={[
              'السنة القمرية ≈ 354.37 يوماً (12 دورة قمرية)',
              'السنة الشمسية ≈ 365.24 يوماً',
              'الفارق السنوي ≈ 11 يوماً تقريباً',
            ]}
            note="بسبب فارق الأحد عشر يوماً تقريباً، تتقدّم الأشهر والمناسبات الهجرية عبر فصول السنة الشمسية وتكمل دورة كاملة كل نحو 33 سنة."
          />
        </>
      }
    />
  );
};

export default HijriConverterLab;
