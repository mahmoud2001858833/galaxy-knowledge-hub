/** Loops a recorded take at its real speed (drawing: drawSkeleton.ts). */
import React, { useEffect, useRef } from 'react';
import { FEATURE_SPEC_VERSION } from '../landmarks/features';
import { drawFrame } from './drawSkeleton';

interface PlayerProps {
  frames: Float32Array[];
  timestamps: Float32Array;
  aspect: number;
  mirror?: boolean;
  className?: string;
}

export const SkeletonPlayer: React.FC<PlayerProps> = ({ frames, timestamps, aspect, mirror = true, className }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx || !frames.length) return;
    const total = (timestamps[timestamps.length - 1] ?? 0) + 400;
    const start = performance.now();
    let raf = 0;
    const tick = () => {
      const t = (performance.now() - start) % total;
      let i = 0;
      while (i + 1 < frames.length && timestamps[i + 1] <= t) i++;
      drawFrame(ctx, frames[i], { aspect, mirror });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [frames, timestamps, aspect, mirror]);
  return (
    <canvas
      ref={ref}
      width={480}
      height={Math.round(480 / (aspect || 4 / 3))}
      className={className}
      aria-label={`عرض الهيكل المسجَّل (${frames.length} إطار، مواصفات v${FEATURE_SPEC_VERSION})`}
    />
  );
};
