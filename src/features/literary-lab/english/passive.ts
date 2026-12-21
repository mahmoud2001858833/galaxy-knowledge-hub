/**
 * Pure Active-to-Passive Voice transformation engine and curated semantic scenarios.
 * No React imports, no path aliases.
 */

import { resolveVerb, type VerbEntry } from './verbs.ts';

export type PassiveTense =
  | 'present-simple'
  | 'past-simple'
  | 'present-continuous'
  | 'past-continuous'
  | 'present-perfect'
  | 'past-perfect'
  | 'future-simple'
  | 'can'
  | 'must'
  | 'should';

export interface PassiveTenseMeta {
  id: PassiveTense;
  en: string;
  ar: string;
  formulaActive: string;
  formulaPassive: string;
  beRuleAr: string;
}

export const PASSIVE_TENSES: readonly PassiveTenseMeta[] = [
  {
    id: 'present-simple',
    en: 'Present Simple',
    ar: 'المضارع البسيط',
    formulaActive: 'Subject + V1(s/es) + Object',
    formulaPassive: 'Object + am / is / are + V3 (+ by Subject)',
    beRuleAr: 'نستخدم am / is / are حسب الفاعل الجديد (المفرد أو الجمع).',
  },
  {
    id: 'past-simple',
    en: 'Past Simple',
    ar: 'الماضي البسيط',
    formulaActive: 'Subject + V2 + Object',
    formulaPassive: 'Object + was / were + V3 (+ by Subject)',
    beRuleAr: 'نستخدم was للمفرد (و I) و were للجمع.',
  },
  {
    id: 'present-continuous',
    en: 'Present Continuous',
    ar: 'المضارع المستمر',
    formulaActive: 'Subject + am/is/are + V-ing + Object',
    formulaPassive: 'Object + am / is / are + being + V3 (+ by Subject)',
    beRuleAr: 'نضيف كلمة being بعد am / is / are للحفاظ على معنى الاستمرار.',
  },
  {
    id: 'past-continuous',
    en: 'Past Continuous',
    ar: 'الماضي المستمر',
    formulaActive: 'Subject + was/were + V-ing + Object',
    formulaPassive: 'Object + was / were + being + V3 (+ by Subject)',
    beRuleAr: 'نضيف كلمة being بعد was / were للحفاظ على الاستمرار في الماضي.',
  },
  {
    id: 'present-perfect',
    en: 'Present Perfect',
    ar: 'المضارع التام',
    formulaActive: 'Subject + have/has + V3 + Object',
    formulaPassive: 'Object + have / has + been + V3 (+ by Subject)',
    beRuleAr: 'نستخدم has been للمفرد و have been للجمع قبل التصريف الثالث.',
  },
  {
    id: 'past-perfect',
    en: 'Past Perfect',
    ar: 'الماضي التام',
    formulaActive: 'Subject + had + V3 + Object',
    formulaPassive: 'Object + had + been + V3 (+ by Subject)',
    beRuleAr: 'نستخدم had been مع جميع الفواعل مفرداً وجمعاً.',
  },
  {
    id: 'future-simple',
    en: 'Future Simple',
    ar: 'المستقبل البسيط',
    formulaActive: 'Subject + will + V1 + Object',
    formulaPassive: 'Object + will + be + V3 (+ by Subject)',
    beRuleAr: 'نضع will be قبل التصريف الثالث مع جميع الفواعل.',
  },
  {
    id: 'can',
    en: 'Modal (can)',
    ar: 'فعل ناقص (can)',
    formulaActive: 'Subject + can + V1 + Object',
    formulaPassive: 'Object + can + be + V3 (+ by Subject)',
    beRuleAr: 'بعد الفعل الناقص can نضع be المجرّدة ثم التصريف الثالث (V3).',
  },
  {
    id: 'must',
    en: 'Modal (must)',
    ar: 'فعل ناقص (must)',
    formulaActive: 'Subject + must + V1 + Object',
    formulaPassive: 'Object + must + be + V3 (+ by Subject)',
    beRuleAr: 'بعد الفعل الناقص must نضع be المجرّدة ثم التصريف الثالث (V3).',
  },
  {
    id: 'should',
    en: 'Modal (should)',
    ar: 'فعل ناقص (should)',
    formulaActive: 'Subject + should + V1 + Object',
    formulaPassive: 'Object + should + be + V3 (+ by Subject)',
    beRuleAr: 'بعد الفعل الناقص should نضع be المجرّدة ثم التصريف الثالث (V3).',
  },
];

