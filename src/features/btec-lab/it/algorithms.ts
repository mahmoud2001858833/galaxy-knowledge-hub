/**
 * محرك الخوارزميات المرئية (Algorithms Engine):
 * - مولّدات خطوات مسجّلة لست خوارزميات فرز وخوارزميتي بحث (دون تعديل المصفوفة الأصلية)
 * - بيانات وصفية كاملة مع شيفرة بايثون مطابقة لأرقام الأسطر
 * - خوارزميات إيجاد المسار على شبكة موزونة (BFS, DFS, Dijkstra, A*)
 * - قياس منحنى النمو واختبار من 8 أسئلة
 */

export type SortKind = 'bubble' | 'selection' | 'insertion' | 'merge' | 'quick' | 'shell';
export type SearchKind = 'linear' | 'binary';
export type AlgorithmKind = SortKind | SearchKind;
export type GridKind = 'bfs' | 'dfs' | 'dijkstra' | 'astar';
export type DatasetPreset = 'random' | 'nearly' | 'reversed' | 'equal';

export interface Step {
  array: number[];
  compare?: number[];
  swap?: number[];
  sorted?: number[];
  range?: [number, number];
  pivot?: number;
  line: number;
  note: string;
  comparisons: number;
  writes: number;
}

export interface AlgorithmMeta {
  id: AlgorithmKind;
  category: 'sort' | 'search';
  arName: string;
  enName: string;
  best: string;
  average: string;
  worst: string;
  stable: boolean | null;
  memory: string;
  summary: string;
  code: string[];
}

