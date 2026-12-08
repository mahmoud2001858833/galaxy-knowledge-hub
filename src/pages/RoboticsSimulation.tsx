import React, { useRef, useEffect, useState, useCallback } from 'react';
import SimulationLayout from '@/components/simulations/SimulationLayout';
import InfoSection from '@/components/simulations/InfoSection';
import QuizSection from '@/components/simulations/QuizSection';
import { Button } from '@/components/ui/button';
import { Play, Pause, RotateCcw, ArrowUp, ArrowLeft, ArrowRight } from 'lucide-react';

interface RobotState {
  x: number;
  y: number;
  angle: number;
  trail: { x: number; y: number }[];
  sensors: { left: number; front: number; right: number };
}

const GRID = 20;
const START_POS = { x: 2, y: 2 };
const GOAL_POS = { x: 17, y: 17 };
const CELL_CM = 5;

function findShortestPath(
  start: { x: number; y: number },
  goal: { x: number; y: number },
  obstacles: Set<string>
): { x: number; y: number }[] | null {
  const queue: { x: number; y: number }[] = [start];
  const cameFrom = new Map<string, { x: number; y: number } | null>();
  cameFrom.set(`${start.x},${start.y}`, null);

  const dirs = [
    [0, -1],
    [1, 0],
    [0, 1],
    [-1, 0],
  ];

  while (queue.length > 0) {
    const cur = queue.shift()!;
    if (cur.x === goal.x && cur.y === goal.y) {
      const path: { x: number; y: number }[] = [];
      let node: { x: number; y: number } | null = cur;
      while (node) {
        path.push(node);
        node = cameFrom.get(`${node.x},${node.y}`) ?? null;
      }
      return path.reverse();
    }
    for (const [dx, dy] of dirs) {
      const nx = cur.x + dx;
      const ny = cur.y + dy;
      const key = `${nx},${ny}`;
      if (nx < 0 || ny < 0 || nx >= GRID || ny >= GRID) continue;
      if (obstacles.has(key) || cameFrom.has(key)) continue;
      cameFrom.set(key, cur);
      queue.push({ x: nx, y: ny });
    }
  }
  return null;
}

function generateSolvableObstacles(): Set<string> {
  for (let attempt = 0; attempt < 25; attempt++) {
    const obs = new Set<string>();
    for (let i = 0; i < 40; i++) {
      const x = Math.floor(Math.random() * GRID);
      const y = Math.floor(Math.random() * GRID);
      if ((x === START_POS.x && y === START_POS.y) || (x === GOAL_POS.x && y === GOAL_POS.y)) continue;
      obs.add(`${x},${y}`);
    }
    if (findShortestPath(START_POS, GOAL_POS, obs)) {
      return obs;
    }
  }
  return new Set<string>();
}

