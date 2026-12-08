import React, { useRef, useEffect, useState, useCallback } from 'react';
import SimulationLayout from '@/components/simulations/SimulationLayout';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Slider } from '@/components/ui/slider';
import { Button } from '@/components/ui/button';
import { Play, Pause, RotateCcw, ChevronDown, ChevronUp, Beaker, BookOpen } from 'lucide-react';
import QuizSection from '@/components/simulations/QuizSection';

interface PhaseInfo {
  name: string;
  description: string;
  chromosomeSummary: string;
}

const MITOSIS_PHASES: PhaseInfo[] = [
  {
    name: 'الطور البيني',
    description: 'تتهيأ الخلية للانقسام وتتضاعف المادة الوراثية (DNA) داخل النواة.',
    chromosomeSummary: '4 كروموسومات متضاعفة (2n)',
  },
  {
    name: 'الطور التمهيدي',
    description: 'تتكثف خيوط الكروماتين إلى كروموسومات واضحة وتتشكل خيوط المغزل بين القطبين.',
    chromosomeSummary: '4 كروموسومات (2n)',
  },
  {
    name: 'الطور الاستوائي',
    description: 'تصطف الكروموسومات على خط استواء الخلية متصلة بخيوط المغزل عند السنترومير.',
    chromosomeSummary: '4 كروموسومات (2n)',
  },
  {
    name: 'الطور الانفصالي',
    description: 'تنفصل الكروماتيدات الشقيقة وتنسحب تدريجياً نحو قطبي الخلية المتقابلين.',
    chromosomeSummary: '4 كروماتيدات نحو كل قطب',
  },
  {
    name: 'الطور النهائي',
    description: 'تتكوّن نواتان جديدتان وينقسم السيتوبلازم لتنتج خليتان بنتان متطابقتان وراثياً.',
    chromosomeSummary: 'خليتان × 4 كروموسومات (2n)',
  },
];

const MEIOSIS_PHASES: PhaseInfo[] = [
  {
    name: 'الطور التمهيدي I',
    description: 'تتقارب أزواج الكروموسومات المتماثلة وتحدث عملية العبور الجيني لزيادة التنوع الوراثي.',
    chromosomeSummary: 'زوجان متماثلان (2n = 4 كروموسومات)',
  },
  {
    name: 'الطور الاستوائي I',
    description: 'تصطف أزواج الكروموسومات المتماثلة في منتصف الخلية على خط الاستواء.',
    chromosomeSummary: 'زوجان متماثلان (2n = 4 كروموسومات)',
  },
  {
    name: 'الطور الانفصالي I',
    description: 'تنفصل الكروموسومات المتماثلة عن بعضها وتتجه نحو قطبي الخلية المتقابلين.',
    chromosomeSummary: '2 كروموسوم نحو كل قطب',
  },
  {
    name: 'الطور النهائي I',
    description: 'تتكوّن خليتان أحاديتا المجموعة الكروموسومية، في كل منهما نصف عدد الكروموسومات.',
    chromosomeSummary: 'خليتان × 2 كروموسوم (n = 2)',
  },
  {
    name: 'الطور التمهيدي II',
    description: 'تتكثف الكروموسومات مجدداً وتظهر خيوط المغزل داخل كل من الخليتين الناتجتين.',
    chromosomeSummary: '2 كروموسوم في كل خلية (n = 2)',
  },
  {
    name: 'الطور الاستوائي II',
    description: 'تصطف الكروموسومات المفردة على خط استواء كل خلية استعداداً لفصل الكروماتيدات.',
    chromosomeSummary: '2 كروموسوم في كل خلية (n = 2)',
  },
  {
    name: 'الطور الانفصالي II',
    description: 'تنفصل الكروماتيدات الشقيقة وتتجه نحو قطبي كل خلية بمساعدة خيوط المغزل.',
    chromosomeSummary: '2 كروماتيد نحو كل قطب',
  },
  {
    name: 'الطور النهائي II',
    description: 'تنتج 4 خلايا أحادية المجموعة الكروموسومية (أمشاج)، تحتوي كل خلية منها على كروموسومين.',
    chromosomeSummary: '4 خلايا × 2 كروموسوم (n = 2)',
  },
];

// Deterministic chromatin thread anchors for smooth, flicker-free Interphase
const CHROMATIN_THREADS = [
  { sx: -22, sy: -16, cx: -6, cy: -26, ex: 12, ey: -12 },
  { sx: -18, sy: -4, cx: 0, cy: -14, ex: 18, ey: -2 },
  { sx: -20, sy: 10, cx: -4, cy: 2, ex: 16, ey: 14 },
  { sx: -12, sy: 20, cx: 4, cy: 12, ex: 20, ey: 22 },
  { sx: -24, sy: 2, cx: -10, cy: 16, ex: 4, ey: 8 },
  { sx: -8, sy: -22, cx: 10, cy: -18, ex: 22, ey: -6 },
  { sx: -14, sy: -10, cx: 2, cy: 4, ex: 14, ey: -8 },
  { sx: -4, sy: 18, cx: 12, cy: 6, ex: 22, ey: 16 },
];

