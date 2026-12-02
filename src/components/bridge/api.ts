import type { SupabaseClient } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import type { BridgeAccount } from './useBridgeAccount';
import {
  classString, type Assignment, type AssignmentCounts, type AssignmentState, type BridgeRole, type ChatMessage, type ChildTeacher, type ClassParent,
  type ClassRef, type Conversation, type DirectMessage, type LinkCode, type LinkedParent, type Note, type RosterRow, type StudentRow, type WeeklyReport,
} from './model';

/** Tables and functions added after the generated types (Phase 3). */
const db = supabase as unknown as SupabaseClient;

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

/** The class of the student, or of the child a parent is looking at (null until that child registers a class). */
export function ownClass(role: BridgeRole, a: BridgeAccount): (ClassRef & { school: string }) | null {
  if (role === 'student') return a.student ? { grade: a.student.grade, section: a.student.section, school: a.student.school_name } : null;
  const c = role === 'parent' ? a.child : null;
  return c?.grade && c.section && c.school_name ? { grade: c.grade, section: c.section, school: c.school_name } : null;
}

// ---------- assignments ----------
export async function listAssignments(role: BridgeRole, a: BridgeAccount): Promise<Assignment[]> {
  let q = supabase.from('class_assignments').select('*').order('created_at', { ascending: false }).limit(300);
  if (role === 'teacher') q = q.eq('teacher_id', a.teacher!.id);
  else {
    const c = ownClass(role, a);
    if (!c) return [];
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
  else if (role === 'parent') {
    if (!a.child) return [];
    q = q.eq('student_user_id', a.child.student_user_id);
  }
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

// ---------- parent links ----------
export async function createLinkCode(): Promise<LinkCode> {
  const { data, error } = await db.rpc('create_parent_link_code');
  fail(error);
  return data as LinkCode;
}

export async function myParents(): Promise<{ parents: LinkedParent[]; code: LinkCode | null }> {
  const { data, error } = await db.rpc('my_parents');
  fail(error);
  return data as { parents: LinkedParent[]; code: LinkCode | null };
}

/** Either side removes a link: the student passes the parent, the parent passes the child. */
export async function unlink(parentId: string, studentId: string) {
  const { error } = await db.from('parent_links').delete().eq('parent_user_id', parentId).eq('student_user_id', studentId);
  fail(error);
}

export type RedeemResult = { ok: true; student_user_id: string; name: string } | { ok: false; reason: string };
export async function redeemLinkCode(code: string, parentName?: string): Promise<RedeemResult> {
  const { data, error } = await db.rpc('redeem_parent_link_code', { p_code: code, p_parent_name: parentName ?? null });
  fail(error);
  return data as RedeemResult;
}

export async function setWeeklyEmail(userId: string, on: boolean) {
  const { error } = await db.from('parents').update({ weekly_email: on }).eq('user_id', userId);
  fail(error);
}

export async function childTeachers(studentId: string): Promise<ChildTeacher[]> {
  const { data, error } = await db.rpc('child_teachers', { p_student: studentId });
  fail(error);
  return (data ?? []) as ChildTeacher[];
}

export async function classParents(): Promise<ClassParent[]> {
  const { data, error } = await db.rpc('class_parents');
  fail(error);
  return (data ?? []) as ClassParent[];
}

// ---------- private teacher ↔ parent messages ----------
export async function listConversations(): Promise<Conversation[]> {
  const { data, error } = await db.rpc('my_conversations');
  fail(error);
  return (data ?? []) as Conversation[];
}

/** Opens (or finds) the conversation about a child with a teacher (from a parent) or a parent (from a teacher). */
export async function openConversation(studentId: string, otherUserId: string): Promise<string> {
  const { data, error } = await db.rpc('open_conversation', { p_student: studentId, p_other: otherUserId });
  fail(error);
  return data as string;
}

export async function listDirectMessages(conversationId: string): Promise<DirectMessage[]> {
  const { data, error } = await db.from('bridge_messages').select('*').eq('conversation_id', conversationId)
    .order('created_at', { ascending: false }).limit(300);
  fail(error);
  return ((data ?? []) as DirectMessage[]).reverse();
}

export async function sendDirectMessage(conversationId: string, senderId: string, body: string, image?: File | null): Promise<DirectMessage> {
  const image_url = image ? await uploadImage(image, 'bridge/dm') : null;
  const { data, error } = await db.from('bridge_messages')
    .insert({ conversation_id: conversationId, sender_id: senderId, body: body.trim(), image_url }).select('*').single();
  fail(error);
  return data as DirectMessage;
}

export async function deleteDirectMessage(id: number) {
  const { error } = await db.from('bridge_messages').delete().eq('id', id);
  fail(error);
}

export async function markConversationRead(conversationId: string) {
  const { error } = await db.rpc('mark_conversation_read', { p_conv: conversationId });
  fail(error);
}

// ---------- homework status ----------
/** One student's done / confirmed state for these assignments. */
export async function assignmentStates(studentId: string, ids: string[]): Promise<Map<string, AssignmentState>> {
  if (!ids.length) return new Map();
  const { data, error } = await db.from('assignment_status').select('assignment_id, done_at, confirmed_at')
    .eq('student_user_id', studentId).in('assignment_id', ids);
  fail(error);
  return new Map(((data ?? []) as (AssignmentState & { assignment_id: string })[]).map((r) => [r.assignment_id, r]));
}

export async function markDone(assignmentId: string, studentId: string, done: boolean) {
  const { error } = done
    ? await db.from('assignment_status').insert({ assignment_id: assignmentId, student_user_id: studentId })
    : await db.from('assignment_status').delete().eq('assignment_id', assignmentId).eq('student_user_id', studentId);
  fail(error);
}

export async function assignmentCounts(ids: string[]): Promise<Map<string, AssignmentCounts>> {
  if (!ids.length) return new Map();
  const { data, error } = await db.rpc('assignment_counts', { p_ids: ids });
  fail(error);
  return new Map(((data ?? []) as AssignmentCounts[]).map((r) => [r.assignment_id, r]));
}

export async function assignmentRoster(id: string): Promise<RosterRow[]> {
  const { data, error } = await db.rpc('assignment_roster', { p_assignment: id });
  fail(error);
  return (data ?? []) as RosterRow[];
}

export async function confirmAssignment(id: string, studentId: string, confirmed: boolean) {
  const { error } = await db.rpc('confirm_assignment', { p_assignment: id, p_student: studentId, p_confirmed: confirmed });
  fail(error);
}

// ---------- weekly reports ----------
export async function listReports(studentId: string): Promise<WeeklyReport[]> {
  const { data, error } = await db.from('weekly_reports').select('*').eq('student_user_id', studentId)
    .order('week_start', { ascending: false }).limit(12);
  fail(error);
  return (data ?? []) as WeeklyReport[];
}
