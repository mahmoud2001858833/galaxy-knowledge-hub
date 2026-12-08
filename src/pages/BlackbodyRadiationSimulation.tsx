
import React, { useState, useMemo, useEffect, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Thermometer, Eye, Calculator, MessageCircle, Move, X, Star, Sun, Lightbulb, Flame, Award } from 'lucide-react';
import QuizSection from '@/components/simulations/QuizSection';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  ResponsiveContainer,
  ReferenceLine,
  ReferenceArea,
  Tooltip,
} from 'recharts';

const BLACKBODY_QUIZ_QUESTIONS = [
  {
    id: 'bb-1',
    question: 'ما التعريف العلمي الدقيق للجسم الأسود المثالي في الفيزياء؟',
    options: [
      'جسم يمتص جميع الإشعاعات الكهرومغناطيسية الساقطة عليه بأي طول موجي، ويُعدّ أفضل باعث حراري عند أي درجة حرارة',
      'جسم يعكس جميع الأطوال الموجية ولا يصدر أي إشعاع حراري مهما ارتفعت حرارته',
      'جسم لونه أسود دائماً حتى عندما ترتفع درجة حرارته إلى عدة آلاف كلفن',
      'جسم يصدر أشعة مرئية فقط ولا يصدر أشعة تحت حمراء أو فوق بنفسجية',
    ],
    correctIndex: 0,
    explanation:
      'الجسم الأسود المثالي يمتص 100% من الإشعاع الساقط عليه (الامتصاصية = 1) ويشع أقصى طاقة حرارية ممكنة عند كل طول موجي وفق درجة حرارته فقط.',
  },
  {
    id: 'bb-2',
    question: 'كيف حلّ ماكس بلانك معضلة «الكارثة فوق البنفسجية» في تفسير طيف إشعاع الجسم الأسود؟',
    options: [
      'بافتراض أن الضوء ينتقل بسرعة لا نهائية داخل الأجسام الساخنة',
      'بافتراض أن الطاقة الإشعاعية تُبعث وتُمتص على شكل كمّات منفصلة مقدار كل منها E = h f',
      'بإهمال تأثير درجة الحرارة عند الأطوال الموجية القصيرة',
      'بافتراض أن الإشعاع الحراري يتوقف تماماً عند درجات الحرارة العالية',
    ],
    correctIndex: 1,
    explanation:
      'أدخل بلانك فرضية تكميم الطاقة (E = n h f)، مما منع تراكم طاقة لا نهائية عند الترددات العالية وفسّر بدقة انخفاض المنحنى في المنطقة فوق البنفسجية.',
  },
  {
    id: 'bb-3',
    question: 'ماذا يصف قانون بلانك للتوزيع الطيفي I(λ, T)؟',
    options: [
      'توزيع شدة الإشعاع الكهرومغناطيسي المنبعث من الجسم الأسود كدالة في الطول الموجي λ ودرجة الحرارة المطلقة T',
      'سرعة انتشار الصوت في الغازات عند درجات حرارة مرتفعة',
      'تغيّر كتلة الجسم الأسود مع الزمن أثناء التسخين',
      'العلاقة بين المقاومة الكهربائية وطول السلك المعدني',
    ],
    correctIndex: 0,
    explanation:
      'يحدد قانون بلانك شدة الإشعاع الطيفي عند كل طول موجي λ ودرجة حرارة مطلقة T، ويعطي المنحنى المميز الذي يبلغ ذروة ثم يتناقص نحو الصفر عند الأطوال الموجية القصيرة جداً والطويلة جداً.',
  },
  {
    id: 'bb-4',
    question: 'ماذا يحدث لشدة الإشعاع الكلية وموضع القمة على منحنى بلانك عند رفع درجة حرارة الجسم الأسود؟',
    options: [
      'تقل الشدة الكلية وتنزاح القمة نحو الأطوال الموجية الأطول',
      'تبقى الشدة ثابتة بينما تنزاح القمة نحو الأشعة تحت الحمراء',
      'تزداد الشدة عند جميع الأطوال الموجية وتنزاح القمة نحو الأطوال الموجية الأقصر',
      'تزداد الشدة عند الأطوال الموجية الطويلة فقط وتنخفض عند القصيرة',
    ],
    correctIndex: 2,
    explanation:
      'برفع درجة الحرارة يرتفع منحنى بلانك بالكامل (زيادة الشدة عند كل طول موجي) وتتحرك ذروة الإشعاع نحو اليسار (أطوال موجية أقصر وترددات أعلى).',
  },
  {
    id: 'bb-5',
    question: 'ما العلاقة التي يعبّر عنها قانون إزاحة فين (λmax · T = 2.898 × 10⁻³ m·K)؟',
    options: [
      'الطول الموجي عند ذروة الإشعاع يتناسب طردياً مع درجة الحرارة المطلقة',
      'الطول الموجي عند ذروة الإشعاع يتناسب عكسياً مع درجة الحرارة المطلقة (بالكلفن)',
      'الطول الموجي عند الذروة ثابت لا يعتمد على درجة الحرارة',
      'الطول الموجي عند الذروة يتناسب طردياً مع مربع درجة الحرارة',
    ],
    correctIndex: 1,
    explanation:
      'وفق قانون إزاحة فين λmax = b / T، كلما ارتفعت درجة الحرارة المطلقة T بالكلفن، قلّ الطول الموجي الذي تحدث عنده ذروة الإشعاع.',
  },
  {
    id: 'bb-6',
    question: 'جسم أسود درجة حرارته المطلقة T = 2898 K. باستخدام قانون إزاحة فين (b = 2.898 × 10⁻³ m·K)، ما الطول الموجي عند ذروة الإشعاع λmax؟',
    options: [
      '100 nm (فوق بنفسجي)',
      '500 nm (أخضر مرئي)',
      '1000 nm (تحت أحمر)',
      '2898 nm (تحت أحمر بعيد)',
    ],
    correctIndex: 2,
    explanation:
      'بتطبيق λmax = 2.898 × 10⁻³ / 2898 = 1.0 × 10⁻⁶ m = 1000 nm، وهو يقع في منطقة الأشعة تحت الحمراء.',
  },
  {
    id: 'bb-7',
    question: 'على ماذا ينص قانون ستيفان–بولتزمان (I = σ T⁴) للجسم الأسود المثالي؟',
    options: [
      'القدرة الإشعاعية الكلية لوحدة المساحة تتناسب طردياً مع القوة الرابعة لدرجة الحرارة المطلقة T',
      'القدرة الإشعاعية الكلية تتناسب طردياً مع درجة الحرارة المئوية °C',
      'القدرة الإشعاعية الكلية تتناسب عكسياً مع مربع درجة الحرارة المطلقة',
      'القدرة الإشعاعية الكلية تعتمد فقط على لون سطح الجسم ولا تعتمد على حرارته',
    ],
    correctIndex: 0,
    explanation:
      'ينص قانون ستيفان–بولتزمان على أن شدة الإشعاع الكلي المنبعث من وحدة المساحة تساوي σ T⁴، حيث σ = 5.67 × 10⁻⁸ W/(m²·K⁴) وT بالكلفن.',
  },
  {
    id: 'bb-8',
    question: 'إذا تضاعفت درجة الحرارة المطلقة (بالكلفن) لجسم أسود مثالي (من T إلى 2T)، فكم مرة تزداد قدرته الإشعاعية الكلية وفق قانون ستيفان–بولتزمان؟',
    options: ['مرتين (2×)', 'أربع مرات (4×)', 'ثماني مرات (8×)', 'ست عشرة مرة (16×)'],
    correctIndex: 3,
    explanation:
      'بما أن القدرة الإشعاعية تتناسب مع T⁴، فإن مضاعفة T إلى 2T تؤدي إلى زيادة القدرة بمقدار 2⁴ = 16 مرة.',
  },
  {
    id: 'bb-9',
    question: 'ما العلاقة الصحيحة بين طاقة الفوتون (E) وتردده (f) وطوله الموجي (λ)؟',
    options: [
      'E = h f = h c / λ (تتناسب طردياً مع التردد وعكسياً مع الطول الموجي)',
      'E = h / f = h λ / c (تتناسب عكسياً مع التردد وطردياً مع الطول الموجي)',
      'E = c f / h (لا تعتمد على الطول الموجي)',
      'E = h c λ (تتناسب طردياً مع الطول الموجي)',
    ],
    correctIndex: 0,
    explanation:
      'طاقة الفوتون تعطى بالعلاقة E = h f، وبما أن f = c / λ فإن E = h c / λ؛ أي أن الفوتونات ذات الطول الموجي الأقصر تحمل طاقة أكبر.',
  },
  {
    id: 'bb-10',
    question: 'احسب طاقة فوتون تردده f = 5.0 × 10¹⁴ Hz، علماً أن ثابت بلانك h = 6.626 × 10⁻³⁴ J·s.',
    options: [
      '3.313 × 10⁻¹⁹ J',
      '1.325 × 10⁻⁴⁸ J',
      '6.626 × 10⁻²⁰ J',
      '3.313 × 10⁻²⁰ J',
    ],
    correctIndex: 0,
    explanation:
      'بتطبيق E = h f = (6.626 × 10⁻³⁴ J·s) × (5.0 × 10¹⁴ s⁻¹) = 3.313 × 10⁻¹⁹ J.',
  },
  {
    id: 'bb-11',
    question: 'أي مجموعة من القيم والوحدات التالية تمثل الثوابت الفيزيائية الأساسية في قانون بلانك بدقة؟',
    options: [
      'h ≈ 6.626 × 10⁻³⁴ J·s ، c ≈ 3.0 × 10⁸ m/s ، k ≈ 1.381 × 10⁻²³ J/K',
      'h ≈ 6.626 × 10⁻³⁴ N ، c ≈ 3.0 × 10⁵ m/s ، k ≈ 9.8 m/s²',
      'h ≈ 1.381 × 10⁻²³ J·s ، c ≈ 3.0 × 10⁸ km/s ، k ≈ 6.626 × 10⁻³⁴ J/K',
      'h ≈ 2.898 × 10⁻³ J·s ، c ≈ 3.0 × 10⁸ m/s ، k ≈ 5.67 × 10⁻⁸ J/K',
    ],
    correctIndex: 0,
    explanation:
      'ثابت بلانك h ≈ 6.626 × 10⁻³⁴ J·s، وسرعة الضوء في الفراغ c ≈ 3.0 × 10⁸ m/s، وثابت بولتزمان k ≈ 1.381 × 10⁻²³ J/K.',
  },
  {
    id: 'bb-12',
    question: 'عند مقارنة منحنيي إشعاع لنجمين: نجم أزرق ساخن (مثل سيريوس ~ 10000 K) ونجم أحمر أبرد (مثل بيتلجوز ~ 3500 K)، أي وصف صحيح؟',
    options: [
      'منحنى النجم الأزرق أعلى بكثير وتقع ذروته عند طول موجي أقصر من ذروة النجم الأحمر',
      'منحنى النجم الأحمر أعلى بكثير وتقع ذروته في المنطقة فوق البنفسجية',
      'المنحنيان يتقاطعان عند نفس الذروة لأن لهما المساحة نفسها',
      'النجم الأزرق يصدر أشعة تحت حمراء فقط بينما النجم الأحمر يصدر أشعة فوق بنفسجية فقط',
    ],
    correctIndex: 0,
    explanation:
      'النجم الأسخن يمتلك درجة حرارة مطلقة أعلى، فيكون منحنى بلانك له أعلى بكثير (∝ T⁴ في المساحة الكلية) وتنزاح ذروته نحو الأطوال الموجية الأقصر (الأزرق وفوق البنفسجي).',
  },
];

