import React, { useMemo, useRef } from 'react';
import { Eye, EyeOff, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabChoice, LabLaw, LabLayout, LabPanel, LabReadouts, LabSlider, fmt } from '@/features/science-lab/LabKit';
import {
  buildSceneGeometry,
  horizonY,
  orbitCamera,
  project,
  vanishingPoint,
  type SceneItem,
  type SceneItemKind,
  type Vec2,
  type Vec3,
} from './perspective-math';

export interface BuildState {
  yawDeg: number;
  pitchDeg: number;
  eyeHeight: number;
  distance: number;
  fov: number;
  showGuides: boolean;
  showFill: boolean;
  items: SceneItem[];
  selectedId: string | null;
}

const W = 720;
const H = 450;
const SCALE = H * 0.46;

const ITEM_KINDS: { id: SceneItemKind; label: string }[] = [
  { id: 'box', label: 'صندوق' },
  { id: 'stairs', label: 'درج' },
  { id: 'road', label: 'طريق' },
  { id: 'room', label: 'غرفة' },
  { id: 'columns', label: 'صف أعمدة' },
];

const EYE_PRESETS = [
  { id: 'worm', label: 'مستوى الدودة (منخفض)', eyeHeight: 0.45, pitchDeg: 14 },
  { id: 'eye', label: 'مستوى العين (طبيعي)', eyeHeight: 1.7, pitchDeg: 0 },
  { id: 'bird', label: 'مستوى الطائر (مرتفع)', eyeHeight: 5.2, pitchDeg: -26 },
] as const;

const POINT_PRESETS = [
  { id: '1pt', label: 'نقطة تلاشي واحدة', yawDeg: 0, pitchDeg: 0, eyeHeight: 1.7 },
  { id: '2pt', label: 'نقطتا تلاشي', yawDeg: 36, pitchDeg: 0, eyeHeight: 1.7 },
  { id: '3pt', label: '3 نقاط تلاشي', yawDeg: 34, pitchDeg: -22, eyeHeight: 4.5 },
] as const;

function toScreen([nx, ny]: Vec2): Vec2 {
  return [W / 2 + nx * SCALE, H / 2 + ny * SCALE];
}

const FACE_STYLE: Record<string, { fill: string; opacity: number }> = {
  top: { fill: 'hsl(var(--primary))', opacity: 0.16 },
  left: { fill: 'hsl(var(--chart-1))', opacity: 0.28 },
  right: { fill: 'hsl(var(--chart-2))', opacity: 0.2 },
  ground: { fill: 'hsl(var(--muted-foreground))', opacity: 0.14 },
  accent: { fill: 'hsl(var(--gold))', opacity: 0.22 },
};

interface Props {
  state: BuildState;
  onChange: (updater: (prev: BuildState) => BuildState) => void;
}

