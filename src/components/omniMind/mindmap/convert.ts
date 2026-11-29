import type { MindElixirData, NodeObj } from 'mind-elixir';
import { cleanScientificText } from '@/lib/text/cleanScientificText';

/** The shape the AI's generate_mindmap tool (and "expand with AI") returns. */
export interface AiMindNode {
  id?: string;
  label?: string;
  topic?: string;
  description?: string;
  formula?: string;
  children?: AiMindNode[];
}

const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

export function aiNodeToObj(n: AiMindNode, depth = 0): NodeObj {
  const topic = cleanScientificText(String(n.label ?? n.topic ?? '').trim()) || '—';
  const noteParts = [n.description, n.formula].filter(Boolean).map((s) => cleanScientificText(String(s)));
  return {
    id: uid(),
    topic,
    ...(noteParts.length ? { note: noteParts.join('\n') } : {}),
    // deep levels start collapsed so a big map opens readable instead of as a wall of nodes
    ...(depth >= 2 && n.children?.length ? { expanded: false } : {}),
    children: (n.children ?? []).slice(0, 12).map((c) => aiNodeToObj(c, depth + 1)),
  };
}

export function aiToMindData(rootTitle: string, nodes: AiMindNode[], subjectTitle?: string): MindElixirData {
  return {
    nodeData: {
      id: 'root',
      topic: cleanScientificText(rootTitle.trim()) || 'خريطة ذهنية',
      ...(subjectTitle ? { note: subjectTitle } : {}),
      children: nodes.slice(0, 10).map((n) => aiNodeToObj(n, 1)),
    },
    direction: 2,
  };
}

export function emptyMindData(title = 'فكرة رئيسية'): MindElixirData {
  return { nodeData: { id: 'root', topic: title, children: [] }, direction: 2 };
}

/** Plain outline of a branch, for asking the AI to expand it with context. */
export function pathToNode(root: NodeObj, id: string): string[] {
  const walk = (n: NodeObj, trail: string[]): string[] | null => {
    const here = [...trail, n.topic];
    if (n.id === id) return here;
    for (const c of n.children ?? []) {
      const found = walk(c, here);
      if (found) return found;
    }
    return null;
  };
  return walk(root, []) ?? [];
}

export function countNodes(n: NodeObj): number {
  return 1 + (n.children ?? []).reduce((s, c) => s + countNodes(c), 0);
}