const drawXChromosome = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  color: string,
  size = 8,
  lineWidth = 3.5
) => {
  ctx.beginPath();
  ctx.moveTo(x - size * 0.75, y - size);
  ctx.lineTo(x + size * 0.75, y + size);
  ctx.moveTo(x + size * 0.75, y - size);
  ctx.lineTo(x - size * 0.75, y + size);
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = 'round';
  ctx.stroke();
};

const CellDivisionSimulation = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const phaseStartTimeRef = useRef<number>(performance.now());
  const [isPlaying, setIsPlaying] = useState(true);
  const [activeTab, setActiveTab] = useState<'mitosis' | 'meiosis'>('mitosis');
  const [phase, setPhase] = useState(0);
  const [showFacts, setShowFacts] = useState(false);

  const currentPhases = activeTab === 'mitosis' ? MITOSIS_PHASES : MEIOSIS_PHASES;
  const safePhase = Math.min(phase, currentPhases.length - 1);
  const activePhaseInfo = currentPhases[safePhase];

  // Reset monotonic phase animation timer whenever phase or tab changes
  useEffect(() => {
    phaseStartTimeRef.current = performance.now();
  }, [phase, activeTab]);

  const drawMitosis = useCallback(
    (ctx: CanvasRenderingContext2D, w: number, h: number) => {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, w, h);

      const now = performance.now();
      const t = now / 1000;
      const phaseProgress = Math.min(1, (now - phaseStartTimeRef.current) / 2200);
      const easedProgress = 1 - Math.pow(1 - phaseProgress, 2);

      const cx = w / 2;
      const cy = h / 2 + 8;
      const cellR = 100;
      const poleOffset = 84; // Spindle poles stay strictly inside the cell (radius 100)
      const colors = ['#ef4444', '#3b82f6', '#22c55e', '#f59e0b'];

      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 18px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`الانقسام المتساوي — ${MITOSIS_PHASES[safePhase].name}`, cx, 30);

      if (safePhase === 0) {
        // Interphase - intact cell with nucleus and smooth deterministic chromatin
        ctx.beginPath();
        ctx.arc(cx, cy, cellR, 0, Math.PI * 2);
        ctx.fillStyle = '#1e40af25';
        ctx.fill();
        ctx.strokeStyle = '#3b82f6';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(cx, cy, 44, 0, Math.PI * 2);
        ctx.fillStyle = '#6366f140';
        ctx.fill();
        ctx.strokeStyle = '#818cf8';
        ctx.lineWidth = 2;
        ctx.stroke();

        CHROMATIN_THREADS.forEach((th, i) => {
          const wave = Math.sin(t * 1.4 + i * 0.9) * 2.5;
          ctx.beginPath();
          ctx.moveTo(cx + th.sx, cy + th.sy);
          ctx.quadraticCurveTo(cx + th.cx + wave, cy + th.cy - wave, cx + th.ex, cy + th.ey);
          ctx.strokeStyle = '#c4b5fd';
          ctx.lineWidth = 1.8;
          ctx.stroke();
        });
      } else if (safePhase === 1) {
        // Prophase - chromosomes condense and spindle fibers form inside cell
        ctx.beginPath();
        ctx.arc(cx, cy, cellR, 0, Math.PI * 2);
        ctx.fillStyle = '#1e40af25';
        ctx.fill();
        ctx.strokeStyle = '#3b82f6';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        // Spindle poles inside cell
        ctx.fillStyle = '#f59e0b';
        ctx.beginPath();
        ctx.arc(cx - poleOffset, cy, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(cx + poleOffset, cy, 5, 0, Math.PI * 2);
        ctx.fill();

        // Forming spindle fibers
        ctx.strokeStyle = '#94a3b855';
        ctx.lineWidth = 1;
        const targets = [
          [-22, -22],
          [22, -22],
          [-22, 22],
          [22, 22],
        ];
        targets.forEach(([dx, dy]) => {
          ctx.beginPath();
          ctx.moveTo(cx - poleOffset, cy);
          ctx.lineTo(cx + dx, cy + dy);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(cx + poleOffset, cy);
          ctx.lineTo(cx + dx, cy + dy);
          ctx.stroke();
        });

        targets.forEach(([dx, dy], i) => {
          drawXChromosome(ctx, cx + dx, cy + dy, colors[i], 9, 4);
        });
      } else if (safePhase === 2) {
        // Metaphase - chromosomes align at equator
        ctx.beginPath();
        ctx.arc(cx, cy, cellR, 0, Math.PI * 2);
        ctx.fillStyle = '#1e40af25';
        ctx.fill();
        ctx.strokeStyle = '#3b82f6';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        // Spindle poles inside cell
        ctx.fillStyle = '#f59e0b';
        ctx.beginPath();
        ctx.arc(cx - poleOffset, cy, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(cx + poleOffset, cy, 5, 0, Math.PI * 2);
        ctx.fill();

        colors.forEach((c, i) => {
          const py = cy - 36 + i * 24;
          ctx.strokeStyle = '#94a3b860';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(cx - poleOffset, cy);
          ctx.lineTo(cx, py);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(cx + poleOffset, cy);
          ctx.lineTo(cx, py);
          ctx.stroke();

          drawXChromosome(ctx, cx, py, c, 8, 4);
        });
      } else if (safePhase === 3) {
        // Anaphase - chromatids separate monotonically toward poles (no oscillation)
        const sep = 10 + easedProgress * 54;
        const rx = cellR + easedProgress * 22;
        const ry = cellR - easedProgress * 8;
        const anaphasePole = rx - 16;

        ctx.beginPath();
        ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#1e40af20';
        ctx.fill();
        ctx.strokeStyle = '#3b82f6';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        ctx.fillStyle = '#f59e0b';
        ctx.beginPath();
        ctx.arc(cx - anaphasePole, cy, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(cx + anaphasePole, cy, 5, 0, Math.PI * 2);
        ctx.fill();

        colors.forEach((c, i) => {
          const py = cy - 27 + i * 18;
          ctx.strokeStyle = '#94a3b855';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(cx - anaphasePole, cy);
          ctx.lineTo(cx - sep - 2, py);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(cx + anaphasePole, cy);
          ctx.lineTo(cx + sep + 2, py);
          ctx.stroke();

          ctx.fillStyle = c;
          ctx.fillRect(cx - sep - 5, py - 6, 4.5, 12);
          ctx.fillRect(cx + sep + 0.5, py - 6, 4.5, 12);
        });
      } else {
        // Telophase + Cytokinesis - 2 identical daughter cells (2n = 4 each)
        const offset = 82;
        [-offset, offset].forEach((dx) => {
          ctx.beginPath();
          ctx.arc(cx + dx, cy, 66, 0, Math.PI * 2);
          ctx.fillStyle = '#1e40af25';
          ctx.fill();
          ctx.strokeStyle = '#3b82f6';
          ctx.lineWidth = 2.5;
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(cx + dx, cy, 28, 0, Math.PI * 2);
          ctx.fillStyle = '#6366f135';
          ctx.fill();
          ctx.strokeStyle = '#818cf8';
          ctx.lineWidth = 1.8;
          ctx.stroke();

          colors.forEach((c, i) => {
            ctx.fillStyle = c;
            ctx.fillRect(cx + dx - 11 + (i % 2) * 14, cy - 11 + Math.floor(i / 2) * 14, 4, 10);
          });
        });

        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.moveTo(cx, cy - 72);
        ctx.lineTo(cx, cy + 72);
        ctx.strokeStyle = '#f59e0b99';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Phase progress dots
      MITOSIS_PHASES.forEach((_, i) => {
        const px = 70 + (i / (MITOSIS_PHASES.length - 1)) * (w - 140);
        ctx.beginPath();
        ctx.arc(px, h - 26, 6, 0, Math.PI * 2);
        ctx.fillStyle = i === safePhase ? '#22c55e' : i < safePhase ? '#22c55e70' : '#47556980';
        ctx.fill();
      });
    },
    [safePhase]
  );

  const drawMeiosis = useCallback(
    (ctx: CanvasRenderingContext2D, w: number, h: number) => {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, w, h);

      const now = performance.now();
      const phaseProgress = Math.min(1, (now - phaseStartTimeRef.current) / 2200);
      const easedProgress = 1 - Math.pow(1 - phaseProgress, 2);

      const cx = w / 2;
      const cy = h / 2 + 8;

      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 18px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`الانقسام المنصف — ${MEIOSIS_PHASES[safePhase].name}`, cx, 30);

      // Pair 1: Red homologous pair; Pair 2: Blue homologous pair (2n = 4)
      const pairs: [string, string][] = [
        ['#ef4444', '#f87171'],
        ['#3b82f6', '#60a5fa'],
      ];

      if (safePhase === 0) {
        // Prophase I: Homologous pairs synapse (crossing over) inside single cell
        ctx.beginPath();
        ctx.arc(cx, cy, 96, 0, Math.PI * 2);
        ctx.fillStyle = '#7c3aed20';
        ctx.fill();
        ctx.strokeStyle = '#8b5cf6';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        pairs.forEach(([c1, c2], i) => {
          const dy = -26 + i * 52;
          drawXChromosome(ctx, cx - 10, cy + dy, c1, 9, 3.8);
          drawXChromosome(ctx, cx + 10, cy + dy, c2, 9, 3.8);
        });
      } else if (safePhase === 1) {
        // Metaphase I: Homologous pairs align at equator with internal spindle poles
        const pole = 80;
        ctx.beginPath();
        ctx.arc(cx, cy, 96, 0, Math.PI * 2);
        ctx.fillStyle = '#7c3aed20';
        ctx.fill();
        ctx.strokeStyle = '#8b5cf6';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        ctx.fillStyle = '#f59e0b';
        ctx.beginPath();
        ctx.arc(cx - pole, cy, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(cx + pole, cy, 5, 0, Math.PI * 2);
        ctx.fill();

        pairs.forEach(([c1, c2], i) => {
          const py = cy - 26 + i * 52;
          ctx.strokeStyle = '#94a3b855';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(cx - pole, cy);
          ctx.lineTo(cx - 12, py);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(cx + pole, cy);
          ctx.lineTo(cx + 12, py);
          ctx.stroke();

          drawXChromosome(ctx, cx - 12, py, c1, 9, 3.8);
          drawXChromosome(ctx, cx + 12, py, c2, 9, 3.8);
        });
      } else if (safePhase === 2) {
        // Anaphase I: Homologous chromosomes separate monotonically toward poles
        const sep = 14 + easedProgress * 46;
        const rx = 96 + easedProgress * 24;
        const pole = rx - 16;

        ctx.beginPath();
        ctx.ellipse(cx, cy, rx, 88, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#7c3aed20';
        ctx.fill();
        ctx.strokeStyle = '#8b5cf6';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        ctx.fillStyle = '#f59e0b';
        ctx.beginPath();
        ctx.arc(cx - pole, cy, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(cx + pole, cy, 5, 0, Math.PI * 2);
        ctx.fill();

        pairs.forEach(([c1, c2], i) => {
          const py = cy - 24 + i * 48;
          ctx.strokeStyle = '#94a3b855';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(cx - pole, cy);
          ctx.lineTo(cx - sep, py);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(cx + pole, cy);
          ctx.lineTo(cx + sep, py);
          ctx.stroke();

          drawXChromosome(ctx, cx - sep, py, c1, 8, 3.5);
          drawXChromosome(ctx, cx + sep, py, c2, 8, 3.5);
        });
      } else if (safePhase === 3) {
        // Telophase I: Two haploid cells (n = 2 chromosomes each, still X-shaped)
        [-84, 84].forEach((dx, ci) => {
          ctx.beginPath();
          ctx.arc(cx + dx, cy, 62, 0, Math.PI * 2);
          ctx.fillStyle = '#7c3aed20';
          ctx.fill();
          ctx.strokeStyle = '#8b5cf6';
          ctx.lineWidth = 2;
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(cx + dx, cy, 28, 0, Math.PI * 2);
          ctx.fillStyle = '#6366f130';
          ctx.fill();
          ctx.strokeStyle = '#818cf8';
          ctx.lineWidth = 1.5;
          ctx.stroke();

          const cellChroms = ci === 0 ? ['#ef4444', '#3b82f6'] : ['#f87171', '#60a5fa'];
          cellChroms.forEach((c, i) => {
            drawXChromosome(ctx, cx + dx, cy - 12 + i * 24, c, 6.5, 3);
          });
        });
      } else if (safePhase === 4) {
        // Prophase II: 2 haploid cells preparing for second division
        [-84, 84].forEach((dx, ci) => {
          ctx.beginPath();
          ctx.arc(cx + dx, cy, 62, 0, Math.PI * 2);
          ctx.fillStyle = '#7c3aed20';
          ctx.fill();
          ctx.strokeStyle = '#8b5cf6';
          ctx.lineWidth = 2;
          ctx.stroke();

          ctx.fillStyle = '#f59e0b';
          ctx.beginPath();
          ctx.arc(cx + dx - 48, cy, 4, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.arc(cx + dx + 48, cy, 4, 0, Math.PI * 2);
          ctx.fill();

          const cellChroms = ci === 0 ? ['#ef4444', '#3b82f6'] : ['#f87171', '#60a5fa'];
          cellChroms.forEach((c, i) => {
            drawXChromosome(ctx, cx + dx + (i === 0 ? -8 : 8), cy - 14 + i * 28, c, 7, 3.2);
          });
        });
      } else if (safePhase === 5) {
        // Metaphase II: 2 cells, chromosomes align on each cell's equator
        [-84, 84].forEach((dx, ci) => {
          const pole = 48;
          ctx.beginPath();
          ctx.arc(cx + dx, cy, 62, 0, Math.PI * 2);
          ctx.fillStyle = '#7c3aed20';
          ctx.fill();
          ctx.strokeStyle = '#8b5cf6';
          ctx.lineWidth = 2;
          ctx.stroke();

          ctx.fillStyle = '#f59e0b';
          ctx.beginPath();
          ctx.arc(cx + dx - pole, cy, 4, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.arc(cx + dx + pole, cy, 4, 0, Math.PI * 2);
          ctx.fill();

          const cellChroms = ci === 0 ? ['#ef4444', '#3b82f6'] : ['#f87171', '#60a5fa'];
          cellChroms.forEach((c, i) => {
            const py = cy - 16 + i * 32;
            ctx.strokeStyle = '#94a3b855';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(cx + dx - pole, cy);
            ctx.lineTo(cx + dx, py);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(cx + dx + pole, cy);
            ctx.lineTo(cx + dx, py);
            ctx.stroke();

            drawXChromosome(ctx, cx + dx, py, c, 7, 3.2);
          });
        });
      } else if (safePhase === 6) {
        // Anaphase II: Sister chromatids separate monotonically toward poles in both cells
        const sep = 8 + easedProgress * 28;
        [-88, 88].forEach((dx, ci) => {
          const pole = 50;
          ctx.beginPath();
          ctx.ellipse(cx + dx, cy, 68, 56, 0, 0, Math.PI * 2);
          ctx.fillStyle = '#7c3aed20';
          ctx.fill();
          ctx.strokeStyle = '#8b5cf6';
          ctx.lineWidth = 2;
          ctx.stroke();

          ctx.fillStyle = '#f59e0b';
          ctx.beginPath();
          ctx.arc(cx + dx - pole, cy, 4, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.arc(cx + dx + pole, cy, 4, 0, Math.PI * 2);
          ctx.fill();

          const cellChroms = ci === 0 ? ['#ef4444', '#3b82f6'] : ['#f87171', '#60a5fa'];
          cellChroms.forEach((c, i) => {
            const py = cy - 14 + i * 28;
            ctx.strokeStyle = '#94a3b855';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(cx + dx - pole, cy);
            ctx.lineTo(cx + dx - sep, py);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(cx + dx + pole, cy);
            ctx.lineTo(cx + dx + sep, py);
            ctx.stroke();

            ctx.fillStyle = c;
            ctx.fillRect(cx + dx - sep - 2, py - 6, 4, 12);
            ctx.fillRect(cx + dx + sep - 2, py - 6, 4, 12);
          });
        });
      } else {
        // Telophase II: 4 haploid cells, EACH containing n = 2 chromosomes
        const positions: [number, number][] = [
          [-168, cy],
          [-56, cy],
          [56, cy],
          [168, cy],
        ];
        const cellColors: [string, string][] = [
          ['#ef4444', '#3b82f6'],
          ['#ef4444', '#3b82f6'],
          ['#f87171', '#60a5fa'],
          ['#f87171', '#60a5fa'],
        ];

        positions.forEach(([x, y], i) => {
          ctx.beginPath();
          ctx.arc(cx + x, y, 44, 0, Math.PI * 2);
          ctx.fillStyle = '#7c3aed20';
          ctx.fill();
          ctx.strokeStyle = '#8b5cf6';
          ctx.lineWidth = 2;
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(cx + x, y, 22, 0, Math.PI * 2);
          ctx.fillStyle = '#6366f130';
          ctx.fill();
          ctx.strokeStyle = '#818cf8';
          ctx.lineWidth = 1.4;
          ctx.stroke();

          // Draw both haploid chromosomes (n = 2) inside each cell
          ctx.fillStyle = cellColors[i][0];
          ctx.fillRect(cx + x - 8, y - 6, 4.5, 12);
          ctx.fillStyle = cellColors[i][1];
          ctx.fillRect(cx + x + 3.5, y - 6, 4.5, 12);
        });
      }

      // Phase progress dots
      MEIOSIS_PHASES.forEach((_, i) => {
        const px = 50 + (i / (MEIOSIS_PHASES.length - 1)) * (w - 100);
        ctx.beginPath();
        ctx.arc(px, h - 26, 5.5, 0, Math.PI * 2);
        ctx.fillStyle = i === safePhase ? '#a78bfa' : i < safePhase ? '#a78bfa70' : '#47556980';
        ctx.fill();
      });
    },
    [safePhase]
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const draw = () => {
      if (activeTab === 'mitosis') drawMitosis(ctx, canvas.width, canvas.height);
      else drawMeiosis(ctx, canvas.width, canvas.height);
      animRef.current = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(animRef.current);
  }, [activeTab, drawMitosis, drawMeiosis]);

  // Auto-advance phases
  useEffect(() => {
    if (!isPlaying) return;
    const maxPhase = currentPhases.length - 1;
    const interval = setInterval(() => {
      setPhase((p) => (p >= maxPhase ? 0 : p + 1));
    }, 3200);
    return () => clearInterval(interval);
  }, [isPlaying, currentPhases.length]);

  useEffect(() => {
    setPhase(0);
  }, [activeTab]);

  const quizQuestions = [
    {
      question: 'كم خلية تنتج من الانقسام المتساوي؟',
      options: ['1 خلية', '2 خليتان', '4 خلايا', '8 خلايا'],
      correctIndex: 1,
      explanation: 'الانقسام المتساوي ينتج خليتين بنتين متطابقتين وراثياً مع الخلية الأم.',
    },
    {
      question: 'ما نوع الخلايا الناتجة من الانقسام المنصف؟',
      options: ['ثنائية المجموعة', 'أحادية المجموعة', 'ثلاثية المجموعة', 'رباعية المجموعة'],
      correctIndex: 1,
      explanation: 'الانقسام المنصف ينتج 4 خلايا أحادية المجموعة الكروموسومية (أمشاج).',
    },
    {
      question: 'في أي طور تصطف الكروموسومات في منتصف الخلية؟',
      options: ['التمهيدي', 'الاستوائي', 'الانفصالي', 'النهائي'],
      correctIndex: 1,
      explanation: 'في الطور الاستوائي تصطف الكروموسومات على خط استواء الخلية.',
    },
    {
      question: 'ما أهمية الانقسام المنصف؟',
      options: [
        'تكوين الأمشاج (الحيوانات المنوية والبويضات)',
        'النمو والتعويض',
        'إصلاح الأنسجة',
        'تكوين خلايا الدم',
      ],
      correctIndex: 0,
      explanation: 'الانقسام المنصف ضروري لتكوين الأمشاج وضمان ثبات عدد الكروموسومات عبر الأجيال.',
    },
    {
      question: 'ما العبور الجيني؟',
      options: [
        'تبادل قطع بين الكروموسومات المتماثلة',
        'انقسام النواة',
        'تضاعف المادة الوراثية',
        'حركة الكروموسومات',
      ],
      correctIndex: 0,
      explanation:
        'العبور الجيني يحدث في الطور التمهيدي I حيث تتبادل الكروموسومات المتماثلة قطعاً منها مما يزيد التنوع الوراثي.',
    },
    {
      question: 'ماذا يحدث للمادة الوراثية (DNA) خلال الطور البيني قبل بدء الانقسام؟',
      options: [
        'تتضاعف استعداداً للانقسام',
        'تتحلل تماماً داخل النواة',
        'تنقسم إلى أربع نسخ متطابقة',
        'تنتقل إلى خارج الغشاء الخلوي',
      ],
      correctIndex: 0,
      explanation:
        'خلال الطور البيني يتضاعف الـ DNA لتضمن كل خلية ناتجة حصولها على نسخة كاملة من المعلومات الوراثية.',
    },
    {
      question: 'في أي طور من الانقسام المتساوي تتكثف الكروموسومات وتبدأ خيوط المغزل بالظهور؟',
      options: ['الطور البيني', 'الطور التمهيدي', 'الطور الانفصالي', 'الطور النهائي'],
      correctIndex: 1,
      explanation: 'في الطور التمهيدي تتكثف خيوط الكروماتين لتكوّن كروموسومات واضحة وتتشكل خيوط المغزل.',
    },
    {
      question: 'ماذا يحدث في الطور الانفصالي من الانقسام المتساوي؟',
      options: [
        'تتضاعف المادة الوراثية',
        'تصطف الكروموسومات في المنتصف',
        'تنفصل الكروماتيدات وتتحرك نحو قطبي الخلية',
        'يتكون غلاف نووي جديد حول كل نواة',
      ],
      correctIndex: 2,
      explanation:
        'في الطور الانفصالي تسحب خيوط المغزل الكروماتيدات الشقيقة بعيداً عن بعضها نحو قطبي الخلية المتقابلين.',
    },
    {
      question: 'ما الذي يميز الطور النهائي من الانقسام المتساوي؟',
      options: [
        'حدوث العبور الجيني',
        'اصطفاف الكروموسومات على خط الاستواء',
        'اختفاء خيوط الكروماتين تماماً',
        'تكوّن نواتين جديدتين وانقسام الخلية إلى خليتين متطابقتين',
      ],
      correctIndex: 3,
      explanation:
        'في الطور النهائي يتشكل غلاف نووي حول كل مجموعة كروموسومية ويتبعه انقسام السيتوبلازم لتنتج خليتان بنتان متطابقتان.',
    },
    {
      question: 'كم عدد الخلايا الناتجة في نهاية الانقسام المنصف الكامل؟',
      options: ['خليتان', '3 خلايا', '4 خلايا', '6 خلايا'],
      correctIndex: 2,
      explanation:
        'يمر الانقسام المنصف بمرحلتين متتاليتين من الانقسام لينتج في النهاية 4 خلايا أحادية المجموعة الكروموسومية.',
    },
    {
      question: 'في أي مرحلة من الانقسام المنصف يحدث العبور الجيني بين الكروموسومات المتماثلة؟',
      options: ['الطور التمهيدي I', 'الطور الاستوائي II', 'الطور الانفصالي II', 'الطور النهائي II'],
      correctIndex: 0,
      explanation:
        'تتقارب أزواج الكروموسومات المتماثلة في الطور التمهيدي I وتتبادل أجزاءً من مادتها الوراثية في عملية العبور الجيني.',
    },
    {
      question: 'ما الذي ينفصل ويتجه نحو قطبي الخلية في الطور الانفصالي I من الانقسام المنصف؟',
      options: [
        'الكروماتيدات الشقيقة',
        'أزواج الكروموسومات المتماثلة',
        'خيوط المغزل',
        'النويات فقط',
      ],
      correctIndex: 1,
      explanation:
        'في الطور الانفصالي I تنفصل الكروموسومات المتماثلة عن بعضها، بينما تنفصل الكروماتيدات الشقيقة لاحقاً في الطور الانفصالي II.',
    },
    {
      question: 'في أي مرحلة من الانقسام المنصف تنفصل الكروماتيدات الشقيقة عن بعضها؟',
      options: ['الطور التمهيدي I', 'الطور الاستوائي I', 'الطور الانفصالي I', 'الطور الانفصالي II'],
      correctIndex: 3,
      explanation:
        'في الطور الانفصالي II تنفصل الكروماتيدات الشقيقة لكل كروموسوم لتتوزع على الخلايا الأربع الناتجة.',
    },
    {
      question:
        'إذا احتوت خلية جسدية ثنائية المجموعة (2n) على 46 كروموسوماً، فكم كروموسوماً يوجد في كل خلية ناتجة عن الانقسام المنصف؟',
      options: ['12 كروموسوماً', '23 كروموسوماً', '46 كروموسوماً', '92 كروموسوماً'],
      correctIndex: 1,
      explanation:
        'الانقسام المنصف يختزل عدد الكروموسومات إلى النصف (2n ← n)، لذا تحتوي كل خلية ناتجة على 23 كروموسوماً.',
    },
    {
      question: 'ما الوظيفة الأساسية للانقسام المتساوي في جسم الكائن الحي؟',
      options: [
        'إنتاج الأمشاج الجنسية',
        'تقليل عدد الكروموسومات إلى النصف',
        'النمو وتعويض الخلايا التالفة',
        'زيادة التنوع الوراثي عبر العبور الجيني',
      ],
      correctIndex: 2,
      explanation:
        'يساعد الانقسام المتساوي على نمو الكائن الحي وتجديد الأنسجة وتعويض الخلايا التالفة بإنتاج خلايا مطابقة للخلية الأصلية.',
    },
  ];

  const facts = [
    'الانقسام المتساوي مسؤول عن النمو وتجديد الأنسجة وتعويض الخلايا التالفة.',
    'الانقسام المنصف يختزل عدد الكروموسومات إلى النصف لإنتاج الأمشاج (الحيوانات المنوية والبويضات).',
    'العبور الجيني في الطور التمهيدي I يزيد التنوع الوراثي بين الأفراد.',
  ];

  return (
    <SimulationLayout
      title="الانقسام الخلوي"
      titleGradient="from-brand-from to-brand-to"
      backgroundGradient="from-background via-background to-background"
    >
      <div dir="rtl" className="grid grid-cols-1 lg:grid-cols-3 gap-4 text-foreground">
        <div className="lg:col-span-2 space-y-4">
          <Tabs
            value={activeTab}
            onValueChange={(v) => setActiveTab(v as 'mitosis' | 'meiosis')}
          >
            <TabsList className="bg-muted border border-border w-full h-auto p-1 rounded-xl">
              <TabsTrigger
                value="mitosis"
                className="flex-1 text-xs sm:text-sm py-2 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
              >
                الانقسام المتساوي
              </TabsTrigger>
              <TabsTrigger
                value="meiosis"
                className="flex-1 text-xs sm:text-sm py-2 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
              >
                الانقسام المنصف
              </TabsTrigger>
            </TabsList>
          </Tabs>

          {/* Microscope Canvas preserved dark for contrast */}
          <div
            data-preserve-dark
            className="rounded-2xl border border-border overflow-hidden bg-slate-950 shadow-sm"
          >
            <canvas
              ref={canvasRef}
              width={600}
              height={360}
              className="w-full h-auto block"
            />
          </div>

          {/* Readable HTML Phase Explanation (stays crisp on 375px mobile) */}
          <div className="p-3.5 rounded-xl bg-card border border-border space-y-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-foreground">{activePhaseInfo.name}</h2>
              <span className="text-xs font-semibold text-primary bg-primary/10 px-2.5 py-0.5 rounded-full">
                {activePhaseInfo.chromosomeSummary}
              </span>
            </div>
            <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
              {activePhaseInfo.description}
            </p>
          </div>

          {/* Playback Controls */}
          <div className="p-3 rounded-xl bg-card border border-border flex flex-wrap gap-3 items-center">
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() => setIsPlaying(!isPlaying)}
                aria-label={isPlaying ? 'إيقاف المحاكاة' : 'تشغيل المحاكاة'}
                className="h-10 px-3.5 border-border text-foreground text-xs gap-1.5"
              >
                {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                <span>{isPlaying ? 'إيقاف' : 'تشغيل'}</span>
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setPhase(0);
                  phaseStartTimeRef.current = performance.now();
                }}
                aria-label="إعادة ضبط المراحل"
                title="إعادة ضبط المراحل"
                className="h-10 w-10 p-0 border-border text-foreground"
              >
                <RotateCcw className="w-4 h-4" />
              </Button>
            </div>
            <div className="flex-1 min-w-[160px]">
              <Slider
                value={[safePhase]}
                onValueChange={(v) => {
                  setPhase(v[0]);
                  setIsPlaying(false);
                }}
                min={0}
                max={currentPhases.length - 1}
                step={1}
              />
            </div>
          </div>

          {/* Phase Selector Buttons (accessible touch targets & readable font size) */}
          <div className="flex gap-2 flex-wrap">
            {currentPhases.map((p, i) => (
              <Button
                key={p.name}
                size="sm"
                variant={safePhase === i ? 'default' : 'outline'}
                onClick={() => {
                  setPhase(i);
                  setIsPlaying(false);
                }}
                className="min-h-9 px-3 text-xs rounded-lg"
              >
                {p.name}
              </Button>
            ))}
          </div>
        </div>

        {/* Side Info & Quiz Column */}
        <div className="space-y-4">
          {/* Design-token Info Card (light & dark compatible) */}
          <div className="p-4 rounded-2xl bg-card border border-border space-y-4 shadow-sm">
            <div className="space-y-2">
              <div className="flex justify-between items-center p-2.5 rounded-xl bg-muted/50 border border-border">
                <span className="text-xs text-muted-foreground">نوع الانقسام:</span>
                <span className="text-xs font-bold text-foreground">
                  {activeTab === 'mitosis' ? 'انقسام متساوي' : 'انقسام منصف'}
                </span>
              </div>
              <div className="flex justify-between items-center p-2.5 rounded-xl bg-muted/50 border border-border">
                <span className="text-xs text-muted-foreground">المرحلة الحالية:</span>
                <span className="text-xs font-bold text-primary">{activePhaseInfo.name}</span>
              </div>
              <div className="flex justify-between items-center p-2.5 rounded-xl bg-muted/50 border border-border">
                <span className="text-xs text-muted-foreground">الخلايا الناتجة:</span>
                <span className="text-xs font-bold text-foreground">
                  {activeTab === 'mitosis' ? '2 خليتان (2n)' : '4 خلايا (n)'}
                </span>
              </div>
            </div>

            {/* Formulas */}
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-foreground">
                <Beaker className="w-4 h-4 text-primary" />
                <span>المعادلات الوراثية</span>
              </div>
              <div className="p-2.5 rounded-xl bg-muted/40 border border-border text-center space-y-0.5">
                <div className="font-mono text-xs font-bold text-primary" dir="ltr">
                  2n → 2n + 2n
                </div>
                <div className="text-xs text-muted-foreground">
                  المتساوي: خليتان ثنائيتان متطابقتان
                </div>
              </div>
              <div className="p-2.5 rounded-xl bg-muted/40 border border-border text-center space-y-0.5">
                <div className="font-mono text-xs font-bold text-primary" dir="ltr">
                  2n → n + n + n + n
                </div>
                <div className="text-xs text-muted-foreground">
                  المنصف: 4 خلايا أحادية مختلفة وراثياً
                </div>
              </div>
            </div>

            {/* Expandable Facts */}
            <div>
              <button
                type="button"
                onClick={() => setShowFacts(!showFacts)}
                className="flex items-center justify-between w-full p-2.5 rounded-xl bg-muted/50 hover:bg-muted border border-border transition-colors text-foreground"
              >
                <div className="flex items-center gap-2 text-xs font-bold">
                  <BookOpen className="w-4 h-4 text-primary" />
                  <span>حقائق علمية</span>
                </div>
                {showFacts ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>
              {showFacts && (
                <div className="pt-2 space-y-2">
                  {facts.map((fact, idx) => (
                    <div
                      key={idx}
                      className="p-2.5 text-xs text-muted-foreground bg-muted/30 rounded-xl border-r-2 border-primary leading-relaxed"
                    >
                      {fact}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <QuizSection questions={quizQuestions} />
        </div>
      </div>
    </SimulationLayout>
  );
};

export default CellDivisionSimulation;
