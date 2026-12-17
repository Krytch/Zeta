import type { DependencyEdge, Lesson } from "@platform/shared-types";

export interface GraphNodePosition {
  id: string;
  titleVi: string;
  moduleId: string;
  depth: number;
  x: number;
  y: number;
}

export interface GraphEdgePosition {
  fromId: string;
  toId: string;
  kind: DependencyEdge["kind"];
  noteVi?: string;
}

export interface GraphLayout {
  nodes: GraphNodePosition[];
  edges: GraphEdgePosition[];
  width: number;
  height: number;
}

const NODE_WIDTH = 180;
const NODE_HEIGHT = 48;
const COLUMN_GAP = 220;
const ROW_GAP = 74;
const MARGIN_X = 40;
const MARGIN_Y = 40;

/**
 * Deterministic layered layout for the curriculum closure. Cycles are tolerated by
 * ignoring back edges during depth calculation, so the view never hangs on bad data.
 */
export function layoutCurriculumGraph(
  lessons: readonly Lesson[],
  edges: readonly DependencyEdge[],
): GraphLayout {
  const sortedLessons = [...lessons].sort((a, b) => a.id.localeCompare(b.id));
  const known = new Set(sortedLessons.map((lesson) => lesson.id));
  const relevantEdges = edges
    .filter((edge) => known.has(edge.fromId) && known.has(edge.toId))
    .sort(
      (a, b) =>
        a.fromId.localeCompare(b.fromId) ||
        a.toId.localeCompare(b.toId) ||
        a.kind.localeCompare(b.kind),
    );

  const parents = new Map<string, string[]>();
  for (const edge of relevantEdges) {
    const list = parents.get(edge.toId) ?? [];
    list.push(edge.fromId);
    parents.set(edge.toId, list);
  }

  const depth = new Map<string, number>();
  const visiting = new Set<string>();
  const resolveDepth = (id: string): number => {
    const cached = depth.get(id);
    if (cached !== undefined) return cached;
    if (visiting.has(id)) return 0;
    visiting.add(id);
    let result = 0;
    for (const parent of parents.get(id) ?? []) {
      result = Math.max(result, resolveDepth(parent) + 1);
    }
    visiting.delete(id);
    depth.set(id, result);
    return result;
  };
  for (const lesson of sortedLessons) resolveDepth(lesson.id);

  const byDepth = new Map<number, Lesson[]>();
  for (const lesson of sortedLessons) {
    const level = depth.get(lesson.id) ?? 0;
    const group = byDepth.get(level) ?? [];
    group.push(lesson);
    byDepth.set(level, group);
  }

  const nodes: GraphNodePosition[] = [];
  let maxRows = 0;
  let maxDepth = 0;
  for (const [level, group] of [...byDepth.entries()].sort((a, b) => a[0] - b[0])) {
    maxDepth = Math.max(maxDepth, level);
    maxRows = Math.max(maxRows, group.length);
    group.sort(
      (a, b) => a.moduleId.localeCompare(b.moduleId) || a.titleVi.localeCompare(b.titleVi),
    );
    group.forEach((lesson, index) => {
      nodes.push({
        id: lesson.id,
        titleVi: lesson.titleVi,
        moduleId: lesson.moduleId,
        depth: level,
        x: MARGIN_X + level * COLUMN_GAP,
        y: MARGIN_Y + index * ROW_GAP,
      });
    });
  }

  return {
    nodes,
    edges: relevantEdges.map((edge) => ({
      fromId: edge.fromId,
      toId: edge.toId,
      kind: edge.kind,
      ...(edge.noteVi ? { noteVi: edge.noteVi } : {}),
    })),
    width: MARGIN_X * 2 + maxDepth * COLUMN_GAP + NODE_WIDTH,
    height: MARGIN_Y * 2 + Math.max(0, maxRows - 1) * ROW_GAP + NODE_HEIGHT,
  };
}
