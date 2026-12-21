import React, { useId, useMemo, useState } from 'react';
import { CheckCircle2, Coins, Info, Scale } from 'lucide-react';
import { LabChoice, LabLaw, LabLayout, LabPanel, LabReadouts, fmt } from '@/features/science-lab/LabKit';
import {
  CROPS_NISAB_KG,
  GOLD_NISAB_GRAMS,
  SILVER_NISAB_GRAMS,
  zakatCamels,
  zakatCows,
  zakatCrops,
  zakatGold,
  zakatMoney,
  zakatSheep,
  zakatSilver,
  type CropIrrigationMethod,
  type ZakatResult,
} from './zakat';

type ZakatTab = 'money' | 'gold' | 'silver' | 'crops' | 'sheep' | 'cows' | 'camels';
type KaratOption = '24' | '22' | '21' | '18' | '14';

const TABS: readonly { id: ZakatTab; label: string }[] = [
  { id: 'money', label: 'المال' },
  { id: 'gold', label: 'الذهب' },
  { id: 'silver', label: 'الفضة' },
  { id: 'crops', label: 'الزروع' },
  { id: 'sheep', label: 'الغنم' },
  { id: 'cows', label: 'البقر' },
  { id: 'camels', label: 'الإبل' },
];

const KARAT_OPTIONS: readonly { id: KaratOption; label: string }[] = [
  { id: '24', label: 'عيار 24' },
  { id: '22', label: 'عيار 22' },
  { id: '21', label: 'عيار 21' },
  { id: '18', label: 'عيار 18' },
  { id: '14', label: 'عيار 14' },
];

const IRRIGATION_OPTIONS: readonly { id: CropIrrigationMethod; label: string }[] = [
  { id: 'rain', label: 'بعل / مطر (10%)' },
  { id: 'irrigated', label: 'ريّ بكلفة (5%)' },
  { id: 'mixed', label: 'مشترك (7.5%)' },
];

interface BracketRow {
  range: string;
  due: string;
  active: boolean;
}

