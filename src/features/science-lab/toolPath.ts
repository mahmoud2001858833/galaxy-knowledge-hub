import { LITERARY_SUBJECTS, LITERARY_TOOLS } from '@/features/literary-lab/registry';
import { LAB_SUBJECTS, LAB_TOOLS } from './registry';

const PATHS = new Map<string, string>([
  ...LAB_TOOLS.map((t) => [`${LAB_SUBJECTS[t.subject].title}|${t.title}`, `/science-tools/${t.id}`] as const),
  ...LITERARY_TOOLS.map((t) => [`${LITERARY_SUBJECTS[t.subject].title}|${t.title}`, `${LITERARY_SUBJECTS[t.subject].tools}/${t.id}`] as const),
]);

/** The interactive tool a growth-profile unit came from (practice rows use the tool's title as their unit), if any. */
export const toolPathForUnit = (subject: string, unit: string): string | undefined => PATHS.get(`${subject}|${unit}`);
