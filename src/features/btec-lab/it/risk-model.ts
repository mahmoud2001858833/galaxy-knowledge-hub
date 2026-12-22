/**
 * Pure risk register data, scoring, library (42 risks in 6 categories),
 * scenarios (3), CIA triad trainer (12 incidents), and quantitative ALE model.
 * No React or external app imports so this module can be tested standalone.
 */

export type RiskLevel = 1 | 2 | 3 | 4 | 5;
export type RiskCategory = 'data' | 'network' | 'hardware' | 'people' | 'project' | 'legal';
export type RiskResponse = 'avoid' | 'reduce' | 'transfer' | 'accept';
export type RiskBand = 'low' | 'medium' | 'high' | 'critical';
export type ControlType = 'preventive' | 'detective' | 'corrective';
export type CiaPillar = 'confidentiality' | 'integrity' | 'availability';

export interface Risk {
  id: string;
  title: string;
  category: RiskCategory;
  likelihood: RiskLevel;
  impact: RiskLevel;
  response: RiskResponse;
  control: string;
  controlType?: ControlType;
  owner: string;
  residualLikelihood: RiskLevel;
  residualImpact: RiskLevel;
}

export const CATEGORY_LABELS: Record<RiskCategory, string> = {
  data: 'بيانات',
  network: 'شبكة',
  hardware: 'أجهزة',
  people: 'أشخاص',
  project: 'مشروع',
  legal: 'قانون وخصوصية',
};

export const RESPONSE_LABELS: Record<RiskResponse, { ar: string; en: string; desc: string }> = {
  avoid: { ar: 'تجنّب', en: 'Avoid', desc: 'إلغاء النشاط المسبب للخطر أو استبداله بمسار آمن تماما.' },
  reduce: { ar: 'تقليل', en: 'Reduce / Mitigate', desc: 'تطبيق ضوابط تقلل احتمال وقوع الخطر أو تخفف أثره.' },
  transfer: { ar: 'نقل', en: 'Transfer', desc: 'نقل الأثر المالي أو التشغيلي لجهة أخرى مثل التأمين أو مزوّد موثوق.' },
  accept: { ar: 'قبول', en: 'Accept', desc: 'قبول الخطر المنخفض بوعي ومراقبته عندما تفوق كلفة المعالجة أثره.' },
};

export const BAND_LABELS: Record<RiskBand, { ar: string; en: string }> = {
  low: { ar: 'منخفض', en: 'Low' },
  medium: { ar: 'متوسط', en: 'Medium' },
  high: { ar: 'مرتفع', en: 'High' },
  critical: { ar: 'حرج', en: 'Critical' },
};

export const CONTROL_TYPES: Record<ControlType, { ar: string; en: string; desc: string; example: string }> = {
  preventive: {
    ar: 'وقائية',
    en: 'Preventive',
    desc: 'تمنع وقوع الحادث قبل حدوثه عبر تقليل الاحتمال.',
    example: 'التحقق بخطوتين (2FA)، جدار الحماية، صلاحيات الحد الأدنى، التشفير.',
  },
  detective: {
    ar: 'كاشفة',
    en: 'Detective',
    desc: 'تكتشف الحادث أو الاختراق فور وقوعه أو بعده بوقت قصير.',
    example: 'سجلات الدخول (Logs)، نظام كشف التسلل (IDS)، تنبيهات الفشل المتكرر، كاميرات المراقبة.',
  },
  corrective: {
    ar: 'تصحيحية',
    en: 'Corrective',
    desc: 'تحدّ من الضرر وتعيد النظام إلى العمل الطبيعي بعد الحادث.',
    example: 'النسخ الاحتياطي المعزول، خطة التعافي من الكوارث، تطبيق التحديثات الأمنية الطارئة.',
  },
};

export const LIKELIHOOD_LABELS: Record<RiskLevel, string> = {
  1: '1 — نادر جدا',
  2: '2 — غير محتمل',
  3: '3 — محتمل',
  4: '4 — مرجّح',
  5: '5 — شبه مؤكد',
};

export const IMPACT_LABELS: Record<RiskLevel, string> = {
  1: '1 — طفيف',
  2: '2 — محدود',
  3: '3 — متوسط',
  4: '4 — كبير',
  5: '5 — كارثي',
};

export function clampLevel(v: number): RiskLevel {
  const n = Math.round(v);
  if (n <= 1) return 1;
  if (n === 2) return 2;
  if (n === 3) return 3;
  if (n === 4) return 4;
  return 5;
}

/** Inherent risk score = likelihood × impact (1..25). */
export function score(r: Pick<Risk, 'likelihood' | 'impact'>): number {
  return r.likelihood * r.impact;
}

/** Residual risk score after applying controls. */
export function residualScore(r: Pick<Risk, 'residualLikelihood' | 'residualImpact'>): number {
  return r.residualLikelihood * r.residualImpact;
}

