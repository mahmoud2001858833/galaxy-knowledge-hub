/**
 * محاكي إنترنت الأشياء (IoT Simulator): نموذج فيزيائي من الدرجة الأولى للبيت الزراعي الذكي والصف الذكي.
 * منطق صرف بلا React وبلا استيراد من @/ ليقبل الاختبار المستقل.
 */

export type WeatherKind = 'winter' | 'spring' | 'summer' | 'khamsin';
export type ScenarioKind = 'greenhouse' | 'classroom';
export type SensorKind = 'temp' | 'humidity' | 'soil' | 'light' | 'co2' | 'tank' | 'occupancy';
export type ActuatorKind = 'fan' | 'pump' | 'heater' | 'lamp' | 'curtain';
export type RuleOp = '>' | '<' | 'between';

export interface Rule {
  id: string;
  sensor: SensorKind;
  op: RuleOp;
  value: number;
  value2?: number;
  from?: number; // minutes from 00:00 (0..1440)
  to?: number;   // minutes from 00:00 (0..1440)
  actuator: ActuatorKind;
  action: 'on' | 'off';
  hysteresis?: number;
}

export interface SensorFault {
  sensor: SensorKind;
  kind: 'stuck' | 'noise' | 'disconnected';
  startMin?: number;
  endMin?: number;
  stuckValue?: number;
}

export interface SimSample {
  t: number;
  temp: number;
  humidity: number;
  soil: number;
  light: number;
  co2: number;
  tank: number;
  occupancy: number;
  fan: boolean;
  pump: boolean;
  heater: boolean;
  lamp: boolean;
  curtain: boolean;
  power: number;
}

export interface SimAlert {
  t: number;
  level: 'warning' | 'error';
  message: string;
}

export interface SimScore {
  comfort: number;
  water: number;
  energy: number;
  total: number;
}

export interface SimSummary {
  minTemp: number;
  maxTemp: number;
  minSoil: number;
  maxCo2: number;
  minOccupiedLight: number;
  minDayLight: number;
  lampOnAtNight: boolean;
  waterUsedPct: number;
  finalTank: number;
  energyKwh: number;
}

export interface SimResult {
  samples: SimSample[];
  score: SimScore;
  alerts: SimAlert[];
  summary: SimSummary;
}

export interface SimulateOptions {
  rules: readonly Rule[];
  weather: WeatherKind;
  minutes?: number;
  step?: number;
  seed?: number;
  faults?: readonly SensorFault[];
  scenario?: ScenarioKind;
}

export const WEATHER_LABELS: Record<WeatherKind, { label: string; desc: string }> = {
  winter: { label: 'شتوي', desc: 'بارد (4–13 °م) وشمس ضعيفة' },
  spring: { label: 'ربيعي', desc: 'معتدل (12–24 °م) وشمس متوازنة' },
  summer: { label: 'صيفي', desc: 'حار وجاف (21–36 °م) وشمس قوية' },
  khamsin: { label: 'خماسيني', desc: 'شديد الحرارة والجفاف (23–41 °م) مع رياح جافة' },
};

export const SENSOR_META: Record<SensorKind, { label: string; unit: string; min: number; max: number; step: number }> = {
  temp: { label: 'الحرارة', unit: '°م', min: 0, max: 50, step: 1 },
  humidity: { label: 'الرطوبة', unit: '%', min: 5, max: 95, step: 5 },
  soil: { label: 'رطوبة التربة', unit: '%', min: 0, max: 100, step: 5 },
  light: { label: 'الإضاءة', unit: 'لكس', min: 0, max: 1000, step: 50 },
  co2: { label: 'ثاني أكسيد الكربون', unit: 'ppm', min: 350, max: 2000, step: 50 },
  tank: { label: 'خزان الماء', unit: '%', min: 0, max: 100, step: 5 },
  occupancy: { label: 'عدد الطلبة', unit: 'طالب', min: 0, max: 35, step: 1 },
};

export const ACTUATOR_META: Record<ActuatorKind, { label: string; en: string; watts: number }> = {
  fan: { label: 'المروحة', en: 'Fan', watts: 150 },
  pump: { label: 'مضخة الري', en: 'Water Pump', watts: 200 },
  heater: { label: 'المدفأة', en: 'Heater', watts: 520 },
  lamp: { label: 'المصباح', en: 'Grow Lamp', watts: 180 },
  curtain: { label: 'الستارة الواقية', en: 'Shade Curtain', watts: 25 },
};

