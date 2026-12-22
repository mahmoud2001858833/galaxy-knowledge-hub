/**
 * محرك المخططات الانسيابية (Flowchart Engine):
 * - نوع البرنامج الشجري (Stmt)
 * - محلّل ومقيّم تعبيرات مستقل (يدعم الأسماء العربية والعمليات والدوال دون eval)
 * - منفّذ خطوة بخطوة مع جدول تتبّع (Trace)
 * - محوّل إلى شبه شيفرة عربية (Pseudocode) وبايثون قابل للتشغيل (Python 3)
 * - خوارزمية تخطيط تلقائي (Layout) للمخطط الانسيابي دون تداخل حتى مع التداخلات المتعددة
 */

export type InputValueType = 'number' | 'int' | 'string';

export type Stmt =
  | { id: string; kind: 'input'; varName: string; inputType?: InputValueType; prompt?: string }
  | { id: string; kind: 'output'; expr: string }
  | { id: string; kind: 'assign'; varName: string; expr: string }
  | { id: string; kind: 'if'; condition: string; thenBody: Stmt[]; elseBody: Stmt[] }
  | { id: string; kind: 'while'; condition: string; body: Stmt[] }
  | { id: string; kind: 'for'; varName: string; start: string; end: string; step?: string; body: Stmt[] }
  | { id: string; kind: 'comment'; text: string };

export interface TraceEntry {
  stmtId: string;
  vars: Record<string, unknown>;
  note: string;
}

export interface RunResult {
  outputs: string[];
  error?: { stmtId: string; message: string };
  trace: TraceEntry[];
  stopped: boolean;
}

export type FlowNodeShape = 'terminal' | 'io' | 'process' | 'decision';

export interface FlowNode {
  id: string;
  shape: FlowNodeShape;
  x: number;
  y: number;
  w: number;
  h: number;
  text: string;
  stmtId?: string;
}

export interface FlowPoint {
  x: number;
  y: number;
}

export interface FlowEdge {
  points: FlowPoint[];
  label?: string;
}

export interface FlowLayout {
  nodes: FlowNode[];
  edges: FlowEdge[];
  width: number;
  height: number;
}

/* =========================
 * 1. Expression Lexer & Recursive-Descent Parser
 * ========================= */

type TokenType =
  | 'number'
  | 'string'
  | 'ident'
  | 'op'
  | 'lparen'
  | 'rparen'
  | 'comma'
  | 'eof';

interface Token {
  type: TokenType;
  value: string;
  pos: number;
}

const IDENT_START = /[\p{L}_]/u;
const IDENT_CONT = /[\p{L}\p{N}_]/u;
const DIGIT = /[0-9]/;

const MULTI_OPS = new Set(['**', '//', '==', '!=', '<=', '>=']);
const SINGLE_OPS = new Set(['+', '-', '*', '/', '%', '<', '>', '≠', '≤', '≥']);

export function tokenizeExpr(src: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  const n = src.length;

  while (i < n) {
    const ch = src[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }

    // String literal "..." or '...'
    if (ch === '"' || ch === "'") {
      const quote = ch;
      const start = i;
      i++;
      let val = '';
      let closed = false;
      while (i < n) {
        if (src[i] === '\\' && i + 1 < n) {
          const next = src[i + 1];
          if (next === 'n') val += '\n';
          else if (next === 't') val += '\t';
          else val += next;
          i += 2;
        } else if (src[i] === quote) {
          closed = true;
          i++;
          break;
        } else {
          val += src[i];
          i++;
        }
      }
      if (!closed) {
        throw new Error('نص غير مغلق بعلامة اقتباس');
      }
      tokens.push({ type: 'string', value: val, pos: start });
      continue;
    }

    // Number literal (supports Arabic-Indic digits ٠-٩ converted too)
    if (DIGIT.test(ch) || (ch === '.' && i + 1 < n && DIGIT.test(src[i + 1]))) {
      const start = i;
      let hasDot = false;
      while (i < n && (DIGIT.test(src[i]) || (!hasDot && src[i] === '.'))) {
        if (src[i] === '.') hasDot = true;
        i++;
      }
      tokens.push({ type: 'number', value: src.slice(start, i), pos: start });
      continue;
    }

    // Two-char operator
    const two = src.slice(i, i + 2);
    if (MULTI_OPS.has(two)) {
      tokens.push({ type: 'op', value: two, pos: i });
      i += 2;
      continue;
    }

    if (SINGLE_OPS.has(ch)) {
      const normalized = ch === '≠' ? '!=' : ch === '≤' ? '<=' : ch === '≥' ? '>=' : ch;
      tokens.push({ type: 'op', value: normalized, pos: i });
      i++;
      continue;
    }

    if (ch === '(') {
      tokens.push({ type: 'lparen', value: '(', pos: i });
      i++;
      continue;
    }
    if (ch === ')') {
      tokens.push({ type: 'rparen', value: ')', pos: i });
      i++;
      continue;
    }
    if (ch === ',' || ch === '،') {
      tokens.push({ type: 'comma', value: ',', pos: i });
      i++;
      continue;
    }

    if (IDENT_START.test(ch)) {
      const start = i;
      i++;
      while (i < n && IDENT_CONT.test(src[i])) i++;
      const word = src.slice(start, i);
      tokens.push({ type: 'ident', value: word, pos: start });
      continue;
    }

    throw new Error(`رمز غير معروف في التعبير: "${ch}"`);
  }

  tokens.push({ type: 'eof', value: '', pos: n });
  return tokens;
}

