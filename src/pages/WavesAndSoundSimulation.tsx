import React, { useRef, useEffect, useState, useCallback, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Volume2, Settings, Lightbulb, HelpCircle, Eye, Layers, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Slider } from '@/components/ui/slider';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import StarField from '@/components/StarField';
import SimulationControls from '@/components/simulations/SimulationControls';
import QuizSection from '@/components/simulations/QuizSection';
import AcousticChamber3D from '@/components/acoustics/AcousticChamber3D';
import CyberLabHUD from '@/components/simulations/CyberLabHUD';
import LiveAILabCoPilot from '@/components/simulations/LiveAILabCoPilot';
import LabChallengeEngine, { ChallengeDef } from '@/components/simulations/LabChallengeEngine';
import { SimQualityGate, detectWebGL, detectQuality, qualitySettings } from '@/components/sim3d';
import { labSound } from '@/utils/labAudio';

const ACOUSTIC_QUIZ_BANK = [
  {
    question: 'ما هي العلاقة بين التردد والطول الموجي عند ثبوت سرعة انتشار الصوت في الوسط؟',
    options: ['عكسية: يقل الطول الموجي بزيادة التردد', 'طردية: يزداد الطول الموجي بزيادة التردد', 'لا توجد علاقة بينهما', 'تتناسب مع مربع التردد'],
    correctIndex: 0,
    explanation: 'وفق العلاقة λ = v / f، تكون العلاقة عكسية بين التردد والطول الموجي عند ثبوت سرعة الصوت.',
  },
  {
    question: 'ماذا يحدث للتردد المسموع عندما يقترب مصدر الصوت بسرعة من راصد ساكن؟',
    options: ['يقل التردد المسموع', 'يزداد التردد المسموع وتصبح النغمة أكثر حدة', 'يبقى التردد ثابتاً تماماً', 'ينعدم الصوت فور حركة المصدر'],
    correctIndex: 1,
    explanation: 'عند اقتراب المصدر تنضغط جبهات الموجات الصوتية أمامه فيقل الطول الموجي الظاهري ويزداد التردد المسموع.',
  },
  {
    question: 'ما نوع التداخل الذي ينتج عنه تضاعف في سعة الموجة وزيادة شدة الصوت؟',
    options: ['تداخل هدام', 'تداخل عشوائي', 'تداخل بنّاء', 'تداخل حراري'],
    correctIndex: 2,
    explanation: 'يحدث التداخل البنّاء عندما تلتقي قمة مع قمة (أو تضاغط مع تضاغط) بالطور نفسه فتتجمع السعتان.',
  },
  {
    question: 'ما طبيعة الموجات الصوتية المنتشرة في الهواء؟',
    options: ['موجات مستعرضة فقط', 'موجات كهرومغناطيسية لا تحتاج لوسط', 'موجات سطحية دائرية', 'موجات ميكانيكية طولية تتكون من تضاغطات وتخلخلات'],
    correctIndex: 3,
    explanation: 'الصوت في الهواء موجة ميكانيكية طولية تهتز فيها جزيئات الهواء موازيةً لاتجاه انتشار الموجة.',
  },
  {
    question: 'إذا كانت سرعة الصوت في الهواء 343 m/s وتردد نغمة ما 343 Hz، فما طولها الموجي؟',
    options: ['1.0 m', '0.5 m', '2.0 m', '343 m'],
    correctIndex: 0,
    explanation: 'بتطبيق λ = v / f = 343 / 343 = 1.0 m.',
  },
  {
    question: 'ما الخاصية الفيزيائية للموجة الصوتية التي تحدد علو الصوت (شدته) بشكل أساسي؟',
    options: ['الطول الموجي فقط', 'سعة الاهتزاز (السعة الصوتية)', 'شكل الوعاء المحيط', 'اتجاه الرياح فقط'],
    correctIndex: 1,
    explanation: 'كلما زادت سعة الموجة الصوتية زادت الطاقة المنقولة وارتفعت شدة الصوت المسموع.',
  },
  {
    question: 'ماذا يحدث للتردد المسموع عندما يبتعد مصدر الصوت عن الراصد الساكن؟',
    options: ['يرتفع إلى الضعف', 'يبقى مساوياً لتردد المصدر', 'ينخفض عن التردد الأصلي بسبب تباعد جبهات الموجة', 'يتحول إلى موجة مستعرضة'],
    correctIndex: 2,
    explanation: 'عند ابتعاد المصدر تتباعد جبهات الموجة خلفه فيزداد الطول الموجي الظاهري وينخفض التردد المرصود.',
  },
  {
    question: 'متى يحدث التداخل الهدّام التام بين موجتين صوتيتين متماثلتين؟',
    options: ['عندما يكون فرق المسار صفراً', 'عندما يكون فرق المسار مساوياً لطول موجي كامل λ', 'عندما يكون الترددان مختلفين تماماً', 'عندما يكون فرق المسار مساوياً لنصف طول موجي (n + 0.5)λ'],
    correctIndex: 3,
    explanation: 'فرق المسار (n + 0.5)λ يجعل قمة إحدى الموجتين تقابل قاع الأخرى فيلغي كل منهما الآخر.',
  },
  {
    question: 'ما المدى التقريبي للترددات التي تستطيع الأذن البشرية السليمة سماعها؟',
    options: ['من 20 Hz إلى 20,000 Hz', 'من 1 Hz إلى 100 Hz', 'من 500 Hz إلى 2,000 Hz', 'أعلى من 40,000 Hz فقط'],
    correctIndex: 0,
    explanation: 'يمتد المدى السمعي البشري تقريباً من 20 Hz حتى 20,000 Hz، وما فوقه يُعد موجات فوق صوتية.',
  },
  {
    question: 'إذا تضاعف تردد موجة صوتية في الهواء عند درجة الحرارة نفسها، فماذا يحدث لزمنها الدوري T؟',
    options: ['يتضاعف أيضاً', 'ينخفض إلى النصف', 'يبقى ثابتاً', 'يزداد أربع مرات'],
    correctIndex: 1,
    explanation: 'الزمن الدوري هو مقلوب التردد (T = 1 / f)، لذا مضاعفة التردد تُنقص الزمن الدوري إلى النصف.',
  },
  {
    question: 'ما المقصود برقم ماخ في علم الصوتيات؟',
    options: ['عدد الموجات في الثانية الواحدة', 'سعة الموجة مقسومة على طولها الموجي', 'نسبة سرعة الجسم أو المصدر إلى سرعة الصوت في الوسط نفسه', 'درجة حرارة الهواء بالكلفن'],
    correctIndex: 2,
    explanation: 'يُعرّف رقم ماخ بأنه النسبة بين سرعة المصدر وسرعة الصوت في الوسط (M = vs / v).',
  },
  {
    question: 'تُستخدم النغمة القياسية ذات التردد 440 Hz في ضبط الآلات الموسيقية؛ ما زمنها الدوري التقريبي؟',
    options: ['440 ms', '22.7 ms', '0.44 ms', '2.27 ms'],
    correctIndex: 3,
    explanation: 'الزمن الدوري T = 1 / 440 ≈ 0.00227 s أي نحو 2.27 ms.',
  },
];

