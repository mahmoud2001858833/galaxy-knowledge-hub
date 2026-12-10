import type { SupabaseClient } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';

/** Classes, lessons and lesson images of «مكتبة الصور التعليمية». Tables: vl_* (RLS); images live in Cloudflare R2. */
const db = supabase as unknown as SupabaseClient;

export interface VlClass { id: string; teacher_id: string; name: string; grade: string; subject: string; join_code: string; created_at: string }
export interface VlLesson { id: string; class_id: string; title: string; description: string; lesson_date: string; created_at: string }
export interface VlImage { id: string; caption: string; mimeType: string; sizeBytes: number; status: 'uploading' | 'ready'; createdAt: string; url: string | null }

const fail = (e: { message?: string } | null | undefined, fallback: string) => {
  if (e) throw new Error(e.message || fallback);
};

async function fn<T>(body: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.functions.invoke('reference-books', { body });
  const payload = data as (T & { error?: string }) | null;
  if (payload?.error) throw new Error(payload.error);
  if (error) {
    // the function returns JSON errors with non-2xx codes: surface its message
    const ctx = (error as { context?: Response }).context;
    if (ctx && typeof ctx.json === 'function') {
      try { const j = await ctx.json(); if (j?.error) throw new Error(j.error); } catch (inner) { if (inner instanceof Error && inner.message) throw inner; }
    }
    throw new Error(error.message || 'تعذّر الاتصال');
  }
  return payload as T;
}

export const vl = {
  async myUserId(): Promise<string | null> {
    const { data } = await supabase.auth.getUser();
    return data.user?.id ?? null;
  },

  /* teacher */
  async teachingClasses(uid: string) {
    const { data, error } = await db.from('vl_classes').select('*').eq('teacher_id', uid).order('created_at', { ascending: false });
    fail(error, 'تعذّر تحميل الصفوف');
    return (data ?? []) as VlClass[];
  },
  async createClass(name: string, grade: string, subject: string) {
    const { data, error } = await db.rpc('vl_create_class', { p_name: name, p_grade: grade, p_subject: subject });
    fail(error, 'تعذّر إنشاء الصف');
    return data as VlClass;
  },
  /** deletes the class with its lessons and their images in Cloudflare */
  deleteClass: (id: string) => fn({ action: 'vl-purge', classId: id }),
  async members(classId: string) {
    const { count, error } = await db.from('vl_class_members').select('student_id', { count: 'exact', head: true }).eq('class_id', classId);
    fail(error, 'تعذّر تحميل الطلاب');
    return count ?? 0;
  },

  /* student */
  async joinedClasses(uid: string) {
    const { data, error } = await db.from('vl_class_members').select('class_id, vl_classes(id, name, grade, subject, teacher_id, created_at)').eq('student_id', uid);
    fail(error, 'تعذّر تحميل صفوفك');
    return ((data ?? []) as unknown as { vl_classes: VlClass | null }[]).map((r) => r.vl_classes).filter(Boolean) as VlClass[];
  },
  async joinClass(code: string) {
    const { data, error } = await db.rpc('vl_join_class', { p_code: code });
    fail(error, 'تعذّر الانضمام');
    return (Array.isArray(data) ? data[0] : data) as Pick<VlClass, 'id' | 'name' | 'grade' | 'subject'>;
  },
  async leaveClass(classId: string, uid: string) {
    const { error } = await db.from('vl_class_members').delete().eq('class_id', classId).eq('student_id', uid);
    fail(error, 'تعذّر مغادرة الصف');
  },

  /* lessons */
  async lessons(classId: string) {
    const { data, error } = await db.from('vl_lessons').select('*').eq('class_id', classId).order('lesson_date', { ascending: false }).order('created_at', { ascending: false });
    fail(error, 'تعذّر تحميل الحصص');
    return (data ?? []) as VlLesson[];
  },
  async createLesson(classId: string, title: string, description: string, lessonDate: string) {
    const { data, error } = await db.from('vl_lessons').insert({ class_id: classId, title, description, lesson_date: lessonDate }).select('*').single();
    fail(error, 'تعذّر إنشاء الحصة');
    return data as VlLesson;
  },
  deleteLesson: (id: string) => fn({ action: 'vl-purge', lessonId: id }),

  /* images (Cloudflare R2 through the reference-books function) */
  images: (lessonId: string) => fn<{ images: VlImage[]; isTeacher: boolean }>({ action: 'vl-view', lessonId }),
  async upload(lessonId: string, file: File, caption: string, onProgress?: (p: number) => void) {
    const { imageId, uploadUrl, mimeType } = await fn<{ imageId: string; uploadUrl: string; mimeType: string }>({
      action: 'vl-upload-url', lessonId, filename: file.name, sizeBytes: file.size, caption,
    });
    try {
      await new Promise<void>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open('PUT', uploadUrl);
        xhr.setRequestHeader('Content-Type', mimeType);
        xhr.upload.onprogress = (e) => e.lengthComputable && onProgress?.(e.loaded / e.total);
        xhr.onload = () => (xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new Error(`فشل الرفع (${xhr.status})`)));
        xhr.onerror = () => reject(new Error('انقطع الاتصال أثناء الرفع'));
        xhr.send(file);
      });
    } catch (e) {
      await fn({ action: 'vl-delete', imageId }).catch(() => undefined);
      throw e;
    }
    await fn({ action: 'vl-complete', imageId });
    return imageId;
  },
  deleteImage: (imageId: string) => fn({ action: 'vl-delete', imageId }),
  async setCaption(imageId: string, caption: string) {
    const { error } = await db.from('vl_images').update({ caption }).eq('id', imageId);
    fail(error, 'تعذّر حفظ الوصف');
  },
};