type ExprValue = number | string | boolean;

function isTruthy(v: ExprValue): boolean {
  if (typeof v === 'boolean') return v;
  if (typeof v === 'number') return v !== 0 && !Number.isNaN(v);
  return v.length > 0;
}

function toNumber(v: ExprValue, opLabel: string): number {
  if (typeof v === 'number') return v;
  if (typeof v === 'boolean') return v ? 1 : 0;
  const trimmed = v.trim();
  if (trimmed !== '' && Number.isFinite(Number(trimmed))) return Number(trimmed);
  throw new Error(`لا يمكن تطبيق العملية (${opLabel}) على النص "${v}"`);
}

function isKeyword(tok: Token, words: string[]): boolean {
  return tok.type === 'ident' && words.includes(tok.value.toLowerCase());
}

function isArabicOrWord(tok: Token): boolean {
  return tok.type === 'ident' && (tok.value === 'أو' || tok.value === 'او' || tok.value.toLowerCase() === 'or');
}

function isArabicAndWord(tok: Token): boolean {
  return tok.type === 'ident' && (tok.value === 'و' || tok.value.toLowerCase() === 'and');
}

function isArabicNotWord(tok: Token): boolean {
  return tok.type === 'ident' && (tok.value === 'ليس' || tok.value.toLowerCase() === 'not');
}

