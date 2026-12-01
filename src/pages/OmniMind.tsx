import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import type { MindElixirData } from 'mind-elixir';
import {
  Send, Sparkles, BookOpen, Image as ImageIcon, Map as MapIcon, Share2, FlaskConical, Loader2, Mic, MicOff,
  History, Plus, X, Paperclip, FileText, Table2, Workflow, ClipboardCheck, Layers, RotateCcw,
} from 'lucide-react';
import { PageShell, PageHeader } from '@/components/layout/PageShell';
import { cn } from '@/lib/utils';
import { supabase } from '@/integrations/supabase/client';
import { useIsPlatformAdmin } from '@/hooks/useIsPlatformAdmin';
import type { ConceptNode, ConceptEdge } from '@/components/omniMind/ConceptGraph';
import { normalizeTable, type TableArtifact } from '@/components/omniMind/SmartTable';
import { ArtifactView, ResultCard, type Attachment } from '@/components/omniMind/artifacts';
import { ResultsPanel } from '@/components/omniMind/ResultsPanel';
import { aiToMindData, type AiMindNode } from '@/components/omniMind/mindmap/convert';
import { DEFAULT_THEME_ID, type ArtifactThemeId } from '@/components/omniMind/themes';
import { OMNI_MIND_URL, callOmniMind, deckApi, mapsApi, omniAuth, quizApi, type Deck, type Quiz } from '@/components/omniMind/api';
import type { Difficulty } from '@/components/spacedRepetition/schedule';
import { buildExamPaper, type PaperBook } from '@/components/omniMind/examPaper';
import { runExperiment, type ExperimentResult } from '@/components/admin-brain/experiments';
import ExperimentPanel from '@/components/admin-brain/ExperimentPanel';
import { SIMULATION_PAGES } from '@/components/admin-brain/simulationPages';
import { VoiceLoop, type VoiceStatus } from '@/lib/voice/VoiceLoop';
import { cleanScientificText } from '@/lib/text/cleanScientificText';

type Source = { bookId: string; bookTitle: string; pageNumber: number | null };

interface Turn {
  id: number;
  who: 'user' | 'assistant';
  text: string;
  attachment?: Attachment;
  sources?: Source[];
  imagePreview?: string;
}

interface SessionRow {
  id: string;
  title: string;
  updated_at: string;
}

const LAST_SESSION_KEY = 'omni_mind_last_session_id';

const VOICE_STATUS_AR: Record<VoiceStatus, string> = {
  connecting: 'لحظة…',
  listening: 'أسمعك… احكي',
  thinking: 'أفكر…',
  speaking: 'أحكي…',
  error: 'انقطع الاتصال',
  closed: '',
};

const SUGGESTIONS = [
  { icon: BookOpen, text: 'اشرح لي الحث الكهرومغناطيسي من كتاب الفيزياء' },
  { icon: ClipboardCheck, text: 'اختبرني على درس الحموض والقواعد' },
  { icon: FileText, text: 'اعمل امتحان شهري للطباعة على درس الحموض والقواعد' },
  { icon: Workflow, text: 'اعمل خريطة ذهنية لدرس الحموض والقواعد' },
  { icon: Layers, text: 'اعمل بطاقات تعليمية لدرس الحموض والقواعد' },
  { icon: Table2, text: 'جدول مقارنة بين نظريات الحموض والقواعد' },
  { icon: Share2, text: 'وضّح العلاقة بين القوة والكتلة والتسارع بخريطة علاقات' },
  { icon: ImageIcon, text: 'ارسم رسماً تعليمياً للدورة الدموية' },
  { icon: FlaskConical, text: 'اعرض لي تجربة تأثير دوبلر' },
];

function useIsWide() {
  const query = '(min-width: 1024px)';
  const [wide, setWide] = useState(() => typeof window !== 'undefined' && window.matchMedia(query).matches);
  useEffect(() => {
    const mql = window.matchMedia(query);
    const on = () => setWide(mql.matches);
    mql.addEventListener('change', on);
    return () => mql.removeEventListener('change', on);
  }, []);
  return wide;
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error ?? new Error('read failed'));
    reader.readAsDataURL(file);
  });
}

/** Finds the first balanced {...} block in text (brace-matching, string-aware) — a safety net for
 * when the model writes a map's structure as text instead of actually calling the tool. */
