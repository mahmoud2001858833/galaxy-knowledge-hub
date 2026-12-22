/**
 * محرك الإحصاء وتحليل البيانات النقي:
 * قراءة الجداول (CSV/TSV) مع تحويل الأرقام العربية-الهندية، الإحصاء الوصفي (QUARTILE.INC)،
 * القيم الشاذة (1.5 IQR)، المدرج التكراري، الارتباط، الانحدار الخطي، التكرارات، والجدول المحوري.
 * لا يعتمد على React ولا على استيرادات @/.
 */

export type ColumnType = 'number' | 'text';

export interface ParsedColumn {
  index: number;
  name: string;
  type: ColumnType;
  missingCount: number;
  invalidCount: number;
  rawValues: string[];
  numericValues: (number | null)[];
}

export interface ParsedTable {
  headers: string[];
  rows: Record<string, string>[];
  rawRows: string[][];
  columns: ParsedColumn[];
  duplicateRowIndices: number[];
  hasHeader: boolean;
}

export interface DescriptiveStats {
  n: number;
  sum: number;
  mean: number;
  median: number;
  modes: number[];
  min: number;
  max: number;
  range: number;
  q1: number;
  q3: number;
  iqr: number;
  sampleVariance: number;
  populationVariance: number;
  sampleStdDev: number;
  populationStdDev: number;
}

export interface OutlierResult {
  lowerFence: number;
  upperFence: number;
  values: number[];
  low: number[];
  high: number[];
  indices: number[];
}

export interface HistogramBin {
  start: number;
  end: number;
  count: number;
  percent: number;
  label: string;
}

export interface LinearRegressionResult {
  slope: number;
  intercept: number;
  r: number;
  r2: number;
  n: number;
  xMin: number;
  xMax: number;
  predict: (x: number) => number;
}

export interface FrequencyItem {
  value: string;
  count: number;
  percent: number;
}

export type PivotAgg = 'sum' | 'avg' | 'count' | 'min' | 'max';

export interface PivotRow {
  key: string;
  count: number;
  result: number;
}

export interface SampleDataset {
  id: string;
  title: string;
  note: string;
  csv: string;
}

export interface StatsQuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

