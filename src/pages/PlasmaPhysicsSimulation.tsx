import React, { useRef, useEffect, useState, useCallback, useMemo } from 'react';
import SimulationLayout from '@/components/simulations/SimulationLayout';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Slider } from '@/components/ui/slider';
import { Button } from '@/components/ui/button';
import { Play, Pause, RotateCcw } from 'lucide-react';
import InfoSection from '@/components/simulations/InfoSection';
import QuizSection from '@/components/simulations/QuizSection';

interface PlasmaParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  charge: -1 | 0 | 1;
  color: string;
  trail: { x: number; y: number }[];
}

/**
 * Smooth Saha-inspired thermal ionization fraction (0..1) for hydrogen gas (E_i = 13.6 eV).
 * Remains near 0 at low temperatures, rises steeply between ~6,000 K and ~22,000 K,
 * and saturates near 100% above ~30,000 K.
 */
const getIonizationFraction = (tempK: number): number => {
  if (tempK <= 1500) return 0;
  const logistic = (t: number) => 1 / (1 + Math.exp(-(t - 12500) / 3000));
  const minVal = logistic(1500);
  const maxVal = logistic(45000);
  return Math.max(0, Math.min(1, (logistic(tempK) - minVal) / (maxVal - minVal)));
};

const PARTICLE_COUNT = 80;
const DEFAULT_TEMPERATURE = 12000; // Kelvin (1,000..50,000 K)
const DEFAULT_MAGNETIC_FIELD = 2.5; // Tesla (0..10 T)

