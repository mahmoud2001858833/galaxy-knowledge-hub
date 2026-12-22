import React, { useMemo, useRef, useState } from 'react';
import { Lock, Link2, Play, Search as SearchIcon, MapPin, ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  DEVICE_FRAMES,
  getPalette,
  snap,
  snapRectWithGuides,
  type AlignmentGuide,
  type WireframeComponentType,
  type WireframeElement,
  type WireframePalette,
  type WireframeProject,
  type WireframeScreen,
} from './wireframe-model';

type ResizeHandle = 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w';

interface Props {
  project: WireframeProject;
  screen: WireframeScreen;
  selectedIds: string[];
  interactiveMode: boolean;
  showHotspots: boolean;
  showGrid: boolean;
  onSelectIds: (ids: string[]) => void;
  onUpdateElements: (updater: (els: WireframeElement[]) => WireframeElement[], recordHistory?: boolean) => void;
  onNavigateScreen: (screenId: string) => void;
  onDropNewComponent: (type: WireframeComponentType, x: number, y: number) => void;
}

const HANDLES: { id: ResizeHandle; cursor: string; xPct: number; yPct: number }[] = [
  { id: 'nw', cursor: 'nwse-resize', xPct: 0, yPct: 0 },
  { id: 'n', cursor: 'ns-resize', xPct: 0.5, yPct: 0 },
  { id: 'ne', cursor: 'nesw-resize', xPct: 1, yPct: 0 },
  { id: 'e', cursor: 'ew-resize', xPct: 1, yPct: 0.5 },
  { id: 'se', cursor: 'nwse-resize', xPct: 1, yPct: 1 },
  { id: 's', cursor: 'ns-resize', xPct: 0.5, yPct: 1 },
  { id: 'sw', cursor: 'nesw-resize', xPct: 0, yPct: 1 },
  { id: 'w', cursor: 'ew-resize', xPct: 0, yPct: 0.5 },
];

