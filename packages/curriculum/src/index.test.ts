import { describe, expect, it } from "vitest";
import {
  CURRICULUM,
  getLesson,
  layoutCurriculumGraph,
  prerequisitesOf,
  requiredClosure,
  searchLessons,
  validateCurriculum,
} from "./index";

describe("curriculum integrity", () => {
  it("has no broken prerequisite, exercise or reference link", () => {
    expect(validateCurriculum()).toEqual([]);
  });

  it("keeps the documented Fenwick prerequisite chain", () => {
    expect(requiredClosure("fenwick-tree")).toContain("cpp-io");
    expect(requiredClosure("fenwick-tree")).toContain("prefix-sum");
    expect(prerequisitesOf("fenwick-tree", "required")).toEqual(["prefix-sum"]);
  });

  it("searches accent-free Vietnamese", () => {
    expect(searchLessons("nhap xuat").map((l) => l.id)).toContain("cpp-io");
    expect(searchLessons("tong tien to").map((l) => l.id)).toContain("prefix-sum");
  });

  it("ships full 19-part lesson template and real C++17 code for C++ lessons", () => {
    for (const lesson of CURRICULUM.lessons) {
      if ((lesson.language ?? "cpp") === "python") {
        expect(lesson.pythonCode?.trim().length ?? 0).toBeGreaterThan(0);
        expect(lesson.steps.length).toBeGreaterThanOrEqual(6);
        expect(getLesson(lesson.id)).toBe(lesson);
        continue;
      }
      expect(lesson.steps.length).toBe(19);
      expect(lesson.cpp17Code).toContain("int main()");
      expect(lesson.cpp17Code).toContain("#include");
      expect(getLesson(lesson.id)).toBe(lesson);
    }
  });

  it("lays out every lesson exactly once with valid edge endpoints", () => {
    const layout = layoutCurriculumGraph(CURRICULUM.lessons, CURRICULUM.edges);
    expect(layout.nodes).toHaveLength(CURRICULUM.lessons.length);
    expect(new Set(layout.nodes.map((node) => node.id)).size).toBe(layout.nodes.length);
    const positions = new Map(layout.nodes.map((node) => [node.id, node]));
    for (const edge of layout.edges) {
      const from = positions.get(edge.fromId);
      const to = positions.get(edge.toId);
      expect(from).toBeDefined();
      expect(to).toBeDefined();
      if (from && to && edge.kind === "required") expect(from.x).toBeLessThan(to.x);
    }
    for (const node of layout.nodes) {
      expect(Number.isFinite(node.x)).toBe(true);
      expect(Number.isFinite(node.y)).toBe(true);
      expect(node.x + 180).toBeLessThanOrEqual(layout.width);
      expect(node.y + 48).toBeLessThanOrEqual(layout.height);
    }
  });

  it("includes every C++ lesson in its mapset and connected knowledge graph", () => {
    const cppLessons = CURRICULUM.lessons.filter((lesson) => (lesson.language ?? "cpp") === "cpp");
    const cppIds = new Set(cppLessons.map((lesson) => lesson.id));
    const cppEdges = CURRICULUM.edges.filter(
      (edge) => cppIds.has(edge.fromId) && cppIds.has(edge.toId),
    );
    const cppModules = CURRICULUM.modules.filter((module) =>
      module.lessonIds.some((id) => cppIds.has(id)),
    );
    const mapsetLessonIds = new Set(cppModules.flatMap((module) => module.lessonIds));
    const graph = layoutCurriculumGraph(cppLessons, cppEdges);

    expect(cppLessons.every((lesson) => mapsetLessonIds.has(lesson.id))).toBe(true);
    expect(graph.nodes.map((node) => node.id).sort()).toEqual([...cppIds].sort());
    expect(
      cppLessons.every((lesson) =>
        cppEdges.some((edge) => edge.fromId === lesson.id || edge.toId === lesson.id),
      ),
    ).toBe(true);
  });

  it("only references verified resource roots or verified VNOI/CP-Algorithms pages", () => {
    const allowed = new Set([
      "https://cses.fi/problemset/",
      "https://usaco.guide/",
      "https://vnoi.info/wiki/algo/basic/prefix-sum.md",
      "https://cp-algorithms.com/data_structures/fenwick.html",
      "https://cp-algorithms.com/",
      "https://codeforces.com/problemset",
      "https://atcoder.jp/contests/",
      "https://docs.python.org/3/tutorial/",
      "https://docs.python.org/3/reference/",
      "https://docs.python.org/3/library/",
      "https://docs.python.org/3/",
    ]);
    for (const lesson of CURRICULUM.lessons) {
      for (const reference of lesson.references) expect(allowed.has(reference)).toBe(true);
    }
  });
});
