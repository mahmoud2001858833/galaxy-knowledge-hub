import React, { useMemo, useState } from 'react';
import { Check, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabChoice, LabLaw, LabLayout, LabPanel, LabReadouts } from '../LabKit';

/** الخلية التفاعلية: رسم SVG مفصّل للخلية الحيوانية والنباتية مع بطاقة كل عضيّة وجدول مقارنة. */

type CellKind = 'animal' | 'plant';

interface Organelle {
  id: string;
  ar: string;
  en: string;
  inAnimal: boolean;
  inPlant: boolean;
  animalNote?: string;
  plantNote?: string;
  structure: string;
  func: string;
  token: string;
}

const ORGANELLES: Organelle[] = [
  {
    id: 'membrane',
    ar: 'الغشاء البلازمي',
    en: 'Plasma Membrane',
    inAnimal: true,
    inPlant: true,
    structure: 'طبقة مزدوجة رقيقة ومرنة من الدهون المفسفرة تتخللها بروتينات ناقلة ومستقبِلات تحيط بسيتوبلازم الخلية.',
    func: 'يحمي مكونات الخلية وينظم مرور المواد من الخلية وإليها بفضل خاصية النفاذية الاختيارية، مما يحافظ على الاتزان الداخلي.',
    token: '--primary',
  },
  {
    id: 'wall',
    ar: 'الجدار الخلوي',
    en: 'Cell Wall',
    inAnimal: false,
    inPlant: true,
    structure: 'غلاف صلب وسميك يحيط بالغشاء البلازمي من الخارج ويتكون أساساً من ألياف السليلوز المتماسكة.',
    func: 'يمنح الخلية النباتية شكلها الهندسي الثابت ويوفر لها الدعامة والحماية من الانفجار عند امتلائها بالماء.',
    token: '--brand-from',
  },
  {
    id: 'nucleus',
    ar: 'النواة والنويّة',
    en: 'Nucleus & Nucleolus',
    inAnimal: true,
    inPlant: true,
    structure: 'جسم كروي محاط بغلاف نووي مزدوج مثقّب يحتوي على المادة الوراثية (DNA) وعلى جسم كثيف داخله يُسمّى النويّة.',
    func: 'تُعدّ مركز التحكم في أنشطة الخلية والانقسام الخلوي، بينما تصنّع النويّة الوحدات البنائية للرايبوسومات.',
    token: '--chart-4',
  },
  {
    id: 'mitochondria',
    ar: 'الميتوكندريا',
    en: 'Mitochondria',
    inAnimal: true,
    inPlant: true,
    structure: 'عضيّات بيضاوية ذات غشائين؛ خارجي أملس وداخلي كثير الانثناءات (الأعراف) لزيادة مساحة السطح التفاعلي.',
    func: 'مصنع الطاقة في الخلية؛ تُجرى فيها تفاعلات التنفس الخلوي لتحويل الغذاء إلى جزيئات طاقة (ATP) جاهزة للاستخدام.',
    token: '--chart-5',
  },
  {
    id: 'rer',
    ar: 'الشبكة الإندوبلازمية الخشنة',
    en: 'Rough Endoplasmic Reticulum',
    inAnimal: true,
    inPlant: true,
    structure: 'شبكة من الأكياس الغشائية المسطحة المتصلة بالغلاف النووي وتنتشر على سطحها الخارجي أعداد كبيرة من الرايبوسومات.',
    func: 'تُعدّل البروتينات التي تصنعها الرايبوسومات وتطويها ثم تنقلها داخل حويصلات نحو جهاز غولجي أو خارج الخلية.',
    token: '--chart-1',
  },
  {
    id: 'ser',
    ar: 'الشبكة الإندوبلازمية الملساء',
    en: 'Smooth Endoplasmic Reticulum',
    inAnimal: true,
    inPlant: true,
    structure: 'مجموعة من الأنابيب الغشائية المتفرعة الخالية من الرايبوسومات والمتصلة بالشبكة الخشنة.',
    func: 'تصنّع الدهون والهرمونات الستيرويدية، وتخزّن أيونات الكالسيوم، وتساعد في إزالة سمّية الأدوية والسموم (خصوصاً في خلايا الكبد).',
    token: '--chart-3',
  },
  {
    id: 'golgi',
    ar: 'جهاز غولجي',
    en: 'Golgi Apparatus',
    inAnimal: true,
    inPlant: true,
    structure: 'رزمة من الأكياس الغشائية المسطحة المقوّسة والمتراصة فوق بعضها مع حويصلات ناقلة وإفرازية على أطرافها.',
    func: 'يستقبل البروتينات والدهون من الشبكة الإندوبلازمية، فيعدّلها ويفرزها ويغلّفها في حويصلات لتوزيعها إلى وجهتها النهائية.',
    token: '--gold',
  },
  {
    id: 'ribosomes',
    ar: 'الرايبوسومات',
    en: 'Ribosomes',
    inAnimal: true,
    inPlant: true,
    structure: 'حبيبات دقيقة جداً غير محاطة بغشاء، تتكون من RNA وبروتينات وتوجد حرة في السيتوبلازم أو مرتبطة بالشبكة الخشنة.',
    func: 'الموقع الأساسي لبناء البروتينات بترجمة التعليمات الوراثية القادمة من النواة عبر جزيء mRNA.',
    token: '--foreground',
  },
  {
    id: 'lysosome',
    ar: 'الليسوسوم (الأجسام الحالة)',
    en: 'Lysosome',
    inAnimal: true,
    inPlant: false,
    structure: 'حويصلات كروية محاطة بغشاء مفرد تحتوي بداخلها على إنزيمات هاضمة قوية في وسط حمضي.',
    func: 'تهضم الجزيئات الغذائية الكبيرة وتحلل العضيّات التالفة والميكروبات لإعادة تدوير مكوناتها داخل الخلية الحيوانية.',
    token: '--destructive',
  },
  {
    id: 'centrioles',
    ar: 'المريكزان (الأجسام المركزية)',
    en: 'Centrioles',
    inAnimal: true,
    inPlant: false,
    structure: 'زوج من الأسطوانات الدقيقة المتعامدة المكونة من أنيبيبات دقيقة تقع قرب النواة في الخلية الحيوانية.',
    func: 'تنظّم تكوين الخيوط المغزلية وتساعد في توجيه الكروموسومات نحو قطبي الخلية أثناء الانقسام الخلوي.',
    token: '--warning',
  },
  {
    id: 'chloroplast',
    ar: 'البلاستيدات الخضراء',
    en: 'Chloroplasts',
    inAnimal: false,
    inPlant: true,
    structure: 'عضيّات بيضاوية محاطة بغشائين تحتوي على أقراص متراصة (غرانا) غنية بصبغة الكلوروفيل الخضراء.',
    func: 'تمتص الطاقة الضوئية لتحويل الماء وثاني أكسيد الكربون إلى سكر غلوكوز وأكسجين عبر عملية البناء الضوئي.',
    token: '--success',
  },
  {
    id: 'vacuole',
    ar: 'الفجوة العصارية المركزية',
    en: 'Large Central Vacuole',
    inAnimal: false,
    inPlant: true,
    animalNote: 'فجوات صغيرة مؤقتة',
    plantNote: 'فجوة مركزية كبيرة',
    structure: 'كيس غشائي كبير يشغل معظم حجم الخلية النباتية الناضجة ومملوء بالماء والأملاح والمواد الذائبة.',
    func: 'تخزّن الماء والغذاء والفضلات وتولّد ضغط الامتلاء الذي يحافظ على انتصاب أوراق النبات وسيقانه.',
    token: '--chart-2',
  },
];

