import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, RotateCcw, MessageCircle, X, Atom } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PageShell } from '@/components/layout/PageShell';
import { useAtomSimulation } from '@/hooks/useAtomSimulation';
import { ParticleControls } from '@/components/atom/ParticleControls';
import { AtomInfo } from '@/components/atom/AtomInfo';
import { ElectronConfiguration } from '@/components/atom/ElectronConfiguration';
import { SuggestedElements } from '@/components/atom/SuggestedElements';
import { AtomVisualization } from '@/components/atom/AtomVisualization';
import { SmartAssistant } from '@/components/atom/SmartAssistant';
import { AdvancedControls } from '@/components/atom/AdvancedControls';
import { allElements, type ElementType } from '@/data/all-elements';
import { calculateBindingEnergy } from '@/utils/atomCalculations';
import { CyberLabHUD } from '@/components/simulations/CyberLabHUD';
import { LiveAILabCoPilot } from '@/components/simulations/LiveAILabCoPilot';
import { LabChallengeEngine, type ChallengeDef } from '@/components/simulations/LabChallengeEngine';
import { SimQuiz, type SimQuizQuestion } from '@/components/sim3d/SimQuiz';

const ELEMENT_TYPE_LABELS: Record<ElementType, string> = {
  'alkali-metal': 'فلز قلوي',
  'alkaline-earth-metal': 'فلز قلوي ترابي',
  'transition-metal': 'فلز انتقالي',
  'post-transition-metal': 'فلز بعد انتقالي',
  'metalloid': 'شبه فلز',
  'nonmetal': 'لافلز',
  'halogen': 'هالوجين',
  'noble-gas': 'غاز نبيل',
  'lanthanide': 'لانثانيد',
  'actinide': 'أكتينيد',
};

