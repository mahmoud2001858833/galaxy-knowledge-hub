import React, { useState, useRef, useMemo, useEffect, Component, ReactNode } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Html } from '@react-three/drei';
import * as THREE from 'three';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft, Heart, Wind, Brain, Utensils, Activity, Play, Pause, RotateCcw,
  Volume2, VolumeX, Layers, Eye
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Badge } from '@/components/ui/badge';
import StarField from '@/components/StarField';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { labSound } from '@/utils/labAudio';
import { CyberLabHUD, HUDMetric } from '@/components/simulations/CyberLabHUD';
import { LiveAILabCoPilot } from '@/components/simulations/LiveAILabCoPilot';
import { CinematicCameraController, CameraPreset } from '@/components/simulations/CinematicCameraController';
import { LabChallengeEngine, ChallengeDef } from '@/components/simulations/LabChallengeEngine';
import QuizSection from '@/components/simulations/QuizSection';
import { SimQualityGate, useSimQuality } from '@/components/sim3d/SimQualityGate';

type BodySystemType = 'circulatory' | 'respiratory' | 'nervous' | 'digestive';

/* ─────────────────────────────────────────────────────────────
   ERROR BOUNDARY FOR WEBGL / 3D CANVAS FAILURES
   ───────────────────────────────────────────────────────────── */
interface WebGLErrorBoundaryProps {
  fallback: ReactNode;
  children: ReactNode;
}

interface WebGLErrorBoundaryState {
  hasError: boolean;
}