function findJsonBlock(text: string): { json: string; start: number; end: number } | null {
  const start = text.indexOf('{');
  if (start === -1) return null;
  let depth = 0;
  let inString = false;
  let escape = false;
  for (let i = start; i < text.length; i++) {
    const ch = text[i];
    if (inString) {
      if (escape) escape = false;
      else if (ch === '\\') escape = true;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') { inString = true; continue; }
    if (ch === '{') depth++;
    else if (ch === '}') {
      depth--;
      if (depth === 0) return { json: text.slice(start, i + 1), start, end: i + 1 };
    }
  }
  return null;
}

type Extracted =
  | { kind: 'concept_map'; title: string; nodes: ConceptNode[]; edges: ConceptEdge[] }
  | { kind: 'mindmap'; title: string; subject: string; nodes: AiMindNode[] };

function extractStructured(text: string): { found: Extracted; cleanedText: string } | null {
  const block = findJsonBlock(text);
  if (!block) return null;
  let parsed: Record<string, unknown>;
  try { parsed = JSON.parse(block.json); } catch { return null; }
  if (!parsed || !Array.isArray(parsed.nodes)) return null;
  const cleanedText = (text.slice(0, block.start) + text.slice(block.end)).replace(/```(json)?/g, '').replace(/\n{3,}/g, '\n\n').trim();
  if (Array.isArray(parsed.edges)) {
    return { found: { kind: 'concept_map', title: String(parsed.title ?? 'خريطة علاقات'), nodes: parsed.nodes as ConceptNode[], edges: parsed.edges as ConceptEdge[] }, cleanedText };
  }
  return {
    found: { kind: 'mindmap', title: String(parsed.rootTitle ?? parsed.title ?? 'خريطة ذهنية'), subject: String(parsed.subjectTitle ?? ''), nodes: parsed.nodes as AiMindNode[] },
    cleanedText,
  };
}

/** A table the model wrote as Markdown instead of calling generate_table: turned into a real,
 * editable, exportable table (and removed from the text). */
function extractMarkdownTables(text: string): { tables: TableArtifact[]; cleanedText: string } {
  const lines = text.split('\n');
  const tables: TableArtifact[] = [];
  const keep: string[] = [];
  const cells = (l: string) => l.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim().replace(/\*\*/g, ''));
  const isRow = (l: string | undefined) => !!l && /^\s*\|.*\|\s*$/.test(l);
  const isSep = (l: string | undefined) => !!l && /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(l);
  for (let i = 0; i < lines.length; i++) {
    if (isRow(lines[i]) && isSep(lines[i + 1])) {
      const columns = cells(lines[i]);
      const rows: string[][] = [];
      let j = i + 2;
      for (; j < lines.length && isRow(lines[j]); j++) rows.push(cells(lines[j]));
      // the line just above (a heading or a bold line) names the table
      const prev = keep.length ? keep[keep.length - 1].trim() : '';
      const named = /^(#{1,4}\s+|\*\*).+/.test(prev) ? prev.replace(/^#{1,4}\s+/, '').replace(/\*\*/g, '').replace(/[:：]\s*$/, '').trim() : '';
      if (named) keep.pop();
      const t = normalizeTable({ title: named || 'جدول مقارنة', columns, rows });
      if (t) { tables.push(t); i = j - 1; continue; }
    }
    keep.push(lines[i]);
  }
  return { tables, cleanedText: tables.length ? keep.join('\n').replace(/\n{3,}/g, '\n\n').trim() : text };
}

type HistoryMessage = {
  role: string;
  content: string;
  tool_calls?: { id: string; function?: { name?: string; arguments?: string } }[] | null;
  tool_call_id?: string | null;
  attachments?: { sources?: Source[]; quiz_id?: string; deck_id?: string } | null;
};

const parseJson = (s: string | undefined | null): Record<string, unknown> => {
  try { return JSON.parse(s || '{}'); } catch { return {}; }
};

/** Rebuild a saved conversation, including the tables/maps its tool calls produced (images are not
 * stored, so they don't come back). Mind maps reopen by the map id their tool result recorded. */
function toTurns(msgs: HistoryMessage[], nextId: () => number): Turn[] {
  const results = new Map(msgs.filter((m) => m.role === 'tool' && m.tool_call_id).map((m) => [m.tool_call_id!, parseJson(m.content)]));
  const out: Turn[] = [];
  for (const m of msgs) {
    if (m.role === 'user') { out.push({ id: nextId(), who: 'user', text: m.content }); continue; }
    if (m.role !== 'assistant') continue;
    if (m.attachments?.quiz_id) {
      // a quiz started from the «اختبرني» button: its message is just a label, the card is the content
      const title = m.content.replace(/^📝\s*اختبار:\s*/, '').replace(/\s*\(\d+ أسئلة\)\s*$/, '') || 'اختبار';
      out.push({ id: nextId(), who: 'assistant', text: '', attachment: { kind: 'quiz', quizId: m.attachments.quiz_id, title } });
      continue;
    }
    if (m.attachments?.deck_id) {
      const title = m.content.replace(/^🗂️\s*بطاقات:\s*/, '').replace(/\s*\(\d+ بطاقة\)\s*$/, '') || 'بطاقات تعليمية';
      out.push({ id: nextId(), who: 'assistant', text: '', attachment: { kind: 'flashcards', deckId: m.attachments.deck_id, title } });
      continue;
    }
    if (m.content) {
      const md = extractMarkdownTables(m.content);
      if (md.cleanedText) out.push({ id: nextId(), who: 'assistant', text: md.cleanedText, sources: m.attachments?.sources ?? undefined });
      for (const table of md.tables) out.push({ id: nextId(), who: 'assistant', text: '', attachment: { kind: 'table', table } });
    }
    for (const c of m.tool_calls ?? []) {
      const args = parseJson(c.function?.arguments);
      const res = results.get(c.id) ?? {};
      if (res.ok === false) continue;
      let attachment: Attachment | null = null;
      if (c.function?.name === 'generate_flashcards' && typeof res.deck_id === 'string') {
        attachment = { kind: 'flashcards', deckId: res.deck_id, title: String(res.title ?? args.topic ?? 'بطاقات تعليمية') };
      } else if (c.function?.name === 'generate_quiz' && typeof res.quiz_id === 'string') {
        attachment = { kind: 'quiz', quizId: res.quiz_id, title: String(args.topic ?? 'اختبار') };
      } else if (c.function?.name === 'generate_exam_paper' && typeof res.history_id === 'string') {
        attachment = {
          kind: 'exam_paper', paperKind: args.kind === 'worksheet' ? 'worksheet' : 'exam', title: String(res.title ?? args.topic ?? 'امتحان'),
          topic: String(args.topic ?? ''), historyId: res.history_id, books: Array.isArray(res.books) ? (res.books as PaperBook[]) : [],
        };
      } else if (c.function?.name === 'generate_table') {
        const t = normalizeTable(args);
        if (t) attachment = { kind: 'table', table: t };
      } else if (c.function?.name === 'generate_concept_map' && Array.isArray(args.nodes)) {
        attachment = { kind: 'concept_map', title: String(args.title ?? 'خريطة علاقات'), nodes: args.nodes as ConceptNode[], edges: (args.edges as ConceptEdge[]) ?? [] };
      } else if (c.function?.name === 'generate_mindmap' && Array.isArray(args.nodes)) {
        const title = String(args.rootTitle ?? 'خريطة ذهنية');
        attachment = {
          kind: 'mindmap', title, themeId: DEFAULT_THEME_ID,
          data: aiToMindData(title, args.nodes as AiMindNode[], String(args.subjectTitle ?? '')),
          mapId: typeof res.map_id === 'string' ? res.map_id : undefined,
        };
      }
      if (attachment) out.push({ id: nextId(), who: 'assistant', text: '', attachment });
    }
  }
  return out;
}

export default function OmniMind() {
  const { isAdmin, loading } = useIsPlatformAdmin();
  if (loading) return <GateShell><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></GateShell>;
  if (!isAdmin) return <GateShell><p className="text-muted-foreground">هذه الصفحة لمدير المنصة فقط حالياً.</p></GateShell>;
  return <OmniMindChat />;
}

function GateShell({ children }: { children: React.ReactNode }) {
  return (
    <PageShell>
      <PageHeader title="العقل الموسوعي" description="مساعد ذكاء اصطناعي موحّد" icon={Sparkles} />
      <div className="grid place-items-center rounded-3xl border border-border bg-card p-10">{children}</div>
    </PageShell>
  );
}

function OmniMindChat() {
  const navigate = useNavigate();
  const isWide = useIsWide();
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const turnId = useRef(0);
  const scrollBoxRef = useRef<HTMLDivElement>(null);
  const listEnd = useRef<HTMLDivElement>(null);
  const stickToBottomRef = useRef(true);
  const [experiment, setExperiment] = useState<ExperimentResult | null>(null);
  const [viewingSource, setViewingSource] = useState<Source | null>(null);
  const [selectedArtifact, setSelectedArtifact] = useState<number | null>(null);
  const sessionIdRef = useRef<string | null>(null);
  useEffect(() => { sessionIdRef.current = sessionId; }, [sessionId]);

  const [historyOpen, setHistoryOpen] = useState(false);
  const [sessions, setSessions] = useState<SessionRow[] | null>(null);

  const [pendingImage, setPendingImage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const artifacts = turns.filter((t) => t.attachment).map((t) => ({ id: t.id, attachment: t.attachment! }));
  const selected = artifacts.find((a) => a.id === selectedArtifact) ?? artifacts[artifacts.length - 1] ?? null;

  const applyLoaded = useCallback((id: string, msgs: HistoryMessage[]) => {
    const rebuilt = toTurns(msgs, () => ++turnId.current);
    setSessionId(id);
    sessionIdRef.current = id;
    localStorage.setItem(LAST_SESSION_KEY, id);
    setTurns(rebuilt);
    setSelectedArtifact(null);
  }, []);

  function loadSession(id: string) {
    callOmniMind({ action: 'session_messages', session_id: id })
      .then((res: { messages?: HistoryMessage[] }) => { applyLoaded(id, res.messages ?? []); setHistoryOpen(false); })
      .catch((e) => setError(String((e as Error)?.message ?? e)));
  }

  function newConversation() {
    setSessionId(null);
    sessionIdRef.current = null;
    localStorage.removeItem(LAST_SESSION_KEY);
    setTurns([]);
    setSelectedArtifact(null);
    setError(null);
    setHistoryOpen(false);
  }

  function openHistory() {
    setHistoryOpen((o) => !o);
    callOmniMind({ action: 'sessions' })
      .then((res: { sessions?: SessionRow[] }) => setSessions(res.sessions ?? []))
      .catch(() => setSessions((s) => s ?? []));
  }

  useEffect(() => {
    const last = localStorage.getItem(LAST_SESSION_KEY);
    if (!last) return;
    callOmniMind({ action: 'session_messages', session_id: last })
      .then((res: { messages?: HistoryMessage[] }) => { if (res.messages?.length) applyLoaded(last, res.messages); })
      .catch(() => localStorage.removeItem(LAST_SESSION_KEY));
  }, [applyLoaded]);

  // stick to bottom only while the admin hasn't scrolled up to read earlier messages
  useEffect(() => {
    if (stickToBottomRef.current) listEnd.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [turns, busy]);

  const onScroll = () => {
    const el = scrollBoxRef.current;
    if (!el) return;
    stickToBottomRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < 96;
  };

  const addTurn = (who: Turn['who'], text: string, attachment?: Attachment, extra?: Partial<Turn>) => {
    if (who === 'user') stickToBottomRef.current = true;
    const id = ++turnId.current;
    setTurns((t) => [...t, { id, who, text, attachment, ...extra }]);
    if (attachment) setSelectedArtifact(id);
    return id;
  };

  const patchAttachment = (id: number, patch: Partial<Extract<Attachment, { kind: 'mindmap' }>>) =>
    setTurns((ts) => ts.map((t) => (t.id === id && t.attachment?.kind === 'mindmap' ? { ...t, attachment: { ...t.attachment, ...patch } } : t)));

  /** Saves the map so it can be reopened in the full editor; works offline-first (shown either way). */
  async function addMindMap(title: string, data: MindElixirData) {
    let mapId: string | undefined;
    try {
      mapId = await mapsApi.save({ title, theme_id: DEFAULT_THEME_ID, data, session_id: sessionIdRef.current });
    } catch { /* saved later on first edit */ }
    addTurn('assistant', '', { kind: 'mindmap', title, data, themeId: DEFAULT_THEME_ID, mapId });
    return mapId;
  }

  async function saveMindMap(turn: number, data: MindElixirData, themeId?: ArtifactThemeId) {
    const t = turns.find((x) => x.id === turn);
    const a = t?.attachment;
    if (!a || a.kind !== 'mindmap') return;
    const theme = themeId ?? a.themeId;
    patchAttachment(turn, { data, themeId: theme });
    try {
      const id = await mapsApi.save({ id: a.mapId, title: data.nodeData.topic || a.title, theme_id: theme, data, session_id: sessionIdRef.current });
      if (id !== a.mapId) patchAttachment(turn, { mapId: id });
    } catch { /* keep editing locally; next change retries */ }
  }

  const pagesForTools = () => SIMULATION_PAGES;

  /** The pages the most recent cited answer came from — what «اختبرني» should test on. */
  const latestSources = (before?: number) => {
    for (let i = turns.length - 1; i >= 0; i--) {
      const t = turns[i];
      if (before !== undefined && t.id > before) continue;
      if (t.sources?.length) return t.sources.map((s) => ({ bookId: s.bookId, pageNumber: s.pageNumber }));
    }
    return [];
  };

  const [quizBusy, setQuizBusy] = useState(false);
  const [deckBusy, setDeckBusy] = useState(false);
  const [paperBusy, setPaperBusy] = useState(false);

  /** «اختبرني على هذا» button / «اختبار أصعب»: built straight from the cited pages, no chat round-trip. */
  async function startQuiz(topic: string, sources: { bookId: string; pageNumber: number | null }[], difficulty: Difficulty = 'medium') {
    setQuizBusy(true);
    stickToBottomRef.current = true;
    try {
      const quiz = await quizApi.create({ topic, sources, difficulty, count: 6, session_id: sessionIdRef.current, record: true });
      addTurn('assistant', '', { kind: 'quiz', quizId: quiz.id, title: quiz.title, quiz });
    } catch (e) {
      setError(String((e as Error)?.message ?? e));
    } finally {
      setQuizBusy(false);
    }
  }

  const onNewQuiz = (q: Quiz, difficulty: Difficulty) => void startQuiz(q.topic || q.title, q.sources ?? [], difficulty);
  const onDeckQuiz = (d: Deck) => void startQuiz(d.topic || d.title, d.sources ?? []);

  /** «بطاقات» button under a cited answer: a deck straight from those pages, no chat round-trip. */
  async function startDeck(topic: string, sources: { bookId: string; pageNumber: number | null }[]) {
    setDeckBusy(true);
    stickToBottomRef.current = true;
    try {
      const deck = await deckApi.create({ topic, sources, count: 12, session_id: sessionIdRef.current, record: true });
      addTurn('assistant', '', { kind: 'flashcards', deckId: deck.id, title: deck.title, deck });
    } catch (e) {
      setError(String((e as Error)?.message ?? e));
    } finally {
      setDeckBusy(false);
    }
  }

  async function runClientTool(name: string, args: Record<string, unknown>): Promise<unknown> {
    switch (name) {
      case 'generate_image': {
        try {
          const { data, error: fnErr } = await supabase.functions.invoke('ai-image-generator', {
            body: { prompt: String(args.prompt ?? ''), action: 'generate', subject: args.subject },
          });
          if (fnErr) throw fnErr;
          const dataUrl = data?.imageData;
          if (!dataUrl) return { ok: false, error: 'no image returned' };
          addTurn('assistant', '', { kind: 'image', prompt: String(args.prompt ?? ''), dataUrl });
          return { ok: true, shown_to_admin: true };
        } catch (e) {
          return { ok: false, error: String(e).slice(0, 200) };
        }
      }
      case 'generate_mindmap': {
        const nodes = Array.isArray(args.nodes) ? (args.nodes as AiMindNode[]) : [];
        if (!nodes.length) return { ok: false, error: 'no nodes' };
        const title = String(args.rootTitle ?? 'خريطة ذهنية');
        const mapId = await addMindMap(title, aiToMindData(title, nodes, String(args.subjectTitle ?? '')));
        return { ok: true, shown_to_admin: true, opened_in_editor: true, map_id: mapId ?? null, branch_count: nodes.length };
      }
      case 'generate_concept_map': {
        const nodes = Array.isArray(args.nodes) ? (args.nodes as ConceptNode[]) : [];
        const edges = Array.isArray(args.edges) ? (args.edges as ConceptEdge[]) : [];
        if (!nodes.length) return { ok: false, error: 'no nodes' };
        addTurn('assistant', '', { kind: 'concept_map', title: String(args.title ?? 'خريطة علاقات'), nodes, edges });
        return { ok: true, shown_to_admin: true, node_count: nodes.length, edge_count: edges.length };
      }
      case 'generate_table': {
        const table = normalizeTable(args);
        if (!table) return { ok: false, error: 'table needs columns and at least one non-empty row with one cell per column' };
        addTurn('assistant', '', { kind: 'table', table });
        return { ok: true, shown_to_admin: true, rows: table.rows.length, columns: table.columns.length };
      }
      case 'generate_flashcards': {
        setDeckBusy(true);
        try {
          const deck = await deckApi.create({
            topic: String(args.topic ?? ''), sources: latestSources(), count: Number(args.count) || 12, session_id: sessionIdRef.current, record: false,
          });
          addTurn('assistant', '', { kind: 'flashcards', deckId: deck.id, title: deck.title, deck });
          return { ok: true, shown_to_admin: true, deck_id: deck.id, title: deck.title, cards: deck.cards.length };
        } catch (e) {
          return { ok: false, error: String((e as Error)?.message ?? e).slice(0, 200) };
        } finally {
          setDeckBusy(false);
        }
      }
      case 'generate_quiz': {
        try {
          const difficulty = ['easy', 'medium', 'hard'].includes(String(args.difficulty)) ? (args.difficulty as Difficulty) : 'medium';
          const quiz = await quizApi.create({
            topic: String(args.topic ?? ''), sources: latestSources(), difficulty,
            count: Number(args.count) || 6, session_id: sessionIdRef.current, record: false,
          });
          addTurn('assistant', '', { kind: 'quiz', quizId: quiz.id, title: quiz.title, quiz });
          return { ok: true, shown_to_admin: true, quiz_id: quiz.id, questions: quiz.questions.length };
        } catch (e) {
          return { ok: false, error: String((e as Error)?.message ?? e).slice(0, 200) };
        }
      }
      case 'generate_exam_paper': {
        setPaperBusy(true);
        try {
          const kind = args.kind === 'worksheet' ? 'worksheet' : 'exam';
          const topic = String(args.topic ?? '');
          const r = await buildExamPaper({
            kind, topic, total: Number(args.total) || undefined, difficulty: args.difficulty ? String(args.difficulty) : undefined,
            grade: args.grade ? String(args.grade) : undefined, subject: args.subject ? String(args.subject) : undefined,
            examName: args.exam_name ? String(args.exam_name) : undefined, request: args.request ? String(args.request) : undefined,
            sources: latestSources(),
          });
          addTurn('assistant', '', { kind: 'exam_paper', paperKind: kind, title: r.exam.title, topic, exam: r.exam, historyId: r.historyId, books: r.books });
          // small result for the model + what history needs to reopen it (the full exam lives in exam_history)
          return { ok: true, shown_to_admin: true, history_id: r.historyId, title: r.exam.title, questions: r.exam.questions.length, books: r.books, warnings: r.warnings.slice(0, 3) };
        } catch (e) {
          return { ok: false, error: String((e as Error)?.message ?? e).slice(0, 200) };
        } finally {
          setPaperBusy(false);
        }
      }
      case 'show_experiment': {
        if (args.kind === 'inline') {
          const res = runExperiment(String(args.experiment ?? ''), (args.params ?? {}) as Record<string, unknown>);
          if (!res) return { ok: false, error: 'unknown experiment' };
          setExperiment(res);
          addTurn('assistant', '', { kind: 'experiment', result: res });
          return { ok: true, shown_to_admin: true, title: res.title, metrics: res.metrics };
        }
        if (args.kind === 'link') {
          const path = String(args.path ?? '');
          const match = SIMULATION_PAGES.find((p) => p.path === path);
          if (!match) return { ok: false, error: 'path not in the real lab list; call find_experiment first and use its exact path' };
          addTurn('assistant', '', { kind: 'experiment_link', title: match.title, path: match.path });
          return { ok: true, shown_to_admin: true, path: match.path };
        }
        return { ok: false, error: 'kind must be inline or link' };
      }
      default:
        return { ok: false, error: `unknown tool ${name}` };
    }
  }

  /** Shows assistant text, turning a map structure the model wrote as text into a real map. */
  async function showAssistantText(text: string, sources?: Source[]) {
    const ex = extractStructured(text);
    const md = extractMarkdownTables(ex ? ex.cleanedText : text);
    const shown = md.cleanedText;
    if (shown) addTurn('assistant', shown, undefined, { sources });
    for (const table of md.tables) addTurn('assistant', '', { kind: 'table', table });
    if (ex?.found.kind === 'concept_map') addTurn('assistant', '', { kind: 'concept_map', title: ex.found.title, nodes: ex.found.nodes, edges: ex.found.edges });
    if (ex?.found.kind === 'mindmap') await addMindMap(ex.found.title, aiToMindData(ex.found.title, ex.found.nodes, ex.found.subject));
    return shown;
  }

  const turnGenRef = useRef(0);
  const [voiceStatus, setVoiceStatus] = useState<VoiceStatus>('closed');
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const voiceRef = useRef<VoiceLoop | null>(null);

  async function runTurn(payload: Record<string, unknown>, gen: number, viaVoice: boolean) {
    for (let round = 0; round < 10; round++) {
      if (gen !== turnGenRef.current) return;
      const res = await callOmniMind({ ...payload, session_id: sessionIdRef.current, pages: pagesForTools(), ...(viaVoice ? { voice: true } : {}) });
      if (gen !== turnGenRef.current) return;
      if (res.session_id && res.session_id !== sessionIdRef.current) {
        sessionIdRef.current = res.session_id;
        setSessionId(res.session_id);
        localStorage.setItem(LAST_SESSION_KEY, res.session_id);
      }
      if (res.error) throw new Error(res.error);
      const sources: Source[] | undefined = Array.isArray(res.sources) && res.sources.length ? res.sources : undefined;
      if (res.client_calls?.length) {
        const said = res.say ? await showAssistantText(res.say, sources) : '';
        const saying = said && viaVoice ? voiceRef.current?.say(said) : undefined;
        const tool_results: { tool_call_id: string; content: string }[] = [];
        for (const c of res.client_calls as { id: string; name: string; args: Record<string, unknown> }[]) {
          const out = await runClientTool(c.name, c.args ?? {});
          tool_results.push({ tool_call_id: c.id, content: JSON.stringify(out ?? { ok: true }).slice(0, 2500) });
        }
        await saying;
        if (gen !== turnGenRef.current) return;
        if (viaVoice) voiceRef.current?.setThinking();
        payload = { tool_results };
        continue;
      }
      if (res.reply) {
        const said = await showAssistantText(res.reply, sources);
        if (viaVoice) await voiceRef.current?.say(said || 'تفضّل.');
        return;
      }
      if (viaVoice) voiceRef.current?.doneThinking();
      return;
    }
  }

  const lastSendRef = useRef<{ text: string; image: string | null } | null>(null);

  async function send(text: string, viaVoice = false, retryImage?: string | null) {
    const t = text.trim();
    const image = retryImage !== undefined ? retryImage : pendingImage;
    if (!t && !image) return;
    if (busy) return; // one turn at a time: a second send while answering used to interleave both
    lastSendRef.current = { text: t, image };
    const gen = ++turnGenRef.current;
    setInput('');
    setPendingImage(null);
    setError(null);
    addTurn('user', t, undefined, { imagePreview: image ?? undefined });
    setBusy(true);
    if (viaVoice) voiceRef.current?.setThinking();
    try {
      await runTurn({ user_message: t, ...(image ? { image_base64: image } : {}) }, gen, viaVoice);
    } catch (e) {
      if (gen === turnGenRef.current) {
        setError(String((e as Error)?.message ?? e));
        if (viaVoice) await voiceRef.current?.say('صار عندي خلل، جرّب كمان مرة.');
      }
    } finally {
      if (gen === turnGenRef.current) setBusy(false);
    }
  }

  async function onPickFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) { setError('حالياً بس الصور مدعومة، لسا مش الملفات (PDF/Word).'); return; }
    if (file.size > 6 * 1024 * 1024) { setError('الصورة كبيرة (أكثر من 6 ميجا).'); return; }
    try {
      setPendingImage(await fileToDataUrl(file));
    } catch {
      setError('تعذّر قراءة الصورة.');
    }
  }

  function toggleVoice() {
    if (voiceRef.current) {
      voiceRef.current.close();
      voiceRef.current = null;
      setVoiceStatus('closed');
      return;
    }
    setVoiceError(null);
    const loop = new VoiceLoop({
      speakUrl: OMNI_MIND_URL,
      auth: omniAuth,
      onStatus: setVoiceStatus,
      onCaption: (who, text) => { if (who === 'user') setInput(text); },
      onHeard: (text) => void send(text, true),
      onError: setVoiceError,
    });
    voiceRef.current = loop;
    if (!loop.supported) setVoiceError('متصفحك ما بيدعم التعرف على الصوت؛ استعمل Chrome، أو اكتب تحت.');
    void loop.start('أهلين! اسألني عن أي درس.');
  }

  useEffect(() => () => voiceRef.current?.close(), []);

  const artifactView = (item: { id: number; attachment: Attachment }, mode: 'inline' | 'panel') => (
    <ArtifactView
      attachment={item.attachment}
      mode={mode}
      onMindMapChange={(data) => void saveMindMap(item.id, data)}
      onMindMapTheme={(themeId) => {
        const a = item.attachment;
        if (a.kind === 'mindmap') void saveMindMap(item.id, a.data, themeId);
      }}
      onMindMapExpand={mapsApi.expand}
      onOpenMap={(id) => navigate(`/omni-mind/maps/${id}`)}
      onOpenExperiment={setExperiment}
      onOpenSource={setViewingSource}
      onNewQuiz={onNewQuiz}
      onDeckQuiz={onDeckQuiz}
    />
  );

  const chat = (
    <div className="relative flex h-full min-h-[60vh] flex-col rounded-3xl border border-border bg-card shadow-sm">
      {historyOpen && (
        <div className="absolute inset-x-0 top-0 z-20 max-h-80 overflow-y-auto rounded-t-3xl border-b border-border bg-card p-3 shadow-lg">
          <div className="mb-2 flex items-center justify-between px-1">
            <p className="text-xs font-semibold text-muted-foreground">المحادثات السابقة</p>
            <div className="flex items-center gap-2">
              <button onClick={newConversation} className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-1 text-[11px] font-semibold text-primary">
                <Plus className="h-3 w-3" /> جديدة
              </button>
              <button onClick={() => setHistoryOpen(false)} aria-label="إغلاق" className="rounded-full p-1 text-muted-foreground hover:text-foreground"><X className="h-4 w-4" /></button>
            </div>
          </div>
          {sessions === null && <Loader2 className="mx-auto my-3 h-4 w-4 animate-spin text-muted-foreground" />}
          {sessions?.length === 0 && <p className="px-1 py-2 text-center text-xs text-muted-foreground">ما في محادثات سابقة بعد.</p>}
          {sessions?.map((s) => (
            <button
              key={s.id}
              onClick={() => loadSession(s.id)}
              className={cn('block w-full truncate rounded-xl px-3 py-2 text-right text-xs hover:bg-background/70', s.id === sessionId ? 'bg-primary/10 text-primary' : 'text-foreground')}
            >
              {s.title || 'محادثة بلا عنوان'}
            </button>
          ))}
        </div>
      )}

      <div ref={scrollBoxRef} onScroll={onScroll} className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
        {turns.length === 0 && (
          <div className="flex flex-col items-center gap-4 pt-8 text-center">
            <span className="grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-brand-from to-brand-to text-primary-foreground shadow-lg">
              <Sparkles className="h-7 w-7" />
            </span>
            <p className="max-w-sm text-sm text-muted-foreground">اسأل عن أي درس — أجيبك من الكتب المرفوعة، وأرسم، وأعمل خرائط وجداول وتجارب.</p>
            <div className="flex flex-wrap justify-center gap-2">
              {SUGGESTIONS.map(({ icon: Icon, text }) => (
                <button
                  key={text}
                  type="button"
                  onClick={() => send(text, voiceStatus !== 'closed')}
                  className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background/70 px-3 py-1.5 text-xs text-foreground shadow-sm hover:border-primary/50"
                >
                  <Icon className="h-3.5 w-3.5 text-primary" /> {text}
                </button>
              ))}
            </div>
          </div>
        )}
        {turns.map((t) => (
          <div key={t.id} className={`flex ${t.who === 'user' ? 'justify-start' : 'justify-end'}`}>
            <div className={cn('space-y-2', t.attachment && !isWide ? 'w-full' : 'max-w-[92%]')}>
              {t.imagePreview && <img src={t.imagePreview} alt="مرفق" className="max-h-56 w-auto rounded-2xl border border-border" />}
              {t.text && (
                <div
                  className={
                    t.who === 'user'
                      ? 'rounded-2xl rounded-br-md bg-gradient-to-br from-brand-from to-brand-to px-4 py-2 text-sm text-primary-foreground shadow'
                      : 'rounded-2xl rounded-bl-md border border-border bg-background/80 px-4 py-2.5 text-sm leading-relaxed text-foreground shadow-sm'
                  }
                >
                  {t.who === 'assistant' ? <Markdown text={t.text} /> : t.text}
                </div>
              )}
              {t.sources && t.sources.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {t.sources.map((s, i) => (
                    <button
                      key={i}
                      onClick={() => setViewingSource(s)}
                      className="inline-flex items-center gap-1 rounded-full border border-border bg-background/60 px-2.5 py-1 text-[11px] text-muted-foreground hover:border-primary/50 hover:text-primary"
                    >
                      <FileText className="h-3 w-3" /> {s.bookTitle}{s.pageNumber ? ` — ص${s.pageNumber}` : ''}
                    </button>
                  ))}
                  <button
                    onClick={() => {
                      const asked = [...turns].reverse().find((u) => u.who === 'user' && u.id < t.id)?.text;
                      void startQuiz(asked || t.text.slice(0, 120), t.sources!.map((s) => ({ bookId: s.bookId, pageNumber: s.pageNumber })));
                    }}
                    disabled={quizBusy}
                    className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-1 text-[11px] font-semibold text-primary hover:bg-primary/15 disabled:opacity-50"
                  >
                    <ClipboardCheck className="h-3 w-3" /> اختبرني على هذا
                  </button>
                  <button
                    onClick={() => {
                      const asked = [...turns].reverse().find((u) => u.who === 'user' && u.id < t.id)?.text;
                      void startDeck(asked || t.text.slice(0, 120), t.sources!.map((s) => ({ bookId: s.bookId, pageNumber: s.pageNumber })));
                    }}
                    disabled={deckBusy}
                    className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-1 text-[11px] font-semibold text-primary hover:bg-primary/15 disabled:opacity-50"
                  >
                    <Layers className="h-3 w-3" /> بطاقات للمراجعة
                  </button>
                </div>
              )}
              {t.attachment && (isWide
                ? <ResultCard attachment={t.attachment} active={selected?.id === t.id} onOpen={() => setSelectedArtifact(t.id)} />
                : artifactView({ id: t.id, attachment: t.attachment }, 'inline'))}
            </div>
          </div>
        ))}
        {busy && (
          <div className="flex justify-end">
            <div className="rounded-2xl border border-border bg-background/80 px-4 py-2">
              <Loader2 className="h-4 w-4 animate-spin text-primary" />
            </div>
          </div>
        )}
        {quizBusy && (
          <div className="flex justify-end">
            <div className="inline-flex items-center gap-2 rounded-2xl border border-border bg-background/80 px-4 py-2 text-xs text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin text-primary" /> أجهّز أسئلتك من صفحات الكتاب…
            </div>
          </div>
        )}
        {paperBusy && (
          <div className="flex justify-end">
            <div className="inline-flex items-center gap-2 rounded-2xl border border-border bg-background/80 px-4 py-2 text-xs text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin text-primary" /> منشئ الامتحانات يكتب الأسئلة من الكتاب ويدقّق كل سؤال… (قد يأخذ دقيقة)
            </div>
          </div>
        )}
        {deckBusy && (
          <div className="flex justify-end">
            <div className="inline-flex items-center gap-2 rounded-2xl border border-border bg-background/80 px-4 py-2 text-xs text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin text-primary" /> أجهّز بطاقاتك من صفحات الكتاب…
            </div>
          </div>
        )}
        {error && (
          <div className="flex flex-col items-center gap-2 rounded-2xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-center">
            <p className="text-xs text-destructive">{error}</p>
            {lastSendRef.current && !busy && (
              <button
                type="button"
                onClick={() => { const l = lastSendRef.current!; setTurns((ts) => (ts.length && ts[ts.length - 1].who === 'user' ? ts.slice(0, -1) : ts)); void send(l.text, false, l.image); }}
                className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-3 py-1.5 text-xs font-semibold text-foreground hover:border-primary/50"
              >
                <RotateCcw className="h-3.5 w-3.5" /> أعد المحاولة
              </button>
            )}
          </div>
        )}
        <div ref={listEnd} />
      </div>

      {voiceStatus !== 'closed' && (
        <div className="mx-3 mb-1 flex items-center justify-center gap-1.5 text-[11px] text-muted-foreground">
          <span className={`h-1.5 w-1.5 rounded-full ${voiceStatus === 'listening' ? 'animate-pulse bg-primary' : voiceStatus === 'speaking' ? 'bg-brand-to' : 'bg-muted-foreground'}`} />
          {VOICE_STATUS_AR[voiceStatus]}
        </div>
      )}
      {voiceError && <p className="mx-3 mb-1 text-center text-xs text-destructive">{voiceError}</p>}

      {pendingImage && (
        <div className="mx-3 mb-1 flex items-center gap-2 rounded-2xl border border-border bg-background/60 p-1.5">
          <img src={pendingImage} alt="معاينة" className="h-10 w-10 rounded-xl object-cover" />
          <span className="flex-1 text-xs text-muted-foreground">صورة جاهزة للإرسال</span>
          <button onClick={() => setPendingImage(null)} aria-label="إزالة الصورة" className="rounded-full p-1 text-muted-foreground hover:text-destructive"><X className="h-3.5 w-3.5" /></button>
        </div>
      )}

      <form
        className="m-3 flex items-center gap-2 rounded-full border border-border bg-background/80 p-1.5 pr-4 shadow-inner focus-within:border-primary/60"
        onSubmit={(e) => { e.preventDefault(); send(input, voiceStatus !== 'closed'); }}
      >
        <button
          type="button"
          onClick={toggleVoice}
          aria-label={voiceStatus === 'closed' ? 'تشغيل المحادثة الصوتية' : 'إيقاف المحادثة الصوتية'}
          className={`grid h-8 w-8 shrink-0 place-items-center rounded-full border transition-colors ${
            voiceStatus === 'closed' ? 'border-border text-muted-foreground hover:text-foreground' : 'border-primary/50 bg-primary/10 text-primary'
          }`}
        >
          {voiceStatus === 'closed' ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
        </button>
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          aria-label="إرفاق صورة"
          className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-border text-muted-foreground hover:text-foreground"
        >
          <Paperclip className="h-3.5 w-3.5" />
        </button>
        <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={onPickFile} />
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="اسأل عن أي درس، أو اطلب صورة أو خريطة أو جدول أو تجربة…"
          className="min-w-0 flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
        />
        <button
          type="submit"
          disabled={busy || (!input.trim() && !pendingImage)}
          aria-label="إرسال"
          className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-gradient-to-br from-brand-from to-brand-to text-primary-foreground disabled:opacity-50"
        >
          <Send className="h-3.5 w-3.5" />
        </button>
      </form>
    </div>
  );

  return (
    <PageShell className="max-w-[1600px] py-5 sm:py-6">
      <PageHeader
        title="العقل الموسوعي"
        description="إجابات من الكتب المرفوعة، خرائط ذهنية، بطاقات تعليمية، اختبارات، جداول، صور، وتجارب تفاعلية — للمدير فقط الآن."
        icon={Sparkles}
        actions={
          <>
            <button
              type="button"
              onClick={() => navigate('/omni-mind/maps')}
              className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-semibold text-foreground hover:border-primary/50"
            >
              <MapIcon className="h-3.5 w-3.5" /> خرائطي
            </button>
            <button
              type="button"
              onClick={openHistory}
              className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-semibold text-foreground hover:border-primary/50"
            >
              <History className="h-3.5 w-3.5" /> سجلّ المحادثات
            </button>
          </>
        }
      />

      {isWide ? (
        <div className="grid h-[calc(100vh-14rem)] min-h-[560px] grid-cols-[minmax(0,0.82fr)_minmax(0,1.18fr)] gap-4">
          {chat}
          <ResultsPanel items={artifacts} selectedId={selected?.id ?? null} onSelect={setSelectedArtifact}>
            {selected && <div key={selected.id}>{artifactView(selected, 'panel')}</div>}
          </ResultsPanel>
        </div>
      ) : (
        <div className="h-[calc(100dvh-12rem)] min-h-[520px]">{chat}</div>
      )}

      {experiment && <ExperimentPanel res={experiment} onClose={() => setExperiment(null)} />}
      {viewingSource && <SourceModal source={viewingSource} onClose={() => setViewingSource(null)} />}
    </PageShell>
  );
}

function Markdown({ text }: { text: string }) {
  return (
    <div className="max-w-none">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          p: ({ children }) => <p className="mb-2 last:mb-0">{children}</p>,
          strong: ({ children }) => <strong className="font-bold text-foreground">{children}</strong>,
          h1: ({ children }) => <h3 className="mb-1.5 mt-1 text-sm font-black text-foreground">{children}</h3>,
          h2: ({ children }) => <h4 className="mb-1.5 mt-1 text-sm font-black text-foreground">{children}</h4>,
          h3: ({ children }) => <h4 className="mb-1 mt-1 text-sm font-bold text-foreground">{children}</h4>,
          ul: ({ children }) => <ul className="mb-2 list-disc space-y-0.5 pr-5">{children}</ul>,
          ol: ({ children }) => <ol className="mb-2 list-decimal space-y-0.5 pr-5">{children}</ol>,
          li: ({ children }) => <li className="leading-relaxed">{children}</li>,
          table: ({ children }) => (
            <div className="mb-2 overflow-x-auto rounded-xl border border-border">
              <table className="w-full text-xs">{children}</table>
            </div>
          ),
          thead: ({ children }) => <thead className="bg-background/80">{children}</thead>,
          th: ({ children }) => <th className="border-b border-border px-2 py-1.5 text-right font-semibold">{children}</th>,
          td: ({ children }) => <td className="border-b border-border/50 px-2 py-1.5">{children}</td>,
          code: ({ children }) => <code className="rounded bg-background px-1 py-0.5 font-mono text-[11px]" dir="ltr">{children}</code>,
          a: ({ children, href }) => <a href={href} target="_blank" rel="noreferrer" className="text-primary underline">{children}</a>,
        }}
      >
        {cleanScientificText(text)}
      </ReactMarkdown>
    </div>
  );
}

function SourceModal({ source, onClose }: { source: Source; onClose: () => void }) {
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [text, setText] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setErr(null);
    setPdfUrl(null);
    setText(null);
    // the real page first (the book's own PDF, jumped to this page); extracted text only as a fallback
    supabase.functions.invoke('reference-books', { body: { action: 'view', bookId: source.bookId } })
      .then(({ data, error }) => {
        if (!alive) return;
        if (!error && data?.url && String(data?.mimeType ?? '').includes('pdf')) {
          setPdfUrl(`${data.url}#page=${source.pageNumber ?? 1}&view=FitH`);
          return;
        }
        return supabase.functions.invoke('reference-books', { body: { action: 'page', bookId: source.bookId, page: source.pageNumber } })
          .then(({ data: pageData, error: pageErr }) => {
            if (!alive) return;
            if (pageErr) { setErr(String(pageErr.message || pageErr)); return; }
            setText(pageData?.text || 'لا يوجد نص مستخرج لهذه الصفحة.');
          });
      })
      .catch((e) => { if (alive) setErr(String((e as Error)?.message ?? e)); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [source.bookId, source.pageNumber]);

  return (
    <div className="fixed inset-0 z-[100] grid place-items-center bg-background/70 p-4 backdrop-blur-sm" onClick={onClose}>
      <div
        className={cn(
          'overflow-y-auto rounded-3xl border border-border bg-card p-5 shadow-2xl',
          pdfUrl ? 'h-[85vh] w-full max-w-3xl' : 'max-h-[80vh] w-full max-w-lg',
        )}
        onClick={(e) => e.stopPropagation()}
        dir="rtl"
      >
        <div className="mb-3 flex items-start justify-between gap-3">
          <div>
            <p className="text-xs text-muted-foreground">{source.bookTitle}</p>
            <p className="text-sm font-bold text-foreground">{source.pageNumber ? `صفحة ${source.pageNumber}` : 'بدون رقم صفحة'}</p>
          </div>
          <button onClick={onClose} aria-label="إغلاق" className="rounded-full border border-border p-1.5 text-muted-foreground hover:text-foreground">
            <X className="h-4 w-4" />
          </button>
        </div>
        {loading && <Loader2 className="mx-auto my-6 h-5 w-5 animate-spin text-muted-foreground" />}
        {err && <p className="text-xs text-destructive">{err}</p>}
        {pdfUrl && (
          <iframe src={pdfUrl} title={`${source.bookTitle} — صفحة ${source.pageNumber ?? ''}`} className="h-[calc(100%-3rem)] w-full rounded-2xl border border-border" />
        )}
        {text && <p className="whitespace-pre-wrap text-sm leading-relaxed text-foreground">{text}</p>}
      </div>
    </div>
  );
}