export const ALGORITHMS: Record<AlgorithmKind, AlgorithmMeta> = {
  bubble: {
    id: 'bubble',
    category: 'sort',
    arName: 'الفرز الفقاعي',
    enName: 'Bubble Sort',
    best: 'O(n)',
    average: 'O(n²)',
    worst: 'O(n²)',
    stable: true,
    memory: 'O(1)',
    summary: 'يقارن كل عنصرين متجاورين ويبدّلهما إذا كانا بترتيب خاطئ، فتطفو القيم الكبرى نحو النهاية.',
    code: [
      'def bubble_sort(a):',
      '    n = len(a)',
      '    for i in range(n - 1):',
      '        swapped = False',
      '        for j in range(n - 1 - i):',
      '            if a[j] > a[j + 1]:',
      '                a[j], a[j + 1] = a[j + 1], a[j]',
      '                swapped = True',
      '        if not swapped:',
      '            break',
    ],
  },
  selection: {
    id: 'selection',
    category: 'sort',
    arName: 'فرز الاختيار',
    enName: 'Selection Sort',
    best: 'O(n²)',
    average: 'O(n²)',
    worst: 'O(n²)',
    stable: false,
    memory: 'O(1)',
    summary: 'يبحث في الجزء غير المرتب عن أصغر عنصر ويضعه في موقعه الصحيح بتبديل واحد لكل جولة.',
    code: [
      'def selection_sort(a):',
      '    n = len(a)',
      '    for i in range(n - 1):',
      '        min_i = i',
      '        for j in range(i + 1, n):',
      '            if a[j] < a[min_i]:',
      '                min_i = j',
      '        if min_i != i:',
      '            a[i], a[min_i] = a[min_i], a[i]',
    ],
  },
  insertion: {
    id: 'insertion',
    category: 'sort',
    arName: 'فرز الإدراج',
    enName: 'Insertion Sort',
    best: 'O(n)',
    average: 'O(n²)',
    worst: 'O(n²)',
    stable: true,
    memory: 'O(1)',
    summary: 'يأخذ كل عنصر جديد ويدرجه في مكانه المناسب داخل الجزء المرتب مسبقا، وهو سريع جدا للبيانات شبه المرتبة.',
    code: [
      'def insertion_sort(a):',
      '    for i in range(1, len(a)):',
      '        key = a[i]',
      '        j = i - 1',
      '        while j >= 0 and a[j] > key:',
      '            a[j + 1] = a[j]',
      '            j -= 1',
      '        a[j + 1] = key',
    ],
  },
  merge: {
    id: 'merge',
    category: 'sort',
    arName: 'فرز الدمج',
    enName: 'Merge Sort',
    best: 'O(n log n)',
    average: 'O(n log n)',
    worst: 'O(n log n)',
    stable: true,
    memory: 'O(n)',
    summary: 'يقسم المصفوفة إلى نصفين باستمرار ثم يدمجهما بترتيب تصاعدي، فيضمن أداء O(n log n) في كل الحالات.',
    code: [
      'def merge_sort(a, l, r):',
      '    if l >= r: return',
      '    mid = (l + r) // 2',
      '    merge_sort(a, l, mid)',
      '    merge_sort(a, mid + 1, r)',
      '    left, right = a[l:mid+1], a[mid+1:r+1]',
      '    # مقارنة أصغر عنصر من كل نصف',
      '    # كتابة العنصر الأصغر في المصفوفة',
      '    # نسخ العناصر المتبقية',
    ],
  },
  quick: {
    id: 'quick',
    category: 'sort',
    arName: 'الفرز السريع',
    enName: 'Quick Sort',
    best: 'O(n log n)',
    average: 'O(n log n)',
    worst: 'O(n²)',
    stable: false,
    memory: 'O(log n)',
    summary: 'يختار عنصرا محوريا (Pivot) ويقسم العناصر حوله إلى أصغر وأكبر، ثم يرتب القسمين عوديا.',
    code: [
      'def quick_sort(a, lo, hi):',
      '    if lo >= hi: return',
      '    pivot = a[hi]',
      '    i = lo',
      '    for j in range(lo, hi):',
      '        if a[j] <= pivot:',
      '            a[i], a[j] = a[j], a[i]',
      '            i += 1',
      '    a[i], a[hi] = a[hi], a[i]',
      '    quick_sort(a, lo, i - 1); quick_sort(a, i + 1, hi)',
    ],
  },
  shell: {
    id: 'shell',
    category: 'sort',
    arName: 'فرز شيل',
    enName: 'Shell Sort',
    best: 'O(n log n)',
    average: 'O(n^1.5)',
    worst: 'O(n²)',
    stable: false,
    memory: 'O(1)',
    summary: 'يطور فرز الإدراج بمقارنة عناصر متباعدة بفجوة (Gap) تتناقص تدريجيا حتى تصبح 1.',
    code: [
      'def shell_sort(a):',
      '    gap = len(a) // 2',
      '    while gap > 0:',
      '        for i in range(gap, len(a)):',
      '            temp, j = a[i], i',
      '            while j >= gap and a[j - gap] > temp:',
      '                a[j] = a[j - gap]',
      '                j -= gap',
      '            a[j] = temp',
      '        gap //= 2',
    ],
  },
  linear: {
    id: 'linear',
    category: 'search',
    arName: 'البحث الخطي',
    enName: 'Linear Search',
    best: 'O(1)',
    average: 'O(n)',
    worst: 'O(n)',
    stable: null,
    memory: 'O(1)',
    summary: 'يفحص العناصر واحدا تلو الآخر من البداية حتى يجد الهدف أو تنتهي القائمة. يعمل على أي بيانات دون فرز.',
    code: [
      'def linear_search(a, target):',
      '    for i in range(len(a)):',
      '        if a[i] == target:',
      '            return i',
      '    return -1',
    ],
  },
  binary: {
    id: 'binary',
    category: 'search',
    arName: 'البحث الثنائي',
    enName: 'Binary Search',
    best: 'O(1)',
    average: 'O(log n)',
    worst: 'O(log n)',
    stable: null,
    memory: 'O(1)',
    summary: 'يشترط بيانات مرتبة؛ يفحص العنصر الأوسط ويستبعد نصف القائمة في كل خطوة.',
    code: [
      'def binary_search(a, target):',
      '    lo, hi = 0, len(a) - 1',
      '    while lo <= hi:',
      '        mid = (lo + hi) // 2',
      '        if a[mid] == target: return mid',
      '        elif a[mid] < target: lo = mid + 1',
      '        else: hi = mid - 1',
      '    return -1',
    ],
  },
};

/* =========================
 * 1. Sorting Step Generators
 * ========================= */