const QUIZ_QUESTIONS = [
  { question: 'ما هي البلازما؟', options: ['غاز بارد', 'غاز متأين', 'سائل ساخن', 'صلب متوهج'], correctIndex: 1, explanation: 'البلازما هي حالة رابعة للمادة تتكون من غاز متأين يحتوي على إلكترونات حرة وأيونات.' },
  { question: 'ما نسبة المادة المرئية في الكون التي توجد كبلازما؟', options: ['10%', '50%', '75%', '99%'], correctIndex: 3, explanation: 'أكثر من 99% من المادة المرئية في الكون هي بلازما، بما في ذلك النجوم.' },
  { question: 'ما الجهاز المستخدم لحصر البلازما في أبحاث الاندماج النووي؟', options: ['مسرع خطي', 'توكاماك', 'مجهر إلكتروني', 'مطياف'], correctIndex: 1, explanation: 'التوكاماك يستخدم مجالات مغناطيسية لحصر البلازما الساخنة لتحقيق الاندماج النووي.' },
  { question: 'ما درجة الحرارة التقريبية لقلب الشمس؟', options: ['15 مليون كلفن', '1000 كلفن', '100 ألف كلفن', '1 مليار كلفن'], correctIndex: 0, explanation: 'درجة حرارة قلب الشمس حوالي 15 مليون كلفن، وهي كافية لإحداث تفاعلات اندماج نووي.' },
  { question: 'ما تأثير المجال المغناطيسي على جسيمات البلازما؟', options: ['تتحرك في مسارات حلزونية', 'تتوقف عن الحركة', 'تتسارع للأمام فقط', 'لا تتأثر'], correctIndex: 0, explanation: 'قوة لورنتز تجبر الجسيمات المشحونة على التحرك في مسارات حلزونية حول خطوط المجال المغناطيسي.' },
  { question: 'ما طاقة التأين اللازمة لإزالة الإلكترون من ذرة الهيدروجين في حالتها الأرضية؟', options: ['3.4 إلكترون فولت', '13.6 إلكترون فولت', '27.2 إلكترون فولت', '1.5 إلكترون فولت'], correctIndex: 1, explanation: 'طاقة تأين ذرة الهيدروجين تساوي 13.6 eV، وهي الطاقة الدنيا اللازمة لتحرير إلكترونها وتحويلها إلى أيون موجب.' },
  { question: 'لماذا تُعد البلازما موصلاً ممتازاً للكهرباء مقارنةً بالغاز المتعادل؟', options: ['لأن كثافتها أعلى من كثافة المعادن', 'لأنها لا تحتوي على أي ذرات', 'لاحتوائها على إلكترونات حرة وأيونات مشحونة متحركة', 'لأنها توجد عند درجات حرارة منخفضة جداً'], correctIndex: 2, explanation: 'وجود الإلكترونات الحرة والأيونات المشحونة القادرة على الحركة يجعل البلازما شديدة التوصيل للتيار الكهربائي.' },
  { question: 'وفقاً لقانون قوة لورنتز (F = qv × B)، متى يتأثر الجسيم في البلازما بقوة مغناطيسية؟', options: ['عندما يكون متعادلاً كهربائياً وساكناً', 'عندما يكون مشحوناً ومتحركاً بزاوية بالنسبة لخطوط المجال المغناطيسي', 'عندما يكون ساكناً تماماً داخل المجال المغناطيسي', 'عندما تنعدم شدة المجال المغناطيسي'], correctIndex: 1, explanation: 'تؤثر القوة المغناطيسية فقط في الجسيمات المشحونة (q ≠ 0) المتحركة (v ≠ 0) بمركّبة عمودية على خطوط المجال المغناطيسي B.' },
  { question: 'لماذا لا يمكن حفظ بلازما الاندماج النووي فائقة الحرارة داخل وعاء معدني صلب دون حصر مغناطيسي؟', options: ['لأن المعادن تعكس خطوط المجال المغناطيسي', 'لأن البلازما تتجمد عند ملامسة الجدران', 'لأن التماس المباشر يؤدي إلى تبريد البلازما وإتلاف جدران الوعاء', 'لأن البلازما أثقل من المعادن وتكسر الوعاء'], correctIndex: 2, explanation: 'ملامسة البلازما الساخنة للجدران الصلبة تسبب فقداناً سريعاً لحرارتها وتآكلاً شديداً لمادة الجدار، لذا تُعزل مغناطيسياً.' },
  { question: 'ماذا يحدث لمتوسط سرعة جسيمات البلازما ودرجة التأين عند رفع درجة الحرارة في المحاكاة؟', options: ['يزداد متوسط سرعة الجسيمات وترتفع درجة التأين', 'ينخفض متوسط سرعة الجسيمات وتقل درجة التأين', 'تبقى السرعة ثابتة وتنخفض درجة التأين', 'تتوقف الإلكترونات عن الحركة'], correctIndex: 0, explanation: 'زيادة درجة الحرارة ترفع الطاقة الحركية للجسيمات، مما يزيد التصادمات المؤيِّنة ويرفع سرعة الجسيمات ودرجة التأين.' },
  { question: 'كيف يؤثر زيادة شدة المجال المغناطيسي على نصف قطر المسار الحلزوني للجسيمات المشحونة في البلازما؟', options: ['يزداد نصف القطر فتنتشر الجسيمات أكثر', 'يتحول المسار إلى خط مستقيم تماماً', 'لا يتغير نصف القطر أبداً', 'يقل نصف القطر فيصبح الحصر المغناطيسي أكثر إحكاماً'], correctIndex: 3, explanation: 'نصف قطر الدوران المغناطيسي (نصف قطر لارمور r = mv / |q|B) يتناسب عكسياً مع شدة المجال B، لذا تزيد شدة المجال من إحكام الحصر.' },
  { question: 'لماذا يُصمَّم جهاز التوكاماك على شكل حلقة مغلقة (توروس)؟', options: ['لتقليل تكلفة الكهرباء فقط', 'لمنع هروب جسيمات البلازما من نهايتي المجال المغناطيسي', 'لتبريد البلازما بسرعة كبيرة', 'لإنتاج موجات صوتية داخل البلازما'], correctIndex: 1, explanation: 'الشكل الحلقي يغلق خطوط المجال المغناطيسي على نفسها، مما يمنع تسرّب الجسيمات المشحونة من الأطراف كما يحدث في الأنبوب المفتوح.' },
  { question: 'كيف يختلف اتجاه انحراف الأيونات الموجبة عن الإلكترونات عند تحركها بنفس السرعة داخل مجال مغناطيسي منتظم؟', options: ['ينحرفان في الاتجاه نفسه تماماً', 'لا تنحرف الأيونات الموجبة مطلقاً', 'ينحرفان في اتجاهين متعاكسين بسبب اختلاف إشارة شحنتهما', 'تتحرك الإلكترونات عكس درجة الحرارة فقط'], correctIndex: 2, explanation: 'بما أن شحنة الأيون موجبة وشحنة الإلكترون سالبة، فإن قوة لورنتز تدفعهما في اتجاهين متعاكسين داخل المجال المغناطيسي.' },
  { question: 'أي من الظواهر الطبيعية التالية تنتج عن تفاعل بلازما الرياح الشمسية مع المجال المغناطيسي للأرض والغلاف الجوي العلوي؟', options: ['الشفق القطبي', 'المد والجزر', 'قوس قزح', 'الزلازل التكتونية'], correctIndex: 0, explanation: 'تُوجِّه خطوط المجال المغناطيسي للأرض جسيمات الرياح الشمسية المشحونة نحو القطبين حيث تثير ذرات الغلاف الجوي مولدةً الشفق القطبي.' },
  { question: 'كيف تعمل شاشات البلازما على إنتاج الضوء المرئي في كل بكسل؟', options: ['بإذابة سلك معدني ساخن داخل الشاشة', 'بعكس أشعة الشمس المباشرة فقط', 'بضغط سائل متجمد بين لوحين زجاجيين', 'بتأيين غاز خامل لإصدار أشعة فوق بنفسجية تثير طبقة فوسفورية'], correctIndex: 3, explanation: 'في شاشات البلازما يُؤيَّن غاز خامل داخل خلايا دقيقة فيُصدر أشعة فوق بنفسجية تُثير الفوسفور لينبعث الضوء المرئي بالألوان المختلفة.' },
];

