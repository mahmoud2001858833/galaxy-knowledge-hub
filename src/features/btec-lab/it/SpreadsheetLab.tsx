import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDownToLine,
  ArrowRightToLine,
  Bold,
  Check,
  ClipboardPaste,
  Copy,
  Download,
  Redo2,
  RotateCcw,
  Undo2,
  Upload,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabChoice, LabPanel, fmt } from '@/features/science-lab/LabKit';
import { cn } from '@/lib/utils';
import { downloadText } from '../shared/download';
import { useStored } from '../shared/useStored';
import type { CellResult } from './sheet-engine';
import { evaluate, indexToCol, parseCsv, shiftFormula, toCsv } from './sheet-engine';
import { SheetChartPanel } from './sheet-charts';
import type { SelectionRect } from './sheet-charts';
import { SheetChallengesPanel, SheetDataToolsPanel, SheetGoalSeekPanel } from './sheet-panels';
import type { CondRule } from './sheet-panels';
import { SHEET_CHALLENGES } from './sheet-lessons';
import type { SheetChallenge } from './sheet-lessons';

const COLS = 12;
const ROWS = 40;
const DEFAULT_COL_W = 104;

type NumFmt = 'general' | 'percent' | 'jod' | 'fixed2';
type BottomTab = 'challenges' | 'chart' | 'goalseek' | 'data';

interface StoredSheet {
  cells: Record<string, string>;
  bold: Record<string, boolean>;
  formats: Record<string, NumFmt>;
  colWidths: number[];
  condRule: CondRule;
  solvedIds: string[];
}

const DEFAULT_CELLS: Record<string, string> = {
  A1: 'الصنف', B1: 'الكمية', C1: 'السعر', D1: 'الإجمالي', E1: 'التصنيف',
  A2: 'دفاتر', B2: '18', C2: '1.5', D2: '=B2*C2', E2: '=IF(D2>=40,"مرتفع","عادي")',
  A3: 'أقلام', B3: '45', C3: '0.6', D3: '=B3*C3', E3: '=IF(D3>=40,"مرتفع","عادي")',
  A4: 'حقائب', B4: '6', C4: '14', D4: '=B4*C4', E4: '=IF(D4>=40,"مرتفع","عادي")',
  A5: 'آلات حاسبة', B5: '5', C5: '11', D5: '=B5*C5', E5: '=IF(D5>=40,"مرتفع","عادي")',
  A6: 'مساطر', B6: '30', C6: '0.8', D6: '=B6*C6', E6: '=IF(D6>=40,"مرتفع","عادي")',
  A7: 'المجموع', B7: '=SUM(B2:B6)', C7: '=AVERAGE(C2:C6)', D7: '=SUM(D2:D6)',
};

const DEFAULT_STATE: StoredSheet = {
  cells: DEFAULT_CELLS,
  bold: { A1: true, B1: true, C1: true, D1: true, E1: true, A7: true, D7: true },
  formats: { C2: 'jod', C3: 'jod', C4: 'jod', C5: 'jod', C6: 'jod', D2: 'jod', D3: 'jod', D4: 'jod', D5: 'jod', D6: 'jod', D7: 'jod' },
  colWidths: Array.from({ length: COLS }, () => DEFAULT_COL_W),
  condRule: { enabled: false, op: '>', threshold: 50, tone: 'success' },
  solvedIds: [],
};

function parseStored(raw: unknown): StoredSheet | null {
  if (!raw || typeof raw !== 'object') return null;
  const o = raw as Partial<StoredSheet>;
  if (!o.cells || typeof o.cells !== 'object') return null;
  const widths = Array.isArray(o.colWidths) && o.colWidths.length === COLS
    ? o.colWidths.map((w) => (typeof w === 'number' && w >= 56 && w <= 280 ? w : DEFAULT_COL_W))
    : DEFAULT_STATE.colWidths;
  return {
    cells: o.cells as Record<string, string>,
    bold: (o.bold && typeof o.bold === 'object' ? o.bold : {}) as Record<string, boolean>,
    formats: (o.formats && typeof o.formats === 'object' ? o.formats : {}) as Record<string, NumFmt>,
    colWidths: widths,
    condRule: o.condRule && typeof o.condRule === 'object' ? o.condRule : DEFAULT_STATE.condRule,
    solvedIds: Array.isArray(o.solvedIds) ? o.solvedIds.filter((x): x is string => typeof x === 'string') : [],
  };
}

