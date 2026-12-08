import { useState, useEffect, useRef, useCallback } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Lightbulb, Trash2, Grid, Sparkles, Rainbow, Eye, Settings, Play } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { PageShell, PageHeader } from '@/components/layout/PageShell';
import {
  useAdvancedOptics,
  OpticalElement,
  MAX_LIGHT_SOURCES,
  MAX_TOTAL_RAYS,
} from '@/hooks/useAdvancedOptics';
import QuizSection from '@/components/simulations/QuizSection';

const ELEMENT_TYPES = [
  { type: 'light-source' as const, name: 'مصدر ضوء', icon: '💡', color: '#FFD700' },
  { type: 'convex-lens' as const, name: 'عدسة محدبة', icon: '🔍', color: '#00BFFF' },
  { type: 'concave-lens' as const, name: 'عدسة مقعرة', icon: '👓', color: '#1E90FF' },
  { type: 'plane-mirror' as const, name: 'مرآة مستوية', icon: '🪞', color: '#C0C0C0' },
  { type: 'convex-mirror' as const, name: 'مرآة محدبة', icon: '🔵', color: '#87CEEB' },
  { type: 'concave-mirror' as const, name: 'مرآة مقعرة', icon: '🔴', color: '#FF6B6B' },
  { type: 'prism' as const, name: 'منشور', icon: '🔺', color: '#9B59B6' },
];

const PRESETS = [
  { id: 'refraction', name: 'انكسار الضوء', icon: '🔍' },
  { id: 'prism-rainbow', name: 'قوس قزح', icon: '🌈' },
  { id: 'lens-focus', name: 'تركيز العدسات', icon: '🎯' },
  { id: 'mirror-reflection', name: 'انعكاس المرآة', icon: '🪞' },
];