/** Map a 1..25 score to its severity band. */
export function band(s: number): RiskBand {
  if (s >= 16) return 'critical';
  if (s >= 10) return 'high';
  if (s >= 5) return 'medium';
  return 'low';
}

/** Return a new array sorted from highest risk score to lowest. */
export function sortRisks(risks: readonly Risk[], mode: 'inherent' | 'residual' = 'inherent'): Risk[] {
  const getS = (r: Risk) => (mode === 'residual' ? residualScore(r) : score(r));
  const getImp = (r: Risk) => (mode === 'residual' ? r.residualImpact : r.impact);
  return [...risks].sort((a, b) => getS(b) - getS(a) || getImp(b) - getImp(a) || a.title.localeCompare(b.title, 'ar'));
}

/** Quantitative risk calculation: SLE = AV × EF, ALE = SLE × ARO. */
export function annualLoss({
  assetValue,
  exposure,
  yearlyRate,
}: {
  assetValue: number;
  exposure: number;
  yearlyRate: number;
}): { single: number; annual: number } {
  const av = Number.isFinite(assetValue) && assetValue > 0 ? assetValue : 0;
  const ef = Number.isFinite(exposure) ? Math.min(1, Math.max(0, exposure)) : 0;
  const aro = Number.isFinite(yearlyRate) && yearlyRate > 0 ? yearlyRate : 0;
  const single = Math.round(av * ef * 100) / 100;
  const annual = Math.round(single * aro * 100) / 100;
  return { single, annual };
}

/** Convert risk register to CSV rows suitable for downloadCsv. */
export function toCsvRows(risks: readonly Risk[]): (string | number)[][] {
  const header = [
    'الرقم',
    'الخطر',
    'الفئة',
    'الاحتمال',
    'الأثر',
    'الدرجة الأصلية',
    'المستوى الأصلي',
    'الاستجابة',
    'الضابط المقترح',
    'نوع الضابط',
    'المسؤول',
    'الاحتمال المتبقي',
    'الأثر المتبقي',
    'الدرجة المتبقية',
    'المستوى المتبقي',
  ];
  const rows = risks.map((r, idx) => {
    const s = score(r);
    const rs = residualScore(r);
    return [
      idx + 1,
      r.title,
      CATEGORY_LABELS[r.category],
      r.likelihood,
      r.impact,
      s,
      BAND_LABELS[band(s)].ar,
      RESPONSE_LABELS[r.response].ar,
      r.control,
      r.controlType ? CONTROL_TYPES[r.controlType].ar : 'وقائية',
      r.owner,
      r.residualLikelihood,
      r.residualImpact,
      rs,
      BAND_LABELS[band(rs)].ar,
    ];
  });
  return [header, ...rows];
}

// ============================================================
// Library of 42 Ready Risks across 6 Categories (7 per category)
// ============================================================

export interface LibraryRiskTemplate {
  id: string;
  title: string;
  category: RiskCategory;
  likelihood: RiskLevel;
  impact: RiskLevel;
  response: RiskResponse;
  controlType: ControlType;
  suggestedControl: string;
}

