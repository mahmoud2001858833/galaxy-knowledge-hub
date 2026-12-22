import React, { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { LabChoice, LabLaw, LabLayout, LabPanel, LabReadouts, LabSlider, fmt } from '@/features/science-lab/LabKit';
import { computeAtmosphericLayers, diagonalRepeat, ellipseMinorRatio } from './perspective-math';

type LessonTab = 'diagonal' | 'ellipse' | 'atmospheric';

const DIAG_STEPS = [
  'الخطوة 1: ارسم العمود الأول والثاني وحدّد خطي القمة والقاعدة نحو نقطة التلاشي.',
  'الخطوة 2: عيّن منتصف العمود الثاني بدقة، ومدّ خط المنتصف نحو نقطة التلاشي.',
  'الخطوة 3: ارسم قطرا من قمة العمود الأول يمر بمنتصف العمود الثاني حتى يقطع خط القاعدة.',
  'الخطوة 4: من نقطة التقاطع أقم العمود الثالث؛ المسافة الجديدة تساوي الأولى في الواقع لكنها أصغر في المنظور.',
  'الخطوة 5: كرّر الطريقة نفسها لباقي الأعمدة، فتتناقص المسافات بدقة هندسية.',
];

export const PerspectiveLessons: React.FC = () => {
  const [tab, setTab] = useState<LessonTab>('diagonal');

  // Diagonal repeat state
  const [diagStep, setDiagStep] = useState(5);
  const [postCount, setPostCount] = useState(6);
  const [firstGap, setFirstGap] = useState(115);

  // Ellipse in perspective state
  const [cupOffset, setCupOffset] = useState(95); // px relative to horizon (+ below, - above)
  const [cupHeight, setCupHeight] = useState(110);

  // Atmospheric perspective state
  const [haze, setHaze] = useState(0.72);

  const diag = useMemo(
    () =>
      diagonalRepeat({
        vp: [610, 175],
        x0: 75,
        topY0: 55,
        botY0: 345,
        x1: 75 + firstGap,
        count: postCount,
      }),
    [firstGap, postCount],
  );

  const atmoLayers = useMemo(() => computeAtmosphericLayers(haze), [haze]);

  // Ellipse metrics
  const horY = 195;
  const cupCenterY = horY + cupOffset;
  const topY = cupCenterY - cupHeight / 2;
  const botY = cupCenterY + cupHeight / 2;
  const topRatio = ellipseMinorRatio(topY - horY, 210);
  const botRatio = ellipseMinorRatio(botY - horY, 210);
  const cupRx = 72;

  return (
    <div className="space-y-4">
      <LabChoice
        label="اختر درس المنظور التطبيقي"
        value={tab}
        onChange={setTab}
        options={[
          { id: 'diagonal', label: 'تكرار الأعمدة بالقطر' },
          { id: 'ellipse', label: 'القطع الناقص (الكوب)' },
          { id: 'atmospheric', label: 'المنظور الجوي' },
        ]}
      />

      {tab === 'diagonal' && (
        <LabLayout
          controls={
            <LabPanel title="طريقة القطر (Diagonal Method)">
              <div className="space-y-4">
                <p className="text-xs leading-relaxed text-muted-foreground">{DIAG_STEPS[diagStep - 1]}</p>
                <div className="flex flex-wrap gap-1.5">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <Button
                      key={s}
                      type="button"
                      size="sm"
                      variant={diagStep === s ? 'default' : 'outline'}
                      onClick={() => setDiagStep(s)}
                    >
                      خطوة {s}
                    </Button>
                  ))}
                </div>
                <LabSlider
                  label="المسافة بين أول عمودين"
                  value={firstGap}
                  min={70}
                  max={155}
                  step={5}
                  unit="بكسل"
                  onChange={setFirstGap}
                />
                <LabSlider
                  label="عدد الأعمدة"
                  value={postCount}
                  min={3}
                  max={9}
                  step={1}
                  onChange={setPostCount}
                />
              </div>
            </LabPanel>
          }
          stage={
            <svg
              viewBox="0 0 680 390"
              role="img"
              aria-label={`توضيح طريقة القطر لتكرار ${diag.posts.length} أعمدة بمسافات متساوية في المنظور`}
              className="block h-auto w-full"
            >
              {/* Horizon */}
              <line x1={16} y1={175} x2={664} y2={175} strokeWidth={1.6} strokeDasharray="7 5" style={{ stroke: 'hsl(var(--gold))' }} />
              <text x={24} y={167} className="text-[11px] font-bold" style={{ fill: 'hsl(var(--gold))' }}>
                خط الأفق
              </text>

              {/* Top & bottom convergence lines */}
              <line x1={75} y1={55} x2={610} y2={175} strokeWidth={1.3} strokeDasharray="5 4" className="stroke-primary/60" />
              <line x1={75} y1={345} x2={610} y2={175} strokeWidth={1.3} strokeDasharray="5 4" className="stroke-primary/60" />

              {/* Center midpoint convergence line (step >= 2) */}
              {diagStep >= 2 && (
                <line
                  x1={75}
                  y1={(55 + 345) / 2}
                  x2={610}
                  y2={175}
                  strokeWidth={1.4}
                  strokeDasharray="4 4"
                  style={{ stroke: 'hsl(var(--chart-2))' }}
                />
              )}

              {/* Diagonals */}
              {diagStep >= 3 &&
                diag.diagonals.slice(0, diagStep === 3 || diagStep === 4 ? 1 : diag.diagonals.length).map((d, i) => (
                  <g key={`diag-${i}`}>
                    <line
                      x1={d.fromTop[0]}
                      y1={d.fromTop[1]}
                      x2={d.toBot[0]}
                      y2={d.toBot[1]}
                      strokeWidth={1.9}
                      style={{ stroke: 'hsl(var(--chart-5))' }}
                    />
                    <circle cx={d.throughMid[0]} cy={d.throughMid[1]} r={4.5} style={{ fill: 'hsl(var(--chart-2))' }} />
                  </g>
                ))}

              {/* Posts */}
              {diag.posts
                .slice(0, diagStep <= 3 ? 2 : diagStep === 4 ? 3 : diag.posts.length)
                .map((p, i) => (
                  <g key={`post-${i}`}>
                    <line
                      x1={p.x}
                      y1={p.topY}
                      x2={p.x}
                      y2={p.botY}
                      strokeWidth={i < 2 ? 4 : 3}
                      strokeLinecap="round"
                      className={i < 2 ? 'stroke-primary' : 'stroke-foreground'}
                    />
                    {diagStep >= 2 && i === 1 && (
                      <circle cx={p.x} cy={p.midY} r={5} style={{ fill: 'hsl(var(--chart-2))' }} className="stroke-card" strokeWidth={1.5} />
                    )}
                    <text x={p.x} y={p.botY + 16} textAnchor="middle" className="fill-muted-foreground text-[11px] font-bold">
                      {i + 1}
                    </text>
                  </g>
                ))}

              {/* VP */}
              <circle cx={610} cy={175} r={6} className="fill-primary stroke-card" strokeWidth={2} />
              <text x={610} y={160} textAnchor="middle" className="fill-primary text-[11px] font-black">
                ن.ت
              </text>
            </svg>
          }
          footer={
            <LabLaw
              title="كيف تتناقص المسافات المتساوية؟"
              formulas={['Top(i) → Mid(i+1) → Base(i+2)']}
              note="لا تقس المسافات بالمسطرة بالتساوي على الورقة؛ بل ارسم أول عمودين ثم استعمل القطر المار بالمنتصف لتحديد كل عمود تال بدقة."
            />
          }
        />
      )}

      {tab === 'ellipse' && (
        <LabLayout
          controls={
            <LabPanel title="الكوب فوق الأفق وتحته">
              <div className="space-y-4">
                <p className="text-xs leading-relaxed text-muted-foreground">
                  حرّك الكوب للأعلى والأسفل بالنسبة لخط الأفق ولاحظ كيف ينغلق القطع الناقص (Ellipse) حتى يصبح خطا مستقيما عند خط الأفق.
                </p>
                <LabSlider
                  label="موضع الكوب بالنسبة للأفق"
                  value={cupOffset}
                  min={-130}
                  max={130}
                  step={5}
                  unit="بكسل"
                  onChange={setCupOffset}
                />
                <LabSlider
                  label="ارتفاع الكوب"
                  value={cupHeight}
                  min={60}
                  max={160}
                  step={5}
                  unit="بكسل"
                  onChange={setCupHeight}
                />
                <div className="flex flex-wrap gap-1.5">
                  <Button type="button" size="sm" variant="outline" onClick={() => setCupOffset(105)}>
                    تحت الأفق (نرى الفوهة)
                  </Button>
                  <Button type="button" size="sm" variant="outline" onClick={() => setCupOffset(0)}>
                    على مستوى العين
                  </Button>
                  <Button type="button" size="sm" variant="outline" onClick={() => setCupOffset(-105)}>
                    فوق الأفق (نرى القاعدة)
                  </Button>
                </div>
              </div>
            </LabPanel>
          }
          stage={
            <svg
              viewBox="0 0 640 390"
              role="img"
              aria-label={`كوب أسطواني بالنسبة لخط الأفق: انفتاح الفوهة ${Math.round(topRatio * 100)}% وانفتاح القاعدة ${Math.round(botRatio * 100)}%`}
              className="block h-auto w-full"
            >
              {/* Horizon line */}
              <line x1={20} y1={horY} x2={620} y2={horY} strokeWidth={1.8} strokeDasharray="8 5" style={{ stroke: 'hsl(var(--gold))' }} />
              <text x={612} y={horY - 8} textAnchor="end" className="text-[11px] font-bold" style={{ fill: 'hsl(var(--gold))' }}>
                خط الأفق (مستوى العين)
              </text>

              {/* Cup sides */}
              <line x1={320 - cupRx} y1={topY} x2={320 - cupRx} y2={botY} strokeWidth={2.5} className="stroke-foreground" />
              <line x1={320 + cupRx} y1={topY} x2={320 + cupRx} y2={botY} strokeWidth={2.5} className="stroke-foreground" />

              {/* Cup body subtle fill */}
              <rect x={320 - cupRx} y={topY} width={cupRx * 2} height={botY - topY} className="fill-primary/10" />

              {/* Bottom ellipse */}
              <ellipse
                cx={320}
                cy={botY}
                rx={cupRx}
                ry={Math.max(0.6, cupRx * botRatio)}
                className={botY < horY ? 'fill-primary/20 stroke-primary' : 'fill-none stroke-foreground'}
                strokeWidth={2.2}
                strokeDasharray={botY >= horY ? '5 4' : undefined}
              />
              {/* Front arc of bottom when below horizon */}
              {botY >= horY && (
                <path
                  d={`M ${320 - cupRx} ${botY} A ${cupRx} ${Math.max(0.6, cupRx * botRatio)} 0 0 0 ${320 + cupRx} ${botY}`}
                  fill="none"
                  strokeWidth={2.5}
                  className="stroke-foreground"
                />
              )}

              {/* Top rim ellipse */}
              <ellipse
                cx={320}
                cy={topY}
                rx={cupRx}
                ry={Math.max(0.6, cupRx * topRatio)}
                className={topY > horY ? 'fill-primary/20 stroke-primary' : 'fill-card stroke-foreground'}
                strokeWidth={2.5}
              />

              {/* Minor axis vertical callouts */}
              <line x1={320} y1={topY - cupRx * topRatio} x2={320} y2={topY + cupRx * topRatio} strokeWidth={1.5} style={{ stroke: 'hsl(var(--chart-5))' }} />
              <line x1={320} y1={botY - cupRx * botRatio} x2={320} y2={botY + cupRx * botRatio} strokeWidth={1.5} style={{ stroke: 'hsl(var(--chart-2))' }} />

              <text x={320 + cupRx + 16} y={topY + 4} className="fill-foreground text-[11px] font-bold">
                الفوهة ({Math.round(topRatio * 100)}%)
              </text>
              <text x={320 + cupRx + 16} y={botY + 4} className="fill-foreground text-[11px] font-bold">
                القاعدة ({Math.round(botRatio * 100)}%)
              </text>
            </svg>
          }
          footer={
            <>
              <LabReadouts
                items={[
                  { label: 'انفتاح الفوهة (b/a)', value: `${Math.round(topRatio * 100)}%` },
                  { label: 'انفتاح القاعدة (b/a)', value: `${Math.round(botRatio * 100)}%`, tone: 'gold' },
                  { label: 'الإزاحة عن الأفق', value: `${cupOffset > 0 ? '+' : ''}${cupOffset}`, unit: 'px', tone: 'success' },
                  { label: 'الفرق بينهما', value: `${Math.abs(Math.round((botRatio - topRatio) * 100))}%`, tone: 'warning' },
                ]}
              />
              <LabLaw
                title="قاعدة القطع الناقص في المنظور"
                formulas={['Ellipse openness ∝ |y − horizon|']}
                note="كلما ابتعدت الدائرة الأفقية عن خط الأفق (أعلى أو أسفل) زاد انفتاح القطع الناقص. لذلك تكون قاعدة الكوب أسفل الأفق أكثر انحناء من فوهته."
              />
            </>
          }
        />
      )}

      {tab === 'atmospheric' && (
        <LabLayout
          controls={
            <LabPanel title="المنظور الجوي (Atmospheric Perspective)">
              <div className="space-y-4">
                <p className="text-xs leading-relaxed text-muted-foreground">
                  كلما ابتعدت الجبال أو المباني، يتراكم الهواء والغبار بينها وبين العين؛ فيقل التباين، وتخف التفاصيل، وتميل الدرجات نحو لون السماء.
                </p>
                <LabSlider
                  label="كثافة الضباب الجوي"
                  value={Math.round(haze * 100)}
                  min={0}
                  max={100}
                  step={5}
                  unit="%"
                  onChange={(v) => setHaze(v / 100)}
                />
                <div className="space-y-1.5">
                  {atmoLayers.map((l) => (
                    <div key={l.index} className="flex items-center justify-between rounded-xl border border-border bg-background/70 px-3 py-2 text-xs">
                      <span className="font-bold text-foreground">{l.label}</span>
                      <span className="flex items-center gap-1.5 text-muted-foreground">
                        <span className="font-mono" dir="ltr">{fmt(l.distanceKm, 1)} km</span>
                        <span>·</span>
                        <span>تباين <span className="font-mono" dir="ltr">{l.contrastPct}%</span></span>
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </LabPanel>
          }
          stage={
            <svg
              viewBox="0 0 680 380"
              role="img"
              aria-label={`مشهد توضيحي للمنظور الجوي من أربع طبقات بكثافة ضباب ${Math.round(haze * 100)} بالمئة`}
              className="block h-auto w-full"
            >
              {/* Sky */}
              <rect x={0} y={0} width={680} height={380} className="fill-accent/35" />

              {/* Layer 4 (farthest) */}
              <path
                d="M0 205 L95 145 L210 185 L340 120 L480 175 L590 135 L680 170 L680 380 L0 380 Z"
                style={{ fill: 'hsl(var(--primary))', fillOpacity: 1 - atmoLayers[3].hazeMix * 0.86 }}
              />
              {/* Layer 3 */}
              <path
                d="M0 240 L120 180 L255 225 L395 168 L535 218 L680 185 L680 380 L0 380 Z"
                style={{ fill: 'hsl(var(--primary))', fillOpacity: 1 - atmoLayers[2].hazeMix * 0.78 }}
              />
              {/* Layer 2 */}
              <path
                d="M0 280 L145 230 L285 265 L440 215 L580 262 L680 240 L680 380 L0 380 Z"
                style={{ fill: 'hsl(var(--foreground))', fillOpacity: 0.72 * (1 - atmoLayers[1].hazeMix * 0.72) }}
              />
              {/* Layer 1 (foreground with crisp trees/houses detail) */}
              <path
                d="M0 325 L170 295 L360 315 L520 288 L680 315 L680 380 L0 380 Z"
                style={{ fill: 'hsl(var(--foreground))', fillOpacity: 0.92 }}
              />
              {/* Foreground crisp architectural/tree silhouettes */}
              <g style={{ fill: 'hsl(var(--foreground))', opacity: atmoLayers[0].detailOpacity }}>
                <rect x={90} y={266} width={38} height={44} />
                <polygon points="86,266 109,246 132,266" />
                <rect x={102} y={282} width={12} height={14} className="fill-card" opacity={0.75} />
                <polygon points="555,295 572,245 589,295" />
                <polygon points="582,300 595,260 608,300" />
              </g>

              {/* Layer tags */}
              <g className="text-[11px] font-bold">
                <text x={340} y={112} textAnchor="middle" className="fill-muted-foreground">
                  4 · الأبعد (تباين {atmoLayers[3].contrastPct}%)
                </text>
                <text x={125} y={172} textAnchor="middle" className="fill-foreground/75">
                  3 · {atmoLayers[2].contrastPct}%
                </text>
                <text x={445} y={208} textAnchor="middle" className="fill-foreground">
                  2 · {atmoLayers[1].contrastPct}%
                </text>
                <text x={110} y={358} textAnchor="middle" className="fill-card">
                  1 · الأقرب (تباين {atmoLayers[0].contrastPct}%)
                </text>
              </g>
            </svg>
          }
          footer={
            <LabLaw
              title="خصائص المنظور الجوي"
              formulas={['Distance ↑  ⇒  Contrast ↓ , Detail ↓ , Value → Sky']}
              note="استخدم التباين القوي والتفاصيل الحادة في المقدمة، وخفّف التباين تدريجيا في الطبقات الخلفية لإعطاء إحساس حقيقي بالعمق."
            />
          }
        />
      )}
    </div>
  );
};