class WebGLErrorBoundary extends Component<WebGLErrorBoundaryProps, WebGLErrorBoundaryState> {
  constructor(props: WebGLErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): WebGLErrorBoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

/* ─────────────────────────────────────────────────────────────
   COMPREHENSIVE 24-QUESTION QUIZ BANK (8 HUMAN BODY SYSTEMS)
   ───────────────────────────────────────────────────────────── */
const HUMAN_BODY_QUIZ_QUESTIONS = [
  // 1. الجهاز الدوري والقلب والأوعية الدموية (Circulatory)
  {
    question: 'ما المعادلة الصحيحة لحساب النتاج القلبي (Cardiac Output)؟',
    options: [
      'معدل ضربات القلب × حجم الضربة',
      'معدل ضربات القلب ÷ حجم الضربة',
      'ضغط الدم الانقباضي + ضغط الدم الانبساطي',
      'حجم المد التنفسي × معدل ضربات القلب',
    ],
    correctIndex: 0,
    explanation: 'النتاج القلبي يساوي حاصل ضرب معدل نبضات القلب (BPM) في حجم الضربة (Stroke Volume)، ويُقاس عادةً باللتر في الدقيقة (المعدل الطبيعي نحو 5 لتر/دقيقة).',
  },
  {
    question: 'أي حجرة في القلب تضخ الدم المؤكسج مباشرة إلى الشريان الأبهر (الأورطي) لتوزيعه على أنحاء الجسم؟',
    options: [
      'البطين الأيسر',
      'البطين الأيمن',
      'الأذين الأيسر',
      'الأذين الأيمن',
    ],
    correctIndex: 0,
    explanation: 'البطين الأيسر يمتلك جداراً عضلياً سميكاً لتمكينه من ضخ الدم المؤكسج بضغط عالٍ عبر الشريان الأبهر إلى الدورة الدموية الكبرى.',
  },
  {
    question: 'ما وظيفة الصمامات داخل القلب والأوردة؟',
    options: [
      'منع ارتجاع الدم وضمان تدفقه في اتجاه واحد فقط',
      'إنتاج خلايا الدم الحمراء',
      'تبادل غازي الأكسجين وثاني أكسيد الكربون',
      'رفع درجة حرارة الدم',
    ],
    correctIndex: 0,
    explanation: 'تعمل الصمامات القلبية والوريدية كبوابات أحادية الاتجاه تمنع تدفق الدم عكسياً وتحافظ على كفاءة الدورة الدموية.',
  },

  // 2. الجهاز التنفسي والرئتين وتبادل الغازات (Respiratory)
  {
    question: 'أين يحدث تبادل الغازات الفعلي بين الهواء والدم داخل الرئتين؟',
    options: [
      'الحويصلات الهوائية (الأسناخ الرئوية)',
      'القصبة الهوائية',
      'الحنجرة',
      'الشعيبات الهوائية الرئيسية فقط',
    ],
    correctIndex: 0,
    explanation: 'تتميز الحويصلات الهوائية بجدران رقيقة جداً وشبكة كثيفة من الشعيرات الدموية، مما يسمح بانتشار الأكسجين إلى الدم وثاني أكسيد الكربون إلى الهواء.',
  },
  {
    question: 'ماذا يحدث لعضلة الحجاب الحاجز أثناء عملية الشهيق؟',
    options: [
      'تنقبض وتتحرك إلى الأسفل فيتسع التجويف الصدري',
      'تنبسط وترتفع إلى الأعلى فيضيق التجويف الصدري',
      'تتوقف عن الحركة تماماً',
      'تضغط مباشرة على القصبة الهوائية لإغلاقها',
    ],
    correctIndex: 0,
    explanation: 'عند الشهيق ينقبض الحجاب الحاجز ويهبط للأسفل مما يزيد حجم التجويف الصدري ويقلل الضغط داخل الرئتين فيندفع الهواء إليهما.',
  },
  {
    question: 'ماذا يُقصد بالتهوية الدقيقة (Minute Ventilation)؟',
    options: [
      'معدل التنفس × حجم المد التنفسي (حجم الهواء الداخل للرئتين في الدقيقة)',
      'أقصى حجم هواء يمكن إخراجه بعد شهيق عميق',
      'نسبة الهيموغلوبين في الدم',
      'عدد ضربات القلب أثناء التنفس',
    ],
    correctIndex: 0,
    explanation: 'التهوية الدقيقة تساوي حاصل ضرب معدل التنفس (نفس/دقيقة) في حجم المد (Tidal Volume)، وتقيس إجمالي الهواء المتجدد في الرئتين كل دقيقة.',
  },

  // 3. الجهاز العصبي والدماغ والأعصاب (Nervous)
  {
    question: 'ما دور الغمد المياليني (Myelin Sheath) المحيط بمحاور الخلايا العصبية؟',
    options: [
      'عزل المحور وتسريع انتقال السيالات العصبية عبر النقل القفزي',
      'إنتاج الهرمونات الهضمية',
      'تخزين الأكسجين للعضلات',
      'إبطاء الإشارات العصبية لمنع وصولها إلى الدماغ',
    ],
    correctIndex: 0,
    explanation: 'يعمل الغمد المياليني كعازل كهربائي يسمح للسيال العصبي بالقفز بين عقد رانفييه (Saltatory Conduction)، مما يزيد سرعة التوصيل العصبي بشكل كبير.',
  },
  {
    question: 'أي جزء من الدماغ يُعد المسؤول الرئيسي عن التوازن وتنسيق الحركات الدقيقة؟',
    options: [
      'المخيخ (Cerebellum)',
      'النخاع المستطيل فقط',
      'الحبل الشوكي',
      'الغدة النخامية',
    ],
    correctIndex: 0,
    explanation: 'ينسق المخيخ التقلصات العضلية ويحافظ على وضعية الجسم وتوازنه ودقة الحركات الإرادية.',
  },
  {
    question: 'كيف تنتقل الإشارة العصبية عبر التشابك العصبي (Synapse) بين خليتين عصبيتين؟',
    options: [
      'عن طريق إطلاق نواقل عصبية كيميائية ترتبط بمستقبلات الخلية المجاورة',
      'عن طريق تدفق خلايا الدم الحمراء بين الخليتين',
      'عن طريق انقباض الألياف العضلية',
      'عن طريق إفراز حمض الهيدروكلوريك',
    ],
    correctIndex: 0,
    explanation: 'عند وصول جهد الفعل إلى نهاية المحور تُفرز نواقل عصبية (مثل الأسيتيل كولين أو الدوبامين) تعبر الشق التشابكي وتستثير أو تثبط الخلية التالية.',
  },

  // 4. الجهاز الهضمي وأعضاء الهضم والامتصاص (Digestive)
  {
    question: 'لماذا تُعد البيئة شديدة الحموضة في المعدة (pH نحو 1.5 - 2.0) ضرورية للهضم؟',
    options: [
      'لتنشيط إنزيم الببسين الهاضم للبروتينات وقتل معظم البكتيريا الداخلة مع الطعام',
      'لهضم الدهون بشكل كامل داخل المعدة',
      'لتحويل النشويات إلى سكريات أحادية داخل المعدة',
      'لمنع امتصاص الماء في الأمعاء الغليظة',
    ],
    correctIndex: 0,
    explanation: 'يحوّل حمض الهيدروكلوريك (HCl) الببسينوجين غير النشط إلى إنزيم الببسين النشط لهضم البروتينات، كما يشكل حاجزاً دفاعياً ضد الميكروبات.',
  },
  {
    question: 'ما العضو الرئيسي المسؤول عن امتصاص معظم العناصر الغذائية المهضومة إلى الدم؟',
    options: [
      'الأمعاء الدقيقة عبر الخملات المعوية',
      'المريء',
      'المعدة',
      'المرارة',
    ],
    correctIndex: 0,
    explanation: 'تحتوي الأمعاء الدقيقة على ملايين الخملات والزغيبات الدقيقة التي تضاعف مساحة السطح لامتصاص السكريات والأحماض الأمينية والفيتامينات بكفاءة عالية.',
  },
  {
    question: 'ما الوظيفة الأساسية للعصارة الصفراوية التي يفرزها الكبد؟',
    options: [
      'استحلاب الدهون وتفتيتها إلى قطيرات صغيرة ليسهل هضمها بالإنزيمات',
      'هضم البروتينات إلى أحماض أمينية مباشرة',
      'إنتاج الأنسولين لتنظيم سكر الدم',
      'ضخ الطعام من الفم إلى المريء',
    ],
    correctIndex: 0,
    explanation: 'تُفرز العصارة الصفراوية من الكبد وتُخزن في المرارة، وتعمل على استحلاب الدهون في الأمعاء الدقيقة لزيادة مساحة سطحها أمام إنزيم الليباز.',
  },

  // 5. الجهاز العضلي والهيكلي والحركة (Musculoskeletal)
  {
    question: 'كيف تعمل العضلات الهيكلية المتضادة (مثل العضلة ذات الرأسين وثلاثية الرؤوس في الذراع) لإنتاج الحركة؟',
    options: [
      'تنقبض إحدى العضلتين بينما تنبسط الأخرى في الوقت نفسه',
      'تنقبض كلتا العضلتين معاً دائماً',
      'تدفع العضلات العظام بدلاً من سحبها',
      'تتحرك العظام تلقائياً دون مساعدة العضلات',
    ],
    correctIndex: 0,
    explanation: 'العضلات قادرة على السحب (الانقباض) فقط ولا تستطيع الدفع، لذلك تعمل في أزواج متضادة بحيث تنقبض إحداهما وتنبسط المقابلة لها.',
  },
  {
    question: 'ما النسيج الذي يربط العضلات بالعظام لنقل قوة الانقباض وإحداث الحركة؟',
    options: [
      'الأوتار (Tendons)',
      'الأربطة (Ligaments)',
      'الغضاريف الهلالية فقط',
      'النخاع العظمي الأصفر',
    ],
    correctIndex: 0,
    explanation: 'الأوتار هي ألياف ضامة قوية تربط العضلات بالعظام، بينما تربط الأربطة العظام ببعضها عند المفاصل.',
  },
  {
    question: 'ما الدور المهم الذي يؤديه نخاع العظم الأحمر في الجهاز الهيكلي؟',
    options: [
      'إنتاج خلايا الدم الحمراء والبيضاء والصفائح الدموية',
      'إفراز الإنزيمات الهاضمة',
      'توليد السيالات العصبية الحسية',
      'ترشيح البول من الدم',
    ],
    correctIndex: 0,
    explanation: 'يُعد نخاع العظم الأحمر المصنع الرئيسي لخلايا الدم (Hematopoiesis) داخل العظام المسطحة ونهايات العظام الطويلة.',
  },

  // 6. الجهاز البولي ووظائف الكليتين (Urinary)
  {
    question: 'ما الوحدة الوظيفية الأساسية المسؤولة عن ترشيح الدم وتكوين البول داخل الكلية؟',
    options: [
      'النفرون (الوحدة الأنبوبية الكلوية)',
      'الحويصلة الهوائية',
      'الخلية العصبية',
      'الخملة المعوية',
    ],
    correctIndex: 0,
    explanation: 'تحتوي كل كلية على نحو مليون نفرون، يقوم كل منها بترشيح الدم وإعادة امتصاص الماء والمواد المفيدة وإخراج الفضلات النيتروجينية كالبولينا.',
  },
  {
    question: 'ما الوظيفة التنظيمية المهمة للكليتين إلى جانب التخلص من الفضلات؟',
    options: [
      'تنظيم توازن الماء والأملاح وضغط الدم ودرجة حموضة الدم',
      'هضم الكربوهيدرات المعقدة',
      'تبادل الغازات مع الهواء الخارجي',
      'تخزين الجليكوجين وإفراز الصفراء',
    ],
    correctIndex: 0,
    explanation: 'تحافظ الكليتان على الاتزان الداخلي (Homeostasis) عبر ضبط حجم السوائل والأيونات وإفراز هرمونات منظمة مثل الرينين والإريثروبويتين.',
  },
  {
    question: 'ما المسار الصحيح للبول من مكان تكوينه حتى خروجه من الجسم؟',
    options: [
      'الكليتان ← الحالبان ← المثانة البولية ← الإحليل',
      'المثانة البولية ← الحالبان ← الكليتان ← الإحليل',
      'الكليتان ← الإحليل ← المثانة البولية ← الحالبان',
      'الحالبان ← الكليتان ← الإحليل ← المثانة البولية',
    ],
    correctIndex: 0,
    explanation: 'يتكوّن البول في الكليتين، ثم ينتقل عبر الحالبين ليُخزّن مؤقتاً في المثانة البولية قبل خروجه عبر الإحليل.',
  },

  // 7. جهاز الغدد الصماء والهرمونات (Endocrine)
  {
    question: 'ما الهرمون الذي يفرزه البنكرياس لخفض مستوى الجلوكوز في الدم بعد تناول الطعام؟',
    options: [
      'الأنسولين (Insulin)',
      'الجلوكاجون (Glucagon)',
      'الأدرينالين (Adrenaline)',
      'الثايروكسين (Thyroxine)',
    ],
    correctIndex: 0,
    explanation: 'يحفّز الأنسولين خلايا الجسم على امتصاص الجلوكوز من الدم وتخزين الفائض في الكبد والعضلات على هيئة جليكوجين.',
  },
  {
    question: 'لماذا تُلقّب الغدة النخامية أحياناً بـ «سيدة الغدد الصماء»؟',
    options: [
      'لأنها تفرز هرمونات تنظم عمل العديد من الغدد الصماء الأخرى في الجسم',
      'لأنها أكبر غدة في الجسم من حيث الوزن',
      'لأنها تفرز العصارة المعدية',
      'لأنها تضخ الدم في الشرايين',
    ],
    correctIndex: 0,
    explanation: 'تفرز الغدة النخامية هرمونات منبهة تتحكم في الغدة الدرقية والغدتين الكظريتين والغدد التناسلية، وتعمل تحت إشراف تحت المهاد (Hypothalamus).',
  },
  {
    question: 'كيف تنتقل الهرمونات من الغدد الصماء إلى الأعضاء الهدف في الجسم؟',
    options: [
      'تُفرز مباشرة في مجرى الدم وتنتقل عبر الدورة الدموية',
      'تنتقل عبر قنوات خاصة إلى سطح الجلد فقط',
      'تنتقل عبر القصبة الهوائية مع الهواء',
      'تنتقل عبر القناة الهضمية مع الطعام',
    ],
    correctIndex: 0,
    explanation: 'تُسمى الغدد الصماء بهذا الاسم لأنها عديمة القنوات، فتفرز هرموناتها مباشرة في الدم لتصل إلى الخلايا التي تحمل مستقبلاتها الخاصة.',
  },

  // 8. الجهاز المناعي واللمفاوي (Immune & Lymphatic)
  {
    question: 'ما الدور الأساسي للخلايا اللمفاوية البائية (B-cells) في الاستجابة المناعية؟',
    options: [
      'إنتاج الأجسام المضادة (Antibodies) المتخصصة لمهاجمة مسببات الأمراض',
      'نقل الأكسجين إلى الأنسجة',
      'تحفيز انقباض العضلة القلبية',
      'إفراز حمض المعدة',
    ],
    correctIndex: 0,
    explanation: 'عند تنشيط الخلايا البائية تتمايز إلى خلايا بلازمية تفرز أجساماً مضادة ترتبط بمستضدات الميكروبات وتساعد على تحييدها وتدميرها.',
  },
  {
    question: 'ما وظيفة العقد اللمفاوية المنتشرة على طول الأوعية اللمفاوية؟',
    options: [
      'ترشيح السائل اللمفاوي واحتجاز الميكروبات وتنشيط الخلايا المناعية',
      'إنتاج خلايا الدم الحمراء فقط',
      'هضم الدهون والبروتينات',
      'تنظيم معدل التنفس الإرادي',
    ],
    correctIndex: 0,
    explanation: 'تعمل العقد اللمفاوية كمحطات تفتيش مناعية تحتوي على خلايا لمفاوية وبلعمية تلتقط مسببات الأمراض وتطلق الاستجابة المناعية.',
  },
  {
    question: 'كيف تساعد اللقاحات (Vaccines) الجهاز المناعي على الوقاية من الأمراض؟',
    options: [
      'تُدرّب الجهاز المناعي على تكوين خلايا ذاكرة مناعية ضد الميكروب دون التسبب بالمرض الشديد',
      'تستبدل خلايا الدم الحمراء بخلايا بيضاء',
      'تمنع الجهاز العصبي من الشعور بالألم فقط',
      'تزيد حموضة الدم لقتل الفيروسات',
    ],
    correctIndex: 0,
    explanation: 'يُحفّز اللقاح إنتاج خلايا ذاكرة مناعية تستجيب بسرعة وكفاءة عالية عند التعرض الفعلي لمسبب المرض لاحقاً.',
  },
];

/* ─────────────────────────────────────────────────────────────
   3D SCENE: CIRCULATORY SYSTEM (BEATING 3D HEART & BLOOD FLOW)
   ───────────────────────────────────────────────────────────── */
interface CirculatorySceneProps {
  heartRate: number;
  strokeVolume: number;
  isPlaying: boolean;
  cameraPreset: CameraPreset;
  particleCount: number;
}

function CirculatoryScene3D({ heartRate, strokeVolume, isPlaying, particleCount }: CirculatorySceneProps) {
  const heartGroupRef = useRef<THREE.Group>(null);
  const bloodParticlesRef = useRef<THREE.Points>(null);
  const beatPhaseRef = useRef(0);
  const flowPhaseRef = useRef(0);

  const { positions, colors } = useMemo(() => {
    const pos = new Float32Array(particleCount * 3);
    const col = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      const t = (i / particleCount) * Math.PI * 2;
      pos[i * 3] = Math.sin(t) * 2.2;
      pos[i * 3 + 1] = Math.sin(t * 2) * 1.5;
      pos[i * 3 + 2] = Math.cos(t) * 0.8;

      if (Math.sin(t) > 0) {
        col[i * 3] = 0.95; col[i * 3 + 1] = 0.15; col[i * 3 + 2] = 0.2;
      } else {
        col[i * 3] = 0.2; col[i * 3 + 1] = 0.45; col[i * 3 + 2] = 0.95;
      }
    }
    return { positions: pos, colors: col };
  }, [particleCount]);