const ZakatLab: React.FC = () => {
  const moneyInputId = useId();
  const goldPriceInputId = useId();
  const goldGramsId = useId();
  const silverGramsId = useId();
  const cropsKgId = useId();
  const livestockCountId = useId();

  const [tab, setTab] = useState<ZakatTab>('money');

  // سعر غرام الذهب عيار 24 يُدخله المستخدم بنفسه دون أي قيمة افتراضية تُعرض كسعر حالي
  const [goldPriceInput, setGoldPriceInput] = useState<string>('');
  const [moneyInput, setMoneyInput] = useState<string>('5000');

  const [goldGramsInput, setGoldGramsInput] = useState<string>('100');
  const [karat, setKarat] = useState<KaratOption>('21');

  const [silverGramsInput, setSilverGramsInput] = useState<string>('650');

  const [cropsKgInput, setCropsKgInput] = useState<string>('1000');
  const [cropMethod, setCropMethod] = useState<CropIrrigationMethod>('rain');

  const [sheepInput, setSheepInput] = useState<string>('60');
  const [cowsInput, setCowsInput] = useState<string>('45');
  const [camelsInput, setCamelsInput] = useState<string>('30');

  const parseNum = (raw: string): number => {
    const cleaned = raw.trim();
    if (!cleaned) return Number.NaN;
    return Number(cleaned);
  };

  const view = useMemo<{
    result: ZakatResult;
    nisabValue: number | null;
    currentValue: number;
    unit: string;
    dueUnit: string;
    steps: string[];
    lawFormulas: string[];
    lawNote: string;
    brackets: BracketRow[];
    missingPrice?: boolean;
  }>(() => {
    if (tab === 'money') {
      const amount = parseNum(moneyInput);
      const price = parseNum(goldPriceInput);
      const validPrice = Number.isFinite(price) && price > 0;
      const validAmount = Number.isFinite(amount) && amount >= 0;
      const nisab = validPrice ? GOLD_NISAB_GRAMS * price : null;
      const result = zakatMoney(validAmount ? amount : -1, validPrice ? price : 0);

      const steps: string[] = validPrice
        ? [
            `حساب نصاب المال: ${GOLD_NISAB_GRAMS} غرام ذهب (عيار 24) × ${fmt(price, 2)} = ${fmt(nisab ?? 0, 2)}.`,
            validAmount
              ? amount >= (nisab ?? 0)
                ? `المبلغ المدخل (${fmt(amount, 2)}) يساوي النصاب أو يزيد عنه، فتجب الزكاة بعد حولان الحول.`
                : `المبلغ المدخل (${fmt(amount, 2)}) أقل من النصاب (${fmt(nisab ?? 0, 2)})، فلا تجب فيه الزكاة.`
              : 'أدخل المبلغ المالي لحساب الزكاة.',
            ...(result.due
              ? [`المقدار الواجب (ربع العُشر = 2.5%): ${fmt(amount, 2)} × 0.025 = ${fmt(result.amount, 2)}.`]
              : []),
          ]
        : [
            'الخطوة 1: أدخل سعر غرام الذهب الخالص (عيار 24) اليوم في بلدك.',
            `الخطوة 2: يُحسب النصاب بضرب سعر الغرام في ${GOLD_NISAB_GRAMS} غراماً.`,
            'الخطوة 3: إذا بلغ المال النصاب وحال عليه الحول، يُخرج منه 2.5% (أو يُقسم على 40).',
          ];

      return {
        result,
        nisabValue: nisab,
        currentValue: validAmount ? amount : 0,
        unit: 'وحدة نقدية',
        dueUnit: 'وحدة نقدية',
        steps,
        lawFormulas: ['النصاب = 85 × سعر غرام الذهب (عيار 24)', 'الزكاة = المبلغ × 2.5% = المبلغ ÷ 40'],
        lawNote:
          'يرى جمهور المعاصرين وكثير من دور الإفتاء اعتماد نصاب الذهب (85 غراماً) للنقود، بينما يعتمد بعض الفقهاء نصاب الفضة (595 غراماً) احتياطاً للفقراء. وفي أثر الديون على الزكاة تفصيل بين المذاهب.',
        brackets: [],
        missingPrice: !validPrice,
      };
    }

    if (tab === 'gold') {
      const grams = parseNum(goldGramsInput);
      const k = Number(karat);
      const validGrams = Number.isFinite(grams) && grams >= 0;
      const pureGrams = validGrams ? (grams * k) / 24 : 0;
      const result = zakatGold(validGrams ? grams : -1, k);
      const price = parseNum(goldPriceInput);
      const cashEstimate =
        result.due && Number.isFinite(price) && price > 0 ? result.amount * price : null;

      const steps = [
        `تحويل الوزن إلى ذهب خالص (عيار 24): ${fmt(validGrams ? grams : 0, 2)} × (${k} ÷ 24) = ${fmt(pureGrams, 2)} غرام.`,
        pureGrams >= GOLD_NISAB_GRAMS
          ? `صافي الذهب (${fmt(pureGrams, 2)} غ) بلغ نصاب الذهب (${GOLD_NISAB_GRAMS} غراماً عيار 24).`
          : `صافي الذهب (${fmt(pureGrams, 2)} غ) دون النصاب (${GOLD_NISAB_GRAMS} غراماً عيار 24)، فلا زكاة فيه.`,
        ...(result.due
          ? [
              `مقدار الزكاة (2.5% من الذهب الخالص): ${fmt(pureGrams, 2)} × 0.025 = ${fmt(result.amount, 2)} غرام عيار 24${
                k !== 24 ? ` (يعادل ${fmt(grams * 0.025, 2)} غرام من عيار ${k})` : ''
              }.`,
              ...(cashEstimate !== null
                ? [`القيمة النقدية التقريبية وفق السعر الذي أدخلته: ${fmt(cashEstimate, 2)}.`]
                : []),
            ]
          : []),
      ];

      return {
        result,
        nisabValue: GOLD_NISAB_GRAMS,
        currentValue: pureGrams,
        unit: 'غ (عيار 24)',
        dueUnit: 'غ ذهب خالص',
        steps,
        lawFormulas: ['الذهب الخالص = الوزن × (العيار ÷ 24)', 'النصاب = 85 غ عيار 24', 'الزكاة = الذهب الخالص × 2.5%'],
        lawNote:
          'اختلف الفقهاء في حُليّ النساء المباح المعدّ للاستعمال الشخصي المعتاد: فلا يوجب الجمهور فيه الزكاة، بينما يوجبها الحنفية. أما الذهب المدّخر أو السبائك فتجب زكاته بالاتفاق عند تحقق الشروط.',
        brackets: [],
      };
    }

    if (tab === 'silver') {
      const grams = parseNum(silverGramsInput);
      const validGrams = Number.isFinite(grams) && grams >= 0;
      const result = zakatSilver(validGrams ? grams : -1);

      const steps = [
        `نصاب الفضة الخالصة هو ${SILVER_NISAB_GRAMS} غراماً (مئتا درهم).`,
        validGrams && grams >= SILVER_NISAB_GRAMS
          ? `الوزن المدخل (${fmt(grams, 2)} غ) بلغ النصاب، فتجب الزكاة بنسبة 2.5%.`
          : `الوزن المدخل (${fmt(validGrams ? grams : 0, 2)} غ) أقل من ${SILVER_NISAB_GRAMS} غراماً.`,
        ...(result.due ? [`مقدار الزكاة: ${fmt(grams, 2)} × 0.025 = ${fmt(result.amount, 2)} غرام فضة.`] : []),
      ];

      return {
        result,
        nisabValue: SILVER_NISAB_GRAMS,
        currentValue: validGrams ? grams : 0,
        unit: 'غ',
        dueUnit: 'غ فضة',
        steps,
        lawFormulas: ['النصاب = 595 غرام فضة', 'الزكاة = الوزن × 2.5%'],
        lawNote: 'يُشترط حولان الحول القمري وبلوغ النصاب (595 غراماً من الفضة الخالصة).',
        brackets: [],
      };
    }

    if (tab === 'crops') {
      const kg = parseNum(cropsKgInput);
      const validKg = Number.isFinite(kg) && kg >= 0;
      const result = zakatCrops(validKg ? kg : -1, cropMethod);
      const ratePct = cropMethod === 'rain' ? '10%' : cropMethod === 'irrigated' ? '5%' : '7.5%';

      const steps = [
        `نصاب الزروع والثمار هو خمسة أوسق، ويُقدّر بنحو ${CROPS_NISAB_KG} كغ من الحبوب والثمار المقتاتة المدّخرة.`,
        validKg && kg >= CROPS_NISAB_KG
          ? `المحصول (${fmt(kg, 1)} كغ) بلغ النصاب، فتجب زكاته يوم الحصاد دون اشتراط الحول.`
          : `المحصول (${fmt(validKg ? kg : 0, 1)} كغ) أقل من النصاب (${CROPS_NISAB_KG} كغ).`,
        ...(result.due ? [`المقدار الواجب (${ratePct}): ${fmt(kg, 1)} × ${ratePct} = ${fmt(result.amount, 2)} كغ.`] : []),
      ];

      return {
        result,
        nisabValue: CROPS_NISAB_KG,
        currentValue: validKg ? kg : 0,
        unit: 'كغ',
        dueUnit: 'كغ',
        steps,
        lawFormulas: ['النصاب = 653 كغ (5 أوسق)', 'بعل/مطر: 10%  |  ريّ بكلفة: 5%  |  مشترك: 7.5%'],
        lawNote:
          'لا يُشترط الحول في الزروع والثمار بل تجب عند الحصاد. وقد اختلف الفقهاء في الأصناف التي تجب فيها زكاة الزروع (الجمهور يخصّونها بما يُكال ويُدّخر كالقمح والشعير والزيتون والتمر والزبيب، وتوسّع الحنفية).',
        brackets: [],
      };
    }

    if (tab === 'sheep') {
      const n = Math.floor(parseNum(sheepInput));
      const validN = Number.isFinite(n) && n >= 0 ? n : 0;
      const result = zakatSheep(validN);
      const brackets: BracketRow[] = [
        { range: 'أقل من 40', due: 'لا زكاة فيها', active: validN < 40 },
        { range: '40 – 120', due: 'شاة واحدة', active: validN >= 40 && validN <= 120 },
        { range: '121 – 200', due: 'شاتان', active: validN >= 121 && validN <= 200 },
        { range: '201 – 399', due: '3 شياه', active: validN >= 201 && validN <= 399 },
        { range: '400 فأكثر', due: 'شاة في كل 100', active: validN >= 400 },
      ];
      return {
        result,
        nisabValue: 40,
        currentValue: validN,
        unit: 'شاة',
        dueUnit: 'شاة',
        steps: [
          'نصاب الغنم (الضأن والماعز) هو 40 شاة سائمة حال عليها الحول.',
          result.text,
        ],
        lawFormulas: ['40–120: 1 شاة', '121–200: 2 شاتان', '201–399: 3 شياه', '≥400: ⌊العدد ÷ 100⌋ شاة'],
        lawNote: 'يشترط الجمهور في زكاة الأنعام أن تكون سائمة (ترعى من الكلأ المباح أكثر السنة)، وخالف المالكية فلم يشترطوا السوم.',
        brackets,
      };
    }

    if (tab === 'cows') {
      const n = Math.floor(parseNum(cowsInput));
      const validN = Number.isFinite(n) && n >= 0 ? n : 0;
      const result = zakatCows(validN);
      const brackets: BracketRow[] = [
        { range: 'أقل من 30', due: 'لا زكاة فيها', active: validN < 30 },
        { range: '30 – 39', due: 'تبيع (أتمّ سنة)', active: validN >= 30 && validN <= 39 },
        { range: '40 – 59', due: 'مسنّة (أتمّت سنتين)', active: validN >= 40 && validN <= 59 },
        { range: '60 – 69', due: 'تبيعان', active: validN >= 60 && validN <= 69 },
        { range: '70 فأكثر', due: 'في كل 30 تبيع، وفي كل 40 مسنّة', active: validN >= 70 },
      ];
      return {
        result,
        nisabValue: 30,
        currentValue: validN,
        unit: 'بقرة',
        dueUnit: 'رأس',
        steps: [
          'نصاب البقر والجاموس هو 30 بقرة حال عليها الحول.',
          'عند 60 فأكثر يُقسّم العدد إلى ثلاثينات (تبيع) وأربعينات (مسنّة) لتقليل الفائض.',
          result.text,
        ],
        lawFormulas: ['في كل 30: تبيع (سنة)', 'في كل 40: مسنّة (سنتان)'],
        lawNote: 'يُخيّر المالك عند مضاعفات 120 بين إخراج الأتبعة (عن كل 30) أو المسنّات (عن كل 40).',
        brackets,
      };
    }

    // camels
    const n = Math.floor(parseNum(camelsInput));
    const validN = Number.isFinite(n) && n >= 0 ? n : 0;
    const result = zakatCamels(validN);
    const brackets: BracketRow[] = [
      { range: 'أقل من 5', due: 'لا زكاة فيها', active: validN < 5 },
      { range: '5 – 24', due: 'شاة في كل 5 من الإبل', active: validN >= 5 && validN <= 24 },
      { range: '25 – 35', due: 'بنت مخاض (سنة)', active: validN >= 25 && validN <= 35 },
      { range: '36 – 45', due: 'بنت لبون (سنتان)', active: validN >= 36 && validN <= 45 },
      { range: '46 – 60', due: 'حِقّة (3 سنوات)', active: validN >= 46 && validN <= 60 },
      { range: '61 – 75', due: 'جَذَعة (4 سنوات)', active: validN >= 61 && validN <= 75 },
      { range: '76 – 90', due: 'بنتا لبون', active: validN >= 76 && validN <= 90 },
      { range: '91 – 120', due: 'حِقّتان', active: validN >= 91 && validN <= 120 },
      { range: '121 فأكثر', due: 'في كل 40 بنت لبون وفي كل 50 حِقّة (عند الجمهور)', active: validN >= 121 },
    ];
    return {
      result,
      nisabValue: 5,
      currentValue: validN,
      unit: 'رأس إبل',
      dueUnit: validN >= 5 && validN <= 24 ? 'شاة' : 'رأس',
      steps: [
        'نصاب الإبل هو 5 رؤوس حال عليها الحول.',
        result.text,
      ],
      lawFormulas: ['5–24: شاة لكل 5', '25–120: فرائض محددة بالسن', '≥121 (الجمهور): كل 40 بنت لبون، وكل 50 حِقّة'],
      lawNote: 'ما زاد على 120 من الإبل فيه خلاف فقهي معروف بين مذهب الجمهور (في كل 40 بنت لبون وفي كل 50 حقة) ومذهب الحنفية.',
      brackets,
    };
  }, [tab, moneyInput, goldPriceInput, goldGramsInput, karat, silverGramsInput, cropsKgInput, cropMethod, sheepInput, cowsInput, camelsInput]);

  const progressRatio =
    view.nisabValue && view.nisabValue > 0
      ? Math.min(1.5, Math.max(0, view.currentValue / view.nisabValue))
      : 0;
  const barPercent = Math.min(100, (progressRatio / 1.5) * 100);
  const nisabMarkerPercent = (1 / 1.5) * 100; // النصاب عند 66.7% من الشريط

  return (
    <LabLayout
      controls={
        <>
          <LabPanel title="نوع الزكاة">
            <LabChoice label="اختر نوع المال أو الزكاة" value={tab} onChange={setTab} options={TABS} />
          </LabPanel>

          <LabPanel title="البيانات المدخلة">
            <div className="space-y-3.5">
              {tab === 'money' && (
                <>
                  <div className="space-y-1">
                    <label htmlFor={goldPriceInputId} className="block text-sm font-bold text-foreground">
                      سعر غرام الذهب الخالص (عيار 24) اليوم
                    </label>
                    <input
                      id={goldPriceInputId}
                      type="number"
                      inputMode="decimal"
                      min={0}
                      step="any"
                      placeholder="أدخل سعر الغرام الحالي بعملتك"
                      value={goldPriceInput}
                      onChange={(e) => setGoldPriceInput(e.target.value)}
                      className="w-full rounded-xl border border-border bg-background px-3 py-2 font-mono text-sm text-foreground placeholder:font-sans placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                      dir="ltr"
                    />
                    <p className="text-[11px] text-muted-foreground">
                      أدخل السعر المحلي الحالي لغرام الذهب عيار 24 لحساب النصاب بدقة (لا يُعرض سعر افتراضي).
                    </p>
                  </div>

                  <div className="space-y-1">
                    <label htmlFor={moneyInputId} className="block text-sm font-bold text-foreground">
                      المبلغ المالي الذي حال عليه الحول
                    </label>
                    <input
                      id={moneyInputId}
                      type="number"
                      inputMode="decimal"
                      min={0}
                      step="any"
                      value={moneyInput}
                      onChange={(e) => setMoneyInput(e.target.value)}
                      className="w-full rounded-xl border border-border bg-background px-3 py-2 font-mono text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                      dir="ltr"
                    />
                  </div>
                </>
              )}

              {tab === 'gold' && (
                <>
                  <div className="space-y-1">
                    <label htmlFor={goldGramsId} className="block text-sm font-bold text-foreground">
                      وزن الذهب (غرام)
                    </label>
                    <input
                      id={goldGramsId}
                      type="number"
                      inputMode="decimal"
                      min={0}
                      step="any"
                      value={goldGramsInput}
                      onChange={(e) => setGoldGramsInput(e.target.value)}
                      className="w-full rounded-xl border border-border bg-background px-3 py-2 font-mono text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                      dir="ltr"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <div className="text-xs font-bold text-muted-foreground">عيار الذهب</div>
                    <LabChoice label="اختر عيار الذهب" value={karat} onChange={setKarat} options={KARAT_OPTIONS} />
                  </div>
                  <div className="space-y-1">
                    <label htmlFor={goldPriceInputId} className="block text-xs font-bold text-muted-foreground">
                      سعر غرام الذهب عيار 24 (اختياري لمعرفة القيمة النقدية)
                    </label>
                    <input
                      id={goldPriceInputId}
                      type="number"
                      inputMode="decimal"
                      min={0}
                      step="any"
                      placeholder="اختياري: أدخل السعر الحالي"
                      value={goldPriceInput}
                      onChange={(e) => setGoldPriceInput(e.target.value)}
                      className="w-full rounded-xl border border-border bg-background px-3 py-2 font-mono text-sm text-foreground placeholder:font-sans placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                      dir="ltr"
                    />
                  </div>
                </>
              )}

              {tab === 'silver' && (
                <div className="space-y-1">
                  <label htmlFor={silverGramsId} className="block text-sm font-bold text-foreground">
                    وزن الفضة الخالصة (غرام)
                  </label>
                  <input
                    id={silverGramsId}
                    type="number"
                    inputMode="decimal"
                    min={0}
                    step="any"
                    value={silverGramsInput}
                    onChange={(e) => setSilverGramsInput(e.target.value)}
                    className="w-full rounded-xl border border-border bg-background px-3 py-2 font-mono text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                    dir="ltr"
                  />
                </div>
              )}

              {tab === 'crops' && (
                <>
                  <div className="space-y-1">
                    <label htmlFor={cropsKgId} className="block text-sm font-bold text-foreground">
                      وزن المحصول بعد التصفية (كيلوغرام)
                    </label>
                    <input
                      id={cropsKgId}
                      type="number"
                      inputMode="decimal"
                      min={0}
                      step="any"
                      value={cropsKgInput}
                      onChange={(e) => setCropsKgInput(e.target.value)}
                      className="w-full rounded-xl border border-border bg-background px-3 py-2 font-mono text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                      dir="ltr"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <div className="text-xs font-bold text-muted-foreground">طريقة السقي</div>
                    <LabChoice
                      label="اختر طريقة سقي الزروع"
                      value={cropMethod}
                      onChange={setCropMethod}
                      options={IRRIGATION_OPTIONS}
                    />
                  </div>
                </>
              )}

              {(tab === 'sheep' || tab === 'cows' || tab === 'camels') && (
                <div className="space-y-1">
                  <label htmlFor={livestockCountId} className="block text-sm font-bold text-foreground">
                    {tab === 'sheep' ? 'عدد رؤوس الغنم' : tab === 'cows' ? 'عدد رؤوس البقر' : 'عدد رؤوس الإبل'}
                  </label>
                  <input
                    id={livestockCountId}
                    type="number"
                    inputMode="numeric"
                    min={0}
                    step={1}
                    value={tab === 'sheep' ? sheepInput : tab === 'cows' ? cowsInput : camelsInput}
                    onChange={(e) => {
                      if (tab === 'sheep') setSheepInput(e.target.value);
                      else if (tab === 'cows') setCowsInput(e.target.value);
                      else setCamelsInput(e.target.value);
                    }}
                    className="w-full rounded-xl border border-border bg-background px-3 py-2 font-mono text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                    dir="ltr"
                  />
                </div>
              )}
            </div>
          </LabPanel>

          <LabPanel title="شروط وجوب الزكاة">
            <ul className="space-y-2 text-xs leading-relaxed text-muted-foreground">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-success" aria-hidden />
                <span><strong className="text-foreground">الملك التام:</strong> أن يكون المال مملوكاً لصاحبه وتحت تصرّفه.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-success" aria-hidden />
                <span><strong className="text-foreground">بلوغ النصاب:</strong> وهو القدر المحدد شرعاً لبدء وجوب الزكاة.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-success" aria-hidden />
                <span>
                  <strong className="text-foreground">حولان الحول:</strong> مرور سنة قمرية كاملة على ملك النصاب (ولا يُشترط الحول في الزروع والثمار).
                </span>
              </li>
            </ul>
          </LabPanel>
        </>
      }
      stage={
        <div className="space-y-5 p-4 sm:p-6">
          {/* النتيجة الرئيسية */}
          <div
            aria-live="polite"
            className={
              view.missingPrice
                ? 'rounded-2xl border border-gold/50 bg-accent/40 p-4'
                : view.result.due
                  ? 'rounded-2xl border-2 border-success/50 bg-success/10 p-4'
                  : 'rounded-2xl border border-border bg-card p-4'
            }
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="flex items-center gap-2 text-sm font-black text-foreground">
                <Coins className="h-4 w-4 text-primary" aria-hidden />
                نتيجة الحساب
              </span>
              <span
                className={
                  view.missingPrice
                    ? 'rounded-full bg-accent px-3 py-0.5 text-xs font-black text-accent-foreground'
                    : view.result.due
                      ? 'rounded-full bg-success px-3 py-0.5 text-xs font-black text-primary-foreground'
                      : 'rounded-full bg-muted px-3 py-0.5 text-xs font-bold text-muted-foreground'
                }
              >
                {view.missingPrice ? 'بانتظار سعر الذهب' : view.result.due ? 'تجب الزكاة' : 'لا تجب الزكاة'}
              </span>
            </div>
            <p className="mt-2.5 text-sm font-bold leading-relaxed text-foreground">{view.result.text}</p>
          </div>

          {/* مقياس النصاب البصري */}
          <div className="rounded-2xl border border-border bg-card p-4">
            <div className="mb-2 flex items-center justify-between gap-2 text-xs font-bold text-muted-foreground">
              <span className="flex items-center gap-1.5 text-foreground">
                <Scale className="h-4 w-4 text-gold" aria-hidden />
                مقارنة المقدار بالنصاب
              </span>
              {view.nisabValue !== null && (
                <span>
                  النصاب: <span className="font-mono font-black text-foreground" dir="ltr">{fmt(view.nisabValue, 2)}</span> {view.unit}
                </span>
              )}
            </div>

            <svg
              viewBox="0 0 600 92"
              className="block h-auto w-full"
              role="img"
              aria-label={
                view.nisabValue !== null
                  ? `مقياس النصاب: القيمة الحالية ${fmt(view.currentValue, 2)} مقابل النصاب ${fmt(view.nisabValue, 2)} ${view.unit}`
                  : 'مقياس النصاب بانتظار إدخال سعر غرام الذهب لحساب النصاب'
              }
            >
              {/* خلفية الشريط */}
              <rect x={20} y={32} width={560} height={24} rx={12} className="fill-muted" />
              {/* التعبئة */}
              {view.nisabValue !== null && (
                <rect
                  x={20}
                  y={32}
                  width={Math.max(0, (560 * barPercent) / 100)}
                  height={24}
                  rx={12}
                  style={{ fill: view.result.due ? 'hsl(var(--success))' : 'hsl(var(--primary))' }}
                />
              )}
              {/* خط النصاب */}
              <line
                x1={20 + (560 * nisabMarkerPercent) / 100}
                y1={20}
                x2={20 + (560 * nisabMarkerPercent) / 100}
                y2={68}
                style={{ stroke: 'hsl(var(--gold))' }}
                strokeWidth={3}
                strokeDasharray="4 3"
              />
              <text
                x={20 + (560 * nisabMarkerPercent) / 100}
                y={15}
                textAnchor="middle"
                className="text-[12px] font-black"
                style={{ fill: 'hsl(var(--gold))' }}
              >
                حدّ النصاب
              </text>
              <text x={20} y={80} textAnchor="start" className="fill-muted-foreground font-mono text-[11px]">
                0
              </text>
              <text
                x={20 + (560 * nisabMarkerPercent) / 100}
                y={80}
                textAnchor="middle"
                className="fill-foreground font-mono text-[11px] font-bold"
              >
                {view.nisabValue !== null ? fmt(view.nisabValue, 1) : '—'}
              </text>
              <text x={580} y={80} textAnchor="end" className="fill-muted-foreground font-mono text-[11px]">
                {view.nisabValue !== null ? `${fmt(view.nisabValue * 1.5, 0)}+` : '—'}
              </text>
            </svg>
          </div>

          {/* خطوات الحساب */}
          <div className="rounded-2xl border border-border bg-card p-4">
            <h3 className="text-sm font-black text-foreground">خطوات الحساب</h3>
            <ol className="mt-2.5 space-y-2 text-xs leading-relaxed text-foreground">
              {view.steps.map((step, idx) => (
                <li key={step} className="flex items-start gap-2.5">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/15 font-mono text-[11px] font-black text-primary">
                    {idx + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </div>

          {/* جدول أنصبة الأنعام عند اختيار الغنم أو البقر أو الإبل */}
          {view.brackets.length > 0 && (
            <div className="overflow-x-auto rounded-2xl border border-border bg-card">
              <table className="w-full min-w-[280px] border-collapse text-right text-xs">
                <thead>
                  <tr className="border-b border-border bg-muted/50 text-muted-foreground">
                    <th className="px-3 py-2 font-black">العدد</th>
                    <th className="px-3 py-2 font-black">القدر الواجب</th>
                  </tr>
                </thead>
                <tbody>
                  {view.brackets.map((row) => (
                    <tr
                      key={row.range}
                      className={
                        row.active
                          ? 'border-b border-border/60 bg-primary/10 font-black text-primary last:border-b-0'
                          : 'border-b border-border/60 text-foreground last:border-b-0'
                      }
                    >
                      <td className="px-3 py-2 font-mono">{row.range}</td>
                      <td className="px-3 py-2">{row.due}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <p className="flex items-start gap-2 rounded-2xl border border-border bg-muted/40 p-3 text-xs leading-relaxed text-muted-foreground">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />
            هذه الحاسبة تعليمية لشرح الأنصبة والمقادير المقررة، وللحالات الخاصة (كالديون وعروض التجارة والأسهم) يُرجع إلى دائرة الإفتاء العام أو أهل العلم المختصين.
          </p>
        </div>
      }
      footer={
        <>
          <LabReadouts
            items={[
              {
                label: 'الحكم',
                value: view.missingPrice ? 'أدخل السعر' : view.result.due ? 'تجب' : 'لا تجب',
                tone: view.result.due ? 'success' : 'warning',
              },
              {
                label: 'النصاب',
                value: view.nisabValue !== null ? fmt(view.nisabValue, 2) : '—',
                unit: view.unit,
                tone: 'gold',
              },
              {
                label: 'المقدار المدخل',
                value: fmt(view.currentValue, 2),
                unit: view.unit,
              },
              {
                label: 'الزكاة الواجبة',
                value: view.result.due ? fmt(view.result.amount, 2) : '0',
                unit: view.dueUnit,
                tone: view.result.due ? 'success' : 'primary',
              },
            ]}
          />
          <LabLaw title="القاعدة والنصاب" formulas={view.lawFormulas} note={view.lawNote} />
        </>
      }
    />
  );
};

export default ZakatLab;
