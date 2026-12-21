/**
 * Pure English 12-tenses conjugation engine, metadata, and quiz generator.
 * No React imports, no path aliases.
 */

import { resolveVerb, type VerbEntry } from './verbs.ts';

export type Subject = 'I' | 'you' | 'he' | 'she' | 'it' | 'we' | 'they';
export type SentenceForm = 'affirmative' | 'negative' | 'question';
export type TimeGroup = 'past' | 'present' | 'future';
export type Aspect = 'simple' | 'continuous' | 'perfect' | 'perfect-continuous';

export type TenseId =
  | 'present-simple'
  | 'present-continuous'
  | 'present-perfect'
  | 'present-perfect-continuous'
  | 'past-simple'
  | 'past-continuous'
  | 'past-perfect'
  | 'past-perfect-continuous'
  | 'future-simple'
  | 'future-continuous'
  | 'future-perfect'
  | 'future-perfect-continuous';

export interface SubjectInfo {
  id: Subject;
  label: string;
  ar: string;
}

export const SUBJECTS: readonly SubjectInfo[] = [
  { id: 'I', label: 'I', ar: 'أنا' },
  { id: 'you', label: 'You', ar: 'أنتَ / أنتم' },
  { id: 'he', label: 'He', ar: 'هو' },
  { id: 'she', label: 'She', ar: 'هي' },
  { id: 'it', label: 'It', ar: 'هو / هي (لغير العاقل)' },
  { id: 'we', label: 'We', ar: 'نحن' },
  { id: 'they', label: 'They', ar: 'هم / هنّ' },
];

export interface TenseMeta {
  id: TenseId;
  en: string;
  ar: string;
  timeGroup: TimeGroup;
  aspect: Aspect;
  formulas: Record<SentenceForm, string>;
  usageAr: string;
  signals: string[];
  timelineSummaryAr: string;
}

