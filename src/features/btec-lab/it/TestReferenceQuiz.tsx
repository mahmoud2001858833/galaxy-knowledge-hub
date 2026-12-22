import React, { useState } from 'react';
import { BookOpen, CheckCircle2, HelpCircle, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabPanel, LabReadouts } from '@/features/science-lab/LabKit';
import { useToolPractice } from '@/features/science-lab/toolPracticeContext';

const CONCEPTS = [
  {
    title: 'اختبار الصندوق الأسود (Black-box Testing)',
    body: 'يختبر البرنامج من الخارج عبر المدخلات والمخرجات ومطابقتها للمواصفات، دون الاطلاع على الشيفرة البرمجية الداخلية. يشمل تحليل القيم الحدية وتقسيم فئات التكافؤ.',
  },
  {
    title: 'اختبار الصندوق الأبيض (White-box Testing)',
    body: 'يفحص المسارات والشروط والحلقات داخل الشيفرة البرمجية نفسها لضمان تنفيذ كل فرع (if / else) وكشف الثغرات المنطقية الخفية.',
  },
  {
    title: 'اختبار الوحدة (Unit Testing)',
    body: 'يختبر أصغر جزء قابل للفحص بشكل مستقل مثل دالة حساب الخصم أو دالة التحقق من البريد الإلكتروني.',
  },
  {
    title: 'اختبار التكامل (Integration Testing)',
    body: 'يتحقق من عمل الوحدات معا بسلاسة، مثل اتصال واجهة التسجيل بقاعدة البيانات وبخدمة إرسال البريد.',
  },
  {
    title: 'اختبار النظام (System Testing)',
    body: 'يختبر التطبيق كاملا كمنظومة واحدة للتأكد من استيفاء جميع المتطلبات الوظيفية وغير الوظيفية (الأداء، الأمان، سهولة الاستخدام).',
  },
  {
    title: 'اختبار قبول المستخدم (User Acceptance Testing / UAT)',
    body: 'يجريه العميل أو المستخدم النهائي في ظروف قريبة من الواقع ليؤكد أن النظام جاهز للتشغيل الفعلي ويلبي حاجته.',
  },
  {
    title: 'اختبار الانحدار (Regression Testing)',
    body: 'إعادة تشغيل الاختبارات السابقة بعد إصلاح خطأ أو إضافة ميزة جديدة، للتأكد من أن التعديل لم يُفسد وظائف كانت تعمل سابقا.',
  },
] as const;

interface QuizItem {
  id: string;
  q: string;
  options: string[];
  correct: number;
  hint: string;
  explanation: string;
}

