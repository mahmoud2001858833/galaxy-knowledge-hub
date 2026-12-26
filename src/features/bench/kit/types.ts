import type { ComponentType } from 'react';
import type { Sim } from './sim';

export type Value = number | string | boolean;
export type Values = Record<string, Value>;
export type Readings = Record<string, number | string>;
export type Subject = 'physics' | 'chemistry' | 'biology' | 'earth' | 'math' | 'engineering';

interface ParamBase {
  id: string;
  label: string;
  /** a short explanation under the control */
  hint?: string;
  /** hide the control while it has no effect */
  show?: (v: Values) => boolean;
  /** changing it starts the experiment again */
  restarts?: boolean;
}
export interface RangeParam extends ParamBase { kind: 'range'; min: number; max: number; step: number; initial: number; unit?: string; digits?: number }
export interface ChoiceParam extends ParamBase { kind: 'choice'; options: { value: string; label: string; swatch?: string }[]; initial: string }
export interface SwitchParam extends ParamBase { kind: 'switch'; initial: boolean }
export type Param = RangeParam | ChoiceParam | SwitchParam;

export interface ReadingDef { id: string; label: string; unit?: string; digits?: number; show?: (v: Values) => boolean }

export interface GraphDef {
  title: string;
  /** reading or numeric parameter ids */
  x: string;
  y: string;
  xLabel: string;
  yLabel: string;
  /** the law, drawn as a line for the current settings */
  theory?: (x: number, v: Values) => number | null;
  /** fixed axis ranges; otherwise they follow the recorded points */
  xRange?: [number, number];
  yRange?: [number, number];
  show?: (v: Values) => boolean;
}

export interface TraceDef { id: string; label: string; unit?: string; tone?: 'primary' | 'gold' | 'success' | 'destructive' }

export interface Mission<S = unknown> {
  id: string;
  title: string;
  text: string;
  /** what the student should find out, shown once it is done */
  found: string;
  check: (ctx: { r: Readings; v: Values; s: S; rows: Readings[]; running: boolean }) => boolean;
}

export interface QuizItem { q: string; options: string[]; answer: number; why: string }
export interface Learn { title: string; text: string; formula?: string }
export interface View { id: string; label: string; pos: [number, number, number]; at: [number, number, number] }

export type StageKind = 'bench' | 'dark' | 'space' | 'micro' | 'field';

export interface LabDef<S = any> { // eslint-disable-line @typescript-eslint/no-explicit-any
  id: string;
  title: string;
  /** one line: what you will find out here */
  aim: string;
  subject: Subject;
  stage: StageKind;
  /** size of the scene in world units: sets shadows, zoom limits */
  reach?: number;
  /** the scene is broad: step the camera back on a squarish screen so its ends stay in view */
  wide?: boolean;
  params: Param[];
  readings: ReadingDef[];
  init: (v: Values) => S;
  step?: (s: S, v: Values, dt: number) => void;
  read: (s: S, v: Values) => Readings;
  /** a one-off action such as «أطلق», shown as the main button */
  action?: { label: (s: S, v: Values) => string; run: (s: S, v: Values, set: (id: string, value: Value) => void) => void; show?: (v: Values) => boolean };
  /** has a clock that runs, pauses and speeds up */
  timed?: boolean;
  autoplay?: boolean;
  speeds?: number[];
  Scene: ComponentType<{ sim: Sim<S> }>;
  views: View[];
  trace?: TraceDef[];
  graphs?: GraphDef[];
  /** columns of the measurement table (parameter or reading ids) */
  record?: string[];
  missions: Mission<S>[];
  learn: Learn[];
  quiz: QuizItem[];
  /** what in the scene is simplified, said plainly */
  note?: string;
}

export const defineLab = <S,>(d: LabDef<S>): LabDef<S> => d;