export const TENSES: readonly TenseMeta[] = [
  {
    id: 'present-simple',
    en: 'Present Simple',
    ar: 'المضارع البسيط',
    timeGroup: 'present',
    aspect: 'simple',
    formulas: {
      affirmative: 'Subject + V1 (or V1+s/es with he/she/it)',
      negative: 'Subject + do / does + not + V1',
      question: 'Do / Does + subject + V1?',
    },
    usageAr: 'يُستخدم للتعبير عن العادات والروتين اليومي، والحقائق العلمية والعامة، والجداول الزمنية الثابتة.',
    signals: ['always', 'usually', 'often', 'sometimes', 'never', 'every day'],
    timelineSummaryAr: 'نقاط متكرّرة تمتد عبر الماضي والحاضر والمستقبل للدلالة على العادة أو الحقيقة الثابتة.',
  },
  {
    id: 'present-continuous',
    en: 'Present Continuous',
    ar: 'المضارع المستمر',
    timeGroup: 'present',
    aspect: 'continuous',
    formulas: {
      affirmative: 'Subject + am / is / are + V-ing',
      negative: 'Subject + am / is / are + not + V-ing',
      question: 'Am / Is / Are + subject + V-ing?',
    },
    usageAr: 'يُستخدم لوصف حدث يقع في لحظة الكلام الآن، أو موقف مؤقّت في الفترة الحالية، أو ترتيبات مستقبلية قريبة.',
    signals: ['now', 'at the moment', 'currently', 'look!', 'listen!', 'today'],
    timelineSummaryAr: 'قوس مستمر يحيط بلحظة «الآن» لبيان استمرار الحدث وقت الكلام.',
  },
  {
    id: 'present-perfect',
    en: 'Present Perfect',
    ar: 'المضارع التام',
    timeGroup: 'present',
    aspect: 'perfect',
    formulas: {
      affirmative: 'Subject + have / has + V3',
      negative: 'Subject + have / has + not + V3',
      question: 'Have / Has + subject + V3?',
    },
    usageAr: 'يُستخدم لحدث وقع في الماضي دون تحديد وقته، أو حدث انتهى للتو وله أثر ظاهر في الحاضر، أو خبرة حياتية.',
    signals: ['already', 'just', 'yet', 'ever', 'never', 'since', 'for', 'recently'],
    timelineSummaryAr: 'سهم يبدأ في الماضي ويتّصل مباشرةً بلحظة «الآن» للدلالة على الأثر الحاضر.',
  },
  {
    id: 'present-perfect-continuous',
    en: 'Present Perfect Continuous',
    ar: 'المضارع التام المستمر',
    timeGroup: 'present',
    aspect: 'perfect-continuous',
    formulas: {
      affirmative: 'Subject + have / has + been + V-ing',
      negative: 'Subject + have / has + not + been + V-ing',
      question: 'Have / Has + subject + been + V-ing?',
    },
    usageAr: 'يُستخدم لحدث بدأ في الماضي وما زال مستمراً حتى الآن، مع التركيز على طول المدة الزمنية.',
    signals: ['for', 'since', 'all day', 'all morning', 'how long', 'lately'],
    timelineSummaryAr: 'موجة مستمرة تنطلق من نقطة في الماضي وتمتد دون انقطاع حتى لحظة «الآن».',
  },
  {
    id: 'past-simple',
    en: 'Past Simple',
    ar: 'الماضي البسيط',
    timeGroup: 'past',
    aspect: 'simple',
    formulas: {
      affirmative: 'Subject + V2',
      negative: 'Subject + did + not + V1',
      question: 'Did + subject + V1?',
    },
    usageAr: 'يُستخدم لحدث بدأ وانتهى تماماً في وقت محدد في الماضي.',
    signals: ['yesterday', 'last week', 'ago', 'in 2020', 'once'],
    timelineSummaryAr: 'نقطة واحدة مكتملة في منطقة الماضي قبل لحظة «الآن».',
  },
  {
    id: 'past-continuous',
    en: 'Past Continuous',
    ar: 'الماضي المستمر',
    timeGroup: 'past',
    aspect: 'continuous',
    formulas: {
      affirmative: 'Subject + was / were + V-ing',
      negative: 'Subject + was / were + not + V-ing',
      question: 'Was / Were + subject + V-ing?',
    },
    usageAr: 'يُستخدم لوصف حدث كان مستمراً في وقت محدد بالماضي، أو حدث طويل قطعه حدث آخر قصير في الماضي البسيط.',
    signals: ['while', 'when', 'as', 'at 8 o\'clock yesterday', 'all evening'],
    timelineSummaryAr: 'شريط مستمر في الماضي يوضّح استغراق الحدث لمدة زمنية سابقة.',
  },
  {
    id: 'past-perfect',
    en: 'Past Perfect',
    ar: 'الماضي التام',
    timeGroup: 'past',
    aspect: 'perfect',
    formulas: {
      affirmative: 'Subject + had + V3',
      negative: 'Subject + had + not + V3',
      question: 'Had + subject + V3?',
    },
    usageAr: 'يُستخدم للتعبير عن الحدث الأقدم الذي تمّ واكتمل قبل وقوع حدث آخر في الماضي.',
    signals: ['before', 'after', 'by the time', 'already', 'until'],
    timelineSummaryAr: 'نقطتان في الماضي: الحدث الأول (الماضي التام) يسبق الحدث الثاني المرجعي.',
  },
  {
    id: 'past-perfect-continuous',
    en: 'Past Perfect Continuous',
    ar: 'الماضي التام المستمر',
    timeGroup: 'past',
    aspect: 'perfect-continuous',
    formulas: {
      affirmative: 'Subject + had + been + V-ing',
      negative: 'Subject + had + not + been + V-ing',
      question: 'Had + subject + been + V-ing?',
    },
    usageAr: 'يُستخدم لإبراز استمرار حدث لمدة زمنية في الماضي قبل أن يقطعه أو يليه حدث ماضٍ آخر.',
    signals: ['for', 'since', 'before', 'by the time', 'all day'],
    timelineSummaryAr: 'موجة مستمرة في الماضي تمتد حتى نقطة مرجعية أُخرى في الماضي.',
  },
  {
    id: 'future-simple',
    en: 'Future Simple',
    ar: 'المستقبل البسيط',
    timeGroup: 'future',
    aspect: 'simple',
    formulas: {
      affirmative: 'Subject + will + V1',
      negative: 'Subject + will + not + V1',
      question: 'Will + subject + V1?',
    },
    usageAr: 'يُستخدم للقرارات السريعة لحظة الكلام، والتوقعات، والوعود والعروض في المستقبل.',
    signals: ['tomorrow', 'next week', 'soon', 'in the future', 'probably'],
    timelineSummaryAr: 'نقطة واضحة تقع في منطقة المستقبل بعد لحظة «الآن».',
  },
  {
    id: 'future-continuous',
    en: 'Future Continuous',
    ar: 'المستقبل المستمر',
    timeGroup: 'future',
    aspect: 'continuous',
    formulas: {
      affirmative: 'Subject + will + be + V-ing',
      negative: 'Subject + will + not + be + V-ing',
      question: 'Will + subject + be + V-ing?',
    },
    usageAr: 'يُستخدم لوصف حدث سيكون مستمراً وجارياً في وقت محدد في المستقبل.',
    signals: ['at this time tomorrow', 'at 5 pm tomorrow', 'all next week'],
    timelineSummaryAr: 'شريط مستمر يمتد حول نقطة زمنية محددة في المستقبل.',
  },
  {
    id: 'future-perfect',
    en: 'Future Perfect',
    ar: 'المستقبل التام',
    timeGroup: 'future',
    aspect: 'perfect',
    formulas: {
      affirmative: 'Subject + will + have + V3',
      negative: 'Subject + will + not + have + V3',
      question: 'Will + subject + have + V3?',
    },
    usageAr: 'يُستخدم لحدث سيكون قد اكتمل تماماً قبل حلول موعد معيّن في المستقبل.',
    signals: ['by tomorrow', 'by next year', 'by the time', 'before'],
    timelineSummaryAr: 'فترة تنتهي وتكتمل قبل علامة موعد محدد في المستقبل.',
  },
  {
    id: 'future-perfect-continuous',
    en: 'Future Perfect Continuous',
    ar: 'المستقبل التام المستمر',
    timeGroup: 'future',
    aspect: 'perfect-continuous',
    formulas: {
      affirmative: 'Subject + will + have + been + V-ing',
      negative: 'Subject + will + not + have + been + V-ing',
      question: 'Will + subject + have + been + V-ing?',
    },
    usageAr: 'يُستخدم للتركيز على مدة استمرار حدث ما حتى لحظة محددة في المستقبل.',
    signals: ['for', 'by next month', 'by the end of the year'],
    timelineSummaryAr: 'موجة مستمرة تمتد نحو موعد مستقبلي محدد لإبراز طول المدة.',
  },
];

