import { useMemo, useRef, useState } from 'react';
import { ArrowDownUp, Check, Copy, FileSpreadsheet, FileText, Loader2, Palette, Pencil, Table2 } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { cleanScientificText } from '@/lib/text/cleanScientificText';
import { ARTIFACT_THEMES, DEFAULT_THEME_ID, getTheme, tint, type ArtifactThemeId } from './themes';

export interface TableArtifact {
  title: string;
  columns: string[];
  rows: string[][];
  notes?: string;
}

/** Make AI table output structurally correct before showing it: every row has exactly as many
 * cells as there are columns, empty rows are dropped, and raw LaTeX never reaches a cell. */
export function normalizeTable(raw: { title?: unknown; columns?: unknown; rows?: unknown; notes?: unknown }): TableArtifact | null {
  const columns = Array.isArray(raw.columns) ? raw.columns.map((c) => cleanScientificText(String(c ?? '')).trim()).filter(Boolean) : [];
  if (columns.length < 1) return null;
  const rows = (Array.isArray(raw.rows) ? raw.rows : [])
    .map((r) => (Array.isArray(r) ? r : [r]).map((c) => cleanScientificText(String(c ?? '')).trim()))
    .map((r) => (r.length >= columns.length ? r.slice(0, columns.length) : [...r, ...Array(columns.length - r.length).fill('')]))
    .filter((r) => r.some((c) => c !== ''));
  if (!rows.length) return null;
  return {
    title: cleanScientificText(String(raw.title ?? 'جدول')).trim() || 'جدول',
    columns,
    rows,
    notes: raw.notes ? cleanScientificText(String(raw.notes)).trim() : undefined,
  };
}