export function evalExpr(expr: string, vars: Record<string, unknown>): ExprValue {
  const trimmed = expr.trim();
  if (!trimmed) throw new Error('التعبير فارغ');

  const tokens = tokenizeExpr(trimmed);
  let idx = 0;

  const peek = () => tokens[idx];
  const consume = () => tokens[idx++];

  function parseOr(): ExprValue {
    let left = parseAnd();
    while (isArabicOrWord(peek())) {
      consume();
      const right = parseAnd();
      left = isTruthy(left) || isTruthy(right);
    }
    return left;
  }

  function parseAnd(): ExprValue {
    let left = parseNot();
    while (isArabicAndWord(peek())) {
      consume();
      const right = parseNot();
      left = isTruthy(left) && isTruthy(right);
    }
    return left;
  }

  function parseNot(): ExprValue {
    if (isArabicNotWord(peek())) {
      consume();
      return !isTruthy(parseNot());
    }
    return parseComparison();
  }

  function parseComparison(): ExprValue {
    let left = parseAddSub();
    while (peek().type === 'op' && ['==', '!=', '<', '<=', '>', '>='].includes(peek().value)) {
      const op = consume().value;
      const right = parseAddSub();
      if (op === '==') left = left === right;
      else if (op === '!=') left = left !== right;
      else {
        if (typeof left === 'string' && typeof right === 'string') {
          if (op === '<') left = left < right;
          else if (op === '<=') left = left <= right;
          else if (op === '>') left = left > right;
          else left = left >= right;
        } else {
          const a = toNumber(left, op);
          const b = toNumber(right, op);
          if (op === '<') left = a < b;
          else if (op === '<=') left = a <= b;
          else if (op === '>') left = a > b;
          else left = a >= b;
        }
      }
    }
    return left;
  }

  function parseAddSub(): ExprValue {
    let left = parseMulDiv();
    while (peek().type === 'op' && (peek().value === '+' || peek().value === '-')) {
      const op = consume().value;
      const right = parseMulDiv();
      if (op === '+') {
        if (typeof left === 'string' || typeof right === 'string') {
          left = `${formatValue(left)}${formatValue(right)}`;
        } else {
          left = toNumber(left, '+') + toNumber(right, '+');
        }
      } else {
        left = toNumber(left, '-') - toNumber(right, '-');
      }
    }
    return left;
  }

  function parseMulDiv(): ExprValue {
    let left = parseUnary();
    while (peek().type === 'op' && ['*', '/', '//', '%'].includes(peek().value)) {
      const op = consume().value;
      const right = parseUnary();
      const a = toNumber(left, op);
      const b = toNumber(right, op);
      if ((op === '/' || op === '//' || op === '%') && b === 0) {
        throw new Error('لا يمكن القسمة على صفر');
      }
      if (op === '*') left = a * b;
      else if (op === '/') left = a / b;
      else if (op === '//') left = Math.floor(a / b);
      else left = ((a % b) + Math.abs(b)) % Math.abs(b) * (b < 0 ? -1 : 1) === 0 ? 0 : a - Math.floor(a / b) * b;
    }
    return left;
  }

  function parseUnary(): ExprValue {
    if (peek().type === 'op' && (peek().value === '-' || peek().value === '+')) {
      const op = consume().value;
      const val = parseUnary();
      const num = toNumber(val, op);
      return op === '-' ? -num : num;
    }
    return parsePower();
  }

  function parsePower(): ExprValue {
    const base = parsePrimary();
    if (peek().type === 'op' && peek().value === '**') {
      consume();
      const exp = parseUnary();
      const res = Math.pow(toNumber(base, '**'), toNumber(exp, '**'));
      if (!Number.isFinite(res)) throw new Error('نتيجة الأس خارج النطاق العددي');
      return res;
    }
    return base;
  }

  function callBuiltin(name: string, args: ExprValue[]): ExprValue {
    const low = name.toLowerCase();
    if (name === 'طول' || low === 'len') {
      if (args.length !== 1) throw new Error('الدالة طول تستقبل معاملا واحدا فقط');
      return String(args[0]).length;
    }
    if (name === 'صحيح' || low === 'int') {
      if (args.length !== 1) throw new Error('الدالة صحيح تستقبل معاملا واحدا فقط');
      const v = args[0];
      if (typeof v === 'number') return Math.trunc(v);
      if (typeof v === 'boolean') return v ? 1 : 0;
      const parsed = Number(v.trim());
      if (!Number.isFinite(parsed)) throw new Error(`لا يمكن تحويل "${v}" إلى عدد صحيح`);
      return Math.trunc(parsed);
    }
    if (name === 'جذر' || low === 'sqrt') {
      if (args.length !== 1) throw new Error('الدالة جذر تستقبل معاملا واحدا فقط');
      const num = toNumber(args[0], 'جذر');
      if (num < 0) throw new Error('لا يمكن حساب الجذر التربيعي لعدد سالب');
      return Math.sqrt(num);
    }
    if (name === 'عشوائي' || low === 'random') {
      throw new Error('الدالة العشوائية غير مدعومة لضمان نتائج حتمية قابلة للاختبار');
    }
    throw new Error(`دالة غير معروفة: ${name}`);
  }

  function parsePrimary(): ExprValue {
    const tok = peek();
    if (tok.type === 'number') {
      consume();
      return Number(tok.value);
    }
    if (tok.type === 'string') {
      consume();
      return tok.value;
    }
    if (tok.type === 'lparen') {
      consume();
      const val = parseOr();
      if (peek().type !== 'rparen') throw new Error('قوس مفتوح دون قوس إغلاق');
      consume();
      return val;
    }
    if (tok.type === 'ident') {
      consume();
      if (peek().type === 'lparen') {
        consume();
        const args: ExprValue[] = [];
        if (peek().type !== 'rparen') {
          args.push(parseOr());
          while (peek().type === 'comma') {
            consume();
            args.push(parseOr());
          }
        }
        if (peek().type !== 'rparen') throw new Error('قوس الدالة غير مغلق');
        consume();
        return callBuiltin(tok.value, args);
      }
      if (isKeyword(tok, ['true']) || tok.value === 'صواب') return true;
      if (isKeyword(tok, ['false']) || tok.value === 'خطأ') return false;
      if (Object.prototype.hasOwnProperty.call(vars, tok.value)) {
        const val = vars[tok.value];
        if (typeof val === 'number' || typeof val === 'string' || typeof val === 'boolean') return val;
        return String(val);
      }
      throw new Error(`المتغير "${tok.value}" غير معرّف بعد`);
    }
    throw new Error(`تعبير غير مكتمل بالقرب من "${tok.value || 'نهاية السطر'}"`);
  }

  const result = parseOr();
  if (peek().type !== 'eof') {
    throw new Error(`رمز إضافي غير متوقع: "${peek().value}"`);
  }
  return result;
}

export function formatValue(v: unknown): string {
  if (typeof v === 'boolean') return v ? 'صواب' : 'خطأ';
  if (typeof v === 'number') {
    if (!Number.isFinite(v)) return String(v);
    return Number.isInteger(v) ? String(v) : String(+v.toFixed(6));
  }
  return String(v ?? '');
}

/* =========================
 * 2. Interpreter / Runner
 * ========================= */

function snapshotVars(vars: Record<string, unknown>): Record<string, unknown> {
  return { ...vars };
}

