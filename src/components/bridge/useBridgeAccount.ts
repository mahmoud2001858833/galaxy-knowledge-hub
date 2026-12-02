import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import type { SupabaseClient } from '@supabase/supabase-js';
import { parseClasses, type Child, type ClassRef, type ParentRow, type StudentRow, type TeacherRow } from './model';

const db = supabase as unknown as SupabaseClient;

export interface BridgeAccount {
  userId: string;
  teacher: (TeacherRow & { classes: ClassRef[] }) | null;
  parent: ParentRow | null;
  student: StudentRow | null;
  /** Children linked to this parent by code (empty unless the user is a parent). */
  children: Child[];
  /** The child the parent space is showing; set by BridgeSpace from ?child=. */
  child: Child | null;
}

interface LegacyStudentProfile { studentName?: string; grade?: string; section?: string; schoolName?: string }

/** Student profiles used to live only in auth metadata/localStorage; move them into public.students
 * the first time we see them so class permissions can rely on a real row. */
async function adoptLegacyStudent(userId: string, meta: Record<string, unknown> | undefined): Promise<StudentRow | null> {
  let legacy = meta?.student_profile as LegacyStudentProfile | undefined;
  if (!legacy) {
    try { legacy = JSON.parse(localStorage.getItem('student_profile') || 'null') ?? undefined; } catch { legacy = undefined; }
  }
  if (!legacy?.studentName || !legacy.grade || !legacy.section || !legacy.schoolName) return null;
  const { data } = await supabase.from('students').upsert({
    user_id: userId, student_name: legacy.studentName, grade: legacy.grade, section: legacy.section, school_name: legacy.schoolName,
  }, { onConflict: 'user_id' }).select('*').maybeSingle();
  return (data as StudentRow) ?? null;
}

/** Everything the bridge knows about the signed-in user: which roles they registered and their classes.
 * `account` is undefined while loading and null when signed out. */
export function useBridgeAccount() {
  const [account, setAccount] = useState<BridgeAccount | null | undefined>(undefined);

  const load = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setAccount(null); return; }
    const [t, p, s] = await Promise.all([
      supabase.from('teachers').select('*').eq('user_id', user.id).limit(1).maybeSingle(),
      supabase.from('parents').select('*').eq('user_id', user.id).limit(1).maybeSingle(),
      supabase.from('students').select('*').eq('user_id', user.id).limit(1).maybeSingle(),
    ]);
    const student = (s.data as StudentRow | null) ?? (await adoptLegacyStudent(user.id, user.user_metadata).catch(() => null));
    const children = p.data ? (((await db.rpc('my_children')).data ?? []) as Child[]) : [];
    setAccount({
      userId: user.id,
      teacher: t.data ? { ...(t.data as TeacherRow), classes: parseClasses(t.data.grades_sections) } : null,
      parent: (p.data as ParentRow | null) ?? null,
      student,
      children,
      child: children[0] ?? null,
    });
  }, []);

  useEffect(() => { void load().catch(() => setAccount(null)); }, [load]);

  return { account, reload: load };
}