export const LIBRARY: readonly LibraryRiskTemplate[] = [
  // بيانات (7)
  { id: 'lib-d1', title: 'فقدان قاعدة البيانات بسبب عدم وجود نسخ احتياطي', category: 'data', likelihood: 3, impact: 5, response: 'reduce', controlType: 'corrective', suggestedControl: 'كيّف الخطة: حدّد جدول نسخ احتياطي يومي معزول واختبار استعادة شهري.' },
  { id: 'lib-d2', title: 'تشفير الملفات ببرمجية فدية (Ransomware)', category: 'data', likelihood: 3, impact: 5, response: 'reduce', controlType: 'preventive', suggestedControl: 'كيّف الضابط: تفعيل نسخ احتياطية غير متصلة وتحديث الأنظمة وتقييد صلاحيات التنفيذ.' },
  { id: 'lib-d3', title: 'تسرب بيانات العملاء أو الطلبة من ملف غير مشفر', category: 'data', likelihood: 3, impact: 4, response: 'reduce', controlType: 'preventive', suggestedControl: 'كيّف الضابط: تشفير البيانات الحساسة أثناء التخزين وتقييد الوصول حسب الدور.' },
  { id: 'lib-d4', title: 'حذف ملفات المشروع بالخطأ دون استرجاع', category: 'data', likelihood: 4, impact: 3, response: 'reduce', controlType: 'corrective', suggestedControl: 'كيّف الضابط: استخدام نظام تتبع إصدارات (Git) أو سجل إصدارات سحابي.' },
  { id: 'lib-d5', title: 'إدخال بيانات غير صالحة يفسد التقارير المالية', category: 'data', likelihood: 4, impact: 3, response: 'reduce', controlType: 'preventive', suggestedControl: 'كيّف الضابط: إضافة قواعد تحقق من المدخلات في الواجهة والخادم قبل الحفظ.' },
  { id: 'lib-d6', title: 'تعرض قاعدة البيانات لحقن SQL (SQL Injection)', category: 'data', likelihood: 3, impact: 5, response: 'reduce', controlType: 'preventive', suggestedControl: 'كيّف الضابط: استخدام الاستعلامات المعاملية (Parameterized Queries) وفحص المدخلات.' },
  { id: 'lib-d7', title: 'مشاركة نسخ بيانات قديمة عبر ذاكرة USB غير محمية', category: 'data', likelihood: 3, impact: 3, response: 'avoid', controlType: 'preventive', suggestedControl: 'كيّف السياسة: منع نقل البيانات الحساسة على وسائط USB أو إلزام التشفير الكامل.' },

  // شبكة (7)
  { id: 'lib-n1', title: 'اعتراض كلمات المرور على اتصال غير مشفر HTTP', category: 'network', likelihood: 4, impact: 4, response: 'reduce', controlType: 'preventive', suggestedControl: 'كيّف الضابط: فرض HTTPS/TLS لجميع الصفحات مع إعادة توجيه تلقائي.' },
  { id: 'lib-n2', title: 'اختراق شبكة Wi-Fi بسبب كلمة مرور ضعيفة أو افتراضية', category: 'network', likelihood: 4, impact: 4, response: 'reduce', controlType: 'preventive', suggestedControl: 'كيّف الضابط: تفعيل WPA3/WPA2-AES بعبارة مرور قوية وفصل شبكة الضيوف.' },
  { id: 'lib-n3', title: 'توقف الخدمة بسبب هجوم حجب الخدمة (DDoS)', category: 'network', likelihood: 2, impact: 4, response: 'transfer', controlType: 'preventive', suggestedControl: 'كيّف الضابط: استخدام خدمة حماية وتحديد معدل الطلبات (Rate Limiting) عبر المزود.' },
  { id: 'lib-n4', title: 'فتح منافذ غير ضرورية على الموجّه أو الخادم', category: 'network', likelihood: 3, impact: 4, response: 'reduce', controlType: 'detective', suggestedControl: 'كيّف الضابط: إغلاق المنافذ غير المستخدمة في جدار الحماية وإجراء فحص دوري.' },
  { id: 'lib-n5', title: 'انقطاع خط الإنترنت الرئيسي أثناء العمل أو الاختبار', category: 'network', likelihood: 3, impact: 3, response: 'reduce', controlType: 'corrective', suggestedControl: 'كيّف الضابط: توفير خط اتصال احتياطي أو وضع عمل محلي مؤقت.' },
  { id: 'lib-n6', title: 'التنصت على الشبكة الداخلية عبر جهاز غير مصرح به', category: 'network', likelihood: 2, impact: 4, response: 'reduce', controlType: 'detective', suggestedControl: 'كيّف الضابط: عزل الشبكات (VLAN) وتعطيل المنافذ الجدارية غير المستخدمة.' },
  { id: 'lib-n7', title: 'تأخر اكتشاف تسلل لعدم تفعيل سجلات الشبكة', category: 'network', likelihood: 3, impact: 4, response: 'reduce', controlType: 'detective', suggestedControl: 'كيّف الضابط: حفظ سجلات جدار الحماية ومراجعتها وتفعيل التنبيهات التلقائية.' },

  // أجهزة (7)
  { id: 'lib-h1', title: 'تلف القرص الصلب في الخادم أو جهاز المختبر', category: 'hardware', likelihood: 3, impact: 4, response: 'reduce', controlType: 'corrective', suggestedControl: 'كيّف الضابط: استخدام مصفوفة RAID مع نسخ احتياطي خارجي ومراقبة حالة الأقراص.' },
  { id: 'lib-h2', title: 'انقطاع مفاجئ للكهرباء يتلف البيانات أو الأجهزة', category: 'hardware', likelihood: 3, impact: 3, response: 'reduce', controlType: 'preventive', suggestedControl: 'كيّف الضابط: تركيب مزوّد طاقة احتياطي (UPS) ومنظمات جهد للخوادم.' },
  { id: 'lib-h3', title: 'سرقة حاسوب محمول يحتوي على ملفات عمل', category: 'hardware', likelihood: 2, impact: 4, response: 'reduce', controlType: 'preventive', suggestedControl: 'كيّف الضابط: تفعيل تشفير القرص الكامل وقفل الشاشة وإمكانية المسح عن بعد.' },
  { id: 'lib-h4', title: 'ارتفاع حرارة غرفة الخوادم وتوقف الأجهزة', category: 'hardware', likelihood: 2, impact: 4, response: 'reduce', controlType: 'detective', suggestedControl: 'كيّف الضابط: صيانة التبريد وتركيب حساس حرارة يرسل تنبيها مبكرا.' },
  { id: 'lib-h5', title: 'توقف أنظمة قديمة لا تتلقى تحديثات أمنية', category: 'hardware', likelihood: 4, impact: 4, response: 'avoid', controlType: 'preventive', suggestedControl: 'كيّف الضابط: وضع خطة ترقية للأجهزة والأنظمة المنتهية الدعم أو عزلها عن الإنترنت.' },
  { id: 'lib-h6', title: 'تلف معدات المختبر بسبب السوائل أو سوء الاستخدام', category: 'hardware', likelihood: 3, impact: 3, response: 'reduce', controlType: 'preventive', suggestedControl: 'كيّف الضابط: تطبيق لائحة إرشادات واضحة في المختبر ومنع المشروبات قرب الأجهزة.' },
  { id: 'lib-h7', title: 'توصيل وسائط USB مجهولة تنقل برمجيات ضارة', category: 'hardware', likelihood: 4, impact: 4, response: 'reduce', controlType: 'preventive', suggestedControl: 'كيّف الضابط: تعطيل التشغيل التلقائي وفحص الوسائط بمضاد فيروسات محدث.' },

  // أشخاص (7)
  { id: 'lib-p1', title: 'وقوع موظف أو طالب ضحية رسالة تصيّد احتيالي', category: 'people', likelihood: 4, impact: 4, response: 'reduce', controlType: 'preventive', suggestedControl: 'كيّف الضابط: تدريب دوري على كشف التصيّد وتفعيل التحقق بخطوتين (2FA).' },
  { id: 'lib-p2', title: 'استخدام كلمات مرور ضعيفة أو مكررة بين عدة حسابات', category: 'people', likelihood: 5, impact: 4, response: 'reduce', controlType: 'preventive', suggestedControl: 'كيّف الضابط: فرض سياسة طول لا يقل عن 12 حرفا وتشجيع مدير كلمات المرور.' },
  { id: 'lib-p3', title: 'منح صلاحيات مدير للجميع دون حاجة (غياب الحد الأدنى)', category: 'people', likelihood: 3, impact: 5, response: 'reduce', controlType: 'preventive', suggestedControl: 'كيّف الضابط: تطبيق مبدأ أقل صلاحية (Least Privilege) وفصل حسابات الإدارة.' },
  { id: 'lib-p4', title: 'ترك الأجهزة مفتوحة دون قفل الشاشة في المختبر', category: 'people', likelihood: 4, impact: 3, response: 'reduce', controlType: 'preventive', suggestedControl: 'كيّف الضابط: تفعيل القفل التلقائي بعد 3 دقائق وتسجيل الخروج عند المغادرة.' },
  { id: 'lib-p5', title: 'مغادرة عضو أساسي في الفريق دون توثيق عمله', category: 'people', likelihood: 3, impact: 4, response: 'reduce', controlType: 'corrective', suggestedControl: 'كيّف الضابط: توثيق الشيفرة والإعدادات أسبوعيا ومشاركة المهام بين عضوين.' },
  { id: 'lib-p6', title: 'إفشاء معلومات حساسة عبر الهندسة الاجتماعية بالهاتف', category: 'people', likelihood: 3, impact: 4, response: 'reduce', controlType: 'preventive', suggestedControl: 'كيّف الضابط: وضع إجراء تحقق من الهوية قبل الإفصاح عن أي بيانات أو إعادة تعيين حساب.' },
  { id: 'lib-p7', title: 'استمرار صلاحيات حساب مستخدم غادر المؤسسة', category: 'people', likelihood: 3, impact: 4, response: 'reduce', controlType: 'detective', suggestedControl: 'كيّف الضابط: مراجعة قائمة الحسابات شهريا وإلغاء الصلاحيات فور انتهاء العلاقة.' },

  // مشروع (7)
  { id: 'lib-m1', title: 'زحف النطاق (Scope Creep) بإضافة ميزات غير مخططة', category: 'project', likelihood: 4, impact: 4, response: 'reduce', controlType: 'preventive', suggestedControl: 'كيّف الضابط: توثيق متطلبات المشروع واعتماد طلب تغيير مكتوب لأي إضافة.' },
  { id: 'lib-m2', title: 'تأخر التسليم بسبب تقدير غير واقعي للوقت', category: 'project', likelihood: 4, impact: 4, response: 'reduce', controlType: 'detective', suggestedControl: 'كيّف الضابط: تقسيم العمل إلى مراحل أسبوعية وإضافة هامش زمني للمراجعة والاختبار.' },
  { id: 'lib-m3', title: 'تجاوز الميزانية المخصصة للأدوات أو الاستضافة', category: 'project', likelihood: 3, impact: 3, response: 'reduce', controlType: 'detective', suggestedControl: 'كيّف الضابط: متابعة التكاليف شهريا وتحديد سقف إنفاق مسبق مع بدائل مجانية.' },
  { id: 'lib-m4', title: 'تأخر اختبار النظام حتى اليوم الأخير قبل التسليم', category: 'project', likelihood: 4, impact: 4, response: 'reduce', controlType: 'preventive', suggestedControl: 'كيّف الضابط: إعداد خطة اختبار مبكرة وتنفيذ اختبار لكل وحدة فور إكمالها.' },
  { id: 'lib-m5', title: 'اعتماد المشروع على مكتبة أو خدمة خارجية توقفت فجأة', category: 'project', likelihood: 2, impact: 4, response: 'reduce', controlType: 'corrective', suggestedControl: 'كيّف الضابط: اختيار أدوات مستقرة وتوثيق بديل جاهز وتثبيت أرقام الإصدارات.' },
  { id: 'lib-m6', title: 'سوء التواصل مع صاحب المشروع حول متطلبات الواجهة', category: 'project', likelihood: 3, impact: 3, response: 'reduce', controlType: 'preventive', suggestedControl: 'كيّف الضابط: عرض نماذج أولية (Wireframes) مبكرا وأخذ ملاحظات مكتوبة.' },
  { id: 'lib-m7', title: 'ضعف توثيق خطوات التشغيل والصيانة بعد الإطلاق', category: 'project', likelihood: 3, impact: 3, response: 'reduce', controlType: 'preventive', suggestedControl: 'كيّف الضابط: تخصيص مهمة مستقلة في الجدول لكتابة دليل المستخدم والتوثيق الفني.' },

  // قانون وخصوصية (7)
  { id: 'lib-l1', title: 'جمع بيانات شخصية للطلبة دون موافقة واضحة من أولياء الأمور', category: 'legal', likelihood: 3, impact: 5, response: 'avoid', controlType: 'preventive', suggestedControl: 'كيّف الضابط: جمع الحد الأدنى الضروري فقط وتوفير إشعار خصوصية وموافقة صريحة.' },
  { id: 'lib-l2', title: 'استخدام صور أو برمجيات محمية بحقوق النشر دون ترخيص', category: 'legal', likelihood: 4, impact: 4, response: 'avoid', controlType: 'preventive', suggestedControl: 'كيّف الضابط: استخدام موارد مرخصة مفتوحة المصدر مع توثيق المصادر في قائمة المراجع.' },
  { id: 'lib-l3', title: 'الاحتفاظ بالبيانات الشخصية لمدة أطول من الحاجة الفعلية', category: 'legal', likelihood: 3, impact: 3, response: 'reduce', controlType: 'preventive', suggestedControl: 'كيّف الضابط: تحديد سياسة احتفاظ وحذف آمن للبيانات بعد انتهاء الغرض منها.' },
  { id: 'lib-l4', title: 'عدم الإبلاغ عن حادث تسرب بيانات وفق الإجراءات المعتمدة', category: 'legal', likelihood: 2, impact: 5, response: 'reduce', controlType: 'corrective', suggestedControl: 'كيّف الضابط: إعداد خطة استجابة للحوادث تحدد جهات الإبلاغ والمهل الزمنية.' },
  { id: 'lib-l5', title: 'تخزين أرقام بطاقات الدفع محليا بدل بوابة دفع معتمدة', category: 'legal', likelihood: 2, impact: 5, response: 'transfer', controlType: 'preventive', suggestedControl: 'كيّف الضابط: استخدام مزوّد دفع مرخّص وعدم تخزين بيانات البطاقات على خادمك أبدا.' },
  { id: 'lib-l6', title: 'غياب إمكانية تصحيح أو حذف بيانات المستخدم عند طلبه', category: 'legal', likelihood: 3, impact: 3, response: 'reduce', controlType: 'preventive', suggestedControl: 'كيّف الضابط: توفير صفحة إعدادات أو آلية رسمية لطلب تعديل البيانات وحذفها.' },
  { id: 'lib-l7', title: 'مشاركة بيانات المستخدمين مع طرف ثالث دون إعلامهم', category: 'legal', likelihood: 2, impact: 4, response: 'avoid', controlType: 'preventive', suggestedControl: 'كيّف الضابط: منع أي مشاركة غير مصرح بها ومراجعة سياسات الخصوصية لكل أداة مدمجة.' },
];