  useFrame((_, delta) => {
    if (!isPlaying) return;
    const clampedDelta = Math.min(delta, 0.05);
    const pulseFreq = (heartRate / 60) * Math.PI * 2;
    const svRatio = strokeVolume / 70;

    beatPhaseRef.current += clampedDelta * pulseFreq;
    flowPhaseRef.current += clampedDelta * (heartRate / 60) * svRatio * 0.45;

    if (heartGroupRef.current) {
      const beat = Math.sin(beatPhaseRef.current);
      const contractionAmp = 0.12 * svRatio;
      const scaleFactor = 1 + (beat > 0.35 ? beat * contractionAmp : 0);
      heartGroupRef.current.scale.set(scaleFactor, scaleFactor * 1.05, scaleFactor);
    }

    if (bloodParticlesRef.current) {
      const posAttr = bloodParticlesRef.current.geometry.attributes.position as THREE.BufferAttribute;
      const colAttr = bloodParticlesRef.current.geometry.attributes.color as THREE.BufferAttribute;
      for (let i = 0; i < particleCount; i++) {
        const curT = (i / particleCount) * Math.PI * 2 + flowPhaseRef.current;
        const x = Math.sin(curT) * 2.2;
        const y = Math.sin(curT * 2) * 1.5;
        const z = Math.cos(curT) * 0.8;
        posAttr.setXYZ(i, x, y, z);

        // Oxygenated (arterial, x > 0) = bright red, Deoxygenated (venous, x <= 0) = blue
        if (x > 0) {
          colAttr.setXYZ(i, 0.95, 0.15, 0.2);
        } else {
          colAttr.setXYZ(i, 0.2, 0.45, 0.95);
        }
      }
      posAttr.needsUpdate = true;
      colAttr.needsUpdate = true;
    }
  });

  const particleSize = 0.09 + (strokeVolume / 110) * 0.06;

  return (
    <group position={[0, 0, 0]}>
      {/* 3D Anatomical Heart Model */}
      <group ref={heartGroupRef} position={[0, 0.2, 0]}>
        {/* Left Ventricle & Apex */}
        <mesh position={[0.2, -0.3, 0]} rotation={[0, 0, -0.3]}>
          <coneGeometry args={[0.55, 1.1, 24]} />
          <meshStandardMaterial color="#b91c1c" roughness={0.4} metalness={0.2} />
        </mesh>

        {/* Right Ventricle */}
        <mesh position={[-0.25, -0.2, 0.15]} rotation={[0, 0, 0.2]}>
          <coneGeometry args={[0.45, 0.95, 24]} />
          <meshStandardMaterial color="#991b1b" roughness={0.4} metalness={0.2} />
        </mesh>

        {/* Left Atrium */}
        <mesh position={[0.3, 0.4, -0.1]}>
          <sphereGeometry args={[0.38, 20, 20]} />
          <meshStandardMaterial color="#dc2626" roughness={0.5} />
        </mesh>

        {/* Right Atrium */}
        <mesh position={[-0.35, 0.35, 0.1]}>
          <sphereGeometry args={[0.4, 20, 20]} />
          <meshStandardMaterial color="#1e3a8a" roughness={0.5} />
        </mesh>

        {/* Ascending Aorta Arch */}
        <mesh position={[0.1, 0.8, 0]} rotation={[0, 0, -0.4]}>
          <cylinderGeometry args={[0.16, 0.16, 0.7, 16]} />
          <meshStandardMaterial color="#ef4444" metalness={0.3} roughness={0.3} />
        </mesh>

        {/* Superior Vena Cava */}
        <mesh position={[-0.35, 0.8, 0]}>
          <cylinderGeometry args={[0.14, 0.14, 0.6, 16]} />
          <meshStandardMaterial color="#2563eb" metalness={0.3} roughness={0.3} />
        </mesh>

        {/* Pulmonary Artery */}
        <mesh position={[-0.05, 0.6, 0.2]} rotation={[0.4, 0, 0.3]}>
          <cylinderGeometry args={[0.13, 0.13, 0.5, 16]} />
          <meshStandardMaterial color="#3b82f6" metalness={0.3} roughness={0.3} />
        </mesh>

        <Html position={[0, 1.25, 0]} center>
          <div className="bg-slate-900/90 text-red-300 text-[10px] font-black px-2 py-0.5 rounded-full border border-red-500/40 pointer-events-none whitespace-nowrap shadow-lg">
            القلب البشري ({heartRate} BPM • SV {strokeVolume} mL)
          </div>
        </Html>
      </group>

      {/* Blood Cell Particles */}
      <points ref={bloodParticlesRef}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[positions, 3]} />
          <bufferAttribute attach="attributes-color" args={[colors, 3]} />
        </bufferGeometry>
        <pointsMaterial size={particleSize} vertexColors transparent opacity={0.85} />
      </points>

      {/* Great Vessels Outline Tube */}
      <mesh>
        <torusGeometry args={[2.0, 0.04, 12, 48]} />
        <meshBasicMaterial color="#ef4444" opacity={0.25} transparent />
      </mesh>
    </group>
  );
}

/* ─────────────────────────────────────────────────────────────
   3D SCENE: RESPIRATORY SYSTEM (VOLUMETRIC BREATHING LUNGS)
   ───────────────────────────────────────────────────────────── */
interface RespiratorySceneProps {
  respRate: number;
  tidalVolume: number;
  isPlaying: boolean;
}