const PlasmaPhysicsSimulation = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const particlesRef = useRef<PlasmaParticle[]>([]);
  const simTimeRef = useRef<number>(0);
  const lastFrameRef = useRef<number | null>(null);

  const [isPlaying, setIsPlaying] = useState(true);
  const [temperature, setTemperature] = useState(DEFAULT_TEMPERATURE);
  const [magneticField, setMagneticField] = useState(DEFAULT_MAGNETIC_FIELD);
  const [activeTab, setActiveTab] = useState('ionization');
  const [resetTick, setResetTick] = useState(0);

  const ionizationFraction = useMemo(() => getIonizationFraction(temperature), [temperature]);
  const ionizationPercent = ionizationFraction * 100;

  const initParticles = useCallback((tempK: number) => {
    const ps: PlasmaParticle[] = [];
    const frac = getIonizationFraction(tempK);
    const ionizedPairs = Math.round((PARTICLE_COUNT * frac) / 2);
    // Thermal speed scales with sqrt(T)
    const baseSpeed = Math.sqrt(tempK / 5000) * 1.6;

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      let charge: -1 | 0 | 1 = 0;
      if (i < ionizedPairs) charge = 1;
      else if (i < ionizedPairs * 2) charge = -1;

      // Lighter electrons move faster than heavier ions/neutrals at the same temperature
      const massFactor = charge === -1 ? 1.45 : 0.85;
      const speed = baseSpeed * massFactor * (0.7 + Math.random() * 0.6);
      const angle = Math.random() * Math.PI * 2;
      const color = charge === 1 ? '#ff6b6b' : charge === -1 ? '#4ecdc4' : '#94a3b8';

      ps.push({
        x: 65 + Math.random() * 470,
        y: 45 + Math.random() * 310,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        charge,
        color,
        trail: [],
      });
    }
    particlesRef.current = ps;
  }, []);

  useEffect(() => {
    initParticles(temperature);
  }, [temperature, initParticles]);

  // Unified reset across all tabs: restores default parameters, resets accumulated sim time, and reinitializes particles
  const handleReset = useCallback(() => {
    cancelAnimationFrame(animRef.current);
    simTimeRef.current = 0;
    lastFrameRef.current = null;
    setTemperature(DEFAULT_TEMPERATURE);
    setMagneticField(DEFAULT_MAGNETIC_FIELD);
    initParticles(DEFAULT_TEMPERATURE);
    setResetTick((prev) => prev + 1);
  }, [initParticles]);

  const drawIonization = useCallback(
    (ctx: CanvasRenderingContext2D, w: number, h: number) => {
      ctx.clearRect(0, 0, w, h);
      // Background gradient
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, '#0a0a2e');
      grad.addColorStop(1, '#1a0a3e');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Container
      ctx.strokeStyle = '#8b5cf6';
      ctx.lineWidth = 2;
      ctx.strokeRect(45, 34, w - 90, h - 68);

      // Update & draw particles
      particlesRef.current.forEach((p) => {
        if (isPlaying) {
          // Exact energy-conserving Lorentz rotation for charged particles (magnetic force does zero work: |v| = const)
          if (p.charge !== 0 && magneticField > 0) {
            const omega = p.charge > 0 ? 0.032 * magneticField : -0.09 * magneticField;
            const cosA = Math.cos(omega);
            const sinA = Math.sin(omega);
            const nvx = p.vx * cosA - p.vy * sinA;
            const nvy = p.vx * sinA + p.vy * cosA;
            p.vx = nvx;
            p.vy = nvy;
          }

          p.x += p.vx;
          p.y += p.vy;

          // Elastic bounce off chamber walls
          if (p.x < 50 || p.x > w - 50) p.vx *= -1;
          if (p.y < 39 || p.y > h - 39) p.vy *= -1;
          p.x = Math.max(50, Math.min(w - 50, p.x));
          p.y = Math.max(39, Math.min(h - 39, p.y));

          p.trail.push({ x: p.x, y: p.y });
          if (p.trail.length > 10) p.trail.shift();
        }

        // Draw trail
        if (p.trail.length > 1) {
          ctx.beginPath();
          ctx.moveTo(p.trail[0].x, p.trail[0].y);
          for (let i = 1; i < p.trail.length; i++) {
            ctx.lineTo(p.trail[i].x, p.trail[i].y);
          }
          ctx.strokeStyle = p.charge === 0 ? 'rgba(148, 163, 184, 0.2)' : p.color + '55';
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }

        // Draw particle
        const radius = p.charge === 1 ? 4.2 : p.charge === -1 ? 2.8 : 3.5;
        ctx.beginPath();
        ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        if (p.charge !== 0) {
          ctx.shadowColor = p.color;
          ctx.shadowBlur = 8;
        }
        ctx.fill();
        ctx.shadowBlur = 0;
      });

      // Top legend (3 species: positive ion, electron, neutral atom)
      ctx.font = 'bold 12px Arial';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ff6b6b';
      ctx.fillText('● أيون موجب (+)', w * 0.2, 22);
      ctx.fillStyle = '#4ecdc4';
      ctx.fillText('● إلكترون (−)', w * 0.5, 22);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillText('● ذرة متعادلة (0)', w * 0.8, 22);

      // Bottom telemetry line
      ctx.fillStyle = '#e2e8f0';
      ctx.font = 'bold 13px Arial';
      ctx.fillText(
        `T = ${temperature.toLocaleString()} K   |   B = ${magneticField.toFixed(1)} T   |   التأين: ${ionizationPercent.toFixed(0)}%`,
        w / 2,
        h - 11
      );
    },
    [isPlaying, temperature, magneticField, ionizationPercent]
  );

  const drawMagneticConfinement = useCallback(
    (ctx: CanvasRenderingContext2D, w: number, h: number) => {
      ctx.clearRect(0, 0, w, h);
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, '#0a1628');
      grad.addColorStop(1, '#0a0a2e');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Tokamak ring
      const cx = w / 2;
      const cy = h / 2;
      const rx = Math.min(180, w * 0.32);
      const ry = Math.min(120, h * 0.3);

      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.strokeStyle = '#6366f1';
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.beginPath();
      ctx.ellipse(cx, cy, rx - 30, ry - 20, 0, 0, Math.PI * 2);
      ctx.strokeStyle = '#6366f144';
      ctx.lineWidth = 1;
      ctx.stroke();

      const time = simTimeRef.current;
      // Stronger magnetic field = tighter confinement (smaller radial oscillation)
      const confinementSpread = Math.max(2, 12 - magneticField);

      // Stationary toroidal magnetic field coils around the tokamak ring
      for (let i = 0; i < 12; i++) {
        const angle = (i / 12) * Math.PI * 2;
        const x1 = cx + Math.cos(angle) * (rx - 15);
        const y1 = cy + Math.sin(angle) * (ry - 10);
        ctx.beginPath();
        ctx.arc(x1, y1, 5, 0, Math.PI * 2);
        ctx.fillStyle = '#a78bfa';
        ctx.fill();
      }

      // Plasma ring
      for (let i = 0; i < 40; i++) {
        const angle = (i / 40) * Math.PI * 2 + time * 2;
        const r = rx - 15 + Math.sin(angle * 3 + time) * confinementSpread;
        const rY = ry - 10 + Math.sin(angle * 3 + time) * (confinementSpread * 0.65);
        const x = cx + Math.cos(angle) * r;
        const y = cy + Math.sin(angle) * rY;
        ctx.beginPath();
        ctx.arc(x, y, 3, 0, Math.PI * 2);
        ctx.fillStyle = `hsl(${(i * 9 + time * 50) % 360}, 100%, 70%)`;
        ctx.shadowColor = ctx.fillStyle;
        ctx.shadowBlur = 10;
        ctx.fill();
        ctx.shadowBlur = 0;
      }

      ctx.fillStyle = '#fff';
      ctx.font = 'bold 14px Arial';
      ctx.textAlign = 'center';
      ctx.fillText('حصر البلازما المغناطيسي (توكاماك)', cx, 24);
      ctx.font = '12px Arial';
      ctx.fillStyle = '#cbd5e1';
      ctx.fillText(`شدة المجال الحاصر: B = ${magneticField.toFixed(1)} T`, cx, h - 14);
    },
    [magneticField]
  );

  const drawApplications = useCallback((ctx: CanvasRenderingContext2D, w: number, h: number) => {
    ctx.clearRect(0, 0, w, h);
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#0a1020');
    grad.addColorStop(1, '#1a0530');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    const apps = [
      { name: 'شاشات البلازما', x: w * 0.2, y: h * 0.28, color: '#f472b6' },
      { name: 'قطع البلازما', x: w * 0.5, y: h * 0.28, color: '#fb923c' },
      { name: 'الاندماج النووي', x: w * 0.8, y: h * 0.28, color: '#a78bfa' },
      { name: 'البرق', x: w * 0.2, y: h * 0.68, color: '#fbbf24' },
      { name: 'الشفق القطبي', x: w * 0.5, y: h * 0.68, color: '#34d399' },
      { name: 'النجوم', x: w * 0.8, y: h * 0.68, color: '#f87171' },
    ];

    const time = simTimeRef.current;
    apps.forEach((app, i) => {
      const pulse = Math.sin(time * 2 + i) * 5;
      ctx.beginPath();
      ctx.arc(app.x, app.y, 28 + pulse, 0, Math.PI * 2);
      ctx.fillStyle = app.color + '30';
      ctx.fill();
      ctx.strokeStyle = app.color;
      ctx.lineWidth = 2;
      ctx.stroke();

      for (let j = 0; j < 5; j++) {
        const a = time * 3 + j * 1.2 + i;
        const px = app.x + Math.cos(a) * (14 + pulse * 0.5);
        const py = app.y + Math.sin(a) * (14 + pulse * 0.5);
        ctx.beginPath();
        ctx.arc(px, py, 2, 0, Math.PI * 2);
        ctx.fillStyle = app.color;
        ctx.fill();
      }

      ctx.fillStyle = '#fff';
      ctx.font = '12px Arial';
      ctx.textAlign = 'center';
      ctx.fillText(app.name, app.x, app.y + 48);
    });

    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 16px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('تطبيقات البلازما', w / 2, h - 14);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const renderFrame = () => {
      const w = canvas.width;
      const h = canvas.height;
      if (activeTab === 'ionization') drawIonization(ctx, w, h);
      else if (activeTab === 'confinement') drawMagneticConfinement(ctx, w, h);
      else drawApplications(ctx, w, h);
    };

    if (!isPlaying) {
      // Draw static snapshot cleanly when paused without advancing simulation time
      lastFrameRef.current = null;
      renderFrame();
      return;
    }

    const animate = (now: number) => {
      if (lastFrameRef.current !== null) {
        const dt = Math.min(0.05, Math.max(0, (now - lastFrameRef.current) / 1000));
        simTimeRef.current += dt;
      }
      lastFrameRef.current = now;
      renderFrame();
      animRef.current = requestAnimationFrame(animate);
    };

    animRef.current = requestAnimationFrame(animate);
    return () => {
      cancelAnimationFrame(animRef.current);
      lastFrameRef.current = null;
    };
  }, [activeTab, isPlaying, resetTick, drawIonization, drawMagneticConfinement, drawApplications]);

  const canvasAriaLabel =
    activeTab === 'ionization'
      ? `محاكاة تأين البلازما عند درجة حرارة ${temperature} كلفن ومجال مغناطيسي ${magneticField} تسلا ونسبة تأين ${ionizationPercent.toFixed(0)} بالمئة`
      : activeTab === 'confinement'
        ? `محاكاة الحصر المغناطيسي للبلازما في التوكاماك بشدة مجال ${magneticField} تسلا`
        : 'عرض تفاعلي لتطبيقات البلازما في الطبيعة والتقنية';

  return (
    <SimulationLayout title="فيزياء البلازما" titleGradient="from-purple-400 to-pink-400" backgroundGradient="from-slate-900 via-purple-900 to-slate-900">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 space-y-4">
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="grid grid-cols-3 w-full bg-card/80 border border-border">
              <TabsTrigger value="ionization" className="text-xs px-2">التأين</TabsTrigger>
              <TabsTrigger value="confinement" className="text-xs px-2">الحصر المغناطيسي</TabsTrigger>
              <TabsTrigger value="applications" className="text-xs px-2">التطبيقات</TabsTrigger>
            </TabsList>
          </Tabs>

          <div data-preserve-dark className="relative rounded-xl border border-border bg-slate-950 overflow-hidden shadow-sm">
            <canvas
              ref={canvasRef}
              width={600}
              height={400}
              role="img"
              aria-label={canvasAriaLabel}
              className="w-full h-auto block"
            />
            {!isPlaying && (
              <div className="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-slate-900/90 border border-amber-500/40 text-amber-300 text-[11px] font-semibold">
                متوقف مؤقتاً
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              onClick={() => setIsPlaying((prev) => !prev)}
              aria-pressed={!isPlaying}
              aria-label={isPlaying ? 'إيقاف المحاكاة مؤقتاً' : 'استئناف تشغيل المحاكاة'}
              title={isPlaying ? 'إيقاف المحاكاة مؤقتاً' : 'استئناف تشغيل المحاكاة'}
              className="gap-1.5"
            >
              {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              <span>{isPlaying ? 'إيقاف مؤقت' : 'استئناف'}</span>
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={handleReset}
              aria-label="إعادة ضبط المحاكاة إلى القيم الافتراضية"
              title="إعادة ضبط درجة الحرارة والمجال المغناطيسي والحركة في جميع التبويبات"
              className="gap-1.5 border-border text-foreground hover:bg-muted"
            >
              <RotateCcw className="w-4 h-4" />
              <span>إعادة ضبط</span>
            </Button>
          </div>

          {(activeTab === 'ionization' || activeTab === 'confinement') && (
            <div className="space-y-4 p-4 rounded-xl bg-card border border-border shadow-sm">
              {activeTab === 'ionization' && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <label htmlFor="plasma-temp-slider" className="font-medium text-foreground">درجة الحرارة (T)</label>
                    <span className="font-mono font-semibold text-primary">
                      {temperature.toLocaleString()} K
                    </span>
                  </div>
                  <Slider
                    id="plasma-temp-slider"
                    aria-label="درجة الحرارة بالكلفن"
                    value={[temperature]}
                    onValueChange={(v) => setTemperature(v[0])}
                    min={1000}
                    max={50000}
                    step={500}
                  />
                </div>
              )}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <label htmlFor="plasma-field-slider" className="font-medium text-foreground">شدة المجال المغناطيسي (B)</label>
                  <span className="font-mono font-semibold text-primary">
                    {magneticField.toFixed(1)} T
                  </span>
                </div>
                <Slider
                  id="plasma-field-slider"
                  aria-label="شدة المجال المغناطيسي بالتسلا"
                  value={[magneticField]}
                  onValueChange={(v) => setMagneticField(v[0])}
                  min={0}
                  max={10}
                  step={0.5}
                />
              </div>
            </div>
          )}
        </div>

        <div className="space-y-4">
          <InfoSection
            data={[
              { label: 'درجة الحرارة (T)', value: temperature.toLocaleString(), unit: 'K', color: 'text-purple-600 dark:text-purple-300' },
              { label: 'المجال المغناطيسي (B)', value: magneticField.toFixed(1), unit: 'T', color: 'text-pink-600 dark:text-pink-300' },
              { label: 'درجة التأين', value: ionizationPercent.toFixed(1), unit: '%', color: 'text-cyan-600 dark:text-cyan-300' },
            ]}
            formulas={[
              { name: 'طاقة التأين', formula: 'Eᵢ = 13.6 eV (للهيدروجين)', description: 'الطاقة الدنيا لتحرير إلكترون من ذرة الهيدروجين' },
              { name: 'قوة لورنتز', formula: 'F = q(v × B)', description: 'تُغيّر اتجاه الجسيم المشحون مع الحفاظ على مقدار سرعته |v| ثابتاً' },
              { name: 'نصف قطر لارمور', formula: 'r_L = m·v / (|q|·B)', description: 'يقل نصف قطر الدوران المغناطيسي بزيادة شدة المجال B' },
            ]}
            facts={[
              'البلازما هي الحالة الرابعة للمادة وتشكّل أكثر من 99% من المادة المرئية في الكون',
              'قوة لورنتز المغناطيسية عمودية دائماً على السرعة فلا تبذل شغلاً ولا تغيّر الطاقة الحركية للجسيم',
              'البرق والشفق القطبي أمثلة طبيعية على البلازما على كوكب الأرض',
              'مفاعلات التوكاماك مثل ITER تستخدم مجالات مغناطيسية تفوق 5 تسلا لحصر البلازما',
            ]}
            explanation="تتكون البلازما عند تسخين الغاز إلى درجات حرارة عالية فتكتسب الذرات طاقة كافية للتأين وانفصال الإلكترونات. عند درجات الحرارة المنخفضة تبقى معظم الذرات متعادلة لا تتأثر بالمجال المغناطيسي، ومع ارتفاع الحرارة تزداد نسبة الأيونات الموجبة والإلكترونات الحرة التي تدور في مسارات دائرية ثابتة السرعة تحت تأثير قوة لورنتز."
          />
          <QuizSection questions={QUIZ_QUESTIONS} />
        </div>
      </div>
    </SimulationLayout>
  );
};

export default PlasmaPhysicsSimulation;
