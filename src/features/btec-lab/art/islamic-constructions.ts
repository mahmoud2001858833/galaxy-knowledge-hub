/**
 * Step-by-step compass-and-straightedge geometric constructions (خطوات البناء بالفرجار والمسطرة).
 * Pure module: no React, no DOM, no @/ imports.
 */

export type ConstructionKind =
  | 'octagram'
  | 'hexagram'
  | 'rosette12'
  | 'triangle-grid'
  | 'octagon-square';

export type ConstructionElement =
  | { type: 'circle'; cx: number; cy: number; r: number; role: 'guide' | 'active' | 'final' }
  | { type: 'line'; x1: number; y1: number; x2: number; y2: number; role: 'guide' | 'active' | 'final' }
  | { type: 'polygon'; points: [number, number][]; role: 'guide' | 'active' | 'final' }
  | { type: 'point'; x: number; y: number; label?: string; role: 'guide' | 'active' | 'final' };

export interface ConstructionStep {
  step: number;
  title: string;
  instruction: string;
  elements: ConstructionElement[];
}

export interface ConstructionInfo {
  id: ConstructionKind;
  name: string;
  en: string;
  summary: string;
}

export const CONSTRUCTIONS: readonly ConstructionInfo[] = [
  { id: 'octagram', name: 'نجمة ثمانية', en: '8-Pointed Star', summary: 'بناء نجمة ثمانية من مربعين متداخلين داخل دائرة واحدة.' },
  { id: 'hexagram', name: 'نجمة سداسية', en: '6-Pointed Star', summary: 'تقسيم الدائرة إلى ستة أقواس متساوية بنصف القطر نفسه.' },
  { id: 'rosette12', name: 'وردة ذات 12 بتلة', en: '12-Fold Rosette', summary: 'توسيع التقسيم السداسي إلى اثني عشر قسما لتشكيل وردة هندسية.' },
  { id: 'triangle-grid', name: 'شبكة مثلثات', en: 'Triangle Grid', summary: 'توليد شبكة مثلثات متساوية الأضلاع بتقاطع الدوائر المتماثلة.' },
  { id: 'octagon-square', name: 'مثمن ومربع', en: 'Octagon & Square', summary: 'قص زوايا المربع لبناء بلاطة مثمنة متلاصقة مع مربعات.' },
];

const CX = 200;
const CY = 200;
const R = 140;

function pt(cx: number, cy: number, r: number, deg: number): [number, number] {
  const rad = (deg * Math.PI) / 180;
  return [+(cx + r * Math.cos(rad)).toFixed(2), +(cy + r * Math.sin(rad)).toFixed(2)];
}

function polyPts(cx: number, cy: number, r: number, n: number, startDeg = -90): [number, number][] {
  return Array.from({ length: n }, (_, i) => pt(cx, cy, r, startDeg + (i * 360) / n));
}