export const INITIAL_REGISTER: Risk[] = [
  {
    id: 'r-init-1',
    title: 'فقدان ملفات مشروع الطلبة لغياب النسخ الاحتياطي',
    category: 'data',
    likelihood: 4,
    impact: 5,
    response: 'reduce',
    control: 'نسخ احتياطي تلقائي يومي على قرص معزول + التحقق من الاستعادة شهريا',
    controlType: 'corrective',
    owner: 'مشرف المختبر',
    residualLikelihood: 2,
    residualImpact: 2,
  },
  {
    id: 'r-init-2',
    title: 'اختراق حساب إداري بكلمة مرور ضعيفة دون تحقق بخطوتين',
    category: 'people',
    likelihood: 4,
    impact: 4,
    response: 'reduce',
    control: 'فرض عبارة مرور من 14 حرفا + تفعيل تطبيق مصادقة 2FA للحسابات الإدارية',
    controlType: 'preventive',
    owner: 'مسؤول الأنظمة',
    residualLikelihood: 1,
    residualImpact: 4,
  },
  {
    id: 'r-init-3',
    title: 'انقطاع الكهرباء المفاجئ في غرفة الخوادم',
    category: 'hardware',
    likelihood: 3,
    impact: 4,
    response: 'reduce',
    control: 'تركيب مزوّد طاقة احتياطي UPS يتيح إغلاقا آمنا خلال 20 دقيقة',
    controlType: 'preventive',
    owner: 'فني الصيانة',
    residualLikelihood: 2,
    residualImpact: 2,
  },
  {
    id: 'r-init-4',
    title: 'تسرب بيانات الطلبة عبر شبكة Wi-Fi مفتوحة',
    category: 'network',
    likelihood: 3,
    impact: 5,
    response: 'reduce',
    control: 'تشفير WPA3 + فرض HTTPS + فصل شبكة الطلبة عن شبكة الإدارة بـ VLAN',
    controlType: 'preventive',
    owner: 'مهندس الشبكة',
    residualLikelihood: 1,
    residualImpact: 3,
  },
];

