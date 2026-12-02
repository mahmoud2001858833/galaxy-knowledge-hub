import { GRADES, SECTIONS } from '@/data/schoolsAndGrades';

/** جسر التواصل — shared shapes and helpers. A "class" is always school + grade + section, matching
 * what teachers, parents and students registered with (src/data/schoolsAndGrades.ts). */

export type BridgeRole = 'teacher' | 'parent' | 'student';

export interface ClassRef { grade: string; section: string }

export interface TeacherRow {
  id: string; user_id: string; teacher_name: string; school_name: string; subject_taught: string;
  homeroom_class: string; grades_sections: unknown;
}
export interface ParentRow { id: string; user_id: string; parent_name: string; student_name: string; grade: string; section: string; school_name: string; weekly_email?: boolean }

/** A child linked to the signed-in parent by the child's code (my_children()). The class is null until the child registers one. */
export interface Child { student_user_id: string; name: string; grade: string | null; section: string | null; school_name: string | null; linked_at: string }
export interface StudentRow { id: string; user_id: string; student_name: string; grade: string; section: string; school_name: string }

export interface Assignment {
  id: string; teacher_id: string; assignment_name: string; description: string; grade: string; section: string;
  school_name: string; image_url: string | null; due_date: string | null; link_url: string | null; kind: string; created_at: string;
}
export interface Note {
  id: string; teacher_id: string; teacher_name: string; student_name: string; parent_name: string; class_section: string;
  school_name: string; description: string; kind: string; student_user_id: string | null; created_at: string;
}
export interface ChatMessage {
  id: string; user_id: string | null; username: string; user_type: string; message_text: string; image_url: string | null;
  grade: string; section: string; school_name: string; created_at: string;
}

export const ROLE_LABEL: Record<BridgeRole, string> = { teacher: 'المعلم', parent: 'ولي الأمر', student: 'الطالب' };
export const ROLE_HOME: Record<BridgeRole, string> = { teacher: '/teacher-dashboard', parent: '/parent-dashboard', student: '/student-dashboard' };
export const ROLE_JOIN: Record<BridgeRole, string> = { teacher: '/teacher-registration', parent: '/parent-registration', student: '/student-registration' };

export const ASSIGNMENT_KINDS = [
  { id: 'homework', label: 'واجب' },
  { id: 'exam', label: 'امتحان' },
  { id: 'worksheet', label: 'ورقة عمل' },
  { id: 'project', label: 'مشروع' },
  { id: 'announcement', label: 'إعلان' },
] as const;
export const kindLabel = (k: string) => ASSIGNMENT_KINDS.find((x) => x.id === k)?.label ?? 'واجب';

export const NOTE_KINDS = [
  { id: 'positive', label: 'إشادة', tone: 'text-success bg-success/10 border-success/30' },
  { id: 'general', label: 'ملاحظة', tone: 'text-primary bg-primary/10 border-primary/30' },
  { id: 'concern', label: 'تنبيه', tone: 'text-warning bg-warning/10 border-warning/30' },
] as const;
export const noteKind = (k: string) => NOTE_KINDS.find((x) => x.id === k) ?? NOTE_KINDS[1];

export const classKey = (c: ClassRef) => `${c.grade}|${c.section}`;
export const classLabel = (c: ClassRef) => `${c.grade} (${c.section})`;
/** class_notes.class_section stores the class as one string */
export const classString = (c: ClassRef) => `${c.grade}${c.section}`;

const GRADES_BY_LENGTH = [...GRADES].sort((a, b) => b.length - a.length);

/** "العاشرأ" → { grade: "العاشر", section: "أ" }; unknown strings are dropped. */
export function parseClass(raw: string): ClassRef | null {
  const str = String(raw).trim();
  const grade = GRADES_BY_LENGTH.find((g) => str.startsWith(g) && SECTIONS.includes(str.slice(g.length).trim()));
  return grade ? { grade, section: str.slice(grade.length).trim() } : null;
}

export function parseClasses(raw: unknown): ClassRef[] {
  const out: ClassRef[] = [];
  for (const s of Array.isArray(raw) ? raw : []) {
    const c = parseClass(String(s));
    if (c && !out.some((o) => classKey(o) === classKey(c))) out.push(c);
  }
  return out;
}

const DAY = 86_400_000;
const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

/** days from today until a yyyy-mm-dd due date (negative = overdue) */
export function daysUntil(due: string | null): number | null {
  if (!due) return null;
  const [y, m, d] = due.split('-').map(Number);
  return Math.round((startOfDay(new Date(y, m - 1, d)) - startOfDay(new Date())) / DAY);
}

export function dueText(due: string | null): string {
  const n = daysUntil(due);
  if (n === null) return 'بدون موعد';
  if (n < 0) return n === -1 ? 'انتهى أمس' : `انتهى قبل ${-n} أيام`;
  if (n === 0) return 'آخر موعد اليوم';
  if (n === 1) return 'آخر موعد غداً';
  return `باقي ${n} أيام`;
}

