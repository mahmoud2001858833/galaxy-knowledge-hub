import type { MindElixirData } from 'mind-elixir';
import type { LucideIcon } from 'lucide-react';
import { ChevronLeft, ClipboardCheck, Download, FileText, FlaskConical, Image as ImageIcon, Layers, Share2, Table2, Workflow } from 'lucide-react';
import type { GeneratedExam } from '@/lib/examCreator/types';
import { ExamPaperCard } from './ExamPaperCard';
import type { PaperBook, PaperKind } from './examPaper';
import type { ExperimentResult } from '@/components/admin-brain/experiments';
import type { Difficulty } from '@/components/spacedRepetition/schedule';
import { cn } from '@/lib/utils';
import type { Deck, Quiz } from './api';
import { FlashcardDeck } from './FlashcardDeck';
import { ConceptGraph, type ConceptEdge, type ConceptNode } from './ConceptGraph';
import { QuizCard } from './QuizCard';
import { SmartTable, type TableArtifact } from './SmartTable';
import { MindMapEditor } from './mindmap/MindMapEditor';
import type { AiMindNode } from './mindmap/convert';
import type { ArtifactThemeId } from './themes';

export type Attachment =
  | { kind: 'image'; prompt: string; dataUrl: string }
  | { kind: 'mindmap'; title: string; data: MindElixirData; themeId: ArtifactThemeId; mapId?: string }
  | { kind: 'concept_map'; title: string; nodes: ConceptNode[]; edges: ConceptEdge[] }
  | { kind: 'table'; table: TableArtifact }
  | { kind: 'quiz'; quizId: string; title: string; quiz?: Quiz }
  | { kind: 'flashcards'; deckId: string; title: string; deck?: Deck }
  | { kind: 'exam_paper'; paperKind: PaperKind; title: string; topic: string; exam?: GeneratedExam; historyId: string | null; books: PaperBook[] }
  | { kind: 'experiment'; result: ExperimentResult }
  | { kind: 'experiment_link'; title: string; path: string };

export function artifactMeta(a: Attachment): { icon: LucideIcon; type: string; title: string } {
  switch (a.kind) {
    case 'quiz': return { icon: ClipboardCheck, type: 'اختبار', title: a.quiz?.title ?? a.title };
    case 'flashcards': return { icon: Layers, type: 'بطاقات تعليمية', title: a.deck?.title ?? a.title };
    case 'exam_paper': return { icon: FileText, type: a.paperKind === 'worksheet' ? 'ورقة عمل للطباعة' : 'امتحان للطباعة', title: a.exam?.title ?? a.title };
    case 'image': return { icon: ImageIcon, type: 'صورة تعليمية', title: a.prompt };
    case 'mindmap': return { icon: Workflow, type: 'خريطة ذهنية', title: a.title };
    case 'concept_map': return { icon: Share2, type: 'خريطة علاقات', title: a.title };
    case 'table': return { icon: Table2, type: 'جدول', title: a.table.title };
    case 'experiment': return { icon: FlaskConical, type: 'تجربة تفاعلية', title: a.result.title };
    case 'experiment_link': return { icon: FlaskConical, type: 'مختبر', title: a.title };
  }
}

/** Compact chip shown in the chat on wide screens; the full result lives in the side panel. */
export function ResultCard({ attachment, active, onOpen }: { attachment: Attachment; active?: boolean; onOpen: () => void }) {
  const m = artifactMeta(attachment);
  const Icon = m.icon;
  return (
    <button
      type="button"
      onClick={onOpen}
      className={cn(
        'flex w-full max-w-sm items-center gap-3 rounded-2xl border bg-card px-3 py-2.5 text-right shadow-sm transition-colors',
        active ? 'border-primary/60 ring-2 ring-primary/15' : 'border-border hover:border-primary/40',
      )}
    >
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-brand-from to-brand-to text-primary-foreground">
        <Icon className="h-4 w-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[11px] font-semibold text-primary">{m.type}</span>
        <span className="block truncate text-sm font-semibold text-foreground">{m.title}</span>
      </span>
      <ChevronLeft className="h-4 w-4 shrink-0 text-muted-foreground" />
    </button>
  );
}

