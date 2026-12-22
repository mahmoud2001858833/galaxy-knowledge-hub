import type { SampleSceneId } from './palette-extract';

/**
 * Deterministic canvas artwork scenes (غروب، سوق، صحراء، بحر) drawn in pure code with no network requests.
 * Colours here are subject-matter artwork pixels, not UI chrome.
 */
export function renderSampleSceneCanvas(scene: SampleSceneId, width = 640, height = 420): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return canvas;

  const w = width;
  const h = height;

  if (scene === 'sunset') {
    // Warm sunset over rocky desert hills
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.72);
    sky.addColorStop(0, '#2a2257');
    sky.addColorStop(0.32, '#7c3366');
    sky.addColorStop(0.62, '#d95d39');
    sky.addColorStop(0.86, '#f4a259');
    sky.addColorStop(1, '#fce38a');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Setting sun
    const sunGrad = ctx.createRadialGradient(w * 0.52, h * 0.54, w * 0.02, w * 0.52, h * 0.54, w * 0.22);
    sunGrad.addColorStop(0, '#fff7d1');
    sunGrad.addColorStop(0.38, '#ffd166');
    sunGrad.addColorStop(1, 'rgba(244, 162, 89, 0)');
    ctx.fillStyle = sunGrad;
    ctx.beginPath();
    ctx.arc(w * 0.52, h * 0.54, w * 0.22, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fff3b0';
    ctx.beginPath();
    ctx.arc(w * 0.52, h * 0.54, w * 0.085, 0, Math.PI * 2);
    ctx.fill();

    // Distant purple mountains
    ctx.fillStyle = '#532b5e';
    ctx.beginPath();
    ctx.moveTo(0, h * 0.66);
    ctx.lineTo(w * 0.16, h * 0.49);
    ctx.lineTo(w * 0.34, h * 0.59);
    ctx.lineTo(w * 0.54, h * 0.52);
    ctx.lineTo(w * 0.76, h * 0.44);
    ctx.lineTo(w, h * 0.58);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    // Mid sandstone ridge
    ctx.fillStyle = '#331c3d';
    ctx.beginPath();
    ctx.moveTo(0, h * 0.74);
    ctx.lineTo(w * 0.22, h * 0.61);
    ctx.lineTo(w * 0.46, h * 0.71);
    ctx.lineTo(w * 0.72, h * 0.6);
    ctx.lineTo(w, h * 0.7);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    // Dark foreground silhouette + water reflection band
    ctx.fillStyle = '#1b1126';
    ctx.fillRect(0, h * 0.78, w, h * 0.22);

    const refl = ctx.createLinearGradient(w * 0.35, h * 0.8, w * 0.68, h * 0.96);
    refl.addColorStop(0, '#c8553d');
    refl.addColorStop(0.5, '#f6bd60');
    refl.addColorStop(1, '#7c3366');
    ctx.fillStyle = refl;
    for (let i = 0; i < 6; i++) {
      const rw = w * (0.28 - i * 0.032);
      ctx.fillRect(w * 0.52 - rw / 2, h * (0.81 + i * 0.028), rw, h * 0.014);
    }
    return canvas;
  }

  if (scene === 'souq') {
    // Vibrant traditional souq: warm limestone walls, colorful fabric canopies, spice bowls, brass lanterns
    ctx.fillStyle = '#e7d7bd';
    ctx.fillRect(0, 0, w, h);

    // Stone alley depth shading
    const wallGrad = ctx.createLinearGradient(0, 0, w, 0);
    wallGrad.addColorStop(0, '#c6ab86');
    wallGrad.addColorStop(0.25, '#efe2cc');
    wallGrad.addColorStop(0.75, '#e8d5b7');
    wallGrad.addColorStop(1, '#b89b74');
    ctx.fillStyle = wallGrad;
    ctx.fillRect(0, 0, w, h * 0.72);

    // Overhead colourful striped awnings
    const awningColors = ['#b51734', '#1d5c63', '#e09f3e', '#264653', '#c84b31', '#2a9d8f'];
    const stripes = awningColors.length;
    for (let i = 0; i < stripes; i++) {
      ctx.fillStyle = awningColors[i];
      ctx.beginPath();
      ctx.moveTo((w / stripes) * i, 0);
      ctx.lineTo((w / stripes) * (i + 1), 0);
      ctx.lineTo((w / stripes) * (i + 1) - w * 0.015, h * 0.23);
      ctx.quadraticCurveTo((w / stripes) * (i + 0.5), h * 0.28, (w / stripes) * i + w * 0.015, h * 0.23);
      ctx.closePath();
      ctx.fill();
    }

    // Arched doorway in centre
    ctx.fillStyle = '#33261d';
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.48, w * 0.14, Math.PI, 0);
    ctx.lineTo(w * 0.64, h * 0.74);
    ctx.lineTo(w * 0.36, h * 0.74);
    ctx.closePath();
    ctx.fill();

    // Hanging rugs on left & right walls
    const rugs = [
      { x: w * 0.05, y: h * 0.3, rw: w * 0.22, rh: h * 0.36, bg: '#9e2a2b', trim: '#e9c46a', mid: '#1d3557' },
      { x: w * 0.73, y: h * 0.3, rw: w * 0.22, rh: h * 0.36, bg: '#1b6b6b', trim: '#f4a261', mid: '#8d1c2e' },
    ];
    for (const rug of rugs) {
      ctx.fillStyle = rug.bg;
      ctx.fillRect(rug.x, rug.y, rug.rw, rug.rh);
      ctx.strokeStyle = rug.trim;
      ctx.lineWidth = Math.max(3, w * 0.008);
      ctx.strokeRect(rug.x + w * 0.02, rug.y + h * 0.03, rug.rw - w * 0.04, rug.rh - h * 0.06);
      ctx.fillStyle = rug.mid;
      ctx.beginPath();
      ctx.moveTo(rug.x + rug.rw / 2, rug.y + h * 0.08);
      ctx.lineTo(rug.x + rug.rw * 0.78, rug.y + rug.rh / 2);
      ctx.lineTo(rug.x + rug.rw / 2, rug.y + rug.rh - h * 0.08);
      ctx.lineTo(rug.x + rug.rw * 0.22, rug.y + rug.rh / 2);
      ctx.closePath();
      ctx.fill();
    }

    // Cobblestone floor
    ctx.fillStyle = '#8b7355';
    ctx.fillRect(0, h * 0.72, w, h * 0.28);

    // Spice baskets in the foreground (turmeric, sumac, zaatar, paprika, saffron)
    const spices = [
      { x: w * 0.14, color: '#e9b824' },
      { x: w * 0.31, color: '#8f1d2c' },
      { x: w * 0.5, color: '#4f772d' },
      { x: w * 0.69, color: '#d95d24' },
      { x: w * 0.86, color: '#d4a373' },
    ];
    for (const sp of spices) {
      // Spice cone mound
      ctx.fillStyle = sp.color;
      ctx.beginPath();
      ctx.moveTo(sp.x - w * 0.075, h * 0.82);
      ctx.lineTo(sp.x, h * 0.66);
      ctx.lineTo(sp.x + w * 0.075, h * 0.82);
      ctx.closePath();
      ctx.fill();
      // Woven basket
      ctx.fillStyle = '#5c4028';
      ctx.beginPath();
      ctx.ellipse(sp.x, h * 0.84, w * 0.08, h * 0.06, 0, 0, Math.PI);
      ctx.fill();
      ctx.fillStyle = '#a47148';
      ctx.fillRect(sp.x - w * 0.08, h * 0.8, w * 0.16, h * 0.035);
    }

    // Warm glowing brass lantern in arch
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.42, w * 0.032, 0, Math.PI * 2);
    ctx.fill();
    return canvas;
  }

  if (scene === 'desert') {
    // Jordanian desert (Wadi Rum): crisp clear blue sky, red-ochre sandstone formations, golden sand dunes
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.55);
    sky.addColorStop(0, '#3a7ca5');
    sky.addColorStop(0.55, '#81c3d7');
    sky.addColorStop(1, '#f3dfc1');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h * 0.56);

    // Distant ochre mesa
    ctx.fillStyle = '#c47b53';
    ctx.beginPath();
    ctx.moveTo(w * 0.06, h * 0.56);
    ctx.lineTo(w * 0.14, h * 0.34);
    ctx.lineTo(w * 0.38, h * 0.33);
    ctx.lineTo(w * 0.47, h * 0.56);
    ctx.closePath();
    ctx.fill();

    // Terracotta rock cliff on right
    ctx.fillStyle = '#a85334';
    ctx.beginPath();
    ctx.moveTo(w * 0.58, h * 0.58);
    ctx.lineTo(w * 0.67, h * 0.28);
    ctx.lineTo(w * 0.88, h * 0.25);
    ctx.lineTo(w, h * 0.44);
    ctx.lineTo(w, h * 0.62);
    ctx.closePath();
    ctx.fill();

    // Shadow side of cliff
    ctx.fillStyle = '#733422';
    ctx.beginPath();
    ctx.moveTo(w * 0.67, h * 0.28);
    ctx.lineTo(w * 0.77, h * 0.58);
    ctx.lineTo(w * 0.58, h * 0.58);
    ctx.closePath();
    ctx.fill();

    // Rolling sand dunes (layered light & shadow)
    ctx.fillStyle = '#e6aa68';
    ctx.beginPath();
    ctx.moveTo(0, h * 0.58);
    ctx.quadraticCurveTo(w * 0.26, h * 0.47, w * 0.55, h * 0.6);
    ctx.quadraticCurveTo(w * 0.82, h * 0.72, w, h * 0.58);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#d4874b';
    ctx.beginPath();
    ctx.moveTo(0, h * 0.72);
    ctx.quadraticCurveTo(w * 0.35, h * 0.62, w * 0.68, h * 0.78);
    ctx.quadraticCurveTo(w * 0.86, h * 0.86, w, h * 0.74);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    // Foreground dune shadow
    ctx.fillStyle = '#9a4d2c';
    ctx.beginPath();
    ctx.moveTo(0, h * 0.86);
    ctx.quadraticCurveTo(w * 0.42, h * 0.76, w * 0.78, h * 0.92);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    // Small desert shrub accent
    ctx.fillStyle = '#5f6f43';
    ctx.beginPath();
    ctx.arc(w * 0.22, h * 0.81, w * 0.025, 0, Math.PI * 2);
    ctx.arc(w * 0.25, h * 0.82, w * 0.02, 0, Math.PI * 2);
    ctx.fill();
    return canvas;
  }

  // 'sea': Cool coastal sea (Aqaba / Red Sea) with turquoise shallows, deep cobalt water, white sailboat, warm coral
  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.44);
  sky.addColorStop(0, '#5aa9e6');
  sky.addColorStop(0.6, '#9fd5f2');
  sky.addColorStop(1, '#e0f4fc');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h * 0.44);

  // Soft white clouds
  ctx.fillStyle = '#f8fcff';
  for (const [cx, cy, r] of [
    [0.2, 0.18, 0.045],
    [0.24, 0.17, 0.055],
    [0.29, 0.19, 0.04],
    [0.74, 0.14, 0.04],
    [0.78, 0.13, 0.05],
    [0.83, 0.15, 0.038],
  ]) {
    ctx.beginPath();
    ctx.arc(w * cx, h * cy, w * r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Deep cobalt horizon sea
  const sea = ctx.createLinearGradient(0, h * 0.44, 0, h);
  sea.addColorStop(0, '#0a3673');
  sea.addColorStop(0.42, '#14629b');
  sea.addColorStop(0.75, '#1e96a8');
  sea.addColorStop(1, '#4fc3c2');
  ctx.fillStyle = sea;
  ctx.fillRect(0, h * 0.44, w, h * 0.56);

  // Wave highlights
  ctx.fillStyle = 'rgba(224, 247, 250, 0.35)';
  for (let row = 0; row < 5; row++) {
    const y = h * (0.52 + row * 0.085);
    for (let col = 0; col < 4; col++) {
      const x = w * (0.08 + col * 0.24 + (row % 2) * 0.08);
      ctx.fillRect(x, y, w * 0.12, h * 0.012);
    }
  }

  // Sailboat silhouette & crisp white sails
  ctx.fillStyle = '#183049';
  ctx.beginPath();
  ctx.moveTo(w * 0.56, h * 0.54);
  ctx.lineTo(w * 0.74, h * 0.54);
  ctx.lineTo(w * 0.71, h * 0.59);
  ctx.lineTo(w * 0.59, h * 0.59);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(w * 0.65, h * 0.24);
  ctx.lineTo(w * 0.65, h * 0.52);
  ctx.lineTo(w * 0.73, h * 0.52);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#e2eff7';
  ctx.beginPath();
  ctx.moveTo(w * 0.635, h * 0.29);
  ctx.lineTo(w * 0.635, h * 0.52);
  ctx.lineTo(w * 0.57, h * 0.52);
  ctx.closePath();
  ctx.fill();

  // Warm coral foreground accent in clear shallow water
  ctx.fillStyle = '#e76f51';
  ctx.beginPath();
  ctx.arc(w * 0.16, h * 0.92, w * 0.07, Math.PI, 0);
  ctx.arc(w * 0.24, h * 0.94, w * 0.055, Math.PI, 0);
  ctx.fill();

  ctx.fillStyle = '#f4a261';
  ctx.beginPath();
  ctx.arc(w * 0.84, h * 0.95, w * 0.06, Math.PI, 0);
  ctx.fill();

  return canvas;
}
