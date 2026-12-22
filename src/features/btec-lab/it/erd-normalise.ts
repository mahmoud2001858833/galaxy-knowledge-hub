/**
 * تدريبات التطبيع (Normalisation): 6 تمارين تفاعلية تغطي 1NF و2NF و3NF.
 * لا يعتمد على React ولا على استيرادات @/.
 */

export type NormalFormRule = '1NF' | '2NF' | '3NF';

export interface NormalisationExercise {
  id: string;
  title: string;
  scenario: string;
  tableName: string;
  primaryKey: string[];
  columns: string[];
  sampleRows: string[][];
  brokenRule: NormalFormRule;
  columnsToMove: string[];
  newTableName: string;
  hint: string;
  explanation: string;
}

export interface NormalisationCheckResult {
  passed: boolean;
  ruleCorrect: boolean;
  colsCorrect: boolean;
  message: string;
}

export const NORMALISATION_EXERCISES: NormalisationExercise[] = [
  {
    id: 'norm-1nf-multivalue',
    title: 'أرقام هواتف متعددة في خلية واحدة',
    scenario: 'سجّلت المدرسة أكثر من رقم هاتف للطالب داخل العمود نفسه مفصولة بفاصلة.',
    tableName: 'students',
    primaryKey: ['student_id'],
    columns: ['student_id', 'student_name', 'phones'],
    sampleRows: [
      ['101', 'سارة علي', '0791112233, 0774445566'],
      ['102', 'عمر حسن', '0789990011'],
      ['103', 'لينا سالم', '0795556677, 0782223344'],
    ],
    brokenRule: '1NF',
    columnsToMove: ['phones'],
    newTableName: 'student_phones (student_id, phone)',
    hint: 'هل تحتوي إحدى الخلايا على أكثر من قيمة واحدة غير ذرية؟',
    explanation: 'التطبيع الأول (1NF) يشترط أن تكون كل خلية ذرية (قيمة واحدة فقط). يُنقل عمود phones إلى جدول منفصل student_phones يرتبط بـ student_id.',
  },
  {
    id: 'norm-1nf-repeating',
    title: 'مجموعات أعمدة متكررة في الفاتورة',
    scenario: 'يضم جدول الفواتير ثلاثة أعمدة مرقمة للأصناف، ما يحد الفاتورة بثلاثة أصناف ويترك خلايا فارغة.',
    tableName: 'invoices',
    primaryKey: ['invoice_id'],
    columns: ['invoice_id', 'customer_name', 'item1', 'item2', 'item3'],
    sampleRows: [
      ['501', 'طارق', 'دفتر', 'قلم', 'مسطرة'],
      ['502', 'دانا', 'حقيبة', '', ''],
    ],
    brokenRule: '1NF',
    columnsToMove: ['item1', 'item2', 'item3'],
    newTableName: 'invoice_items (invoice_id, item_name)',
    hint: 'لاحظ الأعمدة المرقمة المتشابهة التي تمثل المجموعة المتكررة نفسها.',
    explanation: 'وجود مجموعات متكررة مثل item1 وitem2 وitem3 يخالف 1NF. الحل نقلها إلى جدول فرعي invoice_items بحيث يصبح كل صنف صفا مستقلا.',
  },
  {
    id: 'norm-2nf-enrollment',
    title: 'اعتماد جزئي في تسجيل الدورات',
    scenario: 'المفتاح الأساسي هنا مركب من (student_id, course_id)، لكن اسم الدورة يعتمد على course_id فقط.',
    tableName: 'enrollments',
    primaryKey: ['student_id', 'course_id'],
    columns: ['student_id', 'course_id', 'course_title', 'grade'],
    sampleRows: [
      ['101', 'IT10', 'قواعد البيانات', '88'],
      ['102', 'IT10', 'قواعد البيانات', '92'],
      ['101', 'IT12', 'الشبكات', '81'],
    ],
    brokenRule: '2NF',
    columnsToMove: ['course_title'],
    newTableName: 'courses (course_id, course_title)',
    hint: 'تحقق أي عمود غير مفتاحي يعتمد على جزء واحد فقط من المفتاح المركب (student_id, course_id).',
    explanation: 'التطبيع الثاني (2NF) يمنع الاعتماد الجزئي على جزء من المفتاح المركب. العلامة (grade) تعتمد على الطالب والدورة معا، أما course_title فيعتمد على course_id فقط لذا ينقل إلى جدول courses.',
  },
  {
    id: 'norm-2nf-order-items',
    title: 'تفاصيل الطلب والمفتاح المركب',
    scenario: 'في جدول أصناف الطلب (order_id, product_id)، يتكرر اسم المنتج وسعره في كل طلب يحتوي المنتج نفسه.',
    tableName: 'order_items',
    primaryKey: ['order_id', 'product_id'],
    columns: ['order_id', 'product_id', 'product_name', 'unit_price', 'quantity'],
    sampleRows: [
      ['9001', 'P1', 'فأرة لاسلكية', '12', '2'],
      ['9002', 'P1', 'فأرة لاسلكية', '12', '1'],
      ['9002', 'P4', 'لوحة مفاتيح', '18', '1'],
    ],
    brokenRule: '2NF',
    columnsToMove: ['product_name', 'unit_price'],
    newTableName: 'products (product_id, product_name, unit_price)',
    hint: 'أي الأعمدة تخص المنتج وحده (product_id) ولا تتغير بتغير رقم الطلب (order_id)؟',
    explanation: 'العمودان product_name وunit_price يعتمدان جزئيا على product_id فقط دون order_id، وهذا يخالف 2NF ويسبب تكرار البيانات وتناقض التحديث.',
  },
  {
    id: 'norm-3nf-employees',
    title: 'اعتماد متعد في جدول الموظفين',
    scenario: 'المفتاح الأساسي عمود واحد (emp_id)، لكن اسم القسم وموقعه يعتمدان على dept_id وليس مباشرة على الموظف.',
    tableName: 'employees',
    primaryKey: ['emp_id'],
    columns: ['emp_id', 'emp_name', 'dept_id', 'dept_name', 'dept_location'],
    sampleRows: [
      ['1', 'رامي', 'D1', 'تطوير البرمجيات', 'الطابق 2'],
      ['2', 'نادية', 'D1', 'تطوير البرمجيات', 'الطابق 2'],
      ['3', 'خالد', 'D2', 'الدعم الفني', 'الطابق 1'],
    ],
    brokenRule: '3NF',
    columnsToMove: ['dept_name', 'dept_location'],
    newTableName: 'departments (dept_id, dept_name, dept_location)',
    hint: 'المفتاح مفرد (emp_id)، فهل يعتمد عمود غير مفتاحي على عمود آخر غير مفتاحي (dept_id)؟',
    explanation: 'التطبيع الثالث (3NF) يمنع الاعتماد المتعدي (emp_id → dept_id → dept_name, dept_location). يبقى dept_id كمفتاح أجنبي، ويُنقل dept_name وdept_location إلى جدول departments.',
  },
  {
    id: 'norm-3nf-books',
    title: 'بيانات دار النشر داخل جدول الكتب',
    scenario: 'كل كتاب يحمل رقم دار النشر (publisher_id) بالإضافة إلى اسم الدار ومدينتها داخل جدول الكتب نفسه.',
    tableName: 'books',
    primaryKey: ['book_id'],
    columns: ['book_id', 'title', 'publisher_id', 'publisher_name', 'publisher_city'],
    sampleRows: [
      ['B1', 'أساسيات بايثون', 'PUB1', 'دار التقنية', 'عمان'],
      ['B2', 'مقدمة في الشبكات', 'PUB1', 'دار التقنية', 'عمان'],
      ['B3', 'تصميم قواعد البيانات', 'PUB2', 'دار المعرفة', 'إربد'],
    ],
    brokenRule: '3NF',
    columnsToMove: ['publisher_name', 'publisher_city'],
    newTableName: 'publishers (publisher_id, publisher_name, publisher_city)',
    hint: 'إذا انتقلت دار النشر إلى مدينة أخرى ستضطر لتعديل عشرات الكتب؛ أي عمودين يعتمدان على publisher_id؟',
    explanation: 'اسم دار النشر ومدينتها يعتمدان على publisher_id (عمود غير مفتاحي)، مما يكسر 3NF. يُبقي جدول books العمود publisher_id مفتاحا أجنبيا وتنتقل publisher_name وpublisher_city إلى جدول publishers.',
  },
];