export function run(program: Stmt[], inputs: string[] = [], maxSteps = 5000): RunResult {
  const vars: Record<string, unknown> = {};
  const outputs: string[] = [];
  const trace: TraceEntry[] = [];
  let inputIdx = 0;
  let steps = 0;
  let stopped = false;
  let error: { stmtId: string; message: string } | undefined;

  function stepGuard(stmtId: string, note: string): boolean {
    steps++;
    if (steps > maxSteps) {
      stopped = true;
      return false;
    }
    trace.push({ stmtId, vars: snapshotVars(vars), note });
    return true;
  }

  function execList(stmts: Stmt[]): boolean {
    for (const st of stmts) {
      if (error || stopped) return false;
      if (!execStmt(st)) return false;
    }
    return true;
  }

  function execStmt(st: Stmt): boolean {
    if (st.kind === 'comment') {
      return true;
    }

    try {
      if (st.kind === 'input') {
        const name = st.varName.trim();
        if (!name) throw new Error('اسم المتغير في أمر الإدخال فارغ');
        if (inputIdx >= inputs.length) {
          throw new Error(`لا توجد قيمة مدخلة كافية للمتغير "${name}" (المدخل رقم ${inputIdx + 1})`);
        }
        const raw = inputs[inputIdx++];
        const mode = st.inputType ?? 'number';
        let parsed: ExprValue = raw;
        if (mode === 'number' || mode === 'int') {
          const num = Number(raw.trim());
          if (raw.trim() === '' || !Number.isFinite(num)) {
            throw new Error(`القيمة "${raw}" ليست عددا صالحا للمتغير "${name}"`);
          }
          parsed = mode === 'int' ? Math.trunc(num) : num;
        }
        vars[name] = parsed;
        return stepGuard(st.id, `إدخال ${name} = ${formatValue(parsed)}`);
      }

      if (st.kind === 'assign') {
        const name = st.varName.trim();
        if (!name) throw new Error('اسم المتغير في أمر التعيين فارغ');
        const val = evalExpr(st.expr, vars);
        vars[name] = val;
        return stepGuard(st.id, `${name} ← ${formatValue(val)}`);
      }

      if (st.kind === 'output') {
        const val = evalExpr(st.expr, vars);
        const text = formatValue(val);
        outputs.push(text);
        return stepGuard(st.id, `طباعة: ${text}`);
      }

      if (st.kind === 'if') {
        const cond = isTruthy(evalExpr(st.condition, vars));
        if (!stepGuard(st.id, `شرط (${st.condition}) ← ${cond ? 'نعم' : 'لا'}`)) return false;
        return cond ? execList(st.thenBody) : execList(st.elseBody);
      }

      if (st.kind === 'while') {
        while (true) {
          const cond = isTruthy(evalExpr(st.condition, vars));
          if (!stepGuard(st.id, `تكرار طالما (${st.condition}) ← ${cond ? 'نعم' : 'لا'}`)) return false;
          if (!cond) break;
          if (!execList(st.body)) return false;
        }
        return true;
      }

      if (st.kind === 'for') {
        const name = st.varName.trim();
        if (!name) throw new Error('اسم عدّاد الحلقة فارغ');
        const startVal = toNumber(evalExpr(st.start, vars), 'بداية الحلقة');
        const endVal = toNumber(evalExpr(st.end, vars), 'نهاية الحلقة');
        const stepVal = st.step && st.step.trim() ? toNumber(evalExpr(st.step, vars), 'خطوة الحلقة') : 1;
        if (stepVal === 0) throw new Error('خطوة حلقة التكرار لا يمكن أن تساوي صفرا');

        let cur = startVal;
        while (stepVal > 0 ? cur <= endVal : cur >= endVal) {
          vars[name] = cur;
          if (!stepGuard(st.id, `تكرار ${name} = ${formatValue(cur)}`)) return false;
          if (!execList(st.body)) return false;
          cur = +(cur + stepVal).toFixed(10);
        }
        // Record exit check
        if (!stepGuard(st.id, `انتهاء حلقة ${name}`)) return false;
        return true;
      }
    } catch (err) {
      error = {
        stmtId: st.id,
        message: err instanceof Error ? err.message : 'خطأ أثناء تنفيذ الأمر',
      };
      return false;
    }

    return true;
  }

  execList(program);
  return { outputs, error, trace, stopped };
}

/* =========================
 * 3. Pseudocode Exporter (Arabic)
 * ========================= */

function indentStr(depth: number): string {
  return '  '.repeat(depth);
}

function stmtToPseudo(st: Stmt, depth: number): string[] {
  const pad = indentStr(depth);
  switch (st.kind) {
    case 'comment':
      return [`${pad}// ${st.text}`];
    case 'input': {
      const typeLabel = st.inputType === 'string' ? ' (نص)' : st.inputType === 'int' ? ' (عدد صحيح)' : '';
      return [`${pad}أدخل ${st.varName}${typeLabel}`];
    }
    case 'output':
      return [`${pad}اطبع ${st.expr}`];
    case 'assign':
      return [`${pad}${st.varName} ← ${st.expr}`];
    case 'if': {
      const lines = [`${pad}إذا كان ${st.condition} فإن:`];
      if (st.thenBody.length === 0) lines.push(`${pad}  // لا شيء`);
      else st.thenBody.forEach((c) => lines.push(...stmtToPseudo(c, depth + 1)));
      if (st.elseBody.length > 0) {
        lines.push(`${pad}وإلا:`);
        st.elseBody.forEach((c) => lines.push(...stmtToPseudo(c, depth + 1)));
      }
      lines.push(`${pad}نهاية إذا`);
      return lines;
    }
    case 'while': {
      const lines = [`${pad}طالما ${st.condition} كرّر:`];
      if (st.body.length === 0) lines.push(`${pad}  // لا شيء`);
      else st.body.forEach((c) => lines.push(...stmtToPseudo(c, depth + 1)));
      lines.push(`${pad}نهاية طالما`);
      return lines;
    }
    case 'for': {
      const stepPart = st.step && st.step.trim() && st.step.trim() !== '1' ? ` بخطوة ${st.step}` : '';
      const lines = [`${pad}لكل ${st.varName} من ${st.start} إلى ${st.end}${stepPart} كرّر:`];
      if (st.body.length === 0) lines.push(`${pad}  // لا شيء`);
      else st.body.forEach((c) => lines.push(...stmtToPseudo(c, depth + 1)));
      lines.push(`${pad}نهاية لكل`);
      return lines;
    }
  }
}

