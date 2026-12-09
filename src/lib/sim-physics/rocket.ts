/** Isolated rocket & orbital mechanics engine shared by the 3D scene, HUD and charts. */

export type RocketMode = 'launch' | 'orbit' | 'landing';

export const G = 6.6743e-11; // m³/(kg·s²)
export const M_EARTH = 5.972e24; // kg
export const R_EARTH = 6.371e6; // m
export const MU = G * M_EARTH; // standard gravitational parameter
export const G0 = 9.80665; // m/s²

export interface RocketParams {
  mode: RocketMode;
  /** Wet mass (kg) */
  wetMass: number;
  /** Dry mass (kg) */
  dryMass: number;
  /** Specific impulse (s) */
  isp: number;
  /** Burn time (s) */
  burnTime: number;
  /** Thrust (kN) */
  thrust: number;
  /** Drag coefficient */
  dragCoeff: number;
  /** Cross-section area (m²) */
  area: number;
  /** Launch angle from vertical (deg) */
  pitch: number;
  /** Orbit altitude (km) */
  altitude: number;
  /** Orbit eccentricity 0..0.8 */
  eccentricity: number;
  /** Landing start altitude (m) */
  landAltitude: number;
  /** Landing start descent speed (m/s) */
  landSpeed: number;
  /** Landing throttle 0..1 */
  throttle: number;
}

export interface RocketStats {
  // launch
  massFlow: number; // kg/s
  propellant: number; // kg
  effectiveBurnTime: number; // s
  deltaV: number; // m/s
  twr: number; // thrust to weight ratio
  massRatio: number;
  apogee: number; // m
  maxSpeed: number; // m/s
  maxQ: number; // Pa
  maxQAlt: number; // m
  burnoutAlt: number; // m
  reachesOrbit: boolean;
  // orbit
  orbitRadius: number; // m (periapsis radius)
  semiMajorAxis: number; // m (a = (r_p + r_a) / 2)
  orbitSpeed: number; // m/s (vis-viva speed at periapsis)
  apoapsisSpeed: number; // m/s (vis-viva speed at apoapsis)
  period: number; // s (Kepler's 3rd law using semi-major axis a)
  escapeSpeed: number; // m/s
  apoapsis: number; // m
  periapsis: number; // m
  specificEnergy: number; // J/kg
  // landing
  suicideBurnAlt: number; // m
  landingDecel: number; // m/s²
  touchdownSpeed: number; // m/s
  landingFuel: number; // kg
  safeLanding: boolean;
}

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/** US standard-ish exponential atmosphere. */
export function airDensity(altitude: number) {
  if (altitude > 120000) return 0;
  return 1.225 * Math.exp(-Math.max(altitude, 0) / 8500);
}

export interface FlightSample {
  t: number;
  altitude: number; // m
  downrange: number; // m
  speed: number; // m/s
  mass: number; // kg
  q: number; // Pa
  accel: number; // m/s²
  burning: boolean;
  thrustN: number; // N
  gravityN: number; // N
}

/** Integrate a 2D powered ascent with drag, gravity losses, and F = ṁ · Isp · g₀ coupling. */
export function simulateAscent(p: RocketParams): FlightSample[] {
  const dt = 0.25;
  const dryMass = Math.max(Math.min(p.dryMass, p.wetMass - 1), 1);
  const thrustN = Math.max(p.thrust, 0) * 1000;
  const isp = Math.max(p.isp, 1);
  // Fundamental rocket thrust equation: F = ṁ * Isp * g0  =>  ṁ = F / (Isp * g0)
  const massFlow = thrustN / (isp * G0);
  const pitch = (p.pitch * Math.PI) / 180;

  let t = 0;
  let x = 0;
  let y = 0;
  let vx = 0;
  let vy = 0;
  let mass = p.wetMass;
  const out: FlightSample[] = [];

  for (let i = 0; i < 4000; i++) {
    const burning = t < p.burnTime && mass > dryMass + 1e-3 && thrustN > 0;
    const speed = Math.hypot(vx, vy);
    const rho = airDensity(y);
    const q = 0.5 * rho * speed * speed;
    const drag = q * p.dragCoeff * p.area;

    // Thrust direction: vertical at start, tilting smoothly to `pitch` after 8 s
    const tilt = burning ? pitch * clamp((t - 8) / 25, 0, 1) : 0;
    let dirX = Math.sin(tilt);
    let dirY = Math.cos(tilt);
    if (!burning && speed > 1) {
      dirX = vx / speed;
      dirY = vy / speed;
    }

    const gLocal = MU / (R_EARTH + Math.max(y, 0)) ** 2;
    const T = burning ? thrustN : 0;
    const gravityN = mass * gLocal;
    const dragX = speed > 0.01 ? (-drag * vx) / speed : 0;
    const dragY = speed > 0.01 ? (-drag * vy) / speed : 0;

    let ax = (T * dirX + dragX) / mass;
    let ay = (T * dirY + dragY) / mass - gLocal;

    // Stay on launch pad if TWR < 1 at liftoff
    if (y <= 0 && vy <= 0 && ay < 0) {
      ax = 0;
      ay = 0;
    }

    out.push({
      t: +t.toFixed(2),
      altitude: y,
      downrange: x,
      speed,
      mass,
      q,
      accel: Math.hypot(ax, ay),
      burning,
      thrustN: T,
      gravityN,
    });

    vx += ax * dt;
    vy += ay * dt;
    x += vx * dt;
    y += vy * dt;
    if (y < 0 && t <= 2) {
      y = 0;
      vy = Math.max(vy, 0);
    }
    if (burning) mass = Math.max(dryMass, mass - massFlow * dt);
    t += dt;

    if (y < 0 && t > 2) break;
    if (y > 400000) break;
  }
  return out;
}