const OPTICS_QUIZ_QUESTIONS = [
  {
    question: 'ماذا يمثّل معامل الانكسار المطلق لوسط شفاف (n = c / v)؟',
    options: [
      'النسبة بين سرعة الضوء في الفراغ إلى سرعته في ذلك الوسط، وهو دائماً أكبر من أو يساوي 1',
      'النسبة بين سرعة الضوء في الوسط إلى سرعته في الفراغ، وهو دائماً أقل من 1',
      'حاصل ضرب سرعة الضوء في الفراغ في طوله الموجي داخل الوسط',
      'الزاوية التي يسقط بها الشعاع الضوئي على السطح الفاصل بين الوسطين',
    ],
    correctIndex: 0,
    explanation:
      'معامل الانكسار المطلق يُعرَّف بالعلاقة n = c / v، أي نسبة سرعة الضوء في الفراغ (c) إلى سرعته داخل الوسط (v)، وبما أن سرعة الضوء في الوسط الشفاف أقل من سرعته في الفراغ فإن n ≥ 1.',
  },
  {
    question:
      'عندما ينتقل شعاع ضوئي مائلاً من الهواء (n₁ = 1.00) إلى الزجاج (n₂ = 1.50)، كيف ينحرف الشعاع عند السطح الفاصل؟',
    options: [
      'ينكسر مبتعداً عن العمود المقام وتزداد سرعته',
      'ينكسر مقترباً من العمود المقام وتقل سرعته',
      'يمر على استقامته دون انحراف وتبقى سرعته ثابتة',
      'ينعكس كلياً نحو الهواء مهما كانت زاوية السقوط',
    ],
    correctIndex: 1,
    explanation:
      'عند انتقال الضوء من وسط أقل كثافة ضوئية (n₁ = 1.00) إلى وسط أكبر كثافة ضوئية (n₂ = 1.50) تقل سرعته، ووفق قانون سنل تكون زاوية الانكسار أصغر من زاوية السقوط فينكسر مقترباً من العمود المقام.',
  },
  {
    question:
      'يسقط شعاع ضوئي من وسط معامل انكساره n₁ = 1.50 بزاوية سقوط θ₁ = 30° على سطح فاصل مع الهواء (n₂ = 1.00). ما مقدار زاوية الانكسار θ₂؟ (علماً أن sin(30°) = 0.5 و sin(48.6°) ≈ 0.75)',
    options: ['19.5°', '30°', '48.6°', '60°'],
    correctIndex: 2,
    explanation:
      'بتطبيق قانون سنل: n₁ sin(θ₁) = n₂ sin(θ₂)، نحصل على 1.50 × sin(30°) = 1.00 × sin(θ₂)، أي sin(θ₂) = 0.75، ومنها θ₂ ≈ 48.6° (مبتعداً عن العمود المقام).',
  },
  {
    question: 'ما الشرطان اللازمان لحدوث ظاهرة الانعكاس الكلي الداخلي لشعاع ضوئي؟',
    options: [
      'انتقال الضوء من وسط أقل معامل انكسار إلى وسط أكبر معامل انكسار، وبزاوية سقوط أصغر من الزاوية الحرجة',
      'انتقال الضوء من وسط أكبر معامل انكسار إلى وسط أقل معامل انكسار، وبزاوية سقوط أكبر من الزاوية الحرجة',
      'سقوط الضوء عمودياً على السطح الفاصل بين أي وسطين شفافين مختلفين',
      'تساوي معامل انكسار الوسطين تماماً مع سقوط الشعاع بزاوية 45°',
    ],
    correctIndex: 1,
    explanation:
      'يحدث الانعكاس الكلي الداخلي فقط عندما ينتقل الضوء من وسط معامل انكساره أكبر إلى وسط معامل انكساره أقل (n₁ > n₂)، وتكون زاوية السقوط أكبر من الزاوية الحرجة (θ₁ > θc حيث sin(θc) = n₂ / n₁).',
  },
  {
    question:
      'ما الفرق الأساسي في سلوك الأشعة المتوازية الموازية للمحور البصري عند مرورها عبر عدسة محدبة مقارنةً بعدسة مقعرة؟',
    options: [
      'العدسة المحدبة تفرّق الأشعة، بينما العدسة المقعرة تجمّعها في بؤرة حقيقية',
      'العدسة المحدبة تجمّع الأشعة في بؤرة حقيقية، بينما العدسة المقعرة تفرّقها بحيث تبدو صادرة من بؤرة افتراضية',
      'كلتا العدستين تجمّعان الأشعة في النقطة نفسها ولكن على مسافتين مختلفتين',
      'العدسة المقعرة تعكس الأشعة إلى الخلف، بينما العدسة المحدبة تمتصها بالكامل',
    ],
    correctIndex: 1,
    explanation:
      'العدسة المحدبة (المجمِّعة) تكسر الأشعة المتوازية نحو المحور البصري لتتجمع في بؤرة حقيقية، أما العدسة المقعرة (المفرِّقة) فتُبعد الأشعة عن المحور بحيث تتقاطع امتداداتها في بؤرة افتراضية.',
  },
  {
    question:
      'وُضع جسم على بُعد dₒ = 30 cm أمام عدسة محدبة بعدها البؤري f = +10 cm. باستخدام معادلة العدسة الرقيقة (1/f = 1/dₒ + 1/dᵢ) واصطلاح الإشارات (f > 0 للمحدبة، dₒ > 0 للجسم الحقيقي، dᵢ > 0 للصورة الحقيقية خلف العدسة)، ما بُعد الصورة المتكونة dᵢ ونوعها؟',
    options: [
      'dᵢ = +15 cm، صورة حقيقية',
      'dᵢ = -15 cm، صورة افتراضية',
      'dᵢ = +7.5 cm، صورة حقيقية',
      'dᵢ = +20 cm، صورة حقيقية',
    ],
    correctIndex: 0,
    explanation:
      'من المعادلة 1/dᵢ = 1/f - 1/dₒ = 1/10 - 1/30 = 2/30 = 1/15، إذن dᵢ = +15 cm، والإشارة الموجبة تعني أن الصورة حقيقية وتتكون خلف العدسة.',
  },
  {
    question: 'ما الفارق العلمي الدقيق بين الصورة الحقيقية والصورة الافتراضية (التقديرية)؟',
    options: [
      'الصورة الحقيقية تتكوّن من تقاطع امتدادات الأشعة ولا يمكن استقبالها على حاجز',
      'الصورة الافتراضية تتكوّن دائماً مقلوبة ويمكن استقبالها مباشرة على شاشة',
      'الصورة الحقيقية تتكوّن من التقاء الأشعة الفعلية ويمكن استقبالها على حاجز، بينما الافتراضية تتكوّن من تقاطع امتدادات الأشعة ولا يمكن استقبالها على حاجز',
      'الصورة الحقيقية تتكوّن في المرايا فقط، بينما الصورة الافتراضية تتكوّن في العدسات فقط',
    ],
    correctIndex: 2,
    explanation:
      'تتشكّل الصورة الحقيقية عند التقاء الأشعة الضوئية فعلياً لذا يمكن عرضها على شاشة، أما الصورة الافتراضية فتنتج عن تلاقي امتدادات الأشعة المتفرقة ولا يمكن استقبالها على حاجز.',
  },
  {
    question:
      'في عدسة محدبة بعدها البؤري f = +15 cm، ماذا يحدث للصورة عندما نُقرِّب الجسم من العدسة ليصبح على بُعد dₒ = 10 cm (أصغر من البعد البؤري)؟ (وفق اصطلاح الإشارات: f > 0 للمحدبة و dᵢ < 0 للصورة الافتراضية في جهة الجسم)',
    options: [
      'تتكوّن صورة حقيقية ومصغّرة على بُعد 30 cm خلف العدسة',
      'تتكوّن صورة افتراضية ومعتدلة ومكبّرة في جهة الجسم نفسها (dᵢ = -30 cm)',
      'لا تتكوّن أي صورة لأن الأشعة تخرج متوازية إلى ما لا نهاية',
      'تتكوّن صورة حقيقية مساوية لحجم الجسم تماماً',
    ],
    correctIndex: 1,
    explanation:
      'بتطبيق 1/dᵢ = 1/15 - 1/10 = -1/30 نجد dᵢ = -30 cm؛ وبما أن dₒ < f تعمل العدسة المحدبة كعدسة مكبّرة فتُكوّن صورة افتراضية معتدلة ومكبّرة في جهة الجسم نفسها.',
  },
  {
    question:
      'يسقط شعاع ضوئي على مرآة مستوية بحيث يصنع زاوية مقدارها 35° مع سطح المرآة نفسه. ما مقدار زاوية الانعكاس؟',
    options: ['35°', '55°', '70°', '90°'],
    correctIndex: 1,
    explanation:
      'تُقاس زاويتا السقوط والانعكاس دائماً بالنسبة للعمود المقام على السطح العاكس وليس بالنسبة للسطح نفسه؛ إذن زاوية السقوط = 90° - 35° = 55°، ووفق قانون الانعكاس تكون زاوية الانعكاس مساوية لها وتساوي 55°.',
  },
  {
    question: 'أي العبارات التالية تعبّر بدقة عن قانونَي الانعكاس في البصريات الهندسية؟',
    options: [
      'زاوية السقوط تساوي زاوية الانعكاس، ويقع الشعاع الساقط والشعاع المنعكس والعمود المقام في مستوى واحد عمودي على السطح العاكس',
      'زاوية الانعكاس تساوي ضعف زاوية السقوط، ويتغيّر تردد الضوء بعد الانعكاس',
      'زاوية السقوط تساوي زاوية الانعكاس في المرايا المستوية فقط ولا ينطبق ذلك على المرايا الكروية',
      'الشعاع المنعكس يكون دائماً موازياً لسطح المرآة مهما كانت زاوية السقوط',
    ],
    correctIndex: 0,
    explanation:
      'ينص قانونا الانعكاس على تساوي زاوية السقوط وزاوية الانعكاس (θᵢ = θᵣ) بالنسبة للعمود المقام، وعلى وقوع الشعاع الساقط والمنعكس والعمود المقام في مستوى واحد، وينطبق ذلك على جميع الأسطح العاكسة.',
  },
  {
    question: 'ما الفرق بين الانعكاس المنتظم والانعكاس المنتشر (غير المنتظم)؟',
    options: [
      'في الانعكاس المنتشر لا ينطبق قانون الانعكاس على الأشعة الضوئية',
      'في الانعكاس المنتظم تنعكس الأشعة المتوازية متوازيةً عن سطح أملس فتتكوّن صورة واضحة، بينما في المنتشر تتشتت في اتجاهات متعددة عن سطح خشن رغم انطباق قانون الانعكاس عند كل نقطة',
      'الانعكاس المنتظم يحدث للضوء الأبيض فقط، بينما المنتشر يحدث للألوان الأحادية',
      'الانعكاس المنتظم يمتص معظم الضوء، بينما المنتشر يعكس 100% من الضوء',
    ],
    correctIndex: 1,
    explanation:
      'عند السطح الأملس تكون الأعمدة المقامة متوازية فتنعكس الأشعة متوازية (انعكاس منتظم)، أما على السطح الخشن فتختلف اتجاهات الأعمدة المقامة عند كل نقطة فتتشتت الأشعة في كل الاتجاهات مع بقاء قانون الانعكاس محققاً عند كل نقطة.',
  },
  {
    question: 'لماذا يتحلل الضوء الأبيض إلى ألوان الطيف المرئي عند مروره عبر منشور زجاجي؟',
    options: [
      'لأن المنشور يولّد ألواناً جديدة من خلال تفاعل كيميائي مع الضوء',
      'لأن معامل انكسار الزجاج يعتمد على الطول الموجي للضوء (وفق علاقة كوشي)، فتتغير سرعة كل لون وزاوية انكساره بمقدار مختلف',
      'لأن جميع ألوان الضوء تتحرك بالسرعة نفسها داخل الزجاج ولكنها تنعكس عن القاعدة',
      'لأن المنشور يمتص جميع الألوان ويسمح بمرور اللونين الأحمر والبنفسجي فقط',
    ],
    correctIndex: 1,
    explanation:
      'الضوء الأبيض مزيج من أطوال موجية مختلفة؛ وبما أن معامل انكسار الزجاج يتغير بتغير الطول الموجي n(λ) = A + B/λ²، فإن كل لون ينكسر بزاوية مختلفة فتنفصل الألوان.',
  },
  {
    question:
      'عند مرور حزمة من الضوء الأبيض عبر منشور زجاجي، أي لونين يمثلان أقل انحراف وأكبر انحراف على الترتيب؟',
    options: [
      'البنفسجي أقل انحرافاً، والأحمر أكبر انحرافاً',
      'الأخضر أقل انحرافاً، والأصفر أكبر انحرافاً',
      'الأحمر أقل انحرافاً (لطوله الموجي الأطول ومعامل انكساره الأقل)، والبنفسجي أكبر انحرافاً (لطوله الموجي الأقصر ومعامل انكساره الأكبر)',
      'جميع الألوان تنحرف بالزاوية نفسها ولكنها تظهر متباعدة بسبب سُمك المنشور',
    ],
    correctIndex: 2,
    explanation:
      'اللون الأحمر يمتلك أطول طول موجي في الطيف المرئي فيكون معامل انكساره في الزجاج أصغر وانحرافه أقل، بينما البنفسجي يمتلك أقصر طول موجي فيكون معامل انكساره أكبر وانحرافه أكبر.',
  },
  {
    question:
      'ما الترتيب الصحيح لألوان الطيف المرئي من الأطول طولاً موجياً (الأقل انحرافاً) إلى الأقصر طولاً موجياً (الأكبر انحرافاً)؟',
    options: [
      'بنفسجي، نيلي، أزرق، أخضر، أصفر، برتقالي، أحمر',
      'أحمر، أصفر، برتقالي، أخضر، أزرق، نيلي، بنفسجي',
      'أحمر، برتقالي، أصفر، أخضر، أزرق، نيلي، بنفسجي',
      'أزرق، أخضر، أصفر، برتقالي، أحمر، نيلي، بنفسجي',
    ],
    correctIndex: 2,
    explanation:
      'ترتيب ألوان الطيف المرئي من الأطول طولاً موجياً إلى الأقصر هو: أحمر، برتقالي، أصفر، أخضر، أزرق، نيلي، بنفسجي.',
  },
];