const QUIZ_QUESTIONS = [
  {
    question: 'ما أول خطوة في خوارزمية متابعة الجدار؟',
    options: ['التقدم', 'الدوران يميناً', 'فحص المستشعرات', 'التراجع'],
    correctIndex: 2,
    explanation: 'يجب فحص المستشعرات أولاً لمعرفة وضع العوائق المحيطة قبل اتخاذ أي قرار حركة.',
  },
  {
    question: 'ما نوع المستشعر الذي يقيس المسافة؟',
    options: ['حراري', 'فوق صوتي', 'ضوئي', 'مغناطيسي'],
    correctIndex: 1,
    explanation: 'المستشعر فوق الصوتي يُرسل موجات صوتية ويقيس زمن ارتدادها لحساب المسافة.',
  },
  {
    question: 'ما الفرق بين الوضع اليدوي والتلقائي؟',
    options: ['السرعة فقط', 'مصدر القرار', 'عدد المستشعرات', 'حجم الروبوت'],
    correctIndex: 1,
    explanation: 'في اليدوي يتخذ المستخدم القرارات، وفي التلقائي تتخذ الخوارزمية القرارات بناءً على المستشعرات.',
  },
  {
    question: 'أي خوارزمية تضمن إيجاد المخرج في متاهة بسيطة؟',
    options: ['البحث العشوائي', 'متابعة الجدار', 'التقدم المستمر', 'الدوران فقط'],
    correctIndex: 1,
    explanation: 'خوارزمية متابعة الجدار (اليد اليمنى) تضمن الوصول للمخرج في المتاهات المتصلة ببساطة.',
  },
  {
    question: 'ما وحدة قياس المستشعر فوق الصوتي؟',
    options: ['درجة مئوية', 'سنتيمتر', 'فولت', 'هرتز'],
    correctIndex: 1,
    explanation: 'يقيس المسافة بالسنتيمتر عبر حساب: المسافة = سرعة الصوت × الزمن ÷ 2.',
  },
  {
    question: 'في معادلة المستشعر فوق الصوتي (d = v × t / 2)، لماذا نقسم الناتج على 2؟',
    options: [
      'لأن سرعة الصوت تتضاعف في الهواء',
      'لأن الموجة تقطع المسافة ذهاباً إلى العائق وإياباً إلى المستشعر',
      'لتحويل الزمن من ثوانٍ إلى دقائق',
      'لتقليل استهلاك بطارية الروبوت',
    ],
    correctIndex: 1,
    explanation: 'الزمن المقاس (t) يشمل رحلة الذهاب نحو العائق ورحلة العودة بعد الارتداد، لذلك نقسم على 2 للحصول على المسافة الفعلية للعائق.',
  },
  {
    question: 'ما المقصود بالتحكم البرمجي (وضع البرمجة) في تجربة الروبوت؟',
    options: [
      'تحريك الروبوت بالضغط على الأسهم لحظياً',
      'ترك الروبوت يتحرك عشوائياً دون أوامر',
      'كتابة تسلسل من الأوامر المسبقة لينفذها الروبوت خطوة بخطوة',
      'تعطيل جميع مستشعرات الروبوت وإيقاف حركته',
    ],
    correctIndex: 2,
    explanation: 'في وضع البرمجة يكتب المستخدم سلسلة أوامر (مثل التقدم والدوران) فينفذها الروبوت بالتتابع تلقائياً.',
  },
  {
    question: 'إذا كان الروبوت متجهاً بزاوية 0° (نحو الأعلى) ونفّذ أمر الدوران يميناً بمقدار 90° مرتين متتاليتين، فما اتجاهه الجديد؟',
    options: ['180° (نحو الأسفل)', '90° (نحو اليمين)', '270° (نحو اليسار)', '0° (يعود نحو الأعلى)'],
    correctIndex: 0,
    explanation: 'كل دوران يميناً يزيد الزاوية بمقدار 90°، لذا فإن دورتين متتاليتين تجعلان الزاوية 180° أي عكس الاتجاه الأصلي.',
  },
  {
    question: 'إذا كان أقصر مسار ممكن للوصول إلى الهدف يساوي 30 خطوة، وقطع الروبوت 60 خطوة فعلية، فكم تبلغ كفاءة المسار (η)؟',
    options: ['25%', '75%', '100%', '50%'],
    correctIndex: 3,
    explanation: 'تُحسب الكفاءة بالعلاقة: η = أقصر مسار ÷ المسار الفعلي = 30 ÷ 60 = 0.5 أي 50%.',
  },
  {
    question: 'ماذا يُسمّى نظام التحكم الذي يستخدم قراءات المستشعرات باستمرار لتصحيح حركة الروبوت وتجنب العوائق؟',
    options: ['نظام التحكم المغلق (ذي التغذية الراجعة)', 'نظام التحكم المفتوح', 'النظام اليدوي الثابت', 'النظام الميكانيكي البسيط'],
    correctIndex: 0,
    explanation: 'يعتمد نظام التحكم المغلق على التغذية الراجعة من المستشعرات لمقارنة الوضع الحالي بالهدف وتعديل القرارات تلقائياً.',
  },
  {
    question: 'في خوارزمية متابعة الجدار، ماذا يفعل الروبوت عندما يجد عائقاً أمامه وعائقاً على يمينه في الوقت نفسه؟',
    options: ['يتقدم للأمام عبر العائق', 'يدور نحو اليسار لتغيير اتجاهه', 'يتوقف عن العمل نهائياً', 'يدور نحو اليمين نحو العائق'],
    correctIndex: 1,
    explanation: 'عندما يكون المسار مسدوداً من اليمين والأمام، يختار الروبوت الدوران يساراً للبحث عن ممر مفتوح.',
  },
  {
    question: 'ما الجزء المسؤول عن تحويل الإشارات الكهربائية وأوامر المعالج إلى حركة ميكانيكية في الروبوت؟',
    options: ['المستشعرات', 'البطارية فقط', 'المشغّلات والمحركات', 'ذاكرة التخزين'],
    correctIndex: 2,
    explanation: 'المشغّلات والمحركات هي الأجزاء التي تنفذ الحركة الفعلية للروبوت مثل تدوير العجلات أو تحريك الأذرع بناءً على أوامر المتحكم.',
  },
  {
    question: 'كيف يحدد الروبوت موقعه داخل بيئة الشبكة الثنائية الأبعاد في المحاكاة؟',
    options: [
      'بقياس درجة حرارة الخلية فقط',
      'بحساب لون العوائق المحيطة',
      'بعدد الأوامر المكتوبة في الشيفرة',
      'باستخدام زوج من الإحداثيات (x, y) وزاوية الاتجاه',
    ],
    correctIndex: 3,
    explanation: 'يُحدَّد وضع الروبوت في الفضاء ثنائي الأبعاد بإحداثيي الموقع (x, y) بالإضافة إلى زاوية اتجاهه لمعرفة جهة حركته التالية.',
  },
  {
    question: 'إذا تحرك الروبوت 12 خطوة للأمام وكان طول ضلع كل خلية في الشبكة يساوي 5 سم، فما المسافة الإجمالية التي قطعها؟',
    options: ['60 سم', '17 سم', '24 سم', '120 سم'],
    correctIndex: 0,
    explanation: 'المسافة المقطوعة تساوي عدد الخطوات مضروباً في حجم الخلية: 12 × 5 = 60 سم.',
  },
  {
    question: 'ما أبرز عيب في خوارزمية متابعة الجدار مقارنة بخوارزميات البحث الذكية مثل A*؟',
    options: [
      'لا تحتاج إلى أي مستشعرات للعمل',
      'قد تسلك مساراً طويلاً غير أمثل أو تدور في حلقة حول عائق منفصل داخل المتاهة',
      'تعمل فقط في خط مستقيم دون دوران',
      'تصل دائماً عبر أقصر مسار ممكن في كل المتاهات',
    ],
    correctIndex: 1,
    explanation: 'خوارزمية متابعة الجدار بسيطة لكنها لا تضمن أقصر مسار، وقد تعلق في حلقة مغلقة إذا وُجدت عوائق منفصلة غير متصلة بالجدار الخارجي.',
  },
];

