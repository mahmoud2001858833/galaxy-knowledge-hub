/**
 * محرك الجداول الإلكترونية النقي: محلل صيغ كامل متوافق مع Excel،
 * تحويل CSV، إزاحة الصيغ عند النسخ والتعبئة، وأداة البحث عن الهدف (Goal Seek).
 * لا يعتمد على React ولا على استيرادات @/.
 */

export type SheetError = '#DIV/0!' | '#VALUE!' | '#REF!' | '#NAME?' | '#N/A' | '#CIRC!' | '#NUM!';
export type CellValue = number | string | boolean | null;

export interface CellResult {
  value: CellValue;
  error?: SheetError;
}

export interface CellRefInfo {
  col: number;
  row: number; // 0-based
  absCol: boolean;
  absRow: boolean;
}

export interface GoalSeekResult {
  found: boolean;
  variableValue: number;
  achieved: number;
  iterations: number;
  error?: string;
}

const SHEET_ERRORS = new Set<string>(['#DIV/0!', '#VALUE!', '#REF!', '#NAME?', '#N/A', '#CIRC!', '#NUM!']);

export function colToIndex(col: string): number {
  const upper = col.toUpperCase();
  let n = 0;
  for (let i = 0; i < upper.length; i++) {
    const code = upper.charCodeAt(i);
    if (code < 65 || code > 90) return -1;
    n = n * 26 + (code - 64);
  }
  return n - 1;
}

export function indexToCol(index: number): string {
  if (index < 0) return '';
  let n = index + 1;
  let out = '';
  while (n > 0) {
    const rem = (n - 1) % 26;
    out = String.fromCharCode(65 + rem) + out;
    n = Math.floor((n - 1) / 26);
  }
  return out;
}

const CELL_REF_RE = /^(\$?)([A-Za-z]{1,3})(\$?)([1-9][0-9]*)$/;

export function parseCellRef(ref: string): CellRefInfo | null {
  const m = CELL_REF_RE.exec(ref.trim());
  if (!m) return null;
  const col = colToIndex(m[2]);
  const row = parseInt(m[4], 10) - 1;
  if (col < 0 || row < 0 || row > 1_048_575 || col > 16_383) return null;
  return { col, row, absCol: m[1] === '$', absRow: m[3] === '$' };
}

export function formatCellRef(row: number, col: number, absCol = false, absRow = false): string {
  return `${absCol ? '$' : ''}${indexToCol(col)}${absRow ? '$' : ''}${row + 1}`;
}

export function normalizeCellId(id: string): string {
  const parsed = parseCellRef(id);
  if (!parsed) return id.trim().toUpperCase();
  return `${indexToCol(parsed.col)}${parsed.row + 1}`;
}

export function expandRangeMatrix(startRef: string, endRef: string): string[][] | null {
  const a = parseCellRef(startRef);
  const b = parseCellRef(endRef);
  if (!a || !b) return null;
  const r1 = Math.min(a.row, b.row);
  const r2 = Math.max(a.row, b.row);
  const c1 = Math.min(a.col, b.col);
  const c2 = Math.max(a.col, b.col);
  if ((r2 - r1 + 1) * (c2 - c1 + 1) > 50_000) return null;
  const matrix: string[][] = [];
  for (let r = r1; r <= r2; r++) {
    const rowArr: string[] = [];
    for (let c = c1; c <= c2; c++) {
      rowArr.push(`${indexToCol(c)}${r + 1}`);
    }
    matrix.push(rowArr);
  }
  return matrix;
}

export function expandRange(startRef: string, endRef: string): string[] {
  const m = expandRangeMatrix(startRef, endRef);
  return m ? m.flat() : [];
}

/** Normalize Arabic-Indic digits to Western ASCII digits for numeric parsing. */
function normalizeDigits(s: string): string {
  return s
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/٫/g, '.');
}