function buildOctagramSteps(): ConstructionStep[] {
  const sq1 = polyPts(CX, CY, R, 4, -90);
  const sq2 = polyPts(CX, CY, R, 4, -45);
  const innerR = R / (1 + Math.SQRT2) * Math.SQRT2 * 0.70710678;
  const star16: [number, number][] = [];
  for (let i = 0; i < 8; i++) {
    star16.push(pt(CX, CY, R, -90 + i * 45));
    star16.push(pt(CX, CY, R / Math.SQRT2 / Math.cos(Math.PI / 8) * Math.cos(Math.PI / 4), -90 + i * 45 + 22.5));
  }
  // Exact intersection of the two rotated squares lies at radius R * cos(45°) / cos(22.5°)
  const starInnerR = (R * Math.SQRT1_2) / Math.cos(Math.PI / 8);
  const exactStar: [number, number][] = [];
  for (let i = 0; i < 8; i++) {
    exactStar.push(pt(CX, CY, R, -90 + i * 45));
    exactStar.push(pt(CX, CY, starInnerR, -90 + i * 45 + 22.5));
  }
  void innerR;
  void star16;

  return [
    {
      step: 1,
      title: 'الدائرة والقطر الأفقي',
      instruction: 'ضع إبرة الفرجار في المركز وارسم دائرة، ثم مرر المسطرة بالمركز لرسم القطر الأفقي.',
      elements: [
        { type: 'point', x: CX, y: CY, label: 'م', role: 'active' },
        { type: 'circle', cx: CX, cy: CY, r: R, role: 'active' },
        { type: 'line', x1: CX - R - 20, y1: CY, x2: CX + R + 20, y2: CY, role: 'active' },
      ],
    },
    {
      step: 2,
      title: 'القطر العمودي المتعامد',
      instruction: 'افتح الفرجار أكبر من نصف القطر، وارسم قوسين من طرفي القطر الأفقي لإقامة العمود المار بالمركز.',
      elements: [
        { type: 'circle', cx: CX, cy: CY, r: R, role: 'guide' },
        { type: 'line', x1: CX - R - 15, y1: CY, x2: CX + R + 15, y2: CY, role: 'guide' },
        { type: 'circle', cx: CX - R, cy: CY, r: R * 1.15, role: 'guide' },
        { type: 'circle', cx: CX + R, cy: CY, r: R * 1.15, role: 'guide' },
        { type: 'line', x1: CX, y1: CY - R - 20, x2: CX, y2: CY + R + 20, role: 'active' },
        ...sq1.map(([x, y]) => ({ type: 'point' as const, x, y, role: 'active' as const })),
      ],
    },
    {
      step: 3,
      title: 'المربع الأول',
      instruction: 'صل نقاط التقاطع الأربع على محيط الدائرة بالمسطرة لتحصل على المربع الأول.',
      elements: [
        { type: 'circle', cx: CX, cy: CY, r: R, role: 'guide' },
        { type: 'line', x1: CX - R, y1: CY, x2: CX + R, y2: CY, role: 'guide' },
        { type: 'line', x1: CX, y1: CY - R, x2: CX, y2: CY + R, role: 'guide' },
        { type: 'polygon', points: sq1, role: 'active' },
      ],
    },
    {
      step: 4,
      title: 'تنصيف الزوايا القائمة',
      instruction: 'نصّف الزوايا القائمة الأربع برسم القطرين المائلين بزاوية 45 درجة لتحديد أربع نقاط جديدة على الدائرة.',
      elements: [
        { type: 'circle', cx: CX, cy: CY, r: R, role: 'guide' },
        { type: 'polygon', points: sq1, role: 'guide' },
        { type: 'line', x1: pt(CX, CY, R + 15, -45)[0], y1: pt(CX, CY, R + 15, -45)[1], x2: pt(CX, CY, R + 15, 135)[0], y2: pt(CX, CY, R + 15, 135)[1], role: 'active' },
        { type: 'line', x1: pt(CX, CY, R + 15, 45)[0], y1: pt(CX, CY, R + 15, 45)[1], x2: pt(CX, CY, R + 15, 225)[0], y2: pt(CX, CY, R + 15, 225)[1], role: 'active' },
        ...sq2.map(([x, y]) => ({ type: 'point' as const, x, y, role: 'active' as const })),
      ],
    },
    {
      step: 5,
      title: 'المربع الثاني والنجمة الثمانية',
      instruction: 'صل النقاط الأربع الجديدة لتكوين المربع الثاني. تداخل المربعين يرسم النجمة الثمانية المتماثلة.',
      elements: [
        { type: 'circle', cx: CX, cy: CY, r: R, role: 'guide' },
        { type: 'polygon', points: sq1, role: 'final' },
        { type: 'polygon', points: sq2, role: 'final' },
        { type: 'polygon', points: exactStar, role: 'active' },
      ],
    },
  ];
}

