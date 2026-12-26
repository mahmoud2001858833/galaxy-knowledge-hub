import * as THREE from 'three';

/** Shared materials: one instance per look, so the scene stays light on shader programs. */
const cache = new Map<string, THREE.Material>();
const keep = <M extends THREE.Material>(key: string, make: () => M): M => {
  let m = cache.get(key) as M | undefined;
  if (!m) { m = make(); cache.set(key, m); }
  return m;
};

const noise = (() => {
  let tex: THREE.DataTexture | null = null;
  return () => {
    if (tex) return tex;
    const n = 128, d = new Uint8Array(n * n * 4);
    let seed = 7;
    for (let i = 0; i < n * n; i++) {
      seed = (seed * 16807) % 2147483647;
      const g = 150 + (seed % 100);
      d.set([g, g, g, 255], i * 4);
    }
    tex = new THREE.DataTexture(d, n, n);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.generateMipmaps = true;
    tex.needsUpdate = true;
    return tex;
  };
})();

export const metal = (color = '#c9ced1', rough = 0.28) =>
  keep(`metal${color}${rough}`, () => new THREE.MeshStandardMaterial({ color, metalness: 0.88, roughness: rough, roughnessMap: noise(), envMapIntensity: 1.25 }));

export const matte = (color = '#e8e6df', rough = 0.7) =>
  keep(`matte${color}${rough}`, () => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0 }));

export const plastic = (color = '#2b3437', rough = 0.38) =>
  keep(`plastic${color}${rough}`, () => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 0, clearcoat: 0.35, clearcoatRoughness: 0.3 }));

export const glow = (color: string, strength = 1.6) =>
  keep(`glow${color}${strength}`, () => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: strength, roughness: 0.5 }));

/**
 * Laboratory glass without a second render pass: nearly clear face-on, bright and opaque at grazing
 * angles, so the outline of a beaker reads the way it does on a real bench.
 */
export const glass = (tint = '#eaf4f3', opacity = 0.1) =>
  keep(`glass${tint}${opacity}`, () => {
    const m = new THREE.MeshPhysicalMaterial({
      color: tint, roughness: 0.04, metalness: 0, transparent: true, opacity, depthWrite: false,
      side: THREE.DoubleSide, envMapIntensity: 1.5, specularIntensity: 1, ior: 1.5, forceSinglePass: true,
    });
    m.onBeforeCompile = (s) => {
      s.fragmentShader = s.fragmentShader.replace(
        '#include <opaque_fragment>',
        `float rim = pow(1.0 - abs(dot(normalize(vViewPosition), normal)), 2.6);
         diffuseColor.a = clamp(diffuseColor.a + rim * 0.62, 0.0, 1.0);
         #include <opaque_fragment>`,
      );
    };
    return m;
  });

/** A liquid: coloured, see-through, denser at the rim. Not cached when the colour is animated. */
export function makeLiquid(color = '#3f8fd0', opacity = 0.62) {
  return new THREE.MeshPhysicalMaterial({ color, roughness: 0.08, transparent: true, opacity, envMapIntensity: 0.9, side: THREE.DoubleSide, depthWrite: false, forceSinglePass: true });
}
export const liquid = (color = '#3f8fd0', opacity = 0.62) => keep(`liquid${color}${opacity}`, () => makeLiquid(color, opacity));

/** Living tissue: soft, slightly wet. */
export const tissue = (color = '#b8433f', rough = 0.42) =>
  keep(`tissue${color}${rough}`, () => new THREE.MeshPhysicalMaterial({ color, roughness: rough, clearcoat: 0.55, clearcoatRoughness: 0.35, sheen: 0.4, sheenColor: new THREE.Color('#ffd9cf'), sheenRoughness: 0.5 }));

/** A see-through membrane or cell body, bright at the edge. */
export const membrane = (color = '#8fd0c4', opacity = 0.14, rim = 0.7) =>
  keep(`mem${color}${opacity}${rim}`, () => {
    const m = new THREE.MeshPhysicalMaterial({ color, roughness: 0.35, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true });
    m.onBeforeCompile = (s) => {
      s.fragmentShader = s.fragmentShader.replace(
        '#include <opaque_fragment>',
        `float rim = pow(1.0 - abs(dot(normalize(vViewPosition), normal)), 2.0);
         diffuseColor.a = clamp(diffuseColor.a + rim * ${rim.toFixed(2)}, 0.0, 1.0);
         #include <opaque_fragment>`,
      );
    };
    m.customProgramCacheKey = () => `mem${rim}`;
    return m;
  });

let woodTex: THREE.CanvasTexture | null = null;
function wood() {
  if (woodTex) return woodTex;
  const c = document.createElement('canvas'); c.width = 512; c.height = 256;
  const g = c.getContext('2d')!;
  g.fillStyle = '#c79f6b'; g.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 240; i++) {
    const y = (i * 53.7) % 256, w = 0.5 + ((i * 7) % 5) * 0.35;
    g.strokeStyle = i % 3 ? 'rgba(120,78,40,.16)' : 'rgba(255,226,180,.14)'; g.lineWidth = w;
    g.beginPath(); g.moveTo(0, y);
    for (let x = 0; x <= 512; x += 32) g.lineTo(x, y + Math.sin(x * 0.012 + i) * 3.2);
    g.stroke();
  }
  woodTex = new THREE.CanvasTexture(c);
  woodTex.colorSpace = THREE.SRGBColorSpace; woodTex.wrapS = woodTex.wrapT = THREE.RepeatWrapping; woodTex.anisotropy = 4;
  return woodTex;
}
export const woodMat = () => keep('wood', () => new THREE.MeshStandardMaterial({ map: wood(), roughness: 0.55 }));

/** Speckled resin worktop. */
export const worktop = (dark: boolean) => keep(`top${dark}`, () => {
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const g = c.getContext('2d')!;
  g.fillStyle = dark ? '#26333a' : '#cfccc1'; g.fillRect(0, 0, 512, 512);
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const chips = dark ? ['#33444c', '#1d282e', '#4a5f66', '#7d8f90'] : ['#bdb8aa', '#a9a494', '#e6e3da', '#869a96'];
  for (let i = 0; i < 2600; i++) {
    g.fillStyle = chips[Math.floor(rnd() * 4)]; g.globalAlpha = 0.35 + rnd() * 0.5;
    g.beginPath(); g.ellipse(rnd() * 512, rnd() * 512, 0.5 + rnd() * 1.7, 0.4 + rnd(), rnd() * 3, 0, 7); g.fill();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(5, 3); t.anisotropy = 8;
  return new THREE.MeshPhysicalMaterial({ map: t, roughness: 0.42, clearcoat: 0.25, clearcoatRoughness: 0.35 });
});