export interface CuratedOption {
  en: string;
  ar: string;
}

export interface PassiveScenario {
  verb: string;
  verbAr: string;
  subjects: CuratedOption[];
  objects: CuratedOption[];
}

export const PASSIVE_SCENARIOS: readonly PassiveScenario[] = [
  {
    verb: 'write',
    verbAr: 'يكتب',
    subjects: [
      { en: 'The teacher', ar: 'المعلّم' },
      { en: 'Layla', ar: 'ليلى' },
      { en: 'The students', ar: 'الطلبة' },
      { en: 'She', ar: 'هي' },
    ],
    objects: [
      { en: 'the lesson', ar: 'الدرس (مفرد)' },
      { en: 'the letters', ar: 'الرسائل (جمع)' },
      { en: 'a story', ar: 'قصة (مفرد)' },
      { en: 'the reports', ar: 'التقارير (جمع)' },
    ],
  },
  {
    verb: 'build',
    verbAr: 'يبني',
    subjects: [
      { en: 'The engineers', ar: 'المهندسون' },
      { en: 'The company', ar: 'الشركة' },
      { en: 'The workers', ar: 'العمّال' },
    ],
    objects: [
      { en: 'a new bridge', ar: 'جسر جديد (مفرد)' },
      { en: 'the houses', ar: 'المنازل (جمع)' },
      { en: 'the school', ar: 'المدرسة (مفرد)' },
      { en: 'the roads', ar: 'الطرق (جمع)' },
    ],
  },
  {
    verb: 'cook',
    verbAr: 'يطبخ',
    subjects: [
      { en: 'My mother', ar: 'والدتي' },
      { en: 'The chef', ar: 'الطاهي' },
      { en: 'They', ar: 'هم' },
    ],
    objects: [
      { en: 'Mansaf', ar: 'المنسف (مفرد)' },
      { en: 'the dinner', ar: 'العشاء (مفرد)' },
      { en: 'the meals', ar: 'الوجبات (جمع)' },
      { en: 'the soup', ar: 'الحساء (مفرد)' },
    ],
  },
  {
    verb: 'read',
    verbAr: 'يقرأ',
    subjects: [
      { en: 'The student', ar: 'الطالب' },
      { en: 'Sara', ar: 'سارة' },
      { en: 'The children', ar: 'الأطفال' },
    ],
    objects: [
      { en: 'the book', ar: 'الكتاب (مفرد)' },
      { en: 'the poems', ar: 'القصائد (جمع)' },
      { en: 'the article', ar: 'المقال (مفرد)' },
      { en: 'the instructions', ar: 'التعليمات (جمع)' },
    ],
  },
  {
    verb: 'clean',
    verbAr: 'ينظّف',
    subjects: [
      { en: 'The students', ar: 'الطلبة' },
      { en: 'Ahmad', ar: 'أحمد' },
      { en: 'We', ar: 'نحن' },
    ],
    objects: [
      { en: 'the classroom', ar: 'الغرفة الصفية (مفرد)' },
      { en: 'the parks', ar: 'الحدائق (جمع)' },
      { en: 'the laboratory', ar: 'المختبر (مفرد)' },
      { en: 'the windows', ar: 'النوافذ (جمع)' },
    ],
  },
  {
    verb: 'repair',
    verbAr: 'يصلح',
    subjects: [
      { en: 'The mechanic', ar: 'الميكانيكي' },
      { en: 'The technicians', ar: 'الفنّيون' },
      { en: 'My father', ar: 'والدي' },
    ],
    objects: [
      { en: 'the car', ar: 'السيارة (مفرد)' },
      { en: 'the computers', ar: 'الحواسيب (جمع)' },
      { en: 'the bicycle', ar: 'الدراجة (مفرد)' },
      { en: 'the machines', ar: 'الآلات (جمع)' },
    ],
  },
  {
    verb: 'paint',
    verbAr: 'يرسم / يدهن',
    subjects: [
      { en: 'The artist', ar: 'الفنّان' },
      { en: 'The students', ar: 'الطلبة' },
      { en: 'Nour', ar: 'نور' },
    ],
    objects: [
      { en: 'the mural', ar: 'الجدارية (مفرد)' },
      { en: 'the walls', ar: 'الجدران (جمع)' },
      { en: 'the portrait', ar: 'اللوحة (مفرد)' },
      { en: 'the pictures', ar: 'الصور (جمع)' },
    ],
  },
  {
    verb: 'send',
    verbAr: 'يرسل',
    subjects: [
      { en: 'The principal', ar: 'المدير' },
      { en: 'The office', ar: 'المكتب' },
      { en: 'They', ar: 'هم' },
    ],
    objects: [
      { en: 'the email', ar: 'البريد الإلكتروني (مفرد)' },
      { en: 'the invitations', ar: 'الدعوات (جمع)' },
      { en: 'the message', ar: 'الرسالة (مفرد)' },
      { en: 'the certificates', ar: 'الشهادات (جمع)' },
    ],
  },
  {
    verb: 'make',
    verbAr: 'يصنع',
    subjects: [
      { en: 'The factory', ar: 'المصنع' },
      { en: 'The craftsmen', ar: 'الحرفيّون' },
      { en: 'She', ar: 'هي' },
    ],
    objects: [
      { en: 'the furniture', ar: 'الأثاث (مفرد)' },
      { en: 'the cakes', ar: 'الكعكات (جمع)' },
      { en: 'the decision', ar: 'القرار (مفرد)' },
      { en: 'the rugs', ar: 'السجّاد (جمع)' },
    ],
  },
  {
    verb: 'teach',
    verbAr: 'يدرّس',
    subjects: [
      { en: 'Mr. Rami', ar: 'الأستاذ رامي' },
      { en: 'The teachers', ar: 'المعلّمون' },
      { en: 'He', ar: 'هو' },
    ],
    objects: [
      { en: 'English', ar: 'اللغة الإنجليزية (مفرد)' },
      { en: 'the science lessons', ar: 'دروس العلوم (جمع)' },
      { en: 'the grammar rules', ar: 'قواعد اللغة (جمع)' },
      { en: 'mathematics', ar: 'الرياضيات (مفرد)' },
    ],
  },
  {
    verb: 'plant',
    verbAr: 'يزرع',
    subjects: [
      { en: 'The farmers', ar: 'المزارعون' },
      { en: 'The volunteers', ar: 'المتطوّعون' },
      { en: 'We', ar: 'نحن' },
    ],
    objects: [
      { en: 'olive trees', ar: 'أشجار الزيتون (جمع)' },
      { en: 'the garden', ar: 'الحديقة (مفرد)' },
      { en: 'the flowers', ar: 'الأزهار (جمع)' },
      { en: 'the wheat', ar: 'القمح (مفرد)' },
    ],
  },
  {
    verb: 'speak',
    verbAr: 'يتحدث',
    subjects: [
      { en: 'People in Jordan', ar: 'الناس في الأردن' },
      { en: 'The students', ar: 'الطلبة' },
      { en: 'Tourists', ar: 'السيّاح' },
    ],
    objects: [
      { en: 'Arabic', ar: 'العربية (مفرد)' },
      { en: 'English', ar: 'الإنجليزية (مفرد)' },
      { en: 'two languages', ar: 'لغتان (جمع)' },
      { en: 'foreign languages', ar: 'لغات أجنبية (جمع)' },
    ],
  },
];