const QUIZ_ITEMS: readonly QuizItem[] = [
  {
    id: 'q1',
    q: 'حقل يقبل أعدادا صحيحة من 1 إلى 100. أي مجموعة تمثل «القيم الحدية» (Boundary Values) الأدق لاختبار الحد الأعلى؟',
    options: ['50، 75، 100', '99، 100، 101', '1، 50، 100', '100، 200، 300'],
    correct: 1,
    hint: 'تحليل القيم الحدية يختبر القيمة على الحد مباشرة، وأقل منها بواحد، وأكبر منها بواحد.',
    explanation: 'عند الحد الأعلى 100 تكون القيم الحدية الثلاث هي 99 (داخل المجال)، 100 (على الحد)، 101 (خارج المجال).',
  },
  {
    id: 'q2',
    q: 'اختبار دالة حساب ضريبة المبيعات بمفردها بمعزل عن بقية التطبيق يُسمى:',
    options: ['اختبار الوحدة (Unit Testing)', 'اختبار النظام (System Testing)', 'اختبار قبول المستخدم (UAT)', 'اختبار الصندوق الأسود فقط'],
    correct: 0,
    hint: 'يركز هذا المستوى على أصغر وحدة برمجية مستقلة.',
    explanation: 'اختبار الوحدة يفحص دالة أو مكونا واحدا مستقلا للتحقق من صحة منطقه قبل دمجه مع بقية النظام.',
  },
  {
    id: 'q3',
    q: 'بعد أن أصلح المبرمج خطأ في صفحة الدفع، أعاد تشغيل اختبارات سلة المشتريات وتسجيل الدخول للتأكد من سلامتها. ماذا يُسمى هذا الاختبار؟',
    options: ['اختبار الوحدة', 'اختبار القبول', 'اختبار الانحدار (Regression)', 'اختبار القيم العادية'],
    correct: 2,
    hint: 'هدفه التأكد من عدم تراجع أو تعطل ميزات قديمة بعد تعديل جديد.',
    explanation: 'اختبار الانحدار يتحقق من أن التعديلات الجديدة لم تتسبب في كسر وظائف كانت تعمل بنجاح.',
  },
  {
    id: 'q4',
    q: 'ما الفرق الأساسي بين اختبار الصندوق الأسود واختبار الصندوق الأبيض؟',
    options: [
      'الصندوق الأسود للويب فقط والأبيض للهاتف فقط',
      'الصندوق الأسود يختبر المدخلات والمخرجات دون رؤية الشيفرة، والأبيض يفحص مسارات الشيفرة الداخلية',
      'الصندوق الأبيض لا يحتاج بيانات اختبار',
      'لا يوجد فرق بينهما سوى وقت التنفيذ',
    ],
    correct: 1,
    hint: 'تخيل هل يستطيع المختبِر رؤية ما بداخل «الصندوق» (الشيفرة) أم لا.',
    explanation: 'الصندوق الأسود يعتمد على المواصفات والسلوك الخارجي، أما الصندوق الأبيض فيطلع على البنية الداخلية للشيفرة والشروط.',
  },
  {
    id: 'q5',
    q: 'إدخال النص «abc» في حقل مخصص للعمر (عدد صحيح 14–18) يُصنّف ضمن بيانات الاختبار:',
    options: ['العادية (Normal)', 'الحدّية (Boundary)', 'الخاطئة (Erroneous)', 'الاختيارية'],
    correct: 2,
    hint: 'هل يجب على البرنامج قبول أحرف في حقل رقمي أم رفضها؟',
    explanation: 'البيانات الخاطئة هي مدخلات غير صالحة النوع أو الصيغة تُستخدم للتأكد من أن النظام يرفضها برسالة واضحة دون تعطل.',
  },
  {
    id: 'q6',
    q: 'عند ربط نموذج التسجيل بقاعدة البيانات والتحقق من وصول البيانات وحفظها بشكل سليم، فإننا نجري:',
    options: ['اختبار التكامل (Integration Testing)', 'اختبار الوحدة', 'اختبار قبول المستخدم', 'اختبار القيم الحدية'],
    correct: 0,
    hint: 'يختبر التفاعل والتواصل بين مكونين أو أكثر.',
    explanation: 'اختبار التكامل يركز على الواجهات والروابط بين الوحدات مثل الواجهة الأمامية والخادم وقاعدة البيانات.',
  },
  {
    id: 'q7',
    q: 'من الجهة الرئيسية التي تقود اختبار قبول المستخدم (UAT) قبل إطلاق النظام؟',
    options: ['المترجم البرمجي تلقائيا', 'العميل أو المستخدم النهائي', 'مقدم خدمة الإنترنت', 'المبرمج بمفرده دون عرض النظام'],
    correct: 1,
    hint: 'انظر إلى اسم الاختبار نفسه: «قبول المستخدم».',
    explanation: 'اختبار قبول المستخدم ينفذه المستخدم النهائي أو العميل للتأكد من ملاءمة النظام لاحتياجاته اليومية الفعلية.',
  },
  {
    id: 'q8',
    q: 'لماذا نوثّق «ملاحظة الإصلاح» و«تاريخ إعادة الاختبار» عند فشل حالة اختبار في خطة BTEC؟',
    options: [
      'لإطالة الجدول فقط',
      'لإثبات دورة الاختبار والتصحيح والتحقق من زوال الخطأ بدليل قابل للتتبع',
      'لأن حالات الفشل يجب حذفها من السجل لاحقا',
      'لاستبدال الحاجة إلى اختبار الانحدار',
    ],
    correct: 1,
    hint: 'فكر في قيمة الدليل التوثيقي عندما يراجع المقيم أو الفريق جودة النظام.',
    explanation: 'توثيق الفشل ثم الإصلاح ثم إعادة الاختبار يثبت منهجية ضمان الجودة ويضمن عدم بقاء أخطاء معلقة دون تحقق.',
  },
];

