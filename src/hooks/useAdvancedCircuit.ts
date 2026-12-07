import { useState, useCallback, useRef, useEffect } from 'react';

export type ComponentType = 
  | 'battery' | 'resistor' | 'capacitor' | 'inductor' | 'led' | 'bulb' 
  | 'switch' | 'ammeter' | 'voltmeter' | 'motor' | 'buzzer' | 'fuse'
  | 'diode' | 'transistor' | 'potentiometer' | 'relay' | 'thermistor'
  | 'photoresistor' | 'speaker' | 'microphone' | 'transformer' | 'ground';

export interface CircuitComponent {
  id: string;
  type: ComponentType;
  x: number;
  y: number;
  rotation: number;
  value: number;
  isOn?: boolean;
  color?: string;
  programmedValue?: number;
  label?: string;
}

export interface Wire {
  id: string;
  points: { x: number; y: number }[];
  startComponentId: string | null;
  endComponentId: string | null;
  color: string;
}

export interface Electron {
  id: string;
  wireId: string;
  position: number;
  speed: number;
}

export interface CircuitMeasurement {
  componentId: string;
  voltage: number;
  current: number;
  power: number;
  resistance: number;
}

export interface CircuitState {
  components: CircuitComponent[];
  wires: Wire[];
  electrons: Electron[];
  measurements: CircuitMeasurement[];
  selectedComponent: string | null;
  selectedWire: string | null;
  isSimulating: boolean;
  isDrawingWire: boolean;
  wireStartPoint: { x: number; y: number; componentId: string } | null;
  currentWirePoints: { x: number; y: number }[];
  shortCircuit: boolean;
  openCircuit: boolean;
  totalVoltage: number;
  totalCurrent: number;
  totalResistance: number;
  totalPower: number;
}

// Component definitions with metadata
export const COMPONENT_DEFINITIONS: Record<ComponentType, {
  name: string;
  nameAr: string;
  icon: string;
  color: string;
  defaultValue: number;
  unit: string;
  category: 'basic' | 'measurement' | 'storage' | 'advanced' | 'input' | 'output';
}> = {
  battery: { name: 'Battery', nameAr: 'بطارية', icon: '🔋', color: '#FFD700', defaultValue: 9, unit: 'V', category: 'basic' },
  resistor: { name: 'Resistor', nameAr: 'مقاومة', icon: 'Ω', color: '#8B4513', defaultValue: 100, unit: 'Ω', category: 'basic' },
  capacitor: { name: 'Capacitor', nameAr: 'مكثف', icon: '⊢⊣', color: '#00BCD4', defaultValue: 100, unit: 'μF', category: 'storage' },
  inductor: { name: 'Inductor', nameAr: 'ملف حث', icon: '∿', color: '#9C27B0', defaultValue: 10, unit: 'mH', category: 'storage' },
  led: { name: 'LED', nameAr: 'LED', icon: '💡', color: '#FF0000', defaultValue: 2, unit: 'V', category: 'output' },
  bulb: { name: 'Bulb', nameAr: 'مصباح', icon: '💡', color: '#FFA500', defaultValue: 60, unit: 'W', category: 'output' },
  switch: { name: 'Switch', nameAr: 'مفتاح', icon: '⏻', color: '#4CAF50', defaultValue: 0, unit: '', category: 'basic' },
  ammeter: { name: 'Ammeter', nameAr: 'أميتر', icon: 'A', color: '#2196F3', defaultValue: 0, unit: 'A', category: 'measurement' },
  voltmeter: { name: 'Voltmeter', nameAr: 'فولتميتر', icon: 'V', color: '#9C27B0', defaultValue: 0, unit: 'V', category: 'measurement' },
  motor: { name: 'DC Motor', nameAr: 'محرك DC', icon: '⚙️', color: '#607D8B', defaultValue: 12, unit: 'V', category: 'output' },
  buzzer: { name: 'Buzzer', nameAr: 'جرس', icon: '🔔', color: '#FF9800', defaultValue: 5, unit: 'V', category: 'output' },
  fuse: { name: 'Fuse', nameAr: 'مصهر', icon: '⚡', color: '#F44336', defaultValue: 1, unit: 'A', category: 'basic' },
  diode: { name: 'Diode', nameAr: 'ديود', icon: '▶|', color: '#3F51B5', defaultValue: 0.7, unit: 'V', category: 'advanced' },
  transistor: { name: 'Transistor', nameAr: 'ترانزستور', icon: 'T', color: '#673AB7', defaultValue: 0.6, unit: 'V', category: 'advanced' },
  potentiometer: { name: 'Potentiometer', nameAr: 'مقاومة متغيرة', icon: '⟲', color: '#795548', defaultValue: 1000, unit: 'Ω', category: 'input' },
  relay: { name: 'Relay', nameAr: 'مرحل', icon: '⎓', color: '#009688', defaultValue: 5, unit: 'V', category: 'advanced' },
  thermistor: { name: 'Thermistor', nameAr: 'ثرمستور', icon: '🌡️', color: '#E91E63', defaultValue: 10000, unit: 'Ω', category: 'input' },
  photoresistor: { name: 'LDR', nameAr: 'مقاومة ضوئية', icon: '☀️', color: '#FFEB3B', defaultValue: 10000, unit: 'Ω', category: 'input' },
  speaker: { name: 'Speaker', nameAr: 'سماعة', icon: '🔊', color: '#455A64', defaultValue: 8, unit: 'Ω', category: 'output' },
  microphone: { name: 'Microphone', nameAr: 'ميكروفون', icon: '🎤', color: '#37474F', defaultValue: 0.1, unit: 'V', category: 'input' },
  transformer: { name: 'Transformer', nameAr: 'محول', icon: '⌂', color: '#616161', defaultValue: 2, unit: ':1', category: 'advanced' },
  ground: { name: 'Ground', nameAr: 'أرضي', icon: '⏚', color: '#212121', defaultValue: 0, unit: '', category: 'basic' },
};

