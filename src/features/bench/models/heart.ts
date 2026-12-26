/**
 * Left heart as a time-varying elastance pumping into a three-element Windkessel (the standard teaching
 * model of the pressure–volume loop). Pressures in mmHg, volumes in mL, time in s.
 */
export interface HeartSettings { hr: number; squeeze: number; filling: number; resistance: number; stenosis: number }
export interface Heart {
  phase: number; V: number; Pa: number; P: number; Pao: number; flowOut: number; flowIn: number;
  hi: number; lo: number; sys: number; dia: number; edv: number; esv: number; sv: number; ef: number; beats: number; e: number;
}
const V0 = 12, EMIN = 0.058, RC = 0.045, C = 1.35, R_MITRAL = 0.018, R_VALVE = 0.006;

export const makeHeart = (): Heart => ({ phase: 0.0, V: 120, Pa: 82, P: 8, Pao: 82, flowOut: 0, flowIn: 0, hi: 82, lo: 120, sys: 118, dia: 78, edv: 120, esv: 50, sv: 70, ef: 58, beats: 0, e: 0 });

/** Contraction 0…1 through the beat; systole takes about 0.3·√(RR) seconds. */
export function activation(phase: number, rr: number): number {
  const ts = 0.36 * Math.sqrt(rr), t = phase * rr;
  if (t < ts) return 0.5 * (1 - Math.cos((Math.PI * t) / ts));
  if (t < 1.5 * ts) return 0.5 * (1 + Math.cos((2 * Math.PI * (t - ts)) / ts));
  return 0;
}
export function beat(h: Heart, s: HeartSettings, dt: number) {
  const rr = 60 / s.hr;
  h.phase += dt / rr;
  if (h.phase >= 1) {
    h.phase -= 1; h.beats++;
    h.sys = h.hi; h.dia = h.lo; h.sv = Math.max(0, h.edv - h.esv); h.ef = (100 * h.sv) / Math.max(1, h.edv);
    h.hi = 0; h.lo = 999; h.edv = 0; h.esv = 999;
  }
  h.e = activation(h.phase, rr);
  const passive = EMIN * (h.V - V0) + 0.0035 * Math.exp(0.058 * (h.V - V0)) * 0.6;
  const active = 2.35 * s.squeeze * (h.V - V0);
  h.P = (1 - h.e) * passive + h.e * active;
  // atrial kick in the last tenth of the beat
  const Pla = 8.6 * s.filling + (h.phase > 0.9 ? 4 * Math.sin(((h.phase - 0.9) / 0.1) * Math.PI) : 0);
  h.flowIn = Pla > h.P ? (Pla - h.P) / R_MITRAL : 0;
  const rv = R_VALVE + s.stenosis * 0.22;
  h.flowOut = h.P > h.Pa ? (h.P - h.Pa) / (rv + RC) : 0;
  h.V = Math.max(V0 + 1, h.V + (h.flowIn - h.flowOut) * dt);
  h.Pao = h.Pa + h.flowOut * RC;
  h.Pa += ((h.flowOut - (h.Pa - 4) / (1.02 * s.resistance)) / C) * dt;
  h.hi = Math.max(h.hi, h.Pao); h.lo = Math.min(h.lo, h.Pao);
  h.edv = Math.max(h.edv, h.V); h.esv = Math.min(h.esv, h.V);
}
/** Electrocardiogram, lead II shape (mV). Phase 0 is the start of ventricular contraction. */
export function ecg(phase: number): number {
  const g = (c: number, w: number, a: number) => { let d = phase - c; if (d > 0.5) d -= 1; if (d < -0.5) d += 1; return a * Math.exp(-(d * d) / (2 * w * w)); };
  return g(-0.17, 0.022, 0.15) + g(-0.03, 0.007, -0.12) + g(-0.008, 0.009, 1.1) + g(0.014, 0.008, -0.26) + g(0.27, 0.036, 0.3);
}
