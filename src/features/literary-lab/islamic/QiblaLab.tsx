import React, { useId, useMemo, useState } from 'react';
import { Compass, LocateFixed, MapPin, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabChoice, LabLaw, LabLayout, LabPanel, LabReadouts, fmt } from '@/features/science-lab/LabKit';
import { GOVERNORATES } from './prayer';
import { KAABA_LAT, KAABA_LNG, describeBearingArabic, distanceToKaaba, qiblaBearing } from './qibla';

type LocationSource = 'gov' | 'geo' | 'custom';

const SIZE = 380;
const CX = SIZE / 2;
const CY = SIZE / 2;
const R_OUTER = 152;
const R_INNER = 124;

function polarToCartesian(cx: number, cy: number, radius: number, angleDegFromNorth: number) {
  const rad = ((angleDegFromNorth - 90) * Math.PI) / 180;
  return {
    x: cx + radius * Math.cos(rad),
    y: cy + radius * Math.sin(rad),
  };
}

function describeClockwiseArc(cx: number, cy: number, radius: number, endDeg: number): string {
  const clamped = Math.max(0, Math.min(359.9, endDeg));
  const start = polarToCartesian(cx, cy, radius, 0);
  const end = polarToCartesian(cx, cy, radius, clamped);
  const largeArc = clamped > 180 ? 1 : 0;
  return `M ${start.x.toFixed(1)} ${start.y.toFixed(1)} A ${radius} ${radius} 0 ${largeArc} 1 ${end.x.toFixed(1)} ${end.y.toFixed(1)}`;
}

