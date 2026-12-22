import React, { useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Download, ImagePlus, MapPin, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabPanel, token } from '@/features/science-lab/LabKit';
import { canvasToPng } from '../shared/download';
import { readImage } from '../shared/imageFile';
import { PRINCIPLES, PRINCIPLE_MAP, type PrincipleId } from './principles';

export interface AnalysisPin {
  id: string;
  x: number; // 0..1
  y: number; // 0..1
  principleId: PrincipleId;
  note: string;
}

interface AnalyzeProps {
  pins: AnalysisPin[];
  workTitle: string;
  onChangePins: (pins: AnalysisPin[]) => void;
  onChangeTitle: (title: string) => void;
}

function drawSampleArtwork(canvas: HTMLCanvasElement, kind: 'poster' | 'geometric') {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  ctx.fillStyle = token('--card');
  ctx.fillRect(0, 0, w, h);
  if (kind === 'poster') {
    ctx.fillStyle = token('--primary', 0.16);
    ctx.fillRect(0, 0, w * 0.62, h);
    ctx.fillStyle = token('--primary');
    ctx.beginPath();
    ctx.arc(w * 0.36, h * 0.48, Math.min(w, h) * 0.24, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = token('--gold');
    ctx.fillRect(w * 0.68, h * 0.22, w * 0.22, h * 0.12);
    ctx.fillStyle = token('--foreground');
    ctx.fillRect(w * 0.68, h * 0.42, w * 0.2, 14);
    ctx.fillStyle = token('--muted-foreground', 0.6);
    ctx.fillRect(w * 0.68, h * 0.5, w * 0.16, 10);
    ctx.fillRect(w * 0.68, h * 0.56, w * 0.18, 10);
  } else {
    ctx.fillStyle = token('--muted');
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = i === 4 ? token('--chart-5') : token('--primary', 0.35 + i * 0.1);
      const bh = 70 + i * 42;
      ctx.fillRect(60 + i * 98, h - 60 - bh, 64, bh);
    }
    ctx.strokeStyle = token('--gold');
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(60, h - 100);
    ctx.quadraticCurveTo(w * 0.5, h * 0.2, w - 60, 80);
    ctx.stroke();
  }
}

