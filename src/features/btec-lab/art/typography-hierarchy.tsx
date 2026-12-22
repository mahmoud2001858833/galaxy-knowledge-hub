import React, { useState } from 'react';
import { CheckCircle2, Download, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabChoice, LabPanel, LabSlider, token } from '@/features/science-lab/LabKit';
import { canvasToPng } from '../shared/download';
import { pairScore, scale, TYPE_RATIOS, TYPO_FONTS } from './type-scale';

export interface HierarchySettings {
  base: number;
  ratioId: string;
  headingFontId: string;
  bodyFontId: string;
  enOpticalPct: number;
  titleText: string;
  subtitleText: string;
  bodyText: string;
  captionText: string;
}

interface Props {
  settings: HierarchySettings;
  onChange: (patch: Partial<HierarchySettings>) => void;
}

const COMPARISONS = [
  {
    id: 'hierarchy',
    title: 'التسلسل البصري (Hierarchy)',
    badTitle: 'بلا تسلسل واضح',
    badNote: 'كل الأسطر بحجم ووزن متقاربين، فلا يعرف القارئ أين يبدأ.',
    goodTitle: 'تسلسل منضبط بسلّم معياري',
    goodNote: 'العنوان أكبر وأثقل بوضوح، ثم العنوان الفرعي، ثم المتن والتعليق.',
  },
  {
    id: 'alignment',
    title: 'المحاذاة وتباعد الحروف',
    badTitle: 'توسيط طويل وتباعد حروف مكسور',
    badNote: 'توسيط فقرة طويلة مع تباعد حروف عربي يربك العين ويكسر اتصال الكلمات.',
    goodTitle: 'محاذاة يمين طبيعية بلا تباعد حروف',
    goodNote: 'بداية السطر ثابتة من اليمين فتقرأ العين الفقرة بسلاسة.',
  },
  {
    id: 'contrast',
    title: 'التباين والقياس',
    badTitle: 'سطر مزدحم وتباين باهت',
    badNote: 'لون خافت مع سطر متلاصق يضعف القراءة على الهاتف والشاشة.',
    goodTitle: 'تباين واضح وتباعد أسطر مريح',
    goodNote: 'تباين واضح مع تباعد 1.7 يجعل التفاصيل سهلة القراءة فورا.',
  },
] as const;