export interface PassiveInput {
  subject: string;
  verb: VerbEntry | string;
  object: string;
  tense: PassiveTense | string;
}

export interface PassiveStep {
  step: number;
  titleAr: string;
  detailAr: string;
  preview: string;
  highlight: 'object' | 'be' | 'pp' | 'agent';
}

export interface PassiveResult {
  active: string;
  passive: string;
  passiveWithoutAgent: string;
  tense: PassiveTense;
  activeParts: {
    subject: string;
    verbPhrase: string;
    object: string;
  };
  passiveParts: {
    newSubject: string;
    beAux: string;
    pastParticiple: string;
    agent: string;
  };
  steps: PassiveStep[];
  formulaActive: string;
  formulaPassive: string;
}

type AgreementPerson = '1sg' | '3sg' | 'plural';

const IRREGULAR_PLURALS = new Set([
  'people',
  'children',
  'men',
  'women',
  'craftsmen',
  'policemen',
  'firemen',
  'teeth',
  'feet',
  'mice',
  'geese',
  'police',
]);

const SINGULAR_S_WORDS = new Set([
  'news',
  'mathematics',
  'maths',
  'physics',
  'economics',
  'statistics',
  'gymnastics',
  'bus',
  'class',
  'glass',
  'dress',
  'grass',
  'boss',
  'chess',
  'campus',
  'virus',
  'cactus',
  'tennis',
  'success',
  'progress',
  'business',
  'address',
  'princess',
  'witness',
  'happiness',
  'darkness',
  'series',
  'species',
]);