const WavesAndSoundSimulation = () => {
  const navigate = useNavigate();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const oscillatorRef = useRef<OscillatorNode | null>(null);
  const gainNodeRef = useRef<GainNode | null>(null);
  const animationRef = useRef<number>();
  const timeRef = useRef<number>(0);

  const webglSupported = useMemo(() => detectWebGL(), []);
  const canvasDpr = useMemo(() => qualitySettings[detectQuality()].dpr, []);

  const [isPlaying, setIsPlaying] = useState(true);
  const [viewMode, setViewMode] = useState<'3d' | '2d'>(() => (webglSupported ? '3d' : '2d'));
  const [webglFallbackReason, setWebglFallbackReason] = useState<string | null>(() =>
    webglSupported ? null : 'جهازك أو متصفحك لا يدعم WebGL حالياً؛ تم التحويل تلقائياً إلى العرض ثنائي الأبعاد 2D.'
  );
  const [frequency, setFrequency] = useState(440);
  const [amplitude, setAmplitude] = useState(50);
  const [waveType, setWaveType] = useState<'sine' | 'square' | 'triangle' | 'sawtooth'>('sine');
  const [simulationType, setSimulationType] = useState<'wave' | 'doppler' | 'interference'>('wave');
  const [dopplerSpeed, setDopplerSpeed] = useState(30);
  const [resetTick, setResetTick] = useState(0);
  const [isSoundPlaying, setIsSoundPlaying] = useState(false);

  const speedOfSound = 343;
  const wavelength = speedOfSound / frequency;
  const observedDopplerFreq = Math.round(frequency * (speedOfSound / Math.max(1, speedOfSound - dopplerSpeed)));
  const recedingDopplerFreq = Math.round(frequency * (speedOfSound / (speedOfSound + dopplerSpeed)));

  const stateRef = useRef({ frequency, simulationType, dopplerSpeed, amplitude });
  stateRef.current = { frequency, simulationType, dopplerSpeed, amplitude };

  const acousticChallenges = useMemo<ChallengeDef[]>(
    () => [
      {
        id: 'concert_pitch',
        title: 'نغمة الحفلات القياسية 440 Hz',
        description: 'اضبط التردد على 440 Hz (±5 Hz) واثبت لمدة 3 ثوانٍ.',
        targetDescription: 'التردد f = 440 Hz (±5 Hz)',
        durationSeconds: 60,
        requiredHoldSeconds: 3,
        points: 150,
        checkSuccess: () => Math.abs(stateRef.current.frequency - 440) <= 5,
      },
      {
        id: 'high_speed_doppler',
        title: 'تأثير دوبلر السريع',
        description: 'انتقل إلى نمط تأثير دوبلر وارفع سرعة المصدر الصوتي إلى 60 m/s فأكثر لمدة 3 ثوانٍ.',
        targetDescription: 'نمط دوبلر وسرعة المصدر ≥ 60 m/s',
        durationSeconds: 75,
        requiredHoldSeconds: 3,
        points: 200,
        checkSuccess: () => stateRef.current.simulationType === 'doppler' && stateRef.current.dopplerSpeed >= 60,
      },
      {
        id: 'acoustic_interference',
        title: 'تداخل الموجات الصوتية الفراغي',
        description: 'انتقل إلى نمط التداخل الصوتي وشاهد تراكب قمم وقيعان الموجتين لمدة 3 ثوانٍ.',
        targetDescription: 'تفعيل نمط التداخل الصوتي',
        durationSeconds: 60,
        requiredHoldSeconds: 3,
        points: 150,
        checkSuccess: () => stateRef.current.simulationType === 'interference',
      },
    ],
    [],
  );

  const stopSound = useCallback(() => {
    try {
      const ctx = audioContextRef.current;
      const gain = gainNodeRef.current;
      const osc = oscillatorRef.current;
      if (ctx && gain && osc) {
        const now = ctx.currentTime;
        gain.gain.cancelScheduledValues(now);
        gain.gain.setValueAtTime(gain.gain.value, now);
        gain.gain.linearRampToValueAtTime(0.0001, now + 0.03);
        osc.stop(now + 0.035);
      } else {
        osc?.stop();
        osc?.disconnect();
      }
    } catch {
      // Oscillator may already be stopped
    }
    oscillatorRef.current = null;
    gainNodeRef.current = null;
    setIsSoundPlaying(false);
  }, []);

  const toggleSound = useCallback(() => {
    if (isSoundPlaying) {
      stopSound();
    } else {
      if (!audioContextRef.current) {
        audioContextRef.current = new AudioContext();
      }
      if (audioContextRef.current.state === 'suspended') {
        audioContextRef.current.resume();
      }
      const ctx = audioContextRef.current;
      const now = ctx.currentTime;
      const oscillator = ctx.createOscillator();
      const gainNode = ctx.createGain();
      oscillator.type = waveType;
      oscillator.frequency.setValueAtTime(frequency, now);
      gainNode.gain.setValueAtTime(0.0001, now);
      gainNode.gain.linearRampToValueAtTime((amplitude / 100) * 0.16, now + 0.03);
      oscillator.connect(gainNode);
      gainNode.connect(ctx.destination);
      oscillator.start(now);
      oscillatorRef.current = oscillator;
      gainNodeRef.current = gainNode;
      setIsSoundPlaying(true);
    }
  }, [isSoundPlaying, frequency, waveType, amplitude, stopSound]);

  useEffect(() => {
    const ctx = audioContextRef.current;
    if (oscillatorRef.current && ctx) {
      oscillatorRef.current.frequency.setTargetAtTime(frequency, ctx.currentTime, 0.015);
      oscillatorRef.current.type = waveType;
    }
    if (gainNodeRef.current && ctx) {
      gainNodeRef.current.gain.setTargetAtTime((amplitude / 100) * 0.16, ctx.currentTime, 0.015);
    }
  }, [frequency, waveType, amplitude]);

  useEffect(() => {
    return () => {
      try {
        oscillatorRef.current?.stop();
      } catch {
        // ignore
      }
      audioContextRef.current?.close();
    };
  }, []);

  // 2D Canvas Simulation Engine (always renders current frame, uses delta-time ref without React re-renders)
  useEffect(() => {
    if (viewMode !== '2d') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let lastTimestamp = performance.now();

    const drawFrame = (t: number) => {
      const width = canvas.width;
      const height = canvas.height;
      const centerY = height / 2;

      const bgGradient = ctx.createLinearGradient(0, 0, 0, height);
      bgGradient.addColorStop(0, '#0a1628');
      bgGradient.addColorStop(1, '#1a2a4a');
      ctx.fillStyle = bgGradient;
      ctx.fillRect(0, 0, width, height);

      // Subtle oscilloscope grid
      ctx.strokeStyle = 'rgba(59, 130, 246, 0.12)';
      ctx.lineWidth = 1;
      for (let x = 0; x < width; x += 40) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
      for (let y = 0; y < height; y += 40) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }

      if (simulationType === 'wave') {
        // Equilibrium axis
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.moveTo(0, centerY);
        ctx.lineTo(width, centerY);
        ctx.stroke();
        ctx.setLineDash([]);

        const ampPx = (amplitude / 100) * (height * 0.34);
        const spatialFreq = (frequency / 100) * 0.014;
        const angularSpeed = (frequency / 200) * Math.PI * 1.6;

        ctx.shadowColor = '#22c55e';
        ctx.shadowBlur = 12;
        ctx.strokeStyle = '#22c55e';
        ctx.lineWidth = 3;
        ctx.beginPath();

        for (let x = 0; x < width; x++) {
          const phase = x * spatialFreq - t * angularSpeed;
          const frac = (((phase / (2 * Math.PI)) % 1) + 1) % 1;
          let y = centerY;
          switch (waveType) {
            case 'sine':
              y = centerY - ampPx * Math.sin(phase);
              break;
            case 'square':
              y = centerY - ampPx * Math.sign(Math.sin(phase));
              break;
            case 'triangle':
              y = centerY - ampPx * (2 * Math.abs(2 * frac - 1) - 1);
              break;
            case 'sawtooth':
              y = centerY - ampPx * (2 * frac - 1);
              break;
          }
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.shadowBlur = 0;

        // Wavelength label
        ctx.fillStyle = 'rgba(226, 232, 240, 0.9)';
        ctx.font = 'bold 13px monospace';
        ctx.textAlign = 'left';
        ctx.fillText(`f = ${frequency} Hz | λ = ${wavelength.toFixed(2)} m`, 16, 28);
      } else if (simulationType === 'doppler') {
        const speedFactor = 0.6 + (dopplerSpeed / 100) * 1.4;
        const sourceX = width / 2 + Math.sin(t * speedFactor) * 200;
        const sourceVx = Math.cos(t * speedFactor) * 200 * speedFactor;
        const movingRight = sourceVx >= 0;
        const sourceY = centerY;

        // Draw expanding Doppler wavefronts emitted from past source positions
        const ringCount = 12;
        const waveCycle = 2.4;
        const waveSpeedPx = 175;
        for (let i = 0; i < ringCount; i++) {
          const age = ((t + (i / ringCount) * waveCycle) % waveCycle);
          const emitTime = t - age;
          const emitX = width / 2 + Math.sin(emitTime * speedFactor) * 200;
          const radius = age * waveSpeedPx;
          const alpha = Math.max(0, 0.75 * (1 - age / waveCycle));

          ctx.strokeStyle = `rgba(56, 189, 248, ${alpha.toFixed(3)})`;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(emitX, sourceY, radius, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Left & Right stationary observers
        const leftObsX = 64;
        const rightObsX = width - 64;

        const drawObserver = (x: number, label: string, isHigh: boolean) => {
          ctx.fillStyle = isHigh ? '#10b981' : '#3b82f6';
          ctx.beginPath();
          ctx.arc(x, sourceY, 16, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#e2e8f0';
          ctx.lineWidth = 2;
          ctx.stroke();

          ctx.fillStyle = isHigh ? '#a7f3d0' : '#bfdbfe';
          ctx.font = 'bold 12px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(label, x, sourceY - 26);
          ctx.font = 'bold 12px monospace';
          ctx.fillText(`${isHigh ? observedDopplerFreq : recedingDopplerFreq} Hz`, x, sourceY + 34);
        };

        drawObserver(leftObsX, movingRight ? 'راصد أيسر (ابتعاد)' : 'راصد أيسر (اقتراب)', !movingRight);
        drawObserver(rightObsX, movingRight ? 'راصد أيمن (اقتراب)' : 'راصد أيمن (ابتعاد)', movingRight);

        // Moving sound source
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.roundRect(sourceX - 30, sourceY - 18, 60, 36, 8);
        ctx.fill();
        ctx.strokeStyle = '#fecaca';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Direction arrow inside source
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 18px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(movingRight ? '▶' : '◀', sourceX, sourceY + 6);
      } else if (simulationType === 'interference') {
        const source1X = width * 0.35;
        const source2X = width * 0.65;
        const sourceY = centerY;
        const step = 4;
        const ampScale = amplitude / 100;
        const k = 0.03 + (frequency / 2000) * 0.14;
        const omega = 2.5 + (frequency / 2000) * 4.5;

        const imgData = ctx.createImageData(width, height);
        const data = imgData.data;

        for (let y = 0; y < height; y += step) {
          for (let x = 0; x < width; x += step) {
            const d1 = Math.hypot(x - source1X, y - sourceY);
            const d2 = Math.hypot(x - source2X, y - sourceY);
            const combined = (Math.sin(d1 * k - t * omega) + Math.sin(d2 * k - t * omega)) * 0.5;
            const intensity = Math.abs(combined) * ampScale;

            // Constructive crest (emerald) vs trough (sky blue) blended over dark navy
            const r = combined > 0 ? Math.round(10 + 24 * intensity) : Math.round(10 + 46 * intensity);
            const g = combined > 0 ? Math.round(22 + 175 * intensity) : Math.round(22 + 167 * intensity);
            const b = combined > 0 ? Math.round(40 + 89 * intensity) : Math.round(40 + 208 * intensity);

            for (let dy = 0; dy < step && y + dy < height; dy++) {
              const rowOffset = ((y + dy) * width + x) * 4;
              for (let dx = 0; dx < step && x + dx < width; dx++) {
                const idx = rowOffset + dx * 4;
                data[idx] = r;
                data[idx + 1] = g;
                data[idx + 2] = b;
                data[idx + 3] = 255;
              }
            }
          }
        }
        ctx.putImageData(imgData, 0, 0);

        // Draw two coherent sources
        [
          { x: source1X, label: 'مصدر 1' },
          { x: source2X, label: 'مصدر 2' },
        ].forEach((src) => {
          ctx.fillStyle = '#38bdf8';
          ctx.beginPath();
          ctx.arc(src.x, sourceY, 10, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2;
          ctx.stroke();

          ctx.fillStyle = '#f8fafc';
          ctx.font = 'bold 12px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(src.label, src.x, sourceY - 16);
        });
      }
    };

    const animate = (now: number) => {
      const delta = Math.min((now - lastTimestamp) / 1000, 0.05);
      lastTimestamp = now;
      if (isPlaying) {
        timeRef.current += delta;
      }
      drawFrame(timeRef.current);
      if (isPlaying) {
        animationRef.current = requestAnimationFrame(animate);
      }
    };

    drawFrame(timeRef.current);
    if (isPlaying) {
      animationRef.current = requestAnimationFrame(animate);
    }

    return () => {
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
    };
  }, [viewMode, isPlaying, frequency, amplitude, waveType, simulationType, dopplerSpeed, wavelength, observedDopplerFreq, recedingDopplerFreq, resetTick]);

  const resetSimulation = () => {
    stopSound();
    timeRef.current = 0;
    setResetTick((prev) => prev + 1);
    setFrequency(440);
    setAmplitude(50);
    setWaveType('sine');
    setSimulationType('wave');
    setDopplerSpeed(30);
    setIsPlaying(true);
  };

  return (
    <div className="min-h-screen bg-background text-foreground px-3 sm:px-4 py-4 overflow-x-clip" dir="rtl">
      <StarField />

      <div className="max-w-7xl mx-auto relative z-10">
        <motion.div
          initial={{ opacity: 0, y: -16 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-wrap items-center justify-between gap-3 mb-6"
        >
          <Button
            variant="ghost"
            onClick={() => {
              const isGJU = sessionStorage.getItem('gju_mode') === 'true';
              navigate(isGJU ? '/gju-competition' : '/scientific-simulations');
            }}
            className="min-h-[40px] text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="w-4 h-4 ml-2" />
            {sessionStorage.getItem('gju_mode') === 'true' ? 'العودة لمستقبل التكنولوجيا' : 'العودة إلى التجارب'}
          </Button>

          <h1 className="text-xl sm:text-2xl md:text-3xl font-extrabold text-foreground">
            مختبر الموجات والصوت ثلاثي الأبعاد
          </h1>

          <Button
            variant="outline"
            size="sm"
            disabled={!webglSupported}
            onClick={() => {
              if (!webglSupported) return;
              setViewMode(viewMode === '3d' ? '2d' : '3d');
            }}
            className="min-h-[40px] text-xs border-border bg-card hover:bg-muted text-foreground"
            title={!webglSupported ? 'وضع 3D غير متاح لعدم دعم WebGL' : undefined}
          >
            {viewMode === '3d' ? <Eye className="w-4 h-4 ml-1.5 text-primary" /> : <Layers className="w-4 h-4 ml-1.5 text-primary" />}
            {viewMode === '3d' ? 'عرض ثلاثي الأبعاد' : 'عرض ثنائي الأبعاد'}
          </Button>
        </motion.div>

        {webglFallbackReason && (
          <div className="mb-4 flex items-center gap-2 rounded-xl border border-border bg-muted/50 px-3 py-2 text-xs text-muted-foreground">
            <AlertTriangle className="w-4 h-4 text-primary shrink-0" />
            <span>{webglFallbackReason}</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-4 min-w-0">
            <Card className="bg-card border-border shadow-sm overflow-hidden">
              <CardContent className="p-3 sm:p-4 space-y-4">
                <div data-preserve-dark className="bg-slate-950 rounded-xl overflow-hidden relative">
                  {viewMode === '3d' && webglSupported ? (
                    <SimQualityGate
                      fallback={
                        <canvas ref={canvasRef} width={800} height={450} className="w-full h-auto block rounded-lg" />
                      }
                    >
                      <div className="h-[340px] sm:h-[440px] relative">
                        <Canvas
                          dpr={canvasDpr}
                          camera={{ position: [0, 2.5, 7.5], fov: 45 }}
                          onCreated={({ gl }) => {
                            gl.domElement.addEventListener('webglcontextlost', (e) => {
                              e.preventDefault();
                              setWebglFallbackReason('تعذّر استمرار سياق WebGL؛ تم التحويل تلقائياً إلى العرض ثنائي الأبعاد 2D.');
                              setViewMode('2d');
                            });
                          }}
                        >
                          <ambientLight intensity={0.7} />
                          <directionalLight position={[10, 15, 10]} intensity={1.2} />
                          <directionalLight position={[-10, 5, -5]} intensity={0.4} color="#38bdf8" />
                          <AcousticChamber3D
                            simulationType={simulationType}
                            frequency={frequency}
                            amplitude={amplitude}
                            waveType={waveType}
                            dopplerSpeed={dopplerSpeed}
                            isPlaying={isPlaying}
                          />
                          <OrbitControls enablePan={true} enableZoom={true} minDistance={3} maxDistance={15} />
                        </Canvas>
                      </div>
                    </SimQualityGate>
                  ) : (
                    <canvas ref={canvasRef} width={800} height={450} className="w-full h-auto block rounded-lg" />
                  )}
                </div>

                {/* Live Telemetry HUD (placed cleanly below viewport so it never covers 3D scene on mobile) */}
                <CyberLabHUD
                  title="لوحة القياسات الصوتية المباشرة"
                  statusBadge={isPlaying ? 'نشط' : 'متوقف'}
                  metrics={
                    simulationType === 'wave'
                      ? [
                          { id: 'freq', label: 'التردد (f)', value: frequency, unit: 'Hz', color: 'text-primary' },
                          { id: 'wl', label: 'الطول الموجي (λ)', value: Number(wavelength.toFixed(3)), unit: 'm', color: 'text-foreground' },
                          { id: 'vel', label: 'سرعة الصوت (v)', value: speedOfSound, unit: 'm/s', color: 'text-foreground' },
                          { id: 'per', label: 'الزمن الدوري (T)', value: Number((1000 / frequency).toFixed(2)), unit: 'ms', color: 'text-primary' },
                        ]
                      : simulationType === 'doppler'
                      ? [
                          { id: 'f0', label: 'التردد الأصلي', value: frequency, unit: 'Hz', color: 'text-foreground' },
                          { id: 'fobs', label: 'التردد عند الاقتراب', value: observedDopplerFreq, unit: 'Hz', color: 'text-primary' },
                          { id: 'frec', label: 'التردد عند الابتعاد', value: recedingDopplerFreq, unit: 'Hz', color: 'text-foreground' },
                          { id: 'mach', label: 'رقم ماخ', value: Number((dopplerSpeed / speedOfSound).toFixed(2)), unit: 'ماخ', color: 'text-primary' },
                        ]
                      : [
                          { id: 'ifreq', label: 'التردد (f)', value: frequency, unit: 'Hz', color: 'text-primary' },
                          { id: 'iamp', label: 'سعة التراكب القصوى', value: amplitude * 2, unit: '%', color: 'text-foreground' },
                          { id: 'itype', label: 'نمط التداخل', value: 'بنّاء + هدّام', unit: '', color: 'text-primary' },
                        ]
                  }
                  waveformData={[
                    (frequency / 30) % 35,
                    (amplitude / 3) % 30,
                    simulationType === 'doppler' ? dopplerSpeed % 25 : 20,
                    25,
                  ]}
                />

                <SimulationControls
                  isPlaying={isPlaying}
                  onTogglePlay={() => setIsPlaying(!isPlaying)}
                  onReset={resetSimulation}
                  primaryColor="blue"
                >
                  <Button
                    onClick={toggleSound}
                    className={`min-h-[40px] text-xs ${
                      isSoundPlaying
                        ? 'bg-destructive text-destructive-foreground hover:bg-destructive/90'
                        : 'bg-primary text-primary-foreground hover:bg-primary/90'
                    }`}
                  >
                    <Volume2 className="w-4 h-4 ml-1.5" />
                    {isSoundPlaying ? 'إيقاف النغمة الصوتية' : 'تشغيل المولد الصوتي'}
                  </Button>
                </SimulationControls>
              </CardContent>
            </Card>

            {/* Gamified Challenge Engine */}
            <LabChallengeEngine challenges={acousticChallenges} />

            {/* Theory Section */}
            <Card className="bg-card border-border shadow-sm">
              <CardHeader className="pb-3">
                <CardTitle className="text-base sm:text-lg font-bold text-foreground flex items-center gap-2">
                  <Lightbulb className="w-5 h-5 text-primary shrink-0" />
                  المعادلات الفيزيائية والحقائق العلمية
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {[
                    { name: 'معادلة انتشار الموجة', formula: 'v = f × λ', description: 'سرعة الموجة تساوي التردد مضروباً بالطول الموجي' },
                    { name: 'تأثير دوبلر الصوتي', formula: "f' = f × (v ± vo) / (v ∓ vs)", description: 'انزياح التردد الناتج عن حركة المصدر أو الراصد' },
                    { name: 'شرط التداخل البنّاء', formula: 'Δx = n × λ (n = 0,1,2,...)', description: 'تراكب قمة مع قمة بالطور نفسه يضاعف الشدة الصوتية' },
                    { name: 'شرط التداخل الهدّام', formula: 'Δx = (n + 0.5) × λ', description: 'تراكب قمة مع قاع بطور معاكس يُلغي الصوت' },
                  ].map((item) => (
                    <div key={item.name} className="p-3 rounded-xl bg-muted/40 border border-border space-y-1">
                      <div className="text-xs font-bold text-foreground">{item.name}</div>
                      <div className="text-xs font-mono text-primary" dir="ltr">{item.formula}</div>
                      <p className="text-xs text-muted-foreground">{item.description}</p>
                    </div>
                  ))}
                </div>
                <ul className="space-y-1.5 text-xs text-muted-foreground list-disc pr-5">
                  <li>تبلغ سرعة الصوت في الهواء الجاف عند درجة حرارة 20 °C نحو 343 m/s.</li>
                  <li>تلتقط الأذن البشرية السليمة ترددات تتراوح بين 20 Hz و20,000 Hz.</li>
                  <li>تُستخدم الموجات فوق الصوتية في التشخيص الطبي وتفتيت الحصى.</li>
                </ul>
              </CardContent>
            </Card>
          </div>

          {/* Sidebar Controls & AI CoPilot */}
          <div className="space-y-4 min-w-0">
            <Card className="bg-card border-border shadow-sm">
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-bold text-foreground flex items-center gap-2">
                  <Settings className="w-4 h-4 text-primary shrink-0" />
                  لوحة التحكم والتوليد
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-foreground mb-2">نوع المحاكاة</label>
                  <Tabs
                    value={simulationType}
                    onValueChange={(v) => {
                      setSimulationType(v as 'wave' | 'doppler' | 'interference');
                      labSound.playLaserPulse(400);
                    }}
                  >
                    <TabsList className="grid grid-cols-3 w-full h-auto p-1 bg-muted border border-border">
                      <TabsTrigger value="wave" className="text-xs min-h-[36px] whitespace-normal">موجة صوتية</TabsTrigger>
                      <TabsTrigger value="doppler" className="text-xs min-h-[36px] whitespace-normal">تأثير دوبلر</TabsTrigger>
                      <TabsTrigger value="interference" className="text-xs min-h-[36px] whitespace-normal">تداخل صوتي</TabsTrigger>
                    </TabsList>
                  </Tabs>
                </div>

                {simulationType === 'wave' && (
                  <div>
                    <label className="block text-xs font-semibold text-foreground mb-2">شكل الموجة الصوتية</label>
                    <Tabs value={waveType} onValueChange={(v) => setWaveType(v as 'sine' | 'square' | 'triangle' | 'sawtooth')}>
                      <TabsList className="grid grid-cols-2 w-full h-auto p-1 bg-muted border border-border">
                        <TabsTrigger value="sine" className="text-xs min-h-[36px]">جيبية</TabsTrigger>
                        <TabsTrigger value="square" className="text-xs min-h-[36px]">مربعة</TabsTrigger>
                      </TabsList>
                      <TabsList className="grid grid-cols-2 w-full h-auto p-1 bg-muted border border-border mt-1.5">
                        <TabsTrigger value="triangle" className="text-xs min-h-[36px]">مثلثية</TabsTrigger>
                        <TabsTrigger value="sawtooth" className="text-xs min-h-[36px]">منشارية</TabsTrigger>
                      </TabsList>
                    </Tabs>
                  </div>
                )}

                {(simulationType === 'wave' || simulationType === 'interference') && (
                  <div>
                    <div className="flex justify-between text-xs font-semibold text-foreground mb-1">
                      <span>السعة الصوتية</span>
                      <span className="font-mono text-primary">{amplitude} %</span>
                    </div>
                    <Slider value={[amplitude]} onValueChange={(v) => setAmplitude(v[0])} min={10} max={100} step={1} />
                  </div>
                )}

                <div>
                  <div className="flex justify-between text-xs font-semibold text-foreground mb-1">
                    <span>التردد الصوتي (f)</span>
                    <span className="font-mono text-primary">{frequency} Hz</span>
                  </div>
                  <Slider value={[frequency]} onValueChange={(v) => setFrequency(v[0])} min={100} max={2000} step={10} />
                </div>

                {simulationType === 'doppler' && (
                  <div>
                    <div className="flex justify-between text-xs font-semibold text-foreground mb-1">
                      <span>سرعة المصدر الصوتي (vs)</span>
                      <span className="font-mono text-primary">{dopplerSpeed} m/s</span>
                    </div>
                    <Slider value={[dopplerSpeed]} onValueChange={(v) => setDopplerSpeed(v[0])} min={5} max={100} step={1} />
                  </div>
                )}
              </CardContent>
            </Card>

            {/* AI Lab CoPilot */}
            <LiveAILabCoPilot
              experimentName="الموجات والصوتيات"
              currentMetrics={{
                simulationType: simulationType,
                frequency: frequency,
                wavelength: Number(wavelength.toFixed(3)),
                waveType: waveType,
                dopplerSpeed: simulationType === 'doppler' ? dopplerSpeed : undefined,
                observedDopplerFreq: simulationType === 'doppler' ? observedDopplerFreq : undefined,
              }}
              hint={
                simulationType === 'wave'
                  ? `الطول الموجي λ = ${wavelength.toFixed(2)} m. عند زيادة التردد تقترب جزيئات الهواء المضغوطة من بعضها.`
                  : simulationType === 'doppler'
                  ? `الراصد في اتجاه حركة المصدر يستقبل تردداً مرتفعاً (${observedDopplerFreq} Hz)، بينما الراصد في الجهة المعاكسة يستقبل تردداً منخفضاً.`
                  : 'تراكب موجتين صوتيتين من مصدرين متجاورين يُحدث مناطق هدوء تام (عقد تداخل هدّام) ومناطق مضاعفة الصوت (بطون تداخل بنّاء).'
              }
            />

            <Card className="bg-card border-border shadow-sm">
              <CardHeader className="pb-2">
                <CardTitle className="text-base font-bold text-foreground flex items-center gap-2">
                  <HelpCircle className="w-4 h-4 text-primary shrink-0" />
                  اختبر معلوماتك
                </CardTitle>
              </CardHeader>
              <CardContent>
                <QuizSection questions={ACOUSTIC_QUIZ_BANK} />
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export default WavesAndSoundSimulation;
