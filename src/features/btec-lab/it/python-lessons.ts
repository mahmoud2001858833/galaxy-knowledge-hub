/**
 * Guided Python course (15 progressive lessons, 34 tasks) + deterministic checker builder/parser.
 * Pure TypeScript: NO React, NO @/ imports.
 */

export type PythonCheck =
  | {
      kind: 'output';
      label: string;
      stdin?: string[];
      expected?: string[];
      match?: 'exact' | 'contains' | 'nonempty';
    }
  | {
      kind: 'code';
      label: string;
      pattern: string;
      forbid?: string;
    }
  | {
      kind: 'call';
      label: string;
      fn?: string;
      args?: unknown[];
      evalExpr?: string;
      expectedValue: unknown;
      tolerance?: number;
    };

export interface PythonTask {
  id: string;
  prompt: string;
  starter: string;
  hint: string;
  solution: string;
  stdin?: string;
  checks: PythonCheck[];
}

export interface PythonLesson {
  id: string;
  title: string;
  goal: string;
  explain: string[];
  example: string;
  tasks: PythonTask[];
}

export interface CheckDetail {
  ok: boolean;
  message: string;
}

export interface CheckReport {
  passed: boolean;
  details: CheckDetail[];
}

export interface PythonSample {
  id: string;
  title: string;
  description: string;
  code: string;
  stdin: string;
}

export const FREE_SAMPLES: PythonSample[] = [
  {
    id: 'avg-grades',
    title: 'حاسبة معدل الدرجات',
    description: 'تحسب المتوسط وأعلى وأدنى درجة في قائمة علامات.',
    stdin: '',
    code: `marks = [84, 91, 76, 88, 95]
average = sum(marks) / len(marks)
print(f"عدد المواد: {len(marks)}")
print(f"المعدل: {average:.1f}")
print(f"أعلى درجة: {max(marks)}")
print(f"أدنى درجة: {min(marks)}")`,
  },
  {
    id: 'temp-convert',
    title: 'محوّل درجات الحرارة',
    description: 'يقرأ درجة مئوية ويحوّلها إلى فهرنهايت.',
    stdin: '25',
    code: `c = float(input())
f = c * 9 / 5 + 32
print(f"{c} C = {f:.1f} F")`,
  },
  {
    id: 'word-count',
    title: 'عداد تكرار الكلمات',
    description: 'يحلّل جملة ويعرض عدد مرات ظهور كل كلمة باستخدام قاموس.',
    stdin: '',
    code: `text = "python is clear and python is fun"
counts = {}
for word in text.split():
    counts[word] = counts.get(word, 0) + 1

for word, count in counts.items():
    print(f"{word}: {count}")`,
  },
  {
    id: 'mult-table',
    title: 'جدول الضرب',
    description: 'يطبع جدول ضرب لعدد يدخله الطالب.',
    stdin: '7',
    code: `n = int(input())
for i in range(1, 11):
    print(f"{n} x {i} = {n * i}")`,
  },
];

