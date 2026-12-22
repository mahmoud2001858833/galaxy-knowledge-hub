import React, { useState } from 'react';
import { LabChoice, LabPanel } from '@/features/science-lab/LabKit';
import { ARABIC_STYLES, type ArabicStyleInfo } from './type-scale';

type ScriptMode = 'ar' | 'en';

const ARABIC_LAYERS = [
  { id: 'baseline', label: 'السطر (Baseline)', desc: 'الخط الأفقي الذي تستقر عليه غالبية الحروف العربية ووصلاتها.' },
  { id: 'ascender', label: 'الصاعد (Ascender)', desc: 'الأجزاء المرتفعة فوق جسم الحرف مثل الألف واللام والكاف.' },
  { id: 'teeth', label: 'الأسنان (Teeth)', desc: 'النتوءات الصغيرة المتجاورة في حروف مثل السين والشين والباء.' },
  { id: 'descender', label: 'النزول (Descender)', desc: 'الأجزاء الهابطة أسفل السطر مثل الراء والنون والقاف والميم.' },
  { id: 'kashida', label: 'الكشيدة (Kashida)', desc: 'المد الأفقي المتصل على السطر لإطالة الكلمة دون كسر اتصال الحروف.' },
] as const;

const LATIN_LAYERS = [
  { id: 'baseline', label: 'خط الأساس (Baseline)', desc: 'الخط الذي تستقر عليه قواعد معظم الحروف اللاتينية.' },
  { id: 'xheight', label: 'ارتفاع الحرف الصغير (x-height)', desc: 'ارتفاع جسم الحروف الصغيرة مثل x وa وe؛ كلما كبر زادت سهولة القراءة.' },
  { id: 'cap', label: 'ارتفاع الحرف الكبير (Cap height)', desc: 'خط القمة للحروف الكبيرة مثل H وT.' },
  { id: 'ascender', label: 'الصاعد (Ascender)', desc: 'الجزء الذي يمتد فوق x-height في حروف مثل h وd وb.' },
  { id: 'descender', label: 'الهابط (Descender)', desc: 'الجزء الذي ينزل أسفل خط الأساس في حروف مثل p وg وy.' },
] as const;

const StyleSignatureSvg: React.FC<{ id: ArabicStyleInfo['id'] }> = ({ id }) => (
  <svg viewBox="0 0 180 64" className="block h-14 w-full rounded-xl border border-border bg-background" role="img" aria-label={`سمة بصرية لخط ${id}`}>
    <line x1={12} y1={44} x2={168} y2={44} className="stroke-border" strokeDasharray="3 3" strokeWidth={1} />
    {id === 'naskh' && (
      <g fill="none" strokeWidth={3.2} strokeLinecap="round" style={{ stroke: 'hsl(var(--primary))' }}>
        <path d="M 148 16 L 148 44" />
        <path d="M 134 44 L 96 44 Q 82 44 76 34 Q 70 44 58 44 L 40 44" />
        <path d="M 122 18 L 122 44" />
        <circle cx={68} cy={52} r={2.2} style={{ fill: 'hsl(var(--gold))' }} stroke="none" />
        <circle cx={76} cy={52} r={2.2} style={{ fill: 'hsl(var(--gold))' }} stroke="none" />
      </g>
    )}
    {id === 'ruqah' && (
      <g fill="none" strokeWidth={3.5} strokeLinecap="round" style={{ stroke: 'hsl(var(--primary))' }}>
        <path d="M 150 24 L 146 42" />
        <path d="M 134 36 L 86 44 L 42 46" />
        <circle cx={110} cy={36} r={4.5} style={{ fill: 'hsl(var(--primary))' }} stroke="none" />
        <line x1={62} y1={32} x2={72} y2={30} strokeWidth={2.6} style={{ stroke: 'hsl(var(--gold))' }} />
      </g>
    )}
    {id === 'kufic' && (
      <g fill="none" strokeWidth={4} strokeLinecap="square" strokeLinejoin="miter" style={{ stroke: 'hsl(var(--primary))' }}>
        <path d="M 152 16 L 152 44 L 124 44 L 124 24 L 106 24 L 106 44 L 68 44 L 68 20 L 42 20 L 42 44 L 26 44" />
        <rect x={82} y={14} width={7} height={7} style={{ fill: 'hsl(var(--gold))' }} stroke="none" />
      </g>
    )}
    {id === 'thuluth' && (
      <g fill="none" strokeWidth={3.4} strokeLinecap="round" style={{ stroke: 'hsl(var(--primary))' }}>
        <path d="M 148 8 L 144 42" />
        <path d="M 126 10 Q 124 38 100 44 Q 76 50 56 36 Q 42 26 30 46" />
        <path d="M 104 12 L 100 34" strokeWidth={2.5} style={{ stroke: 'hsl(var(--gold))' }} />
      </g>
    )}
    {id === 'diwani' && (
      <g fill="none" strokeWidth={3.2} strokeLinecap="round" style={{ stroke: 'hsl(var(--primary))' }}>
        <path d="M 154 22 C 138 48, 114 48, 98 30 C 82 14, 60 52, 34 34" />
        <path d="M 132 18 C 118 44, 88 54, 58 44" strokeWidth={2.2} style={{ stroke: 'hsl(var(--gold))' }} />
      </g>
    )}
    {id === 'farsi' && (
      <g fill="none" strokeLinecap="round" style={{ stroke: 'hsl(var(--primary))' }}>
        <path d="M 152 16 Q 128 30 98 38" strokeWidth={4.2} />
        <path d="M 98 38 Q 68 46 30 50" strokeWidth={2} />
        <path d="M 122 20 Q 108 30 88 30" strokeWidth={3} style={{ stroke: 'hsl(var(--gold))' }} />
      </g>
    )}
  </svg>
);

