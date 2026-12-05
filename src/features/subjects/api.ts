import type { SupabaseClient } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';

/** فهرس وحدات الكتب (curriculum_units): مستخرج من فهرس كل كتاب، لكل المواد. القراءة للكل، الكتابة للأدمن. */
const db = supabase as unknown as SupabaseClient;

export interface CurriculumLesson { no: number | null; title: string; page: number | null }
export interface CurriculumUnit {
  id: string;
  book_id: string | null;
  subject: string;
  grade: number;
  semester: number | null;
  unit_no: number | null;
  unit_title: string;
  lessons: CurriculumLesson[];
  page_start: number | null;
  page_end: number | null;
}

/** وحدات مادة لصف. إذا الجدول لسا مش موجود أو صار خطأ بنرجع قائمة فاضية، والصفحة بتستعمل وحدات خريطة التجارب. */
export async function fetchUnits(subject: string, grade: number): Promise<CurriculumUnit[]> {
  const { data, error } = await db
    .from('curriculum_units')
    .select('id,book_id,subject,grade,semester,unit_no,unit_title,lessons,page_start,page_end')
    .eq('subject', subject)
    .eq('grade', grade)
    .order('semester', { nullsFirst: false })
    .order('unit_no', { nullsFirst: false })
    .order('page_start', { nullsFirst: false });
  if (error) return [];
  return ((data ?? []) as CurriculumUnit[]).map((u) => ({ ...u, lessons: Array.isArray(u.lessons) ? u.lessons : [] }));
}
