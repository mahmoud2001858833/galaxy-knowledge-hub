import {
  AlignmentType, BorderStyle, Document, Footer, ImageRun, Packer, PageBreak, PageNumber, Paragraph, ShadingType,
  Table, TableCell, TableRow, TextRun, WidthType, type IParagraphOptions,
} from 'docx';
import { cleanScientificText } from '@/lib/text/cleanScientificText';
import type { ExamQuestion, GeneratedExam, QType } from './types';
import { LETTERS, QTYPE_LABEL } from './types';
import { buildSpecTable, LEVEL_AR, LEVELS, pct } from './specTable';

// An editable Word copy of the same paper pdfExport.ts prints: official Jordanian header, numbered
// sections by question type, answer spaces, and a separate answer key. Real .docx (not HTML-as-doc)
// so teachers can edit it in Word / Google Docs and it stays right-to-left.

const NAVY = '0F2A4A';
const ACCENT = '0E7490';
const MUTED = '5B6676';
const FONT = { ascii: 'Arial', hAnsi: 'Arial', cs: 'Arial' };
const ORDINALS = ['أولاً', 'ثانياً', 'ثالثاً', 'رابعاً', 'خامساً'];
const NO_BORDER = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' };
const NO_BORDERS = { top: NO_BORDER, bottom: NO_BORDER, left: NO_BORDER, right: NO_BORDER, insideHorizontal: NO_BORDER, insideVertical: NO_BORDER };

export type WordMode = 'student' | 'key' | 'both';

const run = (text: string, o: { bold?: boolean; size?: number; color?: string } = {}) =>
  new TextRun({
    text: cleanScientificText(text), font: FONT, rightToLeft: true, language: { bidirectional: 'ar-JO' },
    bold: o.bold, boldComplexScript: o.bold, size: o.size ?? 24, sizeComplexScript: o.size ?? 24, color: o.color,
  });

// explicit RIGHT (a page side), not START: some viewers ignore bidi when resolving START
const para = (children: (TextRun | ImageRun | PageBreak)[], o: Partial<IParagraphOptions> = {}) =>
  new Paragraph({ bidirectional: true, alignment: AlignmentType.RIGHT, spacing: { after: 80, line: 320 }, ...o, children });

const dotted = () => para([run('')], { border: { bottom: { style: BorderStyle.DOTTED, size: 6, color: '8A97A8', space: 1 } }, spacing: { after: 160 } });

function groupByType(qs: ExamQuestion[]): [QType, ExamQuestion[]][] {
  const order: QType[] = ['multiple_choice', 'true_false', 'fill_blank', 'short_answer', 'essay'];
  return order.map((t) => [t, qs.filter((q) => q.type === t)] as [QType, ExamQuestion[]]).filter(([, a]) => a.length);
}

function cell(children: Paragraph[], opts: { width: number; shade?: string } = { width: 33 }) {
  return new TableCell({
    children, width: { size: opts.width, type: WidthType.PERCENTAGE },
    ...(opts.shade ? { shading: { type: ShadingType.CLEAR, fill: opts.shade, color: 'auto' } } : {}),
  });
}

function header(exam: GeneratedExam, mode: 'student' | 'key'): (Paragraph | Table)[] {
  const m = exam.meta, h = m.header;
  const title = `${exam.title}${mode === 'key' ? ' — نموذج الإجابة' : ''}`;
  const out: (Paragraph | Table)[] = [];
  if (h?.style === 'jordan') {
    const right = [
      'المملكة الأردنية الهاشمية', 'وزارة التربية والتعليم',
      h.directorate ? `مديرية التربية والتعليم ${/^(ل|لل)/.test(h.directorate) ? '' : 'ل'}${h.directorate}` : '',
      m.schoolName ? `${/مدرسة|ثانوية|أساسية/.test(m.schoolName) ? '' : 'مدرسة '}${m.schoolName}` : '',
    ].filter(Boolean);
    const gradeSection = [m.grade, h.section ? `الشعبة (${h.section})` : ''].filter(Boolean).join(' / ');
    const left = [
      m.subject && `المادة: ${m.subject}`, gradeSection && `الصف: ${gradeSection}`,
      m.durationMinutes && `الزمن: ${m.durationMinutes} دقيقة`, h.examDate && `التاريخ: ${h.examDate}`, m.teacherName && `المعلم: ${m.teacherName}`,
    ].filter(Boolean) as string[];
    // cells in page order (left first) rather than an RTL table, so every viewer puts the ministry block on the right
    out.push(new Table({
      borders: NO_BORDERS, width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [new TableRow({ children: [
        cell(left.map((t) => para([run(t, { size: 22 })], { spacing: { after: 20 } })), { width: 50 }),
        cell(right.map((t) => para([run(t, { bold: true, color: NAVY, size: 24 })], { spacing: { after: 20 } })), { width: 50 }),
      ] })],
    }));
    const examLine = [h.examName, h.semester ? `الفصل الدراسي ${h.semester}` : '', h.academicYear ? `العام الدراسي ${h.academicYear}` : ''].filter(Boolean).join(' — ');
    out.push(para([], { border: { bottom: { style: BorderStyle.SINGLE, size: 12, color: NAVY, space: 1 } }, spacing: { after: 120 } }));
    if (examLine) out.push(para([run(examLine, { color: MUTED, size: 22 })], { alignment: AlignmentType.CENTER, spacing: { after: 40 } }));
  } else if (m.schoolName) {
    out.push(para([run(m.schoolName, { color: MUTED, size: 24 })], { alignment: AlignmentType.CENTER }));
  }
  out.push(para([run(title, { bold: true, size: 36, color: NAVY })], { alignment: AlignmentType.CENTER, spacing: { after: 160 } }));
  if (mode === 'student') {
    const marks = h?.totalMarks && h.totalMarks > 0 ? h.totalMarks : exam.questions.length;
    out.push(para([run('اسم الطالب: ...........................................    رقم الجلوس: ...............    ', { size: 22 }), run(`العلامة:  ……  / ${marks}`, { bold: true, size: 22, color: NAVY })], { spacing: { after: 240 } }));
  }
  return out;
}

