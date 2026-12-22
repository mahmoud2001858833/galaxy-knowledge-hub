/**
 * Pure logic and educational data for PrinciplesLab (عناصر التصميم ومبادئه).
 * No React, no DOM, no `@/` imports.
 */

export type PrincipleId =
  | 'elements'
  | 'space'
  | 'balance'
  | 'contrast'
  | 'emphasis'
  | 'proportion'
  | 'rhythm'
  | 'movement'
  | 'unity'
  | 'hierarchy'
  | 'gestalt';

export interface PrincipleInfo {
  id: PrincipleId;
  name: string;
  en: string;
  meaning: string;
  howUsed: string;
  question: string;
  goal: string;
}

export const PRINCIPLES: readonly PrincipleInfo[] = [
  {
    id: 'elements',
    name: 'النقطة والخط والشكل',
    en: 'Point, Line & Shape',
    meaning: 'اللبنات الأولى لأي عمل بصري: النقطة تحدد موضعا، والخط يصل بين النقاط ويوجه النظر، والشكل المغلق يبني الكتلة.',
    howUsed: 'يبدأ المصمم بنقاط ارتكاز ثم يربطها بخطوط تحدد البنية العامة قبل تعبئة الأشكال باللون أو الملمس.',
    question: 'ما الأشكال والخطوط الأساسية التي يرتكز عليها تكوين هذا العمل؟',
    goal: 'حوّل النقاط إلى شكل مغلق مملوء من 5 نقاط على الأقل وبسمك خط بين 2 و5.',
  },
  {
    id: 'space',
    name: 'الكتلة والفراغ',
    en: 'Mass & Negative Space',
    meaning: 'التقابل بين المساحات المشغولة بالعناصر (الكتلة) والمساحات الخالية حولها (الفراغ السلبي) التي تريح العين.',
    howUsed: 'يترك المصمم هوامش وفراغات مقصودة ليعزل العناصر المهمة ويمنع الازدحام البصري.',
    question: 'هل يساعد الفراغ المحيط بالعناصر على وضوحها أم يبدو العمل مزدحما؟',
    goal: 'وازن الكتلة بين 25% و45%، وارفع الهامش إلى 10% فأكثر، وجمّع الكتل بانتظام.',
  },
  {
    id: 'balance',
    name: 'التوازن',
    en: 'Balance',
    meaning: 'توزيع الثقل البصري عبر الصفحة، وقد يكون متماثلا (Symmetrical) أو غير متماثل (Asymmetrical) أو إشعاعيا (Radial).',
    howUsed: 'يوازن الفنان كتلة كبيرة خفيفة بكتلة أصغر داكنة أو أبعد عن المركز ليحقق استقرارا حيويا.',
    question: 'أين يتركز الثقل البصري في العمل، وما نوع التوازن المستخدم؟',
    goal: 'اختر التوازن غير المتماثل وحقّق إزاحة لمركز الثقل أقل من 0.05 دون تساوي الحجمين.',
  },
  {
    id: 'contrast',
    name: 'التباين',
    en: 'Contrast',
    meaning: 'إبراز الاختلاف بين عنصرين أو أكثر في الإضاءة أو الحجم أو الشكل أو اللون لجذب الانتباه وتسهيل التمييز.',
    howUsed: 'يجمع المصمم بين فاتح وداكن أو كبير وصغير حتى لا تذوب العناصر في خلفية متشابهة.',
    question: 'ما أقوى عنصر اختلاف في العمل: الإضاءة أم الحجم أم الشكل أم اللون؟',
    goal: 'ارفع فرق الإضاءة إلى 65% فأكثر ونسبة الحجم إلى 2.5 فأكثر مع اختيار شكل مغاير.',
  },
  {
    id: 'emphasis',
    name: 'التركيز',
    en: 'Emphasis & Focal Point',
    meaning: 'إنشاء نقطة بؤرية واحدة تجذب عين المشاهد أولا قبل أن تنتقل إلى بقية تفاصيل العمل.',
    howUsed: 'يعزل المصمم العنصر الرئيسي أو يميّزه باللون والحجم ويوجه الخطوط نحوه.',
    question: 'ما أول جزء تقع عليه عينك في العمل، وما الذي جعله يبرز عن البقية؟',
    goal: 'اعزل النقطة البؤرية بنسبة 55% فأكثر، وفعّل اللون المميز، وكبّرها إلى 1.6 فأكثر.',
  },
  {
    id: 'proportion',
    name: 'التناسب',
    en: 'Proportion & Scale',
    meaning: 'العلاقة النسبية بين أحجام الأجزاء المختلفة داخل التكوين وبين كل جزء والإطار الكلي.',
    howUsed: 'يستخدم المصمم نسبا مدروسة مثل الثلثين أو النسبة الذهبية (Golden Ratio) لتوزيع المساحات بانسجام.',
    question: 'كيف تتناسب أحجام العناصر الرئيسية والثانوية مع مساحة الإطار؟',
    goal: 'قرّب التقسيم من النسبة الذهبية (بين 0.58 و0.65) واجعل العنصر الثانوي 60% فأقل.',
  },
  {
    id: 'rhythm',
    name: 'الإيقاع والتكرار',
    en: 'Rhythm & Repetition',
    meaning: 'تكرار وحدات بصرية بفواصل منتظمة أو متناوبة أو متدرجة يخلق إحساسا بالتناغم والانسياب.',
    howUsed: 'يكرر المصمم الأشكال أو الأعمدة أو الألوان ليربط أجزاء الملصق أو الزخرفة في نغمة واحدة.',
    question: 'ما الوحدة المتكررة في العمل، وهل إيقاعها منتظم أم متناوب أم متدرج؟',
    goal: 'اختر الإيقاع المتدرج بـ 6 وحدات على الأقل ومسافة بينية بين 10 و20.',
  },
  {
    id: 'movement',
    name: 'الحركة',
    en: 'Movement',
    meaning: 'المسار الذي تتبعه عين المشاهد عبر العمل بفضل الخطوط المائلة والمنحنيات وتدرج الأحجام.',
    howUsed: 'يميل المصمم العناصر أو يرتبها على قوس متدرج ليوجه النظر من بداية التصميم إلى الرسالة.',
    question: 'في أي اتجاه تتحرك عينك داخل العمل، وما العناصر التي تقود هذا المسار؟',
    goal: 'ارفع الانحناء إلى 45% فأكثر والميل إلى 20 درجة فأكثر (يمينا أو يسارا) وفعّل التدرج.',
  },
  {
    id: 'unity',
    name: 'الوحدة والتنوع',
    en: 'Unity & Variety',
    meaning: 'شعور بأن كل أجزاء التصميم تنتمي إلى عائلة واحدة (وحدة) مع اختلاف مدروس يمنع الملل (تنوع).',
    howUsed: 'يوحّد المصمم لوحة الألوان أو عائلة الخطوط، ثم يغيّر في الأحجام أو الأشكال الفرعية لكسر الرتابة.',
    question: 'ما العامل الذي يربط عناصر العمل معا، وأين يظهر التنوع الذي يكسر الرتابة؟',
    goal: 'فعّل توحيد الألوان واضبط درجة التنوع بين 35% و65%.',
  },
  {
    id: 'hierarchy',
    name: 'التدرج البصري',
    en: 'Visual Hierarchy',
    meaning: 'ترتيب المعلومات حسب أهميتها عبر الحجم والوزن والتباين والمسافة كي يقرأ المشاهد الرسالة بالتسلسل الصحيح.',
    howUsed: 'يجعل المصمم العنوان الأكبر والأوضح، يليه العنوان الفرعي، ثم النص التفصيلي الأهدأ.',
    question: 'ما الترتيب الذي تقرأ به عناصر الصفحة من الأول إلى الأخير؟',
    goal: 'ارفع حجم العنوان إلى 2.2 فأكثر، والمسافة إلى 14 فأكثر، وهدّئ النص الثانوي إلى 80% فأقل.',
  },
  {
    id: 'gestalt',
    name: 'التقارب والمحاذاة',
    en: 'Gestalt Principles',
    meaning: 'قوانين الإدراك البصري التي يجمع بها الدماغ العناصر تلقائيا: التقارب، التشابه، الإغلاق، الاستمرارية، الشكل والأرضية.',
    howUsed: 'يقرّب المصمم العناصر المترابطة ويحاذيها على خط واحد حتى يدرك القارئ المجموعات بلا إطارات زائدة.',
    question: 'كيف يجمع عقلك العناصر المتفرقة في مجموعات أو أشكال متكاملة؟',
    goal: 'اختر قانون الإغلاق (Closure) وارفع شدة التطبيق إلى 70% فأكثر.',
  },
] as const;