const BlackbodyRadiationSimulation = () => {
  const navigate = useNavigate();
  const [temperatureKelvin, setTemperatureKelvin] = useState(2800);
  const [showVisibleSpectrum, setShowVisibleSpectrum] = useState(true);
  const [showAssistant, setShowAssistant] = useState(false);
  const [assistantPosition, setAssistantPosition] = useState({ x: 20, y: 100 });
  const [assistantQuery, setAssistantQuery] = useState('');
  const [assistantResponse, setAssistantResponse] = useState('');
  const [isLoadingResponse, setIsLoadingResponse] = useState(false);
  const [activeTab, setActiveTab] = useState('graph');
  const [smartGuidePosition, setSmartGuidePosition] = useState({ x: 50, y: 50 });
  const [showSmartGuide, setShowSmartGuide] = useState(true);

  // Calculation inputs
  const [wavelengthInput, setWavelengthInput] = useState('');
  const [frequencyInput, setFrequencyInput] = useState('');
  const [energyInput, setEnergyInput] = useState('');
  const [wavelengthError, setWavelengthError] = useState<string | null>(null);
  const [levelInput, setLevelInput] = useState('');
  const [levelEnergyResult, setLevelEnergyResult] = useState<string | null>(null);
  const [levelTransitionWavelength, setLevelTransitionWavelength] = useState<string | null>(null);
  const [levelError, setLevelError] = useState<string | null>(null);

  // Convert Kelvin to Celsius
  const temperatureCelsius = temperatureKelvin - 273.15;

  // Physical constants
  const h = 6.626e-34; // Planck constant
  const c = 3e8; // Speed of light
  const k = 1.381e-23; // Boltzmann constant

  // Planck's law function (clamped exponent to avoid Infinity/NaN artifacts at extreme T/λ)
  const planckFunction = (wavelength: number, temperature: number) => {
    const lambda = wavelength * 1e-9;
    const exponent = (h * c) / (lambda * k * Math.max(temperature, 1));
    if (!Number.isFinite(exponent) || exponent > 700) return 0;
    const expMinusOne = Math.exp(exponent) - 1;
    if (expMinusOne <= 0) return 0;
    const numerator = 2 * h * c * c;
    const denominator = Math.pow(lambda, 5) * expMinusOne;
    const val = numerator / denominator;
    return Number.isFinite(val) && val > 0 ? val : 0;
  };

  // Wien's displacement law
  const wienDisplacement = useMemo(() => {
    return (2.898e-3 / temperatureKelvin) * 1e9;
  }, [temperatureKelvin]);

  // Get wavelength color function
  const getWavelengthColor = (wavelength: number) => {
    if (wavelength < 380 || wavelength > 750) return 'rgba(128, 128, 128, 0.5)';
    
    let r = 0, g = 0, b = 0;
    
    if (wavelength >= 380 && wavelength < 440) {
      r = -(wavelength - 440) / (440 - 380);
      g = 0;
      b = 1;
    } else if (wavelength >= 440 && wavelength < 490) {
      r = 0;
      g = (wavelength - 440) / (490 - 440);
      b = 1;
    } else if (wavelength >= 490 && wavelength < 510) {
      r = 0;
      g = 1;
      b = -(wavelength - 510) / (510 - 490);
    } else if (wavelength >= 510 && wavelength < 580) {
      r = (wavelength - 510) / (580 - 510);
      g = 1;
      b = 0;
    } else if (wavelength >= 580 && wavelength < 645) {
      r = 1;
      g = -(wavelength - 645) / (645 - 580);
      b = 0;
    } else if (wavelength >= 645 && wavelength <= 750) {
      r = 1;
      g = 0;
      b = 0;
    }

    return `rgba(${Math.round(r * 255)}, ${Math.round(g * 255)}, ${Math.round(b * 255)}, 0.8)`;
  };

  // Generate plot data
  const plotData = useMemo(() => {
    const data = [];
    const startWavelength = 100;
    const endWavelength = 3000;
    const steps = 300;
    const stepSize = (endWavelength - startWavelength) / steps;

    for (let i = 0; i <= steps; i++) {
      const wavelength = startWavelength + i * stepSize;
      const intensity = planckFunction(wavelength, temperatureKelvin);
      
      data.push({
        wavelength,
        intensity: intensity / 1e13,
        color: getWavelengthColor(wavelength)
      });
    }
    return data;
  }, [temperatureKelvin]);

  // Smooth temperature update (in Kelvin)
  const [tempDisplayValue, setTempDisplayValue] = useState(temperatureKelvin);
  const updateTimeoutRef = useRef<NodeJS.Timeout>();

  const handleTemperatureChange = (value: number[]) => {
    setTempDisplayValue(value[0]);
    
    if (updateTimeoutRef.current) {
      clearTimeout(updateTimeoutRef.current);
    }
    
    updateTimeoutRef.current = setTimeout(() => {
      setTemperatureKelvin(value[0]);
    }, 30);
  };

  // Calculation functions
  const calculateFrequency = (wavelength: number) => {
    return (c / (wavelength * 1e-9)) / 1e12; // in THz
  };

  const calculateEnergy = (wavelength: number) => {
    const frequency = c / (wavelength * 1e-9);
    return (h * frequency) / (1.602e-19); // in eV
  };

  const calculateWavelengthFromFreq = (frequency: number) => {
    return (c / (frequency * 1e12)) * 1e9; // in nm
  };

  const calculateWavelengthFromEnergy = (energy: number) => {
    const frequency = (energy * 1.602e-19) / h;
    return (c / frequency) * 1e9; // in nm
  };

  const getColorFromWavelength = (wavelength: number) => {
    if (wavelength < 380) return 'فوق بنفسجي';
    if (wavelength < 450) return 'بنفسجي';
    if (wavelength < 495) return 'أزرق';
    if (wavelength < 570) return 'أخضر';
    if (wavelength < 590) return 'أصفر';
    if (wavelength < 620) return 'برتقالي';
    if (wavelength < 750) return 'أحمر';
    return 'تحت أحمر';
  };

  const handleCalculateWavelength = () => {
    const wavelength = parseFloat(wavelengthInput);
    if (isNaN(wavelength) || wavelength <= 0) {
      setWavelengthError('يرجى إدخال طول موجي موجب أكبر من الصفر (بالنانومتر).');
      setFrequencyInput('');
      setEnergyInput('');
      return;
    }
    setWavelengthError(null);
    setFrequencyInput(calculateFrequency(wavelength).toFixed(4));
    setEnergyInput(calculateEnergy(wavelength).toFixed(4));
  };

  const handleCalculateEnergyLevel = () => {
    const parsed = Number(levelInput);
    if (!levelInput.trim() || !Number.isInteger(parsed) || parsed < 1 || parsed > 100) {
      setLevelError('يرجى إدخال عدد صحيح موجب لرقم المستوى الطاقي (من 1 إلى 100).');
      setLevelEnergyResult(null);
      setLevelTransitionWavelength(null);
      return;
    }
    setLevelError(null);
    const energyEv = -13.6 / (parsed * parsed);
    setLevelEnergyResult(`${energyEv.toFixed(3)} eV`);
    if (parsed === 1) {
      setLevelTransitionWavelength('المستوى الأرضي (لا يوجد انتقال إلى n=1)');
    } else {
      const deltaEEv = 13.6 * (1 - 1 / (parsed * parsed));
      const transitionNm = ((h * c) / (deltaEEv * 1.602e-19)) * 1e9;
      setLevelTransitionWavelength(`${transitionNm.toFixed(1)} nm`);
    }
  };

  // Star & light source examples (temperatures in Kelvin)
  const starExamples = [
    { name: 'الشمس', tempKelvin: 5778, icon: <Sun className="w-4 h-4" />, color: '#FFA500' },
    { name: 'سيريوس', tempKelvin: 9940, icon: <Star className="w-4 h-4" />, color: '#87CEEB' },
    { name: 'بيتلجوز', tempKelvin: 3500, icon: <Star className="w-4 h-4" />, color: '#FF4500' },
    { name: 'فيجا', tempKelvin: 9602, icon: <Star className="w-4 h-4" />, color: '#00BFFF' },
    { name: 'مصباح LED', tempKelvin: 6500, icon: <Lightbulb className="w-4 h-4" />, color: '#FFFFFF' },
    { name: 'شمعة', tempKelvin: 1800, icon: <Flame className="w-4 h-4" />, color: '#FF6347' }
  ];

  // Gemini AI Assistant
  const queryGeminiAPI = async (question: string) => {
    setIsLoadingResponse(true);
    try {
      // Goes through the ai-assistant edge function so the Gemini key stays on the server.
      const { data, error } = await supabase.functions.invoke('ai-assistant', {
        body: { prompt: `أنت مساعد ذكي متخصص في الفيزياء وإشعاع الجسم الأسود. أجب على السؤال التالي باللغة العربية بشكل علمي ومبسط: ${question}
                    
                    السياق الحالي:
                    - درجة الحرارة: ${temperatureKelvin.toFixed(0)} K (${temperatureCelsius.toFixed(1)} °C)
                    - طول موجة الذروة: ${wienDisplacement.toFixed(1)} نانومتر
                    `, useGemini: true },
      });

      if (!error && data?.response) {
        setAssistantResponse(data.response);
      } else {
        setAssistantResponse('عذراً، لم أتمكن من الحصول على إجابة. يرجى المحاولة مرة أخرى.');
      }
    } catch (error) {
      console.error('Error querying Gemini API:', error);
      setAssistantResponse('حدث خطأ في الاتصال بالمساعد الذكي. يرجى المحاولة لاحقاً.');
    } finally {
      setIsLoadingResponse(false);
    }
  };

  // Handle assistant movement
  const handleAssistantDrag = (event: any, info: any) => {
    setAssistantPosition({
      x: assistantPosition.x + info.delta.x,
      y: assistantPosition.y + info.delta.y
    });
  };

  // Handle smart guide movement
  const handleSmartGuideDrag = (event: any, info: any) => {
    setSmartGuidePosition({
      x: smartGuidePosition.x + info.delta.x,
      y: smartGuidePosition.y + info.delta.y
    });
  };

  useEffect(() => {
    return () => {
      if (updateTimeoutRef.current) {
        clearTimeout(updateTimeoutRef.current);
      }
    };
  }, []);

  return (
    <div
      data-preserve-dark
      className="min-h-screen"
      style={{
        background: 'linear-gradient(135deg, #0F172A 0%, #1E293B 48%, #1E3A5F 100%)',
        color: '#FFFFFF',
      }}
    >
      {/* Header */}
      <div
        data-preserve-dark
        className="backdrop-blur-sm"
        style={{
          background: 'linear-gradient(90deg, rgba(30, 41, 59, 0.92) 0%, rgba(30, 58, 95, 0.92) 100%)',
          borderBottom: '1px solid rgba(56, 189, 248, 0.35)',
        }}
      >
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <Button
              variant="ghost"
              onClick={() => { const isGJU = sessionStorage.getItem('gju_mode') === 'true'; navigate(isGJU ? '/gju-competition' : '/scientific-simulations'); }}
              className="hover:bg-sky-400/15"
              style={{ color: '#FFFFFF', border: '1px solid rgba(56, 189, 248, 0.35)' }}
            >
              <ArrowLeft className="w-5 h-5 mr-2" />
              {sessionStorage.getItem('gju_mode') === 'true' ? 'العودة لمستقبل التكنولوجيا' : 'العودة للمحاكاة'}
            </Button>
            <h1
              className="text-2xl md:text-3xl font-bold"
              style={{ color: '#FFFFFF', textShadow: '0 0 18px rgba(56, 189, 248, 0.45)' }}
            >
              محاكاة إشعاع الجسم الأسود المتطورة
            </h1>
            <div className="w-20" />
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-6">
        {/* Main Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList
            data-preserve-dark
            className="grid w-full grid-cols-2 sm:grid-cols-4 mb-6 p-1 rounded-xl gap-1"
            style={{
              backgroundColor: '#1E293B',
              border: '1px solid rgba(56, 189, 248, 0.45)',
            }}
          >
            <TabsTrigger
              value="graph"
              className="flex items-center gap-2 rounded-lg font-semibold"
              style={
                activeTab === 'graph'
                  ? { backgroundColor: '#0284C7', color: '#FFFFFF' }
                  : { backgroundColor: 'transparent', color: '#E2E8F0' }
              }
            >
              <Eye className="w-4 h-4" />
              التمثيل البياني
            </TabsTrigger>
            <TabsTrigger
              value="calculations"
              className="flex items-center gap-2 rounded-lg font-semibold"
              style={
                activeTab === 'calculations'
                  ? { backgroundColor: '#0284C7', color: '#FFFFFF' }
                  : { backgroundColor: 'transparent', color: '#E2E8F0' }
              }
            >
              <Calculator className="w-4 h-4" />
              الحسابات
            </TabsTrigger>
            <TabsTrigger
              value="assistant"
              className="flex items-center gap-2 rounded-lg font-semibold"
              style={
                activeTab === 'assistant'
                  ? { backgroundColor: '#0284C7', color: '#FFFFFF' }
                  : { backgroundColor: 'transparent', color: '#E2E8F0' }
              }
            >
              <MessageCircle className="w-4 h-4" />
              المساعد الذكي
            </TabsTrigger>
            <TabsTrigger
              value="quiz"
              className="flex items-center gap-2 rounded-lg font-semibold"
              style={
                activeTab === 'quiz'
                  ? { backgroundColor: '#0284C7', color: '#FFFFFF' }
                  : { backgroundColor: 'transparent', color: '#E2E8F0' }
              }
            >
              <Award className="w-4 h-4" />
              اختبار الفهم
            </TabsTrigger>
          </TabsList>

          {/* Graph Tab */}
          <TabsContent value="graph" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
              {/* Temperature Control */}
              <div className="lg:col-span-1 space-y-4">
                <Card
                  data-preserve-dark
                  className="backdrop-blur-md"
                  style={{
                    background: 'linear-gradient(180deg, #1E293B 0%, #24344D 100%)',
                    border: '1.5px solid rgba(56, 189, 248, 0.55)',
                    boxShadow: '0 8px 24px rgba(15, 23, 42, 0.25)',
                    color: '#FFFFFF',
                  }}
                >
                  <CardHeader>
                    <CardTitle className="flex items-center" style={{ color: '#7DD3FC' }}>
                      <Thermometer className="w-5 h-5 mr-2" style={{ color: '#38BDF8' }} />
                      التحكم في درجة الحرارة
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <Label className="font-medium" style={{ color: '#FFFFFF' }}>درجة الحرارة المطلقة (K)</Label>
                        <Badge
                          variant="outline"
                          className="font-mono font-bold"
                          style={{
                            color: '#FFFFFF',
                            borderColor: '#38BDF8',
                            backgroundColor: 'rgba(56, 189, 248, 0.2)',
                          }}
                        >
                          {tempDisplayValue} K
                        </Badge>
                      </div>
                      <Slider
                        value={[tempDisplayValue]}
                        onValueChange={handleTemperatureChange}
                        min={300}
                        max={10500}
                        step={10}
                        className="w-full"
                      />
                      <div className="flex justify-between text-xs font-mono" style={{ color: '#E2E8F0' }}>
                        <span>300 K</span>
                        <span>10500 K</span>
                      </div>
                    </div>

                    <div
                      className="p-4 rounded-xl space-y-3"
                      style={{
                        backgroundColor: 'rgba(30, 58, 95, 0.55)',
                        border: '1px solid rgba(56, 189, 248, 0.35)',
                      }}
                    >
                      <div className="flex justify-between text-sm">
                        <span style={{ color: '#CBD5E1' }}>درجة الحرارة (مئوية):</span>
                        <span className="font-mono font-semibold" style={{ color: '#FFFFFF' }}>{temperatureCelsius.toFixed(1)} °C</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span style={{ color: '#CBD5E1' }}>طول موجة الذروة:</span>
                        <span className="font-mono font-semibold" style={{ color: '#FFFFFF' }}>{wienDisplacement.toFixed(1)} nm</span>
                      </div>
                      <div className="flex justify-between text-sm gap-2">
                        <span style={{ color: '#CBD5E1' }}>الشدة الطيفية القصوى:</span>
                        <span className="font-mono font-semibold text-xs" style={{ color: '#FFFFFF' }} dir="ltr">
                          {(plotData.reduce((max, point) => Math.max(max, point.intensity), 0)).toFixed(2)} ×10¹³ W/(m³·sr)
                        </span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span style={{ color: '#CBD5E1' }}>منطقة الطيف:</span>
                        <span className="font-semibold" style={{ color: '#7DD3FC' }}>
                          {wienDisplacement < 380 ? 'فوق البنفسجي' : 
                           wienDisplacement > 750 ? 'تحت الأحمر' : 'مرئي'}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-3">
                      <Label style={{ color: '#FFFFFF' }}>إعدادات العرض</Label>
                      <div className="flex items-center space-x-2">
                        <input
                          type="checkbox"
                          id="showSpectrum"
                          checked={showVisibleSpectrum}
                          onChange={(e) => setShowVisibleSpectrum(e.target.checked)}
                          className="rounded accent-sky-400"
                        />
                        <Label htmlFor="showSpectrum" className="text-sm" style={{ color: '#F1F5F9' }}>
                          إظهار الطيف المرئي
                        </Label>
                      </div>
                    </div>

                    {/* Star Examples */}
                    <div className="space-y-3">
                      <Label style={{ color: '#FFFFFF' }}>أمثلة من النجوم والمصادر (بالكلفن)</Label>
                      <div className="grid grid-cols-2 gap-2">
                        {starExamples.map((star) => (
                          <Button
                            key={star.name}
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setTempDisplayValue(star.tempKelvin);
                              setTemperatureKelvin(star.tempKelvin);
                            }}
                            className="text-[11px] flex flex-col items-start justify-center gap-0.5 w-full h-auto py-1.5 px-2.5 overflow-hidden"
                            style={{
                              backgroundColor: 'rgba(30, 41, 59, 0.85)',
                              borderColor: star.color + '80',
                              color: '#FFFFFF',
                            }}
                          >
                            <span className="flex items-center gap-1 font-semibold truncate w-full" style={{ color: '#FFFFFF' }}>
                              <span className="shrink-0" style={{ color: star.color }}>{star.icon}</span>
                              <span className="truncate">{star.name}</span>
                            </span>
                            <span className="font-mono text-[10px]" style={{ color: '#7DD3FC' }}>{star.tempKelvin} K</span>
                          </Button>
                        ))}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Main Graph Area */}
              <div className="lg:col-span-3 space-y-4">
                <Card
                  data-preserve-dark
                  className="backdrop-blur-md overflow-hidden flex flex-col"
                  style={{
                    background: 'linear-gradient(180deg, #1E293B 0%, #24344D 100%)',
                    border: '1.5px solid #38BDF8',
                    boxShadow: '0 0 28px rgba(56, 189, 248, 0.22), inset 0 1px 0 rgba(125, 211, 252, 0.25)',
                    color: '#FFFFFF',
                  }}
                >
                  <CardHeader className="pb-3">
                    <CardTitle
                      className="flex flex-wrap items-center justify-between gap-2"
                      style={{ color: '#FFFFFF' }}
                    >
                      <span className="flex items-center gap-2" style={{ color: '#FFFFFF' }}>
                        <Eye className="w-5 h-5 shrink-0" style={{ color: '#38BDF8' }} />
                        منحنى بلانك للإشعاع
                      </span>
                      <Badge
                        variant="outline"
                        className="font-mono font-bold"
                        style={{
                          color: '#FFFFFF',
                          borderColor: '#38BDF8',
                          backgroundColor: 'rgba(56, 189, 248, 0.22)',
                        }}
                      >
                        T = {temperatureKelvin.toFixed(0)} K ({temperatureCelsius.toFixed(0)} °C)
                      </Badge>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-3 sm:p-5 pt-0 space-y-4">
                    {/* High-contrast luminous chart container (#1E293B + #38BDF8 glowing border, zero #000000 / rgba(0,0,0)) */}
                    <div
                      data-preserve-dark
                      className="w-full h-[340px] sm:h-[410px] lg:h-[460px] rounded-2xl p-3 sm:p-4 overflow-hidden"
                      style={{
                        background: 'linear-gradient(180deg, #1E293B 0%, #263854 55%, #1E293B 100%)',
                        border: '1.5px solid #38BDF8',
                        boxShadow: '0 0 22px rgba(56, 189, 248, 0.24), inset 0 0 20px rgba(56, 189, 248, 0.1)',
                      }}
                    >
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart
                          data={plotData}
                          margin={{ top: 28, right: 24, left: 16, bottom: 34 }}
                        >
                          <defs>
                            <linearGradient id="planckCurveFill" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="0%" stopColor="#34D399" stopOpacity={0.5} />
                              <stop offset="65%" stopColor="#38BDF8" stopOpacity={0.2} />
                              <stop offset="100%" stopColor="#38BDF8" stopOpacity={0.04} />
                            </linearGradient>
                            <linearGradient id="visibleSpectrumBand" x1="0" y1="0" x2="1" y2="0">
                              <stop offset="0%" stopColor="#7C3AED" stopOpacity={0.34} />
                              <stop offset="22%" stopColor="#3B82F6" stopOpacity={0.34} />
                              <stop offset="45%" stopColor="#22C55E" stopOpacity={0.34} />
                              <stop offset="68%" stopColor="#EAB308" stopOpacity={0.34} />
                              <stop offset="85%" stopColor="#F97316" stopOpacity={0.34} />
                              <stop offset="100%" stopColor="#EF4444" stopOpacity={0.34} />
                            </linearGradient>
                          </defs>

                          <CartesianGrid
                            strokeDasharray="3 3"
                            stroke="rgba(125, 211, 252, 0.24)"
                            vertical={true}
                          />

                          <XAxis
                            dataKey="wavelength"
                            type="number"
                            domain={[100, 3000]}
                            ticks={[100, 380, 750, 1200, 1800, 2400, 3000]}
                            stroke="#38BDF8"
                            tickLine={{ stroke: '#7DD3FC' }}
                            axisLine={{ stroke: '#38BDF8', strokeWidth: 1.5 }}
                            tick={{ fill: '#FFFFFF', fontSize: 12, fontWeight: 600 }}
                            label={{
                              value: 'الطول الموجي (نانومتر)',
                              position: 'insideBottom',
                              offset: -20,
                              style: { textAnchor: 'middle', fill: '#FFFFFF', fontSize: 13, fontWeight: 700 },
                            }}
                          />
                          <YAxis
                            domain={[0, 'auto']}
                            stroke="#38BDF8"
                            tickLine={{ stroke: '#7DD3FC' }}
                            axisLine={{ stroke: '#38BDF8', strokeWidth: 1.5 }}
                            tick={{ fill: '#FFFFFF', fontSize: 12, fontWeight: 600 }}
                            width={58}
                            label={{
                              value: 'الشدة الطيفية (×10¹³ W/m³·sr)',
                              angle: -90,
                              position: 'insideLeft',
                              offset: 6,
                              style: { textAnchor: 'middle', fill: '#FFFFFF', fontSize: 12, fontWeight: 700 },
                            }}
                          />

                          <Tooltip
                            cursor={{ stroke: '#38BDF8', strokeWidth: 1.5, strokeDasharray: '4 4' }}
                            contentStyle={{
                              backgroundColor: '#1E293B',
                              border: '1.5px solid #38BDF8',
                              borderRadius: '12px',
                              color: '#FFFFFF',
                              fontSize: '13px',
                              boxShadow: '0 8px 24px rgba(56, 189, 248, 0.28)',
                            }}
                            itemStyle={{ color: '#7DD3FC', fontWeight: 700 }}
                            labelStyle={{ color: '#FFFFFF', fontWeight: 700 }}
                            formatter={(value: number) => [`${Number(value).toFixed(3)} ×10¹³ W/(m³·sr)`, 'الشدة الطيفية']}
                            labelFormatter={(label) => `الطول الموجي: ${Math.round(Number(label))} nm`}
                          />

                          {/* True mathematically aligned visible spectrum band inside plot */}
                          {showVisibleSpectrum && (
                            <ReferenceArea
                              x1={380}
                              x2={750}
                              fill="url(#visibleSpectrumBand)"
                              stroke="#7DD3FC"
                              strokeOpacity={0.55}
                              strokeDasharray="3 3"
                              ifOverflow="hidden"
                            />
                          )}

                          {/* Peak wavelength indicator (only drawn inside visible X domain so no edge bleed) */}
                          {wienDisplacement >= 100 && wienDisplacement <= 3000 && (
                            <ReferenceLine
                              x={wienDisplacement}
                              stroke="#FDE047"
                              strokeWidth={2.5}
                              strokeDasharray="5 5"
                              label={{
                                value: `الذروة ${wienDisplacement.toFixed(0)} nm`,
                                position: 'top',
                                fill: '#FFFFFF',
                                fontSize: 12,
                                fontWeight: 700,
                              }}
                            />
                          )}

                          {/* Clean high-contrast Planck curve with luminous cyan-emerald gradient */}
                          <Area
                            type="monotone"
                            dataKey="intensity"
                            stroke="#34D399"
                            strokeWidth={3.5}
                            fill="url(#planckCurveFill)"
                            dot={false}
                            activeDot={{ r: 5.5, fill: '#38BDF8', stroke: '#FFFFFF', strokeWidth: 2 }}
                            isAnimationActive={false}
                            baseValue={0}
                          />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>

                    {/* High-contrast Bottom Legend & Visible Spectrum Bar (#1E293B + #38BDF8 + pure #FFFFFF text) */}
                    {showVisibleSpectrum && (
                      <div
                        data-preserve-dark
                        className="rounded-xl p-3.5 sm:p-4 space-y-2.5"
                        style={{
                          background: 'linear-gradient(135deg, #1E293B 0%, #263854 100%)',
                          border: '1.5px solid #38BDF8',
                          boxShadow: '0 0 16px rgba(56, 189, 248, 0.2)',
                        }}
                      >
                        <div
                          className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm font-semibold"
                          style={{ color: '#FFFFFF' }}
                        >
                          <span style={{ color: '#FFFFFF' }}>نطاق الطيف المرئي (380 – 750 نانومتر)</span>
                          <span
                            className="font-mono font-bold px-2.5 py-0.5 rounded-full"
                            style={{
                              backgroundColor: 'rgba(56, 189, 248, 0.22)',
                              border: '1px solid #38BDF8',
                              color: '#FFFFFF',
                            }}
                          >
                            ذروة فين: {wienDisplacement.toFixed(1)} nm ({getColorFromWavelength(wienDisplacement)})
                          </span>
                        </div>
                        <div
                          className="h-4 sm:h-5 w-full rounded-full overflow-hidden"
                          style={{
                            border: '1.5px solid #38BDF8',
                            boxShadow: '0 0 12px rgba(56, 189, 248, 0.28)',
                            background:
                              'linear-gradient(90deg, #7C3AED 0%, #4F46E5 14%, #2563EB 28%, #06B6D4 42%, #22C55E 56%, #EAB308 72%, #F97316 86%, #EF4444 100%)',
                          }}
                        />
                        <div
                          className="flex items-center justify-between text-xs font-mono font-semibold px-0.5"
                          style={{ color: '#FFFFFF' }}
                        >
                          <span style={{ color: '#FFFFFF' }}>380 nm (بنفسجي)</span>
                          <span className="hidden sm:inline" style={{ color: '#7DD3FC' }}>550 nm (أخضر)</span>
                          <span style={{ color: '#FFFFFF' }}>750 nm (أحمر)</span>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Physics Information */}
                <Card
                  data-preserve-dark
                  className="backdrop-blur-md"
                  style={{
                    background: 'linear-gradient(135deg, #1E293B 0%, #263854 100%)',
                    border: '1.5px solid rgba(56, 189, 248, 0.55)',
                    boxShadow: '0 0 16px rgba(56, 189, 248, 0.14)',
                    color: '#FFFFFF',
                  }}
                >
                  <CardContent className="p-4">
                    <h3 className="text-lg font-bold mb-3" style={{ color: '#38BDF8' }}>
                      معلومات فيزيائية مهمة
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                      <div
                        className="space-y-1.5 p-3 rounded-lg"
                        style={{
                          backgroundColor: 'rgba(30, 58, 95, 0.5)',
                          border: '1px solid rgba(56, 189, 248, 0.35)',
                        }}
                      >
                        <h4 className="font-bold" style={{ color: '#FFFFFF' }}>قانون بلانك:</h4>
                        <p className="font-mono" style={{ color: '#E0F2FE' }}>
                          I(λ,T) = (2hc²/λ⁵) × 1/(e^(hc/λkT) - 1)
                        </p>
                      </div>
                      <div
                        className="space-y-1.5 p-3 rounded-lg"
                        style={{
                          backgroundColor: 'rgba(30, 58, 95, 0.5)',
                          border: '1px solid rgba(56, 189, 248, 0.35)',
                        }}
                      >
                        <h4 className="font-bold" style={{ color: '#FFFFFF' }}>قانون فين:</h4>
                        <p className="font-mono" style={{ color: '#E0F2FE' }}>
                          λmax = 2.898×10⁻³ / T
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>

          {/* Calculations Tab */}
          <TabsContent value="calculations" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Wavelength Calculations */}
              <Card
                data-preserve-dark
                className="backdrop-blur-md"
                style={{
                  background: 'linear-gradient(180deg, #1E293B 0%, #24344D 100%)',
                  border: '1.5px solid rgba(56, 189, 248, 0.55)',
                  color: '#FFFFFF',
                }}
              >
                <CardHeader>
                  <CardTitle style={{ color: '#7DD3FC' }}>حسابات الطول الموجي</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="wavelength" style={{ color: '#FFFFFF' }}>طول الموجة (نانومتر)</Label>
                    <Input
                      id="wavelength"
                      type="number"
                      value={wavelengthInput}
                      onChange={(e) => setWavelengthInput(e.target.value)}
                      placeholder="أدخل طول الموجة..."
                      style={{
                        backgroundColor: '#1E293B',
                        borderColor: '#38BDF8',
                        color: '#FFFFFF',
                      }}
                    />
                  </div>
                  
                  <Button
                    onClick={handleCalculateWavelength}
                    className="w-full font-bold"
                    style={{ backgroundColor: '#0284C7', color: '#FFFFFF', border: '1px solid #38BDF8' }}
                  >
                    حساب التردد والطاقة
                  </Button>
                  {wavelengthError && (
                    <p className="text-xs text-red-300 bg-red-500/15 border border-red-400/40 rounded-lg px-3 py-2">
                      {wavelengthError}
                    </p>
                  )}
                  
                  <div
                    className="grid grid-cols-2 gap-4 p-4 rounded-xl"
                    style={{
                      backgroundColor: 'rgba(30, 58, 95, 0.5)',
                      border: '1px solid rgba(56, 189, 248, 0.35)',
                    }}
                  >
                    <div>
                      <Label style={{ color: '#E2E8F0' }}>التردد (تيراهرتز)</Label>
                      <div
                        className="font-mono text-lg p-2 rounded-lg mt-1 text-center font-bold"
                        style={{
                          backgroundColor: '#1E293B',
                          border: '1px solid #38BDF8',
                          color: '#FFFFFF',
                        }}
                      >
                        {frequencyInput || '—'}
                      </div>
                    </div>
                    <div>
                      <Label style={{ color: '#E2E8F0' }}>الطاقة (إلكترون فولت)</Label>
                      <div
                        className="font-mono text-lg p-2 rounded-lg mt-1 text-center font-bold"
                        style={{
                          backgroundColor: '#1E293B',
                          border: '1px solid #38BDF8',
                          color: '#FFFFFF',
                        }}
                      >
                        {energyInput || '—'}
                      </div>
                    </div>
                    
                    {wavelengthInput && !isNaN(parseFloat(wavelengthInput)) && (
                      <div className="col-span-2">
                        <Label style={{ color: '#E2E8F0' }}>اللون المقابل</Label>
                        <div
                          className="font-mono text-lg p-2 rounded-lg mt-1 text-center font-bold"
                          style={{
                            backgroundColor:
                              parseFloat(wavelengthInput) >= 380 && parseFloat(wavelengthInput) <= 750
                                ? getWavelengthColor(parseFloat(wavelengthInput))
                                : '#1E293B',
                            border: '1px solid #38BDF8',
                            color: '#FFFFFF',
                          }}
                        >
                          {getColorFromWavelength(parseFloat(wavelengthInput))}
                        </div>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Energy Level Calculations */}
              <Card
                data-preserve-dark
                className="backdrop-blur-md"
                style={{
                  background: 'linear-gradient(180deg, #1E293B 0%, #24344D 100%)',
                  border: '1.5px solid rgba(56, 189, 248, 0.55)',
                  color: '#FFFFFF',
                }}
              >
                <CardHeader>
                  <CardTitle style={{ color: '#6EE7B7' }}>حسابات مستويات الطاقة</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="level" style={{ color: '#FFFFFF' }}>رقم المستوى الطاقي (n)</Label>
                    <Input
                      id="level"
                      type="number"
                      value={levelInput}
                      onChange={(e) => setLevelInput(e.target.value)}
                      placeholder="أدخل رقم المستوى..."
                      style={{
                        backgroundColor: '#1E293B',
                        borderColor: '#38BDF8',
                        color: '#FFFFFF',
                      }}
                      min="1"
                      max="10"
                    />
                  </div>
                  
                  <Button
                    onClick={handleCalculateEnergyLevel}
                    className="w-full font-bold"
                    style={{ backgroundColor: '#059669', color: '#FFFFFF', border: '1px solid #34D399' }}
                  >
                    حساب طاقة المستوى
                  </Button>
                  {levelError && (
                    <p className="text-xs text-red-300 bg-red-500/15 border border-red-400/40 rounded-lg px-3 py-2">
                      {levelError}
                    </p>
                  )}
                  
                  <div
                    className="space-y-4 p-4 rounded-xl"
                    style={{
                      backgroundColor: 'rgba(30, 58, 95, 0.5)',
                      border: '1px solid rgba(56, 189, 248, 0.35)',
                    }}
                  >
                    <div>
                      <Label style={{ color: '#E2E8F0' }}>طاقة المستوى (إلكترون فولت)</Label>
                      <div
                        className="font-mono text-lg p-2 rounded-lg mt-1 text-center font-bold"
                        style={{
                          backgroundColor: '#1E293B',
                          border: '1px solid #38BDF8',
                          color: '#FFFFFF',
                        }}
                      >
                        {levelEnergyResult ?? '—'}
                      </div>
                    </div>
                    
                    <div>
                      <Label style={{ color: '#E2E8F0' }}>الطول الموجي للانتقال إلى المستوى n=1 (نانومتر)</Label>
                      <div
                        className="font-mono text-lg p-2 rounded-lg mt-1 text-center font-bold"
                        style={{
                          backgroundColor: '#1E293B',
                          border: '1px solid #38BDF8',
                          color: '#FFFFFF',
                        }}
                      >
                        {levelTransitionWavelength ?? '—'}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Applications */}
              <Card
                data-preserve-dark
                className="backdrop-blur-md lg:col-span-2"
                style={{
                  background: 'linear-gradient(180deg, #1E293B 0%, #24344D 100%)',
                  border: '1.5px solid rgba(56, 189, 248, 0.55)',
                  color: '#FFFFFF',
                }}
              >
                <CardHeader>
                  <CardTitle style={{ color: '#7DD3FC' }}>تطبيقات إشعاع الجسم الأسود</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div
                      className="p-4 rounded-xl"
                      style={{
                        backgroundColor: 'rgba(30, 58, 95, 0.5)',
                        border: '1px solid rgba(56, 189, 248, 0.35)',
                      }}
                    >
                      <h4 className="font-bold mb-2 flex items-center" style={{ color: '#FFFFFF' }}>
                        <Star className="w-5 h-5 mr-2 text-yellow-300" />
                        الفلك والنجوم
                      </h4>
                      <p className="text-sm" style={{ color: '#E2E8F0' }}>يستخدم لتحديد درجة حرارة النجوم وتصنيفها بناءً على لون وشدة الإشعاع.</p>
                    </div>
                    
                    <div
                      className="p-4 rounded-xl"
                      style={{
                        backgroundColor: 'rgba(30, 58, 95, 0.5)',
                        border: '1px solid rgba(56, 189, 248, 0.35)',
                      }}
                    >
                      <h4 className="font-bold mb-2 flex items-center" style={{ color: '#FFFFFF' }}>
                        <Thermometer className="w-5 h-5 mr-2 text-red-300" />
                        قياس درجات الحرارة
                      </h4>
                      <p className="text-sm" style={{ color: '#E2E8F0' }}>موازين حرارة بالأشعة تحت الحمراء تعتمد على مبادئ إشعاع الجسم الأسود.</p>
                    </div>
                    
                    <div
                      className="p-4 rounded-xl"
                      style={{
                        backgroundColor: 'rgba(30, 58, 95, 0.5)',
                        border: '1px solid rgba(56, 189, 248, 0.35)',
                      }}
                    >
                      <h4 className="font-bold mb-2 flex items-center" style={{ color: '#FFFFFF' }}>
                        <Lightbulb className="w-5 h-5 mr-2 text-yellow-300" />
                        الإضاءة والتصوير
                      </h4>
                      <p className="text-sm" style={{ color: '#E2E8F0' }}>تصميم مصادر الإضاءة والكاميرات الحرارية يعتمد على فهم خصائص إشعاع الجسم الأسود.</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Assistant Tab */}
          <TabsContent value="assistant" className="space-y-6">
            <Card
              data-preserve-dark
              className="backdrop-blur-md"
              style={{
                background: 'linear-gradient(180deg, #1E293B 0%, #24344D 100%)',
                border: '1.5px solid #38BDF8',
                color: '#FFFFFF',
              }}
            >
              <CardHeader>
                <CardTitle className="flex items-center" style={{ color: '#7DD3FC' }}>
                  <MessageCircle className="w-5 h-5 mr-2" style={{ color: '#38BDF8' }} />
                  المساعد الذكي للفيزياء
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div
                  className="p-4 rounded-xl"
                  style={{
                    backgroundColor: 'rgba(30, 58, 95, 0.55)',
                    border: '1px solid rgba(56, 189, 248, 0.35)',
                  }}
                >
                  <p style={{ color: '#FFFFFF' }}>
                    اسأل أي سؤال عن إشعاع الجسم الأسود، قانون بلانك، قانون فين، أو أي مفهوم فيزيائي متعلق بالإشعاع الحراري والكهرومغناطيسي.
                  </p>
                </div>

                <div className="flex gap-2">
                  <Input
                    value={assistantQuery}
                    onChange={(e) => setAssistantQuery(e.target.value)}
                    placeholder="اسأل عن إشعاع الجسم الأسود..."
                    className="flex-1"
                    style={{
                      backgroundColor: '#1E293B',
                      borderColor: '#38BDF8',
                      color: '#FFFFFF',
                    }}
                    onKeyPress={(e) => {
                      if (e.key === 'Enter' && assistantQuery.trim()) {
                        queryGeminiAPI(assistantQuery);
                      }
                    }}
                  />
                  <Button
                    onClick={() => assistantQuery.trim() && queryGeminiAPI(assistantQuery)}
                    disabled={isLoadingResponse || !assistantQuery.trim()}
                    className="font-bold"
                    style={{ backgroundColor: '#0284C7', color: '#FFFFFF', border: '1px solid #38BDF8' }}
                  >
                    {isLoadingResponse ? '...' : 'سؤال'}
                  </Button>
                </div>
                
                {assistantResponse && (
                  <div
                    className="p-5 rounded-xl max-h-96 overflow-y-auto"
                    style={{
                      backgroundColor: 'rgba(30, 58, 95, 0.6)',
                      border: '1px solid rgba(56, 189, 248, 0.4)',
                    }}
                  >
                    <p className="leading-relaxed whitespace-pre-wrap" style={{ color: '#FFFFFF' }}>
                      {assistantResponse}
                    </p>
                  </div>
                )}
                
                {!assistantResponse && !isLoadingResponse && (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                    {[
                      'ما هو إشعاع الجسم الأسود؟',
                      'اشرح قانون فين',
                      'ما العلاقة بين درجة الحرارة واللون؟',
                      'كيف يتم استخدام إشعاع الجسم الأسود في الفلك؟',
                      'كيف أفسر منحنى بلانك؟',
                      'لماذا ظهور الطيف المستمر مهم في فيزياء الكم؟'
                    ].map((question, index) => (
                      <Button
                        key={index}
                        variant="outline"
                        className="text-xs justify-start text-left"
                        style={{
                          backgroundColor: 'rgba(30, 58, 95, 0.5)',
                          borderColor: 'rgba(56, 189, 248, 0.45)',
                          color: '#FFFFFF',
                        }}
                        onClick={() => {
                          setAssistantQuery(question);
                          queryGeminiAPI(question);
                        }}
                      >
                        {question}
                      </Button>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
          {/* Quiz Tab */}
          <TabsContent value="quiz" className="space-y-6">
            <QuizSection
              questions={BLACKBODY_QUIZ_QUESTIONS}
              title="اختبر معلوماتك – اختبار الفهم"
              roundSize={BLACKBODY_QUIZ_QUESTIONS.length}
            />
          </TabsContent>
        </Tabs>
      </div>

      {/* Draggable Smart Guide Icon */}
      {showSmartGuide && (
        <motion.div
          drag
          dragMomentum={false}
          onDrag={handleSmartGuideDrag}
          style={{
            position: 'fixed',
            left: smartGuidePosition.x,
            top: smartGuidePosition.y,
            zIndex: 1000
          }}
          className="cursor-move"
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.95 }}
        >
          <motion.div
            className="w-12 h-12 rounded-full flex items-center justify-center shadow-lg"
            style={{
              background: 'linear-gradient(135deg, #0284C7 0%, #7C3AED 100%)',
              border: '2px solid #38BDF8',
            }}
            onClick={() => setShowAssistant(true)}
            animate={{ boxShadow: ['0 0 0 rgba(56, 189, 248, 0.45)', '0 0 20px rgba(56, 189, 248, 0.85)', '0 0 0 rgba(56, 189, 248, 0.45)'] }}
            transition={{ duration: 2, repeat: Infinity }}
          >
            <MessageCircle className="w-6 h-6" style={{ color: '#FFFFFF' }} />
          </motion.div>
        </motion.div>
      )}

      {/* Draggable AI Assistant */}
      {showAssistant && (
        <motion.div
          drag
          dragMomentum={false}
          onDrag={handleAssistantDrag}
          style={{
            position: 'fixed',
            left: assistantPosition.x,
            top: assistantPosition.y,
            zIndex: 1000
          }}
          className="w-96 max-w-[90vw]"
          whileDrag={{ scale: 1.05 }}
        >
          <Card
            data-preserve-dark
            className="backdrop-blur-md shadow-2xl"
            style={{
              background: 'linear-gradient(180deg, #1E293B 0%, #24344D 100%)',
              border: '1.5px solid #38BDF8',
              color: '#FFFFFF',
            }}
          >
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center text-sm" style={{ color: '#7DD3FC' }}>
                  <MessageCircle className="w-4 h-4 mr-2" style={{ color: '#38BDF8' }} />
                  المساعد الذكي للفيزياء
                </CardTitle>
                <div className="flex items-center gap-2">
                  <Move className="w-4 h-4 cursor-move" style={{ color: '#CBD5E1' }} />
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowAssistant(false)}
                    className="p-1"
                    style={{ color: '#E2E8F0' }}
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex gap-2">
                <Input
                  value={assistantQuery}
                  onChange={(e) => setAssistantQuery(e.target.value)}
                  placeholder="اسأل عن إشعاع الجسم الأسود..."
                  className="flex-1"
                  style={{
                    backgroundColor: '#1E293B',
                    borderColor: '#38BDF8',
                    color: '#FFFFFF',
                  }}
                  onKeyPress={(e) => {
                    if (e.key === 'Enter' && assistantQuery.trim()) {
                      queryGeminiAPI(assistantQuery);
                    }
                  }}
                />
                <Button
                  onClick={() => assistantQuery.trim() && queryGeminiAPI(assistantQuery)}
                  disabled={isLoadingResponse || !assistantQuery.trim()}
                  size="sm"
                  style={{ backgroundColor: '#0284C7', color: '#FFFFFF', border: '1px solid #38BDF8' }}
                >
                  {isLoadingResponse ? '...' : 'سؤال'}
                </Button>
              </div>
              
              {assistantResponse && (
                <div
                  className="p-3 rounded-lg max-h-64 overflow-y-auto"
                  style={{
                    backgroundColor: 'rgba(30, 58, 95, 0.55)',
                    border: '1px solid rgba(56, 189, 248, 0.4)',
                  }}
                >
                  <p className="text-sm leading-relaxed whitespace-pre-wrap" style={{ color: '#FFFFFF' }}>
                    {assistantResponse}
                  </p>
                </div>
              )}
              
              {!assistantResponse && !isLoadingResponse && (
                <div className="text-center text-sm" style={{ color: '#CBD5E1' }}>
                  مرحباً! اسألني أي سؤال عن إشعاع الجسم الأسود والفيزياء
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      )}
    </div>
  );
};

export default BlackbodyRadiationSimulation;
