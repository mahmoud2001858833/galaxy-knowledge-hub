import React, { useCallback, useEffect, useRef, useState } from 'react';
import { usePerfTier } from '@/contexts/PerfTierContext';
import { cn } from '@/lib/utils';

/**
 * The آفاق العلم logo as a light, interactive 3D object (no WebGL, no library).
 * - Four transparent layers (frame, book, tree, canopy) stacked with translateZ: tilting gives real parallax.
 * - Idle: a slow CSS sway. Pointer / drag: the stack tilts toward the pointer, the layers pull apart
 *   (exploded depth, driven by one CSS variable) and the mosaic tiles drift outward.
 * - Click / tap / Enter: «إزهار» — the tiles burst out of the canopy and settle back, with a gold ripple.
 * - Light performance tier / reduced motion: the same stack, static.
 * Layers: public/brand/afaq/layer-*.webp (600px) and layer-*-sm.webp (300px) for phones.
 */

const LAYERS = [
  { name: 'frame', z: 0 },
  { name: 'book', z: 26 },
  { name: 'tree', z: 44 },
  { name: 'canopy', z: 70 },
] as const;

const COLORS = ['--brand-from', '--gold', '--brand-to'] as const;
/** Canopy centre in % of the stage. */
const CX = 50;
const CY = 36;

/** Mosaic tiles on an arc around the canopy; dx/dy = outward direction (px at full spread). */
const TILES = Array.from({ length: 14 }, (_, i) => {
  const a = (-180 + (i / 13) * 180) * (Math.PI / 180) + (i % 2 ? 0.08 : -0.06);
  const r = 40 + (i % 3) * 4;
  return {
    x: CX + Math.cos(a) * r,
    y: CY + Math.sin(a) * r * 0.92,
    dx: Math.cos(a) * (16 + (i % 4) * 6),
    dy: Math.sin(a) * (16 + (i % 4) * 6),
    s: 7 + ((i * 5) % 7),
    c: COLORS[i % 3],
    z: 90 + ((i * 17) % 60),
    d: (i % 5) * 0.5,
  };
});

const src = (name: string) => ({
  src: `/brand/afaq/layer-${name}.webp`,
  srcSet: `/brand/afaq/layer-${name}-sm.webp 300w, /brand/afaq/layer-${name}.webp 600w`,
});