export interface BalanceItem {
  x: number;
  y: number;
  area: number;
  weight: number;
}

export interface BalanceResult {
  x: number;
  y: number;
  offset: number;
}

/**
 * Computes visual center of mass and its offset distance from the frame center.
 * Supports normalized [0, 1] coordinates (center at 0.5, 0.5) and signed coordinates (center at 0, 0).
 */
export function balance(
  items: BalanceItem[],
  center?: { x: number; y: number },
): BalanceResult {
  let sumM = 0;
  let sumX = 0;
  let sumY = 0;
  for (const item of items) {
    const m = Math.max(0, Number.isFinite(item.area) ? item.area : 0) * Math.max(0, Number.isFinite(item.weight) ? item.weight : 0);
    if (m <= 0) continue;
    sumM += m;
    sumX += item.x * m;
    sumY += item.y * m;
  }
  const hasSigned = items.some((i) => i.x < 0 || i.y < 0);
  const allUnit = items.length > 0 && !hasSigned && items.every((i) => i.x >= 0 && i.x <= 1 && i.y >= 0 && i.y <= 1);
  const ref = center ?? (allUnit ? { x: 0.5, y: 0.5 } : { x: 0, y: 0 });
  if (sumM <= 0) {
    return { x: ref.x, y: ref.y, offset: 0 };
  }
  const cx = sumX / sumM;
  const cy = sumY / sumM;
  const offset = Math.hypot(cx - ref.x, cy - ref.y);
  return {
    x: Number(cx.toFixed(4)),
    y: Number(cy.toFixed(4)),
    offset: Number(offset.toFixed(4)),
  };
}

