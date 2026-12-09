import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft, Play, Pause, RotateCcw, Sun,
  Zap, Layers, RefreshCw
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import Bioenergetics3DScene from '@/components/biology/Bioenergetics3DScene';
import CyberLabHUD from '@/components/simulations/CyberLabHUD';
import LiveAILabCoPilot from '@/components/simulations/LiveAILabCoPilot';
import LabChallengeEngine, { Challenge } from '@/components/simulations/LabChallengeEngine';
import { SimQualityGate } from '@/components/sim3d';

type BioMode = 'photosynthesis' | 'respiration' | 'cycle';
type BioCameraPreset = 'system' | 'chloroplast' | 'mitochondria' | 'membrane';

/** Lightweight interactive 2D SVG fallback for devices without WebGL or in 2D mode. */
const BioenergeticsFallback2D: React.FC<{
  mode: BioMode;
  lightIntensity: number;
  isPlaying: boolean;
  glucoseRate: string;
  o2Rate: string;
  atpOutput: number;
  webglUnavailable?: boolean;
}> = ({
  mode,
  lightIntensity,
  isPlaying,
  glucoseRate,
  o2Rate,
  atpOutput,
  webglUnavailable = false,
}) => {
  const photonCount = Math.max(3, Math.round((lightIntensity / 100) * 10));

  return (
    <div className="w-full h-full flex flex-col items-center justify-center bg-slate-950 relative p-3 overflow-hidden">
      {webglUnavailable && (
        <div className="absolute top-3 left-3 right-3 sm:left-auto sm:right-3 z-10 px-3 py-1.5 rounded-lg bg-amber-950/90 border border-amber-500/40 text-amber-200 text-[11px] text-center">
          تم تفعيل العرض ثنائي الأبعاد الخفيف تلقائياً لعدم توفر WebGL على هذا الجهاز.
        </div>
      )}

      <svg viewBox="0 0 640 380" className="w-full h-full max-h-[460px]">
        <defs>
          <radialGradient id="chloroGrad" cx="45%" cy="40%" r="60%">
            <stop offset="0%" stopColor="#22c55e" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#14532d" stopOpacity="0.85" />
          </radialGradient>
          <radialGradient id="mitoGrad" cx="45%" cy="40%" r="60%">
            <stop offset="0%" stopColor="#f97316" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#7c2d12" stopOpacity="0.85" />
          </radialGradient>
        </defs>

        {mode === 'photosynthesis' && (
          <g>
            {/* Sun & incoming photons */}
            <circle cx="95" cy="65" r="28" fill="#facc15" opacity={0.4 + (lightIntensity / 100) * 0.6} />
            <circle cx="95" cy="65" r="18" fill="#fef08a" />
            {Array.from({ length: photonCount }).map((_, idx) => {
              const xStart = 120 + idx * 14;
              const yStart = 80 + (idx % 3) * 14;
              return (
                <line
                  key={idx}
                  x1={xStart}
                  y1={yStart}
                  x2={xStart + 90}
                  y2={yStart + 58}
                  stroke="#fde047"
                  strokeWidth="2"
                  strokeDasharray="6 5"
                  opacity={isPlaying ? 0.85 : 0.4}
                />
              );
            })}

            {/* Chloroplast organelle */}
            <ellipse cx="340" cy="205" rx="185" ry="105" fill="url(#chloroGrad)" stroke="#4ade80" strokeWidth="3" />
            <ellipse cx="340" cy="205" rx="168" ry="90" fill="none" stroke="#86efac" strokeWidth="1.2" strokeDasharray="5 4" opacity="0.5" />

            {/* Thylakoid Grana stacks */}
            {[245, 315, 385, 445].map((gx, gi) => (
              <g key={gi}>
                {[0, 1, 2, 3].map((row) => (
                  <rect
                    key={row}
                    x={gx - 22}
                    y={165 + row * 16}
                    width="44"
                    height="11"
                    rx="5"
                    fill="#16a34a"
                    stroke="#86efac"
                    strokeWidth="1"
                  />
                ))}
              </g>
            ))}

            {/* Labels */}
            <text x="340" y="132" textAnchor="middle" fill="#bbf7d0" fontSize="13" fontWeight="bold">
              البلاستيدة الخضراء (Chloroplast) — أقراص الثايلاكويد
            </text>
            <text x="120" y="210" textAnchor="middle" fill="#93c5fd" fontSize="12" fontWeight="bold">
              6CO₂ + 6H₂O ⟶
            </text>
            <text x="560" y="198" textAnchor="middle" fill="#4ade80" fontSize="12" fontWeight="bold">
              ⟶ C₆H₁₂O₆
            </text>
            <text x="560" y="218" textAnchor="middle" fill="#67e8f9" fontSize="11">
              + 6O₂ ({o2Rate} mL/min)
            </text>
            <text x="340" y="344" textAnchor="middle" fill="#e2e8f0" fontSize="12">
              شدة الضوء: {lightIntensity}%  •  إنتاج الجلوكوز: {glucoseRate} mmol/h
            </text>
          </g>
        )}

        {mode === 'respiration' && (
          <g>
            {/* Mitochondrion organelle */}
            <ellipse cx="320" cy="195" rx="195" ry="102" fill="url(#mitoGrad)" stroke="#fb923c" strokeWidth="3" />
            {/* Inner Cristae folds */}
            <path
              d="M 165 195 Q 190 135 225 170 T 285 160 T 345 170 T 405 160 T 470 195 Q 445 250 405 225 T 345 235 T 285 225 T 225 235 T 165 195"
              fill="none"
              stroke="#fed7aa"
              strokeWidth="2.5"
              opacity="0.85"
            />
            {/* ATP Synthase turbine */}
            <g transform="translate(320, 195)">
              <circle r="30" fill="#431407" stroke="#fbbf24" strokeWidth="2.5" />
              <circle r="10" fill="#fbbf24" />
              {[0, 60, 120, 180, 240, 300].map((deg) => (
                <line
                  key={deg}
                  x1="0"
                  y1="0"
                  x2={Math.cos((deg * Math.PI) / 180) * 26}
                  y2={Math.sin((deg * Math.PI) / 180) * 26}
                  stroke="#fde68a"
                  strokeWidth="2"
                />
              ))}
            </g>
            <text x="320" y="122" textAnchor="middle" fill="#fed7aa" fontSize="13" fontWeight="bold">
              الميتوكوندريا (Mitochondrion) — محرك ATP Synthase
            </text>
            <text x="95" y="195" textAnchor="middle" fill="#86efac" fontSize="12" fontWeight="bold">
              C₆H₁₂O₆ + 6O₂ ⟶
            </text>
            <text x="555" y="188" textAnchor="middle" fill="#fbbf24" fontSize="13" fontWeight="bold">
              ⟶ {atpOutput} ATP
            </text>
            <text x="555" y="208" textAnchor="middle" fill="#cbd5e1" fontSize="11">
              + 6CO₂ + 6H₂O
            </text>
            <text x="320" y="336" textAnchor="middle" fill="#e2e8f0" fontSize="12">
              الأكسدة الفسفورية التامة • إنتاج الطاقة الخلوية ({atpOutput}–38 ATP)
            </text>
          </g>
        )}

        {mode === 'cycle' && (
          <g>
            {/* Chloroplast (top/right) */}
            <ellipse cx="465" cy="190" rx="115" ry="72" fill="url(#chloroGrad)" stroke="#4ade80" strokeWidth="2.5" />
            <text x="465" y="185" textAnchor="middle" fill="#bbf7d0" fontSize="13" fontWeight="bold">
              البلاستيدة الخضراء
            </text>
            <text x="465" y="205" textAnchor="middle" fill="#86efac" fontSize="11">
              البناء الضوئي (ضوء {lightIntensity}%)
            </text>

            {/* Mitochondrion (left) */}
            <ellipse cx="175" cy="190" rx="115" ry="72" fill="url(#mitoGrad)" stroke="#fb923c" strokeWidth="2.5" />
            <text x="175" y="185" textAnchor="middle" fill="#fed7aa" fontSize="13" fontWeight="bold">
              الميتوكوندريا
            </text>
            <text x="175" y="205" textAnchor="middle" fill="#fdba74" fontSize="11">
              التنفس الخلوي (36–38 ATP)
            </text>

            {/* Top exchange arc: O2 + Glucose */}
            <path d="M 410 118 Q 320 60 230 118" fill="none" stroke="#4ade80" strokeWidth="2.5" strokeDasharray="6 4" />
            <text x="320" y="74" textAnchor="middle" fill="#4ade80" fontSize="12" fontWeight="bold">
              ⟵ O₂ + الجلوكوز (C₆H₁₂O₆)
            </text>

            {/* Bottom exchange arc: CO2 + H2O */}
            <path d="M 230 262 Q 320 320 410 262" fill="none" stroke="#38bdf8" strokeWidth="2.5" strokeDasharray="6 4" />
            <text x="320" y="316" textAnchor="middle" fill="#38bdf8" fontSize="12" fontWeight="bold">
              CO₂ + H₂O ⟶
            </text>
          </g>
        )}
      </svg>
    </div>
  );
};