export function checkNormalisationExercise(
  ex: NormalisationExercise,
  chosenRule: NormalFormRule | null,
  chosenColumns: string[],
): NormalisationCheckResult {
  if (!chosenRule) {
    return { passed: false, ruleCorrect: false, colsCorrect: false, message: 'اختر القاعدة المخالفة أولا (1NF أو 2NF أو 3NF).' };
  }
  if (chosenColumns.length === 0) {
    return { passed: false, ruleCorrect: chosenRule === ex.brokenRule, colsCorrect: false, message: 'حدّد العمود أو الأعمدة التي يجب نقلها إلى جدول مستقل.' };
  }

  const ruleCorrect = chosenRule === ex.brokenRule;
  const expected = new Set(ex.columnsToMove);
  const picked = new Set(chosenColumns);
  const colsCorrect = expected.size === picked.size && [...expected].every((c) => picked.has(c));

  if (ruleCorrect && colsCorrect) {
    return {
      passed: true,
      ruleCorrect: true,
      colsCorrect: true,
      message: `إجابة صحيحة! ${ex.explanation}`,
    };
  }
  if (!ruleCorrect && colsCorrect) {
    return {
      passed: false,
      ruleCorrect: false,
      colsCorrect: true,
      message: 'الأعمدة المختارة للنقل صحيحة، لكن راجع أي قاعدة تطبيع (1NF أم 2NF أم 3NF) انكسرت هنا.',
    };
  }
  if (ruleCorrect && !colsCorrect) {
    return {
      passed: false,
      ruleCorrect: true,
      colsCorrect: false,
      message: `القاعدة المخالفة (${ex.brokenRule}) صحيحة، لكن راجع الأعمدة التي يجب نقلها (لا تنقل المفتاح الأجنبي الذي يربط الجدولين).`,
    };
  }
  return {
    passed: false,
    ruleCorrect: false,
    colsCorrect: false,
    message: 'راجع القاعدة المخالفة والأعمدة التي تعتمد على جزء من المفتاح أو على عمود غير مفتاحي.',
  };
}