interface ArtifactViewProps {
  attachment: Attachment;
  mode: 'inline' | 'panel';
  onMindMapChange?: (data: MindElixirData) => void;
  onMindMapTheme?: (id: ArtifactThemeId) => void;
  onMindMapExpand?: (path: string[]) => Promise<AiMindNode[]>;
  onOpenMap?: (mapId: string) => void;
  onOpenExperiment?: (r: ExperimentResult) => void;
  onOpenSource?: (s: { bookId: string; bookTitle: string; pageNumber: number | null }) => void;
  onNewQuiz?: (q: Quiz, difficulty: Difficulty) => void;
  onDeckQuiz?: (d: Deck) => void;
}

export function ArtifactView({
  attachment: a, mode, onMindMapChange, onMindMapTheme, onMindMapExpand, onOpenMap, onOpenExperiment, onOpenSource, onNewQuiz, onDeckQuiz,
}: ArtifactViewProps) {
  switch (a.kind) {
    case 'quiz':
      return <QuizCard quiz={a.quiz} quizId={a.quizId} onOpenSource={onOpenSource} onNewQuiz={onNewQuiz} />;
    case 'flashcards':
      return <FlashcardDeck deck={a.deck} deckId={a.deckId} onOpenSource={onOpenSource} onQuiz={onDeckQuiz} />;
    case 'exam_paper':
      return <ExamPaperCard kind={a.paperKind} exam={a.exam} historyId={a.historyId} books={a.books} topic={a.topic} />;
    case 'image':
      return (
        <div className="relative overflow-hidden rounded-2xl border border-border bg-background/60 p-2">
          <img src={a.dataUrl} alt={a.prompt} className={cn('w-auto rounded-xl', mode === 'panel' ? 'mx-auto max-h-[70vh]' : 'max-h-96')} />
          <a
            href={a.dataUrl}
            download="صورة-تعليمية.png"
            className="absolute left-4 top-4 inline-flex items-center gap-1 rounded-full bg-card/90 px-3 py-1.5 text-xs font-semibold text-foreground shadow"
          >
            <Download className="h-3.5 w-3.5" /> تنزيل
          </a>
        </div>
      );
    case 'mindmap':
      return (
        <MindMapEditor
          data={a.data}
          themeId={a.themeId}
          title={a.title}
          compact={mode === 'inline'}
          height={mode === 'panel' ? 'calc(100vh - 19rem)' : 400}
          onChange={onMindMapChange}
          onThemeChange={onMindMapTheme}
          onExpand={onMindMapExpand}
          onOpenFull={a.mapId && onOpenMap ? () => onOpenMap(a.mapId!) : undefined}
        />
      );
    case 'concept_map':
      return <ConceptGraph title={a.title} nodes={a.nodes} edges={a.edges} />;
    case 'table':
      return <SmartTable table={a.table} />;
    case 'experiment':
      return (
        <div className="rounded-3xl border border-border bg-card p-4">
          <p className="text-xs font-semibold text-primary">تجربة محسوبة</p>
          <p className="mb-2 text-base font-bold text-foreground">{a.result.title}</p>
          <div className="mb-3 flex flex-wrap gap-2">
            {a.result.metrics.slice(0, 4).map((m) => (
              <span key={m.label} className="rounded-full bg-muted px-2.5 py-1 text-xs text-foreground">
                {m.label}: <b>{Number.isFinite(m.value) ? Number(m.value.toFixed(3)) : m.value}</b>{m.unit ? ` ${m.unit}` : ''}
              </span>
            ))}
          </div>
          <button
            type="button"
            onClick={() => onOpenExperiment?.(a.result)}
            className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-br from-brand-from to-brand-to px-4 py-2 text-xs font-semibold text-primary-foreground"
          >
            <FlaskConical className="h-3.5 w-3.5" /> عرض التجربة والرسم البياني
          </button>
        </div>
      );
    case 'experiment_link':
      return (
        <a
          href={a.path}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-2 rounded-2xl border border-border bg-background/60 px-4 py-2 text-sm font-semibold text-primary hover:border-primary/50"
        >
          <FlaskConical className="h-4 w-4" /> افتح المختبر: {a.title}
        </a>
      );
  }
}
