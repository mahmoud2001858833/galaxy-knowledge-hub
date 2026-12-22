import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Flag,
  HelpCircle,
  Pause,
  Play,
  RotateCcw,
  Save,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabChoice, LabLayout, LabPanel, LabReadouts, fmt } from '@/features/science-lab/LabKit';
import { useToolPractice } from '@/features/science-lab/toolPracticeContext';
import { useStored } from '../shared/useStored';
import {
  DEFAULT_IOT_RULES,
  IOT_MISSIONS,
  WEATHER_LABELS,
  formatMinutes,
  simulate,
  type Rule,
  type ScenarioKind,
  type SensorFault,
  type WeatherKind,
} from './iot-sim';
import { IotSceneSvg } from './IotSceneSvg';
import { IotRuleBuilder } from './IotRuleBuilder';
import { IotLineCharts, IotNetworkMqttSection, IotRunComparison, type SavedRun } from './IotChartsAndNetwork';

interface StoredIotState {
  scenario: ScenarioKind;
  weather: WeatherKind;
  rules: Rule[];
}

function defaultIotState(): StoredIotState {
  return {
    scenario: 'greenhouse',
    weather: 'spring',
    rules: DEFAULT_IOT_RULES.map((r) => ({ ...r })),
  };
}

function parseIotState(raw: unknown): StoredIotState | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const scenario: ScenarioKind = r.scenario === 'classroom' ? 'classroom' : 'greenhouse';
  const validWeather = new Set(['winter', 'spring', 'summer', 'khamsin']);
  if (typeof r.weather !== 'string' || !validWeather.has(r.weather)) return null;
  if (!Array.isArray(r.rules)) return null;

  const validSensors = new Set(['temp', 'humidity', 'soil', 'light', 'co2', 'tank', 'occupancy']);
  const validActs = new Set(['fan', 'pump', 'heater', 'lamp', 'curtain']);
  const validOps = new Set(['>', '<', 'between']);

  const rules: Rule[] = [];
  for (const item of r.rules.slice(0, 30)) {
    if (!item || typeof item !== 'object') return null;
    const ir = item as Record<string, unknown>;
    if (
      typeof ir.id !== 'string' ||
      typeof ir.sensor !== 'string' || !validSensors.has(ir.sensor) ||
      typeof ir.op !== 'string' || !validOps.has(ir.op) ||
      typeof ir.value !== 'number' || !Number.isFinite(ir.value) ||
      typeof ir.actuator !== 'string' || !validActs.has(ir.actuator) ||
      (ir.action !== 'on' && ir.action !== 'off')
    ) {
      return null;
    }
    rules.push({
      id: ir.id.slice(0, 40),
      sensor: ir.sensor as Rule['sensor'],
      op: ir.op as Rule['op'],
      value: ir.value,
      value2: typeof ir.value2 === 'number' && Number.isFinite(ir.value2) ? ir.value2 : undefined,
      from: typeof ir.from === 'number' && Number.isFinite(ir.from) ? ir.from : undefined,
      to: typeof ir.to === 'number' && Number.isFinite(ir.to) ? ir.to : undefined,
      actuator: ir.actuator as Rule['actuator'],
      action: ir.action,
      hysteresis: typeof ir.hysteresis === 'number' && Number.isFinite(ir.hysteresis) ? ir.hysteresis : undefined,
    });
  }
  return { scenario, weather: r.weather as WeatherKind, rules };
}

