import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft, Play, Pause, RotateCcw, Dna,
  Sparkles, Activity, Layers, BookOpen, Beaker, ChevronDown, ChevronUp
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import MolecularBio3DScene, { type PcrThermalStage } from '@/components/biology/MolecularBio3DScene';
import CyberLabHUD from '@/components/simulations/CyberLabHUD';
import LiveAILabCoPilot from '@/components/simulations/LiveAILabCoPilot';
import LabChallengeEngine, { type ChallengeDef } from '@/components/simulations/LabChallengeEngine';
import QuizSection from '@/components/simulations/QuizSection';
import { ThemeToggle, useTheme } from '@/contexts/ThemeContext';

type SimulationMode = 'replication' | 'transcription' | 'translation' | 'pcr';
type CameraPreset = 'system' | 'fork' | 'ribosome' | 'helix';

const MODE_LABELS: Record<SimulationMode, string> = {
  replication: 'تضاعف الحمض النووي (دنا)',
  transcription: 'النسخ الجيني (الرنا المرسال)',
  translation: 'الترجمة وبناء البروتين',
  pcr: 'تفاعل البلمرة المتسلسل',
};

const PCR_STAGE_META: Record<PcrThermalStage, { label: string; temp: string }> = {
  denaturation: { label: 'تمسخ حراري (فصل الشريطين)', temp: '95 °م' },
  annealing: { label: 'ارتباط البادئات', temp: '55 °م' },
  extension: { label: 'امتداد الشريط بإنزيم تاك', temp: '72 °م' },
};

const PCR_STAGE_ORDER: PcrThermalStage[] = ['denaturation', 'annealing', 'extension'];