export const PerspectiveBuild: React.FC<Props> = ({ state, onChange }) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const dragRef = useRef<{ x: number; y: number; yaw: number; pitch: number } | null>(null);

  const cam = useMemo(
    () =>
      orbitCamera({
        yawDeg: state.yawDeg,
        pitchDeg: state.pitchDeg,
        eyeHeight: state.eyeHeight,
        distance: state.distance,
        fov: state.fov,
      }),
    [state.yawDeg, state.pitchDeg, state.eyeHeight, state.distance, state.fov],
  );

  const proj = (p: Vec3): Vec2 | null => {
    const ndc = project(p, cam);
    return ndc ? toScreen(ndc) : null;
  };

  const horScreenY = H / 2 + horizonY(cam) * SCALE;

  // World-axis vanishing points
  const vpX = useMemo(() => {
    const v = vanishingPoint([1, 0, 0], cam);
    return v ? toScreen(v) : null;
  }, [cam]);
  const vpZ = useMemo(() => {
    const v = vanishingPoint([0, 0, 1], cam);
    return v ? toScreen(v) : null;
  }, [cam]);
  const vpY = useMemo(() => {
    if (Math.abs(state.pitchDeg) < 2) return null;
    const v = vanishingPoint([0, 1, 0], cam);
    return v ? toScreen(v) : null;
  }, [cam, state.pitchDeg]);

  const activeVpCount = [vpX, vpZ, vpY].filter(
    (v) => v !== null && Math.abs(v[0] - W / 2) < W * 6 && Math.abs(v[1] - H / 2) < H * 6,
  ).length;

  const groundLines = useMemo(() => {
    const segs: { x1: number; y1: number; x2: number; y2: number; key: string }[] = [];
    for (let i = -5; i <= 5; i++) {
      const a = proj([i * 1.4, 0, -7]);
      const b = proj([i * 1.4, 0, 7]);
      if (a && b) segs.push({ x1: a[0], y1: a[1], x2: b[0], y2: b[1], key: `gz-${i}` });
      const c = proj([-7, 0, i * 1.4]);
      const d = proj([7, 0, i * 1.4]);
      if (c && d) segs.push({ x1: c[0], y1: c[1], x2: d[0], y2: d[1], key: `gx-${i}` });
    }
    return segs;
  }, [cam]); // eslint-disable-line react-hooks/exhaustive-deps

  const renderedScene = useMemo(() => {
    const faces: { pts: string; shade: string; depth: number; key: string }[] = [];
    const edges: { x1: number; y1: number; x2: number; y2: number; kind: string; selected: boolean; key: string }[] = [];
    const guides: { x1: number; y1: number; x2: number; y2: number; vp: number; key: string }[] = [];

    state.items.forEach((item) => {
      const geo = buildSceneGeometry(item);
      const isSelected = item.id === state.selectedId;
      geo.faces.forEach((f, fi) => {
        const projected = f.points.map((pt) => proj(pt));
        if (projected.some((p) => p === null)) return;
        const avgDepth =
          f.points.reduce(
            (acc, p) =>
              acc + Math.hypot(p[0] - cam.eye[0], p[1] - cam.eye[1], p[2] - cam.eye[2]),
            0,
          ) / f.points.length;
        faces.push({
          pts: (projected as Vec2[]).map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' '),
          shade: f.shade,
          depth: avgDepth,
          key: `${item.id}-f-${fi}`,
        });
      });

      geo.edges.forEach((e, ei) => {
        const a = proj(e.a);
        const b = proj(e.b);
        if (!a || !b) return;
        edges.push({
          x1: a[0],
          y1: a[1],
          x2: b[0],
          y2: b[1],
          kind: e.kind,
          selected: isSelected,
          key: `${item.id}-e-${ei}`,
        });

        // Construction lines from selected item (or first item) corners toward world VPs
        if (state.showGuides && (isSelected || state.selectedId === null) && Math.abs(item.rotY) < 0.05 && e.kind === 'primary' && ei % 2 === 0) {
          const targetVp = e.axis === 0 ? vpX : e.axis === 1 ? vpZ : e.axis === 2 ? vpY : null;
          if (targetVp && Math.abs(targetVp[0]) < W * 4 && Math.abs(targetVp[1]) < H * 4) {
            guides.push({
              x1: a[0],
              y1: a[1],
              x2: targetVp[0],
              y2: targetVp[1],
              vp: e.axis ?? 0,
              key: `${item.id}-g-${ei}`,
            });
          }
        }
      });
    });

    faces.sort((a, b) => b.depth - a.depth);
    return { faces, edges, guides };
  }, [state.items, state.selectedId, state.showGuides, cam, vpX, vpZ, vpY]); // eslint-disable-line react-hooks/exhaustive-deps

  const selected = state.items.find((it) => it.id === state.selectedId) ?? null;

  const addItem = (kind: SceneItemKind) => {
    onChange((prev) => {
      const idx = prev.items.length;
      const offset = ((idx % 5) - 2) * 1.4;
      const next: SceneItem = {
        id: `item-${idx + 1}-${Math.round(Math.abs(offset * 100))}`,
        kind,
        x: kind === 'road' || kind === 'room' ? 0 : offset,
        z: kind === 'road' ? 0 : (idx % 3 - 1) * 1.5,
        scale: 1,
        rotY: 0,
      };
      // Ensure unique id
      while (prev.items.some((x) => x.id === next.id)) {
        next.id += 'x';
      }
      return { ...prev, items: [...prev.items, next], selectedId: next.id };
    });
  };

  const removeSelected = () => {
    if (!state.selectedId) return;
    onChange((prev) => {
      const items = prev.items.filter((it) => it.id !== prev.selectedId);
      return { ...prev, items, selectedId: items[0]?.id ?? null };
    });
  };

  const updateSelected = (patch: Partial<SceneItem>) => {
    if (!state.selectedId) return;
    onChange((prev) => ({
      ...prev,
      items: prev.items.map((it) => (it.id === prev.selectedId ? { ...it, ...patch } : it)),
    }));
  };

  const onPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = e.currentTarget.getBoundingClientRect();
    dragRef.current = {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      yaw: state.yawDeg,
      pitch: state.pitchDeg,
    };
  };

  const onPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragRef.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const dx = e.clientX - rect.left - dragRef.current.x;
    const dy = e.clientY - rect.top - dragRef.current.y;
    const nextYaw = Math.max(-85, Math.min(85, Math.round(dragRef.current.yaw - dx * 0.35)));
    const nextPitch = Math.max(-38, Math.min(28, Math.round(dragRef.current.pitch + dy * 0.25)));
    onChange((prev) => ({ ...prev, yawDeg: nextYaw, pitchDeg: nextPitch }));
  };

  const onPointerUp = () => {
    dragRef.current = null;
  };

  const onStageKeyDown = (e: React.KeyboardEvent<SVGSVGElement>) => {
    const step = e.shiftKey ? 10 : 4;
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      onChange((p) => ({ ...p, yawDeg: Math.min(85, p.yawDeg + step) }));
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      onChange((p) => ({ ...p, yawDeg: Math.max(-85, p.yawDeg - step) }));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      onChange((p) => ({ ...p, pitchDeg: Math.min(28, p.pitchDeg + step) }));
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      onChange((p) => ({ ...p, pitchDeg: Math.max(-38, p.pitchDeg - step) }));
    }
  };

  const vpBadges: { label: string; pt: Vec2; color: string }[] = [];
  if (vpX) vpBadges.push({ label: 'ن.ت 1', pt: vpX, color: 'hsl(var(--chart-1))' });
  if (vpZ) vpBadges.push({ label: 'ن.ت 2', pt: vpZ, color: 'hsl(var(--chart-2))' });
  if (vpY) vpBadges.push({ label: 'ن.ت 3', pt: vpY, color: 'hsl(var(--chart-5))' });

  return (
    <LabLayout
      controls={
        <>
          <LabPanel title="نوع المنظور ومستوى النظر">
            <div className="space-y-3">
              <div>
                <div className="mb-1.5 text-xs font-bold text-muted-foreground">إعدادات سريعة للمنظور</div>
                <div className="flex flex-wrap gap-1.5">
                  {POINT_PRESETS.map((p) => (
                    <Button
                      key={p.id}
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        onChange((prev) => ({
                          ...prev,
                          yawDeg: p.yawDeg,
                          pitchDeg: p.pitchDeg,
                          eyeHeight: p.eyeHeight,
                        }))
                      }
                    >
                      {p.label}
                    </Button>
                  ))}
                </div>
              </div>

              <div>
                <div className="mb-1.5 text-xs font-bold text-muted-foreground">ارتفاع العين (Eye Level)</div>
                <div className="flex flex-wrap gap-1.5">
                  {EYE_PRESETS.map((p) => (
                    <Button
                      key={p.id}
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        onChange((prev) => ({
                          ...prev,
                          eyeHeight: p.eyeHeight,
                          pitchDeg: p.pitchDeg,
                        }))
                      }
                    >
                      {p.label}
                    </Button>
                  ))}
                </div>
              </div>

              <LabSlider
                label="دوران الكاميرا (Yaw)"
                value={state.yawDeg}
                min={-85}
                max={85}
                step={1}
                unit="°"
                onChange={(yawDeg) => onChange((p) => ({ ...p, yawDeg }))}
              />
              <LabSlider
                label="ميل الكاميرا (Pitch)"
                value={state.pitchDeg}
                min={-38}
                max={28}
                step={1}
                unit="°"
                onChange={(pitchDeg) => onChange((p) => ({ ...p, pitchDeg }))}
              />
              <LabSlider
                label="ارتفاع العين"
                value={state.eyeHeight}
                min={0.3}
                max={6.5}
                step={0.1}
                unit="م"
                onChange={(eyeHeight) => onChange((p) => ({ ...p, eyeHeight }))}
              />

              <div className="flex flex-wrap gap-2 pt-1">
                <Button
                  type="button"
                  size="sm"
                  variant={state.showGuides ? 'default' : 'outline'}
                  className="gap-1.5"
                  onClick={() => onChange((p) => ({ ...p, showGuides: !p.showGuides }))}
                >
                  {state.showGuides ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                  خطوط البناء
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={state.showFill ? 'default' : 'outline'}
                  onClick={() => onChange((p) => ({ ...p, showFill: !p.showFill }))}
                >
                  {state.showFill ? 'إظهار سطوح الأجسام' : 'هيكل سلكي فقط'}
                </Button>
              </div>
            </div>
          </LabPanel>

          <LabPanel title="عناصر المشهد">
            <div className="space-y-3">
              <div className="flex flex-wrap gap-1.5">
                {ITEM_KINDS.map((k) => (
                  <Button
                    key={k.id}
                    type="button"
                    size="sm"
                    variant="outline"
                    className="gap-1"
                    onClick={() => addItem(k.id)}
                  >
                    <Plus className="h-3.5 w-3.5" />
                    {k.label}
                  </Button>
                ))}
              </div>

              {state.items.length > 0 && (
                <div className="space-y-2">
                  <div className="text-xs font-bold text-muted-foreground">اختر عنصرا لتعديله</div>
                  <LabChoice
                    label="العنصر المحدد في المشهد"
                    value={state.selectedId ?? ''}
                    onChange={(id) => onChange((p) => ({ ...p, selectedId: id }))}
                    options={state.items.map((it, idx) => ({
                      id: it.id,
                      label: `${ITEM_KINDS.find((k) => k.id === it.kind)?.label ?? it.kind} ${idx + 1}`,
                    }))}
                  />
                </div>
              )}

              {selected && (
                <div className="space-y-2.5 rounded-2xl border border-border bg-background/60 p-3">
                  <LabSlider
                    label="الموضع يمينا/يسارا (X)"
                    value={selected.x}
                    min={-4.5}
                    max={4.5}
                    step={0.2}
                    onChange={(x) => updateSelected({ x })}
                  />
                  <LabSlider
                    label="العمق أماما/خلفا (Z)"
                    value={selected.z}
                    min={-4.5}
                    max={4.5}
                    step={0.2}
                    onChange={(z) => updateSelected({ z })}
                  />
                  <LabSlider
                    label="الحجم"
                    value={selected.scale}
                    min={0.5}
                    max={1.8}
                    step={0.1}
                    onChange={(scale) => updateSelected({ scale })}
                  />
                  <LabSlider
                    label="الدوران"
                    value={Math.round((selected.rotY * 180) / Math.PI)}
                    min={-90}
                    max={90}
                    step={5}
                    unit="°"
                    onChange={(deg) => updateSelected({ rotY: (deg * Math.PI) / 180 })}
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="gap-1.5 text-destructive hover:text-destructive"
                    onClick={removeSelected}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    حذف العنصر المحدد
                  </Button>
                </div>
              )}
            </div>
          </LabPanel>
        </>
      }
      stage={
        <div className="relative">
          <svg
            ref={svgRef}
            viewBox={`0 0 ${W} ${H}`}
            tabIndex={0}
            role="img"
            aria-label={`مشهد منظور ثلاثي الأبعاد يحتوي على ${state.items.length} عناصر، دوران ${state.yawDeg} درجة وارتفاع عين ${fmt(state.eyeHeight, 1)} متر. اسحب أو استخدم الأسهم لتدوير الكاميرا.`}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            onKeyDown={onStageKeyDown}
            className="block h-auto w-full cursor-grab select-none touch-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring active:cursor-grabbing"
          >
            {/* Sky & ground subtle bands split by horizon */}
            <rect x={0} y={0} width={W} height={Math.max(0, Math.min(H, horScreenY))} className="fill-accent/25" />
            <rect
              x={0}
              y={Math.max(0, Math.min(H, horScreenY))}
              width={W}
              height={Math.max(0, H - Math.max(0, Math.min(H, horScreenY)))}
              className="fill-muted/35"
            />

            {/* Ground plane grid */}
            <g className="stroke-border" strokeWidth={1} opacity={0.75}>
              {groundLines.map((l) => (
                <line key={l.key} x1={l.x1} y1={l.y1} x2={l.x2} y2={l.y2} />
              ))}
            </g>

            {/* Horizon line */}
            {horScreenY >= -20 && horScreenY <= H + 20 && (
              <g>
                <line
                  x1={0}
                  y1={horScreenY}
                  x2={W}
                  y2={horScreenY}
                  strokeWidth={1.8}
                  strokeDasharray="8 5"
                  style={{ stroke: 'hsl(var(--gold))' }}
                />
                <text
                  x={W - 12}
                  y={Math.max(18, Math.min(H - 8, horScreenY - 7))}
                  textAnchor="end"
                  className="text-[11px] font-bold"
                  style={{ fill: 'hsl(var(--gold))' }}
                >
                  خط الأفق (مستوى العين)
                </text>
              </g>
            )}

            {/* Construction lines to vanishing points */}
            {state.showGuides && (
              <g strokeDasharray="4 4" strokeWidth={1.1} opacity={0.65}>
                {renderedScene.guides.map((g) => (
                  <line
                    key={g.key}
                    x1={g.x1}
                    y1={g.y1}
                    x2={g.x2}
                    y2={g.y2}
                    style={{
                      stroke:
                        g.vp === 0
                          ? 'hsl(var(--chart-1))'
                          : g.vp === 1
                            ? 'hsl(var(--chart-2))'
                            : 'hsl(var(--chart-5))',
                    }}
                  />
                ))}
              </g>
            )}

            {/* Solid shaded faces */}
            {state.showFill &&
              renderedScene.faces.map((f) => {
                const st = FACE_STYLE[f.shade] ?? FACE_STYLE.left;
                return (
                  <polygon
                    key={f.key}
                    points={f.pts}
                    style={{ fill: st.fill, fillOpacity: st.opacity }}
                    stroke="none"
                  />
                );
              })}

            {/* Scene wireframe edges */}
            <g strokeLinecap="round">
              {renderedScene.edges.map((e) => (
                <line
                  key={e.key}
                  x1={e.x1}
                  y1={e.y1}
                  x2={e.x2}
                  y2={e.y2}
                  className={e.selected ? 'stroke-primary' : 'stroke-foreground'}
                  strokeWidth={e.kind === 'primary' ? (e.selected ? 2.4 : 1.8) : 1.1}
                  opacity={e.kind === 'primary' ? 0.95 : 0.7}
                />
              ))}
            </g>

            {/* Visible vanishing point badges (or edge indicators when off-canvas) */}
            {vpBadges.map((b) => {
              const inView = b.pt[0] >= 16 && b.pt[0] <= W - 16 && b.pt[1] >= 16 && b.pt[1] <= H - 16;
              if (inView) {
                return (
                  <g key={b.label}>
                    <circle cx={b.pt[0]} cy={b.pt[1]} r={6} style={{ fill: b.color }} className="stroke-card" strokeWidth={2} />
                    <text
                      x={b.pt[0]}
                      y={b.pt[1] - 11}
                      textAnchor="middle"
                      className="text-[11px] font-black"
                      style={{ fill: b.color }}
                    >
                      {b.label}
                    </text>
                  </g>
                );
              }
              // Clamp indicator to canvas edge
              const cx = Math.max(28, Math.min(W - 28, b.pt[0]));
              const cy = Math.max(20, Math.min(H - 12, b.pt[1]));
              return (
                <g key={b.label} opacity={0.85}>
                  <rect x={cx - 24} y={cy - 10} width={48} height={18} rx={9} className="fill-card stroke-border" />
                  <text x={cx} y={cy + 3} textAnchor="middle" className="text-[10px] font-bold" style={{ fill: b.color }}>
                    {b.label} {b.pt[0] < 0 ? '←' : b.pt[0] > W ? '→' : b.pt[1] < 0 ? '↑' : '↓'}
                  </text>
                </g>
              );
            })}

            <text x={14} y={22} className="fill-muted-foreground text-[11px] font-bold">
              اسحب لتدوير المشهد أو استخدم مفاتيح الأسهم
            </text>
          </svg>
        </div>
      }
      footer={
        <>
          <LabReadouts
            items={[
              { label: 'نقاط التلاشي النشطة', value: String(Math.max(1, activeVpCount)) },
              { label: 'ارتفاع العين', value: fmt(state.eyeHeight, 1), unit: 'م', tone: 'gold' },
              { label: 'زاوية الدوران', value: `${state.yawDeg}°`, tone: 'success' },
              { label: 'عناصر المشهد', value: String(state.items.length), tone: 'warning' },
            ]}
          />
          <LabLaw
            title="قاعدة المنظور الخطي (Linear Perspective)"
            formulas={[
              'Horizon = Eye Level',
              '1-Point: yaw = 0°, pitch = 0°',
              '2-Point: yaw ≠ 0°, pitch = 0°',
              '3-Point: pitch ≠ 0°',
            ]}
            note="خط الأفق يطابق دائما ارتفاع عين المشاهد. كل الخطوط المتوازية الأفقية تلتقي في نقطة تلاشي على خط الأفق، وعندما تميل الكاميرا للأعلى أو الأسفل تظهر نقطة تلاشي ثالثة للخطوط الرأسية."
          />
        </>
      }
    />
  );
};