const safeName = (s: string) => s.replace(/[\\/:*?"<>|]+/g, '').slice(0, 60) || 'جدول';

export function SmartTable({ table, className }: { table: TableArtifact; className?: string }) {
  const [rows, setRows] = useState(table.rows);
  const [themeId, setThemeId] = useState<ArtifactThemeId>(DEFAULT_THEME_ID);
  const [editing, setEditing] = useState(false);
  const [sort, setSort] = useState<{ col: number; dir: 1 | -1 } | null>(null);
  const [exporting, setExporting] = useState(false);
  const captureRef = useRef<HTMLDivElement>(null);
  const theme = getTheme(themeId);

  const shown = useMemo(() => {
    if (!sort) return rows.map((r, i) => ({ r, i }));
    return rows
      .map((r, i) => ({ r, i }))
      .sort((a, b) => a.r[sort.col].localeCompare(b.r[sort.col], 'ar', { numeric: true }) * sort.dir);
  }, [rows, sort]);

  const setCell = (ri: number, ci: number, v: string) =>
    setRows((rs) => rs.map((r, i) => (i === ri ? r.map((c, j) => (j === ci ? v : c)) : r)));

  const toggleSort = (col: number) =>
    setSort((s) => (!s || s.col !== col ? { col, dir: 1 } : s.dir === 1 ? { col, dir: -1 } : null));

  async function exportExcel() {
    const XLSX = await import('xlsx');
    const ws = XLSX.utils.aoa_to_sheet([[table.title], [], table.columns, ...rows, ...(table.notes ? [[], [table.notes]] : [])]);
    ws['!cols'] = table.columns.map((c, i) => ({
      wch: Math.min(60, Math.max(c.length, ...rows.map((r) => r[i].length)) + 2),
    }));
    const wb = XLSX.utils.book_new();
    wb.Workbook = { Views: [{ RTL: true }] };
    XLSX.utils.book_append_sheet(wb, ws, 'الجدول');
    XLSX.writeFile(wb, `${safeName(table.title)}.xlsx`);
  }

  async function exportPdf() {
    const el = captureRef.current;
    if (!el) return;
    setExporting(true);
    try {
      const [{ default: html2canvas }, { jsPDF }] = await Promise.all([import('html2canvas'), import('jspdf')]);
      // Arabic shaping only survives as an image; jsPDF's own text API can't join Arabic letters.
      const canvas = await html2canvas(el, { scale: 2, backgroundColor: theme.background });
      const pdf = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });
      const pageW = pdf.internal.pageSize.getWidth();
      const pageH = pdf.internal.pageSize.getHeight();
      const margin = 24;
      const imgW = pageW - margin * 2;
      const pxPerPt = canvas.width / imgW;
      const sliceH = Math.floor((pageH - margin * 2) * pxPerPt);
      for (let y = 0, page = 0; y < canvas.height; y += sliceH, page++) {
        const part = document.createElement('canvas');
        part.width = canvas.width;
        part.height = Math.min(sliceH, canvas.height - y);
        part.getContext('2d')!.drawImage(canvas, 0, y, canvas.width, part.height, 0, 0, canvas.width, part.height);
        if (page) pdf.addPage();
        pdf.addImage(part.toDataURL('image/png'), 'PNG', margin, margin, imgW, part.height / pxPerPt);
      }
      pdf.save(`${safeName(table.title)}.pdf`);
    } catch (e) {
      toast.error(`تعذّر تصدير PDF: ${String((e as Error)?.message ?? e).slice(0, 80)}`);
    } finally {
      setExporting(false);
    }
  }

  async function copyText() {
    const text = [table.columns, ...rows].map((r) => r.join('\t')).join('\n');
    await navigator.clipboard.writeText(text);
    toast.success('نُسخ الجدول — الصقه مباشرة في Excel أو Word');
  }

  const btn = 'inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-3 py-1.5 text-xs font-semibold text-foreground hover:border-primary/50 disabled:opacity-60';

  return (
    <div className={cn('rounded-3xl border border-border bg-card p-4 shadow-sm', className)} dir="rtl">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="grid h-9 w-9 place-items-center rounded-2xl bg-gradient-to-br from-brand-from to-brand-to text-primary-foreground">
            <Table2 className="h-4 w-4" />
          </span>
          <span className="text-xs font-semibold text-muted-foreground">جدول ذكي · {rows.length} صف</span>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <button type="button" onClick={() => setEditing((e) => !e)} className={cn(btn, editing && 'border-primary text-primary')}>
            {editing ? <Check className="h-3.5 w-3.5" /> : <Pencil className="h-3.5 w-3.5" />} {editing ? 'تم' : 'تعديل'}
          </button>
          <label className={cn(btn, 'cursor-pointer')}>
            <Palette className="h-3.5 w-3.5" />
            <select value={themeId} onChange={(e) => setThemeId(e.target.value as ArtifactThemeId)} className="bg-transparent text-xs outline-none">
              {ARTIFACT_THEMES.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
            </select>
          </label>
          <button type="button" onClick={exportExcel} className={btn}><FileSpreadsheet className="h-3.5 w-3.5" /> Excel</button>
          <button type="button" onClick={exportPdf} disabled={exporting} className={btn}>
            {exporting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <FileText className="h-3.5 w-3.5" />} PDF
          </button>
          <button type="button" onClick={copyText} className={btn}><Copy className="h-3.5 w-3.5" /> نسخ</button>
        </div>
      </div>

      <div className="overflow-x-auto rounded-2xl">
        <div ref={captureRef} style={{ background: theme.background, padding: 18, borderRadius: 16, minWidth: Math.max(520, table.columns.length * 150) }}>
          <h3 style={{ color: theme.text, fontWeight: 800, fontSize: 17, marginBottom: 12 }}>{table.title}</h3>
          <table style={{ width: '100%', borderCollapse: 'separate', borderSpacing: 0, fontSize: 13, color: theme.text }}>
            <thead>
              <tr>
                {table.columns.map((c, ci) => (
                  <th
                    key={ci}
                    onClick={() => toggleSort(ci)}
                    style={{
                      background: `linear-gradient(135deg, ${theme.rootFrom}, ${theme.rootTo})`,
                      color: theme.dark ? '#0f172a' : '#ffffff',
                      padding: '10px 12px', textAlign: 'right', fontWeight: 700, cursor: 'pointer', whiteSpace: 'nowrap',
                      borderTopRightRadius: ci === 0 ? 12 : 0, borderTopLeftRadius: ci === table.columns.length - 1 ? 12 : 0,
                    }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      {c}
                      {sort?.col === ci ? (sort.dir === 1 ? '▲' : '▼') : <ArrowDownUp style={{ width: 11, height: 11, opacity: 0.55 }} />}
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {shown.map(({ r, i }, vi) => (
                <tr key={i} style={{ background: vi % 2 ? tint(theme.palette[0], theme.dark ? 0.12 : 0.06) : theme.dark ? '#111c33' : '#ffffff' }}>
                  {r.map((cell, ci) => (
                    <td
                      key={ci}
                      style={{
                        padding: '9px 12px', borderBottom: `1px solid ${theme.border}`, verticalAlign: 'top', lineHeight: 1.7,
                        fontWeight: ci === 0 ? 700 : 400, color: ci === 0 ? theme.palette[0] : theme.text,
                      }}
                    >
                      {editing ? (
                        <textarea
                          value={cell}
                          onChange={(e) => setCell(i, ci, e.target.value)}
                          rows={Math.max(1, Math.ceil(cell.length / 28))}
                          style={{ width: '100%', minWidth: 110, resize: 'vertical', background: 'transparent', color: 'inherit', border: `1px dashed ${theme.border}`, borderRadius: 8, padding: 4, font: 'inherit' }}
                        />
                      ) : cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          {table.notes && <p style={{ marginTop: 10, fontSize: 12, color: theme.mutedText, lineHeight: 1.7 }}>{table.notes}</p>}
        </div>
      </div>
    </div>
  );
}

export default SmartTable;