function buildHexagramSteps(): ConstructionStep[] {
  const hex = polyPts(CX, CY, R, 6, -90);
  const tri1: [number, number][] = [hex[0], hex[2], hex[4]];
  const tri2: [number, number][] = [hex[1], hex[3], hex[5]];
  return [
    {
      step: 1,
      title: 'دائرة الأساس',
      instruction: 'ارسم دائرة بنصف قطر ثابت، وحدد نقطة البداية في أعلاها.',
      elements: [
        { type: 'point', x: CX, y: CY, label: 'م', role: 'guide' },
        { type: 'circle', cx: CX, cy: CY, r: R, role: 'active' },
        { type: 'point', x: hex[0][0], y: hex[0][1], label: '1', role: 'active' },
      ],
    },
    {
      step: 2,
      title: 'أقواس التقسيم السداسي',
      instruction: 'حافظ على فتحة الفرجار نفسها، وضع الإبرة عند النقطة 1 ثم عند كل تقاطع جديد حتى تحصل على ست نقاط متساوية الأبعاد.',
      elements: [
        { type: 'circle', cx: CX, cy: CY, r: R, role: 'guide' },
        { type: 'circle', cx: hex[0][0], cy: hex[0][1], r: R, role: 'guide' },
        { type: 'circle', cx: hex[3][0], cy: hex[3][1], r: R, role: 'guide' },
        ...hex.map(([x, y], i) => ({ type: 'point' as const, x, y, label: String(i + 1), role: 'active' as const })),
      ],
    },
    {
      step: 3,
      title: 'المثلث الأول',
      instruction: 'صل النقاط الفردية (1 ثم 3 ثم 5) بالمسطرة لبناء مثلث متساوي الأضلاع.',
      elements: [
        { type: 'circle', cx: CX, cy: CY, r: R, role: 'guide' },
        ...hex.map(([x, y]) => ({ type: 'point' as const, x, y, role: 'guide' as const })),
        { type: 'polygon', points: tri1, role: 'active' },
      ],
    },
    {
      step: 4,
      title: 'المثلث الثاني',
      instruction: 'صل النقاط الزوجية (2 ثم 4 ثم 6) لتكوين المثلث المعاكس.',
      elements: [
        { type: 'circle', cx: CX, cy: CY, r: R, role: 'guide' },
        { type: 'polygon', points: tri1, role: 'final' },
        { type: 'polygon', points: tri2, role: 'active' },
      ],
    },
    {
      step: 5,
      title: 'السداسي المحيط والنجمة الكاملة',
      instruction: 'أضف أضلاع السداسي المحيط لتثبيت النجمة داخل إطار هندسي قابل للتكرار.',
      elements: [
        { type: 'circle', cx: CX, cy: CY, r: R, role: 'guide' },
        { type: 'polygon', points: hex, role: 'guide' },
        { type: 'polygon', points: tri1, role: 'final' },
        { type: 'polygon', points: tri2, role: 'final' },
      ],
    },
  ];
}