const SUBJECT_TO_OBJECT_PRONOUN: Record<string, string> = {
  i: 'me',
  you: 'you',
  he: 'him',
  she: 'her',
  it: 'it',
  we: 'us',
  they: 'them',
};

const OBJECT_TO_SUBJECT_PRONOUN: Record<string, string> = {
  me: 'I',
  you: 'You',
  him: 'He',
  her: 'She',
  it: 'It',
  us: 'We',
  them: 'They',
};

const LOWERCASE_DETERMINERS = new Set(['the', 'a', 'an', 'my', 'our', 'your', 'his', 'her', 'their', 'this', 'that', 'these', 'those', 'some', 'many', 'people', 'tourists', 'students']);

function detectAgreement(phrase: string): AgreementPerson {
  const clean = phrase.trim();
  const lower = clean.toLowerCase();
  if (lower === 'i') return '1sg';
  if (lower === 'you' || lower === 'we' || lower === 'they') return 'plural';
  if (lower === 'he' || lower === 'she' || lower === 'it') return '3sg';
  if (/\band\b/i.test(lower)) return 'plural';

  // Inspect head noun phrase before any prepositional phrase (e.g. "People in Jordan" -> "People")
  const head = lower.split(/\b(?:in|of|on|at|from|with|by|for)\b/)[0].trim();
  const words = head.split(/\s+/).filter(Boolean);
  const lastWord = (words[words.length - 1] ?? '').replace(/[^a-z]/g, '');

  if (!lastWord) return '3sg';
  if (IRREGULAR_PLURALS.has(lastWord)) return 'plural';
  if (SINGULAR_S_WORDS.has(lastWord)) return '3sg';
  if (lastWord.endsWith('s') && !lastWord.endsWith('ss') && !lastWord.endsWith('us') && !lastWord.endsWith('is')) {
    return 'plural';
  }
  return '3sg';
}

function capFirst(text: string): string {
  const s = text.trim();
  return s ? s[0].toUpperCase() + s.slice(1) : s;
}

function objectToNewSubject(obj: string): string {
  const trimmed = obj.trim();
  const mapped = OBJECT_TO_SUBJECT_PRONOUN[trimmed.toLowerCase()];
  if (mapped) return mapped;
  return capFirst(trimmed);
}

function subjectToAgentPhrase(subj: string): string {
  const trimmed = subj.trim();
  const lower = trimmed.toLowerCase();
  if (SUBJECT_TO_OBJECT_PRONOUN[lower]) {
    return SUBJECT_TO_OBJECT_PRONOUN[lower];
  }
  const firstWord = trimmed.split(/\s+/)[0].toLowerCase();
  if (LOWERCASE_DETERMINERS.has(firstWord)) {
    return trimmed[0].toLowerCase() + trimmed.slice(1);
  }
  return trimmed;
}

export function normalizePassiveTense(raw: string): PassiveTense {
  const slug = raw
    .trim()
    .replace(/([a-z])([A-Z])/g, '$1-$2')
    .toLowerCase()
    .replace(/[\s_]+/g, '-');
  if (slug === 'modal-can' || slug === 'can') return 'can';
  if (slug === 'modal-must' || slug === 'must') return 'must';
  if (slug === 'modal-should' || slug === 'should') return 'should';
  if (slug === 'future') return 'future-simple';
  const found = PASSIVE_TENSES.find((t) => t.id === slug);
  return found ? found.id : 'present-simple';
}

function activeVerbPhrase(v: VerbEntry, person: AgreementPerson, tense: PassiveTense): string {
  const bePres = person === '1sg' ? 'am' : person === '3sg' ? 'is' : 'are';
  const bePast = person === 'plural' ? 'were' : 'was';
  const havePres = person === '3sg' ? 'has' : 'have';

  switch (tense) {
    case 'present-simple':
      return person === '3sg' ? v.s : v.base;
    case 'past-simple':
      return v.past;
    case 'present-continuous':
      return `${bePres} ${v.ing}`;
    case 'past-continuous':
      return `${bePast} ${v.ing}`;
    case 'present-perfect':
      return `${havePres} ${v.pp}`;
    case 'past-perfect':
      return `had ${v.pp}`;
    case 'future-simple':
      return `will ${v.base}`;
    case 'can':
      return `can ${v.base}`;
    case 'must':
      return `must ${v.base}`;
    case 'should':
      return `should ${v.base}`;
  }
}

