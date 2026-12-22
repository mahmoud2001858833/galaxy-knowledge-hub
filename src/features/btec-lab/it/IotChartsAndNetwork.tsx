import React, { useState } from 'react';
import { CheckCircle2, Radio, Send, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabPanel, fmt } from '@/features/science-lab/LabKit';
import {
  formatMinutes,
  topicMatches,
  type ScenarioKind,
  type SimSample,
  type SimScore,
  type WeatherKind,
  WEATHER_LABELS,
} from './iot-sim';

interface ChartProps {
  samples: readonly SimSample[];
  currentTime: number;
  scenario: ScenarioKind;
}

export const IotLineCharts: React.FC<ChartProps> = ({ samples, currentTime, scenario }) => {
  const W = 560;
  const H = 175;
  const PAD = 34;
  const maxT = Math.max(1, samples[samples.length - 1]?.t ?? 1440);
  const toX = (t: number) => PAD + (t / maxT) * (W - PAD * 2);
  const toY = (val: number, minV: number, maxV: number) =>
    H - 26 - ((Math.max(minV, Math.min(maxV, val)) - minV) / Math.max(1, maxV - minV)) * (H - 42);

  const pathOf = (fn: (s: SimSample) => number, minV: number, maxV: number) =>
    samples.map((s) => `${toX(s.t).toFixed(1)},${toY(fn(s), minV, maxV).toFixed(1)}`).join(' ');

  const cursorX = toX(currentTime);

  return (
    <LabPanel title="المنحنيات الزمنية خلال 24 ساعة">
      <div className="mb-2 flex flex-wrap items-center gap-4 text-xs font-bold">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: 'hsl(var(--chart-5))' }} /> الحرارة (0–50 °م)
        </span>
        {scenario === 'greenhouse' ? (
          <>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: 'hsl(var(--chart-1))' }} /> رطوبة التربة (0–100%)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: 'hsl(var(--chart-3))' }} /> الإضاءة (0–1000 لكس)
            </span>
          </>
        ) : (
          <>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: 'hsl(var(--chart-4))' }} /> CO₂ (350–1600 ppm)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: 'hsl(var(--chart-3))' }} /> الإضاءة (0–1000 لكس)
            </span>
          </>
        )}
      </div>

      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="block h-auto w-full rounded-2xl border border-border bg-background"
        role="img"
        aria-label="مخطط بياني لتغيّر الحرارة والرطوبة والإضاءة خلال يوم كامل"
      >
        {/* Comfort temp band 18..28 */}
        <rect
          x={PAD}
          y={toY(28, 0, 50)}
          width={W - PAD * 2}
          height={toY(18, 0, 50) - toY(28, 0, 50)}
          style={{ fill: 'hsl(var(--success) / 0.09)' }}
        />

        {/* Time grid ticks */}
        {[0, 360, 720, 1080, 1440].map((m) => (
          <g key={m}>
            <line x1={toX(m)} y1={14} x2={toX(m)} y2={H - 26} className="stroke-border" strokeDasharray="3 3" />
            <text x={toX(m)} y={H - 8} textAnchor="middle" className="fill-muted-foreground text-[10px]" direction="ltr">
              {formatMinutes(m)}
            </text>
          </g>
        ))}

        {/* Lines */}
        <polyline fill="none" strokeWidth={2.5} style={{ stroke: 'hsl(var(--chart-5))' }} points={pathOf((s) => s.temp, 0, 50)} />
        {scenario === 'greenhouse' ? (
          <polyline fill="none" strokeWidth={2} style={{ stroke: 'hsl(var(--chart-1))' }} points={pathOf((s) => s.soil, 0, 100)} />
        ) : (
          <polyline fill="none" strokeWidth={2} style={{ stroke: 'hsl(var(--chart-4))' }} points={pathOf((s) => s.co2, 350, 1600)} />
        )}
        <polyline fill="none" strokeWidth={1.8} strokeDasharray="5 3" style={{ stroke: 'hsl(var(--chart-3))' }} points={pathOf((s) => s.light, 0, 1000)} />

        {/* Current time cursor */}
        <line x1={cursorX} y1={10} x2={cursorX} y2={H - 24} className="stroke-primary" strokeWidth={2} />
      </svg>
    </LabPanel>
  );
};

export interface SavedRun {
  id: string;
  label: string;
  weather: WeatherKind;
  scenario: ScenarioKind;
  score: SimScore;
  energyKwh: number;
  waterUsedPct: number;
}

