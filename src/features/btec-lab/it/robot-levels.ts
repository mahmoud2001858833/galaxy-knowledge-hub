import type { Command, LevelGroup, RobotLevel } from './robot-engine';

export const LEVEL_GROUPS: { group: LevelGroup; en: string; idea: string }[] = [
  { group: 'تسلسل', en: 'Sequence', idea: 'تُنفّذ الأوامر واحدا تلو الآخر بالترتيب نفسه حتى يصل الروبوت إلى الهدف.' },
  { group: 'تكرار', en: 'Loops', idea: 'استخدم حلقة «كرّر» لاختصار الخطوات المتشابهة وتقليل عدد الأوامر.' },
  { group: 'دوال', en: 'Functions', idea: 'اجمع النمط المتكرر داخل دالة F1 أو F2 واستدعها كلما احتجت إليها.' },
  { group: 'شروط', en: 'Conditions', idea: 'استعن بحسّاسات الروبوت (الطريق، الجدار، العنصر، الهدف) ليتخذ قراره أثناء الحركة.' },
  { group: 'تحديات', en: 'Challenges', idea: 'ادمج الحلقات والدوال والحسّاسات لحل متاهات ومهام التقاط وتسليم متقدمة.' },
];

// Compact builders for readable, verified solutions
let sid = 1;
const nid = () => `s${sid++}`;
const fwd = (): Command => ({ id: nid(), kind: 'forward' });
const left = (): Command => ({ id: nid(), kind: 'left' });
const right = (): Command => ({ id: nid(), kind: 'right' });
const pick = (): Command => ({ id: nid(), kind: 'pick' });
const drop = (): Command => ({ id: nid(), kind: 'drop' });
const rep = (times: number, body: Command[]): Command => ({ id: nid(), kind: 'repeat', times, body });
const wh = (sensor: 'path_ahead' | 'wall_ahead' | 'on_item' | 'at_goal', body: Command[], negate = false): Command => ({
  id: nid(),
  kind: 'while',
  sensor,
  negate,
  body,
});
const iff = (
  sensor: 'path_ahead' | 'wall_ahead' | 'on_item' | 'at_goal',
  body: Command[],
  elseBody?: Command[],
  negate = false,
): Command => ({ id: nid(), kind: 'if', sensor, negate, body, elseBody });
const call = (fn: 'F1' | 'F2'): Command => ({ id: nid(), kind: 'call', fn });