export interface SentencePart {
  text: string;
  role: 'subject' | 'auxiliary' | 'negation' | 'main' | 'punctuation';
}

export interface ConjugationResult {
  sentence: string;
  subject: Subject;
  auxiliary: string;
  mainVerb: string;
  parts: SentencePart[];
  tense: TenseId;
  form: SentenceForm;
}

function cap(word: string): string {
  return word ? word[0].toUpperCase() + word.slice(1) : word;
}

function normalizeSubject(raw: string): Subject {
  const lower = raw.trim().toLowerCase();
  if (lower === 'i') return 'I';
  if (lower === 'you' || lower === 'he' || lower === 'she' || lower === 'it' || lower === 'we' || lower === 'they') {
    return lower;
  }
  return 'I';
}

export function normalizeTense(raw: string): TenseId {
  const slug = raw
    .trim()
    .replace(/([a-z])([A-Z])/g, '$1-$2')
    .toLowerCase()
    .replace(/[\s_]+/g, '-');
  const match = TENSES.find((t) => t.id === slug);
  return match ? match.id : 'present-simple';
}

function buildResult(
  parts: SentencePart[],
  subject: Subject,
  tense: TenseId,
  form: SentenceForm,
): ConjugationResult {
  const tokens: string[] = [];
  for (const p of parts) {
    if (!p.text) continue;
    if (p.role === 'punctuation' && tokens.length > 0) {
      tokens[tokens.length - 1] += p.text;
    } else {
      tokens.push(p.text);
    }
  }
  const auxiliary = parts
    .filter((p) => p.role === 'auxiliary' || p.role === 'negation')
    .map((p) => p.text)
    .join(' ');
  const mainVerb = parts
    .filter((p) => p.role === 'main')
    .map((p) => p.text)
    .join(' ');

  return {
    sentence: tokens.join(' '),
    subject,
    auxiliary,
    mainVerb,
    parts,
    tense,
    form,
  };
}