const OpticsLabSimulation = () => {
  const navigate = useNavigate();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  
  const {
    state,
    addElement,
    removeElement,
    updateElement,
    selectElement,
    moveElement,
    toggleGrid,
    toggleDispersion,
    setRayCount,
    clearAll,
    loadPreset,
    SPECTRUM_COLORS
  } = useAdvancedOptics();

  const [draggedElement, setDraggedElement] = useState<string | null>(null);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [canvasSize] = useState({ width: 1000, height: 500 });
  const [isAnimating, setIsAnimating] = useState(true);

  // Store latest state & animation phase in refs so rAF NEVER triggers 60fps React re-renders
  const stateRef = useRef(state);
  stateRef.current = state;
  const phaseRef = useRef(0);
  const animationRef = useRef<number | null>(null);

  const drawScene = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const current = stateRef.current;
    const phase = phaseRef.current;
    const width = canvas.width;
    const height = canvas.height;

    // Clear with clean dark optical bench gradient
    const bgGradient = ctx.createLinearGradient(0, 0, width, height);
    bgGradient.addColorStop(0, '#0a0a1a');
    bgGradient.addColorStop(0.5, '#0d1025');
    bgGradient.addColorStop(1, '#0a0a1a');
    ctx.fillStyle = bgGradient;
    ctx.fillRect(0, 0, width, height);

    // Draw grid in a single batched path (fast)
    if (current.showGrid) {
      ctx.strokeStyle = 'rgba(100, 150, 255, 0.08)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = 0; x < width; x += 50) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
      }
      for (let y = 0; y < height; y += 50) {
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
      }
      ctx.stroke();
    }

    // Draw optical axis
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.setLineDash([10, 10]);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, height / 2);
    ctx.lineTo(width, height / 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Batch rays by color using hardware-friendly additive blending (ZERO allocation per frame)
    const segmentsByColor = current.segmentsByColor;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.shadowBlur = 0;
    const pulseWidth = 5.0 + Math.sin(phase) * 1.0;

    for (const color in segmentsByColor) {
      const segs = segmentsByColor[color];
      if (!segs || segs.length === 0) continue;

      ctx.strokeStyle = color;
      ctx.beginPath();
      for (let i = 0; i < segs.length; i++) {
        ctx.moveTo(segs[i].x1, segs[i].y1);
        ctx.lineTo(segs[i].x2, segs[i].y2);
      }

      // Pass 1: Soft neon halo (batched — 1 draw call per color!)
      ctx.lineWidth = pulseWidth;
      ctx.globalAlpha = 0.22;
      ctx.stroke();

      // Pass 2: Crisp bright optical beam
      ctx.lineWidth = 1.8;
      ctx.globalAlpha = 0.88;
      ctx.stroke();
    }
    ctx.restore();

    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;

    // Draw optical elements
    current.elements.forEach((element) => {
      const isSelected = element.id === current.selectedElement;

      ctx.save();
      ctx.translate(element.x, element.y);
      ctx.rotate((element.rotation * Math.PI) / 180);

      if (element.type === 'light-source') {
        const glowSize = 32 + Math.sin(phase * 2) * 4;

        const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, glowSize);
        gradient.addColorStop(0, 'rgba(255, 215, 0, 1)');
        gradient.addColorStop(0.35, 'rgba(255, 180, 0, 0.55)');
        gradient.addColorStop(0.7, 'rgba(255, 140, 0, 0.22)');
        gradient.addColorStop(1, 'rgba(255, 100, 0, 0)');
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(0, 0, glowSize, 0, Math.PI * 2);
        ctx.fill();

        const coreGradient = ctx.createRadialGradient(0, 0, 0, 0, 0, 14);
        coreGradient.addColorStop(0, '#FFFFFF');
        coreGradient.addColorStop(0.5, '#FFD700');
        coreGradient.addColorStop(1, '#FFA500');
        ctx.fillStyle = coreGradient;
        ctx.beginPath();
        ctx.arc(0, 0, 14, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.beginPath();
        ctx.moveTo(-24, 0);
        ctx.lineTo(-14, -7);
        ctx.lineTo(-14, 7);
        ctx.closePath();
        ctx.fill();
      } else if (element.type.includes('lens')) {
        const isConvex = element.type === 'convex-lens';
        const lensGradient = ctx.createLinearGradient(-15, 0, 15, 0);
        lensGradient.addColorStop(0, 'rgba(100, 200, 255, 0.12)');
        lensGradient.addColorStop(0.5, 'rgba(150, 220, 255, 0.32)');
        lensGradient.addColorStop(1, 'rgba(100, 200, 255, 0.12)');

        ctx.fillStyle = lensGradient;
        ctx.strokeStyle = isSelected ? '#00ff88' : '#00BFFF';
        ctx.lineWidth = isSelected ? 4 : 3;

        ctx.beginPath();
        if (isConvex) {
          ctx.ellipse(0, 0, 12, element.height / 2, 0, 0, Math.PI * 2);
        } else {
          ctx.moveTo(-8, -element.height / 2);
          ctx.quadraticCurveTo(8, -element.height / 4, 8, 0);
          ctx.quadraticCurveTo(8, element.height / 4, -8, element.height / 2);
          ctx.quadraticCurveTo(-20, element.height / 4, -20, 0);
          ctx.quadraticCurveTo(-20, -element.height / 4, -8, -element.height / 2);
        }
        ctx.fill();
        ctx.stroke();

        const f = Math.abs(element.focalLength);
        ctx.fillStyle = '#FFD700';
        ctx.beginPath();
        ctx.arc(-f, 0, 4.5, 0, Math.PI * 2);
        ctx.arc(f, 0, 4.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#FDE047';
        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('F', -f, -10);
        ctx.fillText('F', f, -10);

        ctx.fillStyle = '#38bdf8';
        ctx.font = '12px Cairo, Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(isConvex ? 'عدسة محدبة' : 'عدسة مقعرة', 0, element.height / 2 + 20);
      } else if (element.type.includes('mirror')) {
        const halfH = element.height / 2;
        ctx.strokeStyle = isSelected ? '#00ff88' : '#CBD5E1';
        ctx.lineWidth = isSelected ? 5 : 4;

        ctx.beginPath();
        if (element.type === 'plane-mirror') {
          ctx.moveTo(0, -halfH);
          ctx.lineTo(0, halfH);
          ctx.stroke();

          ctx.beginPath();
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.55)';
          ctx.lineWidth = 1;
          for (let i = -halfH; i < halfH; i += 10) {
            ctx.moveTo(0, i);
            ctx.lineTo(-8, i + 8);
          }
          ctx.stroke();
        } else if (element.type === 'concave-mirror') {
          const curveDepth = Math.min(22, halfH * 0.25);
          ctx.moveTo(curveDepth, -halfH);
          ctx.quadraticCurveTo(-curveDepth, 0, curveDepth, halfH);
          ctx.stroke();
        } else {
          const curveDepth = Math.min(22, halfH * 0.25);
          ctx.moveTo(-curveDepth, -halfH);
          ctx.quadraticCurveTo(curveDepth, 0, -curveDepth, halfH);
          ctx.stroke();
        }

        if (element.type === 'concave-mirror' || element.type === 'convex-mirror') {
          const f = Math.abs(element.focalLength);
          const focalX = element.type === 'concave-mirror' ? f : -f;
          ctx.fillStyle = '#FFD700';
          ctx.beginPath();
          ctx.arc(focalX, 0, 4.5, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#FDE047';
          ctx.font = 'bold 11px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('F', focalX, -10);
        }

        const mirrorLabel =
          element.type === 'plane-mirror'
            ? 'مرآة مستوية'
            : element.type === 'concave-mirror'
              ? 'مرآة مقعرة'
              : 'مرآة محدبة';
        ctx.fillStyle = '#CBD5E1';
        ctx.font = '12px Cairo, Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(mirrorLabel, 0, halfH + 20);
      } else if (element.type === 'prism') {
        const prismGradient = ctx.createLinearGradient(-40, -40, 40, 40);
        prismGradient.addColorStop(0, 'rgba(255, 0, 0, 0.22)');
        prismGradient.addColorStop(0.33, 'rgba(255, 255, 0, 0.22)');
        prismGradient.addColorStop(0.67, 'rgba(0, 128, 255, 0.22)');
        prismGradient.addColorStop(1, 'rgba(139, 0, 255, 0.22)');

        ctx.fillStyle = prismGradient;
        ctx.strokeStyle = isSelected ? '#00ff88' : '#A855F7';
        ctx.lineWidth = isSelected ? 4 : 3;

        ctx.beginPath();
        ctx.moveTo(0, -45);
        ctx.lineTo(40, 35);
        ctx.lineTo(-40, 35);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-15, -20);
        ctx.lineTo(-5, 10);
        ctx.stroke();

        ctx.fillStyle = '#C084FC';
        ctx.font = '12px Cairo, Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('منشور', 0, 54);
      }

      if (isSelected) {
        ctx.strokeStyle = '#00ff88';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 5]);
        ctx.strokeRect(-50, -70, 100, 140);
        ctx.setLineDash([]);
      }

      ctx.restore();
    });

    // Spectrum legend
    if (current.showDispersion && current.rays.length > 0) {
      const legendX = 20;
      const legendY = height - 100;
      ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
      ctx.fillRect(legendX - 10, legendY - 10, 120, 90);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
      ctx.strokeRect(legendX - 10, legendY - 10, 120, 90);

      ctx.fillStyle = '#fff';
      ctx.font = 'bold 12px Arial';
      ctx.fillText('الطيف المرئي', legendX, legendY + 5);

      SPECTRUM_COLORS.forEach((spectrum, i) => {
        ctx.fillStyle = spectrum.color;
        ctx.fillRect(legendX, legendY + 15 + i * 10, 15, 8);
        ctx.fillStyle = '#fff';
        ctx.font = '10px Arial';
        ctx.fillText(spectrum.name, legendX + 20, legendY + 22 + i * 10);
      });
    }
  }, [SPECTRUM_COLORS]);

  // Single clean requestAnimationFrame loop (zero React setState calls inside rAF!)
  useEffect(() => {
    if (!isAnimating) {
      drawScene();
      return;
    }

    let lastTime = 0;
    const loop = (time: number) => {
      // Smooth 60fps render loop when tab is active
      if (!document.hidden && time - lastTime >= 16) {
        phaseRef.current = (phaseRef.current + 0.05) % (Math.PI * 2);
        drawScene();
        lastTime = time;
      }
      animationRef.current = requestAnimationFrame(loop);
    };

    animationRef.current = requestAnimationFrame(loop);
    return () => {
      if (animationRef.current !== null) {
        cancelAnimationFrame(animationRef.current);
        animationRef.current = null;
      }
    };
  }, [isAnimating, drawScene]);

  // Immediate redraw whenever elements/rays/grid change (even if animation is paused)
  useEffect(() => {
    drawScene();
  }, [state, drawScene]);

  // Convert pointer event accurately into logical canvas coordinates
  const getCanvasPoint = useCallback((clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;
    return {
      x: ((clientX - rect.left) / rect.width) * canvas.width,
      y: ((clientY - rect.top) / rect.height) * canvas.height,
    };
  }, []);

  // Throttled drag updates via requestAnimationFrame to eliminate event backlog and freezes
  const dragRafRef = useRef<number | null>(null);
  const pendingMoveRef = useRef<{ id: string; x: number; y: number } | null>(null);

  const handlePointerDown = useCallback(
    (clientX: number, clientY: number) => {
      const pt = getCanvasPoint(clientX, clientY);
      if (!pt) return;

      const clickedElement = state.elements.find((el) => Math.hypot(el.x - pt.x, el.y - pt.y) < 50);

      if (clickedElement) {
        setDraggedElement(clickedElement.id);
        setDragOffset({ x: pt.x - clickedElement.x, y: pt.y - clickedElement.y });
        selectElement(clickedElement.id);
      } else {
        selectElement(null);
      }
    },
    [state.elements, selectElement, getCanvasPoint],
  );

  const handlePointerMove = useCallback(
    (clientX: number, clientY: number) => {
      if (!draggedElement) return;
      const pt = getCanvasPoint(clientX, clientY);
      if (!pt) return;

      const x = Math.max(50, Math.min(pt.x - dragOffset.x, canvasSize.width - 50));
      const y = Math.max(50, Math.min(pt.y - dragOffset.y, canvasSize.height - 50));

      pendingMoveRef.current = { id: draggedElement, x, y };

      if (dragRafRef.current === null) {
        dragRafRef.current = requestAnimationFrame(() => {
          dragRafRef.current = null;
          if (pendingMoveRef.current) {
            moveElement(pendingMoveRef.current.id, pendingMoveRef.current.x, pendingMoveRef.current.y);
          }
        });
      }
    },
    [draggedElement, dragOffset, moveElement, canvasSize, getCanvasPoint],
  );

  const handlePointerUp = useCallback(() => {
    if (dragRafRef.current !== null) {
      cancelAnimationFrame(dragRafRef.current);
      dragRafRef.current = null;
    }
    if (pendingMoveRef.current) {
      moveElement(pendingMoveRef.current.id, pendingMoveRef.current.x, pendingMoveRef.current.y);
      pendingMoveRef.current = null;
    }
    setDraggedElement(null);
  }, [moveElement]);

  useEffect(() => {
    return () => {
      if (dragRafRef.current !== null) {
        cancelAnimationFrame(dragRafRef.current);
        dragRafRef.current = null;
      }
    };
  }, []);

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    handlePointerDown(e.clientX, e.clientY);
  };
  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    handlePointerMove(e.clientX, e.clientY);
  };
  const handleMouseUp = () => {
    handlePointerUp();
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLCanvasElement>) => {
    if (e.touches.length > 0) {
      handlePointerDown(e.touches[0].clientX, e.touches[0].clientY);
    }
  };
  const handleTouchMove = (e: React.TouchEvent<HTMLCanvasElement>) => {
    if (e.touches.length > 0) {
      handlePointerMove(e.touches[0].clientX, e.touches[0].clientY);
    }
  };
  const handleTouchEnd = () => {
    handlePointerUp();
  };

  const handleAddElement = (type: OpticalElement['type']) => {
    const x = type === 'light-source' ? canvasSize.width - 100 : canvasSize.width / 2;
    const y = canvasSize.height / 2;
    const res = addElement(type, x, y);
    if (!res.ok && res.reason) {
      toast.warning(res.reason);
    }
  };

  const selectedEl = state.elements.find(e => e.id === state.selectedElement);
  const lightSourceCount = state.elements.filter((e) => e.type === 'light-source').length;

  const isGJU = sessionStorage.getItem('gju_mode') === 'true';

  return (
    <PageShell>
      <PageHeader
        title="مختبر البصريات التفاعلي"
        description="استكشف انكسار الضوء وانعكاسه وتشتت الألوان عبر العدسات والمرايا والمنشور الزجاجي."
        icon={Lightbulb}
        crumbs={[
          { label: 'الرئيسية', to: '/' },
          {
            label: isGJU ? 'مستقبل التكنولوجيا' : 'المحاكاة العلمية',
            to: isGJU ? '/gju-competition' : '/scientific-simulations',
          },
          { label: 'مختبر البصريات التفاعلي' },
        ]}
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate(isGJU ? '/gju-competition' : '/scientific-simulations')}
            className="gap-2"
          >
            <ArrowRight size={16} />
            {isGJU ? 'العودة لمستقبل التكنولوجيا' : 'العودة للمحاكاة'}
          </Button>
        }
      />

      <div className="grid grid-cols-1 xl:grid-cols-4 gap-6">
        {/* Canvas Area */}
        <div className="xl:col-span-3 space-y-4">
          <Card className="rounded-3xl border border-border bg-card shadow-sm">
            <CardContent className="p-3 sm:p-5">
              <div ref={containerRef} className="relative">
                <canvas
                  ref={canvasRef}
                  width={canvasSize.width}
                  height={canvasSize.height}
                  className="w-full aspect-[2/1] rounded-2xl border border-border cursor-crosshair shadow-inner touch-none"
                  onMouseDown={handleMouseDown}
                  onMouseMove={handleMouseMove}
                  onMouseUp={handleMouseUp}
                  onMouseLeave={handleMouseUp}
                  onTouchStart={handleTouchStart}
                  onTouchMove={handleTouchMove}
                  onTouchEnd={handleTouchEnd}
                  onTouchCancel={handleTouchEnd}
                />

                {/* Floating info */}
                <div
                  data-preserve-dark
                  className="absolute top-3 left-3 rounded-xl px-2.5 py-1.5 text-xs sm:text-sm border border-white/15 backdrop-blur-sm"
                  style={{ backgroundColor: 'rgba(10, 12, 26, 0.82)', color: '#facc15' }}
                >
                  <div className="flex items-center gap-1.5">
                    <span>←</span>
                    <span>اتجاه الضوء</span>
                  </div>
                </div>
              </div>

              {/* Element buttons */}
              <div className="mt-4 space-y-2">
                <p className="text-xs font-semibold text-muted-foreground">إضافة عناصر بصرية:</p>
                <div className="flex gap-2 flex-wrap">
                  {ELEMENT_TYPES.map((el) => {
                    const isLightAtMax = el.type === 'light-source' && lightSourceCount >= MAX_LIGHT_SOURCES;
                    return (
                      <Button
                        key={el.type}
                        variant="outline"
                        size="sm"
                        onClick={() => handleAddElement(el.type)}
                        className={`gap-1.5 rounded-xl border-border bg-background hover:bg-accent hover:text-accent-foreground ${isLightAtMax ? 'opacity-60' : ''}`}
                      >
                        <span className="text-base leading-none">{el.icon}</span>
                        <span>{el.name}</span>
                        {el.type === 'light-source' && (
                          <span className="text-[11px] font-mono text-muted-foreground">
                            ({lightSourceCount}/{MAX_LIGHT_SOURCES})
                          </span>
                        )}
                      </Button>
                    );
                  })}
                </div>
              </div>

              {/* Presets */}
              <div className="mt-4 pt-3 border-t border-border flex items-center gap-2 flex-wrap">
                <span className="text-xs font-semibold text-muted-foreground">أمثلة جاهزة:</span>
                {PRESETS.map((preset) => (
                  <Button
                    key={preset.id}
                    variant="secondary"
                    size="sm"
                    onClick={() => loadPreset(preset.id as 'refraction' | 'prism-rainbow' | 'lens-focus' | 'mirror-reflection')}
                    className="gap-1.5 rounded-xl"
                  >
                    <span>{preset.icon}</span>
                    <span>{preset.name}</span>
                  </Button>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Controls */}
        <div className="space-y-4">
          {/* Main Controls */}
          <Card className="rounded-3xl border border-border bg-card shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-bold flex items-center gap-2">
                <Settings size={18} className="text-primary" />
                التحكم بالمحاكاة
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium flex items-center gap-2 text-foreground">
                  <Rainbow size={16} className="text-primary" />
                  تشتت الألوان
                </label>
                <Switch
                  checked={state.showDispersion}
                  onCheckedChange={toggleDispersion}
                />
              </div>

              <div className="flex items-center justify-between">
                <label className="text-sm font-medium flex items-center gap-2 text-foreground">
                  <Grid size={16} className="text-primary" />
                  الشبكة
                </label>
                <Switch
                  checked={state.showGrid}
                  onCheckedChange={toggleGrid}
                />
              </div>

              <div className="flex items-center justify-between">
                <label className="text-sm font-medium flex items-center gap-2 text-foreground">
                  <Play size={16} className="text-primary" />
                  الحركة
                </label>
                <Switch
                  checked={isAnimating}
                  onCheckedChange={setIsAnimating}
                />
              </div>

              <div className="pt-2 border-t border-border">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <label className="text-sm font-medium text-foreground">عدد الأشعة لكل مصدر</label>
                  <span className="font-mono text-primary font-bold">
                    {state.rays.length} / {MAX_TOTAL_RAYS}
                  </span>
                </div>
                <Slider
                  value={[state.rayCount]}
                  onValueChange={([v]) => setRayCount(v)}
                  min={1}
                  max={15}
                  step={1}
                  className="mt-3"
                />
                <div className="flex justify-between text-xs text-muted-foreground mt-1.5">
                  <span>{state.rayCount} شعاع/لون</span>
                  <span>
                    المصادر: {lightSourceCount} / {MAX_LIGHT_SOURCES}
                  </span>
                </div>
              </div>

              <div className="pt-1">
                <Button variant="destructive" size="sm" onClick={clearAll} className="w-full gap-1.5 rounded-xl">
                  <Trash2 size={15} />
                  مسح الكل
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Selected Element Properties */}
          {selectedEl && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <Card className="rounded-3xl border border-primary/40 bg-card shadow-sm">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base font-bold flex items-center gap-2">
                    <Eye size={18} className="text-primary" />
                    خصائص العنصر المحدد
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <Badge variant="secondary" className="w-full justify-center py-1 text-sm">
                    {ELEMENT_TYPES.find((t) => t.type === selectedEl.type)?.name}
                  </Badge>

                  {(selectedEl.type.includes('lens') ||
                    selectedEl.type === 'concave-mirror' ||
                    selectedEl.type === 'convex-mirror') && (
                    <div>
                      <div className="flex items-center justify-between text-sm">
                        <label className="text-muted-foreground">البعد البؤري (f)</label>
                        <span className="font-mono font-semibold text-foreground">
                          {Math.abs(selectedEl.focalLength)} px
                        </span>
                      </div>
                      <Slider
                        value={[Math.abs(selectedEl.focalLength)]}
                        onValueChange={([v]) =>
                          updateElement(selectedEl.id, {
                            focalLength:
                              selectedEl.type === 'concave-lens' || selectedEl.type === 'convex-mirror' ? -v : v,
                          })
                        }
                        min={50}
                        max={300}
                        className="mt-2"
                      />
                    </div>
                  )}

                  {selectedEl.type !== 'light-source' && selectedEl.type !== 'prism' && (
                    <div>
                      <div className="flex items-center justify-between text-sm">
                        <label className="text-muted-foreground">الارتفاع</label>
                        <span className="font-mono font-semibold text-foreground">{selectedEl.height} px</span>
                      </div>
                      <Slider
                        value={[selectedEl.height]}
                        onValueChange={([v]) => updateElement(selectedEl.id, { height: v })}
                        min={60}
                        max={200}
                        className="mt-2"
                      />
                    </div>
                  )}

                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => removeElement(selectedEl.id)}
                    className="w-full gap-1.5 rounded-xl"
                  >
                    <Trash2 size={15} />
                    حذف العنصر
                  </Button>
                </CardContent>
              </Card>
            </motion.div>
          )}

          {/* Info Panel */}
          <Card className="rounded-3xl border border-border bg-card shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-bold flex items-center gap-2">
                <Sparkles size={18} className="text-primary" />
                القوانين والإرشادات
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Tabs defaultValue="laws">
                <TabsList className="w-full">
                  <TabsTrigger value="laws" className="flex-1">القوانين</TabsTrigger>
                  <TabsTrigger value="tips" className="flex-1">النصائح</TabsTrigger>
                </TabsList>
                <TabsContent value="laws" className="text-sm space-y-2.5 mt-3">
                  <div className="p-3 bg-muted/50 border border-border/60 rounded-xl">
                    <p className="font-semibold text-primary">قانون سنل للانكسار</p>
                    <p className="text-xs font-mono text-muted-foreground mt-1" dir="ltr">
                      n₁ × sin(θ₁) = n₂ × sin(θ₂)
                    </p>
                  </div>
                  <div className="p-3 bg-muted/50 border border-border/60 rounded-xl">
                    <p className="font-semibold text-primary">معادلة العدسات الرقيقة</p>
                    <p className="text-xs font-mono text-muted-foreground mt-1" dir="ltr">
                      1/f = 1/dₒ + 1/dᵢ
                    </p>
                  </div>
                  <div className="p-3 bg-muted/50 border border-border/60 rounded-xl">
                    <p className="font-semibold text-primary">معادلة كوشي للتشتت</p>
                    <p className="text-xs font-mono text-muted-foreground mt-1" dir="ltr">
                      n(λ) = A + B/λ²
                    </p>
                  </div>
                </TabsContent>
                <TabsContent value="tips" className="text-sm space-y-2 mt-3 text-muted-foreground leading-relaxed">
                  <p>• اسحب العناصر مباشرة لتحريكها على اللوحة البصرية.</p>
                  <p>• انقر على أي عنصر لتعديل بُعده البؤري أو ارتفاعه أو حذفه.</p>
                  <p>• الأشعة المتوازية تتجمع بدقة عند النقطة البؤرية الصفراء (F).</p>
                  <p>• جرّب مثال «قوس قزح» لمشاهدة تشتت الضوء الأبيض عبر المنشور.</p>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Comprehension Quiz Section */}
      <section aria-label="اختبر معلوماتك – اختبار الفهم" className="mt-8">
        <QuizSection
          questions={OPTICS_QUIZ_QUESTIONS}
          title="اختبر معلوماتك – اختبار الفهم"
          roundSize={OPTICS_QUIZ_QUESTIONS.length}
        />
      </section>
    </PageShell>
  );
};

export default OpticsLabSimulation;