export function sortSteps(kind: SortKind, data: number[]): Step[] {
  const a = [...data];
  const n = a.length;
  const steps: Step[] = [];
  let comparisons = 0;
  let writes = 0;

  const push = (partial: Omit<Step, 'array' | 'comparisons' | 'writes'>) => {
    steps.push({
      ...partial,
      array: [...a],
      comparisons,
      writes,
    });
  };

  if (n <= 1) {
    push({
      sorted: n === 1 ? [0] : [],
      line: 1,
      note: 'المصفوفة مرتبة بالفعل.',
    });
    return steps;
  }

  push({ line: 1, note: `بدء ${ALGORITHMS[kind].arName} على ${n} عنصرا.` });

  if (kind === 'bubble') {
    const sorted: number[] = [];
    for (let i = 0; i < n - 1; i++) {
      let swapped = false;
      for (let j = 0; j < n - 1 - i; j++) {
        comparisons++;
        push({
          compare: [j, j + 1],
          sorted: [...sorted],
          range: [0, n - 1 - i],
          line: 6,
          note: `مقارنة ${a[j]} مع ${a[j + 1]}.`,
        });
        if (a[j] > a[j + 1]) {
          [a[j], a[j + 1]] = [a[j + 1], a[j]];
          writes += 2;
          swapped = true;
          push({
            swap: [j, j + 1],
            sorted: [...sorted],
            range: [0, n - 1 - i],
            line: 7,
            note: `تبديل ${a[j + 1]} و ${a[j]} لأن الأول أكبر.`,
          });
        }
      }
      sorted.push(n - 1 - i);
      if (!swapped) {
        push({
          sorted: Array.from({ length: n }, (_, k) => k),
          line: 10,
          note: 'لم يحدث أي تبديل في هذه الجولة؛ القائمة أصبحت مرتبة.',
        });
        return steps;
      }
    }
    push({
      sorted: Array.from({ length: n }, (_, k) => k),
      line: 10,
      note: 'اكتمل الفرز الفقاعي.',
    });
    return steps;
  }

  if (kind === 'selection') {
    const sorted: number[] = [];
    for (let i = 0; i < n - 1; i++) {
      let minIdx = i;
      push({
        pivot: minIdx,
        sorted: [...sorted],
        range: [i, n - 1],
        line: 4,
        note: `افتراض أن أصغر عنصر هو ${a[minIdx]} عند الفهرس ${minIdx}.`,
      });
      for (let j = i + 1; j < n; j++) {
        comparisons++;
        push({
          compare: [minIdx, j],
          pivot: minIdx,
          sorted: [...sorted],
          range: [i, n - 1],
          line: 6,
          note: `مقارنة ${a[j]} بأصغر قيمة حالية ${a[minIdx]}.`,
        });
        if (a[j] < a[minIdx]) {
          minIdx = j;
          push({
            pivot: minIdx,
            sorted: [...sorted],
            range: [i, n - 1],
            line: 7,
            note: `تحديث أصغر عنصر إلى ${a[minIdx]} (الفهرس ${minIdx}).`,
          });
        }
      }
      if (minIdx !== i) {
        [a[i], a[minIdx]] = [a[minIdx], a[i]];
        writes += 2;
        push({
          swap: [i, minIdx],
          sorted: [...sorted, i],
          range: [i, n - 1],
          line: 9,
          note: `وضع أصغر عنصر (${a[i]}) في الفهرس ${i}.`,
        });
      }
      sorted.push(i);
    }
    push({
      sorted: Array.from({ length: n }, (_, k) => k),
      line: 9,
      note: 'اكتمل فرز الاختيار.',
    });
    return steps;
  }

  if (kind === 'insertion') {
    for (let i = 1; i < n; i++) {
      const key = a[i];
      let j = i - 1;
      const prefix = Array.from({ length: i }, (_, k) => k);
      push({
        pivot: i,
        sorted: prefix,
        range: [0, i],
        line: 3,
        note: `أخذ العنصر ${key} لإدراجه في الجزء المرتب.`,
      });
      while (j >= 0) {
        comparisons++;
        push({
          compare: [j, j + 1],
          sorted: prefix,
          range: [0, i],
          line: 5,
          note: `مقارنة ${a[j]} مع المفتاح ${key}.`,
        });
        if (a[j] > key) {
          a[j + 1] = a[j];
          writes++;
          push({
            swap: [j, j + 1],
            sorted: prefix,
            range: [0, i],
            line: 6,
            note: `إزاحة ${a[j]} خطوة نحو اليمين.`,
          });
          j--;
        } else {
          break;
        }
      }
      a[j + 1] = key;
      writes++;
      push({
        swap: [j + 1],
        sorted: Array.from({ length: i + 1 }, (_, k) => k),
        range: [0, i],
        line: 8,
        note: `إدراج ${key} في الفهرس ${j + 1}.`,
      });
    }
    push({
      sorted: Array.from({ length: n }, (_, k) => k),
      line: 8,
      note: 'اكتمل فرز الإدراج.',
    });
    return steps;
  }

  if (kind === 'merge') {
    function mergeRange(l: number, mid: number, r: number) {
      const left = a.slice(l, mid + 1);
      const right = a.slice(mid + 1, r + 1);
      let i = 0;
      let j = 0;
      let k = l;

      push({
        range: [l, r],
        line: 6,
        note: `دمج النصفين [${l}..${mid}] و [${mid + 1}..${r}].`,
      });

      while (i < left.length && j < right.length) {
        comparisons++;
        push({
          compare: [l + i, mid + 1 + j],
          range: [l, r],
          line: 7,
          note: `مقارنة ${left[i]} من النصف الأيسر مع ${right[j]} من الأيمن.`,
        });
        if (left[i] <= right[j]) {
          a[k] = left[i++];
        } else {
          a[k] = right[j++];
        }
        writes++;
        push({
          swap: [k],
          range: [l, r],
          line: 8,
          note: `كتابة ${a[k]} في الفهرس ${k}.`,
        });
        k++;
      }

      while (i < left.length) {
        a[k] = left[i++];
        writes++;
        push({
          swap: [k],
          range: [l, r],
          line: 9,
          note: `نسخ المتبقي ${a[k]} إلى الفهرس ${k}.`,
        });
        k++;
      }
      while (j < right.length) {
        a[k] = right[j++];
        writes++;
        push({
          swap: [k],
          range: [l, r],
          line: 9,
          note: `نسخ المتبقي ${a[k]} إلى الفهرس ${k}.`,
        });
        k++;
      }
    }

    function divide(l: number, r: number) {
      if (l >= r) return;
      const mid = Math.floor((l + r) / 2);
      push({
        range: [l, r],
        pivot: mid,
        line: 3,
        note: `تقسيم النطاق [${l}..${r}] عند المنتصف ${mid}.`,
      });
      divide(l, mid);
      divide(mid + 1, r);
      mergeRange(l, mid, r);
    }

    divide(0, n - 1);
    push({
      sorted: Array.from({ length: n }, (_, k) => k),
      line: 9,
      note: 'اكتمل فرز الدمج.',
    });
    return steps;
  }

  if (kind === 'quick') {
    const placed = new Set<number>();

    function qsort(lo: number, hi: number) {
      if (lo >= hi) {
        if (lo === hi) placed.add(lo);
        return;
      }
      const pivotVal = a[hi];
      let i = lo;
      push({
        pivot: hi,
        range: [lo, hi],
        sorted: Array.from(placed),
        line: 3,
        note: `اختيار المحور ${pivotVal} (الفهرس ${hi}) للنطاق [${lo}..${hi}].`,
      });

      for (let j = lo; j < hi; j++) {
        comparisons++;
        push({
          compare: [j, hi],
          pivot: hi,
          range: [lo, hi],
          sorted: Array.from(placed),
          line: 6,
          note: `مقارنة ${a[j]} بالمحور ${pivotVal}.`,
        });
        if (a[j] <= pivotVal) {
          if (i !== j) {
            [a[i], a[j]] = [a[j], a[i]];
            writes += 2;
            push({
              swap: [i, j],
              pivot: hi,
              range: [lo, hi],
              sorted: Array.from(placed),
              line: 7,
              note: `تبديل ${a[j]} و ${a[i]} لوضع الأصغر قبل المحور.`,
            });
          }
          i++;
        }
      }

      if (i !== hi) {
        [a[i], a[hi]] = [a[hi], a[i]];
        writes += 2;
      }
      placed.add(i);
      push({
        swap: [i, hi],
        pivot: i,
        range: [lo, hi],
        sorted: Array.from(placed),
        line: 9,
        note: `استقر المحور ${a[i]} في موقعه النهائي ${i}.`,
      });

      qsort(lo, i - 1);
      qsort(i + 1, hi);
    }

    qsort(0, n - 1);
    push({
      sorted: Array.from({ length: n }, (_, k) => k),
      line: 10,
      note: 'اكتمل الفرز السريع.',
    });
    return steps;
  }

  // Shell sort
  for (let gap = Math.floor(n / 2); gap > 0; gap = Math.floor(gap / 2)) {
    push({
      line: 3,
      note: `بدء جولة فرز شيل بفجوة gap = ${gap}.`,
    });
    for (let i = gap; i < n; i++) {
      const temp = a[i];
      let j = i;
      push({
        pivot: i,
        line: 5,
        note: `تثبيت العنصر ${temp} عند الفهرس ${i} للمقارنة بفجوة ${gap}.`,
      });
      while (j >= gap) {
        comparisons++;
        push({
          compare: [j - gap, j],
          line: 6,
          note: `مقارنة ${a[j - gap]} مع ${temp} (فجوة ${gap}).`,
        });
        if (a[j - gap] > temp) {
          a[j] = a[j - gap];
          writes++;
          push({
            swap: [j - gap, j],
            line: 7,
            note: `إزاحة ${a[j]} إلى الفهرس ${j}.`,
          });
          j -= gap;
        } else {
          break;
        }
      }
      a[j] = temp;
      writes++;
      push({
        swap: [j],
        line: 9,
        note: `وضع ${temp} في الفهرس ${j}.`,
      });
    }
  }
  push({
    sorted: Array.from({ length: n }, (_, k) => k),
    line: 10,
    note: 'اكتمل فرز شيل.',
  });
  return steps;
}