export function computeRocket(p: RocketParams, flight: FlightSample[]): RocketStats {
  const dryMass = Math.max(Math.min(p.dryMass, p.wetMass - 1), 1);
  const propellant = Math.max(p.wetMass - dryMass, 1);
  const thrustN = Math.max(p.thrust, 0) * 1000;
  const isp = Math.max(p.isp, 1);
  const massFlow = thrustN / (isp * G0);
  const propellantBurnTime = massFlow > 0 ? propellant / massFlow : 0;
  const effectiveBurnTime = Math.min(Math.max(p.burnTime, 0), propellantBurnTime);
  const burnedPropellant = Math.min(propellant, massFlow * effectiveBurnTime);
  const finalMass = Math.max(dryMass, p.wetMass - burnedPropellant);
  const massRatio = p.wetMass / Math.max(finalMass, 1);
  const deltaV = isp * G0 * Math.log(massRatio);
  const twr = thrustN / (p.wetMass * G0);

  let apogee = 0;
  let maxSpeed = 0;
  let maxQ = 0;
  let maxQAlt = 0;
  let burnoutAlt = 0;
  for (const s of flight) {
    if (s.altitude > apogee) apogee = s.altitude;
    if (s.speed > maxSpeed) maxSpeed = s.speed;
    if (s.q > maxQ) {
      maxQ = s.q;
      maxQAlt = s.altitude;
    }
    if (s.burning) burnoutAlt = s.altitude;
  }

  // Elliptical Keplerian orbit calculations using semi-major axis a = (r_p + r_a) / 2
  const e = clamp(p.eccentricity, 0, 0.85);
  const periapsis = R_EARTH + Math.max(p.altitude, 100) * 1000;
  const semiMajorAxis = periapsis / (1 - e);
  const apoapsis = semiMajorAxis * (1 + e);
  const orbitRadius = periapsis;
  // Vis-Viva equation: v(r) = sqrt(MU * (2/r - 1/a))
  const orbitSpeed = Math.sqrt(Math.max(MU * (2 / periapsis - 1 / semiMajorAxis), 0));
  const apoapsisSpeed = Math.sqrt(Math.max(MU * (2 / apoapsis - 1 / semiMajorAxis), 0));
  // Kepler's 3rd Law: T = 2π * sqrt(a³ / MU)
  const period = 2 * Math.PI * Math.sqrt(Math.pow(semiMajorAxis, 3) / MU);
  const escapeSpeed = Math.sqrt((2 * MU) / periapsis);
  const specificEnergy = -MU / (2 * semiMajorAxis);

  const thrustAccel = (thrustN * p.throttle) / dryMass;
  const rawDecel = thrustAccel - G0;
  let suicideBurnAlt: number;
  let touchdownSpeed: number;
  let burnDuration: number;

  if (rawDecel > 0) {
    // Account for gravitational acceleration during free fall from landAltitude to suicideBurnAlt:
    // v_b^2 = v0^2 + 2*g0*(H - h_b) = 2*(a_T - g0)*h_b  =>  h_b = (v0^2 + 2*g0*H) / (2*a_T)
    const idealBurnAlt = (p.landSpeed * p.landSpeed + 2 * G0 * p.landAltitude) / (2 * thrustAccel);
    const burnStartAlt = Math.min(idealBurnAlt, p.landAltitude);
    const vAtBurnSq = p.landSpeed * p.landSpeed + 2 * G0 * (p.landAltitude - burnStartAlt);
    const impactSpeedSq = Math.max(vAtBurnSq - 2 * rawDecel * burnStartAlt, 0);
    suicideBurnAlt = idealBurnAlt;
    touchdownSpeed = Math.sqrt(impactSpeedSq);
    burnDuration = (Math.sqrt(Math.max(vAtBurnSq, 0)) - touchdownSpeed) / rawDecel;
  } else {
    // Insufficient thrust to overcome gravity: rocket accelerates downward even at full burn
    const netDownAccel = -rawDecel;
    suicideBurnAlt = p.landAltitude;
    touchdownSpeed = Math.sqrt(Math.max(p.landSpeed * p.landSpeed + 2 * netDownAccel * p.landAltitude, 0));
    burnDuration =
      netDownAccel > 1e-6
        ? (touchdownSpeed - p.landSpeed) / netDownAccel
        : p.landAltitude / Math.max(p.landSpeed, 0.1);
  }

  const landingFuel = massFlow * p.throttle * Math.max(burnDuration, 0);

  return {
    massFlow,
    propellant,
    effectiveBurnTime,
    deltaV,
    twr,
    massRatio,
    apogee,
    maxSpeed,
    maxQ,
    maxQAlt,
    burnoutAlt,
    reachesOrbit: deltaV > 9400 && twr > 1.2,
    orbitRadius,
    semiMajorAxis,
    orbitSpeed,
    apoapsisSpeed,
    period,
    escapeSpeed,
    apoapsis,
    periapsis,
    specificEnergy,
    suicideBurnAlt,
    landingDecel: rawDecel,
    touchdownSpeed,
    landingFuel,
    safeLanding: rawDecel > 0 && touchdownSpeed < 6,
  };
}