/**
 * Conjugate any English verb for a given subject, tense (1 of 12), and form.
 * Supports passing either a VerbEntry object or a base verb string.
 */
export function conjugate(
  verb: VerbEntry | string,
  subject: Subject | string,
  tense: TenseId | string,
  form: SentenceForm = 'affirmative',
): ConjugationResult {
  const v = resolveVerb(verb);
  const subj = normalizeSubject(subject);
  const tid = normalizeTense(tense);
  const is3sg = subj === 'he' || subj === 'she' || subj === 'it';
  const subjStart = subj === 'I' ? 'I' : cap(subj);
  const subjMid = subj === 'I' ? 'I' : subj;

  const bePres = subj === 'I' ? 'am' : is3sg ? 'is' : 'are';
  const bePast = subj === 'I' || is3sg ? 'was' : 'were';
  const havePres = is3sg ? 'has' : 'have';
  const doPres = is3sg ? 'does' : 'do';

  const parts: SentencePart[] = [];
  const push = (text: string, role: SentencePart['role']) => {
    parts.push({ text, role });
  };

  if (tid === 'present-simple') {
    if (v.base === 'be') {
      if (form === 'affirmative') {
        push(subjStart, 'subject');
        push(bePres, 'main');
        push('.', 'punctuation');
      } else if (form === 'negative') {
        push(subjStart, 'subject');
        push(bePres, 'main');
        push('not', 'negation');
        push('.', 'punctuation');
      } else {
        push(cap(bePres), 'main');
        push(subjMid, 'subject');
        push('?', 'punctuation');
      }
    } else if (form === 'affirmative') {
      push(subjStart, 'subject');
      push(is3sg ? v.s : v.base, 'main');
      push('.', 'punctuation');
    } else if (form === 'negative') {
      push(subjStart, 'subject');
      push(doPres, 'auxiliary');
      push('not', 'negation');
      push(v.base, 'main');
      push('.', 'punctuation');
    } else {
      push(cap(doPres), 'auxiliary');
      push(subjMid, 'subject');
      push(v.base, 'main');
      push('?', 'punctuation');
    }
    return buildResult(parts, subj, tid, form);
  }

  if (tid === 'past-simple') {
    if (v.base === 'be') {
      if (form === 'affirmative') {
        push(subjStart, 'subject');
        push(bePast, 'main');
        push('.', 'punctuation');
      } else if (form === 'negative') {
        push(subjStart, 'subject');
        push(bePast, 'main');
        push('not', 'negation');
        push('.', 'punctuation');
      } else {
        push(cap(bePast), 'main');
        push(subjMid, 'subject');
        push('?', 'punctuation');
      }
    } else if (form === 'affirmative') {
      push(subjStart, 'subject');
      push(v.past, 'main');
      push('.', 'punctuation');
    } else if (form === 'negative') {
      push(subjStart, 'subject');
      push('did', 'auxiliary');
      push('not', 'negation');
      push(v.base, 'main');
      push('.', 'punctuation');
    } else {
      push('Did', 'auxiliary');
      push(subjMid, 'subject');
      push(v.base, 'main');
      push('?', 'punctuation');
    }
    return buildResult(parts, subj, tid, form);
  }

  // All remaining 10 tenses follow a uniform auxiliary-inversion pattern:
  // firstAux + [optional restAux] + mainForm
  let firstAux = '';
  let restAux = '';
  let mainForm = v.base;

  switch (tid) {
    case 'present-continuous':
      firstAux = bePres;
      mainForm = v.ing;
      break;
    case 'present-perfect':
      firstAux = havePres;
      mainForm = v.pp;
      break;
    case 'present-perfect-continuous':
      firstAux = havePres;
      restAux = 'been';
      mainForm = v.ing;
      break;
    case 'past-continuous':
      firstAux = bePast;
      mainForm = v.ing;
      break;
    case 'past-perfect':
      firstAux = 'had';
      mainForm = v.pp;
      break;
    case 'past-perfect-continuous':
      firstAux = 'had';
      restAux = 'been';
      mainForm = v.ing;
      break;
    case 'future-simple':
      firstAux = 'will';
      mainForm = v.base;
      break;
    case 'future-continuous':
      firstAux = 'will';
      restAux = 'be';
      mainForm = v.ing;
      break;
    case 'future-perfect':
      firstAux = 'will';
      restAux = 'have';
      mainForm = v.pp;
      break;
    case 'future-perfect-continuous':
      firstAux = 'will';
      restAux = 'have been';
      mainForm = v.ing;
      break;
  }

  if (form === 'affirmative') {
    push(subjStart, 'subject');
    push(restAux ? `${firstAux} ${restAux}` : firstAux, 'auxiliary');
    push(mainForm, 'main');
    push('.', 'punctuation');
  } else if (form === 'negative') {
    push(subjStart, 'subject');
    push(firstAux, 'auxiliary');
    push('not', 'negation');
    if (restAux) push(restAux, 'auxiliary');
    push(mainForm, 'main');
    push('.', 'punctuation');
  } else {
    push(cap(firstAux), 'auxiliary');
    push(subjMid, 'subject');
    if (restAux) push(restAux, 'auxiliary');
    push(mainForm, 'main');
    push('?', 'punctuation');
  }

  return buildResult(parts, subj, tid, form);
}