function sectionTitle(type: QType, count: number, idx: number) {
  return para(
    [run(`${ORDINALS[idx] ?? ''}: ${QTYPE_LABEL[type]}`, { bold: true, size: 28, color: NAVY }), run(`   (${count} ${count === 1 ? 'سؤال' : 'أسئلة'})`, { size: 20, color: MUTED })],
    { keepNext: true, spacing: { before: 200, after: 120 }, border: { bottom: { style: BorderStyle.SINGLE, size: 8, color: ACCENT, space: 2 } } },
  );
}

function tableFor(q: ExamQuestion): Table | null {
  const t = q.table;
  if (!t?.headers?.length) return null;
  const w = Math.floor(100 / t.headers.length);
  return new Table({
    visuallyRightToLeft: true, width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({ tableHeader: true, children: t.headers.map((hd) => cell([para([run(hd, { bold: true, color: 'FFFFFF', size: 22 })], { alignment: AlignmentType.CENTER })], { width: w, shade: NAVY })) }),
      ...t.rows.map((r, i) => new TableRow({ children: r.map((c) => cell([para([run(c, { size: 22 })], { alignment: AlignmentType.CENTER })], { width: w, shade: i % 2 ? 'F4F7FB' : undefined })) })),
    ],
  });
}

async function figureFor(q: ExamQuestion): Promise<Paragraph | null> {
  const f = q.figure;
  if (!f?.dataUrl || !f.width || !f.height) return null;
  try {
    const bytes = await (await fetch(f.dataUrl)).arrayBuffer();
    const scale = Math.min(420 / f.width, 240 / f.height, 1);
    const type = f.dataUrl.startsWith('data:image/png') ? 'png' : 'jpg';
    return para([new ImageRun({ type, data: bytes, transformation: { width: Math.round(f.width * scale), height: Math.round(f.height * scale) } })], { alignment: AlignmentType.CENTER });
  } catch {
    return null;
  }
}

async function studentBody(exam: GeneratedExam): Promise<(Paragraph | Table)[]> {
  const out: (Paragraph | Table)[] = header(exam, 'student');
  let n = 0;
  const groups = groupByType(exam.questions);
  for (let si = 0; si < groups.length; si++) {
    const [type, qs] = groups[si];
    out.push(sectionTitle(type, qs.length, si));
    for (const q of qs) {
      n++;
      out.push(para([run(`${n}. `, { bold: true, color: NAVY }), run(q.question, { bold: true })], { keepNext: true, spacing: { before: 120, after: 80 } }));
      const t = tableFor(q);
      if (t) out.push(t);
      const fig = await figureFor(q);
      if (fig) out.push(fig);
      if (q.type === 'multiple_choice' && q.options) {
        q.options.forEach((o, i) => out.push(para([run(`${LETTERS[i]})  ${o}`)], { indent: { start: 360 }, spacing: { after: 40 } })));
      } else if (q.type === 'true_false') {
        out.push(para([run('(   ) صح          (   ) خطأ')], { indent: { start: 360 } }));
      } else if (q.type === 'short_answer') {
        out.push(dotted(), dotted());
      } else if (q.type === 'essay') {
        for (let i = 0; i < 5; i++) out.push(dotted());
      }
    }
  }
  return out;
}

