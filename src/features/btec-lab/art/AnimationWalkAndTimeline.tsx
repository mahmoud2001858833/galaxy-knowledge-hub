import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Download, Pause, Play, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabChoice, LabPanel, LabSlider } from '@/features/science-lab/LabKit';
import { canvasToPng } from '../shared/download';
import {
  type AnimationProject,
  type TimelineKeyframe,
  WALK_KEY_POSES,
  type WalkMood,
  evalTrack,
  walkCycle,
} from './easing';

interface Props {
  playing: boolean;
  onTogglePlay: () => void;
  project: AnimationProject;
  onChangeProject: (updater: (prev: AnimationProject) => AnimationProject) => void;
}

const FPS_OPTIONS: (12 | 24 | 25 | 30)[] = [12, 24, 25, 30];

export const AnimationWalkAndTimeline: React.FC<Props> = ({
  playing,
  onTogglePlay,
  project,
  onChangeProject,
}) => {
  // Walk cycle controls
  const [stepLength, setStepLength] = useState(42);
  const [bounce, setBounce] = useState(9);
  const [lean, setLean] = useState(6);
  const [mood, setMood] = useState<WalkMood>('normal');
  const [walkPhase, setWalkPhase] = useState(0);

  // Mini timeline state
  const [selectedTrackId, setSelectedTrackId] = useState(project.tracks[0]?.id ?? 't1');
  const [currentFrame, setCurrentFrame] = useState(0);
  const [exportNotice, setExportNotice] = useState('');

  // FPS comparison clock
  const [clockSec, setClockSec] = useState(0);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    if (!playing) return;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.max(0, (now - last) / 1000);
      last = now;
      setWalkPhase((p) => (p + dt * 0.95) % 1);
      setClockSec((s) => (s + dt) % 120);
      setCurrentFrame((f) => (f + dt * project.fps) % (project.totalFrames + 0.001));
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [playing, project.fps, project.totalFrames]);

  const joints = useMemo(
    () => walkCycle(walkPhase, { stepLength, bounce, lean, mood }),
    [walkPhase, stepLength, bounce, lean, mood],
  );

  const selectedTrack = project.tracks.find((tr) => tr.id === selectedTrackId) ?? project.tracks[0];
  const roundedFrame = Math.max(0, Math.min(project.totalFrames, Math.round(currentFrame)));
  const currentPose = useMemo(() => evalTrack(selectedTrack, roundedFrame), [selectedTrack, roundedFrame]);

  const upsertKeyframe = (patch: Partial<Omit<TimelineKeyframe, 'frame'>>) => {
    onChangeProject((prev) => ({
      ...prev,
      tracks: prev.tracks.map((tr) => {
        if (tr.id !== selectedTrack.id) return tr;
        const base = evalTrack(tr, roundedFrame);
        const merged: TimelineKeyframe = { frame: roundedFrame, ...base, ...patch };
        const existingIdx = tr.keyframes.findIndex((k) => k.frame === roundedFrame);
        const nextKfs =
          existingIdx >= 0
            ? tr.keyframes.map((k, i) => (i === existingIdx ? merged : k))
            : [...tr.keyframes, merged].sort((a, b) => a.frame - b.frame);
        return { ...tr, keyframes: nextKfs };
      }),
    }));
  };

  const deleteKeyframe = () => {
    if (selectedTrack.keyframes.length <= 1) return;
    onChangeProject((prev) => ({
      ...prev,
      tracks: prev.tracks.map((tr) => {
        if (tr.id !== selectedTrack.id) return tr;
        const nextKfs = tr.keyframes.filter((k) => k.frame !== roundedFrame);
        return { ...tr, keyframes: nextKfs.length > 0 ? nextKfs : tr.keyframes };
      }),
    }));
  };

  const hasKeyAtFrame = selectedTrack.keyframes.some((k) => k.frame === roundedFrame);

  // Export mini-timeline as a PNG frame strip (8 evenly spaced frames)
  const exportFrameStrip = async () => {
    const count = 8;
    const cellW = 180;
    const cellH = 120;
    const canvas = document.createElement('canvas');
    canvas.width = cellW * count;
    canvas.height = cellH + 26;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#faf8f2';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    for (let i = 0; i < count; i++) {
      const f = (i / (count - 1)) * project.totalFrames;
      const ox = i * cellW;
      ctx.strokeStyle = '#d5cfc0';
      ctx.strokeRect(ox + 2, 2, cellW - 4, cellH - 4);

      for (const tr of project.tracks) {
        const pose = evalTrack(tr, f);
        const cx = ox + (pose.x / 100) * cellW;
        const cy = (pose.y / 100) * cellH;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate((pose.rotation * Math.PI) / 180);
        ctx.scale(pose.scale, pose.scale);
        ctx.globalAlpha = pose.opacity;
        ctx.fillStyle = tr.color;
        if (tr.shape === 'circle') {
          ctx.beginPath();
          ctx.arc(0, 0, 14, 0, Math.PI * 2);
          ctx.fill();
        } else if (tr.shape === 'square') {
          ctx.fillRect(-13, -13, 26, 26);
        } else {
          ctx.beginPath();
          ctx.moveTo(0, -16);
          ctx.lineTo(15, 13);
          ctx.lineTo(-15, 13);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }

      ctx.fillStyle = '#334155';
      ctx.font = 'bold 12px monospace';
      ctx.fillText(`F${Math.round(f)}`, ox + 10, cellH + 18);
    }

    await canvasToPng(canvas, 'animation-frame-strip.png');
    setExportNotice('تم حفظ شريط الإطارات بصيغة PNG.');
  };

  return (
    <div className="space-y-6">
      {/* Walk Cycle Lab */}
      <LabPanel title="مختبر دورة المشي (Walk Cycle Lab)">
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[290px_1fr]">
          <div className="space-y-4">
            <LabChoice
              label="مزاج المشي"
              value={mood}
              onChange={(v) => setMood(v as WalkMood)}
              options={[
                { id: 'normal', label: 'عادي' },
                { id: 'happy', label: 'سعيد' },
                { id: 'tired', label: 'متعب' },
                { id: 'sneaky', label: 'متسلل' },
              ]}
            />
            <LabSlider label="طول الخطوة" value={stepLength} min={18} max={62} step={1} onChange={setStepLength} />
            <LabSlider label="الارتداد العمودي" value={bounce} min={0} max={20} step={1} onChange={setBounce} />
            <LabSlider label="ميلان الجذع" value={lean} min={-12} max={24} step={1} unit="°" onChange={setLean} />
            <Button type="button" size="sm" onClick={onTogglePlay} className="w-full gap-1.5">
              {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              {playing ? 'إيقاف مؤقت' : 'تشغيل دورة المشي'}
            </Button>
          </div>

          <div className="space-y-3">
            <svg
              viewBox="0 0 220 215"
              className="mx-auto block h-auto w-full max-w-[320px] rounded-2xl border border-border bg-background"
              role="img"
              aria-label="محاكاة دورة المشي بثماني وضعيات مفتاحية"
            >
              <line x1={16} y1={194} x2={204} y2={194} className="stroke-border" strokeWidth={2} />
              {/* Back limbs (Left) */}
              <g className="stroke-muted-foreground" strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" fill="none">
                <polyline points={`${joints.hipL.x},${joints.hipL.y} ${joints.kneeL.x},${joints.kneeL.y} ${joints.ankleL.x},${joints.ankleL.y} ${joints.footL.x},${joints.footL.y}`} />
                <polyline points={`${joints.shoulderL.x},${joints.shoulderL.y} ${joints.elbowL.x},${joints.elbowL.y} ${joints.handL.x},${joints.handL.y}`} />
              </g>
              {/* Torso & head */}
              <line
                x1={joints.pelvis.x}
                y1={joints.pelvis.y}
                x2={joints.chest.x}
                y2={joints.chest.y}
                className="stroke-foreground"
                strokeWidth={7}
                strokeLinecap="round"
              />
              <circle cx={joints.head.x} cy={joints.head.y} r={14} className="fill-primary stroke-card" strokeWidth={2} />
              {/* Front limbs (Right) */}
              <g className="stroke-primary" strokeWidth={5.5} strokeLinecap="round" strokeLinejoin="round" fill="none">
                <polyline points={`${joints.hipR.x},${joints.hipR.y} ${joints.kneeR.x},${joints.kneeR.y} ${joints.ankleR.x},${joints.ankleR.y} ${joints.footR.x},${joints.footR.y}`} />
                <polyline points={`${joints.shoulderR.x},${joints.shoulderR.y} ${joints.elbowR.x},${joints.elbowR.y} ${joints.handR.x},${joints.handR.y}`} />
              </g>
              <circle cx={joints.pelvis.x} cy={joints.pelvis.y} r={4.5} style={{ fill: 'hsl(var(--gold))' }} />
            </svg>

            {/* 8 Key Poses Strip */}
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
              {WALK_KEY_POSES.map((pose) => {
                const active = Math.abs(walkPhase - pose.phase) < 0.07;
                return (
                  <button
                    key={pose.en}
                    type="button"
                    onClick={() => setWalkPhase(pose.phase)}
                    className={`rounded-xl border px-2 py-1.5 text-right text-[11px] font-bold transition ${
                      active
                        ? 'border-primary bg-primary/10 text-primary'
                        : 'border-border bg-background text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    <div>{pose.name}</div>
                    <div className="text-[10px] font-normal" dir="ltr">
                      {pose.en}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </LabPanel>

      {/* Mini Timeline */}
      <LabPanel title="الخط الزمني المصغّر (Mini Timeline — 3 أشكال)">
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.2fr_1fr]">
            {/* Timeline Canvas Stage */}
            <div className="space-y-3">
              <svg
                viewBox="0 0 400 240"
                className="block w-full rounded-2xl border border-border bg-background"
                role="img"
                aria-label={`مسرح الخط الزمني عند الإطار ${roundedFrame}`}
              >
                {/* Grid */}
                {[100, 200, 300].map((gx) => (
                  <line key={gx} x1={gx} y1={0} x2={gx} y2={240} className="stroke-border/50" strokeWidth={1} />
                ))}
                {[60, 120, 180].map((gy) => (
                  <line key={gy} x1={0} y1={gy} x2={400} y2={gy} className="stroke-border/50" strokeWidth={1} />
                ))}

                {project.tracks.map((tr) => {
                  const pose = evalTrack(tr, currentFrame);
                  const cx = (pose.x / 100) * 400;
                  const cy = (pose.y / 100) * 240;
                  const isSel = tr.id === selectedTrack.id;
                  return (
                    <g
                      key={tr.id}
                      transform={`translate(${cx.toFixed(1)} ${cy.toFixed(1)}) rotate(${pose.rotation.toFixed(1)}) scale(${pose.scale.toFixed(2)})`}
                      opacity={pose.opacity}
                      className="cursor-pointer"
                      onClick={() => setSelectedTrackId(tr.id)}
                    >
                      {tr.shape === 'circle' && (
                        <circle
                          cx={0}
                          cy={0}
                          r={22}
                          style={{ fill: tr.color }}
                          className={isSel ? 'stroke-foreground' : 'stroke-card'}
                          strokeWidth={isSel ? 3 : 1.5}
                        />
                      )}
                      {tr.shape === 'square' && (
                        <rect
                          x={-20}
                          y={-20}
                          width={40}
                          height={40}
                          rx={6}
                          style={{ fill: tr.color }}
                          className={isSel ? 'stroke-foreground' : 'stroke-card'}
                          strokeWidth={isSel ? 3 : 1.5}
                        />
                      )}
                      {tr.shape === 'triangle' && (
                        <polygon
                          points="0,-24 22,18 -22,18"
                          style={{ fill: tr.color }}
                          className={isSel ? 'stroke-foreground' : 'stroke-card'}
                          strokeWidth={isSel ? 3 : 1.5}
                        />
                      )}
                    </g>
                  );
                })}
              </svg>

              {/* Scrubber & tracks bar */}
              <div className="space-y-2 rounded-2xl border border-border bg-background p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Button type="button" size="sm" onClick={onTogglePlay} className="gap-1.5">
                      {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                      {playing ? 'إيقاف' : 'تشغيل'}
                    </Button>
                    <Button type="button" size="sm" variant="outline" onClick={() => upsertKeyframe({})} className="gap-1">
                      <Plus className="h-3.5 w-3.5" />
                      {hasKeyAtFrame ? 'تحديث مفتاح' : 'إضافة مفتاح'}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={!hasKeyAtFrame || selectedTrack.keyframes.length <= 1}
                      onClick={deleteKeyframe}
                      aria-label="حذف الإطار المفتاحي"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                  <Button type="button" size="sm" variant="outline" onClick={exportFrameStrip} className="gap-1.5">
                    <Download className="h-3.5 w-3.5" />
                    تصدير شريط PNG
                  </Button>
                </div>

                <LabSlider
                  label="الإطار الحالي"
                  value={roundedFrame}
                  min={0}
                  max={project.totalFrames}
                  step={1}
                  onChange={(v) => setCurrentFrame(v)}
                />

                {/* Keyframe markers per track */}
                <div className="space-y-1.5 pt-1">
                  {project.tracks.map((tr) => (
                    <div key={tr.id} className="flex items-center gap-2 text-xs">
                      <button
                        type="button"
                        onClick={() => setSelectedTrackId(tr.id)}
                        className={`w-20 shrink-0 rounded-lg border px-2 py-1 text-right font-bold ${
                          tr.id === selectedTrack.id ? 'border-primary bg-primary/10 text-primary' : 'border-border bg-card text-muted-foreground'
                        }`}
                      >
                        {tr.name}
                      </button>
                      <div className="relative h-6 flex-1 rounded-lg bg-muted/60" dir="ltr">
                        {tr.keyframes.map((kf) => (
                          <button
                            key={kf.frame}
                            type="button"
                            aria-label={`${tr.name} إطار ${kf.frame}`}
                            onClick={() => {
                              setSelectedTrackId(tr.id);
                              setCurrentFrame(kf.frame);
                            }}
                            style={{ left: `${(kf.frame / project.totalFrames) * 94 + 2}%`, backgroundColor: tr.color }}
                            className="absolute top-1/2 h-3.5 w-3.5 -translate-y-1/2 rotate-45 rounded-[2px] border border-card"
                          />
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
                {exportNotice && (
                  <p aria-live="polite" className="text-xs font-bold text-success">
                    {exportNotice}
                  </p>
                )}
              </div>
            </div>

            {/* Keyframe properties editor */}
            <div className="space-y-3 rounded-2xl border border-border bg-background p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-foreground">
                  خصائص «{selectedTrack.name}» عند الإطار {roundedFrame}
                </span>
                <span className="rounded-full bg-muted px-2 py-0.5 font-mono text-[11px] font-bold text-muted-foreground" dir="ltr">
                  {project.fps} FPS
                </span>
              </div>
              <LabSlider label="الموضع الأفقي (X)" value={Math.round(currentPose.x)} min={5} max={95} step={1} unit="%" onChange={(v) => upsertKeyframe({ x: v })} />
              <LabSlider label="الموضع العمودي (Y)" value={Math.round(currentPose.y)} min={10} max={90} step={1} unit="%" onChange={(v) => upsertKeyframe({ y: v })} />
              <LabSlider label="الدوران (Rotation)" value={Math.round(currentPose.rotation)} min={-360} max={360} step={5} unit="°" onChange={(v) => upsertKeyframe({ rotation: v })} />
              <LabSlider label="الحجم (Scale)" value={Number(currentPose.scale.toFixed(2))} min={0.3} max={2} step={0.05} onChange={(v) => upsertKeyframe({ scale: v })} />
              <LabSlider label="الشفافية (Opacity)" value={Number(currentPose.opacity.toFixed(2))} min={0.1} max={1} step={0.05} onChange={(v) => upsertKeyframe({ opacity: v })} />
            </div>
          </div>
        </div>
      </LabPanel>

      {/* FPS Comparison: 12 vs 24 vs 25 vs 30 */}
      <LabPanel title="مقارنة معدل الإطارات (12 و24 و25 و30 إطارا في الثانية)">
        <div className="space-y-3">
          <p className="text-xs leading-relaxed text-muted-foreground">
            شاهد الحركة نفسها تتكرر بمعدلات مختلفة: 12 إطارا (التحريك الثنائي في الرسوم اليدوية)، 24 إطارا (السينما)، 25 إطارا (معيار البث PAL)، و30 إطارا (الفيديو الرقمي).
          </p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {FPS_OPTIONS.map((fps) => {
              const quantized = Math.floor(clockSec * fps) / fps;
              const u = (quantized % 2) / 2;
              const x = 18 + Math.sin(u * Math.PI) * 144;
              return (
                <div key={fps} className="space-y-1.5 rounded-2xl border border-border bg-background p-3">
                  <div className="flex items-center justify-between text-xs font-black">
                    <span className="font-mono text-primary" dir="ltr">
                      {fps} FPS
                    </span>
                    <button
                      type="button"
                      onClick={() => onChangeProject((p) => ({ ...p, fps }))}
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        project.fps === fps ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'
                      }`}
                    >
                      {project.fps === fps ? 'مُعتمد' : 'استخدمه'}
                    </button>
                  </div>
                  <svg viewBox="0 0 180 46" className="block w-full" role="img" aria-label={`حركة بمعدل ${fps} إطارا في الثانية`}>
                    <line x1={18} y1={23} x2={162} y2={23} className="stroke-border" strokeWidth={2} />
                    <circle cx={x} cy={23} r={11} className="fill-primary" />
                  </svg>
                </div>
              );
            })}
          </div>
        </div>
      </LabPanel>
    </div>
  );
};