function seededRng(seed: number): () => number {
  let state = (Math.floor(seed) >>> 0) || 1;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function inTimeWindow(t: number, from?: number, to?: number): boolean {
  if (from === undefined && to === undefined) return true;
  const f = from ?? 0;
  const e = to ?? 1440;
  const modT = ((t % 1440) + 1440) % 1440;
  if (f <= e) return modT >= f && modT <= e;
  return modT >= f || modT <= e;
}

function ambientAt(weather: WeatherKind, t: number) {
  const hour = (t % 1440) / 60;
  // Peak temperature around 14:30, minimum around 04:30
  const tempWave = Math.sin(((hour - 8.5) / 24) * Math.PI * 2);
  // Sunlight from 06:00 to 18:30
  const sunWave = hour >= 6 && hour <= 18.5 ? Math.sin(((hour - 6) / 12.5) * Math.PI) : 0;

  const profiles: Record<
    WeatherKind,
    { tMin: number; tMax: number; humBase: number; humSwing: number; sunPeak: number; evapFactor: number }
  > = {
    winter: { tMin: 5, tMax: 13, humBase: 72, humSwing: 10, sunPeak: 420, evapFactor: 0.5 },
    spring: { tMin: 14, tMax: 24, humBase: 55, humSwing: 12, sunPeak: 800, evapFactor: 1.0 },
    summer: { tMin: 21, tMax: 36, humBase: 36, humSwing: 10, sunPeak: 960, evapFactor: 1.45 },
    khamsin: { tMin: 22, tMax: 39, humBase: 22, humSwing: 8, sunPeak: 880, evapFactor: 1.7 },
  };

  const p = profiles[weather];
  const tMid = (p.tMin + p.tMax) / 2;
  const tAmp = (p.tMax - p.tMin) / 2;
  const ambTemp = tMid + tAmp * tempWave;
  const ambHum = clamp(p.humBase - p.humSwing * tempWave, 10, 95);
  const sunLux = Math.max(0, p.sunPeak * sunWave);
  return { ambTemp, ambHum, sunLux, evapFactor: p.evapFactor };
}

function classroomOccupancyAt(t: number): number {
  const hour = (t % 1440) / 60;
  if (hour >= 8 && hour < 10.5) return 28;
  if (hour >= 10.5 && hour < 11) return 6; // break
  if (hour >= 11 && hour < 14.5) return 26;
  return 0;
}

function evalRuleCondition(
  rule: Rule,
  reading: number,
  wasTriggered: boolean,
): boolean {
  if (!Number.isFinite(reading)) return false;
  const h = Math.max(0, rule.hysteresis ?? 0);
  if (rule.op === '>') {
    return wasTriggered ? reading > rule.value - h : reading > rule.value;
  }
  if (rule.op === '<') {
    return wasTriggered ? reading < rule.value + h : reading < rule.value;
  }
  // between
  const lo = Math.min(rule.value, rule.value2 ?? rule.value);
  const hi = Math.max(rule.value, rule.value2 ?? rule.value);
  return wasTriggered
    ? reading >= lo - h && reading <= hi + h
    : reading >= lo && reading <= hi;
}

/** تشغيل محاكاة يوم كامل (أو أي مدة) وإرجاع العينات والنتيجة والتنبيهات. */
export function simulate({
  rules,
  weather,
  minutes = 1440,
  step = 5,
  seed = 1,
  faults = [],
  scenario = 'greenhouse',
}: SimulateOptions): SimResult {
  const stepSafe = Math.max(1, Math.min(60, Math.round(step)));
  const totalMin = Math.max(stepSafe, Math.min(2880, Math.round(minutes)));
  const dtHr = stepSafe / 60;
  const rand = seededRng(seed);

  // Initial physical state (indoor space starts already climate-managed at midnight)
  const initAmb = ambientAt(weather, 0);
  let temp = scenario === 'classroom' ? clamp(initAmb.ambTemp + 6, 18.5, 24) : clamp(initAmb.ambTemp + 6, 18.5, 24);
  let humidity = clamp(initAmb.ambHum + 6, 20, 85);
  let soil = 62;
  let co2 = 430;
  let tank = 100;

  let fan = false;
  let pump = false;
  let heater = false;
  let lamp = false;
  let curtain = false;

  const prevRuleActive = new Map<string, boolean>();
  const stuckCache = new Map<string, number>();
  const samples: SimSample[] = [];
  const alerts: SimAlert[] = [];
  const alertedTags = new Set<string>();

  const pushAlertOnce = (tag: string, t: number, level: 'warning' | 'error', message: string) => {
    if (alertedTags.has(tag)) return;
    alertedTags.add(tag);
    alerts.push({ t, level, message });
  };

  let comfortHits = 0;
  let comfortChecks = 0;
  let totalEnergyWh = 0;
  let minTemp = Infinity;
  let maxTemp = -Infinity;
  let minSoil = Infinity;
  let maxCo2 = -Infinity;
  let minOccupiedLight = Infinity;
  let minDayLight = Infinity;
  let lampOnAtNight = false;

  for (let t = 0; t <= totalMin; t += stepSafe) {
    const amb = ambientAt(weather, t);
    const occupancy = scenario === 'classroom' ? classroomOccupancyAt(t) : 0;
    // Daylight photocell reads natural light before artificial lamp to avoid self-triggering flicker
    const ambientLightSensor = clamp(amb.sunLux, 0, 1000);

    // True sensor readings
    const trueReadings: Record<SensorKind, number> = {
      temp,
      humidity,
      soil,
      light: ambientLightSensor,
      co2,
      tank,
      occupancy,
    };

    // Apply active sensor faults to observed readings
    const observed: Record<SensorKind, number> = { ...trueReadings };
    for (const f of faults) {
      const fStart = f.startMin ?? 0;
      const fEnd = f.endMin ?? totalMin;
      if (t >= fStart && t <= fEnd) {
        if (f.kind === 'disconnected') {
          observed[f.sensor] = Number.NaN;
          pushAlertOnce(
            `fault-disc-${f.sensor}`,
            t,
            'error',
            `انقطع الاتصال بحسّاس ${SENSOR_META[f.sensor].label} عند الدقيقة ${t}.`,
          );
        } else if (f.kind === 'stuck') {
          const cacheKey = `${f.sensor}-${fStart}`;
          if (!stuckCache.has(cacheKey)) {
            stuckCache.set(cacheKey, f.stuckValue ?? trueReadings[f.sensor]);
          }
          observed[f.sensor] = stuckCache.get(cacheKey)!;
          pushAlertOnce(
            `fault-stuck-${f.sensor}`,
            t,
            'warning',
            `تجمّدت قراءة حسّاس ${SENSOR_META[f.sensor].label} على قيمة ثابتة.`,
          );
        } else if (f.kind === 'noise') {
          const span = (SENSOR_META[f.sensor].max - SENSOR_META[f.sensor].min) * 0.14;
          observed[f.sensor] = trueReadings[f.sensor] + (rand() - 0.5) * 2 * span;
          pushAlertOnce(
            `fault-noise-${f.sensor}`,
            t,
            'warning',
            `توجد ضوضاء عالية في إشارة حسّاس ${SENSOR_META[f.sensor].label}؛ أضف هامش تباطؤ (Hysteresis).`,
          );
        }
      }
    }

    // Evaluate rules to set desired actuators (default off unless turned on by a matching rule)
    const desired: Record<ActuatorKind, boolean> = {
      fan: false,
      pump: false,
      heater: false,
      lamp: false,
      curtain: false,
    };

    for (const rule of rules) {
      const inWin = inTimeWindow(t, rule.from, rule.to);
      const wasOn = prevRuleActive.get(rule.id) ?? false;
      const triggered = inWin && evalRuleCondition(rule, observed[rule.sensor], wasOn);
      prevRuleActive.set(rule.id, triggered);
      if (triggered) {
        desired[rule.actuator] = rule.action === 'on';
      }
    }

    fan = desired.fan;
    pump = desired.pump && tank > 0 && scenario === 'greenhouse';
    heater = desired.heater;
    lamp = desired.lamp;
    curtain = desired.curtain;

    // Instantaneous indoor light after updating curtain & lamp
    const sunThroughRoof = amb.sunLux * (curtain ? 0.3 : 1);
    const lampLux = lamp ? 420 : 0;
    const light = clamp(sunThroughRoof + lampLux, 0, 1000);

    if (desired.pump && tank <= 0 && scenario === 'greenhouse') {
      pushAlertOnce('tank-empty', t, 'error', 'فرغ خزان الماء تماما وتعذّر تشغيل الري.');
    }

    const power =
      12 + // controller + gateway base load
      (fan ? ACTUATOR_META.fan.watts : 0) +
      (pump ? ACTUATOR_META.pump.watts : 0) +
      (heater ? ACTUATOR_META.heater.watts : 0) +
      (lamp ? ACTUATOR_META.lamp.watts : 0) +
      (curtain ? ACTUATOR_META.curtain.watts : 0);

    samples.push({
      t,
      temp: +temp.toFixed(2),
      humidity: +humidity.toFixed(1),
      soil: +soil.toFixed(1),
      light: Math.round(light),
      co2: Math.round(co2),
      tank: +tank.toFixed(1),
      occupancy,
      fan,
      pump,
      heater,
      lamp,
      curtain,
      power,
    });

    // Track summary & comfort metrics
    if (temp < minTemp) minTemp = temp;
    if (temp > maxTemp) maxTemp = temp;
    if (soil < minSoil) minSoil = soil;
    if (co2 > maxCo2) maxCo2 = co2;

    const hour = (t % 1440) / 60;
    if (hour >= 8 && hour <= 17) {
      if (light < minDayLight) minDayLight = light;
    }
    if ((hour >= 20 || hour < 5) && lamp) {
      lampOnAtNight = true;
    }

    if (scenario === 'greenhouse') {
      comfortChecks += 1;
      const tempOk = temp >= 18 && temp <= 28;
      const soilOk = soil >= 35 && soil <= 85;
      const lightOk = hour < 8 || hour > 17 || light >= 240;
      if (tempOk && soilOk && lightOk) comfortHits += 1;
    } else {
      if (occupancy > 0) {
        comfortChecks += 1;
        if (light < minOccupiedLight) minOccupiedLight = light;
        const tempOk = temp >= 18 && temp <= 26;
        const co2Ok = co2 <= 950;
        const lightOk = light >= 320;
        if (tempOk && co2Ok && lightOk) comfortHits += 1;
      }
    }

    if (t < totalMin) {
      totalEnergyWh += power * dtHr;

      // Advance physical state (first-order stable dynamics)
      const solarHeat = (sunThroughRoof / 1000) * (scenario === 'greenhouse' ? 11 : 4.5);
      const eqTemp = amb.ambTemp + solarHeat;
      const kEnv = scenario === 'greenhouse' ? 0.55 : 0.32;

      let dTemp = (eqTemp - temp) * kEnv;
      // Evaporative cooling pad / active ventilation
      if (fan) {
        const cooledTarget = scenario === 'greenhouse' ? Math.min(amb.ambTemp - (weather === 'khamsin' || weather === 'summer' ? 12 : 3), 22) : Math.min(amb.ambTemp, 21.5);
        dTemp += (cooledTarget - temp) * 1.9;
      }
      if (heater) dTemp += 11.0;
      if (pump) dTemp -= 2.0;
      if (scenario === 'classroom') dTemp += occupancy * 0.04;
      temp = clamp(temp + dTemp * dtHr, -5, 55);

      let dHum = (amb.ambHum - humidity) * 0.45;
      if (pump) dHum += 12;
      if (fan) dHum += (amb.ambHum + (weather === 'khamsin' ? 14 : 0) - humidity) * 0.6;
      if (heater) dHum -= 5;
      humidity = clamp(humidity + dHum * dtHr, 8, 96);

      if (scenario === 'greenhouse') {
        const evap = Math.max(0.4, (temp - 8) * 0.14 * amb.evapFactor * (1 - humidity / 140));
        const dSoil = (pump ? 28 : 0) - evap;
        soil = clamp(soil + dSoil * dtHr, 0, 100);
        if (pump) {
          tank = clamp(tank - 9.5 * dtHr, 0, 100);
        }
      }

      // CO2 dynamics
      let dCo2 = (420 - co2) * (fan ? 2.4 : 0.25);
      if (scenario === 'classroom') {
        dCo2 += occupancy * 14.5;
      } else {
        // Greenhouse plants consume CO2 in light, respire gently in dark
        dCo2 += light > 220 ? -25 : 18;
      }
      co2 = clamp(co2 + dCo2 * dtHr, 350, 2200);

      if (temp > 34) {
        pushAlertOnce('high-temp', t, 'warning', `ارتفعت الحرارة إلى ${temp.toFixed(1)} °م (إجهاد حراري).`);
      }
      if (temp < 12) {
        pushAlertOnce('low-temp', t, 'warning', `انخفضت الحرارة إلى ${temp.toFixed(1)} °م (خطر صقيع/برودة).`);
      }
      if (scenario === 'greenhouse' && soil < 25) {
        pushAlertOnce('dry-soil', t, 'warning', `انخفضت رطوبة التربة إلى ${soil.toFixed(0)}%.`);
      }
      if (scenario === 'classroom' && co2 > 1100) {
        pushAlertOnce('high-co2', t, 'warning', `تجاوز ثاني أكسيد الكربون ${Math.round(co2)} ppm في الصف.`);
      }
    }
  }

  const waterUsedPct = +(100 - tank).toFixed(1);
  const energyKwh = +(totalEnergyWh / 1000).toFixed(2);
  const comfortScore = comfortChecks > 0 ? Math.round((comfortHits / comfortChecks) * 100) : 100;
  const waterScore = scenario === 'classroom' ? 100 : Math.round(clamp(100 - waterUsedPct * 1.2, 0, 100));
  const energyScore = Math.round(clamp(100 - energyKwh * 7.5, 0, 100));
  const totalScore =
    scenario === 'classroom'
      ? Math.round(comfortScore * 0.65 + energyScore * 0.35)
      : Math.round(comfortScore * 0.55 + waterScore * 0.2 + energyScore * 0.25);

  return {
    samples,
    score: {
      comfort: comfortScore,
      water: waterScore,
      energy: energyScore,
      total: totalScore,
    },
    alerts,
    summary: {
      minTemp: +minTemp.toFixed(1),
      maxTemp: +maxTemp.toFixed(1),
      minSoil: +minSoil.toFixed(1),
      maxCo2: Math.round(maxCo2),
      minOccupiedLight: Number.isFinite(minOccupiedLight) ? Math.round(minOccupiedLight) : 0,
      minDayLight: Number.isFinite(minDayLight) ? Math.round(minDayLight) : 0,
      lampOnAtNight,
      waterUsedPct,
      finalTank: +tank.toFixed(1),
      energyKwh,
    },
  };
}

export interface RuleConflict {
  ruleA: string;
  ruleB: string;
  actuator: ActuatorKind;
  message: string;
}

function timeWindowsOverlap(a: Rule, b: Rule): boolean {
  const aFrom = a.from ?? 0;
  const aTo = a.to ?? 1440;
  const bFrom = b.from ?? 0;
  const bTo = b.to ?? 1440;
  if (aFrom <= aTo && bFrom <= bTo) {
    return Math.max(aFrom, bFrom) <= Math.min(aTo, bTo);
  }
  return true;
}

function sensorRangesOverlap(a: Rule, b: Rule): boolean {
  if (a.sensor !== b.sensor) return true; // Different sensors can be simultaneously true
  const rangeOf = (r: Rule): [number, number] => {
    if (r.op === '>') return [r.value, Infinity];
    if (r.op === '<') return [-Infinity, r.value];
    return [Math.min(r.value, r.value2 ?? r.value), Math.max(r.value, r.value2 ?? r.value)];
  };
  const [aLo, aHi] = rangeOf(a);
  const [bLo, bHi] = rangeOf(b);
  return Math.max(aLo, bLo) < Math.min(aHi, bHi);
}

/** كشف التعارضات بين قواعد تدفع المشغّل نفسه في اتجاهين متعاكسين (تشغيل وإيقاف). */
export function conflicts(rules: readonly Rule[]): RuleConflict[] {
  const found: RuleConflict[] = [];
  for (let i = 0; i < rules.length; i++) {
    for (let j = i + 1; j < rules.length; j++) {
      const a = rules[i];
      const b = rules[j];
      if (a.actuator !== b.actuator) continue;
      if (a.action === b.action) continue;
      if (!timeWindowsOverlap(a, b)) continue;
      if (!sensorRangesOverlap(a, b)) continue;
      found.push({
        ruleA: a.id,
        ruleB: b.id,
        actuator: a.actuator,
        message: `تعارض على «${ACTUATOR_META[a.actuator].label}»: القاعدة ${i + 1} تأمر بـ${a.action === 'on' ? 'التشغيل' : 'الإيقاف'} بينما القاعدة ${j + 1} تأمر بالعكس في نطاق متداخل.`,
      });
    }
  }
  return found;
}

export function formatMinutes(m: number): string {
  const safe = ((Math.round(m) % 1440) + 1440) % 1440;
  const hh = String(Math.floor(safe / 60)).padStart(2, '0');
  const mm = String(safe % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function describeRuleArabic(rule: Rule): string {
  const s = SENSOR_META[rule.sensor];
  const act = ACTUATOR_META[rule.actuator];
  let cond = '';
  if (rule.op === '>') cond = `أكبر من ${rule.value} ${s.unit}`;
  else if (rule.op === '<') cond = `أقل من ${rule.value} ${s.unit}`;
  else cond = `بين ${rule.value} و${rule.value2 ?? rule.value} ${s.unit}`;

  const timePart =
    rule.from !== undefined || rule.to !== undefined
      ? ` (من ${formatMinutes(rule.from ?? 0)} إلى ${formatMinutes(rule.to ?? 1440)})`
      : '';
  const hystPart = rule.hysteresis ? ` بهامش ${rule.hysteresis}` : '';
  const verb = rule.action === 'on' ? 'فشغّل' : 'فأوقف';
  return `إذا كانت ${s.label} ${cond}${timePart}${hystPart} ${verb} ${act.label}`;
}

/** تحويل القواعد إلى شيفرة مقروءة شبيهة بـ Arduino C++. */
export function toArduinoLike(rules: readonly Rule[]): string {
  const sensorVar: Record<SensorKind, string> = {
    temp: 'tempC',
    humidity: 'humidityPct',
    soil: 'soilPct',
    light: 'lightLux',
    co2: 'co2Ppm',
    tank: 'tankPct',
    occupancy: 'studentsCount',
  };
  const pinName: Record<ActuatorKind, string> = {
    fan: 'PIN_FAN',
    pump: 'PIN_PUMP',
    heater: 'PIN_HEATER',
    lamp: 'PIN_LAMP',
    curtain: 'PIN_CURTAIN',
  };

  const lines: string[] = [
    '// Smart Controller Sketch (Arduino-like C++)',
    'const int PIN_FAN = 2, PIN_PUMP = 3, PIN_HEATER = 4, PIN_LAMP = 5, PIN_CURTAIN = 6;',
    '',
    'void setup() {',
    '  pinMode(PIN_FAN, OUTPUT); pinMode(PIN_PUMP, OUTPUT);',
    '  pinMode(PIN_HEATER, OUTPUT); pinMode(PIN_LAMP, OUTPUT); pinMode(PIN_CURTAIN, OUTPUT);',
    '}',
    '',
    'void loop() {',
    '  float tempC = readTemp(); float humidityPct = readHumidity();',
    '  float soilPct = readSoil(); int lightLux = readLight();',
    '  int co2Ppm = readCO2(); float tankPct = readTank(); int studentsCount = readOccupancy();',
    '  int nowMin = readClockMinutes();',
    '',
    '  bool fanOn = false, pumpOn = false, heaterOn = false, lampOn = false, curtainOn = false;',
    '',
  ];

  const stateVar: Record<ActuatorKind, string> = {
    fan: 'fanOn',
    pump: 'pumpOn',
    heater: 'heaterOn',
    lamp: 'lampOn',
    curtain: 'curtainOn',
  };

  rules.forEach((r, idx) => {
    const v = sensorVar[r.sensor];
    let expr =
      r.op === '>'
        ? `${v} > ${r.value}`
        : r.op === '<'
          ? `${v} < ${r.value}`
          : `(${v} >= ${Math.min(r.value, r.value2 ?? r.value)} && ${v} <= ${Math.max(r.value, r.value2 ?? r.value)})`;

    if (r.from !== undefined || r.to !== undefined) {
      const f = r.from ?? 0;
      const e = r.to ?? 1440;
      const tExpr = f <= e ? `(nowMin >= ${f} && nowMin <= ${e})` : `(nowMin >= ${f} || nowMin <= ${e})`;
      expr = `${tExpr} && ${expr}`;
    }

    const hystNote = r.hysteresis ? ` // hysteresis = ${r.hysteresis}` : '';
    lines.push(`  // Rule ${idx + 1}${hystNote}`);
    lines.push(`  if (${expr}) {`);
    lines.push(`    ${stateVar[r.actuator]} = ${r.action === 'on' ? 'true' : 'false'};`);
    lines.push('  }');
  });

  lines.push('');
  for (const act of ['fan', 'pump', 'heater', 'lamp', 'curtain'] as ActuatorKind[]) {
    lines.push(`  digitalWrite(${pinName[act]}, ${stateVar[act]} ? HIGH : LOW);`);
  }
  lines.push('  delay(5000);');
  lines.push('}');
  return lines.join('\n');
}

/** مطابقة مواضيع MQTT مع المحارف البديلة + (مستوى واحد) و# (عدة مستويات). */
export function topicMatches(filter: string, topic: string): boolean {
  if (!filter || !topic) return false;
  // MQTT spec: wildcards do not match $-prefixed system topics at root
  if (topic.startsWith('$') && (filter.startsWith('#') || filter.startsWith('+'))) return false;

  const fParts = filter.split('/');
  const tParts = topic.split('/');

  for (let i = 0; i < fParts.length; i++) {
    const f = fParts[i];
    if (f === '#') {
      // '#' must be the last level
      return i === fParts.length - 1;
    }
    if (f.includes('#')) return false;
    if (f !== '+' && f.includes('+')) return false;

    if (i >= tParts.length) {
      // Check trailing /# match for parent topic e.g. 'a/b/#' matching 'a/b'
      return false;
    }
    if (f === '+') continue;
    if (f !== tParts[i]) return false;
  }

  // Handle 'a/b/#' matching 'a/b'
  if (fParts.length === tParts.length + 1 && fParts[fParts.length - 1] === '#') {
    return true;
  }

  return fParts.length === tParts.length;
}

export interface IotMission {
  id: string;
  title: string;
  goal: string;
  hint: string;
  scenario: ScenarioKind;
  weather: WeatherKind;
  faults?: SensorFault[];
  solution: Rule[];
  check: (res: SimResult) => { passed: boolean; checks: { label: string; ok: boolean }[] };
}

export const IOT_MISSIONS: readonly IotMission[] = [
  {
    id: 'm1-khamsin',
    title: '1. تحدي يوم خماسيني',
    goal: 'حافظ على الحرارة بين 18 و28 °م في يوم خماسيني باستهلاك أقل من 40% من الماء.',
    hint: 'استخدم الستارة الواقية عند اشتداد الإضاءة، وشغّل المروحة عندما تتجاوز الحرارة 25 °م، واروِ التربة فقط إذا انخفضت عن 38%.',
    scenario: 'greenhouse',
    weather: 'khamsin',
    solution: [
      { id: 's1-1', sensor: 'light', op: '>', value: 350, actuator: 'curtain', action: 'on', hysteresis: 40 },
      { id: 's1-2', sensor: 'temp', op: '>', value: 25, actuator: 'fan', action: 'on', hysteresis: 2 },
      { id: 's1-3', sensor: 'soil', op: '<', value: 38, actuator: 'pump', action: 'on', hysteresis: 8 },
    ],
    check: (res) => {
      const c1 = res.summary.minTemp >= 18;
      const c2 = res.summary.maxTemp <= 28;
      const c3 = res.summary.waterUsedPct <= 40;
      return {
        passed: c1 && c2 && c3,
        checks: [
          { label: `أدنى حرارة ≥ 18 °م (الحالي: ${res.summary.minTemp})`, ok: c1 },
          { label: `أعلى حرارة ≤ 28 °م (الحالي: ${res.summary.maxTemp})`, ok: c2 },
          { label: `الماء المستهلك ≤ 40% (الحالي: ${res.summary.waterUsedPct}%)`, ok: c3 },
        ],
      };
    },
  },
  {
    id: 'm2-winter-warm',
    title: '2. حماية الشتاء بأقل طاقة',
    goal: 'أبقِ الحرارة فوق 18 °م في يوم شتوي دون أن يتجاوز استهلاك الطاقة 9 ك.و.س.',
    hint: 'شغّل المدفأة فقط عندما تهبط الحرارة تحت 19 °م بهامش تباطؤ 1.5 درجة، ولا تغلق الستارة حتى تستفيد من شمس النهار.',
    scenario: 'greenhouse',
    weather: 'winter',
    solution: [
      { id: 's2-1', sensor: 'temp', op: '<', value: 19, actuator: 'heater', action: 'on', hysteresis: 1.5 },
    ],
    check: (res) => {
      const c1 = res.summary.minTemp >= 18;
      const c2 = res.summary.energyKwh <= 9;
      return {
        passed: c1 && c2,
        checks: [
          { label: `أدنى حرارة ≥ 18 °م (الحالي: ${res.summary.minTemp})`, ok: c1 },
          { label: `الطاقة المستهلكة ≤ 9 ك.و.س (الحالي: ${res.summary.energyKwh})`, ok: c2 },
        ],
      };
    },
  },
  {
    id: 'm3-spring-water',
    title: '3. ريّ ذكي موفّر للماء',
    goal: 'في يوم ربيعي، أبقِ رطوبة التربة فوق 42% طوال اليوم مع بقاء خزان الماء فوق 75%.',
    hint: 'أضف قاعدة لريّ التربة إذا قلت عن 45% بهامش 6% حتى لا تعمل المضخة باستمرار.',
    scenario: 'greenhouse',
    weather: 'spring',
    solution: [
      { id: 's3-1', sensor: 'soil', op: '<', value: 45, actuator: 'pump', action: 'on', hysteresis: 6 },
      { id: 's3-2', sensor: 'temp', op: '>', value: 27, actuator: 'fan', action: 'on', hysteresis: 2 },
    ],
    check: (res) => {
      const c1 = res.summary.minSoil >= 42;
      const c2 = res.summary.finalTank >= 75;
      return {
        passed: c1 && c2,
        checks: [
          { label: `أدنى رطوبة تربة ≥ 42% (الحالي: ${res.summary.minSoil}%)`, ok: c1 },
          { label: `المتبقي في الخزان ≥ 75% (الحالي: ${res.summary.finalTank}%)`, ok: c2 },
        ],
      };
    },
  },
  {
    id: 'm4-summer-shade',
    title: '4. التظليل قبل التبريد صيفا',
    goal: 'أبقِ حرارة الصيف أقل من 29 °م باستهلاك طاقة لا يتجاوز 4.5 ك.و.س.',
    hint: 'الستارة الواقية تستهلك طاقة ضئيلة جدا (25 واط) وتخفض حرارة الشمس كثيرا قبل الحاجة للمروحة.',
    scenario: 'greenhouse',
    weather: 'summer',
    solution: [
      { id: 's4-1', sensor: 'light', op: '>', value: 300, actuator: 'curtain', action: 'on', hysteresis: 40 },
      { id: 's4-2', sensor: 'temp', op: '>', value: 26, actuator: 'fan', action: 'on', hysteresis: 2 },
    ],
    check: (res) => {
      const c1 = res.summary.maxTemp <= 29;
      const c2 = res.summary.energyKwh <= 4.5;
      return {
        passed: c1 && c2,
        checks: [
          { label: `أعلى حرارة ≤ 29 °م (الحالي: ${res.summary.maxTemp})`, ok: c1 },
          { label: `الطاقة ≤ 4.5 ك.و.س (الحالي: ${res.summary.energyKwh})`, ok: c2 },
        ],
      };
    },
  },
  {
    id: 'm5-winter-light',
    title: '5. إضاءة نهارية ذكية في الشتاء',
    goal: 'وفّر إضاءة ≥ 350 لكس بين 08:00 و17:00 في الشتاء مع إطفاء المصباح تماما ليلا (20:00–05:00).',
    hint: 'استخدم نافذة زمنية من 08:00 إلى 17:00 لقاعدة تشغيل المصباح عندما تقل الإضاءة عن 380 لكس.',
    scenario: 'greenhouse',
    weather: 'winter',
    solution: [
      { id: 's5-1', sensor: 'light', op: '<', value: 380, from: 480, to: 1020, actuator: 'lamp', action: 'on' },
      { id: 's5-2', sensor: 'temp', op: '<', value: 18, actuator: 'heater', action: 'on', hysteresis: 1.5 },
    ],
    check: (res) => {
      const c1 = res.summary.minDayLight >= 350;
      const c2 = !res.summary.lampOnAtNight;
      return {
        passed: c1 && c2,
        checks: [
          { label: `أدنى إضاءة نهارية ≥ 350 لكس (الحالي: ${res.summary.minDayLight})`, ok: c1 },
          { label: 'المصباح مطفأ ليلا (20:00–05:00)', ok: c2 },
        ],
      };
    },
  },
  {
    id: 'm6-fault-backup',
    title: '6. الصمود عند عطل حسّاس الحرارة',
    goal: 'ينقطع حسّاس الحرارة ظهرا في الصيف (11:00–16:00). أبقِ الحرارة تحت 30 °م رغم العطل!',
    hint: 'اعتمد على حسّاس آخر سليم مثل الإضاءة (أو الرطوبة) مع نافذة زمنية لتشغيل الستارة والمروحة ظهرا.',
    scenario: 'greenhouse',
    weather: 'summer',
    faults: [{ sensor: 'temp', kind: 'disconnected', startMin: 660, endMin: 960 }],
    solution: [
      { id: 's6-1', sensor: 'light', op: '>', value: 300, actuator: 'curtain', action: 'on' },
      { id: 's6-2', sensor: 'temp', op: '>', value: 26, actuator: 'fan', action: 'on', hysteresis: 2 },
      { id: 's6-3', sensor: 'light', op: '>', value: 100, from: 660, to: 960, actuator: 'fan', action: 'on' },
    ],
    check: (res) => {
      const c1 = res.summary.maxTemp <= 30;
      const c2 = res.alerts.some((a) => a.level === 'error');
      return {
        passed: c1 && c2,
        checks: [
          { label: `أعلى حرارة رغم العطل ≤ 30 °م (الحالي: ${res.summary.maxTemp})`, ok: c1 },
          { label: 'تم رصد انقطاع الحسّاس في سجل التنبيهات', ok: c2 },
        ],
      };
    },
  },
  {
    id: 'm7-classroom-co2',
    title: '7. الصف الذكي: هواء نقي للطلبة',
    goal: 'في سيناريو الصف الذكي (ربيع)، أبقِ ثاني أكسيد الكربون ≤ 900 ppm طوال الدوام المدرسي.',
    hint: 'شغّل مروحة التهوية عندما يتجاوز CO2 قيمة 700 ppm بهامش تباطؤ 100.',
    scenario: 'classroom',
    weather: 'spring',
    solution: [
      { id: 's7-1', sensor: 'co2', op: '>', value: 700, actuator: 'fan', action: 'on', hysteresis: 100 },
      { id: 's7-2', sensor: 'occupancy', op: '>', value: 0, actuator: 'lamp', action: 'on' },
    ],
    check: (res) => {
      const c1 = res.summary.maxCo2 <= 900;
      const c2 = res.score.comfort >= 80;
      return {
        passed: c1 && c2,
        checks: [
          { label: `أعلى CO2 ≤ 900 ppm (الحالي: ${res.summary.maxCo2})`, ok: c1 },
          { label: `مؤشر راحة الصف ≥ 80% (الحالي: ${res.score.comfort}%)`, ok: c2 },
        ],
      };
    },
  },
  {
    id: 'm8-classroom-eco',
    title: '8. الصف الذكي الموفّر للطاقة',
    goal: 'في يوم شتوي بالصف الذكي، وفّر إضاءة ≥ 350 لكس وجودة هواء وراحة ≥ 80% بطاقة أقل من 5 ك.و.س.',
    hint: 'اربط المصباح والمدفأة بوجود الطلبة (occupancy > 0) أو بساعات الدوام (08:00–14:30) حتى لا تُهدر الطاقة بعد الدوام.',
    scenario: 'classroom',
    weather: 'winter',
    solution: [
      { id: 's8-1', sensor: 'occupancy', op: '>', value: 0, actuator: 'lamp', action: 'on' },
      { id: 's8-2', sensor: 'temp', op: '<', value: 20, from: 450, to: 870, actuator: 'heater', action: 'on', hysteresis: 1.5 },
      { id: 's8-3', sensor: 'co2', op: '>', value: 750, actuator: 'fan', action: 'on', hysteresis: 100 },
    ],
    check: (res) => {
      const c1 = res.summary.minOccupiedLight >= 350;
      const c2 = res.score.comfort >= 80;
      const c3 = res.summary.energyKwh <= 5;
      return {
        passed: c1 && c2 && c3,
        checks: [
          { label: `إضاءة الصف أثناء الدوام ≥ 350 لكس (الحالي: ${res.summary.minOccupiedLight})`, ok: c1 },
          { label: `راحة الصف ≥ 80% (الحالي: ${res.score.comfort}%)`, ok: c2 },
          { label: `الطاقة المستهلكة ≤ 5 ك.و.س (الحالي: ${res.summary.energyKwh})`, ok: c3 },
        ],
      };
    },
  },
];

export const DEFAULT_IOT_RULES: Rule[] = [
  { id: 'r1', sensor: 'temp', op: '>', value: 27, actuator: 'fan', action: 'on', hysteresis: 2 },
  { id: 'r2', sensor: 'soil', op: '<', value: 40, actuator: 'pump', action: 'on', hysteresis: 8 },
  { id: 'r3', sensor: 'temp', op: '<', value: 18, actuator: 'heater', action: 'on', hysteresis: 2 },
  { id: 'r4', sensor: 'light', op: '>', value: 700, actuator: 'curtain', action: 'on', hysteresis: 50 },
];