export interface TenseQuizQuestion {
  id: string;
  promptAr: string;
  sentenceEn: string;
  options: string[];
  correctIndex: number;
  explanationAr: string;
}

interface RawQuizItem {
  id: string;
  promptAr: string;
  sentenceEn: string;
  correct: string;
  distractors: [string, string, string];
  explanationAr: string;
}

const QUIZ_BANK: RawQuizItem[] = [
  {
    id: 'q-ps-habit',
    promptAr: 'اختر التصريف الصحيح للفعل (go) في هذه الجملة:',
    sentenceEn: 'Sara ___ to school every morning.',
    correct: 'goes',
    distractors: ['go', 'is going', 'went'],
    explanationAr: 'وجود «every morning» يدلّ على عادة متكررة (المضارع البسيط)، ومع الفاعل المفرد الغائب نضيف es للفعل go ليصبح goes.',
  },
  {
    id: 'q-pc-now',
    promptAr: 'اختر التصريف الصحيح للفعل (write) في هذه الجملة:',
    sentenceEn: 'Listen! The teacher ___ on the board right now.',
    correct: 'is writing',
    distractors: ['writes', 'wrote', 'has written'],
    explanationAr: 'كلمتا «Listen!» و«right now» تدلّان على حدث مستمر لحظة الكلام، فنستخدم المضارع المستمر (is writing).',
  },
  {
    id: 'q-pp-already',
    promptAr: 'اختر التصريف الصحيح للفعل (finish) في هذه الجملة:',
    sentenceEn: 'They ___ their homework already.',
    correct: 'have finished',
    distractors: ['finished', 'are finishing', 'had finished'],
    explanationAr: 'كلمة «already» مع أثر الحدث في الحاضر تستعمل مع المضارع التام (have + V3).',
  },
  {
    id: 'q-ppc-since',
    promptAr: 'اختر التصريف الصحيح للفعل (study) في هذه الجملة:',
    sentenceEn: 'Omar ___ English since 8 o\'clock and he is still studying.',
    correct: 'has been studying',
    distractors: ['studied', 'is studying', 'will study'],
    explanationAr: 'الحدث بدأ في الماضي وما زال مستمراً حتى الآن مع التركيز على المدة (since)، لذا نستخدم المضارع التام المستمر.',
  },
  {
    id: 'q-past-simple',
    promptAr: 'اختر التصريف الصحيح للفعل (visit) في هذه الجملة:',
    sentenceEn: 'We ___ Petra last Friday.',
    correct: 'visited',
    distractors: ['have visited', 'visit', 'were visiting'],
    explanationAr: '«last Friday» وقت محدد ومنتهٍ في الماضي، لذا نستخدم الماضي البسيط (V2).',
  },
  {
    id: 'q-past-neg',
    promptAr: 'اختر النفي الصحيح في الماضي البسيط:',
    sentenceEn: 'He ___ the movie yesterday.',
    correct: 'did not watch',
    distractors: ['did not watched', 'does not watch', 'was not watch'],
    explanationAr: 'في نفي الماضي البسيط نستخدم did not ثم الفعل المجرّد (V1) دون إضافة ed.',
  },
  {
    id: 'q-past-cont',
    promptAr: 'اختر التصريف الصحيح للفعل (read) في هذه الجملة:',
    sentenceEn: 'While I ___ a book, the phone rang.',
    correct: 'was reading',
    distractors: ['read', 'am reading', 'had read'],
    explanationAr: 'بعد «While» لوصف حدث كان مستمراً وقطعه حدث ماضٍ آخر نستخدم الماضي المستمر (was reading).',
  },
  {
    id: 'q-past-perf',
    promptAr: 'اختر التصريف الصحيح للفعل (leave) في هذه الجملة:',
    sentenceEn: 'By the time we arrived, the bus ___ already ___.',
    correct: 'had ... left',
    distractors: ['has ... left', 'was ... leaving', 'did ... leave'],
    explanationAr: 'مغادرة الحافلة حدثت قبل وصولنا في الماضي، والحدث الأقدم يكون في الماضي التام (had + V3).',
  },
  {
    id: 'q-future-simple',
    promptAr: 'اختر التصريف الصحيح للفعل (help) في هذه الجملة:',
    sentenceEn: 'Don\'t worry, I ___ you tomorrow.',
    correct: 'will help',
    distractors: ['helped', 'have helped', 'am help'],
    explanationAr: 'للوعد في المستقبل مع «tomorrow» نستخدم المستقبل البسيط (will + V1).',
  },
  {
    id: 'q-future-perf',
    promptAr: 'اختر التصريف الصحيح للفعل (complete) في هذه الجملة:',
    sentenceEn: 'By next June, she ___ the project.',
    correct: 'will have completed',
    distractors: ['will complete', 'has completed', 'will be completing'],
    explanationAr: 'وجود «By next June» يشير إلى اكتمال الحدث قبل موعد مستقبلي، وهذا استخدام المستقبل التام (will have + V3).',
  },
  {
    id: 'q-ps-question',
    promptAr: 'اختر صيغة السؤال الصحيحة في المضارع البسيط:',
    sentenceEn: '___ she speak Arabic fluently?',
    correct: 'Does',
    distractors: ['Do', 'Is', 'Did'],
    explanationAr: 'مع الفاعل المفرد الغائب (she) وفعل رئيسي مجرّد (speak) في المضارع البسيط نبدأ السؤال بـ Does.',
  },
  {
    id: 'q-future-cont',
    promptAr: 'اختر التصريف الصحيح للفعل (travel) في هذه الجملة:',
    sentenceEn: 'At this time tomorrow, we ___ to Aqaba.',
    correct: 'will be traveling',
    distractors: ['will travel', 'are traveling', 'have traveled'],
    explanationAr: 'عبارة «At this time tomorrow» تشير إلى استمرار الحدث في لحظة محددة بالمستقبل (المستقبل المستمر).',
  },
];

function shuffle<T>(items: T[], rng: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function buildTenseQuiz(count = 5, rng: () => number = Math.random): TenseQuizQuestion[] {
  const picked = shuffle(QUIZ_BANK, rng).slice(0, Math.min(count, QUIZ_BANK.length));
  return picked.map((item) => {
    const options = shuffle([item.correct, ...item.distractors], rng);
    return {
      id: item.id,
      promptAr: item.promptAr,
      sentenceEn: item.sentenceEn,
      options,
      correctIndex: options.indexOf(item.correct),
      explanationAr: item.explanationAr,
    };
  });
}