function buildRosette12Steps(): ConstructionStep[] {
  const pts12 = polyPts(CX, CY, R, 12, -90);
  const innerR = R * 0.56;
  const starPts = Array.from({ length: 12 }, (_, i) => pt(CX, CY, innerR, -90 + i * 30));
  const petalLines: ConstructionElement[] = [];
  for (let i = 0; i < 12; i++) {
    const a = pts12[i];
    const b = pts12[(i + 5) % 12];
    petalLines.push({ type: 'line', x1: a[0], y1: a[1], x2: b[0], y2: b[1], role: 'final' });
  }
  const starPoly: [number, number][] = [];
  for (let i = 0; i < 12; i++) {
    starPoly.push(pt(CX, CY, R * 0.72, -90 + i * 30));
    starPoly.push(pt(CX, CY, R * 0.44, -90 + i * 30 + 15));
  }
  const petals: ConstructionElement[] = [];
  for (let i = 0; i < 12; i++) {
    const ang = -90 + i * 30;
    const p0 = pt(CX, CY, R * 0.44, ang - 15);
    const p1 = pt(CX, CY, R * 0.72, ang);
    const p2 = pt(CX, CY, R * 0.44, ang + 15);
    const p3 = pt(CX, CY, R * 0.96, ang + 10);
    const p4 = pt(CX, CY, R, ang);
    const p5 = pt(CX, CY, R * 0.96, ang - 10);
    petals.push({ type: 'polygon', points: [p0, p1, p2, p3, p4, p5], role: 'final' });
  }
  return [
    {
      step: 1,
      title: 'الدائرة والمحوران',
      instruction: 'ارسم دائرة مركزية مع القطرين الأفقي والعمودي المتعامدين.',
      elements: [
        { type: 'circle', cx: CX, cy: CY, r: R, role: 'active' },
        { type: 'line', x1: CX - R - 10, y1: CY, x2: CX + R + 10, y2: CY, role: 'active' },
        { type: 'line', x1: CX, y1: CY - R - 10, x2: CX, y2: CY + R + 10, role: 'active' },
      ],
    },
    {
      step: 2,
      title: 'اثنتا عشرة نقطة على المحيط',
      instruction: 'من نهايات القطرين الأربع، ارسم أقواسا بنصف القطر نفسه لتقسيم الدائرة إلى 12 قسما متساويا (30 درجة لكل قسم).',
      elements: [
        { type: 'circle', cx: CX, cy: CY, r: R, role: 'guide' },
        { type: 'circle', cx: CX, cy: CY - R, r: R, role: 'guide' },
        { type: 'circle', cx: CX, cy: CY + R, r: R, role: 'guide' },
        { type: 'circle', cx: CX - R, cy: CY, r: R, role: 'guide' },
        { type: 'circle', cx: CX + R, cy: CY, r: R, role: 'guide' },
        ...pts12.map(([x, y]) => ({ type: 'point' as const, x, y, role: 'active' as const })),
      ],
    },
    {
      step: 3,
      title: 'الأقطار الاثنا عشر والدائرة الداخلية',
      instruction: 'صل كل نقطة بمقابلتها عبر المركز، ثم ارسم دائرة داخلية تحدد عمق رؤوس النجمة.',
      elements: [
        { type: 'circle', cx: CX, cy: CY, r: R, role: 'guide' },
        ...Array.from({ length: 6 }, (_, i) => ({
          type: 'line' as const,
          x1: pts12[i][0],
          y1: pts12[i][1],
          x2: pts12[i + 6][0],
          y2: pts12[i + 6][1],
          role: 'guide' as const,
        })),
        { type: 'circle', cx: CX, cy: CY, r: R * 0.72, role: 'active' },
        { type: 'circle', cx: CX, cy: CY, r: R * 0.44, role: 'active' },
        ...starPts.map(([x, y]) => ({ type: 'point' as const, x, y, role: 'guide' as const })),
      ],
    },
    {
      step: 4,
      title: 'النجمة المركزية ذات 12 رأسا',
      instruction: 'صل النقاط على الدائرة الوسطى بنقاط الوادي على الدائرة الداخلية بالتناوب لتظهر النجمة المركزية.',
      elements: [
        { type: 'circle', cx: CX, cy: CY, r: R, role: 'guide' },
        { type: 'circle', cx: CX, cy: CY, r: R * 0.72, role: 'guide' },
        { type: 'polygon', points: starPoly, role: 'active' },
      ],
    },
    {
      step: 5,
      title: 'إضافة البتلات السداسية الاثنتي عشرة',
      instruction: 'امتد من جوانب النجمة نحو محيط الدائرة لتشكيل 12 بتلة متماثلة تحيط بالنجمة.',
      elements: [
        { type: 'circle', cx: CX, cy: CY, r: R, role: 'guide' },
        { type: 'polygon', points: starPoly, role: 'final' },
        ...petals,
      ],
    },
  ];
}