const MOLECULAR_QUIZ_QUESTIONS = [
  {
    question: 'في جزيء الحمض النووي المزدوج (دنا)، ترتبط قاعدة الأدينين دائماً مع قاعدة:',
    options: [
      'الثايمين برابطتين هيدروجينيتين',
      'الجوانين بثلاث روابط هيدروجينية',
      'السيتوزين برابطتين هيدروجينيتين',
      'اليوراسيل بثلاث روابط هيدروجينية',
    ],
    correctIndex: 0,
    explanation: 'وفق قاعدة تشارجاف لتكامل القواعد، يرتبط الأدينين بالثايمين برابطتين هيدروجينيتين، بينما يرتبط الجوانين بالسيتوزين بثلاث روابط هيدروجينية.',
  },
  {
    question: 'ما الوظيفة الرئيسة لإنزيم الهيليكاز أثناء تضاعف الحمض النووي؟',
    options: [
      'ربط قطع أوكازاكي معاً',
      'فك التفاف الحلزون المزدوج وكسر الروابط الهيدروجينية بين الشريطين',
      'بناء سلسلة عديد الببتيد في الريبوسوم',
      'إضافة قاعدة اليوراسيل إلى الشريط القالب',
    ],
    correctIndex: 1,
    explanation: 'يعمل إنزيم الهيليكاز عند شوكة التضاعف على كسر الروابط الهيدروجينية بين القواعد المتتامة لفصل شريطي الحمض النووي.',
  },
  {
    question: 'لماذا يوصف تضاعف الحمض النووي بأنه تضاعف شبه محافظ؟',
    options: [
      'لأنه ينتج شريطاً واحداً فقط في كل انقسام',
      'لأن كل جزيء ناتج يتكون من شريط أصلي قديم وشريط جديد مكمل له',
      'لأنه يحدث داخل الريبوسوم فقط',
      'لأن القواعد النيتروجينية تتغير عشوائياً في كل جيل',
    ],
    correctIndex: 1,
    explanation: 'أثبتت تجربة ميسلسون وستال أن كل جزيء ناتج عن التضاعف يحتفظ بأحد الشريطين الأصليين مع بناء شريط جديد مكمل له.',
  },
  {
    question: 'أين تتكون قطع أوكازاكي أثناء عملية تضاعف الحمض النووي؟',
    options: [
      'على الشريط القائد بشكل مستمر',
      'على الشريط المتلكئ بشكل متقطع ثم يربطها إنزيم الربط (اللايجيز)',
      'داخل شريط الرنا المرسال بعد النسخ',
      'عند نهاية عملية الترجمة في السيتوبلازم',
    ],
    correctIndex: 1,
    explanation: 'لأن إنزيم بوليميراز الدنا يبني بالاتجاه 5′ إلى 3′ فقط، يُبنى الشريط المتلكئ على هيئة قطع قصيرة تسمى قطع أوكازاكي يربطها إنزيم اللايجيز.',
  },
  {
    question: 'ما القاعدة النيتروجينية الموجودة في الحمض النووي الريبوزي (رنا) ولا توجد في الحمض النووي (دنا)؟',
    options: ['الأدينين', 'الجوانين', 'اليوراسيل', 'السيتوزين'],
    correctIndex: 2,
    explanation: 'يحتوي الرنا على قاعدة اليوراسيل بدلاً من الثايمين، كما يحتوي على سكر الريبوز بدلاً من الريبوز منقوص الأكسجين.',
  },
  {
    question: 'ما الإنزيم المسؤول عن قراءة الشريط القالب وتصنيع شريط الرنا المرسال أثناء النسخ الجيني؟',
    options: [
      'إنزيم بوليميراز الرنا',
      'إنزيم الليباز',
      'إنزيم الأميلاز',
      'إنزيم الهيليكاز فقط',
    ],
    correctIndex: 0,
    explanation: 'يرتبط إنزيم بوليميراز الرنا بمنطقة المحفّز ويقرأ الشريط القالب بالاتجاه 3′ إلى 5′ لبناء شريط الرنا المرسال بالاتجاه 5′ إلى 3′.',
  },
  {
    question: 'بما أن كل كودون يتكون من ثلاث قواعد نيتروجينية من أصل أربع قواعد، فما العدد الكلي للكودونات الممكنة؟',
    options: ['12 كودوناً', '16 كودوناً', '64 كودوناً', '20 كودوناً'],
    correctIndex: 2,
    explanation: 'عدد التراكيب الممكنة يساوي 4³ = 64 كودوناً، منها 61 كودوناً تشفّر الأحماض الأمينية العشرين و3 كودونات إيقاف.',
  },
  {
    question: 'ما الحمض الأميني الذي يشفّره كودون البدء في معظم الكائنات الحية لبدء عملية الترجمة؟',
    options: ['الميثيونين', 'الجلايسين', 'الألانين', 'الفالين'],
    correctIndex: 0,
    explanation: 'تبدأ عملية الترجمة في الريبوسوم عند كودون البدء (أدينين-يوراسيل-جوانين) الذي يشفّر الحمض الأميني الميثيونين.',
  },
  {
    question: 'ما الوظيفة الأساسية لجزيء الرنا الناقل أثناء عملية الترجمة داخل الريبوسوم؟',
    options: [
      'فك التفاف الحلزون المزدوج في النواة',
      'نقل الأحماض الأمينية ومطابقة الكودون المضاد مع كودون الرنا المرسال',
      'تخزين المادة الوراثية داخل النواة',
      'تكسير البروتينات الزائدة في الخلية',
    ],
    correctIndex: 1,
    explanation: 'يحمل كل جزيء رنا ناقل حمضاً أمينياً محدداً ويحتوي على كودون مضاد يتكامل مع الكودون المقابل على الرنا المرسال.',
  },
  {
    question: 'إذا احتوت منطقة التشفير في شريط الرنا المرسال على 90 نيوكليوتيدة (باستثناء كودون الإيقاف)، فكم حمضاً أمينياً يتكون في سلسلة عديد الببتيد؟',
    options: ['15 حمضاً أمينياً', '30 حمضاً أمينياً', '45 حمضاً أمينياً', '90 حمضاً أمينياً'],
    correctIndex: 1,
    explanation: 'كل 3 نيوكليوتيدات تشكّل كودوناً واحداً يشفّر حمضاً أمينياً واحداً، لذا فإن 90 ÷ 3 = 30 حمضاً أمينياً.',
  },
  {
    question: 'إذا بدأ تفاعل البلمرة المتسلسل بنسخة واحدة من الحمض النووي، فكم نسخة تنتج نظرياً بعد 5 دورات كاملة؟',
    options: ['10 نسخ', '25 نسخة', '32 نسخة', '64 نسخة'],
    correctIndex: 2,
    explanation: 'يتضاعف عدد النسخ أسياً وفق العلاقة 2ⁿ، وبعد 5 دورات يكون الناتج 2⁵ = 32 نسخة.',
  },
  {
    question: 'لماذا يُستخدم إنزيم بوليميراز تاك في تفاعل البلمرة المتسلسل بدلاً من الإنزيم البشري؟',
    options: [
      'لأنه يتحمل درجات الحرارة المرتفعة حتى 95 درجة مئوية دون أن يتلف',
      'لأنه لا يحتاج إلى قواعد نيتروجينية لبناء الشريط',
      'لأنه يعمل في درجات التجمد فقط',
      'لأنه يبني الرنا بدلاً من الدنا',
    ],
    correctIndex: 0,
    explanation: 'يُستخلص إنزيم بوليميراز تاك من بكتيريا تعيش في الينابيع الحارة، فيبقى مستقراً ونشطاً رغم دورات التسخين المتكررة لدرجة 95 °م.',
  },
];

