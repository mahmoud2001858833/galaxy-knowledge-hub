import { supabase } from '@/integrations/supabase/client';
import type { BridgeAccount } from './useBridgeAccount';
import { classString, type Assignment, type BridgeRole, type ChatMessage, type ClassRef, type Note, type StudentRow } from './model';

const fail = (e: { message: string } | null) => { if (e) throw new Error(e.message); };

export async function uploadImage(file: File, folder: string): Promise<string> {
  if (!file.type.startsWith('image/')) throw new Error('ارفع صورة فقط');
  if (file.size > 8 * 1024 * 1024) throw new Error('الصورة أكبر من 8 ميغابايت');
  const ext = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg';
  const path = `${folder}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from('project-images').upload(path, file, { contentType: file.type });
  fail(error);
  return supabase.storage.from('project-images').getPublicUrl(path).data.publicUrl;
}

/** the class a parent or student belongs to */
export function ownClass(role: BridgeRole, a: BridgeAccount): (ClassRef & { school: string }) | null {
  const row = role === 'parent' ? a.parent : role === 'student' ? a.student : null;
  return row ? { grade: row.grade, section: row.section, school: row.school_name } : null;
}

// ---------- assignments ----------
export async function listAssignments(role: BridgeRole, a: BridgeAccount): Promise<Assignment[]> {
  let q = supabase.from('class_assignments').select('*').order('created_at', { ascending: false }).limit(300);
  if (role === 'teacher') q = q.eq('teacher_id', a.teacher!.id);
  else {
    const c = ownClass(role, a)!;
    q = q.eq('grade', c.grade).eq('section', c.section).eq('school_name', c.school);
  }
  const { data, error } = await q;
  fail(error);
  return (data ?? []) as Assignment[];
}

export interface NewAssignment {
  title: string; kind: string; description: string; due_date: string | null; link_url: string | null; image?: File | null; classes: ClassRef[];
}

export async function createAssignment(a: BridgeAccount, n: NewAssignment) {
  const t = a.teacher!;
  const image_url = n.image ? await uploadImage(n.image, 'bridge/assignments') : null;
  const { error } = await supabase.from('class_assignments').insert(n.classes.map((c) => ({
    teacher_id: t.id, school_name: t.school_name, grade: c.grade, section: c.section,
    assignment_name: n.title.trim().slice(0, 200), kind: n.kind, description: n.description.trim(),
    due_date: n.due_date || null, link_url: n.link_url?.trim() || null, image_url,
  })));
  fail(error);
}

export async function deleteAssignments(ids: string[]) {
  const { error } = await supabase.from('class_assignments').delete().in('id', ids);
  fail(error);
}

// ---------- notes ----------
export async function listNotes(role: BridgeRole, a: BridgeAccount): Promise<Note[]> {
  let q = supabase.from('class_notes').select('*').order('created_at', { ascending: false }).limit(300);
  if (role === 'teacher') q = q.eq('teacher_id', a.teacher!.id);
  else if (role === 'parent') q = q.eq('student_name', a.parent!.student_name).eq('school_name', a.parent!.school_name);
  else q = q.eq('student_user_id', a.userId);
  const { data, error } = await q;
  fail(error);
  return (data ?? []) as Note[];
}

export async function createNote(a: BridgeAccount, n: { cls: ClassRef; student_name: string; student_user_id: string | null; parent_name: string; kind: string; description: string }) {
  const t = a.teacher!;
  const { error } = await supabase.from('class_notes').insert({
    teacher_id: t.id, teacher_name: t.teacher_name, school_name: t.school_name, class_section: classString(n.cls),
    student_name: n.student_name.trim(), student_user_id: n.student_user_id, parent_name: n.parent_name.trim() || '—',
    kind: n.kind, description: n.description.trim(),
  });
  fail(error);
}

export async function deleteNote(id: string) {
  const { error } = await supabase.from('class_notes').delete().eq('id', id);
  fail(error);
}

// ---------- roster ----------
export async function listRoster(a: BridgeAccount): Promise<StudentRow[]> {
  const t = a.teacher!;
  const { data, error } = await supabase.from('students').select('*').eq('school_name', t.school_name).order('student_name').limit(1000);
  fail(error);
  const keys = new Set(t.classes.map((c) => classString(c)));
  return ((data ?? []) as StudentRow[]).filter((s) => keys.has(classString(s)));
}

// ---------- chat ----------
export async function listMessages(cls: ClassRef, school: string): Promise<ChatMessage[]> {
  const { data, error } = await supabase.from('class_chat_messages').select('*')
    .eq('school_name', school).eq('grade', cls.grade).eq('section', cls.section)
    .order('created_at', { ascending: false }).limit(200);
  fail(error);
  return ((data ?? []) as ChatMessage[]).reverse();
}

export async function sendMessage(m: { cls: ClassRef; school: string; userId: string; username: string; role: BridgeRole; text: string; image?: File | null }) {
  const image_url = m.image ? await uploadImage(m.image, 'bridge/chat') : null;
  const { data, error } = await supabase.from('class_chat_messages').insert({
    grade: m.cls.grade, section: m.cls.section, school_name: m.school, user_id: m.userId, username: m.username,
    user_type: m.role, message_text: m.text.trim(), image_url,
  }).select('*').single();
  fail(error);
  return data as ChatMessage;
}

export async function deleteMessage(id: string) {
  const { error } = await supabase.from('class_chat_messages').delete().eq('id', id);
  fail(error);
}
