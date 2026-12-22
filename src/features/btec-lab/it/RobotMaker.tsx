import React, { useMemo, useState } from 'react';
import { Check, CheckCircle2, Copy, Play, Share2, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabChoice, LabPanel, LabSlider } from '@/features/science-lab/LabKit';
import { cn } from '@/lib/utils';
import {
  decodeShareCode,
  encodeShareCode,
  run,
  validateLevel,
  type Dir,
  type RobotLevel,
  type RobotProgram,
} from './robot-engine';

interface RobotMakerProps {
  currentProgram: RobotProgram;
  onPlayCustomLevel: (level: RobotLevel) => void;
}

type MakerTool = 'wall' | 'item' | 'drop' | 'start' | 'goal' | 'clear';

const DEFAULT_CUSTOM: RobotLevel = {
  id: 'custom-1',
  group: 'تحديات',
  title: 'متاهتي الخاصة',
  goalText: 'أوصل الروبوت إلى علم الهدف واجمع العناصر.',
  width: 6,
  height: 5,
  walls: [
    [2, 0], [2, 1], [2, 2],
    [4, 2], [4, 3], [4, 4],
  ],
  start: { x: 0, y: 1, dir: 'E' },
  goal: { x: 5, y: 1 },
  items: [[1, 3]],
  dropZones: [],
  par: 8,
};

