import React, { useEffect, useRef } from 'react';
import { ReactionSystem } from '@/utils/chemicalEquilibriumEngine';

interface ReactorChamber2DProps {
  temperatureK: number;
  pressureAtm: number;
  volumeL: number;
  selectedReaction: ReactionSystem;
  ratioProducts: number;
  isPlaying: boolean;
  isFallback?: boolean;
}

interface Particle2D {
  x: number;
  y: number;
  vx: number;
  vy: number;
  isProduct: boolean;
}

export const ReactorChamber2D: React.FC<ReactorChamber2DProps> = ({
  temperatureK,
  pressureAtm,
  volumeL,
  selectedReaction,
  ratioProducts,
  isPlaying,
  isFallback = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particlesRef = useRef<Particle2D[]>([]);
  const propsRef = useRef({
    temperatureK,
    pressureAtm,
    volumeL,
    selectedReaction,
    ratioProducts,
    isPlaying,
  });

  propsRef.current = {
    temperatureK,
    pressureAtm,
    volumeL,
    selectedReaction,
    ratioProducts,
    isPlaying,
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const maxParticles = 48;
    const width = 560;
    const height = 420;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const chamberLeft = 140;
    const chamberWidth = 280;
    const chamberBottom = 355;
    const maxChamberH = 245;

    if (particlesRef.current.length === 0) {
      particlesRef.current = Array.from({ length: maxParticles }, (_, i) => ({
        x: chamberLeft + 20 + Math.random() * (chamberWidth - 40),
        y: chamberBottom - 20 - Math.random() * 140,
        vx: (Math.random() - 0.5) * 2.2,
        vy: (Math.random() - 0.5) * 2.2,
        isProduct: i < Math.round(propsRef.current.ratioProducts * maxParticles),
      }));
    }

    let animId = 0;

    const render = () => {
      const {
        temperatureK: temp,
        pressureAtm: press,
        volumeL: vol,
        selectedReaction: rxn,
        ratioProducts: prodRatio,
        isPlaying: playing,
      } = propsRef.current;

      const chamberH = Math.max(76, maxChamberH / (1 + (press - 0.5) * 0.35));
      const pistonBottomY = chamberBottom - chamberH;
      const productCount = Math.round(Math.max(0, Math.min(1, prodRatio)) * maxParticles);
      const speedScale = Math.sqrt(temp / 300);

      // Clear background
      ctx.clearRect(0, 0, width, height);
      const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
      bgGrad.addColorStop(0, '#020617');
      bgGrad.addColorStop(1, '#0f172a');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // Subtle gas tint inside vessel based on reactant vs product color
      const tintGrad = ctx.createLinearGradient(chamberLeft, pistonBottomY, chamberLeft, chamberBottom);
      tintGrad.addColorStop(0, `${rxn.reactantColor}1c`);
      tintGrad.addColorStop(1, `${rxn.productColor}22`);
      ctx.fillStyle = tintGrad;
      ctx.fillRect(chamberLeft, pistonBottomY, chamberWidth, chamberH);

      // Outer glass cylinder walls (full height frame)
      const cylinderTop = chamberBottom - maxChamberH - 22;
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.55)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(chamberLeft, cylinderTop);
      ctx.lineTo(chamberLeft, chamberBottom);
      ctx.lineTo(chamberLeft + chamberWidth, chamberBottom);
      ctx.lineTo(chamberLeft + chamberWidth, cylinderTop);
      ctx.stroke();

      // Solid metallic base
      ctx.fillStyle = '#334155';
      ctx.fillRect(chamberLeft - 14, chamberBottom, chamberWidth + 28, 16);
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(chamberLeft - 14, chamberBottom, chamberWidth + 28, 16);

      // Volume tick marks on right wall
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
      ctx.lineWidth = 1;
      for (let i = 1; i <= 5; i++) {
        const y = chamberBottom - (maxChamberH / 5) * i;
        ctx.beginPath();
        ctx.moveTo(chamberLeft + chamberWidth, y);
        ctx.lineTo(chamberLeft + chamberWidth + 8, y);
        ctx.stroke();
      }

      // Piston rod & head
      const rodWidth = 18;
      const rodX = chamberLeft + chamberWidth / 2 - rodWidth / 2;
      const pistonHeadH = 18;
      const rodTop = Math.max(18, pistonBottomY - pistonHeadH - 85);

      const rodGrad = ctx.createLinearGradient(rodX, 0, rodX + rodWidth, 0);
      rodGrad.addColorStop(0, '#64748b');
      rodGrad.addColorStop(0.5, '#cbd5e1');
      rodGrad.addColorStop(1, '#475569');
      ctx.fillStyle = rodGrad;
      ctx.fillRect(rodX, rodTop, rodWidth, pistonBottomY - pistonHeadH - rodTop);

      const headGrad = ctx.createLinearGradient(chamberLeft, 0, chamberLeft + chamberWidth, 0);
      headGrad.addColorStop(0, '#334155');
      headGrad.addColorStop(0.5, '#64748b');
      headGrad.addColorStop(1, '#334155');
      ctx.fillStyle = headGrad;
      ctx.fillRect(chamberLeft + 2, pistonBottomY - pistonHeadH, chamberWidth - 4, pistonHeadH);
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(chamberLeft + 2, pistonBottomY - pistonHeadH, chamberWidth - 4, pistonHeadH);

      // Piston readout badge
      ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.5)';
      ctx.lineWidth = 1;
      const badgeW = 166;
      const badgeH = 24;
      const badgeX = chamberLeft + chamberWidth / 2 - badgeW / 2;
      const badgeY = Math.max(12, pistonBottomY - pistonHeadH - 32);
      ctx.beginPath();
      ctx.roundRect(badgeX, badgeY, badgeW, badgeH, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fcd34d';
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`P = ${press.toFixed(1)} atm | V = ${vol.toFixed(2)} L`, badgeX + badgeW / 2, badgeY + badgeH / 2);

      // Update & draw gas molecules
      const pad = 10;
      const minX = chamberLeft + pad;
      const maxX = chamberLeft + chamberWidth - pad;
      const minY = pistonBottomY + pad;
      const maxY = chamberBottom - pad;

      particlesRef.current.forEach((p, idx) => {
        p.isProduct = idx < productCount;
        if (playing) {
          p.x += p.vx * speedScale;
          p.y += p.vy * speedScale;
        }

        if (p.x < minX) {
          p.x = minX;
          p.vx = Math.abs(p.vx);
        } else if (p.x > maxX) {
          p.x = maxX;
          p.vx = -Math.abs(p.vx);
        }

        if (p.y < minY) {
          p.y = minY;
          p.vy = Math.abs(p.vy);
        } else if (p.y > maxY) {
          p.y = maxY;
          p.vy = -Math.abs(p.vy);
        }

        const radius = p.isProduct ? 6.5 : 5;
        const color = p.isProduct ? rxn.productColor : rxn.reactantColor;
        ctx.beginPath();
        ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.shadowColor = color;
        ctx.shadowBlur = 8;
        ctx.fill();
        ctx.shadowBlur = 0;
      });

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, []);

  return (
    <div className="w-full h-full flex flex-col items-center justify-center bg-slate-950 relative select-none">
      <canvas
        ref={canvasRef}
        className="w-full h-full object-contain max-w-[560px] max-h-[420px]"
        aria-label="محاكاة مفاعل الاتزان الكيميائي ثنائية الأبعاد"
      />
      <div className="absolute top-3 left-3 flex items-center gap-3 bg-slate-900/85 backdrop-blur-md px-3 py-1.5 rounded-xl border border-slate-800 text-[11px] text-slate-300">
        <span className="flex items-center gap-1.5">
          <span
            className="w-2.5 h-2.5 rounded-full inline-block"
            style={{ backgroundColor: selectedReaction.reactantColor }}
          />
          المتفاعلات ({Math.round((1 - ratioProducts) * 100)}%)
        </span>
        <span className="flex items-center gap-1.5">
          <span
            className="w-2.5 h-2.5 rounded-full inline-block"
            style={{ backgroundColor: selectedReaction.productColor }}
          />
          النواتج ({Math.round(ratioProducts * 100)}%)
        </span>
      </div>
      {isFallback && (
        <div className="absolute top-3 right-3 bg-amber-500/15 border border-amber-500/40 text-amber-300 text-[11px] px-2.5 py-1 rounded-lg">
          وضع العرض ثنائي الأبعاد (بديل WebGL)
        </div>
      )}
    </div>
  );
};