export interface PresetWire {
  fromIndex: number;
  toIndex: number;
  fromPin?: number;
  toPin?: number;
  points?: { x: number; y: number }[];
}

export interface CircuitPreset {
  id: string;
  name: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced' | 'expert';
  components: {
    id?: string;
    type: ComponentType;
    x: number;
    y: number;
    value: number;
    isOn?: boolean;
    color?: string;
    label?: string;
    connections?: { positive: string | null; negative: string | null };
  }[];
  wires?: PresetWire[];
}

// Preset circuits
export const CIRCUIT_PRESETS: CircuitPreset[] = [
  {
    id: 'simple-bulb',
    name: 'مصباح بسيط',
    difficulty: 'beginner',
    components: [
      { type: 'battery' as ComponentType, x: 150, y: 200, value: 9 },
      { type: 'bulb' as ComponentType, x: 400, y: 200, value: 60 },
    ]
  },
  {
    id: 'switch-circuit',
    name: 'دائرة مفتاح',
    difficulty: 'beginner',
    components: [
      { type: 'battery' as ComponentType, x: 150, y: 200, value: 9 },
      { type: 'switch' as ComponentType, x: 280, y: 200, value: 0, isOn: false },
      { type: 'bulb' as ComponentType, x: 420, y: 200, value: 60 },
    ]
  },
  {
    id: 'series-resistors',
    name: 'مقاومات توالي',
    difficulty: 'beginner',
    components: [
      { type: 'battery' as ComponentType, x: 100, y: 200, value: 12 },
      { type: 'resistor' as ComponentType, x: 250, y: 200, value: 100 },
      { type: 'resistor' as ComponentType, x: 400, y: 200, value: 200 },
      { type: 'resistor' as ComponentType, x: 550, y: 200, value: 300 },
    ]
  },
  {
    id: 'parallel-resistors',
    name: 'مقاومات توازي',
    difficulty: 'intermediate',
    components: [
      { type: 'battery' as ComponentType, x: 100, y: 220, value: 12 },
      { type: 'resistor' as ComponentType, x: 350, y: 120, value: 100 },
      { type: 'resistor' as ComponentType, x: 350, y: 220, value: 100 },
      { type: 'resistor' as ComponentType, x: 350, y: 320, value: 100 },
    ],
    wires: [
      { fromIndex: 0, toIndex: 1, fromPin: 1, toPin: 0, points: [{ x: 135, y: 220 }, { x: 210, y: 220 }, { x: 210, y: 120 }, { x: 315, y: 120 }] },
      { fromIndex: 0, toIndex: 2, fromPin: 1, toPin: 0, points: [{ x: 135, y: 220 }, { x: 315, y: 220 }] },
      { fromIndex: 0, toIndex: 3, fromPin: 1, toPin: 0, points: [{ x: 135, y: 220 }, { x: 210, y: 220 }, { x: 210, y: 320 }, { x: 315, y: 320 }] },
      { fromIndex: 1, toIndex: 0, fromPin: 1, toPin: 0, points: [{ x: 385, y: 120 }, { x: 470, y: 120 }, { x: 470, y: 390 }, { x: 50, y: 390 }, { x: 50, y: 220 }, { x: 65, y: 220 }] },
      { fromIndex: 2, toIndex: 0, fromPin: 1, toPin: 0, points: [{ x: 385, y: 220 }, { x: 470, y: 220 }, { x: 470, y: 390 }, { x: 50, y: 390 }, { x: 50, y: 220 }, { x: 65, y: 220 }] },
      { fromIndex: 3, toIndex: 0, fromPin: 1, toPin: 0, points: [{ x: 385, y: 320 }, { x: 470, y: 320 }, { x: 470, y: 390 }, { x: 50, y: 390 }, { x: 50, y: 220 }, { x: 65, y: 220 }] },
    ],
  },
  {
    id: 'led-circuit',
    name: 'دائرة LED',
    difficulty: 'intermediate',
    components: [
      { type: 'battery' as ComponentType, x: 120, y: 200, value: 9 },
      { type: 'resistor' as ComponentType, x: 280, y: 200, value: 330 },
      { type: 'led' as ComponentType, x: 440, y: 200, value: 2, color: '#FF0000' },
    ]
  },
  {
    id: 'rc-circuit',
    name: 'دائرة RC',
    difficulty: 'intermediate',
    components: [
      { type: 'battery' as ComponentType, x: 100, y: 200, value: 9 },
      { type: 'switch' as ComponentType, x: 220, y: 200, value: 0, isOn: false },
      { type: 'resistor' as ComponentType, x: 350, y: 200, value: 1000 },
      { type: 'capacitor' as ComponentType, x: 500, y: 200, value: 100 },
    ]
  },
  {
    id: 'motor-control',
    name: 'تحكم بالمحرك',
    difficulty: 'advanced',
    components: [
      { type: 'battery' as ComponentType, x: 100, y: 200, value: 12 },
      { type: 'switch' as ComponentType, x: 230, y: 200, value: 0, isOn: true },
      { type: 'potentiometer' as ComponentType, x: 360, y: 200, value: 500 },
      { type: 'motor' as ComponentType, x: 500, y: 200, value: 12 },
    ]
  },
  {
    id: 'measurement-circuit',
    name: 'قياسات متقدمة',
    difficulty: 'advanced',
    components: [
      { type: 'battery' as ComponentType, x: 100, y: 200, value: 9 },
      { type: 'ammeter' as ComponentType, x: 230, y: 200, value: 0 },
      { type: 'resistor' as ComponentType, x: 360, y: 200, value: 100 },
      { type: 'voltmeter' as ComponentType, x: 490, y: 200, value: 0 },
      { type: 'bulb' as ComponentType, x: 600, y: 200, value: 40 },
    ]
  },
  {
    id: 'complex-circuit',
    name: 'دائرة معقدة',
    difficulty: 'expert',
    components: [
      { type: 'battery' as ComponentType, x: 80, y: 200, value: 12 },
      { type: 'fuse' as ComponentType, x: 160, y: 200, value: 1 },
      { type: 'switch' as ComponentType, x: 240, y: 200, value: 0, isOn: true },
      { type: 'resistor' as ComponentType, x: 340, y: 130, value: 100 },
      { type: 'led' as ComponentType, x: 440, y: 130, value: 2, color: '#00FF00' },
      { type: 'resistor' as ComponentType, x: 340, y: 270, value: 220 },
      { type: 'bulb' as ComponentType, x: 440, y: 270, value: 60 },
      { type: 'capacitor' as ComponentType, x: 560, y: 200, value: 100 },
    ]
  },
  {
    id: 'sensor-circuit',
    name: 'دائرة حساسات',
    difficulty: 'expert',
    components: [
      { type: 'battery' as ComponentType, x: 80, y: 200, value: 5 },
      { type: 'photoresistor' as ComponentType, x: 200, y: 140, value: 10000 },
      { type: 'thermistor' as ComponentType, x: 200, y: 260, value: 10000 },
      { type: 'transistor' as ComponentType, x: 350, y: 200, value: 0.6 },
      { type: 'relay' as ComponentType, x: 480, y: 200, value: 5 },
      { type: 'motor' as ComponentType, x: 600, y: 200, value: 12 },
    ]
  },
  {
    id: 'traffic-light',
    name: '🚦 إشارة مرور',
    difficulty: 'advanced',
    components: [
      { id: 'bat1', type: 'battery' as ComponentType, x: 100, y: 220, value: 9, isOn: true, connections: { positive: 'sw1', negative: 'led1' } },
      { id: 'sw1', type: 'switch' as ComponentType, x: 260, y: 110, value: 0, isOn: true, label: 'أحمر', connections: { positive: 'bat1', negative: 'res1' } },
      { id: 'sw2', type: 'switch' as ComponentType, x: 260, y: 220, value: 0, isOn: false, label: 'أصفر', connections: { positive: 'bat1', negative: 'res2' } },
      { id: 'sw3', type: 'switch' as ComponentType, x: 260, y: 330, value: 0, isOn: false, label: 'أخضر', connections: { positive: 'bat1', negative: 'res3' } },
      { id: 'res1', type: 'resistor' as ComponentType, x: 420, y: 110, value: 330, connections: { positive: 'sw1', negative: 'led1' } },
      { id: 'res2', type: 'resistor' as ComponentType, x: 420, y: 220, value: 330, connections: { positive: 'sw2', negative: 'led2' } },
      { id: 'res3', type: 'resistor' as ComponentType, x: 420, y: 330, value: 330, connections: { positive: 'sw3', negative: 'led3' } },
      { id: 'led1', type: 'led' as ComponentType, x: 580, y: 110, value: 2, color: '#ef4444', label: 'أحمر', connections: { positive: 'res1', negative: 'bat1' } },
      { id: 'led2', type: 'led' as ComponentType, x: 580, y: 220, value: 2, color: '#facc15', label: 'أصفر', connections: { positive: 'res2', negative: 'bat1' } },
      { id: 'led3', type: 'led' as ComponentType, x: 580, y: 330, value: 2, color: '#22c55e', label: 'أخضر', connections: { positive: 'res3', negative: 'bat1' } },
    ],
    wires: [
      { fromIndex: 0, toIndex: 1, fromPin: 1, toPin: 0, points: [{ x: 135, y: 220 }, { x: 180, y: 220 }, { x: 180, y: 110 }, { x: 225, y: 110 }] },
      { fromIndex: 0, toIndex: 2, fromPin: 1, toPin: 0, points: [{ x: 135, y: 220 }, { x: 225, y: 220 }] },
      { fromIndex: 0, toIndex: 3, fromPin: 1, toPin: 0, points: [{ x: 135, y: 220 }, { x: 180, y: 220 }, { x: 180, y: 330 }, { x: 225, y: 330 }] },
      { fromIndex: 1, toIndex: 4, fromPin: 1, toPin: 0, points: [{ x: 295, y: 110 }, { x: 385, y: 110 }] },
      { fromIndex: 4, toIndex: 7, fromPin: 1, toPin: 0, points: [{ x: 455, y: 110 }, { x: 545, y: 110 }] },
      { fromIndex: 7, toIndex: 0, fromPin: 1, toPin: 0, points: [{ x: 615, y: 110 }, { x: 680, y: 110 }, { x: 680, y: 400 }, { x: 50, y: 400 }, { x: 50, y: 220 }, { x: 65, y: 220 }] },
      { fromIndex: 2, toIndex: 5, fromPin: 1, toPin: 0, points: [{ x: 295, y: 220 }, { x: 385, y: 220 }] },
      { fromIndex: 5, toIndex: 8, fromPin: 1, toPin: 0, points: [{ x: 455, y: 220 }, { x: 545, y: 220 }] },
      { fromIndex: 8, toIndex: 0, fromPin: 1, toPin: 0, points: [{ x: 615, y: 220 }, { x: 680, y: 220 }, { x: 680, y: 400 }, { x: 50, y: 400 }, { x: 50, y: 220 }, { x: 65, y: 220 }] },
      { fromIndex: 3, toIndex: 6, fromPin: 1, toPin: 0, points: [{ x: 295, y: 330 }, { x: 385, y: 330 }] },
      { fromIndex: 6, toIndex: 9, fromPin: 1, toPin: 0, points: [{ x: 455, y: 330 }, { x: 545, y: 330 }] },
      { fromIndex: 9, toIndex: 0, fromPin: 1, toPin: 0, points: [{ x: 615, y: 330 }, { x: 680, y: 330 }, { x: 680, y: 400 }, { x: 50, y: 400 }, { x: 50, y: 220 }, { x: 65, y: 220 }] },
    ]
  },
  {
    id: 'rc-timer',
    name: '⏱️ دائرة RC',
    difficulty: 'advanced',
    components: [
      { id: 'bat1', type: 'battery' as ComponentType, x: 100, y: 220, value: 9, isOn: true, connections: { positive: 'sw1', negative: 'cap1' } },
      { id: 'sw1', type: 'switch' as ComponentType, x: 250, y: 140, value: 0, isOn: true, label: 'شحن', connections: { positive: 'bat1', negative: 'res1' } },
      { id: 'res1', type: 'resistor' as ComponentType, x: 410, y: 140, value: 10000, connections: { positive: 'sw1', negative: 'cap1' } },
      { id: 'cap1', type: 'capacitor' as ComponentType, x: 570, y: 140, value: 1000, connections: { positive: 'res1', negative: 'bat1' } },
      { id: 'volt1', type: 'voltmeter' as ComponentType, x: 570, y: 300, value: 0, connections: { positive: 'cap1', negative: 'cap1' } },
    ],
    wires: [
      { fromIndex: 0, toIndex: 1, fromPin: 1, toPin: 0, points: [{ x: 135, y: 220 }, { x: 180, y: 220 }, { x: 180, y: 140 }, { x: 215, y: 140 }] },
      { fromIndex: 1, toIndex: 2, fromPin: 1, toPin: 0, points: [{ x: 285, y: 140 }, { x: 375, y: 140 }] },
      { fromIndex: 2, toIndex: 3, fromPin: 1, toPin: 0, points: [{ x: 445, y: 140 }, { x: 535, y: 140 }] },
      { fromIndex: 3, toIndex: 0, fromPin: 1, toPin: 0, points: [{ x: 605, y: 140 }, { x: 670, y: 140 }, { x: 670, y: 380 }, { x: 50, y: 380 }, { x: 50, y: 220 }, { x: 65, y: 220 }] },
      { fromIndex: 3, toIndex: 4, fromPin: 0, toPin: 0, points: [{ x: 535, y: 140 }, { x: 500, y: 140 }, { x: 500, y: 300 }, { x: 535, y: 300 }] },
      { fromIndex: 4, toIndex: 3, fromPin: 1, toPin: 1, points: [{ x: 605, y: 300 }, { x: 640, y: 300 }, { x: 640, y: 140 }, { x: 605, y: 140 }] },
    ]
  },
  {
    id: 'full-measurement',
    name: '📏 قياس كامل',
    difficulty: 'advanced',
    components: [
      { id: 'bat1', type: 'battery' as ComponentType, x: 95, y: 230, value: 12, isOn: true, connections: { positive: 'sw1', negative: 'bulb1' } },
      { id: 'sw1', type: 'switch' as ComponentType, x: 210, y: 130, value: 0, isOn: true, label: 'رئيسي', connections: { positive: 'bat1', negative: 'amm1' } },
      { id: 'amm1', type: 'ammeter' as ComponentType, x: 350, y: 130, value: 0, connections: { positive: 'sw1', negative: 'res1' } },
      { id: 'res1', type: 'resistor' as ComponentType, x: 490, y: 130, value: 220, connections: { positive: 'amm1', negative: 'bulb1' } },
      { id: 'bulb1', type: 'bulb' as ComponentType, x: 630, y: 130, value: 60, connections: { positive: 'res1', negative: 'bat1' } },
      { id: 'volt1', type: 'voltmeter' as ComponentType, x: 630, y: 290, value: 0, connections: { positive: 'bulb1', negative: 'bulb1' } },
    ],
    wires: [
      { fromIndex: 0, toIndex: 1, fromPin: 1, toPin: 0, points: [{ x: 130, y: 230 }, { x: 160, y: 230 }, { x: 160, y: 130 }, { x: 175, y: 130 }] },
      { fromIndex: 1, toIndex: 2, fromPin: 1, toPin: 0, points: [{ x: 245, y: 130 }, { x: 315, y: 130 }] },
      { fromIndex: 2, toIndex: 3, fromPin: 1, toPin: 0, points: [{ x: 385, y: 130 }, { x: 455, y: 130 }] },
      { fromIndex: 3, toIndex: 4, fromPin: 1, toPin: 0, points: [{ x: 525, y: 130 }, { x: 595, y: 130 }] },
      { fromIndex: 4, toIndex: 0, fromPin: 1, toPin: 0, points: [{ x: 665, y: 130 }, { x: 730, y: 130 }, { x: 730, y: 390 }, { x: 50, y: 390 }, { x: 50, y: 230 }, { x: 60, y: 230 }] },
      { fromIndex: 4, toIndex: 5, fromPin: 0, toPin: 0, points: [{ x: 595, y: 130 }, { x: 560, y: 130 }, { x: 560, y: 290 }, { x: 595, y: 290 }] },
      { fromIndex: 5, toIndex: 4, fromPin: 1, toPin: 1, points: [{ x: 665, y: 290 }, { x: 700, y: 290 }, { x: 700, y: 130 }, { x: 665, y: 130 }] },
    ]
  },
];