function passiveBeAux(person: AgreementPerson, tense: PassiveTense): string {
  const bePres = person === '1sg' ? 'am' : person === '3sg' ? 'is' : 'are';
  const bePast = person === 'plural' ? 'were' : 'was';
  const havePres = person === '3sg' ? 'has' : 'have';

  switch (tense) {
    case 'present-simple':
      return bePres;
    case 'past-simple':
      return bePast;
    case 'present-continuous':
      return `${bePres} being`;
    case 'past-continuous':
      return `${bePast} being`;
    case 'present-perfect':
      return `${havePres} been`;
    case 'past-perfect':
      return 'had been';
    case 'future-simple':
      return 'will be';
    case 'can':
      return 'can be';
    case 'must':
      return 'must be';
    case 'should':
      return 'should be';
  }
}

/**
 * Transform an active English clause into passive voice with numbered Arabic explanation steps.
 */
export function toPassive({ subject, verb, object, tense }: PassiveInput): PassiveResult {
  const v = resolveVerb(verb);
  const tid = normalizePassiveTense(tense);
  const meta = PASSIVE_TENSES.find((t) => t.id === tid) ?? PASSIVE_TENSES[0];

  const activeSubject = subject.trim().toLowerCase() === 'i' ? 'I' : capFirst(subject);
  const activeObject = object.trim();
  const subjPerson = detectAgreement(activeSubject);
  const verbPhrase = activeVerbPhrase(v, subjPerson, tid);
  const active = `${activeSubject} ${verbPhrase} ${activeObject}.`;

  const newSubject = objectToNewSubject(activeObject);
  const objPerson = detectAgreement(newSubject);
  const beAux = passiveBeAux(objPerson, tid);
  const pastParticiple = v.pp;
  const agent = `by ${subjectToAgentPhrase(activeSubject)}`;

  const passiveWithoutAgent = `${newSubject} ${beAux} ${pastParticiple}.`;
  const passive = `${newSubject} ${beAux} ${pastParticiple} ${agent}.`;

  const numberNoteAr =
    objPerson === 'plural'
      ? `لأن «${newSubject}» جمع`
      : objPerson === '1sg'
        ? 'مع الضمير «I»'
        : `لأن «${newSubject}» مفرد`;

  const steps: PassiveStep[] = [
    {
      step: 1,
      titleAr: 'ننقل المفعول به ليصبح الفاعل الجديد',
      detailAr: `نأخذ المفعول به من جملة المعلوم (${activeObject}) ونضعه في بداية جملة المجهول ليصبح «${newSubject}».`,
      preview: `${newSubject} ...`,
      highlight: 'object',
    },
    {
      step: 2,
      titleAr: `نضيف فعل الكينونة (be) في زمن ${meta.ar}`,
      detailAr: `نختار «${beAux}» ${numberNoteAr}؛ ${meta.beRuleAr}`,
      preview: `${newSubject} ${beAux} ...`,
      highlight: 'be',
    },
    {
      step: 3,
      titleAr: 'نحوّل الفعل الرئيسي إلى التصريف الثالث (V3)',
      detailAr: `التصريف الثالث للفعل (${v.base}) هو «${pastParticiple}»${v.irregular ? ' (فعل شاذ)' : ' (فعل منتظم)'}.`,
      preview: `${newSubject} ${beAux} ${pastParticiple}`,
      highlight: 'pp',
    },
    {
      step: 4,
      titleAr: 'نذكر الفاعل الأصلي مسبوقاً بـ by (اختياري)',
      detailAr: `نضع «${agent}» في نهاية الجملة إن كان ذكر الفاعل مهماً، ويمكن حذفه عندما يكون الفاعل غير مهم أو معروفاً من السياق.`,
      preview: passive,
      highlight: 'agent',
    },
  ];

  return {
    active,
    passive,
    passiveWithoutAgent,
    tense: tid,
    activeParts: {
      subject: activeSubject,
      verbPhrase,
      object: activeObject,
    },
    passiveParts: {
      newSubject,
      beAux,
      pastParticiple,
      agent,
    },
    steps,
    formulaActive: meta.formulaActive,
    formulaPassive: meta.formulaPassive,
  };
}
