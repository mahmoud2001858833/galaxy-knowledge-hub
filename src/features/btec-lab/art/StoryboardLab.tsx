import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Copy,
  Download,
  Film,
  Plus,
  Printer,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabChoice, LabPanel, LabReadouts, fmt } from '@/features/science-lab/LabKit';
import { canvasToPng } from '../shared/download';
import { useStored } from '../shared/useStored';
import { NumberInput } from '../shared/DraftInput';
import { drawStroke } from './brush';
import {
  ASPECT_RATIOS,
  type AspectRatio,
  CAMERA_ANGLES,
  CAMERA_MOVES,
  type CameraAngle,
  type CameraMove,
  MAX_PANELS,
  PRACTICE_BRIEFS,
  SHOT_SIZES,
  STORAGE_WARN_BYTES,
  type ShotSize,
  type StoryboardDoc,
  type StoryboardPanel,
  continuityNotes,
  createEmptyBoard,
  createPanel,
  drawCameraArrowOverlay,
  estimateStorageBytes,
  parseBoard,
  totalDuration,
} from './storyboard-model';
import { StoryboardCanvas } from './StoryboardCanvas';
import { StoryboardAnimaticPlayer, StoryboardShotLibrary } from './StoryboardAnimaticAndLibrary';

type BoardTab = 'editor' | 'animatic' | 'library';