export const useAdvancedCircuit = () => {
  const [state, setState] = useState<CircuitState>({
    components: [],
    wires: [],
    electrons: [],
    measurements: [],
    selectedComponent: null,
    selectedWire: null,
    isSimulating: false,
    isDrawingWire: false,
    wireStartPoint: null,
    currentWirePoints: [],
    shortCircuit: false,
    openCircuit: true,
    totalVoltage: 0,
    totalCurrent: 0,
    totalResistance: 0,
    totalPower: 0,
  });

  const animationRef = useRef<number | null>(null);
  const electronAnimationRef = useRef<number | null>(null);

  // Ohm's Law calculations
  const calculateOhmsLaw = useCallback((voltage: number, resistance: number): number => {
    if (resistance === 0) return Infinity;
    return voltage / resistance;
  }, []);

  // Power calculation
  const calculatePower = useCallback((voltage: number, current: number): number => {
    return voltage * current;
  }, []);

  // Series resistance
  const calculateSeriesResistance = useCallback((resistances: number[]): number => {
    return resistances.reduce((sum, r) => sum + r, 0);
  }, []);

  // Parallel resistance
  const calculateParallelResistance = useCallback((resistances: number[]): number => {
    if (resistances.length === 0) return 0;
    if (resistances.some(r => r === 0)) return 0;
    const sum = resistances.reduce((acc, r) => acc + 1 / r, 0);
    return sum > 0 ? 1 / sum : Infinity;
  }, []);

  // Get component resistance
  const getComponentResistance = useCallback((comp: CircuitComponent): number => {
    switch (comp.type) {
      case 'resistor':
      case 'potentiometer':
      case 'thermistor':
      case 'photoresistor':
        return comp.value;
      case 'bulb':
        return comp.value > 0 ? (240 * 240) / comp.value : 240;
      case 'led':
        return 50; // Forward resistance
      case 'motor':
        return 20;
      case 'speaker':
        return comp.value;
      case 'buzzer':
        return 100;
      case 'switch':
        return comp.isOn ? 0.001 : Infinity;
      case 'fuse':
        return 0.01;
      default:
        return 0;
    }
  }, []);

  // Pure circuit solver respecting wire topology (series & parallel branches)
  const computeCircuitSimulation = useCallback(
    (components: CircuitComponent[], wires: Wire[]) => {
      const batteries = components.filter(c => c.type === 'battery');
      const totalVoltage = batteries.reduce((sum, b) => sum + b.value, 0);

      const makeOpenResult = () => ({
        openCircuit: true,
        shortCircuit: false,
        totalVoltage,
        totalCurrent: 0,
        totalResistance: Infinity,
        totalPower: 0,
        electrons: [] as Electron[],
        measurements: components.map(c => ({
          componentId: c.id,
          voltage: c.type === 'battery' ? c.value : 0,
          current: 0,
          power: 0,
          resistance: getComponentResistance(c),
        })),
      });

      if (batteries.length === 0 || wires.length === 0) {
        return makeOpenResult();
      }

      const compMap = new Map(components.map(c => [c.id, c]));

      // Build directed & undirected conducting adjacency from wires (skip ideal voltmeters & open switches)
      const directedAdj = new Map<string, string[]>();
      const undirectedAdj = new Map<string, Set<string>>();
      const addEdge = (a: string, b: string) => {
        if (!directedAdj.has(a)) directedAdj.set(a, []);
        directedAdj.get(a)!.push(b);
        if (!undirectedAdj.has(a)) undirectedAdj.set(a, new Set());
        if (!undirectedAdj.has(b)) undirectedAdj.set(b, new Set());
        undirectedAdj.get(a)!.add(b);
        undirectedAdj.get(b)!.add(a);
      };

      wires.forEach(w => {
        if (!w.startComponentId || !w.endComponentId) return;
        const c1 = compMap.get(w.startComponentId);
        const c2 = compMap.get(w.endComponentId);
        if (!c1 || !c2) return;
        if (c1.type === 'voltmeter' || c2.type === 'voltmeter') return;
        if (c1.type === 'switch' && !c1.isOn) return;
        if (c2.type === 'switch' && !c2.isOn) return;
        addEdge(c1.id, c2.id);
      });

      // Find closed conducting loops starting and ending at primary battery
      const mainBattery = batteries[0];
      const closedBranches: string[][] = [];
      const maxPaths = 16;

      // First try directed paths from battery -> ... -> battery
      const dfsDirected = (curr: string, path: string[], visited: Set<string>) => {
        if (closedBranches.length >= maxPaths) return;
        const neighbors = directedAdj.get(curr) || [];
        for (const next of neighbors) {
          if (next === mainBattery.id && path.length >= 2) {
            closedBranches.push([...path.slice(1)]);
            continue;
          }
          if (!visited.has(next)) {
            visited.add(next);
            path.push(next);
            dfsDirected(next, path, visited);
            path.pop();
            visited.delete(next);
          }
        }
      };

      const startVisited = new Set<string>([mainBattery.id]);
      dfsDirected(mainBattery.id, [mainBattery.id], startVisited);

      // Fallback: check undirected simple cycles containing the battery (for user-drawn reverse wires)
      if (closedBranches.length === 0) {
        const dfsUndirected = (curr: string, parent: string | null, path: string[], visited: Set<string>) => {
          if (closedBranches.length >= maxPaths) return;
          const neighbors = Array.from(undirectedAdj.get(curr) || []);
          for (const next of neighbors) {
            if (next === parent) continue;
            if (next === mainBattery.id && path.length >= 3) {
              closedBranches.push([...path.slice(1)]);
              continue;
            }
            if (!visited.has(next)) {
              visited.add(next);
              path.push(next);
              dfsUndirected(next, curr, path, visited);
              path.pop();
              visited.delete(next);
            }
          }
        };
        const uVisited = new Set<string>([mainBattery.id]);
        dfsUndirected(mainBattery.id, null, [mainBattery.id], uVisited);
      }

      if (closedBranches.length === 0) {
        return makeOpenResult();
      }

      // Deduplicate branches with identical component sets
      const uniqueBranches: string[][] = [];
      const seenKeys = new Set<string>();
      for (const branch of closedBranches) {
        const key = [...branch].sort().join('|');
        if (!seenKeys.has(key)) {
          seenKeys.add(key);
          uniqueBranches.push(branch);
        }
      }

      // Calculate each branch's series resistance
      const branchResistances = uniqueBranches.map(branch => {
        const loadR = branch
          .map(id => compMap.get(id))
          .filter((c): c is CircuitComponent => Boolean(c) && !['battery', 'ammeter', 'voltmeter', 'ground'].includes(c!.type))
          .map(c => getComponentResistance(c))
          .filter(r => r < Infinity);
        return calculateSeriesResistance(loadR);
      });

      const totalResistance =
        branchResistances.length === 1
          ? branchResistances[0]
          : calculateParallelResistance(branchResistances);

      const shortCircuit = totalResistance < 1 && batteries.length > 0;
      const totalCurrent = shortCircuit ? 0 : calculateOhmsLaw(totalVoltage, totalResistance);
      const totalPower = calculatePower(totalVoltage, totalCurrent);

      // Compute branch currents per component
      const componentCurrentMap = new Map<string, number>();
      if (!shortCircuit) {
        uniqueBranches.forEach((branch, idx) => {
          const rBranch = branchResistances[idx];
          const iBranch = rBranch > 0 ? totalVoltage / rBranch : 0;
          branch.forEach(id => {
            componentCurrentMap.set(id, (componentCurrentMap.get(id) || 0) + iBranch);
          });
        });
      }

      const measurements: CircuitMeasurement[] = components.map(c => {
        const resistance = getComponentResistance(c);
        let voltage = 0;
        let current = shortCircuit ? 0 : componentCurrentMap.get(c.id) ?? 0;

        switch (c.type) {
          case 'battery':
            voltage = c.value;
            current = totalCurrent;
            break;
          case 'ammeter':
            voltage = 0;
            break;
          case 'voltmeter':
            current = 0;
            voltage = totalVoltage;
            break;
          default:
            voltage = Number.isFinite(resistance) ? current * resistance : 0;
            break;
        }

        return {
          componentId: c.id,
          voltage,
          current,
          power: calculatePower(voltage, current),
          resistance,
        };
      });

      const activeComponentIds = new Set<string>([
        mainBattery.id,
        ...uniqueBranches.flat(),
      ]);

      const electrons: Electron[] = [];
      if (!shortCircuit && totalCurrent > 0) {
        wires.forEach(wire => {
          const isWireActive =
            wire.startComponentId &&
            wire.endComponentId &&
            activeComponentIds.has(wire.startComponentId) &&
            activeComponentIds.has(wire.endComponentId);
          if (!isWireActive) return;

          const electronCount = Math.max(1, Math.min(Math.floor(totalCurrent * 3) + 1, 5));
          for (let j = 0; j < electronCount; j++) {
            electrons.push({
              id: `electron-${wire.id}-${j}`,
              wireId: wire.id,
              position: j / electronCount,
              speed: Math.min(0.03, Math.max(0.004, totalCurrent * 0.02)),
            });
          }
        });
      }

      return {
        openCircuit: false,
        shortCircuit,
        totalVoltage,
        totalCurrent: shortCircuit ? 0 : totalCurrent,
        totalResistance,
        totalPower,
        measurements,
        electrons,
      };
    },
    [calculateOhmsLaw, calculatePower, calculateSeriesResistance, calculateParallelResistance, getComponentResistance],
  );

  // Run simulation
  const runSimulation = useCallback(() => {
    setState(prev => {
      const sim = computeCircuitSimulation(prev.components, prev.wires);
      return {
        ...prev,
        isSimulating: true,
        ...sim,
      };
    });
  }, [computeCircuitSimulation]);

  // Animate electrons
  useEffect(() => {
    if (state.isSimulating && state.electrons.length > 0) {
      const animate = () => {
        setState(prev => ({
          ...prev,
          electrons: prev.electrons.map(e => ({
            ...e,
            position: (e.position + e.speed) % 1
          }))
        }));
        electronAnimationRef.current = requestAnimationFrame(animate);
      };
      electronAnimationRef.current = requestAnimationFrame(animate);
      
      return () => {
        if (electronAnimationRef.current) {
          cancelAnimationFrame(electronAnimationRef.current);
        }
      };
    }
  }, [state.isSimulating, state.electrons.length > 0]);

  // Stop simulation
  const stopSimulation = useCallback(() => {
    if (electronAnimationRef.current) {
      cancelAnimationFrame(electronAnimationRef.current);
    }
    setState(prev => ({
      ...prev,
      isSimulating: false,
      electrons: [],
      measurements: []
    }));
  }, []);

  // Add component
  const addComponent = useCallback((type: ComponentType, x: number, y: number) => {
    const def = COMPONENT_DEFINITIONS[type];
    const newComponent: CircuitComponent = {
      id: `comp-${Date.now()}`,
      type,
      x,
      y,
      rotation: 0,
      value: def.defaultValue,
      isOn: type === 'switch' ? false : undefined,
      color: type === 'led' ? '#FF0000' : undefined,
    };
    
    setState(prev => ({
      ...prev,
      components: [...prev.components, newComponent]
    }));
  }, []);

  // Remove component
  const removeComponent = useCallback((id: string) => {
    setState(prev => {
      const components = prev.components.filter(c => c.id !== id);
      const wires = prev.wires.filter(w => w.startComponentId !== id && w.endComponentId !== id);
      const sim = prev.isSimulating ? computeCircuitSimulation(components, wires) : {};
      return {
        ...prev,
        components,
        wires,
        selectedComponent: prev.selectedComponent === id ? null : prev.selectedComponent,
        ...sim,
      };
    });
  }, [computeCircuitSimulation]);

  // Update component
  const updateComponent = useCallback((id: string, updates: Partial<CircuitComponent>) => {
    setState(prev => {
      const components = prev.components.map(c => c.id === id ? { ...c, ...updates } : c);
      const sim = prev.isSimulating ? computeCircuitSimulation(components, prev.wires) : {};
      return {
        ...prev,
        components,
        ...sim,
      };
    });
  }, [computeCircuitSimulation]);

  // Move component
  const moveComponent = useCallback((id: string, x: number, y: number) => {
    setState(prev => ({
      ...prev,
      components: prev.components.map(c => c.id === id ? { ...c, x, y } : c)
    }));
  }, []);

  // Rotate component
  const rotateComponent = useCallback((id: string) => {
    setState(prev => ({
      ...prev,
      components: prev.components.map(c => 
        c.id === id ? { ...c, rotation: (c.rotation + 90) % 360 } : c
      )
    }));
  }, []);

  // Select component
  const selectComponent = useCallback((id: string | null) => {
    setState(prev => ({ ...prev, selectedComponent: id, selectedWire: null }));
  }, []);

  // Toggle switch
  const toggleSwitch = useCallback((id: string) => {
    setState(prev => {
      const components = prev.components.map(c =>
        c.id === id && c.type === 'switch' ? { ...c, isOn: !c.isOn } : c
      );
      const sim = prev.isSimulating ? computeCircuitSimulation(components, prev.wires) : {};
      return {
        ...prev,
        components,
        ...sim,
      };
    });
  }, [computeCircuitSimulation]);

  // Start drawing wire
  const startWire = useCallback((x: number, y: number, componentId: string) => {
    setState(prev => ({
      ...prev,
      isDrawingWire: true,
      wireStartPoint: { x, y, componentId },
      currentWirePoints: [{ x, y }]
    }));
  }, []);

  // Add point to wire
  const addWirePoint = useCallback((x: number, y: number) => {
    setState(prev => ({
      ...prev,
      currentWirePoints: [...prev.currentWirePoints, { x, y }]
    }));
  }, []);

  // Finish wire
  const finishWire = useCallback((endX: number, endY: number, endComponentId: string | null) => {
    setState(prev => {
      if (!prev.wireStartPoint) return prev;
      
      const newWire: Wire = {
        id: `wire-${Date.now()}`,
        points: [...prev.currentWirePoints, { x: endX, y: endY }],
        startComponentId: prev.wireStartPoint.componentId,
        endComponentId,
        color: '#4CAF50'
      };
      const wires = [...prev.wires, newWire];
      const sim = prev.isSimulating ? computeCircuitSimulation(prev.components, wires) : {};
      
      return {
        ...prev,
        wires,
        isDrawingWire: false,
        wireStartPoint: null,
        currentWirePoints: [],
        ...sim,
      };
    });
  }, [computeCircuitSimulation]);

  // Cancel wire
  const cancelWire = useCallback(() => {
    setState(prev => ({
      ...prev,
      isDrawingWire: false,
      wireStartPoint: null,
      currentWirePoints: []
    }));
  }, []);

  // Remove wire
  const removeWire = useCallback((id: string) => {
    setState(prev => ({
      ...prev,
      wires: prev.wires.filter(w => w.id !== id),
      selectedWire: prev.selectedWire === id ? null : prev.selectedWire
    }));
  }, []);

  // Select wire
  const selectWire = useCallback((id: string | null) => {
    setState(prev => ({ ...prev, selectedWire: id, selectedComponent: null }));
  }, []);

  // Load preset
  const loadPreset = useCallback((presetId: string) => {
    const preset = CIRCUIT_PRESETS.find(p => p.id === presetId);
    if (!preset) return;
    
    const components: CircuitComponent[] = preset.components.map((c, i) => ({
      id: c.id || `comp-preset-${Date.now()}-${i}`,
      type: c.type,
      x: c.x,
      y: c.y,
      rotation: 0,
      value: c.value,
      isOn: c.isOn ?? true,
      color: c.color,
      connections: [],
    }));

    // Auto-connect wires if specified in preset, or complete a closed circuit loop
    const wires: Wire[] = [];
    if (preset.wires && preset.wires.length > 0) {
      preset.wires.forEach((w, idx) => {
        const fromComp = components[w.fromIndex];
        const toComp = components[w.toIndex];
        if (fromComp && toComp) {
          const fromX = w.fromPin === 0 ? fromComp.x - 35 : fromComp.x + 35;
          const fromY = fromComp.y;
          const toX = w.toPin === 0 ? toComp.x - 35 : toComp.x + 35;
          const toY = toComp.y;
          wires.push({
            id: `wire-preset-${Date.now()}-${idx}`,
            startComponentId: fromComp.id,
            endComponentId: toComp.id,
            color: '#2196F3',
            points: w.points && w.points.length > 0 ? w.points : [
              { x: fromX, y: fromY },
              { x: toX, y: toY }
            ],
          });
        }
      });
    } else {
      for (let i = 0; i < components.length; i++) {
        const fromComp = components[i];
        const toComp = components[(i + 1) % components.length];
        wires.push({
          id: `wire-preset-${Date.now()}-${i}`,
          startComponentId: fromComp.id,
          endComponentId: toComp.id,
          color: '#2196F3',
          points: [
            { x: fromComp.x + 35, y: fromComp.y },
            { x: toComp.x - 35, y: toComp.y }
          ]
        });
      }
    }

    const sim = computeCircuitSimulation(components, wires);
    setState(prev => ({
      ...prev,
      components,
      wires,
      selectedComponent: null,
      selectedWire: null,
      isSimulating: true,
      ...sim,
    }));
  }, [computeCircuitSimulation]);

  // Clear circuit
  const clearCircuit = useCallback(() => {
    if (electronAnimationRef.current) {
      cancelAnimationFrame(electronAnimationRef.current);
    }
    setState({
      components: [],
      wires: [],
      electrons: [],
      measurements: [],
      selectedComponent: null,
      selectedWire: null,
      isSimulating: false,
      isDrawingWire: false,
      wireStartPoint: null,
      currentWirePoints: [],
      shortCircuit: false,
      openCircuit: true,
      totalVoltage: 0,
      totalCurrent: 0,
      totalResistance: 0,
      totalPower: 0,
    });
  }, []);

  return {
    state,
    addComponent,
    removeComponent,
    updateComponent,
    moveComponent,
    rotateComponent,
    selectComponent,
    toggleSwitch,
    startWire,
    addWirePoint,
    finishWire,
    cancelWire,
    removeWire,
    selectWire,
    runSimulation,
    stopSimulation,
    loadPreset,
    clearCircuit,
    COMPONENT_DEFINITIONS,
    CIRCUIT_PRESETS,
  };
};
