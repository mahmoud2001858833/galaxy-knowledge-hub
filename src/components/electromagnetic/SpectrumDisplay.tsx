import { motion } from 'framer-motion';
import { Card, CardContent } from '@/components/ui/card';
import { ArrowLeft, ArrowRight, Info } from 'lucide-react';

interface SpectrumDisplayProps {
  currentFrequency: number; // in THz
  onFrequencyChange: (freq: number) => void;
}

interface SpectrumRange {
  id: string;
  name: string;
  /** Inclusive range in THz (strictly > 0 for log scale) */
  startTHz: number;
  endTHz: number;
  sampleTHz: number;
  labelRange: string;
  color: string;
  applications: string[];
}

const LOG_MIN = Math.log10(0.01); // 0.01 THz (10 GHz — Radio / Microwave edge)
const LOG_MAX = Math.log10(200000); // 200,000 THz (Gamma range in sim)

const SPECTRUM_RANGES: SpectrumRange[] = [
  {
    id: 'radio',
    name: 'موجات الراديو',
    startTHz: 0.01,
    endTHz: 0.3,
    sampleTHz: 0.1,
    labelRange: 'أقل من 300 GHz (0.3 THz)',
    color: 'linear-gradient(90deg, #b91c1c, #dc2626)',
    applications: ['الراديو', 'التلفزيون', 'الاتصالات اللاسلكية'],
  },
  {
    id: 'microwave',
    name: 'الموجات الميكروية',
    startTHz: 0.3,
    endTHz: 3,
    sampleTHz: 2.4,
    labelRange: '0.3 – 3 THz (الميكروويف والرادار)',
    color: 'linear-gradient(90deg, #ea580c, #f97316)',
    applications: ['أفران الميكروويف', 'الرادار', 'الاتصالات الفضائية وWi-Fi'],
  },
  {
    id: 'infrared',
    name: 'الأشعة تحت الحمراء',
    startTHz: 3,
    endTHz: 400,
    sampleTHz: 100,
    labelRange: '3 – 400 THz',
    color: 'linear-gradient(90deg, #f59e0b, #eab308)',
    applications: ['التصوير الحراري', 'أجهزة التحكم عن بُعد', 'الألياف الضوئية'],
  },
  {
    id: 'visible',
    name: 'الضوء المرئي',
    startTHz: 400,
    endTHz: 790,
    sampleTHz: 550,
    labelRange: '400 – 790 THz (380 – 750 nm)',
    color: 'linear-gradient(90deg, #ef4444 0%, #f97316 18%, #eab308 35%, #22c55e 52%, #3b82f6 72%, #6366f1 86%, #9333ea 100%)',
    applications: ['الرؤية البشرية', 'الإضاءة والليزر', 'البناء الضوئي'],
  },
  {
    id: 'ultraviolet',
    name: 'الأشعة فوق البنفسجية',
    startTHz: 790,
    endTHz: 10000,
    sampleTHz: 1500,
    labelRange: '790 THz – 10 PHz',
    color: 'linear-gradient(90deg, #7c3aed, #6d28d9)',
    applications: ['التعقيم الطبي', 'الكشف عن التزييف', 'إنتاج فيتامين D'],
  },
  {
    id: 'xray',
    name: 'الأشعة السينية',
    startTHz: 10000,
    endTHz: 60000,
    sampleTHz: 30000,
    labelRange: '10 – 60 PHz',
    color: 'linear-gradient(90deg, #4338ca, #312e81)',
    applications: ['التصوير الطبي للعظام', 'فحص الحقائب والأمن', 'تحليل البلورات'],
  },
  {
    id: 'gamma',
    name: 'أشعة غاما',
    startTHz: 60000,
    endTHz: 200000,
    sampleTHz: 95000,
    labelRange: 'أعلى من 60 PHz',
    color: 'linear-gradient(90deg, #1e1b4b, #0f172a)',
    applications: ['العلاج الإشعاعي للأورام', 'تعقيم المعدات الطبية', 'رصد الظواهر الكونية'],
  },
];

const formatWavelengthFromTHz = (freqTHz: number) => {
  const safeFreq = Math.max(0.01, freqTHz);
  const wavelengthMeters = 299792458 / (safeFreq * 1e12);
  if (wavelengthMeters >= 1e-3) return `${(wavelengthMeters * 1e3).toFixed(2)} mm`;
  if (wavelengthMeters >= 1e-6) return `${(wavelengthMeters * 1e6).toFixed(2)} µm`;
  if (wavelengthMeters >= 1e-9) return `${(wavelengthMeters * 1e9).toFixed(1)} nm`;
  return `${(wavelengthMeters * 1e12).toFixed(2)} pm`;
};