const QiblaLab: React.FC = () => {
  const latId = useId();
  const lngId = useId();

  const [govId, setGovId] = useState<string>('amman');
  const [source, setSource] = useState<LocationSource>('gov');
  const [coords, setCoords] = useState<{ lat: number; lng: number }>(() => ({
    lat: GOVERNORATES[0].lat,
    lng: GOVERNORATES[0].lng,
  }));
  const [geoStatus, setGeoStatus] = useState<string>('');
  const [geoLoading, setGeoLoading] = useState<boolean>(false);

  const selectedGov = useMemo(
    () => GOVERNORATES.find((g) => g.id === govId) ?? GOVERNORATES[0],
    [govId],
  );

  const activeLat = source === 'gov' ? selectedGov.lat : coords.lat;
  const activeLng = source === 'gov' ? selectedGov.lng : coords.lng;

  const bearing = useMemo(() => qiblaBearing(activeLat, activeLng), [activeLat, activeLng]);
  const distanceKm = useMemo(() => distanceToKaaba(activeLat, activeLng), [activeLat, activeLng]);
  const arabicDir = useMemo(() => describeBearingArabic(bearing), [bearing]);

  const locationLabel =
    source === 'gov'
      ? `محافظة ${selectedGov.name}`
      : source === 'geo'
        ? 'موقعي الحالي'
        : 'إحداثيات مخصّصة';

  const handleSelectGovernorate = (id: string) => {
    setGovId(id);
    setSource('gov');
    setGeoStatus('');
    const found = GOVERNORATES.find((g) => g.id === id);
    if (found) setCoords({ lat: found.lat, lng: found.lng });
  };

  const handleUseMyLocation = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGeoStatus('تحديد الموقع الجغرافي غير مدعوم في هذا المتصفح.');
      return;
    }
    setGeoLoading(true);
    setGeoStatus('جارٍ طلب الإذن لتحديد موقعك على جهازك فقط...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setSource('geo');
        setGeoLoading(false);
        setGeoStatus('تم تحديد موقعك محلياً في المتصفح فقط دون إرساله أو حفظه.');
      },
      (err) => {
        setGeoLoading(false);
        if (err.code === err.PERMISSION_DENIED) {
          setGeoStatus('تم رفض إذن الموقع؛ يمكنك اختيار محافظتك من القائمة أعلاه.');
        } else {
          setGeoStatus('تعذّر الحصول على الموقع حالياً؛ يمكنك اختيار محافظتك يدوياً.');
        }
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 },
    );
  };

  const kaabaTip = polarToCartesian(CX, CY, R_INNER - 18, bearing);
  const ticks = useMemo(() => Array.from({ length: 36 }, (_, i) => i * 10), []);

  return (
    <LabLayout
      controls={
        <>
          <LabPanel title="اختر المحافظة">
            <LabChoice
              label="محافظات الأردن الاثنتا عشرة"
              value={source === 'gov' ? govId : ''}
              onChange={handleSelectGovernorate}
              options={GOVERNORATES.map((g) => ({ id: g.id, label: g.name }))}
            />
          </LabPanel>

          <LabPanel title="تحديد الموقع الحالي (اختياري)">
            <div className="space-y-3">
              <Button
                type="button"
                variant="outline"
                onClick={handleUseMyLocation}
                disabled={geoLoading}
                className="w-full gap-2"
              >
                <LocateFixed className="h-4 w-4" aria-hidden />
                {geoLoading ? 'جارٍ تحديد الموقع...' : 'استخدم موقعي الحالي'}
              </Button>
              <p className="flex items-start gap-1.5 text-xs leading-relaxed text-muted-foreground">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden />
                لا يُطلب الموقع إلا عند ضغط الزر، ولا يُرسَل إلى أي خادم ولا يُحفظ في جهازك.
              </p>
              {geoStatus && (
                <p
                  role="status"
                  aria-live="polite"
                  className="rounded-xl border border-border bg-muted/60 px-3 py-2 text-xs font-bold text-foreground"
                >
                  {geoStatus}
                </p>
              )}
            </div>
          </LabPanel>

          <LabPanel title="استكشف أي إحداثيات على الأرض">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label htmlFor={latId} className="text-xs font-bold text-foreground">
                  خط العرض (°)
                </label>
                <input
                  id={latId}
                  type="number"
                  inputMode="decimal"
                  min={-90}
                  max={90}
                  step={0.01}
                  value={Number(activeLat.toFixed(4))}
                  onChange={(e) => {
                    const v = parseFloat(e.target.value);
                    if (Number.isFinite(v)) {
                      setCoords({ lat: Math.max(-90, Math.min(90, v)), lng: activeLng });
                      setSource('custom');
                    }
                  }}
                  className="w-full rounded-xl border border-border bg-background px-2.5 py-1.5 font-mono text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                  dir="ltr"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor={lngId} className="text-xs font-bold text-foreground">
                  خط الطول (°)
                </label>
                <input
                  id={lngId}
                  type="number"
                  inputMode="decimal"
                  min={-180}
                  max={180}
                  step={0.01}
                  value={Number(activeLng.toFixed(4))}
                  onChange={(e) => {
                    const v = parseFloat(e.target.value);
                    if (Number.isFinite(v)) {
                      setCoords({ lat: activeLat, lng: Math.max(-180, Math.min(180, v)) });
                      setSource('custom');
                    }
                  }}
                  className="w-full rounded-xl border border-border bg-background px-2.5 py-1.5 font-mono text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                  dir="ltr"
                />
              </div>
            </div>
            <div className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-gold" aria-hidden />
              <span>
                الكعبة المشرفة:{' '}
                <span className="font-mono" dir="ltr">
                  {KAABA_LAT}°N, {KAABA_LNG}°E
                </span>
              </span>
            </div>
          </LabPanel>
        </>
      }
      stage={
        <div className="flex flex-col items-center gap-4 p-4 sm:p-6">
          <div className="flex w-full flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-black text-foreground">
              <Compass className="h-4 w-4 text-primary" aria-hidden />
              <span>اتجاه القبلة من {locationLabel}</span>
            </div>
            <span className="rounded-full border border-border bg-card px-3 py-1 text-xs font-bold text-muted-foreground">
              نحو {arabicDir} ({fmt(bearing, 1)}°)
            </span>
          </div>

          <div className="w-full max-w-[380px]">
            <svg
              viewBox={`0 0 ${SIZE} ${SIZE}`}
              className="block h-auto w-full"
              role="img"
              aria-label={`بوصلة اتجاه القبلة من ${locationLabel}: الزاوية ${fmt(bearing, 1)} درجة مع عقارب الساعة من الشمال الحقيقي (${arabicDir})، والمسافة إلى الكعبة المشرفة ${fmt(distanceKm, 0)} كيلومتراً`}
            >
              {/* الحلقة الخارجية */}
              <circle cx={CX} cy={CY} r={R_OUTER + 10} className="fill-card stroke-border" strokeWidth={2} />
              <circle cx={CX} cy={CY} r={R_INNER} className="fill-background stroke-border" strokeWidth={1.5} />

              {/* محاور الشمال-الجنوب والشرق-الغرب */}
              <line x1={CX} y1={CY - R_INNER} x2={CX} y2={CY + R_INNER} className="stroke-border" strokeDasharray="4 4" />
              <line x1={CX - R_INNER} y1={CY} x2={CX + R_INNER} y2={CY} className="stroke-border" strokeDasharray="4 4" />

              {/* تدريجات الدرجات */}
              {ticks.map((deg) => {
                const isMajor = deg % 90 === 0;
                const isMedium = deg % 30 === 0;
                const p1 = polarToCartesian(CX, CY, R_OUTER, deg);
                const p2 = polarToCartesian(CX, CY, R_OUTER - (isMajor ? 14 : isMedium ? 10 : 6), deg);
                return (
                  <line
                    key={deg}
                    x1={p1.x}
                    y1={p1.y}
                    x2={p2.x}
                    y2={p2.y}
                    className={isMajor ? 'stroke-foreground' : 'stroke-muted-foreground/60'}
                    strokeWidth={isMajor ? 2.5 : isMedium ? 1.5 : 1}
                  />
                );
              })}

              {/* الجهات الأصلية */}
              <text x={CX} y={CY - R_OUTER - 16} textAnchor="middle" className="fill-destructive text-[13px] font-black">
                ش (0°)
              </text>
              <text x={CX + R_OUTER + 20} y={CY + 4} textAnchor="middle" className="fill-foreground text-[12px] font-bold">
                ق
              </text>
              <text x={CX} y={CY + R_OUTER + 24} textAnchor="middle" className="fill-foreground text-[12px] font-bold">
                ج (180°)
              </text>
              <text x={CX - R_OUTER - 20} y={CY + 4} textAnchor="middle" className="fill-foreground text-[12px] font-bold">
                غ
              </text>

              {/* قوس الزاوية مع عقارب الساعة من الشمال الحقيقي */}
              <path
                d={describeClockwiseArc(CX, CY, 58, bearing)}
                fill="none"
                style={{ stroke: 'hsl(var(--gold))' }}
                strokeWidth={4}
                strokeLinecap="round"
                opacity={0.85}
              />

              {/* إبرة القبلة */}
              <g
                transform={`rotate(${bearing.toFixed(2)} ${CX} ${CY})`}
                className="motion-safe:transition-transform motion-safe:duration-500"
              >
                {/* ذيل الإبرة */}
                <line
                  x1={CX}
                  y1={CY}
                  x2={CX}
                  y2={CY + 52}
                  className="stroke-muted-foreground/60"
                  strokeWidth={3}
                  strokeLinecap="round"
                />
                {/* رأس السهم نحو القبلة */}
                <line
                  x1={CX}
                  y1={CY}
                  x2={CX}
                  y2={CY - R_INNER + 24}
                  className="stroke-primary"
                  strokeWidth={4.5}
                  strokeLinecap="round"
                />
                <polygon
                  points={`${CX},${CY - R_INNER + 8} ${CX - 9},${CY - R_INNER + 28} ${CX + 9},${CY - R_INNER + 28}`}
                  className="fill-primary"
                />
              </g>

              {/* رمز الكعبة المشرفة عند طرف الاتجاه */}
              <g transform={`translate(${kaabaTip.x.toFixed(1)}, ${kaabaTip.y.toFixed(1)})`}>
                <rect
                  x={-9}
                  y={-9}
                  width={18}
                  height={18}
                  rx={3}
                  className="fill-foreground stroke-gold"
                  strokeWidth={2}
                />
                <line x1={-7} y1={-3} x2={7} y2={-3} className="stroke-gold" strokeWidth={2} />
              </g>

              {/* المركز */}
              <circle cx={CX} cy={CY} r={10} className="fill-card stroke-primary" strokeWidth={3} />
              <circle cx={CX} cy={CY} r={3.5} style={{ fill: 'hsl(var(--gold))' }} />
            </svg>
          </div>

          <p className="max-w-md text-center text-xs leading-relaxed text-muted-foreground">
            للاستفادة من البوصلة عملياً: وجّه علامة <strong className="text-foreground">الشمال الحقيقي (ش / 0°)</strong> نحو الشمال الجغرافي، فيشير السهم إلى اتجاه القبلة بزاوية{' '}
            <span className="font-mono font-bold text-primary" dir="ltr">
              {fmt(bearing, 1)}°
            </span>{' '}
            مع عقارب الساعة.
          </p>
        </div>
      }
      footer={
        <>
          <LabReadouts
            items={[
              { label: 'زاوية القبلة', value: fmt(bearing, 1), unit: '°' },
              { label: 'المسافة إلى الكعبة', value: fmt(distanceKm, 0), unit: 'كم', tone: 'gold' },
              { label: 'الاتجاه التقريبي', value: arabicDir, tone: 'success' },
              {
                label: 'الإحداثيات',
                value: `${fmt(activeLat, 2)}, ${fmt(activeLng, 2)}`,
                tone: 'warning',
              },
            ]}
          />
          <LabLaw
            title="حساب القبلة على سطح الكرة الأرضية (الدائرة العظمى)"
            formulas={[
              'θ = atan2(sin Δλ·cos φ₂, cos φ₁·sin φ₂ − sin φ₁·cos φ₂·cos Δλ)',
              'd = 2R · asin(√(sin²(Δφ/2) + cos φ₁·cos φ₂·sin²(Δλ/2)))',
            ]}
            note="تُحسب القبلة وفق أقصر قوس على سطح الأرض الكروي (الدائرة العظمى) نحو الكعبة المشرفة (21.4225° شمالاً، 39.8262° شرقاً)، وهو ما يفسّر اختلاف الاتجاه عن الخط المستقيم في الخرائط المسطّحة."
          />
        </>
      }
    />
  );
};

export default QiblaLab;