export const AfaqLogo3D: React.FC<{ className?: string }> = ({ className }) => {
  const { isLight } = usePerfTier();
  const stageRef = useRef<HTMLDivElement>(null);
  const rigRef = useRef<HTMLDivElement>(null);
  const [bloom, setBloom] = useState(0);
  const [touched, setTouched] = useState(false);
  const animated = !isLight;

  useEffect(() => {
    const stage = stageRef.current;
    const rig = rigRef.current;
    if (!animated || !stage || !rig) return;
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
      if (Math.abs(tx - cx) > 0.03 || Math.abs(ty - cy) > 0.03) raf = requestAnimationFrame(tick);
      else raf = 0;
    };
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };
    const onMove = (e: PointerEvent) => {
      const r = stage.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - 0.5;
      const py = (e.clientY - r.top) / r.height - 0.5;
      tx = px * 30;
      ty = -py * 20;
      stage.setAttribute('data-active', 'true');
      stage.style.setProperty('--pop', '1');
      stage.style.setProperty('--gx', `${((px + 0.5) * 100).toFixed(1)}%`);
      stage.style.setProperty('--gy', `${((py + 0.5) * 100).toFixed(1)}%`);
      kick();
    };
    const onLeave = () => {
      tx = 0;
      ty = 0;
      stage.removeAttribute('data-active');
      stage.style.setProperty('--pop', '0');
      kick();
    };

    stage.addEventListener('pointermove', onMove, { passive: true });
    stage.addEventListener('pointerleave', onLeave);
    stage.addEventListener('pointercancel', onLeave);
    return () => {
      cancelAnimationFrame(raf);
      stage.removeEventListener('pointermove', onMove);
      stage.removeEventListener('pointerleave', onLeave);
      stage.removeEventListener('pointercancel', onLeave);
    };
  }, [animated]);

  const fireBloom = useCallback(() => {
    setTouched(true);
    if (!animated || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    setBloom((n) => n + 1);
  }, [animated]);

  return (
    <div className={cn('relative', className)}>
      <div
        ref={stageRef}
        role="button"
        tabIndex={0}
        aria-label="شعار آفاق العلم التفاعلي: اضغط ليزهر"
        onClick={fireBloom}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            fireBloom();
          }
        }}
        className="afaq-logo-stage group relative mx-auto aspect-[600/748] w-full cursor-pointer select-none rounded-[2rem] outline-none [perspective:1100px] [touch-action:pan-y] focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-paper"
        style={{ ['--pop' as string]: 0 }}
      >
        {/* soft brand glow; brightens while the logo is active */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-[12%] rounded-full bg-gradient-to-br from-brand-from/25 via-gold/20 to-brand-to/25 blur-3xl transition-opacity duration-700 group-data-[active=true]:opacity-100 lg:opacity-70"
        />
        <div className={cn('relative h-full w-full [transform-style:preserve-3d]', animated && 'afaq-sway')}>
          <div ref={rigRef} className="relative h-full w-full [transform-style:preserve-3d]">
            {LAYERS.map(({ name, z }, i) => (
              <img
                key={name}
                {...src(name)}
                sizes="(min-width: 1024px) 420px, 240px"
                width={600}
                height={748}
                decoding="async"
                draggable={false}
                alt={i === 0 ? 'شعار آفاق العلم: شجرة تنمو من كتاب مفتوح داخل قوس' : ''}
                className="absolute inset-0 h-full w-full drop-shadow-[0_10px_14px_hsl(var(--foreground)/0.08)] transition-transform duration-700 ease-[cubic-bezier(.2,.8,.2,1)]"
                style={{ transform: `translateZ(calc(${z}px * (1 + var(--pop, 0) * 0.85)))` }}
              />
            ))}

            {/* light glare, clipped to the canopy so it only lights the logo itself */}
            {animated && (
              <div
                aria-hidden
                className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-data-[active=true]:opacity-100"
                style={{
                  transform: 'translateZ(calc(71px * (1 + var(--pop, 0) * 0.85)))',
                  background: 'radial-gradient(circle at var(--gx,30%) var(--gy,20%), hsl(0 0% 100% / 0.6), transparent 42%)',
                  mixBlendMode: 'soft-light',
                  WebkitMaskImage: 'url(/brand/afaq/layer-canopy-sm.webp)',
                  maskImage: 'url(/brand/afaq/layer-canopy-sm.webp)',
                  WebkitMaskSize: '100% 100%',
                  maskSize: '100% 100%',
                }}
              />
            )}

            {/* gold ripple on bloom */}
            {bloom > 0 && animated && (
              <span
                key={`ripple-${bloom}`}
                aria-hidden
                className="afaq-ripple pointer-events-none absolute rounded-full border-2 border-gold"
                style={{ left: `${CX}%`, top: `${CY}%`, width: '40%', aspectRatio: '1', transform: 'translate(-50%, -50%) translateZ(80px)' }}
              />
            )}

            {TILES.map((t, i) => (
              <span
                key={i}
                aria-hidden
                className="absolute block transition-transform duration-700 ease-[cubic-bezier(.2,.8,.2,1)]"
                style={{
                  left: `${t.x}%`,
                  top: `${t.y}%`,
                  transform: `translateZ(${t.z}px) translate(calc(${t.dx.toFixed(1)}px * var(--pop, 0)), calc(${t.dy.toFixed(1)}px * var(--pop, 0)))`,
                }}
              >
                <span
                  key={bloom}
                  className={cn('block', animated && bloom > 0 && 'afaq-tile-burst')}
                  style={{
                    ['--bx' as string]: `${(t.dx * 3.2).toFixed(1)}px`,
                    ['--by' as string]: `${(t.dy * 3.2).toFixed(1)}px`,
                    animationDelay: `${(i % 5) * 35}ms`,
                  }}
                >
                  <span
                    className={cn('block rotate-45 rounded-[2px] shadow-sm', animated && 'afaq-tile-float')}
                    style={{ width: t.s, height: t.s, background: `hsl(var(${t.c}))`, animationDelay: `${t.d}s` }}
                  />
                </span>
              </span>
            ))}
          </div>
        </div>
        {/* ground shadow: widens as the layers lift */}
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-3 left-1/2 h-6 w-3/5 -translate-x-1/2 rounded-[50%] bg-foreground/10 blur-xl transition-all duration-700 group-data-[active=true]:w-4/5 group-data-[active=true]:bg-foreground/15"
        />
      </div>

      {animated && (
        <p
          aria-hidden
          className={cn(
            'mt-4 flex items-center justify-center gap-2 text-xs font-semibold text-muted-foreground transition-opacity duration-700',
            touched ? 'opacity-0' : 'opacity-100',
          )}
        >
          <span className="h-1.5 w-1.5 animate-pulse rotate-45 bg-gold" />
          حرّك المؤشر فوق الشعار أو اضغط عليه
        </p>
      )}
    </div>
  );
};

export default AfaqLogo3D;
