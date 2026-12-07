
import { 
  ELECTRON_SHELL_ORDER, 
  SHELL_CAPACITIES, 
  SHELL_TO_LEVEL,
  ORBITAL_CAPACITY
} from '@/types/atom';
import { 
  calculateNucleonPosition, 
  calculateElectronPosition, 
  validateParticlePlacement 
} from '@/utils/atomPositioning';
import { allElements } from '@/data/all-elements';
import type { Particle, AtomData } from '@/types/atom';

const SUPERSCRIPT_MAP: Record<string, string> = {
  '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴',
  '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹',
};

const toSuperscript = (n: number): string =>
  String(n)
    .split('')
    .map((ch) => SUPERSCRIPT_MAP[ch] ?? ch)
    .join('');

// حساب التوزيع الإلكتروني وفق مبدأ أوفباو
export const generateElectronConfiguration = (electronCount: number): string => {
  if (electronCount <= 0) return '';

  const config: string[] = [];
  let remainingElectrons = electronCount;

  for (const shell of ELECTRON_SHELL_ORDER) {
    if (remainingElectrons <= 0) break;

    const capacity = SHELL_CAPACITIES[shell] || 0;
    const electronsInShell = Math.min(remainingElectrons, capacity);

    if (electronsInShell > 0) {
      config.push(`${shell}${toSuperscript(electronsInShell)}`);
      remainingElectrons -= electronsInShell;
    }
  }

  return config.join(' ');
};

// الاستقرار النووي (يعتمد على النسبة N/Z والنظائر المستقرة فعلياً، ولا يعتمد على الشحنة الكهربائية)
export const isNucleusStable = (protons: number, neutrons: number): boolean => {
  if (protons <= 0) return false;
  // عناصر مشعة بالكامل (تكنيتيوم 43، بروميثيوم 61، وما فوق الرصاص 82)
  if (protons === 43 || protons === 61 || protons > 82) return false;

  // النظائر المستقرة الدقيقة للعناصر الخفيفة
  const lightStableNeutrons: Record<number, number[]> = {
    1: [0, 1],          // ¹H, ²H (التريتيوم ³H مشع)
    2: [1, 2],          // ³He, ⁴He
    3: [3, 4],          // ⁶Li, ⁷Li
    4: [5],             // ⁹Be
    5: [5, 6],          // ¹⁰B, ¹¹B
    6: [6, 7],          // ¹²C, ¹³C (الكربون-14 مشع)
    7: [7, 8],          // ¹⁴N, ¹⁵N
    8: [8, 9, 10],      // ¹⁶O, ¹⁷O, ¹⁸O
    9: [10],            // ¹⁹F
    10: [10, 11, 12],   // ²⁰Ne, ²¹Ne, ²²Ne
  };

  if (lightStableNeutrons[protons]) {
    return lightStableNeutrons[protons].includes(neutrons);
  }

  const element = allElements.find((e) => e.atomic_number === protons);
  if (!element) return false;
  return Math.abs(neutrons - element.commonNeutrons) <= 2;
};

// حساب طاقة الربط النووية (MeV) باستخدام القيم التجريبية للأنوية الخفيفة وصيغة بيته-فايتسكر شبه التجريبية
export const calculateBindingEnergy = (protons: number, neutrons: number): number => {
  const A = protons + neutrons;
  if (protons <= 0 || A <= 1) return 0;

  // قيم تجريبية دقيقة للأنوية الخفيفة جداً
  if (protons === 1 && neutrons === 1) return 2.2;  // ²H
  if (protons === 1 && neutrons === 2) return 8.5;  // ³H
  if (protons === 2 && neutrons === 1) return 7.7;  // ³He
  if (protons === 2 && neutrons === 2) return 28.3; // ⁴He

  // صيغة بيته-فايتسكر شبه التجريبية (Semi-Empirical Mass Formula)
  const aV = 15.75;
  const aS = 17.8;
  const aC = 0.711;
  const aA = 23.7;
  const aP = 11.18;

  const volumeTerm = aV * A;
  const surfaceTerm = aS * Math.pow(A, 2 / 3);
  const coulombTerm = aC * (protons * (protons - 1)) / Math.pow(A, 1 / 3);
  const asymmetryTerm = aA * Math.pow(A - 2 * protons, 2) / A;

  let pairingTerm = 0;
  if (protons % 2 === 0 && neutrons % 2 === 0) {
    pairingTerm = aP / Math.sqrt(A);
  } else if (protons % 2 === 1 && neutrons % 2 === 1) {
    pairingTerm = -aP / Math.sqrt(A);
  }

  const energy = volumeTerm - surfaceTerm - coulombTerm - asymmetryTerm + pairingTerm;
  return Number(Math.max(0, energy).toFixed(1));
};