export const RobotMaker: React.FC<RobotMakerProps> = ({ currentProgram, onPlayCustomLevel }) => {
  const [draft, setDraft] = useState<RobotLevel>(DEFAULT_CUSTOM);
  const [tool, setTool] = useState<MakerTool>('wall');
  const [solvedByMaker, setSolvedByMaker] = useState(false);
  const [testMsg, setTestMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [copied, setCopied] = useState(false);

  // Import state
  const [importText, setImportText] = useState('');
  const [importMsg, setImportMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const updateDraft = (updater: (prev: RobotLevel) => RobotLevel) => {
    setDraft((prev) => updater(prev));
    setSolvedByMaker(false);
    setTestMsg(null);
  };

  const resize = (nextW: number, nextH: number) => {
    updateDraft((prev) => ({
      ...prev,
      width: nextW,
      height: nextH,
      walls: prev.walls.filter(([x, y]) => x < nextW && y < nextH),
      items: (prev.items ?? []).filter(([x, y]) => x < nextW && y < nextH),
      dropZones: (prev.dropZones ?? []).filter(([x, y]) => x < nextW && y < nextH),
      start: {
        ...prev.start,
        x: Math.min(prev.start.x, nextW - 1),
        y: Math.min(prev.start.y, nextH - 1),
      },
      goal: {
        x: Math.min(prev.goal.x, nextW - 1),
        y: Math.min(prev.goal.y, nextH - 1),
      },
    }));
  };

  const toggleCell = (x: number, y: number) => {
    const isStart = draft.start.x === x && draft.start.y === y;
    const isGoal = draft.goal.x === x && draft.goal.y === y;

    updateDraft((prev) => {
      const rm = (list?: [number, number][]) => (list ?? []).filter(([cx, cy]) => !(cx === x && cy === y));
      const has = (list?: [number, number][]) => (list ?? []).some(([cx, cy]) => cx === x && cy === y);

      if (tool === 'start') {
        if (isGoal) return prev;
        return { ...prev, start: { ...prev.start, x, y }, walls: rm(prev.walls) };
      }
      if (tool === 'goal') {
        if (isStart) return prev;
        return { ...prev, goal: { x, y }, walls: rm(prev.walls) };
      }
      if (tool === 'wall') {
        if (isStart || isGoal) return prev;
        const walls = has(prev.walls) ? rm(prev.walls) : [...prev.walls, [x, y] as [number, number]];
        return { ...prev, walls, items: rm(prev.items), dropZones: rm(prev.dropZones) };
      }
      if (tool === 'item') {
        if (has(prev.walls)) return prev;
        const items = has(prev.items) ? rm(prev.items) : [...(prev.items ?? []), [x, y] as [number, number]];
        return { ...prev, items };
      }
      if (tool === 'drop') {
        if (has(prev.walls)) return prev;
        const dropZones = has(prev.dropZones)
          ? rm(prev.dropZones)
          : [...(prev.dropZones ?? []), [x, y] as [number, number]];
        return { ...prev, dropZones };
      }
      return { ...prev, walls: rm(prev.walls), items: rm(prev.items), dropZones: rm(prev.dropZones) };
    });
  };

  const handleVerifySolvable = () => {
    const valid = validateLevel(draft);
    if (!valid.ok) {
      setSolvedByMaker(false);
      setTestMsg({ ok: false, text: valid.error });
      return;
    }
    const res = run(valid.level, currentProgram);
    if (res.ok) {
      setSolvedByMaker(true);
      setTestMsg({
        ok: true,
        text: `تم التحقق! برنامجك الحالي يحل المستوى في ${res.commands} أمرا. يمكنك الآن نسخ رمز المشاركة.`,
      });
    } else {
      setSolvedByMaker(false);
      setTestMsg({
        ok: false,
        text: `لم ينجح الحل بعد: ${res.reason ?? 'راجع برنامجك في محرر الأوامر ثم أعد الاختبار.'}`,
      });
    }
  };

  const shareCode = useMemo(() => (solvedByMaker ? encodeShareCode(draft) : ''), [solvedByMaker, draft]);

  const handleCopyShare = async () => {
    if (!shareCode) return;
    try {
      await navigator.clipboard.writeText(shareCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard blocked */
    }
  };

  const handleImport = () => {
    const decoded = decodeShareCode(importText);
    if (!decoded.ok) {
      setImportMsg({ ok: false, text: decoded.error });
      return;
    }
    setDraft(decoded.level);
    setSolvedByMaker(false);
    setImportMsg({ ok: true, text: `تم استيراد المستوى «${decoded.level.title}» بنجاح!` });
    onPlayCustomLevel(decoded.level);
  };

  const wallSet = new Set(draft.walls.map(([x, y]) => `${x},${y}`));
  const itemSet = new Set((draft.items ?? []).map(([x, y]) => `${x},${y}`));
  const dropSet = new Set((draft.dropZones ?? []).map(([x, y]) => `${x},${y}`));

  return (
    <div className="space-y-4">
      <LabPanel title="صانع المستويات (Level Maker)">
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block space-y-1 text-xs">
              <span className="font-bold text-muted-foreground">اسم المستوى</span>
              <input
                type="text"
                value={draft.title}
                onChange={(e) => updateDraft((p) => ({ ...p, title: e.target.value }))}
                className="w-full rounded-xl border border-border bg-background px-3 py-1.5 text-sm font-bold text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </label>
            <label className="block space-y-1 text-xs">
              <span className="font-bold text-muted-foreground">وصف المهمة</span>
              <input
                type="text"
                value={draft.goalText}
                onChange={(e) => updateDraft((p) => ({ ...p, goalText: e.target.value }))}
                className="w-full rounded-xl border border-border bg-background px-3 py-1.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <LabSlider label="العرض" value={draft.width} min={4} max={10} onChange={(w) => resize(w, draft.height)} />
            <LabSlider label="الارتفاع" value={draft.height} min={4} max={8} onChange={(h) => resize(draft.width, h)} />
            <LabSlider label="الحد المثالي للأوامر (Par)" value={draft.par} min={1} max={30} onChange={(par) => updateDraft((p) => ({ ...p, par }))} />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <LabChoice
              label="أداة بناء الخريطة"
              value={tool}
              onChange={(v) => setTool(v as MakerTool)}
              options={[
                { id: 'wall', label: 'جدار' },
                { id: 'item', label: 'عنصر للالتقاط' },
                { id: 'drop', label: 'موقع تسليم' },
                { id: 'start', label: 'البداية' },
                { id: 'goal', label: 'الهدف' },
                { id: 'clear', label: 'مسح' },
              ]}
            />
            <LabChoice
              label="اتجاه البداية"
              value={draft.start.dir}
              onChange={(v) => updateDraft((p) => ({ ...p, start: { ...p.start, dir: v as Dir } }))}
              options={[
                { id: 'N', label: 'شمال ↑' },
                { id: 'E', label: 'شرق →' },
                { id: 'S', label: 'جنوب ↓' },
                { id: 'W', label: 'غرب ←' },
              ]}
            />
          </div>

          {/* Clickable / Keyboard grid */}
          <div className="overflow-x-auto pb-1">
            <div
              dir="ltr"
              className="mx-auto grid w-fit gap-1.5 rounded-2xl border border-border bg-background p-3"
              style={{ gridTemplateColumns: `repeat(${draft.width}, minmax(34px, 44px))` }}
              role="grid"
              aria-label="شبكة تصميم مستوى الروبوت"
            >
              {Array.from({ length: draft.height }, (_, y) =>
                Array.from({ length: draft.width }, (_, x) => {
                  const k = `${x},${y}`;
                  const isStart = draft.start.x === x && draft.start.y === y;
                  const isGoal = draft.goal.x === x && draft.goal.y === y;
                  const isWall = wallSet.has(k);
                  const isItem = itemSet.has(k);
                  const isDrop = dropSet.has(k);

                  return (
                    <button
                      key={k}
                      type="button"
                      onClick={() => toggleCell(x, y)}
                      aria-label={`خلية (${x}، ${y})`}
                      className={cn(
                        'flex aspect-square items-center justify-center rounded-xl border text-xs font-black transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                        isWall
                          ? 'border-foreground/40 bg-foreground/80 text-background'
                          : isStart
                            ? 'border-primary bg-primary text-primary-foreground'
                            : isGoal
                              ? 'border-success bg-success text-primary-foreground'
                              : isDrop
                                ? 'border-dashed border-primary bg-accent/40 text-foreground'
                                : 'border-border bg-card text-foreground hover:border-primary/60',
                      )}
                    >
                      {isStart ? 'R' : isGoal ? '★' : isWall ? '■' : isItem ? '◆' : isDrop ? '◎' : ''}
                    </button>
                  );
                }),
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => {
                const v = validateLevel(draft);
                if (v.ok) onPlayCustomLevel(v.level);
                else setTestMsg({ ok: false, text: v.error });
              }}
              className="gap-1.5"
            >
              <Play className="h-3.5 w-3.5" />
              تحميل في الملعب لكتابة الحل
            </Button>

            <Button type="button" size="sm" onClick={handleVerifySolvable} className="gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5" />
              اختبر قابلية الحل ببرنامجي الحالي
            </Button>
          </div>

          {testMsg && (
            <div
              aria-live="polite"
              className={cn(
                'rounded-xl border px-3 py-2 text-xs font-bold',
                testMsg.ok
                  ? 'border-success/40 bg-success/10 text-success'
                  : 'border-destructive/40 bg-destructive/10 text-destructive',
              )}
            >
              {testMsg.text}
            </div>
          )}

          {/* Share code section (unlocked only after maker solves their level) */}
          <div className="space-y-2 rounded-2xl border border-border bg-background p-3.5">
            <div className="flex items-center gap-1.5 text-xs font-black text-foreground">
              <Share2 className="h-3.5 w-3.5 text-primary" />
              رمز المشاركة (Share Code)
            </div>
            {!solvedByMaker ? (
              <p className="text-xs text-muted-foreground">
                لضمان أن المستوى قابل للحل، حمّله في الملعب ثم اكتب برنامجا يحلّه واضغط «اختبر قابلية الحل» لتوليد رمز المشاركة.
              </p>
            ) : (
              <div className="space-y-2">
                <textarea
                  readOnly
                  rows={2}
                  value={shareCode}
                  aria-label="رمز مشاركة المستوى"
                  dir="ltr"
                  className="w-full rounded-xl border border-border bg-card p-2 font-mono text-xs text-foreground"
                />
                <Button type="button" size="sm" variant="outline" onClick={handleCopyShare} className="gap-1.5 text-xs">
                  {copied ? <Check className="h-3.5 w-3.5 text-success" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? 'تم النسخ' : 'نسخ رمز المشاركة'}
                </Button>
              </div>
            )}
          </div>
        </div>
      </LabPanel>

      {/* Import Share Code */}
      <LabPanel title="استيراد مستوى برمز مشاركة">
        <div className="space-y-2.5">
          <label className="block space-y-1 text-xs">
            <span className="font-bold text-muted-foreground">ألصق رمز المشاركة (Base64 JSON) الذي أرسله زميلك أو معلمك:</span>
            <textarea
              rows={2}
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              dir="ltr"
              placeholder="eyJpZCI6..."
              className="w-full rounded-xl border border-border bg-background p-2 font-mono text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </label>
          <Button type="button" size="sm" onClick={handleImport} className="gap-1.5">
            <Upload className="h-3.5 w-3.5" />
            تحميل المستوى
          </Button>
          {importMsg && (
            <div
              aria-live="polite"
              className={cn(
                'rounded-xl border px-3 py-2 text-xs font-bold',
                importMsg.ok
                  ? 'border-success/40 bg-success/10 text-success'
                  : 'border-destructive/40 bg-destructive/10 text-destructive',
              )}
            >
              {importMsg.text}
            </div>
          )}
        </div>
      </LabPanel>
    </div>
  );
};