export interface PrinciplesSceneState {
  elements: { points: number; connect: 'none' | 'open' | 'closed'; lineWeight: number; fill: boolean };
  space: { coverage: number; margin: number; clusters: 'scattered' | 'grouped' };
  balance: { mode: 'symmetric' | 'asymmetric' | 'radial'; rightPos: number; rightSize: number; rightDark: 'light' | 'medium' | 'dark' };
  contrast: { valueDiff: number; sizeRatio: number; shapeDiff: 'same' | 'different' };
  emphasis: { isolation: number; accentColor: boolean; scale: number; linesPoint: boolean };
  proportion: { ratio: number; subScale: number; showGrid: boolean };
  rhythm: { pattern: 'regular' | 'alternating' | 'progressive'; count: number; spacing: number };
  movement: { curve: number; tilt: number; gradual: boolean };
  unity: { sharedColor: boolean; sharedShape: boolean; variety: number };
  hierarchy: { titleScale: number; subtitleWeight: 'light' | 'medium' | 'bold'; bodyOpacity: number; gap: number };
  gestalt: { law: 'proximity' | 'similarity' | 'closure' | 'continuity' | 'figure-ground'; strength: number };
}

export const INITIAL_SCENE_STATE: PrinciplesSceneState = {
  elements: { points: 4, connect: 'open', lineWeight: 3, fill: false },
  space: { coverage: 68, margin: 4, clusters: 'scattered' },
  balance: { mode: 'asymmetric', rightPos: 82, rightSize: 1.3, rightDark: 'light' },
  contrast: { valueDiff: 25, sizeRatio: 1.3, shapeDiff: 'same' },
  emphasis: { isolation: 15, accentColor: false, scale: 1.1, linesPoint: false },
  proportion: { ratio: 0.5, subScale: 80, showGrid: true },
  rhythm: { pattern: 'regular', count: 5, spacing: 14 },
  movement: { curve: 15, tilt: 0, gradual: false },
  unity: { sharedColor: false, sharedShape: false, variety: 85 },
  hierarchy: { titleScale: 1.3, subtitleWeight: 'medium', bodyOpacity: 95, gap: 6 },
  gestalt: { law: 'proximity', strength: 45 },
};

export function balanceItemsFromState(s: PrinciplesSceneState['balance']): BalanceItem[] {
  const weightMap = { light: 0.65, medium: 1, dark: 1.6 };
  if (s.mode === 'symmetric') {
    const d = Math.max(0.1, Math.min(0.4, (s.rightPos - 50) / 100));
    const area = s.rightSize * s.rightSize;
    const w = weightMap[s.rightDark];
    return [
      { x: 0.5 - d, y: 0.5, area, weight: w },
      { x: 0.5 + d, y: 0.5, area, weight: w },
    ];
  }
  if (s.mode === 'radial') {
    const r = Math.max(0.12, Math.min(0.36, (s.rightPos - 50) / 100));
    const n = 6;
    const items: BalanceItem[] = [{ x: 0.5, y: 0.5, area: 3.2, weight: 1.2 }];
    for (let i = 0; i < n; i++) {
      const ang = (i * Math.PI * 2) / n;
      items.push({
        x: 0.5 + Math.cos(ang) * r,
        y: 0.5 + Math.sin(ang) * r,
        area: s.rightSize,
        weight: weightMap[s.rightDark],
      });
    }
    return items;
  }
  // Asymmetric: fixed anchor on left (x = 0.28, size = 2.0, medium weight = 1.0)
  return [
    { x: 0.28, y: 0.5, area: 4, weight: 1 },
    { x: s.rightPos / 100, y: 0.5, area: s.rightSize * s.rightSize, weight: weightMap[s.rightDark] },
  ];
}