const BUILD_ATOM_QUIZ_QUESTIONS: SimQuizQuestion[] = [
  // 1. العدد الذري (Atomic Number)
  {
    question: 'ما الجسيم دون الذري الذي يحدد هوية العنصر الكيميائي وموقعه في الجدول الدوري؟',
    options: [
      'عدد البروتونات في النواة (العدد الذري Z)',
      'عدد النيوترونات في النواة',
      'عدد الإلكترونات في المدار الأخير فقط',
      'مجموع الإلكترونات والنيوترونات معاً',
    ],
    correctIndex: 0,
    explanation: 'العدد الذري (Z) هو عدد البروتونات في النواة، وهو الخاصية الفريدة التي تميز كل عنصر عن غيره ولا تتغير عند التأين.',
  },
  {
    question: 'إذا تغير عدد البروتونات في نواة ذرة الكربون (Z = 6) بإضافة بروتون واحد، فماذا يحدث للذرة؟',
    options: [
      'تتحول إلى عنصر جديد هو النيتروجين (Z = 7)',
      'تبقى كربوناً ولكن تصبح نظيراً أثقل',
      'تبقى كربوناً ولكن تصبح أيوناً سالباً',
      'لا يتغير العنصر ولا العدد الذري',
    ],
    correctIndex: 0,
    explanation: 'تغيير عدد البروتونات يغير العدد الذري مباشرة، وبالتالي تتحول النواة إلى عنصر آخر مختلف تماماً في الجدول الدوري.',
  },
  {
    question: 'ذرة متعادلة كهربائياً عددها الذري Z = 11 (الصوديوم). كم عدد الإلكترونات التي تدور حول نواتها؟',
    options: [
      '11 إلكتروناً',
      '12 إلكتروناً',
      '23 إلكتروناً',
      '10 إلكترونات',
    ],
    correctIndex: 0,
    explanation: 'في الذرة المتعادلة كهربائياً تكون الشحنة الكلية صفراً، لذا يتساوى عدد الإلكترونات السالبة مع عدد البروتونات الموجبة (Z = 11).',
  },
  {
    question: 'أي من العبارات التالية صحيحة حول شحنة الجسيمات المكونة للذرة؟',
    options: [
      'البروتون موجب الشحنة، الإلكترون سالب الشحنة، والنيوترون متعادل كهربائياً',
      'البروتون متعادل الشحنة، والنيوترون موجب الشحنة',
      'الإلكترون والنيوترون كلاهما سالبا الشحنة',
      'النواة سالبة الشحنة بسبب وجود النيوترونات',
    ],
    correctIndex: 0,
    explanation: 'يحمل البروتون شحنة (+1.602×10⁻¹⁹ كولوم)، ويحمل الإلكترون شحنة مساوية ومعاكسة (-1.602×10⁻¹⁹ كولوم)، بينما النيوترون عديم الشحنة.',
  },

  // 2. العدد الكتلي (Mass Number)
  {
    question: 'كيف يُحسب العدد الكتلي (A) لأي ذرة؟',
    options: [
      'مجموع عدد البروتونات وعدد النيوترونات في النواة (A = Z + N)',
      'مجموع عدد البروتونات وعدد الإلكترونات',
      'الفرق بين عدد النيوترونات وعدد البروتونات',
      'حاصل ضرب العدد الذري في 2 دائماً',
    ],
    correctIndex: 0,
    explanation: 'تتركز معظم كتلة الذرة في نواتها، ولذلك يساوي العدد الكتلي مجموع النوكليونات (البروتونات Z + النيوترونات N).',
  },
  {
    question: 'نواة ذرة الأكسجين-18 (¹⁸₈O) تحتوي على 8 بروتونات. ما عدد النيوترونات فيها؟',
    options: [
      '10 نيوترونات',
      '8 نيوترونات',
      '18 نيوتروناً',
      '26 نيوتروناً',
    ],
    correctIndex: 0,
    explanation: 'عدد النيوترونات N = A - Z = 18 - 8 = 10 نيوترونات.',
  },
  {
    question: 'لماذا تُهمَل كتلة الإلكترونات عادةً عند حساب العدد الكتلي للذرة؟',
    options: [
      'لأن كتلة الإلكترون أصغر بنحو 1836 مرة من كتلة البروتون أو النيوترون',
      'لأن الإلكترونات عديمة الكتلة تماماً كالفوتونات',
      'لأن الإلكترونات توجد داخل النواة وتلغي كتلة النيوترونات',
      'لأن شحنة الإلكترون السالبة تجعل كتلته سالبة',
    ],
    correctIndex: 0,
    explanation: 'كتلة الإلكترون (9.109×10⁻³¹ كغ) ضئيلة جداً مقارنة بكتلة البروتون (1.673×10⁻²⁷ كغ) والنيوترون (1.675×10⁻²⁷ كغ).',
  },
  {
    question: 'ذرة تحتوي على 12 بروتوناً و13 نيوتروناً و10 إلكترونات. ما عددها الكتلي وصافي شحنتها؟',
    options: [
      'العدد الكتلي A = 25، والشحنة = +2',
      'العدد الكتلي A = 22، والشحنة = -2',
      'العدد الكتلي A = 25، والشحنة = -2',
      'العدد الكتلي A = 23، والشحنة = +1',
    ],
    correctIndex: 0,
    explanation: 'العدد الكتلي A = 12 + 13 = 25، وصافي الشحنة Q = البروتونات - الإلكترونات = 12 - 10 = +2 (كاتيون Mg²⁺).',
  },

  // 3. النظائر والاستقرار النووي (Isotopes & Stability)
  {
    question: 'ما التعريف العلمي الدقيق لنظائر العنصر الواحد؟',
    options: [
      'ذرات للعنصر نفسه تتساوى في عدد البروتونات وتختلف في عدد النيوترونات والعدد الكتلي',
      'ذرات لعناصر مختلفة لها نفس عدد البروتونات',
      'ذرات تختلف في عدد الإلكترونات فقط وتسمى نظائر مشحونة',
      'ذرات لها نفس العدد الكتلي دائماً وتختلف في الشحنة الكهربائية',
    ],
    correctIndex: 0,
    explanation: 'النظائر تمتلك العدد الذري نفسه (نفس العنصر والخواص الكيميائية) لكنها تختلف في عدد النيوترونات، مثل ¹²C و¹³C و¹⁴C.',
  },
  {
    question: 'أي من نظائر الهيدروجين التالية يُعد نظيراً مشعاً (غير مستقر نووياً)؟',
    options: [
      'التريتيوم (³H) الذي يحتوي على بروتون واحد ونيوترونين',
      'البروتيوم (¹H) الذي يحتوي على بروتون واحد دون نيوترونات',
      'الديوتيريوم (²H) الذي يحتوي على بروتون واحد ونيوترون واحد',
      'جميع نظائر الهيدروجين مستقرة نووياً إلى الأبد',
    ],
    correctIndex: 0,
    explanation: 'البروتيوم والديوتيريوم نظيران مستقران للهيدروجين، أما التريتيوم (³H) فنواته غير مستقرة وتتحلل إشعاعياً بانبعاث بيتا.',
  },
  {
    question: 'ما الدور الفيزيائي الأساسي للنيوترونات داخل النواة الذرية؟',
    options: [
      'توليد القوة النووية القوية التي تُوازن التنافر الكهربائي بين البروتونات الموجبة وتمنح النواة الاستقرار',
      'جذب الإلكترونات البعيدة كهربائياً نحو النواة',
      'تحديد نوع الروابط الكيميائية التي يكونها العنصر',
      'تقليل العدد الكتلي للذرة عند زيادة عدد البروتونات',
    ],
    correctIndex: 0,
    explanation: 'تشارك النيوترونات في القوة النووية القوية دون إضافة تنافر كولومي، ما يحافظ على تماسك النواة ومنع تفككها.',
  },
  {
    question: 'عندما تفقد ذرة متعادلة إلكتروناً لتصبح كاتيوناً (مثل Li⁺)، هل يتغير استقرار نواتها؟',
    options: [
      'لا، لأن الاستقرار النووي يعتمد على تركيب النواة (نسبة N/Z) لا على عدد الإلكترونات المدارية',
      'نعم، تصبح النواة مشعة فور فقدان أي إلكترون',
      'نعم، يتحول أحد البروتونات فوراً إلى نيوترون',
      'نعم، يتغير العدد الكتلي للنواة بمقدار واحد',
    ],
    correctIndex: 0,
    explanation: 'التأين ظاهرة إلكترونية خارجية لا تغير عدد البروتونات أو النيوترونات، لذلك يبقى استقرار النواة كما هو.',
  },

  // 4. التوزيع الإلكتروني والتأين (Electron Configuration & Ionization)
  {
    question: 'وفقاً للقاعدة (2n²)، ما أقصى عدد من الإلكترونات يمكن أن يستوعبه مستوى الطاقة الرئيسي الثالث (n = 3)؟',
    options: [
      '18 إلكتروناً',
      '8 إلكترونات',
      '32 إلكتروناً',
      '10 إلكترونات',
    ],
    correctIndex: 0,
    explanation: 'بتطبيق العلاقة 2n² عند n = 3 نجد: 2 × (3)² = 2 × 9 = 18 إلكتروناً (موزعة على 3s² و3p⁶ و3d¹⁰).',
  },
  {
    question: 'ما التوزيع الإلكتروني الصحيح لذرة الأكسجين المتعادلة (Z = 8) وفق مبدأ أوفباو؟',
    options: [
      '1s² 2s² 2p⁴',
      '1s² 2s⁴ 2p²',
      '1s² 2s² 2p⁶',
      '1s² 2p⁶',
    ],
    correctIndex: 0,
    explanation: 'يتسع المدار 1s لإلكترونين، و2s لإلكترونين، وتتبقى 4 إلكترونات تُملأ في المدار الفرعي 2p ليصبح التوزيع 1s² 2s² 2p⁴.',
  },
  {
    question: 'كيف يتكوّن الأنيون السالب (مثل أيون الفلوريد F⁻) من الذرة المتعادلة؟',
    options: [
      'باكتساب الذرة المتعادلة لإلكترون واحد أو أكثر فتزيد الشحنة السالبة على الموجبة',
      'بفقدان الذرة المتعادلة لبروتون واحد من نواتها',
      'بفقدان الذرة المتعادلة لإلكترون واحد من مدارها الأخير',
      'بإضافة نيوترون واحد إلى النواة',
    ],
    correctIndex: 0,
    explanation: 'عندما تكتسب ذرة الفلور المتعادلة (9 بروتونات و9 إلكترونات) إلكتروناً إضافياً يصبح لديها 10 إلكترونات وصافي شحنة Q = 9 - 10 = -1.',
  },
];

