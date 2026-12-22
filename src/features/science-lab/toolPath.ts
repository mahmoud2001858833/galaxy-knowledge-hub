import { LITERARY_SUBJECTS, LITERARY_TOOLS } from '@/features/literary-lab/registry';
import { BTEC_TOOL_LIST, BTEC_TRACKS, btecToolPath } from '@/features/btec-lab/catalog';
import { LAB_SUBJECTS, LAB_TOOLS } from './registry';

const PATHS = new Map<string, string>([
  ...LAB_TOOLS.map((t) => [`${LAB_SUBJECTS[t.subject].title}|${t.title}`, `/science-tools/${t.id}`] as const),
  ...LITERARY_TOOLS.map((t) => [`${LITERARY_SUBJECTS[t.subject].title}|${t.title}`, `${LITERARY_SUBJECTS[t.subject].tools}/${t.id}`] as const),
  ...BTEC_TOOL_LIST.map((t) => [`${BTEC_TRACKS[t.track].title}|${t.title}`, btecToolPath(t)] as const),
]);

/** The interactive tool a growth-profile unit came from (practice rows use the tool's title as their unit), if any. */
export const toolPathForUnit = (subject: string, unit: string): string | undefined => PATHS.get(`${subject}|${unit}`);
