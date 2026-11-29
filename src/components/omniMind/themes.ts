import type { Theme as MindTheme } from 'mind-elixir';

// Content palettes for the maps and tables the AI produces. These are the artifact's own colours
// (like a document's theme), not page chrome, and they must be literal hex so html2canvas/PDF
// export and the mind-map engine can read them — page UI around them still uses design tokens.

export type ArtifactThemeId = 'zarwa' | 'ocean' | 'sunset' | 'forest' | 'ink' | 'night';

export interface ArtifactTheme {
  id: ArtifactThemeId;
  label: string;
  dark: boolean;
  /** branch / accent colours, in order */
  palette: string[];
  background: string;
  text: string;
  mutedText: string;
  border: string;
  rootFrom: string;
  rootTo: string;
  mind: MindTheme;
}

const base = (o: {
  name: string; dark: boolean; palette: string[]; bg: string; root: string; rootText: string;
  main: string; mainBg: string; sub: string; subBg: string; selected: string; panelBg: string; panelBorder: string;
}): MindTheme => ({
  name: o.name,
  type: o.dark ? 'dark' : 'light',
  palette: o.palette,
  cssVar: {
    '--node-gap-x': '34px',
    '--node-gap-y': '12px',
    '--main-gap-x': '70px',
    '--main-gap-y': '46px',
    '--root-radius': '18px',
    '--main-radius': '14px',
    '--root-color': o.rootText,
    '--root-bgcolor': o.root,
    '--root-border-color': 'rgba(0,0,0,0)',
    '--main-color': o.main,
    '--main-bgcolor': o.mainBg,
    '--main-bgcolor-transparent': o.mainBg,
    '--topic-padding': '6px 10px',
    '--color': o.sub,
    '--bgcolor': o.bg,
    '--selected': o.selected,
    '--accent-color': o.palette[0],
    '--panel-color': o.main,
    '--panel-bgcolor': o.panelBg,
    '--panel-border-color': o.panelBorder,
    '--map-padding': '60px 90px',
  },
});

