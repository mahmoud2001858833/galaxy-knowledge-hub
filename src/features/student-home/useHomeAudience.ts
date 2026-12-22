import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { althrowCookieStorage } from '@/integrations/supabase/althrowAuth';
import type { StudentRow } from '@/components/bridge/model';

/**
 * Who is looking at the home page.
 * - visitor: signed out → the public home.
 * - student: signed in, and not registered only as a teacher or parent → the student home.
 *   `student` is null until they register a class in the communication bridge.
 * - other: a teacher or parent, or their role could not be read → the public home without the sign-up band.
 */
export type HomeAudience =
  | { kind: 'loading' | 'visitor' | 'other' }
  | { kind: 'student'; userId: string; student: StudentRow | null };

/** True when this browser holds a session, read without waiting, so visitors never see a loading state. */
function hasStoredSession(): boolean {
  try {
    const { storageKey } = supabase.auth as unknown as { storageKey?: string };
    return !!(storageKey && althrowCookieStorage()?.getItem(storageKey));
  } catch { return false; }
}

/** The last answer, so coming back to the home page does not flash a loading state. */
let last: { uid: string; audience: HomeAudience } | null = null;

async function readAudience(uid: string): Promise<HomeAudience> {
  const [t, p, s] = await Promise.all([
    supabase.from('teachers').select('id').eq('user_id', uid).limit(1).maybeSingle(),
    supabase.from('parents').select('id').eq('user_id', uid).limit(1).maybeSingle(),
    supabase.from('students').select('*').eq('user_id', uid).limit(1).maybeSingle(),
  ]);
  if (t.error || p.error || s.error) return { kind: 'other' };
  const student = (s.data as StudentRow | null) ?? null;
  return !student && (t.data || p.data) ? { kind: 'other' } : { kind: 'student', userId: uid, student };
}

export function useHomeAudience(): HomeAudience {
  // undefined = not known yet, null = signed out
  const [uid, setUid] = useState<string | null | undefined>(() => (hasStoredSession() ? undefined : null));
  const [audience, setAudience] = useState<HomeAudience>(() => (uid === null ? { kind: 'visitor' } : last?.audience ?? { kind: 'loading' }));

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => setUid(session?.user.id ?? null));
    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (uid === undefined) return;
    if (uid === null) { last = null; setAudience({ kind: 'visitor' }); return; }
    let live = true;
    setAudience(last?.uid === uid ? last.audience : { kind: 'loading' });
    readAudience(uid).catch((): HomeAudience => ({ kind: 'other' })).then((a) => {
      if (!live) return;
      last = { uid, audience: a };
      setAudience(a);
    });
    return () => { live = false; };
  }, [uid]);

  return audience;
}