// ============================================================
// Three Scenarios for Guided Analysis
// ============================================================

export interface RiskScenario {
  id: string;
  title: string;
  context: string;
  assets: string[];
  candidateRisks: { id: string; text: string; keyRisk: boolean }[];
  modelAnalysis: {
    topRisks: string[];
    recommendedControls: string[];
    explanation: string;
  };
}

export const RISK_SCENARIOS: readonly RiskScenario[] = [
  {
    id: 'sc-shop',
    title: 'متجر إلكتروني صغير',
    context: 'متجر محلي يبيع مستلزمات مدرسية عبر الإنترنت، يستقبل 60 طلبا يوميا ويقبل الدفع الإلكتروني، ويديره صاحبه من حاسوب واحد دون فريق تقني متفرغ.',
    assets: ['موقع المتجر وسلة المشتريات', 'بيانات عناوين وهواتف الزبائن', 'عمليات الدفع الإلكتروني', 'قاعدة بيانات المخزون والطلبات'],
    candidateRisks: [
      { id: 'c1', text: 'تخزين بيانات بطاقات الزبائن محليا أو تسربها عبر ثغرة في الموقع', keyRisk: true },
      { id: 'c2', text: 'توقف الموقع في موسم العودة للمدارس بسبب الضغط أو عطل الاستضافة', keyRisk: true },
      { id: 'c3', text: 'اختراق لوحة تحكم المتجر بسبب كلمة مرور ضعيفة للمدير', keyRisk: true },
      { id: 'c4', text: 'تغير لون الشعار على الفواتير الورقية', keyRisk: false },
    ],
    modelAnalysis: {
      topRisks: [
        'سرقة بيانات الدفع أو عناوين الزبائن (حرج: احتمال 4 × أثر 5 = 20).',
        'اختراق لوحة التحكم بكلمة مرور ضعيفة (مرتفع: احتمال 4 × أثر 4 = 16).',
        'توقف الموقع أو فقدان قاعدة الطلبات في ذروة الموسم (مرتفع: احتمال 3 × أثر 4 = 12).',
      ],
      recommendedControls: [
        'نقل خطر الدفع (Transfer) باستخدام بوابة دفع مرخّصة وعدم تخزين البطاقات محليا أبدا.',
        'تفعيل HTTPS والتحقق بخطوتين (2FA) وتحديث نظام المتجر بانتظام (ضوابط وقائية).',
        'جدولة نسخ احتياطية يومية تلقائية للطلبات والمخزون مع اختبار الاستعادة (ضابط تصحيحي).',
      ],
      explanation: 'الأولوية القصوى لمتجر صغير هي حماية الدفع وبيانات العملاء وضمان توافر الموقع في مواسم الذروة دون تحميل المالك تعقيدا تقنيا يفوق قدرته.',
    },
  },
  {
    id: 'sc-lab',
    title: 'مختبر الحاسوب في المدرسة',
    context: 'مختبر يضم 28 حاسوبا يستخدمها طلبة الصفوف المختلفة يوميا، متصلة بشبكة المدرسة وطابعة مشتركة، وبعض الطلبة يحضرون مشاريعهم على ذاكرات USB.',
    assets: ['28 جهاز حاسوب وشبكة المختبر', 'ملفات مشاريع BTEC للطلبة', 'خادم المختبر وحسابات المعلمين', 'الشبكة اللاسلكية المدرسية'],
    candidateRisks: [
      { id: 'c1', text: 'انتقال برمجيات ضارة عبر ذاكرات USB وإصابة أجهزة المختبر', keyRisk: true },
      { id: 'c2', text: 'دخول طالب على ملفات زميله أو تعديل إعدادات النظام لصلاحيات غير مقيدة', keyRisk: true },
      { id: 'c3', text: 'فقدان ملفات مشاريع الطلبة عند تلف جهاز أو إعادة تهيئته', keyRisk: true },
      { id: 'c4', text: 'تأخر استلام الكتب الورقية في مكتبة المدرسة', keyRisk: false },
    ],
    modelAnalysis: {
      topRisks: [
        'انتشار البرمجيات الضارة عبر وسائط USB (حرج: احتمال 4 × أثر 4 = 16).',
        'تعديل النظام أو الاطلاع على ملفات الآخرين لغياب الحسابات المنفصلة (مرتفع: احتمال 4 × أثر 3 = 12).',
        'فقدان مشاريع الطلبة عند عطل القرص الصلب (مرتفع: احتمال 3 × أثر 4 = 12).',
      ],
      recommendedControls: [
        'إنشاء حساب قياسي محدود الصلاحيات لكل طالب ومنع تثبيت البرامج دون إذن المشرف (وقائي).',
        'تفعيل فحص مضاد الفيروسات تلقائيا لوسائط USB أو استبدالها بمجلد رفع مدرسي داخلي (وقائي/كاشف).',
        'تفعيل النسخ الاحتياطي الأسبوعي لمجلدات المشاريع على خادم منفصل (تصحيحي).',
      ],
      explanation: 'في بيئة متعددة المستخدمين مثل المختبر، يتركز الخطر في مشاركة الأجهزة ووسائط النقل وفصل الصلاحيات بين الطلبة والمعلمين.',
    },
  },
  {
    id: 'sc-app',
    title: 'تطبيق يجمع بيانات الطلبة',
    context: 'تطبيق هاتفي يطوره فريق طلابي لتسجيل الحضور والواجبات والتواصل مع أولياء الأمور، ويجمع الاسم الكامل والصف ورقم هاتف ولي الأمر وصورة شخصية.',
    assets: ['قاعدة بيانات الطلبة وأولياء الأمور', 'واجهات API بين التطبيق والخادم', 'حسابات المعلمين والمشرفين', 'سمعة المدرسة والامتثال للخصوصية'],
    candidateRisks: [
      { id: 'c1', text: 'جمع بيانات زائدة (مثل الصورة أو الموقع) دون موافقة واضحة من ولي الأمر', keyRisk: true },
      { id: 'c2', text: 'إرسال البيانات عبر API غير مشفر أو بدون تحقق من الصلاحيات (IDOR)', keyRisk: true },
      { id: 'c3', text: 'بقاء بيانات الطلبة المتخرجين محفوظة إلى الأبد دون سياسة حذف', keyRisk: true },
      { id: 'c4', text: 'اختلاف حجم الخط قليلا في شاشة حول التطبيق', keyRisk: false },
    ],
    modelAnalysis: {
      topRisks: [
        'تسرب بيانات قاصرين بسبب ضعف التحقق من الصلاحيات في API (حرج: احتمال 4 × أثر 5 = 20).',
        'مخالفة مبادئ الخصوصية بجمع بيانات غير لازمة دون موافقة ولي الأمر (مرتفع: احتمال 4 × أثر 4 = 16).',
        'الاحتفاظ غير المبرر بالبيانات بعد التخرج (متوسط-مرتفع: احتمال 3 × أثر 3 = 9).',
      ],
      recommendedControls: [
        'تطبيق مبدأ تقليل البيانات (Data Minimization): حذف الحقول غير الضرورية مثل الصورة إن لم تكن لازمة (تجنّب).',
        'فرض التشفير الكامل HTTPS والتحقق من صلاحية المستخدم على الخادم في كل طلب API (وقائي).',
        'إضافة إشعار خصوصية واضح وموافقة ولي الأمر وجدول حذف تلقائي في نهاية العام الدراسي (قانوني ووقائي).',
      ],
      explanation: 'بيانات الطلبة القاصرين حساسة جدا؛ لذا تتقدم حماية الخصوصية وتقليل البيانات والتحقق من الصلاحيات على أي ميزة إضافية.',
    },
  },
];