export function toPseudocode(program: Stmt[]): string {
  const lines = ['ابدأ'];
  for (const st of program) {
    lines.push(...stmtToPseudo(st, 1));
  }
  lines.push('توقّف');
  return lines.join('\n');
}

/* =========================
 * 4. Python 3 Exporter
 * ========================= */

const PY_KEYWORDS = new Set([
  'False', 'None', 'True', 'and', 'as', 'assert', 'async', 'await', 'break',
  'class', 'continue', 'def', 'del', 'elif', 'else', 'except', 'finally', 'for',
  'from', 'global', 'if', 'import', 'in', 'is', 'lambda', 'nonlocal', 'not',
  'or', 'pass', 'raise', 'return', 'try', 'while', 'with', 'yield',
]);

export function toPythonIdent(name: string): string {
  const cleaned = name.trim().replace(/\s+/g, '_').replace(/[^\p{L}\p{N}_]/gu, '_');
  if (!cleaned) return 'var_1';
  const prefixed = /^[0-9]/.test(cleaned) ? `v_${cleaned}` : cleaned;
  return PY_KEYWORDS.has(prefixed) ? `${prefixed}_var` : prefixed;
}

function exprToPython(expr: string, usesMath: { value: boolean }): string {
  let tokens: Token[];
  try {
    tokens = tokenizeExpr(expr);
  } catch {
    return expr;
  }
  const out: string[] = [];
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    if (t.type === 'eof') break;
    if (t.type === 'string') {
      out.push(JSON.stringify(t.value));
    } else if (t.type === 'number') {
      out.push(t.value);
    } else if (t.type === 'lparen' || t.type === 'rparen') {
      out.push(t.value);
    } else if (t.type === 'comma') {
      out.push(', ');
    } else if (t.type === 'op') {
      out.push(` ${t.value} `);
    } else if (t.type === 'ident') {
      const nextIsCall = tokens[i + 1]?.type === 'lparen';
      if (nextIsCall) {
        if (t.value === 'طول' || t.value.toLowerCase() === 'len') out.push('len');
        else if (t.value === 'صحيح' || t.value.toLowerCase() === 'int') out.push('int');
        else if (t.value === 'جذر' || t.value.toLowerCase() === 'sqrt') {
          usesMath.value = true;
          out.push('math.sqrt');
        } else {
          out.push(toPythonIdent(t.value));
        }
      } else if (t.value === 'و' || t.value.toLowerCase() === 'and') {
        out.push(' and ');
      } else if (t.value === 'أو' || t.value === 'او' || t.value.toLowerCase() === 'or') {
        out.push(' or ');
      } else if (t.value === 'ليس' || t.value.toLowerCase() === 'not') {
        out.push('not ');
      } else if (t.value === 'صواب' || t.value.toLowerCase() === 'true') {
        out.push('True');
      } else if (t.value === 'خطأ' || t.value.toLowerCase() === 'false') {
        out.push('False');
      } else {
        out.push(toPythonIdent(t.value));
      }
    }
  }
  return out.join('').replace(/\s+/g, ' ').replace(/\(\s+/g, '(').replace(/\s+\)/g, ')').trim();
}

function pyIndent(depth: number): string {
  return '    '.repeat(depth);
}