/* =========================
 * 2. Search Step Generators
 * ========================= */

export function searchSteps(kind: SearchKind, data: number[], target: number): Step[] {
  const a = kind === 'binary' ? [...data].sort((x, y) => x - y) : [...data];
  const steps: Step[] = [];
  let comparisons = 0;

  const push = (partial: Omit<Step, 'array' | 'comparisons' | 'writes'>) => {
    steps.push({
      ...partial,
      array: [...a],
      comparisons,
      writes: 0,
    });
  };

  if (a.length === 0) {
    push({ line: 1, note: 'المصفوفة فارغة، لم يُعثر على الهدف.' });
    return steps;
  }

  if (kind === 'linear') {
    push({ line: 1, note: `بدء البحث الخطي عن القيمة ${target}.` });
    for (let i = 0; i < a.length; i++) {
      comparisons++;
      push({
        compare: [i],
        range: [i, a.length - 1],
        line: 3,
        note: `فحص الفهرس ${i}: هل ${a[i]} == ${target}؟`,
      });
      if (a[i] === target) {
        push({
          sorted: [i],
          compare: [i],
          line: 4,
          note: `تم العثور على ${target} في الفهرس ${i} بعد ${comparisons} مقارنة.`,
        });
        return steps;
      }
    }
    push({
      line: 5,
      note: `القيمة ${target} غير موجودة في القائمة بعد فحص كل العناصر.`,
    });
    return steps;
  }

  // Binary search (on sorted copy)
  let lo = 0;
  let hi = a.length - 1;
  push({
    range: [lo, hi],
    line: 2,
    note: `بدء البحث الثنائي عن ${target} على القائمة المرتبة [${lo}..${hi}].`,
  });

  while (lo <= hi) {
    const mid = Math.floor((lo + hi) / 2);
    comparisons++;
    push({
      compare: [mid],
      pivot: mid,
      range: [lo, hi],
      line: 4,
      note: `فحص المنتصف ${mid} (القيمة ${a[mid]}) ضمن النطاق [${lo}..${hi}].`,
    });
    if (a[mid] === target) {
      push({
        sorted: [mid],
        pivot: mid,
        range: [lo, hi],
        line: 5,
        note: `تم العثور على ${target} في الفهرس ${mid} بعد ${comparisons} مقارنة فقط.`,
      });
      return steps;
    }
    if (a[mid] < target) {
      lo = mid + 1;
      push({
        range: lo <= hi ? [lo, hi] : undefined,
        line: 6,
        note: `${a[mid]} أصغر من ${target}: نستبعد النصف الأيسر ونبحث في [${lo}..${hi}].`,
      });
    } else {
      hi = mid - 1;
      push({
        range: lo <= hi ? [lo, hi] : undefined,
        line: 7,
        note: `${a[mid]} أكبر من ${target}: نستبعد النصف الأيمن ونبحث في [${lo}..${hi}].`,
      });
    }
  }

  push({
    line: 8,
    note: `القيمة ${target} غير موجودة في القائمة.`,
  });
  return steps;
}