export const ARTIFACT_THEMES: ArtifactTheme[] = [
  {
    id: 'zarwa', label: 'ذروة', dark: false,
    palette: ['#0e7490', '#2563eb', '#7c3aed', '#db2777', '#ea580c', '#16a34a', '#0891b2', '#4f46e5'],
    background: '#f8fafc', text: '#0f172a', mutedText: '#475569', border: '#e2e8f0', rootFrom: '#0e7490', rootTo: '#2563eb',
    mind: base({ name: 'zarwa', dark: false, palette: ['#0e7490', '#2563eb', '#7c3aed', '#db2777', '#ea580c', '#16a34a', '#0891b2', '#4f46e5'],
      bg: '#f8fafc', root: '#0e7490', rootText: '#ffffff', main: '#0f172a', mainBg: '#ffffff', sub: '#334155', subBg: '#f8fafc', selected: '#2563eb', panelBg: '#ffffff', panelBorder: '#e2e8f0' }),
  },
  {
    id: 'ocean', label: 'محيط', dark: false,
    palette: ['#0369a1', '#0891b2', '#0d9488', '#1d4ed8', '#4f46e5', '#0284c7', '#0f766e', '#2563eb'],
    background: '#f0f9ff', text: '#0c4a6e', mutedText: '#3f6b85', border: '#bae6fd', rootFrom: '#0369a1', rootTo: '#0d9488',
    mind: base({ name: 'ocean', dark: false, palette: ['#0369a1', '#0891b2', '#0d9488', '#1d4ed8', '#4f46e5', '#0284c7', '#0f766e', '#2563eb'],
      bg: '#f0f9ff', root: '#0369a1', rootText: '#ffffff', main: '#0c4a6e', mainBg: '#ffffff', sub: '#155e75', subBg: '#f0f9ff', selected: '#0891b2', panelBg: '#ffffff', panelBorder: '#bae6fd' }),
  },
  {
    id: 'sunset', label: 'غروب', dark: false,
    palette: ['#e11d48', '#f97316', '#d97706', '#db2777', '#9333ea', '#dc2626', '#c2410c', '#be185d'],
    background: '#fff7ed', text: '#431407', mutedText: '#7c2d12', border: '#fed7aa', rootFrom: '#e11d48', rootTo: '#f97316',
    mind: base({ name: 'sunset', dark: false, palette: ['#e11d48', '#f97316', '#d97706', '#db2777', '#9333ea', '#dc2626', '#c2410c', '#be185d'],
      bg: '#fff7ed', root: '#e11d48', rootText: '#ffffff', main: '#431407', mainBg: '#ffffff', sub: '#7c2d12', subBg: '#fff7ed', selected: '#f97316', panelBg: '#ffffff', panelBorder: '#fed7aa' }),
  },
  {
    id: 'forest', label: 'غابة', dark: false,
    palette: ['#15803d', '#4d7c0f', '#0f766e', '#a16207', '#65a30d', '#047857', '#166534', '#3f6212'],
    background: '#f7fee7', text: '#14532d', mutedText: '#3f6212', border: '#d9f99d', rootFrom: '#15803d', rootTo: '#0f766e',
    mind: base({ name: 'forest', dark: false, palette: ['#15803d', '#4d7c0f', '#0f766e', '#a16207', '#65a30d', '#047857', '#166534', '#3f6212'],
      bg: '#f7fee7', root: '#15803d', rootText: '#ffffff', main: '#14532d', mainBg: '#ffffff', sub: '#365314', subBg: '#f7fee7', selected: '#65a30d', panelBg: '#ffffff', panelBorder: '#d9f99d' }),
  },
  {
    id: 'ink', label: 'حبر (للطباعة)', dark: false,
    palette: ['#111827', '#374151', '#1f2937', '#4b5563', '#000000', '#334155', '#27272a', '#3f3f46'],
    background: '#ffffff', text: '#111827', mutedText: '#4b5563', border: '#d1d5db', rootFrom: '#111827', rootTo: '#374151',
    mind: base({ name: 'ink', dark: false, palette: ['#111827', '#374151', '#1f2937', '#4b5563', '#000000', '#334155', '#27272a', '#3f3f46'],
      bg: '#ffffff', root: '#111827', rootText: '#ffffff', main: '#111827', mainBg: '#ffffff', sub: '#374151', subBg: '#ffffff', selected: '#6b7280', panelBg: '#ffffff', panelBorder: '#d1d5db' }),
  },
  {
    id: 'night', label: 'ليلي', dark: true,
    palette: ['#38bdf8', '#a78bfa', '#f472b6', '#34d399', '#fbbf24', '#fb7185', '#22d3ee', '#818cf8'],
    background: '#0f172a', text: '#e2e8f0', mutedText: '#94a3b8', border: '#1e293b', rootFrom: '#0ea5e9', rootTo: '#6366f1',
    mind: base({ name: 'night', dark: true, palette: ['#38bdf8', '#a78bfa', '#f472b6', '#34d399', '#fbbf24', '#fb7185', '#22d3ee', '#818cf8'],
      bg: '#0f172a', root: '#0ea5e9', rootText: '#0f172a', main: '#e2e8f0', mainBg: '#1e293b', sub: '#cbd5e1', subBg: '#0f172a', selected: '#38bdf8', panelBg: '#1e293b', panelBorder: '#334155' }),
  },
];

export const DEFAULT_THEME_ID: ArtifactThemeId = 'zarwa';

export function getTheme(id: string | undefined | null): ArtifactTheme {
  return ARTIFACT_THEMES.find((t) => t.id === id) ?? ARTIFACT_THEMES[0];
}

/** `#rrggbb` + alpha → rgba(), for soft row tints that html2canvas renders reliably. */
export function tint(hex: string, alpha: number): string {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}