const StoryboardLab: React.FC = () => {
  const [board, setBoard] = useStored<StoryboardDoc>('storyboard', () => createEmptyBoard(), parseBoard);
  const [tab, setTab] = useState<BoardTab>('editor');
  const [activeIdx, setActiveIdx] = useState(0);
  const [showArrows, setShowArrows] = useState(true);
  const [printCols, setPrintCols] = useState<6 | 9>(6);
  const [confirmReset, setConfirmReset] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  const safeIdx = Math.max(0, Math.min(board.panels.length - 1, activeIdx));
  const panel = board.panels[safeIdx];

  const storageBytes = useMemo(() => estimateStorageBytes(board), [board]);
  const storageWarn = storageBytes > STORAGE_WARN_BYTES;
  const notes = useMemo(() => continuityNotes(board), [board]);
  const runtime = useMemo(() => totalDuration(board), [board]);

  const updatePanel = (patch: Partial<StoryboardPanel>) => {
    setBoard((prev) => ({
      ...prev,
      panels: prev.panels.map((p, i) => (i === safeIdx ? { ...p, ...patch } : p)),
    }));
  };

  const addPanel = () => {
    if (board.panels.length >= MAX_PANELS) return;
    const nextIdx = safeIdx + 1;
    setBoard((prev) => {
      const panels = [...prev.panels];
      panels.splice(nextIdx, 0, createPanel(panels.length));
      return { ...prev, panels };
    });
    setActiveIdx(nextIdx);
  };

  const duplicatePanel = () => {
    if (board.panels.length >= MAX_PANELS) return;
    const nextIdx = safeIdx + 1;
    setBoard((prev) => {
      const src = prev.panels[safeIdx];
      const copy: StoryboardPanel = {
        ...src,
        id: `p-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        title: `${src.title} (نسخة)`,
        strokes: src.strokes.map((s) => ({ ...s, points: s.points.map((pt) => [...pt] as [number, number, number]) })),
      };
      const panels = [...prev.panels];
      panels.splice(nextIdx, 0, copy);
      return { ...prev, panels };
    });
    setActiveIdx(nextIdx);
  };

  const deletePanel = () => {
    if (board.panels.length <= 1) return;
    setBoard((prev) => ({
      ...prev,
      panels: prev.panels.filter((_, i) => i !== safeIdx),
    }));
    setActiveIdx(Math.max(0, safeIdx - 1));
  };

  const reorderPanel = (dir: -1 | 1) => {
    const target = safeIdx + dir;
    if (target < 0 || target >= board.panels.length) return;
    setBoard((prev) => {
      const panels = [...prev.panels];
      const [moved] = panels.splice(safeIdx, 1);
      panels.splice(target, 0, moved);
      return { ...prev, panels };
    });
    setActiveIdx(target);
  };

  const exportBoardPng = async () => {
    const dims = ASPECT_RATIOS.find((a) => a.id === board.aspect) ?? ASPECT_RATIOS[0];
    const cols = printCols === 9 ? 3 : 2;
    const rows = Math.ceil(board.panels.length / cols);
    const pad = 28;
    const cellW = 360;
    const frameH = Math.round((cellW * dims.h) / dims.w);
    const captionH = 88;
    const cellH = frameH + captionH;

    const canvas = document.createElement('canvas');
    canvas.width = cols * cellW + (cols + 1) * pad;
    canvas.height = 70 + rows * cellH + (rows + 1) * pad;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#f8f6f0';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 24px Cairo, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`${board.title} (${board.aspect} · ${fmt(runtime, 1)} ث)`, canvas.width - pad, 44);

    board.panels.forEach((p, i) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      // Right-to-left board order for Arabic reading
      const x = canvas.width - pad - (col + 1) * cellW - col * pad;
      const y = 70 + pad + row * (cellH + pad);

      // Frame box
      ctx.fillStyle = '#fcfbf7';
      ctx.fillRect(x, y, cellW, frameH);
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y, cellW, frameH);

      // Draw scaled strokes
      const layer = document.createElement('canvas');
      layer.width = dims.w;
      layer.height = dims.h;
      const lctx = layer.getContext('2d');
      if (lctx) {
        for (const s of p.strokes) drawStroke(lctx, s);
        if (showArrows) drawCameraArrowOverlay(lctx, p.cameraMove, dims.w, dims.h);
        ctx.drawImage(layer, x, y, cellW, frameH);
      }

      // Caption box
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x, y + frameH, cellW, captionH);
      ctx.strokeRect(x, y + frameH, cellW, captionH);

      const shotName = SHOT_SIZES.find((s) => s.id === p.shotSize)?.name ?? '';
      const moveName = CAMERA_MOVES.find((m) => m.id === p.cameraMove)?.name ?? '';

      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 14px Cairo, sans-serif';
      ctx.fillText(`#${i + 1} ${p.title} — ${p.duration}ث`, x + cellW - 10, y + frameH + 22);
      ctx.fillStyle = '#475569';
      ctx.font = '12px Cairo, sans-serif';
      ctx.fillText(`${shotName} · ${moveName}`, x + cellW - 10, y + frameH + 44);
      const line3 = [p.dialogue ? `حوار: ${p.dialogue}` : '', p.sound ? `صوت: ${p.sound}` : p.notes]
        .filter(Boolean)
        .join(' | ')
        .slice(0, 56);
      ctx.fillText(line3, x + cellW - 10, y + frameH + 68);
    });

    await canvasToPng(canvas, 'storyboard-sheet.png');
    setStatusMsg('تم تنزيل القصة المصوّرة كاملة بصيغة PNG.');
  };

  return (
    <div className="space-y-5">
      {/* Print stylesheet for clean 6-panel or 9-panel page output */}
      <style>{`
        @media print {
          body * { visibility: hidden; }
          .storyboard-print-area, .storyboard-print-area * { visibility: visible; }
          .storyboard-print-area {
            position: absolute;
            inset: 0;
            padding: 12mm;
            background: white;
            color: black;
          }
          .storyboard-print-grid-6 { display: grid; grid-template-columns: repeat(2, 1fr); gap: 8mm; }
          .storyboard-print-grid-9 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6mm; }
          .storyboard-print-card { break-inside: avoid; border: 1px solid #999; padding: 4mm; }
        }
      `}</style>

      {/* Top toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-border bg-card p-3.5 shadow-sm print:hidden">
        <LabChoice
          label="أقسام القصة المصوّرة"
          value={tab}
          onChange={(v) => setTab(v as BoardTab)}
          options={[
            { id: 'editor', label: 'محرر اللوحات' },
            { id: 'animatic', label: 'عرض الأنيماتيك' },
            { id: 'library', label: 'مكتبة اللقطات والزوايا' },
          ]}
        />

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 rounded-full border border-border bg-background p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setPrintCols(6)}
              className={`rounded-full px-2.5 py-1 font-bold ${printCols === 6 ? 'bg-primary text-primary-foreground' : 'text-muted-foreground'}`}
            >
              طباعة 6/صفحة
            </button>
            <button
              type="button"
              onClick={() => setPrintCols(9)}
              className={`rounded-full px-2.5 py-1 font-bold ${printCols === 9 ? 'bg-primary text-primary-foreground' : 'text-muted-foreground'}`}
            >
              طباعة 9/صفحة
            </button>
          </div>

          <Button type="button" size="sm" variant="outline" onClick={() => window.print()} className="gap-1.5">
            <Printer className="h-3.5 w-3.5" />
            طباعة
          </Button>
          <Button type="button" size="sm" onClick={exportBoardPng} className="gap-1.5">
            <Download className="h-3.5 w-3.5" />
            تصدير PNG
          </Button>
        </div>
      </div>

      {storageWarn && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-2xl border border-warning bg-warning/10 p-3 text-xs font-bold text-foreground print:hidden"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
          <span>
            حجم رسومات اللوحات اقترب من حد التخزين المحلي ({Math.round(storageBytes / 1024)} كيلوبايت). ننصح بتصدير القصة كصورة PNG أو تخفيف عدد الخطوط في اللقطات القديمة.
          </span>
        </div>
      )}

      {tab === 'editor' && (
        <div className="space-y-5 print:hidden">
          {/* Project settings & 3 Practice Briefs */}
          <LabPanel title="إعدادات المشروع وتمارين جاهزة (Practice Briefs)">
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_1.4fr]">
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <label htmlFor="sb-title" className="shrink-0 text-xs font-bold text-foreground">
                    عنوان القصة
                  </label>
                  <input
                    id="sb-title"
                    type="text"
                    value={board.title}
                    onChange={(e) => setBoard((prev) => ({ ...prev, title: e.target.value }))}
                    className="min-w-0 flex-1 rounded-xl border border-border bg-background px-3 py-1.5 text-xs font-bold text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                  />
                </div>
                <div className="space-y-1.5">
                  <div className="text-xs font-bold text-muted-foreground">نسبة الأبعاد (Aspect Ratio)</div>
                  <LabChoice
                    label="نسبة أبعاد الإطار"
                    value={board.aspect}
                    onChange={(v) => setBoard((prev) => ({ ...prev, aspect: v as AspectRatio }))}
                    options={ASPECT_RATIOS.map((a) => ({ id: a.id, label: a.id }))}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-xs font-bold text-muted-foreground">ابدأ من موجز تدريبي جاهز (3 تمارين):</div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {PRACTICE_BRIEFS.map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => {
                        setBoard(b.build());
                        setActiveIdx(0);
                        setStatusMsg(`تم تحميل موجز «${b.title}».`);
                      }}
                      className="rounded-2xl border border-border bg-background p-2.5 text-right transition hover:border-primary"
                    >
                      <div className="text-xs font-black text-foreground">{b.title}</div>
                      <p className="mt-1 line-clamp-2 text-[11px] text-muted-foreground">{b.goal}</p>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </LabPanel>

          {/* Main editor grid: panels strip + active panel canvas & metadata */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-[240px_1fr]">
            {/* Left panel list */}
            <LabPanel title={`اللوحات (${board.panels.length}/${MAX_PANELS})`}>
              <div className="space-y-2">
                <div className="flex flex-wrap gap-1.5">
                  <Button type="button" size="sm" onClick={addPanel} disabled={board.panels.length >= MAX_PANELS} className="flex-1 gap-1">
                    <Plus className="h-3.5 w-3.5" />
                    لوحة
                  </Button>
                  <Button type="button" size="sm" variant="outline" onClick={duplicatePanel} disabled={board.panels.length >= MAX_PANELS} aria-label="تكرار اللوحة">
                    <Copy className="h-3.5 w-3.5" />
                  </Button>
                  <Button type="button" size="sm" variant="outline" onClick={() => reorderPanel(-1)} disabled={safeIdx === 0} aria-label="نقل للأعلى">
                    <ArrowUp className="h-3.5 w-3.5" />
                  </Button>
                  <Button type="button" size="sm" variant="outline" onClick={() => reorderPanel(1)} disabled={safeIdx === board.panels.length - 1} aria-label="نقل للأسفل">
                    <ArrowDown className="h-3.5 w-3.5" />
                  </Button>
                  <Button type="button" size="sm" variant="outline" onClick={deletePanel} disabled={board.panels.length <= 1} aria-label="حذف اللوحة">
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>

                <div className="max-h-[420px] space-y-1.5 overflow-y-auto pe-1">
                  {board.panels.map((p, idx) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setActiveIdx(idx)}
                      className={`w-full rounded-xl border px-3 py-2 text-right text-xs transition ${
                        idx === safeIdx
                          ? 'border-primary bg-primary/10 text-primary'
                          : 'border-border bg-background text-foreground hover:border-primary/40'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1 font-black">
                        <span className="truncate">
                          {idx + 1}. {p.title || `لقطة ${idx + 1}`}
                        </span>
                        <span className="shrink-0 font-mono text-[10px] text-muted-foreground" dir="ltr">
                          {p.duration}s
                        </span>
                      </div>
                      <div className="mt-0.5 text-[10px] text-muted-foreground">
                        {SHOT_SIZES.find((s) => s.id === p.shotSize)?.name} ·{' '}
                        {CAMERA_MOVES.find((m) => m.id === p.cameraMove)?.name}
                      </div>
                    </button>
                  ))}
                </div>

                {/* Reset button with inline confirmation */}
                <div className="border-t border-border pt-2">
                  {!confirmReset ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => setConfirmReset(true)}
                      className="w-full gap-1.5 text-destructive hover:text-destructive"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      ابدأ من جديد
                    </Button>
                  ) : (
                    <div className="space-y-2 rounded-xl border border-destructive/40 bg-destructive/10 p-2.5 text-xs">
                      <p className="font-bold text-foreground">مسح كل اللوحات والبدء بقصة فارغة؟</p>
                      <div className="flex gap-1.5">
                        <Button
                          type="button"
                          size="sm"
                          variant="destructive"
                          onClick={() => {
                            setBoard(createEmptyBoard());
                            setActiveIdx(0);
                            setConfirmReset(false);
                            setStatusMsg('تم إنشاء قصة مصوّرة جديدة.');
                          }}
                        >
                          نعم
                        </Button>
                        <Button type="button" size="sm" variant="outline" onClick={() => setConfirmReset(false)}>
                          إلغاء
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </LabPanel>

            {/* Right: drawing stage + panel metadata */}
            <div className="space-y-4">
              <LabPanel title={`رسم اللوحة ${safeIdx + 1}: ${panel.title}`}>
                <div className="space-y-4">
                  <StoryboardCanvas
                    aspect={board.aspect}
                    strokes={panel.strokes}
                    cameraMove={panel.cameraMove}
                    showArrows={showArrows}
                    onChangeStrokes={(strokes) => updatePanel({ strokes })}
                  />

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="space-y-1">
                      <label htmlFor="panel-title" className="text-xs font-bold text-muted-foreground">
                        عنوان اللقطة
                      </label>
                      <input
                        id="panel-title"
                        type="text"
                        value={panel.title}
                        onChange={(e) => updatePanel({ title: e.target.value })}
                        className="w-full min-w-0 rounded-xl border border-border bg-background px-2.5 py-1.5 text-xs font-bold text-foreground"
                      />
                    </div>

                    <div className="space-y-1">
                      <label htmlFor="panel-shot" className="text-xs font-bold text-muted-foreground">
                        حجم اللقطة (Shot Size)
                      </label>
                      <select
                        id="panel-shot"
                        value={panel.shotSize}
                        onChange={(e) => updatePanel({ shotSize: e.target.value as ShotSize })}
                        className="w-full rounded-xl border border-border bg-background px-2.5 py-1.5 text-xs font-bold text-foreground"
                      >
                        {SHOT_SIZES.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label htmlFor="panel-angle" className="text-xs font-bold text-muted-foreground">
                        زاوية الكاميرا (Angle)
                      </label>
                      <select
                        id="panel-angle"
                        value={panel.angle}
                        onChange={(e) => updatePanel({ angle: e.target.value as CameraAngle })}
                        className="w-full rounded-xl border border-border bg-background px-2.5 py-1.5 text-xs font-bold text-foreground"
                      >
                        {CAMERA_ANGLES.map((a) => (
                          <option key={a.id} value={a.id}>
                            {a.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label htmlFor="panel-move" className="text-xs font-bold text-muted-foreground">
                        حركة الكاميرا (Movement)
                      </label>
                      <select
                        id="panel-move"
                        value={panel.cameraMove}
                        onChange={(e) => updatePanel({ cameraMove: e.target.value as CameraMove })}
                        className="w-full rounded-xl border border-border bg-background px-2.5 py-1.5 text-xs font-bold text-foreground"
                      >
                        {CAMERA_MOVES.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div className="space-y-1">
                      <label htmlFor="panel-dur" className="text-xs font-bold text-muted-foreground">
                        المدة (بالثواني)
                      </label>
                      <NumberInput
                        id="panel-dur"
                        min={0.5}
                        max={30}
                        step={0.5}
                        value={panel.duration}
                        onNumber={(n) => updatePanel({ duration: Math.max(0.5, Math.min(30, Number(n.toFixed(1)))) })}
                        dir="ltr"
                        className="w-full rounded-xl border border-border bg-background px-2.5 py-1.5 text-left font-mono text-xs text-foreground"
                      />
                    </div>
                    <div className="space-y-1">
                      <label htmlFor="panel-sound" className="text-xs font-bold text-muted-foreground">
                        الصوت والمؤثرات (SFX / Music)
                      </label>
                      <input
                        id="panel-sound"
                        type="text"
                        placeholder="مثال: خطوات سريعة وموسيقى هادئة"
                        value={panel.sound}
                        onChange={(e) => updatePanel({ sound: e.target.value })}
                        className="w-full min-w-0 rounded-xl border border-border bg-background px-2.5 py-1.5 text-xs text-foreground"
                      />
                    </div>
                    <div className="flex items-end pb-1">
                      <label className="flex items-center gap-2 text-xs font-bold text-foreground">
                        <input
                          type="checkbox"
                          checked={showArrows}
                          onChange={(e) => setShowArrows(e.target.checked)}
                          className="h-4 w-4 accent-primary"
                        />
                        أظهر أسهم حركة الكاميرا على الإطار
                      </label>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="space-y-1">
                      <label htmlFor="panel-dialogue" className="text-xs font-bold text-muted-foreground">
                        الحوار / التعليق الصوتي (Dialogue)
                      </label>
                      <textarea
                        id="panel-dialogue"
                        rows={2}
                        value={panel.dialogue}
                        onChange={(e) => updatePanel({ dialogue: e.target.value })}
                        placeholder="ما يُقال في هذه اللقطة..."
                        className="w-full rounded-xl border border-border bg-background p-2.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                      />
                    </div>
                    <div className="space-y-1">
                      <label htmlFor="panel-notes" className="text-xs font-bold text-muted-foreground">
                        ملاحظات الإخراج والإضاءة (Notes)
                      </label>
                      <textarea
                        id="panel-notes"
                        rows={2}
                        value={panel.notes}
                        onChange={(e) => updatePanel({ notes: e.target.value })}
                        placeholder="الإضاءة، الانتقال، حركة الممثل..."
                        className="w-full rounded-xl border border-border bg-background p-2.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                      />
                    </div>
                  </div>
                </div>
              </LabPanel>

              {/* Continuity advice panel */}
              <LabPanel title="ملاحظات التسلسل البصري (Continuity Advice)">
                {notes.length === 0 ? (
                  <p className="text-xs font-bold text-success">
                    تسلسل اللقطات متوازن: توجد لقطة تأسيسية وتنوع جيد في أحجام اللقطات والمدد.
                  </p>
                ) : (
                  <ul className="space-y-2 text-xs leading-relaxed text-foreground">
                    {notes.map((n) => (
                      <li key={n.id} className="flex items-start justify-between gap-2 rounded-xl border border-border bg-background px-3 py-2">
                        <span>{n.text}</span>
                        <button
                          type="button"
                          onClick={() => setActiveIdx(n.panelIndex)}
                          className="shrink-0 font-bold text-primary underline"
                        >
                          اللوحة {n.panelIndex + 1}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </LabPanel>

              <LabReadouts
                items={[
                  { label: 'عدد اللوحات', value: String(board.panels.length) },
                  { label: 'المدة الإجمالية', value: fmt(runtime, 1), unit: 'ث', tone: 'gold' },
                  { label: 'نسبة الأبعاد', value: board.aspect, tone: 'success' },
                  { label: 'حجم التخزين', value: String(Math.max(1, Math.round(storageBytes / 1024))), unit: 'KB', tone: storageWarn ? 'warning' : 'primary' },
                ]}
              />

              {statusMsg && (
                <div aria-live="polite" className="rounded-2xl border border-border bg-accent/40 px-4 py-2 text-xs font-bold text-accent-foreground">
                  {statusMsg}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {tab === 'animatic' && (
        <div className="print:hidden">
          <StoryboardAnimaticPlayer board={board} />
        </div>
      )}

      {tab === 'library' && (
        <div className="print:hidden">
          <StoryboardShotLibrary />
        </div>
      )}

      {/* Dedicated Print View (hidden on screen, rendered on print) */}
      <div className="storyboard-print-area hidden print:block">
        <div className="mb-4 flex items-center justify-between border-b pb-2">
          <h2 className="text-lg font-black">{board.title}</h2>
          <span className="text-xs">
            <Film className="inline h-3.5 w-3.5" /> {board.panels.length} لوحات · {fmt(runtime, 1)} ث · {board.aspect}
          </span>
        </div>
        <div className={printCols === 9 ? 'storyboard-print-grid-9' : 'storyboard-print-grid-6'}>
          {board.panels.map((p, idx) => (
            <div key={p.id} className="storyboard-print-card text-xs">
              <div className="mb-1 flex justify-between font-bold">
                <span>
                  {idx + 1}. {p.title}
                </span>
                <span dir="ltr">{p.duration}s</span>
              </div>
              <PrintPanelSvg aspect={board.aspect} strokes={p.strokes} />
              <div className="mt-1 space-y-0.5 text-[10px]">
                <div>
                  <strong>اللقطة:</strong> {SHOT_SIZES.find((s) => s.id === p.shotSize)?.name} ·{' '}
                  {CAMERA_ANGLES.find((a) => a.id === p.angle)?.name} ·{' '}
                  {CAMERA_MOVES.find((m) => m.id === p.cameraMove)?.name}
                </div>
                {p.dialogue && (
                  <div>
                    <strong>الحوار:</strong> {p.dialogue}
                  </div>
                )}
                {p.sound && (
                  <div>
                    <strong>الصوت:</strong> {p.sound}
                  </div>
                )}
                {p.notes && (
                  <div>
                    <strong>ملاحظات:</strong> {p.notes}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

const PrintPanelSvg: React.FC<{ aspect: AspectRatio; strokes: StoryboardPanel['strokes'] }> = ({ aspect, strokes }) => {
  const dims = ASPECT_RATIOS.find((a) => a.id === aspect) ?? ASPECT_RATIOS[0];
  return (
    <svg viewBox={`0 0 ${dims.w} ${dims.h}`} className="block w-full border border-border bg-card">
      {strokes.map((s, si) => {
        if (s.tool === 'eraser' || s.points.length === 0) return null;
        const pts = s.points.map(([x, y]) => `${x},${y}`).join(' ');
        return (
          <polyline
            key={si}
            points={pts}
            fill="none"
            stroke={s.color}
            strokeWidth={s.size}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        );
      })}
    </svg>
  );
};

export default StoryboardLab;