function buildTriangleGridSteps(): ConstructionStep[] {
  const s = 68;
  const h = (s * Math.sqrt(3)) / 2;
  const c0: [number, number] = [CX, CY];
  const ring1 = Array.from({ length: 6 }, (_, i) => pt(CX, CY, s, i * 60));
  const tris: ConstructionElement[] = [];
  for (let i = 0; i < 6; i++) {
    tris.push({ type: 'polygon', points: [c0, ring1[i], ring1[(i + 1) % 6]], role: 'final' });
  }
  const outerTris: ConstructionElement[] = [];
  for (let i = 0; i < 6; i++) {
    const a = ring1[i];
    const b = ring1[(i + 1) % 6];
    const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const far: [number, number] = [+(2 * mid[0] - c0[0]).toFixed(2), +(2 * mid[1] - c0[1]).toFixed(2)];
    outerTris.push({ type: 'polygon', points: [a, b, far], role: 'final' });
  }
  void h;
  return [
    {
      step: 1,
      title: 'الدائرة المركزية والخط الأفقي',
      instruction: 'ارسم خطا أفقيا، ثم ارسم دائرة نصف قطرها يساوي طول ضلع المثلث المطلوب.',
      elements: [
        { type: 'line', x1: 40, y1: CY, x2: 360, y2: CY, role: 'active' },
        { type: 'circle', cx: CX, cy: CY, r: s, role: 'active' },
        { type: 'point', x: CX, y: CY, role: 'active' },
      ],
    },
    {
      step: 2,
      title: 'دائرتان متقاطعتان على المحور',
      instruction: 'من نقطتي تقاطع الدائرة مع الخط الأفقي، ارسم دائرتين بنفس نصف القطر لتحديد رؤوس المثلثات العلوية والسفلية.',
      elements: [
        { type: 'line', x1: 40, y1: CY, x2: 360, y2: CY, role: 'guide' },
        { type: 'circle', cx: CX, cy: CY, r: s, role: 'guide' },
        { type: 'circle', cx: ring1[0][0], cy: ring1[0][1], r: s, role: 'active' },
        { type: 'circle', cx: ring1[3][0], cy: ring1[3][1], r: s, role: 'active' },
        ...ring1.map(([x, y]) => ({ type: 'point' as const, x, y, role: 'active' as const })),
      ],
    },
    {
      step: 3,
      title: 'ستة مثلثات حول المركز',
      instruction: 'صل المركز بكل نقطة من النقاط الست، ثم صل النقاط المتجاورة لتشكل ستة مثلثات متساوية الأضلاع.',
      elements: [
        { type: 'circle', cx: CX, cy: CY, r: s, role: 'guide' },
        ...tris.map((t) => ({ ...t, role: 'active' as const })),
      ],
    },
    {
      step: 4,
      title: 'توسيع الشبكة بالدوائر المجاورة',
      instruction: 'ضع الفرجار عند الرؤوس الستة وارسم أقواسا جديدة لتحديد الطبقة التالية من الرؤوس.',
      elements: [
        ...ring1.map(([x, y]) => ({ type: 'circle' as const, cx: x, cy: y, r: s, role: 'guide' as const })),
        ...tris,
      ],
    },
    {
      step: 5,
      title: 'شبكة المثلثات الكاملة',
      instruction: 'صل الرؤوس الخارجية للحصول على شبكة مثلثات متساوية الأضلاع جاهزة لبناء الزخارف السداسية.',
      elements: [
        ...tris,
        ...outerTris,
      ],
    },
  ];
}

