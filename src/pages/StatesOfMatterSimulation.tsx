import React, { useRef, useState, useMemo, useEffect } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Float } from '@react-three/drei';
import * as THREE from 'three';
import { PageShell, PageHeader } from '@/components/layout/PageShell';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import {
  Play,
  Pause,
  RotateCcw,
  Flame,
  Snowflake,
  Wind,
  Zap,
  Gauge,
  Droplets,
  Atom,
  BookOpen,
  HelpCircle,
  RefreshCw,
  Target,
  Check,
  CheckCircle2,
  Activity,
  Thermometer,
} from 'lucide-react';
import CinematicCameraController, { CameraPreset } from '@/components/simulations/CinematicCameraController';
import { SimQualityGate } from '@/components/sim3d/SimQualityGate';
import confetti from 'canvas-confetti';
import { labSound } from '@/utils/labAudio';

type MatterState = 'solid' | 'liquid' | 'gas' | 'plasma';
type VisualTab = 'chamber' | 'phasediagram' | 'transitions';

interface Particle3D {
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  latticeBase: THREE.Vector3;
}

interface QuizQuestion {
  id: number;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

interface QuizSlot {
  bankIndex: number;
  optionOrder: number[];
}

// Thermodynamic constants for water (H2O)
const GAS_CONSTANT_J = 8.314; // J/(mol·K)
const GAS_CONSTANT_L_ATM = 0.08206; // L·atm/(mol·K)
const MOLAR_MASS_WATER = 0.018015; // kg/mol
const ENTHALPY_FUSION = 6010; // J/mol
const ENTHALPY_VAPORIZATION = 40650; // J/mol
const CP_ICE = 38.0; // J/(mol·K)
const CP_LIQUID = 75.3; // J/(mol·K)
const CP_VAPOR = 33.6; // J/(mol·K)

const DEFAULT_TEMPERATURE = 25; // °C
const DEFAULT_PRESSURE = 1.0; // atm
const QUIZ_ROUND_SIZE = 6;

/** Melting point of water (°C) with exact negative Clausius-Clapeyron slope (-0.0074 °C/atm). */
function getMeltingPointC(pressureAtm: number): number {
  return -0.0074 * (pressureAtm - 1);
}

/** Boiling point of water (°C) from Clausius-Clapeyron equation around (1 atm, 373.15 K). */
function getBoilingPointC(pressureAtm: number): number {
  const safeP = Math.max(0.01, pressureAtm);
  const invT = 1 / 373.15 - (GAS_CONSTANT_J / ENTHALPY_VAPORIZATION) * Math.log(safeP);
  const boilingK = 1 / Math.max(0.001, invT);
  return boilingK - 273.15;
}

function getMatterState(temperatureC: number, pressureAtm: number): MatterState {
  if (temperatureC < getMeltingPointC(pressureAtm)) return 'solid';
  if (temperatureC <= getBoilingPointC(pressureAtm)) return 'liquid';
  if (temperatureC < 2500) return 'gas';
  return 'plasma';
}

/** Accurate piecewise molar entropy of water (J/(mol·K)). */
function getMolarEntropy(temperatureC: number, pressureAtm: number, state: MatterState): number {
  const T = Math.max(10, temperatureC + 273.15);
  const TmeltK = Math.max(200, getMeltingPointC(pressureAtm) + 273.15);
  const TboilK = Math.max(TmeltK + 1, getBoilingPointC(pressureAtm) + 273.15);
  const sIceAtZero = 41.0; // J/(mol·K)

  if (state === 'solid') {
    return Math.max(5, sIceAtZero + CP_ICE * Math.log(T / TmeltK));
  }

  const sLiquidAtMelt = sIceAtZero + ENTHALPY_FUSION / TmeltK;
  if (state === 'liquid') {
    return sLiquidAtMelt + CP_LIQUID * Math.log(T / TmeltK);
  }

  const sLiquidAtBoil = sLiquidAtMelt + CP_LIQUID * Math.log(TboilK / TmeltK);
  const sVaporAtBoil = sLiquidAtBoil + ENTHALPY_VAPORIZATION / TboilK;
  const sGas = sVaporAtBoil + CP_VAPOR * Math.log(T / TboilK) - GAS_CONSTANT_J * Math.log(Math.max(0.01, pressureAtm));

  if (state === 'gas') {
    return sGas;
  }

  // Plasma ionization adds substantial electronic/ionic disorder
  return sGas + 60.0;
}

function shuffleArray<T>(list: T[]): T[] {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function buildQuizRound(bank: QuizQuestion[], size: number, seenCounts: number[]): QuizSlot[] {
  const pickedIndices = shuffleArray(bank.map((_, i) => i))
    .sort((a, b) => (seenCounts[a] ?? 0) - (seenCounts[b] ?? 0))
    .slice(0, Math.min(bank.length, size));

  return pickedIndices.map((bankIndex) => ({
    bankIndex,
    optionOrder: shuffleArray(bank[bankIndex].options.map((_, i) => i)),
  }));
}

const QUIZ_BANK: QuizQuestion[] = [
  {
    id: 1,
    question: 'ما الذي يحدد بشكل أساسي الحالة الفيزيائية للمادة (صلبة، سائلة، أو غازية)؟',
    options: [
      'لون الوعاء الحاوي فقط',
      'التوازن بين الطاقة الحركية الحرارية للجسيمات وقوى التجاذب بين الجزيئات',
      'شحنة الإلكترونات الخارجية فقط',
      'كثافة الهواء الجوي المحيط بالوعاء',
    ],
    correctIndex: 1,
    explanation:
      'تتحدد الحالة الفيزيائية بالتنافس بين الطاقة الحركية للجسيمات (التي تزداد بارتفاع الحرارة) وقوى التجاذب بين الجزيئات كالروابط الهيدروجينية وقوى فان دير فالس.',
  },
  {
    id: 2,
    question: 'ما المقصود بالنقطة الثلاثية في مخطط أطوار المادة؟',
    options: [
      'درجة الحرارة التي يغلي عندها الماء ثلاث مرات',
      'القيمة المحددة من الضغط ودرجة الحرارة التي تتعايش عندها الحالات الثلاث (صلب، سائل، غاز) في اتزان حراري تام',
      'أعلى ضغط يمكن أن يتحمله الغاز قبل الانفجار',
      'نقطة التسامي المباشر للثلج الجاف عند الضغط الجوي العادي',
    ],
    correctIndex: 1,
    explanation:
      'تحدث النقطة الثلاثية للماء عند 0.01°م وضغط 0.006 ضغط جوي، حيث تتعايش الأطوار الصلبة والسائلة والغازية معاً في اتزان.',
  },
  {
    id: 3,
    question: 'لماذا تنخفض كثافة الجليد مقارنةً بالماء السائل مما يجعله يطفو على السطح؟',
    options: [
      'لأن الجليد يفقد جزءاً من كتلته عند التجمّد',
      'بسبب تشكّل شبكة بلورية سداسية مفتوحة بفعل الروابط الهيدروجينية تشغل حجماً أكبر للكتلة نفسها',
      'بسبب امتصاص الجليد للغازات المحيطة',
      'لأن الجزيئات تتوقف تماماً عن الحركة عند التجمّد',
    ],
    correctIndex: 1,
    explanation:
      'تُرتّب الروابط الهيدروجينية جزيئات الماء في الجليد ضمن شبكة سداسية مفتوحة ذات فراغات أكبر من الماء السائل، فيزداد الحجم وتقل الكثافة.',
  },
  {
    id: 4,
    question: 'ما هي البلازما، ولماذا تُصنّف الحالة الرابعة للمادة؟',
    options: [
      'محلول مائي يحتوي على بروتينات الدم فقط',
      'غاز متأين فائق الحرارة تنفصل فيه الإلكترونات عن الذرات وتتحرك بحرية مما يجعله موصلاً للكهرباء',
      'سائل شديد البرودة قريب من الصفر المطلق',
      'معدن صلب تحت ضغط هائل في باطن الأرض',
    ],
    correctIndex: 1,
    explanation:
      'تتكوّن البلازما عند درجات حرارة عالية جداً تمنح الإلكترونات طاقة كافية للتحرر من النوى، فتصبح مزيجاً من أيونات وإلكترونات حرة موصلة للكهرباء.',
  },
  {
    id: 5,
    question: 'لماذا تبقى درجة حرارة المادة النقية ثابتة أثناء الانصهار أو الغليان رغم استمرار التسخين؟',
    options: [
      'لأن الطاقة الحرارية المضافة تُستهلك في التغلب على قوى التجاذب بين الجزيئات بدلاً من رفع متوسط الطاقة الحركية',
      'لأن المادة تتوقف عن امتصاص الحرارة تماماً عند بدء التحول الطوري',
      'لأن كتلة المادة تتناقص تدريجياً أثناء التحول',
      'لأن الضغط الجوي ينعدم حول المادة أثناء تغير حالتها',
    ],
    correctIndex: 0,
    explanation:
      'تُسمّى الحرارة الممتصة أثناء تغيّر الطور بالحرارة الكامنة، وتُستخدم لتفكيك الروابط بين الجزيئات دون زيادة درجة الحرارة.',
  },
  {
    id: 6,
    question: 'ماذا يُسمّى تحوّل المادة مباشرةً من الحالة الصلبة إلى الحالة الغازية دون المرور بالحالة السائلة؟',
    options: ['التكاثف', 'التجمّد', 'التسامي', 'الانصهار'],
    correctIndex: 2,
    explanation:
      'التسامي هو الانتقال المباشر من الحالة الصلبة إلى الحالة الغازية، كما يحدث للثلج الجاف (ثاني أكسيد الكربون الصلب) عند الضغط الجوي العادي.',
  },
  {
    id: 7,
    question: 'أيّ التحولات الطورية الآتية يصف تحوّل بخار الماء مباشرةً إلى بلورات صقيع صلبة دون المرور بالحالة السائلة؟',
    options: ['التبخّر', 'الترسّب', 'الانصهار', 'الغليان'],
    correctIndex: 1,
    explanation:
      'الترسّب هو العملية المعاكسة للتسامي، حيث يتحول الغاز مباشرةً إلى صلب مع إطلاق طاقة حرارية إلى الوسط المحيط.',
  },
  {
    id: 8,
    question: 'كيف تتأثر درجة غليان الماء عند الصعود إلى قمة جبل مرتفع حيث ينخفض الضغط الجوي؟',
    options: [
      'ترتفع درجة الغليان فوق 100°م',
      'تبقى ثابتة دائماً عند 100°م مهما تغيّر الضغط',
      'تنخفض درجة الغليان عن 100°م لأن الضغط البخاري يتساوى مع الضغط الجوي عند حرارة أقل',
      'يتوقف الماء عن الغليان ويتحول مباشرةً إلى صلب',
    ],
    correctIndex: 2,
    explanation:
      'يغلي السائل حين يتساوى ضغطه البخاري مع الضغط الخارجي؛ وبانخفاض الضغط الجوي على المرتفعات يحتاج الماء إلى درجة حرارة أقل لبلوغ الغليان.',
  },
  {
    id: 9,
    question: 'ما الذي تمثّله النقطة الحرجة في مخطط الطور للمادة؟',
    options: [
      'أدنى درجة حرارة يمكن أن تصل إليها المادة في الكون',
      'درجة الحرارة والضغط اللذان يتعذر فوقهما التمييز بين الطور السائل والطور الغازي',
      'النقطة التي تتجمد عندها المادة في بلورة مثالية',
      'النقطة التي تنعدم عندها الطاقة الحركية لجميع الجزيئات',
    ],
    correctIndex: 1,
    explanation:
      'فوق درجة الحرارة الحرجة والضغط الحرج لا يمكن إسالة الغاز بالضغط وحده، وتدخل المادة حالة المائع فوق الحرج.',
  },
  {
    id: 10,
    question: 'كيف تتحرك الجسيمات في الحالة الصلبة مقارنةً بالحالة السائلة؟',
    options: [
      'تتحرك الجسيمات الصلبة بحرية تامة في جميع أنحاء الوعاء بينما السائلة ساكنة',
      'تتوقف الجسيمات الصلبة تماماً عن أي حركة حتى فوق الصفر المطلق',
      'تهتز الجسيمات الصلبة حول مواضع اتزان ثابتة، بينما تنزلق جسيمات السائل فوق بعضها مع بقائها متقاربة',
      'تتحرك الجسيمات الصلبة بسرعة أكبر من جسيمات الغاز',
    ],
    correctIndex: 2,
    explanation:
      'في الحالة الصلبة تقيّد قوى التجاذب الجسيمات باهتزازات موضعية، أما في السائل فتملك الجسيمات طاقة تكفي للانزلاق مما يمنح السائل خاصية الجريان.',
  },
  {
    id: 11,
    question: 'أيٌّ من التحولات الطورية الآتية يُعدّ عمليةً طاردةً للحرارة (تُطلق حرارة إلى الوسط المحيط)؟',
    options: [
      'التكاثف (تحوّل الغاز إلى سائل)',
      'الانصهار (تحوّل الصلب إلى سائل)',
      'التبخّر (تحوّل السائل إلى غاز)',
      'التسامي (تحوّل الصلب إلى غاز)',
    ],
    correctIndex: 0,
    explanation:
      'عند التكاثف تتقارب الجزيئات وتتقوى قوى التجاذب بينها، فتفقد جزءاً من طاقتها وتُطلقه على شكل طاقة حرارية إلى الوسط المحيط.',
  },
  {
    id: 12,
    question: 'كيف تتغير الإنتروبيا (مقياس العشوائية) لعينة نقية عند تحولها من صلب إلى سائل ثم إلى غاز؟',
    options: [
      'تتناقص الإنتروبيا تدريجياً في كل مرحلة',
      'تبقى الإنتروبيا ثابتة لا تتغير بتغير الحالة الفيزيائية',
      'تزداد الإنتروبيا تدريجياً لأن حرية حركة الجسيمات وتوزّعها العشوائي يزدادان',
      'تصل الإنتروبيا إلى الصفر في الحالة الغازية',
    ],
    correctIndex: 2,
    explanation:
      'تكون الجسيمات أكثر انتظاماً في الشبكة البلورية الصلبة وأكثر عشوائيةً وحريةً في الحالة الغازية، لذلك تزداد الإنتروبيا بالانتقال من الصلب إلى السائل فالغاز.',
  },
  {
    id: 13,
    question: 'ما الفرق الأساسي بين التبخّر السطحي والغليان؟',
    options: [
      'يحدث التبخّر عند سطح السائل فقط وفي أي درجة حرارة، بينما يحدث الغليان في جميع أجزاء السائل عند درجة حرارة محددة',
      'يحدث الغليان عند سطح السائل فقط بينما يحدث التبخّر في قاع الوعاء',
      'التبخّر لا يحتاج إلى طاقة حرارية بينما الغليان يحتاج إليها',
      'الغليان يحوّل السائل إلى صلب بينما التبخّر يحوّله إلى غاز',
    ],
    correctIndex: 0,
    explanation:
      'في التبخّر تفلت الجزيئات الأعلى طاقة من السطح عند درجات حرارة مختلفة، أما الغليان فيحدث داخل كامل السائل حين يساوي ضغطه البخاري الضغط الخارجي.',
  },
  {
    id: 14,
    question: 'ما الذي يميّز منحنى الانصهار (الفاصل بين الصلب والسائل) في مخطط الطور للماء مقارنةً بمعظم المواد الأخرى؟',
    options: [
      'يميل إلى اليمين لأن الجليد أكثر كثافة من الماء السائل',
      'يميل إلى اليسار (ميله سالب)، مما يعني أن زيادة الضغط تخفض درجة انصهار الجليد',
      'يكون أفقياً تماماً ولا يتأثر بالضغط',
      'لا يوجد منحنى انصهار في مخطط الطور للماء',
    ],
    correctIndex: 1,
    explanation:
      'لأن كثافة الماء السائل أعلى من كثافة الجليد، فإن زيادة الضغط تفضّل الطور الأعلى كثافة (السائل)، فيميل منحنى الانصهار إلى اليسار.',
  },
  {
    id: 15,
    question: 'إذا كانت درجة حرارة عينة ماء 27°م، فكم تبلغ درجة حرارتها المطلقة بوحدة الكلفن تقريباً؟',
    options: ['246 كلفن', '273 كلفن', '300 كلفن', '373 كلفن'],
    correctIndex: 2,
    explanation:
      'للتحويل من الدرجة المئوية إلى الكلفن نجمع 273.15، إذن: 27 + 273.15 ≈ 300 كلفن.',
  },
];

const PHASE_TRANSITIONS = [
  { name: 'الانصهار', from: 'صلب', to: 'سائل', heat: 'ماص للحرارة', note: 'تفكك الشبكة البلورية عند نقطة الانصهار.' },
  { name: 'التجمّد', from: 'سائل', to: 'صلب', heat: 'طارد للحرارة', note: 'انتظام الجسيمات في شبكة بلورية متماسكة.' },
  { name: 'التبخّر والغليان', from: 'سائل', to: 'غاز', heat: 'ماص للحرارة', note: 'تحرر الجسيمات بالكامل عند بلوغ الضغط البخاري للضغط الخارجي.' },
  { name: 'التكاثف', from: 'غاز', to: 'سائل', heat: 'طارد للحرارة', note: 'تقارب الجسيمات وفقدان الطاقة الحركية الزائدة.' },
  { name: 'التسامي', from: 'صلب', to: 'غاز', heat: 'ماص للحرارة', note: 'تحول مباشر دون المرور بالحالة السائلة عند ضغط منخفض.' },
  { name: 'الترسّب', from: 'غاز', to: 'صلب', heat: 'طارد للحرارة', note: 'تحول مباشر من البخار إلى بلورات صلبة كتكوّن الصقيع.' },
];

// 3D Matter Chamber with moveable pressure piston and thermally accurate particle dynamics
const MatterChamber3D: React.FC<{
  temperature: number;
  pressure: number;
  state: MatterState;
  isPlaying: boolean;
}> = ({ temperature, pressure, state, isPlaying }) => {
  const pointsRef = useRef<THREE.InstancedMesh>(null);
  const electronsRef = useRef<THREE.InstancedMesh>(null);

  // Moveable piston height responds smoothly to pressure (0.1 atm -> +1.75, 10 atm -> +0.15)
  const pistonY = useMemo(() => {
    const normalized = (Math.min(10, Math.max(0.1, pressure)) - 0.1) / 9.9;
    return 1.75 - normalized * 1.55;
  }, [pressure]);

  const chamberBounds = useMemo(
    () => ({
      minX: -1.95,
      maxX: 1.95,
      minY: -1.8,
      maxY: pistonY - 0.22,
      minZ: -1.95,
      maxZ: 1.95,
    }),
    [pistonY]
  );

  // Generate 125 particles in a 5x5x5 crystal lattice
  const particles = useMemo<Particle3D[]>(() => {
    const list: Particle3D[] = [];
    const countPerAxis = 5;
    const spacing = 0.58;
    for (let x = 0; x < countPerAxis; x++) {
      for (let y = 0; y < countPerAxis; y++) {
        for (let z = 0; z < countPerAxis; z++) {
          const bx = (x - 2) * spacing;
          const by = (y - 2) * spacing - 0.55;
          const bz = (z - 2) * spacing;
          const dir = new THREE.Vector3(
            Math.random() - 0.5,
            Math.random() - 0.5,
            Math.random() - 0.5
          ).normalize();
          list.push({
            pos: new THREE.Vector3(bx, by, bz),
            vel: dir.multiplyScalar(0.05),
            latticeBase: new THREE.Vector3(bx, by, bz),
          });
        }
      }
    }
    return list;
  }, []);

  // Extra free electrons for plasma state
  const electrons = useMemo<Particle3D[]>(() => {
    return Array.from({ length: 60 }, () => ({
      pos: new THREE.Vector3(
        (Math.random() - 0.5) * 3.0,
        (Math.random() - 0.5) * 2.2 - 0.3,
        (Math.random() - 0.5) * 3.0
      ),
      vel: new THREE.Vector3(
        Math.random() - 0.5,
        Math.random() - 0.5,
        Math.random() - 0.5
      )
        .normalize()
        .multiplyScalar(0.18),
      latticeBase: new THREE.Vector3(),
    }));
  }, []);

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const dummyElectron = useMemo(() => new THREE.Object3D(), []);

  useFrame(({ clock }, rawDelta) => {
    if (!pointsRef.current) return;
    const dt = Math.min(rawDelta, 0.05);
    const elapsed = clock.getElapsedTime();

    const kelvin = Math.max(10, temperature + 273.15);
    const thermalFactor = Math.sqrt(kelvin / 300);

    particles.forEach((p, i) => {
      if (isPlaying) {
        if (state === 'solid') {
          // True time-based harmonic vibration around crystal lattice positions
          const amp = 0.02 + Math.min(0.09, Math.max(0, temperature + 50) / 700);
          const freq = 6 + thermalFactor * 5;
          p.pos.x = p.latticeBase.x + Math.sin(elapsed * freq + i * 1.1) * amp;
          p.pos.y = Math.min(
            chamberBounds.maxY,
            p.latticeBase.y + Math.cos(elapsed * freq + i * 1.7) * amp
          );
          p.pos.z = p.latticeBase.z + Math.sin(elapsed * freq + i * 2.3) * amp;
        } else if (state === 'liquid') {
          // Gravity-settled cohesive fluid motion
          p.vel.y -= 1.4 * dt;
          p.vel.x += (Math.random() - 0.5) * 0.8 * thermalFactor * dt;
          p.vel.z += (Math.random() - 0.5) * 0.8 * thermalFactor * dt;
          p.vel.multiplyScalar(0.95);

          p.pos.addScaledVector(p.vel, 1.0);

          const liquidCeiling = Math.min(chamberBounds.maxY, -0.1);
          if (p.pos.y < chamberBounds.minY + 0.22) {
            p.pos.y = chamberBounds.minY + 0.22;
            p.vel.y *= -0.35;
          }
          if (p.pos.y > liquidCeiling) {
            p.pos.y = liquidCeiling;
            p.vel.y *= -0.35;
          }
          if (p.pos.x < chamberBounds.minX + 0.22) {
            p.pos.x = chamberBounds.minX + 0.22;
            p.vel.x *= -0.7;
          }
          if (p.pos.x > chamberBounds.maxX - 0.22) {
            p.pos.x = chamberBounds.maxX - 0.22;
            p.vel.x *= -0.7;
          }
          if (p.pos.z < chamberBounds.minZ + 0.22) {
            p.pos.z = chamberBounds.minZ + 0.22;
            p.vel.z *= -0.7;
          }
          if (p.pos.z > chamberBounds.maxZ - 0.22) {
            p.pos.z = chamberBounds.maxZ - 0.22;
            p.vel.z *= -0.7;
          }
        } else {
          // Gas / Plasma: maintain speed proportional to sqrt(T) so switching from liquid never stalls
          const targetSpeed = (state === 'plasma' ? 4.2 : 2.6) * thermalFactor;
          const currentLen = p.vel.length();
          if (currentLen < 0.001) {
            p.vel.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize();
          } else {
            p.vel.divideScalar(currentLen);
          }
          p.vel.multiplyScalar(targetSpeed);

          p.pos.addScaledVector(p.vel, dt);

          if (p.pos.x < chamberBounds.minX + 0.22) {
            p.pos.x = chamberBounds.minX + 0.22;
            p.vel.x = Math.abs(p.vel.x);
          } else if (p.pos.x > chamberBounds.maxX - 0.22) {
            p.pos.x = chamberBounds.maxX - 0.22;
            p.vel.x = -Math.abs(p.vel.x);
          }

          if (p.pos.y < chamberBounds.minY + 0.22) {
            p.pos.y = chamberBounds.minY + 0.22;
            p.vel.y = Math.abs(p.vel.y);
          } else if (p.pos.y > chamberBounds.maxY) {
            p.pos.y = chamberBounds.maxY;
            p.vel.y = -Math.abs(p.vel.y);
          }

          if (p.pos.z < chamberBounds.minZ + 0.22) {
            p.pos.z = chamberBounds.minZ + 0.22;
            p.vel.z = Math.abs(p.vel.z);
          } else if (p.pos.z > chamberBounds.maxZ - 0.22) {
            p.pos.z = chamberBounds.maxZ - 0.22;
            p.vel.z = -Math.abs(p.vel.z);
          }
        }
      }

      dummy.position.copy(p.pos);
      const scale = state === 'solid' ? 0.82 : state === 'plasma' ? 0.68 : 0.74;
      dummy.scale.setScalar(scale);
      dummy.updateMatrix();
      pointsRef.current!.setMatrixAt(i, dummy.matrix);
    });

    pointsRef.current.instanceMatrix.needsUpdate = true;

    if (electronsRef.current && state === 'plasma') {
      electrons.forEach((e, i) => {
        if (isPlaying) {
          e.pos.addScaledVector(e.vel, dt * 18);
          if (e.pos.x < chamberBounds.minX + 0.15 || e.pos.x > chamberBounds.maxX - 0.15) {
            e.pos.x = THREE.MathUtils.clamp(e.pos.x, chamberBounds.minX + 0.15, chamberBounds.maxX - 0.15);
            e.vel.x *= -1;
          }
          if (e.pos.y < chamberBounds.minY + 0.15 || e.pos.y > chamberBounds.maxY) {
            e.pos.y = THREE.MathUtils.clamp(e.pos.y, chamberBounds.minY + 0.15, chamberBounds.maxY);
            e.vel.y *= -1;
          }
          if (e.pos.z < chamberBounds.minZ + 0.15 || e.pos.z > chamberBounds.maxZ - 0.15) {
            e.pos.z = THREE.MathUtils.clamp(e.pos.z, chamberBounds.minZ + 0.15, chamberBounds.maxZ - 0.15);
            e.vel.z *= -1;
          }
        }

        dummyElectron.position.copy(e.pos);
        dummyElectron.scale.setScalar(0.24);
        dummyElectron.updateMatrix();
        electronsRef.current!.setMatrixAt(i, dummyElectron.matrix);
      });
      electronsRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  const particleColor = useMemo(() => {
    switch (state) {
      case 'solid':
        return '#38bdf8';
      case 'liquid':
        return '#0284c7';
      case 'gas':
        return '#f59e0b';
      case 'plasma':
        return '#ef4444';
    }
  }, [state]);

  return (
    <group position={[0, 0, 0]}>
      {/* Transparent Glass Vacuum Chamber */}
      <mesh>
        <boxGeometry args={[4.4, 4.0, 4.4]} />
        <meshPhysicalMaterial
          color="#0f172a"
          transmission={0.9}
          transparent
          opacity={0.28}
          roughness={0.12}
          ior={1.4}
        />
      </mesh>

      {/* Chamber Corner Pillars */}
      {[-2.2, 2.2].map((x) =>
        [-2.2, 2.2].map((z) => (
          <mesh key={`pillar-${x}-${z}`} position={[x, 0, z]}>
            <cylinderGeometry args={[0.07, 0.07, 4.1, 16]} />
            <meshStandardMaterial color="#475569" metalness={0.8} roughness={0.25} />
          </mesh>
        ))
      )}

      {/* Top & Bottom Metal Flanges */}
      <mesh position={[0, 2.05, 0]}>
        <boxGeometry args={[4.6, 0.14, 4.6]} />
        <meshStandardMaterial color="#1e293b" metalness={0.8} />
      </mesh>
      <mesh position={[0, -2.05, 0]}>
        <boxGeometry args={[4.6, 0.14, 4.6]} />
        <meshStandardMaterial color="#1e293b" metalness={0.8} />
      </mesh>

      {/* Moveable Pressure Piston Plate + Rod */}
      <mesh position={[0, pistonY, 0]}>
        <boxGeometry args={[4.1, 0.12, 4.1]} />
        <meshStandardMaterial color="#64748b" metalness={0.85} roughness={0.2} />
      </mesh>
      <mesh position={[0, (2.05 + pistonY) / 2, 0]}>
        <cylinderGeometry args={[0.14, 0.14, Math.max(0.1, 2.05 - pistonY), 16]} />
        <meshStandardMaterial color="#94a3b8" metalness={0.9} roughness={0.15} />
      </mesh>

      {/* Thermal Heating / Cooling Base Plate */}
      <mesh position={[0, -1.94, 0]}>
        <boxGeometry args={[4.0, 0.06, 4.0]} />
        <meshStandardMaterial
          color={state === 'gas' || state === 'plasma' ? '#ef4444' : state === 'solid' ? '#38bdf8' : '#64748b'}
          emissive={state === 'gas' || state === 'plasma' ? '#ef4444' : state === 'solid' ? '#38bdf8' : '#000000'}
          emissiveIntensity={Math.min(1.4, Math.abs(temperature) / 250)}
        />
      </mesh>

      {/* Instanced Matter Particles */}
      <instancedMesh ref={pointsRef} args={[undefined, undefined, particles.length]}>
        <sphereGeometry args={[0.17, 16, 16]} />
        <meshStandardMaterial
          color={particleColor}
          emissive={particleColor}
          emissiveIntensity={state === 'plasma' ? 0.85 : 0.22}
          roughness={0.2}
          metalness={0.3}
        />
      </instancedMesh>

      {/* Free Electrons in Plasma State */}
      {state === 'plasma' && (
        <instancedMesh ref={electronsRef} args={[undefined, undefined, electrons.length]}>
          <sphereGeometry args={[0.14, 12, 12]} />
          <meshBasicMaterial color="#60a5fa" />
        </instancedMesh>
      )}

      {state === 'plasma' && (
        <pointLight position={[0, 0, 0]} color="#f43f5e" intensity={2.4} distance={6} />
      )}
    </group>
  );
};

export const StatesOfMatterSimulation: React.FC = () => {
  const seenQuestionsRef = useRef<number[]>([]);

  const [temperature, setTemperature] = useState(DEFAULT_TEMPERATURE);
  const [pressure, setPressure] = useState(DEFAULT_PRESSURE);
  const [isPlaying, setIsPlaying] = useState(true);
  const [visualTab, setVisualTab] = useState<VisualTab>('chamber');
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('overview');

  // Challenge completion tracking (automatically updates when live physics meets targets)
  const [completedChallenges, setCompletedChallenges] = useState<Record<string, boolean>>({});

  // Quiz state (15-question bank, fresh questions per retry)
  const [quizRoundNumber, setQuizRoundNumber] = useState(1);
  const [quizSlots, setQuizSlots] = useState<QuizSlot[]>(() =>
    buildQuizRound(QUIZ_BANK, QUIZ_ROUND_SIZE, [])
  );
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [quizScore, setQuizScore] = useState(0);

  // Derived physical quantities
  const meltingPointC = useMemo(() => getMeltingPointC(pressure), [pressure]);
  const boilingPointC = useMemo(() => getBoilingPointC(pressure), [pressure]);
  const matterState = useMemo(() => getMatterState(temperature, pressure), [temperature, pressure]);
  const kelvin = Math.max(10, temperature + 273.15);
  const rmsSpeed = Math.round(Math.sqrt((3 * GAS_CONSTANT_J * kelvin) / MOLAR_MASS_WATER));
  const molarEntropy = useMemo(
    () => Number(getMolarEntropy(temperature, pressure, matterState).toFixed(1)),
    [temperature, pressure, matterState]
  );
  const avgKineticEnergyKj = Number(((1.5 * GAS_CONSTANT_J * kelvin) / 1000).toFixed(2));
  const molarVolumeL = useMemo(() => {
    if (matterState === 'solid') return 0.0196;
    if (matterState === 'liquid') return 0.018;
    return Number(((GAS_CONSTANT_L_ATM * kelvin) / Math.max(0.1, pressure)).toFixed(2));
  }, [matterState, kelvin, pressure]);

  const stateMeta = useMemo(() => {
    switch (matterState) {
      case 'solid':
        return {
          short: 'صلب',
          label: 'صلب (جليد بلوري)',
          description: 'تهتز الجسيمات حول مواضع ثابتة في شبكة بلورية منتظمة.',
        };
      case 'liquid':
        return {
          short: 'سائل',
          label: 'سائل (ماء مائع)',
          description: 'تنزلق الجسيمات فوق بعضها مع بقائها متقاربة ومحتفظة بحجم شبه ثابت.',
        };
      case 'gas':
        return {
          short: 'غاز',
          label: 'غاز (بخار ماء)',
          description: 'تتحرك الجسيمات بحرية وسرعة عالية فتملأ كامل حجم الغرفة المتاح أسفل المكبس.',
        };
      case 'plasma':
        return {
          short: 'بلازما',
          label: 'بلازما (غاز متأين)',
          description: 'تنفصل الإلكترونات عن الذرات بفعل الحرارة الهائلة فتصبح المادة موصلة للكهرباء.',
        };
    }
  }, [matterState]);

  // Interactive laboratory challenges with live scientific verification
  const challenges = useMemo(
    () => [
      {
        id: 'solid_freeze',
        title: 'التجمّد وتشكّل الشبكة البلورية',
        description: 'اخفض درجة الحرارة دون نقطة الانصهار لمراقبة انتظام الجسيمات واهتزازها الموضعي.',
        target: `درجة الحرارة أقل من ${meltingPointC.toFixed(2)}°م`,
        met: matterState === 'solid',
      },
      {
        id: 'low_pressure_boil',
        title: 'غليان الماء تحت ضغط منخفض (قمة جبل)',
        description: 'اخفض الضغط إلى أقل من 0.5 ضغط جوي واجعل الماء يغلي عند درجة حرارة أقل من 90°م.',
        target: 'الضغط < 0.5 ضغط جوي والحرارة < 90°م والحالة غاز',
        met: pressure < 0.5 && temperature < 90 && matterState === 'gas',
      },
      {
        id: 'pressure_condense',
        title: 'إسالة البخار بزيادة الضغط',
        description: 'اضبط الحرارة بين 110°م و165°م ثم ارفع الضغط بالمكبس حتى يتكاثف البخار ويعود سائلاً.',
        target: 'الحرارة بين 110°م و165°م والحالة سائل',
        met: temperature >= 110 && temperature <= 165 && matterState === 'liquid',
      },
      {
        id: 'plasma_state',
        title: 'توليد الحالة الرابعة للمادة (البلازما)',
        description: 'ارفع درجة الحرارة إلى 2500°م فأكثر لتأين الغاز وظهور الإلكترونات الحرة.',
        target: 'درجة الحرارة ≥ 2500°م',
        met: matterState === 'plasma',
      },
    ],
    [meltingPointC, matterState, pressure, temperature]
  );

  // Automatically record completed challenges when their physics criteria are met
  useEffect(() => {
    let newlyCompleted = false;
    setCompletedChallenges((prev) => {
      const next = { ...prev };
      challenges.forEach((c) => {
        if (c.met && !next[c.id]) {
          next[c.id] = true;
          newlyCompleted = true;
        }
      });
      return newlyCompleted ? next : prev;
    });
    if (newlyCompleted) {
      try {
        labSound?.click();
      } catch {
        // ignore audio error
      }
    }
  }, [challenges]);

  // Active quiz round with shuffled options
  const activeQuizQuestions = useMemo(() => {
    return quizSlots.map(({ bankIndex, optionOrder }) => {
      const q = QUIZ_BANK[bankIndex];
      return {
        ...q,
        options: optionOrder.map((o) => q.options[o]),
        correctIndex: optionOrder.indexOf(q.correctIndex),
      };
    });
  }, [quizSlots]);

  const handleResetSimulation = () => {
    setTemperature(DEFAULT_TEMPERATURE);
    setPressure(DEFAULT_PRESSURE);
    setIsPlaying(true);
    setCameraPreset('overview');
    try {
      labSound?.click();
    } catch {
      // ignore audio error
    }
  };

  const handleResetChallenges = () => {
    setCompletedChallenges({});
  };

  const handleAnswerQuiz = (qId: number, optionIdx: number) => {
    if (quizSubmitted) return;
    setQuizAnswers((prev) => ({ ...prev, [qId]: optionIdx }));
    try {
      labSound?.click();
    } catch {
      // ignore audio error
    }
  };

  const handleSubmitQuiz = () => {
    let score = 0;
    activeQuizQuestions.forEach((q) => {
      if (quizAnswers[q.id] === q.correctIndex) {
        score++;
      }
    });
    setQuizScore(score);
    setQuizSubmitted(true);
    if (score === activeQuizQuestions.length) {
      confetti({ particleCount: 90, spread: 70, origin: { y: 0.6 } });
    }
  };

  const handleRetryNewRound = () => {
    quizSlots.forEach((slot) => {
      seenQuestionsRef.current[slot.bankIndex] =
        (seenQuestionsRef.current[slot.bankIndex] ?? 0) + 1;
    });
    setQuizSlots(buildQuizRound(QUIZ_BANK, QUIZ_ROUND_SIZE, seenQuestionsRef.current));
    setQuizRoundNumber((prev) => prev + 1);
    setQuizAnswers({});
    setQuizSubmitted(false);
    setQuizScore(0);
    try {
      labSound?.click();
    } catch {
      // ignore audio error
    }
  };

  const handleRetrySameRound = () => {
    setQuizAnswers({});
    setQuizSubmitted(false);
    setQuizScore(0);
    try {
      labSound?.click();
    } catch {
      // ignore audio error
    }
  };

  // Phase Diagram SVG coordinates for live (T, P) point
  const phaseMarker = useMemo(() => {
    // Map T in [-50, 3500] using a piecewise scale so [-50..250] gets 70% of width and [250..3500] gets 30%
    let xNorm: number;
    if (temperature <= 250) {
      xNorm = ((temperature + 50) / 300) * 0.72;
    } else {
      xNorm = 0.72 + ((temperature - 250) / 3250) * 0.28;
    }
    const yNorm = (pressure - 0.1) / 9.9;
    return {
      cx: 48 + Math.min(1, Math.max(0, xNorm)) * 310,
      cy: 210 - Math.min(1, Math.max(0, yNorm)) * 170,
    };
  }, [temperature, pressure]);

  const answeredCount = activeQuizQuestions.filter((q) => quizAnswers[q.id] !== undefined).length;
  const completedChallengesCount = challenges.filter((c) => completedChallenges[c.id]).length;

  return (
    <PageShell>
      <PageHeader
        title="مختبر حالات المادة والديناميكا الحرارية ثلاثي الأبعاد"
        description="استكشف العلاقة بين درجة الحرارة والضغط وحركة الجسيمات عبر الأطوار الأربعة للمادة (الصلب، السائل، الغاز، البلازما) ومخطط الطور للماء."
        icon={Atom}
        crumbs={[
          { label: 'الرئيسية', to: '/' },
          { label: 'التجارب والمختبرات', to: '/experiments' },
          { label: 'حالات المادة والديناميكا الحرارية' },
        ]}
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={handleResetSimulation}
            className="gap-1.5 rounded-xl border-border bg-card text-foreground hover:bg-accent"
          >
            <RotateCcw className="w-4 h-4" />
            <span>إعادة ضبط المختبر</span>
          </Button>
        }
      />

      {/* Live Metrics Summary Strip */}
      <section aria-label="المؤشرات الفيزيائية اللحظية" className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mb-6">
        <div className="rounded-2xl border border-border bg-card p-3.5 shadow-sm">
          <div className="text-[11px] text-muted-foreground">الحالة الفيزيائية</div>
          <div className="mt-1 text-sm font-bold text-primary truncate">{stateMeta.short}</div>
        </div>
        <div className="rounded-2xl border border-border bg-card p-3.5 shadow-sm">
          <div className="text-[11px] text-muted-foreground">درجة الحرارة</div>
          <div className="mt-1 text-sm font-bold text-foreground font-mono" dir="ltr">
            {temperature}°C • {kelvin.toFixed(0)} K
          </div>
        </div>
        <div className="rounded-2xl border border-border bg-card p-3.5 shadow-sm">
          <div className="text-[11px] text-muted-foreground">نقطة الغليان الحالية</div>
          <div className="mt-1 text-sm font-bold text-foreground font-mono" dir="ltr">
            {boilingPointC.toFixed(1)}°C
          </div>
        </div>
        <div className="rounded-2xl border border-border bg-card p-3.5 shadow-sm">
          <div className="text-[11px] text-muted-foreground">السرعة الجذرية المتوسطة</div>
          <div className="mt-1 text-sm font-bold text-foreground">
            {rmsSpeed} م/ث
          </div>
        </div>
        <div className="rounded-2xl border border-border bg-card p-3.5 shadow-sm">
          <div className="text-[11px] text-muted-foreground">الإنتروبيا المولية</div>
          <div className="mt-1 text-sm font-bold text-foreground">
            {molarEntropy} جول/مول·كلفن
          </div>
        </div>
        <div className="rounded-2xl border border-border bg-card p-3.5 shadow-sm">
          <div className="text-[11px] text-muted-foreground">الحجم المولي</div>
          <div className="mt-1 text-sm font-bold text-foreground">
            {molarVolumeL} لتر/مول
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Simulation & Controls Column */}
        <div className="lg:col-span-2 space-y-5 min-w-0">
          {/* Interactive View Switcher */}
          <div className="rounded-3xl border border-border bg-card p-4 sm:p-5 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 w-full sm:w-auto">
                <Button
                  size="sm"
                  variant={visualTab === 'chamber' ? 'default' : 'outline'}
                  onClick={() => setVisualTab('chamber')}
                  className="text-xs rounded-xl gap-1.5"
                >
                  <Atom className="w-3.5 h-3.5 shrink-0" />
                  <span>الغرفة ثلاثية الأبعاد</span>
                </Button>
                <Button
                  size="sm"
                  variant={visualTab === 'phasediagram' ? 'default' : 'outline'}
                  onClick={() => setVisualTab('phasediagram')}
                  className="text-xs rounded-xl gap-1.5"
                >
                  <Activity className="w-3.5 h-3.5 shrink-0" />
                  <span>مخطط الطور التفاعلي</span>
                </Button>
                <Button
                  size="sm"
                  variant={visualTab === 'transitions' ? 'default' : 'outline'}
                  onClick={() => setVisualTab('transitions')}
                  className="text-xs rounded-xl gap-1.5"
                >
                  <Thermometer className="w-3.5 h-3.5 shrink-0" />
                  <span>التحولات والحرارة الكامنة</span>
                </Button>
              </div>
              <span className="text-xs font-semibold px-3 py-1 rounded-full bg-accent text-accent-foreground border border-border">
                {stateMeta.label}
              </span>
            </div>

            {/* Tab 1: 3D Chamber */}
            {visualTab === 'chamber' && (
              <div className="space-y-3">
                <div
                  data-preserve-dark
                  className="relative w-full h-[360px] sm:h-[460px] rounded-2xl overflow-hidden border border-border bg-slate-950"
                >
                  <SimQualityGate
                    fallback={
                      <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-slate-950 text-slate-100 gap-4">
                        <div className="w-full max-w-md rounded-xl border border-slate-700 bg-slate-900/90 p-5 space-y-3">
                          <p className="text-sm font-bold text-sky-300">
                            العرض المبسط ثنائي الأبعاد لغرفة حالات المادة
                          </p>
                          <div className="rounded-lg border border-slate-800 bg-slate-950 p-4 space-y-2 text-xs">
                            <div className="font-bold text-amber-300">{stateMeta.label}</div>
                            <p className="text-slate-300">{stateMeta.description}</p>
                            <div className="flex flex-wrap justify-center gap-3 pt-1 font-mono text-sky-300" dir="ltr">
                              <span>T = {temperature}°C ({kelvin.toFixed(0)} K)</span>
                              <span>P = {pressure.toFixed(1)} atm</span>
                              <span>T_boil = {boilingPointC.toFixed(1)}°C</span>
                            </div>
                          </div>
                          <p className="text-xs text-slate-400">
                            جهازك أو متصفحك لا يدعم العرض ثلاثي الأبعاد (WebGL)، ويمكنك متابعة جميع القياسات والتحديات ومخطط الطور بسلاسة.
                          </p>
                        </div>
                      </div>
                    }
                  >
                    <Canvas camera={{ position: [0, 1.8, 6.5], fov: 45 }}>
                      <ambientLight intensity={0.65} />
                      <pointLight position={[10, 10, 10]} intensity={1.2} />
                      <pointLight position={[-10, -5, -6]} intensity={0.6} color="#0284c7" />
                      <directionalLight position={[0, 8, 4]} intensity={0.85} />

                      <CinematicCameraController preset={cameraPreset} />

                      <Float speed={0.4} rotationIntensity={0.04} floatIntensity={0.06}>
                        <MatterChamber3D
                          temperature={temperature}
                          pressure={pressure}
                          state={matterState}
                          isPlaying={isPlaying}
                        />
                      </Float>

                      <OrbitControls enablePan={true} enableZoom={true} enableRotate={true} />
                    </Canvas>
                  </SimQualityGate>

                  {/* Playback & Reset Overlay */}
                  <div className="absolute bottom-3 left-3 z-20 flex items-center gap-1.5 bg-slate-900/90 backdrop-blur-md p-1.5 rounded-xl border border-slate-700 shadow-sm">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setIsPlaying((prev) => !prev)}
                      className="h-10 w-10 p-0 text-slate-100 hover:bg-slate-800"
                      title={isPlaying ? 'إيقاف المحاكاة مؤقتاً' : 'تشغيل المحاكاة'}
                      aria-label={isPlaying ? 'إيقاف المحاكاة مؤقتاً' : 'تشغيل المحاكاة'}
                    >
                      {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={handleResetSimulation}
                      className="h-10 w-10 p-0 text-slate-100 hover:bg-slate-800"
                      title="إعادة ضبط المحاكاة"
                      aria-label="إعادة ضبط المحاكاة"
                    >
                      <RotateCcw className="w-4 h-4" />
                    </Button>
                  </div>
                </div>

                {/* Camera Presets Bar (responsive, never clips on mobile) */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <span className="text-xs text-muted-foreground">{stateMeta.description}</span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(
                      [
                        { id: 'overview', label: 'منظور شامل' },
                        { id: 'microscopic', label: 'مجهري بلوري' },
                        { id: 'flow', label: 'محور التدفق' },
                        { id: 'orbit360', label: 'دوران 360°' },
                      ] as const
                    ).map((cam) => (
                      <Button
                        key={cam.id}
                        size="sm"
                        variant={cameraPreset === cam.id ? 'default' : 'outline'}
                        onClick={() => setCameraPreset(cam.id)}
                        className="h-8 text-xs px-2.5 rounded-lg"
                      >
                        {cam.label}
                      </Button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Tab 2: Live Interactive Phase Diagram */}
            {visualTab === 'phasediagram' && (
              <div className="space-y-3">
                <p className="text-xs text-muted-foreground leading-relaxed">
                  يوضح الرسم التالي موقع العينة الحالي على مخطط الطور للماء (الضغط مقابل درجة الحرارة). حرّك منزلقَي الحرارة والضغط لملاحظة انتقال النقطة النشطة عبر منحنى الانصهار (ذي الميل السالب للماء) ومنحنى الغليان.
                </p>
                <div className="w-full rounded-2xl border border-border bg-background p-3 overflow-hidden">
                  <svg viewBox="0 0 400 250" className="w-full h-auto" role="img" aria-label="مخطط الطور التفاعلي للماء">
                    {/* Axes */}
                    <line x1="48" y1="210" x2="370" y2="210" className="stroke-border" strokeWidth="1.5" />
                    <line x1="48" y1="30" x2="48" y2="210" className="stroke-border" strokeWidth="1.5" />

                    {/* Melting line (slight negative slope for water) */}
                    <line x1="88" y1="204" x2="80" y2="35" className="stroke-primary" strokeWidth="2.2" />
                    {/* Boiling curve (Clausius-Clapeyron) */}
                    <path
                      d="M 88 204 Q 155 188 215 112 T 275 40"
                      fill="none"
                      className="stroke-primary"
                      strokeWidth="2.2"
                    />
                    {/* Plasma threshold line */}
                    <line
                      x1="335"
                      y1="35"
                      x2="335"
                      y2="210"
                      className="stroke-destructive"
                      strokeWidth="1.5"
                      strokeDasharray="4 4"
                    />

                    {/* Triple Point */}
                    <circle cx="88" cy="204" r="4" className="fill-primary" />
                    <text x="95" y="202" className="fill-muted-foreground text-[9px]">
                      النقطة الثلاثية
                    </text>

                    {/* Region Labels */}
                    <text x="54" y="105" className="fill-foreground text-[11px] font-bold">صلب</text>
                    <text x="135" y="95" className="fill-foreground text-[11px] font-bold">سائل</text>
                    <text x="235" y="175" className="fill-foreground text-[11px] font-bold">غاز</text>
                    <text x="342" y="120" className="fill-destructive text-[10px] font-bold">بلازما</text>

                    {/* Axis Titles */}
                    <text x="205" y="238" textAnchor="middle" className="fill-muted-foreground text-[10px]">
                      درجة الحرارة (°م)
                    </text>
                    <text
                      x="18"
                      y="120"
                      textAnchor="middle"
                      transform="rotate(-90 18 120)"
                      className="fill-muted-foreground text-[10px]"
                    >
                      الضغط (ضغط جوي)
                    </text>

                    {/* Live State Marker */}
                    <circle cx={phaseMarker.cx} cy={phaseMarker.cy} r="9" className="fill-primary/25" />
                    <circle cx={phaseMarker.cx} cy={phaseMarker.cy} r="4.5" className="fill-primary stroke-card" strokeWidth="1.5" />
                  </svg>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                  <div className="rounded-xl border border-border bg-background p-3">
                    <span className="text-muted-foreground">نقطة الانصهار عند هذا الضغط: </span>
                    <strong className="text-foreground font-mono" dir="ltr">{meltingPointC.toFixed(3)}°C</strong>
                  </div>
                  <div className="rounded-xl border border-border bg-background p-3">
                    <span className="text-muted-foreground">نقطة الغليان عند هذا الضغط: </span>
                    <strong className="text-foreground font-mono" dir="ltr">{boilingPointC.toFixed(1)}°C</strong>
                  </div>
                </div>
              </div>
            )}

            {/* Tab 3: Phase Transitions & Latent Heat */}
            {visualTab === 'transitions' && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="rounded-xl border border-border bg-background p-3.5 space-y-1">
                    <div className="font-bold text-foreground">الحرارة الكامنة للانصهار (للماء)</div>
                    <div className="text-primary font-bold">334 كيلوجول/كغ (6.01 كيلوجول/مول)</div>
                    <p className="text-muted-foreground leading-relaxed">
                      الطاقة اللازمة لتحويل 1 كغ من الجليد إلى ماء سائل عند 0°م دون تغيّر درجة الحرارة.
                    </p>
                  </div>
                  <div className="rounded-xl border border-border bg-background p-3.5 space-y-1">
                    <div className="font-bold text-foreground">الحرارة الكامنة للتبخّر (للماء)</div>
                    <div className="text-primary font-bold">2260 كيلوجول/كغ (40.65 كيلوجول/مول)</div>
                    <p className="text-muted-foreground leading-relaxed">
                      الطاقة اللازمة لتحويل 1 كغ من الماء السائل إلى بخار عند 100°م دون تغيّر درجة الحرارة.
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {PHASE_TRANSITIONS.map((t) => (
                    <div key={t.name} className="rounded-xl border border-border bg-background p-3 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-xs text-foreground">{t.name}</span>
                        <span className="text-[11px] px-2 py-0.5 rounded-full bg-accent text-accent-foreground font-semibold">
                          {t.heat}
                        </span>
                      </div>
                      <div className="text-[11px] text-primary font-semibold">
                        من {t.from} إلى {t.to}
                      </div>
                      <p className="text-[11px] text-muted-foreground leading-relaxed">{t.note}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Thermal & Pressure Control Panel */}
          <div className="rounded-3xl border border-border bg-card p-4 sm:p-5 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-sm font-bold text-foreground flex items-center gap-2">
                <Gauge className="w-4 h-4 text-primary shrink-0" />
                <span>التحكم في المتغيرات الديناميكية الحرارية</span>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={handleResetSimulation}
                className="h-8 text-xs gap-1.5 rounded-lg"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>إعادة ضبط القيم</span>
              </Button>
            </div>

            {/* Quick State Presets */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <Button
                size="sm"
                variant={matterState === 'solid' ? 'default' : 'outline'}
                onClick={() => {
                  setTemperature(-25);
                  setPressure(1.0);
                }}
                className="text-xs gap-1.5 rounded-xl"
              >
                <Snowflake className="w-3.5 h-3.5 shrink-0" />
                <span>صلب (-25°م)</span>
              </Button>
              <Button
                size="sm"
                variant={matterState === 'liquid' ? 'default' : 'outline'}
                onClick={() => {
                  setTemperature(40);
                  setPressure(1.0);
                }}
                className="text-xs gap-1.5 rounded-xl"
              >
                <Droplets className="w-3.5 h-3.5 shrink-0" />
                <span>سائل (40°م)</span>
              </Button>
              <Button
                size="sm"
                variant={matterState === 'gas' ? 'default' : 'outline'}
                onClick={() => {
                  setTemperature(250);
                  setPressure(1.0);
                }}
                className="text-xs gap-1.5 rounded-xl"
              >
                <Wind className="w-3.5 h-3.5 shrink-0" />
                <span>غاز (250°م)</span>
              </Button>
              <Button
                size="sm"
                variant={matterState === 'plasma' ? 'default' : 'outline'}
                onClick={() => {
                  setTemperature(3000);
                  setPressure(1.0);
                }}
                className="text-xs gap-1.5 rounded-xl"
              >
                <Zap className="w-3.5 h-3.5 shrink-0" />
                <span>بلازما (3000°م)</span>
              </Button>
            </div>

            {/* Temperature Slider */}
            <div className="space-y-2.5 p-3.5 rounded-2xl bg-background border border-border">
              <div className="flex flex-wrap justify-between items-center gap-2 text-xs">
                <span className="flex items-center gap-1.5 font-semibold text-foreground">
                  <Flame className="w-3.5 h-3.5 text-destructive shrink-0" />
                  <span>درجة حرارة العينة</span>
                </span>
                <span className="font-mono text-primary font-bold" dir="ltr">
                  {temperature}°C ({kelvin.toFixed(1)} K)
                </span>
              </div>
              <Slider
                value={[temperature]}
                onValueChange={(val) => setTemperature(val[0])}
                min={-50}
                max={3500}
                step={5}
                aria-label="منزلق درجة حرارة العينة"
              />
              <div className="flex flex-wrap justify-between gap-2 text-[11px] text-muted-foreground">
                <span>-50°م (تجميد)</span>
                <span>0°م (انصهار)</span>
                <span>{boilingPointC.toFixed(0)}°م (غليان حالي)</span>
                <span>2500°م+ (بلازما)</span>
              </div>
            </div>

            {/* Pressure Slider */}
            <div className="space-y-2.5 p-3.5 rounded-2xl bg-background border border-border">
              <div className="flex flex-wrap justify-between items-center gap-2 text-xs">
                <span className="font-semibold text-foreground">الضغط المسلّط بواسطة المكبس</span>
                <span className="font-bold text-primary">
                  {pressure.toFixed(1)} ضغط جوي
                </span>
              </div>
              <Slider
                value={[pressure]}
                onValueChange={(val) => setPressure(Number(val[0].toFixed(1)))}
                min={0.1}
                max={10.0}
                step={0.1}
                aria-label="منزلق الضغط المسلط بواسطة المكبس"
              />
              <div className="flex flex-wrap justify-between gap-2 text-[11px] text-muted-foreground">
                <span>0.1 ضغط جوي (مرتفع شاهق)</span>
                <span>1.0 ضغط جوي (قياسي)</span>
                <span>10.0 ضغط جوي (انضغاط عالٍ)</span>
              </div>
            </div>
          </div>

          {/* Interactive Lab Challenges */}
          <div className="rounded-3xl border border-border bg-card p-4 sm:p-5 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Target className="w-4 h-4 text-primary shrink-0" />
                <h2 className="text-sm font-bold text-foreground">
                  التحديات المعملية التفاعلية ({completedChallengesCount} / {challenges.length})
                </h2>
              </div>
              {completedChallengesCount > 0 && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleResetChallenges}
                  className="h-8 text-xs gap-1 rounded-lg"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>إعادة التحديات</span>
                </Button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {challenges.map((ch) => {
                const isDone = Boolean(completedChallenges[ch.id]);
                return (
                  <div
                    key={ch.id}
                    className={`rounded-2xl border p-3.5 space-y-2 transition-colors ${
                      isDone
                        ? 'border-success bg-success/10'
                        : 'border-border bg-background'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-xs font-bold text-foreground">{ch.title}</h3>
                      <span
                        className={`shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                          isDone
                            ? 'bg-success/15 text-success'
                            : 'bg-secondary text-muted-foreground'
                        }`}
                      >
                        {isDone ? <Check className="w-3 h-3" /> : <CheckCircle2 className="w-3 h-3" />}
                        <span>{isDone ? 'مكتمل' : 'قيد التنفيذ'}</span>
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground leading-relaxed">{ch.description}</p>
                    <div className="text-[11px] font-semibold text-primary">
                      الهدف: {ch.target}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Side Pedagogical & Quiz Column */}
        <div className="space-y-5 min-w-0">
          {/* Scientific Formulas & Facts Card */}
          <div className="rounded-3xl border border-border bg-card p-4 sm:p-5 shadow-sm space-y-4">
            <div className="flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-primary shrink-0" />
              <h2 className="text-sm font-bold text-foreground">القوانين والثوابت الفيزيائية</h2>
            </div>

            <div className="space-y-2.5">
              <div className="rounded-xl border border-border bg-background p-3 space-y-1">
                <div className="text-xs font-bold text-foreground">متوسط السرعة الجذرية للغاز</div>
                <div className="font-mono text-xs text-primary font-bold" dir="ltr">
                  v_rms = √(3 · R · T / M)
                </div>
                <p className="text-[11px] text-muted-foreground">
                  حيث R = 8.314 جول/(مول·كلفن) وM = 0.018015 كغ/مول لبخار الماء.
                </p>
              </div>

              <div className="rounded-xl border border-border bg-background p-3 space-y-1">
                <div className="text-xs font-bold text-foreground">متوسط الطاقة الحركية المولية</div>
                <div className="font-mono text-xs text-primary font-bold" dir="ltr">
                  E_k = (3/2) · R · T = {avgKineticEnergyKj} kJ/mol
                </div>
                <p className="text-[11px] text-muted-foreground">
                  تتناسب الطاقة الحركية الانتقالية طردياً مع درجة الحرارة المطلقة بالكلفن.
                </p>
              </div>

              <div className="rounded-xl border border-border bg-background p-3 space-y-1">
                <div className="text-xs font-bold text-foreground">معادلة كلاوزيوس-كلابيرون</div>
                <div className="font-mono text-xs text-primary font-bold" dir="ltr">
                  dP / dT = ΔH / (T · ΔV)
                </div>
                <p className="text-[11px] text-muted-foreground">
                  تفسر تغيّر درجة الغليان والانصهار بتغيّر الضغط المسلّط على المادة.
                </p>
              </div>

              <div className="rounded-xl border border-border bg-background p-3 space-y-1">
                <div className="text-xs font-bold text-foreground">قانون الغاز المثالي</div>
                <div className="font-mono text-xs text-primary font-bold" dir="ltr">
                  P · V = n · R · T
                </div>
                <p className="text-[11px] text-muted-foreground">
                  عند زيادة الضغط ينخفض الحجم المولي للغاز عكسياً عند ثبات درجة الحرارة.
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-border bg-background p-3.5 space-y-2">
              <h3 className="text-xs font-bold text-foreground">حقائق علمية دقيقة</h3>
              <ul className="text-xs text-muted-foreground space-y-1.5 list-disc list-inside leading-relaxed">
                <li>
                  يمتلك الماء ميلاً سالباً لمنحنى الانصهار لأن الجليد أقل كثافة من الماء السائل، لذا فإن زيادة الضغط تخفض درجة انصهاره.
                </li>
                <li>
                  تبلغ درجة حرارة النقطة الثلاثية للماء 0.01°م عند ضغط 0.006 ضغط جوي، وتبلغ النقطة الحرجة 374°م عند 218 ضغط جوي.
                </li>
                <li>
                  تشكّل البلازما أكثر من 99% من المادة المرئية في الكون مثل النجوم والبرق والشفق القطبي.
                </li>
              </ul>
            </div>
          </div>

          {/* Curriculum Quiz Section (15-question bank, fresh questions per retry) */}
          <div className="rounded-3xl border border-border bg-card p-4 sm:p-5 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <HelpCircle className="w-4 h-4 text-primary shrink-0" />
                <div>
                  <h2 className="text-sm font-bold text-foreground">اختبار الفهم</h2>
                  <p className="text-[11px] text-muted-foreground">
                    الجولة {quizRoundNumber} • {activeQuizQuestions.length} أسئلة من أصل {QUIZ_BANK.length} سؤالاً
                  </p>
                </div>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={handleRetryNewRound}
                className="h-8 text-xs gap-1.5 rounded-lg shrink-0"
                title="توليد أسئلة جديدة"
                aria-label="توليد أسئلة جديدة"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>أسئلة جديدة</span>
              </Button>
            </div>

            <div className="space-y-3.5">
              {activeQuizQuestions.map((q, index) => (
                <div
                  key={`${quizRoundNumber}-${q.id}`}
                  className="rounded-2xl border border-border bg-background p-3.5 space-y-2.5"
                >
                  <h3 className="text-xs font-bold text-foreground leading-relaxed">
                    {index + 1}. {q.question}
                  </h3>
                  <div className="space-y-1.5">
                    {q.options.map((opt, oIdx) => {
                      const isSelected = quizAnswers[q.id] === oIdx;
                      const isCorrect = q.correctIndex === oIdx;

                      let btnStyle =
                        'bg-card border-border text-foreground hover:bg-accent hover:text-accent-foreground';
                      if (quizSubmitted) {
                        if (isCorrect) {
                          btnStyle = 'bg-success/10 border-success text-foreground font-semibold';
                        } else if (isSelected) {
                          btnStyle = 'bg-destructive/10 border-destructive text-foreground';
                        } else {
                          btnStyle = 'bg-card border-border text-muted-foreground opacity-80';
                        }
                      } else if (isSelected) {
                        btnStyle = 'bg-primary text-primary-foreground border-primary font-semibold';
                      }

                      return (
                        <button
                          key={oIdx}
                          type="button"
                          disabled={quizSubmitted}
                          onClick={() => handleAnswerQuiz(q.id, oIdx)}
                          className={`w-full text-right p-2.5 text-xs rounded-xl border transition-colors leading-relaxed ${btnStyle}`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                  {quizSubmitted && (
                    <div className="p-2.5 rounded-xl bg-card border border-border text-[11px] text-muted-foreground leading-relaxed">
                      <span className="font-bold text-primary">التفسير العلمي: </span>
                      {q.explanation}
                    </div>
                  )}
                </div>
              ))}
            </div>

            {!quizSubmitted ? (
              <div className="space-y-2">
                <Button
                  onClick={handleSubmitQuiz}
                  disabled={answeredCount < activeQuizQuestions.length}
                  className="w-full h-10 text-xs font-bold rounded-xl"
                >
                  {answeredCount < activeQuizQuestions.length
                    ? `أجب عن جميع الأسئلة أولاً (${answeredCount}/${activeQuizQuestions.length})`
                    : 'تسليم الإجابات وتقييم الفهم'}
                </Button>
                {answeredCount > 0 && (
                  <Button
                    variant="outline"
                    onClick={handleRetrySameRound}
                    className="w-full h-9 text-xs rounded-xl"
                  >
                    مسح الإجابات الحالية
                  </Button>
                )}
              </div>
            ) : (
              <div className="rounded-2xl border border-primary/40 bg-background p-4 text-center space-y-3">
                <div className="space-y-1">
                  <div className="text-sm font-bold text-foreground">
                    النتيجة: {quizScore} من {activeQuizQuestions.length}
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {quizScore === activeQuizQuestions.length
                      ? 'أداء ممتاز! لقد أتقنت مفاهيم حالات المادة والديناميكا الحرارية بدقة.'
                      : 'راجع التفسيرات العلمية أعلاه ثم جرّب جولة جديدة بأسئلة مختلفة لتعزيز فهمك.'}
                  </p>
                </div>
                <div className="flex flex-col sm:flex-row gap-2">
                  <Button
                    onClick={handleRetryNewRound}
                    className="flex-1 h-10 text-xs font-bold rounded-xl gap-1.5"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>إعادة المحاولة بأسئلة جديدة</span>
                  </Button>
                  <Button
                    variant="outline"
                    onClick={handleRetrySameRound}
                    className="flex-1 h-10 text-xs rounded-xl gap-1.5"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>إعادة نفس الجولة</span>
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </PageShell>
  );
};

export default StatesOfMatterSimulation;