function renderComponentVisual(
  el: WireframeElement,
  isMedium: boolean,
  pal: WireframePalette,
  dir: 'rtl' | 'ltr',
) {
  const fs = el.fontSize ?? 14;
  const mediumStyle = (override: React.CSSProperties): React.CSSProperties | undefined =>
    isMedium ? override : undefined;

  switch (el.type) {
    case 'topbar':
      return (
        <div
          dir={dir}
          className={cn(
            'flex h-full w-full items-center justify-between border-b px-3 font-bold',
            !isMedium && 'border-border bg-muted text-foreground',
          )}
          style={mediumStyle({ backgroundColor: pal.primary, color: pal.primaryText, borderColor: pal.border, fontSize: fs })}
        >
          <span className="text-xs opacity-75">≡</span>
          <span className="truncate" style={{ fontSize: fs }}>{el.text}</span>
          <span className="text-xs opacity-75">●</span>
        </div>
      );

    case 'footer':
      return (
        <div
          dir={dir}
          className={cn(
            'flex h-full w-full items-center justify-center border-t px-3 text-center',
            !isMedium && 'border-border bg-muted/70 text-muted-foreground',
          )}
          style={mediumStyle({ backgroundColor: pal.surface, color: pal.muted, borderColor: pal.border, fontSize: fs })}
        >
          <span className="truncate" style={{ fontSize: fs }}>{el.text}</span>
        </div>
      );

    case 'bottomnav':
    case 'tabs': {
      const items = el.items && el.items.length > 0 ? el.items : ['1', '2', '3'];
      return (
        <div
          dir={dir}
          className={cn(
            'grid h-full w-full items-center gap-1 border p-1',
            el.type === 'tabs' ? 'rounded-xl' : 'border-t',
            !isMedium && 'border-border bg-card',
          )}
          style={{
            gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))`,
            ...(isMedium ? { backgroundColor: pal.surface, borderColor: pal.border } : {}),
          }}
        >
          {items.map((item, idx) => (
            <div
              key={`${item}-${idx}`}
              className={cn(
                'flex h-full items-center justify-center truncate rounded-lg px-1 font-bold',
                !isMedium && (idx === 0 ? 'bg-muted text-foreground' : 'text-muted-foreground'),
              )}
              style={{
                fontSize: Math.min(fs, 13),
                ...(isMedium
                  ? idx === 0
                    ? { backgroundColor: pal.accent, color: pal.primary }
                    : { color: pal.muted }
                  : {}),
              }}
            >
              {item}
            </div>
          ))}
        </div>
      );
    }

    case 'button':
      return (
        <div
          dir={dir}
          className={cn(
            'flex h-full w-full items-center justify-center rounded-xl px-3 font-bold shadow-sm',
            !isMedium && 'bg-foreground text-card',
          )}
          style={{
            fontSize: fs,
            ...(isMedium ? { backgroundColor: pal.primary, color: pal.primaryText } : {}),
          }}
        >
          <span className="truncate">{el.text}</span>
        </div>
      );

    case 'secondary-button':
      return (
        <div
          dir={dir}
          className={cn(
            'flex h-full w-full items-center justify-center rounded-xl border-2 px-3 font-bold',
            !isMedium && 'border-foreground/60 bg-card text-foreground',
          )}
          style={{
            fontSize: fs,
            ...(isMedium ? { backgroundColor: pal.surface, color: pal.primary, borderColor: pal.primary } : {}),
          }}
        >
          <span className="truncate">{el.text}</span>
        </div>
      );

    case 'input':
    case 'dropdown':
      return (
        <div dir={dir} className="flex h-full w-full flex-col justify-between gap-1">
          <div
            className={cn('truncate font-bold', !isMedium && 'text-foreground')}
            style={{ fontSize: Math.max(11, fs - 1), ...(isMedium ? { color: pal.text } : {}) }}
          >
            {el.text || <span className="italic opacity-50">بلا تسمية</span>}
          </div>
          <div
            className={cn(
              'flex flex-1 items-center justify-between rounded-lg border px-2.5',
              !isMedium && 'border-border bg-card text-muted-foreground',
            )}
            style={{
              fontSize: Math.max(11, fs - 1),
              ...(isMedium ? { backgroundColor: pal.surface, borderColor: pal.border, color: pal.muted } : {}),
            }}
          >
            <span className="truncate">
              {el.type === 'dropdown' ? (el.items?.[0] ?? 'اختر خيارا...') : (el.placeholder ?? 'أدخل النص...')}
            </span>
            {el.type === 'dropdown' && <ChevronDown className="h-3.5 w-3.5 shrink-0" />}
          </div>
        </div>
      );

    case 'search':
      return (
        <div
          dir={dir}
          className={cn(
            'flex h-full w-full items-center gap-2 rounded-full border px-3',
            !isMedium && 'border-border bg-card text-muted-foreground',
          )}
          style={{
            fontSize: fs,
            ...(isMedium ? { backgroundColor: pal.surface, borderColor: pal.border, color: pal.muted } : {}),
          }}
        >
          <SearchIcon className="h-4 w-4 shrink-0 opacity-70" />
          <span className="truncate">{el.text}</span>
        </div>
      );

    case 'checkbox':
      return (
        <div dir={dir} className="flex h-full w-full items-center gap-2 px-1">
          <span
            className={cn(
              'flex h-5 w-5 shrink-0 items-center justify-center rounded border text-xs font-black',
              !isMedium && (el.checked ? 'border-foreground bg-foreground text-card' : 'border-border bg-card'),
            )}
            style={
              isMedium
                ? el.checked
                  ? { backgroundColor: pal.primary, borderColor: pal.primary, color: pal.primaryText }
                  : { backgroundColor: pal.surface, borderColor: pal.border }
                : undefined
            }
          >
            {el.checked ? '✓' : ''}
          </span>
          <span
            className={cn('truncate font-medium', !isMedium && 'text-foreground')}
            style={{ fontSize: fs, ...(isMedium ? { color: pal.text } : {}) }}
          >
            {el.text}
          </span>
        </div>
      );

    case 'switch':
      return (
        <div dir={dir} className="flex h-full w-full items-center justify-between gap-2 px-1">
          <span
            className={cn('truncate font-medium', !isMedium && 'text-foreground')}
            style={{ fontSize: fs, ...(isMedium ? { color: pal.text } : {}) }}
          >
            {el.text}
          </span>
          <span
            className={cn(
              'flex h-6 w-10 shrink-0 items-center rounded-full p-0.5',
              el.checked ? 'justify-end' : 'justify-start',
              !isMedium && (el.checked ? 'bg-foreground' : 'bg-muted'),
            )}
            style={isMedium ? { backgroundColor: el.checked ? pal.primary : pal.border } : undefined}
          >
            <span
              className={cn('h-5 w-5 rounded-full', !isMedium && 'bg-card')}
              style={isMedium ? { backgroundColor: pal.surface } : undefined}
            />
          </span>
        </div>
      );

    case 'heading':
      return (
        <div
          dir={dir}
          className={cn('flex h-full w-full items-center font-black leading-tight', !isMedium && 'text-foreground')}
          style={{ fontSize: fs, ...(isMedium ? { color: pal.text } : {}) }}
        >
          <span className="truncate">{el.text}</span>
        </div>
      );

    case 'text':
      return (
        <div
          dir={dir}
          className={cn('h-full w-full overflow-hidden leading-relaxed', !isMedium && 'text-muted-foreground')}
          style={{ fontSize: fs, ...(isMedium ? { color: pal.muted } : {}) }}
        >
          {el.text}
        </div>
      );

    case 'image':
    case 'video':
    case 'map':
      return (
        <div
          dir={dir}
          className={cn(
            'relative flex h-full w-full flex-col items-center justify-center gap-1 overflow-hidden rounded-xl border',
            !isMedium && 'border-border bg-muted/80 text-muted-foreground',
          )}
          style={mediumStyle({ backgroundColor: pal.accent, borderColor: pal.border, color: pal.text })}
        >
          <svg className="pointer-events-none absolute inset-0 h-full w-full opacity-25" aria-hidden>
            <line x1="0" y1="0" x2="100%" y2="100%" stroke="currentColor" strokeWidth="1" />
            <line x1="100%" y1="0" x2="0" y2="100%" stroke="currentColor" strokeWidth="1" />
          </svg>
          {el.type === 'video' && (
            <span
              className={cn('z-10 flex h-10 w-10 items-center justify-center rounded-full', !isMedium && 'bg-foreground text-card')}
              style={mediumStyle({ backgroundColor: pal.primary, color: pal.primaryText })}
            >
              <Play className="h-4 w-4" />
            </span>
          )}
          {el.type === 'map' && <MapPin className="z-10 h-6 w-6" style={mediumStyle({ color: pal.primary })} />}
          <span className="z-10 rounded px-2 py-0.5 text-center font-bold" style={{ fontSize: fs }}>
            {el.text}
          </span>
        </div>
      );

    case 'icon':
      return (
        <div
          className={cn(
            'flex h-full w-full items-center justify-center rounded-full border font-bold',
            !isMedium && 'border-border bg-muted text-foreground',
          )}
          style={{
            fontSize: fs,
            ...(isMedium ? { backgroundColor: pal.accent, borderColor: pal.border, color: pal.primary } : {}),
          }}
        >
          {el.text || '★'}
        </div>
      );

    case 'progress': {
      const pct = Math.max(0, Math.min(100, el.progress ?? 65));
      return (
        <div dir={dir} className="flex h-full w-full flex-col justify-center gap-1.5">
          <div className="flex items-center justify-between text-xs font-bold" style={{ fontSize: Math.max(11, fs - 1), ...(isMedium ? { color: pal.text } : {}) }}>
            <span className={cn('truncate', !isMedium && 'text-foreground')}>{el.text}</span>
            <span dir="ltr" className="font-mono">{pct}%</span>
          </div>
          <div
            className={cn('h-3 w-full overflow-hidden rounded-full', !isMedium && 'bg-muted')}
            style={mediumStyle({ backgroundColor: pal.accent })}
          >
            <div
              className={cn('h-full rounded-full', !isMedium && 'bg-foreground')}
              style={{ width: `${pct}%`, ...(isMedium ? { backgroundColor: pal.primary } : {}) }}
            />
          </div>
        </div>
      );
    }

    case 'card':
    case 'modal':
      return (
        <div
          dir={dir}
          className={cn(
            'flex h-full w-full flex-col rounded-2xl border p-3 shadow-sm',
            el.type === 'modal' && 'border-2 shadow-lg',
            !isMedium && 'border-border bg-card text-foreground',
          )}
          style={mediumStyle({
            backgroundColor: pal.surface,
            borderColor: el.type === 'modal' ? pal.primary : pal.border,
            color: pal.text,
          })}
        >
          <div className="font-bold leading-snug" style={{ fontSize: fs }}>
            {el.text}
          </div>
        </div>
      );

    case 'list': {
      const items = el.items && el.items.length > 0 ? el.items : ['عنصر 1', 'عنصر 2', 'عنصر 3'];
      return (
        <div
          dir={dir}
          className={cn(
            'flex h-full w-full flex-col overflow-hidden rounded-xl border',
            !isMedium && 'border-border bg-card text-foreground',
          )}
          style={mediumStyle({ backgroundColor: pal.surface, borderColor: pal.border, color: pal.text })}
        >
          <div
            className={cn('border-b px-3 py-1.5 text-xs font-black', !isMedium && 'border-border bg-muted/60 text-muted-foreground')}
            style={mediumStyle({ backgroundColor: pal.accent, borderColor: pal.border, color: pal.primary })}
          >
            {el.text}
          </div>
          <div className="flex-1 divide-y divide-border overflow-hidden">
            {items.map((item, idx) => (
              <div key={`${item}-${idx}`} className="flex items-center justify-between px-3 py-2" style={{ fontSize: Math.min(fs, 13) }}>
                <span className="truncate">{item}</span>
                <span className="text-xs opacity-50">‹</span>
              </div>
            ))}
          </div>
        </div>
      );
    }

    case 'table': {
      const cols = el.items && el.items.length > 0 ? el.items : ['العمود 1', 'العمود 2', 'العمود 3'];
      return (
        <div
          dir={dir}
          className={cn(
            'flex h-full w-full flex-col overflow-hidden rounded-xl border',
            !isMedium && 'border-border bg-card text-foreground',
          )}
          style={mediumStyle({ backgroundColor: pal.surface, borderColor: pal.border, color: pal.text })}
        >
          <div
            className={cn('grid border-b px-2 py-1.5 font-bold', !isMedium && 'border-border bg-muted text-foreground')}
            style={{
              gridTemplateColumns: `repeat(${cols.length}, minmax(0, 1fr))`,
              fontSize: Math.min(fs, 12),
              ...(isMedium ? { backgroundColor: pal.accent, borderColor: pal.border, color: pal.primary } : {}),
            }}
          >
            {cols.map((c, idx) => (
              <span key={`${c}-${idx}`} className="truncate text-center">{c}</span>
            ))}
          </div>
          {[1, 2, 3].map((row) => (
            <div
              key={row}
              className="grid flex-1 items-center border-b border-border/50 px-2 last:border-b-0"
              style={{
                gridTemplateColumns: `repeat(${cols.length}, minmax(0, 1fr))`,
                fontSize: Math.max(11, Math.min(fs, 12)),
              }}
            >
              {cols.map((_, ci) => (
                <span key={ci} className="mx-auto block h-2 w-3/4 rounded bg-current opacity-20" />
              ))}
            </div>
          ))}
        </div>
      );
    }
  }
}

export const WireframeStage: React.FC<Props> = ({
  project,
  screen,
  selectedIds,
  interactiveMode,
  showHotspots,
  showGrid,
  onSelectIds,
  onUpdateElements,
  onNavigateScreen,
  onDropNewComponent,
}) => {
  const frame = DEVICE_FRAMES[project.device];
  const palette = getPalette(project.paletteId);
  const isMedium = project.style === 'medium';
  const boardRef = useRef<HTMLDivElement>(null);
  const [guides, setGuides] = useState<AlignmentGuide[]>([]);

  // Fit desktop/tablet frames smoothly into viewport without overflowing
  const scale = useMemo(() => {
    if (project.device === 'phone') return 0.92;
    if (project.device === 'tablet') return 0.62;
    return 0.52;
  }, [project.device]);

  const dragRef = useRef<{
    mode: 'move' | 'resize';
    handle?: ResizeHandle;
    startClientX: number;
    startClientY: number;
    originMap: Map<string, { x: number; y: number; w: number; h: number }>;
    targetId: string;
    moved: boolean;
  } | null>(null);

  const clientToBoard = (clientX: number, clientY: number) => {
    const rect = boardRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return { x: 0, y: 0 };
    return {
      x: ((clientX - rect.left) / rect.width) * frame.w,
      y: ((clientY - rect.top) / rect.height) * frame.h,
    };
  };

  const handleElementPointerDown = (e: React.PointerEvent, el: WireframeElement) => {
    if (interactiveMode) {
      if (el.linkTo) {
        e.stopPropagation();
        onNavigateScreen(el.linkTo);
      }
      return;
    }

    e.stopPropagation();
    const isShift = e.shiftKey;
    let nextSelected: string[];
    if (isShift) {
      nextSelected = selectedIds.includes(el.id)
        ? selectedIds.filter((id) => id !== el.id)
        : [...selectedIds, el.id];
    } else if (selectedIds.includes(el.id)) {
      nextSelected = selectedIds;
    } else {
      nextSelected = [el.id];
    }
    onSelectIds(nextSelected);

    if (el.locked) return;

    const originMap = new Map<string, { x: number; y: number; w: number; h: number }>();
    for (const item of screen.elements) {
      if (nextSelected.includes(item.id) && !item.locked) {
        originMap.set(item.id, { x: item.x, y: item.y, w: item.w, h: item.h });
      }
    }
    if (originMap.size === 0) return;

    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragRef.current = {
      mode: 'move',
      startClientX: e.clientX,
      startClientY: e.clientY,
      originMap,
      targetId: el.id,
      moved: false,
    };
  };

  const handleResizePointerDown = (e: React.PointerEvent, el: WireframeElement, handle: ResizeHandle) => {
    if (interactiveMode || el.locked) return;
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    const originMap = new Map([[el.id, { x: el.x, y: el.y, w: el.w, h: el.h }]]);
    dragRef.current = {
      mode: 'resize',
      handle,
      startClientX: e.clientX,
      startClientY: e.clientY,
      originMap,
      targetId: el.id,
      moved: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    const drag = dragRef.current;
    if (!drag || !boardRef.current) return;
    const rect = boardRef.current.getBoundingClientRect();
    if (rect.width === 0) return;
    const dx = ((e.clientX - drag.startClientX) / rect.width) * frame.w;
    const dy = ((e.clientY - drag.startClientY) / rect.height) * frame.h;
    if (Math.abs(dx) > 1 || Math.abs(dy) > 1) drag.moved = true;

    const grid = project.gridSize || 8;
    if (drag.mode === 'move') {
      const primaryOrigin = drag.originMap.get(drag.targetId);
      if (!primaryOrigin) return;
      const others = screen.elements.filter((item) => !drag.originMap.has(item.id));
      const snapped = snapRectWithGuides(
        { id: drag.targetId, x: primaryOrigin.x + dx, y: primaryOrigin.y + dy, w: primaryOrigin.w, h: primaryOrigin.h },
        others,
        grid,
        5,
      );
      const deltaX = snapped.x - primaryOrigin.x;
      const deltaY = snapped.y - primaryOrigin.y;
      setGuides(snapped.guides);

      onUpdateElements(
        (els) =>
          els.map((item) => {
            const orig = drag.originMap.get(item.id);
            if (!orig) return item;
            return { ...item, x: orig.x + deltaX, y: orig.y + deltaY };
          }),
        false,
      );
    } else if (drag.mode === 'resize' && drag.handle) {
      const orig = drag.originMap.get(drag.targetId);
      if (!orig) return;
      let { x, y, w, h } = orig;
      const hnd = drag.handle;
      if (hnd.includes('e')) w = Math.max(24, snap(orig.w + dx, grid));
      if (hnd.includes('s')) h = Math.max(24, snap(orig.h + dy, grid));
      if (hnd.includes('w')) {
        const newX = snap(orig.x + dx, grid);
        const newW = orig.x + orig.w - newX;
        if (newW >= 24) {
          x = newX;
          w = newW;
        }
      }
      if (hnd.includes('n')) {
        const newY = snap(orig.y + dy, grid);
        const newH = orig.y + orig.h - newY;
        if (newH >= 24) {
          y = newY;
          h = newH;
        }
      }
      onUpdateElements(
        (els) => els.map((item) => (item.id === drag.targetId ? { ...item, x, y, w, h } : item)),
        false,
      );
    }
  };

  const handlePointerUp = () => {
    if (dragRef.current?.moved) {
      // Commit snapshot to history
      onUpdateElements((els) => [...els], true);
    }
    dragRef.current = null;
    setGuides([]);
  };

  const handleDragOver = (e: React.DragEvent) => {
    if (interactiveMode) return;
    if (e.dataTransfer.types.includes('application/x-wf-component')) {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'copy';
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    if (interactiveMode) return;
    const type = e.dataTransfer.getData('application/x-wf-component') as WireframeComponentType;
    if (!type) return;
    e.preventDefault();
    const pos = clientToBoard(e.clientX, e.clientY);
    onDropNewComponent(type, pos.x - 60, pos.y - 24);
  };

  const singleSelectedId = selectedIds.length === 1 ? selectedIds[0] : null;

  return (
    <div
      className="flex flex-col items-center overflow-x-auto bg-muted/40 p-3 sm:p-5"
      onClick={() => !interactiveMode && onSelectIds([])}
    >
      <div
        className="relative shrink-0 overflow-hidden rounded-[22px] border-2 border-border shadow-md"
        style={{ width: Math.round(frame.w * scale), height: Math.round(frame.h * scale) }}
      >
        <div
          ref={boardRef}
          role="img"
          aria-label={`مساحة تصميم الشاشة ${screen.name} بمقاس ${frame.w} في ${frame.h} بكسل وتضم ${screen.elements.length} عناصر`}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onDragOver={handleDragOver}
          onDrop={handleDrop}
          className={cn('relative origin-top-left select-none', !isMedium && 'bg-background')}
          style={{
            width: frame.w,
            height: frame.h,
            transform: `scale(${scale})`,
            touchAction: interactiveMode ? 'auto' : 'none',
            ...(isMedium ? { backgroundColor: palette.bg } : {}),
            backgroundImage:
              showGrid && !interactiveMode
                ? 'radial-gradient(hsl(var(--border)) 1px, transparent 1px)'
                : undefined,
            backgroundSize: showGrid && !interactiveMode ? `${project.gridSize}px ${project.gridSize}px` : undefined,
          }}
        >
          {screen.elements.map((el) => {
            const isSelected = !interactiveMode && selectedIds.includes(el.id);
            const hasLink = Boolean(el.linkTo);
            return (
              <div
                key={el.id}
                onPointerDown={(e) => handleElementPointerDown(e, el)}
                onClick={(e) => {
                  e.stopPropagation();
                  if (interactiveMode && el.linkTo) {
                    onNavigateScreen(el.linkTo);
                  }
                }}
                role={interactiveMode && hasLink ? 'button' : undefined}
                tabIndex={interactiveMode && hasLink ? 0 : undefined}
                onKeyDown={(e) => {
                  if (interactiveMode && hasLink && (e.key === 'Enter' || e.key === ' ')) {
                    e.preventDefault();
                    onNavigateScreen(el.linkTo!);
                  }
                }}
                className={cn(
                  'absolute box-border',
                  interactiveMode
                    ? hasLink
                      ? 'cursor-pointer ring-offset-1 transition hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary'
                      : 'cursor-default'
                    : el.locked
                      ? 'cursor-not-allowed'
                      : 'cursor-grab active:cursor-grabbing',
                  isSelected && 'z-20 outline outline-2 outline-primary',
                  interactiveMode && showHotspots && hasLink && 'ring-2 ring-primary ring-offset-2',
                )}
                style={{
                  left: el.x,
                  top: el.y,
                  width: el.w,
                  height: el.h,
                }}
              >
                {renderComponentVisual(el, isMedium, palette, project.dir)}

                {!interactiveMode && el.locked && (
                  <span
                    className="pointer-events-none absolute -top-2.5 left-1 flex h-5 w-5 items-center justify-center rounded-full bg-muted text-muted-foreground shadow"
                    title="عنصر مقفل"
                  >
                    <Lock className="h-3 w-3" />
                  </span>
                )}

                {!interactiveMode && hasLink && (
                  <span
                    className="pointer-events-none absolute -top-2.5 right-1 flex h-5 items-center gap-0.5 rounded-full bg-primary px-1.5 text-[10px] font-bold text-primary-foreground shadow"
                    title="مرتبط بشاشة أخرى"
                  >
                    <Link2 className="h-2.5 w-2.5" />
                  </span>
                )}

                {isSelected && singleSelectedId === el.id && !el.locked &&
                  HANDLES.map((h) => (
                    <span
                      key={h.id}
                      onPointerDown={(e) => handleResizePointerDown(e, el, h.id)}
                      className="absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-sm border-2 border-primary bg-card shadow-sm"
                      style={{
                        left: `${h.xPct * 100}%`,
                        top: `${h.yPct * 100}%`,
                        cursor: h.cursor,
                      }}
                    />
                  ))}
              </div>
            );
          })}

          {/* Alignment guides */}
          {!interactiveMode && guides.length > 0 && (
            <svg className="pointer-events-none absolute inset-0 z-30 h-full w-full" aria-hidden>
              {guides.map((g, idx) =>
                g.orientation === 'vertical' ? (
                  <line
                    key={`v-${idx}`}
                    x1={g.pos}
                    x2={g.pos}
                    y1={g.start}
                    y2={g.end}
                    strokeWidth={1.5}
                    strokeDasharray="4 3"
                    style={{ stroke: 'hsl(var(--destructive))' }}
                  />
                ) : (
                  <line
                    key={`h-${idx}`}
                    x1={g.start}
                    x2={g.end}
                    y1={g.pos}
                    y2={g.pos}
                    strokeWidth={1.5}
                    strokeDasharray="4 3"
                    style={{ stroke: 'hsl(var(--destructive))' }}
                  />
                ),
              )}
            </svg>
          )}
        </div>
      </div>

      <div className="mt-2 flex flex-wrap items-center justify-center gap-3 text-[11px] text-muted-foreground">
        <span dir="ltr" className="font-mono">{frame.w} × {frame.h} px</span>
        <span>الشبكة: {project.gridSize} بكسل</span>
        <span>{interactiveMode ? 'وضع العرض التفاعلي: اضغط على العناصر المرتبطة للتنقل' : 'اسحب العناصر أو استخدم مفاتيح الأسهم للتحريك'}</span>
      </div>
    </div>
  );
};