function buildOctagonSquareSteps(): ConstructionStep[] {
  const half = 110;
  const sq: [number, number][] = [
    [CX - half, CY - half],
    [CX + half, CY - half],
    [CX + half, CY + half],
    [CX - half, CY + half],
  ];
  // Distance from each corner to the cut point on adjacent sides = half * (2 - sqrt(2))
  const cut = half * (2 - Math.SQRT2);
  const oct: [number, number][] = [
    [CX - half + cut, CY - half],
    [CX + half - cut, CY - half],
    [CX + half, CY - half + cut],
    [CX + half, CY + half - cut],
    [CX + half - cut, CY + half],
    [CX - half + cut, CY + half],
    [CX - half, CY + half - cut],
    [CX - half, CY - half + cut],
  ];
  const diagR = half * Math.SQRT2;
  const cornerArcR = half * Math.SQRT2;
  // Quarter circles from each corner with radius = half * sqrt(2) from corner to center!
  // Wait: distance from corner to center IS half * sqrt(2). A circle centered at corner (CX-half, CY-half)
  // passing through center (CX, CY) cuts side at distance half*sqrt(2) from corner -> which is (2*half - half*sqrt(2)) from opposite corner = cut!
  void diagR;
  const cornerSq = (cx: number, cy: number): [number, number][] => [
    [cx, cy - cut],
    [cx + cut, cy],
    [cx, cy + cut],
    [cx - cut, cy],
  ];

  return [
    {
      step: 1,
      title: 'المربع وقطراه',
      instruction: 'ارسم مربعا بدقة، ثم صل قطريه بالمسطرة لتحديد المركز.',
      elements: [
        { type: 'polygon', points: sq, role: 'active' },
        { type: 'line', x1: sq[0][0], y1: sq[0][1], x2: sq[2][0], y2: sq[2][1], role: 'active' },
        { type: 'line', x1: sq[1][0], y1: sq[1][1], x2: sq[3][0], y2: sq[3][1], role: 'active' },
        { type: 'point', x: CX, y: CY, label: 'م', role: 'active' },
      ],
    },
    {
      step: 2,
      title: 'أقواس من الزوايا الأربع عبر المركز',
      instruction: 'ضع إبرة الفرجار عند كل زاوية من زوايا المربع وافتحه حتى المركز، ثم اقطع الضلعين المجاورين.',
      elements: [
        { type: 'polygon', points: sq, role: 'guide' },
        ...sq.map(([x, y]) => ({ type: 'circle' as const, cx: x, cy: y, r: cornerArcR, role: 'guide' as const })),
        ...oct.map(([x, y]) => ({ type: 'point' as const, x: +x.toFixed(2), y: +y.toFixed(2), role: 'active' as const })),
      ],
    },
    {
      step: 3,
      title: 'قص الزوايا لتكوين المثمن المنتظم',
      instruction: 'صل نقطتي القطع عند كل زاوية بالمسطرة؛ كل أضلاع المثمن الناتج متساوية تماما.',
      elements: [
        { type: 'polygon', points: sq, role: 'guide' },
        { type: 'polygon', points: oct.map(([x, y]) => [+x.toFixed(2), +y.toFixed(2)]), role: 'active' },
      ],
    },
    {
      step: 4,
      title: 'المربعات المائلة عند الأركان',
      instruction: 'عند تكرار المربع الأصلي في شبكة، تشكل المثلثات المقصوصة عند كل ركن مربعا مائلا بزاوية 45 درجة.',
      elements: [
        { type: 'polygon', points: sq, role: 'guide' },
        { type: 'polygon', points: oct.map(([x, y]) => [+x.toFixed(2), +y.toFixed(2)]), role: 'final' },
        ...sq.map(([x, y]) => ({ type: 'polygon' as const, points: cornerSq(x, y), role: 'active' as const })),
      ],
    },
    {
      step: 5,
      title: 'بلاطة التبليط 4.8.8 الجاهزة',
      instruction: 'هذه الوحدة تشكل التبليط (4.8.8): مثمن منتظم محاط بأربعة مربعات مائلة، وهو أساس لكثير من النجوم الثمانية.',
      elements: [
        { type: 'polygon', points: oct.map(([x, y]) => [+x.toFixed(2), +y.toFixed(2)]), role: 'final' },
        ...sq.map(([x, y]) => ({ type: 'polygon' as const, points: cornerSq(x, y), role: 'final' as const })),
      ],
    },
  ];
}

export function steps(kind: ConstructionKind): ConstructionStep[] {
  switch (kind) {
    case 'octagram':
      return buildOctagramSteps();
    case 'hexagram':
      return buildHexagramSteps();
    case 'rosette12':
      return buildRosette12Steps();
    case 'triangle-grid':
      return buildTriangleGridSteps();
    case 'octagon-square':
      return buildOctagonSquareSteps();
  }
}