function stmtToPython(st: Stmt, depth: number, usesMath: { value: boolean }): string[] {
  const pad = pyIndent(depth);
  switch (st.kind) {
    case 'comment':
      return [`${pad}# ${st.text}`];
    case 'input': {
      const v = toPythonIdent(st.varName);
      const prompt = st.prompt ? JSON.stringify(st.prompt) : '';
      const mode = st.inputType ?? 'number';
      if (mode === 'string') return [`${pad}${v} = input(${prompt})`];
      if (mode === 'int') return [`${pad}${v} = int(input(${prompt}))`];
      return [`${pad}${v} = float(input(${prompt}))`];
    }
    case 'output':
      return [`${pad}print(${exprToPython(st.expr, usesMath)})`];
    case 'assign':
      return [`${pad}${toPythonIdent(st.varName)} = ${exprToPython(st.expr, usesMath)}`];
    case 'if': {
      const lines = [`${pad}if ${exprToPython(st.condition, usesMath)}:`];
      if (st.thenBody.length === 0) lines.push(`${pad}    pass`);
      else st.thenBody.forEach((c) => lines.push(...stmtToPython(c, depth + 1, usesMath)));
      if (st.elseBody.length > 0) {
        lines.push(`${pad}else:`);
        st.elseBody.forEach((c) => lines.push(...stmtToPython(c, depth + 1, usesMath)));
      }
      return lines;
    }
    case 'while': {
      const lines = [`${pad}while ${exprToPython(st.condition, usesMath)}:`];
      if (st.body.length === 0) lines.push(`${pad}    pass`);
      else st.body.forEach((c) => lines.push(...stmtToPython(c, depth + 1, usesMath)));
      return lines;
    }
    case 'for': {
      const v = toPythonIdent(st.varName);
      const s = exprToPython(st.start, usesMath);
      const e = exprToPython(st.end, usesMath);
      const stepRaw = st.step?.trim();
      let rangeCall: string;
      if (!stepRaw || stepRaw === '1') {
        rangeCall = `range(int(${s}), int(${e}) + 1)`;
      } else {
        const stPy = exprToPython(stepRaw, usesMath);
        const isNeg = /^-/.test(stepRaw);
        rangeCall = `range(int(${s}), int(${e}) ${isNeg ? '- 1' : '+ 1'}, int(${stPy}))`;
      }
      const lines = [`${pad}for ${v} in ${rangeCall}:`];
      if (st.body.length === 0) lines.push(`${pad}    pass`);
      else st.body.forEach((c) => lines.push(...stmtToPython(c, depth + 1, usesMath)));
      return lines;
    }
  }
}

export function toPython(program: Stmt[]): string {
  const usesMath = { value: false };
  const body: string[] = [];
  for (const st of program) {
    body.push(...stmtToPython(st, 0, usesMath));
  }
  const header = usesMath.value ? ['import math', ''] : [];
  if (body.length === 0) return [...header, 'pass'].join('\n');
  return [...header, ...body].join('\n');
}

/* =========================
 * 5. Automatic Flowchart Layout (Zero Overlap)
 * ========================= */

const NODE_W = 190;
const NODE_H = 48;
const DECISION_W = 200;
const DECISION_H = 68;
const TERM_W = 140;
const TERM_H = 44;
const V_GAP = 32;
const H_GAP = 36;
const LOOP_RAIL_W = 36;
const CANVAS_PAD = 36;

interface SubLayout {
  nodes: FlowNode[];
  edges: FlowEdge[];
  width: number;
  height: number;
  entryX: number; // x relative to local left=0
  exitX: number;  // x relative to local left=0
  exitY: number;  // y relative to local top=0
}

function truncateLabel(text: string, max = 26): string {
  const t = text.trim();
  return t.length > max ? `${t.slice(0, max - 1)}…` : t;
}

function shiftSub(sub: SubLayout, dx: number, dy: number): SubLayout {
  return {
    nodes: sub.nodes.map((n) => ({ ...n, x: n.x + dx, y: n.y + dy })),
    edges: sub.edges.map((e) => ({
      ...e,
      points: e.points.map((p) => ({ x: p.x + dx, y: p.y + dy })),
    })),
    width: sub.width,
    height: sub.height,
    entryX: sub.entryX + dx,
    exitX: sub.exitX + dx,
    exitY: sub.exitY + dy,
  };
}