export const TypographyHierarchy: React.FC<Props> = ({ settings, onChange }) => {
  const [compId, setCompId] = useState<(typeof COMPARISONS)[number]['id']>('hierarchy');
  const [exportMsg, setExportMsg] = useState<string | null>(null);

  const ratioObj = TYPE_RATIOS.find((r) => r.id === settings.ratioId) ?? TYPE_RATIOS[3];
  const steps = scale(settings.base, ratioObj.value, 4);
  const captionStep = steps[0];
  const bodyStep = steps[1];
  const subStep = steps[2];
  const titleStep = steps[4];

  const headingFont = TYPO_FONTS.find((f) => f.id === settings.headingFontId) ?? TYPO_FONTS[0];
  const bodyFont = TYPO_FONTS.find((f) => f.id === settings.bodyFontId) ?? TYPO_FONTS[0];
  const pairing = pairScore({ id: headingFont.id, category: headingFont.category, weight: 900 }, { id: bodyFont.id, category: bodyFont.category, weight: 400 });

  const exportSpecimen = async () => {
    setExportMsg(null);
    const w = 1240;
    const h = 1600;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = token('--card');
    ctx.fillRect(0, 0, w, h);

    // Header band
    ctx.fillStyle = token('--primary');
    ctx.fillRect(0, 0, w, 148);
    ctx.direction = 'rtl';
    ctx.textAlign = 'right';
    ctx.fillStyle = token('--primary-foreground');
    ctx.font = '800 40px Cairo, sans-serif';
    ctx.fillText('ورقة عيّنة خطية — Type Specimen', w - 64, 72);
    ctx.font = '600 20px Cairo, sans-serif';
    ctx.fillText(`السلّم: ${ratioObj.label} (${ratioObj.value}) · الأساس: ${settings.base}px · العنوان: ${headingFont.name} · المتن: ${bodyFont.name}`, w - 64, 118);

    // Scale table
    let y = 220;
    ctx.fillStyle = token('--foreground');
    ctx.font = '800 24px Cairo, sans-serif';
    ctx.fillText('التسلسل الهرمي المقاس', w - 64, y);
    y += 42;

    const showcase = [
      { label: `العنوان الرئيسي — ${titleStep.size}px`, size: Math.min(72, titleStep.size * 1.4), weight: 900, font: headingFont.family, text: settings.titleText },
      { label: `العنوان الفرعي — ${subStep.size}px`, size: Math.min(44, subStep.size * 1.4), weight: 700, font: headingFont.family, text: settings.subtitleText },
      { label: `المتن — ${bodyStep.size}px`, size: Math.min(30, bodyStep.size * 1.35), weight: 400, font: bodyFont.family, text: settings.bodyText },
      { label: `التعليق — ${captionStep.size}px`, size: Math.min(24, captionStep.size * 1.35), weight: 600, font: bodyFont.family, text: settings.captionText },
    ];

    for (const item of showcase) {
      ctx.fillStyle = token('--muted-foreground');
      ctx.font = '700 17px Cairo, sans-serif';
      ctx.fillText(item.label, w - 64, y);
      y += Math.round(item.size * 1.25);

      ctx.fillStyle = token('--foreground');
      ctx.font = `${item.weight} ${Math.round(item.size)}px ${item.font}`;
      ctx.fillText(item.text.slice(0, 64), w - 64, y);
      y += 44;

      ctx.strokeStyle = token('--border');
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(64, y - 16);
      ctx.lineTo(w - 64, y - 16);
      ctx.stroke();
      y += 28;
    }

    // Bilingual strip
    y += 24;
    ctx.fillStyle = token('--background');
    ctx.fillRect(64, y, w - 128, 220);
    ctx.strokeStyle = token('--border');
    ctx.strokeRect(64, y, w - 128, 220);

    ctx.fillStyle = token('--primary');
    ctx.font = '800 20px Cairo, sans-serif';
    ctx.fillText(`التخطيط ثنائي اللغة (نسبة حجم الإنجليزية: ${settings.enOpticalPct}%)`, w - 92, y + 42);

    ctx.fillStyle = token('--foreground');
    ctx.font = `800 44px ${headingFont.family}`;
    ctx.fillText('معرض التصميم البصري', w - 92, y + 114);

    ctx.direction = 'ltr';
    ctx.textAlign = 'left';
    const enPx = Math.round(44 * (settings.enOpticalPct / 100));
    ctx.font = `700 ${enPx}px ${headingFont.family}`;
    ctx.fillText('Visual Design Showcase', 92, y + 114);

    ctx.direction = 'rtl';
    ctx.textAlign = 'right';
    ctx.fillStyle = token('--muted-foreground');
    ctx.font = '600 18px Cairo, sans-serif';
    ctx.fillText(`تقييم توفيق الخطوط: ${pairing.score}/100 — ${pairing.verdict}`, w - 92, y + 184);

    // Footer alphabet
    ctx.fillStyle = token('--muted-foreground');
    ctx.font = `700 26px ${headingFont.family}`;
    ctx.fillText('أ ب ت ث ج ح خ د ذ ر ز س ش ص ض ط ظ ع غ ف ق ك ل م ن هـ و ي', w - 64, h - 120);
    ctx.direction = 'ltr';
    ctx.textAlign = 'left';
    ctx.font = `700 24px ${bodyFont.family}`;
    ctx.fillText('ABCDEFGHIJKLMNOPQRSTUVWXYZ · abcdefghijklmnopqrstuvwxyz · 0123456789', 64, h - 64);

    await canvasToPng(canvas, 'typography-specimen.png');
    setExportMsg('تم تنزيل صفحة العيّنة الخطية بصيغة PNG.');
  };

  const activeComp = COMPARISONS.find((c) => c.id === compId) ?? COMPARISONS[0];

  return (
    <div className="space-y-5">
      {/* Modular Scale & Hierarchy Builder */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        <LabPanel title="باني التسلسل الهرمي (Type Scale)">
          <div className="space-y-4">
            <LabSlider label="الحجم الأساسي للمتن (Base)" value={settings.base} min={12} max={22} step={1} unit="px" onChange={(base) => onChange({ base })} />

            <div className="space-y-1.5">
              <div className="text-xs font-bold text-muted-foreground">نسبة السلّم المعياري (Scale Ratio)</div>
              <LabChoice
                label="نسبة السلّم المعياري"
                value={settings.ratioId}
                onChange={(ratioId) => onChange({ ratioId })}
                options={TYPE_RATIOS.map((r) => ({ id: r.id, label: `${r.label} (${r.value})` }))}
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <label htmlFor="heading-font-select" className="text-xs font-bold text-foreground">خط العناوين</label>
                <select
                  id="heading-font-select"
                  value={settings.headingFontId}
                  onChange={(e) => onChange({ headingFontId: e.target.value })}
                  className="w-full rounded-xl border border-border bg-background px-2.5 py-2 text-xs font-bold text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                >
                  {TYPO_FONTS.map((f) => (
                    <option key={f.id} value={f.id}>{f.name}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label htmlFor="body-font-select" className="text-xs font-bold text-foreground">خط المتن</label>
                <select
                  id="body-font-select"
                  value={settings.bodyFontId}
                  onChange={(e) => onChange({ bodyFontId: e.target.value })}
                  className="w-full rounded-xl border border-border bg-background px-2.5 py-2 text-xs font-bold text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                >
                  {TYPO_FONTS.map((f) => (
                    <option key={f.id} value={f.id}>{f.name}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="rounded-2xl border border-border bg-accent/40 p-3 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-black text-accent-foreground">توفيق الخطين (Font Pairing)</span>
                <span className="font-mono font-black text-primary" dir="ltr">{pairing.score}/100</span>
              </div>
              <div className="mt-1 font-bold text-foreground">{pairing.verdict}</div>
              <p className="mt-1 leading-relaxed text-muted-foreground">{pairing.reason}</p>
            </div>

            <Button type="button" className="w-full gap-2" onClick={exportSpecimen}>
              <Download className="h-4 w-4" />
              نزّل ورقة العيّنة الخطية PNG
            </Button>
            {exportMsg && <p className="text-xs font-bold text-success" aria-live="polite">{exportMsg}</p>}
          </div>
        </LabPanel>

        <LabPanel title="معاينة التسلسل (عنوان ← فرعي ← متن ← تعليق)">
          <div className="space-y-4">
            <div className="space-y-3 rounded-2xl border border-border bg-background p-5">
              <div>
                <div className="flex items-center justify-between text-[11px] font-bold text-muted-foreground">
                  <span>العنوان الرئيسي (Title)</span>
                  <span className="font-mono" dir="ltr">{titleStep.size}px</span>
                </div>
                <div style={{ fontSize: `${Math.min(52, titleStep.size)}px`, lineHeight: titleStep.lineHeight, fontFamily: headingFont.family }} className="mt-1 font-black text-foreground">
                  {settings.titleText}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-[11px] font-bold text-muted-foreground">
                  <span>العنوان الفرعي (Subtitle)</span>
                  <span className="font-mono" dir="ltr">{subStep.size}px</span>
                </div>
                <div style={{ fontSize: `${Math.min(32, subStep.size)}px`, lineHeight: subStep.lineHeight, fontFamily: headingFont.family }} className="mt-1 font-bold text-primary">
                  {settings.subtitleText}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-[11px] font-bold text-muted-foreground">
                  <span>المتن (Body)</span>
                  <span className="font-mono" dir="ltr">{bodyStep.size}px</span>
                </div>
                <p style={{ fontSize: `${bodyStep.size}px`, lineHeight: bodyStep.lineHeight, fontFamily: bodyFont.family }} className="mt-1 text-foreground">
                  {settings.bodyText}
                </p>
              </div>

              <div>
                <div className="flex items-center justify-between text-[11px] font-bold text-muted-foreground">
                  <span>التعليق (Caption)</span>
                  <span className="font-mono" dir="ltr">{captionStep.size}px</span>
                </div>
                <div style={{ fontSize: `${captionStep.size}px`, lineHeight: captionStep.lineHeight, fontFamily: bodyFont.family }} className="mt-1 font-semibold text-muted-foreground">
                  {settings.captionText}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <div className="space-y-1">
                <label htmlFor="spec-title" className="text-[11px] font-bold text-muted-foreground">عدّل نص العنوان</label>
                <input
                  id="spec-title"
                  type="text"
                  value={settings.titleText}
                  onChange={(e) => onChange({ titleText: e.target.value })}
                  className="w-full min-w-0 rounded-xl border border-border bg-background px-2.5 py-1.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="spec-sub" className="text-[11px] font-bold text-muted-foreground">عدّل العنوان الفرعي</label>
                <input
                  id="spec-sub"
                  type="text"
                  value={settings.subtitleText}
                  onChange={(e) => onChange({ subtitleText: e.target.value })}
                  className="w-full min-w-0 rounded-xl border border-border bg-background px-2.5 py-1.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>
            </div>
          </div>
        </LabPanel>
      </div>

      {/* Bilingual Layout Simulator */}
      <LabPanel title="التخطيط ثنائي اللغة: العربية بجانب الإنجليزية (Bilingual Layout)">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]">
          <div className="space-y-3">
            <p className="text-xs leading-relaxed text-muted-foreground">
              عندما نضع نصا عربيا ونصا إنجليزيا جنبا إلى جنب بنفس القيمة بالبكسل، يبدو الإنجليزي غالبا أكبر بصريا بسبب اختلاف ارتفاع الحرف الصغير (<span dir="ltr" className="font-mono">x-height</span>). عدّل نسبة الحجم الإنجليزي حتى يتعادل البروز البصري والسطر.
            </p>
            <LabSlider
              label="مقياس حجم الإنجليزية البصري"
              value={settings.enOpticalPct}
              min={72}
              max={115}
              step={1}
              unit="%"
              onChange={(enOpticalPct) => onChange({ enOpticalPct })}
            />
            <div className="rounded-xl bg-muted/60 p-3 text-xs text-foreground">
              {settings.enOpticalPct >= 84 && settings.enOpticalPct <= 94
                ? 'ممتاز: تتقارب الكتلة البصرية للعربية والإنجليزية عند نسبة 85% إلى 94% عادة مع خط Cairo.'
                : settings.enOpticalPct > 94
                  ? 'النص الإنجليزي يبدو أثقل وأكبر من العربي؛ جرّب خفض النسبة نحو 88%.'
                  : 'النص الإنجليزي أصبح أصغر قليلا من العربي؛ ارفعه نحو 88%.'}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 rounded-2xl border border-border bg-background p-4 sm:grid-cols-2">
            <div className="border-b border-border pb-3 sm:border-b-0 sm:border-e sm:pe-4 sm:pb-0">
              <div className="text-[11px] font-bold text-primary">النسخة العربية (RTL — 24px)</div>
              <div className="mt-2 font-black text-foreground" style={{ fontSize: '24px', lineHeight: 1.4, fontFamily: headingFont.family }}>
                أسبوع التصميم والابتكار
              </div>
              <p className="mt-2 text-muted-foreground" style={{ fontSize: '15px', lineHeight: 1.75, fontFamily: bodyFont.family }}>
                ملتقى طلابي يعرض الملصقات والهويات البصرية والنماذج المطبوعة في ساحة المدرسة.
              </p>
            </div>
            <div dir="ltr" className="text-left">
              <div className="text-[11px] font-bold text-gold">
                English Copy (LTR — {Math.round(24 * (settings.enOpticalPct / 100))}px)
              </div>
              <div
                className="mt-2 font-black text-foreground"
                style={{ fontSize: `${(24 * settings.enOpticalPct) / 100}px`, lineHeight: 1.4, fontFamily: headingFont.family }}
              >
                Design &amp; Innovation Week
              </div>
              <p
                className="mt-2 text-muted-foreground"
                style={{ fontSize: `${(15 * settings.enOpticalPct) / 100}px`, lineHeight: 1.65, fontFamily: bodyFont.family }}
              >
                A student showcase featuring posters, visual identities, and printed prototypes in the school hall.
              </p>
            </div>
          </div>
        </div>
      </LabPanel>

      {/* Good vs Bad Comparison */}
      <LabPanel title="مقارنة: تصميم نصي ضعيف مقابل صحيح">
        <div className="space-y-4">
          <LabChoice
            label="اختر حالة المقارنة"
            value={compId}
            onChange={(v) => setCompId(v)}
            options={COMPARISONS.map((c) => ({ id: c.id, label: c.title }))}
          />
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="space-y-2.5 rounded-2xl border border-destructive/40 bg-destructive/5 p-4">
              <div className="flex items-center gap-1.5 text-xs font-black text-destructive">
                <XCircle className="h-4 w-4" aria-hidden />
                مثال ضعيف: {activeComp.badTitle}
              </div>
              <div className="rounded-xl border border-border bg-card p-4">
                {compId === 'hierarchy' && (
                  <div className="space-y-1 text-sm font-medium text-foreground">
                    <div>ندوة التصميم الجرافيكي السنوية</div>
                    <div>الثلاثاء الساعة الحادية عشرة صباحا في المختبر</div>
                    <div>يحضر الطلبة ملفات أعمالهم لمناقشة توزيع النصوص واختيار الخطوط المناسبة للطباعة.</div>
                  </div>
                )}
                {compId === 'alignment' && (
                  <div className="space-y-1.5 text-center text-sm text-foreground" style={{ letterSpacing: '3px' }}>
                    <div className="font-bold">معرض الكتاب المدرسي</div>
                    <p>تجمع الحملة كتبا قصصية وعلمية لتبادلها بين الطلبة طوال الأسبوع الدراسي الحالي.</p>
                  </div>
                )}
                {compId === 'contrast' && (
                  <div className="text-xs text-muted-foreground/45" style={{ lineHeight: 1.15 }}>
                    يفتح باب التسجيل في مسابقة التصوير الضوئي حتى نهاية الشهر، ويُشترط تقديم ثلاث صور أصلية مع وصف مختصر للفكرة والتكوين والإضاءة المستخدمة.
                  </div>
                )}
              </div>
              <p className="text-xs leading-relaxed text-muted-foreground">{activeComp.badNote}</p>
            </div>

            <div className="space-y-2.5 rounded-2xl border border-success/40 bg-success/5 p-4">
              <div className="flex items-center gap-1.5 text-xs font-black text-success">
                <CheckCircle2 className="h-4 w-4" aria-hidden />
                مثال صحيح: {activeComp.goodTitle}
              </div>
              <div className="rounded-xl border border-border bg-card p-4">
                {compId === 'hierarchy' && (
                  <div className="space-y-2">
                    <div className="text-xl font-black text-foreground">ندوة التصميم الجرافيكي السنوية</div>
                    <div className="text-sm font-bold text-primary">الثلاثاء · 11:00 صباحا · المختبر الرئيسي</div>
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      يحضر الطلبة ملفات أعمالهم لمناقشة توزيع النصوص واختيار الخطوط المناسبة للطباعة.
                    </p>
                  </div>
                )}
                {compId === 'alignment' && (
                  <div className="space-y-1.5 text-right text-sm text-foreground">
                    <div className="text-base font-black text-foreground">معرض الكتاب المدرسي</div>
                    <p className="leading-relaxed text-muted-foreground">
                      تجمع الحملة كتبا قصصية وعلمية لتبادلها بين الطلبة طوال الأسبوع الدراسي الحالي.
                    </p>
                  </div>
                )}
                {compId === 'contrast' && (
                  <p className="text-sm font-medium text-foreground" style={{ lineHeight: 1.75 }}>
                    يفتح باب التسجيل في مسابقة التصوير الضوئي حتى نهاية الشهر، ويُشترط تقديم ثلاث صور أصلية مع وصف مختصر للفكرة والتكوين والإضاءة المستخدمة.
                  </p>
                )}
              </div>
              <p className="text-xs leading-relaxed text-muted-foreground">{activeComp.goodNote}</p>
            </div>
          </div>
        </div>
      </LabPanel>
    </div>
  );
};
