import { useEffect, useRef, useState } from 'react';
import MindElixir, { type MindElixirData, type MindElixirInstance, type NodeObj } from 'mind-elixir';
import 'mind-elixir/style.css';
import {
  ArrowLeftRight, CornerDownLeft, FileJson, FileText, Image as ImageIcon, Loader2, Maximize2, Palette,
  Plus, Redo2, Scan, Sparkles, Trash2, Undo2,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { ARTIFACT_THEMES, getTheme, type ArtifactThemeId } from '../themes';
import { aiNodeToObj, pathToNode, type AiMindNode } from './convert';

interface MindMapEditorProps {
  data: MindElixirData;
  themeId: ArtifactThemeId;
  title: string;
  height?: number | string;
  compact?: boolean;
  onChange?: (data: MindElixirData) => void;
  onThemeChange?: (id: ArtifactThemeId) => void;
  /** asks the AI for sub-branches of the node at this path (root → node) */
  onExpand?: (path: string[]) => Promise<AiMindNode[]>;
  onOpenFull?: () => void;
}

const DIRECTIONS = [
  { value: 2 as const, label: 'الجانبين' },
  { value: 0 as const, label: 'لليسار' },
  { value: 1 as const, label: 'لليمين' },
];

const safeName = (s: string) => s.replace(/[\\/:*?"<>|]+/g, '').slice(0, 60) || 'خريطة';

function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

/** A real mind-map editor (mind-elixir): drag nodes, Tab = child, Enter = sibling, Del = delete,
 * F2/double-click = rename, Ctrl+Z / Ctrl+Y, pinch/scroll to zoom — with an Arabic toolbar, curated
 * themes, AI branch expansion and full-map PNG/PDF/JSON export. */
export function MindMapEditor({
  data, themeId, title, height = 520, compact, onChange, onThemeChange, onExpand, onOpenFull,
}: MindMapEditorProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const mindRef = useRef<MindElixirInstance | null>(null);
  const changeTimer = useRef<number>();
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const [selected, setSelected] = useState<NodeObj | null>(null);
  const [direction, setDirection] = useState<0 | 1 | 2>(((data.direction ?? 2) as 0 | 1 | 2));
  const [expanding, setExpanding] = useState(false);
  const [exporting, setExporting] = useState<null | 'png' | 'pdf'>(null);

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    const mind = new MindElixir({
      el,
      direction: (data.direction ?? 2) as 0 | 1 | 2,
      editable: true,
      contextMenu: false,
      toolBar: false,
      keypress: true,
      allowUndo: true,
      theme: getTheme(themeId).mind,
      newTopicName: 'فكرة جديدة',
      scaleMin: 0.2,
      scaleMax: 2.5,
    });
    mind.init({ ...data, theme: getTheme(themeId).mind });
    mindRef.current = mind;
    const emit = () => {
      window.clearTimeout(changeTimer.current);
      changeTimer.current = window.setTimeout(() => onChangeRef.current?.(mind.getData()), 700);
    };
    mind.bus.addListener('operation', emit);
    mind.bus.addListener('selectNodes', (nodes) => setSelected(nodes[0] ?? null));
    mind.bus.addListener('selectNewNode', (node) => setSelected(node));
    mind.bus.addListener('unselectNodes', () => setSelected(null));
    // fit the whole map, but never shrink below readable — a big map is panned, not squinted at
    requestAnimationFrame(() => {
      mind.scaleFit();
      const minScale = el.clientWidth < 600 ? 0.5 : 0.72;
      if (mind.scaleVal < minScale) {
        mind.scale(minScale);
        mind.toCenter();
      }
    });
    return () => {
      window.clearTimeout(changeTimer.current);
      mind.destroy?.();
      mindRef.current = null;
    };
    // the editor owns its state after mount; a different map is a different `key` on this component
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    mindRef.current?.changeTheme(getTheme(themeId).mind, true);
  }, [themeId]);

  const mind = () => mindRef.current;
  const current = () => mind()?.currentNode ?? undefined;
  const changed = () => { const m = mind(); if (m) onChangeRef.current?.(m.getData()); };

  async function act(fn: (m: MindElixirInstance) => Promise<void> | void, needsNode = true) {
    const m = mind();
    if (!m) return;
    if (needsNode && !m.currentNode) { toast.message('اختر عقدة أولاً بالضغط عليها'); return; }
    await fn(m);
    changed();
  }

  function setDir(d: 0 | 1 | 2) {
    const m = mind();
    if (!m) return;
    if (d === 0) m.initLeft(); else if (d === 1) m.initRight(); else m.initSide();
    setDirection(d);
    changed();
  }

  async function expandWithAi() {
    const m = mind();
    const el = m?.currentNode;
    if (!m || !el || !onExpand) { toast.message('اختر عقدة لأوسّعها'); return; }
    setExpanding(true);
    try {
      const path = pathToNode(m.nodeData, el.nodeObj.id);
      const children = await onExpand(path);
      if (!children.length) { toast.message('ما وجدت تفاصيل إضافية لهذه العقدة'); return; }
      for (const c of children.slice(0, 8)) await m.addChild(el, aiNodeToObj(c, 3));
      m.selectNode(el);
      changed();
      toast.success(`أضفت ${Math.min(children.length, 8)} فروع`);
    } catch (e) {
      toast.error(`تعذّر التوسيع: ${String((e as Error)?.message ?? e).slice(0, 80)}`);
    } finally {
      setExpanding(false);
    }
  }

  async function renderPng(): Promise<Blob | null> {
    const m = mind();
    if (!m) return null;
    const font = getComputedStyle(document.body).fontFamily;
    const css = `* { font-family: ${font}; } me-tpc { direction: rtl; unicode-bidi: plaintext; }`;
    try {
      const blob = await m.exportPng(false, css);
      if (blob) return blob;
    } catch { /* fall back below */ }
    const { default: html2canvas } = await import('html2canvas');
    const canvas = await html2canvas(m.map, { scale: 2, backgroundColor: getTheme(themeId).background });
    return await new Promise((r) => canvas.toBlob((b) => r(b), 'image/png'));
  }

  async function exportPng() {
    setExporting('png');
    try {
      const blob = await renderPng();
      if (blob) download(blob, `${safeName(title)}.png`);
    } finally { setExporting(null); }
  }

  async function exportPdf() {
    setExporting('pdf');
    try {
      const blob = await renderPng();
      if (!blob) return;
      const { jsPDF } = await import('jspdf');
      const url = URL.createObjectURL(blob);
      const img = await new Promise<HTMLImageElement>((res, rej) => {
        const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url;
      });
      const landscape = img.width >= img.height;
      const pdf = new jsPDF({ orientation: landscape ? 'landscape' : 'portrait', unit: 'pt', format: 'a4' });
      const pw = pdf.internal.pageSize.getWidth(), ph = pdf.internal.pageSize.getHeight(), mg = 24;
      // the whole map on one page when it fits; a very large map is tiled across pages at readable size
      const fit = Math.min((pw - mg * 2) / img.width, (ph - mg * 2) / img.height);
      const scale = Math.max(fit, Math.min(1, (pw - mg * 2) / img.width) * 0.6);
      const w = img.width * scale, h = img.height * scale;
      const pagesX = Math.ceil(w / (pw - mg * 2)), pagesY = Math.ceil(h / (ph - mg * 2));
      for (let y = 0; y < pagesY; y++) {
        for (let x = 0; x < pagesX; x++) {
          if (x || y) pdf.addPage();
          pdf.addImage(img, 'PNG', mg - x * (pw - mg * 2) + (pagesX === 1 ? (pw - mg * 2 - w) / 2 : 0), mg - y * (ph - mg * 2) + (pagesY === 1 ? (ph - mg * 2 - h) / 2 : 0), w, h);
        }
      }
      pdf.save(`${safeName(title)}.pdf`);
      URL.revokeObjectURL(url);
    } catch (e) {
      toast.error(`تعذّر تصدير PDF: ${String((e as Error)?.message ?? e).slice(0, 80)}`);
    } finally { setExporting(null); }
  }

  function exportJson() {
    const m = mind();
    if (!m) return;
    download(new Blob([m.getDataString()], { type: 'application/json' }), `${safeName(title)}.json`);
  }

  function saveNote(note: string) {
    const m = mind();
    const el = m?.currentNode;
    if (!m || !el) return;
    void m.reshapeNode(el, { note }).then(changed);
  }

  const btn = 'inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-semibold text-foreground hover:bg-background disabled:opacity-50';
  const theme = getTheme(themeId);

  return (
    <div className="overflow-hidden rounded-3xl border border-border bg-card shadow-sm" dir="rtl">
      <div className="flex flex-wrap items-center gap-0.5 border-b border-border bg-muted/40 px-2 py-1.5">
        <button type="button" className={btn} onClick={() => act((m) => m.addChild())} title="فرع جديد (Tab)"><Plus className="h-3.5 w-3.5" />{!compact && 'فرع'}</button>
        <button type="button" className={btn} onClick={() => act((m) => m.insertSibling('after'))} title="فرع شقيق (Enter)"><CornerDownLeft className="h-3.5 w-3.5" />{!compact && 'شقيق'}</button>
        <button type="button" className={btn} onClick={() => act((m) => m.removeNodes(m.currentNodes))} title="حذف (Delete)"><Trash2 className="h-3.5 w-3.5" /></button>
        <span className="mx-1 h-5 w-px bg-border" />
        <button type="button" className={btn} onClick={() => act((m) => m.undo(), false)} title="تراجع (Ctrl+Z)"><Undo2 className="h-3.5 w-3.5" /></button>
        <button type="button" className={btn} onClick={() => act((m) => m.redo(), false)} title="إعادة (Ctrl+Y)"><Redo2 className="h-3.5 w-3.5" /></button>
        <button type="button" className={btn} onClick={() => mind()?.scaleFit()} title="ملاءمة الشاشة"><Scan className="h-3.5 w-3.5" /></button>
        <span className="mx-1 h-5 w-px bg-border" />
        {onExpand && (
          <button type="button" className={cn(btn, 'text-primary')} onClick={expandWithAi} disabled={expanding} title="أضف فروعاً للعقدة المختارة من كتب المنصة">
            {expanding ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />} وسّع بالذكاء
          </button>
        )}
        <label className={cn(btn, 'cursor-pointer')} title="الاتجاه">
          <ArrowLeftRight className="h-3.5 w-3.5" />
          <select value={direction} onChange={(e) => setDir(Number(e.target.value) as 0 | 1 | 2)} className="bg-transparent text-xs outline-none">
            {DIRECTIONS.map((d) => <option key={d.value} value={d.value}>{d.label}</option>)}
          </select>
        </label>
        <label className={cn(btn, 'cursor-pointer')} title="الثيم">
          <Palette className="h-3.5 w-3.5" />
          <select value={themeId} onChange={(e) => onThemeChange?.(e.target.value as ArtifactThemeId)} className="bg-transparent text-xs outline-none">
            {ARTIFACT_THEMES.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
          </select>
        </label>
        <div className="ms-auto flex items-center gap-0.5">
          <button type="button" className={btn} onClick={exportPdf} disabled={!!exporting} title="PDF للخريطة كاملة">
            {exporting === 'pdf' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <FileText className="h-3.5 w-3.5" />} PDF
          </button>
          <button type="button" className={btn} onClick={exportPng} disabled={!!exporting} title="صورة PNG">
            {exporting === 'png' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ImageIcon className="h-3.5 w-3.5" />}
          </button>
          {!compact && <button type="button" className={btn} onClick={exportJson} title="ملف JSON"><FileJson className="h-3.5 w-3.5" /></button>}
          {onOpenFull && (
            <button type="button" className={cn(btn, 'text-primary')} onClick={onOpenFull} title="فتح بالمحرر الكامل">
              <Maximize2 className="h-3.5 w-3.5" />{!compact && 'المحرر الكامل'}
            </button>
          )}
        </div>
      </div>

      <div className="relative" style={{ height, background: theme.background }}>
        {/* the library computes positions in LTR; Arabic text inside each node still renders RTL */}
        <div ref={hostRef} dir="ltr" className="omni-mind-map h-full w-full" />
        {selected && (
          <div className="absolute bottom-3 right-3 z-10 w-72 max-w-[calc(100%-1.5rem)] rounded-2xl border border-border bg-card/95 p-3 text-sm shadow-lg backdrop-blur" dir="rtl">
            <p className="mb-1 font-bold text-foreground">{selected.topic}</p>
            <textarea
              key={selected.id}
              defaultValue={selected.note ?? ''}
              onBlur={(e) => e.target.value !== (selected.note ?? '') && saveNote(e.target.value)}
              placeholder="ملاحظة أو شرح لهذه الفكرة…"
              rows={3}
              className="w-full resize-none rounded-xl border border-border bg-background p-2 text-xs leading-relaxed text-foreground outline-none focus:border-primary/60"
            />
            <p className="mt-1 text-[10px] text-muted-foreground">Tab فرع · Enter شقيق · F2 تعديل · Del حذف</p>
          </div>
        )}
      </div>
    </div>
  );
}

export default MindMapEditor;