export const ROBOT_LEVELS: RobotLevel[] = [
  /* ===================== المجموعة 1: تسلسل (4 مستويات) ===================== */
  {
    id: 'seq-1',
    group: 'تسلسل',
    title: '1. الخطوات الأولى',
    goalText: 'تقدّم ثلاث خطوات إلى الأمام لتصل إلى علم الهدف.',
    width: 5,
    height: 3,
    walls: [
      [0, 0], [1, 0], [2, 0], [3, 0], [4, 0],
      [0, 2], [1, 2], [2, 2], [3, 2], [4, 2],
    ],
    start: { x: 0, y: 1, dir: 'E' },
    goal: { x: 3, y: 1 },
    par: 3,
    solution: { main: [fwd(), fwd(), fwd()] },
  },
  {
    id: 'seq-2',
    group: 'تسلسل',
    title: '2. الانعطاف حول الجدار',
    goalText: 'تقدّم خطوتين ثم انعطف يمينا وتقدّم خطوتين للوصول إلى الهدف.',
    width: 5,
    height: 5,
    walls: [
      [0, 2], [1, 2], [1, 3], [3, 1], [3, 2], [3, 3],
    ],
    start: { x: 0, y: 1, dir: 'E' },
    goal: { x: 2, y: 3 },
    par: 5,
    solution: { main: [fwd(), fwd(), right(), fwd(), fwd()] },
  },
  {
    id: 'seq-3',
    group: 'تسلسل',
    title: '3. التقط العنصر أولا',
    goalText: 'التقط القطعة الذهبية في طريقك ثم أكمل نحو الهدف.',
    width: 5,
    height: 4,
    walls: [
      [0, 0], [1, 0], [2, 0], [3, 0], [4, 0],
      [0, 3], [1, 3], [3, 2], [4, 2],
    ],
    start: { x: 0, y: 1, dir: 'E' },
    goal: { x: 2, y: 2 },
    items: [[2, 1]],
    par: 6,
    solution: { main: [fwd(), fwd(), pick(), right(), fwd()] },
  },
  {
    id: 'seq-4',
    group: 'تسلسل',
    title: '4. خدمة التوصيل',
    goalText: 'التقط العنصر وضعه فوق موقع التسليم (المربع المنقّط) ثم قف عند الهدف.',
    width: 6,
    height: 4,
    walls: [
      [0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [5, 0],
      [2, 2], [2, 3],
    ],
    start: { x: 0, y: 1, dir: 'E' },
    goal: { x: 4, y: 1 },
    items: [[1, 1]],
    dropZones: [[3, 1]],
    par: 6,
    solution: { main: [fwd(), pick(), fwd(), fwd(), drop(), fwd()] },
  },

  /* ===================== المجموعة 2: تكرار (4 مستويات) ===================== */
  {
    id: 'loop-1',
    group: 'تكرار',
    title: '5. الممر الطويل',
    goalText: 'اعبر الممر المكون من 6 خطوات باستخدام أمر تكرار واحد.',
    width: 7,
    height: 3,
    walls: [
      [0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [5, 0], [6, 0],
      [0, 2], [1, 2], [2, 2], [3, 2], [4, 2], [5, 2], [6, 2],
    ],
    start: { x: 0, y: 1, dir: 'E' },
    goal: { x: 6, y: 1 },
    par: 2,
    solution: { main: [rep(6, [fwd()])] },
  },
  {
    id: 'loop-2',
    group: 'تكرار',
    title: '6. صف الجواهر',
    goalText: 'التقط 4 عناصر متتالية على خط واحد ثم ادخل الهدف بأقل أوامر ممكنة.',
    width: 7,
    height: 3,
    walls: [
      [0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [5, 0], [6, 0],
      [0, 2], [1, 2], [2, 2], [3, 2], [4, 2], [5, 2], [6, 2],
    ],
    start: { x: 0, y: 1, dir: 'E' },
    goal: { x: 5, y: 1 },
    items: [[1, 1], [2, 1], [3, 1], [4, 1]],
    par: 4,
    solution: { main: [rep(4, [fwd(), pick()]), fwd()] },
  },
  {
    id: 'loop-3',
    group: 'تكرار',
    title: '7. الدرج المتصاعد',
    goalText: 'اصعد 3 درجات متماثلة والتقط الجواهر في طريقك (تقدم، يسار، تقدم، التقط، يمين) لتصل إلى القمة.',
    width: 6,
    height: 6,
    walls: [
      [2, 5], [3, 4], [4, 3],
      [0, 2], [1, 1], [2, 0],
    ],
    start: { x: 1, y: 4, dir: 'E' },
    goal: { x: 4, y: 1 },
    items: [[2, 3], [3, 2], [4, 1]],
    par: 6,
    solution: { main: [rep(3, [fwd(), left(), fwd(), pick(), right()])] },
  },
  {
    id: 'loop-4',
    group: 'تكرار',
    title: '8. المربع المغلق',
    goalText: 'التقط العناصر عند الزوايا الثلاث بالسير حول الساحة المربعة حتى الهدف.',
    width: 6,
    height: 6,
    walls: [
      [2, 2], [3, 2], [2, 3], [3, 3],
    ],
    start: { x: 1, y: 1, dir: 'E' },
    goal: { x: 1, y: 4 },
    items: [[4, 1], [4, 4], [1, 4]],
    par: 6,
    solution: { main: [rep(3, [rep(3, [fwd()]), pick(), right()])] },
  },

  /* ===================== المجموعة 3: دوال (4 مستويات) ===================== */
  {
    id: 'fn-1',
    group: 'دوال',
    title: '9. دالة الخطوة المزدوجة',
    goalText: 'عرّف دالة F1 للالتقاط والتقدم خطوتين، ثم استدعها لجمع العناصر والوصول للهدف.',
    width: 8,
    height: 3,
    walls: [
      [0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [5, 0], [6, 0], [7, 0],
      [0, 2], [1, 2], [2, 2], [3, 2], [4, 2], [5, 2], [6, 2], [7, 2],
    ],
    start: { x: 0, y: 1, dir: 'E' },
    goal: { x: 6, y: 1 },
    items: [[1, 1], [3, 1], [5, 1]],
    par: 6,
    solution: {
      f1: [fwd(), pick(), fwd()],
      main: [rep(3, [call('F1')])],
    },
  },
  {
    id: 'fn-2',
    group: 'دوال',
    title: '10. القفز حول الأعمدة',
    goalText: 'ابنِ دالة F1 تلتف حول عمود واحد (يسار، تقدم، يمين، تقدم، تقدم، يمين، تقدم، يسار) وكررها مرتين.',
    width: 8,
    height: 4,
    walls: [
      [2, 2], [5, 2],
      [0, 3], [1, 3], [2, 3], [3, 3], [4, 3], [5, 3], [6, 3], [7, 3],
    ],
    start: { x: 1, y: 2, dir: 'E' },
    goal: { x: 6, y: 2 },
    par: 11,
    solution: {
      f1: [left(), fwd(), right(), fwd(), fwd(), right(), fwd(), left()],
      main: [call('F1'), fwd(), call('F1')],
    },
  },
  {
    id: 'fn-3',
    group: 'دوال',
    title: '11. دالتان للجمع والتسليم',
    goalText: 'استخدم F1 للتقدم والتقاط العنصر، وF2 للتقدم والتسليم، للوصول إلى الهدف.',
    width: 7,
    height: 4,
    walls: [
      [0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [5, 0], [6, 0],
      [0, 3], [1, 3], [2, 3], [3, 3], [4, 3], [5, 3], [6, 3],
    ],
    start: { x: 0, y: 1, dir: 'E' },
    goal: { x: 6, y: 1 },
    items: [[1, 1], [2, 1]],
    dropZones: [[4, 1], [5, 1]],
    par: 10,
    solution: {
      f1: [fwd(), pick()],
      f2: [fwd(), drop()],
      main: [call('F1'), call('F1'), fwd(), call('F2'), call('F2'), fwd()],
    },
  },
  {
    id: 'fn-4',
    group: 'دوال',
    title: '12. زوايا السلم',
    goalText: 'اجمع نمط «تقدّم مرتين ثم التقط وانعطف يمينا» في F1 وكرّره 3 مرات ثم تقدّم للوصول إلى الهدف.',
    width: 5,
    height: 5,
    walls: [[2, 2]],
    start: { x: 1, y: 1, dir: 'E' },
    goal: { x: 1, y: 2 },
    items: [[3, 1], [3, 3], [1, 3]],
    par: 7,
    solution: {
      f1: [fwd(), fwd(), pick(), right()],
      main: [rep(3, [call('F1')]), fwd()],
    },
  },

  /* ===================== المجموعة 4: شروط (4 مستويات) ===================== */
  {
    id: 'cond-1',
    group: 'شروط',
    title: '13. السير حتى الجدار',
    goalText: 'لا تعرف طول الممر مسبقا! استخدم «طالما الطريق مفتوح أمامي» للوصول إلى الهدف.',
    width: 8,
    height: 3,
    walls: [
      [0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [5, 0], [6, 0], [7, 0],
      [0, 2], [1, 2], [2, 2], [3, 2], [4, 2], [5, 2], [6, 2], [7, 2],
      [7, 1],
    ],
    start: { x: 0, y: 1, dir: 'E' },
    goal: { x: 6, y: 1 },
    par: 2,
    solution: { main: [wh('path_ahead', [fwd()])] },
  },
  {
    id: 'cond-2',
    group: 'شروط',
    title: '14. جامع العناصر الذكي',
    goalText: 'تتوزع العناصر في مواقع غير منتظمة على الخط. تقدّم حتى الهدف والتقط أي عنصر تقف فوقه.',
    width: 8,
    height: 3,
    walls: [
      [0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [5, 0], [6, 0], [7, 0],
      [0, 2], [1, 2], [2, 2], [3, 2], [4, 2], [5, 2], [6, 2], [7, 2],
    ],
    start: { x: 0, y: 1, dir: 'E' },
    goal: { x: 7, y: 1 },
    items: [[1, 1], [3, 1], [4, 1], [6, 1]],
    par: 4,
    solution: {
      main: [
        wh('at_goal', [fwd(), iff('on_item', [pick()])], true),
      ],
    },
  },
  {
    id: 'cond-3',
    group: 'شروط',
    title: '15. الانعطاف عند الجدار',
    goalText: 'سر في الممر الحلزوني: إذا كان أمامك جدار انعطف يمينا، وإلا فتقدّم حتى تصل إلى الهدف.',
    width: 6,
    height: 6,
    walls: [
      [0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [5, 0],
      [5, 1], [5, 2], [5, 3], [5, 4], [5, 5],
      [0, 5], [1, 5], [2, 5], [3, 5], [4, 5],
      [0, 2], [0, 3], [0, 4],
      [1, 2], [2, 2], [3, 2],
      [3, 3],
    ],
    start: { x: 0, y: 1, dir: 'E' },
    goal: { x: 1, y: 3 },
    par: 4,
    solution: {
      main: [
        wh('at_goal', [iff('wall_ahead', [right()], [fwd()])], true),
      ],
    },
  },
  {
    id: 'cond-4',
    group: 'شروط',
    title: '16. الممر والجمع معا',
    goalText: 'اتبع الممر المتعرج باتجاه اليمين عند كل جدار، والتقط كل عنصر تصادفه حتى تصل إلى الهدف.',
    width: 6,
    height: 6,
    walls: [
      [0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [5, 0],
      [5, 1], [5, 2], [5, 3], [5, 4], [5, 5],
      [0, 5], [1, 5], [2, 5], [3, 5], [4, 5],
      [0, 2], [0, 3], [0, 4],
      [1, 2], [2, 2], [3, 2],
    ],
    start: { x: 0, y: 1, dir: 'E' },
    goal: { x: 1, y: 3 },
    items: [[2, 1], [4, 3], [2, 4]],
    par: 6,
    solution: {
      main: [
        wh(
          'at_goal',
          [
            iff('on_item', [pick()]),
            iff('wall_ahead', [right()], [fwd()]),
          ],
          true,
        ),
      ],
    },
  },

  /* ===================== المجموعة 5: تحديات (4 مستويات) ===================== */
  {
    id: 'chal-1',
    group: 'تحديات',
    title: '17. متاهة الانعطافات',
    goalText: 'شق طريقك في المتاهة المتعرجة باستخدام دالة السير حتى الجدار F1 للوصول إلى الهدف.',
    width: 5,
    height: 5,
    walls: [
      [1, 0], [1, 1], [1, 2],
      [3, 2], [3, 3], [3, 4],
    ],
    start: { x: 0, y: 0, dir: 'S' },
    goal: { x: 4, y: 4 },
    par: 13,
    solution: {
      f1: [wh('path_ahead', [fwd()])],
      main: [
        call('F1'), left(), fwd(), fwd(), left(),
        call('F1'), right(), fwd(), fwd(), right(),
        call('F1'),
      ],
    },
  },
  {
    id: 'chal-2',
    group: 'تحديات',
    title: '18. شاحنة التوزيع',
    goalText: 'اجمع العناصر الثلاثة من الصف العلوي ثم سلّمها في الصف السفلي وقف عند الهدف.',
    width: 6,
    height: 4,
    walls: [
      [0, 1], [1, 1], [2, 1], [3, 1],
      [0, 3], [1, 3], [2, 3], [3, 3], [4, 3], [5, 3],
    ],
    start: { x: 0, y: 0, dir: 'E' },
    goal: { x: 0, y: 2 },
    items: [[1, 0], [2, 0], [3, 0]],
    dropZones: [[3, 2], [2, 2], [1, 2]],
    par: 12,
    solution: {
      main: [
        rep(3, [fwd(), pick()]),
        fwd(), right(), fwd(), fwd(), right(),
        rep(3, [fwd(), drop()]),
        fwd(),
      ],
    },
  },
  {
    id: 'chal-3',
    group: 'تحديات',
    title: '19. مسح الحقل',
    goalText: 'اجمع كل العناصر في صفّين متوازيين باستخدام دالة مسح الصف F1 والانعطاف الذكي.',
    width: 6,
    height: 4,
    walls: [
      [0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [5, 0],
      [0, 3], [1, 3], [2, 3], [3, 3], [4, 3], [5, 3],
    ],
    start: { x: 0, y: 1, dir: 'E' },
    goal: { x: 0, y: 2 },
    items: [[1, 1], [3, 1], [5, 1], [4, 2], [2, 2]],
    par: 10,
    solution: {
      f1: [wh('path_ahead', [fwd(), iff('on_item', [pick()])])],
      main: [call('F1'), right(), fwd(), right(), call('F1')],
    },
  },
  {
    id: 'chal-4',
    group: 'تحديات',
    title: '20. التحدي النهائي: المتاهة الكبرى',
    goalText: 'اتبع الجدار واجمع الجواهر الأربع في طريقك حتى تصل إلى علم الهدف في مركز المتاهة.',
    width: 7,
    height: 7,
    walls: [
      [0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [5, 0], [6, 0],
      [6, 1], [6, 2], [6, 3], [6, 4], [6, 5], [6, 6],
      [0, 6], [1, 6], [2, 6], [3, 6], [4, 6], [5, 6],
      [0, 2], [0, 3], [0, 4], [0, 5],
      [1, 2], [2, 2], [3, 2], [4, 2],
      [4, 3], [4, 4],
      [2, 4], [3, 4],
    ],
    start: { x: 0, y: 1, dir: 'E' },
    goal: { x: 3, y: 3 },
    items: [[3, 1], [5, 3], [3, 5], [1, 4]],
    par: 6,
    solution: {
      main: [
        wh(
          'at_goal',
          [
            iff('on_item', [pick()]),
            iff('wall_ahead', [right()], [fwd()]),
          ],
          true,
        ),
      ],
    },
  },
];
