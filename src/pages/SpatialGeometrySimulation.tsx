import React, { useRef, useEffect, useState, useCallback, useMemo } from 'react';
import { PageShell, PageHeader } from '@/components/layout/PageShell';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import {
  Play,
  Pause,
  RotateCcw,
  Box,
  BookOpen,
  HelpCircle,
  RefreshCw,
  SlidersHorizontal,
  Move3d,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { labSound } from '@/utils/labAudio';

type ShapeType = 'cube' | 'sphere' | 'cylinder' | 'cone' | 'pyramid';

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

const DEFAULT_SHAPE: ShapeType = 'cube';
const DEFAULT_SIZE = 100;
const DEFAULT_ROTATION_SPEED = 1;
const DEFAULT_YAW = 0.55;
const DEFAULT_PITCH = 0.35;
const QUIZ_ROUND_SIZE = 6;

const SHAPE_OPTIONS: { id: ShapeType; label: string; sizeLabel: string }[] = [
  { id: 'cube', label: 'مكعب', sizeLabel: 'طول الحرف (a)' },
  { id: 'sphere', label: 'كرة', sizeLabel: 'قطر الكرة (2r)' },
  { id: 'cylinder', label: 'أسطوانة', sizeLabel: 'الارتفاع والقطر (h = 2r)' },
  { id: 'cone', label: 'مخروط', sizeLabel: 'الارتفاع والقطر (h = 2r)' },
  { id: 'pyramid', label: 'هرم رباعي', sizeLabel: 'ضلع القاعدة والارتفاع (a = h)' },
];

function formatNumber(value: number): string {
  return value.toLocaleString('en-US', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
}

const QUIZ_BANK: QuizQuestion[] = [
  {
    id: 1,
    question: 'ما حجم مكعب طول حرفه 3 وحدات؟',
    options: ['9 وحدات مكعبة', '27 وحدة مكعبة', '18 وحدة مكعبة', '12 وحدة مكعبة'],
    correctIndex: 1,
    explanation: 'حجم المكعب = a³ = 3³ = 27 وحدة مكعبة.',
  },
  {
    id: 2,
    question: 'كم عدد الأوجه الكلية للهرم رباعي القاعدة؟',
    options: ['3 أوجه', '4 أوجه', '5 أوجه', '6 أوجه'],
    correctIndex: 2,
    explanation: 'يتكوّن الهرم رباعي القاعدة من 4 أوجه جانبية مثلثة + وجه واحد للقاعدة المربعة = 5 أوجه.',
  },
  {
    id: 3,
    question: 'ما نسبة حجم المخروط الدائري القائم إلى حجم الأسطوانة التي تشترك معه في القاعدة والارتفاع؟',
    options: ['النصف (1/2)', 'الثلث (1/3)', 'الثلثان (2/3)', 'الربع (1/4)'],
    correctIndex: 1,
    explanation: 'حجم المخروط = (1/3) × πr²h، وهو يساوي ثلث حجم الأسطوانة ذات نصف القطر والارتفاع نفسهما.',
  },
  {
    id: 4,
    question: 'ما مساحة سطح كرة نصف قطرها 5 وحدات؟',
    options: ['100π وحدة مربعة', '(500/3)π وحدة مربعة', '25π وحدة مربعة', '50π وحدة مربعة'],
    correctIndex: 0,
    explanation: 'مساحة سطح الكرة = 4πr² = 4π × 5² = 100π وحدة مربعة.',
  },
  {
    id: 5,
    question: 'أيّ مجسم هندسي يحقق أكبر حجم ممكن مقابل أصغر مساحة سطح؟',
    options: ['المكعب', 'الكرة', 'الأسطوانة', 'الهرم'],
    correctIndex: 1,
    explanation: 'الكرة تمتلك أكبر نسبة حجم إلى مساحة سطح بين جميع المجسمات، ولهذا تتخذ فقاعات الصابون وقطرات الماء شكلاً كروياً.',
  },
  {
    id: 6,
    question: 'كم عدد الأحرف وعدد الرؤوس في المكعب؟',
    options: ['8 أحرف و6 رؤوس', '6 أحرف و12 رأساً', '12 حرفاً و8 رؤوس', '10 أحرف و8 رؤوس'],
    correctIndex: 2,
    explanation: 'للمكعب 6 أوجه مربعة متطابقة و12 حرفاً متساوياً و8 رؤوس.',
  },
  {
    id: 7,
    question: 'ما المساحة الكلية لسطح مكعب طول حرفه 4 وحدات؟',
    options: ['64 وحدة مربعة', '48 وحدة مربعة', '96 وحدة مربعة', '32 وحدة مربعة'],
    correctIndex: 2,
    explanation: 'المساحة الكلية للمكعب = 6a² = 6 × 4² = 6 × 16 = 96 وحدة مربعة.',
  },
  {
    id: 8,
    question: 'ما حجم متوازي مستطيلات أبعاده 5 و4 و3 وحدات؟',
    options: ['12 وحدة مكعبة', '60 وحدة مكعبة', '47 وحدة مكعبة', '94 وحدة مكعبة'],
    correctIndex: 1,
    explanation: 'حجم متوازي المستطيلات = الطول × العرض × الارتفاع = 5 × 4 × 3 = 60 وحدة مكعبة.',
  },
  {
    id: 9,
    question: 'ما المساحة الكلية لسطح متوازي مستطيلات أبعاده 4 و3 و2 وحدات؟',
    options: ['52 وحدة مربعة', '24 وحدة مربعة', '26 وحدة مربعة', '48 وحدة مربعة'],
    correctIndex: 0,
    explanation: 'المساحة الكلية = 2(الطول×العرض + الطول×الارتفاع + العرض×الارتفاع) = 2(12 + 8 + 6) = 52 وحدة مربعة.',
  },
  {
    id: 10,
    question: 'ما حجم أسطوانة دائرية قائمة نصف قطر قاعدتها 3 وحدات وارتفاعها 5 وحدات؟',
    options: ['15π وحدة مكعبة', '30π وحدة مكعبة', '45π وحدة مكعبة', '75π وحدة مكعبة'],
    correctIndex: 2,
    explanation: 'حجم الأسطوانة = πr²h = π × 3² × 5 = 45π وحدة مكعبة.',
  },
  {
    id: 11,
    question: 'أيّ قانون يمثّل المساحة الجانبية لأسطوانة دائرية قائمة نصف قطرها r وارتفاعها h؟',
    options: ['2πrh', 'πr²h', '2πr²', '4πr²'],
    correctIndex: 0,
    explanation: 'عند فرد السطح الجانبي للأسطوانة ينتج مستطيل طوله محيط القاعدة (2πr) وعرضه الارتفاع (h)، فتكون المساحة الجانبية 2πrh.',
  },
  {
    id: 12,
    question: 'ما حجم مخروط دائري قائم نصف قطر قاعدته 3 وحدات وارتفاعه 4 وحدات؟',
    options: ['36π وحدة مكعبة', '12π وحدة مكعبة', '16π وحدة مكعبة', '9π وحدة مكعبة'],
    correctIndex: 1,
    explanation: 'حجم المخروط = (1/3)πr²h = (1/3) × π × 9 × 4 = 12π وحدة مكعبة.',
  },
  {
    id: 13,
    question: 'ما حجم كرة نصف قطرها 3 وحدات؟',
    options: ['9π وحدة مكعبة', '12π وحدة مكعبة', '27π وحدة مكعبة', '36π وحدة مكعبة'],
    correctIndex: 3,
    explanation: 'حجم الكرة = (4/3)πr³ = (4/3) × π × 27 = 36π وحدة مكعبة.',
  },
  {
    id: 14,
    question: 'ما حجم هرم قاعدته مربعة طول ضلعها 6 وحدات وارتفاعه العمودي 5 وحدات؟',
    options: ['180 وحدة مكعبة', '90 وحدة مكعبة', '60 وحدة مكعبة', '30 وحدة مكعبة'],
    correctIndex: 2,
    explanation: 'حجم الهرم = (1/3) × مساحة القاعدة × الارتفاع = (1/3) × 36 × 5 = 60 وحدة مكعبة.',
  },
  {
    id: 15,
    question: 'ما الصيغة الصحيحة لعلاقة أويلر للمجسمات متعددة السطوح المحدّبة (حيث V عدد الرؤوس وE عدد الأحرف وF عدد الأوجه)؟',
    options: ['V + E + F = 2', 'V − E + F = 2', 'V + E − F = 2', 'V − E − F = 2'],
    correctIndex: 1,
    explanation: 'تنص صيغة أويلر على أن V − E + F = 2؛ ففي المكعب مثلاً: 8 − 12 + 6 = 2، وفي الهرم الرباعي: 5 − 8 + 5 = 2.',
  },
  {
    id: 16,
    question: 'إذا تضاعف طول حرف مكعب إلى مثليه، فكم مرة يتضاعف حجمه؟',
    options: ['مرتين', '4 مرات', '6 مرات', '8 مرات'],
    correctIndex: 3,
    explanation: 'يتناسب الحجم مع مكعب الطول: (2a)³ = 8a³، لذا يتضاعف الحجم 8 مرات عند مضاعفة طول الحرف.',
  },
];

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

const SpatialGeometrySimulation: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const seenQuestionsRef = useRef<number[]>([]);

  // Core simulation state
  const [isPlaying, setIsPlaying] = useState(() => {
    if (typeof window === 'undefined') return true;
    return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });
  const [shape, setShape] = useState<ShapeType>(DEFAULT_SHAPE);
  const [size, setSize] = useState(DEFAULT_SIZE);
  const [rotationSpeed, setRotationSpeed] = useState(DEFAULT_ROTATION_SPEED);
  const [isDragging, setIsDragging] = useState(false);

  // 3D rotation angles (yaw = horizontal Y-axis, pitch = vertical X-axis)
  const yawRef = useRef(DEFAULT_YAW);
  const pitchRef = useRef(DEFAULT_PITCH);
  const draggingRef = useRef(false);
  const lastPointerRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  // Quiz state
  const [quizRoundNumber, setQuizRoundNumber] = useState(1);
  const [quizSlots, setQuizSlots] = useState<QuizSlot[]>(() =>
    buildQuizRound(QUIZ_BANK, QUIZ_ROUND_SIZE, [])
  );
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [quizScore, setQuizScore] = useState(0);

  const getShapeInfo = useCallback(() => {
    const a = size;
    const r = size / 2;
    switch (shape) {
      case 'cube':
        return {
          name: 'مكعب',
          dimensionText: `طول الحرف = ${a} وحدة`,
          volume: Math.pow(a, 3),
          surfaceArea: 6 * Math.pow(a, 2),
          topology: '6 أوجه • 12 حرفاً • 8 رؤوس',
        };
      case 'sphere':
        return {
          name: 'كرة',
          dimensionText: `نصف القطر = ${r} وحدة`,
          volume: (4 / 3) * Math.PI * Math.pow(r, 3),
          surfaceArea: 4 * Math.PI * Math.pow(r, 2),
          topology: 'سطح منحنٍ متصل واحد',
        };
      case 'cylinder':
        return {
          name: 'أسطوانة قائمة',
          dimensionText: `نصف القطر = ${r} وحدة • الارتفاع = ${a} وحدة`,
          volume: Math.PI * Math.pow(r, 2) * a,
          surfaceArea: 2 * Math.PI * r * (r + a),
          topology: 'قاعدتان دائريتان + سطح جانبي منحنٍ',
        };
      case 'cone': {
        const slant = Math.sqrt(r * r + a * a);
        return {
          name: 'مخروط قائم',
          dimensionText: `نصف القطر = ${r} وحدة • الارتفاع = ${a} وحدة`,
          volume: (1 / 3) * Math.PI * Math.pow(r, 2) * a,
          surfaceArea: Math.PI * r * (r + slant),
          topology: 'قاعدة دائرية + رأس واحد + سطح جانبي',
        };
      }
      case 'pyramid': {
        const slant = Math.sqrt(r * r + a * a);
        return {
          name: 'هرم رباعي منتظم',
          dimensionText: `ضلع القاعدة = ${a} وحدة • الارتفاع = ${a} وحدة`,
          volume: (1 / 3) * Math.pow(a, 2) * a,
          surfaceArea: Math.pow(a, 2) + 2 * a * slant,
          topology: '5 أوجه • 8 أحرف • 5 رؤوس',
        };
      }
    }
  }, [shape, size]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = canvas.offsetWidth;
    const H = canvas.offsetHeight;
    if (W === 0 || H === 0) return;

    ctx.clearRect(0, 0, W, H);

    // Subtle dark canvas backdrop for crisp 3D wireframe contrast
    ctx.fillStyle = '#0b1120';
    ctx.fillRect(0, 0, W, H);

    const cx = W / 2;
    const cy = W < 420 ? H * 0.58 : H * 0.52;
    const minDim = Math.min(W, H);
    const maxVisualSpan = minDim * (W < 420 ? 0.4 : 0.44);
    const s = (size / 180) * maxVisualSpan;

    // Subtle background coordinate grid (single batched path)
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.12)';
    ctx.lineWidth = 1;
    const gridStep = 36;
    ctx.beginPath();
    for (let x = cx % gridStep; x < W; x += gridStep) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
    }
    for (let y = cy % gridStep; y < H; y += gridStep) {
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
    }
    ctx.stroke();

    ctx.save();
    ctx.translate(cx, cy);

    const cosY = Math.cos(yawRef.current);
    const sinY = Math.sin(yawRef.current);
    const cosX = Math.cos(pitchRef.current);
    const sinX = Math.sin(pitchRef.current);
    const focal = Math.max(440, minDim * 1.6);

    // Proper 3D Yaw (Y-axis) then Pitch (X-axis) rotation with perspective projection
    const project = (x: number, y: number, z: number): [number, number] => {
      const x1 = x * cosY - z * sinY;
      const z1 = x * sinY + z * cosY;
      const y2 = y * cosX - z1 * sinX;
      const z2 = y * sinX + z1 * cosX;
      const scale = focal / Math.max(90, focal + z2);
      return [x1 * scale, y2 * scale];
    };

    const addSegment = (
      x1: number,
      y1: number,
      z1: number,
      x2: number,
      y2: number,
      z2: number
    ) => {
      const [px1, py1] = project(x1, y1, z1);
      const [px2, py2] = project(x2, y2, z2);
      ctx.moveTo(px1, py1);
      ctx.lineTo(px2, py2);
    };

    // Draw subtle 3D reference axes (X, Y, Z) in one batched stroke
    const axisLen = minDim * 0.32;
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.22)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    addSegment(-axisLen, 0, 0, axisLen, 0, 0);
    addSegment(0, -axisLen, 0, 0, axisLen, 0);
    addSegment(0, 0, -axisLen, 0, 0, axisLen);
    ctx.stroke();

    const isLightPerf =
      typeof document !== 'undefined' &&
      (document.documentElement.dataset.perfTier === 'light' || W < 420);

    const h = s / 2;
    if (shape === 'cube') {
      const v: [number, number, number][] = [
        [-h, -h, -h],
        [h, -h, -h],
        [h, h, -h],
        [-h, h, -h],
        [-h, -h, h],
        [h, -h, h],
        [h, h, h],
        [-h, h, h],
      ];
      const edges = [
        [0, 1],
        [1, 2],
        [2, 3],
        [3, 0],
        [4, 5],
        [5, 6],
        [6, 7],
        [7, 4],
        [0, 4],
        [1, 5],
        [2, 6],
        [3, 7],
      ];
      const frontVerts = [0, 1, 2, 3].map((i) => project(...v[i]));
      ctx.fillStyle = 'rgba(56, 189, 248, 0.12)';
      ctx.beginPath();
      frontVerts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = 'rgba(56, 189, 248, 0.9)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      edges.forEach(([a, b]) => addSegment(...v[a], ...v[b]));
      ctx.stroke();
    } else if (shape === 'sphere') {
      const r = s / 2;
      const latSteps = isLightPerf ? 8 : 10;
      const lonSteps = isLightPerf ? 12 : 16;

      // Latitude rings (batched)
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.58)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      for (let lat = 1; lat < latSteps; lat++) {
        const theta = (lat / latSteps) * Math.PI;
        const sinT = Math.sin(theta);
        const y = r * Math.cos(theta);
        for (let lon = 0; lon < lonSteps; lon++) {
          const phi1 = (lon / lonSteps) * 2 * Math.PI;
          const phi2 = ((lon + 1) / lonSteps) * 2 * Math.PI;
          addSegment(
            r * sinT * Math.cos(phi1),
            y,
            r * sinT * Math.sin(phi1),
            r * sinT * Math.cos(phi2),
            y,
            r * sinT * Math.sin(phi2)
          );
        }
      }
      ctx.stroke();

      // Longitude meridians (batched)
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (let lat = 0; lat < latSteps; lat++) {
        const theta1 = (lat / latSteps) * Math.PI;
        const theta2 = ((lat + 1) / latSteps) * Math.PI;
        const sinT1 = Math.sin(theta1);
        const sinT2 = Math.sin(theta2);
        const y1 = r * Math.cos(theta1);
        const y2 = r * Math.cos(theta2);
        for (let lon = 0; lon < lonSteps; lon++) {
          const phi = (lon / lonSteps) * 2 * Math.PI;
          const cosP = Math.cos(phi);
          const sinP = Math.sin(phi);
          addSegment(
            r * sinT1 * cosP,
            y1,
            r * sinT1 * sinP,
            r * sinT2 * cosP,
            y2,
            r * sinT2 * sinP
          );
        }
      }
      ctx.stroke();
    } else if (shape === 'cylinder') {
      const r = s / 2;
      const segments = isLightPerf ? 18 : 24;

      ctx.strokeStyle = 'rgba(56, 189, 248, 0.9)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i < segments; i++) {
        const a1 = (i / segments) * 2 * Math.PI;
        const a2 = ((i + 1) / segments) * 2 * Math.PI;
        const x1 = r * Math.cos(a1);
        const z1 = r * Math.sin(a1);
        const x2 = r * Math.cos(a2);
        const z2 = r * Math.sin(a2);
        addSegment(x1, -h, z1, x2, -h, z2);
        addSegment(x1, h, z1, x2, h, z2);
      }
      ctx.stroke();

      ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      for (let i = 0; i < segments; i += 2) {
        const a1 = (i / segments) * 2 * Math.PI;
        const x1 = r * Math.cos(a1);
        const z1 = r * Math.sin(a1);
        addSegment(x1, -h, z1, x1, h, z1);
      }
      ctx.stroke();
    } else if (shape === 'cone') {
      const r = s / 2;
      const segments = isLightPerf ? 18 : 24;

      ctx.strokeStyle = 'rgba(56, 189, 248, 0.9)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i < segments; i++) {
        const a1 = (i / segments) * 2 * Math.PI;
        const a2 = ((i + 1) / segments) * 2 * Math.PI;
        addSegment(r * Math.cos(a1), h, r * Math.sin(a1), r * Math.cos(a2), h, r * Math.sin(a2));
      }
      ctx.stroke();

      ctx.strokeStyle = 'rgba(56, 189, 248, 0.5)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let i = 0; i < segments; i += 2) {
        const a1 = (i / segments) * 2 * Math.PI;
        addSegment(r * Math.cos(a1), h, r * Math.sin(a1), 0, -h, 0);
      }
      ctx.stroke();
    } else if (shape === 'pyramid') {
      const v: [number, number, number][] = [
        [-h, h, -h],
        [h, h, -h],
        [h, h, h],
        [-h, h, h],
        [0, -h, 0],
      ];
      const edges = [
        [0, 1],
        [1, 2],
        [2, 3],
        [3, 0],
        [0, 4],
        [1, 4],
        [2, 4],
        [3, 4],
      ];
      const baseVerts = [0, 1, 2, 3].map((i) => project(...v[i]));
      ctx.fillStyle = 'rgba(56, 189, 248, 0.12)';
      ctx.beginPath();
      baseVerts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = 'rgba(56, 189, 248, 0.9)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      edges.forEach(([a, b]) => addSegment(...v[a], ...v[b]));
      ctx.stroke();
    }

    ctx.restore();

    // Compact RTL HUD overlay inside canvas
    const currentInfo = getShapeInfo();
    const boxW = Math.min(248, W - 24);
    const boxX = W - boxW - 12;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.84)';
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(boxX, 12, boxW, 74, 10);
    ctx.fill();
    ctx.stroke();

    ctx.save();
    ctx.direction = 'rtl';
    ctx.textAlign = 'right';
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 13px Cairo, sans-serif';
    ctx.fillText(`المجسم: ${currentInfo.name}`, W - 22, 33, boxW - 20);
    ctx.font = '12px Cairo, sans-serif';
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText(
      `الحجم: ${formatNumber(currentInfo.volume)} وحدة³`,
      W - 22,
      53,
      boxW - 20
    );
    ctx.fillText(
      `مساحة السطح: ${formatNumber(currentInfo.surfaceArea)} وحدة²`,
      W - 22,
      73,
      boxW - 20
    );
    ctx.restore();
  }, [shape, size, getShapeInfo]);

  // Resize observer with safe setTransform for DPR (capped at 2 for mobile smoothness)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const resizeCanvas = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      canvas.width = Math.max(1, Math.round(rect.width * dpr));
      canvas.height = Math.max(1, Math.round(rect.height * dpr));
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      draw();
    };
    resizeCanvas();
    const observer = new ResizeObserver(resizeCanvas);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [draw]);

  // Delta-timed animation loop: only runs continuously when auto-rotating and tab is visible
  useEffect(() => {
    draw();
    if (!isPlaying || rotationSpeed <= 0) {
      return;
    }

    let lastTime = performance.now();
    const animate = (now: number) => {
      const dt = Math.min(50, Math.max(0, now - lastTime));
      lastTime = now;
      if (!draggingRef.current && !document.hidden) {
        yawRef.current += (dt / 16.67) * 0.01 * rotationSpeed;
        draw();
      }
      animRef.current = requestAnimationFrame(animate);
    };
    animRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animRef.current);
  }, [isPlaying, draw, rotationSpeed]);

  // Mouse & touch drag handlers for free 3D rotation
  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    draggingRef.current = true;
    setIsDragging(true);
    lastPointerRef.current = { x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!draggingRef.current) return;
    const dx = e.clientX - lastPointerRef.current.x;
    const dy = e.clientY - lastPointerRef.current.y;
    lastPointerRef.current = { x: e.clientX, y: e.clientY };

    yawRef.current += dx * 0.01;
    pitchRef.current = Math.max(
      -Math.PI / 2 + 0.08,
      Math.min(Math.PI / 2 - 0.08, pitchRef.current + dy * 0.01)
    );
    draw();
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    setIsDragging(false);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  // Full reset: restores angles AND size, shape, rotationSpeed, and isPlaying to defaults
  const handleResetAll = () => {
    yawRef.current = DEFAULT_YAW;
    pitchRef.current = DEFAULT_PITCH;
    setShape(DEFAULT_SHAPE);
    setSize(DEFAULT_SIZE);
    setRotationSpeed(DEFAULT_ROTATION_SPEED);
    setIsPlaying(true);
    try {
      labSound?.click();
    } catch {
      // ignore audio error
    }
  };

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

  const info = getShapeInfo();
  const activeShapeOption = SHAPE_OPTIONS.find((item) => item.id === shape) ?? SHAPE_OPTIONS[0];
  const answeredCount = activeQuizQuestions.filter((q) => quizAnswers[q.id] !== undefined).length;

  return (
    <PageShell>
      <PageHeader
        title="الهندسة الفراغية التفاعلية"
        description="استكشف المجسمات ثلاثية الأبعاد وخصائصها الهندسية (الحجم، مساحة السطح، والأوجه والأحرف والرؤوس) مع تدوير حر باللمس والفأرة."
        icon={Box}
        crumbs={[
          { label: 'الرئيسية', to: '/' },
          { label: 'التجارب والمختبرات', to: '/experiments' },
          { label: 'الهندسة الفراغية التفاعلية' },
        ]}
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={handleResetAll}
            className="min-h-[42px] sm:min-h-[38px] gap-1.5 rounded-xl border-border bg-card text-foreground hover:bg-accent"
            title="إعادة ضبط التجربة بالكامل"
            aria-label="إعادة ضبط التجربة بالكامل"
          >
            <RotateCcw className="w-4 h-4" />
            <span>إعادة ضبط التجربة</span>
          </Button>
        }
      />

      {/* Live Measurements Strip */}
      <section aria-label="القياسات الهندسية اللحظية" className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
        <div className="rounded-2xl border border-border bg-card p-3.5 shadow-sm min-w-0">
          <div className="text-[11px] text-muted-foreground">المجسم المختار</div>
          <div className="mt-1 text-sm font-bold text-primary leading-snug break-words">{info.name}</div>
          <div className="mt-0.5 text-[11px] text-muted-foreground leading-snug break-words">{info.dimensionText}</div>
        </div>
        <div className="rounded-2xl border border-border bg-card p-3.5 shadow-sm min-w-0">
          <div className="text-[11px] text-muted-foreground">الحجم</div>
          <div className="mt-1 text-sm font-bold text-foreground break-words">
            {formatNumber(info.volume)} وحدة³
          </div>
        </div>
        <div className="rounded-2xl border border-border bg-card p-3.5 shadow-sm min-w-0">
          <div className="text-[11px] text-muted-foreground">مساحة السطح الكلية</div>
          <div className="mt-1 text-sm font-bold text-foreground break-words">
            {formatNumber(info.surfaceArea)} وحدة²
          </div>
        </div>
        <div className="rounded-2xl border border-border bg-card p-3.5 shadow-sm min-w-0">
          <div className="text-[11px] text-muted-foreground">البنية الهندسية</div>
          <div className="mt-1 text-xs font-bold text-foreground leading-snug break-words">{info.topology}</div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Interactive 3D Canvas & Controls Column */}
        <div className="lg:col-span-2 space-y-5 min-w-0">
          <div className="rounded-3xl border border-border bg-card p-4 sm:p-5 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Move3d className="w-4 h-4 text-primary shrink-0" />
                <span>اسحب بالفأرة أو باللمس على اللوحة لتدوير المجسم من أي زاوية</span>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  onClick={() => setIsPlaying((prev) => !prev)}
                  className="min-h-[40px] sm:min-h-[36px] text-xs gap-1.5 rounded-xl px-3.5"
                  title={isPlaying ? 'إيقاف الدوران التلقائي' : 'تشغيل الدوران التلقائي'}
                  aria-label={isPlaying ? 'إيقاف الدوران التلقائي' : 'تشغيل الدوران التلقائي'}
                >
                  {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  <span>{isPlaying ? 'إيقاف' : 'تشغيل'}</span>
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleResetAll}
                  className="min-h-[40px] sm:min-h-[36px] text-xs gap-1.5 rounded-xl border-border bg-card text-foreground hover:bg-accent px-3.5"
                  title="إعادة ضبط المجسم والزوايا والقيم الافتراضية"
                  aria-label="إعادة ضبط المجسم والزوايا والقيم الافتراضية"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>إعادة ضبط</span>
                </Button>
              </div>
            </div>

            {/* Interactive Pointer-Draggable 3D Canvas */}
            <canvas
              ref={canvasRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              onPointerLeave={handlePointerUp}
              aria-label="لوحة عرض المجسمات الهندسية ثلاثية الأبعاد القابلة للتدوير بالسحب"
              className={`w-full h-[280px] sm:h-[420px] rounded-2xl border border-border touch-none select-none block ${
                isDragging ? 'cursor-grabbing' : 'cursor-grab'
              }`}
            />

            {/* Shape Selector Buttons */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {SHAPE_OPTIONS.map((item, idx) => (
                <Button
                  key={item.id}
                  size="sm"
                  variant={shape === item.id ? 'default' : 'outline'}
                  onClick={() => setShape(item.id)}
                  className={`min-h-[44px] sm:min-h-[38px] text-xs rounded-xl ${
                    idx === SHAPE_OPTIONS.length - 1 ? 'col-span-2 sm:col-span-1' : ''
                  }`}
                >
                  {item.label}
                </Button>
              ))}
            </div>
          </div>

          {/* Sliders Control Panel */}
          <div className="rounded-3xl border border-border bg-card p-4 sm:p-5 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-primary shrink-0" />
                <h2 className="text-sm font-bold text-foreground">أدوات التحكم بالأبعاد والدوران</h2>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={handleResetAll}
                className="min-h-[40px] sm:min-h-[36px] text-xs gap-1.5 rounded-xl"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>إعادة القيم الافتراضية</span>
              </Button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="rounded-2xl border border-border bg-background p-3.5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-1 text-xs">
                  <span className="font-semibold text-foreground">{activeShapeOption.sizeLabel}</span>
                  <span className="font-bold text-primary">{size} وحدة</span>
                </div>
                <Slider
                  value={[size]}
                  onValueChange={(v) => setSize(v[0])}
                  min={40}
                  max={180}
                  step={5}
                  aria-label={`منزلق ${activeShapeOption.sizeLabel}`}
                />
                <div className="flex flex-wrap justify-between gap-1 text-[11px] text-muted-foreground">
                  <span>40 وحدة</span>
                  <span>100 وحدة (افتراضي)</span>
                  <span>180 وحدة</span>
                </div>
              </div>

              <div className="rounded-2xl border border-border bg-background p-3.5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-1 text-xs">
                  <span className="font-semibold text-foreground">سرعة الدوران التلقائي</span>
                  <span className="font-bold text-primary">{rotationSpeed.toFixed(1)}×</span>
                </div>
                <Slider
                  value={[rotationSpeed]}
                  onValueChange={(v) => setRotationSpeed(v[0])}
                  min={0}
                  max={5}
                  step={0.5}
                  aria-label="منزلق سرعة الدوران التلقائي"
                />
                <div className="flex flex-wrap justify-between gap-1 text-[11px] text-muted-foreground">
                  <span>0× (ثابت)</span>
                  <span>1× (افتراضي)</span>
                  <span>5× (سريع)</span>
                </div>
              </div>
            </div>
          </div>

          {/* Formulas & Scientific Facts */}
          <div className="rounded-3xl border border-border bg-card p-4 sm:p-5 shadow-sm space-y-4">
            <div className="flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-primary shrink-0" />
              <h2 className="text-sm font-bold text-foreground">قوانين الحجم ومساحة السطح وحقائق الهندسة الفراغية</h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div
                className={`rounded-xl border p-3 space-y-1 transition-colors ${
                  shape === 'cube'
                    ? 'border-primary/50 bg-accent/40'
                    : 'border-border bg-background'
                }`}
              >
                <div className="text-xs font-bold text-foreground">المكعب</div>
                <div className="font-mono text-xs text-primary font-bold" dir="ltr">
                  V = a³ • A = 6a²
                </div>
                <p className="text-[11px] text-muted-foreground">حيث a طول حرف المكعب (بالوحدة).</p>
              </div>
              <div
                className={`rounded-xl border p-3 space-y-1 transition-colors ${
                  shape === 'sphere'
                    ? 'border-primary/50 bg-accent/40'
                    : 'border-border bg-background'
                }`}
              >
                <div className="text-xs font-bold text-foreground">الكرة</div>
                <div className="font-mono text-xs text-primary font-bold" dir="ltr">
                  V = (4/3)πr³ • A = 4πr²
                </div>
                <p className="text-[11px] text-muted-foreground">حيث r نصف قطر الكرة وπ ≈ 3.1416.</p>
              </div>
              <div
                className={`rounded-xl border p-3 space-y-1 transition-colors ${
                  shape === 'cylinder'
                    ? 'border-primary/50 bg-accent/40'
                    : 'border-border bg-background'
                }`}
              >
                <div className="text-xs font-bold text-foreground">الأسطوانة القائمة</div>
                <div className="font-mono text-xs text-primary font-bold" dir="ltr">
                  V = πr²h • A = 2πr(r + h)
                </div>
                <p className="text-[11px] text-muted-foreground">حيث r نصف قطر القاعدة وh الارتفاع.</p>
              </div>
              <div
                className={`rounded-xl border p-3 space-y-1 transition-colors ${
                  shape === 'cone'
                    ? 'border-primary/50 bg-accent/40'
                    : 'border-border bg-background'
                }`}
              >
                <div className="text-xs font-bold text-foreground">المخروط القائم</div>
                <div className="font-mono text-xs text-primary font-bold" dir="ltr">
                  V = (1/3)πr²h • A = πr(r + l)
                </div>
                <p className="text-[11px] text-muted-foreground">حيث l = √(r² + h²) طول الراسم.</p>
              </div>
              <div
                className={`rounded-xl border p-3 space-y-1 transition-colors ${
                  shape === 'pyramid'
                    ? 'border-primary/50 bg-accent/40'
                    : 'border-border bg-background'
                }`}
              >
                <div className="text-xs font-bold text-foreground">الهرم الرباعي المنتظم</div>
                <div className="font-mono text-xs text-primary font-bold" dir="ltr">
                  V = (1/3)a²h • A = a² + 2al
                </div>
                <p className="text-[11px] text-muted-foreground">
                  حيث a ضلع القاعدة، h الارتفاع، وl = √((a/2)² + h²) الارتفاع المائل.
                </p>
              </div>
              <div className="rounded-xl border border-border bg-background p-3 space-y-1">
                <div className="text-xs font-bold text-foreground">صيغة أويلر لمتعددات السطوح</div>
                <div className="font-mono text-xs text-primary font-bold" dir="ltr">
                  V − E + F = 2
                </div>
                <p className="text-[11px] text-muted-foreground">
                  حيث V عدد الرؤوس، E عدد الأحرف، وF عدد الأوجه في المجسمات المحدّبة.
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-border bg-background p-3.5 space-y-1.5">
              <h3 className="text-xs font-bold text-foreground">تطبيقات وحقائق هندسية</h3>
              <ul className="text-xs text-muted-foreground space-y-1.5 list-disc list-inside leading-relaxed">
                <li>الكرة تحقق أكبر حجم ممكن بأصغر مساحة سطح، ولذلك تأخذ الفقاعات وقطرات الماء شكلاً كروياً.</li>
                <li>عند مضاعفة أبعاد أي مجسم مرتين تتضاعف مساحة سطحه 4 مرات، بينما يتضاعف حجمه 8 مرات.</li>
                <li>يبني النحل خلاياه بشكل منشور سداسي منتظم لتوفير أكبر مساحة تخزين بأقل كمية شمع.</li>
              </ul>
            </div>
          </div>
        </div>

        {/* Quiz Column (16-question bank, fresh questions per retry) */}
        <div className="space-y-5 min-w-0">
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
                className="min-h-[40px] sm:min-h-[36px] text-xs gap-1.5 rounded-xl shrink-0"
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
                          className={`w-full min-h-[44px] text-right px-3 py-2.5 text-xs rounded-xl border transition-colors leading-relaxed ${btnStyle}`}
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
                      ? 'أداء ممتاز! لقد أتقنت قوانين الهندسة الفراغية والمجسمات بدقة.'
                      : 'راجع التفسيرات العلمية أعلاه ثم جرّب جولة جديدة بأسئلة مختلفة.'}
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

export default SpatialGeometrySimulation;