export function checkGoal(id: PrincipleId, state: Record<string, unknown>): { ok: boolean; message: string } {
  const num = (k: string, fallback = 0) => (typeof state[k] === 'number' && Number.isFinite(state[k]) ? (state[k] as number) : fallback);
  const bool = (k: string) => Boolean(state[k]);
  const str = (k: string) => (typeof state[k] === 'string' ? (state[k] as string) : '');

  switch (id) {
    case 'elements': {
      const pts = num('points');
      const connect = str('connect');
      const lw = num('lineWeight');
      const fill = bool('fill');
      const ok = pts >= 5 && connect === 'closed' && fill && lw >= 2 && lw <= 5;
      if (ok) return { ok: true, message: 'ممتاز: تحولت النقاط المتفرقة إلى شكل مغلق واضح البنية.' };
      if (pts < 5) return { ok: false, message: 'أضف المزيد من النقاط حتى تصل إلى 5 نقاط على الأقل.' };
      if (connect !== 'closed') return { ok: false, message: 'أغلق المسار بين النقاط لتكوّن شكلا مغلقا.' };
      if (!fill) return { ok: false, message: 'فعّل تعبئة الشكل ليظهر ككتلة واضحة.' };
      return { ok: false, message: 'اضبط سمك الخط بين 2 و5 ليبقى متوازنا مع الكتلة.' };
    }
    case 'space': {
      const cov = num('coverage');
      const margin = num('margin');
      const clusters = str('clusters');
      const ok = cov >= 25 && cov <= 45 && margin >= 10 && clusters === 'grouped';
      if (ok) return { ok: true, message: 'ممتاز: الفراغ السلبي يحيط بالكتل المجمعة ويمنح التكوين تنفسا مريحا.' };
      if (cov > 45) return { ok: false, message: 'المساحة المشغولة كبيرة جدا؛ قلّل الكتلة إلى ما بين 25% و45%.' };
      if (cov < 25) return { ok: false, message: 'الكتلة قليلة جدا؛ ارفعها إلى ما بين 25% و45%.' };
      if (margin < 10) return { ok: false, message: 'وسّع الهامش المحيط إلى 10% فأكثر ليفصل العمل عن الحافة.' };
      return { ok: false, message: 'بدّل التوزيع إلى «مجمّعة» ليظهر الفراغ مقصودا ومنظما.' };
    }
    case 'balance': {
      const mode = str('mode') as PrinciplesSceneState['balance']['mode'];
      const rightPos = num('rightPos', 75);
      const rightSize = num('rightSize', 2);
      const rightDark = (str('rightDark') || 'medium') as PrinciplesSceneState['balance']['rightDark'];
      const res = balance(balanceItemsFromState({ mode: mode || 'asymmetric', rightPos, rightSize, rightDark }));
      const diffSize = Math.abs(rightSize - 2) >= 0.25;
      const ok = mode === 'asymmetric' && res.offset < 0.05 && diffSize;
      if (ok) return { ok: true, message: 'ممتاز: حققت توازنا غير متماثل بثقلين مختلفين في الحجم ومتعادلين في الأثر.' };
      if (mode !== 'asymmetric') return { ok: false, message: 'اختر وضع «غير متماثل» أولا لهذا التحدي.' };
      if (!diffSize) return { ok: false, message: 'غيّر حجم الكتلة اليمنى حتى تختلف عن اليسرى (ليست 2.0)، ثم عادلها بالمسافة أو الثقل اللوني.' };
      return { ok: false, message: `مركز الثقل ما زال مائلا (الإزاحة ${res.offset.toFixed(2)})؛ عدّل المسافة أو اللون ليقل عن 0.05.` };
    }
    case 'contrast': {
      const vd = num('valueDiff');
      const sr = num('sizeRatio');
      const sd = str('shapeDiff');
      const ok = vd >= 65 && sr >= 2.5 && sd === 'different';
      if (ok) return { ok: true, message: 'ممتاز: التباين في الإضاءة والحجم والشكل يبرز العنصر الرئيسي فورا.' };
      if (vd < 65) return { ok: false, message: 'ارفع فرق الإضاءة إلى 65% فأكثر ليتضح الفرق بين العنصر والخلفية.' };
      if (sr < 2.5) return { ok: false, message: 'ارفع نسبة الحجم إلى 2.5 فأكثر ليبرز العنصر الأكبر.' };
      return { ok: false, message: 'اختر شكلا مغايرا لتعزيز التباين البصري.' };
    }
    case 'emphasis': {
      const iso = num('isolation');
      const acc = bool('accentColor');
      const sc = num('scale');
      const ok = iso >= 55 && acc && sc >= 1.6;
      if (ok) return { ok: true, message: 'ممتاز: أصبحت النقطة البؤرية مركز الجذب الأول في التكوين.' };
      if (iso < 55) return { ok: false, message: 'ارفع عزل النقطة البؤرية إلى 55% فأكثر لتنفصل عن بقية العناصر.' };
      if (!acc) return { ok: false, message: 'فعّل اللون المميز لتمييز النقطة البؤرية فورا.' };
      return { ok: false, message: 'كبّر العنصر البؤري إلى 1.6 فأكثر.' };
    }
    case 'proportion': {
      const r = num('ratio');
      const sub = num('subScale');
      const ok = r >= 0.58 && r <= 0.65 && sub <= 60;
      if (ok) return { ok: true, message: 'ممتاز: يقترب التقسيم من النسبة الذهبية مع تدرج متناغم بين المساحتين.' };
      if (r < 0.58 || r > 0.65) return { ok: false, message: 'حرّك نسبة التقسيم لتقع بين 0.58 و0.65 (قرب النسبة الذهبية 0.618).' };
      return { ok: false, message: 'صغّر العنصر الثانوي إلى 60% فأقل ليظهر الفارق النسبي بوضوح.' };
    }
    case 'rhythm': {
      const pat = str('pattern');
      const cnt = num('count');
      const sp = num('spacing');
      const ok = pat === 'progressive' && cnt >= 6 && sp >= 10 && sp <= 20;
      if (ok) return { ok: true, message: 'ممتاز: الإيقاع المتدرج يقود العين بسلاسة عبر الوحدات المتكررة.' };
      if (pat !== 'progressive') return { ok: false, message: 'اختر نمط «متدرج» لإظهار التغيّر المتسلسل.' };
      if (cnt < 6) return { ok: false, message: 'ارفع عدد الوحدات إلى 6 على الأقل ليظهر الإيقاع بوضوح.' };
      return { ok: false, message: 'اضبط المسافة البينية بين 10 و20 حتى لا تتلاصق الوحدات أو تتباعد كثيرا.' };
    }
    case 'movement': {
      const curve = num('curve');
      const tilt = num('tilt');
      const grad = bool('gradual');
      const ok = curve >= 45 && Math.abs(tilt) >= 20 && grad;
      if (ok) return { ok: true, message: 'ممتاز: الانحناء والميل وتدرج الحجم تخلق مسارا حركيا واضحا للعين.' };
      if (curve < 45) return { ok: false, message: 'ارفع انحناء المسار إلى 45% فأكثر.' };
      if (Math.abs(tilt) < 20) return { ok: false, message: 'أمل العناصر بزاوية 20 درجة فأكثر (يمينا أو يسارا).' };
      return { ok: false, message: 'فعّل تدرج الحجم والشفافية لتعزيز الإحساس بالاندفاع.' };
    }
    case 'unity': {
      const sc = bool('sharedColor');
      const v = num('variety');
      const ok = sc && v >= 35 && v <= 65;
      if (ok) return { ok: true, message: 'ممتاز: اللوحة اللونية تجمع العناصر في عائلة واحدة والتنوع يمنع الملل.' };
      if (!sc) return { ok: false, message: 'فعّل توحيد الألوان أولا لربط عناصر التصميم.' };
      if (v < 35) return { ok: false, message: 'التنوع منخفض جدا فيبدو التكوين رتيبا؛ ارفعه إلى ما بين 35% و65%.' };
      return { ok: false, message: 'التنوع مفرط فيفكك الوحدة؛ خفّضه إلى ما بين 35% و65%.' };
    }
    case 'hierarchy': {
      const ts = num('titleScale');
      const bo = num('bodyOpacity');
      const gap = num('gap');
      const ok = ts >= 2.2 && gap >= 14 && bo <= 80;
      if (ok) return { ok: true, message: 'ممتاز: تتضح ثلاث طبقات قراءة متدرجة من العنوان إلى التفاصيل.' };
      if (ts < 2.2) return { ok: false, message: 'كبّر حجم العنوان إلى 2.2 فأكثر ليقود القراءة.' };
      if (gap < 14) return { ok: false, message: 'زد الفصل بين المستويات إلى 14 فأكثر.' };
      return { ok: false, message: 'هدّئ وضوح النص الثانوي إلى 80% فأقل ليظل تابعا للعنوان.' };
    }
    case 'gestalt': {
      const law = str('law');
      const st = num('strength');
      const ok = law === 'closure' && st >= 70;
      if (ok) return { ok: true, message: 'ممتاز: يكمل دماغك الشكل الكامل رغم وجود فجوات في حدوده.' };
      if (law !== 'closure') return { ok: false, message: 'اختر قانون «الإغلاق» (Closure) لهذا التحدي.' };
      return { ok: false, message: 'ارفع شدة التطبيق إلى 70% فأكثر ليتشكل الإغلاق البصري بوضوح.' };
    }
  }
}