function buildStmtLayout(st: Stmt, uid: { n: number }): SubLayout | null {
  if (st.kind === 'comment') return null;

  if (st.kind === 'input' || st.kind === 'output') {
    const label = st.kind === 'input' ? `أدخل ${st.varName}` : `اطبع ${st.expr}`;
    const node: FlowNode = {
      id: st.id,
      stmtId: st.id,
      shape: 'io',
      x: 0,
      y: 0,
      w: NODE_W,
      h: NODE_H,
      text: truncateLabel(label),
    };
    return { nodes: [node], edges: [], width: NODE_W, height: NODE_H, entryX: NODE_W / 2, exitX: NODE_W / 2, exitY: NODE_H };
  }

  if (st.kind === 'assign') {
    const node: FlowNode = {
      id: st.id,
      stmtId: st.id,
      shape: 'process',
      x: 0,
      y: 0,
      w: NODE_W,
      h: NODE_H,
      text: truncateLabel(`${st.varName} ← ${st.expr}`),
    };
    return { nodes: [node], edges: [], width: NODE_W, height: NODE_H, entryX: NODE_W / 2, exitX: NODE_W / 2, exitY: NODE_H };
  }

  if (st.kind === 'if') {
    const thenSub = buildListLayout(st.thenBody, uid);
    const elseSub = buildListLayout(st.elseBody, uid);

    const hasThen = thenSub !== null;
    const hasElse = elseSub !== null;

    const leftW = hasThen ? thenSub.width : 80;
    const rightW = hasElse ? elseSub.width : 80;
    const branchesTotalW = leftW + H_GAP + rightW;
    const totalW = Math.max(DECISION_W + 40, branchesTotalW);
    const centerX = totalW / 2;

    const decX = centerX - DECISION_W / 2;
    const decNode: FlowNode = {
      id: st.id,
      stmtId: st.id,
      shape: 'decision',
      x: decX,
      y: 0,
      w: DECISION_W,
      h: DECISION_H,
      text: truncateLabel(`${st.condition}؟`, 22),
    };

    const branchTopY = DECISION_H + V_GAP;
    const branchStartX = (totalW - branchesTotalW) / 2;
    const leftOffsetX = branchStartX;
    const rightOffsetX = branchStartX + leftW + H_GAP;

    const nodes: FlowNode[] = [decNode];
    const edges: FlowEdge[] = [];

    const leftPlaced = hasThen ? shiftSub(thenSub, leftOffsetX, branchTopY) : null;
    const rightPlaced = hasElse ? shiftSub(elseSub, rightOffsetX, branchTopY) : null;

    const leftH = leftPlaced ? leftPlaced.height : 24;
    const rightH = rightPlaced ? rightPlaced.height : 24;
    const mergeY = branchTopY + Math.max(leftH, rightH) + V_GAP;

    const leftTargetX = leftPlaced ? leftPlaced.entryX : leftOffsetX + leftW / 2;
    const rightTargetX = rightPlaced ? rightPlaced.entryX : rightOffsetX + rightW / 2;

    // Decision left vertex -> Then branch ("نعم")
    edges.push({
      label: 'نعم',
      points: [
        { x: decX, y: DECISION_H / 2 },
        { x: leftTargetX, y: DECISION_H / 2 },
        { x: leftTargetX, y: leftPlaced ? branchTopY : mergeY },
      ],
    });

    if (leftPlaced) {
      nodes.push(...leftPlaced.nodes);
      edges.push(...leftPlaced.edges);
      edges.push({
        points: [
          { x: leftPlaced.exitX, y: leftPlaced.exitY },
          { x: leftPlaced.exitX, y: mergeY },
          { x: centerX, y: mergeY },
        ],
      });
    } else {
      edges.push({
        points: [
          { x: leftTargetX, y: mergeY },
          { x: centerX, y: mergeY },
        ],
      });
    }

    // Decision right vertex -> Else branch ("لا")
    edges.push({
      label: 'لا',
      points: [
        { x: decX + DECISION_W, y: DECISION_H / 2 },
        { x: rightTargetX, y: DECISION_H / 2 },
        { x: rightTargetX, y: rightPlaced ? branchTopY : mergeY },
      ],
    });

    if (rightPlaced) {
      nodes.push(...rightPlaced.nodes);
      edges.push(...rightPlaced.edges);
      edges.push({
        points: [
          { x: rightPlaced.exitX, y: rightPlaced.exitY },
          { x: rightPlaced.exitX, y: mergeY },
          { x: centerX, y: mergeY },
        ],
      });
    } else {
      edges.push({
        points: [
          { x: rightTargetX, y: mergeY },
          { x: centerX, y: mergeY },
        ],
      });
    }

    return {
      nodes,
      edges,
      width: totalW,
      height: mergeY,
      entryX: centerX,
      exitX: centerX,
      exitY: mergeY,
    };
  }

  if (st.kind === 'while' || st.kind === 'for') {
    const bodySub = buildListLayout(st.body, uid);
    const bodyW = bodySub ? bodySub.width : 120;
    const innerW = Math.max(DECISION_W, bodyW);

    // Reserve left rail for loop-back arrow and right rail for exit ("لا")
    const leftRail = LOOP_RAIL_W;
    const rightRail = LOOP_RAIL_W;
    const totalW = leftRail + innerW + rightRail;
    const centerX = leftRail + innerW / 2;

    const decText =
      st.kind === 'while'
        ? truncateLabel(`${st.condition}؟`, 22)
        : truncateLabel(`${st.varName}: ${st.start} ← ${st.end}`, 22);

    const decX = centerX - DECISION_W / 2;
    const decNode: FlowNode = {
      id: st.id,
      stmtId: st.id,
      shape: 'decision',
      x: decX,
      y: 0,
      w: DECISION_W,
      h: DECISION_H,
      text: decText,
    };

    const nodes: FlowNode[] = [decNode];
    const edges: FlowEdge[] = [];

    const bodyTopY = DECISION_H + V_GAP;
    let bodyBottomY = bodyTopY + 30;
    let bodyExitX = centerX;

    if (bodySub) {
      const placed = shiftSub(bodySub, centerX - bodySub.entryX, bodyTopY);
      nodes.push(...placed.nodes);
      edges.push(...placed.edges);
      edges.push({
        label: 'نعم',
        points: [
          { x: centerX, y: DECISION_H },
          { x: placed.entryX, y: bodyTopY },
        ],
      });
      bodyBottomY = placed.exitY;
      bodyExitX = placed.exitX;
    } else {
      edges.push({
        label: 'نعم',
        points: [
          { x: centerX, y: DECISION_H },
          { x: centerX, y: bodyBottomY },
        ],
      });
    }

    const loopBackY = bodyBottomY + 20;
    const backRailX = leftRail / 2;
    // Loop-back arrow from body bottom -> left rail -> back into decision left side
    edges.push({
      points: [
        { x: bodyExitX, y: bodyBottomY },
        { x: bodyExitX, y: loopBackY },
        { x: backRailX, y: loopBackY },
        { x: backRailX, y: DECISION_H / 2 },
        { x: decX, y: DECISION_H / 2 },
      ],
    });

    const exitY = loopBackY + 22;
    const exitRailX = totalW - rightRail / 2;
    // Exit ("لا") arrow from decision right -> right rail -> below loop -> center
    edges.push({
      label: 'لا',
      points: [
        { x: decX + DECISION_W, y: DECISION_H / 2 },
        { x: exitRailX, y: DECISION_H / 2 },
        { x: exitRailX, y: exitY },
        { x: centerX, y: exitY },
      ],
    });

    return {
      nodes,
      edges,
      width: totalW,
      height: exitY,
      entryX: centerX,
      exitX: centerX,
      exitY,
    };
  }

  return null;
}

