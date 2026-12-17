import { normalizeVietnamese } from "@platform/core";
import type { CurriculumModule, DependencyEdge, Lesson, Problem } from "@platform/shared-types";
import {
  DEPENDENCY_EDGES as BASE_EDGES,
  LESSONS as BASE_LESSONS,
  PLACEHOLDER_LESSON_IDS,
  PROBLEMS as BASE_PROBLEMS,
} from "./seed.ts";
import { EXTRA_EDGES, EXTRA_LESSONS, EXTRA_MODULES, EXTRA_PROBLEMS } from "./seed-extra.ts";
import { pythonLessons, pythonTracks, PYTHON_DEPENDENCIES } from "./seed-python.ts";
import {
  EXTRA_PYTHON_DEPENDENCIES,
  EXTRA_PYTHON_LESSONS,
  EXTRA_PYTHON_MODULES,
} from "./seed-python-extra.ts";

export { PLACEHOLDER_LESSON_IDS } from "./seed.ts";
export { EXTRA_EDGES, EXTRA_LESSONS, EXTRA_MODULES, EXTRA_PROBLEMS } from "./seed-extra.ts";
export {
  PYTHON_DEPENDENCIES as PYTHON_EDGES,
  pythonLessons as PYTHON_LESSONS,
  pythonTracks as PYTHON_MODULES,
} from "./seed-python.ts";
export {
  EXTRA_PYTHON_DEPENDENCIES,
  EXTRA_PYTHON_LESSONS,
  EXTRA_PYTHON_MODULES,
} from "./seed-python-extra.ts";
export { layoutCurriculumGraph } from "./graph.ts";
export type { GraphEdgePosition, GraphLayout, GraphNodePosition } from "./graph.ts";

export const MODULES: readonly CurriculumModule[] = [
  ...EXTRA_MODULES,
  ...(pythonTracks as unknown as CurriculumModule[]),
  ...EXTRA_PYTHON_MODULES,
];
export const LESSONS: readonly Lesson[] = [
  ...BASE_LESSONS,
  ...EXTRA_LESSONS,
  ...(pythonLessons as unknown as Lesson[]),
  ...EXTRA_PYTHON_LESSONS,
];
export const PROBLEMS: readonly Problem[] = [...BASE_PROBLEMS, ...EXTRA_PROBLEMS];
export const DEPENDENCY_EDGES: readonly DependencyEdge[] = [
  ...BASE_EDGES,
  ...EXTRA_EDGES,
  ...PYTHON_DEPENDENCIES,
  ...EXTRA_PYTHON_DEPENDENCIES,
];

export interface CurriculumData {
  modules: readonly CurriculumModule[];
  lessons: readonly Lesson[];
  problems: readonly Problem[];
  edges: readonly DependencyEdge[];
}

export const CURRICULUM: CurriculumData = {
  modules: MODULES,
  lessons: LESSONS,
  problems: PROBLEMS,
  edges: DEPENDENCY_EDGES,
};

export function getLesson(id: string): Lesson | undefined {
  return LESSONS.find((lesson) => lesson.id === id);
}

export function prerequisitesOf(id: string, kind?: DependencyEdge["kind"]): string[] {
  return DEPENDENCY_EDGES.filter((edge) => edge.toId === id && (!kind || edge.kind === kind)).map(
    (edge) => edge.fromId,
  );
}

/** Required prerequisites, recursively, with cycle protection. */
export function requiredClosure(id: string): string[] {
  const seen = new Set<string>();
  const stack = [id];
  while (stack.length > 0) {
    const current = stack.pop();
    if (!current || seen.has(current)) continue;
    seen.add(current);
    stack.push(...prerequisitesOf(current, "required"));
  }
  seen.delete(id);
  return [...seen];
}

export function searchLessons(query: string): Lesson[] {
  const needle = normalizeVietnamese(query);
  if (!needle) return [...LESSONS];
  return LESSONS.filter((lesson) =>
    normalizeVietnamese(`${lesson.titleVi} ${lesson.titleEn} ${lesson.summaryVi}`).includes(needle),
  );
}

export interface CurriculumIssue {
  code: "missing-lesson" | "bad-reference" | "duplicate-id" | "missing-problem";
  detail: string;
}

export function validateCurriculum(data: CurriculumData = CURRICULUM): CurriculumIssue[] {
  const issues: CurriculumIssue[] = [];
  const lessonIds = data.lessons.map((lesson) => lesson.id);
  const known = new Set([...lessonIds, ...PLACEHOLDER_LESSON_IDS]);
  const duplicates = lessonIds.filter((id, index) => lessonIds.indexOf(id) !== index);
  for (const id of duplicates) issues.push({ code: "duplicate-id", detail: id });
  for (const module of data.modules) {
    for (const lessonId of module.lessonIds) {
      if (!known.has(lessonId)) {
        issues.push({ code: "missing-lesson", detail: `${module.id} -> ${lessonId}` });
      }
    }
  }
  for (const edge of data.edges) {
    if (!known.has(edge.fromId))
      issues.push({ code: "missing-lesson", detail: `edge from ${edge.fromId}` });
    if (!known.has(edge.toId))
      issues.push({ code: "missing-lesson", detail: `edge to ${edge.toId}` });
  }
  for (const lesson of data.lessons) {
    for (const prerequisite of lesson.prerequisites) {
      if (!known.has(prerequisite)) {
        issues.push({ code: "missing-lesson", detail: `${lesson.id} -> ${prerequisite}` });
      }
    }
    for (const exercise of lesson.exercises) {
      if (!data.problems.some((problem) => problem.id === exercise)) {
        issues.push({ code: "missing-problem", detail: `${lesson.id} -> ${exercise}` });
      }
    }
    for (const reference of lesson.references) {
      if (!reference.startsWith("https://")) {
        issues.push({ code: "bad-reference", detail: `${lesson.id} -> ${reference}` });
      }
    }
  }
  return issues;
}
