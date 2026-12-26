/** Projectile with optional quadratic air drag. SI units. */
export const AIR = 1.2;
export const BALLS = {
  iron: { m: 4.0, d: 0.1, cd: 0.47 },
  football: { m: 0.43, d: 0.22, cd: 0.25 },
  tennis: { m: 0.058, d: 0.067, cd: 0.55 },
  beach: { m: 0.1, d: 0.4, cd: 0.47 },
} as const;
export type Ball = keyof typeof BALLS;
export const G = { earth: 9.81, mars: 3.71, jupiter: 24.79 } as const;

export interface Shot { x: number; y: number; vx: number; vy: number; t: number; top: number; flying: boolean; landed: boolean }
export const launch = (v0: number, deg: number, h0: number): Shot => {
  const a = (deg * Math.PI) / 180;
  return { x: 0, y: h0, vx: v0 * Math.cos(a), vy: v0 * Math.sin(a), t: 0, top: h0, flying: true, landed: false };
};
export function fly(s: Shot, dt: number, g: number, ball: Ball, air: boolean) {
  const b = BALLS[ball], k = air ? (0.5 * AIR * b.cd * Math.PI * (b.d / 2) ** 2) / b.m : 0;
  const acc = (vx: number, vy: number) => { const v = Math.hypot(vx, vy); return [-k * v * vx, -g - k * v * vy]; };
  const [ax, ay] = acc(s.vx, s.vy), mx = s.vx + (ax * dt) / 2, my = s.vy + (ay * dt) / 2, [bx, by] = acc(mx, my);
  const ny = s.y + my * dt;
  if (ny <= 0 && my < 0) {
    const f = s.y / (s.y - ny);
    s.x += mx * dt * f; s.y = 0; s.t += dt * f; s.vx += bx * dt * f; s.vy += by * dt * f; s.flying = false; s.landed = true;
    return;
  }
  s.x += mx * dt; s.y = ny; s.vx += bx * dt; s.vy += by * dt; s.t += dt; s.top = Math.max(s.top, s.y);
}
/** Range in vacuum from height h0. */
export const idealRange = (v0: number, deg: number, h0: number, g: number) => {
  const a = (deg * Math.PI) / 180, vy = v0 * Math.sin(a);
  return (v0 * Math.cos(a) * (vy + Math.sqrt(vy * vy + 2 * g * h0))) / g;
};
