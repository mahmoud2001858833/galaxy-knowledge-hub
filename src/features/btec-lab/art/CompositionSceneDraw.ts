/**
 * Procedural canvas rendering for built-in CompositionLab scenes and overlay export.
 */
import {
  BUILTIN_SCENES,
  type BuiltinSceneId,
  type OverlayShape,
  type Point,
} from './composition';

/** Renders one of the 5 built-in interactive scenes onto a canvas at `w × h`. */
export function drawBuiltinScene(
  ctx: CanvasRenderingContext2D,
  sceneId: BuiltinSceneId,
  w: number,
  h: number,
  subject: Point,
): void {
  const scene = BUILTIN_SCENES.find((s) => s.id === sceneId) ?? BUILTIN_SCENES[0];
  const hy = h * scene.horizonY;

  // Sky gradient
  const sky = ctx.createLinearGradient(0, 0, 0, hy);
  sky.addColorStop(0, scene.skyTop);
  sky.addColorStop(1, scene.skyBottom);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, hy + 2);

  // Ground / water / table gradient
  const ground = ctx.createLinearGradient(0, hy, 0, h);
  ground.addColorStop(0, scene.groundTop);
  ground.addColorStop(1, scene.groundBottom);
  ctx.fillStyle = ground;
  ctx.fillRect(0, hy, w, h - hy);

  const sx = subject.x * w;
  const sy = subject.y * h;
  const unit = Math.min(w, h);

  if (sceneId === 'wadi-rum') {
    // Sun glow
    ctx.fillStyle = scene.accent;
    ctx.beginPath();
    ctx.arc(w * 0.28, hy * 0.52, unit * 0.085, 0, Math.PI * 2);
    ctx.fill();

    // Distant sandstone mesas
    ctx.fillStyle = '#a85a38';
    ctx.beginPath();
    ctx.moveTo(0, hy);
    ctx.lineTo(w * 0.08, hy - h * 0.16);
    ctx.lineTo(w * 0.24, hy - h * 0.15);
    ctx.lineTo(w * 0.34, hy);
    ctx.lineTo(w * 0.56, hy);
    ctx.lineTo(w * 0.65, hy - h * 0.22);
    ctx.lineTo(w * 0.82, hy - h * 0.2);
    ctx.lineTo(w * 0.92, hy - h * 0.08);
    ctx.lineTo(w, hy);
    ctx.closePath();
    ctx.fill();

    // Rolling dune shadow
    ctx.fillStyle = '#b45a32';
    ctx.beginPath();
    ctx.moveTo(0, hy + h * 0.14);
    ctx.quadraticCurveTo(w * 0.35, hy + h * 0.04, w * 0.65, hy + h * 0.18);
    ctx.quadraticCurveTo(w * 0.85, hy + h * 0.24, w, hy + h * 0.12);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    // Movable subject: camel + traveller silhouette
    ctx.save();
    ctx.translate(sx, sy);
    const s = unit * 0.0022;
    ctx.scale(s, s);
    // Cast shadow
    ctx.fillStyle = 'rgba(28, 12, 8, 0.32)';
    ctx.beginPath();
    ctx.ellipse(-18, 42, 62, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    // Camel silhouette
    ctx.fillStyle = scene.dark;
    ctx.beginPath();
    ctx.moveTo(-42, 40);
    ctx.lineTo(-38, 5);
    ctx.quadraticCurveTo(-30, -28, -12, -32);
    ctx.quadraticCurveTo(4, -36, 14, -8);
    ctx.lineTo(28, -2);
    ctx.quadraticCurveTo(38, -18, 46, -24);
    ctx.lineTo(54, -22);
    ctx.lineTo(50, -14);
    ctx.lineTo(38, 10);
    ctx.lineTo(32, 40);
    ctx.lineTo(24, 40);
    ctx.lineTo(24, 14);
    ctx.lineTo(12, 14);
    ctx.lineTo(10, 40);
    ctx.lineTo(2, 40);
    ctx.lineTo(2, 12);
    ctx.lineTo(-22, 12);
    ctx.lineTo(-26, 40);
    ctx.lineTo(-34, 40);
    ctx.lineTo(-32, 14);
    ctx.lineTo(-42, 40);
    ctx.closePath();
    ctx.fill();
    // Traveller beside camel
    ctx.beginPath();
    ctx.arc(68, -10, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(62, -2);
    ctx.lineTo(74, -2);
    ctx.lineTo(78, 38);
    ctx.lineTo(58, 38);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  } else if (sceneId === 'olive-hill') {
    // Soft clouds
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath();
    ctx.ellipse(w * 0.72, h * 0.24, w * 0.14, h * 0.045, 0, 0, Math.PI * 2);
    ctx.ellipse(w * 0.24, h * 0.3, w * 0.1, h * 0.035, 0, 0, Math.PI * 2);
    ctx.fill();

    // Layered hills
    ctx.fillStyle = '#6b8450';
    ctx.beginPath();
    ctx.moveTo(0, hy + h * 0.06);
    ctx.quadraticCurveTo(w * 0.28, hy - h * 0.14, w * 0.58, hy + h * 0.04);
    ctx.quadraticCurveTo(w * 0.82, hy - h * 0.08, w, hy + h * 0.05);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    // Terraced stone wall curve
    ctx.strokeStyle = '#d4cbb8';
    ctx.lineWidth = Math.max(2, unit * 0.008);
    ctx.beginPath();
    ctx.moveTo(0, hy + h * 0.18);
    ctx.quadraticCurveTo(w * 0.5, hy + h * 0.08, w, hy + h * 0.2);
    ctx.stroke();

    // Movable subject: ancient olive tree
    ctx.save();
    ctx.translate(sx, sy);
    const s = unit * 0.0024;
    ctx.scale(s, s);
    ctx.fillStyle = 'rgba(24, 34, 16, 0.28)';
    ctx.beginPath();
    ctx.ellipse(4, 48, 52, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    // Gnarled trunk
    ctx.fillStyle = '#5c4632';
    ctx.beginPath();
    ctx.moveTo(-12, 48);
    ctx.quadraticCurveTo(-8, 18, -16, -8);
    ctx.lineTo(14, -8);
    ctx.quadraticCurveTo(8, 20, 16, 48);
    ctx.closePath();
    ctx.fill();
    // Olive canopy (multi-tone)
    ctx.fillStyle = '#384f2b';
    ctx.beginPath();
    ctx.arc(-28, -22, 34, 0, Math.PI * 2);
    ctx.arc(24, -20, 32, 0, Math.PI * 2);
    ctx.arc(0, -44, 38, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6f8756';
    ctx.beginPath();
    ctx.arc(-14, -46, 22, 0, Math.PI * 2);
    ctx.arc(16, -34, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (sceneId === 'stone-alley') {
    // Limestone walls converging toward vanishing point
    ctx.fillStyle = '#dfd3be';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(w * 0.42, hy - h * 0.12);
    ctx.lineTo(w * 0.42, hy + h * 0.04);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#b9a68c';
    ctx.beginPath();
    ctx.moveTo(w, 0);
    ctx.lineTo(w * 0.58, hy - h * 0.12);
    ctx.lineTo(w * 0.58, hy + h * 0.04);
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();

    // Stone arch across alley
    ctx.fillStyle = '#9c8870';
    ctx.beginPath();
    ctx.rect(w * 0.34, 0, w * 0.32, hy * 0.55);
    ctx.fill();
    ctx.fillStyle = scene.skyBottom;
    ctx.beginPath();
    ctx.arc(w * 0.5, hy * 0.55, w * 0.12, Math.PI, 0);
    ctx.fill();

    // Perspective stone steps
    ctx.strokeStyle = 'rgba(53, 43, 34, 0.35)';
    ctx.lineWidth = Math.max(1.5, unit * 0.004);
    for (let i = 1; i <= 6; i++) {
      const y = hy + (h - hy) * (i / 6.5);
      ctx.beginPath();
      ctx.moveTo(w * (0.42 - i * 0.055), y);
      ctx.lineTo(w * (0.58 + i * 0.055), y);
      ctx.stroke();
    }

    // Movable subject: hanging brass lantern
    ctx.save();
    ctx.translate(sx, sy);
    const s = unit * 0.0024;
    ctx.scale(s, s);
    // Glow
    const glow = ctx.createRadialGradient(0, 8, 4, 0, 8, 65);
    glow.addColorStop(0, 'rgba(247, 198, 92, 0.85)');
    glow.addColorStop(1, 'rgba(247, 198, 92, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 8, 65, 0, Math.PI * 2);
    ctx.fill();
    // Bracket & body
    ctx.strokeStyle = scene.dark;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, -68);
    ctx.lineTo(0, -24);
    ctx.stroke();
    ctx.fillStyle = scene.dark;
    ctx.beginPath();
    ctx.moveTo(-16, -14);
    ctx.lineTo(0, -28);
    ctx.lineTo(16, -14);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = scene.accent;
    ctx.fillRect(-12, -14, 24, 34);
    ctx.strokeRect(-12, -14, 24, 34);
    ctx.fillStyle = scene.dark;
    ctx.beginPath();
    ctx.moveTo(-15, 20);
    ctx.lineTo(15, 20);
    ctx.lineTo(0, 34);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  } else if (sceneId === 'sea-boat') {
    // Setting sun & shimmering reflection
    ctx.fillStyle = scene.accent;
    ctx.beginPath();
    ctx.arc(w * 0.68, hy - unit * 0.03, unit * 0.09, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(244, 208, 111, 0.35)';
    for (let i = 0; i < 8; i++) {
      const ry = hy + (i + 1) * (h - hy) * 0.095;
      const rw = unit * (0.16 - i * 0.012);
      ctx.fillRect(w * 0.68 - rw / 2, ry, rw, unit * 0.012);
    }

    // Distant headland
    ctx.fillStyle = '#203a4c';
    ctx.beginPath();
    ctx.moveTo(0, hy);
    ctx.quadraticCurveTo(w * 0.14, hy - h * 0.08, w * 0.34, hy);
    ctx.closePath();
    ctx.fill();

    // Movable subject: sailboat
    ctx.save();
    ctx.translate(sx, sy);
    const s = unit * 0.0024;
    ctx.scale(s, s);
    // Water shadow
    ctx.fillStyle = 'rgba(16, 33, 43, 0.35)';
    ctx.beginPath();
    ctx.ellipse(0, 32, 54, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    // Hull
    ctx.fillStyle = scene.dark;
    ctx.beginPath();
    ctx.moveTo(-48, 14);
    ctx.lineTo(48, 14);
    ctx.lineTo(34, 30);
    ctx.lineTo(-34, 30);
    ctx.closePath();
    ctx.fill();
    // Main sail
    ctx.fillStyle = scene.light;
    ctx.beginPath();
    ctx.moveTo(-4, 10);
    ctx.lineTo(-4, -76);
    ctx.quadraticCurveTo(32, -32, 40, 10);
    ctx.closePath();
    ctx.fill();
    // Secondary jib
    ctx.fillStyle = '#e8d7bc';
    ctx.beginPath();
    ctx.moveTo(-10, 10);
    ctx.lineTo(-10, -56);
    ctx.lineTo(-42, 10);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  } else {
    // window-still: studio window light on wall + wooden table + movable clay jug
    ctx.fillStyle = '#cad2c5';
    ctx.fillRect(w * 0.08, h * 0.08, w * 0.34, h * 0.56);
    ctx.strokeStyle = '#2f3e46';
    ctx.lineWidth = Math.max(4, unit * 0.014);
    ctx.strokeRect(w * 0.08, h * 0.08, w * 0.34, h * 0.56);
    ctx.beginPath();
    ctx.moveTo(w * 0.25, h * 0.08);
    ctx.lineTo(w * 0.25, h * 0.64);
    ctx.moveTo(w * 0.08, h * 0.36);
    ctx.lineTo(w * 0.42, h * 0.36);
    ctx.stroke();

    // Diagonal light beam across table
    ctx.fillStyle = 'rgba(242, 232, 207, 0.16)';
    ctx.beginPath();
    ctx.moveTo(w * 0.42, h * 0.08);
    ctx.lineTo(w * 0.88, hy);
    ctx.lineTo(w * 0.88, h);
    ctx.lineTo(w * 0.08, h);
    ctx.lineTo(w * 0.08, h * 0.64);
    ctx.closePath();
    ctx.fill();

    // Movable subject: clay jug
    ctx.save();
    ctx.translate(sx, sy);
    const s = unit * 0.0026;
    ctx.scale(s, s);
    // Cast shadow to the right
    ctx.fillStyle = 'rgba(30, 18, 10, 0.35)';
    ctx.beginPath();
    ctx.ellipse(26, 46, 52, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    // Handle
    ctx.strokeStyle = '#9c5a2b';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(24, -10, 18, -Math.PI * 0.45, Math.PI * 0.45);
    ctx.stroke();
    // Jug body
    const bodyGrad = ctx.createLinearGradient(-34, 0, 34, 0);
    bodyGrad.addColorStop(0, '#f2c179');
    bodyGrad.addColorStop(0.55, '#c77738');
    bodyGrad.addColorStop(1, '#5e2e14');
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.moveTo(-14, -52);
    ctx.lineTo(14, -52);
    ctx.quadraticCurveTo(10, -34, 16, -24);
    ctx.bezierCurveTo(38, -6, 36, 30, 20, 46);
    ctx.lineTo(-20, 46);
    ctx.bezierCurveTo(-36, 30, -38, -6, -16, -24);
    ctx.quadraticCurveTo(-10, -34, -14, -52);
    ctx.closePath();
    ctx.fill();
    // Rim highlight
    ctx.fillStyle = '#fce5b8';
    ctx.beginPath();
    ctx.ellipse(0, -52, 15, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

/** Draws an array of OverlayShapes onto a 2D canvas context (used for PNG export). */
export function drawOverlayOnCanvas(
  ctx: CanvasRenderingContext2D,
  shapes: readonly OverlayShape[],
  colorHex: string,
  shadowHex: string,
  opacity: number,
  lineScale = 1,
): void {
  if (opacity <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = opacity;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const pass = (stroke: string, widthExtra: number) => {
    ctx.strokeStyle = stroke;
    for (const s of shapes) {
      const baseW = (s.weight ?? 1) * 2 * lineScale;
      ctx.lineWidth = baseW + widthExtra;
      ctx.setLineDash('dashed' in s && s.dashed ? [8 * lineScale, 6 * lineScale] : []);
      ctx.beginPath();
      if (s.kind === 'line') {
        ctx.moveTo(s.x1, s.y1);
        ctx.lineTo(s.x2, s.y2);
      } else if (s.kind === 'circle') {
        ctx.arc(s.cx, s.cy, s.r, 0, Math.PI * 2);
      } else if (s.kind === 'path') {
        const p2d = new Path2D(s.d);
        ctx.stroke(p2d);
        continue;
      }
      ctx.stroke();
    }
  };

  pass(shadowHex, 2 * lineScale);
  pass(colorHex, 0);
  ctx.restore();
}

/** Converts a canvas in-place into a 5-band tonal value map (grayscale posterised). */
export function applyValueMap(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const lum = 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
    const band = Math.round((lum / 255) * 4) * (255 / 4);
    d[i] = band;
    d[i + 1] = band;
    d[i + 2] = band;
  }
  ctx.putImageData(img, 0, 0);
}