export const TypographyAnatomy: React.FC = () => {
  const [script, setScript] = useState<ScriptMode>('ar');
  const [focusLayer, setFocusLayer] = useState<string>('all');
  const [selectedStyle, setSelectedStyle] = useState<ArabicStyleInfo['id']>('naskh');

  const layers = script === 'ar' ? ARABIC_LAYERS : LATIN_LAYERS;
  const activeStyle = ARABIC_STYLES.find((s) => s.id === selectedStyle) ?? ARABIC_STYLES[0];
  const isLit = (id: string) => focusLayer === 'all' || focusLayer === id;

  return (
    <div className="space-y-5">
      <LabPanel title="تشريح الحروف (Anatomy)">
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <LabChoice
              label="اختر نظام الكتابة"
              value={script}
              onChange={(v) => {
                setScript(v);
                setFocusLayer('all');
              }}
              options={[
                { id: 'ar', label: 'تشريح الحرف العربي' },
                { id: 'en', label: 'تشريح الحرف اللاتيني' },
              ]}
            />
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="تمييز أجزاء الحرف">
              <button
                type="button"
                onClick={() => setFocusLayer('all')}
                className={`rounded-full border px-2.5 py-1 text-xs font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                  focusLayer === 'all' ? 'border-transparent bg-primary text-primary-foreground' : 'border-border bg-background text-muted-foreground hover:text-foreground'
                }`}
              >
                إظهار الكل
              </button>
              {layers.map((l) => (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => setFocusLayer(l.id)}
                  className={`rounded-full border px-2.5 py-1 text-xs font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                    focusLayer === l.id ? 'border-transparent bg-gold text-gold-foreground' : 'border-border bg-background text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {l.label.split(' ')[0]}
                </button>
              ))}
            </div>
          </div>

          {script === 'ar' ? (
            <svg viewBox="0 0 680 260" className="block h-auto w-full rounded-2xl border border-border bg-background" role="img" aria-label="رسم تشريحي للحروف العربية يوضح السطر والصواعد والأسنان والنزول والكشيدة">
              {/* Guide lines */}
              <g opacity={isLit('ascender') ? 1 : 0.2}>
                <line x1={32} y1={58} x2={648} y2={58} style={{ stroke: 'hsl(var(--chart-2))' }} strokeDasharray="6 5" strokeWidth={1.6} />
                <text x={42} y={50} className="text-[12px] font-bold" style={{ fill: 'hsl(var(--chart-2))' }}>خط الصواعد</text>
              </g>
              <g opacity={isLit('teeth') ? 1 : 0.2}>
                <line x1={32} y1={132} x2={648} y2={132} style={{ stroke: 'hsl(var(--chart-4))' }} strokeDasharray="4 4" strokeWidth={1.5} />
                <text x={42} y={124} className="text-[12px] font-bold" style={{ fill: 'hsl(var(--chart-4))' }}>ارتفاع الأسنان</text>
              </g>
              <g opacity={isLit('baseline') ? 1 : 0.2}>
                <line x1={32} y1={174} x2={648} y2={174} style={{ stroke: 'hsl(var(--primary))' }} strokeWidth={2.2} />
                <text x={42} y={166} className="text-[12px] font-black" style={{ fill: 'hsl(var(--primary))' }}>السطر (Baseline)</text>
              </g>
              <g opacity={isLit('descender') ? 1 : 0.2}>
                <line x1={32} y1={222} x2={648} y2={222} style={{ stroke: 'hsl(var(--chart-5))' }} strokeDasharray="6 5" strokeWidth={1.6} />
                <text x={42} y={240} className="text-[12px] font-bold" style={{ fill: 'hsl(var(--chart-5))' }}>حد النزول</text>
              </g>

              {/* Sample Arabic word with Kashida */}
              <text
                x={365}
                y={174}
                textAnchor="middle"
                className="fill-foreground font-bold"
                style={{ fontSize: '96px', fontFamily: "'Cairo', sans-serif" }}
              >
                سلـــيم
              </text>

              {/* Callout highlights */}
              {isLit('ascender') && (
                <g>
                  <rect x={402} y={56} width={28} height={90} rx={8} fill="none" style={{ stroke: 'hsl(var(--chart-2))' }} strokeWidth={2.5} />
                  <text x={416} y={42} textAnchor="middle" className="text-[11px] font-black" style={{ fill: 'hsl(var(--chart-2))' }}>صاعد (ل)</text>
                </g>
              )}
              {isLit('teeth') && (
                <g>
                  <rect x={436} y={128} width={66} height={46} rx={8} fill="none" style={{ stroke: 'hsl(var(--chart-4))' }} strokeWidth={2.5} />
                  <text x={469} y={114} textAnchor="middle" className="text-[11px] font-black" style={{ fill: 'hsl(var(--chart-4))' }}>أسنان (س)</text>
                </g>
              )}
              {isLit('kashida') && (
                <g>
                  <rect x={312} y={154} width={92} height={24} rx={6} style={{ fill: 'hsl(var(--gold) / 0.25)', stroke: 'hsl(var(--gold))' }} strokeWidth={2.5} />
                  <text x={358} y={204} textAnchor="middle" className="text-[12px] font-black" style={{ fill: 'hsl(var(--gold))' }}>الكشيدة (تطويل متصل)</text>
                </g>
              )}
              {isLit('descender') && (
                <g>
                  <rect x={222} y={172} width={44} height={54} rx={8} fill="none" style={{ stroke: 'hsl(var(--chart-5))' }} strokeWidth={2.5} />
                  <text x={244} y={244} textAnchor="middle" className="text-[11px] font-black" style={{ fill: 'hsl(var(--chart-5))' }}>نزول (م)</text>
                </g>
              )}
            </svg>
          ) : (
            <svg viewBox="0 0 680 260" className="block h-auto w-full rounded-2xl border border-border bg-background" role="img" aria-label="رسم تشريحي للحروف اللاتينية يوضح خط الأساس وارتفاع الحرف الصغير والصاعد والهابط">
              <g opacity={isLit('ascender') ? 1 : 0.2}>
                <line x1={32} y1={58} x2={648} y2={58} style={{ stroke: 'hsl(var(--chart-2))' }} strokeDasharray="6 5" strokeWidth={1.6} />
                <text x={638} y={50} textAnchor="end" className="text-[12px] font-bold" style={{ fill: 'hsl(var(--chart-2))', direction: 'ltr' }}>Ascender</text>
              </g>
              <g opacity={isLit('cap') ? 1 : 0.2}>
                <line x1={32} y1={74} x2={648} y2={74} style={{ stroke: 'hsl(var(--gold))' }} strokeDasharray="4 4" strokeWidth={1.6} />
                <text x={42} y={66} className="text-[12px] font-bold" style={{ fill: 'hsl(var(--gold))', direction: 'ltr' }}>Cap height</text>
              </g>
              <g opacity={isLit('xheight') ? 1 : 0.2}>
                <line x1={32} y1={116} x2={648} y2={116} style={{ stroke: 'hsl(var(--chart-4))' }} strokeDasharray="5 4" strokeWidth={1.8} />
                <text x={42} y={108} className="text-[12px] font-bold" style={{ fill: 'hsl(var(--chart-4))', direction: 'ltr' }}>x-height</text>
              </g>
              <g opacity={isLit('baseline') ? 1 : 0.2}>
                <line x1={32} y1={174} x2={648} y2={174} style={{ stroke: 'hsl(var(--primary))' }} strokeWidth={2.2} />
                <text x={42} y={166} className="text-[12px] font-black" style={{ fill: 'hsl(var(--primary))', direction: 'ltr' }}>Baseline</text>
              </g>
              <g opacity={isLit('descender') ? 1 : 0.2}>
                <line x1={32} y1={222} x2={648} y2={222} style={{ stroke: 'hsl(var(--chart-5))' }} strokeDasharray="6 5" strokeWidth={1.6} />
                <text x={42} y={240} className="text-[12px] font-bold" style={{ fill: 'hsl(var(--chart-5))', direction: 'ltr' }}>Descender</text>
              </g>

              <text
                x={350}
                y={174}
                textAnchor="middle"
                className="fill-foreground font-bold"
                style={{ fontSize: '112px', fontFamily: "Georgia, 'Times New Roman', serif", direction: 'ltr' }}
              >
                Sphinx
              </text>

              {isLit('xheight') && (
                <rect x={486} y={116} width={66} height={58} rx={6} style={{ fill: 'hsl(var(--chart-4) / 0.16)', stroke: 'hsl(var(--chart-4))' }} strokeWidth={2} />
              )}
              {isLit('descender') && (
                <rect x={238} y={174} width={58} height={48} rx={6} style={{ fill: 'hsl(var(--chart-5) / 0.16)', stroke: 'hsl(var(--chart-5))' }} strokeWidth={2} />
              )}
              {isLit('ascender') && (
                <rect x={296} y={58} width={60} height={60} rx={6} style={{ fill: 'hsl(var(--chart-2) / 0.16)', stroke: 'hsl(var(--chart-2))' }} strokeWidth={2} />
              )}
            </svg>
          )}

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {layers.map((l) => (
              <button
                key={l.id}
                type="button"
                onClick={() => setFocusLayer((cur) => (cur === l.id ? 'all' : l.id))}
                className={`rounded-2xl border p-3 text-right transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                  focusLayer === l.id ? 'border-primary bg-primary/10' : 'border-border bg-background hover:border-primary/50'
                }`}
              >
                <div className="text-xs font-black text-foreground">{l.label}</div>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{l.desc}</p>
              </button>
            ))}
          </div>
        </div>
      </LabPanel>

      <LabPanel title="أنماط الخط العربي الكلاسيكي (Arabic Calligraphic Styles)">
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
            {ARABIC_STYLES.map((st) => {
              const active = st.id === selectedStyle;
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setSelectedStyle(st.id)}
                  className={`space-y-2 rounded-2xl border p-2.5 text-right transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                    active ? 'border-primary bg-primary/10 shadow-sm' : 'border-border bg-card hover:border-primary/50'
                  }`}
                >
                  <StyleSignatureSvg id={st.id} />
                  <div>
                    <div className="text-xs font-black text-foreground">{st.name}</div>
                    <div className="text-[11px] text-muted-foreground" dir="ltr">{st.en}</div>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 gap-3 rounded-2xl border border-border bg-background p-4 md:grid-cols-2">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-black text-foreground">{activeStyle.name}</span>
                <span className="rounded-full bg-accent px-2 py-0.5 text-[11px] font-bold text-accent-foreground" dir="ltr">
                  {activeStyle.en}
                </span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-foreground">
                <strong className="text-primary">ما يميّزه:</strong> {activeStyle.distinguishing}
              </p>
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                <strong className="text-foreground">استخدامه المعتاد:</strong> {activeStyle.usualUse}
              </p>
            </div>
            <div className="flex flex-col justify-between gap-2">
              <div className="text-xs font-black text-muted-foreground">أبرز السمات البصرية</div>
              <div className="flex flex-wrap gap-1.5">
                {activeStyle.traits.map((tr) => (
                  <span key={tr} className="rounded-full border border-border bg-card px-3 py-1 text-xs font-bold text-foreground">
                    {tr}
                  </span>
                ))}
              </div>
              <p className="text-[11px] text-muted-foreground">
                الرسوم المصغرة أعلاه توضح الإيقاع الهندسي والانسيابي العام لكل خط (لا تمثل مخطوطة كاملة).
              </p>
            </div>
          </div>
        </div>
      </LabPanel>
    </div>
  );
};