const RoboticsSimulation = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const codeIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isRunningCode, setIsRunningCode] = useState(false);
  const [mode, setMode] = useState<'manual' | 'auto' | 'code'>('manual');
  const robotRef = useRef<RobotState>({
    x: START_POS.x,
    y: START_POS.y,
    angle: 0,
    trail: [{ x: START_POS.x, y: START_POS.y }],
    sensors: { left: 0, front: 0, right: 0 },
  });
  const obstaclesRef = useRef<Set<string>>(generateSolvableObstacles());
  const optimalSteps = React.useMemo(() => {
    const path = findShortestPath(START_POS, GOAL_POS, obstaclesRef.current);
    return path ? path.length - 1 : 0;
  }, []);

  const [goalReached, setGoalReached] = useState(false);
  const [commands, setCommands] = useState('تقدم\nتقدم\nيمين\nتقدم');
  const [codeError, setCodeError] = useState<string | null>(null);
  const [steps, setSteps] = useState(0);
  const [hudState, setHudState] = useState({
    x: START_POS.x,
    y: START_POS.y,
    angle: 0,
    left: 0,
    front: 0,
    right: 0,
  });

  const stopCodeInterval = useCallback(() => {
    if (codeIntervalRef.current !== null) {
      clearInterval(codeIntervalRef.current);
      codeIntervalRef.current = null;
    }
    setIsRunningCode(false);
  }, []);

  const isBlocked = useCallback((x: number, y: number) => {
    return x < 0 || y < 0 || x >= GRID || y >= GRID || obstaclesRef.current.has(`${x},${y}`);
  }, []);

  const updateSensors = useCallback(() => {
    const r = robotRef.current;
    const dirs = [
      [[-1, 0], [0, -1], [1, 0]], // angle 0 (up)
      [[0, -1], [1, 0], [0, 1]],  // angle 90 (right)
      [[1, 0], [0, 1], [-1, 0]],  // angle 180 (down)
      [[0, 1], [-1, 0], [0, -1]], // angle 270 (left)
    ];
    const idx = ((Math.round(r.angle / 90) % 4) + 4) % 4;
    const [ld, fd, rd] = dirs[idx];
    const sense = (dx: number, dy: number) => {
      let dist = 0;
      let cx = r.x;
      let cy = r.y;
      while (dist < 5) {
        cx += dx;
        cy += dy;
        dist++;
        if (isBlocked(cx, cy)) return dist;
      }
      return 5;
    };
    r.sensors = {
      left: sense(ld[0], ld[1]),
      front: sense(fd[0], fd[1]),
      right: sense(rd[0], rd[1]),
    };
    setHudState({
      x: r.x,
      y: r.y,
      angle: r.angle,
      left: r.sensors.left,
      front: r.sensors.front,
      right: r.sensors.right,
    });
  }, [isBlocked]);

  // Initialize sensors on mount and cleanup code interval on unmount
  useEffect(() => {
    updateSensors();
    return () => stopCodeInterval();
  }, [updateSensors, stopCodeInterval]);

  const moveRobot = useCallback(
    (action: 'forward' | 'turn-left' | 'turn-right') => {
      const r = robotRef.current;
      if (action === 'turn-left') {
        r.angle = (r.angle - 90 + 360) % 360;
      } else if (action === 'turn-right') {
        r.angle = (r.angle + 90) % 360;
      } else {
        const dx = Math.round(Math.sin((r.angle * Math.PI) / 180));
        const dy = -Math.round(Math.cos((r.angle * Math.PI) / 180));
        const nx = r.x + dx;
        const ny = r.y + dy;
        if (!isBlocked(nx, ny)) {
          r.x = nx;
          r.y = ny;
          r.trail.push({ x: nx, y: ny });
          setSteps((s) => s + 1);
        }
      }
      updateSensors();
      if (r.x === GOAL_POS.x && r.y === GOAL_POS.y) {
        setGoalReached(true);
        setIsPlaying(false);
        stopCodeInterval();
      }
    },
    [isBlocked, updateSensors, stopCodeInterval]
  );

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const W = canvas.width / dpr;
    const H = canvas.height / dpr;
    if (W <= 0 || H <= 0) return;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, W, H);

    // Responsive cell size so all 20x20 cells fit inside 375px screens with zero clipping
    const cell = Math.max(10, Math.floor(Math.min(W - 16, H - 16) / GRID));
    const gridPx = GRID * cell;
    const offsetX = Math.floor((W - gridPx) / 2);
    const offsetY = Math.floor((H - gridPx) / 2);

    ctx.save();
    ctx.translate(offsetX, offsetY);

    // Grid cells
    for (let x = 0; x < GRID; x++) {
      for (let y = 0; y < GRID; y++) {
        ctx.fillStyle = obstaclesRef.current.has(`${x},${y}`)
          ? 'rgba(239, 68, 68, 0.65)'
          : 'rgba(148, 163, 184, 0.14)';
        ctx.fillRect(x * cell, y * cell, cell - 1, cell - 1);
      }
    }

    // Start marker
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.7)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(START_POS.x * cell + 1, START_POS.y * cell + 1, cell - 3, cell - 3);

    // Goal cell with readable icon
    ctx.fillStyle = 'rgba(34, 197, 94, 0.65)';
    ctx.fillRect(GOAL_POS.x * cell, GOAL_POS.y * cell, cell - 1, cell - 1);
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold ${Math.max(13, Math.round(cell * 0.65))}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🎯', GOAL_POS.x * cell + cell / 2, GOAL_POS.y * cell + cell / 2);

    // Trail
    const r = robotRef.current;
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
    ctx.lineWidth = Math.max(2, cell * 0.1);
    ctx.beginPath();
    r.trail.forEach((p, i) => {
      const px = p.x * cell + cell / 2;
      const py = p.y * cell + cell / 2;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.stroke();

    // All 3 sensor beams (left, front, right)
    const rx = r.x * cell + cell / 2;
    const ry = r.y * cell + cell / 2;
    const drawSensor = (dist: number, angleDeg: number) => {
      const rad = (angleDeg * Math.PI) / 180;
      const dx = Math.sin(rad);
      const dy = -Math.cos(rad);
      ctx.strokeStyle = dist < 2 ? 'rgba(248, 113, 113, 0.85)' : 'rgba(74, 222, 128, 0.65)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx + dx * dist * cell, ry + dy * dist * cell);
      ctx.stroke();
    };
    drawSensor(r.sensors.left, r.angle - 90);
    drawSensor(r.sensors.front, r.angle);
    drawSensor(r.sensors.right, r.angle + 90);

    // Robot triangle
    ctx.save();
    ctx.translate(rx, ry);
    ctx.rotate((r.angle * Math.PI) / 180);
    const tri = Math.max(5, cell * 0.4);
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.moveTo(0, -tri);
    ctx.lineTo(tri * 0.75, tri * 0.75);
    ctx.lineTo(-tri * 0.75, tri * 0.75);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.restore();
  }, []);

  // Resize observer + window resize listener to keep canvas crisp on all screen widths
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        canvas.width = Math.round(rect.width * dpr);
        canvas.height = Math.round(rect.height * dpr);
        draw();
      }
    };

    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    window.addEventListener('resize', resize);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', resize);
    };
  }, [draw]);

  useEffect(() => {
    const animate = () => {
      draw();
      animRef.current = requestAnimationFrame(animate);
    };
    animRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animRef.current);
  }, [draw]);

  // Auto mode — shortest-path navigation around obstacles, stops cleanly at goal
  useEffect(() => {
    if (!isPlaying || mode !== 'auto') return;
    const interval = setInterval(() => {
      const r = robotRef.current;
      if (r.x === GOAL_POS.x && r.y === GOAL_POS.y) {
        setGoalReached(true);
        setIsPlaying(false);
        return;
      }

      const path = findShortestPath({ x: r.x, y: r.y }, GOAL_POS, obstaclesRef.current);
      if (!path || path.length < 2) {
        setIsPlaying(false);
        return;
      }

      const next = path[1];
      const dx = next.x - r.x;
      const dy = next.y - r.y;
      let targetAngle = 0;
      if (dx === 1) targetAngle = 90;
      else if (dy === 1) targetAngle = 180;
      else if (dx === -1) targetAngle = 270;

      const diff = (targetAngle - r.angle + 360) % 360;
      if (diff === 0) {
        moveRobot('forward');
      } else if (diff === 90) {
        moveRobot('turn-right');
      } else {
        moveRobot('turn-left');
      }
    }, 240);
    return () => clearInterval(interval);
  }, [isPlaying, mode, moveRobot]);

  const parseCommand = (raw: string): 'forward' | 'turn-left' | 'turn-right' | null => {
    const normalized = raw.trim().toLowerCase();
    if (normalized === 'forward' || normalized === 'تقدم' || normalized === 'للأمام') return 'forward';
    if (normalized === 'turn-left' || normalized === 'left' || normalized === 'يسار' || normalized === 'دوران يسار') {
      return 'turn-left';
    }
    if (normalized === 'turn-right' || normalized === 'right' || normalized === 'يمين' || normalized === 'دوران يمين') {
      return 'turn-right';
    }
    return null;
  };

  // Code execution with proper interval cleanup and invalid command feedback
  const runCode = useCallback(() => {
    stopCodeInterval();
    setCodeError(null);

    const rawLines = commands.split('\n');
    const parsedActions: ('forward' | 'turn-left' | 'turn-right')[] = [];

    for (let idx = 0; idx < rawLines.length; idx++) {
      const line = rawLines[idx].trim();
      if (!line) continue;
      const action = parseCommand(line);
      if (!action) {
        setCodeError(`أمر غير صالح في السطر ${idx + 1}: «${line}». الأوامر المتاحة: تقدم، يمين، يسار.`);
        return;
      }
      parsedActions.push(action);
    }

    if (parsedActions.length === 0) {
      setCodeError('الرجاء كتابة أمر واحد على الأقل قبل التنفيذ.');
      return;
    }

    let i = 0;
    setIsRunningCode(true);
    codeIntervalRef.current = setInterval(() => {
      if (i >= parsedActions.length) {
        stopCodeInterval();
        return;
      }
      moveRobot(parsedActions[i]);
      i++;
    }, 320);
  }, [commands, moveRobot, stopCodeInterval]);

  const reset = () => {
    stopCodeInterval();
    setIsPlaying(false);
    setCodeError(null);
    robotRef.current = {
      x: START_POS.x,
      y: START_POS.y,
      angle: 0,
      trail: [{ x: START_POS.x, y: START_POS.y }],
      sensors: { left: 0, front: 0, right: 0 },
    };
    setSteps(0);
    setGoalReached(false);
    updateSensors();
  };

  const handleModeChange = (nextMode: 'manual' | 'auto' | 'code') => {
    stopCodeInterval();
    setIsPlaying(false);
    setCodeError(null);
    setMode(nextMode);
  };

  return (
    <div data-preserve-dark>
      <SimulationLayout
        title="الروبوتات والتحكم"
        titleGradient="from-cyan-400 to-blue-400"
        backgroundGradient="from-slate-900 via-cyan-900 to-slate-900"
      >
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-2">
            <canvas
              ref={canvasRef}
              className="aspect-square max-h-[520px] w-full rounded-xl border border-border bg-card"
            />

            {goalReached && (
              <div className="rounded-xl border border-primary/40 bg-primary/15 p-3 text-center text-base font-bold text-primary">
                وصل الروبوت إلى الهدف بنجاح في {steps} خطوة ({steps * CELL_CM} سم)!
              </div>
            )}

            <div className="space-y-3 rounded-xl border border-border bg-card p-4">
              {/* Mode selector */}
              <div className="grid grid-cols-3 gap-2">
                {(['manual', 'auto', 'code'] as const).map((m) => (
                  <Button
                    key={m}
                    type="button"
                    variant={mode === m ? 'default' : 'outline'}
                    onClick={() => handleModeChange(m)}
                    className="min-h-11 text-xs sm:text-sm"
                  >
                    {m === 'manual' ? 'تحكم يدوي' : m === 'auto' ? 'تلقائي' : 'برمجة'}
                  </Button>
                ))}
              </div>

              {/* Action controls */}
              <div className="flex flex-wrap justify-center gap-2">
                {mode === 'manual' && (
                  <>
                    <Button
                      type="button"
                      onClick={() => moveRobot('turn-left')}
                      className="min-h-11 flex-1 gap-1.5 text-xs sm:text-sm"
                      aria-label="دوران لليسار 90 درجة"
                    >
                      <ArrowLeft className="h-4 w-4 shrink-0" />
                      دوران يسار
                    </Button>
                    <Button
                      type="button"
                      onClick={() => moveRobot('forward')}
                      className="min-h-11 flex-1 gap-1.5 text-xs sm:text-sm"
                      aria-label="تقدم للأمام خطوة واحدة"
                    >
                      <ArrowUp className="h-4 w-4 shrink-0" />
                      تقدم للأمام
                    </Button>
                    <Button
                      type="button"
                      onClick={() => moveRobot('turn-right')}
                      className="min-h-11 flex-1 gap-1.5 text-xs sm:text-sm"
                      aria-label="دوران لليمين 90 درجة"
                    >
                      <ArrowRight className="h-4 w-4 shrink-0" />
                      دوران يمين
                    </Button>
                  </>
                )}

                {mode === 'auto' && (
                  <Button
                    type="button"
                    onClick={() => {
                      if (goalReached) {
                        reset();
                        setIsPlaying(true);
                      } else {
                        setIsPlaying((p) => !p);
                      }
                    }}
                    className="min-h-11 flex-1 gap-2"
                  >
                    {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                    {isPlaying ? 'إيقاف مؤقت' : 'تشغيل تلقائي نحو الهدف'}
                  </Button>
                )}

                {mode === 'code' && (
                  <Button
                    type="button"
                    onClick={isRunningCode ? stopCodeInterval : runCode}
                    className="min-h-11 flex-1 gap-2"
                  >
                    {isRunningCode ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                    {isRunningCode ? 'إيقاف التنفيذ' : 'تنفيذ الأوامر'}
                  </Button>
                )}

                <Button
                  type="button"
                  onClick={reset}
                  variant="outline"
                  className="min-h-11 gap-2"
                  aria-label="إعادة ضبط الروبوت"
                >
                  <RotateCcw className="h-4 w-4" />
                  إعادة ضبط
                </Button>
              </div>

              {mode === 'code' && (
                <div className="space-y-2">
                  <label htmlFor="robot-commands" className="block text-xs text-muted-foreground">
                    اكتب أمراً في كل سطر: <span className="font-bold text-foreground">تقدم</span>،{' '}
                    <span className="font-bold text-foreground">يمين</span>،{' '}
                    <span className="font-bold text-foreground">يسار</span>
                  </label>
                  <textarea
                    id="robot-commands"
                    value={commands}
                    onChange={(e) => {
                      setCommands(e.target.value);
                      if (codeError) setCodeError(null);
                    }}
                    className="h-32 w-full rounded-lg border border-border bg-background p-3 font-mono text-sm text-foreground"
                    placeholder={'تقدم\nتقدم\nيمين\nتقدم'}
                    dir="rtl"
                  />
                  {codeError && (
                    <div className="rounded-lg border border-destructive/40 bg-destructive/10 p-2.5 text-xs text-destructive">
                      {codeError}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="space-y-4">
            <InfoSection
              data={[
                { label: 'عدد الخطوات', value: `${steps}`, unit: `خطوة (${steps * CELL_CM} سم)`, color: 'text-primary' },
                {
                  label: 'أقصر مسار / الكفاءة',
                  value: goalReached && steps > 0
                    ? `${Math.min(100, Math.round((optimalSteps / steps) * 100))}%`
                    : `${optimalSteps} خطوة`,
                  unit: goalReached ? `(${optimalSteps * CELL_CM} سم)` : 'للهدف',
                  color: 'text-primary',
                },
                { label: 'الموقع الحالي', value: `(${hudState.x}, ${hudState.y})`, color: 'text-foreground' },
                { label: 'زاوية الاتجاه', value: `${hudState.angle}°`, color: 'text-primary' },
                {
                  label: 'المستشعر الأمامي',
                  value: `${hudState.front} خلية`,
                  unit: `(${hudState.front * CELL_CM} سم)`,
                  color: 'text-foreground',
                },
                {
                  label: 'المستشعر الأيسر / الأيمن',
                  value: `${hudState.left} / ${hudState.right}`,
                  unit: 'خلية',
                  color: 'text-muted-foreground',
                },
              ]}
              explanation="تعتمد الروبوتات على ثلاثة مستشعرات مسافة (أمامي، أيمن، أيسر) لاستكشاف البيئة وتجنب العوائق، ثم اتخاذ قرارات الحركة يدوياً أو تلقائياً أو عبر أوامر برمجية متسلسلة."
              formulas={[
                { name: 'المسافة المقطوعة', formula: 'd = عدد الخطوات × 5 سم', description: 'المسافة الإجمالية على الشبكة (طول الخلية = 5 سم)' },
                { name: 'مستشعر المسافة', formula: 'd = v × t / 2', description: 'v ≈ 343 م/ث (سرعة الصوت في الهواء)، t = زمن الارتداد' },
                { name: 'كفاءة المسار', formula: 'η = أقصر مسار / المسار الفعلي', description: 'مقياس جودة الخوارزمية (تُقاس بنسبة مئوية)' },
              ]}
              facts={[
                'أول روبوت صناعي «يونيميت» استُخدم عام 1961 في مصنع جنرال موتورز.',
                'كلمة «روبوت» مشتقة من الكلمة التشيكية «روبوتا» بمعنى العمل القسري.',
                'مركبة كيوريوسيتي على المريخ تستخدم خوارزميات تنقل ذاتية متقدمة.',
                'تُستخدم خوارزميات البحث على الشبكة لإيجاد أقصر مسار خالٍ من العوائق.',
              ]}
            />
            <QuizSection questions={QUIZ_QUESTIONS} />
          </div>
        </div>
      </SimulationLayout>
    </div>
  );
};

export default RoboticsSimulation;