// ============================================================
// CIA Triad Trainer (12 Realistic Incidents)
// ============================================================

export interface CiaIncident {
  id: string;
  scenario: string;
  pillar: CiaPillar;
  explanation: string;
}

export const CIA_LABELS: Record<CiaPillar, { ar: string; en: string; short: string }> = {
  confidentiality: { ar: 'السرية', en: 'Confidentiality', short: 'منع اطلاع غير المصرح لهم على المعلومات.' },
  integrity: { ar: 'السلامة', en: 'Integrity', short: 'ضمان دقة البيانات وعدم تعديلها دون تصريح.' },
  availability: { ar: 'التوافر', en: 'Availability', short: 'ضمان بقاء الأنظمة والبيانات متاحة عند الحاجة.' },
};

export const CIA_INCIDENTS: readonly CiaIncident[] = [
  { id: 'cia-1', scenario: 'استطاع شخص غير مصرح له تنزيل جدول أسماء وعناوين طلبة المدرسة من مجلد عام.', pillar: 'confidentiality', explanation: 'انكشف محتوى بيانات خاصة لأشخاص غير مخوّلين؛ هذا خرق مباشر للسرية (Confidentiality).' },
  { id: 'cia-2', scenario: 'تعطلت بوابة الاختبارات الإلكترونية بالكامل لمدة 4 ساعات بسبب هجوم إغراق بالطلبات (DDoS).', pillar: 'availability', explanation: 'تعذر على الطلبة الوصول إلى الخدمة وقت الحاجة؛ المتضرر الرئيسي هو التوافر (Availability).' },
  { id: 'cia-3', scenario: 'تمكن مهاجم من تغيير علامات أحد الطلبة داخل قاعدة البيانات دون علم الإدارة.', pillar: 'integrity', explanation: 'تم التلاعب بدقة البيانات وصحتها دون إذن؛ هذا اعتداء على السلامة (Integrity).' },
  { id: 'cia-4', scenario: 'أرسل موظف بالخطأ ملف رواتب العاملين إلى قائمة بريدية عامة بدلا من المدير المالي.', pillar: 'confidentiality', explanation: 'إفشاء معلومات حساسة لأشخاص غير مصرح لهم يمس ركن السرية.' },
  { id: 'cia-5', scenario: 'انقطع التيار الكهربائي عن غرفة الخوادم ولم يعمل المولد الاحتياطي فتوقف النظام المحاسبي يوما كاملا.', pillar: 'availability', explanation: 'توقف النظام عن العمل ومنع المستخدمين من الاستفادة منه يضرب التوافر.' },
  { id: 'cia-6', scenario: 'أثناء نقل ملف برنامج عبر الشبكة، قام وسيط بتعديل سطر برمجي خبيث داخل الملف قبل وصوله.', pillar: 'integrity', explanation: 'تغيير محتوى الملف أثناء النقل يفقده موثوقيته ودقته؛ هذا خرق للسلامة (ولهذا نستخدم SHA-256).' },
  { id: 'cia-7', scenario: 'سرق أحدهم هاتفا غير مشفر يحتوي على صور وثائق رسمية سرية للمشروع.', pillar: 'confidentiality', explanation: 'وصول جهة غير مخوّلة إلى مستندات سرية يخرق السرية.' },
  { id: 'cia-8', scenario: 'تسبب خطأ برمجي في استبدال أسعار المنتجات في المتجر بقيم خاطئة (0.01 دينار بدل 10 دنانير).', pillar: 'integrity', explanation: 'فساد صحة القيم المخزنة في قاعدة البيانات يمس السلامة حتى لو كان الخطأ غير متعمد.' },
  { id: 'cia-9', scenario: 'تلف القرص الصلب الرئيسي لخادم المختبر ولم توجد نسخة احتياطية جاهزة، فتوقفت الحصص العملية.', pillar: 'availability', explanation: 'فقدان القدرة على الوصول للأنظمة والملفات يعطل التوافر.' },
  { id: 'cia-10', scenario: 'شاهد زائر شاشة موظف الاستقبال المفتوحة فقرأ الأرقام الوطنية وأرقام هواتف المراجعين.', pillar: 'confidentiality', explanation: 'التلصص البصري (Shoulder Surfing) على بيانات شخصية يكشف معلومات خاصة ويخرق السرية.' },
  { id: 'cia-11', scenario: 'تعرّض ملف سجل الحضور لتعديل يدوي غير مصرح به لحذف غيابات متكررة.', pillar: 'integrity', explanation: 'تزوير أو تغيير السجلات الرسمية يضرب مصداقية البيانات أي السلامة.' },
  { id: 'cia-12', scenario: 'أدت برمجية فدية إلى قفل جميع ملفات المستشفى ومنع الأطباء من فتح سجلات المرضى.', pillar: 'availability', explanation: 'الأثر الفوري لقفل الأنظمة ومنع الوصول إليها هو شل التوافر (وقد يتبعه خرق سرية إذا سُرّبت البيانات).' },
];
