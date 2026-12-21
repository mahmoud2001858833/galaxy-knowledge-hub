import React, { useEffect, useId, useMemo, useState } from 'react';
import { Calendar, Clock, MapPin, Moon, Sun, Sunrise, Sunset } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabChoice, LabLaw, LabLayout, LabPanel, LabReadouts, fmt } from '@/features/science-lab/LabKit';
import {
  GOVERNORATES,
  JORDAN_TZ_HOURS,
  PRAYER_LABELS,
  PRAYER_ORDER,
  currentJordanDecimalHours,
  currentJordanIsoDate,
  formatCountdown,
  formatHours12,
  formatHours24,
  nextPrayerCountdown,
  prayerTimes,
  type PrayerKey,
} from './prayer';

type TimeFormat = '12h' | '24h';

function parseIsoToDate(iso: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return new Date();
  const y = Number(match[1]);
  const m = Number(match[2]);
  const d = Number(match[3]);
  return new Date(y, m - 1, d);
}

function addDaysIso(iso: string, delta: number): string {
  const dt = parseIsoToDate(iso);
  dt.setDate(dt.getDate() + delta);
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

const W = 760;
const H = 320;
const PAD_X = 48;
const HORIZON_Y = 220;
const PEAK_Y = 58;
const NIGHT_Y = 276;

/** يحول الساعة العشرية إلى موقع (x, y) على قوس النهار والليل. */
function arcPoint(
  hour: number,
  sunrise: number,
  dhuhr: number,
  maghrib: number,
  fajr: number,
  isha: number,
): { x: number; y: number } {
  const spanStart = Math.max(0, fajr - 1.2);
  const spanEnd = Math.min(24, isha + 1.2);
  const clamped = Math.max(spanStart, Math.min(spanEnd, hour));
  const x = PAD_X + ((clamped - spanStart) / Math.max(1, spanEnd - spanStart)) * (W - PAD_X * 2);

  if (hour >= sunrise && hour <= maghrib) {
    // قوس الشمس فوق الأفق بين الشروق والغروب
    const t = (hour - sunrise) / Math.max(0.1, maghrib - sunrise);
    const y = HORIZON_Y - Math.sin(t * Math.PI) * (HORIZON_Y - PEAK_Y);
    return { x, y };
  }

  // تحت الأفق قبل الشروق أو بعد الغروب
  if (hour < sunrise) {
    const t = Math.min(1, (sunrise - hour) / Math.max(0.5, sunrise - spanStart));
    return { x, y: HORIZON_Y + Math.sin(t * (Math.PI / 2)) * (NIGHT_Y - HORIZON_Y) };
  }
  const t = Math.min(1, (hour - maghrib) / Math.max(0.5, spanEnd - maghrib));
  return { x, y: HORIZON_Y + Math.sin(t * (Math.PI / 2)) * (NIGHT_Y - HORIZON_Y) };
}

const PRAYER_ICONS: Record<PrayerKey, React.FC<{ className?: string }>> = {
  fajr: Moon,
  sunrise: Sunrise,
  dhuhr: Sun,
  asr: Sun,
  maghrib: Sunset,
  isha: Moon,
};

const PrayerTimesLab: React.FC = () => {
  const dateInputId = useId();
  const [govId, setGovId] = useState<string>('amman');
  const [selectedIso, setSelectedIso] = useState<string>(() => currentJordanIsoDate(new Date()));
  const [timeFmt, setTimeFmt] = useState<TimeFormat>('12h');
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const gov = useMemo(
    () => GOVERNORATES.find((g) => g.id === govId) ?? GOVERNORATES[0],
    [govId],
  );

  const todayIso = useMemo(() => currentJordanIsoDate(now), [now]);
  const isToday = selectedIso === todayIso;
  const nowHours = useMemo(() => currentJordanDecimalHours(now), [now]);

  const times = useMemo(() => {
    const dt = parseIsoToDate(selectedIso);
    return prayerTimes(dt, gov.lat, gov.lng, JORDAN_TZ_HOURS);
  }, [selectedIso, gov.lat, gov.lng]);

  const todayTimes = useMemo(() => {
    const dt = parseIsoToDate(todayIso);
    return prayerTimes(dt, gov.lat, gov.lng, JORDAN_TZ_HOURS);
  }, [todayIso, gov.lat, gov.lng]);

  const tomorrowTimes = useMemo(() => {
    const dt = parseIsoToDate(addDaysIso(todayIso, 1));
    return prayerTimes(dt, gov.lat, gov.lng, JORDAN_TZ_HOURS);
  }, [todayIso, gov.lat, gov.lng]);

  const countdown = useMemo(
    () => nextPrayerCountdown(todayTimes, nowHours, tomorrowTimes.fajr),
    [todayTimes, nowHours, tomorrowTimes.fajr],
  );

  const fmtTime = (h: number) => (timeFmt === '12h' ? formatHours12(h) : formatHours24(h));

  const dayLengthHours = Math.max(0, times.maghrib - times.sunrise);
  const dayLenH = Math.floor(dayLengthHours);
  const dayLenM = Math.round((dayLengthHours - dayLenH) * 60);

  // بناء مسار قوس النهار والليل للرسم
  const svgCurve = useMemo(() => {
    const spanStart = Math.max(0, times.fajr - 1.2);
    const spanEnd = Math.min(24, times.isha + 1.2);
    const steps = 96;
    const pts: string[] = [];
    for (let i = 0; i <= steps; i++) {
      const h = spanStart + ((spanEnd - spanStart) * i) / steps;
      const p = arcPoint(h, times.sunrise, times.dhuhr, times.maghrib, times.fajr, times.isha);
      pts.push(`${p.x.toFixed(1)},${p.y.toFixed(1)}`);
    }

    const dayPts: string[] = [];
    const daySteps = 48;
    const sr = arcPoint(times.sunrise, times.sunrise, times.dhuhr, times.maghrib, times.fajr, times.isha);
    const mg = arcPoint(times.maghrib, times.sunrise, times.dhuhr, times.maghrib, times.fajr, times.isha);
    dayPts.push(`${sr.x.toFixed(1)},${HORIZON_Y}`);
    for (let i = 0; i <= daySteps; i++) {
      const h = times.sunrise + ((times.maghrib - times.sunrise) * i) / daySteps;
      const p = arcPoint(h, times.sunrise, times.dhuhr, times.maghrib, times.fajr, times.isha);
      dayPts.push(`${p.x.toFixed(1)},${p.y.toFixed(1)}`);
    }
    dayPts.push(`${mg.x.toFixed(1)},${HORIZON_Y}`);

    const markers = PRAYER_ORDER.map((key) => ({
      key,
      label: PRAYER_LABELS[key],
      hour: times[key],
      point: arcPoint(times[key], times.sunrise, times.dhuhr, times.maghrib, times.fajr, times.isha),
    }));

    const sunNow =
      isToday && nowHours >= spanStart && nowHours <= spanEnd
        ? arcPoint(nowHours, times.sunrise, times.dhuhr, times.maghrib, times.fajr, times.isha)
        : null;

    return { curve: pts.join(' '), dayFill: dayPts.join(' '), markers, sunNow };
  }, [times, isToday, nowHours]);

  return (
    <LabLayout
      controls={
        <>
          <LabPanel title="اختر المحافظة (الأردن)">
            <div className="space-y-3">
              <LabChoice
                label="محافظات الأردن الاثنتا عشرة"
                value={govId}
                onChange={setGovId}
                options={GOVERNORATES.map((g) => ({ id: g.id, label: g.name }))}
              />
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden />
                <span>
                  إحداثيات مركز {gov.name}:{' '}
                  <span className="font-mono" dir="ltr">
                    {fmt(gov.lat, 4)}°N, {fmt(gov.lng, 4)}°E
                  </span>
                </span>
              </div>
            </div>
          </LabPanel>

          <LabPanel title="التاريخ ونظام العرض">
            <div className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor={dateInputId} className="flex items-center gap-1.5 text-sm font-bold text-foreground">
                  <Calendar className="h-4 w-4 text-primary" aria-hidden />
                  التاريخ الميلادي
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    id={dateInputId}
                    type="date"
                    value={selectedIso}
                    onChange={(e) => {
                      if (e.target.value) setSelectedIso(e.target.value);
                    }}
                    className="min-w-0 flex-1 rounded-xl border border-border bg-background px-3 py-2 font-mono text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                    dir="ltr"
                  />
                  <Button
                    type="button"
                    variant={isToday ? 'secondary' : 'outline'}
                    size="sm"
                    onClick={() => setSelectedIso(todayIso)}
                    disabled={isToday}
                  >
                    اليوم
                  </Button>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="text-xs font-bold text-muted-foreground">صيغة الوقت</div>
                <LabChoice
                  label="صيغة عرض الوقت"
                  value={timeFmt}
                  onChange={setTimeFmt}
                  options={[
                    { id: '12h', label: '12 ساعة (ص/م)' },
                    { id: '24h', label: '24 ساعة' },
                  ]}
                />
              </div>
            </div>
          </LabPanel>

          <LabPanel title="العدّ التنازلي للصلاة القادمة">
            <div className="space-y-2 rounded-2xl border border-primary/25 bg-primary/5 p-3.5">
              <div className="flex items-center justify-between gap-2 text-xs font-bold text-muted-foreground">
                <span className="flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-primary" aria-hidden />
                  بتوقيت الأردن (UTC+3)
                </span>
                <span>{countdown.isTomorrow ? 'فجر الغد' : 'اليوم'}</span>
              </div>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="text-base font-black text-foreground">
                  {PRAYER_LABELS[countdown.key]}
                </span>
                <span className="font-mono text-2xl font-black text-primary" dir="ltr">
                  {formatCountdown(countdown.remainingSeconds)}
                </span>
              </div>
              <div className="text-xs text-muted-foreground">
                الوقت الآن في الأردن:{' '}
                <span className="font-mono font-bold text-foreground" dir="ltr">
                  {fmtTime(nowHours)}
                </span>
              </div>
            </div>
          </LabPanel>

          <div
            role="note"
            className="rounded-2xl border border-gold/40 bg-accent/50 p-3.5 text-xs font-bold leading-relaxed text-accent-foreground"
          >
            حساب فلكي تقريبي للتعلّم، والمرجع هو الأذان وإعلان وزارة الأوقاف.
          </div>
        </>
      }
      stage={
        <div className="space-y-5 p-4 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-black text-foreground">
                مواقيت الصلاة في محافظة {gov.name}
              </h2>
              <p className="text-xs text-muted-foreground">
                التاريخ المختار:{' '}
                <span className="font-mono font-bold text-foreground" dir="ltr">
                  {selectedIso}
                </span>{' '}
                {isToday ? '(اليوم)' : ''}
              </p>
            </div>
            <span className="rounded-full border border-border bg-card px-3 py-1 text-xs font-bold text-muted-foreground">
              التوقيت المحلي: UTC+3
            </span>
          </div>

          {/* قوس النهار والشمس */}
          <div className="overflow-hidden rounded-2xl border border-border bg-card/70 p-2 sm:p-3">
            <svg
              viewBox={`0 0 ${W} ${H}`}
              className="block h-auto w-full"
              role="img"
              aria-label={`قوس مسار الشمس ومواقيت الصلاة في ${gov.name}: الفجر ${fmtTime(times.fajr)}، الشروق ${fmtTime(times.sunrise)}، الظهر ${fmtTime(times.dhuhr)}، العصر ${fmtTime(times.asr)}، المغرب ${fmtTime(times.maghrib)}، العشاء ${fmtTime(times.isha)}`}
            >
              <defs>
                <linearGradient id="prayerDayDome" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="hsl(var(--gold))" stopOpacity="0.30" />
                  <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity="0.04" />
                </linearGradient>
              </defs>

              {/* منطقة تحت الأفق (الليل) */}
              <rect
                x={0}
                y={HORIZON_Y}
                width={W}
                height={H - HORIZON_Y}
                className="fill-muted/50"
              />

              {/* قبة النهار */}
              <polygon points={svgCurve.dayFill} fill="url(#prayerDayDome)" />

              {/* خط الأفق */}
              <line
                x1={PAD_X - 18}
                y1={HORIZON_Y}
                x2={W - PAD_X + 18}
                y2={HORIZON_Y}
                className="stroke-border"
                strokeWidth={2}
                strokeDasharray="6 4"
              />
              <text
                x={W - PAD_X + 14}
                y={HORIZON_Y - 8}
                textAnchor="end"
                className="fill-muted-foreground text-[11px] font-bold"
              >
                خط الأفق
              </text>

              {/* منحنى مسار الشمس */}
              <polyline
                points={svgCurve.curve}
                fill="none"
                strokeWidth={3}
                strokeLinecap="round"
                className="stroke-primary"
              />

              {/* علامات الصلوات الست */}
              {svgCurve.markers.map((m) => {
                const isNext = isToday && !countdown.isTomorrow && countdown.key === m.key;
                const isBelow = m.point.y > HORIZON_Y;
                const labelY = isBelow ? m.point.y + 22 : m.point.y - 22;
                const timeY = isBelow ? m.point.y + 36 : m.point.y - 9;
                // الأسماء على جانبي القوس تُزاح إلى الخارج كي لا يقطعها المنحنى
                const side = isBelow || m.key === 'dhuhr' ? 0 : m.key === 'sunrise' ? -1 : 1;
                const labelX = m.point.x + side * 10;
                const anchor = side === 0 ? 'middle' : side < 0 ? 'end' : 'start';

                return (
                  <g key={m.key}>
                    <line
                      x1={m.point.x}
                      y1={m.point.y}
                      x2={m.point.x}
                      y2={HORIZON_Y}
                      className="stroke-border"
                      strokeDasharray="3 4"
                      strokeWidth={1.2}
                    />
                    <circle
                      cx={m.point.x}
                      cy={m.point.y}
                      r={isNext ? 8 : 5.5}
                      style={{
                        fill: isNext
                          ? 'hsl(var(--gold))'
                          : isBelow
                            ? 'hsl(var(--chart-1))'
                            : 'hsl(var(--primary))',
                      }}
                      className="stroke-card"
                      strokeWidth={2.5}
                    />
                    <text
                      x={labelX}
                      y={labelY}
                      textAnchor={anchor}
                      direction="ltr"
                      className={
                        isNext
                          ? 'fill-foreground text-[12px] font-black'
                          : 'fill-foreground text-[11px] font-bold'
                      }
                    >
                      {m.label}
                    </text>
                    <text
                      x={labelX}
                      y={timeY}
                      textAnchor={anchor}
                      direction="ltr"
                      className="fill-muted-foreground font-mono text-[10px] font-bold"
                    >
                      {formatHours24(m.hour)}
                    </text>
                  </g>
                );
              })}

              {/* موقع الشمس/الوقت الحالي إن كان التاريخ المختار هو اليوم */}
              {svgCurve.sunNow && (
                <g>
                  <circle
                    cx={svgCurve.sunNow.x}
                    cy={svgCurve.sunNow.y}
                    r={12}
                    style={{ fill: 'hsl(var(--gold))' }}
                    opacity={0.25}
                  />
                  <circle
                    cx={svgCurve.sunNow.x}
                    cy={svgCurve.sunNow.y}
                    r={6.5}
                    style={{ fill: 'hsl(var(--gold))' }}
                    className="stroke-card"
                    strokeWidth={2}
                  />
                  <text
                    x={svgCurve.sunNow.x}
                    y={Math.max(24, svgCurve.sunNow.y - 16)}
                    textAnchor="middle"
                    className="text-[11px] font-black"
                    style={{ fill: 'hsl(var(--gold))' }}
                  >
                    الآن
                  </text>
                </g>
              )}
            </svg>
          </div>

          {/* بطاقات المواقيت الستة */}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {PRAYER_ORDER.map((key) => {
              const Icon = PRAYER_ICONS[key];
              const isNext = isToday && !countdown.isTomorrow && countdown.key === key;
              return (
                <div
                  key={key}
                  className={
                    isNext
                      ? 'rounded-2xl border-2 border-primary bg-primary/10 p-3.5 shadow-sm'
                      : 'rounded-2xl border border-border bg-card p-3.5 shadow-sm'
                  }
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-sm font-black text-foreground">
                      <Icon className="h-4 w-4 text-primary" aria-hidden />
                      {PRAYER_LABELS[key]}
                    </span>
                    {isNext && (
                      <span className="rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold text-primary-foreground">
                        القادمة
                      </span>
                    )}
                  </div>
                  <div className="mt-2 font-mono text-xl font-black text-primary" dir="ltr">
                    {fmtTime(times[key])}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      }
      footer={
        <>
          <LabReadouts
            items={[
              { label: 'الصلاة القادمة', value: PRAYER_LABELS[countdown.key] },
              { label: 'الوقت المتبقي', value: formatCountdown(countdown.remainingSeconds), tone: 'gold' },
              { label: 'طول النهار', value: `${dayLenH} س ${dayLenM} د`, tone: 'success' },
              { label: 'زوال الشمس (الظهر)', value: formatHours24(times.dhuhr), tone: 'warning' },
            ]}
          />
          <LabLaw
            title="أساس الحساب الفلكي لمواقيت الصلاة"
            formulas={[
              'Dhuhr = 12 + TZ − λ/15 − EqT',
              'cos(H) = (sin α − sin φ·sin δ) / (cos φ·cos δ)',
              'Fajr / Isha: α = −18°  |  Sunrise / Maghrib: α = −0.833°',
              'Asr (factor 1): α = acot(1 + tan|φ − δ|)',
            ]}
            note="يعتمد الحساب على خط العرض (φ) وخط الطول (λ) والميل الشمسي (δ) ومعادلة الزمن (EqT). قد يختلف الأذان الرسمي بدقائق يسيرة تبعاً للاحتياط والتقويم المعتمد لدى وزارة الأوقاف."
          />
        </>
      }
    />
  );
};

export default PrayerTimesLab;