const formatFrequencyTHz = (freqTHz: number) => {
  if (freqTHz >= 1000) return `${(freqTHz / 1000).toFixed(1)} PHz`;
  if (freqTHz < 1) return `${(freqTHz * 1000).toFixed(0)} GHz`;
  return `${freqTHz.toFixed(1)} THz`;
};

const SpectrumDisplay = ({ currentFrequency, onFrequencyChange }: SpectrumDisplayProps) => {
  const getPositionPercent = (freqTHz: number) => {
    const clamped = Math.min(200000, Math.max(0.01, freqTHz));
    const pct = ((Math.log10(clamped) - LOG_MIN) / (LOG_MAX - LOG_MIN)) * 100;
    return Math.min(98.5, Math.max(1.5, pct));
  };

  const activeRange =
    SPECTRUM_RANGES.find((r) => currentFrequency >= r.startTHz && currentFrequency <= r.endTHz) ??
    (currentFrequency < SPECTRUM_RANGES[0].startTHz
      ? SPECTRUM_RANGES[0]
      : SPECTRUM_RANGES[SPECTRUM_RANGES.length - 1]);

  const indicatorLeft = getPositionPercent(currentFrequency);
  const pillAlignmentClass =
    indicatorLeft < 24
      ? '-left-4'
      : indicatorLeft > 76
        ? '-right-4'
        : 'left-1/2 -translate-x-1/2';

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <Card className="bg-card/95 backdrop-blur-md border-border shadow-2xl">
        <CardContent className="p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h3 className="text-xl font-bold text-foreground">الطيف الكهرومغناطيسي الكامل</h3>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/15 border border-primary/30 px-3 py-1 text-xs font-bold text-primary">
              النطاق النشط: {activeRange.name} • {formatFrequencyTHz(currentFrequency)}
            </span>
          </div>

          <p className="text-xs text-muted-foreground mb-5 flex items-center gap-1.5">
            <Info className="w-4 h-4 text-primary shrink-0" />
            <span>
              المؤشر العمودي المسمّى يحدد موقع <strong>التردد والطول الموجي الحالي</strong> على المقياس اللوغاريتمي للطيف — اضغط على أي نطاق أدناه للانتقال إليه فوراً.
            </span>
          </p>

          {/* Spectrum Bar Section (top padding reserves space for the attached frequency callout pill) */}
          <div className="pt-11 pb-1 mb-5" dir="ltr">
            {/* Bar + Cursor wrapper: strictly bounded to the colored spectrum bar height */}
            <div className="relative h-20 sm:h-24">
              {/* Colored bands bar */}
              <div
                className="h-full w-full rounded-xl overflow-hidden border border-border shadow-inner flex"
                style={{ backgroundColor: '#0f172a' }}
              >
                {SPECTRUM_RANGES.map((range, idx) => {
                  const widthPct = ((Math.log10(range.endTHz) - Math.log10(range.startTHz)) / (LOG_MAX - LOG_MIN)) * 100;
                  const isActive = activeRange.id === range.id;
                  const showInsideLabel = widthPct >= 7;
                  return (
                    <button
                      key={range.id}
                      type="button"
                      aria-label={`${range.name} (${range.labelRange})`}
                      aria-pressed={isActive}
                      title={`${range.name} (${range.labelRange})`}
                      className={`relative h-full min-w-0 cursor-pointer transition-all hover:brightness-110 focus:outline-none focus-visible:z-10 ${
                        isActive ? 'brightness-110' : 'opacity-90'
                      }`}
                      style={{
                        flex: `${widthPct} 1 0%`,
                        background: range.color,
                        borderRight: idx < SPECTRUM_RANGES.length - 1 ? '1px solid rgba(15, 23, 42, 0.22)' : 'none',
                        boxShadow: isActive
                          ? 'inset 0 3px 0 rgba(255, 255, 255, 0.92), inset 0 -3px 0 rgba(255, 255, 255, 0.92)'
                          : undefined,
                      }}
                      onClick={() => onFrequencyChange(range.sampleTHz)}
                    >
                      {showInsideLabel && (
                        <span
                          className="hidden md:block absolute bottom-1.5 inset-x-1 text-[10px] font-bold truncate text-center"
                          style={{ color: '#ffffff', textShadow: '0 1px 3px rgba(0, 0, 0, 0.75)' }}
                        >
                          {range.name}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Active Frequency / Wavelength Cursor — strictly aligned to bar height */}
              <motion.div
                className="pointer-events-none absolute inset-y-0 z-20 w-0 flex flex-col items-center"
                initial={false}
                animate={{ left: `${indicatorLeft}%` }}
                transition={{ type: 'spring', stiffness: 320, damping: 30 }}
              >
                {/* Connected Top Callout Pill */}
                <div
                  className={`absolute bottom-[calc(100%+6px)] px-3 py-1 rounded-full text-[11px] font-bold whitespace-nowrap shadow-md flex items-center gap-1.5 ${pillAlignmentClass}`}
                  style={{
                    backgroundColor: '#0284c7',
                    color: '#ffffff',
                    border: '1px solid rgba(186, 230, 253, 0.65)',
                  }}
                  dir="rtl"
                >
                  <span
                    className="w-1.5 h-1.5 rounded-full shrink-0"
                    style={{ backgroundColor: '#e0f2fe' }}
                  />
                  <span>
                    التردد الحالي: {formatFrequencyTHz(currentFrequency)} ({formatWavelengthFromTHz(currentFrequency)})
                  </span>
                </div>
                {/* Seamless Downward Pointer Triangle */}
                <div
                  className="absolute bottom-full left-1/2 -translate-x-1/2 w-0 h-0"
                  style={{
                    borderLeft: '6px solid transparent',
                    borderRight: '6px solid transparent',
                    borderTop: '7px solid #0284c7',
                  }}
                />
                {/* Precision Vertical Needle (bounded strictly inside the spectrum bar) */}
                <div
                  className="h-full w-[2px] rounded-full"
                  style={{
                    backgroundColor: '#ffffff',
                    boxShadow: '0 0 0 1px rgba(15, 23, 42, 0.6), 0 0 8px rgba(14, 165, 233, 0.85)',
                  }}
                />
                {/* Bottom Gauge Anchor Dot */}
                <div
                  className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-3 h-3 rounded-full"
                  style={{
                    backgroundColor: '#0284c7',
                    border: '2px solid #ffffff',
                    boxShadow: '0 0 0 1px rgba(15, 23, 42, 0.25), 0 2px 6px rgba(15, 23, 42, 0.25)',
                  }}
                />
              </motion.div>
            </div>

            {/* Scale Direction Axis (aligned LTR to match Radio on left -> Gamma on right) */}
            <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-muted-foreground mt-3 px-1" dir="ltr">
              <span className="inline-flex items-center gap-1">
                <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
                <span dir="rtl">طول موجي أطول وتردد أقل (موجات الراديو)</span>
              </span>
              <span className="inline-flex items-center gap-1">
                <span dir="rtl">طاقة وتردد أعلى (أشعة غاما)</span>
                <ArrowRight className="w-3.5 h-3.5 shrink-0" />
              </span>
            </div>
          </div>

          {/* Spectrum Details */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {SPECTRUM_RANGES.map((range, index) => {
              const isActive = activeRange.id === range.id;
              return (
                <motion.div
                  key={range.id}
                  className={`p-4 rounded-xl border-2 cursor-pointer transition-all ${
                    isActive
                      ? 'border-primary bg-primary/10 shadow-md'
                      : 'border-border bg-background/50 hover:bg-background/80 hover:border-primary/40'
                  }`}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                  onClick={() => onFrequencyChange(range.sampleTHz)}
                  whileHover={{ scale: 1.02 }}
                >
                  <div className="w-full h-2.5 rounded-full mb-3" style={{ background: range.color }} />
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <h4 className="font-bold text-foreground">{range.name}</h4>
                    {isActive && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-primary text-primary-foreground">
                        محدد الآن
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground mb-3 font-mono">{range.labelRange}</p>
                  <div className="space-y-1">
                    <p className="text-xs font-semibold text-foreground">التطبيقات:</p>
                    {range.applications.map((app, i) => (
                      <p key={i} className="text-xs text-muted-foreground">
                        • {app}
                      </p>
                    ))}
                  </div>
                </motion.div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Educational Information */}
      <Card className="bg-card/95 backdrop-blur-md border-border shadow-2xl">
        <CardContent className="p-6">
          <h3 className="text-lg font-bold text-foreground mb-4">حقائق علمية</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 bg-primary/10 rounded-lg border border-primary/30">
              <h4 className="font-semibold text-foreground mb-2">العلاقة بين التردد والطول الموجي</h4>
              <p className="text-sm text-muted-foreground font-mono">λ = c / f</p>
              <p className="text-xs text-muted-foreground mt-2">حيث c هي سرعة الضوء (3×10⁸ m/s)</p>
            </div>
            <div className="p-4 bg-primary/10 rounded-lg border border-primary/30">
              <h4 className="font-semibold text-foreground mb-2">طاقة الفوتون</h4>
              <p className="text-sm text-muted-foreground font-mono">E = h × f</p>
              <p className="text-xs text-muted-foreground mt-2">حيث h هو ثابت بلانك (6.626×10⁻³⁴ J·s)</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
};

export default SpectrumDisplay;