const TestReferenceQuiz: React.FC = () => {
  const practice = useToolPractice();
  const [answers, setAnswers] = useState<Record<string, { picked: number; correct: boolean }>>({});
  const [hints, setHints] = useState<Record<string, boolean>>({});

  const answeredCount = Object.keys(answers).length;
  const correctCount = Object.values(answers).filter((a) => a.correct).length;

  const choose = (item: QuizItem, optIdx: number) => {
    if (answers[item.id]) return;
    const correct = optIdx === item.correct;
    setAnswers((prev) => ({ ...prev, [item.id]: { picked: optIdx, correct } }));
    practice.attempt(`test-quiz-${item.id}`, correct);
  };

  const revealHint = (item: QuizItem) => {
    if (!hints[item.id] && !answers[item.id]) {
      setHints((prev) => ({ ...prev, [item.id]: true }));
      practice.skip(`test-quiz-${item.id}`);
    }
  };

  return (
    <div className="space-y-5">
      <LabPanel title="مرجع سريع: أنواع ومستويات الاختبار (Testing Reference)">
        <div className="grid gap-3 md:grid-cols-2">
          {CONCEPTS.map((c) => (
            <div key={c.title} className="rounded-2xl border border-border bg-background p-3.5 text-xs space-y-1">
              <div className="flex items-center gap-1.5 font-black text-primary">
                <BookOpen className="h-3.5 w-3.5 shrink-0" aria-hidden />
                {c.title}
              </div>
              <p className="leading-relaxed text-muted-foreground">{c.body}</p>
            </div>
          ))}
        </div>
      </LabPanel>

      <LabReadouts
        items={[
          { label: 'أسئلة الاختبار', value: `${answeredCount} / ${QUIZ_ITEMS.length}`, tone: 'primary' },
          { label: 'إجابات صحيحة', value: String(correctCount), tone: 'success' },
          { label: 'النسبة', value: answeredCount ? `${Math.round((correctCount / answeredCount) * 100)}%` : '—', tone: 'gold' },
          { label: 'المتبقي', value: String(QUIZ_ITEMS.length - answeredCount), tone: 'warning' },
        ]}
      />

      <LabPanel title={`اختبار قصير في مفاهيم الاختبار (${QUIZ_ITEMS.length} أسئلة)`}>
        <div className="space-y-4">
          {QUIZ_ITEMS.map((item, idx) => {
            const ans = answers[item.id];
            return (
              <div key={item.id} className="rounded-2xl border border-border bg-background p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="text-sm font-black text-foreground">
                    {idx + 1}. {item.q}
                  </div>
                  {!ans && (
                    <Button type="button" size="sm" variant="ghost" onClick={() => revealHint(item)} className="shrink-0 gap-1">
                      <HelpCircle className="h-3.5 w-3.5" />
                      تلميح
                    </Button>
                  )}
                </div>

                {hints[item.id] && !ans && (
                  <div className="rounded-xl border border-gold/40 bg-accent/50 p-2.5 text-xs text-accent-foreground">
                    <strong>تلميح:</strong> {item.hint}
                  </div>
                )}

                <div className="grid gap-2 sm:grid-cols-2">
                  {item.options.map((opt, oi) => {
                    const isCorrectOpt = oi === item.correct;
                    const isPicked = ans?.picked === oi;
                    return (
                      <button
                        key={opt}
                        type="button"
                        disabled={Boolean(ans)}
                        onClick={() => choose(item, oi)}
                        className={`rounded-xl border px-3 py-2 text-right text-xs font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                          ans
                            ? isCorrectOpt
                              ? 'border-success bg-success/15 text-success'
                              : isPicked
                                ? 'border-destructive bg-destructive/15 text-destructive'
                                : 'border-border bg-card text-muted-foreground opacity-70'
                            : 'border-border bg-card text-foreground hover:border-primary'
                        }`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>

                {ans && (
                  <div
                    aria-live="polite"
                    className={`rounded-xl border p-3 text-xs space-y-1 ${
                      ans.correct
                        ? 'border-success/40 bg-success/10 text-success'
                        : 'border-destructive/40 bg-destructive/10 text-destructive'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 font-black">
                      {ans.correct ? <CheckCircle2 className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
                      {ans.correct ? 'إجابة صحيحة!' : 'إجابة غير صحيحة.'}
                    </div>
                    <p className="text-foreground">{item.explanation}</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </LabPanel>
    </div>
  );
};

export default TestReferenceQuiz;