const PhotosynthesisRespirationSimulation: React.FC = () => {
  const navigate = useNavigate();
  const sceneContainerRef = useRef<HTMLDivElement>(null);

  const [isPlaying, setIsPlaying] = useState(true);
  const [mode, setMode] = useState<BioMode>('photosynthesis');
  const [viewMode, setViewMode] = useState<'3d' | '2d'>('3d');
  const [lightIntensity, setLightIntensity] = useState(75);
  const [cameraPreset, setCameraPreset] = useState<BioCameraPreset>('system');

  // Keep latest simulation state in a ref so LabChallengeEngine checkSuccess stays fresh without resetting timers
  const challengeStateRef = useRef({ mode, lightIntensity });
  challengeStateRef.current = { mode, lightIntensity };

  const bioenergeticsChallenges: Challenge[] = useMemo(
    () => [
      {
        id: 'high-light-photosynthesis',
        title: 'تحدي ذروة البناء الضوئي وسيل الفوتونات',
        description:
          'قم برفع شدة الضوء إلى أكثر من 85% لملاحظة التدفق العالي للفوتونات نحو أقراص الثايلاكويد ومضاعفة معدل تحلل الماء وإنتاج الأكسجين والجلوكوز.',
        targetDescription: 'تفعيل وضع البناء الضوئي ورفع شدة الضوء إلى ≥ 85% لمدة 3 ثوانٍ متواصلة.',
        durationSeconds: 40,
        requiredHoldSeconds: 3,
        points: 500,
        targetMetric: 'شدة الضوء (البناء الضوئي)',
        checkSuccess: () => {
          const s = challengeStateRef.current;
          return s.mode === 'photosynthesis' && s.lightIntensity >= 85;
        },
      },
      {
        id: 'atp-synthase-power',
        title: 'تحدي محرك ATP Synthase والتنفس الخلوي',
        description:
          'انتقل لوضع التنفس الخلوي وشاهد كيف يعمل التدرج الكهروكيميائي للبروتونات على تدوير محرك ATP سينثيز لإنتاج 36 إلى 38 جزيء ATP لكل جزيء جلوكوز.',
        targetDescription: 'اختيار وضع التنفس الخلوي في الميتوكوندريا والثبات لمدة 3 ثوانٍ.',
        durationSeconds: 35,
        requiredHoldSeconds: 3,
        points: 500,
        targetMetric: 'وضع التنفس الخلوي',
        checkSuccess: () => challengeStateRef.current.mode === 'respiration',
      },
      {
        id: 'symbiotic-cycle',
        title: 'تحدي الدورة البيولوجية العالمية المتكاملة',
        description:
          'فعّل وضع الدورة المشتركة لمعاينة التبادل الغازي والحيوي بين البلاستيدات الخضراء والميتوكوندريا.',
        targetDescription: 'تفعيل وضع الدورة الحيوية المشتركة والثبات لمدة 3 ثوانٍ.',
        durationSeconds: 35,
        requiredHoldSeconds: 3,
        points: 600,
        targetMetric: 'الدورة الحيوية المتكاملة',
        checkSuccess: () => challengeStateRef.current.mode === 'cycle',
      },
    ],
    []
  );

  // Prevent webpage scroll when mouse wheel is rolled over the 3D scene container.
  // Wheel zooms in/out the 3D model only.
  useEffect(() => {
    const container = sceneContainerRef.current;
    if (!container || viewMode !== '3d') return;

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
    };

    container.addEventListener('wheel', handleWheel, { passive: false });
    return () => {
      container.removeEventListener('wheel', handleWheel);
    };
  }, [viewMode]);

  // Derived bioenergetics metrics
  const glucoseRate = ((lightIntensity / 100) * 1.8).toFixed(2);
  const o2Rate = ((lightIntensity / 100) * 6.0).toFixed(1);
  const atpOutput = mode === 'respiration' ? 36 : Math.round((lightIntensity / 100) * 18);

  const resetSimulation = () => {
    setLightIntensity(75);
    setIsPlaying(true);
    setCameraPreset('system');
  };

  const hudMetrics = mode === 'photosynthesis' ? [
    { label: 'شدة الضوء', value: `${lightIntensity}%`, status: lightIntensity > 80 ? 'optimal' : 'normal' },
    { label: 'إنتاج الجلوكوز', value: `${glucoseRate} mmol/h`, status: 'optimal' },
    { label: 'انبعاث الأكسجين O₂', value: `${o2Rate} mL/min`, status: 'optimal' },
    { label: 'حالة الثايلاكويد', value: 'تثبيت كالفن نشط', status: 'optimal' }
  ] : mode === 'respiration' ? [
    { label: 'إنتاج الطاقة (ATP)', value: `${atpOutput} ATP / glucose`, status: 'optimal' },
    { label: 'محرك ATP Synthase', value: 'دوران 6000 RPM', status: 'optimal' },
    { label: 'سلسلة نقل الإلكترون', value: 'تدرج بروتوني مستقر', status: 'optimal' },
    { label: 'استهلاك O₂', value: 'أكسدة فسفورية تامة', status: 'optimal' }
  ] : [
    { label: 'حالة التوازن الحيوي', value: 'دورة كربون متزنة', status: 'optimal' },
    { label: 'صافي الطاقة', value: 'موجب ومستقر', status: 'optimal' },
    { label: 'التبادل الغازي', value: 'O₂ ⟷ CO₂ مستمر', status: 'optimal' },
    { label: 'الكفاءة الحيوية', value: '94.2%', status: 'optimal' }
  ];

  return (
    <div dir="rtl" className="min-h-screen lg:h-screen lg:max-h-screen lg:overflow-hidden bg-background text-foreground flex flex-col">
      {/* Header Bar */}
      <div className="min-h-16 py-2.5 px-3 sm:px-6 bg-card border-b border-border flex flex-wrap items-center justify-between gap-2 z-20 flex-shrink-0">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate('/scientific-simulations')}
            className="text-muted-foreground hover:text-foreground hover:bg-muted rounded-xl shrink-0"
          >
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-sm sm:text-lg font-black text-emerald-600 dark:text-emerald-400 truncate">
                البناء الضوئي والتنفس الخلوي 3D
              </h1>
              <Badge variant="outline" className="border-emerald-500/40 text-emerald-700 dark:text-emerald-300 text-[10px] bg-emerald-500/10">
                Bioenergetics 3D
              </Badge>
            </div>
            <p className="text-[11px] text-muted-foreground hidden sm:block">
              محاكاة ثلاثية الأبعاد لتحولات الطاقة الحيوية في البلاستيدة الخضراء والميتوكوندريا ومحرك ATP Synthase
            </p>
          </div>
        </div>

        {/* View Toggle & Camera Presets */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <Button
            size="sm"
            variant="outline"
            onClick={() => setViewMode((v) => (v === '3d' ? '2d' : '3d'))}
            className="h-7 text-[11px] px-2 rounded-lg border-border bg-muted/60 text-foreground gap-1"
          >
            <Layers className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>{viewMode === '3d' ? 'عرض 2D خفيف' : 'عرض 3D'}</span>
          </Button>

          {viewMode === '3d' && (
            <div className="flex items-center gap-1 bg-muted/70 p-1 rounded-xl border border-border flex-wrap">
              {(
                [
                  ['system', 'منظومة'],
                  ['chloroplast', 'بلاستيدة'],
                  ['mitochondria', 'ميتوكوندريا'],
                  ['membrane', 'غشاء'],
                ] as [BioCameraPreset, string][]
              ).map(([preset, label]) => (
                <Button
                  key={preset}
                  size="sm"
                  variant={cameraPreset === preset ? 'default' : 'ghost'}
                  onClick={() => setCameraPreset(preset)}
                  className="h-7 text-[11px] px-2 rounded-lg"
                >
                  {label}
                </Button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Main Viewport */}
      <div className="flex-1 relative flex flex-col lg:flex-row overflow-hidden min-h-0">
        {/* 3D / 2D Scene Viewport */}
        <div
          ref={sceneContainerRef}
          data-preserve-dark
          className="w-full lg:w-auto flex-1 min-w-0 h-[44vh] sm:h-[52vh] lg:h-full relative overflow-hidden bg-slate-950 select-none shrink-0 lg:shrink"
        >
          {viewMode === '2d' ? (
            <BioenergeticsFallback2D
              mode={mode}
              lightIntensity={lightIntensity}
              isPlaying={isPlaying}
              glucoseRate={glucoseRate}
              o2Rate={o2Rate}
              atpOutput={atpOutput}
            />
          ) : (
            <SimQualityGate
              fallback={
                <BioenergeticsFallback2D
                  mode={mode}
                  lightIntensity={lightIntensity}
                  isPlaying={isPlaying}
                  glucoseRate={glucoseRate}
                  o2Rate={o2Rate}
                  atpOutput={atpOutput}
                  webglUnavailable
                />
              }
            >
              <Bioenergetics3DScene
                mode={mode}
                lightIntensity={lightIntensity}
                isPlaying={isPlaying}
                cameraPreset={cameraPreset}
              />
            </SimQualityGate>
          )}

          {/* CyberLabHUD Floating Telemetry Overlay (Desktop / Tablet) */}
          <div className="absolute bottom-3 left-3 z-10 pointer-events-none hidden md:block max-w-sm">
            <div className="pointer-events-auto">
              <CyberLabHUD
                title="مؤشرات الطاقة الحيوية والأيض"
                metrics={hudMetrics}
              />
            </div>
          </div>
        </div>

        {/* Controls Sidebar */}
        <div className="w-full lg:w-96 lg:flex-none shrink-0 bg-card border-t lg:border-t-0 lg:border-r border-border p-3.5 sm:p-4 space-y-4 overflow-y-auto h-auto lg:h-full">
          {/* Mode Switcher */}
          <div>
            <label className="text-xs font-bold text-foreground mb-2 block">المسار الكيميائي الحيوي:</label>
            <Tabs
              value={mode}
              onValueChange={(v) => {
                setMode(v as BioMode);
              }}
              className="w-full"
            >
              <TabsList className="grid grid-cols-3 bg-muted border border-border p-1 rounded-xl h-auto">
                <TabsTrigger value="photosynthesis" className="text-[11px] px-1.5 py-1.5 data-[state=active]:bg-emerald-500/20 data-[state=active]:text-emerald-700 dark:data-[state=active]:text-emerald-300">
                  <Sun className="w-3.5 h-3.5 ml-1 shrink-0" />
                  <span>البناء الضوئي</span>
                </TabsTrigger>
                <TabsTrigger value="respiration" className="text-[11px] px-1.5 py-1.5 data-[state=active]:bg-orange-500/20 data-[state=active]:text-orange-700 dark:data-[state=active]:text-orange-300">
                  <Zap className="w-3.5 h-3.5 ml-1 shrink-0" />
                  <span>التنفس الخلوي</span>
                </TabsTrigger>
                <TabsTrigger value="cycle" className="text-[11px] px-1.5 py-1.5 data-[state=active]:bg-blue-500/20 data-[state=active]:text-blue-700 dark:data-[state=active]:text-blue-300">
                  <RefreshCw className="w-3.5 h-3.5 ml-1 shrink-0" />
                  <span>الدورة الحيوية</span>
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </div>

          {/* CyberLabHUD Telemetry (Mobile View) */}
          <div className="block md:hidden">
            <CyberLabHUD
              title="مؤشرات الطاقة الحيوية والأيض"
              metrics={hudMetrics}
            />
          </div>

          {/* Controls Panel */}
          <div className="p-3.5 rounded-2xl bg-muted/40 border border-border space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-foreground">محاكي التفاعل الخلوي</span>
              <div className="flex items-center gap-1.5">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setIsPlaying(!isPlaying)}
                  className="h-8 px-3 rounded-lg border-border bg-card text-foreground text-xs flex items-center gap-1"
                >
                  {isPlaying ? <Pause className="w-3.5 h-3.5 text-amber-500 dark:text-amber-400" /> : <Play className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />}
                  <span>{isPlaying ? 'إيقاف' : 'تشغيل'}</span>
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={resetSimulation}
                  className="h-8 w-8 p-0 rounded-lg text-muted-foreground hover:text-foreground"
                  title="إعادة ضبط"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </Button>
              </div>
            </div>

            {/* Light Intensity Slider */}
            <div className="space-y-1">
              <div className="flex justify-between text-[11px] text-muted-foreground">
                <span>شدة الإشعاع الضوئي (Light Intensity):</span>
                <span className="text-emerald-600 dark:text-emerald-400 font-bold font-mono">{lightIntensity}%</span>
              </div>
              <Slider
                value={[lightIntensity]}
                min={10}
                max={100}
                step={5}
                onValueChange={([v]) => setLightIntensity(v)}
                className="py-1"
              />
            </div>

            {/* Chemical Equation Card */}
            <div className="p-2.5 rounded-xl bg-card border border-border text-xs space-y-1">
              <span className="text-[10px] text-muted-foreground block font-bold">المعادلة الكيميائية الشاملة:</span>
              <div className="font-mono text-[11px] text-emerald-700 dark:text-emerald-300 text-center py-0.5" dir="ltr">
                {mode === 'photosynthesis'
                  ? '6CO₂ + 6H₂O + Light ⟶ C₆H₁₂O₆ + 6O₂'
                  : mode === 'respiration'
                  ? 'C₆H₁₂O₆ + 6O₂ ⟶ 6CO₂ + 6H₂O + 36–38 ATP'
                  : 'Solar Energy ⟶ Chemical Energy (C₆H₁₂O₆) ⟶ ATP'
                }
              </div>
            </div>
          </div>

          {/* Live AI Lab CoPilot */}
          <LiveAILabCoPilot
            simName="البناء الضوئي والتنفس الخلوي"
            currentParameters={{
              'المسار': mode === 'photosynthesis' ? 'البناء الضوئي' : mode === 'respiration' ? 'التنفس الخلوي' : 'الدورة الحيوية',
              'شدة الضوء': `${lightIntensity}%`,
              'إنتاج ATP': `${atpOutput} جزيء`,
              'الجلوكوز': `${glucoseRate} mmol/h`,
            }}
            liveHint={
              mode === 'photosynthesis'
                ? 'يمتص الكلوروفيل في أغشية الثايلاكويد فوتونات الضوء الأزرق والأحمر ويعكس الأخضر، مما يولد NADPH و ATP لحلقة كالفن!'
                : mode === 'respiration'
                ? 'تعمل سلسلة نقل الإلكترون على ضخ البروتونات (H+) إلى الحيز بين الغشائين لتشغيل توربين ATP Synthase الدوار!'
                : 'تعتمد الحياة على الأرض على هذا التكافل: فالنباتات تزود الكائنات بالأكسجين والغذاء، بينما تعيد الكائنات CO₂ للنباتات.'
            }
          />

          {/* Lab Challenge Engine */}
          <LabChallengeEngine
            challenges={bioenergeticsChallenges}
            currentParams={{
              mode,
              lightIntensity,
            }}
          />

          {/* Clear ending footer */}
          <div className="pt-3 pb-6 text-center text-xs text-muted-foreground border-t border-border">
            نهاية لوحة التحكم • مختبر الطاقة الحيوية
          </div>
        </div>
      </div>
    </div>
  );
};

export default PhotosynthesisRespirationSimulation;