function formatCellDisplay(res: CellResult | undefined, nf: NumFmt): string {
  if (!res) return '';
  if (res.error) return res.error;
  if (res.value === null) return '';
  if (typeof res.value === 'boolean') return res.value ? 'TRUE' : 'FALSE';
  if (typeof res.value === 'string') return res.value;
  const n = res.value;
  if (nf === 'percent') return `${(n * 100).toFixed(1)}%`;
  if (nf === 'jod') return `${n.toFixed(2)} د.أ`;
  if (nf === 'fixed2') return n.toFixed(2);
  return Number.isInteger(n) ? String(n) : String(+n.toFixed(4));
}

function cellIdAt(r: number, c: number): string {
  return `${indexToCol(c)}${r + 1}`;
}

interface InternalClip {
  originR: number;
  originC: number;
  grid: string[][];
}

const SpreadsheetLab: React.FC = () => {
  const [sheet, setSheet] = useStored<StoredSheet>('spreadsheet', DEFAULT_STATE, parseStored);
  const [history, setHistory] = useState<{ past: Record<string, string>[]; future: Record<string, string>[] }>({ past: [], future: [] });

  const [active, setActive] = useState<{ r: number; c: number }>({ r: 0, c: 0 });
  const [sel, setSel] = useState<SelectionRect>({ r1: 0, c1: 0, r2: 6, c2: 3 });
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const [tab, setTab] = useState<BottomTab>('challenges');
  const [activeChallengeId, setActiveChallengeId] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  const internalClipRef = useRef<InternalClip | null>(null);
  const formulaInputRef = useRef<HTMLInputElement | null>(null);
  const gridContainerRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const resizingRef = useRef<{ col: number; startX: number; startW: number } | null>(null);

  const activeId = cellIdAt(active.r, active.c);
  const evaluated = useMemo(() => evaluate(sheet.cells), [sheet.cells]);

  const activeChallenge = useMemo(
    () => (activeChallengeId ? SHEET_CHALLENGES.find((c) => c.id === activeChallengeId) ?? null : null),
    [activeChallengeId],
  );
  const challengeTargets = useMemo(() => {
    if (!activeChallenge) return new Set<string>();
    return new Set(activeChallenge.targets ?? [activeChallenge.target]);
  }, [activeChallenge]);

  const pushCells = useCallback(
    (nextCells: Record<string, string>) => {
      setHistory((h) => ({ past: [...h.past.slice(-39), sheet.cells], future: [] }));
      setSheet((prev) => ({ ...prev, cells: nextCells }));
    },
    [setSheet, sheet.cells],
  );

  const undo = useCallback(() => {
    if (history.past.length === 0) return;
    const previous = history.past[history.past.length - 1];
    setHistory((h) => ({ past: h.past.slice(0, -1), future: [sheet.cells, ...h.future.slice(0, 39)] }));
    setSheet((cur) => ({ ...cur, cells: previous }));
  }, [history.past, setSheet, sheet.cells]);

  const redo = useCallback(() => {
    if (history.future.length === 0) return;
    const next = history.future[0];
    setHistory((h) => ({ past: [...h.past.slice(-39), sheet.cells], future: h.future.slice(1) }));
    setSheet((cur) => ({ ...cur, cells: next }));
  }, [history.future, setSheet, sheet.cells]);

  const commitEdit = useCallback(
    (val: string, targetR = active.r, targetC = active.c) => {
      const id = cellIdAt(targetR, targetC);
      const current = sheet.cells[id] ?? '';
      if (val !== current) {
        const next = { ...sheet.cells };
        if (val === '') delete next[id];
        else next[id] = val;
        pushCells(next);
      }
      setEditing(false);
    },
    [active.r, active.c, sheet.cells, pushCells],
  );

  const startEdit = useCallback(
    (initialVal?: string) => {
      const val = initialVal !== undefined ? initialVal : (sheet.cells[activeId] ?? '');
      setDraft(val);
      setEditing(true);
      requestAnimationFrame(() => formulaInputRef.current?.focus());
    },
    [sheet.cells, activeId],
  );

  const moveSelection = useCallback((dr: number, dc: number, extend: boolean) => {
    setActive((prev) => {
      const nr = Math.max(0, Math.min(ROWS - 1, prev.r + dr));
      const nc = Math.max(0, Math.min(COLS - 1, prev.c + dc));
      if (extend) {
        setSel((s) => ({ ...s, r2: nr, c2: nc }));
      } else {
        setSel({ r1: nr, c1: nc, r2: nr, c2: nc });
      }
      return { r: nr, c: nc };
    });
  }, []);

  const normSel = useMemo(() => ({
    r1: Math.min(sel.r1, sel.r2),
    r2: Math.max(sel.r1, sel.r2),
    c1: Math.min(sel.c1, sel.c2),
    c2: Math.max(sel.c1, sel.c2),
  }), [sel]);

  const selectedIds = useMemo(() => {
    const ids: string[] = [];
    for (let r = normSel.r1; r <= normSel.r2; r++) {
      for (let c = normSel.c1; c <= normSel.c2; c++) {
        ids.push(cellIdAt(r, c));
      }
    }
    return ids;
  }, [normSel]);

  const selectionStats = useMemo(() => {
    let count = 0;
    let numCount = 0;
    let sum = 0;
    for (const id of selectedIds) {
      const res = evaluated[id];
      if (!res || res.error || res.value === null || res.value === '') continue;
      count++;
      if (typeof res.value === 'number') {
        numCount++;
        sum += res.value;
      }
    }
    return { count, numCount, sum, avg: numCount > 0 ? sum / numCount : null };
  }, [selectedIds, evaluated]);

  const handleCopy = useCallback(() => {
    const grid: string[][] = [];
    const lines: string[] = [];
    for (let r = normSel.r1; r <= normSel.r2; r++) {
      const rowRaw: string[] = [];
      const rowTxt: string[] = [];
      for (let c = normSel.c1; c <= normSel.c2; c++) {
        const id = cellIdAt(r, c);
        rowRaw.push(sheet.cells[id] ?? '');
        const res = evaluated[id];
        rowTxt.push(res?.error ?? (res?.value === null || res?.value === undefined ? '' : String(res.value)));
      }
      grid.push(rowRaw);
      lines.push(rowTxt.join('\t'));
    }
    internalClipRef.current = { originR: normSel.r1, originC: normSel.c1, grid };
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(lines.join('\n')).catch(() => {});
    }
    setStatusMsg('تم نسخ النطاق المحدد.');
  }, [normSel, sheet.cells, evaluated]);

  const applyPasteGrid = useCallback(
    (grid: string[][], shiftOrigin?: { r: number; c: number }) => {
      const next = { ...sheet.cells };
      for (let dr = 0; dr < grid.length; dr++) {
        for (let dc = 0; dc < grid[dr].length; dc++) {
          const r = active.r + dr;
          const c = active.c + dc;
          if (r >= ROWS || c >= COLS) continue;
          let raw = grid[dr][dc];
          if (shiftOrigin && raw.trim().startsWith('=')) {
            raw = shiftFormula(raw, r - (shiftOrigin.r + dr), c - (shiftOrigin.c + dc));
          }
          const id = cellIdAt(r, c);
          if (raw === '') delete next[id];
          else next[id] = raw;
        }
      }
      pushCells(next);
      setSel({
        r1: active.r,
        c1: active.c,
        r2: Math.min(ROWS - 1, active.r + grid.length - 1),
        c2: Math.min(COLS - 1, active.c + (grid[0]?.length ?? 1) - 1),
      });
      setStatusMsg('تم لصق البيانات.');
    },
    [sheet.cells, active.r, active.c, pushCells],
  );

  const handlePaste = useCallback(async () => {
    if (internalClipRef.current) {
      const clip = internalClipRef.current;
      applyPasteGrid(clip.grid, { r: clip.originR, c: clip.originC });
      return;
    }
    try {
      const text = await navigator.clipboard.readText();
      if (!text) return;
      const rows = text.replace(/\r\n/g, '\n').split('\n').map((line) => line.split('\t'));
      applyPasteGrid(rows);
    } catch {
      setStatusMsg('استخدم Ctrl+V للصق من الحافظة.');
    }
  }, [applyPasteGrid]);

  const handleFill = useCallback(
    (dir: 'down' | 'right') => {
      const next = { ...sheet.cells };
      if (dir === 'down') {
        if (normSel.r2 === normSel.r1) {
          setStatusMsg('حدّد صفين على الأقل للتعبئة لأسفل.');
          return;
        }
        for (let c = normSel.c1; c <= normSel.c2; c++) {
          const src = sheet.cells[cellIdAt(normSel.r1, c)] ?? '';
          for (let r = normSel.r1 + 1; r <= normSel.r2; r++) {
            const val = src.trim().startsWith('=') ? shiftFormula(src, r - normSel.r1, 0) : src;
            const id = cellIdAt(r, c);
            if (val === '') delete next[id];
            else next[id] = val;
          }
        }
      } else {
        if (normSel.c2 === normSel.c1) {
          setStatusMsg('حدّد عمودين على الأقل للتعبئة لليمين.');
          return;
        }
        for (let r = normSel.r1; r <= normSel.r2; r++) {
          const src = sheet.cells[cellIdAt(r, normSel.c1)] ?? '';
          for (let c = normSel.c1 + 1; c <= normSel.c2; c++) {
            const val = src.trim().startsWith('=') ? shiftFormula(src, 0, c - normSel.c1) : src;
            const id = cellIdAt(r, c);
            if (val === '') delete next[id];
            else next[id] = val;
          }
        }
      }
      pushCells(next);
      setStatusMsg(dir === 'down' ? 'تمت التعبئة لأسفل.' : 'تمت التعبئة لليمين.');
    },
    [normSel, sheet.cells, pushCells],
  );

  const toggleBold = () => {
    const anyNotBold = selectedIds.some((id) => !sheet.bold[id]);
    setSheet((prev) => {
      const bold = { ...prev.bold };
      for (const id of selectedIds) bold[id] = anyNotBold;
      return { ...prev, bold };
    });
  };

  const applyFormat = (fmtKind: NumFmt) => {
    setSheet((prev) => {
      const formats = { ...prev.formats };
      for (const id of selectedIds) {
        if (fmtKind === 'general') delete formats[id];
        else formats[id] = fmtKind;
      }
      return { ...prev, formats };
    });
  };

  const adjustColWidth = (col: number, delta: number) => {
    setSheet((prev) => {
      const colWidths = [...prev.colWidths];
      colWidths[col] = Math.max(56, Math.min(280, colWidths[col] + delta));
      return { ...prev, colWidths };
    });
  };

  // Column drag-resize pointer listeners
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const rs = resizingRef.current;
      if (!rs) return;
      const w = Math.max(56, Math.min(280, Math.round(rs.startW + (e.clientX - rs.startX))));
      setSheet((prev) => {
        const colWidths = [...prev.colWidths];
        colWidths[rs.col] = w;
        return { ...prev, colWidths };
      });
    };
    const onUp = () => { resizingRef.current = null; };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, [setSheet]);

  const handleCellClick = (r: number, c: number, shiftKey: boolean) => {
    const clickedId = cellIdAt(r, c);
    // While typing a formula, clicking another cell inserts its reference
    if (editing && draft.trim().startsWith('=')) {
      const input = formulaInputRef.current;
      const pos = input?.selectionStart ?? draft.length;
      const end = input?.selectionEnd ?? draft.length;
      const nextDraft = draft.slice(0, pos) + clickedId + draft.slice(end);
      setDraft(nextDraft);
      requestAnimationFrame(() => {
        if (input) {
          input.focus();
          const caret = pos + clickedId.length;
          input.setSelectionRange(caret, caret);
        }
      });
      return;
    }

    if (editing) commitEdit(draft);
    setActive({ r, c });
    if (shiftKey) {
      setSel((prev) => ({ ...prev, r2: r, c2: c }));
    } else {
      setSel({ r1: r, c1: c, r2: r, c2: c });
    }
    gridContainerRef.current?.focus();
  };

  const handleGridKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (editing) return;
    const mod = e.ctrlKey || e.metaKey;
    if (mod && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      if (e.shiftKey) redo();
      else undo();
      return;
    }
    if (mod && e.key.toLowerCase() === 'y') { e.preventDefault(); redo(); return; }
    if (mod && e.key.toLowerCase() === 'c') { e.preventDefault(); handleCopy(); return; }
    if (mod && e.key.toLowerCase() === 'v') { e.preventDefault(); void handlePaste(); return; }

    switch (e.key) {
      case 'ArrowUp': e.preventDefault(); moveSelection(-1, 0, e.shiftKey); return;
      case 'ArrowDown': e.preventDefault(); moveSelection(1, 0, e.shiftKey); return;
      case 'ArrowLeft': e.preventDefault(); moveSelection(0, -1, e.shiftKey); return;
      case 'ArrowRight': e.preventDefault(); moveSelection(0, 1, e.shiftKey); return;
      case 'Tab': e.preventDefault(); moveSelection(0, e.shiftKey ? -1 : 1, false); return;
      case 'Enter': e.preventDefault(); moveSelection(1, 0, false); return;
      case 'F2': e.preventDefault(); startEdit(); return;
      case 'Delete':
      case 'Backspace': {
        e.preventDefault();
        const next = { ...sheet.cells };
        for (const id of selectedIds) delete next[id];
        pushCells(next);
        return;
      }
      default:
        if (!mod && !e.altKey && e.key.length === 1) {
          e.preventDefault();
          startEdit(e.key);
        }
    }
  };

  const handleGridPasteEvent = (e: React.ClipboardEvent<HTMLDivElement>) => {
    if (editing) return;
    const text = e.clipboardData.getData('text/plain');
    if (!text) return;
    e.preventDefault();
    const rows = text.replace(/\r\n/g, '\n').replace(/\n$/, '').split('\n').map((l) => l.split('\t'));
    applyPasteGrid(rows);
  };

  const handleImportCsv = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const rows = parseCsv(String(reader.result ?? ''));
      const next: Record<string, string> = {};
      rows.slice(0, ROWS).forEach((row, ri) => {
        row.slice(0, COLS).forEach((val, ci) => {
          if (val !== '') next[cellIdAt(ri, ci)] = val;
        });
      });
      pushCells(next);
      setActiveChallengeId(null);
      setStatusMsg(`تم استيراد ${Math.min(rows.length, ROWS)} صفا من الملف.`);
    };
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  };

  const handleExportCsv = () => {
    const evaluatedMap: Record<string, string> = {};
    for (const [k, res] of Object.entries(evaluated)) {
      if (res.error) evaluatedMap[k] = res.error;
      else if (res.value !== null) evaluatedMap[k] = String(res.value);
    }
    const csv = '\uFEFF' + toCsv(evaluatedMap);
    downloadText(csv, 'spreadsheet-export.csv', 'text/csv');
    setStatusMsg('تم تنزيل ملف CSV.');
  };

  const handleSortRange = (sortColIndex: number, asc: boolean) => {
    if (normSel.r2 <= normSel.r1) {
      setStatusMsg('حدّد صفين على الأقل للفرز.');
      return;
    }
    const rowIndices = Array.from({ length: normSel.r2 - normSel.r1 + 1 }, (_, i) => normSel.r1 + i);
    const snapshot = rowIndices.map((r) => {
      const cellsRow: string[] = [];
      for (let c = normSel.c1; c <= normSel.c2; c++) {
        cellsRow.push(sheet.cells[cellIdAt(r, c)] ?? '');
      }
      const keyRes = evaluated[cellIdAt(r, sortColIndex)];
      return { r, cellsRow, keyVal: keyRes?.value ?? null };
    });

    snapshot.sort((a, b) => {
      const va = a.keyVal;
      const vb = b.keyVal;
      if (va === null && vb === null) return 0;
      if (va === null) return 1;
      if (vb === null) return -1;
      let cmp = 0;
      if (typeof va === 'number' && typeof vb === 'number') cmp = va - vb;
      else cmp = String(va).localeCompare(String(vb), 'ar');
      return asc ? cmp : -cmp;
    });

    const next = { ...sheet.cells };
    snapshot.forEach((item, idx) => {
      const targetR = normSel.r1 + idx;
      for (let c = normSel.c1; c <= normSel.c2; c++) {
        const val = item.cellsRow[c - normSel.c1];
        const id = cellIdAt(targetR, c);
        if (val === '') delete next[id];
        else next[id] = val;
      }
    });
    pushCells(next);
    setStatusMsg('تم فرز النطاق المحدد.');
  };

  const handleLoadChallenge = (c: SheetChallenge) => {
    setActiveChallengeId(c.id);
    pushCells({ ...c.cells });
    setEditing(false);
    setActive({ r: 0, c: 0 });
    setSel({ r1: 0, c1: 0, r2: 6, c2: 2 });
    setStatusMsg(`تم تحميل تحدي: ${c.title}`);
  };

  const handleReset = () => {
    setSheet(DEFAULT_STATE);
    setHistory({ past: [], future: [] });
    setActiveChallengeId(null);
    setEditing(false);
    setConfirmReset(false);
    setStatusMsg('تمت إعادة الجدول إلى الوضع الافتراضي.');
  };

  const activeFormat = sheet.formats[activeId] ?? 'general';
  const sortCols = useMemo(() => {
    const list: { colIndex: number; label: string }[] = [];
    for (let c = normSel.c1; c <= normSel.c2; c++) {
      list.push({ colIndex: c, label: `العمود ${indexToCol(c)}` });
    }
    return list;
  }, [normSel.c1, normSel.c2]);

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <LabPanel className="p-3 sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <Button type="button" size="sm" variant="outline" onClick={undo} disabled={history.past.length === 0} aria-label="تراجع" title="تراجع (Ctrl+Z)">
              <Undo2 className="h-3.5 w-3.5" />
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={redo} disabled={history.future.length === 0} aria-label="إعادة" title="إعادة (Ctrl+Y)">
              <Redo2 className="h-3.5 w-3.5" />
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={handleCopy} aria-label="نسخ" title="نسخ (Ctrl+C)">
              <Copy className="h-3.5 w-3.5" />
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={() => void handlePaste()} aria-label="لصق" title="لصق (Ctrl+V)">
              <ClipboardPaste className="h-3.5 w-3.5" />
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={() => handleFill('down')} className="gap-1 text-xs" title="تعبئة النطاق لأسفل">
              <ArrowDownToLine className="h-3.5 w-3.5" /> تعبئة لأسفل
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={() => handleFill('right')} className="gap-1 text-xs" title="تعبئة النطاق لليمين">
              <ArrowRightToLine className="h-3.5 w-3.5" /> لليمين
            </Button>
            <Button
              type="button"
              size="sm"
              variant={sheet.bold[activeId] ? 'default' : 'outline'}
              onClick={toggleBold}
              aria-label="خط عريض"
              aria-pressed={Boolean(sheet.bold[activeId])}
            >
              <Bold className="h-3.5 w-3.5" />
            </Button>
            <label htmlFor="sheet-num-fmt" className="sr-only">تنسيق الأرقام</label>
            <select
              id="sheet-num-fmt"
              value={activeFormat}
              onChange={(e) => applyFormat(e.target.value as NumFmt)}
              className="h-8 rounded-lg border border-border bg-background px-2 text-xs font-bold text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="general">عادي</option>
              <option value="percent">نسبة %</option>
              <option value="jod">دينار (د.أ)</option>
              <option value="fixed2">منزلتان (0.00)</option>
            </select>
            <div className="inline-flex items-center rounded-lg border border-border bg-background">
              <button
                type="button"
                onClick={() => adjustColWidth(active.c, -16)}
                className="px-2 py-1 text-xs font-bold text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                aria-label={`تضييق العمود ${indexToCol(active.c)}`}
                title="تضييق العمود النشط"
              >
                −عرض
              </button>
              <button
                type="button"
                onClick={() => adjustColWidth(active.c, 16)}
                className="border-s border-border px-2 py-1 text-xs font-bold text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                aria-label={`توسيع العمود ${indexToCol(active.c)}`}
                title="توسيع العمود النشط"
              >
                +عرض
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <input ref={fileInputRef} type="file" accept=".csv,text/csv" onChange={handleImportCsv} className="sr-only" id="sheet-csv-import" />
            <Button type="button" size="sm" variant="outline" onClick={() => fileInputRef.current?.click()} className="gap-1 text-xs">
              <Upload className="h-3.5 w-3.5" /> استيراد CSV
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={handleExportCsv} className="gap-1 text-xs">
              <Download className="h-3.5 w-3.5" /> تصدير CSV
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={() => setConfirmReset(true)} className="gap-1 text-xs">
              <RotateCcw className="h-3.5 w-3.5" /> ابدأ من جديد
            </Button>
          </div>
        </div>

        {confirmReset && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-warning/50 bg-warning/10 p-3 text-xs">
            <span className="font-bold text-foreground">هل تريد مسح تعديلاتك وإعادة الجدول إلى البيانات الافتراضية؟</span>
            <div className="flex items-center gap-2">
              <Button type="button" size="sm" variant="destructive" onClick={handleReset}>نعم، ابدأ من جديد</Button>
              <Button type="button" size="sm" variant="outline" onClick={() => setConfirmReset(false)}>إلغاء</Button>
            </div>
          </div>
        )}

        {/* Formula bar */}
        <div className="mt-3 flex items-center gap-2" dir="ltr">
          <div className="flex h-9 w-16 shrink-0 items-center justify-center rounded-xl border border-border bg-muted/70 font-mono text-xs font-black text-primary">
            {activeId}
          </div>
          <span className="font-mono text-xs font-black italic text-muted-foreground" aria-hidden>fx</span>
          <label htmlFor="sheet-formula-bar" className="sr-only">شريط الصيغة للخلية النشطة</label>
          <input
            id="sheet-formula-bar"
            ref={formulaInputRef}
            type="text"
            dir="ltr"
            value={editing ? draft : (sheet.cells[activeId] ?? '')}
            onFocus={() => {
              if (!editing) {
                setDraft(sheet.cells[activeId] ?? '');
                setEditing(true);
              }
            }}
            onChange={(e) => {
              setDraft(e.target.value);
              if (!editing) setEditing(true);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                commitEdit(draft);
                moveSelection(1, 0, false);
                gridContainerRef.current?.focus();
              } else if (e.key === 'Tab') {
                e.preventDefault();
                commitEdit(draft);
                moveSelection(0, e.shiftKey ? -1 : 1, false);
                gridContainerRef.current?.focus();
              } else if (e.key === 'Escape') {
                e.preventDefault();
                setEditing(false);
                gridContainerRef.current?.focus();
              }
            }}
            placeholder="اكتب قيمة أو صيغة تبدأ بـ = مثل =SUM(B2:B6)"
            className="h-9 min-w-0 flex-1 rounded-xl border border-border bg-background px-3 font-mono text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
          {editing && (
            <div className="flex shrink-0 items-center gap-1">
              <Button type="button" size="sm" onClick={() => commitEdit(draft)} aria-label="تأكيد الصيغة">
                <Check className="h-3.5 w-3.5" />
              </Button>
              <Button type="button" size="sm" variant="outline" onClick={() => setEditing(false)} aria-label="إلغاء التعديل">
                <X className="h-3.5 w-3.5" />
              </Button>
            </div>
          )}
        </div>
      </LabPanel>

      {/* Grid container (LTR, internal scroll so 375px phone has zero page overflow) */}
      <div
        ref={gridContainerRef}
        tabIndex={0}
        onKeyDown={handleGridKeyDown}
        onPaste={handleGridPasteEvent}
        aria-label="شبكة الجدول الإلكتروني، استخدم الأسهم للتنقل وF2 أو الكتابة للتعديل"
        className="max-h-[420px] overflow-auto rounded-3xl border border-border bg-card shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        dir="ltr"
      >
        <table className="border-collapse text-xs" style={{ tableLayout: 'fixed', width: 42 + sheet.colWidths.reduce((a, b) => a + b, 0) }}>
          <thead className="sticky top-0 z-20 bg-muted">
            <tr>
              <th className="sticky left-0 z-30 h-8 w-[42px] border-b border-e border-border bg-muted text-center font-mono text-[11px] font-bold text-muted-foreground">
                #
              </th>
              {Array.from({ length: COLS }, (_, c) => {
                const colActive = c >= normSel.c1 && c <= normSel.c2;
                return (
                  <th
                    key={c}
                    style={{ width: sheet.colWidths[c] }}
                    className={cn(
                      'relative h-8 select-none border-b border-e border-border px-2 text-center font-mono text-[11px] font-black',
                      colActive ? 'bg-primary/15 text-primary' : 'text-muted-foreground',
                    )}
                  >
                    {indexToCol(c)}
                    <span
                      role="presentation"
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        resizingRef.current = { col: c, startX: e.clientX, startW: sheet.colWidths[c] };
                      }}
                      className="absolute right-0 top-0 h-full w-1.5 cursor-col-resize hover:bg-primary/40"
                    />
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: ROWS }, (_, r) => {
              const rowActive = r >= normSel.r1 && r <= normSel.r2;
              return (
                <tr key={r}>
                  <th
                    scope="row"
                    className={cn(
                      'sticky left-0 z-10 h-8 w-[42px] select-none border-b border-e border-border text-center font-mono text-[11px] font-bold',
                      rowActive ? 'bg-primary/15 text-primary' : 'bg-muted text-muted-foreground',
                    )}
                  >
                    {r + 1}
                  </th>
                  {Array.from({ length: COLS }, (_, c) => {
                    const id = cellIdAt(r, c);
                    const isActive = active.r === r && active.c === c;
                    const inSel = r >= normSel.r1 && r <= normSel.r2 && c >= normSel.c1 && c <= normSel.c2;
                    const res = evaluated[id];
                    const isTarget = challengeTargets.has(id);
                    const nf = sheet.formats[id] ?? 'general';
                    const display = formatCellDisplay(res, nf);
                    const isNum = res && !res.error && typeof res.value === 'number';
                    const condHit =
                      sheet.condRule.enabled &&
                      isNum &&
                      (sheet.condRule.op === '>'
                        ? (res.value as number) > sheet.condRule.threshold
                        : (res.value as number) < sheet.condRule.threshold);

                    return (
                      <td
                        key={c}
                        onClick={(e) => handleCellClick(r, c, e.shiftKey)}
                        onDoubleClick={() => {
                          setActive({ r, c });
                          setSel({ r1: r, c1: c, r2: r, c2: c });
                          startEdit();
                        }}
                        className={cn(
                          'h-8 max-w-0 cursor-cell truncate border-b border-e border-border px-2 py-1 transition-colors',
                          isNum ? 'text-right font-mono' : 'text-left',
                          sheet.bold[id] && 'font-black',
                          res?.error && 'font-mono font-bold text-destructive',
                          condHit && (sheet.condRule.tone === 'success' ? 'bg-success/15 text-success' : 'bg-destructive/15 text-destructive'),
                          inSel && !isActive && 'bg-primary/10',
                          isTarget && 'bg-accent/50',
                          isActive && 'outline outline-2 -outline-offset-2 outline-primary',
                        )}
                        title={sheet.cells[id] ? `${id}: ${sheet.cells[id]}` : id}
                      >
                        {display}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Selection summary & status */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border bg-card px-4 py-2.5 text-xs">
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-bold text-muted-foreground">
            النطاق:{' '}
            <code dir="ltr" className="font-mono font-black text-foreground">
              {cellIdAt(normSel.r1, normSel.c1)}
              {normSel.r1 !== normSel.r2 || normSel.c1 !== normSel.c2 ? `:${cellIdAt(normSel.r2, normSel.c2)}` : ''}
            </code>
          </span>
          <span className="text-muted-foreground">
            العدد: <strong dir="ltr" className="font-mono text-foreground">{selectionStats.count}</strong>
          </span>
          {selectionStats.numCount > 0 && (
            <>
              <span className="text-muted-foreground">
                المجموع: <strong dir="ltr" className="font-mono text-primary">{fmt(selectionStats.sum, 2)}</strong>
              </span>
              <span className="text-muted-foreground">
                المتوسط: <strong dir="ltr" className="font-mono text-success">{fmt(selectionStats.avg ?? 0, 2)}</strong>
              </span>
            </>
          )}
        </div>
        <div aria-live="polite" className="text-xs font-bold text-primary">
          {statusMsg || 'انقر خلية للتحرير، أو انقر خلية أخرى أثناء كتابة الصيغة لإدراج مرجعها.'}
        </div>
      </div>

      {/* Workspace tabs: Challenges, Chart, Goal Seek, Data Tools */}
      <LabPanel>
        <div className="space-y-4">
          <LabChoice
            label="أقسام أدوات الجدول"
            value={tab}
            onChange={(v) => setTab(v as BottomTab)}
            options={[
              { id: 'challenges', label: 'التحديات (16)' },
              { id: 'chart', label: 'الرسم البياني' },
              { id: 'goalseek', label: 'البحث عن الهدف (Goal Seek)' },
              { id: 'data', label: 'الفرز والتنسيق الشرطي' },
            ]}
          />

          {tab === 'challenges' && (
            <SheetChallengesPanel
              activeId={activeChallengeId}
              solvedIds={sheet.solvedIds}
              cells={sheet.cells}
              onLoadChallenge={handleLoadChallenge}
              onMarkSolved={(id) => {
                setSheet((prev) => ({
                  ...prev,
                  solvedIds: prev.solvedIds.includes(id) ? prev.solvedIds : [...prev.solvedIds, id],
                }));
              }}
              onExitChallenge={() => {
                setActiveChallengeId(null);
                pushCells({ ...DEFAULT_CELLS });
              }}
            />
          )}

          {tab === 'chart' && <SheetChartPanel selection={normSel} evaluated={evaluated} />}

          {tab === 'goalseek' && (
            <SheetGoalSeekPanel
              cells={sheet.cells}
              onApplyValue={(cellId, val) => {
                pushCells({ ...sheet.cells, [cellId]: val });
                setStatusMsg(`تم تطبيق القيمة ${val} في الخلية ${cellId}.`);
              }}
            />
          )}

          {tab === 'data' && (
            <SheetDataToolsPanel
              condRule={sheet.condRule}
              onCondRuleChange={(r) => setSheet((prev) => ({ ...prev, condRule: r }))}
              sortCols={sortCols}
              onSort={handleSortRange}
            />
          )}
        </div>
      </LabPanel>
    </div>
  );
};

export default SpreadsheetLab;