export const IotRunComparison: React.FC<{ runs: readonly SavedRun[] }> = ({ runs }) => {
  if (runs.length === 0) return null;
  return (
    <LabPanel title={`مقارنة آخر التجارب (${runs.length})`}>
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="border-b border-border text-muted-foreground">
            <tr>
              <th className="px-2 py-1.5 text-start font-bold">التجربة</th>
              <th className="px-2 py-1.5 text-start font-bold">الطقس</th>
              <th className="px-2 py-1.5 text-center font-bold">الراحة</th>
              <th className="px-2 py-1.5 text-center font-bold">الماء</th>
              <th className="px-2 py-1.5 text-center font-bold">الطاقة (ك.و.س)</th>
              <th className="px-2 py-1.5 text-center font-bold">المجموع</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {runs.map((r) => (
              <tr key={r.id}>
                <td className="px-2 py-1.5 font-bold text-foreground">{r.label}</td>
                <td className="px-2 py-1.5 text-muted-foreground">{WEATHER_LABELS[r.weather].label}</td>
                <td dir="ltr" className="px-2 py-1.5 text-center font-mono">{r.score.comfort}%</td>
                <td dir="ltr" className="px-2 py-1.5 text-center font-mono">{fmt(r.waterUsedPct, 1)}%</td>
                <td dir="ltr" className="px-2 py-1.5 text-center font-mono">{fmt(r.energyKwh, 2)}</td>
                <td dir="ltr" className="px-2 py-1.5 text-center font-mono font-black text-primary">{r.score.total}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </LabPanel>
  );
};

const JOURNEY_STEPS = [
  { id: 'sensor', title: '1. الحسّاس (Sensor)', desc: 'يحوّل الظاهرة الفيزيائية (مثل الحرارة أو رطوبة التربة) إلى إشارة كهربائية رقمية.' },
  { id: 'controller', title: '2. المتحكّم (Controller)', desc: 'يقرأ القيم وينفّذ قواعد التحكّم المحلية (مثل Arduino أو ESP32) فورا حتى لو انقطع الإنترنت.' },
  { id: 'gateway', title: '3. البوابة (Gateway)', desc: 'تجمع قراءات الأجهزة عبر Wi-Fi أو Zigbee أو LoRa وتنقلها بأمان إلى الشبكة.' },
  { id: 'cloud', title: '4. السحابة ووسيط MQTT', desc: 'يستقبل وسيط MQTT (Broker) الرسائل المنشورة ويوزّعها على كل مشترك يطابق موضوعها.' },
  { id: 'phone', title: '5. تطبيق الهاتف (Phone)', desc: 'يعرض القراءات والتنبيهات للمزارع أو المعلم ويتيح تعديل العتبات عن بُعد.' },
] as const;

const SAMPLE_TOPICS = [
  'greenhouse/zone1/temp',
  'greenhouse/zone2/temp',
  'greenhouse/zone1/soil',
  'greenhouse/alerts/high-temp',
  'classroom/room3/co2',
];

export const IotNetworkMqttSection: React.FC<{ latestTemp: number; latestSoil: number }> = ({
  latestTemp,
  latestSoil,
}) => {
  const [activeHop, setActiveHop] = useState(0);
  const [filter, setFilter] = useState('greenhouse/+/temp');
  const [pubTopic, setPubTopic] = useState('greenhouse/zone1/temp');
  const [log, setLog] = useState<{ topic: string; payload: string; matched: boolean; filter: string }[]>([
    { topic: 'greenhouse/zone1/temp', payload: `${latestTemp} °C`, matched: true, filter: 'greenhouse/+/temp' },
  ]);

  const publish = (topicStr: string) => {
    const clean = topicStr.trim();
    if (!clean) return;
    const matched = topicMatches(filter.trim(), clean);
    const payload = clean.includes('soil') ? `${latestSoil}%` : `${latestTemp} °C`;
    setLog((prev) => [{ topic: clean, payload, matched, filter: filter.trim() }, ...prev].slice(0, 6));
  };

  return (
    <div className="space-y-4">
      <LabPanel title="مسار الرسالة في إنترنت الأشياء (IoT Data Journey)">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            {JOURNEY_STEPS.map((st, idx) => (
              <button
                key={st.id}
                type="button"
                onClick={() => setActiveHop(idx)}
                className={`flex-1 min-w-[110px] rounded-2xl border px-3 py-2 text-center text-xs font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                  activeHop === idx
                    ? 'border-primary bg-primary text-primary-foreground shadow-sm'
                    : 'border-border bg-background text-foreground hover:border-primary'
                }`}
              >
                {st.title}
              </button>
            ))}
          </div>
          <div className="rounded-2xl border border-border bg-accent/40 p-3 text-xs leading-relaxed text-foreground" aria-live="polite">
            <span className="font-black text-accent-foreground">{JOURNEY_STEPS[activeHop].title}: </span>
            {JOURNEY_STEPS[activeHop].desc}
          </div>
        </div>
      </LabPanel>

      <LabPanel title="مختبر النشر والاشتراك MQTT (Publish / Subscribe)">
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-3">
            <div>
              <label htmlFor="mqtt-filter" className="mb-1 block text-xs font-bold text-foreground">
                مرشّح الاشتراك (Subscribe Filter) — يدعم <code dir="ltr">+</code> و <code dir="ltr">#</code>
              </label>
              <input
                id="mqtt-filter"
                type="text"
                dir="ltr"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                className="w-full rounded-xl border border-border bg-background px-3 py-2 font-mono text-xs text-foreground"
              />
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {['greenhouse/+/temp', 'greenhouse/#', 'greenhouse/zone1/+', 'classroom/#'].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setFilter(preset)}
                    dir="ltr"
                    className="rounded-lg border border-border bg-card px-2 py-0.5 font-mono text-[11px] text-muted-foreground hover:border-primary hover:text-foreground"
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="mqtt-pub" className="mb-1 block text-xs font-bold text-foreground">
                انشر رسالة على موضوع (Publish Topic)
              </label>
              <div className="flex gap-2">
                <input
                  id="mqtt-pub"
                  type="text"
                  dir="ltr"
                  value={pubTopic}
                  onChange={(e) => setPubTopic(e.target.value)}
                  className="flex-1 rounded-xl border border-border bg-background px-3 py-2 font-mono text-xs text-foreground"
                />
                <Button type="button" size="sm" onClick={() => publish(pubTopic)} className="gap-1.5">
                  <Send className="h-3.5 w-3.5" /> نشر
                </Button>
              </div>
            </div>

            <div className="text-[11px] leading-relaxed text-muted-foreground">
              الرمز <code dir="ltr" className="rounded bg-muted px-1 font-mono">+</code> يطابق مستوى واحدا فقط، بينما <code dir="ltr" className="rounded bg-muted px-1 font-mono">#</code> في نهاية المرشّح يطابق جميع المستويات الفرعية.
            </div>
          </div>

          <div className="space-y-3">
            <div className="text-xs font-black text-foreground">اختبار فوري مع مواضيع جاهزة:</div>
            <div className="space-y-1.5">
              {SAMPLE_TOPICS.map((t) => {
                const ok = topicMatches(filter.trim(), t);
                return (
                  <div key={t} className="flex items-center justify-between gap-2 rounded-xl border border-border bg-background px-2.5 py-1.5 text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        setPubTopic(t);
                        publish(t);
                      }}
                      dir="ltr"
                      className="truncate font-mono text-foreground hover:text-primary"
                    >
                      {t}
                    </button>
                    <span className={`inline-flex shrink-0 items-center gap-1 font-bold ${ok ? 'text-success' : 'text-muted-foreground'}`}>
                      {ok ? <CheckCircle2 className="h-3.5 w-3.5" /> : <XCircle className="h-3.5 w-3.5" />}
                      {ok ? 'يطابق' : 'لا يطابق'}
                    </span>
                  </div>
                );
              })}
            </div>

            {log.length > 0 && (
              <div className="space-y-1 rounded-xl border border-border bg-background p-2.5 text-[11px]" aria-live="polite">
                <div className="flex items-center gap-1 font-black text-foreground">
                  <Radio className="h-3.5 w-3.5 text-primary" /> سجل وسيط MQTT:
                </div>
                {log.map((item, i) => (
                  <div key={i} className="flex items-center justify-between gap-2 font-mono" dir="ltr">
                    <span className="truncate">{item.topic} → {item.payload}</span>
                    <span className={item.matched ? 'font-bold text-success' : 'text-muted-foreground'}>
                      {item.matched ? 'DELIVERED' : 'IGNORED'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </LabPanel>
    </div>
  );
};