export const LESSONS: PythonLesson[] = [
  {
    id: 'print',
    title: '1. الطباعة (print)',
    goal: 'عرض النصوص والأرقام على شاشة المخرجات باستخدام الدالة print.',
    explain: [
      'الدالة print() تطبع أي نص تضعه بين علامتي تنصيص مزدوجتين أو مفردتين، أو أي رقم مباشرة دون تنصيص.',
      'كل استدعاء للدالة print() يبدأ سطرا جديدا في المخرجات، ويمكنك تمرير أكثر من قيمة مفصولة بفاصلة.',
    ],
    example: `print("مرحبا بكم في بايثون")
print("BTEC", 2026)`,
    tasks: [
      {
        id: 'py-print-1',
        prompt: 'اطبع عبارة «Hello BTEC» بالضبط في سطر واحد.',
        starter: '# اكتب أمر الطباعة هنا\n',
        hint: 'استخدم الدالة print وضع النص بين علامتي تنصيص: print("Hello BTEC").',
        solution: 'print("Hello BTEC")',
        checks: [
          { kind: 'output', label: 'طباعة العبارة المطلوبة', expected: ['Hello BTEC'], match: 'exact' },
        ],
      },
      {
        id: 'py-print-2',
        prompt: 'اطبع سطرين: السطر الأول يحتوي على كلمة «Jordan» والسطر الثاني يحتوي على العدد «2026».',
        starter: '# اطبع السطر الأول ثم السطر الثاني\nprint("Jordan")\n',
        hint: 'استخدم أمري print متتاليين، الأول للنص "Jordan" والثاني للعدد 2026.',
        solution: 'print("Jordan")\nprint(2026)',
        checks: [
          { kind: 'output', label: 'طباعة السطرين بالترتيب الصحيح', expected: ['Jordan', '2026'], match: 'exact' },
        ],
      },
    ],
  },
  {
    id: 'variables',
    title: '2. المتغيرات والأنواع (Variables & Types)',
    goal: 'تخزين القيم في متغيرات والتمييز بين النص (str) والعدد الصحيح (int) والعشري (float) والمنطقي (bool).',
    explain: [
      'المتغير اسم يحمل قيمة في الذاكرة ويُنشأ بعلامة الإسناد (=)، مثل: age = 16 وname = "Omar".',
      'الدالة type() تكشف نوع القيمة المخزّنة، ويفضّل اختيار أسماء إنجليزية واضحة بحروف صغيرة وشرطة سفلية بين الكلمات.',
    ],
    example: `student = "Tariq"
age = 16
gpa = 92.5
passed = True
print(student, type(age).__name__, gpa, passed)`,
    tasks: [
      {
        id: 'py-var-1',
        prompt: 'عرّف متغيرين: city بقيمة "Amman" وyear بقيمة 2026، ثم اطبعهما في سطر واحد مفصولين بمسافة.',
        starter: 'city = ""\nyear = 0\n',
        hint: 'أسند "Amman" إلى city و2026 إلى year ثم اكتب print(city, year).',
        solution: 'city = "Amman"\nyear = 2026\nprint(city, year)',
        checks: [
          { kind: 'code', label: 'تعريف المتغيرين city وyear', pattern: '\\bcity\\s*=[\\s\\S]*\\byear\\s*=|\\byear\\s*=[\\s\\S]*\\bcity\\s*=' },
          { kind: 'output', label: 'طباعة المدينة والسنة', expected: ['Amman 2026'], match: 'exact' },
        ],
      },
      {
        id: 'py-var-2',
        prompt: 'عرّف متغيرا اسمه price بقيمة 12.5 ومتغيرا اسمه in_stock بقيمة True، ثم اطبع اسم نوع كل منهما باستخدام type(x).__name__ في سطرين.',
        starter: 'price = 12.5\nin_stock = True\n# اطبع نوع كل متغير\n',
        hint: 'اكتب print(type(price).__name__) ثم print(type(in_stock).__name__).',
        solution: 'price = 12.5\nin_stock = True\nprint(type(price).__name__)\nprint(type(in_stock).__name__)',
        checks: [
          { kind: 'code', label: 'استخدام الدالة type', pattern: '\\btype\\s*\\(' },
          { kind: 'output', label: 'طباعة float ثم bool', expected: ['float', 'bool'], match: 'exact' },
        ],
      },
    ],
  },
  {
    id: 'input',
    title: '3. الإدخال وتحويل الأنواع (input & Casting)',
    goal: 'قراءة القيم من المستخدم عبر input() وتحويلها إلى أرقام باستخدام int() أو float().',
    explain: [
      'الدالة input() تقرأ سطرا واحدا من خانة المدخلات وتُرجعه دائما بصيغة نص (str).',
      'إذا أردت إجراء حساب على القيمة المدخلة، حوّلها أولا إلى عدد صحيح باستخدام int() أو عشري باستخدام float().',
    ],
    example: `name = input()
age = int(input())
print("مرحبا", name, "عمرك بعد سنة:", age + 1)`,
    tasks: [
      {
        id: 'py-input-1',
        prompt: 'اقرأ اسما من المدخلات باستخدام input() ثم اطبع «Hello » متبوعا بالاسم.',
        starter: '# اقرأ الاسم واطبع التحية\n',
        hint: 'اكتب name = input() ثم print("Hello", name).',
        solution: 'name = input()\nprint("Hello", name)',
        stdin: 'Rami',
        checks: [
          { kind: 'code', label: 'استخدام دالة input()', pattern: '\\binput\\s*\\(' },
          { kind: 'output', label: 'اختبار مع الاسم Rami', stdin: ['Rami'], expected: ['Hello Rami'], match: 'exact' },
          { kind: 'output', label: 'اختبار مع الاسم Salma', stdin: ['Salma'], expected: ['Hello Salma'], match: 'exact' },
        ],
      },
      {
        id: 'py-input-2',
        prompt: 'اقرأ عددين صحيحين في سطرين منفصلين باستخدام input()، حوّلهما بـ int()، واطبع مجموعهما.',
        starter: 'a = input()\nb = input()\n# حوّل إلى أعداد صحيحة واطبع المجموع\n',
        hint: 'استخدم int(input()) لكل عدد ثم اطبع a + b.',
        solution: 'a = int(input())\nb = int(input())\nprint(a + b)',
        stdin: '14\n6',
        checks: [
          { kind: 'code', label: 'تحويل المدخل إلى عدد صحيح بـ int()', pattern: '\\bint\\s*\\(' },
          { kind: 'output', label: 'اختبار المجموع 14 + 6', stdin: ['14', '6'], expected: ['20'], match: 'exact' },
          { kind: 'output', label: 'اختبار المجموع 35 + 17', stdin: ['35', '17'], expected: ['52'], match: 'exact' },
        ],
      },
    ],
  },
  {
    id: 'arithmetic',
    title: '4. العمليات الحسابية (Arithmetic)',
    goal: 'استخدام الجمع والطرح والضرب والقسمة والقسمة الصحيحة (//) وباقي القسمة (%) والأس (**).',
    explain: [
      'القسمة (/) تعطي عددا عشريا دائما، بينما القسمة الصحيحة (//) تُسقط الكسر، وباقي القسمة (%) يُرجع الباقي.',
      'تُنفَّذ الأقواس أولا، ثم الأس (**)، ثم الضرب والقسمة، وأخيرا الجمع والطرح.',
    ],
    example: `total_minutes = 135
hours = total_minutes // 60
minutes = total_minutes % 60
print(hours, "ساعات و", minutes, "دقيقة")`,
    tasks: [
      {
        id: 'py-arith-1',
        prompt: 'اقرأ عدد الدقائق من المدخلات، ثم اطبع عدد الساعات الكاملة في السطر الأول والدقائق المتبقية في السطر الثاني.',
        starter: 'total = int(input())\n# احسب الساعات والباقي\n',
        hint: 'الساعات = total // 60، والدقائق المتبقية = total % 60.',
        solution: 'total = int(input())\nprint(total // 60)\nprint(total % 60)',
        stdin: '145',
        checks: [
          { kind: 'output', label: 'اختبار 145 دقيقة (2 و25)', stdin: ['145'], expected: ['2', '25'], match: 'exact' },
          { kind: 'output', label: 'اختبار 75 دقيقة (1 و15)', stdin: ['75'], expected: ['1', '15'], match: 'exact' },
        ],
      },
      {
        id: 'py-arith-2',
        prompt: 'اقرأ طول ضلع مربع (عدد صحيح)، ثم اطبع مساحته (الضلع أس 2) في سطر ومحيطه (4 × الضلع) في السطر التالي.',
        starter: 'side = int(input())\n',
        hint: 'المساحة هي side ** 2 والمحيط هو 4 * side.',
        solution: 'side = int(input())\nprint(side ** 2)\nprint(4 * side)',
        stdin: '5',
        checks: [
          { kind: 'output', label: 'اختبار مربع طول ضلعه 5', stdin: ['5'], expected: ['25', '20'], match: 'exact' },
          { kind: 'output', label: 'اختبار مربع طول ضلعه 9', stdin: ['9'], expected: ['81', '36'], match: 'exact' },
        ],
      },
    ],
  },
  {
    id: 'strings',
    title: '5. النصوص والسلاسل المنسقة (Strings & f-strings)',
    goal: 'التعامل مع النصوص عبر التقطيع والطرق الجاهزة وتنسيق القيم داخل f-string.',
    explain: [
      'النصوص المنسقة (f-strings) تبدأ بحرف f قبل علامة التنصيص وتسمح بإدراج المتغيرات داخل أقواس معقوفة مثل f"Score: {score}".',
      'تملك النصوص طرقا مفيدة مثل strip() لإزالة المسافات الزائدة، وupper() وlower() لتغيير حالة الأحرف، وlen() لحساب الطول.',
    ],
    example: `raw = "  btec it  "
clean = raw.strip().upper()
print(f"Course: {clean} ({len(clean)} chars)")`,
    tasks: [
      {
        id: 'py-str-1',
        prompt: 'اقرأ اسما وعلامة في سطرين، ثم اطبع الجملة بالصيغة: «Student: <name> - Mark: <mark>» باستخدام f-string.',
        starter: 'name = input()\nmark = input()\n# اطبع باستخدام f-string\n',
        hint: 'اكتب print(f"Student: {name} - Mark: {mark}").',
        solution: 'name = input()\nmark = input()\nprint(f"Student: {name} - Mark: {mark}")',
        stdin: 'Lina\n94',
        checks: [
          { kind: 'code', label: 'استخدام f-string', pattern: 'f["\']' },
          { kind: 'output', label: 'اختبار مع Lina و94', stdin: ['Lina', '94'], expected: ['Student: Lina - Mark: 94'], match: 'exact' },
          { kind: 'output', label: 'اختبار مع Zaid و80', stdin: ['Zaid', '80'], expected: ['Student: Zaid - Mark: 80'], match: 'exact' },
        ],
      },
      {
        id: 'py-str-2',
        prompt: 'اقرأ كلمة قد تحوي مسافات في بدايتها أو نهايتها، نظّفها بـ strip()، وحوّلها إلى أحرف كبيرة بـ upper()، ثم اطبعها في السطر الأول واطبع طولها في السطر الثاني.',
        starter: 'word = input()\n',
        hint: 'clean = word.strip().upper() ثم اطبع clean ثم len(clean).',
        solution: 'word = input()\nclean = word.strip().upper()\nprint(clean)\nprint(len(clean))',
        stdin: '  amman  ',
        checks: [
          { kind: 'output', label: 'اختبار النص "  amman  "', stdin: ['  amman  '], expected: ['AMMAN', '5'], match: 'exact' },
          { kind: 'output', label: 'اختبار النص " python "', stdin: [' python '], expected: ['PYTHON', '6'], match: 'exact' },
        ],
      },
    ],
  },
  {
    id: 'conditionals',
    title: '6. الشروط (if / elif / else)',
    goal: 'اتخاذ قرارات في البرنامج حسب قيمة شرط منطقي باستخدام if وelif وelse.',
    explain: [
      'يُختبر شرط if أولا؛ فإن تحقق نُفّذت الأوامر المزاحة تحته بـ 4 مسافات، وإلا انتقل البرنامج إلى elif ثم else.',
      'معاملات المقارنة هي: == و!= و> و< و>= و<=.',
    ],
    example: `temp = 32
if temp >= 35:
    print("حار جدا")
elif temp >= 20:
    print("معتدل")
else:
    print("بارد")`,
    tasks: [
      {
        id: 'py-if-1',
        prompt: 'اقرأ عددا صحيحا. اطبع «Even» إذا كان زوجيا و«Odd» إذا كان فرديا.',
        starter: 'n = int(input())\n# تحقق من باقي القسمة على 2\n',
        hint: 'العدد زوجي إذا كان n % 2 == 0.',
        solution: 'n = int(input())\nif n % 2 == 0:\n    print("Even")\nelse:\n    print("Odd")',
        stdin: '8',
        checks: [
          { kind: 'code', label: 'استخدام الجملة الشرطية if', pattern: '\\bif\\b' },
          { kind: 'output', label: 'اختبار عدد زوجي (8)', stdin: ['8'], expected: ['Even'], match: 'exact' },
          { kind: 'output', label: 'اختبار عدد فردي (13)', stdin: ['13'], expected: ['Odd'], match: 'exact' },
          { kind: 'output', label: 'اختبار الصفر (0)', stdin: ['0'], expected: ['Even'], match: 'exact' },
        ],
      },
      {
        id: 'py-if-2',
        prompt: 'اقرأ درجة (0 إلى 100). اطبع «Distinction» إذا كانت 85 فأكثر، و«Merit» إذا كانت 70 فأكثر، و«Pass» إذا كانت 50 فأكثر، وإلا اطبع «Refer».',
        starter: 'score = int(input())\n',
        hint: 'رتّب الشروط من الأعلى إلى الأدنى باستخدام if وelif وelif وelse.',
        solution: 'score = int(input())\nif score >= 85:\n    print("Distinction")\nelif score >= 70:\n    print("Merit")\nelif score >= 50:\n    print("Pass")\nelse:\n    print("Refer")',
        stdin: '78',
        checks: [
          { kind: 'code', label: 'استخدام elif للتفرع', pattern: '\\belif\\b' },
          { kind: 'output', label: 'اختبار درجة 90', stdin: ['90'], expected: ['Distinction'], match: 'exact' },
          { kind: 'output', label: 'اختبار درجة 75', stdin: ['75'], expected: ['Merit'], match: 'exact' },
          { kind: 'output', label: 'اختبار درجة 55', stdin: ['55'], expected: ['Pass'], match: 'exact' },
          { kind: 'output', label: 'اختبار درجة 40', stdin: ['40'], expected: ['Refer'], match: 'exact' },
        ],
      },
    ],
  },
  {
    id: 'logic',
    title: '7. المعاملات المنطقية (and / or / not)',
    goal: 'دمج أكثر من شرط واحد باستخدام and وor ونفي الشرط باستخدام not.',
    explain: [
      'المعامل and يعطي True فقط عندما يتحقق الشرطان معا، بينما or يعطي True إذا تحقق أحدهما على الأقل.',
      'المعامل not يعكس النتيجة المنطقية من True إلى False والعكس.',
    ],
    example: `age = 17
has_card = True
if age >= 15 and has_card:
    print("يُسمح بالدخول إلى المختبر")`,
    tasks: [
      {
        id: 'py-logic-1',
        prompt: 'اقرأ العمر في السطر الأول ونسبة الحضور في السطر الثاني (عددان صحيحان). اطبع «Eligible» إذا كان العمر بين 14 و18 (شاملا) وكان الحضور 80 فأكثر، وإلا اطبع «Not Eligible».',
        starter: 'age = int(input())\nattendance = int(input())\n',
        hint: 'استخدم الشرط: 14 <= age <= 18 and attendance >= 80.',
        solution: 'age = int(input())\nattendance = int(input())\nif 14 <= age <= 18 and attendance >= 80:\n    print("Eligible")\nelse:\n    print("Not Eligible")',
        stdin: '16\n90',
        checks: [
          { kind: 'code', label: 'استخدام المعامل and', pattern: '\\band\\b' },
          { kind: 'output', label: 'اختبار مؤهل (16، 90)', stdin: ['16', '90'], expected: ['Eligible'], match: 'exact' },
          { kind: 'output', label: 'اختبار حضور منخفض (16، 70)', stdin: ['16', '70'], expected: ['Not Eligible'], match: 'exact' },
          { kind: 'output', label: 'اختبار عمر خارج النطاق (20، 95)', stdin: ['20', '95'], expected: ['Not Eligible'], match: 'exact' },
        ],
      },
      {
        id: 'py-logic-2',
        prompt: 'اقرأ اسم يوم بالإنجليزية (مثل "Friday" أو "Monday"). اطبع «Weekend» إذا كان اليوم "Friday" أو "Saturday"، وإلا اطبع «Workday».',
        starter: 'day = input().strip()\n',
        hint: 'استخدم المعامل or: if day == "Friday" or day == "Saturday":',
        solution: 'day = input().strip()\nif day == "Friday" or day == "Saturday":\n    print("Weekend")\nelse:\n    print("Workday")',
        stdin: 'Friday',
        checks: [
          { kind: 'code', label: 'استخدام المعامل or', pattern: '\\bor\\b' },
          { kind: 'output', label: 'اختبار Friday', stdin: ['Friday'], expected: ['Weekend'], match: 'exact' },
          { kind: 'output', label: 'اختبار Saturday', stdin: ['Saturday'], expected: ['Weekend'], match: 'exact' },
          { kind: 'output', label: 'اختبار Sunday', stdin: ['Sunday'], expected: ['Workday'], match: 'exact' },
        ],
      },
    ],
  },
  {
    id: 'for-loop',
    title: '8. حلقة التكرار (for & range)',
    goal: 'تكرار الأوامر عددا محددا من المرات باستخدام for وrange().',
    explain: [
      'الدالة range(n) تولّد الأعداد من 0 إلى n - 1، وrange(start, stop) تبدأ من start وتقف قبل stop، ويمكن إضافة خطوة ثالثة range(start, stop, step).',
      'تُستخدم حلقة for كثيرا لتجميع المجاميع أو المرور على سلسلة من الأعداد أو الحروف.',
    ],
    example: `for i in range(1, 6):
    print(f"{i}^2 = {i * i}")`,
    tasks: [
      {
        id: 'py-for-1',
        prompt: 'اقرأ عددا صحيحا موجبا n، ثم اطبع الأعداد الزوجية من 2 حتى n (شاملا n إن كان زوجيا)، كل عدد في سطر.',
        starter: 'n = int(input())\n# استخدم حلقة for وrange\n',
        hint: 'استخدم for i in range(2, n + 1, 2): ثم print(i).',
        solution: 'n = int(input())\nfor i in range(2, n + 1, 2):\n    print(i)',
        stdin: '8',
        checks: [
          { kind: 'code', label: 'استخدام حلقة for', pattern: '\\bfor\\b' },
          { kind: 'output', label: 'اختبار n = 8', stdin: ['8'], expected: ['2', '4', '6', '8'], match: 'exact' },
          { kind: 'output', label: 'اختبار n = 5', stdin: ['5'], expected: ['2', '4'], match: 'exact' },
        ],
      },
      {
        id: 'py-for-2',
        prompt: 'اقرأ عددا صحيحا n، ثم احسب واطبع مجموع الأعداد من 1 إلى n باستخدام حلقة for.',
        starter: 'n = int(input())\ntotal = 0\n',
        hint: 'في كل تكرار من range(1, n + 1) أضف i إلى total ثم اطبع total بعد انتهاء الحلقة.',
        solution: 'n = int(input())\ntotal = 0\nfor i in range(1, n + 1):\n    total += i\nprint(total)',
        stdin: '10',
        checks: [
          { kind: 'code', label: 'استخدام حلقة for', pattern: '\\bfor\\b' },
          { kind: 'output', label: 'اختبار مجموع 1..10', stdin: ['10'], expected: ['55'], match: 'exact' },
          { kind: 'output', label: 'اختبار مجموع 1..4', stdin: ['4'], expected: ['10'], match: 'exact' },
        ],
      },
    ],
  },
  {
    id: 'while-loop',
    title: '9. حلقة الشرط (while)',
    goal: 'تكرار الأوامر ما دام الشرط محققا، وتجنب الحلقات اللانهائية بتحديث المتغير داخل الحلقة.',
    explain: [
      'تستمر حلقة while بالتنفيذ طالما بقي الشرط True. لا تنس تعديل المتغير الذي يعتمد عليه الشرط داخل الحلقة حتى تنتهي.',
      'يمكن استخدام break للخروج الفوري من الحلقة عند تحقق حالة معينة.',
    ],
    example: `count = 3
while count > 0:
    print(count)
    count -= 1
print("انطلق!")`,
    tasks: [
      {
        id: 'py-while-1',
        prompt: 'اقرأ عددا صحيحا موجبا n، ثم اطبع عدا تنازليا من n حتى 1 باستخدام while، وفي النهاية اطبع «Done».',
        starter: 'n = int(input())\n# اكتب حلقة while هنا\n',
        hint: 'طالما n > 0 اطبع n ثم اطرح 1 من n، وبعد الحلقة اطبع "Done".',
        solution: 'n = int(input())\nwhile n > 0:\n    print(n)\n    n -= 1\nprint("Done")',
        stdin: '4',
        checks: [
          { kind: 'code', label: 'استخدام حلقة while', pattern: '\\bwhile\\b' },
          { kind: 'output', label: 'اختبار العد التنازلي من 4', stdin: ['4'], expected: ['4', '3', '2', '1', 'Done'], match: 'exact' },
          { kind: 'output', label: 'اختبار العد التنازلي من 2', stdin: ['2'], expected: ['2', '1', 'Done'], match: 'exact' },
        ],
      },
      {
        id: 'py-while-2',
        prompt: 'اقرأ أعدادا صحيحة سطرا بعد سطر حتى يظهر العدد 0، ثم اطبع مجموع الأعداد التي سبقت الصفر.',
        starter: 'total = 0\n# اقرأ الأعداد حتى الصفر\n',
        hint: 'اقرأ x = int(input()) وكرّر ما دام x != 0 مع إضافة x إلى total ثم قراءة القيمة التالية.',
        solution: 'total = 0\nx = int(input())\nwhile x != 0:\n    total += x\n    x = int(input())\nprint(total)',
        stdin: '5\n12\n3\n0',
        checks: [
          { kind: 'code', label: 'استخدام حلقة while', pattern: '\\bwhile\\b' },
          { kind: 'output', label: 'اختبار 5، 12، 3، 0', stdin: ['5', '12', '3', '0'], expected: ['20'], match: 'exact' },
          { kind: 'output', label: 'اختبار 10، -4، 0', stdin: ['10', '-4', '0'], expected: ['6'], match: 'exact' },
        ],
      },
    ],
  },
  {
    id: 'lists',
    title: '10. القوائم (Lists)',
    goal: 'إنشاء القوائم وتعديلها والوصول إلى عناصرها وتطبيق الدوال len وsum وmax وmin عليها.',
    explain: [
      'القائمة تحفظ مجموعة مرتبة من العناصر داخل أقواس مربعة مثل nums = [10, 20, 30]. يبدأ الفهرس من 0، والفهرس -1 يشير إلى العنصر الأخير.',
      'تضيف append() عنصرا في النهاية، ويمكن تصفية القائمة أو تحويل عناصرها بحلقة for أو تعبير قائمة (list comprehension).',
    ],
    example: `tasks = ["تحليل", "تصميم"]
tasks.append("برمجة")
print("الأولى:", tasks[0], "| الأخيرة:", tasks[-1], "| العدد:", len(tasks))`,
    tasks: [
      {
        id: 'py-list-1',
        prompt: 'اقرأ 4 أعداد صحيحة في 4 أسطر، خزّنها في قائمة، ثم اطبع أكبر عدد في السطر الأول ومجموعها في السطر الثاني.',
        starter: 'nums = []\n# أضف الأعداد الأربعة إلى القائمة\n',
        hint: 'استخدم حلقة for _ in range(4): nums.append(int(input())) ثم اطبع max(nums) وsum(nums).',
        solution: 'nums = []\nfor _ in range(4):\n    nums.append(int(input()))\nprint(max(nums))\nprint(sum(nums))',
        stdin: '12\n7\n25\n6',
        checks: [
          { kind: 'code', label: 'استخدام قائمة', pattern: '\\[|\\blist\\s*\\(' },
          { kind: 'output', label: 'اختبار 12، 7، 25، 6', stdin: ['12', '7', '25', '6'], expected: ['25', '50'], match: 'exact' },
          { kind: 'output', label: 'اختبار 3، 9، 4، 4', stdin: ['3', '9', '4', '4'], expected: ['9', '20'], match: 'exact' },
        ],
      },
      {
        id: 'py-list-2',
        prompt: 'اقرأ سطرا يحتوي على أعداد صحيحة مفصولة بمسافات، ثم اطبع قائمة الأعداد الأكبر من أو تساوي 50 بالترتيب نفسه.',
        starter: 'parts = input().split()\n# حوّل الأعداد واحتفظ بـ 50 فأكثر\n',
        hint: 'استخدم passed = [int(x) for x in parts if int(x) >= 50] ثم print(passed).',
        solution: 'parts = input().split()\npassed = [int(x) for x in parts if int(x) >= 50]\nprint(passed)',
        stdin: '40 55 30 88 50',
        checks: [
          { kind: 'output', label: 'تصفية 40 55 30 88 50', stdin: ['40 55 30 88 50'], expected: ['[55, 88, 50]'], match: 'exact' },
          { kind: 'output', label: 'تصفية 10 20 95', stdin: ['10 20 95'], expected: ['[95]'], match: 'exact' },
        ],
      },
    ],
  },
  {
    id: 'dicts',
    title: '11. القواميس (Dictionaries)',
    goal: 'تخزين البيانات بصيغة أزواج مفتاح وقيمة (key: value) والبحث الآمن عبر get().',
    explain: [
      'القاموس يربط كل مفتاح بقيمة داخل أقواس معقوفة، مثل prices = {"pen": 0.5, "book": 3.0}.',
      'الدالة get(key, default) تُرجع القيمة إذا وُجد المفتاح، وإلا تُرجع القيمة الافتراضية دون حدوث KeyError.',
    ],
    example: `stock = {"keyboard": 12, "mouse": 25}
stock["screen"] = 7
print(stock.get("mouse", 0))
print(stock.get("camera", 0))`,
    tasks: [
      {
        id: 'py-dict-1',
        prompt: 'لديك قاموس الأسعار {"pen": 2, "book": 5, "bag": 15}. اقرأ اسم منتج من المدخلات، واطبع سعره إن وُجد أو اطبع «Not found» إن لم يوجد.',
        starter: 'prices = {"pen": 2, "book": 5, "bag": 15}\nitem = input().strip()\n',
        hint: 'استخدم print(prices.get(item, "Not found")).',
        solution: 'prices = {"pen": 2, "book": 5, "bag": 15}\nitem = input().strip()\nprint(prices.get(item, "Not found"))',
        stdin: 'book',
        checks: [
          { kind: 'code', label: 'استخدام القاموس prices', pattern: '\\bprices\\b' },
          { kind: 'output', label: 'البحث عن book', stdin: ['book'], expected: ['5'], match: 'exact' },
          { kind: 'output', label: 'البحث عن منتج غير موجود (ruler)', stdin: ['ruler'], expected: ['Not found'], match: 'exact' },
        ],
      },
      {
        id: 'py-dict-2',
        prompt: 'اكتب دالة اسمها count_letters(word) تُرجع قاموسا يربط كل حرف في الكلمة بعدد مرات تكراره.',
        starter: 'def count_letters(word):\n    # أعد قاموس التكرارات\n    pass\n',
        hint: 'أنشئ قاموسا فارغا counts = {}، وداخل حلقة for ch in word: اكتب counts[ch] = counts.get(ch, 0) + 1 ثم return counts.',
        solution: 'def count_letters(word):\n    counts = {}\n    for ch in word:\n        counts[ch] = counts.get(ch, 0) + 1\n    return counts',
        checks: [
          { kind: 'call', label: 'اختبار الكلمة "btec"', fn: 'count_letters', args: ['btec'], expectedValue: { b: 1, t: 1, e: 1, c: 1 } },
          { kind: 'call', label: 'اختبار الكلمة "amman"', fn: 'count_letters', args: ['amman'], expectedValue: { a: 2, m: 2, n: 1 } },
          { kind: 'call', label: 'اختبار نص فارغ ""', fn: 'count_letters', args: [''], expectedValue: {} },
        ],
      },
    ],
  },
  {
    id: 'functions',
    title: '12. الدوال (Functions)',
    goal: 'تقسيم البرنامج إلى دوال قابلة لإعادة الاستخدام تأخذ معاملات وتُعيد نتيجة عبر return.',
    explain: [
      'تُعرَّف الدالة بكلمة def متبوعة بالاسم والمعاملات بين قوسين، ثم تُعيد النتيجة بكلمة return.',
      'الفرق مهم بين print وreturn: الأولى تعرض النص على الشاشة فقط، أما return فتُسلّم القيمة إلى الجزء الذي استدعى الدالة لاستعمالها لاحقا.',
    ],
    example: `def calc_discount(price, percent):
    return price * (1 - percent / 100)

print(calc_discount(40, 15))`,
    tasks: [
      {
        id: 'py-fn-1',
        prompt: 'اكتب دالة اسمها rectangle_area(width, height) تُعيد مساحة المستطيل (العرض × الارتفاع).',
        starter: 'def rectangle_area(width, height):\n    pass\n',
        hint: 'أضف السطر return width * height داخل الدالة.',
        solution: 'def rectangle_area(width, height):\n    return width * height',
        checks: [
          { kind: 'code', label: 'تعريف الدالة بـ def وreturn', pattern: '\\bdef\\s+rectangle_area\\b[\\s\\S]*\\breturn\\b' },
          { kind: 'call', label: 'اختبار (5, 4) -> 20', fn: 'rectangle_area', args: [5, 4], expectedValue: 20 },
          { kind: 'call', label: 'اختبار (2.5, 4) -> 10.0', fn: 'rectangle_area', args: [2.5, 4], expectedValue: 10, tolerance: 1e-6 },
        ],
      },
      {
        id: 'py-fn-2',
        prompt: 'اكتب دالة اسمها average(numbers) تأخذ قائمة أرقام وتُعيد متوسطها الحسابي، وتُعيد 0 إذا كانت القائمة فارغة.',
        starter: 'def average(numbers):\n    pass\n',
        hint: 'تحقّق أولا: if not numbers: return 0، ثم أعد sum(numbers) / len(numbers).',
        solution: 'def average(numbers):\n    if not numbers:\n        return 0\n    return sum(numbers) / len(numbers)',
        checks: [
          { kind: 'call', label: 'متوسط [10, 20, 30] يساوي 20', fn: 'average', args: [[10, 20, 30]], expectedValue: 20, tolerance: 1e-6 },
          { kind: 'call', label: 'متوسط [5, 6] يساوي 5.5', fn: 'average', args: [[5, 6]], expectedValue: 5.5, tolerance: 1e-6 },
          { kind: 'call', label: 'قائمة فارغة [] تُعيد 0', fn: 'average', args: [[]], expectedValue: 0, tolerance: 1e-6 },
        ],
      },
      {
        id: 'py-fn-3',
        prompt: 'اكتب دالة اسمها is_strong_password(pwd) تُعيد True إذا كان طول كلمة المرور 8 أحرف على الأقل وتحتوي على رقم واحد على الأقل، وإلا False.',
        starter: 'def is_strong_password(pwd):\n    pass\n',
        hint: 'تحقّق من len(pwd) >= 8 ومن وجود حرف رقمي عبر any(c.isdigit() for c in pwd).',
        solution: 'def is_strong_password(pwd):\n    return len(pwd) >= 8 and any(c.isdigit() for c in pwd)',
        checks: [
          { kind: 'call', label: 'كلمة مرور قوية "Btec2026"', fn: 'is_strong_password', args: ['Btec2026'], expectedValue: true },
          { kind: 'call', label: 'كلمة قصيرة "Ab12"', fn: 'is_strong_password', args: ['Ab12'], expectedValue: false },
          { kind: 'call', label: 'كلمة بلا أرقام "Password"', fn: 'is_strong_password', args: ['Password'], expectedValue: false },
        ],
      },
    ],
  },
  {
    id: 'text-processing',
    title: '13. معالجة النصوص وتقسيمها (split & CSV)',
    goal: 'تحليل سطور البيانات النصية مثل ملفات CSV باستخدام splitlines() وsplit() وjoin().',
    explain: [
      'عند قراءة بيانات من ملف نصي أو سجل CSV، نقسم النص إلى سطور عبر splitlines() ثم نقسم كل سطر عند الفاصلة عبر split(",").',
      'تساعد هذه الطريقة على حساب المجاميع وتصفية السجلات دون الحاجة إلى برامج خارجية.',
    ],
    example: `csv_data = """Ali,85
Noor,92
Tariq,78"""

for row in csv_data.splitlines():
    name, mark = row.split(",")
    print(f"{name}: {int(mark)}")`,
    tasks: [
      {
        id: 'py-text-1',
        prompt: 'اكتب دالة اسمها sum_csv_column(text) تستقبل نصا متعدد السطور بصيغة «الاسم,الدرجة» وتُعيد مجموع الدرجات كعدد صحيح.',
        starter: 'def sum_csv_column(text):\n    # قسّم السطور ثم افصل عند الفاصلة\n    pass\n',
        hint: 'مرّ على text.splitlines()، وتجاهل السطور الفارغة، ثم افصل كل سطر بـ split(",") واجمع int(parts[1]).',
        solution: 'def sum_csv_column(text):\n    total = 0\n    for line in text.splitlines():\n        if line.strip():\n            parts = line.split(",")\n            total += int(parts[1].strip())\n    return total',
        checks: [
          { kind: 'call', label: 'مجموع درجات 3 طلاب', fn: 'sum_csv_column', args: ['Ali,80\nSara,90\nOmar,70'], expectedValue: 240 },
          { kind: 'call', label: 'مجموع سطرين مع مسافات', fn: 'sum_csv_column', args: ['Lina, 55\nZaid, 45\n'], expectedValue: 100 },
        ],
      },
      {
        id: 'py-text-2',
        prompt: 'اكتب دالة اسمها extract_usernames(emails_line) تستقبل سطرا فيه عناوين بريد مفصولة بفواصل منقوطة (;) وتُعيد قائمة بأسماء المستخدمين (الجزء الذي يسبق @) منزوعة المسافات.',
        starter: 'def extract_usernames(emails_line):\n    pass\n',
        hint: 'قسّم عند ";" ثم لكل بريد خذ الجزء الأول من split("@")[0].strip().',
        solution: 'def extract_usernames(emails_line):\n    result = []\n    for item in emails_line.split(";"):\n        if "@" in item:\n            result.append(item.split("@")[0].strip())\n    return result',
        checks: [
          { kind: 'call', label: 'استخراج 3 أسماء مستخدمين', fn: 'extract_usernames', args: ['ali@school.jo; sara@school.jo; omar@btec.jo'], expectedValue: ['ali', 'sara', 'omar'] },
          { kind: 'call', label: 'استخراج اسم واحد', fn: 'extract_usernames', args: ['noor@afaq.edu'], expectedValue: ['noor'] },
        ],
      },
    ],
  },
  {
    id: 'exceptions',
    title: '14. معالجة الأخطاء (try / except)',
    goal: 'حماية البرنامج من التوقف المفاجئ عند إدخال بيانات خاطئة أو القسمة على صفر.',
    explain: [
      'ضع الشيفرة التي قد تفشل داخل كتلة try، وحدّد في except نوع الخطأ المتوقع مثل ValueError أو ZeroDivisionError.',
      'تجعلك معالجة الاستثناءات تبني برامج موثوقة تتعامل بهدوء مع أخطاء المستخدم.',
    ],
    example: `def to_int(text):
    try:
        return int(text)
    except ValueError:
        return 0

print(to_int("42"), to_int("abc"))`,
    tasks: [
      {
        id: 'py-exc-1',
        prompt: 'اكتب دالة اسمها safe_divide(a, b) تُعيد ناتج a / b، وإذا كانت b تساوي صفرا تُعيد None بدلا من حدوث خطأ.',
        starter: 'def safe_divide(a, b):\n    # استخدم try / except ZeroDivisionError\n    pass\n',
        hint: 'ضع return a / b داخل try، وفي except ZeroDivisionError: أعد None.',
        solution: 'def safe_divide(a, b):\n    try:\n        return a / b\n    except ZeroDivisionError:\n        return None',
        checks: [
          { kind: 'code', label: 'استخدام try وexcept', pattern: '\\btry\\s*:[\\s\\S]*\\bexcept\\b' },
          { kind: 'call', label: 'قسمة عادية (10, 2) -> 5.0', fn: 'safe_divide', args: [10, 2], expectedValue: 5, tolerance: 1e-6 },
          { kind: 'call', label: 'القسمة على صفر (7, 0) -> None', fn: 'safe_divide', args: [7, 0], expectedValue: null },
        ],
      },
      {
        id: 'py-exc-2',
        prompt: 'اكتب دالة اسمها parse_numbers(items) تستقبل قائمة نصوص، وتُعيد قائمة بالأعداد الصحيحة الصالحة فقط، متجاهلة أي عنصر يسبب ValueError.',
        starter: 'def parse_numbers(items):\n    result = []\n    # حوّل كل عنصر داخل try/except\n    return result\n',
        hint: 'داخل حلقة for s in items: حاول result.append(int(s)) وتجاهل ValueError بكلمة pass.',
        solution: 'def parse_numbers(items):\n    result = []\n    for s in items:\n        try:\n            result.append(int(s))\n        except ValueError:\n            pass\n    return result',
        checks: [
          { kind: 'code', label: 'استخدام try وexcept', pattern: '\\btry\\s*:[\\s\\S]*\\bexcept\\b' },
          { kind: 'call', label: 'تصفية ["10", "abc", "25", "", "-3"]', fn: 'parse_numbers', args: [['10', 'abc', '25', '', '-3']], expectedValue: [10, 25, -3] },
          { kind: 'call', label: 'قائمة بلا أرقام ["x", "y"]', fn: 'parse_numbers', args: [['x', 'y']], expectedValue: [] },
        ],
      },
    ],
  },
  {
    id: 'classes',
    title: '15. الأصناف والكائنات (Classes)',
    goal: 'إنشاء صنف (class) بخصائص في __init__ وطرق (methods) لتنظيم البيانات والسلوك معا.',
    explain: [
      'الصنف قالب لبناء كائنات متشابهة. تُستدعى الدالة __init__(self, ...) تلقائيا عند إنشاء كائن جديد لتهيئة خصائصه.',
      'المعامل self يشير إلى الكائن نفسه، ويمكن إضافة طرق داخل الصنف لقراءة خصائصه أو تعديلها.',
    ],
    example: `class Product:
    def __init__(self, name, price):
        self.name = name
        self.price = price

    def apply_tax(self, rate):
        return round(self.price * (1 + rate), 2)

p = Product("دفتر", 2.0)
print(p.name, p.apply_tax(0.16))`,
    tasks: [
      {
        id: 'py-cls-1',
        prompt: 'أنشئ صنفا اسمه Student يأخذ (name, score) في __init__، وله طريقة passed() تُعيد True إذا كانت score >= 50 وإلا False.',
        starter: 'class Student:\n    def __init__(self, name, score):\n        pass\n',
        hint: 'خزّن self.name = name وself.score = score، ثم عرّف def passed(self): return self.score >= 50.',
        solution: 'class Student:\n    def __init__(self, name, score):\n        self.name = name\n        self.score = score\n\n    def passed(self):\n        return self.score >= 50',
        checks: [
          { kind: 'code', label: 'تعريف صنف Student', pattern: '\\bclass\\s+Student\\b' },
          { kind: 'call', label: 'طالب ناجح (score = 72)', evalExpr: 'Student("Ali", 72).passed()', expectedValue: true },
          { kind: 'call', label: 'طالب راسب (score = 45)', evalExpr: 'Student("Omar", 45).passed()', expectedValue: false },
          { kind: 'call', label: 'حفظ الاسم في خاصية name', evalExpr: 'Student("Noor", 88).name', expectedValue: 'Noor' },
        ],
      },
      {
        id: 'py-cls-2',
        prompt: 'أنشئ صنفا اسمه BankAccount يبدأ برصيد balance=0 في __init__(self, balance=0)، وله طريقتان: deposit(amount) تزيد الرصيد، وwithdraw(amount) تطرح المبلغ إذا كان الرصيد كافيا وتُعيد True وإلا لا تغيّر الرصيد وتُعيد False.',
        starter: 'class BankAccount:\n    def __init__(self, balance=0):\n        self.balance = balance\n',
        hint: 'في deposit أضف amount إلى self.balance. في withdraw تحقّق من amount <= self.balance قبل الطرح.',
        solution: 'class BankAccount:\n    def __init__(self, balance=0):\n        self.balance = balance\n\n    def deposit(self, amount):\n        self.balance += amount\n\n    def withdraw(self, amount):\n        if amount <= self.balance:\n            self.balance -= amount\n            return True\n        return False',
        checks: [
          { kind: 'code', label: 'تعريف صنف BankAccount', pattern: '\\bclass\\s+BankAccount\\b' },
          { kind: 'call', label: 'الإيداع والسحب الناجح', evalExpr: '((a := BankAccount(100)), a.deposit(50), a.withdraw(40), a.balance)[-1]', expectedValue: 110 },
          { kind: 'call', label: 'رفض السحب إذا تجاوز الرصيد', evalExpr: '((a := BankAccount(30)), (a.withdraw(50), a.balance))[-1]', expectedValue: [false, 30] },
        ],
      },
    ],
  },
];