const BuildAtomSimulation = () => {
  const navigate = useNavigate();
  const {
    particles,
    atomData,
    selectedSuggestedElement,
    addParticle,
    removeParticle,
    buildSuggestedElement,
    clearAll,
    setParticles,
  } = useAtomSimulation();

  const [showAssistant, setShowAssistant] = useState(false);
  const [assistantPosition, setAssistantPosition] = useState({ x: 20, y: 100 });
  const [showElementInfo, setShowElementInfo] = useState(false);

  const handleAssistantDrag = (_event: unknown, info: { delta: { x: number; y: number } }) => {
    setAssistantPosition((prev) => ({
      x: prev.x + info.delta.x,
      y: prev.y + info.delta.y,
    }));
  };

  const elementInfo = useMemo(() => {
    const element = allElements.find((e) => e.atomic_number === atomData.protons);
    if (!element) return null;
    return {
      name: element.name,
      symbol: element.symbol,
      atomicNumber: element.atomic_number,
      atomicMass: element.atomic_mass,
      period: element.period,
      group: element.group,
      category: ELEMENT_TYPE_LABELS[element.type] ?? 'غير محدد',
      usage: element.usage,
    };
  }, [atomData.protons]);

  const bindingEnergy = useMemo(
    () => calculateBindingEnergy(atomData.protons, atomData.neutrons),
    [atomData.protons, atomData.neutrons]
  );

  const hudMetrics = [
    {
      id: 'atomic_num',
      label: 'العدد الذري (Z)',
      value: atomData.protons,
      unit: 'بروتون',
      color: 'text-destructive',
      progressPercent: Math.min(100, (atomData.protons / 20) * 100),
      trend: 'stable' as const,
    },
    {
      id: 'mass_num',
      label: 'العدد الكتلي (A)',
      value: atomData.massNumber,
      unit: 'و.ك.ذ',
      color: 'text-warning',
      progressPercent: Math.min(100, (atomData.massNumber / 40) * 100),
      trend: 'stable' as const,
    },
    {
      id: 'net_charge',
      label: 'صافي الشحنة (Q)',
      value:
        atomData.charge === 0
          ? '0 (متعادل)'
          : atomData.charge > 0
          ? `+${atomData.charge}`
          : `${atomData.charge}`,
      unit: 'e',
      color: atomData.charge === 0 ? 'text-success' : 'text-primary',
      progressPercent: Math.min(100, Math.abs(atomData.charge) * 20),
      trend: atomData.charge === 0 ? ('stable' as const) : ('up' as const),
    },
    {
      id: 'binding_energy',
      label: 'طاقة الربط النووية',
      value: bindingEnergy,
      unit: 'MeV',
      color: 'text-primary',
      progressPercent: Math.min(100, (bindingEnergy / 300) * 100),
      trend: 'stable' as const,
    },
  ];

  const challenges: ChallengeDef[] = [
    {
      id: 'carbon-12',
      title: 'بناء ذرة الكربون-12 المستقرة',
      description:
        'اجمع 6 بروتونات و6 نيوترونات و6 إلكترونات لتحقيق الاستقرار النووي والشحنة المتعادلة (Q = 0).',
      targetDescription: '6 بروتونات، 6 نيوترونات، 6 إلكترونات (شحنة 0)',
      durationSeconds: 60,
      requiredHoldSeconds: 2,
      checkSuccess: () =>
        atomData.protons === 6 && atomData.neutrons === 6 && atomData.electrons === 6,
      points: 200,
      badge: 'مهندس النظائر المستقرة',
    },
    {
      id: 'lithium-cation',
      title: 'توليد كاتيون الليثيوم الموجب (Li⁺)',
      description:
        'ابنِ ذرة ليثيوم مستقرة (3 بروتونات و4 نيوترونات) بشحنة موجبة (+1) عبر إبقاء إلكترونين فقط.',
      targetDescription: '3 بروتونات، 4 نيوترونات، إلكترونان (شحنة +1)',
      durationSeconds: 60,
      requiredHoldSeconds: 2,
      checkSuccess: () =>
        atomData.protons === 3 && atomData.neutrons === 4 && atomData.electrons === 2,
      points: 150,
      badge: 'خبير التأين الذري',
    },
    {
      id: 'radioactive-isotope',
      title: 'النظير المشع للتريتيوم (³H)',
      description:
        'ابنِ نواة تحتوي بروتوناً واحداً ونيوترونين (العدد الكتلي A = 3) لاكتشاف عدم الاستقرار النووي في النظائر الثقيلة.',
      targetDescription: 'بروتون واحد ونيوترونان (العدد الكتلي 3)',
      durationSeconds: 45,
      requiredHoldSeconds: 2,
      checkSuccess: () => atomData.protons === 1 && atomData.neutrons === 2,
      points: 180,
      badge: 'مستكشف النشاط الإشعاعي',
    },
  ];

  const isGjuMode =
    typeof window !== 'undefined' && sessionStorage.getItem('gju_mode') === 'true';

  const hudStatusBadge =
    atomData.protons === 0
      ? 'بانتظار بناء النواة'
      : atomData.isStable
      ? 'نواة مستقرة'
      : 'نظير غير مستقر (مشع)';

  return (
    <PageShell bare className="max-w-none p-0">
      {/* الشريط العلوي */}
      <header className="sticky top-0 z-30 bg-card/95 backdrop-blur-md border-b border-border">
        <div className="container mx-auto px-4 py-3.5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate(isGjuMode ? '/gju-competition' : '/scientific-simulations')}
              className="font-semibold border-border text-foreground hover:bg-muted"
            >
              <ArrowRight className="w-4 h-4 ml-2" />
              <span>{isGjuMode ? 'العودة لمستقبل التكنولوجيا' : 'العودة للمحاكاة'}</span>
            </Button>

            <div className="flex items-center gap-2.5 text-center">
              <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-brand-from to-brand-to text-white flex items-center justify-center shadow-sm">
                <Atom className="w-5 h-5" />
              </div>
              <h1 className="text-lg sm:text-xl md:text-2xl font-black text-foreground">
                مختبر بناء الذرة والفيزياء الذرية ثلاثي الأبعاد
              </h1>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant={showAssistant ? 'default' : 'outline'}
                size="sm"
                onClick={() => setShowAssistant(!showAssistant)}
                className="font-bold"
              >
                <MessageCircle className="w-4 h-4 ml-1.5" />
                <span>المساعد الذكي</span>
              </Button>
              <Button
                variant="destructive"
                size="sm"
                onClick={clearAll}
                disabled={particles.length === 0}
                className="font-bold"
              >
                <RotateCcw className="w-4 h-4 ml-1.5" />
                <span>إعادة ضبط الكل</span>
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-6 space-y-6">
        {/* محطة القياسات الذرية والنووية الحية */}
        <CyberLabHUD
          title="محطة القياسات الذرية والنووية الحية"
          statusBadge={hudStatusBadge}
          waveformColor={atomData.protons === 0 || atomData.isStable ? '#38bdf8' : '#f43f5e'}
          waveformSpeed={Math.max(0.5, atomData.protons * 0.15)}
          metrics={hudMetrics}
        />

        <div className="grid grid-cols-1 xl:grid-cols-4 gap-6">
          {/* لوحة التحكم */}
          <div className="xl:col-span-1 space-y-4">
            <ParticleControls
              atomData={atomData}
              onAddParticle={addParticle}
              onRemoveParticle={removeParticle}
            />

            <AdvancedControls
              atomData={atomData}
              particles={particles}
              onParticlesChange={setParticles}
            />

            <AtomInfo
              atomData={atomData}
              onShowElementInfo={() => atomData.protons > 0 && setShowElementInfo(!showElementInfo)}
            />

            <ElectronConfiguration atomData={atomData} />

            <SuggestedElements
              selectedElement={selectedSuggestedElement}
              onBuildElement={buildSuggestedElement}
            />
          </div>

          {/* منطقة المحاكاة ثلاثية الأبعاد + المرشد + التحديات + الاختبار */}
          <div className="xl:col-span-3 space-y-6">
            <AtomVisualization particles={particles} />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <LiveAILabCoPilot
                simName="مختبر بناء الذرة والفيزياء النووية"
                subject="physics"
                liveHint={
                  atomData.protons === 0
                    ? 'ابدأ بإضافة بروتون واحد لتكوين نواة عنصر الهيدروجين (H).'
                    : !atomData.isStable
                    ? 'تحذير نووي: نسبة النيوترونات إلى البروتونات غير متوازنة، ما يجعل النظير غير مستقر وعرضة للتحلل الإشعاعي.'
                    : atomData.charge !== 0
                    ? `الذرة حالياً في حالة تأين: ${atomData.charge > 0 ? 'كاتيون موجب' : 'أنيون سالب'}. عدّل عدد الإلكترونات للوصول للتعادل الكهربائي.`
                    : `ذرة ${atomData.element} مستقرة نووياً ومتعادلة كهربائياً بتوزيع إلكتروني منتظم.`
                }
                currentParameters={{
                  'العنصر الحالي': atomData.element || 'غير محدد',
                  'الرمز الكيميائي': atomData.symbol || '؟',
                  'العدد الذري': atomData.protons,
                  'العدد الكتلي': atomData.massNumber,
                  'صافي الشحنة': `${atomData.charge > 0 ? `+${atomData.charge}` : atomData.charge} e`,
                  'طاقة الربط النووية': `${bindingEnergy} MeV`,
                  'حالة الاستقرار': atomData.isStable ? 'مستقرة' : 'مشعة غير مستقرة',
                  'التوزيع الإلكتروني': atomData.electronConfiguration || 'فارغ',
                }}
              />

              <LabChallengeEngine challenges={challenges} />
            </div>

            {/* اختبار الفهم الشامل (15 سؤالاً — يولد أسئلة جديدة في كل جولة) */}
            <SimQuiz
              title="اختبار الفهم الشامل: العدد الذري والكتلي والنظائر والتوزيع الإلكتروني"
              questions={BUILD_ATOM_QUIZ_QUESTIONS}
              roundSize={5}
            />
          </div>
        </div>
      </div>

      {/* نافذة معلومات العنصر */}
      {showElementInfo && atomData.protons > 0 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-background/80 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          onClick={() => setShowElementInfo(false)}
        >
          <motion.div
            initial={{ scale: 0.92, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.92, opacity: 0 }}
            className="bg-card text-foreground p-6 rounded-3xl border border-border shadow-xl max-w-lg w-full"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-border">
              <h3 className="text-lg font-bold text-foreground">بطاقة معلومات العنصر</h3>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowElementInfo(false)}
                className="text-muted-foreground hover:text-foreground"
                aria-label="إغلاق"
              >
                <X className="w-5 h-5" />
              </Button>
            </div>

            <div className="space-y-4">
              <div className="text-center">
                <div className="text-5xl font-black font-mono text-primary mb-1">
                  {atomData.symbol}
                </div>
                <div className="text-lg font-bold text-foreground">{atomData.element}</div>
                {elementInfo && (
                  <div className="text-xs text-muted-foreground mt-1">
                    {elementInfo.category} • الدورة {elementInfo.period} • المجموعة {elementInfo.group}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3 text-sm">
                <div className="p-2.5 rounded-xl bg-muted/50 border border-border flex justify-between">
                  <span className="text-muted-foreground">العدد الذري (Z):</span>
                  <span className="font-mono font-bold text-foreground">{atomData.protons}</span>
                </div>
                <div className="p-2.5 rounded-xl bg-muted/50 border border-border flex justify-between">
                  <span className="text-muted-foreground">العدد الكتلي (A):</span>
                  <span className="font-mono font-bold text-foreground">{atomData.massNumber}</span>
                </div>
                <div className="p-2.5 rounded-xl bg-muted/50 border border-border flex justify-between">
                  <span className="text-muted-foreground">البروتونات:</span>
                  <span className="font-mono font-bold text-destructive">{atomData.protons}</span>
                </div>
                <div className="p-2.5 rounded-xl bg-muted/50 border border-border flex justify-between">
                  <span className="text-muted-foreground">النيوترونات:</span>
                  <span className="font-mono font-bold text-foreground">{atomData.neutrons}</span>
                </div>
                <div className="p-2.5 rounded-xl bg-muted/50 border border-border flex justify-between">
                  <span className="text-muted-foreground">الإلكترونات:</span>
                  <span className="font-mono font-bold text-primary">{atomData.electrons}</span>
                </div>
                <div className="p-2.5 rounded-xl bg-muted/50 border border-border flex justify-between">
                  <span className="text-muted-foreground">الشحنة:</span>
                  <span
                    className={`font-mono font-bold ${
                      atomData.charge === 0 ? 'text-success' : 'text-warning'
                    }`}
                  >
                    {atomData.charge > 0 ? `+${atomData.charge}` : atomData.charge}
                  </span>
                </div>
              </div>

              {elementInfo?.usage && (
                <div className="p-3 rounded-xl bg-muted/40 border border-border text-xs">
                  <span className="font-bold text-foreground ml-1">أبرز الاستخدامات:</span>
                  <span className="text-muted-foreground">{elementInfo.usage}</span>
                </div>
              )}

              {atomData.electronConfiguration && (
                <div>
                  <h4 className="text-xs font-bold text-muted-foreground mb-1.5">
                    التوزيع الإلكتروني:
                  </h4>
                  <p
                    dir="ltr"
                    className="text-sm text-foreground bg-muted/50 border border-border p-3 rounded-xl font-mono text-center"
                  >
                    {atomData.electronConfiguration}
                  </p>
                </div>
              )}

              {atomData.warnings.length > 0 && (
                <div className="p-3 rounded-xl bg-warning/10 border border-warning/40">
                  <h4 className="text-xs font-bold text-warning mb-1.5">تحذيرات:</h4>
                  <ul className="text-xs text-foreground space-y-1">
                    {atomData.warnings.map((warning, index) => (
                      <li key={index}>• {warning}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}

      {/* المساعد الذكي القابل للسحب */}
      {showAssistant && (
        <SmartAssistant
          atomData={atomData}
          position={assistantPosition}
          onDrag={handleAssistantDrag}
          onClose={() => setShowAssistant(false)}
        />
      )}
    </PageShell>
  );
};

export default BuildAtomSimulation;