/* =========================
 * 3. Grid Path-Finding (BFS, DFS, Dijkstra, A*)
 * ========================= */

export const CELL_WALL = -1;
export const CELL_OPEN = 1;
export const CELL_HEAVY = 5;

export interface GridSearchResult {
  visited: [number, number][];
  path: [number, number][];
  cost: number;
  found: boolean;
}

function cellCost(raw: number): number {
  if (!Number.isFinite(raw) || raw < 0) return Infinity;
  return raw === 0 ? 1 : raw;
}

const DIRS: [number, number][] = [
  [-1, 0],
  [0, 1],
  [1, 0],
  [0, -1],
];

/**
 * grid: 2D array where < 0 or Infinity is a wall, 0 or 1 is open (cost 1), and > 1 is a heavy cell (cost = value).
 * start / goal: [row, col]
 */
export function gridSearch(
  kind: GridKind,
  grid: number[][],
  start: [number, number],
  goal: [number, number],
): GridSearchResult {
  const rows = grid.length;
  const cols = rows > 0 ? grid[0].length : 0;
  const inBounds = (r: number, c: number) => r >= 0 && r < rows && c >= 0 && c < cols;

  if (!inBounds(start[0], start[1]) || !inBounds(goal[0], goal[1])) {
    return { visited: [], path: [], cost: 0, found: false };
  }
  if (!Number.isFinite(cellCost(grid[start[0]][start[1]])) || !Number.isFinite(cellCost(grid[goal[0]][goal[1]]))) {
    return { visited: [], path: [], cost: 0, found: false };
  }

  const key = (r: number, c: number) => `${r},${c}`;
  const startKey = key(start[0], start[1]);
  const goalKey = key(goal[0], goal[1]);

  const visited: [number, number][] = [];
  const parent = new Map<string, [number, number] | null>();
  parent.set(startKey, null);

  let found = false;

  if (kind === 'bfs') {
    const queue: [number, number][] = [start];
    const seen = new Set<string>([startKey]);
    let head = 0;
    while (head < queue.length) {
      const [r, c] = queue[head++];
      visited.push([r, c]);
      if (r === goal[0] && c === goal[1]) {
        found = true;
        break;
      }
      for (const [dr, dc] of DIRS) {
        const nr = r + dr;
        const nc = c + dc;
        if (!inBounds(nr, nc) || !Number.isFinite(cellCost(grid[nr][nc]))) continue;
        const nk = key(nr, nc);
        if (!seen.has(nk)) {
          seen.add(nk);
          parent.set(nk, [r, c]);
          queue.push([nr, nc]);
        }
      }
    }
  } else if (kind === 'dfs') {
    const stack: [number, number][] = [start];
    const seen = new Set<string>();
    while (stack.length > 0) {
      const [r, c] = stack.pop()!;
      const k = key(r, c);
      if (seen.has(k)) continue;
      seen.add(k);
      visited.push([r, c]);
      if (r === goal[0] && c === goal[1]) {
        found = true;
        break;
      }
      for (let i = DIRS.length - 1; i >= 0; i--) {
        const nr = r + DIRS[i][0];
        const nc = c + DIRS[i][1];
        if (!inBounds(nr, nc) || !Number.isFinite(cellCost(grid[nr][nc]))) continue;
        const nk = key(nr, nc);
        if (!seen.has(nk)) {
          if (!parent.has(nk)) parent.set(nk, [r, c]);
          stack.push([nr, nc]);
        }
      }
    }
  } else {
    // Dijkstra or A*
    const dist = new Map<string, number>([[startKey, 0]]);
    const closed = new Set<string>();
    const open: { r: number; c: number; f: number; g: number }[] = [
      { r: start[0], c: start[1], g: 0, f: 0 },
    ];

    const heuristic = (r: number, c: number) =>
      kind === 'astar' ? Math.abs(r - goal[0]) + Math.abs(c - goal[1]) : 0;

    while (open.length > 0) {
      let bestIdx = 0;
      for (let i = 1; i < open.length; i++) {
        if (open[i].f < open[bestIdx].f || (open[i].f === open[bestIdx].f && open[i].g < open[bestIdx].g)) {
          bestIdx = i;
        }
      }
      const cur = open.splice(bestIdx, 1)[0];
      const ck = key(cur.r, cur.c);
      if (closed.has(ck)) continue;
      closed.add(ck);
      visited.push([cur.r, cur.c]);

      if (cur.r === goal[0] && cur.c === goal[1]) {
        found = true;
        break;
      }

      for (const [dr, dc] of DIRS) {
        const nr = cur.r + dr;
        const nc = cur.c + dc;
        if (!inBounds(nr, nc)) continue;
        const w = cellCost(grid[nr][nc]);
        if (!Number.isFinite(w)) continue;
        const nk = key(nr, nc);
        if (closed.has(nk)) continue;
        const ng = cur.g + w;
        const old = dist.get(nk);
        if (old === undefined || ng < old) {
          dist.set(nk, ng);
          parent.set(nk, [cur.r, cur.c]);
          open.push({ r: nr, c: nc, g: ng, f: ng + heuristic(nr, nc) });
        }
      }
    }
  }

  if (!found) return { visited, path: [], cost: 0, found: false };

  const path: [number, number][] = [];
  let cur: [number, number] | null = goal;
  while (cur) {
    path.push(cur);
    cur = parent.get(key(cur[0], cur[1])) ?? null;
  }
  path.reverse();

  let cost = 0;
  for (let i = 1; i < path.length; i++) {
    cost += cellCost(grid[path[i][0]][path[i][1]]);
  }
  return { visited, path, cost, found: true };
}