export function describeSceneState(id: PrincipleId, s: PrinciplesSceneState): string {
  switch (id) {
    case 'elements': {
      const st = s.elements;
      if (st.connect === 'none') return `ترى ${st.points} نقاط مستقلة تحدد مواضع في الفراغ دون خطوط تربطها.`;
      if (st.connect === 'open') return `يربط خط بسمك ${st.lineWeight} بين ${st.points} نقاط في مسار مفتوح يوجّه النظر دون إغلاق مساحة.`;
      return st.fill
        ? `كوّنت ${st.points} نقاط شكلا مغلقا مملوءا بكتلة واضحة وحدود بسمك ${st.lineWeight}.`
        : `أغلقت الخطوط المسار بين ${st.points} نقاط لتشكيل محيط شكل هندسي مفرغ.`;
    }
    case 'space': {
      const st = s.space;
      const neg = 100 - st.coverage;
      if (st.coverage > 60) return `الكتلة تشغل ${st.coverage}% والفراغ السلبي ${neg}% فقط، مما يجعل الإطار مزدحما ومجهدا للعين.`;
      if (st.clusters === 'grouped' && st.margin >= 10) return `تتجمع الكتل بنسبة ${st.coverage}% وسط فراغ سلبي ${neg}% وهامش ${st.margin}%، فيبرز التكوين بهدوء ووضوح.`;
      return `نسبة الكتلة ${st.coverage}% والفراغ ${neg}%؛ تنظيم الكتل وتوسيع الهامش (${st.margin}%) يحسّن قراءة المساحة.`;
    }
    case 'balance': {
      const st = s.balance;
      const res = balance(balanceItemsFromState(st));
      if (st.mode === 'symmetric') return 'توازن متماثل: الجانبان متطابقان تماما، فيشعر المشاهد بالثبات والرسمية.';
      if (st.mode === 'radial') return 'توازن إشعاعي: تتوزع العناصر بالتساوي حول نقطة مركزية كأشعة الشمس أو الزخارف النجمية.';
      return res.offset < 0.05
        ? `توازن غير متماثل مستقر (إزاحة ${res.offset.toFixed(2)}): اختلفت الأحجام لكن تعادل ثقلها البصري.`
        : `مركز الثقل يميل نحو ${res.x > 0.5 ? 'اليمين' : 'اليسار'} بإزاحة ${res.offset.toFixed(2)}؛ حرّك الكتلة أو غيّر ثقلها لتتزن.`;
    }
    case 'contrast': {
      const st = s.contrast;
      if (st.valueDiff >= 65 && st.sizeRatio >= 2.5) return `تباين مرتفع (إضاءة ${st.valueDiff}% ونسبة حجم ${st.sizeRatio.toFixed(1)}×) يفصل العنصر الرئيسي عن البقية فورا.`;
      if (st.valueDiff < 30 && st.sizeRatio < 1.6) return 'التباين ضعيف: تتشابه العناصر في الإضاءة والحجم فتضيع الأولوية البصرية.';
      return `التباين متوسط: فرق الإضاءة ${st.valueDiff}% ونسبة الحجم ${st.sizeRatio.toFixed(1)}×، ويمكن تقويته بتمييز الشكل أيضا.`;
    }
    case 'emphasis': {
      const st = s.emphasis;
      if (st.isolation >= 55 && st.accentColor && st.scale >= 1.6) return 'النقطة البؤرية واضحة تماما بفضل العزل واللون المميز والتكبير.';
      return `العنصر البؤري معزول بنسبة ${st.isolation}% ومكبّر ${st.scale.toFixed(1)}×؛ ${st.linesPoint ? 'والخطوط توجه النظر إليه.' : 'أضف لونا مميزا أو خطوطا موجهة لتقوية التركيز.'}`;
    }
    case 'proportion': {
      const st = s.proportion;
      const nearGolden = Math.abs(st.ratio - 0.618) <= 0.035;
      if (nearGolden) return `التقسيم (${st.ratio.toFixed(2)}) قريب من النسبة الذهبية (0.618)، مما يخلق تباينا متناغما غير متكافئ بين الجزأين.`;
      if (Math.abs(st.ratio - 0.5) <= 0.03) return 'التقسيم متكافئ (50:50)؛ يعطي هدوءا رسميا لكنه أقل حيوية من تقسيم الثلثين أو النسبة الذهبية.';
      return `يشغل الجزء الرئيسي ${Math.round(st.ratio * 100)}% من العرض مقابل ${Math.round((1 - st.ratio) * 100)}% للجزء الثانوي.`;
    }
    case 'rhythm': {
      const st = s.rhythm;
      const names = { regular: 'منتظم', alternating: 'متناوب', progressive: 'متدرج' };
      return `إيقاع ${names[st.pattern]} من ${st.count} وحدات بمسافة ${st.spacing}؛ ${st.pattern === 'progressive' ? 'التغيّر التدريجي يولّد إحساسا بالانطلاق.' : st.pattern === 'alternating' ? 'التناوب يضيف حيوية مع الحفاظ على النظام.' : 'الانتظام يمنح هدوءا وتوقعا ثابتا.'}`;
    }
    case 'movement': {
      const st = s.movement;
      if (st.curve < 15 && Math.abs(st.tilt) < 8) return 'الخطوط الأفقية والمستقيمة تبدو ساكنة؛ أضف ميلا أو انحناء لتحريك عين المشاهد.';
      return `انحناء ${st.curve}% وميل ${st.tilt}° ${st.gradual ? 'مع تدرج الحجم' : ''} يقود العين على مسار واضح عبر الإطار.`;
    }
    case 'unity': {
      const st = s.unity;
      if (st.sharedColor && st.variety >= 35 && st.variety <= 65) return 'توازن سليم بين الوحدة والتنوع: الألوان تربط العمل والتغييرات المعتدلة تحفظ اهتمام المشاهد.';
      if (st.variety > 70 && !st.sharedColor) return 'التنوع المفرط دون رابط لوني يجعل العناصر تبدو كأنها من تصاميم منفصلة.';
      if (st.variety < 25) return 'التشابه الشديد يحقق الوحدة لكنه قد يصبح مملا؛ أضف تنوعا معتدلا.';
      return `درجة التنوع ${st.variety}%؛ ${st.sharedColor ? 'الألوان موحدة' : 'الألوان متباعدة'} و${st.sharedShape ? 'الأشكال من عائلة واحدة' : 'الأشكال مختلفة'}.`;
    }
    case 'hierarchy': {
      const st = s.hierarchy;
      if (st.titleScale >= 2.2 && st.gap >= 14 && st.bodyOpacity <= 80) return 'تدرج بصري واضح: تقرأ العين العنوان أولا، ثم العنوان الفرعي، ثم المتن بهدوء.';
      return `حجم العنوان ${st.titleScale.toFixed(1)}× من النص الأساسي وفصل ${st.gap}؛ زِد الفارق بين الطبقات ليصبح الترتيب فوريا.`;
    }
    case 'gestalt': {
      const st = s.gestalt;
      const map: Record<PrinciplesSceneState['gestalt']['law'], string> = {
        proximity: `التقارب (${st.strength}%): كلما اقتربت النقاط أدركها الدماغ كمجموعات مترابطة دون الحاجة لإطار.`,
        similarity: `التشابه (${st.strength}%): تجمّع العين العناصر المتشابهة في اللون أو الشكل تلقائيا في صفوف أو مجموعات.`,
        closure: `الإغلاق (${st.strength}%): رغم الفجوات في الرسم، يكمل الدماغ حدود الشكل الكامل تلقائيا.`,
        continuity: `الاستمرارية (${st.strength}%): تتبع العين المنحنى السلس المتصل كمسار واحد بدلا من أجزاء مقطوعة.`,
        'figure-ground': `الشكل والأرضية (${st.strength}%): يفصل الدماغ بين الشكل الأمامي والخلفية، ومع تقارب المساحتين يتبادلان الدور.`,
      };
      return map[st.law];
    }
  }
}

