import { useWaitingCount } from '@/hooks/useWaitingCount';

const CHANGED = 'khuta-admin-changed';

/** Call after a decision, so the count in the sidebar drops right away. */
export const khutaChanged = () => window.dispatchEvent(new Event(CHANGED));

/** Initiatives + volunteer hours waiting for a decision. */
export const useKhutaWaiting = () => useWaitingCount('volunteer_initiatives,volunteer_hours', CHANGED);