/** Trajectory chart data (km). */
export function trajectoryCurve(flight: FlightSample[]) {
  const step = Math.max(1, Math.floor(flight.length / 120));
  const out: { downrange: number; 'الارتفاع (km)': number; 'السرعة (m/s)': number }[] = [];
  for (let i = 0; i < flight.length; i += step) {
    const s = flight[i];
    out.push({
      downrange: +(s.downrange / 1000).toFixed(1),
      'الارتفاع (km)': +(s.altitude / 1000).toFixed(2),
      'السرعة (m/s)': +s.speed.toFixed(0),
    });
  }
  return out;
}

/** Dynamic pressure and acceleration versus time. */
export function loadsCurve(flight: FlightSample[]) {
  const step = Math.max(1, Math.floor(flight.length / 120));
  const out: { t: number; 'الضغط الديناميكي (kPa)': number; 'التسارع (g)': number }[] = [];
  for (let i = 0; i < flight.length; i += step) {
    const s = flight[i];
    out.push({
      t: s.t,
      'الضغط الديناميكي (kPa)': +(s.q / 1000).toFixed(2),
      'التسارع (g)': +(s.accel / G0).toFixed(2),
    });
  }
  return out;
}

/** Orbital periapsis speed and period versus periapsis altitude for given eccentricity. */
export function orbitSweep(eccentricity = 0) {
  const e = clamp(eccentricity, 0, 0.85);
  const out: { altitude: number; 'السرعة (km/s)': number; 'الزمن الدوري (دقيقة)': number }[] = [];
  for (let h = 100; h <= 36000; h += h < 2000 ? 100 : 1000) {
    const rp = R_EARTH + h * 1000;
    const a = rp / (1 - e);
    const vp = Math.sqrt(Math.max(MU * (2 / rp - 1 / a), 0));
    const T = 2 * Math.PI * Math.sqrt(Math.pow(a, 3) / MU);
    out.push({
      altitude: h,
      'السرعة (km/s)': +(vp / 1000).toFixed(3),
      'الزمن الدوري (دقيقة)': +(T / 60).toFixed(1),
    });
  }
  return out;
}

/** Landing profile: speed versus altitude with the suicide burn. */
export function landingProfile(p: RocketParams, s: RocketStats) {
  const out: { altitude: number; 'السرعة (m/s)': number }[] = [];
  const burnStart = Math.min(s.suicideBurnAlt, p.landAltitude);
  const vAtBurnSq = Math.max(p.landSpeed ** 2 + 2 * G0 * (p.landAltitude - burnStart), 0);
  const steps = 60;
  for (let i = 0; i <= steps; i++) {
    const h = p.landAltitude * (1 - i / steps);
    let v: number;
    if (h > burnStart) {
      v = Math.sqrt(Math.max(p.landSpeed ** 2 + 2 * G0 * (p.landAltitude - h), 0));
    } else {
      v = Math.sqrt(Math.max(vAtBurnSq - 2 * s.landingDecel * (burnStart - h), 0));
    }
    out.push({ altitude: +h.toFixed(0), 'السرعة (m/s)': +v.toFixed(1) });
  }
  return out;
}