const IotLab: React.FC = () => {
  const { attempt, skip } = useToolPractice();
  const [state, setState] = useStored<StoredIotState>('iot', defaultIotState, parseIotState);
  const [faults, setFaults] = useState<SensorFault[]>([]);
  const [subView, setSubView] = useState<'sim' | 'missions' | 'network'>('sim');
  const [activeMissionId, setActiveMissionId] = useState<string | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [missionResult, setMissionResult] = useState<{ passed: boolean; checks: { label: string; ok: boolean }[] } | null>(null);

  const [sampleIdx, setSampleIdx] = useState(144); // 12:00 noon default
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<1 | 4 | 12>(4);
  const [tick, setTick] = useState(0);
  const [savedRuns, setSavedRuns] = useState<SavedRun[]>([]);
  const [confirmReset, setConfirmReset] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!mq) return;
    setReducedMotion(mq.matches);
    const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  const sim = useMemo(
    () =>
      simulate({
        rules: state.rules,
        weather: state.weather,
        minutes: 1440,
        step: 5,
        seed: 42,
        faults,
        scenario: state.scenario,
      }),
    [state.rules, state.weather, state.scenario, faults],
  );

  const maxIdx = Math.max(0, sim.samples.length - 1);
  const curSample = sim.samples[Math.min(sampleIdx, maxIdx)] ?? sim.samples[0];

  useEffect(() => {
    if (!playing) return;
    const ms = speed === 12 ? 50 : speed === 4 ? 110 : 280;
    const id = window.setInterval(() => {
      setTick((t) => t + 1);
      setSampleIdx((prev) => (prev >= maxIdx ? 0 : prev + 1));
    }, ms);
    return () => window.clearInterval(id);
  }, [playing, speed, maxIdx]);

  const activeMission = useMemo(
    () => IOT_MISSIONS.find((m) => m.id === activeMissionId) ?? null,
    [activeMissionId],
  );

  const loadMission = (missionId: string) => {
    const m = IOT_MISSIONS.find((x) => x.id === missionId);
    if (!m) return;
    setActiveMissionId(m.id);
    setShowHint(false);
    setMissionResult(null);
    setState((prev) => ({ ...prev, scenario: m.scenario, weather: m.weather }));
    setFaults(m.faults ? m.faults.map((f) => ({ ...f })) : []);
    setSubView('sim');
  };

  const verifyMission = () => {
    if (!activeMission) return;
    const res = activeMission.check(sim);
    setMissionResult(res);
    attempt(activeMission.id, res.passed);
  };

  const saveCurrentRun = () => {
    setSavedRuns((prev) =>
      [
        {
          id: `run-${prev.length + 1}-${sim.score.total}`,
          label: `تجربة ${prev.length + 1} (${state.rules.length} قواعد)`,
          weather: state.weather,
          scenario: state.scenario,
          score: sim.score,
          energyKwh: sim.summary.energyKwh,
          waterUsedPct: sim.summary.waterUsedPct,
        },
        ...prev,
      ].slice(0, 6),
    );
  };

  return (
    <div className="space-y-4">
      {/* Top Bar */}
      <LabPanel>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <LabChoice
              label="القسم"
              value={subView}
              onChange={setSubView}
              options={[
                { id: 'sim', label: 'المحاكاة والقواعد' },
                { id: 'missions', label: 'المهمّات (8 تحديات)' },
                { id: 'network', label: 'الشبكة وMQTT' },
              ]}
            />
            <LabChoice
              label="السيناريو"
              value={state.scenario}
              onChange={(scenario) => {
                setState((prev) => ({ ...prev, scenario }));
                setActiveMissionId(null);
                setMissionResult(null);
              }}
              options={[
                { id: 'greenhouse', label: 'البيت الزراعي الذكي' },
                { id: 'classroom', label: 'الصف الذكي (Classroom)' },
              ]}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <LabChoice
              label="الطقس"
              value={state.weather}
              onChange={(weather) => setState((prev) => ({ ...prev, weather }))}
              options={[
                { id: 'winter', label: 'شتوي' },
                { id: 'spring', label: 'ربيعي' },
                { id: 'summer', label: 'صيفي' },
                { id: 'khamsin', label: 'خماسيني' },
              ]}
            />
            {confirmReset ? (
              <div className="flex items-center gap-1.5 rounded-xl border border-destructive/40 bg-destructive/10 px-2.5 py-1 text-xs">
                <span className="font-bold text-destructive">إعادة القواعد الافتراضية؟</span>
                <Button
                  type="button"
                  size="sm"
                  variant="destructive"
                  onClick={() => {
                    setState(defaultIotState());
                    setFaults([]);
                    setActiveMissionId(null);
                    setMissionResult(null);
                    setConfirmReset(false);
                  }}
                >
                  نعم، ابدأ من جديد
                </Button>
                <Button type="button" size="sm" variant="outline" onClick={() => setConfirmReset(false)}>
                  إلغاء
                </Button>
              </div>
            ) : (
              <Button type="button" size="sm" variant="outline" onClick={() => setConfirmReset(true)} className="gap-1.5">
                <RotateCcw className="h-3.5 w-3.5" /> ابدأ من جديد
              </Button>
            )}
          </div>
        </div>

        {/* Active Mission Banner */}
        {activeMission && (
          <div className="mt-3 space-y-2 rounded-2xl border border-primary/40 bg-primary/10 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-1.5 text-xs font-black text-primary">
                  <Flag className="h-3.5 w-3.5" /> {activeMission.title}
                </div>
                <p className="mt-0.5 text-xs font-bold text-foreground">{activeMission.goal}</p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <Button type="button" size="sm" onClick={verifyMission} className="gap-1">
                  <CheckCircle2 className="h-3.5 w-3.5" /> تحقّق من الحل
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setShowHint(true);
                    skip(activeMission.id);
                  }}
                  className="gap-1"
                >
                  <HelpCircle className="h-3.5 w-3.5" /> تلميح
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    skip(activeMission.id);
                    setState((prev) => ({
                      ...prev,
                      scenario: activeMission.scenario,
                      weather: activeMission.weather,
                      rules: activeMission.solution.map((r) => ({ ...r })),
                    }));
                    setFaults(activeMission.faults ? activeMission.faults.map((f) => ({ ...f })) : []);
                    setMissionResult(null);
                  }}
                  className="gap-1"
                >
                  <Sparkles className="h-3.5 w-3.5" /> تطبيق الحل المقترح
                </Button>
              </div>
            </div>
            {showHint && (
              <p className="rounded-xl bg-card/80 p-2 text-xs text-muted-foreground">تلميح: {activeMission.hint}</p>
            )}
            {missionResult && (
              <div
                className={`rounded-xl border p-2.5 text-xs ${
                  missionResult.passed ? 'border-success/50 bg-success/10' : 'border-warning/50 bg-warning/10'
                }`}
                aria-live="polite"
              >
                <div className="mb-1 font-black text-foreground">
                  {missionResult.passed ? 'أحسنت! حققت جميع شروط المهمّة.' : 'لم تكتمل جميع الشروط بعد:'}
                </div>
                <ul className="space-y-1">
                  {missionResult.checks.map((c, idx) => (
                    <li key={idx} className={`flex items-center gap-1.5 font-bold ${c.ok ? 'text-success' : 'text-destructive'}`}>
                      {c.ok ? <CheckCircle2 className="h-3.5 w-3.5" /> : <XCircle className="h-3.5 w-3.5" />}
                      {c.label}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </LabPanel>

      {subView === 'missions' && (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {IOT_MISSIONS.map((m) => (
            <LabPanel key={m.id} title={m.title}>
              <div className="space-y-3">
                <div className="flex flex-wrap gap-1.5 text-[11px] font-bold">
                  <span className="rounded-full bg-muted px-2 py-0.5 text-foreground">
                    {m.scenario === 'classroom' ? 'الصف الذكي' : 'البيت الزراعي'}
                  </span>
                  <span className="rounded-full bg-accent px-2 py-0.5 text-accent-foreground">
                    طقس {WEATHER_LABELS[m.weather].label}
                  </span>
                  {m.faults && m.faults.length > 0 && (
                    <span className="rounded-full bg-destructive/15 px-2 py-0.5 text-destructive">مع عطل حسّاس</span>
                  )}
                </div>
                <p className="text-xs leading-relaxed text-foreground">{m.goal}</p>
                <Button type="button" size="sm" onClick={() => loadMission(m.id)} className="gap-1.5">
                  <Flag className="h-3.5 w-3.5" /> ابدأ هذه المهمّة
                </Button>
              </div>
            </LabPanel>
          ))}
        </div>
      )}

      {subView === 'network' && (
        <IotNetworkMqttSection latestTemp={curSample.temp} latestSoil={curSample.soil} />
      )}

      {subView === 'sim' && (
        <LabLayout
          controls={
            <IotRuleBuilder
              scenario={state.scenario}
              rules={state.rules}
              faults={faults}
              onChangeRules={(rules) => {
                setState((prev) => ({ ...prev, rules }));
                setMissionResult(null);
              }}
              onChangeFaults={setFaults}
            />
          }
          stage={
            <div className="space-y-3 p-3 sm:p-4">
              {/* Day Clock Controls */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border bg-card px-3 py-2">
                <div className="flex items-center gap-2">
                  <Button type="button" size="sm" onClick={() => setPlaying((p) => !p)} className="gap-1.5">
                    {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                    {playing ? 'إيقاف' : 'تشغيل اليوم'}
                  </Button>
                  <LabChoice
                    label="سرعة المحاكاة"
                    value={String(speed)}
                    onChange={(v) => setSpeed(Number(v) as 1 | 4 | 12)}
                    options={[
                      { id: '1', label: '1×' },
                      { id: '4', label: '4×' },
                      { id: '12', label: '12×' },
                    ]}
                  />
                </div>
                <div className="flex items-center gap-2">
                  <span dir="ltr" className="rounded-lg bg-muted px-2.5 py-1 font-mono text-sm font-black text-foreground">
                    {formatMinutes(curSample.t)}
                  </span>
                  <Button type="button" size="sm" variant="outline" onClick={saveCurrentRun} className="gap-1">
                    <Save className="h-3.5 w-3.5" /> حفظ للمقارنة
                  </Button>
                </div>
              </div>

              <div>
                <label htmlFor="iot-time-slider" className="sr-only">الوقت خلال اليوم</label>
                <input
                  id="iot-time-slider"
                  type="range"
                  min={0}
                  max={maxIdx}
                  value={Math.min(sampleIdx, maxIdx)}
                  onChange={(e) => setSampleIdx(Number(e.target.value))}
                  className="h-2 w-full cursor-pointer accent-primary"
                />
              </div>

              {/* Animated SVG Scene */}
              <div className="overflow-hidden rounded-2xl border border-border">
                <IotSceneSvg
                  scenario={state.scenario}
                  weather={state.weather}
                  sample={curSample}
                  tick={tick}
                  reducedMotion={reducedMotion}
                />
              </div>

              {/* Live Sensor Cards */}
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                <div className="rounded-2xl border border-border bg-card p-2.5">
                  <div className="text-[11px] font-bold text-muted-foreground">الحرارة (Temp)</div>
                  <div dir="ltr" className="font-mono text-lg font-black text-primary">{fmt(curSample.temp, 1)} °C</div>
                </div>
                <div className="rounded-2xl border border-border bg-card p-2.5">
                  <div className="text-[11px] font-bold text-muted-foreground">الرطوبة (Humidity)</div>
                  <div dir="ltr" className="font-mono text-lg font-black text-foreground">{fmt(curSample.humidity, 0)}%</div>
                </div>
                {state.scenario === 'greenhouse' ? (
                  <div className="rounded-2xl border border-border bg-card p-2.5">
                    <div className="text-[11px] font-bold text-muted-foreground">رطوبة التربة (Soil)</div>
                    <div dir="ltr" className="font-mono text-lg font-black text-success">{fmt(curSample.soil, 0)}%</div>
                  </div>
                ) : (
                  <div className="rounded-2xl border border-border bg-card p-2.5">
                    <div className="text-[11px] font-bold text-muted-foreground">الطلبة (Occupancy)</div>
                    <div dir="ltr" className="font-mono text-lg font-black text-success">{curSample.occupancy}</div>
                  </div>
                )}
                <div className="rounded-2xl border border-border bg-card p-2.5">
                  <div className="text-[11px] font-bold text-muted-foreground">الإضاءة (Light)</div>
                  <div dir="ltr" className="font-mono text-lg font-black text-gold">{curSample.light} lux</div>
                </div>
                <div className="rounded-2xl border border-border bg-card p-2.5">
                  <div className="text-[11px] font-bold text-muted-foreground">ثاني أكسيد الكربون</div>
                  <div dir="ltr" className="font-mono text-lg font-black text-foreground">{curSample.co2} ppm</div>
                </div>
                <div className="rounded-2xl border border-border bg-card p-2.5">
                  <div className="text-[11px] font-bold text-muted-foreground">
                    {state.scenario === 'greenhouse' ? 'خزان الماء (Tank)' : 'القدرة الحالية'}
                  </div>
                  <div dir="ltr" className="font-mono text-lg font-black text-primary">
                    {state.scenario === 'greenhouse' ? `${fmt(curSample.tank, 0)}%` : `${curSample.power} W`}
                  </div>
                </div>
              </div>
            </div>
          }
          footer={
            <>
              <LabReadouts
                items={[
                  { label: 'درجة الراحة', value: `${sim.score.comfort}%`, tone: sim.score.comfort >= 80 ? 'success' : 'warning' },
                  { label: 'كفاءة الماء', value: `${sim.score.water}%`, tone: 'primary' },
                  { label: 'الطاقة اليومية', value: `${fmt(sim.summary.energyKwh, 2)}`, unit: 'ك.و.س', tone: 'gold' },
                  { label: 'النتيجة الكلية', value: `${sim.score.total}/100`, tone: sim.score.total >= 75 ? 'success' : 'warning' },
                ]}
              />

              <IotLineCharts samples={sim.samples} currentTime={curSample.t} scenario={state.scenario} />

              {sim.alerts.length > 0 && (
                <LabPanel title={`التنبيهات المرصودة خلال اليوم (${sim.alerts.length})`}>
                  <ul className="space-y-1.5 text-xs" aria-live="polite">
                    {sim.alerts.map((a, idx) => (
                      <li
                        key={idx}
                        className={`rounded-xl border px-3 py-2 font-bold ${
                          a.level === 'error'
                            ? 'border-destructive/40 bg-destructive/10 text-destructive'
                            : 'border-warning/40 bg-warning/10 text-foreground'
                        }`}
                      >
                        <span dir="ltr" className="me-2 font-mono text-[11px] opacity-80">[{formatMinutes(a.t)}]</span>
                        {a.message}
                      </li>
                    ))}
                  </ul>
                </LabPanel>
              )}

              <IotRunComparison runs={savedRuns} />
            </>
          }
        />
      )}
    </div>
  );
};

export default IotLab;