/**
 * Builds a single Python script that executes the student's code in an isolated namespace,
 * runs every check in `task.checks`, and prints exactly one JSON line:
 *   {"passed": bool, "details": [{"ok": bool, "message": "..."}]}
 */
export function buildCheck(task: PythonTask, studentCode: string): string {
  const codeJson = JSON.stringify(studentCode);
  const checksJson = JSON.stringify(task.checks);

  return `import io, json, math, re, sys, traceback

_STUDENT_CODE = json.loads(${JSON.stringify(codeJson)})
_CHECKS = json.loads(${JSON.stringify(checksJson)})

def _strip_comments(src):
    out = []
    for line in src.splitlines():
        s = line.strip()
        if s.startswith('#'):
            continue
        out.append(line)
    return '\\n'.join(out)

def _run_code(stdin_lines):
    buf = io.StringIO()
    it = iter(stdin_lines or [])
    def _fake_input(prompt=''):
        try:
            return next(it)
        except StopIteration:
            raise EOFError('No more input lines')
    ns = {'__name__': '__main__', 'input': _fake_input}
    old_out, old_err = sys.stdout, sys.stderr
    sys.stdout = buf
    sys.stderr = buf
    err = None
    try:
        compiled = compile(_STUDENT_CODE, 'student.py', 'exec')
        exec(compiled, ns, ns)
    except Exception as e:
        err = f"{type(e).__name__}: {e}"
    finally:
        sys.stdout = old_out
        sys.stderr = old_err
    return buf.getvalue(), ns, err

def _equal(actual, expected, tol=None):
    if isinstance(expected, bool) or isinstance(actual, bool):
        return type(actual) is type(expected) and actual == expected
    if expected is None:
        return actual is None
    if isinstance(expected, (int, float)) and isinstance(actual, (int, float)):
        if tol is not None:
            return math.isfinite(actual) and abs(actual - expected) <= tol
        return actual == expected
    if isinstance(expected, list) and isinstance(actual, (list, tuple)):
        return len(actual) == len(expected) and all(_equal(a, b, tol) for a, b in zip(actual, expected))
    if isinstance(expected, dict) and isinstance(actual, dict):
        if set(actual.keys()) != set(expected.keys()):
            return False
        return all(_equal(actual[k], expected[k], tol) for k in expected)
    return actual == expected

_details = []
_code_stripped = _strip_comments(_STUDENT_CODE)
_cached_ns = None
_cached_err = None

for _chk in _CHECKS:
    _kind = _chk.get('kind')
    _label = _chk.get('label', 'اختبار')

    if _kind == 'code':
        _pat = _chk.get('pattern', '')
        _forbid = _chk.get('forbid')
        _ok = bool(re.search(_pat, _code_stripped, re.MULTILINE))
        if _ok and _forbid and re.search(_forbid, _code_stripped, re.MULTILINE):
            _ok = False
        if _ok:
            _details.append({'ok': True, 'message': f'{_label}: متحقق'})
        else:
            _details.append({'ok': False, 'message': f'{_label}: لم يُعثر على البنية المطلوبة في الشيفرة'})

    elif _kind == 'output':
        _stdin = _chk.get('stdin') or []
        _out, _, _err = _run_code(_stdin)
        if _err is not None:
            _details.append({'ok': False, 'message': f'{_label}: توقف التشغيل بسبب خطأ ({_err})'})
            continue
        _lines = [l.strip() for l in _out.splitlines() if l.strip() != '']
        _expected = [str(x).strip() for x in (_chk.get('expected') or [])]
        _mode = _chk.get('match', 'exact')
        if _mode == 'nonempty':
            _ok = len(_lines) > 0
        elif _mode == 'contains':
            _joined = '\\n'.join(_lines)
            _ok = all(e in _joined for e in _expected)
        else:
            _ok = _lines == _expected
        if _ok:
            _details.append({'ok': True, 'message': f'{_label}: صحيح'})
        else:
            _got_preview = ' | '.join(_lines) if _lines else 'لا توجد مخرجات'
            _exp_preview = ' | '.join(_expected)
            _details.append({'ok': False, 'message': f'{_label}: المتوقع ({_exp_preview})، لكن المخرج كان ({_got_preview})'})

    elif _kind == 'call':
        if _cached_ns is None and _cached_err is None:
            _, _cached_ns, _cached_err = _run_code([])
        if _cached_err is not None:
            _details.append({'ok': False, 'message': f'{_label}: تعذّر تحميل الشيفرة ({_cached_err})'})
            continue
        try:
            if _chk.get('evalExpr'):
                _val = eval(_chk['evalExpr'], _cached_ns, _cached_ns)
            else:
                _fn_name = _chk.get('fn', '')
                if _fn_name not in _cached_ns or not callable(_cached_ns[_fn_name]):
                    _details.append({'ok': False, 'message': f'{_label}: لم يتم تعريف الدالة {_fn_name}'})
                    continue
                _args = _chk.get('args') or []
                _val = _cached_ns[_fn_name](*_args)
            _exp = _chk.get('expectedValue')
            _tol = _chk.get('tolerance')
            if _equal(_val, _exp, _tol):
                _details.append({'ok': True, 'message': f'{_label}: صحيح'})
            else:
                _details.append({'ok': False, 'message': f'{_label}: القيمة المتوقعة ({_exp!r})، لكن الدالة أعادت ({_val!r})'})
        except Exception as _e:
            _details.append({'ok': False, 'message': f'{_label}: خطأ أثناء الاستدعاء ({type(_e).__name__}: {_e})'})

_passed = len(_details) > 0 and all(d['ok'] for d in _details)
print(json.dumps({'passed': _passed, 'details': _details}, ensure_ascii=False))
`;
}

export function parseCheck(out: string): CheckReport {
  const lines = out
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  for (let i = lines.length - 1; i >= 0; i -= 1) {
    try {
      const parsed = JSON.parse(lines[i]) as unknown;
      if (
        parsed &&
        typeof parsed === 'object' &&
        'passed' in parsed &&
        'details' in parsed &&
        Array.isArray((parsed as CheckReport).details)
      ) {
        const rep = parsed as CheckReport;
        return {
          passed: Boolean(rep.passed),
          details: rep.details.map((d) => ({
            ok: Boolean(d?.ok),
            message: typeof d?.message === 'string' ? d.message : '',
          })),
        };
      }
    } catch {
      // keep looking backwards
    }
  }
  return {
    passed: false,
    details: [{ ok: false, message: 'تعذّر قراءة نتيجة الفحص. تأكد من خلو الشيفرة من أخطاء التشغيل.' }],
  };
}
