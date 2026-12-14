import { useWaitingCount } from '@/hooks/useWaitingCount';

const CHANGED = 'hikaya-admin-changed';

/** Call after a decision, so the count in the sidebar drops right away. */
export const hikayaChanged = () => window.dispatchEvent(new Event(CHANGED));

/** Student entries on «حكاية وطن» waiting for a decision. */
export const useHikayaWaiting = () => useWaitingCount('hikaya_entries', CHANGED);