export type QuizSceneType =
  | 'sym-balance'
  | 'asym-balance'
  | 'radial-balance'
  | 'value-contrast'
  | 'size-contrast'
  | 'focal-emphasis'
  | 'leading-movement'
  | 'progressive-rhythm'
  | 'alternating-rhythm'
  | 'golden-proportion'
  | 'negative-space'
  | 'unity-family'
  | 'visual-hierarchy'
  | 'gestalt-proximity'
  | 'gestalt-closure'
  | 'gestalt-similarity'
  | 'point-line-shape'
  | 'gestalt-continuity';

export interface PrinciplesQuizItem {
  id: string;
  sceneType: QuizSceneType;
  answer: PrincipleId;
  options: [PrincipleId, PrincipleId, PrincipleId, PrincipleId];
  hint: string;
  explanation: string;
  alt: string;
}

export const QUIZ: readonly PrinciplesQuizItem[] = [
  {
    id: 'q1',
    sceneType: 'sym-balance',
    answer: 'balance',
    options: ['balance', 'movement', 'rhythm', 'contrast'],
    hint: 'لاحظ تماثل الكتلتين على جانبي المحور الرأسي.',
    explanation: 'التوازن المتماثل (Symmetrical Balance) يوزع كتلا متطابقة على جانبي محور المنتصف.',
    alt: 'تكوين فيه كتلتان متطابقتان تماما على يمين ويسار محور الوسط.',
  },
  {
    id: 'q2',
    sceneType: 'focal-emphasis',
    answer: 'emphasis',
    options: ['rhythm', 'emphasis', 'unity', 'space'],
    hint: 'عنصر واحد فقط ينكسر فيه اللون والموضع عن الشبكة.',
    explanation: 'التركيز (Emphasis) يخلق نقطة بؤرية واضحة عبر عزل عنصر واحد وتمييزه عن محيطه المتكرر.',
    alt: 'شبكة دوائر متشابهة تتوسطها دائرة واحدة أكبر ومميزة بلون ذهبي.',
  },
  {
    id: 'q3',
    sceneType: 'progressive-rhythm',
    answer: 'rhythm',
    options: ['proportion', 'rhythm', 'gestalt', 'contrast'],
    hint: 'الوحدة نفسها تتكرر مع زيادة منتظمة في الارتفاع.',
    explanation: 'الإيقاع المتدرج (Progressive Rhythm) يكرر وحدة بصرية بتغيّر منتظم يخلق نغمة بصرية.',
    alt: 'سلسلة أعمدة تتكرر بمسافات متساوية وتزداد طولا بالتدريج.',
  },
  {
    id: 'q4',
    sceneType: 'value-contrast',
    answer: 'contrast',
    options: ['contrast', 'unity', 'movement', 'proportion'],
    hint: 'الفرق الحاد بين الداكن والفاتح هو أبرز ما في المشهد.',
    explanation: 'التباين (Contrast) يبرز الاختلاف القوي بين الإضاءة والظل أو اللونين لتمييز الشكل فورا.',
    alt: 'مستطيلان متجاوران أحدهما شديد الداكنة وعليه دائرة فاتحة جدا.',
  },
  {
    id: 'q5',
    sceneType: 'negative-space',
    answer: 'space',
    options: ['hierarchy', 'space', 'rhythm', 'movement'],
    hint: 'انظر إلى المساحة الفارغة الكبيرة المحيطة بالكتلة الصغيرة.',
    explanation: 'الكتلة والفراغ (Negative Space): ترك فراغ واسع مقصود يبرز الكتلة الصغيرة ويمنحها قيمة.',
    alt: 'كتلة هندسية صغيرة في ركن إطار تحيط بها مساحة فارغة واسعة ومنظمة.',
  },
  {
    id: 'q6',
    sceneType: 'leading-movement',
    answer: 'movement',
    options: ['balance', 'movement', 'elements', 'unity'],
    hint: 'الأقواس والأسهم المائلة تدفع العين من زاوية إلى أخرى.',
    explanation: 'الحركة (Movement) تستخدم الخطوط المائلة والمنحنية لتوجيه نظر المشاهد عبر التصميم.',
    alt: 'سلسلة خطوط منحنية ومثلثات مائلة تنساب من اليمين الأسفل نحو اليسار الأعلى.',
  },
  {
    id: 'q7',
    sceneType: 'visual-hierarchy',
    answer: 'hierarchy',
    options: ['hierarchy', 'gestalt', 'balance', 'rhythm'],
    hint: 'ترى ثلاثة مستويات واضحة من الأكبر والأثقل إلى الأصغر والأهدأ.',
    explanation: 'التدرج البصري (Visual Hierarchy) يرتب العناصر بحجمها ووضوحها لتحديد أولوية القراءة.',
    alt: 'شريط عنوان عريض وداكن يليه شريط متوسط ثم ثلاثة أسطر رفيعة فاتحة.',
  },
  {
    id: 'q8',
    sceneType: 'gestalt-proximity',
    answer: 'gestalt',
    options: ['emphasis', 'contrast', 'gestalt', 'proportion'],
    hint: 'الدوائر متطابقة تماما لكن المسافات تفصلها في مجموعتين.',
    explanation: 'قانون التقارب (Proximity) من مبادئ الجشطالت: نرى العناصر المتقاربة كمجموعة واحدة تلقائيا.',
    alt: 'مجموعتان منفصلتان من النقاط المتطابقة، يفصل بينهما فراغ واضح.',
  },
  {
    id: 'q9',
    sceneType: 'golden-proportion',
    answer: 'proportion',
    options: ['proportion', 'movement', 'elements', 'contrast'],
    hint: 'انظر إلى العلاقة الهندسية بين المستطيلات المتداخلة.',
    explanation: 'التناسب (Proportion) يضبط العلاقة النسبية بين أجزاء الإطار كما في تقسيم النسبة الذهبية.',
    alt: 'مستطيل مقسم وفق النسبة الذهبية إلى مربع ومستطيلات أصغر متناسبة.',
  },
  {
    id: 'q10',
    sceneType: 'radial-balance',
    answer: 'balance',
    options: ['rhythm', 'balance', 'hierarchy', 'space'],
    hint: 'كل العناصر تتوزع بالتساوي حول مركز واحد.',
    explanation: 'التوازن الإشعاعي (Radial Balance) يرتب العناصر بانتظام حول نقطة مركزية مشتركة.',
    alt: 'ثماني بتلات هندسية متطابقة موزعة بالتساوي حول دائرة مركزية.',
  },
  {
    id: 'q11',
    sceneType: 'gestalt-closure',
    answer: 'gestalt',
    options: ['space', 'elements', 'gestalt', 'unity'],
    hint: 'الأقواس المقطوعة غير متصلة لكنك ترى مثلثا كاملا بينها.',
    explanation: 'قانون الإغلاق (Closure) من مبادئ الجشطالت: يملأ العقل الفجوات ليدرك شكلا مغلقا.',
    alt: 'ثلاث دوائر مقطوعة الزاوية تشكل الفراغات بينها مثلثا أبيض واضحا.',
  },
  {
    id: 'q12',
    sceneType: 'unity-family',
    answer: 'unity',
    options: ['unity', 'emphasis', 'movement', 'contrast'],
    hint: 'الأحجام متنوعة لكن الأشكال والزوايا واللون من عائلة واحدة.',
    explanation: 'الوحدة والتنوع (Unity & Variety) تجمع عناصر مختلفة الحجم بسمات مشتركة كالزوايا واللون.',
    alt: 'مجموعة مستطيلات ومربعات بزوايا دائرية متماثلة ولوحة لونية واحدة وأحجام متنوعة.',
  },
  {
    id: 'q13',
    sceneType: 'asym-balance',
    answer: 'balance',
    options: ['emphasis', 'proportion', 'balance', 'rhythm'],
    hint: 'كتلة كبيرة فاتحة على طرف تعادل كتلة صغيرة داكنة على الطرف المقابل.',
    explanation: 'التوازن غير المتماثل (Asymmetrical Balance) يعادل كتلا مختلفة الحجم باللون أو المسافة.',
    alt: 'دائرة كبيرة فاتحة يسارا تقابلها دائرة صغيرة داكنة يمينا على ذراع ميزان متزن.',
  },
  {
    id: 'q14',
    sceneType: 'alternating-rhythm',
    answer: 'rhythm',
    options: ['rhythm', 'gestalt', 'hierarchy', 'space'],
    hint: 'يتكرر شكلان بالتبادل في صف واحد منتظم.',
    explanation: 'الإيقاع المتناوب (Alternating Rhythm) يبدّل بين وحدتين بانتظام ليخلق حيوية منضبطة.',
    alt: 'صف يتكرر فيه مربع ثم دائرة ثم مربع ثم دائرة بفواصل متساوية.',
  },
  {
    id: 'q15',
    sceneType: 'size-contrast',
    answer: 'contrast',
    options: ['space', 'contrast', 'elements', 'movement'],
    hint: 'قارن حجم الشكل العملاق بالشكل الضئيل بجانبه.',
    explanation: 'تباين الحجم (Scale Contrast) يبرز الفارق الكبير بين عنصر ضخم وآخر صغير لجذب الانتباه.',
    alt: 'دائرة كبيرة جدا تملأ نصف الإطار وبجانبها دائرة صغيرة جدا.',
  },
  {
    id: 'q16',
    sceneType: 'point-line-shape',
    answer: 'elements',
    options: ['elements', 'hierarchy', 'unity', 'proportion'],
    hint: 'التكوين يعرض التدرج من نقطة مفردة إلى خط ثم مضلع مغلق.',
    explanation: 'العناصر الأساسية (Point, Line & Shape): تبدأ من النقطة، وتتصل بخط، ثم تنغلق لتبني شكلا.',
    alt: 'ثلاث مراحل متجاورة: نقطة منفردة، ثم خط يصل نقطتين، ثم مضلع مغلق.',
  },
  {
    id: 'q17',
    sceneType: 'gestalt-similarity',
    answer: 'gestalt',
    options: ['rhythm', 'gestalt', 'emphasis', 'balance'],
    hint: 'المسافات كلها متساوية، لكنك تقرأها أعمدة بسبب تشابه اللون والشكل.',
    explanation: 'قانون التشابه (Similarity) في الجشطالت يجعل العين تجمع العناصر المتشابهة في صفوف أو أعمدة.',
    alt: 'شبكة منتظمة من مربعات ودوائر مرتبة في أعمدة متبادلة.',
  },
  {
    id: 'q18',
    sceneType: 'gestalt-continuity',
    answer: 'gestalt',
    options: ['movement', 'elements', 'gestalt', 'unity'],
    hint: 'تتبع عينك النقاط كمسارين متقاطعين سلسين بدلا من زاوية حادة.',
    explanation: 'قانون الاستمرارية (Continuity) يجعل العين تفضّل متابعة المسار السلس المتصل عبر التقاطع.',
    alt: 'خطان من النقاط يتقاطعان بانسيابية في منتصف الإطار.',
  },
] as const;

export const PRINCIPLE_MAP: Record<PrincipleId, PrincipleInfo> = Object.fromEntries(
  PRINCIPLES.map((p) => [p.id, p]),
) as Record<PrincipleId, PrincipleInfo>;