const CellExplorerLab: React.FC = () => {
  const [cellKind, setCellKind] = useState<CellKind>('animal');
  const [selectedId, setSelectedId] = useState<string>('nucleus');
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [showCompare, setShowCompare] = useState(false);

  const visibleOrganelles = useMemo(
    () => ORGANELLES.filter((o) => (cellKind === 'animal' ? o.inAnimal : o.inPlant)),
    [cellKind],
  );

  const activeOrganelle = useMemo(() => {
    const found = visibleOrganelles.find((o) => o.id === selectedId);
    return found ?? visibleOrganelles[0];
  }, [visibleOrganelles, selectedId]);

  const handleCellChange = (kind: CellKind) => {
    setCellKind(kind);
    const stillVisible = ORGANELLES.find((o) => o.id === selectedId && (kind === 'animal' ? o.inAnimal : o.inPlant));
    if (!stillVisible) setSelectedId('nucleus');
  };

  const interactiveProps = (id: string, ar: string) => ({
    role: 'button' as const,
    tabIndex: 0,
    'aria-label': `اختر العضيّة: ${ar}`,
    'aria-pressed': activeOrganelle.id === id,
    onClick: () => setSelectedId(id),
    onMouseEnter: () => setHoveredId(id),
    onMouseLeave: () => setHoveredId(null),
    onKeyDown: (e: React.KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        setSelectedId(id);
      }
    },
    className: 'cursor-pointer transition-opacity focus:outline-none',
  });

  const isHi = (id: string) => hoveredId === id || activeOrganelle.id === id;

  return (
    <LabLayout
      controls={
        <>
          <LabPanel title="نوع الخلية">
            <div className="space-y-3">
              <LabChoice
                label="اختر نوع الخلية"
                value={cellKind}
                onChange={handleCellChange}
                options={[
                  { id: 'animal', label: 'خلية حيوانية' },
                  { id: 'plant', label: 'خلية نباتية' },
                ]}
              />
              <Button
                type="button"
                variant={showCompare ? 'default' : 'outline'}
                size="sm"
                onClick={() => setShowCompare((s) => !s)}
                className="w-full"
              >
                {showCompare ? 'إخفاء جدول المقارنة' : 'قارن بين الحيوانية والنباتية'}
              </Button>
            </div>
          </LabPanel>

          {/* Organelle info card */}
          <LabPanel title="بطاقة العضيّة المختارة">
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-base font-black text-foreground">{activeOrganelle.ar}</div>
                  <div className="font-mono text-xs font-bold text-primary" dir="ltr">
                    {activeOrganelle.en}
                  </div>
                </div>
                <span className="rounded-full bg-accent px-2.5 py-1 text-[11px] font-bold text-accent-foreground">
                  {activeOrganelle.inAnimal && activeOrganelle.inPlant
                    ? 'مشتركة'
                    : activeOrganelle.inPlant
                      ? 'نباتية فقط'
                      : 'حيوانية فقط'}
                </span>
              </div>

              <div className="rounded-2xl border border-border bg-background p-3 text-xs leading-relaxed">
                <div className="font-black text-foreground">التركيب:</div>
                <p className="mt-1 text-muted-foreground">{activeOrganelle.structure}</p>
              </div>

              <div className="rounded-2xl border border-border bg-background p-3 text-xs leading-relaxed">
                <div className="font-black text-foreground">الوظيفة:</div>
                <p className="mt-1 text-muted-foreground">{activeOrganelle.func}</p>
              </div>
            </div>
          </LabPanel>

          <LabPanel title="قائمة العضيّات">
            <div className="flex flex-wrap gap-1.5">
              {visibleOrganelles.map((org) => (
                <button
                  key={org.id}
                  type="button"
                  onClick={() => setSelectedId(org.id)}
                  onMouseEnter={() => setHoveredId(org.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  className={`rounded-full border px-2.5 py-1 text-xs font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                    activeOrganelle.id === org.id
                      ? 'border-transparent bg-primary text-primary-foreground shadow-sm'
                      : 'border-border bg-background text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {org.ar}
                </button>
              ))}
            </div>
          </LabPanel>
        </>
      }
      stage={
        <div className="p-3 sm:p-4">
          <svg
            viewBox="0 0 720 480"
            className="block h-auto w-full"
            role="img"
            aria-label={`رسم تفاعلي لـ${cellKind === 'animal' ? 'الخلية الحيوانية' : 'الخلية النباتية'}، العضيّة المحددة: ${activeOrganelle.ar}`}
          >
            {/* Title */}
            <text x={360} y={28} textAnchor="middle" className="fill-foreground text-[15px] font-black">
              {cellKind === 'animal' ? 'الخلية الحيوانية — اضغط على أي عضيّة' : 'الخلية النباتية — اضغط على أي عضيّة'}
            </text>

            {/* Outer Cell Wall (Plant only) */}
            {cellKind === 'plant' && (
              <g {...interactiveProps('wall', 'الجدار الخلوي')}>
                <polygon
                  points="120,58 600,58 660,130 660,365 600,440 120,440 60,365 60,130"
                  className="fill-muted/70"
                  style={{ stroke: 'hsl(var(--brand-from))' }}
                  strokeWidth={isHi('wall') ? 13 : 10}
                  strokeLinejoin="round"
                />
              </g>
            )}

            {/* Plasma Membrane */}
            <g {...interactiveProps('membrane', 'الغشاء البلازمي')}>
              {cellKind === 'animal' ? (
                <ellipse
                  cx={360}
                  cy={255}
                  rx={285}
                  ry={192}
                  className="fill-card"
                  style={{ stroke: 'hsl(var(--primary))' }}
                  strokeWidth={isHi('membrane') ? 6.5 : 4}
                />
              ) : (
                <polygon
                  points="132,74 588,74 642,138 642,358 588,424 132,424 78,358 78,138"
                  className="fill-card"
                  style={{ stroke: 'hsl(var(--primary))' }}
                  strokeWidth={isHi('membrane') ? 5.5 : 3.5}
                  strokeLinejoin="round"
                />
              )}
            </g>

            {/* Cytoplasm subtle tint */}
            {cellKind === 'animal' ? (
              <ellipse cx={360} cy={255} rx={276} ry={183} className="fill-accent/25 pointer-events-none" />
            ) : (
              <polygon points="136,80 584,80 636,141 636,355 584,418 136,418 84,355 84,141" className="fill-accent/20 pointer-events-none" />
            )}

            {/* Large Central Vacuole (Plant only) */}
            {cellKind === 'plant' && (
              <g {...interactiveProps('vacuole', 'الفجوة العصارية المركزية')}>
                <path
                  d="M 355 125 C 460 112 570 155 568 250 C 566 340 470 385 375 375 C 310 368 308 310 322 248 C 334 195 305 132 355 125 Z"
                  style={{
                    fill: 'hsl(var(--chart-2) / 0.25)',
                    stroke: 'hsl(var(--chart-2))',
                  }}
                  strokeWidth={isHi('vacuole') ? 4.5 : 2.5}
                />
                <text x={445} y={254} textAnchor="middle" className="fill-foreground text-[12px] font-bold pointer-events-none">
                  الفجوة العصارية
                </text>
              </g>
            )}

            {/* Rough ER (wrapped around nucleus) */}
            <g {...interactiveProps('rer', 'الشبكة الإندوبلازمية الخشنة')}>
              {(() => {
                const nx = cellKind === 'animal' ? 350 : 215;
                const ny = cellKind === 'animal' ? 240 : 205;
                return (
                  <g transform={`translate(${nx}, ${ny})`}>
                    <path
                      d="M -92 -42 C -114 -12 -114 38 -88 64 C -68 84 -32 95 4 92"
                      fill="none"
                      style={{ stroke: 'hsl(var(--chart-1))' }}
                      strokeWidth={isHi('rer') ? 10 : 8}
                      strokeLinecap="round"
                    />
                    <path
                      d="M -76 -54 C -100 -24 -98 28 -74 52 C -54 70 -20 79 12 76"
                      fill="none"
                      style={{ stroke: 'hsl(var(--chart-1) / 0.7)' }}
                      strokeWidth={isHi('rer') ? 8 : 6}
                      strokeLinecap="round"
                    />
                    {/* Studded ribosome dots on RER */}
                    {[-96, -104, -98, -82, -55, -24].map((x, i) => (
                      <circle
                        key={i}
                        cx={x}
                        cy={[-30, -2, 30, 58, 76, 86][i]}
                        r={2.8}
                        className="fill-foreground"
                      />
                    ))}
                  </g>
                );
              })()}
            </g>

            {/* Smooth ER */}
            <g {...interactiveProps('ser', 'الشبكة الإندوبلازمية الملساء')}>
              {(() => {
                const sx = cellKind === 'animal' ? 215 : 155;
                const sy = cellKind === 'animal' ? 335 : 315;
                return (
                  <g transform={`translate(${sx}, ${sy})`}>
                    <path
                      d="M -38 -8 C -20 -26 4 -24 18 -6 C 32 12 52 8 60 -10 M -26 14 C -8 0 14 10 30 22 C 44 30 58 20 62 10"
                      fill="none"
                      style={{ stroke: 'hsl(var(--chart-3))' }}
                      strokeWidth={isHi('ser') ? 8.5 : 6.5}
                      strokeLinecap="round"
                    />
                  </g>
                );
              })()}
            </g>

            {/* Nucleus & Nucleolus */}
            <g {...interactiveProps('nucleus', 'النواة والنويّة')}>
              {(() => {
                const nx = cellKind === 'animal' ? 350 : 215;
                const ny = cellKind === 'animal' ? 240 : 205;
                const r = cellKind === 'animal' ? 68 : 56;
                return (
                  <g>
                    <circle
                      cx={nx}
                      cy={ny}
                      r={r}
                      style={{
                        fill: 'hsl(var(--chart-4) / 0.25)',
                        stroke: 'hsl(var(--chart-4))',
                      }}
                      strokeWidth={isHi('nucleus') ? 5 : 3.2}
                      strokeDasharray="10 4"
                    />
                    {/* Chromatin strands */}
                    <path
                      d={`M ${nx - 26} ${ny - 18} Q ${nx} ${ny - 34} ${nx + 24} ${ny - 14} M ${nx - 22} ${ny + 22} Q ${nx + 8} ${ny + 34} ${nx + 28} ${ny + 14}`}
                      fill="none"
                      style={{ stroke: 'hsl(var(--chart-4))' }}
                      strokeWidth={1.6}
                      opacity={0.7}
                    />
                    {/* Nucleolus */}
                    <circle cx={nx + 10} cy={ny - 4} r={r * 0.34} style={{ fill: 'hsl(var(--chart-4))' }} opacity={0.85} />
                    <text x={nx} y={ny + r + 18} textAnchor="middle" className="fill-foreground text-[11px] font-bold pointer-events-none">
                      النواة
                    </text>
                  </g>
                );
              })()}
            </g>

            {/* Mitochondria (2 instances) */}
            <g {...interactiveProps('mitochondria', 'الميتوكندريا')}>
              {(cellKind === 'animal'
                ? [
                    { x: 525, y: 180, rot: -22 },
                    { x: 215, y: 155, rot: 25 },
                  ]
                : [
                    { x: 270, y: 365, rot: 12 },
                    { x: 560, y: 125, rot: -28 },
                  ]
              ).map((m, idx) => (
                <g key={idx} transform={`translate(${m.x}, ${m.y}) rotate(${m.rot})`}>
                  <ellipse
                    rx={38}
                    ry={19}
                    style={{
                      fill: 'hsl(var(--chart-5) / 0.28)',
                      stroke: 'hsl(var(--chart-5))',
                    }}
                    strokeWidth={isHi('mitochondria') ? 4 : 2.5}
                  />
                  {/* Inner cristae folds */}
                  <path
                    d="M -26 0 L -18 -9 L -10 9 L -2 -9 L 6 9 L 14 -9 L 22 9 L 28 0"
                    fill="none"
                    style={{ stroke: 'hsl(var(--chart-5))' }}
                    strokeWidth={2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </g>
              ))}
            </g>

            {/* Golgi Apparatus */}
            <g {...interactiveProps('golgi', 'جهاز غولجي')}>
              {(() => {
                const gx = cellKind === 'animal' ? 500 : 285;
                const gy = cellKind === 'animal' ? 320 : 112;
                return (
                  <g transform={`translate(${gx}, ${gy})`}>
                    {[-16, -5, 6, 17].map((dy, i) => (
                      <path
                        key={i}
                        d={`M ${-34 + i * 2} ${dy} Q 0 ${dy - 12} ${34 - i * 2} ${dy}`}
                        fill="none"
                        style={{ stroke: 'hsl(var(--gold))' }}
                        strokeWidth={isHi('golgi') ? 6.5 : 5}
                        strokeLinecap="round"
                      />
                    ))}
                    <circle cx={42} cy={-4} r={5} style={{ fill: 'hsl(var(--gold))' }} />
                    <circle cx={-42} cy={12} r={4.5} style={{ fill: 'hsl(var(--gold))' }} />
                  </g>
                );
              })()}
            </g>

            {/* Chloroplasts (Plant only) */}
            {cellKind === 'plant' && (
              <g {...interactiveProps('chloroplast', 'البلاستيدات الخضراء')}>
                {[
                  { x: 145, y: 120, rot: -15 },
                  { x: 132, y: 245, rot: 75 },
                  { x: 585, y: 345, rot: -35 },
                ].map((c, idx) => (
                  <g key={idx} transform={`translate(${c.x}, ${c.y}) rotate(${c.rot})`}>
                    <ellipse
                      rx={32}
                      ry={17}
                      style={{
                        fill: 'hsl(var(--success) / 0.28)',
                        stroke: 'hsl(var(--success))',
                      }}
                      strokeWidth={isHi('chloroplast') ? 4 : 2.5}
                    />
                    {/* Grana stacks */}
                    {[-14, 0, 14].map((gx) => (
                      <g key={gx}>
                        <line x1={gx - 5} y1={-6} x2={gx + 5} y2={-6} style={{ stroke: 'hsl(var(--success))' }} strokeWidth={2.5} />
                        <line x1={gx - 5} y1={0} x2={gx + 5} y2={0} style={{ stroke: 'hsl(var(--success))' }} strokeWidth={2.5} />
                        <line x1={gx - 5} y1={6} x2={gx + 5} y2={6} style={{ stroke: 'hsl(var(--success))' }} strokeWidth={2.5} />
                      </g>
                    ))}
                  </g>
                ))}
              </g>
            )}

            {/* Lysosomes (Animal only) */}
            {cellKind === 'animal' && (
              <g {...interactiveProps('lysosome', 'الليسوسوم')}>
                {[
                  { x: 185, y: 250 },
                  { x: 435, y: 375 },
                ].map((l, idx) => (
                  <g key={idx}>
                    <circle
                      cx={l.x}
                      cy={l.y}
                      r={20}
                      style={{
                        fill: 'hsl(var(--destructive) / 0.22)',
                        stroke: 'hsl(var(--destructive))',
                      }}
                      strokeWidth={isHi('lysosome') ? 4 : 2.5}
                    />
                    <circle cx={l.x - 5} cy={l.y - 4} r={2.5} className="fill-destructive" />
                    <circle cx={l.x + 6} cy={l.y + 3} r={2.5} className="fill-destructive" />
                    <circle cx={l.x - 2} cy={l.y + 7} r={2} className="fill-destructive" />
                  </g>
                ))}
              </g>
            )}

            {/* Centrioles (Animal only) */}
            {cellKind === 'animal' && (
              <g {...interactiveProps('centrioles', 'المريكزان')} transform="translate(455, 130)">
                <rect
                  x={-22}
                  y={-8}
                  width={32}
                  height={12}
                  rx={4}
                  style={{ fill: 'hsl(var(--warning) / 0.35)', stroke: 'hsl(var(--warning))' }}
                  strokeWidth={isHi('centrioles') ? 3.5 : 2}
                />
                <rect
                  x={8}
                  y={-18}
                  width={12}
                  height={32}
                  rx={4}
                  style={{ fill: 'hsl(var(--warning) / 0.35)', stroke: 'hsl(var(--warning))' }}
                  strokeWidth={isHi('centrioles') ? 3.5 : 2}
                />
              </g>
            )}

            {/* Free Ribosomes */}
            <g {...interactiveProps('ribosomes', 'الرايبوسومات')}>
              {(cellKind === 'animal'
                ? [
                    [310, 120], [340, 110], [385, 118], [285, 380], [335, 392], [565, 255], [580, 272],
                  ]
                : [
                    [345, 96], [375, 102], [415, 98], [215, 385], [240, 396], [595, 240], [608, 258],
                  ]
              ).map(([rx, ry], idx) => (
                <circle
                  key={idx}
                  cx={rx}
                  cy={ry}
                  r={isHi('ribosomes') ? 5.5 : 3.8}
                  className="fill-foreground stroke-card"
                  strokeWidth={1.2}
                />
              ))}
            </g>

            {/* Footer hint inside SVG */}
            <text x={360} y={468} textAnchor="middle" className="fill-muted-foreground text-[11px] font-bold">
              العضيّة المحددة: {activeOrganelle.ar} ({activeOrganelle.en})
            </text>
          </svg>
        </div>
      }
      footer={
        <>
          <LabReadouts
            items={[
              { label: 'نوع الخلية', value: cellKind === 'animal' ? 'حيوانية' : 'نباتية' },
              { label: 'عدد العضيّات المعروضة', value: String(visibleOrganelles.length), tone: 'gold' },
              { label: 'جدار خلوي وبلاستيدات', value: cellKind === 'plant' ? 'موجودة' : 'غير موجودة', tone: cellKind === 'plant' ? 'success' : 'warning' },
              { label: 'ليسوسوم ومريكزان', value: cellKind === 'animal' ? 'موجودة' : 'غير موجودة', tone: cellKind === 'animal' ? 'success' : 'warning' },
            ]}
          />

          {showCompare && (
            <LabPanel title="مقارنة بين الخلية الحيوانية والنباتية">
              <div className="overflow-x-auto">
                <table className="w-full text-right text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b border-border text-muted-foreground">
                      <th className="py-2 pe-3 font-bold">العضيّة</th>
                      <th className="px-3 py-2 text-center font-bold">الخلية الحيوانية</th>
                      <th className="py-2 ps-3 text-center font-bold">الخلية النباتية</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ORGANELLES.map((org) => (
                      <tr key={org.id} className="border-b border-border/60 last:border-0">
                        <td className="py-2 pe-3 font-bold text-foreground">
                          {org.ar}{' '}
                          <span className="font-mono text-[11px] text-muted-foreground" dir="ltr">({org.en})</span>
                        </td>
                        <td className="px-3 py-2 text-center">
                          {org.inAnimal ? (
                            <span className="inline-flex items-center gap-1 font-bold text-success"><Check className="h-4 w-4" /> موجودة</span>
                          ) : org.animalNote ? (
                            <span className="text-xs text-muted-foreground">{org.animalNote}</span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-destructive"><X className="h-4 w-4" /> غير موجودة</span>
                          )}
                        </td>
                        <td className="py-2 ps-3 text-center">
                          {org.inPlant ? (
                            <span className="inline-flex items-center gap-1 font-bold text-success">
                              <Check className="h-4 w-4" /> {org.plantNote ?? 'موجودة'}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-destructive"><X className="h-4 w-4" /> غير موجودة</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </LabPanel>
          )}

          <LabLaw
            title="أبرز الفروق بين الخليتين"
            formulas={['النباتية: جدار خلوي + بلاستيدات خضراء + فجوة عصارية مركزية كبيرة', 'الحيوانية: مريكزان + ليسوسومات + شكل غير منتظم']}
            note="تشترك الخليتان حقيقيتا النواة في النواة والغشاء البلازمي والميتوكندريا والشبكة الإندوبلازمية وجهاز غولجي والرايبوسومات."
          />
        </>
      }
    />
  );
};

export default CellExplorerLab;
