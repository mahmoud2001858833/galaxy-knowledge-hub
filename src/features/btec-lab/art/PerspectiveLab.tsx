import React, { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabChoice } from '@/features/science-lab/LabKit';
import { useStored } from '../shared/useStored';
import { PerspectiveBuild, type BuildState } from './PerspectiveBuild';
import { PerspectiveFix } from './PerspectiveFix';
import { PerspectiveGrid, type GridState } from './PerspectiveGrid';
import { PerspectiveLessons } from './PerspectiveLessons';
import type { SceneItem, SceneItemKind, Vec2 } from './perspective-math';

type Mode = 'build' | 'grid' | 'fix' | 'lessons';

interface StoredPerspective {
  mode: Mode;
  build: BuildState;
  grid: GridState;
}

const INITIAL_BUILD_STATE: BuildState = {
  yawDeg: 32,
  pitchDeg: -6,
  eyeHeight: 1.7,
  distance: 9.5,
  fov: 54,
  showGuides: true,
  showFill: true,
  items: [
    { id: 'item-1', kind: 'box', x: -1.6, z: 0.4, scale: 1, rotY: 0 },
    { id: 'item-2', kind: 'stairs', x: 1.8, z: -0.6, scale: 0.9, rotY: 0 },
  ],
  selectedId: 'item-1',
};

const INITIAL_GRID_STATE: GridState = {
  orientation: 'landscape',
  vpCount: '2',
  horizonRatio: 0.45,
  vps: [
    [-0.12, 0.45],
    [1.12, 0.45],
    [0.5, 1.35],
  ],
  densities: [18, 18, 14],
  strengths: [0.55, 0.55, 0.4],
  showVerticals: true,
};

const INITIAL_STATE: StoredPerspective = {
  mode: 'build',
  build: INITIAL_BUILD_STATE,
  grid: INITIAL_GRID_STATE,
};

const VALID_MODES = new Set<Mode>(['build', 'grid', 'fix', 'lessons']);
const VALID_KINDS = new Set<SceneItemKind>(['box', 'stairs', 'road', 'room', 'columns']);

function isFiniteNum(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v);
}

function parseVec2(v: unknown): Vec2 | null {
  if (!Array.isArray(v) || v.length !== 2 || !isFiniteNum(v[0]) || !isFiniteNum(v[1])) return null;
  return [v[0], v[1]];
}

