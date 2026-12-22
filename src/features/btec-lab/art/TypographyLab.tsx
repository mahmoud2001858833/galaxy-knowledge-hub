import React, { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabChoice } from '@/features/science-lab/LabKit';
import { useStored } from '../shared/useStored';
import { TypographyAnatomy } from './typography-anatomy';
import { TypographyReadability, type ReadabilitySettings } from './typography-readability';
import { TypographyHierarchy, type HierarchySettings } from './typography-hierarchy';
import { TypographyExpressiveWord, TypographyKerningGame, TypographyQuiz } from './typography-games';

type TypoTab = 'anatomy' | 'readability' | 'hierarchy' | 'studio' | 'quiz';

interface StoredTypo {
  readability: ReadabilitySettings;
  hierarchy: HierarchySettings;
}

const DEFAULT_STORED: StoredTypo = {
  readability: {
    lang: 'ar',
    size: 17,
    lineHeight: 1.75,
    tracking: 0,
    measure: 58,
    align: 'right',
    swatchId: 'ink-paper',
    useKashida: true,
  },
  hierarchy: {
    base: 16,
    ratioId: 'major-third',
    headingFontId: 'cairo',
    bodyFontId: 'cairo',
    enOpticalPct: 90,
    titleText: 'أسبوع التصميم والطباعة',
    subtitleText: 'معرض مشاريع طلبة مسار الفن والتصميم',
    bodyText: 'توضح هذه العيّنة كيفية بناء تسلسل بصري واضح باستخدام سلّم معياري يربط العنوان الرئيسي بالفرعي والمتن.',
    captionText: 'القاعة الكبرى · الخميس · الدعوة عامة للطلبة والمعلمين',
  },
};

function parseStored(raw: unknown): StoredTypo | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const rd = (r.readability && typeof r.readability === 'object' ? r.readability : {}) as Record<string, unknown>;
  const hr = (r.hierarchy && typeof r.hierarchy === 'object' ? r.hierarchy : {}) as Record<string, unknown>;
  return {
    readability: {
      lang: rd.lang === 'en' ? 'en' : 'ar',
      size: typeof rd.size === 'number' && rd.size >= 11 && rd.size <= 28 ? rd.size : DEFAULT_STORED.readability.size,
      lineHeight: typeof rd.lineHeight === 'number' && rd.lineHeight >= 1 && rd.lineHeight <= 2.3 ? rd.lineHeight : DEFAULT_STORED.readability.lineHeight,
      tracking: typeof rd.tracking === 'number' && rd.tracking >= -1 && rd.tracking <= 8 ? rd.tracking : 0,
      measure: typeof rd.measure === 'number' && rd.measure >= 25 && rd.measure <= 95 ? rd.measure : DEFAULT_STORED.readability.measure,
      align: rd.align === 'center' || rd.align === 'left' || rd.align === 'justify' ? rd.align : 'right',
      swatchId: typeof rd.swatchId === 'string' ? rd.swatchId : 'ink-paper',
      useKashida: typeof rd.useKashida === 'boolean' ? rd.useKashida : true,
    },
    hierarchy: {
      base: typeof hr.base === 'number' && hr.base >= 12 && hr.base <= 22 ? hr.base : 16,
      ratioId: typeof hr.ratioId === 'string' ? hr.ratioId : 'major-third',
      headingFontId: typeof hr.headingFontId === 'string' ? hr.headingFontId : 'cairo',
      bodyFontId: typeof hr.bodyFontId === 'string' ? hr.bodyFontId : 'cairo',
      enOpticalPct: typeof hr.enOpticalPct === 'number' && hr.enOpticalPct >= 72 && hr.enOpticalPct <= 115 ? hr.enOpticalPct : 90,
      titleText: typeof hr.titleText === 'string' ? hr.titleText.slice(0, 80) : DEFAULT_STORED.hierarchy.titleText,
      subtitleText: typeof hr.subtitleText === 'string' ? hr.subtitleText.slice(0, 100) : DEFAULT_STORED.hierarchy.subtitleText,
      bodyText: typeof hr.bodyText === 'string' ? hr.bodyText.slice(0, 260) : DEFAULT_STORED.hierarchy.bodyText,
      captionText: typeof hr.captionText === 'string' ? hr.captionText.slice(0, 100) : DEFAULT_STORED.hierarchy.captionText,
    },
  };
}

const TypographyLab: React.FC = () => {
  const [tab, setTab] = useState<TypoTab>('anatomy');
  const [stored, setStored] = useStored<StoredTypo>('typography', DEFAULT_STORED, parseStored);
  const [confirmReset, setConfirmReset] = useState(false);

  const resetAll = () => {
    setStored(DEFAULT_STORED);
    setConfirmReset(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <LabChoice
          label="أقسام مختبر الخطوط"
          value={tab}
          onChange={setTab}
          options={[
            { id: 'anatomy', label: 'التشريح والخطوط العربية' },
            { id: 'readability', label: 'القراءة والكشيدة' },
            { id: 'hierarchy', label: 'التسلسل وثنائي اللغة' },
            { id: 'studio', label: 'التباعد والكلمة التعبيرية' },
            { id: 'quiz', label: 'اختبار (10 أسئلة)' },
          ]}
        />

        <div className="flex items-center gap-2">
          {confirmReset ? (
            <div className="flex items-center gap-2 rounded-full border border-destructive/40 bg-destructive/10 px-3 py-1 text-xs">
              <span className="font-bold text-foreground">إعادة ضبط إعدادات الخطوط؟</span>
              <Button type="button" size="sm" variant="destructive" className="h-7 px-2.5 text-xs" onClick={resetAll}>
                نعم، ابدأ من جديد
              </Button>
              <Button type="button" size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={() => setConfirmReset(false)}>
                إلغاء
              </Button>
            </div>
          ) : (
            <Button type="button" variant="outline" size="sm" onClick={() => setConfirmReset(true)} className="gap-1.5">
              <RotateCcw className="h-3.5 w-3.5" />
              ابدأ من جديد
            </Button>
          )}
        </div>
      </div>

      {tab === 'anatomy' && <TypographyAnatomy />}

      {tab === 'readability' && (
        <TypographyReadability
          settings={stored.readability}
          onChange={(patch) => setStored((prev) => ({ ...prev, readability: { ...prev.readability, ...patch } }))}
        />
      )}

      {tab === 'hierarchy' && (
        <TypographyHierarchy
          settings={stored.hierarchy}
          onChange={(patch) => setStored((prev) => ({ ...prev, hierarchy: { ...prev.hierarchy, ...patch } }))}
        />
      )}

      {tab === 'studio' && (
        <div className="space-y-5">
          <TypographyKerningGame />
          <TypographyExpressiveWord />
        </div>
      )}

      {tab === 'quiz' && <TypographyQuiz />}
    </div>
  );
};

export default TypographyLab;