function keyBody(exam: GeneratedExam): (Paragraph | Table)[] {
  const out: (Paragraph | Table)[] = header(exam, 'key');
  let n = 0;
  groupByType(exam.questions).forEach(([type, qs], si) => {
    out.push(sectionTitle(type, qs.length, si));
    for (const q of qs) {
      n++;
      let ans = q.answer;
      if (q.type === 'multiple_choice' && q.options) {
        const i = q.options.indexOf(q.answer);
        if (i >= 0) ans = `${LETTERS[i]}) ${q.answer}`;
      }
      out.push(para([run(`${n}. `, { bold: true, color: ACCENT }), run(ans, { bold: true })], { spacing: { before: 80, after: 20 } }));
      if (q.explanation) out.push(para([run(q.explanation, { size: 22 })], { indent: { start: 360 }, spacing: { after: 20 } }));
      const src = [q.location && `المصدر: ${q.location}`, q.evidence && `«${q.evidence}»`].filter(Boolean).join(' — ');
      if (src) out.push(para([run(src, { size: 18, color: MUTED })], { indent: { start: 360 } }));
    }
  });
  return [...out, ...specTable(exam)];
}

/** جدول المواصفات المحقَّق (الوحدات × مستويات المعرفة) في نسخة المعلم. */
function specTable(exam: GeneratedExam): (Paragraph | Table)[] {
  if (!exam.meta.levels && !exam.questions.some((q) => q.level)) return [];
  const t = buildSpecTable(exam.questions, exam.meta.levels);
  const heads = ['الوحدة', ...LEVELS.map((l) => LEVEL_AR[l]), ...(t.hasUnclassified ? ['غير مصنّف'] : []), 'المجموع', 'النسبة'];
  const w = Math.floor(100 / heads.length);
  const c = (text: string, o: { bold?: boolean; shade?: string; color?: string; right?: boolean } = {}) =>
    cell([para([run(text, { size: 20, bold: o.bold, color: o.color })], { alignment: o.right ? AlignmentType.RIGHT : AlignmentType.CENTER, spacing: { after: 0 } })], { width: w, shade: o.shade });
  const n = (x: number) => (x ? String(x) : '–');
  const rows = [
    new TableRow({ tableHeader: true, children: heads.map((h) => c(h, { bold: true, color: 'FFFFFF', shade: NAVY })) }),
    ...t.rows.map((r) => new TableRow({ children: [
      c(r.unit, { right: true }), ...LEVELS.map((l) => c(n(r.cells[l]))), ...(t.hasUnclassified ? [c(n(r.cells.none))] : []), c(String(r.total), { bold: true }), c(pct(r.share)),
    ] })),
    new TableRow({ children: [
      c('المجموع', { bold: true, shade: 'EEF3F8', right: true }), ...LEVELS.map((l) => c(n(t.totals[l]), { bold: true, shade: 'EEF3F8' })),
      ...(t.hasUnclassified ? [c(n(t.totals.none), { bold: true, shade: 'EEF3F8' })] : []), c(String(t.total), { bold: true, shade: 'EEF3F8' }), c('100%', { bold: true, shade: 'EEF3F8' }),
    ] }),
    new TableRow({ children: [
      c(exam.meta.levels ? 'المحققة / المخطط لها' : 'النسبة المحققة', { color: MUTED, right: true }),
      ...LEVELS.map((l) => c(`${pct(t.levelShare[l].actual)}${t.levelShare[l].planned !== null ? ` / ${pct(t.levelShare[l].planned!)}` : ''}`, { color: MUTED })),
      ...(t.hasUnclassified ? [c('')] : []), c(''), c(''),
    ] }),
  ];
  return [
    para([new PageBreak()]),
    para([run('جدول المواصفات', { bold: true, size: 30, color: NAVY })], { spacing: { after: 160 } }),
    new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, visuallyRightToLeft: true, rows }),
  ];
}

export async function buildExamDocx(exam: GeneratedExam, mode: WordMode): Promise<Blob> {
  const footer = new Footer({
    children: [para([run(`${exam.title}  ·  صفحة `, { size: 18, color: MUTED }), new TextRun({ children: [PageNumber.CURRENT], size: 18, color: MUTED }), run('  ·  منصة ذروة العلم', { size: 18, color: MUTED })], { alignment: AlignmentType.CENTER })],
  });
  const page = { margin: { top: 900, bottom: 900, left: 900, right: 900 } };
  const sections = [];
  if (mode !== 'key') sections.push({ properties: { page }, footers: { default: footer }, children: await studentBody(exam) });
  if (mode !== 'student') sections.push({ properties: { page }, footers: { default: footer }, children: keyBody(exam) });
  const doc = new Document({
    creator: 'منصة ذروة العلم', title: exam.title,
    styles: { default: { document: { run: { font: FONT, size: 24, rightToLeft: true } as never, paragraph: { bidirectional: true } as never } } },
    sections,
  });
  return Packer.toBlob(doc);
}

export async function downloadExamDocx(exam: GeneratedExam, mode: WordMode) {
  const blob = await buildExamDocx(exam, mode);
  const name = `${exam.title.replace(/[\\/:*?"<>|]+/g, '').slice(0, 60) || 'امتحان'}${mode === 'key' ? ' - نموذج الإجابة' : mode === 'both' ? ' - مع الإجابة' : ''}.docx`;
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