/** Convert Arabic-Indic and Eastern-Arabic digits to standard Western digits. */
export function normalizeArabicDigits(input: string): string {
  return input
    .replace(/[٠-٩]/g, (ch) => String(ch.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (ch) => String(ch.charCodeAt(0) - 0x06f0))
    .replace(/٫/g, '.')
    .replace(/−/g, '-');
}

export function parseNumberCell(raw: string): number | null {
  const s = normalizeArabicDigits(raw).trim();
  if (!s) return null;
  const pct = /^([+-]?(?:\d+\.?\d*|\.\d+))\s*%$/.exec(s);
  if (pct) {
    const v = Number(pct[1]);
    return Number.isFinite(v) ? v / 100 : null;
  }
  if (/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(s)) {
    const v = Number(s);
    return Number.isFinite(v) ? v : null;
  }
  if (/^[+-]?\d{1,3}(?:,\d{3})+(?:\.\d+)?$/.test(s)) {
    const v = Number(s.replace(/,/g, ''));
    return Number.isFinite(v) ? v : null;
  }
  return null;
}

function detectDelimiter(text: string): string {
  const firstLines = text.split(/\r?\n/).filter((l) => l.trim().length > 0).slice(0, 5);
  const sample = firstLines.join('\n');
  const tabs = (sample.match(/\t/g) ?? []).length;
  const commas = (sample.match(/,/g) ?? []).length;
  const semis = (sample.match(/;/g) ?? []).length;
  if (tabs > 0 && tabs >= commas && tabs >= semis) return '\t';
  if (semis > commas && commas === 0) return ';';
  return ',';
}

function splitDelimited(text: string, delim: string): string[][] {
  const clean = text.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;
  let i = 0;
  const n = clean.length;

  while (i < n) {
    const ch = clean[i];
    if (inQuotes) {
      if (ch === '"') {
        if (clean[i + 1] === '"') {
          field += '"';
          i += 2;
        } else {
          inQuotes = false;
          i++;
        }
      } else {
        field += ch;
        i++;
      }
    } else if (ch === '"' && field === '') {
      inQuotes = true;
      i++;
    } else if (ch === delim) {
      row.push(field.trim());
      field = '';
      i++;
    } else if (ch === '\r' || ch === '\n') {
      row.push(field.trim());
      field = '';
      if (row.some((c) => c !== '')) rows.push(row);
      row = [];
      if (ch === '\r' && clean[i + 1] === '\n') i += 2;
      else i++;
    } else {
      field += ch;
      i++;
    }
  }
  if (field !== '' || row.length > 0) {
    row.push(field.trim());
    if (row.some((c) => c !== '')) rows.push(row);
  }
  return rows;
}

export function parseTable(text: string): ParsedTable {
  if (!text || !text.trim()) {
    return { headers: [], rows: [], rawRows: [], columns: [], duplicateRowIndices: [], hasHeader: false };
  }
  const delim = detectDelimiter(text);
  const allRows = splitDelimited(text, delim);
  if (allRows.length === 0) {
    return { headers: [], rows: [], rawRows: [], columns: [], duplicateRowIndices: [], hasHeader: false };
  }

  const colCount = Math.max(...allRows.map((r) => r.length));
  const padded = allRows.map((r) => {
    const copy = [...r];
    while (copy.length < colCount) copy.push('');
    return copy;
  });

  // Detect header row: if row 0 has zero numbers and at least one subsequent row has a number, or row 0 has all unique non-empty strings
  const row0NumCount = padded[0].filter((c) => parseNumberCell(c) !== null).length;
  const restHasNum = padded.slice(1).some((r) => r.some((c) => parseNumberCell(c) !== null));
  const hasHeader =
    padded.length > 1 &&
    row0NumCount === 0 &&
    (restHasNum || padded[0].every((c) => c.trim().length > 0));

  const rawHeaders = hasHeader
    ? padded[0].map((h, i) => (h.trim() ? h.trim() : `عمود ${i + 1}`))
    : Array.from({ length: colCount }, (_, i) => `عمود ${i + 1}`);

  // Ensure unique header names
  const seenHeader = new Map<string, number>();
  const headers = rawHeaders.map((h) => {
    const count = seenHeader.get(h) ?? 0;
    seenHeader.set(h, count + 1);
    return count === 0 ? h : `${h} (${count + 1})`;
  });

  const dataRows = hasHeader ? padded.slice(1) : padded;

  // Duplicate row detection
  const seenRows = new Set<string>();
  const duplicateRowIndices: number[] = [];
  dataRows.forEach((r, idx) => {
    const key = r.map((c) => normalizeArabicDigits(c).trim().toLowerCase()).join('\u001f');
    if (seenRows.has(key)) duplicateRowIndices.push(idx);
    else seenRows.add(key);
  });

  // Column type inference and data quality metrics
  const columns: ParsedColumn[] = headers.map((name, ci) => {
    const rawValues = dataRows.map((r) => r[ci] ?? '');
    const numericValues = rawValues.map((v) => parseNumberCell(v));
    let missingCount = 0;
    let validNumCount = 0;
    let nonEmptyCount = 0;

    rawValues.forEach((v, ri) => {
      if (v.trim() === '') {
        missingCount++;
      } else {
        nonEmptyCount++;
        if (numericValues[ri] !== null) validNumCount++;
      }
    });

    // Classify as number if >= 60% of non-empty values parse as numbers (and at least 1 number)
    const isNumeric = nonEmptyCount > 0 && validNumCount > 0 && validNumCount / nonEmptyCount >= 0.6;
    const type: ColumnType = isNumeric ? 'number' : 'text';
    const invalidCount = isNumeric ? nonEmptyCount - validNumCount : 0;

    return {
      index: ci,
      name,
      type,
      missingCount,
      invalidCount,
      rawValues,
      numericValues,
    };
  });

  const rows: Record<string, string>[] = dataRows.map((r) => {
    const rec: Record<string, string> = {};
    headers.forEach((h, ci) => {
      rec[h] = r[ci] ?? '';
    });
    return rec;
  });

  return { headers, rows, rawRows: dataRows, columns, duplicateRowIndices, hasHeader };
}

/** Excel QUARTILE.INC linear interpolation on a sorted array. */
function quartileInc(sorted: number[], p: number): number {
  const n = sorted.length;
  if (n === 0) return NaN;
  if (n === 1) return sorted[0];
  const idx = p * (n - 1);
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  const frac = idx - lo;
  return sorted[lo] + frac * (sorted[hi] - sorted[lo]);
}

export function describe(xs: number[]): DescriptiveStats {
  const valid = xs.filter((x) => typeof x === 'number' && Number.isFinite(x));
  const n = valid.length;
  if (n === 0) {
    return {
      n: 0, sum: 0, mean: NaN, median: NaN, modes: [],
      min: NaN, max: NaN, range: NaN, q1: NaN, q3: NaN, iqr: NaN,
      sampleVariance: NaN, populationVariance: NaN, sampleStdDev: NaN, populationStdDev: NaN,
    };
  }

  const sorted = [...valid].sort((a, b) => a - b);
  const sum = sorted.reduce((acc, x) => acc + x, 0);
  const mean = sum / n;
  const min = sorted[0];
  const max = sorted[n - 1];
  const range = max - min;
  const q1 = quartileInc(sorted, 0.25);
  const median = quartileInc(sorted, 0.5);
  const q3 = quartileInc(sorted, 0.75);
  const iqr = q3 - q1;

  // Modes (values occurring with max frequency > 1)
  const counts = new Map<number, number>();
  let maxFreq = 0;
  for (const x of sorted) {
    const c = (counts.get(x) ?? 0) + 1;
    counts.set(x, c);
    if (c > maxFreq) maxFreq = c;
  }
  const modes: number[] = [];
  if (maxFreq > 1) {
    for (const [val, c] of counts.entries()) {
      if (c === maxFreq) modes.push(val);
    }
  }

  const sqDiff = sorted.reduce((acc, x) => acc + (x - mean) * (x - mean), 0);
  const populationVariance = sqDiff / n;
  const sampleVariance = n > 1 ? sqDiff / (n - 1) : NaN;

  return {
    n,
    sum,
    mean,
    median,
    modes,
    min,
    max,
    range,
    q1,
    q3,
    iqr,
    sampleVariance,
    populationVariance,
    sampleStdDev: Number.isFinite(sampleVariance) ? Math.sqrt(sampleVariance) : NaN,
    populationStdDev: Math.sqrt(populationVariance),
  };
}

export function outliers(xs: number[]): OutlierResult {
  const stats = describe(xs);
  if (stats.n === 0) {
    return { lowerFence: NaN, upperFence: NaN, values: [], low: [], high: [], indices: [] };
  }
  const lowerFence = stats.q1 - 1.5 * stats.iqr;
  const upperFence = stats.q3 + 1.5 * stats.iqr;
  const values: number[] = [];
  const low: number[] = [];
  const high: number[] = [];
  const indices: number[] = [];

  xs.forEach((x, idx) => {
    if (!Number.isFinite(x)) return;
    if (x < lowerFence - 1e-12) {
      values.push(x);
      low.push(x);
      indices.push(idx);
    } else if (x > upperFence + 1e-12) {
      values.push(x);
      high.push(x);
      indices.push(idx);
    }
  });

  return { lowerFence, upperFence, values, low, high, indices };
}

export function histogram(xs: number[], bins?: number): HistogramBin[] {
  const valid = xs.filter((x) => typeof x === 'number' && Number.isFinite(x));
  const n = valid.length;
  if (n === 0) return [];

  const min = Math.min(...valid);
  const max = Math.max(...valid);
  const binCount = Math.max(1, Math.min(30, Math.round(bins ?? Math.max(4, Math.min(12, Math.ceil(Math.log2(n) + 1))))));

  if (max === min) {
    return [{ start: min - 0.5, end: max + 0.5, count: n, percent: 100, label: `${min}` }];
  }

  const width = (max - min) / binCount;
  const counts = Array.from({ length: binCount }, () => 0);

  for (const x of valid) {
    let idx = Math.floor((x - min) / width);
    if (idx >= binCount) idx = binCount - 1;
    if (idx < 0) idx = 0;
    counts[idx]++;
  }

  return counts.map((count, i) => {
    const start = min + i * width;
    const end = i === binCount - 1 ? max : min + (i + 1) * width;
    return {
      start,
      end,
      count,
      percent: (count / n) * 100,
      label: `${+start.toFixed(1)}–${+end.toFixed(1)}`,
    };
  });
}

function pairedFinite(xs: number[], ys: number[]): { x: number[]; y: number[] } {
  const len = Math.min(xs.length, ys.length);
  const x: number[] = [];
  const y: number[] = [];
  for (let i = 0; i < len; i++) {
    if (Number.isFinite(xs[i]) && Number.isFinite(ys[i])) {
      x.push(xs[i]);
      y.push(ys[i]);
    }
  }
  return { x, y };
}

export function correlation(xs: number[], ys: number[]): number {
  const { x, y } = pairedFinite(xs, ys);
  const n = x.length;
  if (n < 2) return NaN;
  const meanX = x.reduce((a, b) => a + b, 0) / n;
  const meanY = y.reduce((a, b) => a + b, 0) / n;
  let num = 0;
  let denX = 0;
  let denY = 0;
  for (let i = 0; i < n; i++) {
    const dx = x[i] - meanX;
    const dy = y[i] - meanY;
    num += dx * dy;
    denX += dx * dx;
    denY += dy * dy;
  }
  const den = Math.sqrt(denX * denY);
  if (den === 0) return NaN;
  return Math.max(-1, Math.min(1, num / den));
}

export function linearRegression(xs: number[], ys: number[]): LinearRegressionResult {
  const { x, y } = pairedFinite(xs, ys);
  const n = x.length;
  if (n < 2) {
    return { slope: NaN, intercept: NaN, r: NaN, r2: NaN, n, xMin: NaN, xMax: NaN, predict: () => NaN };
  }
  const meanX = x.reduce((a, b) => a + b, 0) / n;
  const meanY = y.reduce((a, b) => a + b, 0) / n;
  let sxy = 0;
  let sxx = 0;
  let syy = 0;
  for (let i = 0; i < n; i++) {
    const dx = x[i] - meanX;
    const dy = y[i] - meanY;
    sxy += dx * dy;
    sxx += dx * dx;
    syy += dy * dy;
  }
  if (sxx === 0) {
    return {
      slope: NaN,
      intercept: NaN,
      r: NaN,
      r2: NaN,
      n,
      xMin: Math.min(...x),
      xMax: Math.max(...x),
      predict: () => NaN,
    };
  }
  const slope = sxy / sxx;
  const intercept = meanY - slope * meanX;
  const r = syy === 0 ? 0 : Math.max(-1, Math.min(1, sxy / Math.sqrt(sxx * syy)));
  const r2 = r * r;
  return {
    slope,
    intercept,
    r,
    r2,
    n,
    xMin: Math.min(...x),
    xMax: Math.max(...x),
    predict: (val: number) => slope * val + intercept,
  };
}

export function frequency(values: (string | number | null | undefined)[]): FrequencyItem[] {
  const counts = new Map<string, number>();
  let total = 0;
  for (const v of values) {
    if (v === null || v === undefined) continue;
    const s = String(v).trim();
    if (!s) continue;
    counts.set(s, (counts.get(s) ?? 0) + 1);
    total++;
  }
  if (total === 0) return [];
  return Array.from(counts.entries())
    .map(([value, count]) => ({ value, count, percent: (count / total) * 100 }))
    .sort((a, b) => b.count - a.count || a.value.localeCompare(b.value, 'ar'));
}

export function pivot(
  rows: Record<string, string | number | null | undefined>[],
  by: string,
  value: string,
  how: PivotAgg,
): PivotRow[] {
  const groups = new Map<string, number[]>();
  const rowCounts = new Map<string, number>();

  for (const row of rows) {
    const rawKey = row[by];
    const key = rawKey === null || rawKey === undefined || String(rawKey).trim() === '' ? '(فارغ)' : String(rawKey).trim();
    rowCounts.set(key, (rowCounts.get(key) ?? 0) + 1);
    const rawVal = row[value];
    const num = typeof rawVal === 'number' ? rawVal : rawVal != null ? parseNumberCell(String(rawVal)) : null;
    if (num !== null && Number.isFinite(num)) {
      const arr = groups.get(key);
      if (arr) arr.push(num);
      else groups.set(key, [num]);
    } else if (!groups.has(key)) {
      groups.set(key, []);
    }
  }

  return Array.from(groups.entries()).map(([key, nums]) => {
    const count = how === 'count' ? (rowCounts.get(key) ?? 0) : nums.length;
    let result = 0;
    if (how === 'count') result = rowCounts.get(key) ?? 0;
    else if (nums.length === 0) result = NaN;
    else if (how === 'sum') result = nums.reduce((a, b) => a + b, 0);
    else if (how === 'avg') result = nums.reduce((a, b) => a + b, 0) / nums.length;
    else if (how === 'min') result = Math.min(...nums);
    else if (how === 'max') result = Math.max(...nums);
    return { key, count, result };
  }).sort((a, b) => (Number.isFinite(b.result) ? b.result : -Infinity) - (Number.isFinite(a.result) ? a.result : -Infinity));
}

export function serializeTableCsv(headers: string[], rawRows: string[][]): string {
  const esc = (s: string) => (/[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);
  return [headers.map(esc).join(','), ...rawRows.map((r) => r.map(esc).join(','))].join('\n');
}

export function suggestChartKind(
  colA: ParsedColumn | undefined,
  colB: ParsedColumn | undefined,
): { chart: 'histogram' | 'boxplot' | 'scatter' | 'bar'; title: string; reason: string } {
  if (!colA) {
    return { chart: 'histogram', title: 'مدرج تكراري (Histogram)', reason: 'اختر عمودا رقميا لعرض توزيع القيم.' };
  }
  if (colA.type === 'text') {
    return {
      chart: 'bar',
      title: 'مخطط أعمدة للتكرارات (Bar Chart)',
      reason: `العمود «${colA.name}» نصي (فئوي)، لذا يناسبه مخطط الأعمدة لمقارنة تكرار كل فئة.`,
    };
  }
  if (colB && colB.type === 'number' && colB.name !== colA.name) {
    return {
      chart: 'scatter',
      title: 'مخطط الانتشار وخط الانحدار (Scatter Plot)',
      reason: `اخترت عمودين رقميين («${colA.name}» و«${colB.name}»)، ومخطط الانتشار يكشف العلاقة والاتجاه بينهما.`,
    };
  }
  return {
    chart: 'histogram',
    title: 'المدرج التكراري (Histogram) ومخطط الصندوق (Box Plot)',
    reason: `العمود «${colA.name}» رقمي مستمر، والمدرج التكراري يبيّن شكل التوزيع بينما يكشف مخطط الصندوق الربيعيات والقيم الشاذة.`,
  };
}

/* ========================= Fictional Sample Datasets ========================= */

export const SAMPLE_DATASETS: SampleDataset[] = [
  {
    id: 'grades',
    title: 'علامات صف (بيانات افتراضية)',
    note: 'مجموعة بيانات افتراضية لتدريب الطلبة: ساعات الدراسة والعلامة والشعبة.',
    csv: [
      'الطالب,الشعبة,ساعات_الدراسة,العلامة,الغياب',
      'سارة,أ,5.5,88,1',
      'عمر,أ,3.0,71,3',
      'لينا,ب,6.5,93,0',
      'طارق,أ,4.0,78,2',
      'دانا,ب,2.0,62,4',
      'زيد,أ,7.0,95,0',
      'راما,ب,3.5,74,2',
      'كريم,ب,1.0,32,7',
      'نور,أ,5.0,84,1',
      'مالك,ب,4.5,81,1',
      'هبة,أ,6.0,90,0',
      'ليث,ب,2.5,66,3',
      'تالا,أ,4.0,79,2',
      'يزن,ب,5.5,86,1',
      'سلمى,أ,3.0,73,2',
      'راشد,ب,6.0,91,0',
      'أنس,أ,4.5,82,1',
      'فرح,ب,5.0,85,1',
    ].join('\n'),
  },
  {
    id: 'canteen',
    title: 'مبيعات مقصف (بيانات افتراضية)',
    note: 'مجموعة بيانات افتراضية لمبيعات مقصف مدرسي خلال أسبوعين مع بعض القيم المفقودة للتنظيف.',
    csv: [
      'اليوم,الفئة,الزوار,المبيعات_دينار,الحرارة',
      'الأحد,مشروبات,120,58,29',
      'الاثنين,مشروبات,135,64,31',
      'الثلاثاء,مأكولات,110,72,27',
      'الأربعاء,مشروبات,148,74,33',
      'الخميس,مأكولات,125,79,28',
      'الأحد,مأكولات,130,81,30',
      'الاثنين,مشروبات,142,69,32',
      'الثلاثاء,مشروبات,105,51,25',
      'الأربعاء,مأكولات,150,94,34',
      'الخميس,مشروبات,160,82,35',
      'الأحد,مشروبات,120,58,29',
      'الاثنين,مأكولات,118,غير_متوفر,26',
      'الثلاثاء,مشروبات,128,,30',
      'الأربعاء,مأكولات,140,88,31',
    ].join('\n'),
  },
  {
    id: 'weather',
    title: 'درجات حرارة شهر (بيانات افتراضية)',
    note: 'مجموعة بيانات افتراضية لدرجات الحرارة العظمى والرطوبة في شهر واحد.',
    csv: [
      'اليوم,الأسبوع,الحرارة_العظمى,الحرارة_الصغرى,الرطوبة',
      '1,الأول,24,14,52',
      '2,الأول,25,15,49',
      '3,الأول,26,15,47',
      '4,الأول,25,14,50',
      '5,الأول,27,16,45',
      '6,الأول,28,17,42',
      '7,الأول,29,17,40',
      '8,الثاني,30,18,38',
      '9,الثاني,31,19,35',
      '10,الثاني,30,18,37',
      '11,الثاني,29,17,41',
      '12,الثاني,27,16,46',
      '13,الثاني,26,15,48',
      '14,الثاني,28,16,44',
      '15,الثالث,32,20,33',
      '16,الثالث,34,21,30',
      '17,الثالث,35,22,28',
      '18,الثالث,43,26,19',
      '19,الثالث,33,20,31',
      '20,الثالث,30,18,39',
      '21,الثالث,28,17,43',
      '22,الرابع,27,16,46',
      '23,الرابع,26,15,49',
      '24,الرابع,25,14,53',
      '25,الرابع,24,13,55',
      '26,الرابع,25,14,51',
      '27,الرابع,26,15,48',
      '28,الرابع,27,16,45',
    ].join('\n'),
  },
  {
    id: 'phone',
    title: 'استبيان استعمال الهاتف (بيانات افتراضية)',
    note: 'استبيان افتراضي لطلبة المرحلة الثانوية حول ساعات استعمال الهاتف وساعات النوم والغرض الرئيس.',
    csv: [
      'المشارك,الصف,الغرض_الرئيس,ساعات_الهاتف,ساعات_النوم',
      '1,العاشر,تواصل,4.5,7.0',
      '2,العاشر,دراسة,2.0,8.5',
      '3,الحادي عشر,ألعاب,5.5,6.2',
      '4,الحادي عشر,تواصل,4.0,7.2',
      '5,الثاني عشر,دراسة,2.5,8.0',
      '6,الثاني عشر,تواصل,3.5,7.5',
      '7,العاشر,ألعاب,6.0,6.0',
      '8,الحادي عشر,دراسة,1.8,8.4',
      '9,الثاني عشر,فيديو,5.0,6.5',
      '10,العاشر,فيديو,4.8,6.8',
      '11,الحادي عشر,تواصل,3.2,7.6',
      '12,الثاني عشر,ألعاب,6.5,5.8',
      '13,العاشر,دراسة,2.2,8.1',
      '14,الحادي عشر,فيديو,4.2,7.1',
      '15,الثاني عشر,دراسة,3.0,7.8',
      '16,العاشر,تواصل,5.2,6.4',
    ].join('\n'),
  },
];

/* ========================= 8-Question Statistics Quiz ========================= */

export const STATS_QUIZ: StatsQuizQuestion[] = [
  {
    id: 'stats-q1',
    question: 'في مجموعة العلامات: 70، 72، 74، 75، 12. أي مقياس يعبّر بدقة أكبر عن المركز دون أن يتأثر كثيرا بالعلامة 12؟',
    options: ['المتوسط الحسابي (Mean)', 'الوسيط (Median)', 'المدى (Range)', 'المجموع (Sum)'],
    correctIndex: 1,
    explanation: 'الوسيط يعتمد على ترتيب القيم في المنتصف (72) ولا تسحبه القيمة الشاذة 12 كما تفعل مع المتوسط الحسابي.',
  },
  {
    id: 'stats-q2',
    question: 'ما القاعدة المعتمدة في مخطط الصندوق (Box Plot) لتحديد القيم الشاذة (Outliers)؟',
    options: [
      'أي قيمة أكبر من المتوسط الحسابي',
      'أي قيمة أقل من Q1 − 1.5×IQR أو أكبر من Q3 + 1.5×IQR',
      'أي قيمة تتكرر أكثر من مرتين',
      'أصغر قيمة وأكبر قيمة دائما',
    ],
    correctIndex: 1,
    explanation: 'قاعدة 1.5×IQR تحدّد سياجا سفليا وعلويا حول المدى الربيعي، وما يخرج عنهما يعد قيمة شاذة محتملة.',
  },
  {
    id: 'stats-q3',
    question: 'إذا كان معامل الارتباط بين متغيرين r = −0.87، فماذا يعني ذلك؟',
    options: [
      'لا توجد علاقة بين المتغيرين',
      'علاقة خطية عكسية قوية: كلما زاد الأول مال الثاني إلى النقصان',
      'الأول يسبب الثاني بالتأكيد',
      'خطأ في الحساب لأن r يجب أن يكون موجبا',
    ],
    correctIndex: 1,
    explanation: 'القيمة قريبة من −1، وهذا يدل على علاقة خطية عكسية قوية، لكن الارتباط وحده لا يثبت السببية.',
  },
  {
    id: 'stats-q4',
    question: 'لاحظت أن مبيعات المثلجات تزداد في الأيام التي تزداد فيها حالات ضربة الشمس. ما التفسير الإحصائي الصحيح؟',
    options: [
      'أكل المثلجات يسبب ضربة الشمس',
      'ضربة الشمس تدفع الناس لشراء المثلجات',
      'يوجد متغير ثالث (ارتفاع حرارة الجو) يؤثر فيهما معا؛ فالارتباط لا يعني سببية',
      'البيانات خاطئة ويجب حذفها',
    ],
    correctIndex: 2,
    explanation: 'ارتفاع درجة الحرارة هو المتغير المشترك الذي يرفع مبيعات المثلجات ويزيد حالات ضربة الشمس في الوقت نفسه.',
  },
  {
    id: 'stats-q5',
    question: 'أي رسم بياني هو الأنسب لفحص العلاقة بين متغيرين رقميين مثل ساعات الدراسة والعلامة؟',
    options: ['مخطط دائري (Pie Chart)', 'مخطط الانتشار (Scatter Plot)', 'مخطط أعمدة للفئات', 'جدول تكراري نصي'],
    correctIndex: 1,
    explanation: 'مخطط الانتشار يرسم كل زوج من القيم الرقمية كنقطة في المستوى، فيكشف اتجاه العلاقة وقوتها.',
  },
  {
    id: 'stats-q6',
    question: 'إذا كانت بيانات ساعات الدراسة في العينة بين 1 و7 ساعات، وتوقّعت العلامة عند 20 ساعة دراسة باستخدام خط الانحدار، فما الخطر؟',
    options: [
      'لا يوجد أي خطر لأن خط الانحدار دقيق لكل الأرقام',
      'توقّع خارج نطاق البيانات (Extrapolation) قد يعطي نتائج غير واقعية مثل علامة فوق 100',
      'معامل التحديد R² يصبح سالبا',
      'يتغير الوسيط تلقائيا',
    ],
    correctIndex: 1,
    explanation: 'التنبؤ خارج نطاق بيانات التدريب يفترض استمرار العلاقة الخطية نفسها إلى ما لا نهاية، وهو افتراض غير مضمون.',
  },
  {
    id: 'stats-q7',
    question: 'ماذا يقيس الانحراف المعياري (Standard Deviation)؟',
    options: [
      'أكبر قيمة في المجموعة',
      'مدى تشتت القيم وبعدها النموذجي عن المتوسط الحسابي',
      'عدد القيم المفقودة في الجدول',
      'القيمة الأكثر تكرارا',
    ],
    correctIndex: 1,
    explanation: 'كلما صغر الانحراف المعياري كانت القيم متقاربة حول المتوسط، وكلما كبر زاد التشتت بينها.',
  },
  {
    id: 'stats-q8',
    question: 'في جدول بيانات مبيعات، أي أداة تستخدم لتجميع إجمالي المبيعات لكل فئة منتج (مشروبات، مأكولات) في جدول ملخص؟',
    options: ['الجدول المحوري (Pivot Table)', 'مخطط الصندوق', 'معامل الارتباط', 'المدى الربيعي'],
    correctIndex: 0,
    explanation: 'الجدول المحوري يجمّع الصفوف حسب عمود فئوي ويحسب المجموع أو المتوسط أو العدد لكل فئة.',
  },
];
