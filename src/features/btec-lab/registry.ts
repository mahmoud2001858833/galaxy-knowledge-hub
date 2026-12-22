import { lazy, type ComponentType, type LazyExoticComponent } from 'react';
import { ArrowDownWideNarrow, Binary, Bot, Box, BrainCircuit, ChartGantt, ChartScatter, Clapperboard, ClipboardCheck, Code2, Database, Eye, Film, Frame, Gamepad2, GitFork, Globe, Grid2x2, Grid3x3, Hexagon, LayoutGrid, Network, NotebookPen, Palette, PanelsTopLeft, PersonStanding, Pipette, Presentation, Printer, Radio, Shapes, ShieldCheck, Sun, Table2, Timer, TriangleAlert, Type, Workflow, type LucideIcon } from 'lucide-react';
import { BTEC_TOOL_LIST, type BtecToolInfo, type BtecTrack } from './catalog';

/** The icon and the component of every tool in catalog.ts (same ids). */
const VIEW: Record<string, { icon: LucideIcon; component: LazyExoticComponent<ComponentType> }> = {
  'it/python': { icon: Code2, component: lazy(() => import('./it/PythonLab')) },
  'it/sql': { icon: Database, component: lazy(() => import('./it/SqlLab')) },
  'it/web': { icon: Globe, component: lazy(() => import('./it/WebLab')) },
  'it/spreadsheet': { icon: Table2, component: lazy(() => import('./it/SpreadsheetLab')) },
  'it/statistics': { icon: ChartScatter, component: lazy(() => import('./it/StatisticsLab')) },
  'it/erd': { icon: Workflow, component: lazy(() => import('./it/ErdLab')) },
  'it/network': { icon: Network, component: lazy(() => import('./it/NetworkLab')) },
  'it/ip': { icon: Binary, component: lazy(() => import('./it/IpLab')) },
  'it/flowchart': { icon: GitFork, component: lazy(() => import('./it/FlowchartLab')) },
  'it/algorithms': { icon: ArrowDownWideNarrow, component: lazy(() => import('./it/AlgorithmsLab')) },
  'it/cyber': { icon: ShieldCheck, component: lazy(() => import('./it/CyberLab')) },
  'it/risk': { icon: TriangleAlert, component: lazy(() => import('./it/RiskLab')) },
  'it/gantt': { icon: ChartGantt, component: lazy(() => import('./it/GanttLab')) },
  'it/test-plan': { icon: ClipboardCheck, component: lazy(() => import('./it/TestPlanLab')) },
  'it/wireframe': { icon: PanelsTopLeft, component: lazy(() => import('./it/WireframeLab')) },
  'it/ai': { icon: BrainCircuit, component: lazy(() => import('./it/AiLab')) },
  'it/iot': { icon: Radio, component: lazy(() => import('./it/IotLab')) },
  'it/robot': { icon: Bot, component: lazy(() => import('./it/RobotLab')) },
  'art/color-wheel': { icon: Palette, component: lazy(() => import('./art/ColorWheelLab')) },
  'art/palette': { icon: Pipette, component: lazy(() => import('./art/PaletteLab')) },
  'art/light': { icon: Sun, component: lazy(() => import('./art/LightLab')) },
  'art/perspective': { icon: Box, component: lazy(() => import('./art/PerspectiveLab')) },
  'art/composition': { icon: Frame, component: lazy(() => import('./art/CompositionLab')) },
  'art/proportions': { icon: PersonStanding, component: lazy(() => import('./art/ProportionsLab')) },
  'art/grid': { icon: Grid3x3, component: lazy(() => import('./art/GridLab')) },
  'art/sketch': { icon: Timer, component: lazy(() => import('./art/SketchLab')) },
  'art/eye': { icon: Eye, component: lazy(() => import('./art/EyeLab')) },
  'art/principles': { icon: Shapes, component: lazy(() => import('./art/PrinciplesLab')) },
  'art/typography': { icon: Type, component: lazy(() => import('./art/TypographyLab')) },
  'art/poster': { icon: Presentation, component: lazy(() => import('./art/PosterLab')) },
  'art/islamic-pattern': { icon: Hexagon, component: lazy(() => import('./art/IslamicPatternLab')) },
  'art/cross-stitch': { icon: Grid2x2, component: lazy(() => import('./art/CrossStitchLab')) },
  'art/repeat': { icon: LayoutGrid, component: lazy(() => import('./art/RepeatLab')) },
  'art/print': { icon: Printer, component: lazy(() => import('./art/PrintLab')) },
  'art/pixel': { icon: Gamepad2, component: lazy(() => import('./art/PixelLab')) },
  'art/animation': { icon: Film, component: lazy(() => import('./art/AnimationLab')) },
  'art/storyboard': { icon: Clapperboard, component: lazy(() => import('./art/StoryboardLab')) },
  'art/sketchbook': { icon: NotebookPen, component: lazy(() => import('./art/SketchbookLab')) },
};

export type BtecTool = BtecToolInfo & { icon: LucideIcon; component: LazyExoticComponent<ComponentType> };

export const btecToolsFor = (track: BtecTrack): BtecTool[] => BTEC_TOOL_LIST.filter((t) => t.track === track).map((t) => ({ ...t, ...VIEW[`${t.track}/${t.id}`] }));