const MolecularBiologySimulation: React.FC = () => {
  const navigate = useNavigate();
  const { setForcedTheme } = useTheme();
  const sceneContainerRef = useRef<HTMLDivElement>(null);

  // السماح بالتبديل الحر بين الوضعين الفاتح والداكن لأن الصفحة مبنية بالكامل برموز النظام
  useEffect(() => {
    setForcedTheme(null);
  }, [setForcedTheme]);

  const [isPlaying, setIsPlaying] = useState(true);
  const [simulationType, setSimulationType] = useState<SimulationMode>('replication');
  const [speed, setSpeed] = useState(1.0);
  const [peptideLength, setPeptideLength] = useState(6);
  const [pcrCycles, setPcrCycles] = useState(10);
  const [pcrStageIdx, setPcrStageIdx] = useState(0);
  const [showFacts, setShowFacts] = useState(false);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('system');
  const [cameraTrigger, setCameraTrigger] = useState(0);

  const pcrStage = PCR_STAGE_ORDER[pcrStageIdx];

  // تدوير مراحل الدورة الحرارية في وضع تفاعل البلمرة المتسلسل حسب السرعة
  useEffect(() => {
    if (!isPlaying || simulationType !== 'pcr') return;
    const stepMs = Math.max(900, Math.round(2400 / speed));
    const timer = window.setInterval(() => {
      setPcrStageIdx((prev) => (prev + 1) % PCR_STAGE_ORDER.length);
    }, stepMs);
    return () => window.clearInterval(timer);
  }, [isPlaying, simulationType, speed]);

  // منع تمرير الصفحة عند استخدام عجلة الفأرة فوق المشهد ثلاثي الأبعاد
  useEffect(() => {
    const container = sceneContainerRef.current;
    if (!container) return;

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
    };

    container.addEventListener('wheel', handleWheel, { passive: false });
    return () => {
      container.removeEventListener('wheel', handleWheel);
    };
  }, []);

  // تحديث عداد استطالة سلسلة عديد الببتيد أثناء وضع الترجمة حسب السرعة
  useEffect(() => {
    if (!isPlaying || simulationType !== 'translation') return;
    const intervalMs = Math.max(180, Math.round(500 / speed));
    const timer = window.setInterval(() => {
      setPeptideLength((prev) => (prev >= 45 ? 6 : prev + 1));
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [isPlaying, simulationType, speed]);

  const selectCameraPreset = (preset: CameraPreset) => {
    setCameraPreset(preset);
    setCameraTrigger((prev) => prev + 1);
  };

  const resetSimulation = () => {
    setSimulationType('replication');
    setPeptideLength(6);
    setPcrCycles(10);
    setSpeed(1.0);
    setIsPlaying(true);
    setCameraPreset('system');
    setCameraTrigger((prev) => prev + 1);
  };

  // معدلات متسقة مع خلايا حقيقيات النوى (تتأثر بالسرعة وتتوقف عند الإيقاف المؤقت)
  const effectiveReplicationRate = isPlaying ? Math.round(50 * speed) : 0;
  const effectiveTranscriptionRate = isPlaying ? Math.round(50 * speed) : 0;
  const effectiveTranslationRate = isPlaying ? Math.round(6 * speed) : 0;
  const pcrCopies = Math.pow(2, pcrCycles);
  const codingNucleotides = peptideLength * 3;

  // حفظ أحدث القيم في مرجع حتى تقرأها دالة checkSuccess داخل LabChallengeEngine دون إعادة ضبط المؤقت
  const challengeStateRef = useRef({
    simulationType,
    speed,
    isPlaying,
    pcrCycles,
  });
  challengeStateRef.current = {
    simulationType,
    speed,
    isPlaying,
    pcrCycles,
  };

  const bioChallenges: ChallengeDef[] = useMemo(
    () => [
      {
        id: 'dna-replication',
        title: 'تحدي تضاعف الحمض النووي وشوكة التضاعف',
        description:
          'شغّل محاكاة التضاعف وراقب كيف يفك إنزيم الهيليكاز الحلزون المزدوج بينما يبني إنزيم البوليميراز الشريط القائد والشريط المتلكئ.',
        targetDescription: 'اختيار وضع تضاعف الدنا وتشغيل المحاكاة بسرعة 1.0× أو أعلى',
        durationSeconds: 45,
        requiredHoldSeconds: 2,
        points: 500,
        checkSuccess: () =>
          challengeStateRef.current.simulationType === 'replication' &&
          challengeStateRef.current.speed >= 1.0 &&
          challengeStateRef.current.isPlaying,
      },
      {
        id: 'mrna-transcription',
        title: 'تحدي النسخ الجيني واستبدال الثايمين باليوراسيل',
        description:
          'انتقل إلى وضع النسخ ولاحظ كيف يقرأ إنزيم بوليميراز الرنا الثاني الشريط القالب لتركيب شريط الرنا المرسال الأحادي واستبدال الثايمين باليوراسيل.',
        targetDescription: 'اختيار وضع النسخ الجيني وتشغيل المحاكاة',
        durationSeconds: 45,
        requiredHoldSeconds: 2,
        points: 500,
        checkSuccess: () =>
          challengeStateRef.current.simulationType === 'transcription' &&
          challengeStateRef.current.isPlaying,
      },
      {
        id: 'ribosome-translation',
        title: 'تحدي ترجمة الكودونات وبناء البروتين',
        description:
          'استكشف الترجمة في ريبوسوم حقيقيات النوى، حيث تشفّر كل 3 نيوكليوتيدات (كودون) حمضاً أمينياً واحداً يُضاف إلى سلسلة عديد الببتيد المتنامية.',
        targetDescription: 'اختيار وضع الترجمة والبروتين وتشغيل المحاكاة',
        durationSeconds: 45,
        requiredHoldSeconds: 2,
        points: 500,
        checkSuccess: () =>
          challengeStateRef.current.simulationType === 'translation' &&
          challengeStateRef.current.isPlaying,
      },
      {
        id: 'pcr-amplification',
        title: 'تحدي التضخيم الأسي في تفاعل البلمرة المتسلسل',
        description:
          'انتقل إلى تفاعل البلمرة المتسلسل وارفع عدد الدورات الحرارية إلى 12 دورة على الأقل لملاحظة التضاعف الأسي للنسخ.',
        targetDescription: 'اختيار تفاعل البلمرة المتسلسل وضبط عدد الدورات إلى 12 دورة أو أكثر',
        durationSeconds: 60,
        requiredHoldSeconds: 2,
        points: 600,
        checkSuccess: () =>
          challengeStateRef.current.simulationType === 'pcr' &&
          challengeStateRef.current.pcrCycles >= 12,
      },
    ],
    []
  );

  const hudMetrics =
    simulationType === 'replication'
      ? [
          {
            id: 'rep-rate',
            label: 'معدل البلمرة',
            value: `${effectiveReplicationRate.toLocaleString('en-US')} زوج قاعدة/ثانية`,
            status: isPlaying ? 'optimal' : 'warning',
          },
          {
            id: 'rep-helicase',
            label: 'إنزيم فك الالتفاف',
            value: isPlaying ? 'الهيليكاز نشط' : 'الهيليكاز متوقف',
            status: isPlaying ? 'optimal' : 'normal',
          },
          { id: 'rep-accuracy', label: 'دقة التضاعف', value: '99.999%', status: 'optimal' },
          { id: 'rep-okazaki', label: 'قطع أوكازاكي', value: isPlaying ? 'تجميع نشط' : 'متوقفة', status: 'normal' },
        ]
      : simulationType === 'transcription'
      ? [
          { id: 'trans-enzyme', label: 'إنزيم النسخ', value: 'بوليميراز الرنا الثاني', status: 'optimal' },
          { id: 'trans-strand', label: 'الشريط الناتج', value: 'رنا مرسال أحادي', status: 'optimal' },
          { id: 'trans-uracil', label: 'قاعدة اليوراسيل', value: 'مكملة للأدينين', status: 'normal' },
          {
            id: 'trans-speed',
            label: 'سرعة النسخ',
            value: `${effectiveTranscriptionRate} نيوكليوتيدة/ثانية`,
            status: isPlaying ? 'optimal' : 'warning',
          },
        ]
      : simulationType === 'pcr'
      ? [
          { id: 'pcr-enzyme', label: 'الإنزيم المقاوم للحرارة', value: 'بوليميراز تاك', status: 'optimal' },
          { id: 'pcr-temp', label: 'درجة الدورة الحالية', value: PCR_STAGE_META[pcrStage].temp, status: 'optimal' },
          { id: 'pcr-cycles', label: 'عدد الدورات', value: `${pcrCycles} دورة`, status: 'normal' },
          { id: 'pcr-amp', label: 'النسخ الناتجة', value: `${pcrCopies.toLocaleString('en-US')} نسخة`, status: 'optimal' },
        ]
      : [
          { id: 'tr-units', label: 'وحدات الريبوسوم (حقيقيات النوى)', value: '60S + 40S ملتحمتان', status: 'optimal' },
          { id: 'tr-codon', label: 'كودون البدء', value: 'ميثيونين', status: 'optimal' },
          { id: 'tr-peptide', label: 'طول سلسلة الببتيد', value: `${peptideLength} أحماض أمينية`, status: 'normal' },
          {
            id: 'tr-rate',
            label: 'معدل الترجمة',
            value: `${effectiveTranslationRate} حمض أميني/ثانية`,
            status: isPlaying ? 'optimal' : 'warning',
          },
        ];

  const valueStyle = 'font-sans tracking-normal text-primary';

  const infoData =
    simulationType === 'replication'
      ? [
          { label: 'العملية النشطة', value: 'تضاعف شبه محافظ', color: valueStyle },
          { label: 'معدل البلمرة الفعلي', value: `${effectiveReplicationRate.toLocaleString('en-US')} زوج قاعدة/ثانية`, color: valueStyle },
          { label: 'معامل السرعة', value: `${speed.toFixed(1)}×`, color: valueStyle },
        ]
      : simulationType === 'transcription'
      ? [
          { label: 'اتجاه قراءة القالب', value: '3′ إلى 5′', color: valueStyle },
          { label: 'اتجاه بناء الرنا المرسال', value: '5′ إلى 3′', color: valueStyle },
          { label: 'سرعة النسخ الفعلية', value: `${effectiveTranscriptionRate} نيوكليوتيدة/ثانية`, color: valueStyle },
        ]
      : simulationType === 'pcr'
      ? [
          { label: 'عدد الدورات الحرارية (ن)', value: `${pcrCycles} دورة`, color: valueStyle },
          { label: 'عدد النسخ المتوقعة (2^ن)', value: `${pcrCopies.toLocaleString('en-US')} نسخة`, color: valueStyle },
          { label: 'درجة التمسخ / الارتباط / الامتداد', value: '95°م / 55°م / 72°م', color: valueStyle },
        ]
      : [
          { label: 'عدد الأحماض الأمينية', value: `${peptideLength} حمض أميني`, color: valueStyle },
          { label: 'النيوكليوتيدات المشفِّرة', value: `${codingNucleotides} نيوكليوتيدة`, color: valueStyle },
          { label: 'معدل الترجمة الفعلي', value: `${effectiveTranslationRate} حمض أميني/ثانية`, color: valueStyle },
        ];

  const infoExplanation =
    simulationType === 'replication'
      ? 'في تضاعف الحمض النووي يفصل إنزيم الهيليكاز الحلزون المزدوج عند شوكة التضاعف، ثم يبني إنزيم بوليميراز الدنا الشريط القائد باستمرار والشريط المتلكئ على شكل قطع أوكازاكي متقطعة يربطها إنزيم اللايجيز.'
      : simulationType === 'transcription'
      ? 'خلال النسخ الجيني يرتبط إنزيم بوليميراز الرنا بالمحفّز ويقرأ أحد شريطي الحمض النووي (القالب) ليصنع شريطاً أحادياً من الرنا المرسال، مع إحلال قاعدة اليوراسيل محل الثايمين.'
      : simulationType === 'pcr'
      ? 'يعتمد تفاعل البلمرة المتسلسل على دورات متكررة من التسخين (95 °م لفصل الشريطين)، والتبريد (55 °م لارتباط البادئات)، والامتداد (72 °م) باستخدام إنزيم بوليميراز تاك المقاوم للحرارة، مما يضاعف عدد النسخ أسياً.'
      : 'في الترجمة يقرأ الريبوسوم شريط الرنا المرسال ثلاث قواعد في كل خطوة (كودون)، ويجلب الرنا الناقل الحمض الأميني المطابق لبناء سلسلة عديد الببتيد التي تلتف لاحقاً لتكوين البروتين الوظيفي.';

  const infoFormulas = [
    {
      name: 'قاعدة تشارجاف لتكامل القواعد',
      formula: 'الأدينين = الثايمين  |  الجوانين = السيتوزين',
      description: 'في الحلزون المزدوج ترتبط كل قاعدة بيورين بقاعدة بيريميدين مكملة لها',
    },
    {
      name: 'التضخيم الأسي في تفاعل البلمرة المتسلسل',
      formula: 'عدد النسخ = العدد الابتدائي × 2^ن',
      description: 'حيث (ن) يمثل عدد الدورات الحرارية المكتملة',
    },
    {
      name: 'الشيفرة الوراثية الثلاثية',
      formula: 'الكودونات = 4³ = 64  |  الأحماض الأمينية = النيوكليوتيدات ÷ 3',
      description: '61 كودوناً للأحماض الأمينية العشرين و3 كودونات لإيقاف الترجمة',
    },
  ];

  const infoFacts = [
    'يمتلك الحمض النووي البشري نحو 3 مليارات زوج من القواعد النيتروجينية موزعة على 23 زوجاً من الكروموسومات.',
    'يرتبط الأدينين بالثايمين برابطتين هيدروجينيتين، بينما يرتبط الجوانين بالسيتوزين بثلاث روابط هيدروجينية، لذا تكون المناطق الغنية بالجوانين والسيتوزين أكثر ثباتاً حرارياً.',
    'يصحح إنزيم بوليميراز الدنا أخطاء النسخ ذاتياً أثناء البناء، مما يقلل معدل الخطأ إلى نحو خطأ واحد لكل مليار نيوكليوتيدة.',
    'خلال 30 دورة فقط من تفاعل البلمرة المتسلسل يمكن مضاعفة نسخة واحدة من الحمض النووي إلى أكثر من مليار نسخة.',
  ];

  return (
    <div dir="rtl" className="min-h-screen lg:h-screen lg:max-h-screen lg:overflow-hidden bg-background text-foreground flex flex-col">
      {/* الشريط العلوي المتجاوب */}
      <header className="min-h-16 shrink-0 px-3 sm:px-6 py-2.5 bg-card border-b border-border flex flex-wrap items-center justify-between gap-2 z-20">
        <div className="flex items-center gap-2.5 min-w-0">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate('/scientific-simulations')}
            className="text-muted-foreground hover:text-foreground hover:bg-muted rounded-xl shrink-0"
            aria-label="العودة إلى قائمة المحاكاة"
            title="العودة إلى المحاكاة العلمية"
          >
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-sm sm:text-lg font-black text-foreground leading-tight">
                علم الأحياء الجزيئي والجينات ثلاثي الأبعاد
              </h1>
              <Badge variant="outline" className="border-primary/40 text-primary text-xs bg-primary/10 shrink-0">
                محاكاة جزيئية
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground hidden sm:block mt-0.5">
              محاكاة ثلاثية الأبعاد لتضاعف الحمض النووي، والنسخ الجيني، وترجمة البروتينات، وتفاعل البلمرة المتسلسل
            </p>
          </div>
        </div>

        {/* زوايا الكاميرا وتبديل المظهر */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap items-center gap-1 bg-muted/60 p-1 rounded-xl border border-border">
            <Button
              size="sm"
              variant={cameraPreset === 'system' ? 'default' : 'ghost'}
              onClick={() => selectCameraPreset('system')}
              className="h-9 text-xs px-2.5 rounded-lg"
            >
              منظور عام
            </Button>
            <Button
              size="sm"
              variant={cameraPreset === 'fork' ? 'default' : 'ghost'}
              onClick={() => selectCameraPreset('fork')}
              className="h-9 text-xs px-2.5 rounded-lg"
            >
              الشوكة
            </Button>
            <Button
              size="sm"
              variant={cameraPreset === 'ribosome' ? 'default' : 'ghost'}
              onClick={() => selectCameraPreset('ribosome')}
              className="h-9 text-xs px-2.5 rounded-lg"
            >
              الريبوسوم
            </Button>
            <Button
              size="sm"
              variant={cameraPreset === 'helix' ? 'default' : 'ghost'}
              onClick={() => selectCameraPreset('helix')}
              className="h-9 text-xs px-2.5 rounded-lg"
            >
              الحلزون
            </Button>
          </div>
          <ThemeToggle />
        </div>
      </header>

      {/* المحتوى الرئيس */}
      <div className="flex-1 min-h-0 relative flex flex-col lg:flex-row overflow-y-auto lg:overflow-hidden">
        {/* مشهد ثلاثي الأبعاد */}
        <div
          ref={sceneContainerRef}
          data-preserve-dark
          className="w-full lg:w-auto flex-1 min-w-0 h-[50vh] sm:h-[55vh] lg:h-[calc(100vh-4rem)] relative overflow-hidden bg-slate-950 select-none shrink-0 lg:shrink"
        >
          <MolecularBio3DScene
            simulationType={simulationType}
            isPlaying={isPlaying}
            speed={speed}
            peptideLength={peptideLength}
            pcrCycles={pcrCycles}
            pcrStage={pcrStage}
            cameraPreset={cameraPreset}
            cameraTrigger={cameraTrigger}
          />

          {/* مؤشرات القياس الحية (سطح المكتب والأجهزة اللوحية) */}
          <div className="absolute bottom-3 inset-x-3 z-10 pointer-events-none hidden md:flex justify-center">
            <div className="pointer-events-auto w-full max-w-2xl">
              <CyberLabHUD
                title="مؤشرات الديناميكا الجزيئية"
                metrics={hudMetrics}
              />
            </div>
          </div>
        </div>

        {/* لوحة التحكم والملخص والاختبار */}
        <aside className="w-full lg:w-[27rem] lg:flex-none shrink-0 bg-card border-t lg:border-t-0 lg:border-r border-border p-4 space-y-5 overflow-y-auto overflow-x-hidden h-auto lg:h-[calc(100vh-4rem)]">
          {/* اختيار العملية الجزيئية */}
          <section className="space-y-2">
            <h2 className="text-xs font-bold text-foreground">العملية الجزيئية</h2>
            <Tabs
              value={simulationType}
              onValueChange={(v) => {
                setSimulationType(v as SimulationMode);
                setPeptideLength(6);
              }}
              className="w-full"
            >
              <TabsList className="grid grid-cols-2 gap-1.5 bg-muted/60 border border-border p-1 rounded-xl h-auto">
                <TabsTrigger
                  value="replication"
                  className="text-xs py-2 px-2 rounded-lg data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
                >
                  <Dna className="w-3.5 h-3.5 ml-1 shrink-0" />
                  <span className="truncate">تضاعف الدنا</span>
                </TabsTrigger>
                <TabsTrigger
                  value="transcription"
                  className="text-xs py-2 px-2 rounded-lg data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
                >
                  <Activity className="w-3.5 h-3.5 ml-1 shrink-0" />
                  <span className="truncate">النسخ الجيني</span>
                </TabsTrigger>
                <TabsTrigger
                  value="translation"
                  className="text-xs py-2 px-2 rounded-lg data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
                >
                  <Layers className="w-3.5 h-3.5 ml-1 shrink-0" />
                  <span className="truncate">الترجمة والبروتين</span>
                </TabsTrigger>
                <TabsTrigger
                  value="pcr"
                  className="text-xs py-2 px-2 rounded-lg data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
                >
                  <Sparkles className="w-3.5 h-3.5 ml-1 shrink-0" />
                  <span className="truncate">البلمرة المتسلسل</span>
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </section>

          {/* مؤشرات القياس الحية (عرض الجوال) */}
          <div className="block md:hidden">
            <CyberLabHUD
              title="مؤشرات الديناميكا الجزيئية"
              metrics={hudMetrics}
            />
          </div>

          {/* أدوات التحكم والسرعة وإعادة الضبط */}
          <section className="p-4 rounded-2xl bg-muted/40 border border-border space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xs font-bold text-foreground">التحكم بالمحاكاة الجزيئية</h2>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant={isPlaying ? 'outline' : 'default'}
                  onClick={() => setIsPlaying(!isPlaying)}
                  className="h-8 px-3 rounded-lg text-xs flex items-center gap-1.5"
                >
                  {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  <span>{isPlaying ? 'إيقاف مؤقت' : 'تشغيل'}</span>
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={resetSimulation}
                  className="h-8 px-3 rounded-lg text-xs flex items-center gap-1.5 border-border"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>إعادة ضبط</span>
                </Button>
              </div>
            </div>

            {/* منزلق سرعة الإنزيمات */}
            <div className="space-y-2">
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>سرعة الإنزيمات والتفاعلات</span>
                <span className="text-primary font-bold">{speed.toFixed(1)}×</span>
              </div>
              <Slider
                value={[speed]}
                min={0.2}
                max={2.5}
                step={0.1}
                onValueChange={([v]) => setSpeed(v)}
                className="py-1"
              />
            </div>

            {/* منزلق عدد الدورات في وضع تفاعل البلمرة المتسلسل */}
            {simulationType === 'pcr' && (
              <div className="space-y-2 pt-2 border-t border-border">
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>عدد الدورات الحرارية (ن)</span>
                  <span className="text-primary font-bold">
                    {pcrCycles} دورة ({pcrCopies.toLocaleString('en-US')} نسخة)
                  </span>
                </div>
                <Slider
                  value={[pcrCycles]}
                  min={1}
                  max={25}
                  step={1}
                  onValueChange={([v]) => setPcrCycles(v)}
                  className="py-1"
                />
              </div>
            )}

            {/* دليل القواعد النيتروجينية */}
            <div className="pt-3 border-t border-border">
              <span className="text-xs text-muted-foreground block mb-2 font-bold">
                دليل ألوان القواعد النيتروجينية
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5 text-xs font-bold text-center">
                <span className="p-1.5 rounded-lg bg-red-500/15 border border-red-500/40 text-red-600 dark:text-red-300">
                  أدينين
                </span>
                <span className="p-1.5 rounded-lg bg-blue-500/15 border border-blue-500/40 text-blue-600 dark:text-blue-300">
                  ثايمين
                </span>
                <span className="p-1.5 rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-emerald-600 dark:text-emerald-300">
                  جوانين
                </span>
                <span className="p-1.5 rounded-lg bg-amber-500/15 border border-amber-500/40 text-amber-600 dark:text-amber-300">
                  سيتوزين
                </span>
                <span className="p-1.5 rounded-lg bg-pink-500/15 border border-pink-500/40 text-pink-600 dark:text-pink-300 col-span-2 sm:col-span-1">
                  يوراسيل
                </span>
              </div>
            </div>
          </section>

          {/* الملخص العلمي والمعادلات برموز نظام التصميم */}
          <section className="p-4 rounded-2xl bg-muted/40 border border-border space-y-3">
            <div className="flex items-center gap-2 text-foreground">
              <BookOpen className="w-4 h-4 text-primary" />
              <h2 className="text-sm font-bold">الملخص العلمي والقوانين</h2>
            </div>

            <div className="space-y-2">
              {infoData.map((item) => (
                <div
                  key={item.label}
                  className="flex justify-between items-center gap-2 p-2.5 rounded-xl bg-card border border-border"
                >
                  <span className="text-xs text-muted-foreground">{item.label}:</span>
                  <span className="text-xs font-bold text-primary text-left">{item.value}</span>
                </div>
              ))}
            </div>

            <p className="text-xs text-muted-foreground leading-relaxed p-3 rounded-xl bg-card border border-border">
              {infoExplanation}
            </p>

            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-foreground">
                <Beaker className="w-4 h-4 text-primary" />
                <span>المعادلات والقواعد</span>
              </div>
              {infoFormulas.map((item) => (
                <div
                  key={item.name}
                  className="p-2.5 rounded-xl bg-card border border-border text-center space-y-1"
                >
                  <div className="text-xs font-bold text-primary">{item.formula}</div>
                  <div className="text-xs text-muted-foreground">{item.description}</div>
                </div>
              ))}
            </div>

            <div>
              <button
                type="button"
                onClick={() => setShowFacts(!showFacts)}
                className="flex items-center justify-between w-full p-2.5 rounded-xl bg-card hover:bg-muted border border-border transition-colors text-foreground"
              >
                <span className="text-xs font-bold">حقائق علمية</span>
                {showFacts ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>
              {showFacts && (
                <div className="pt-2 space-y-2">
                  {infoFacts.map((fact, idx) => (
                    <div
                      key={idx}
                      className="p-2.5 text-xs text-muted-foreground bg-card rounded-xl border border-border border-r-2 border-r-primary leading-relaxed"
                    >
                      {fact}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* الاختبار التفاعلي (12 سؤالاً تتجدد عند الإعادة) */}
          <section className="space-y-2">
            <QuizSection
              questions={MOLECULAR_QUIZ_QUESTIONS}
              title="اختبر معلوماتك في الأحياء الجزيئية"
            />
          </section>

          {/* المساعد المعملي الذكي */}
          <LiveAILabCoPilot
            simName="علم الأحياء الجزيئي والجينات"
            subject="biology"
            currentParameters={{
              'العملية': MODE_LABELS[simulationType],
              'السرعة': `${speed.toFixed(1)}×`,
              'الحالة': isPlaying ? 'نشطة' : 'متوقفة مؤقتاً',
              ...(simulationType === 'pcr' ? { 'الدورات الحرارية': `${pcrCycles} دورة` } : {}),
            }}
            liveHint={
              simulationType === 'replication'
                ? 'يتحرك إنزيم الهيليكاز لفك الروابط الهيدروجينية بين القواعد المتتامة (الأدينين مع الثايمين برابطتين، والجوانين مع السيتوزين بثلاث روابط).'
                : simulationType === 'transcription'
                ? 'يقرأ إنزيم بوليميراز الرنا الشريط القالب بالاتجاه 3′ إلى 5′ لتصنيع الرنا المرسال بالاتجاه 5′ إلى 3′ مستبدلاً الثايمين باليوراسيل.'
                : simulationType === 'pcr'
                ? 'تضاعف دورات التسخين والتبريد المتكررة عدد نسخ الحمض النووي أسياً (2^ن) باستخدام إنزيم بوليميراز تاك المقاوم للحرارة.'
                : 'يرتبط جزيء الرنا الناقل الحامل للحمض الأميني بالكودون المطابق على الرنا المرسال داخل الريبوسوم لبناء سلسلة عديد الببتيد.'
            }
          />

          {/* محرك التحديات المعملية */}
          <LabChallengeEngine challenges={bioChallenges} />

          {/* تذييل لوحة التحكم */}
          <div className="pt-3 pb-20 sm:pb-6 text-center text-xs text-muted-foreground border-t border-border">
            نهاية لوحة التحكم • مختبر علم الأحياء الجزيئي والجينات
          </div>
        </aside>
      </div>
    </div>
  );
};

export default MolecularBiologySimulation;