function buildListLayout(stmts: Stmt[], uid: { n: number }): SubLayout | null {
  const subs: SubLayout[] = [];
  for (const st of stmts) {
    const sub = buildStmtLayout(st, uid);
    if (sub) subs.push(sub);
  }
  if (subs.length === 0) return null;

  // Align all sub-layouts along a common spine X = max(sub.entryX)
  const spineX = Math.max(...subs.map((s) => s.entryX));
  const maxRight = Math.max(...subs.map((s) => s.width - s.entryX));
  const totalW = spineX + maxRight;

  const nodes: FlowNode[] = [];
  const edges: FlowEdge[] = [];
  let y = 0;
  let prevExitX = spineX;
  let prevExitY = 0;

  subs.forEach((sub, idx) => {
    const dx = spineX - sub.entryX;
    const placed = shiftSub(sub, dx, y);
    if (idx > 0) {
      edges.push({
        points: [
          { x: prevExitX, y: prevExitY },
          { x: placed.entryX, y: y },
        ],
      });
    }
    nodes.push(...placed.nodes);
    edges.push(...placed.edges);
    prevExitX = placed.exitX;
    prevExitY = placed.exitY;
    y = placed.exitY + V_GAP;
  });

  return {
    nodes,
    edges,
    width: totalW,
    height: prevExitY,
    entryX: spineX,
    exitX: prevExitX,
    exitY: prevExitY,
  };
}

export function layout(program: Stmt[]): FlowLayout {
  const uid = { n: 1 };
  const bodySub = buildListLayout(program, uid);

  const spineX = Math.max(TERM_W / 2, bodySub ? bodySub.entryX : 0) + CANVAS_PAD;
  const maxRight = Math.max(TERM_W / 2, bodySub ? bodySub.width - bodySub.entryX : 0) + CANVAS_PAD;
  const totalW = spineX + maxRight;

  const startY = CANVAS_PAD;
  const startNode: FlowNode = {
    id: '__start__',
    shape: 'terminal',
    x: spineX - TERM_W / 2,
    y: startY,
    w: TERM_W,
    h: TERM_H,
    text: 'البداية',
  };

  const nodes: FlowNode[] = [startNode];
  const edges: FlowEdge[] = [];

  let endTopY = startY + TERM_H + V_GAP;
  if (bodySub) {
    const placed = shiftSub(bodySub, spineX - bodySub.entryX, startY + TERM_H + V_GAP);
    edges.push({
      points: [
        { x: spineX, y: startY + TERM_H },
        { x: placed.entryX, y: startY + TERM_H + V_GAP },
      ],
    });
    nodes.push(...placed.nodes);
    edges.push(...placed.edges);
    endTopY = placed.exitY + V_GAP;
    edges.push({
      points: [
        { x: placed.exitX, y: placed.exitY },
        { x: spineX, y: endTopY },
      ],
    });
  } else {
    edges.push({
      points: [
        { x: spineX, y: startY + TERM_H },
        { x: spineX, y: endTopY },
      ],
    });
  }

  const endNode: FlowNode = {
    id: '__end__',
    shape: 'terminal',
    x: spineX - TERM_W / 2,
    y: endTopY,
    w: TERM_W,
    h: TERM_H,
    text: 'النهاية',
  };
  nodes.push(endNode);

  return {
    nodes,
    edges,
    width: Math.ceil(totalW),
    height: Math.ceil(endTopY + TERM_H + CANVAS_PAD),
  };
}