function parseNumericString(raw: string): number | null {
  const s = normalizeDigits(raw).trim();
  if (!s) return null;
  // Percentage like 15% or -3.5%
  const pctMatch = /^([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)\s*%$/i.exec(s);
  if (pctMatch) {
    const n = Number(pctMatch[1]);
    return Number.isFinite(n) ? n / 100 : null;
  }
  // Standard number or thousands-grouped number like 1,234.50
  const plainMatch = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(s);
  if (plainMatch) {
    const n = Number(s);
    return Number.isFinite(n) ? n : null;
  }
  if (/^[+-]?\d{1,3}(?:,\d{3})+(?:\.\d+)?$/.test(s)) {
    const n = Number(s.replace(/,/g, ''));
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

function parseRawLiteral(raw: string): CellResult {
  if (raw === '' || raw === undefined || raw === null) return { value: null };
  if (raw.startsWith("'")) return { value: raw.slice(1) };
  const trimmed = raw.trim();
  if (!trimmed) return { value: null };
  const upper = trimmed.toUpperCase();
  if (SHEET_ERRORS.has(upper)) return { value: null, error: upper as SheetError };
  if (upper === 'TRUE') return { value: true };
  if (upper === 'FALSE') return { value: false };
  const num = parseNumericString(trimmed);
  if (num !== null) return { value: num };
  return { value: raw };
}

/* ========================= Tokenizer ========================= */

type TokenKind =
  | 'NUMBER'
  | 'STRING'
  | 'BOOL'
  | 'ERROR'
  | 'CELL'
  | 'IDENT'
  | 'OP'
  | 'LPAREN'
  | 'RPAREN'
  | 'SEP'
  | 'COLON'
  | 'PERCENT'
  | 'EOF';

interface Token {
  kind: TokenKind;
  value: string;
}

class EvalError extends Error {
  code: SheetError;
  constructor(code: SheetError) {
    super(code);
    this.code = code;
  }
}

function tokenize(src: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  const n = src.length;

  while (i < n) {
    const ch = src[i];
    if (ch === ' ' || ch === '\t' || ch === '\r' || ch === '\n') {
      i++;
      continue;
    }

    // String literal
    if (ch === '"') {
      let s = '';
      i++;
      let closed = false;
      while (i < n) {
        if (src[i] === '"') {
          if (src[i + 1] === '"') {
            s += '"';
            i += 2;
          } else {
            i++;
            closed = true;
            break;
          }
        } else {
          s += src[i++];
        }
      }
      if (!closed) throw new EvalError('#VALUE!');
      tokens.push({ kind: 'STRING', value: s });
      continue;
    }

    // Error literal e.g. #DIV/0!, #N/A, #REF!
    if (ch === '#') {
      let end = i + 1;
      while (end < n && /[A-Za-z0-9/!?]/.test(src[end])) end++;
      const errTok = src.slice(i, end).toUpperCase();
      if (SHEET_ERRORS.has(errTok)) {
        tokens.push({ kind: 'ERROR', value: errTok });
        i = end;
        continue;
      }
      throw new EvalError('#NAME?');
    }

    // Number literal
    if ((ch >= '0' && ch <= '9') || (ch === '.' && i + 1 < n && src[i + 1] >= '0' && src[i + 1] <= '9')) {
      let end = i;
      while (end < n && src[end] >= '0' && src[end] <= '9') end++;
      if (end < n && src[end] === '.') {
        end++;
        while (end < n && src[end] >= '0' && src[end] <= '9') end++;
      }
      if (end < n && (src[end] === 'e' || src[end] === 'E')) {
        let eEnd = end + 1;
        if (eEnd < n && (src[eEnd] === '+' || src[eEnd] === '-')) eEnd++;
        const digitsStart = eEnd;
        while (eEnd < n && src[eEnd] >= '0' && src[eEnd] <= '9') eEnd++;
        if (eEnd > digitsStart) end = eEnd;
      }
      tokens.push({ kind: 'NUMBER', value: src.slice(i, end) });
      i = end;
      continue;
    }

    // Cell reference or identifier
    if (ch === '$' || /[A-Za-z_]/.test(ch)) {
      let end = i;
      while (end < n && /[A-Za-z0-9_.$]/.test(src[end])) end++;
      const word = src.slice(i, end);
      // Peek next non-space char to see if it's a function call
      let peek = end;
      while (peek < n && src[peek] === ' ') peek++;
      const isCall = src[peek] === '(';

      if (!isCall) {
        const up = word.toUpperCase();
        if (up === 'TRUE' || up === 'FALSE') {
          tokens.push({ kind: 'BOOL', value: up });
          i = end;
          continue;
        }
        if (CELL_REF_RE.test(word)) {
          tokens.push({ kind: 'CELL', value: word.toUpperCase() });
          i = end;
          continue;
        }
      }
      if (word.includes('$')) throw new EvalError('#NAME?');
      tokens.push({ kind: 'IDENT', value: word.toUpperCase() });
      i = end;
      continue;
    }

    // Two-character operators
    const two = src.slice(i, i + 2);
    if (two === '<>' || two === '<=' || two === '>=') {
      tokens.push({ kind: 'OP', value: two });
      i += 2;
      continue;
    }

    // Single-character punctuation & operators
    if ('+-*/^&=<>'.includes(ch)) {
      tokens.push({ kind: 'OP', value: ch });
      i++;
      continue;
    }
    if (ch === '(') { tokens.push({ kind: 'LPAREN', value: ch }); i++; continue; }
    if (ch === ')') { tokens.push({ kind: 'RPAREN', value: ch }); i++; continue; }
    if (ch === ',' || ch === ';') { tokens.push({ kind: 'SEP', value: ch }); i++; continue; }
    if (ch === ':') { tokens.push({ kind: 'COLON', value: ch }); i++; continue; }
    if (ch === '%') { tokens.push({ kind: 'PERCENT', value: ch }); i++; continue; }

    throw new EvalError('#VALUE!');
  }

  tokens.push({ kind: 'EOF', value: '' });
  return tokens;
}

/* ========================= AST & Recursive-Descent Parser ========================= */

type AstNode =
  | { type: 'number'; value: number }
  | { type: 'string'; value: string }
  | { type: 'bool'; value: boolean }
  | { type: 'error'; code: SheetError }
  | { type: 'cell'; ref: string }
  | { type: 'range'; start: string; end: string }
  | { type: 'unary'; op: '+' | '-'; expr: AstNode }
  | { type: 'percent'; expr: AstNode }
  | { type: 'binary'; op: string; left: AstNode; right: AstNode }
  | { type: 'call'; name: string; args: AstNode[] };

class Parser {
  private tokens: Token[];
  private pos = 0;

  constructor(tokens: Token[]) {
    this.tokens = tokens;
  }

  private cur(): Token {
    return this.tokens[this.pos];
  }

  private advance(): Token {
    return this.tokens[this.pos++];
  }

  parse(): AstNode {
    const node = this.parseComparison();
    if (this.cur().kind !== 'EOF') throw new EvalError('#VALUE!');
    return node;
  }

  private parseComparison(): AstNode {
    let left = this.parseConcat();
    while (this.cur().kind === 'OP' && ['=', '<>', '<', '>', '<=', '>='].includes(this.cur().value)) {
      const op = this.advance().value;
      const right = this.parseConcat();
      left = { type: 'binary', op, left, right };
    }
    return left;
  }

  private parseConcat(): AstNode {
    let left = this.parseAddSub();
    while (this.cur().kind === 'OP' && this.cur().value === '&') {
      this.advance();
      const right = this.parseAddSub();
      left = { type: 'binary', op: '&', left, right };
    }
    return left;
  }

  private parseAddSub(): AstNode {
    let left = this.parseMulDiv();
    while (this.cur().kind === 'OP' && (this.cur().value === '+' || this.cur().value === '-')) {
      const op = this.advance().value;
      const right = this.parseMulDiv();
      left = { type: 'binary', op, left, right };
    }
    return left;
  }

  private parseMulDiv(): AstNode {
    let left = this.parsePower();
    while (this.cur().kind === 'OP' && (this.cur().value === '*' || this.cur().value === '/')) {
      const op = this.advance().value;
      const right = this.parsePower();
      left = { type: 'binary', op, left, right };
    }
    return left;
  }

  // Excel rule: unary +/- binds tighter than ^ so -2^2 === 4
  private parsePower(): AstNode {
    let left = this.parseUnary();
    while (this.cur().kind === 'OP' && this.cur().value === '^') {
      this.advance();
      const right = this.parseUnary();
      left = { type: 'binary', op: '^', left, right };
    }
    return left;
  }

  private parseUnary(): AstNode {
    if (this.cur().kind === 'OP' && (this.cur().value === '+' || this.cur().value === '-')) {
      const op = this.advance().value as '+' | '-';
      const expr = this.parseUnary();
      return { type: 'unary', op, expr };
    }
    return this.parsePercent();
  }

  private parsePercent(): AstNode {
    let node = this.parseRange();
    while (this.cur().kind === 'PERCENT') {
      this.advance();
      node = { type: 'percent', expr: node };
    }
    return node;
  }

  private parseRange(): AstNode {
    const left = this.parsePrimary();
    if (this.cur().kind === 'COLON') {
      this.advance();
      const right = this.parsePrimary();
      if (left.type !== 'cell' || right.type !== 'cell') throw new EvalError('#REF!');
      return { type: 'range', start: left.ref, end: right.ref };
    }
    return left;
  }

  private parsePrimary(): AstNode {
    const tok = this.cur();
    if (tok.kind === 'NUMBER') {
      this.advance();
      const val = Number(tok.value);
      if (!Number.isFinite(val)) throw new EvalError('#NUM!');
      return { type: 'number', value: val };
    }
    if (tok.kind === 'STRING') {
      this.advance();
      return { type: 'string', value: tok.value };
    }
    if (tok.kind === 'BOOL') {
      this.advance();
      return { type: 'bool', value: tok.value === 'TRUE' };
    }
    if (tok.kind === 'ERROR') {
      this.advance();
      return { type: 'error', code: tok.value as SheetError };
    }
    if (tok.kind === 'CELL') {
      this.advance();
      return { type: 'cell', ref: tok.value };
    }
    if (tok.kind === 'IDENT') {
      const name = this.advance().value;
      if (this.cur().kind !== 'LPAREN') {
        throw new EvalError('#NAME?');
      }
      this.advance(); // '('
      const args: AstNode[] = [];
      if (this.cur().kind !== 'RPAREN') {
        args.push(this.parseComparison());
        while (this.cur().kind === 'SEP') {
          this.advance();
          args.push(this.parseComparison());
        }
      }
      if (this.cur().kind !== 'RPAREN') throw new EvalError('#VALUE!');
      this.advance(); // ')'
      return { type: 'call', name, args };
    }
    if (tok.kind === 'LPAREN') {
      this.advance();
      const inner = this.parseComparison();
      if (this.cur().kind !== 'RPAREN') throw new EvalError('#VALUE!');
      this.advance();
      return inner;
    }
    throw new EvalError('#VALUE!');
  }
}

/* ========================= Evaluation Helpers ========================= */

function toNumber(v: CellValue): number {
  if (v === null) return 0;
  if (typeof v === 'number') return v;
  if (typeof v === 'boolean') return v ? 1 : 0;
  const parsed = parseNumericString(v);
  if (parsed === null) throw new EvalError('#VALUE!');
  return parsed;
}

function toBool(v: CellValue): boolean {
  if (v === null) return false;
  if (typeof v === 'boolean') return v;
  if (typeof v === 'number') return v !== 0;
  const up = v.trim().toUpperCase();
  if (up === 'TRUE') return true;
  if (up === 'FALSE') return false;
  throw new EvalError('#VALUE!');
}

function toStr(v: CellValue): string {
  if (v === null) return '';
  if (typeof v === 'boolean') return v ? 'TRUE' : 'FALSE';
  if (typeof v === 'number') return Object.is(v, -0) ? '0' : String(v);
  return v;
}

function typeRank(v: CellValue): number {
  if (typeof v === 'number') return 1;
  if (typeof v === 'string') return 2;
  if (typeof v === 'boolean') return 3;
  return 0;
}

function compareValues(a: CellValue, b: CellValue): number {
  let x = a;
  let y = b;
  if (x === null && y === null) return 0;
  if (x === null) {
    if (typeof y === 'number') x = 0;
    else if (typeof y === 'string') x = '';
    else if (typeof y === 'boolean') x = false;
  } else if (y === null) {
    if (typeof x === 'number') y = 0;
    else if (typeof x === 'string') y = '';
    else if (typeof x === 'boolean') y = false;
  }
  const rx = typeRank(x);
  const ry = typeRank(y);
  if (rx !== ry) return rx - ry;
  if (typeof x === 'number' && typeof y === 'number') {
    if (Math.abs(x - y) < 1e-12) return 0;
    return x < y ? -1 : 1;
  }
  if (typeof x === 'string' && typeof y === 'string') {
    const lx = x.toLowerCase();
    const ly = y.toLowerCase();
    return lx < ly ? -1 : lx > ly ? 1 : 0;
  }
  if (typeof x === 'boolean' && typeof y === 'boolean') {
    return Number(x) - Number(y);
  }
  return 0;
}

function wildcardToRegex(pattern: string): RegExp {
  let out = '^';
  for (let i = 0; i < pattern.length; i++) {
    const ch = pattern[i];
    if (ch === '~' && i + 1 < pattern.length) {
      out += pattern[++i].replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    } else if (ch === '*') {
      out += '.*';
    } else if (ch === '?') {
      out += '.';
    } else {
      out += ch.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }
  }
  out += '$';
  return new RegExp(out, 'i');
}

function matchesTextWildcard(val: string, pattern: string): boolean {
  if (pattern.includes('*') || pattern.includes('?') || pattern.includes('~')) {
    return wildcardToRegex(pattern).test(val);
  }
  return val.toLowerCase() === pattern.toLowerCase();
}

function matchesCriteria(cellVal: CellValue, criteria: CellValue): boolean {
  if (criteria === null) return cellVal === null || cellVal === '';
  if (typeof criteria === 'number') {
    if (typeof cellVal === 'number') return Math.abs(cellVal - criteria) < 1e-12;
    if (typeof cellVal === 'string') {
      const n = parseNumericString(cellVal);
      return n !== null && Math.abs(n - criteria) < 1e-12;
    }
    return false;
  }
  if (typeof criteria === 'boolean') {
    return typeof cellVal === 'boolean' && cellVal === criteria;
  }

  const raw = criteria;
  const opMatch = /^(>=|<=|<>|>|<|=)(.*)$/.exec(raw);
  if (opMatch) {
    const op = opMatch[1];
    const rest = opMatch[2];
    if (rest === '') {
      if (op === '=') return cellVal === null || cellVal === '';
      if (op === '<>') return cellVal !== null && cellVal !== '';
    }
    const numTarget = parseNumericString(rest);
    if (numTarget !== null) {
      if (typeof cellVal !== 'number') {
        return op === '<>';
      }
      switch (op) {
        case '=': return Math.abs(cellVal - numTarget) < 1e-12;
        case '<>': return Math.abs(cellVal - numTarget) >= 1e-12;
        case '>': return cellVal > numTarget;
        case '<': return cellVal < numTarget;
        case '>=': return cellVal >= numTarget;
        case '<=': return cellVal <= numTarget;
      }
    }
    const upperRest = rest.toUpperCase();
    if (upperRest === 'TRUE' || upperRest === 'FALSE') {
      const targetBool = upperRest === 'TRUE';
      if (typeof cellVal !== 'boolean') return op === '<>';
      if (op === '=') return cellVal === targetBool;
      if (op === '<>') return cellVal !== targetBool;
      const cmp = Number(cellVal) - Number(targetBool);
      if (op === '>') return cmp > 0;
      if (op === '<') return cmp < 0;
      if (op === '>=') return cmp >= 0;
      if (op === '<=') return cmp <= 0;
    }
    // Text comparison with operator
    const cellStr = cellVal === null ? '' : typeof cellVal === 'string' ? cellVal : null;
    if (cellStr === null) return op === '<>';
    if (op === '=') return matchesTextWildcard(cellStr, rest);
    if (op === '<>') return !matchesTextWildcard(cellStr, rest);
    const cmp = cellStr.toLowerCase().localeCompare(rest.toLowerCase());
    if (op === '>') return cmp > 0;
    if (op === '<') return cmp < 0;
    if (op === '>=') return cmp >= 0;
    if (op === '<=') return cmp <= 0;
  }

  // No explicit operator: numeric string or text wildcard
  const numTarget = parseNumericString(raw);
  if (numTarget !== null && typeof cellVal === 'number') {
    return Math.abs(cellVal - numTarget) < 1e-12;
  }
  if (typeof cellVal === 'string') return matchesTextWildcard(cellVal, raw);
  if (cellVal === null) return raw === '';
  return false;
}

function roundWithMode(x: number, digits: number, mode: 'nearest' | 'up' | 'down'): number {
  const d = Math.trunc(digits);
  const factor = Math.pow(10, Math.abs(d));
  const scaled = d >= 0 ? x * factor : x / factor;
  let res: number;
  if (mode === 'nearest') {
    res = Math.sign(scaled) * Math.round(Math.abs(scaled) + 1e-12);
  } else if (mode === 'up') {
    res = Math.sign(scaled) * Math.ceil(Math.abs(scaled) - 1e-12);
  } else {
    res = Math.trunc(scaled + Math.sign(scaled) * 1e-12);
  }
  const out = d >= 0 ? res / factor : res * factor;
  return Object.is(out, -0) ? 0 : out;
}

/* ========================= Main Evaluator ========================= */

export function evaluate(cells: Record<string, string>): Record<string, CellResult> {
  const normalizedRaw = new Map<string, string>();
  for (const [k, v] of Object.entries(cells)) {
    normalizedRaw.set(normalizeCellId(k), v);
  }

  const memo = new Map<string, CellResult>();
  const visiting = new Set<string>();
  const astCache = new Map<string, AstNode | SheetError>();

  function getAst(rawFormula: string): AstNode {
    const cached = astCache.get(rawFormula);
    if (cached) {
      if (typeof cached === 'string') throw new EvalError(cached);
      return cached;
    }
    try {
      const tokens = tokenize(rawFormula.slice(1));
      const ast = new Parser(tokens).parse();
      astCache.set(rawFormula, ast);
      return ast;
    } catch (e) {
      const code = e instanceof EvalError ? e.code : '#VALUE!';
      astCache.set(rawFormula, code);
      throw new EvalError(code);
    }
  }

  function evalCell(cellId: string): CellResult {
    const id = normalizeCellId(cellId);
    const done = memo.get(id);
    if (done) return done;
    if (visiting.has(id)) {
      return { value: null, error: '#CIRC!' };
    }

    const raw = normalizedRaw.get(id);
    if (raw === undefined || raw === '') {
      const empty: CellResult = { value: null };
      memo.set(id, empty);
      return empty;
    }

    if (!raw.trim().startsWith('=')) {
      const lit = parseRawLiteral(raw);
      memo.set(id, lit);
      return lit;
    }

    visiting.add(id);
    let result: CellResult;
    try {
      const ast = getAst(raw.trim());
      const val = evalScalar(ast);
      result = { value: val };
    } catch (e) {
      const code = e instanceof EvalError ? e.code : '#VALUE!';
      result = { value: null, error: code };
    } finally {
      visiting.delete(id);
    }
    memo.set(id, result);
    return result;
  }

  function evalRangeValues(node: AstNode): CellResult[][] {
    if (node.type === 'range') {
      const mat = expandRangeMatrix(node.start, node.end);
      if (!mat) throw new EvalError('#REF!');
      return mat.map((row) => row.map((id) => evalCell(id)));
    }
    if (node.type === 'cell') {
      return [[evalCell(node.ref)]];
    }
    throw new EvalError('#VALUE!');
  }

  function collectNumbers(args: AstNode[], coerceScalars = true): number[] {
    const nums: number[] = [];
    for (const arg of args) {
      if (arg.type === 'range') {
        const mat = evalRangeValues(arg);
        for (const row of mat) {
          for (const c of row) {
            if (c.error) throw new EvalError(c.error);
            if (typeof c.value === 'number') nums.push(c.value);
          }
        }
      } else if (arg.type === 'cell') {
        const c = evalCell(arg.ref);
        if (c.error) throw new EvalError(c.error);
        if (typeof c.value === 'number') nums.push(c.value);
      } else {
        const v = evalScalar(arg);
        if (typeof v === 'number') {
          nums.push(v);
        } else if (coerceScalars && v !== null) {
          nums.push(toNumber(v));
        }
      }
    }
    return nums;
  }

  function evalScalar(node: AstNode): CellValue {
    switch (node.type) {
      case 'number': return node.value;
      case 'string': return node.value;
      case 'bool': return node.value;
      case 'error': throw new EvalError(node.code);
      case 'cell': {
        const res = evalCell(node.ref);
        if (res.error) throw new EvalError(res.error);
        return res.value;
      }
      case 'range':
        throw new EvalError('#VALUE!');
      case 'unary': {
        const v = toNumber(evalScalar(node.expr));
        const res = node.op === '-' ? -v : v;
        return Object.is(res, -0) ? 0 : res;
      }
      case 'percent': {
        const v = toNumber(evalScalar(node.expr));
        return v / 100;
      }
      case 'binary': {
        const l = evalScalar(node.left);
        const r = evalScalar(node.right);
        switch (node.op) {
          case '&':
            return toStr(l) + toStr(r);
          case '=': return compareValues(l, r) === 0;
          case '<>': return compareValues(l, r) !== 0;
          case '<': return compareValues(l, r) < 0;
          case '>': return compareValues(l, r) > 0;
          case '<=': return compareValues(l, r) <= 0;
          case '>=': return compareValues(l, r) >= 0;
          case '+': return toNumber(l) + toNumber(r);
          case '-': return toNumber(l) - toNumber(r);
          case '*': return toNumber(l) * toNumber(r);
          case '/': {
            const denom = toNumber(r);
            if (denom === 0) throw new EvalError('#DIV/0!');
            return toNumber(l) / denom;
          }
          case '^': {
            const res = Math.pow(toNumber(l), toNumber(r));
            if (!Number.isFinite(res)) throw new EvalError('#NUM!');
            return res;
          }
          default:
            throw new EvalError('#VALUE!');
        }
      }
      case 'call':
        return evalCall(node.name, node.args);
    }
  }

  function assertArity(args: AstNode[], min: number, max = Infinity) {
    if (args.length < min || args.length > max) throw new EvalError('#VALUE!');
  }

  function evalCall(name: string, args: AstNode[]): CellValue {
    switch (name) {
      case 'SUM': {
        assertArity(args, 1);
        return collectNumbers(args).reduce((acc, x) => acc + x, 0);
      }
      case 'AVERAGE': {
        assertArity(args, 1);
        const nums = collectNumbers(args);
        if (nums.length === 0) throw new EvalError('#DIV/0!');
        return nums.reduce((acc, x) => acc + x, 0) / nums.length;
      }
      case 'MIN': {
        assertArity(args, 1);
        const nums = collectNumbers(args);
        return nums.length === 0 ? 0 : Math.min(...nums);
      }
      case 'MAX': {
        assertArity(args, 1);
        const nums = collectNumbers(args);
        return nums.length === 0 ? 0 : Math.max(...nums);
      }
      case 'COUNT': {
        assertArity(args, 1);
        let count = 0;
        for (const arg of args) {
          if (arg.type === 'range') {
            for (const row of evalRangeValues(arg)) {
              for (const c of row) {
                if (!c.error && typeof c.value === 'number') count++;
              }
            }
          } else if (arg.type === 'cell') {
            const c = evalCell(arg.ref);
            if (!c.error && typeof c.value === 'number') count++;
          } else {
            try {
              const v = evalScalar(arg);
              if (typeof v === 'number' || typeof v === 'boolean') count++;
              else if (typeof v === 'string' && parseNumericString(v) !== null) count++;
            } catch {
              // COUNT ignores direct errors/non-numbers
            }
          }
        }
        return count;
      }
      case 'COUNTA': {
        assertArity(args, 1);
        let count = 0;
        for (const arg of args) {
          if (arg.type === 'range') {
            for (const row of evalRangeValues(arg)) {
              for (const c of row) {
                if (c.error || c.value !== null) count++;
              }
            }
          } else if (arg.type === 'cell') {
            const c = evalCell(arg.ref);
            if (c.error || c.value !== null) count++;
          } else {
            const v = evalScalar(arg);
            if (v !== null) count++;
          }
        }
        return count;
      }
      case 'COUNTBLANK': {
        assertArity(args, 1, 1);
        const mat = evalRangeValues(args[0]);
        let count = 0;
        for (const row of mat) {
          for (const c of row) {
            if (!c.error && (c.value === null || c.value === '')) count++;
          }
        }
        return count;
      }
      case 'IF': {
        assertArity(args, 2, 3);
        const cond = toBool(evalScalar(args[0]));
        if (cond) return evalScalar(args[1]);
        return args.length === 3 ? evalScalar(args[2]) : false;
      }
      case 'IFS': {
        assertArity(args, 2);
        if (args.length % 2 !== 0) throw new EvalError('#VALUE!');
        for (let i = 0; i < args.length; i += 2) {
          if (toBool(evalScalar(args[i]))) {
            return evalScalar(args[i + 1]);
          }
        }
        throw new EvalError('#N/A');
      }
      case 'AND':
      case 'OR': {
        assertArity(args, 1);
        const bools: boolean[] = [];
        for (const arg of args) {
          if (arg.type === 'range') {
            for (const row of evalRangeValues(arg)) {
              for (const c of row) {
                if (c.error) throw new EvalError(c.error);
                if (typeof c.value === 'boolean') bools.push(c.value);
                else if (typeof c.value === 'number') bools.push(c.value !== 0);
              }
            }
          } else {
            bools.push(toBool(evalScalar(arg)));
          }
        }
        if (bools.length === 0) throw new EvalError('#VALUE!');
        return name === 'AND' ? bools.every(Boolean) : bools.some(Boolean);
      }
      case 'NOT': {
        assertArity(args, 1, 1);
        return !toBool(evalScalar(args[0]));
      }
      case 'IFERROR': {
        assertArity(args, 2, 2);
        try {
          return evalScalar(args[0]);
        } catch (e) {
          if (e instanceof EvalError && e.code === '#CIRC!') throw e;
          return evalScalar(args[1]);
        }
      }
      case 'ROUND': {
        assertArity(args, 2, 2);
        return roundWithMode(toNumber(evalScalar(args[0])), toNumber(evalScalar(args[1])), 'nearest');
      }
      case 'ROUNDUP': {
        assertArity(args, 2, 2);
        return roundWithMode(toNumber(evalScalar(args[0])), toNumber(evalScalar(args[1])), 'up');
      }
      case 'ROUNDDOWN': {
        assertArity(args, 2, 2);
        return roundWithMode(toNumber(evalScalar(args[0])), toNumber(evalScalar(args[1])), 'down');
      }
      case 'INT': {
        assertArity(args, 1, 1);
        return Math.floor(toNumber(evalScalar(args[0])));
      }
      case 'ABS': {
        assertArity(args, 1, 1);
        return Math.abs(toNumber(evalScalar(args[0])));
      }
      case 'SQRT': {
        assertArity(args, 1, 1);
        const x = toNumber(evalScalar(args[0]));
        if (x < 0) throw new EvalError('#NUM!');
        return Math.sqrt(x);
      }
      case 'POWER': {
        assertArity(args, 2, 2);
        const res = Math.pow(toNumber(evalScalar(args[0])), toNumber(evalScalar(args[1])));
        if (!Number.isFinite(res)) throw new EvalError('#NUM!');
        return res;
      }
      case 'MOD': {
        assertArity(args, 2, 2);
        const num = toNumber(evalScalar(args[0]));
        const div = toNumber(evalScalar(args[1]));
        if (div === 0) throw new EvalError('#DIV/0!');
        return num - div * Math.floor(num / div);
      }
      case 'MEDIAN': {
        assertArity(args, 1);
        const nums = collectNumbers(args).sort((a, b) => a - b);
        if (nums.length === 0) throw new EvalError('#NUM!');
        const mid = Math.floor(nums.length / 2);
        return nums.length % 2 === 1 ? nums[mid] : (nums[mid - 1] + nums[mid]) / 2;
      }
      case 'MODE': {
        assertArity(args, 1);
        const nums = collectNumbers(args);
        const counts = new Map<number, number>();
        let bestVal: number | null = null;
        let bestCount = 1;
        for (const x of nums) {
          const c = (counts.get(x) ?? 0) + 1;
          counts.set(x, c);
        }
        for (const x of nums) {
          const c = counts.get(x) ?? 0;
          if (c > bestCount) {
            bestCount = c;
            bestVal = x;
          }
        }
        if (bestVal === null) throw new EvalError('#N/A');
        return bestVal;
      }
      case 'STDEV': {
        assertArity(args, 1);
        const nums = collectNumbers(args);
        if (nums.length < 2) throw new EvalError('#DIV/0!');
        const mean = nums.reduce((a, b) => a + b, 0) / nums.length;
        const sq = nums.reduce((a, x) => a + (x - mean) * (x - mean), 0);
        return Math.sqrt(sq / (nums.length - 1));
      }
      case 'RANK': {
        assertArity(args, 2, 3);
        const num = toNumber(evalScalar(args[0]));
        const mat = evalRangeValues(args[1]);
        const asc = args.length === 3 ? toNumber(evalScalar(args[2])) !== 0 : false;
        const nums: number[] = [];
        for (const row of mat) {
          for (const c of row) {
            if (c.error) throw new EvalError(c.error);
            if (typeof c.value === 'number') nums.push(c.value);
          }
        }
        const found = nums.some((x) => Math.abs(x - num) < 1e-12);
        if (!found) throw new EvalError('#N/A');
        let better = 0;
        for (const x of nums) {
          if (asc ? x < num - 1e-12 : x > num + 1e-12) better++;
        }
        return better + 1;
      }
      case 'COUNTIF': {
        assertArity(args, 2, 2);
        const mat = evalRangeValues(args[0]);
        const crit = evalScalar(args[1]);
        let count = 0;
        for (const row of mat) {
          for (const c of row) {
            if (!c.error && matchesCriteria(c.value, crit)) count++;
          }
        }
        return count;
      }
      case 'SUMIF':
      case 'AVERAGEIF': {
        assertArity(args, 2, 3);
        const critMat = evalRangeValues(args[0]);
        const crit = evalScalar(args[1]);
        const sumMat = args.length === 3 ? evalRangeValues(args[2]) : critMat;
        let total = 0;
        let count = 0;
        for (let r = 0; r < critMat.length; r++) {
          for (let c = 0; c < critMat[r].length; c++) {
            const cell = critMat[r][c];
            if (!cell.error && matchesCriteria(cell.value, crit)) {
              const targetCell = sumMat[r]?.[c];
              if (targetCell && !targetCell.error && typeof targetCell.value === 'number') {
                total += targetCell.value;
                count++;
              }
            }
          }
        }
        if (name === 'AVERAGEIF') {
          if (count === 0) throw new EvalError('#DIV/0!');
          return total / count;
        }
        return total;
      }
      case 'VLOOKUP': {
        assertArity(args, 3, 4);
        const lookup = evalScalar(args[0]);
        const mat = evalRangeValues(args[1]);
        const colIdx = Math.trunc(toNumber(evalScalar(args[2])));
        const approx = args.length === 4 ? toBool(evalScalar(args[3])) : true;
        if (colIdx < 1) throw new EvalError('#VALUE!');
        if (mat.length === 0 || colIdx > mat[0].length) throw new EvalError('#REF!');

        if (!approx) {
          for (let r = 0; r < mat.length; r++) {
            const k = mat[r][0];
            if (k.error) continue;
            const matched =
              typeof lookup === 'string' && typeof k.value === 'string'
                ? matchesTextWildcard(k.value, lookup)
                : compareValues(k.value, lookup) === 0;
            if (matched) {
              const target = mat[r][colIdx - 1];
              if (target.error) throw new EvalError(target.error);
              return target.value === null ? 0 : target.value;
            }
          }
          throw new EvalError('#N/A');
        }
        // Approximate match (ascending first column)
        let bestRow = -1;
        for (let r = 0; r < mat.length; r++) {
          const k = mat[r][0];
          if (k.error || k.value === null) continue;
          if (typeRank(k.value) !== typeRank(lookup)) continue;
          const cmp = compareValues(k.value, lookup);
          if (cmp <= 0) bestRow = r;
          else break;
        }
        if (bestRow < 0) throw new EvalError('#N/A');
        const target = mat[bestRow][colIdx - 1];
        if (target.error) throw new EvalError(target.error);
        return target.value === null ? 0 : target.value;
      }
      case 'HLOOKUP': {
        assertArity(args, 3, 4);
        const lookup = evalScalar(args[0]);
        const mat = evalRangeValues(args[1]);
        const rowIdx = Math.trunc(toNumber(evalScalar(args[2])));
        const approx = args.length === 4 ? toBool(evalScalar(args[3])) : true;
        if (rowIdx < 1) throw new EvalError('#VALUE!');
        if (mat.length === 0 || rowIdx > mat.length) throw new EvalError('#REF!');

        const cols = mat[0].length;
        if (!approx) {
          for (let c = 0; c < cols; c++) {
            const k = mat[0][c];
            if (k.error) continue;
            const matched =
              typeof lookup === 'string' && typeof k.value === 'string'
                ? matchesTextWildcard(k.value, lookup)
                : compareValues(k.value, lookup) === 0;
            if (matched) {
              const target = mat[rowIdx - 1][c];
              if (target.error) throw new EvalError(target.error);
              return target.value === null ? 0 : target.value;
            }
          }
          throw new EvalError('#N/A');
        }
        let bestCol = -1;
        for (let c = 0; c < cols; c++) {
          const k = mat[0][c];
          if (k.error || k.value === null) continue;
          if (typeRank(k.value) !== typeRank(lookup)) continue;
          const cmp = compareValues(k.value, lookup);
          if (cmp <= 0) bestCol = c;
          else break;
        }
        if (bestCol < 0) throw new EvalError('#N/A');
        const target = mat[rowIdx - 1][bestCol];
        if (target.error) throw new EvalError(target.error);
        return target.value === null ? 0 : target.value;
      }
      case 'INDEX': {
        assertArity(args, 2, 3);
        const mat = evalRangeValues(args[0]);
        const rows = mat.length;
        const cols = mat[0]?.length ?? 0;
        const rArg = Math.trunc(toNumber(evalScalar(args[1])));
        const cArg = args.length === 3 ? Math.trunc(toNumber(evalScalar(args[2]))) : undefined;
        let r = rArg;
        let c = cArg ?? 1;
        if (cArg === undefined && rows === 1 && cols > 1) {
          r = 1;
          c = rArg;
        }
        if (r < 1 || r > rows || c < 1 || c > cols) throw new EvalError('#REF!');
        const cell = mat[r - 1][c - 1];
        if (cell.error) throw new EvalError(cell.error);
        return cell.value === null ? 0 : cell.value;
      }
      case 'MATCH': {
        assertArity(args, 2, 3);
        const lookup = evalScalar(args[0]);
        const mat = evalRangeValues(args[1]);
        const matchType = args.length === 3 ? Math.trunc(toNumber(evalScalar(args[2]))) : 1;
        if (mat.length > 1 && mat[0].length > 1) throw new EvalError('#N/A');
        const vec = mat.length === 1 ? mat[0] : mat.map((row) => row[0]);

        if (matchType === 0) {
          for (let i = 0; i < vec.length; i++) {
            const k = vec[i];
            if (k.error) continue;
            const matched =
              typeof lookup === 'string' && typeof k.value === 'string'
                ? matchesTextWildcard(k.value, lookup)
                : compareValues(k.value, lookup) === 0;
            if (matched) return i + 1;
          }
          throw new EvalError('#N/A');
        }
        if (matchType > 0) {
          let best = -1;
          for (let i = 0; i < vec.length; i++) {
            const k = vec[i];
            if (k.error || k.value === null) continue;
            if (typeRank(k.value) !== typeRank(lookup)) continue;
            if (compareValues(k.value, lookup) <= 0) best = i;
            else break;
          }
          if (best < 0) throw new EvalError('#N/A');
          return best + 1;
        }
        // matchType < 0: smallest >= lookup (descending list)
        let best = -1;
        for (let i = 0; i < vec.length; i++) {
          const k = vec[i];
          if (k.error || k.value === null) continue;
          if (typeRank(k.value) !== typeRank(lookup)) continue;
          if (compareValues(k.value, lookup) >= 0) best = i;
          else break;
        }
        if (best < 0) throw new EvalError('#N/A');
        return best + 1;
      }
      case 'CONCAT': {
        assertArity(args, 1);
        let out = '';
        for (const arg of args) {
          if (arg.type === 'range') {
            for (const row of evalRangeValues(arg)) {
              for (const c of row) {
                if (c.error) throw new EvalError(c.error);
                out += toStr(c.value);
              }
            }
          } else {
            out += toStr(evalScalar(arg));
          }
        }
        return out;
      }
      case 'LEFT': {
        assertArity(args, 1, 2);
        const s = toStr(evalScalar(args[0]));
        const count = args.length === 2 ? Math.trunc(toNumber(evalScalar(args[1]))) : 1;
        if (count < 0) throw new EvalError('#VALUE!');
        return s.slice(0, count);
      }
      case 'RIGHT': {
        assertArity(args, 1, 2);
        const s = toStr(evalScalar(args[0]));
        const count = args.length === 2 ? Math.trunc(toNumber(evalScalar(args[1]))) : 1;
        if (count < 0) throw new EvalError('#VALUE!');
        return count === 0 ? '' : s.slice(-count);
      }
      case 'MID': {
        assertArity(args, 3, 3);
        const s = toStr(evalScalar(args[0]));
        const start = Math.trunc(toNumber(evalScalar(args[1])));
        const count = Math.trunc(toNumber(evalScalar(args[2])));
        if (start < 1 || count < 0) throw new EvalError('#VALUE!');
        return s.slice(start - 1, start - 1 + count);
      }
      case 'LEN': {
        assertArity(args, 1, 1);
        return toStr(evalScalar(args[0])).length;
      }
      case 'UPPER': {
        assertArity(args, 1, 1);
        return toStr(evalScalar(args[0])).toUpperCase();
      }
      case 'LOWER': {
        assertArity(args, 1, 1);
        return toStr(evalScalar(args[0])).toLowerCase();
      }
      case 'TRIM': {
        assertArity(args, 1, 1);
        return toStr(evalScalar(args[0])).trim().replace(/ {2,}/g, ' ');
      }
      case 'PROPER': {
        assertArity(args, 1, 1);
        const s = toStr(evalScalar(args[0])).toLowerCase();
        return s.replace(/(^|[^a-zA-Z])([a-zA-Z])/g, (_, sep: string, letter: string) => sep + letter.toUpperCase());
      }
      default:
        throw new EvalError('#NAME?');
    }
  }

  const output: Record<string, CellResult> = {};
  for (const id of normalizedRaw.keys()) {
    output[id] = evalCell(id);
  }
  return output;
}

/* ========================= Shift Formula (Copy / Fill) ========================= */

export function shiftFormula(formula: string, dRow: number, dCol: number): string {
  if (!formula.trim().startsWith('=')) return formula;
  let out = '';
  let i = 0;
  const n = formula.length;

  while (i < n) {
    const ch = formula[i];
    // Preserve string literals untouched
    if (ch === '"') {
      out += ch;
      i++;
      while (i < n) {
        out += formula[i];
        if (formula[i] === '"') {
          if (formula[i + 1] === '"') {
            out += formula[i + 1];
            i += 2;
          } else {
            i++;
            break;
          }
        } else {
          i++;
        }
      }
      continue;
    }

    // Match potential cell references
    if (ch === '$' || /[A-Za-z]/.test(ch)) {
      let end = i;
      while (end < n && /[A-Za-z0-9_$]/.test(formula[end])) end++;
      const word = formula.slice(i, end);
      let peek = end;
      while (peek < n && formula[peek] === ' ') peek++;
      const isCall = formula[peek] === '(';
      const prevChar = i > 0 ? formula[i - 1] : '';
      const validBoundary = prevChar === '' || !/[A-Za-z0-9_.]/.test(prevChar);

      if (!isCall && validBoundary) {
        const ref = parseCellRef(word);
        if (ref) {
          const nextRow = ref.absRow ? ref.row : ref.row + dRow;
          const nextCol = ref.absCol ? ref.col : ref.col + dCol;
          if (nextRow < 0 || nextCol < 0) {
            out += '#REF!';
          } else {
            out += formatCellRef(nextRow, nextCol, ref.absCol, ref.absRow);
          }
          i = end;
          continue;
        }
      }
      out += word;
      i = end;
      continue;
    }

    out += ch;
    i++;
  }
  return out;
}

/* ========================= CSV Import / Export ========================= */

function escapeCsvCell(v: string): string {
  if (/[",\r\n]/.test(v)) return `"${v.replace(/"/g, '""')}"`;
  return v;
}

export function toCsv(
  input: Record<string, string> | (string | number | boolean | null)[][],
  rows?: number,
  cols?: number,
): string {
  if (Array.isArray(input)) {
    return input
      .map((row) => row.map((v) => escapeCsvCell(v === null || v === undefined ? '' : String(v))).join(','))
      .join('\r\n');
  }
  let maxRow = rows ? rows - 1 : -1;
  let maxCol = cols ? cols - 1 : -1;
  const grid = new Map<string, string>();
  for (const [k, v] of Object.entries(input)) {
    if (!v) continue;
    const ref = parseCellRef(k);
    if (!ref) continue;
    if (ref.row > maxRow) maxRow = ref.row;
    if (ref.col > maxCol) maxCol = ref.col;
    grid.set(`${ref.row}:${ref.col}`, v);
  }
  if (maxRow < 0 || maxCol < 0) return '';
  const lines: string[] = [];
  for (let r = 0; r <= maxRow; r++) {
    const rowVals: string[] = [];
    for (let c = 0; c <= maxCol; c++) {
      rowVals.push(escapeCsvCell(grid.get(`${r}:${c}`) ?? ''));
    }
    lines.push(rowVals.join(','));
  }
  return lines.join('\r\n');
}

export function parseCsv(text: string): string[][] {
  const clean = text.replace(/^\uFEFF/, '');
  if (!clean.trim()) return [];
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
    } else if (ch === ',') {
      row.push(field);
      field = '';
      i++;
    } else if (ch === '\r' || ch === '\n') {
      row.push(field);
      field = '';
      rows.push(row);
      row = [];
      if (ch === '\r' && clean[i + 1] === '\n') i += 2;
      else i++;
    } else {
      field += ch;
      i++;
    }
  }
  if (field !== '' || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

/* ========================= Goal Seek (What-If) ========================= */

export function goalSeek(
  cells: Record<string, string>,
  target: string,
  value: number,
  variable: string,
): GoalSeekResult {
  const targetId = normalizeCellId(target);
  const varId = normalizeCellId(variable);

  if (!parseCellRef(targetId) || !parseCellRef(varId)) {
    return { found: false, variableValue: 0, achieved: NaN, iterations: 0, error: 'مرجع الخلية غير صالح.' };
  }
  if (targetId === varId) {
    return { found: true, variableValue: value, achieved: value, iterations: 1 };
  }
  if (!Number.isFinite(value)) {
    return { found: false, variableValue: 0, achieved: NaN, iterations: 0, error: 'القيمة المستهدفة غير صالحة.' };
  }

  const evalAt = (x: number): number | null => {
    const res = evaluate({ ...cells, [varId]: String(x) })[targetId];
    if (!res || res.error || typeof res.value !== 'number' || !Number.isFinite(res.value)) return null;
    return res.value;
  };

  const initialRaw = cells[varId] ?? '0';
  const startX = parseNumericString(initialRaw) ?? 0;
  const tol = Math.max(1e-6, Math.abs(value) * 1e-7);

  let x0 = startX;
  const f0Val = evalAt(x0);
  if (f0Val === null) {
    return { found: false, variableValue: startX, achieved: NaN, iterations: 0, error: 'الخلية الهدف لا تعيد قيمة رقمية صالحة.' };
  }
  if (Math.abs(f0Val - value) <= tol) {
    return { found: true, variableValue: x0, achieved: f0Val, iterations: 0 };
  }

  // Secant / damped Newton iterations
  let x1 = x0 === 0 ? 1 : x0 * 1.05 + 0.1;
  let f0 = f0Val - value;
  let f1Val = evalAt(x1);
  if (f1Val === null) {
    x1 = x0 - 1;
    f1Val = evalAt(x1);
  }

  let bestX = x0;
  let bestVal = f0Val;
  let bestErr = Math.abs(f0);

  if (f1Val !== null) {
    let f1 = f1Val - value;
    if (Math.abs(f1) < bestErr) {
      bestX = x1; bestVal = f1Val; bestErr = Math.abs(f1);
    }
    for (let iter = 1; iter <= 80; iter++) {
      if (bestErr <= tol) {
        return { found: true, variableValue: +bestX.toFixed(6), achieved: bestVal, iterations: iter };
      }
      const denom = f1 - f0;
      if (Math.abs(denom) < 1e-14) break;
      let step = (f1 * (x1 - x0)) / denom;
      // Damp huge jumps
      const maxStep = Math.max(1000, Math.abs(x1) * 10);
      if (Math.abs(step) > maxStep) step = Math.sign(step) * maxStep;
      const x2 = x1 - step;
      const f2Val = evalAt(x2);
      if (f2Val === null) break;
      const f2 = f2Val - value;
      if (Math.abs(f2) < bestErr) {
        bestX = x2; bestVal = f2Val; bestErr = Math.abs(f2);
      }
      x0 = x1; f0 = f1;
      x1 = x2; f1 = f2;
    }
  }

  if (bestErr <= tol * 10) {
    return { found: true, variableValue: +bestX.toFixed(6), achieved: bestVal, iterations: 80 };
  }

  // Fallback: bracketed bisection over expanding scales
  const probes = [-1e6, -1e4, -1000, -100, -10, -1, 0, 1, 10, 50, 100, 500, 1000, 1e4, 1e6];
  let lo: number | null = null;
  let hi: number | null = null;
  let fLo = 0;

  for (let i = 0; i < probes.length - 1; i++) {
    const a = probes[i];
    const b = probes[i + 1];
    const va = evalAt(a);
    const vb = evalAt(b);
    if (va === null || vb === null) continue;
    const da = va - value;
    const db = vb - value;
    if (Math.abs(da) <= tol) return { found: true, variableValue: a, achieved: va, iterations: i + 1 };
    if (Math.abs(db) <= tol) return { found: true, variableValue: b, achieved: vb, iterations: i + 1 };
    if ((da < 0 && db > 0) || (da > 0 && db < 0)) {
      lo = a; hi = b; fLo = da;
      break;
    }
  }

  if (lo !== null && hi !== null) {
    for (let iter = 1; iter <= 80; iter++) {
      const mid = (lo + hi) / 2;
      const vm = evalAt(mid);
      if (vm === null) break;
      const dm = vm - value;
      if (Math.abs(dm) < bestErr) {
        bestX = mid; bestVal = vm; bestErr = Math.abs(dm);
      }
      if (Math.abs(dm) <= tol) {
        return { found: true, variableValue: +mid.toFixed(6), achieved: vm, iterations: iter };
      }
      if ((fLo < 0 && dm < 0) || (fLo > 0 && dm > 0)) {
        lo = mid; fLo = dm;
      } else {
        hi = mid;
      }
    }
  }

  return {
    found: bestErr <= tol * 100,
    variableValue: +bestX.toFixed(6),
    achieved: bestVal,
    iterations: 80,
    error: bestErr <= tol * 100 ? undefined : 'لم نجد قيمة تحقق الهدف بدقة؛ تحقق من ارتباط الخلية الهدف بالخلية المتغيرة.',
  };
}
