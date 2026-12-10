import type { HomeSection } from '@/config/platformSections';

/** Two brand tokens per home section, for its gradient band (home cards and section hubs). */
export const SECTION_ACCENT: Record<HomeSection['id'], [string, string]> = {
  experiments: ['--brand-from', '--brand-to'],
  scientific: ['--brand-to', '--chart-4'],
  literary: ['--gold', '--chart-5'],
  bridge: ['--chart-5', '--gold'],
  ai: ['--chart-4', '--brand-to'],
  btec: ['--primary', '--brand-from'],
  organize: ['--brand-from', '--gold'],
};
