import React, { useState } from 'react';
import { AlertTriangle, Code2, Copy, Plus, ShieldAlert, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabPanel } from '@/features/science-lab/LabKit';
import {
  ACTUATOR_META,
  SENSOR_META,
  conflicts,
  describeRuleArabic,
  toArduinoLike,
  type ActuatorKind,
  type Rule,
  type RuleOp,
  type ScenarioKind,
  type SensorFault,
  type SensorKind,
} from './iot-sim';
import { NumberInput } from '../shared/DraftInput';

interface Props {
  scenario: ScenarioKind;
  rules: Rule[];
  faults: SensorFault[];
  onChangeRules: (rules: Rule[]) => void;
  onChangeFaults: (faults: SensorFault[]) => void;
}

export const IotRuleBuilder: React.FC<Props> = ({
  scenario,
  rules,
  faults,
  onChangeRules,
  onChangeFaults,
}) => {
  const [sensor, setSensor] = useState<SensorKind>('temp');
  const [op, setOp] = useState<RuleOp>('>');
  const [value, setValue] = useState(28);
  const [value2, setValue2] = useState(32);
  const [actuator, setActuator] = useState<ActuatorKind>('fan');
  const [action, setAction] = useState<'on' | 'off'>('on');
  const [useWindow, setUseWindow] = useState(false);
  const [fromHr, setFromHr] = useState(8);
  const [toHr, setToHr] = useState(17);
  const [hysteresis, setHysteresis] = useState(2);
  const [showCode, setShowCode] = useState(false);
  const [copied, setCopied] = useState(false);

  const availableSensors: SensorKind[] =
    scenario === 'classroom'
      ? ['temp', 'co2', 'light', 'occupancy', 'humidity']
      : ['temp', 'humidity', 'soil', 'light', 'co2', 'tank'];

  const availableActuators: ActuatorKind[] =
    scenario === 'classroom'
      ? ['fan', 'heater', 'lamp', 'curtain']
      : ['fan', 'pump', 'heater', 'lamp', 'curtain'];

  const ruleConflicts = conflicts(rules);
  const arduinoCode = toArduinoLike(rules);

  const addRule = () => {
    const id = `r-${rules.length + 1}-${Math.round(value)}`;
    const next: Rule = {
      id,
      sensor,
      op,
      value,
      value2: op === 'between' ? value2 : undefined,
      from: useWindow ? fromHr * 60 : undefined,
      to: useWindow ? toHr * 60 : undefined,
      actuator,
      action,
      hysteresis: hysteresis > 0 ? hysteresis : undefined,
    };
    onChangeRules([...rules, next]);
  };

  const toggleFault = (kind: SensorFault['kind'], targetSensor: SensorKind) => {
    const exists = faults.some((f) => f.kind === kind && f.sensor === targetSensor);
    if (exists) {
      onChangeFaults(faults.filter((f) => !(f.kind === kind && f.sensor === targetSensor)));
    } else {
      onChangeFaults([
        ...faults,
        {
          sensor: targetSensor,
          kind,
          startMin: 660,
          endMin: 960,
          stuckValue: targetSensor === 'temp' ? 21 : 50,
        },
      ]);
    }
  };

  return (
    <div className="space-y-4">
      <LabPanel title="باني قواعد التحكّم (Rule Builder)">
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label htmlFor="iot-sensor" className="mb-1 block text-[11px] font-bold text-muted-foreground">إذا كان الحسّاس</label>
              <select
                id="iot-sensor"
                value={sensor}
                onChange={(e) => {
                  const s = e.target.value as SensorKind;
                  setSensor(s);
                  setValue(Math.round((SENSOR_META[s].min + SENSOR_META[s].max) / 2));
                }}
                className="w-full rounded-xl border border-border bg-background px-2 py-1.5 text-xs font-bold text-foreground"
              >
                {availableSensors.map((s) => (
                  <option key={s} value={s}>{SENSOR_META[s].label}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="iot-op" className="mb-1 block text-[11px] font-bold text-muted-foreground">الشرط</label>
              <select
                id="iot-op"
                value={op}
                onChange={(e) => setOp(e.target.value as RuleOp)}
                className="w-full rounded-xl border border-border bg-background px-2 py-1.5 text-xs font-bold text-foreground"
              >
                <option value=">">أكبر من (&gt;)</option>
                <option value="<">أقل من (&lt;)</option>
                <option value="between">بين قيمتين</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label htmlFor="iot-val1" className="mb-1 block text-[11px] font-bold text-muted-foreground">
                القيمة ({SENSOR_META[sensor].unit})
              </label>
              <NumberInput
                id="iot-val1"
                dir="ltr"
                value={value}
                step={SENSOR_META[sensor].step}
                onNumber={(n) => setValue(n)}
                className="w-full rounded-xl border border-border bg-background px-2.5 py-1.5 font-mono text-xs text-foreground"
              />
            </div>
            {op === 'between' ? (
              <div>
                <label htmlFor="iot-val2" className="mb-1 block text-[11px] font-bold text-muted-foreground">
                  إلى ({SENSOR_META[sensor].unit})
                </label>
                <NumberInput
                  id="iot-val2"
                  dir="ltr"
                  value={value2}
                  step={SENSOR_META[sensor].step}
                  onNumber={(n) => setValue2(n)}
                  className="w-full rounded-xl border border-border bg-background px-2.5 py-1.5 font-mono text-xs text-foreground"
                />
              </div>
            ) : (
              <div>
                <label htmlFor="iot-hyst" className="mb-1 block text-[11px] font-bold text-muted-foreground">
                  هامش التباطؤ (Hysteresis)
                </label>
                <NumberInput
                  id="iot-hyst"
                  dir="ltr"
                  min={0}
                  max={200}
                  value={hysteresis}
                  onNumber={(n) => setHysteresis(Math.max(0, n))}
                  className="w-full rounded-xl border border-border bg-background px-2.5 py-1.5 font-mono text-xs text-foreground"
                />
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label htmlFor="iot-action" className="mb-1 block text-[11px] font-bold text-muted-foreground">الإجراء</label>
              <select
                id="iot-action"
                value={action}
                onChange={(e) => setAction(e.target.value as 'on' | 'off')}
                className="w-full rounded-xl border border-border bg-background px-2 py-1.5 text-xs font-bold text-foreground"
              >
                <option value="on">فشغّل (ON)</option>
                <option value="off">فأوقف (OFF)</option>
              </select>
            </div>
            <div>
              <label htmlFor="iot-act" className="mb-1 block text-[11px] font-bold text-muted-foreground">المشغّل (Actuator)</label>
              <select
                id="iot-act"
                value={actuator}
                onChange={(e) => setActuator(e.target.value as ActuatorKind)}
                className="w-full rounded-xl border border-border bg-background px-2 py-1.5 text-xs font-bold text-foreground"
              >
                {availableActuators.map((a) => (
                  <option key={a} value={a}>{ACTUATOR_META[a].label}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-2 rounded-xl border border-border bg-background p-2.5">
            <label className="flex items-center gap-2 text-xs font-bold text-foreground">
              <input
                type="checkbox"
                checked={useWindow}
                onChange={(e) => setUseWindow(e.target.checked)}
                className="h-4 w-4 accent-primary"
              />
              تقييد بنافذة زمنية (Time Window)
            </label>
            {useWindow && (
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label htmlFor="iot-from" className="block text-[10px] font-bold text-muted-foreground">من الساعة (0–24)</label>
                  <NumberInput id="iot-from"  dir="ltr" min={0} max={24} value={fromHr} onNumber={(n) => setFromHr(Math.max(0, Math.min(24, n)))} className="w-full rounded-lg border border-border bg-card px-2 py-1 font-mono text-xs" />
                </div>
                <div>
                  <label htmlFor="iot-to" className="block text-[10px] font-bold text-muted-foreground">إلى الساعة (0–24)</label>
                  <NumberInput id="iot-to"  dir="ltr" min={0} max={24} value={toHr} onNumber={(n) => setToHr(Math.max(0, Math.min(24, n)))} className="w-full rounded-lg border border-border bg-card px-2 py-1 font-mono text-xs" />
                </div>
              </div>
            )}
          </div>

          <Button type="button" size="sm" onClick={addRule} className="w-full gap-1.5">
            <Plus className="h-4 w-4" /> أضف القاعدة
          </Button>
        </div>

        {/* Active rules list */}
        <div className="mt-4 space-y-2 border-t border-border pt-3">
          <div className="flex items-center justify-between text-xs font-black text-foreground">
            <span>القواعد الفعّالة ({rules.length})</span>
            <Button type="button" size="sm" variant="outline" onClick={() => setShowCode((s) => !s)} className="gap-1 text-[11px]">
              <Code2 className="h-3.5 w-3.5" /> {showCode ? 'إخفاء الشيفرة' : 'شيفرة Arduino'}
            </Button>
          </div>

          {rules.length === 0 ? (
            <p className="text-xs text-muted-foreground">لا توجد قواعد بعد؛ أضف قاعدة أعلاه للتحكّم بالنظام.</p>
          ) : (
            <ul className="space-y-1.5">
              {rules.map((r, idx) => (
                <li key={r.id} className="flex items-start justify-between gap-2 rounded-xl border border-border bg-background p-2.5 text-xs">
                  <span className="font-bold leading-relaxed text-foreground">
                    {idx + 1}. {describeRuleArabic(r)}
                  </span>
                  <button
                    type="button"
                    onClick={() => onChangeRules(rules.filter((x) => x.id !== r.id))}
                    aria-label={`حذف القاعدة ${idx + 1}`}
                    className="shrink-0 rounded p-1 text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}

          {ruleConflicts.length > 0 && (
            <div className="space-y-1.5 rounded-2xl border border-warning/50 bg-warning/10 p-2.5 text-xs text-foreground" aria-live="polite">
              <div className="flex items-center gap-1.5 font-black text-warning">
                <AlertTriangle className="h-4 w-4 shrink-0" /> تنبيه تعارض قواعد ({ruleConflicts.length})
              </div>
              {ruleConflicts.map((c, idx) => (
                <p key={idx} className="leading-relaxed">{c.message}</p>
              ))}
            </div>
          )}

          {showCode && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-muted-foreground">شيفرة متحكّم مقروءة (Arduino-like)</span>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="gap-1 text-[11px]"
                  onClick={() => {
                    navigator.clipboard?.writeText(arduinoCode).then(() => {
                      setCopied(true);
                      window.setTimeout(() => setCopied(false), 1800);
                    }, () => {});
                  }}
                >
                  <Copy className="h-3 w-3" /> {copied ? 'تم النسخ' : 'نسخ'}
                </Button>
              </div>
              <pre
                dir="ltr"
                className="max-h-[220px] overflow-auto rounded-xl border border-border bg-background p-3 font-mono text-[11px] leading-relaxed text-foreground"
              >
                {arduinoCode}
              </pre>
            </div>
          )}
        </div>
      </LabPanel>

      {/* Sensor Faults Simulation */}
      <LabPanel title="أعطال الحسّاسات (Fault Injection)">
        <div className="space-y-2.5">
          <p className="text-xs leading-relaxed text-muted-foreground">
            جرّب حقن عطل في حسّاس الحرارة بين 11:00 و16:00 لترى كيف تتأثر القواعد وكيف تحمي النظام بالنسخ الاحتياطي أو هامش التباطؤ.
          </p>
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { kind: 'stuck', label: 'قراءة متجمّدة (Stuck)' },
                { kind: 'noise', label: 'ضوضاء عالية (Noise)' },
                { kind: 'disconnected', label: 'انقطاع الاتصال (Lost)' },
              ] as const
            ).map((item) => {
              const active = faults.some((f) => f.kind === item.kind && f.sensor === 'temp');
              return (
                <Button
                  key={item.kind}
                  type="button"
                  size="sm"
                  variant={active ? 'destructive' : 'outline'}
                  onClick={() => toggleFault(item.kind, 'temp')}
                  className="gap-1 text-xs"
                >
                  <ShieldAlert className="h-3.5 w-3.5" /> {item.label}
                </Button>
              );
            })}
          </div>
          {faults.length > 0 && (
            <p className="text-[11px] leading-relaxed text-muted-foreground">
              نصيحة هندسية: للتغلب على الضوضاء أضف هامش تباطؤ (Hysteresis)؛ وللتغلب على انقطاع حسّاس الحرارة أضف قاعدة احتياطية تعتمد على الإضاءة أو النافذة الزمنية.
            </p>
          )}
        </div>
      </LabPanel>
    </div>
  );
};