export const PrinciplesAnalyze: React.FC<AnalyzeProps> = ({ pins, workTitle, onChangePins, onChangeTitle }) => {
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [imgSize, setImgSize] = useState<{ w: number; h: number }>({ w: 720, h: 480 });
  const [selectedPinId, setSelectedPinId] = useState<string | null>(pins[0]?.id ?? null);
  const [error, setError] = useState<string | null>(null);
  const [exportMsg, setExportMsg] = useState<string | null>(null);
  const imgCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const loadSample = (kind: 'poster' | 'geometric') => {
    const c = document.createElement('canvas');
    c.width = 720;
    c.height = 480;
    drawSampleArtwork(c, kind);
    imgCanvasRef.current = c;
    setImgSize({ w: c.width, h: c.height });
    setImageUrl(c.toDataURL('image/png'));
    setError(null);
  };

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    try {
      const c = await readImage(file, 1200);
      imgCanvasRef.current = c;
      setImgSize({ w: c.width, h: c.height });
      setImageUrl(c.toDataURL('image/png'));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر فتح الصورة.');
    } finally {
      e.target.value = '';
    }
  };

  const addPinAt = (x: number, y: number) => {
    const id = `pin-${Date.now()}-${pins.length}`;
    const next: AnalysisPin = {
      id,
      x: Math.max(0.03, Math.min(0.97, x)),
      y: Math.max(0.03, Math.min(0.97, y)),
      principleId: 'balance',
      note: '',
    };
    onChangePins([...pins, next]);
    setSelectedPinId(id);
  };

  const handleStageClick = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!imageUrl || !stageRef.current) return;
    if ((e.target as HTMLElement).closest('button')) return;
    const rect = stageRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    addPinAt(x, y);
  };

  const updatePin = (id: string, patch: Partial<AnalysisPin>) => {
    onChangePins(pins.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  };

  const removePin = (id: string) => {
    const rest = pins.filter((p) => p.id !== id);
    onChangePins(rest);
    if (selectedPinId === id) setSelectedPinId(rest[0]?.id ?? null);
  };

  const nudgePin = (dx: number, dy: number) => {
    if (!selectedPinId) return;
    const cur = pins.find((p) => p.id === selectedPinId);
    if (!cur) return;
    updatePin(cur.id, {
      x: Math.max(0.03, Math.min(0.97, cur.x + dx)),
      y: Math.max(0.03, Math.min(0.97, cur.y + dy)),
    });
  };

  const exportSheet = async () => {
    const src = imgCanvasRef.current;
    if (!src) return;
    setExportMsg(null);
    const outW = 1200;
    const pad = 48;
    const drawW = outW - pad * 2;
    const drawH = Math.round((src.height / src.width) * drawW);
    const headerH = 84;
    const rowH = 74;
    const listH = Math.max(120, pins.length * rowH + 64);
    const outH = headerH + drawH + 36 + listH + pad;

    const canvas = document.createElement('canvas');
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = token('--card');
    ctx.fillRect(0, 0, outW, outH);

    // Header
    ctx.direction = 'rtl';
    ctx.textAlign = 'right';
    ctx.fillStyle = token('--foreground');
    ctx.font = '800 30px Cairo, sans-serif';
    ctx.fillText(workTitle.trim() || 'ورقة تحليل عمل فني', outW - pad, 56);
    ctx.fillStyle = token('--muted-foreground');
    ctx.font = '600 18px Cairo, sans-serif';
    ctx.fillText(`عدد العلامات: ${pins.length}`, pad + 180, 54);

    // Artwork
    ctx.drawImage(src, pad, headerH, drawW, drawH);
    ctx.strokeStyle = token('--border');
    ctx.lineWidth = 2;
    ctx.strokeRect(pad, headerH, drawW, drawH);

    // Pins on artwork
    pins.forEach((p, idx) => {
      const px = pad + p.x * drawW;
      const py = headerH + p.y * drawH;
      ctx.beginPath();
      ctx.arc(px, py, 18, 0, Math.PI * 2);
      ctx.fillStyle = token('--primary');
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = token('--card');
      ctx.stroke();

      ctx.fillStyle = token('--primary-foreground');
      ctx.font = '800 16px Cairo, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(idx + 1), px, py + 1);
    });

    // Notes list
    const listY = headerH + drawH + 40;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = token('--foreground');
    ctx.font = '800 22px Cairo, sans-serif';
    ctx.fillText('ملاحظات التحليل البصري', outW - pad, listY);

    if (pins.length === 0) {
      ctx.fillStyle = token('--muted-foreground');
      ctx.font = '500 17px Cairo, sans-serif';
      ctx.fillText('لم تُضف علامات بعد.', outW - pad, listY + 42);
    } else {
      pins.forEach((p, idx) => {
        const y = listY + 34 + idx * rowH;
        ctx.fillStyle = token('--background');
        ctx.fillRect(pad, y, drawW, rowH - 12);
        ctx.strokeStyle = token('--border');
        ctx.lineWidth = 1.5;
        ctx.strokeRect(pad, y, drawW, rowH - 12);

        const info = PRINCIPLE_MAP[p.principleId];
        ctx.fillStyle = token('--primary');
        ctx.font = '800 18px Cairo, sans-serif';
        ctx.fillText(`${idx + 1}. ${info.name} (${info.en})`, outW - pad - 18, y + 26);

        ctx.fillStyle = token('--foreground');
        ctx.font = '500 16px Cairo, sans-serif';
        const noteText = p.note.trim() || 'دون ملاحظة مكتوبة.';
        ctx.fillText(noteText.slice(0, 96), outW - pad - 18, y + 52);
      });
    }

    await canvasToPng(canvas, 'work-analysis-sheet.png');
    setExportMsg('تم تنزيل ورقة التحليل بصيغة PNG.');
  };

  const selectedPin = pins.find((p) => p.id === selectedPinId) ?? null;

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
      <LabPanel title="مساحة العمل الفني — انقر على الصورة لإضافة علامة">
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp,image/gif,image/bmp" onChange={handleFile} className="sr-only" id="analyze-image-upload" />
            <Button type="button" size="sm" onClick={() => fileRef.current?.click()} className="gap-1.5">
              <ImagePlus className="h-4 w-4" />
              افتح صورة من جهازك
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={() => loadSample('poster')}>
              مثال: ملصق بسيط
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={() => loadSample('geometric')}>
              مثال: تكوين هندسي
            </Button>
            {imageUrl && (
              <Button type="button" size="sm" variant="outline" onClick={() => addPinAt(0.5, 0.5)} className="gap-1.5">
                <MapPin className="h-4 w-4" />
                أضف علامة بالوسط
              </Button>
            )}
          </div>

          {error && (
            <p className="rounded-xl border border-destructive/40 bg-destructive/10 p-3 text-xs font-bold text-destructive" aria-live="polite">
              {error}
            </p>
          )}

          {imageUrl ? (
            <div
              ref={stageRef}
              onPointerDown={handleStageClick}
              className="relative mx-auto w-full cursor-crosshair overflow-hidden rounded-2xl border border-border bg-background select-none"
              style={{ aspectRatio: `${imgSize.w} / ${imgSize.h}`, touchAction: 'none' }}
              role="img"
              aria-label={`مساحة تحليل الصورة وعليها ${pins.length} علامات`}
            >
              <img src={imageUrl} alt="العمل الفني قيد التحليل" className="block h-full w-full object-contain pointer-events-none" />
              {pins.map((pin, idx) => {
                const active = pin.id === selectedPinId;
                return (
                  <button
                    key={pin.id}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedPinId(pin.id);
                    }}
                    aria-label={`علامة ${idx + 1}: ${PRINCIPLE_MAP[pin.principleId].name}`}
                    className={`absolute flex h-7 w-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 text-xs font-black shadow transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                      active ? 'border-card bg-gold text-gold-foreground scale-110' : 'border-card bg-primary text-primary-foreground'
                    }`}
                    style={{ left: `${pin.x * 100}%`, top: `${pin.y * 100}%` }}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="flex min-h-[260px] flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-border bg-background/60 p-6 text-center">
              <ImagePlus className="h-8 w-8 text-muted-foreground" aria-hidden />
              <p className="max-w-sm text-sm font-bold text-foreground">افتح صورة عمل فني أو ملصق من جهازك لتحديد مبادئ التصميم عليه.</p>
              <p className="text-xs text-muted-foreground">تبقى الصورة على جهازك فقط ولا تُرفع إلى أي خادم. يمكنك أيضا تجربة أحد المثالين أعلاه.</p>
            </div>
          )}

          {selectedPin && imageUrl && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border bg-background p-2.5 text-xs">
              <span className="font-bold text-muted-foreground">تحريك العلامة المحددة بلوحة المفاتيح أو الأزرار:</span>
              <div className="flex items-center gap-1" dir="ltr">
                <Button type="button" size="icon" variant="outline" className="h-7 w-7" onClick={() => nudgePin(-0.02, 0)} aria-label="تحريك لليسار"><ArrowLeft className="h-3.5 w-3.5" /></Button>
                <Button type="button" size="icon" variant="outline" className="h-7 w-7" onClick={() => nudgePin(0, -0.02)} aria-label="تحريك للأعلى"><ArrowUp className="h-3.5 w-3.5" /></Button>
                <Button type="button" size="icon" variant="outline" className="h-7 w-7" onClick={() => nudgePin(0, 0.02)} aria-label="تحريك للأسفل"><ArrowDown className="h-3.5 w-3.5" /></Button>
                <Button type="button" size="icon" variant="outline" className="h-7 w-7" onClick={() => nudgePin(0.02, 0)} aria-label="تحريك لليمين"><ArrowRight className="h-3.5 w-3.5" /></Button>
              </div>
            </div>
          )}
        </div>
      </LabPanel>

      <div className="space-y-4">
        <LabPanel title="بطاقة التحليل">
          <div className="space-y-3">
            <div className="space-y-1">
              <label htmlFor="analysis-work-title" className="text-xs font-bold text-foreground">اسم العمل الفني</label>
              <input
                id="analysis-work-title"
                type="text"
                value={workTitle}
                onChange={(e) => onChangeTitle(e.target.value)}
                placeholder="مثال: ملصق معرض المدرسة"
                className="w-full min-w-0 rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>

            {pins.length === 0 ? (
              <p className="rounded-xl bg-muted/50 p-3 text-xs leading-relaxed text-muted-foreground">
                بعد فتح الصورة، انقر على أي موضع فيها لتضع علامة وتربطها بمبدأ تصميم مع ملاحظتك الخاصة. لا يوجد تقييم تلقائي هنا؛ التحليل يعكس قراءتك الفنية.
              </p>
            ) : (
              <div className="max-h-[340px] space-y-2.5 overflow-y-auto pe-1">
                {pins.map((pin, idx) => {
                  const active = pin.id === selectedPinId;
                  return (
                    <div
                      key={pin.id}
                      onClick={() => setSelectedPinId(pin.id)}
                      className={`space-y-2 rounded-2xl border p-3 transition ${active ? 'border-primary bg-primary/5' : 'border-border bg-background'}`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-black text-foreground">
                          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-primary text-[11px] text-primary-foreground">{idx + 1}</span>
                          علامة رقم {idx + 1}
                        </span>
                        <Button type="button" size="icon" variant="ghost" className="h-7 w-7 text-destructive" onClick={() => removePin(pin.id)} aria-label={`حذف العلامة ${idx + 1}`}>
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>

                      <div className="space-y-1">
                        <label htmlFor={`pin-principle-${pin.id}`} className="text-[11px] font-bold text-muted-foreground">المبدأ المرتبط</label>
                        <select
                          id={`pin-principle-${pin.id}`}
                          value={pin.principleId}
                          onChange={(e) => updatePin(pin.id, { principleId: e.target.value as PrincipleId })}
                          className="w-full rounded-xl border border-border bg-card px-2.5 py-1.5 text-xs font-bold text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                        >
                          {PRINCIPLES.map((pr) => (
                            <option key={pr.id} value={pr.id}>{pr.name} ({pr.en})</option>
                          ))}
                        </select>
                      </div>

                      <div className="space-y-1">
                        <label htmlFor={`pin-note-${pin.id}`} className="text-[11px] font-bold text-muted-foreground">ملاحظتك</label>
                        <textarea
                          id={`pin-note-${pin.id}`}
                          rows={2}
                          value={pin.note}
                          onChange={(e) => updatePin(pin.id, { note: e.target.value })}
                          placeholder="كيف استُخدم هذا المبدأ هنا وما أثره؟"
                          className="w-full rounded-xl border border-border bg-card px-2.5 py-1.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <Button type="button" className="w-full gap-2" disabled={!imageUrl} onClick={exportSheet}>
              <Download className="h-4 w-4" />
              نزّل ورقة التحليل صورة PNG
            </Button>
            {exportMsg && (
              <p className="text-xs font-bold text-success" aria-live="polite">{exportMsg}</p>
            )}
          </div>
        </LabPanel>
      </div>
    </div>
  );
};