// حساب بيانات الذرة مع التحقق من الصحة
export const calculateAtomData = (particles: Particle[]): AtomData => {
  const protons = particles.filter(p => p.type === 'proton').length;
  const neutrons = particles.filter(p => p.type === 'neutron').length;
  const electrons = particles.filter(p => p.type === 'electron').length;

  const element = allElements.find(e => e.atomic_number === protons);
  const massNumber = protons + neutrons;
  const charge = protons - electrons;
  const isStable = isNucleusStable(protons, neutrons);
  const electronConfiguration = generateElectronConfiguration(electrons);
  
  // التحقق من صحة التوزيع
  const validation = validateParticlePlacement(particles);

  return {
    protons,
    neutrons,
    electrons,
    element: element ? element.name : 'غير معروف',
    symbol: element ? element.symbol : '؟',
    massNumber,
    charge,
    isStable,
    electronConfiguration,
    isValid: validation.isValid,
    warnings: validation.warnings
  };
};

// إعادة تنظيم الجسيمات مع الضوابط الجديدة
export const reorganizeParticles = (particles: Particle[]): Particle[] => {
  const protons = particles.filter(p => p.type === 'proton');
  const neutrons = particles.filter(p => p.type === 'neutron');
  const electrons = particles.filter(p => p.type === 'electron');
  
  // إعادة تنظيم النوكليونات مع القفل داخل النواة
  const reorganizedNucleons = [...protons, ...neutrons].map((particle, index) => {
    const position = calculateNucleonPosition(index);
    return {
      ...particle,
      x: position.x,
      y: position.y,
      isLocked: true // منع السحب خارج النواة
    };
  });
  
  // إعادة تنظيم الإلكترونات في المدارات الصحيحة
  const reorganizedElectrons = electrons.map((electron, index) => {
    const position = calculateElectronPosition(index, electrons.length);
    return {
      ...electron,
      x: position.x,
      y: position.y,
      orbitalLevel: position.level,
      angle: position.angle,
      isLocked: false // يمكن تحريكها بين المدارات
    };
  });
  
  return [...reorganizedNucleons, ...reorganizedElectrons];
};

// إنشاء جسيم جديد مع الموضع الصحيح
export const createNewParticle = (type: 'proton' | 'neutron' | 'electron', particles: Particle[]): Particle => {
  const newParticle: Particle = {
    id: `${type}-${Date.now()}-${Math.random()}`,
    type,
    x: 0,
    y: 0,
    isLocked: type !== 'electron' // النوكليونات مقفلة في النواة
  };

  if (type === 'proton' || type === 'neutron') {
    const nucleons = particles.filter(p => p.type === 'proton' || p.type === 'neutron');
    const position = calculateNucleonPosition(nucleons.length);
    newParticle.x = position.x;
    newParticle.y = position.y;
  } else if (type === 'electron') {
    const electrons = particles.filter(p => p.type === 'electron');
    const position = calculateElectronPosition(electrons.length, electrons.length + 1);
    newParticle.x = position.x;
    newParticle.y = position.y;
    newParticle.orbitalLevel = position.level;
    newParticle.angle = position.angle;
  }

  return newParticle;
};

// لون الجسيم
export const getParticleColor = (type: string): string => {
  switch (type) {
    case 'proton': return '#ef4444';
    case 'neutron': return '#64748b';
    case 'electron': return '#3b82f6';
    default: return '#6b7280';
  }
};

// التوزيع التلقائي للإلكترونات
export const autoDistributeElectrons = (atomicNumber: number): Particle[] => {
  const particles: Particle[] = [];
  
  // إضافة البروتونات والنيوترونات
  const element = allElements.find(e => e.atomic_number === atomicNumber);
  const neutrons = element?.commonNeutrons || atomicNumber;
  
  for (let i = 0; i < atomicNumber + neutrons; i++) {
    const type = i < atomicNumber ? 'proton' : 'neutron';
    const particle = createNewParticle(type, particles);
    particles.push(particle);
  }
  
  // إضافة الإلكترونات مع التوزيع الصحيح
  for (let i = 0; i < atomicNumber; i++) {
    const particle = createNewParticle('electron', particles);
    particles.push(particle);
  }
  
  return reorganizeParticles(particles);
};