function RespiratoryScene3D({ respRate, tidalVolume, isPlaying }: RespiratorySceneProps) {
  const leftLungRef = useRef<THREE.Mesh>(null);
  const rightLungRef = useRef<THREE.Mesh>(null);
  const diaphragmRef = useRef<THREE.Mesh>(null);
  const breathPhaseRef = useRef(0);

  useFrame((_, delta) => {
    if (!isPlaying) return;
    const clampedDelta = Math.min(delta, 0.05);
    const breathFreq = (respRate / 60) * Math.PI * 2;
    breathPhaseRef.current += clampedDelta * breathFreq;

    const breath = (Math.sin(breathPhaseRef.current) + 1) * 0.5; // 0 to 1
    const tvRatio = tidalVolume / 500;
    const expand = 1 + breath * tvRatio * 0.18;

    if (leftLungRef.current && rightLungRef.current) {
      leftLungRef.current.scale.set(expand, expand * 1.08, expand);
      rightLungRef.current.scale.set(expand * 1.05, expand * 1.1, expand * 1.05);
    }
    if (diaphragmRef.current) {
      diaphragmRef.current.position.y = -1.5 - breath * 0.35 * tvRatio;
    }
  });

  return (
    <group position={[0, 0, 0]}>
      {/* Trachea (Windpipe) */}
      <mesh position={[0, 1.2, 0]}>
        <cylinderGeometry args={[0.2, 0.2, 1.4, 24]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.3} metalness={0.2} />
      </mesh>
      {/* Cartilage Rings on Trachea */}
      {[-0.4, -0.1, 0.2, 0.5].map((y, i) => (
        <mesh key={i} position={[0, 1.2 + y, 0]}>
          <torusGeometry args={[0.22, 0.03, 8, 24]} />
          <meshStandardMaterial color="#94a3b8" />
        </mesh>
      ))}

      {/* Primary Bronchi Left & Right */}
      <mesh position={[-0.4, 0.4, 0]} rotation={[0, 0, 0.6]}>
        <cylinderGeometry args={[0.13, 0.13, 0.8, 16]} />
        <meshStandardMaterial color="#cbd5e1" />
      </mesh>
      <mesh position={[0.4, 0.4, 0]} rotation={[0, 0, -0.6]}>
        <cylinderGeometry args={[0.13, 0.13, 0.8, 16]} />
        <meshStandardMaterial color="#cbd5e1" />
      </mesh>

      {/* Right Lung (3 Lobes) */}
      <mesh ref={rightLungRef} position={[-0.9, -0.3, 0]}>
        <capsuleGeometry args={[0.65, 1.3, 16, 24]} />
        <meshStandardMaterial color="#f472b6" roughness={0.4} opacity={0.9} transparent />
      </mesh>

      {/* Left Lung (2 Lobes, Cardiac Notch) */}
      <mesh ref={leftLungRef} position={[0.9, -0.3, 0]}>
        <capsuleGeometry args={[0.58, 1.25, 16, 24]} />
        <meshStandardMaterial color="#f472b6" roughness={0.4} opacity={0.9} transparent />
      </mesh>

      {/* Diaphragm Muscle */}
      <mesh ref={diaphragmRef} position={[0, -1.6, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[2.0, 2.0, 0.12, 32]} />
        <meshStandardMaterial color="#991b1b" roughness={0.6} />
      </mesh>

      <Html position={[0, 2.1, 0]} center>
        <div className="bg-slate-900/90 text-cyan-300 text-[10px] font-black px-2 py-0.5 rounded-full border border-cyan-500/40 pointer-events-none whitespace-nowrap shadow-lg">
          القصبة الهوائية والرئتان ({respRate} نفس/دقيقة • TV {tidalVolume} mL)
        </div>
      </Html>
    </group>
  );
}

/* ─────────────────────────────────────────────────────────────
   3D SCENE: NERVOUS SYSTEM (GLOWING BRAIN & NEURAL PULSES)
   ───────────────────────────────────────────────────────────── */
interface NervousSceneProps {
  firingRate: number;
  isPlaying: boolean;
}

function NervousScene3D({ firingRate, isPlaying }: NervousSceneProps) {
  const brainRef = useRef<THREE.Group>(null);
  const pulseGroupRef = useRef<THREE.Group>(null);
  const phaseRef = useRef(0);

  const pulseCount = 30;
  const pulsePositions = useMemo(() => {
    return Array.from({ length: pulseCount }, (_, i) => ({
      startY: 0.8,
      speed: 0.6 + (i % 5) * 0.22,
      offset: (i / pulseCount) * Math.PI * 2,
      initialDrop: (i / pulseCount) * 2.8,
    }));
  }, [pulseCount]);

  useFrame((_, delta) => {
    if (!isPlaying) return;
    const clampedDelta = Math.min(delta, 0.05);
    phaseRef.current += clampedDelta * (firingRate / 12);

    if (brainRef.current) {
      const glow = 1 + Math.sin(phaseRef.current * 1.4) * (0.04 + (firingRate / 55) * 0.06);
      brainRef.current.scale.set(glow, glow, glow);
    }

    if (pulseGroupRef.current) {
      pulseGroupRef.current.children.forEach((mesh, idx) => {
        const p = pulsePositions[idx];
        const y = p.startY - ((p.initialDrop + phaseRef.current * p.speed) % 2.8);
        mesh.position.y = y;
        mesh.position.x = Math.sin(y * 4 + p.offset) * 0.3;
      });
    }
  });

  const emissiveIntensity = 0.35 + (firingRate / 55) * 0.65;

  return (
    <group position={[0, 0, 0]}>
      {/* 3D Brain Hemispheres */}
      <group ref={brainRef} position={[0, 0.9, 0]}>
        <mesh position={[0.42, 0, 0]}>
          <sphereGeometry args={[0.65, 24, 24]} />
          <meshStandardMaterial
            color="#a855f7"
            emissive="#7e22ce"
            emissiveIntensity={emissiveIntensity}
            roughness={0.3}
          />
        </mesh>
        <mesh position={[-0.42, 0, 0]}>
          <sphereGeometry args={[0.65, 24, 24]} />
          <meshStandardMaterial
            color="#a855f7"
            emissive="#7e22ce"
            emissiveIntensity={emissiveIntensity}
            roughness={0.3}
          />
        </mesh>
        <mesh position={[0, -0.45, -0.3]}>
          <sphereGeometry args={[0.38, 20, 20]} />
          <meshStandardMaterial color="#c084fc" roughness={0.4} />
        </mesh>
      </group>

      {/* Brainstem & Spinal Cord */}
      <mesh position={[0, -0.6, 0]}>
        <cylinderGeometry args={[0.12, 0.1, 2.2, 16]} />
        <meshStandardMaterial color="#f3e8ff" emissive="#c084fc" emissiveIntensity={0.4} />
      </mesh>

      {/* Firing Action Potentials (Neural Light Impulses) */}
      <group ref={pulseGroupRef}>
        {pulsePositions.map((_, i) => (
          <mesh key={i} position={[0, 0, 0]}>
            <sphereGeometry args={[0.06, 12, 12]} />
            <meshBasicMaterial color="#38bdf8" />
          </mesh>
        ))}
      </group>

      <Html position={[0, 1.8, 0]} center>
        <div className="bg-slate-900/90 text-purple-300 text-[10px] font-black px-2 py-0.5 rounded-full border border-purple-500/40 pointer-events-none whitespace-nowrap shadow-lg">
          القشرة المخية والحبل الشوكي ({firingRate} Hz)
        </div>
      </Html>
    </group>
  );
}

/* ─────────────────────────────────────────────────────────────
   3D SCENE: DIGESTIVE SYSTEM (PERISTALSIS & GASTRIC CHAMBER)
   ───────────────────────────────────────────────────────────── */
interface DigestiveSceneProps {
  acidPh: number;
  isPlaying: boolean;
}

function DigestiveScene3D({ acidPh, isPlaying }: DigestiveSceneProps) {
  const stomachRef = useRef<THREE.Mesh>(null);
  const phaseRef = useRef(0);

  useFrame((_, delta) => {
    if (!isPlaying) return;
    const clampedDelta = Math.min(delta, 0.05);
    // Stronger peristalsis when pH is in optimal acidic digestion range
    const activitySpeed = acidPh <= 2.5 ? 2.8 : acidPh <= 3.5 ? 2.0 : 1.3;
    phaseRef.current += clampedDelta * activitySpeed;
    if (stomachRef.current) {
      const wave = Math.sin(phaseRef.current) * (acidPh <= 2.5 ? 0.07 : 0.04);
      stomachRef.current.scale.set(1 + wave, 1 - wave, 1 + wave * 0.5);
    }
  });

  const acidColor = acidPh < 2.0 ? '#ef4444' : acidPh < 3.0 ? '#f97316' : '#eab308';

  return (
    <group position={[0, 0, 0]}>
      {/* Esophagus */}
      <mesh position={[0, 1.2, 0]}>
        <cylinderGeometry args={[0.1, 0.1, 1.6, 16]} />
        <meshStandardMaterial color="#fbcfe8" roughness={0.5} />
      </mesh>

      {/* Stomach J-Shape */}
      <mesh ref={stomachRef} position={[0.2, 0.1, 0]} rotation={[0, 0, -0.3]}>
        <capsuleGeometry args={[0.5, 0.8, 16, 24]} />
        <meshStandardMaterial color={acidColor} roughness={0.3} metalness={0.1} />
      </mesh>

      {/* Liver (Right Upper Quadrant) */}
      <mesh position={[-0.8, 0.35, 0]} rotation={[0, 0, 0.4]}>
        <boxGeometry args={[1.1, 0.7, 0.6]} />
        <meshStandardMaterial color="#7f1d1d" roughness={0.6} />
      </mesh>

      {/* Small Intestine (Coils) */}
      <mesh position={[0, -0.9, 0]}>
        <torusGeometry args={[0.55, 0.22, 16, 32]} />
        <meshStandardMaterial color="#fed7aa" roughness={0.6} />
      </mesh>
      <mesh position={[0, -1.2, 0.1]} rotation={[0.4, 0, 0]}>
        <torusGeometry args={[0.45, 0.2, 16, 32]} />
        <meshStandardMaterial color="#fed7aa" roughness={0.6} />
      </mesh>

      <Html position={[0, 1.9, 0]} center>
        <div className="bg-slate-900/90 text-amber-300 text-[10px] font-black px-2 py-0.5 rounded-full border border-amber-500/40 pointer-events-none whitespace-nowrap shadow-lg">
          المعدة والجهاز الهضمي (pH = {acidPh.toFixed(1)})
        </div>
      </Html>
    </group>
  );
}

/* ─────────────────────────────────────────────────────────────
   3D CANVAS WRAPPER USING QUALITY CONTEXT
   ───────────────────────────────────────────────────────────── */
interface HumanBodyCanvas3DProps {
  systemType: BodySystemType;
  heartRate: number;
  strokeVolume: number;
  respRate: number;
  tidalVolume: number;
  firingRate: number;
  acidPh: number;
  isPlaying: boolean;
  cameraPreset: CameraPreset;
  orbitProps: { minDistance: number; maxDistance: number; autoRotate: boolean; autoRotateSpeed?: number };
  onContextLost: () => void;
}

function HumanBodyCanvas3D({
  systemType,
  heartRate,
  strokeVolume,
  respRate,
  tidalVolume,
  firingRate,
  acidPh,
  isPlaying,
  cameraPreset,
  orbitProps,
  onContextLost,
}: HumanBodyCanvas3DProps) {
  const { settings } = useSimQuality();
  const particleCount = Math.min(180, settings.particles);

  return (
    <Canvas
      dpr={settings.dpr}
      camera={{ position: [0, 0, 4.5], fov: 45 }}
      className="w-full h-full cursor-grab active:cursor-grabbing"
      onCreated={({ gl }) => {
        gl.domElement.addEventListener(
          'webglcontextlost',
          (event) => {
            event.preventDefault();
            onContextLost();
          },
          false
        );
      }}
    >
      <ambientLight intensity={0.7} />
      <directionalLight position={[5, 8, 5]} intensity={1.2} />
      <pointLight position={[-4, -3, -2]} intensity={0.5} color="#38bdf8" />
      <pointLight position={[3, 3, 2]} intensity={0.8} color="#ec4899" />

      <OrbitControls
        enablePan={false}
        enableZoom={true}
        minDistance={orbitProps.minDistance}
        maxDistance={orbitProps.maxDistance}
        autoRotate={orbitProps.autoRotate}
        autoRotateSpeed={orbitProps.autoRotateSpeed}
      />

      {systemType === 'circulatory' && (
        <CirculatoryScene3D
          heartRate={heartRate}
          strokeVolume={strokeVolume}
          isPlaying={isPlaying}
          cameraPreset={cameraPreset}
          particleCount={particleCount}
        />
      )}
      {systemType === 'respiratory' && (
        <RespiratoryScene3D
          respRate={respRate}
          tidalVolume={tidalVolume}
          isPlaying={isPlaying}
        />
      )}
      {systemType === 'nervous' && (
        <NervousScene3D
          firingRate={firingRate}
          isPlaying={isPlaying}
        />
      )}
      {systemType === 'digestive' && (
        <DigestiveScene3D
          acidPh={acidPh}
          isPlaying={isPlaying}
        />
      )}
    </Canvas>
  );
}

/* ─────────────────────────────────────────────────────────────
   INTERACTIVE 2D EDUCATIONAL FALLBACK (WHEN WEBGL IS UNAVAILABLE
   OR USER CHOOSES LIGHTWEIGHT 2D MODE)
   ───────────────────────────────────────────────────────────── */
interface HumanBodyFallback2DProps {
  systemType: BodySystemType;
  onSelectSystem: (sys: BodySystemType) => void;
  heartRate: number;
  strokeVolume: number;
  respRate: number;
  tidalVolume: number;
  firingRate: number;
  acidPh: number;
  isPlaying: boolean;
  reason?: string;
}

const SYSTEM_2D_INFO: Record<
  BodySystemType,
  { title: string; organs: string[]; summary: string; accent: string }
> = {
  circulatory: {
    title: 'الجهاز الدوري (القلب والأوعية الدموية)',
    organs: ['القلب (أربع حجرات)', 'الشريان الأبهر', 'الوريد الأجوف', 'الشريان الرئوي'],
    summary: 'يضخ القلب الدم المؤكسج عبر الشرايين إلى أنسجة الجسم ويعيد الدم غير المؤكسج عبر الأوردة إلى الرئتين.',
    accent: '#ef4444',
  },
  respiratory: {
    title: 'الجهاز التنفسي (الرئتان والحجاب الحاجز)',
    organs: ['القصبة الهوائية', 'الشعبتان الهوائيتان', 'الرئة اليمنى واليسرى', 'عضلة الحجاب الحاجز'],
    summary: 'تتم عملية تبادل غازي الأكسجين وثاني أكسيد الكربون داخل الحويصلات الهوائية بمساعدة حركة الحجاب الحاجز.',
    accent: '#06b6d4',
  },
  nervous: {
    title: 'الجهاز العصبي (الدماغ والحبل الشوكي)',
    organs: ['نصفا الكرة المخية', 'المخيخ', 'جذع الدماغ', 'الحبل الشوكي'],
    summary: 'يرسل الدماغ سيالات عصبية كهربائية سريعة عبر الحبل الشوكي والأعصاب لتنسيق وظائف الجسم والاستجابات.',
    accent: '#a855f7',
  },
  digestive: {
    title: 'الجهاز الهضمي (المعدة والكبد والأمعاء)',
    organs: ['المريء', 'المعدة', 'الكبد', 'الأمعاء الدقيقة'],
    summary: 'تهضم المعدة البروتينات في وسط حمضي (pH 1.5-2.0) وتستكمل الأمعاء الدقيقة الهضم وامتصاص العناصر الغذائية.',
    accent: '#f59e0b',
  },
};

function HumanBodyFallback2D({
  systemType,
  onSelectSystem,
  heartRate,
  strokeVolume,
  respRate,
  tidalVolume,
  firingRate,
  acidPh,
  isPlaying,
  reason,
}: HumanBodyFallback2DProps) {
  const info = SYSTEM_2D_INFO[systemType];
  const pulseDuration = isPlaying ? `${(60 / heartRate).toFixed(2)}s` : '0s';
  const breathDuration = isPlaying ? `${(60 / respRate).toFixed(2)}s` : '0s';
  const acidColor = acidPh < 2.0 ? '#ef4444' : acidPh < 3.0 ? '#f97316' : '#eab308';

  return (
    <div
      dir="rtl"
      className="w-full h-full flex flex-col justify-between p-4 sm:p-5 bg-gradient-to-b from-slate-950 via-[#0a1026] to-slate-950 text-white overflow-y-auto"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-white/10">
        <div>
          <p className="text-xs font-bold text-cyan-300">العرض التشريحي التفاعلي ثنائي الأبعاد (2D)</p>
          {reason && <p className="text-[11px] text-slate-400">{reason}</p>}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {(['circulatory', 'respiratory', 'nervous', 'digestive'] as BodySystemType[]).map((sys) => (
            <button
              key={sys}
              type="button"
              onClick={() => onSelectSystem(sys)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors ${
                systemType === sys
                  ? 'bg-white/15 border-cyan-400 text-white'
                  : 'bg-slate-900/70 border-white/10 text-slate-400 hover:text-white'
              }`}
            >
              {sys === 'circulatory' ? 'الدوري' : sys === 'respiratory' ? 'التنفسي' : sys === 'nervous' ? 'العصبي' : 'الهضمي'}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center my-auto py-3">
        {/* Interactive 2D Human Body SVG */}
        <div className="sm:col-span-6 flex justify-center">
          <svg
            viewBox="0 0 240 310"
            className="w-full max-w-[230px] h-auto drop-shadow-xl"
            role="img"
            aria-label={info.title}
          >
            {/* Human Body Silhouette */}
            <g fill="#1e293b" stroke="#475569" strokeWidth="1.5">
              <circle cx="120" cy="36" r="22" />
              <path d="M98 62 C78 65 66 80 62 110 L54 175 C53 182 64 184 67 176 L78 118 L82 185 L76 290 C76 298 92 298 94 290 L114 205 L126 205 L146 290 C148 298 164 298 164 290 L158 185 L162 118 L173 176 C176 184 187 182 186 175 L178 110 C174 80 162 65 142 62 Z" />
            </g>

            {/* Nervous System Overlay */}
            <g
              onClick={() => onSelectSystem('nervous')}
              className="cursor-pointer transition-opacity"
              opacity={systemType === 'nervous' ? 1 : 0.25}
            >
              <ellipse cx="120" cy="33" rx="16" ry="12" fill="#a855f7" />
              <line x1="120" y1="45" x2="120" y2="170" stroke="#c084fc" strokeWidth="3.5" strokeDasharray={isPlaying ? '6 4' : undefined} />
              <text x="120" y="18" textAnchor="middle" fill="#e9d5ff" fontSize="9" fontWeight="bold">
                الدماغ ({firingRate} Hz)
              </text>
            </g>

            {/* Respiratory System Overlay */}
            <g
              onClick={() => onSelectSystem('respiratory')}
              className="cursor-pointer transition-opacity"
              opacity={systemType === 'respiratory' ? 1 : 0.25}
            >
              <line x1="120" y1="62" x2="120" y2="95" stroke="#cbd5e1" strokeWidth="4" />
              <ellipse
                cx="102"
                cy="110"
                rx={14 + (tidalVolume - 300) / 100}
                ry={22 + (tidalVolume - 300) / 80}
                fill="#f472b6"
                style={isPlaying && systemType === 'respiratory' ? { animation: `pulse ${breathDuration} infinite` } : undefined}
              />
              <ellipse
                cx="138"
                cy="110"
                rx={13 + (tidalVolume - 300) / 100}
                ry={21 + (tidalVolume - 300) / 80}
                fill="#f472b6"
                style={isPlaying && systemType === 'respiratory' ? { animation: `pulse ${breathDuration} infinite` } : undefined}
              />
              <path d="M84 136 Q120 128 156 136" fill="none" stroke="#991b1b" strokeWidth="4" />
            </g>

            {/* Circulatory System Overlay */}
            <g
              onClick={() => onSelectSystem('circulatory')}
              className="cursor-pointer transition-opacity"
              opacity={systemType === 'circulatory' ? 1 : 0.3}
            >
              <path
                d="M120 116 C120 104 104 102 104 114 C104 126 120 136 120 136 C120 136 136 126 136 114 C136 102 120 104 120 116 Z"
                fill="#ef4444"
                stroke="#fecaca"
                strokeWidth="1.5"
                style={isPlaying && systemType === 'circulatory' ? { animation: `pulse ${pulseDuration} infinite` } : undefined}
              />
              <path d="M126 106 L126 78 M114 106 L114 78" stroke="#3b82f6" strokeWidth="2.5" />
            </g>

            {/* Digestive System Overlay */}
            <g
              onClick={() => onSelectSystem('digestive')}
              className="cursor-pointer transition-opacity"
              opacity={systemType === 'digestive' ? 1 : 0.25}
            >
              <path d="M98 140 L118 140 L114 155 L96 152 Z" fill="#7f1d1d" />
              <ellipse cx="132" cy="152" rx="14" ry="11" fill={acidColor} />
              <rect x="98" y="166" width="44" height="22" rx="9" fill="#fed7aa" opacity="0.9" />
            </g>
          </svg>
        </div>

        {/* Educational Details Panel */}
        <div className="sm:col-span-6 space-y-3 text-right">
          <h3 className="text-sm font-black text-white">{info.title}</h3>
          <p className="text-xs text-slate-300 leading-relaxed">{info.summary}</p>
          <div className="space-y-1.5">
            <p className="text-[11px] font-bold text-slate-400">الأعضاء الرئيسية في هذا الجهاز:</p>
            <div className="flex flex-wrap gap-1.5">
              {info.organs.map((organ) => (
                <Badge key={organ} variant="outline" className="border-white/15 bg-white/5 text-slate-200 text-[11px]">
                  {organ}
                </Badge>
              ))}
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-white/5 border border-white/10 text-[11px] text-cyan-200">
            {systemType === 'circulatory' && `النبض الحالي: ${heartRate} BPM • حجم الضربة: ${strokeVolume} mL`}
            {systemType === 'respiratory' && `معدل التنفس: ${respRate} نفس/دقيقة • حجم المد: ${tidalVolume} mL`}
            {systemType === 'nervous' && `تردد السيالات العصبية: ${firingRate} Hz`}
            {systemType === 'digestive' && `درجة حموضة المعدة: pH ${acidPh.toFixed(1)}`}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────
   MAIN COMPONENT: HUMAN BODY 3D SIMULATION
   ───────────────────────────────────────────────────────────── */
const DEFAULT_PARAMS = {
  heartRate: 72,
  strokeVolume: 70,
  respRate: 16,
  tidalVolume: 500,
  firingRate: 25,
  acidPh: 1.8,
};

const HumanBodySimulation = () => {
  const navigate = useNavigate();
  const [isPlaying, setIsPlaying] = useState(true);
  const [systemType, setSystemType] = useState<BodySystemType>('circulatory');
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('overview');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [viewMode, setViewMode] = useState<'3d' | '2d'>('3d');
  const [webglContextLost, setWebglContextLost] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Physiologic Controls
  const [heartRate, setHeartRate] = useState(DEFAULT_PARAMS.heartRate); // BPM
  const [strokeVolume, setStrokeVolume] = useState(DEFAULT_PARAMS.strokeVolume); // mL
  const [respRate, setRespRate] = useState(DEFAULT_PARAMS.respRate); // Breaths/min
  const [tidalVolume, setTidalVolume] = useState(DEFAULT_PARAMS.tidalVolume); // mL
  const [firingRate, setFiringRate] = useState(DEFAULT_PARAMS.firingRate); // Hz
  const [acidPh, setAcidPh] = useState(DEFAULT_PARAMS.acidPh);

  // Sound toggle
  const [isMuted, setIsMuted] = useState(false);
  const toggleAudio = () => {
    const muted = labSound.toggleMute();
    setIsMuted(muted);
  };

  const resetParameters = () => {
    setHeartRate(DEFAULT_PARAMS.heartRate);
    setStrokeVolume(DEFAULT_PARAMS.strokeVolume);
    setRespRate(DEFAULT_PARAMS.respRate);
    setTidalVolume(DEFAULT_PARAMS.tidalVolume);
    setFiringRate(DEFAULT_PARAMS.firingRate);
    setAcidPh(DEFAULT_PARAMS.acidPh);
  };

  // Sync fullscreen state when user presses Escape
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  // Fullscreen Handler
  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen().then(() => setIsFullscreen(true)).catch(() => {});
    } else {
      document.exitFullscreen().then(() => setIsFullscreen(false)).catch(() => {});
    }
  };

  // Calculated Physiologic Parameters
  const cardiacOutputNum = (strokeVolume * heartRate) / 1000;
  const cardiacOutput = cardiacOutputNum.toFixed(2); // L/min (Normal ~ 4.5-5.5)
  const systolicBP = Math.round(90 + (strokeVolume - 50) * 0.7 + (heartRate - 60) * 0.3);
  const diastolicBP = Math.round(60 + (heartRate - 60) * 0.25);

  const minuteVentilationNum = (respRate * tidalVolume) / 1000;
  const minuteVentilation = minuteVentilationNum.toFixed(1); // L/min
  const spo2 = useMemo(() => {
    if (minuteVentilationNum >= 5.0) return Math.min(100, Math.round(98 + (minuteVentilationNum - 5.0) * 0.25));
    return Math.max(85, Math.round(98 - (5.0 - minuteVentilationNum) * 4.2));
  }, [minuteVentilationNum]);

  const pepsinActivity = useMemo(() => {
    if (acidPh <= 2.2) return 100;
    if (acidPh <= 3.0) return Math.round(100 - (acidPh - 2.2) * 55);
    if (acidPh <= 4.0) return Math.round(56 - (acidPh - 3.0) * 38);
    return Math.max(8, Math.round(18 - (acidPh - 4.0) * 10));
  }, [acidPh]);

  const absorptionEfficiency = useMemo(() => {
    return Math.round(60 + (pepsinActivity / 100) * 34);
  }, [pepsinActivity]);

  const conductionVelocity = useMemo(() => {
    return Math.round(80 + (firingRate / 55) * 40);
  }, [firingRate]);

  // HUD Metrics
  const hudMetrics: HUDMetric[] = useMemo(() => {
    switch (systemType) {
      case 'circulatory':
        return [
          { id: 'hr', label: 'معدل النبض (HR)', value: heartRate, unit: 'BPM', color: heartRate > 100 ? 'text-rose-400' : 'text-emerald-400', progressPercent: (heartRate / 180) * 100 },
          { id: 'co', label: 'النتاج القلبي (CO)', value: cardiacOutput, unit: 'L/min', color: 'text-cyan-300', progressPercent: Math.min(100, (cardiacOutputNum / 10) * 100) },
          { id: 'bp', label: 'ضغط الدم (BP)', value: `${systolicBP}/${diastolicBP}`, unit: 'mmHg', color: 'text-amber-400' },
          { id: 'sv', label: 'حجم الضربة (SV)', value: strokeVolume, unit: 'mL', color: 'text-purple-300', progressPercent: (strokeVolume / 120) * 100 },
        ];
      case 'respiratory':
        return [
          { id: 'rr', label: 'معدل التنفس (RR)', value: respRate, unit: '/min', color: 'text-cyan-300', progressPercent: (respRate / 40) * 100 },
          { id: 'tv', label: 'حجم المد (TV)', value: tidalVolume, unit: 'mL', color: 'text-emerald-300', progressPercent: (tidalVolume / 800) * 100 },
          { id: 'mv', label: 'التهوية الدقيقة', value: minuteVentilation, unit: 'L/min', color: 'text-purple-300', progressPercent: Math.min(100, (minuteVentilationNum / 18) * 100) },
          { id: 'o2', label: 'إشباع الأكسجين SpO₂', value: spo2, unit: '%', color: spo2 < 94 ? 'text-rose-400' : 'text-teal-300', progressPercent: spo2 },
        ];
      case 'nervous':
        return [
          { id: 'freq', label: 'تردد السيالات', value: firingRate, unit: 'Hz', color: 'text-purple-300', progressPercent: (firingRate / 60) * 100 },
          { id: 'velocity', label: 'سرعة التوصيل', value: conductionVelocity, unit: 'm/s', color: 'text-cyan-300' },
          { id: 'potential', label: 'جهد الفعل', value: '+30', unit: 'mV', color: 'text-amber-300' },
          {
            id: 'state',
            label: 'حالة الاستجابة',
            value: firingRate > 35 ? 'استثارة قصوى (غاما)' : firingRate < 15 ? 'نشاط هادئ (ألفا)' : 'نشاط متوازن (بيتا)',
            color: 'text-emerald-300',
          },
        ];
      case 'digestive':
        return [
          { id: 'ph', label: 'حموضة المعدة pH', value: acidPh.toFixed(1), color: acidPh < 2.0 ? 'text-rose-400' : 'text-amber-400', progressPercent: (acidPh / 7) * 100 },
          { id: 'peristalsis', label: 'حركة التمعج', value: !isPlaying ? 'متوقفة' : acidPh <= 2.5 ? 'نشطة جداً' : 'معتدلة', color: 'text-emerald-300' },
          { id: 'enzymes', label: 'نشاط الببسين', value: `${pepsinActivity}%`, color: 'text-cyan-300', progressPercent: pepsinActivity },
          { id: 'absorption', label: 'كفاءة الامتصاص', value: `${absorptionEfficiency}%`, color: 'text-teal-300', progressPercent: absorptionEfficiency },
        ];
    }
  }, [
    systemType, heartRate, cardiacOutput, cardiacOutputNum, systolicBP, diastolicBP, strokeVolume,
    respRate, tidalVolume, minuteVentilation, minuteVentilationNum, spo2,
    firingRate, conductionVelocity, acidPh, isPlaying, pepsinActivity, absorptionEfficiency,
  ]);

  // Real-time AI Observer Hint
  const liveHint = useMemo(() => {
    if (systemType === 'circulatory') {
      if (heartRate > 110) return 'ملاحظة فسيولوجية: تسارع في ضربات القلب (Tachycardia)! يزداد استهلاك الأكسجين العضلي مع انخفاض زمن الامتلاء البطيني.';
      if (heartRate < 55) return 'ملاحظة فسيولوجية: تباطؤ النبض (Bradycardia)! لاحظ انخفاض النتاج القلبي إلا إذا زاد حجم الضربة SV تعويضياً.';
      return 'النظام القلبي الوعائي في حالة استقرار ديناميكي ممتازة.';
    }
    if (systemType === 'respiratory') {
      if (respRate > 24) return 'فرط تهوية تنفسي (Hyperventilation)! يزداد طرد CO₂ مما قد يرفع قلوية الدم التنفسية.';
      if (minuteVentilationNum < 4.5) return 'نقص في التهوية الدقيقة (Hypoventilation)! لاحظ انخفاض إشباع الأكسجين SpO₂ نتيجة قلة تجدد الهواء السنخي.';
      return 'التهوية السنخية متطابقة مع متطلبات التروية الدموية الطبيعية.';
    }
    if (systemType === 'nervous') {
      if (firingRate > 35) return 'تردد عصبي مرتفع (موجات غاما): يعكس تركيزاً عالياً أو استثارة حسية سريعة عبر النقل القفزي.';
      if (firingRate < 15) return 'تردد عصبي منخفض (موجات ألفا): يرتبط بحالة الاسترخاء الذهني والهدوء العصبي.';
      return 'السيالات العصبية تنتقل عبر الغمد المياليني بنمط النقل القفزي السريع (Saltatory Conduction).';
    }
    if (acidPh > 3.2) return 'انخفاض حموضة المعدة (ارتفاع pH) يضعف تنشيط إنزيم الببسين ويقلل كفاءة هضم البروتينات.';
    return 'الوسط الحمضي المنخفض (pH 1.5-2.0) ضروري لتنشيط إنزيم الببسينوجين إلى ببسين وهضم البروتينات.';
  }, [systemType, heartRate, respRate, minuteVentilationNum, firingRate, acidPh]);

  // Gamified Lab Challenges (preserved)
  const challenges: ChallengeDef[] = useMemo(() => [
    {
      id: 'target-co',
      title: 'تحدي النتاج القلبي الرياضي',
      description: 'اضبط معدل ضربات القلب وحجم الضربة للوصول إلى نتاج قلبي مثالي قدره 5.0 L/min (±0.3).',
      targetDescription: 'النتاج القلبي CO بين 4.7 و 5.3 لتر/دقيقة',
      durationSeconds: 45,
      requiredHoldSeconds: 3,
      checkSuccess: () => {
        return cardiacOutputNum >= 4.7 && cardiacOutputNum <= 5.3;
      },
    },
    {
      id: 'respiratory-calm',
      title: 'تحدي ضبط التنفس التأملي',
      description: 'اخفض معدل التنفس إلى مجال الاسترخاء الهادئ (10 - 14 نفس/دقيقة) مع حجم مد ملائم.',
      targetDescription: 'معدل التنفس RR بين 10 و 14 نفس/دقيقة',
      durationSeconds: 30,
      requiredHoldSeconds: 3,
      checkSuccess: () => respRate >= 10 && respRate <= 14,
    },
  ], [cardiacOutputNum, respRate]);

  // Camera Orbit Settings based on preset
  const orbitProps = useMemo(() => {
    switch (cameraPreset) {
      case 'microscopic':
        return { minDistance: 1.5, maxDistance: 3.5, autoRotate: false };
      case 'orbit':
        return { minDistance: 2.5, maxDistance: 7.0, autoRotate: true, autoRotateSpeed: 1.5 };
      default:
        return { minDistance: 2.0, maxDistance: 8.0, autoRotate: false };
    }
  }, [cameraPreset]);

  const activeWaveformSpeed = useMemo(() => {
    if (!isPlaying) return 0;
    switch (systemType) {
      case 'circulatory':
        return heartRate / 60;
      case 'respiratory':
        return respRate / 16;
      case 'nervous':
        return firingRate / 25;
      case 'digestive':
        return acidPh <= 2.5 ? 1.1 : 0.7;
    }
  }, [isPlaying, systemType, heartRate, respRate, firingRate, acidPh]);

  const fallback2D = (
    <HumanBodyFallback2D
      systemType={systemType}
      onSelectSystem={setSystemType}
      heartRate={heartRate}
      strokeVolume={strokeVolume}
      respRate={respRate}
      tidalVolume={tidalVolume}
      firingRate={firingRate}
      acidPh={acidPh}
      isPlaying={isPlaying}
      reason={
        webglContextLost
          ? 'تعطل سياق WebGL وتم التحويل تلقائياً إلى العرض التعليمي ثنائي الأبعاد.'
          : viewMode === '2d'
          ? 'وضع الأداء الخفيف (ثنائي الأبعاد) مفعّل لتقليل استهلاك الموارد.'
          : 'تعذّر تشغيل الرسم ثلاثي الأبعاد (WebGL) على هذا الجهاز؛ تم تفعيل البديل التعليمي ثنائي الأبعاد.'
      }
    />
  );

  return (
    <div ref={containerRef} className="min-h-screen flex flex-col text-right bg-gradient-to-b from-[#050714] via-[#090e28] to-[#040612] text-white relative selection:bg-cyan-500 selection:text-slate-950" dir="rtl">
      <StarField starCount={120} />
      <Navbar />

      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 py-6 space-y-6 relative z-10">

        {/* Navigation Breadcrumb & Title */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-white/[0.08]">
          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate('/experiments-section')}
              className="border-white/15 text-slate-300 hover:text-white hover:bg-white/10 rounded-xl"
            >
              <ArrowLeft className="w-4 h-4 ml-1.5" />
              <span>العودة للمختبرات</span>
            </Button>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-red-400 via-pink-400 to-cyan-300">
                  مختبر أجهزة جسم الإنسان ثلاثي الأبعاد
                </h1>
                <Badge className="bg-rose-500/20 text-rose-300 border-rose-500/30 text-[10px] font-black">
                  3D ANATOMY LAB
                </Badge>
              </div>
              <p className="text-xs text-slate-400">
                استكشاف تشريحي وفسيولوجي تفاعلي مدعوم بالمحاكاة الحركية والذكاء الاصطناعي
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setWebglContextLost(false);
                setViewMode((prev) => (prev === '3d' ? '2d' : '3d'));
              }}
              className="border-white/15 rounded-xl text-xs text-slate-200 hover:text-white hover:bg-white/10"
              title="التبديل بين العرض ثلاثي الأبعاد والعرض الخفيف ثنائي الأبعاد"
            >
              {viewMode === '3d' ? <Layers className="w-4 h-4 ml-1" /> : <Eye className="w-4 h-4 ml-1" />}
              <span>{viewMode === '3d' ? 'وضع 2D الخفيف' : 'العودة إلى 3D'}</span>
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={toggleAudio}
              className={`border-white/15 rounded-xl text-xs ${isMuted ? 'text-slate-500' : 'text-cyan-400'}`}
              title={isMuted ? 'تشغيل الصوت' : 'كتم الصوت'}
            >
              {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </Button>
            <Button
              size="sm"
              onClick={() => setIsPlaying(!isPlaying)}
              className={`rounded-xl text-xs font-bold ${isPlaying ? 'bg-amber-500 hover:bg-amber-400 text-slate-950' : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'}`}
            >
              {isPlaying ? <Pause className="w-4 h-4 ml-1" /> : <Play className="w-4 h-4 ml-1" />}
              <span>{isPlaying ? 'إيقاف مؤقت' : 'تشغيل المحاكاة'}</span>
            </Button>
          </div>
        </div>

        {/* System Selector Tabs */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {[
            { id: 'circulatory', label: 'الجهاز الدوري (القلب والدم)', icon: Heart, color: 'border-red-500/40 text-red-400' },
            { id: 'respiratory', label: 'الجهاز التنفسي (الرئتان)', icon: Wind, color: 'border-cyan-500/40 text-cyan-400' },
            { id: 'nervous', label: 'الجهاز العصبي (الدماغ)', icon: Brain, color: 'border-purple-500/40 text-purple-400' },
            { id: 'digestive', label: 'الجهاز الهضمي (المعدة)', icon: Utensils, color: 'border-amber-500/40 text-amber-400' },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = systemType === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setSystemType(tab.id as BodySystemType)}
                className={`p-3 rounded-2xl border text-right transition-all flex items-center gap-2.5 ${
                  active
                    ? `bg-white/[0.08] ${tab.color} shadow-lg shadow-black/40 font-bold`
                    : 'bg-slate-950/40 border-white/[0.06] text-slate-400 hover:text-white hover:bg-white/[0.04]'
                }`}
              >
                <div className={`p-2 rounded-xl bg-white/5 ${tab.color}`}>
                  <Icon className="w-4 h-4" />
                </div>
                <span className="text-xs font-semibold">{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* MAIN VIEWPORT & CONTROLS GRID */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">

          {/* 3D Interactive Canvas Viewport (8 Cols) */}
          <div className="lg:col-span-8 space-y-4">
            <div className="relative h-[480px] sm:h-[540px] rounded-3xl overflow-hidden border border-white/10 bg-gradient-to-b from-slate-950 via-[#070b1e] to-slate-950 shadow-2xl">

              {/* Only one renderer (3D or 2D) is mounted at a time */}
              {viewMode === '2d' || webglContextLost ? (
                fallback2D
              ) : (
                <SimQualityGate fallback={fallback2D}>
                  <WebGLErrorBoundary fallback={fallback2D}>
                    <HumanBodyCanvas3D
                      systemType={systemType}
                      heartRate={heartRate}
                      strokeVolume={strokeVolume}
                      respRate={respRate}
                      tidalVolume={tidalVolume}
                      firingRate={firingRate}
                      acidPh={acidPh}
                      isPlaying={isPlaying}
                      cameraPreset={cameraPreset}
                      orbitProps={orbitProps}
                      onContextLost={() => setWebglContextLost(true)}
                    />
                  </WebGLErrorBoundary>
                </SimQualityGate>
              )}

              {/* Floating Camera Presets & Fullscreen Overlay (3D mode only) */}
              {viewMode === '3d' && !webglContextLost && (
                <>
                  <div className="absolute top-4 right-4 left-4 flex justify-between pointer-events-none">
                    <div className="pointer-events-auto">
                      <CinematicCameraController
                        currentPreset={cameraPreset}
                        onSelectPreset={setCameraPreset}
                        isFullscreen={isFullscreen}
                        onToggleFullscreen={toggleFullscreen}
                      />
                    </div>
                  </div>

                  {/* Touch guide indicator */}
                  <div className="absolute bottom-3 left-4 text-[10px] text-slate-400 bg-slate-950/70 px-2.5 py-1 rounded-full border border-white/10 pointer-events-none backdrop-blur-md">
                    اسحب للتدوير 360° • عجلة الفأرة للتكبير والاقتراب
                  </div>
                </>
              )}
            </div>

            {/* Cyber-Lab Live Telemetry HUD */}
            <CyberLabHUD
              title={`مؤشرات ${systemType === 'circulatory' ? 'الجهاز الدوري' : systemType === 'respiratory' ? 'الجهاز التنفسي' : systemType === 'nervous' ? 'الجهاز العصبي' : 'الجهاز الهضمي'}`}
              statusBadge="VITAL TELEMETRY"
              metrics={hudMetrics}
              showWaveform={true}
              waveformColor={systemType === 'circulatory' ? '#ef4444' : systemType === 'respiratory' ? '#06b6d4' : systemType === 'nervous' ? '#a855f7' : '#f59e0b'}
              waveformSpeed={activeWaveformSpeed}
            />
          </div>

          {/* Interactive Parameters, AI Co-Pilot & Challenge Sidebar (4 Cols) */}
          <div className="lg:col-span-4 space-y-4">

            {/* Live AI Lab Co-Pilot */}
            <LiveAILabCoPilot
              simName="أجهزة جسم الإنسان"
              subject="biology"
              liveHint={liveHint}
              currentParameters={{
                'النظام النشط': systemType,
                'نبضات القلب': `${heartRate} BPM`,
                'النتاج القلبي': `${cardiacOutput} L/min`,
                'معدل التنفس': `${respRate} /min`,
                'التهوية الدقيقة': `${minuteVentilation} L/min`,
                'تردد السيالات': `${firingRate} Hz`,
                'حموضة المعدة': `${acidPh.toFixed(1)} pH`,
              }}
            />

            {/* Parameter Adjustment Card */}
            <Card className="bg-slate-950/80 border-white/10 text-white backdrop-blur-xl rounded-2xl shadow-xl">
              <CardHeader className="pb-3 border-b border-white/[0.08]">
                <CardTitle className="text-sm font-bold flex items-center justify-between">
                  <span className="flex items-center gap-2">
                    <Activity className="w-4 h-4 text-cyan-400" />
                    <span>المعاملات الفسيولوجية التفاعلية</span>
                  </span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={resetParameters}
                    className="h-7 px-2 text-[11px] text-slate-400 hover:text-white"
                    title="إعادة القيم الافتراضية"
                  >
                    <RotateCcw className="w-3.5 h-3.5 ml-1" />
                    إعادة ضبط
                  </Button>
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4 space-y-5">
                {systemType === 'circulatory' && (
                  <>
                    <div className="space-y-2">
                      <div className="flex justify-between text-xs">
                        <span className="text-slate-300 font-semibold">معدل نبضات القلب (HR):</span>
                        <span className="font-mono font-bold text-red-400">{heartRate} BPM</span>
                      </div>
                      <Slider
                        value={[heartRate]}
                        onValueChange={(val) => setHeartRate(val[0])}
                        min={45}
                        max={165}
                        step={1}
                        className="cursor-pointer"
                      />
                    </div>

                    <div className="space-y-2">
                      <div className="flex justify-between text-xs">
                        <span className="text-slate-300 font-semibold">حجم الضربة (Stroke Volume):</span>
                        <span className="font-mono font-bold text-purple-300">{strokeVolume} mL</span>
                      </div>
                      <Slider
                        value={[strokeVolume]}
                        onValueChange={(val) => setStrokeVolume(val[0])}
                        min={45}
                        max={110}
                        step={1}
                        className="cursor-pointer"
                      />
                    </div>
                  </>
                )}

                {systemType === 'respiratory' && (
                  <>
                    <div className="space-y-2">
                      <div className="flex justify-between text-xs">
                        <span className="text-slate-300 font-semibold">معدل التنفس (Respiratory Rate):</span>
                        <span className="font-mono font-bold text-cyan-300">{respRate} نفس/دقيقة</span>
                      </div>
                      <Slider
                        value={[respRate]}
                        onValueChange={(val) => setRespRate(val[0])}
                        min={8}
                        max={35}
                        step={1}
                        className="cursor-pointer"
                      />
                    </div>

                    <div className="space-y-2">
                      <div className="flex justify-between text-xs">
                        <span className="text-slate-300 font-semibold">حجم المد التنفسي (Tidal Volume):</span>
                        <span className="font-mono font-bold text-emerald-300">{tidalVolume} mL</span>
                      </div>
                      <Slider
                        value={[tidalVolume]}
                        onValueChange={(val) => setTidalVolume(val[0])}
                        min={300}
                        max={800}
                        step={25}
                        className="cursor-pointer"
                      />
                    </div>
                  </>
                )}

                {systemType === 'nervous' && (
                  <div className="space-y-2">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-300 font-semibold">تردد السيالات العصبية:</span>
                      <span className="font-mono font-bold text-purple-300">{firingRate} Hz</span>
                    </div>
                    <Slider
                      value={[firingRate]}
                      onValueChange={(val) => setFiringRate(val[0])}
                      min={5}
                      max={55}
                      step={1}
                      className="cursor-pointer"
                    />
                  </div>
                )}

                {systemType === 'digestive' && (
                  <div className="space-y-2">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-300 font-semibold">درجة حموضة المعدة (pH):</span>
                      <span className="font-mono font-bold text-amber-300">{acidPh.toFixed(1)}</span>
                    </div>
                    <Slider
                      value={[acidPh]}
                      onValueChange={(val) => setAcidPh(val[0])}
                      min={1.2}
                      max={5.0}
                      step={0.1}
                      className="cursor-pointer"
                    />
                  </div>
                )}

                <div className="pt-2 border-t border-white/[0.08] flex items-center justify-between text-[11px] text-slate-400">
                  <span>الحالة الفسيولوجية:</span>
                  <span className={`font-bold ${isPlaying ? 'text-emerald-400' : 'text-amber-400'}`}>
                    {isPlaying ? 'تفاعل ديناميكي نشط' : 'متوقف مؤقتاً'}
                  </span>
                </div>
              </CardContent>
            </Card>

            {/* Timed Challenge Mode (preserved) */}
            <LabChallengeEngine challenges={challenges} />
          </div>
        </div>

        {/* Comprehensive Interactive Comprehension Quiz (24 Questions across 8 Body Systems) */}
        <section aria-label="اختبار الفهم الشامل لأجهزة جسم الإنسان" className="pt-2">
          <QuizSection
            title="اختبار الفهم الشامل: أجهزة جسم الإنسان (بنك 24 سؤالاً)"
            questions={HUMAN_BODY_QUIZ_QUESTIONS}
            roundSize={6}
          />
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default HumanBodySimulation;
