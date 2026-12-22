import { run, type Stmt } from './flow-engine';

export type ChallengeLevel = 'مبتدئ' | 'متوسط' | 'متقدم';

export interface TestCase {
  inputs: string[];
  expected: string[];
}

export interface FlowChallenge {
  id: string;
  title: string;
  level: ChallengeLevel;
  description: string;
  hint: string;
  starter: Stmt[];
  tests: TestCase[];
  solution: Stmt[];
}

export interface BugChallenge {
  id: string;
  title: string;
  level: ChallengeLevel;
  description: string;
  bugStmtId: string;
  hint: string;
  explanation: string;
  starter: Stmt[];
  tests: TestCase[];
  solution: Stmt[];
}

export interface ChallengeEval {
  passed: boolean;
  passedCount: number;
  total: number;
  results: {
    inputs: string[];
    expected: string[];
    actual: string[];
    ok: boolean;
    error?: string;
    stopped: boolean;
  }[];
}

export function evaluateTests(program: Stmt[], tests: TestCase[]): ChallengeEval {
  const results = tests.map((t) => {
    const res = run(program, t.inputs);
    const ok =
      !res.error &&
      !res.stopped &&
      res.outputs.length === t.expected.length &&
      res.outputs.every((o, i) => o.trim() === t.expected[i].trim());
    return {
      inputs: t.inputs,
      expected: t.expected,
      actual: res.outputs,
      ok,
      error: res.error?.message,
      stopped: res.stopped,
    };
  });
  const passedCount = results.filter((r) => r.ok).length;
  return {
    passed: passedCount === results.length,
    passedCount,
    total: results.length,
    results,
  };
}