export const fmtDate = (iso: string) => new Date(iso).toLocaleDateString('ar-JO', { day: 'numeric', month: 'long' });
export const fmtTime = (iso: string) => new Date(iso).toLocaleTimeString('ar-JO', { hour: 'numeric', minute: '2-digit' });

export function relTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const min = Math.round(diff / 60_000);
  if (min < 1) return 'الآن';
  if (min < 60) return `قبل ${min} د`;
  const h = Math.round(min / 60);
  if (h < 24) return `قبل ${h} س`;
  const d = Math.round(h / 24);
  return d < 7 ? `قبل ${d} أيام` : fmtDate(iso);
}

/** links in free text (assignment descriptions often carry the online exam link) */
export function splitLinks(text: string): { text: string; href?: string }[] {
  const parts: { text: string; href?: string }[] = [];
  const re = /(https?:\/\/[^\s]+)/g;
  let last = 0;
  for (const m of text.matchAll(re)) {
    if (m.index! > last) parts.push({ text: text.slice(last, m.index) });
    parts.push({ text: m[0], href: m[0] });
    last = m.index! + m[0].length;
  }
  if (last < text.length) parts.push({ text: text.slice(last) });
  return parts;
}

/** One teacher post sent to several classes is stored as one row per class; show it once. */
export interface AssignmentGroup { key: string; rows: Assignment[]; head: Assignment; classes: ClassRef[] }

export function groupAssignments(rows: Assignment[]): AssignmentGroup[] {
  const groups = new Map<string, AssignmentGroup>();
  for (const r of rows) {
    const key = [r.teacher_id, r.assignment_name, r.description, r.due_date ?? '', r.created_at.slice(0, 16)].join('¦');
    const g = groups.get(key);
    if (g) { g.rows.push(r); g.classes.push({ grade: r.grade, section: r.section }); }
    else groups.set(key, { key, rows: [r], head: r, classes: [{ grade: r.grade, section: r.section }] });
  }
  return [...groups.values()];
}

export function dueTone(due: string | null) {
  const n = daysUntil(due);
  if (n === null) return 'border-border bg-muted/40 text-muted-foreground';
  if (n < 0) return 'border-destructive/30 bg-destructive/10 text-destructive';
  if (n <= 1) return 'border-warning/30 bg-warning/10 text-warning';
  return 'border-success/30 bg-success/10 text-success';
}

// ---------- Phase 3: links, private messages, homework status, weekly reports ----------
export interface LinkedParent { parent_user_id: string; name: string; linked_at: string }
export interface LinkCode { code: string; expires_at: string }

export interface ChildTeacher { teacher_id: string; teacher_user_id: string; teacher_name: string; subject: string; homeroom: boolean }
export interface ClassParent { parent_user_id: string; parent_name: string; student_user_id: string; student_name: string; grade: string; section: string }

export interface Conversation {
  id: string; my_role: 'teacher' | 'parent'; other_user_id: string; other_name: string; other_subject: string | null;
  student_user_id: string; student_name: string; last_message_at: string | null; last_body: string | null; last_sender: string | null; unread: number;
}
export interface DirectMessage { id: number; conversation_id: string; sender_id: string; body: string; image_url: string | null; created_at: string; read_at: string | null }

export interface AssignmentCounts { assignment_id: string; class_size: number; done: number; confirmed: number }
export interface RosterRow { student_user_id: string; student_name: string; done_at: string | null; confirmed_at: string | null }
export interface AssignmentState { done_at: string; confirmed_at: string | null }
/** Kinds a student can mark as done (exams and announcements are not handed in here). */
export const TRACKED_KINDS = new Set(['homework', 'worksheet', 'project']);

export interface WeeklyData {
  name: string; from: string; to: string; activities: number; active_days: number; minutes: number; graded: number;
  acc: number | null; prev_acc: number | null; prev_activities: number;
  subjects: { subject: string; n: number; g: number; acc: number | null }[];
  exams: { title: string; pct: number | null }[];
  assignments: { due: number; done: number } | null;
  notes: { kind: string; teacher: string; text: string }[];
  alerts: { kind: string; severity: string; details: Record<string, unknown> }[];
}
export interface WeeklyReport { id: number; student_user_id: string; week_start: string; week_end: string; data: WeeklyData; created_at: string; emailed_at: string | null }

export const LINK_ERRORS: Record<string, string> = {
  invalid: 'الرمز غير صحيح أو انتهت صلاحيته. اطلب من ابنك رمزاً جديداً.',
  rate_limited: 'محاولات كثيرة. انتظر ساعة ثم أعد المحاولة.',
  self: 'هذا رمز حسابك أنت. أدخله من حساب ولي الأمر.',
  too_many: 'وصلت للحد الأعلى من الأبناء المرتبطين.',
};