/* =========================
 * 4. Deterministic Dataset Generator & Growth Measurement
 * ========================= */

export function generateDataset(preset: DatasetPreset, size: number, seed = 42): number[] {
  const n = Math.max(2, Math.min(256, Math.round(size)));
  let s = (seed >>> 0) || 1;
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x100000000;
  };

  if (preset === 'reversed') {
    return Array.from({ length: n }, (_, i) => Math.round(((n - i) / n) * 90) + 5);
  }
  if (preset === 'nearly') {
    const arr = Array.from({ length: n }, (_, i) => Math.round(((i + 1) / n) * 90) + 5);
    const swaps = Math.max(1, Math.floor(n / 6));
    for (let k = 0; k < swaps; k++) {
      const idx = Math.floor(rand() * (n - 1));
      [arr[idx], arr[idx + 1]] = [arr[idx + 1], arr[idx]];
    }
    return arr;
  }
  if (preset === 'equal') {
    const pool = [15, 35, 55, 75, 95];
    return Array.from({ length: n }, () => pool[Math.floor(rand() * pool.length)]);
  }
  return Array.from({ length: n }, () => Math.floor(rand() * 90) + 8);
}

/** Fast comparison counter (without storing full arrays per step) for n up to 256. */
export function countSortComparisons(kind: SortKind, data: number[]): number {
  const a = [...data];
  const n = a.length;
  let cmp = 0;

  if (kind === 'bubble') {
    for (let i = 0; i < n - 1; i++) {
      let swapped = false;
      for (let j = 0; j < n - 1 - i; j++) {
        cmp++;
        if (a[j] > a[j + 1]) {
          [a[j], a[j + 1]] = [a[j + 1], a[j]];
          swapped = true;
        }
      }
      if (!swapped) break;
    }
    return cmp;
  }

  if (kind === 'selection') {
    for (let i = 0; i < n - 1; i++) {
      let m = i;
      for (let j = i + 1; j < n; j++) {
        cmp++;
        if (a[j] < a[m]) m = j;
      }
      if (m !== i) [a[i], a[m]] = [a[m], a[i]];
    }
    return cmp;
  }

  if (kind === 'insertion') {
    for (let i = 1; i < n; i++) {
      const key = a[i];
      let j = i - 1;
      while (j >= 0) {
        cmp++;
        if (a[j] > key) {
          a[j + 1] = a[j];
          j--;
        } else break;
      }
      a[j + 1] = key;
    }
    return cmp;
  }

  if (kind === 'merge') {
    const ms = (l: number, r: number) => {
      if (l >= r) return;
      const mid = (l + r) >> 1;
      ms(l, mid);
      ms(mid + 1, r);
      const L = a.slice(l, mid + 1);
      const R = a.slice(mid + 1, r + 1);
      let i = 0;
      let j = 0;
      let k = l;
      while (i < L.length && j < R.length) {
        cmp++;
        a[k++] = L[i] <= R[j] ? L[i++] : R[j++];
      }
      while (i < L.length) a[k++] = L[i++];
      while (j < R.length) a[k++] = R[j++];
    };
    ms(0, n - 1);
    return cmp;
  }

  if (kind === 'quick') {
    const qs = (lo: number, hi: number) => {
      if (lo >= hi) return;
      const pivot = a[hi];
      let i = lo;
      for (let j = lo; j < hi; j++) {
        cmp++;
        if (a[j] <= pivot) {
          [a[i], a[j]] = [a[j], a[i]];
          i++;
        }
      }
      [a[i], a[hi]] = [a[hi], a[i]];
      qs(lo, i - 1);
      qs(i + 1, hi);
    };
    qs(0, n - 1);
    return cmp;
  }

  // shell
  for (let gap = n >> 1; gap > 0; gap >>= 1) {
    for (let i = gap; i < n; i++) {
      const temp = a[i];
      let j = i;
      while (j >= gap) {
        cmp++;
        if (a[j - gap] > temp) {
          a[j] = a[j - gap];
          j -= gap;
        } else break;
      }
      a[j] = temp;
    }
  }
  return cmp;
}