export const FLOW_CHALLENGES: FlowChallenge[] = [
  /* ===================== مبتدئ (5 تحديات) ===================== */
  {
    id: 'sum-two',
    title: 'مجموع عددين',
    level: 'مبتدئ',
    description: 'اقرأ عددين من المستخدم، ثم اطبع مجموعهما.',
    hint: 'استخدم أمرَي إدخال للمتغيرين أ و ب، ثم احسب المجموع واطبعه.',
    starter: [
      { id: 's1', kind: 'input', varName: 'أ', inputType: 'number' },
      { id: 's2', kind: 'input', varName: 'ب', inputType: 'number' },
    ],
    tests: [
      { inputs: ['4', '7'], expected: ['11'] },
      { inputs: ['-5', '12'], expected: ['7'] },
      { inputs: ['0', '0'], expected: ['0'] },
    ],
    solution: [
      { id: 's1', kind: 'input', varName: 'أ', inputType: 'number' },
      { id: 's2', kind: 'input', varName: 'ب', inputType: 'number' },
      { id: 's3', kind: 'assign', varName: 'المجموع', expr: 'أ + ب' },
      { id: 's4', kind: 'output', expr: 'المجموع' },
    ],
  },
  {
    id: 'even-odd',
    title: 'زوجي أم فردي',
    level: 'مبتدئ',
    description: 'اقرأ عددا صحيحا، واطبع «زوجي» إذا كان يقبل القسمة على 2، وإلا فاطبع «فردي».',
    hint: 'استخدم باقي القسمة: ن % 2 == 0 داخل كتلة «إذا».',
    starter: [
      { id: 'eo1', kind: 'input', varName: 'ن', inputType: 'int' },
    ],
    tests: [
      { inputs: ['8'], expected: ['زوجي'] },
      { inputs: ['15'], expected: ['فردي'] },
      { inputs: ['0'], expected: ['زوجي'] },
      { inputs: ['-3'], expected: ['فردي'] },
    ],
    solution: [
      { id: 'eo1', kind: 'input', varName: 'ن', inputType: 'int' },
      {
        id: 'eo2',
        kind: 'if',
        condition: 'ن % 2 == 0',
        thenBody: [{ id: 'eo3', kind: 'output', expr: '"زوجي"' }],
        elseBody: [{ id: 'eo4', kind: 'output', expr: '"فردي"' }],
      },
    ],
  },
  {
    id: 'largest-three',
    title: 'الأكبر بين ثلاثة أعداد',
    level: 'مبتدئ',
    description: 'اقرأ ثلاثة أعداد (أ، ب، ج)، واطبع العدد الأكبر بينها.',
    hint: 'افترض أن الأكبر = أ، ثم قارنه مع ب ومع ج باستخدام شرطين متتاليين.',
    starter: [
      { id: 'l1', kind: 'input', varName: 'أ', inputType: 'number' },
      { id: 'l2', kind: 'input', varName: 'ب', inputType: 'number' },
      { id: 'l3', kind: 'input', varName: 'ج', inputType: 'number' },
    ],
    tests: [
      { inputs: ['3', '9', '5'], expected: ['9'] },
      { inputs: ['14', '2', '7'], expected: ['14'] },
      { inputs: ['-5', '-2', '-10'], expected: ['-2'] },
      { inputs: ['6', '6', '6'], expected: ['6'] },
    ],
    solution: [
      { id: 'l1', kind: 'input', varName: 'أ', inputType: 'number' },
      { id: 'l2', kind: 'input', varName: 'ب', inputType: 'number' },
      { id: 'l3', kind: 'input', varName: 'ج', inputType: 'number' },
      { id: 'l4', kind: 'assign', varName: 'الأكبر', expr: 'أ' },
      {
        id: 'l5',
        kind: 'if',
        condition: 'ب > الأكبر',
        thenBody: [{ id: 'l6', kind: 'assign', varName: 'الأكبر', expr: 'ب' }],
        elseBody: [],
      },
      {
        id: 'l7',
        kind: 'if',
        condition: 'ج > الأكبر',
        thenBody: [{ id: 'l8', kind: 'assign', varName: 'الأكبر', expr: 'ج' }],
        elseBody: [],
      },
      { id: 'l9', kind: 'output', expr: 'الأكبر' },
    ],
  },
  {
    id: 'discount-calc',
    title: 'حاسبة الخصم التجاري',
    level: 'مبتدئ',
    description: 'اقرأ قيمة الفاتورة. إذا كانت 100 أو أكثر فاحسب خصما قدره 20%، وإذا كانت 50 أو أكثر فاحسب خصما قدره 10%، وإلا فلا خصم. اطبع المبلغ النهائي بعد الخصم.',
    hint: 'تحقق من الشرط الأعلى (السعر >= 100) أولا، ثم داخل فرع «وإلا» تحقق من (السعر >= 50).',
    starter: [
      { id: 'd1', kind: 'input', varName: 'السعر', inputType: 'number' },
    ],
    tests: [
      { inputs: ['120'], expected: ['96'] },
      { inputs: ['100'], expected: ['80'] },
      { inputs: ['60'], expected: ['54'] },
      { inputs: ['30'], expected: ['30'] },
    ],
    solution: [
      { id: 'd1', kind: 'input', varName: 'السعر', inputType: 'number' },
      {
        id: 'd2',
        kind: 'if',
        condition: 'السعر >= 100',
        thenBody: [{ id: 'd3', kind: 'assign', varName: 'النهائي', expr: 'السعر * 0.8' }],
        elseBody: [
          {
            id: 'd4',
            kind: 'if',
            condition: 'السعر >= 50',
            thenBody: [{ id: 'd5', kind: 'assign', varName: 'النهائي', expr: 'السعر * 0.9' }],
            elseBody: [{ id: 'd6', kind: 'assign', varName: 'النهائي', expr: 'السعر' }],
          },
        ],
      },
      { id: 'd7', kind: 'output', expr: 'النهائي' },
    ],
  },
  {
    id: 'grade-boundaries',
    title: 'حدود التقدير المدرسي',
    level: 'مبتدئ',
    description: 'اقرأ العلامة (0 إلى 100) واطبع التقدير: 90 فأعلى «ممتاز»، 80 فأعلى «جيد جدا»، 70 فأعلى «جيد»، 50 فأعلى «مقبول»، وأقل من 50 «راسب».',
    hint: 'رتّب الشروط تنازليا من 90 حتى 50 داخل فروع «وإلا».',
    starter: [
      { id: 'g1', kind: 'input', varName: 'العلامة', inputType: 'number' },
    ],
    tests: [
      { inputs: ['95'], expected: ['ممتاز'] },
      { inputs: ['82'], expected: ['جيد جدا'] },
      { inputs: ['70'], expected: ['جيد'] },
      { inputs: ['55'], expected: ['مقبول'] },
      { inputs: ['42'], expected: ['راسب'] },
    ],
    solution: [
      { id: 'g1', kind: 'input', varName: 'العلامة', inputType: 'number' },
      {
        id: 'g2',
        kind: 'if',
        condition: 'العلامة >= 90',
        thenBody: [{ id: 'g3', kind: 'output', expr: '"ممتاز"' }],
        elseBody: [
          {
            id: 'g4',
            kind: 'if',
            condition: 'العلامة >= 80',
            thenBody: [{ id: 'g5', kind: 'output', expr: '"جيد جدا"' }],
            elseBody: [
              {
                id: 'g6',
                kind: 'if',
                condition: 'العلامة >= 70',
                thenBody: [{ id: 'g7', kind: 'output', expr: '"جيد"' }],
                elseBody: [
                  {
                    id: 'g8',
                    kind: 'if',
                    condition: 'العلامة >= 50',
                    thenBody: [{ id: 'g9', kind: 'output', expr: '"مقبول"' }],
                    elseBody: [{ id: 'g10', kind: 'output', expr: '"راسب"' }],
                  },
                ],
              },
            ],
          },
        ],
      },
    ],
  },

  /* ===================== متوسط (5 تحديات) ===================== */
  {
    id: 'mult-table',
    title: 'جدول الضرب (1 إلى 5)',
    level: 'متوسط',
    description: 'اقرأ عددا صحيحا ن، ثم اطبع نواتج ضربه من 1 إلى 5 (سطر لكل ناتج).',
    hint: 'استخدم حلقة «لكل» لعدّاد من 1 إلى 5، واطبع (ن * العدّاد) في كل دورة.',
    starter: [
      { id: 'm1', kind: 'input', varName: 'ن', inputType: 'int' },
    ],
    tests: [
      { inputs: ['3'], expected: ['3', '6', '9', '12', '15'] },
      { inputs: ['7'], expected: ['7', '14', '21', '28', '35'] },
      { inputs: ['0'], expected: ['0', '0', '0', '0', '0'] },
    ],
    solution: [
      { id: 'm1', kind: 'input', varName: 'ن', inputType: 'int' },
      {
        id: 'm2',
        kind: 'for',
        varName: 'ع',
        start: '1',
        end: '5',
        step: '1',
        body: [{ id: 'm3', kind: 'output', expr: 'ن * ع' }],
      },
    ],
  },
  {
    id: 'factorial',
    title: 'مضروب العدد (Factorial)',
    level: 'متوسط',
    description: 'اقرأ عددا صحيحا غير سالب ن، واحسب مضروبه (ن!) ثم اطبعه. تذكّر أن مضروب 0 يساوي 1.',
    hint: 'ابدأ بمتغير الناتج = 1، ثم اضربه في كل عدد من 1 إلى ن داخل حلقة «لكل».',
    starter: [
      { id: 'f1', kind: 'input', varName: 'ن', inputType: 'int' },
    ],
    tests: [
      { inputs: ['5'], expected: ['120'] },
      { inputs: ['1'], expected: ['1'] },
      { inputs: ['0'], expected: ['1'] },
      { inputs: ['6'], expected: ['720'] },
    ],
    solution: [
      { id: 'f1', kind: 'input', varName: 'ن', inputType: 'int' },
      { id: 'f2', kind: 'assign', varName: 'الناتج', expr: '1' },
      {
        id: 'f3',
        kind: 'for',
        varName: 'ع',
        start: '1',
        end: 'ن',
        step: '1',
        body: [{ id: 'f4', kind: 'assign', varName: 'الناتج', expr: 'الناتج * ع' }],
      },
      { id: 'f5', kind: 'output', expr: 'الناتج' },
    ],
  },
  {
    id: 'avg-until-zero',
    title: 'المتوسط الحسابي حتى الصفر',
    level: 'متوسط',
    description: 'اقرأ أعدادا متتالية حتى يُدخل المستخدم العدد 0 (لا يدخل الصفر في الحساب)، ثم اطبع المتوسط الحسابي لها. إذا كان أول مدخل 0 فاطبع 0.',
    hint: 'اقرأ العدد الأول قبل حلقة «طالما العدد != 0»، واجمع الأعداد والعدد الكلي ثم اقرأ العدد التالي في نهاية الحلقة.',
    starter: [
      { id: 'a1', kind: 'assign', varName: 'المجموع', expr: '0' },
      { id: 'a2', kind: 'assign', varName: 'العدد', expr: '0' },
    ],
    tests: [
      { inputs: ['10', '20', '30', '0'], expected: ['20'] },
      { inputs: ['5', '15', '0'], expected: ['10'] },
      { inputs: ['0'], expected: ['0'] },
    ],
    solution: [
      { id: 'a1', kind: 'assign', varName: 'المجموع', expr: '0' },
      { id: 'a2', kind: 'assign', varName: 'العدد', expr: '0' },
      { id: 'a3', kind: 'input', varName: 'قيمة', inputType: 'number' },
      {
        id: 'a4',
        kind: 'while',
        condition: 'قيمة != 0',
        body: [
          { id: 'a5', kind: 'assign', varName: 'المجموع', expr: 'المجموع + قيمة' },
          { id: 'a6', kind: 'assign', varName: 'العدد', expr: 'العدد + 1' },
          { id: 'a7', kind: 'input', varName: 'قيمة', inputType: 'number' },
        ],
      },
      {
        id: 'a8',
        kind: 'if',
        condition: 'العدد > 0',
        thenBody: [{ id: 'a9', kind: 'output', expr: 'المجموع / العدد' }],
        elseBody: [{ id: 'a10', kind: 'output', expr: '0' }],
      },
    ],
  },
  {
    id: 'sum-evens',
    title: 'مجموع الأعداد الزوجية حتى ن',
    level: 'متوسط',
    description: 'اقرأ عددا صحيحا موجبا ن، واطبع مجموع جميع الأعداد الزوجية من 2 إلى ن.',
    hint: 'يمكنك استخدام حلقة «لكل» تبدأ من 2 حتى ن بخطوة 2، أو فحص ن % 2 == 0 داخل الحلقة.',
    starter: [
      { id: 'se1', kind: 'input', varName: 'ن', inputType: 'int' },
    ],
    tests: [
      { inputs: ['10'], expected: ['30'] },
      { inputs: ['7'], expected: ['12'] },
      { inputs: ['1'], expected: ['0'] },
    ],
    solution: [
      { id: 'se1', kind: 'input', varName: 'ن', inputType: 'int' },
      { id: 'se2', kind: 'assign', varName: 'المجموع', expr: '0' },
      {
        id: 'se3',
        kind: 'for',
        varName: 'ع',
        start: '2',
        end: 'ن',
        step: '2',
        body: [{ id: 'se4', kind: 'assign', varName: 'المجموع', expr: 'المجموع + ع' }],
      },
      { id: 'se5', kind: 'output', expr: 'المجموع' },
    ],
  },
  {
    id: 'count-digits',
    title: 'عدّ خانات العدد',
    level: 'متوسط',
    description: 'اقرأ عددا صحيحا موجبا (مثل 4082)، واطبع عدد خاناته (مثال: 4). إذا أُدخل 0 فاطبع 1.',
    hint: 'اقسم العدد قسمة صحيحة على 10 (ن // 10) داخل حلقة «طالما ن > 0» مع زيادة العدّاد.',
    starter: [
      { id: 'cd1', kind: 'input', varName: 'ن', inputType: 'int' },
    ],
    tests: [
      { inputs: ['4082'], expected: ['4'] },
      { inputs: ['7'], expected: ['1'] },
      { inputs: ['100000'], expected: ['6'] },
      { inputs: ['0'], expected: ['1'] },
    ],
    solution: [
      { id: 'cd1', kind: 'input', varName: 'ن', inputType: 'int' },
      {
        id: 'cd2',
        kind: 'if',
        condition: 'ن == 0',
        thenBody: [{ id: 'cd3', kind: 'output', expr: '1' }],
        elseBody: [
          { id: 'cd4', kind: 'assign', varName: 'الخانات', expr: '0' },
          {
            id: 'cd5',
            kind: 'while',
            condition: 'ن > 0',
            body: [
              { id: 'cd6', kind: 'assign', varName: 'ن', expr: 'ن // 10' },
              { id: 'cd7', kind: 'assign', varName: 'الخانات', expr: 'الخانات + 1' },
            ],
          },
          { id: 'cd8', kind: 'output', expr: 'الخانات' },
        ],
      },
    ],
  },

  /* ===================== متقدم (5 تحديات) ===================== */
  {
    id: 'prime-test',
    title: 'اختبار العدد الأولي (Prime)',
    level: 'متقدم',
    description: 'اقرأ عددا صحيحا ن. اطبع «أولي» إذا كان عددا أوليا، و«غير أولي» فيما عدا ذلك (تذكّر أن 1 وأقل غير أولي).',
    hint: 'افترض أن أولي = صواب إذا كان ن >= 2، ثم افحص القواسم ع من 2 حتى صحيح(جذر(ن)).',
    starter: [
      { id: 'p1', kind: 'input', varName: 'ن', inputType: 'int' },
    ],
    tests: [
      { inputs: ['7'], expected: ['أولي'] },
      { inputs: ['2'], expected: ['أولي'] },
      { inputs: ['9'], expected: ['غير أولي'] },
      { inputs: ['1'], expected: ['غير أولي'] },
      { inputs: ['29'], expected: ['أولي'] },
    ],
    solution: [
      { id: 'p1', kind: 'input', varName: 'ن', inputType: 'int' },
      {
        id: 'p2',
        kind: 'if',
        condition: 'ن < 2',
        thenBody: [{ id: 'p3', kind: 'output', expr: '"غير أولي"' }],
        elseBody: [
          { id: 'p4', kind: 'assign', varName: 'أولي', expr: 'صواب' },
          { id: 'p5', kind: 'assign', varName: 'ق', expr: '2' },
          {
            id: 'p6',
            kind: 'while',
            condition: 'ق * ق <= ن و أولي',
            body: [
              {
                id: 'p7',
                kind: 'if',
                condition: 'ن % ق == 0',
                thenBody: [{ id: 'p8', kind: 'assign', varName: 'أولي', expr: 'خطأ' }],
                elseBody: [],
              },
              { id: 'p9', kind: 'assign', varName: 'ق', expr: 'ق + 1' },
            ],
          },
          {
            id: 'p10',
            kind: 'if',
            condition: 'أولي',
            thenBody: [{ id: 'p11', kind: 'output', expr: '"أولي"' }],
            elseBody: [{ id: 'p12', kind: 'output', expr: '"غير أولي"' }],
          },
        ],
      },
    ],
  },
  {
    id: 'guess-loop',
    title: 'حلقة التخمين',
    level: 'متقدم',
    description: 'اقرأ العدد السري أولا، ثم اقرأ تخمينات متتالية حتى يطابق التخمين العدد السري. اطبع «أكبر» إذا كان السري أكبر من التخمين، و«أصغر» إذا كان السري أصغر، وعند المطابقة اطبع «صحيح» وتوقّف.',
    hint: 'اقرأ التخمين الأول قبل حلقة «طالما التخمين != السري»، وداخل الحلقة وجّه اللاعب ثم اقرأ تخمينا جديدا.',
    starter: [
      { id: 'gl1', kind: 'input', varName: 'السري', inputType: 'int' },
    ],
    tests: [
      { inputs: ['50', '30', '70', '50'], expected: ['أكبر', 'أصغر', 'صحيح'] },
      { inputs: ['12', '12'], expected: ['صحيح'] },
      { inputs: ['8', '20', '10', '5', '8'], expected: ['أصغر', 'أصغر', 'أكبر', 'صحيح'] },
    ],
    solution: [
      { id: 'gl1', kind: 'input', varName: 'السري', inputType: 'int' },
      { id: 'gl2', kind: 'input', varName: 'تخمين', inputType: 'int' },
      {
        id: 'gl3',
        kind: 'while',
        condition: 'تخمين != السري',
        body: [
          {
            id: 'gl4',
            kind: 'if',
            condition: 'السري > تخمين',
            thenBody: [{ id: 'gl5', kind: 'output', expr: '"أكبر"' }],
            elseBody: [{ id: 'gl6', kind: 'output', expr: '"أصغر"' }],
          },
          { id: 'gl7', kind: 'input', varName: 'تخمين', inputType: 'int' },
        ],
      },
      { id: 'gl8', kind: 'output', expr: '"صحيح"' },
    ],
  },
  {
    id: 'fizzbuzz',
    title: 'تحدي FizzBuzz',
    level: 'متقدم',
    description: 'اقرأ عددا صحيحا ن، ولكل عدد من 1 إلى ن: اطبع "FizzBuzz" إذا كان يقبل القسمة على 3 و 5 معا، أو "Fizz" إذا كان على 3 فقط، أو "Buzz" إذا كان على 5 فقط، وإلا فاطبع العدد نفسه.',
    hint: 'افحص الشرط المركب (ع % 3 == 0 و ع % 5 == 0) قبل فحص 3 أو 5 منفردين.',
    starter: [
      { id: 'fb1', kind: 'input', varName: 'ن', inputType: 'int' },
    ],
    tests: [
      { inputs: ['6'], expected: ['1', '2', 'Fizz', '4', 'Buzz', 'Fizz'] },
      { inputs: ['15'], expected: ['1', '2', 'Fizz', '4', 'Buzz', 'Fizz', '7', '8', 'Fizz', 'Buzz', '11', 'Fizz', '13', '14', 'FizzBuzz'] },
    ],
    solution: [
      { id: 'fb1', kind: 'input', varName: 'ن', inputType: 'int' },
      {
        id: 'fb2',
        kind: 'for',
        varName: 'ع',
        start: '1',
        end: 'ن',
        step: '1',
        body: [
          {
            id: 'fb3',
            kind: 'if',
            condition: 'ع % 3 == 0 و ع % 5 == 0',
            thenBody: [{ id: 'fb4', kind: 'output', expr: '"FizzBuzz"' }],
            elseBody: [
              {
                id: 'fb5',
                kind: 'if',
                condition: 'ع % 3 == 0',
                thenBody: [{ id: 'fb6', kind: 'output', expr: '"Fizz"' }],
                elseBody: [
                  {
                    id: 'fb7',
                    kind: 'if',
                    condition: 'ع % 5 == 0',
                    thenBody: [{ id: 'fb8', kind: 'output', expr: '"Buzz"' }],
                    elseBody: [{ id: 'fb9', kind: 'output', expr: 'ع' }],
                  },
                ],
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'fibonacci',
    title: 'متتالية فيبوناتشي (Fibonacci)',
    level: 'متقدم',
    description: 'اقرأ عددا صحيحا موجبا ن، واطبع أول ن حدا من متتالية فيبوناتشي بدءا من 0 ثم 1 (مثال لـ 6: 0، 1، 1، 2، 3، 5).',
    hint: 'احتفظ بمتغيرين أ = 0 و ب = 1، وداخل حلقة من 1 إلى ن اطبع أ ثم حدّث القيم باستخدام متغير مؤقت.',
    starter: [
      { id: 'fib1', kind: 'input', varName: 'ن', inputType: 'int' },
    ],
    tests: [
      { inputs: ['6'], expected: ['0', '1', '1', '2', '3', '5'] },
      { inputs: ['1'], expected: ['0'] },
      { inputs: ['8'], expected: ['0', '1', '1', '2', '3', '5', '8', '13'] },
    ],
    solution: [
      { id: 'fib1', kind: 'input', varName: 'ن', inputType: 'int' },
      { id: 'fib2', kind: 'assign', varName: 'أ', expr: '0' },
      { id: 'fib3', kind: 'assign', varName: 'ب', expr: '1' },
      {
        id: 'fib4',
        kind: 'for',
        varName: 'ع',
        start: '1',
        end: 'ن',
        step: '1',
        body: [
          { id: 'fib5', kind: 'output', expr: 'أ' },
          { id: 'fib6', kind: 'assign', varName: 'التالي', expr: 'أ + ب' },
          { id: 'fib7', kind: 'assign', varName: 'أ', expr: 'ب' },
          { id: 'fib8', kind: 'assign', varName: 'ب', expr: 'التالي' },
        ],
      },
    ],
  },
  {
    id: 'gcd-euclid',
    title: 'القاسم المشترك الأكبر (خوارزمية إقليدس)',
    level: 'متقدم',
    description: 'اقرأ عددين صحيحين موجبين أ و ب، واحسب القاسم المشترك الأكبر لهما بخوارزمية إقليدس (باقي القسمة) ثم اطبعه.',
    hint: 'طالما ب != 0: احفظ الباقي = أ % ب، ثم أ ← ب، ثم ب ← الباقي. عند توقف الحلقة تكون النتيجة في أ.',
    starter: [
      { id: 'gcd1', kind: 'input', varName: 'أ', inputType: 'int' },
      { id: 'gcd2', kind: 'input', varName: 'ب', inputType: 'int' },
    ],
    tests: [
      { inputs: ['48', '18'], expected: ['6'] },
      { inputs: ['100', '25'], expected: ['25'] },
      { inputs: ['17', '13'], expected: ['1'] },
    ],
    solution: [
      { id: 'gcd1', kind: 'input', varName: 'أ', inputType: 'int' },
      { id: 'gcd2', kind: 'input', varName: 'ب', inputType: 'int' },
      {
        id: 'gcd3',
        kind: 'while',
        condition: 'ب != 0',
        body: [
          { id: 'gcd4', kind: 'assign', varName: 'الباقي', expr: 'أ % ب' },
          { id: 'gcd5', kind: 'assign', varName: 'أ', expr: 'ب' },
          { id: 'gcd6', kind: 'assign', varName: 'ب', expr: 'الباقي' },
        ],
      },
      { id: 'gcd7', kind: 'output', expr: 'أ' },
    ],
  },
];

/* ===================== 6 تحديات «جد الخطأ» ===================== */

export const BUG_CHALLENGES: BugChallenge[] = [
  {
    id: 'bug-factorial-zero',
    title: 'جد الخطأ 1: مضروب يعطي صفرا دائما',
    level: 'مبتدئ',
    description: 'هذا البرنامج يُفترض أن يحسب مضروب العدد ن، لكنه يطبع 0 لكل الأعداد! اكتشف الخطأ المنطقي وأصلحه.',
    bugStmtId: 'bf2',
    hint: 'راجع القيمة الابتدائية لمتغير «الناتج» قبل بدء الضرب.',
    explanation: 'العنصر المحايد للضرب هو 1 وليس 0؛ تهيئة الناتج بصفر تجعل كل عملية ضرب تعطي صفرا.',
    starter: [
      { id: 'bf1', kind: 'input', varName: 'ن', inputType: 'int' },
      { id: 'bf2', kind: 'assign', varName: 'الناتج', expr: '0' },
      {
        id: 'bf3',
        kind: 'for',
        varName: 'ع',
        start: '1',
        end: 'ن',
        step: '1',
        body: [{ id: 'bf4', kind: 'assign', varName: 'الناتج', expr: 'الناتج * ع' }],
      },
      { id: 'bf5', kind: 'output', expr: 'الناتج' },
    ],
    tests: [
      { inputs: ['5'], expected: ['120'] },
      { inputs: ['4'], expected: ['24'] },
      { inputs: ['0'], expected: ['1'] },
    ],
    solution: [
      { id: 'bf1', kind: 'input', varName: 'ن', inputType: 'int' },
      { id: 'bf2', kind: 'assign', varName: 'الناتج', expr: '1' },
      {
        id: 'bf3',
        kind: 'for',
        varName: 'ع',
        start: '1',
        end: 'ن',
        step: '1',
        body: [{ id: 'bf4', kind: 'assign', varName: 'الناتج', expr: 'الناتج * ع' }],
      },
      { id: 'bf5', kind: 'output', expr: 'الناتج' },
    ],
  },
  {
    id: 'bug-infinite-countdown',
    title: 'جد الخطأ 2: عدّ تنازلي لا يتوقف',
    level: 'مبتدئ',
    description: 'يُفترض أن يطبع البرنامج العدّ التنازلي من ن إلى 1، لكنه يدخل في حلقة لا نهائية. أصلح الخوارزمية.',
    bugStmtId: 'bc4',
    hint: 'انظر كيف يتغير المتغير ن داخل حلقة «طالما».',
    explanation: 'البرنامج كان يزيد ن بمقدار 1 بدلا من إنقاصه، فيبقى شرط (ن >= 1) متحققا إلى الأبد.',
    starter: [
      { id: 'bc1', kind: 'input', varName: 'ن', inputType: 'int' },
      {
        id: 'bc2',
        kind: 'while',
        condition: 'ن >= 1',
        body: [
          { id: 'bc3', kind: 'output', expr: 'ن' },
          { id: 'bc4', kind: 'assign', varName: 'ن', expr: 'ن + 1' },
        ],
      },
    ],
    tests: [
      { inputs: ['4'], expected: ['4', '3', '2', '1'] },
      { inputs: ['2'], expected: ['2', '1'] },
    ],
    solution: [
      { id: 'bc1', kind: 'input', varName: 'ن', inputType: 'int' },
      {
        id: 'bc2',
        kind: 'while',
        condition: 'ن >= 1',
        body: [
          { id: 'bc3', kind: 'output', expr: 'ن' },
          { id: 'bc4', kind: 'assign', varName: 'ن', expr: 'ن - 1' },
        ],
      },
    ],
  },
  {
    id: 'bug-discount-order',
    title: 'جد الخطأ 3: ترتيب شروط الخصم',
    level: 'متوسط',
    description: 'يمنح المتجر خصم 20% للفاتورة 100 فأكثر، و10% للفاتورة 50 فأكثر. جرّب إدخال 120: لماذا يخرج 108 بدلا من 96؟',
    bugStmtId: 'bd2',
    hint: 'أي شرط يُفحص أولا عندما يكون السعر 120؟',
    explanation: 'فحص (السعر >= 50) أولا يلتقط الفواتير التي تساوي 100 فأكثر قبل الوصول إلى شرط خصم 20%. يجب فحص الشرط الأعلى أولا.',
    starter: [
      { id: 'bd1', kind: 'input', varName: 'السعر', inputType: 'number' },
      {
        id: 'bd2',
        kind: 'if',
        condition: 'السعر >= 50',
        thenBody: [{ id: 'bd3', kind: 'assign', varName: 'النهائي', expr: 'السعر * 0.9' }],
        elseBody: [
          {
            id: 'bd4',
            kind: 'if',
            condition: 'السعر >= 100',
            thenBody: [{ id: 'bd5', kind: 'assign', varName: 'النهائي', expr: 'السعر * 0.8' }],
            elseBody: [{ id: 'bd6', kind: 'assign', varName: 'النهائي', expr: 'السعر' }],
          },
        ],
      },
      { id: 'bd7', kind: 'output', expr: 'النهائي' },
    ],
    tests: [
      { inputs: ['120'], expected: ['96'] },
      { inputs: ['60'], expected: ['54'] },
      { inputs: ['40'], expected: ['40'] },
    ],
    solution: [
      { id: 'bd1', kind: 'input', varName: 'السعر', inputType: 'number' },
      {
        id: 'bd2',
        kind: 'if',
        condition: 'السعر >= 100',
        thenBody: [{ id: 'bd3', kind: 'assign', varName: 'النهائي', expr: 'السعر * 0.8' }],
        elseBody: [
          {
            id: 'bd4',
            kind: 'if',
            condition: 'السعر >= 50',
            thenBody: [{ id: 'bd5', kind: 'assign', varName: 'النهائي', expr: 'السعر * 0.9' }],
            elseBody: [{ id: 'bd6', kind: 'assign', varName: 'النهائي', expr: 'السعر' }],
          },
        ],
      },
      { id: 'bd7', kind: 'output', expr: 'النهائي' },
    ],
  },
  {
    id: 'bug-sum-overwrite',
    title: 'جد الخطأ 4: مجموع الأعداد من 1 إلى ن',
    level: 'متوسط',
    description: 'البرنامج يُفترض أن يطبع مجموع الأعداد من 1 إلى ن (مثال لـ 5 يجب أن يطبع 15)، لكنه يطبع ن فقط!',
    bugStmtId: 'bs4',
    hint: 'تابع قيمة المتغير «المجموع» في جدول التتبع داخل الحلقة.',
    explanation: 'الأمر كان يكتب (المجموع ← ع) فيستبدل القيمة القديمة بدل تراكمها. الصحيح هو (المجموع ← المجموع + ع).',
    starter: [
      { id: 'bs1', kind: 'input', varName: 'ن', inputType: 'int' },
      { id: 'bs2', kind: 'assign', varName: 'المجموع', expr: '0' },
      {
        id: 'bs3',
        kind: 'for',
        varName: 'ع',
        start: '1',
        end: 'ن',
        step: '1',
        body: [{ id: 'bs4', kind: 'assign', varName: 'المجموع', expr: 'ع' }],
      },
      { id: 'bs5', kind: 'output', expr: 'المجموع' },
    ],
    tests: [
      { inputs: ['5'], expected: ['15'] },
      { inputs: ['10'], expected: ['55'] },
      { inputs: ['1'], expected: ['1'] },
    ],
    solution: [
      { id: 'bs1', kind: 'input', varName: 'ن', inputType: 'int' },
      { id: 'bs2', kind: 'assign', varName: 'المجموع', expr: '0' },
      {
        id: 'bs3',
        kind: 'for',
        varName: 'ع',
        start: '1',
        end: 'ن',
        step: '1',
        body: [{ id: 'bs4', kind: 'assign', varName: 'المجموع', expr: 'المجموع + ع' }],
      },
      { id: 'bs5', kind: 'output', expr: 'المجموع' },
    ],
  },
  {
    id: 'bug-pass-boundary',
    title: 'جد الخطأ 5: خطأ الحد (Off-by-one) في النجاح',
    level: 'مبتدئ',
    description: 'الطالب ينجح إذا حصل على 50 فأعلى. هذا البرنامج يطبع «راسب» عندما تكون العلامة 50 بالضبط!',
    bugStmtId: 'bp2',
    hint: 'تأمل عامل المقارنة في الشرط (> مقابل >=).',
    explanation: 'استخدام (العلامة > 50) يستثني العلامة 50 نفسها؛ الشرط الصحيح هو (العلامة >= 50).',
    starter: [
      { id: 'bp1', kind: 'input', varName: 'العلامة', inputType: 'number' },
      {
        id: 'bp2',
        kind: 'if',
        condition: 'العلامة > 50',
        thenBody: [{ id: 'bp3', kind: 'output', expr: '"ناجح"' }],
        elseBody: [{ id: 'bp4', kind: 'output', expr: '"راسب"' }],
      },
    ],
    tests: [
      { inputs: ['50'], expected: ['ناجح'] },
      { inputs: ['75'], expected: ['ناجح'] },
      { inputs: ['49'], expected: ['راسب'] },
    ],
    solution: [
      { id: 'bp1', kind: 'input', varName: 'العلامة', inputType: 'number' },
      {
        id: 'bp2',
        kind: 'if',
        condition: 'العلامة >= 50',
        thenBody: [{ id: 'bp3', kind: 'output', expr: '"ناجح"' }],
        elseBody: [{ id: 'bp4', kind: 'output', expr: '"راسب"' }],
      },
    ],
  },
  {
    id: 'bug-max-init',
    title: 'جد الخطأ 6: إيجاد أكبر عدد بين أعداد سالبة',
    level: 'متقدم',
    description: 'يقرأ البرنامج عدد القيم ن ثم يقرأ ن عددا ويطبع أكبرها. ينجح مع الأعداد الموجبة، لكنه يعطي 0 خطأ إذا كانت جميع الأعداد سالبة!',
    bugStmtId: 'bm2',
    hint: 'لماذا فشل مع المدخلات (-8، -3، -12)؟ بماذا يجب تهيئة المتغير «الأكبر»؟',
    explanation: 'تهيئة الأكبر بصفر تفشل عندما تكون جميع القيم أصغر من الصفر. يجب قراءة أول قيمة وتعيين الأكبر بها، ثم التكرار على باقي القيم (من 2 إلى ن).',
    starter: [
      { id: 'bm1', kind: 'input', varName: 'ن', inputType: 'int' },
      { id: 'bm2', kind: 'assign', varName: 'الأكبر', expr: '0' },
      {
        id: 'bm3',
        kind: 'for',
        varName: 'ع',
        start: '1',
        end: 'ن',
        step: '1',
        body: [
          { id: 'bm4', kind: 'input', varName: 'قيمة', inputType: 'number' },
          {
            id: 'bm5',
            kind: 'if',
            condition: 'قيمة > الأكبر',
            thenBody: [{ id: 'bm6', kind: 'assign', varName: 'الأكبر', expr: 'قيمة' }],
            elseBody: [],
          },
        ],
      },
      { id: 'bm7', kind: 'output', expr: 'الأكبر' },
    ],
    tests: [
      { inputs: ['3', '-8', '-3', '-12'], expected: ['-3'] },
      { inputs: ['4', '5', '19', '2', '11'], expected: ['19'] },
      { inputs: ['1', '-5'], expected: ['-5'] },
    ],
    solution: [
      { id: 'bm1', kind: 'input', varName: 'ن', inputType: 'int' },
      { id: 'bm2', kind: 'input', varName: 'الأكبر', inputType: 'number' },
      {
        id: 'bm3',
        kind: 'for',
        varName: 'ع',
        start: '2',
        end: 'ن',
        step: '1',
        body: [
          { id: 'bm4', kind: 'input', varName: 'قيمة', inputType: 'number' },
          {
            id: 'bm5',
            kind: 'if',
            condition: 'قيمة > الأكبر',
            thenBody: [{ id: 'bm6', kind: 'assign', varName: 'الأكبر', expr: 'قيمة' }],
            elseBody: [],
          },
        ],
      },
      { id: 'bm7', kind: 'output', expr: 'الأكبر' },
    ],
  },
];

export const DEFAULT_FLOW_PROGRAM: Stmt[] = [
  { id: 'init-1', kind: 'input', varName: 'العلامة', inputType: 'number', prompt: 'أدخل العلامة' },
  {
    id: 'init-2',
    kind: 'if',
    condition: 'العلامة >= 50',
    thenBody: [
      { id: 'init-3', kind: 'assign', varName: 'النتيجة', expr: '"ناجح"' },
    ],
    elseBody: [
      { id: 'init-4', kind: 'assign', varName: 'النتيجة', expr: '"راسب"' },
    ],
  },
  { id: 'init-5', kind: 'output', expr: 'النتيجة' },
];