function parseStored(raw: unknown): StoredPerspective | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const mode = typeof r.mode === 'string' && VALID_MODES.has(r.mode as Mode) ? (r.mode as Mode) : 'build';

  let build = INITIAL_BUILD_STATE;
  if (r.build && typeof r.build === 'object') {
    const b = r.build as Record<string, unknown>;
    const itemsRaw = Array.isArray(b.items) ? b.items : INITIAL_BUILD_STATE.items;
    const items: SceneItem[] = itemsRaw
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .map((it, idx) => ({
        id: typeof it.id === 'string' ? it.id : `item-${idx + 1}`,
        kind: typeof it.kind === 'string' && VALID_KINDS.has(it.kind as SceneItemKind) ? (it.kind as SceneItemKind) : 'box',
        x: isFiniteNum(it.x) ? Math.max(-5, Math.min(5, it.x)) : 0,
        z: isFiniteNum(it.z) ? Math.max(-5, Math.min(5, it.z)) : 0,
        scale: isFiniteNum(it.scale) ? Math.max(0.4, Math.min(2, it.scale)) : 1,
        rotY: isFiniteNum(it.rotY) ? it.rotY : 0,
      }))
      .slice(0, 20);
    build = {
      yawDeg: isFiniteNum(b.yawDeg) ? Math.max(-85, Math.min(85, b.yawDeg)) : INITIAL_BUILD_STATE.yawDeg,
      pitchDeg: isFiniteNum(b.pitchDeg) ? Math.max(-38, Math.min(28, b.pitchDeg)) : INITIAL_BUILD_STATE.pitchDeg,
      eyeHeight: isFiniteNum(b.eyeHeight) ? Math.max(0.3, Math.min(6.5, b.eyeHeight)) : INITIAL_BUILD_STATE.eyeHeight,
      distance: isFiniteNum(b.distance) ? Math.max(4, Math.min(18, b.distance)) : INITIAL_BUILD_STATE.distance,
      fov: isFiniteNum(b.fov) ? Math.max(30, Math.min(90, b.fov)) : INITIAL_BUILD_STATE.fov,
      showGuides: typeof b.showGuides === 'boolean' ? b.showGuides : true,
      showFill: typeof b.showFill === 'boolean' ? b.showFill : true,
      items,
      selectedId: typeof b.selectedId === 'string' && items.some((x) => x.id === b.selectedId) ? b.selectedId : (items[0]?.id ?? null),
    };
  }

  let grid = INITIAL_GRID_STATE;
  if (r.grid && typeof r.grid === 'object') {
    const g = r.grid as Record<string, unknown>;
    const vpsRaw = Array.isArray(g.vps) ? g.vps.map(parseVec2) : null;
    const vps: [Vec2, Vec2, Vec2] =
      vpsRaw && vpsRaw.length === 3 && vpsRaw[0] && vpsRaw[1] && vpsRaw[2]
        ? [vpsRaw[0], vpsRaw[1], vpsRaw[2]]
        : INITIAL_GRID_STATE.vps;
    const densities: [number, number, number] =
      Array.isArray(g.densities) && g.densities.length === 3 && g.densities.every(isFiniteNum)
        ? [g.densities[0], g.densities[1], g.densities[2]]
        : INITIAL_GRID_STATE.densities;
    const strengths: [number, number, number] =
      Array.isArray(g.strengths) && g.strengths.length === 3 && g.strengths.every(isFiniteNum)
        ? [g.strengths[0], g.strengths[1], g.strengths[2]]
        : INITIAL_GRID_STATE.strengths;
    grid = {
      orientation: g.orientation === 'portrait' ? 'portrait' : 'landscape',
      vpCount: g.vpCount === '1' || g.vpCount === '2' || g.vpCount === '3' ? g.vpCount : '2',
      horizonRatio: isFiniteNum(g.horizonRatio) ? Math.max(0.05, Math.min(0.95, g.horizonRatio)) : 0.45,
      vps,
      densities,
      strengths,
      showVerticals: typeof g.showVerticals === 'boolean' ? g.showVerticals : true,
    };
  }

  return { mode, build, grid };
}

const PerspectiveLab: React.FC = () => {
  const [data, setData] = useStored<StoredPerspective>('perspective', INITIAL_STATE, parseStored);
  const [confirmReset, setConfirmReset] = useState(false);

  const handleReset = () => {
    setData(INITIAL_STATE);
    setConfirmReset(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <LabChoice
          label="أوضاع مختبر المنظور"
          value={data.mode}
          onChange={(mode) => setData((prev) => ({ ...prev, mode }))}
          options={[
            { id: 'build', label: 'ابنِ مشهدا' },
            { id: 'grid', label: 'شبكة للرسم' },
            { id: 'fix', label: 'صحّح الرسم' },
            { id: 'lessons', label: 'كرّر الأعمدة' },
          ]}
        />

        <div className="flex flex-wrap items-center gap-2">
          {confirmReset ? (
            <div className="flex items-center gap-2 rounded-full border border-destructive/40 bg-destructive/10 px-3 py-1" role="alert">
              <span className="text-xs font-bold text-foreground">إعادة ضبط كل الإعدادات؟</span>
              <Button type="button" size="sm" variant="destructive" onClick={handleReset}>
                نعم، ابدأ من جديد
              </Button>
              <Button type="button" size="sm" variant="outline" onClick={() => setConfirmReset(false)}>
                إلغاء
              </Button>
            </div>
          ) : (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setConfirmReset(true)}
              className="gap-1.5"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              ابدأ من جديد
            </Button>
          )}
        </div>
      </div>

      {data.mode === 'build' && (
        <PerspectiveBuild
          state={data.build}
          onChange={(updater) => setData((prev) => ({ ...prev, build: updater(prev.build) }))}
        />
      )}

      {data.mode === 'grid' && (
        <PerspectiveGrid
          state={data.grid}
          onChange={(updater) => setData((prev) => ({ ...prev, grid: updater(prev.grid) }))}
        />
      )}

      {data.mode === 'fix' && <PerspectiveFix />}

      {data.mode === 'lessons' && <PerspectiveLessons />}
    </div>
  );
};

export default PerspectiveLab;