export const GROWTH_SIZES = [8, 16, 32, 64, 128, 256] as const;

export function measureGrowth(
  kinds: SortKind[],
  preset: DatasetPreset = 'random',
): Record<SortKind, { n: number; comparisons: number }[]> {
  const out = {} as Record<SortKind, { n: number; comparisons: number }[]>;
  for (const k of kinds) {
    out[k] = GROWTH_SIZES.map((n) => ({
      n,
      comparisons: countSortComparisons(k, generateDataset(preset, n, 100 + n)),
    }));
  }
  return out;
}

/* =========================
 * 5. 8-Question Quiz
 * ========================= */

export interface AlgoQuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  hint: string;
  explanation: string;
}

export const ALGO_QUIZ: AlgoQuizQuestion[] = [
  {
    id: 'algo-q1',
    question: 'ما الشرط الأساسي لاستخدام البحث الثنائي (Binary Search) على قائمة أرقام؟',
    options: [
      'أن تكون القائمة مرتبة مسبقا',
      'أن يكون عدد عناصر القائمة زوجيا',
      'ألا تحتوي القائمة على أرقام سالبة',
      'أن تكون القيم جميعها مختلفة فقط',
    ],
    correctIndex: 0,
    hint: 'فكّر لماذا يستطيع البحث الثنائي استبعاد نصف القائمة بعد فحص المنتصف.',
    explanation: 'يعتمد البحث الثنائي على معرفة أن جميع العناصر قبل المنتصف أصغر منه وبعده أكبر منه، وهذا لا يتحقق إلا إذا كانت القائمة مرتبة.',
  },
  {
    id: 'algo-q2',
    question: 'أي خوارزميات الفرز التالية تضمن تعقيدا زمنيا قدره O(n log n) حتى في أسوأ حالة (Worst Case)؟',
    options: ['فرز الدمج (Merge Sort)', 'الفرز السريع (Quick Sort)', 'الفرز الفقاعي (Bubble Sort)', 'فرز الإدراج (Insertion Sort)'],
    correctIndex: 0,
    hint: 'قارن خانة «أسوأ حالة» بين Merge Sort و Quick Sort.',
    explanation: 'فرز الدمج يقسم القائمة إلى نصفين متساويين دائما، فيبقى زمنه O(n log n) في كل الحالات، بينما قد يصل الفرز السريع إلى O(n²).',
  },
  {
    id: 'algo-q3',
    question: 'لديك قائمة شبه مرتبة (معظم عناصرها في مواضعها). أي خوارزمية من الآتية تؤدي بأقل عدد من المقارنات؟',
    options: ['فرز الإدراج (Insertion Sort)', 'فرز الاختيار (Selection Sort)', 'البحث الخطي (Linear Search)', 'الفرز السريع بمحور أخير'],
    correctIndex: 0,
    hint: 'راقب سلوك فرز الإدراج عندما يكون العنصر السابق أصغر من المفتاح مباشرة.',
    explanation: 'فرز الإدراج يتوقف عن الإزاحة فور أول مقارنة صحيحة، فيقترب أداؤه من O(n) على البيانات شبه المرتبة.',
  },
  {
    id: 'algo-q4',
    question: 'ماذا يعني أن خوارزمية فرز «مستقرة» (Stable)؟',
    options: [
      'تحافظ على الترتيب النسبي الأصلي للعناصر المتساوية القيمة',
      'لا تحتاج إلى أي ذاكرة إضافية مطلقا',
      'تعمل بالسرعة نفسها على جميع الأجهزة',
      'تفرز الأعداد الموجبة والسالبة فقط',
    ],
    correctIndex: 0,
    hint: 'تخيل فرز جدول طلاب حسب العلامة مع بقاء ترتيبهم الأبجدي محفوظا عند تساوي العلامة.',
    explanation: 'الاستقرار يعني أن العنصرين المتساويين في مفتاح الفرز يبقيان بالترتيب نفسه الذي ظهرا به في المدخلات الأصلية.',
  },
  {
    id: 'algo-q5',
    question: 'كم عدد المقارنات التقريبي الذي يحتاجه البحث الثنائي في أسوأ حالة لقائمة مرتبة من 1024 عنصرا؟',
    options: ['نحو 10 إلى 11 مقارنة', 'نحو 512 مقارنة', '1024 مقارنة', 'نحو 100 مقارنة'],
    correctIndex: 0,
    hint: 'احسب الأساس الثنائي للوغاريتم: 2 أس كم يساوي 1024؟',
    explanation: 'لأن 2¹⁰ = 1024، يستبعد البحث الثنائي نصف العناصر في كل خطوة فلا يتجاوز 11 مقارنة في أسوأ حالة.',
  },
  {
    id: 'algo-q6',
    question: 'في شبكة تحتوي على خلايا ثقيلة (تكلفة المرور 5 بدل 1)، أي خوارزمية تضمن إيجاد المسار الأقل تكلفة؟',
    options: ['ديكسترا (Dijkstra) أو A*', 'البحث بالعمق أولا (DFS)', 'البحث بالعرض أولا (BFS) فقط', 'الفرز الفقاعي'],
    correctIndex: 0,
    hint: 'BFS يحسب أقل عدد خطوات فقط دون النظر إلى وزن الخلية.',
    explanation: 'خوارزميتا Dijkstra و A* تأخذان وزن كل خلية في الحسبان، لذا تلتفان حول الخلايا الثقيلة عندما يكون الالتفاف أوفر تكلفة.',
  },
  {
    id: 'algo-q7',
    question: 'ما الفارق الرئيس بين خوارزمية A* وخوارزمية ديكسترا (Dijkstra) في إيجاد المسار؟',
    options: [
      'تضيف A* تقديرا للمسافة المتبقية نحو الهدف (Heuristic) لتوجيه البحث',
      'خوارزمية A* لا تدعم الجدران',
      'ديكسترا لا تجد المسار الأقصر أبدا',
      'تبحث A* عشوائيا حتى تصل للهدف',
    ],
    correctIndex: 0,
    hint: 'قارن عدد الخلايا التي تزورها A* مقابل ديكسترا في تبويب إيجاد المسار.',
    explanation: 'تستخدم A* دالة استدلالية (مثل مسافة مانهاتن) فتركّز الاستكشاف باتجاه الهدف وتزور خلايا أقل بكثير مع ضمان المسار الأمثل.',
  },
  {
    id: 'algo-q8',
    question: 'أي خوارزمية فرز تحتاج إلى ذاكرة إضافية O(n) لنسخ العناصر أثناء الدمج؟',
    options: ['فرز الدمج (Merge Sort)', 'فرز الاختيار (Selection Sort)', 'الفرز الفقاعي (Bubble Sort)', 'فرز شيل (Shell Sort)'],
    correctIndex: 0,
    hint: 'تذكّر المصفوفتين المؤقتتين left و right في شيفرة الدمج.',
    explanation: 'يحتاج فرز الدمج القياسي إلى مصفوفة مساعدة بحجم n لدمج النصفين المرتبين، بينما تعمل الخوارزميات الأخرى في المكان O(1).',
  },
];
