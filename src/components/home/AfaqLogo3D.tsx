import React, { useEffect, useRef } from 'react';
import { usePerfTier } from '@/contexts/PerfTierContext';
import { cn } from '@/lib/utils';

/**
 * The آفاق العلم logo as a light 3D object: no WebGL, no library.
 * The logo is cut into four transparent layers (frame, book, tree, canopy) stacked with translateZ,
 * so tilting the stack gives real parallax depth. Idle: a slow CSS sway. Pointer/drag: a tilt that
 * eases with one requestAnimationFrame loop that stops as soon as it settles.
 * Light performance tier / reduced motion: the same stack, static.
 * Layers: public/brand/afaq/layer-*.webp (600px) and layer-*-sm.webp (300px) for phones.
 */

const LAYERS = [
  { name: 'frame', z: 0 },
  { name: 'book', z: 26 },
  { name: 'tree', z: 42 },
  { name: 'canopy', z: 66 },
] as const;

/** Loose mosaic tiles that float in front of the canopy (positions in % of the stage). */
const TILES = [
  { x: 14, y: 20, s: 14, c: '--brand-from', z: 120, d: 0 },
  { x: 80, y: 14, s: 12, c: '--gold', z: 140, d: 1.2 },
  { x: 88, y: 42, s: 10, c: '--brand-to', z: 100, d: 2.1 },
  { x: 6, y: 50, s: 9, c: '--gold', z: 110, d: 0.6 },
  { x: 64, y: 4, s: 9, c: '--brand-to', z: 90, d: 1.8 },
  { x: 30, y: 6, s: 8, c: '--brand-from', z: 130, d: 2.6 },
] as const;

const src = (name: string) => ({
  src: `/brand/afaq/layer-${name}.webp`,
  srcSet: `/brand/afaq/layer-${name}-sm.webp 300w, /brand/afaq/layer-${name}.webp 600w`,
});

export const AfaqLogo3D: React.FC<{ className?: string }> = ({ className }) => {
  const { isLight } = usePerfTier();
  const stageRef = useRef<HTMLDivElement>(null);
  const rigRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const stage = stageRef.current;
    const rig = rigRef.current;
    if (isLight || !stage || !rig) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let tx = 0;
    let ty = 0;
    let cx = 0;
    let cy = 0;
    let raf = 0;

    const tick = () => {
      cx += (tx - cx) * 0.09;
      cy += (ty - cy) * 0.09;
      rig.style.transform = `rotateX(${cy.toFixed(2)}deg) rotateY(${cx.toFixed(2)}deg)`;
      if (Math.abs(tx - cx) > 0.03 || Math.abs(ty - cy) > 0.03) {
        raf = requestAnimationFrame(tick);
      } else {
        raf = 0;
        if (tx === 0 && ty === 0) stage.removeAttribute('data-active');
      }
    };
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };
    const onMove = (e: PointerEvent) => {
      const r = stage.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - 0.5;
      const py = (e.clientY - r.top) / r.height - 0.5;
      tx = px * 26;
      ty = -py * 18;
      stage.setAttribute('data-active', 'true');
      stage.style.setProperty('--gx', `${((px + 0.5) * 100).toFixed(1)}%`);
      stage.style.setProperty('--gy', `${((py + 0.5) * 100).toFixed(1)}%`);
      kick();
    };
    const onLeave = () => {
      tx = 0;
      ty = 0;
      kick();
    };

    stage.addEventListener('pointermove', onMove, { passive: true });
    stage.addEventListener('pointerleave', onLeave);
    stage.addEventListener('pointerup', onLeave);
    stage.addEventListener('pointercancel', onLeave);
    return () => {
      cancelAnimationFrame(raf);
      stage.removeEventListener('pointermove', onMove);
      stage.removeEventListener('pointerleave', onLeave);
      stage.removeEventListener('pointerup', onLeave);
      stage.removeEventListener('pointercancel', onLeave);
    };
  }, [isLight]);

  return (
    <div
      ref={stageRef}
      className={cn('afaq-logo-stage group relative mx-auto aspect-[600/748] w-full select-none [perspective:1100px] [touch-action:pan-y]', className)}
    >
      {/* soft brand glow behind the object */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-[12%] rounded-full bg-gradient-to-br from-brand-from/25 via-gold/15 to-brand-to/25 blur-3xl"
      />
      <div className={cn('relative h-full w-full [transform-style:preserve-3d]', !isLight && 'afaq-sway')}>
        <div ref={rigRef} className="relative h-full w-full [transform-style:preserve-3d]">
          {LAYERS.map(({ name, z }, i) => (
            <img
              key={name}
              {...src(name)}
              sizes="(min-width: 1024px) 420px, 260px"
              width={600}
              height={748}
              decoding="async"
              draggable={false}
              alt={i === 0 ? 'شعار آفاق العلم: شجرة تنمو من كتاب مفتوح داخل قوس' : ''}
              className="absolute inset-0 h-full w-full drop-shadow-[0_10px_14px_hsl(var(--foreground)/0.08)]"
              style={{ transform: `translateZ(${z}px)` }}
            />
          ))}
          {/* light glare, clipped to the canopy so it only lights the logo itself */}
          {!isLight && (
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-data-[active=true]:opacity-100"
              style={{
                transform: 'translateZ(67px)',
                background: 'radial-gradient(circle at var(--gx,30%) var(--gy,20%), hsl(0 0% 100% / 0.55), transparent 42%)',
                mixBlendMode: 'soft-light',
                WebkitMaskImage: 'url(/brand/afaq/layer-canopy-sm.webp)',
                maskImage: 'url(/brand/afaq/layer-canopy-sm.webp)',
                WebkitMaskSize: '100% 100%',
                maskSize: '100% 100%',
              }}
            />
          )}
          {TILES.map((t, i) => (
            <span
              key={i}
              aria-hidden
              className="absolute block"
              style={{
                left: `${t.x}%`,
                top: `${t.y}%`,
                transform: `translateZ(${t.z}px)`,
              }}
            >
              <span
                className={cn('block rotate-45 rounded-[2px] shadow-sm', !isLight && 'afaq-tile-float')}
                style={{
                  width: t.s,
                  height: t.s,
                  background: `hsl(var(${t.c}))`,
                  animationDelay: `${t.d}s`,
                }}
              />
            </span>
          ))}
        </div>
      </div>
      {/* ground shadow */}
      <div aria-hidden className="pointer-events-none absolute -bottom-3 left-1/2 h-6 w-3/5 -translate-x-1/2 rounded-[50%] bg-foreground/10 blur-xl" />
    </div>
  );
};

export default AfaqLogo3D;
