import { describe, expect, it } from "vitest";
import { CURRICULUM } from "@platform/curriculum";
import {
  ALG0_ALGORITHMS,
  EXTERNAL_PROBLEMS,
  KNOWLEDGE_ENTRIES,
  KNOWLEDGE_SOURCES,
  PROBLEM_CATEGORIES,
  ROADMAP_TOPIC_COUNT,
  VISUALGO_MODULES,
  VNOI_ROADMAP,
  getKnowledgeEntry,
  knowledgeStats,
  levelLabel,
  searchExternalProblems,
  searchKnowledge,
} from "./index";

const lessonIds = new Set(CURRICULUM.lessons.map((lesson) => lesson.id));

describe("knowledge catalog integrity", () => {
  it("records provenance for every source and keeps source ids unique", () => {
    const ids = KNOWLEDGE_SOURCES.map((source) => source.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const source of KNOWLEDGE_SOURCES) {
      expect(source.homepage).toMatch(/^https:\/\//);
      expect(source.termsUrl).toMatch(/^https:\/\//);
      expect(source.licenseVi.length).toBeGreaterThan(10);
      expect(source.attributionVi.length).toBeGreaterThan(5);
    }
  });

  it("imports the VNOI roadmap snapshot (1★–3★ scope, verified links)", () => {
    expect(VNOI_ROADMAP.length).toBe(26);
    expect(ROADMAP_TOPIC_COUNT).toBe(115);
    for (const section of VNOI_ROADMAP) {
      expect(section.topics.length).toBeGreaterThan(0);
      for (const topic of section.topics) {
        expect(topic.titleVi.length).toBeGreaterThan(0);
        expect(topic.sourceDifficulty).toBeGreaterThanOrEqual(1);
        expect(topic.sourceDifficulty).toBeLessThanOrEqual(3);
        if (topic.articleUrl) {
          expect(topic.articleUrl.startsWith("https://wiki.vnoi.info/")).toBe(true);
        }
      }
    }
  });

  it("keeps every problem link on its own judge host", () => {
    const hosts: Record<string, string> = {
      cses: "https://cses.fi/problemset/task/",
      "vnoi-oj": "https://oj.vnoi.info/problem/",
      "chuyentin-oj": "https://oj.chuyentin.pro/problem/",
    };
    const seen = new Set<string>();
    for (const problem of EXTERNAL_PROBLEMS) {
      expect(problem.title.length).toBeGreaterThan(0);
      expect(problem.url.startsWith(hosts[problem.source] ?? "")).toBe(true);
      expect(seen.has(problem.id)).toBe(false);
      seen.add(problem.id);
      if (problem.level !== null) {
        expect(problem.level).toBeGreaterThanOrEqual(0);
        expect(problem.level).toBeLessThanOrEqual(7);
      }
    }
  });

  it("contains the fetched CSES and OJ snapshots", () => {
    const stats = knowledgeStats();
    expect(stats.csesProblems).toBeGreaterThanOrEqual(300);
    expect(stats.vnoiProblems).toBeGreaterThanOrEqual(1000);
    expect(stats.chuyentinProblems).toBeGreaterThanOrEqual(1000);
    expect(stats.algorithms).toBe(51);
    expect(stats.visualizers).toBeGreaterThanOrEqual(24);
    expect(stats.vnoiEncyclopediaArticles).toBe(98);
    expect(Number.isNaN(Date.parse(stats.fetchedAt))).toBe(false);
  });

  it("registers python-docs as a link-only source with provenance", () => {
    const py = KNOWLEDGE_SOURCES.find((source) => source.id === "python-docs");
    expect(py).toBeDefined();
    expect(py?.homepage).toBe("https://docs.python.org/3/");
    expect(py?.retrieval).toBe("link-only");
    expect(py?.termsUrl).toMatch(/^https:\/\//);
    const pyEntries = KNOWLEDGE_ENTRIES.filter((e) => e.sourceId === "python-docs");
    expect(pyEntries.length).toBeGreaterThanOrEqual(8);
    expect(pyEntries.every((e) => typeof e.url === "string" && e.url.startsWith("https://"))).toBe(
      true,
    );
    expect(pyEntries.some((e) => e.url === "https://docs.python.org/3/tutorial/")).toBe(true);
  });

  it("links external algorithm catalogs only to existing lessons", () => {
    const all = [...ALG0_ALGORITHMS, ...VISUALGO_MODULES];
    const ids = new Set(all.map((item) => item.id));
    expect(ids.size).toBe(all.length);
    for (const item of all) {
      expect(item.url).toMatch(/^https:\/\//);
      expect(item.titleVi.length).toBeGreaterThan(0);
      for (const lessonId of item.lessonIds) {
        expect(lessonIds.has(lessonId)).toBe(true);
      }
    }
    for (const algorithm of ALG0_ALGORITHMS) {
      expect(algorithm.url.startsWith("https://alg0.dev/")).toBe(true);
    }
    for (const module of VISUALGO_MODULES) {
      expect(module.url.startsWith("https://visualgo.net/en/")).toBe(true);
    }
  });

  it("has a searchable entry for each lesson, algorithm module and problem category", () => {
    for (const lesson of CURRICULUM.lessons) {
      expect(getKnowledgeEntry(`lesson:${lesson.id}`)).toBeDefined();
    }
    for (const algorithm of ALG0_ALGORITHMS) {
      expect(getKnowledgeEntry(algorithm.id)).toBeDefined();
    }
    expect(PROBLEM_CATEGORIES.length).toBeGreaterThan(20);
    const vnoiArticles = KNOWLEDGE_ENTRIES.filter((entry) => entry.kind === "encyclopedia");
    expect(vnoiArticles).toHaveLength(98);
    expect(
      vnoiArticles.every(
        (entry) =>
          entry.sourceId === "vnoi-wiki" && entry.url?.startsWith("https://wiki.vnoi.info/"),
      ),
    ).toBe(true);
    const entryIds = KNOWLEDGE_ENTRIES.map((entry) => entry.id);
    expect(new Set(entryIds).size).toBe(entryIds.length);
  });

  it("formats normalized levels without claiming false precision", () => {
    expect(levelLabel(null)).toContain("Chưa xếp");
    expect(levelLabel(3)).toContain("Trung cấp");
    expect(levelLabel(7)).toContain("Olympiad");
  });
});

describe("knowledge search", () => {
  it("finds a lesson, roadmap topic and visualizer for fenwick", () => {
    const hits = searchKnowledge({ query: "fenwick" });
    expect(hits.some((hit) => hit.id === "lesson:fenwick-tree")).toBe(true);
    expect(hits.some((hit) => hit.kind === "visualizer")).toBe(true);
  });

  it("searches accent-free Vietnamese including đ/Đ", () => {
    const hits = searchKnowledge({ query: "do thi" });
    expect(hits.some((hit) => hit.kind === "lesson")).toBe(true);
    const reverse = searchKnowledge({ query: "đồ thị" });
    expect(reverse.length).toBeGreaterThan(0);
  });

  it("finds metadata-only VNOI encyclopedia entries", () => {
    const hits = searchKnowledge({ query: "thuật toán euclid", kinds: ["encyclopedia"] });
    expect(hits.some((entry) => entry.title === "Thuật toán Euclid")).toBe(true);
  });

  it("filters by kind and source", () => {
    const lessons = searchKnowledge({ query: "sap xep", kinds: ["lesson"] });
    expect(lessons.length).toBeGreaterThan(0);
    expect(lessons.every((hit) => hit.kind === "lesson")).toBe(true);
    const alg0 = searchKnowledge({ query: "sort", sources: ["alg0"] });
    expect(alg0.length).toBeGreaterThan(0);
    expect(alg0.every((hit) => hit.sourceId === "alg0")).toBe(true);
  });

  it("filters problem metadata by source, category and level", () => {
    const cses = searchExternalProblems({ sources: ["cses"], limit: 20 });
    expect(cses.length).toBeGreaterThan(0);
    expect(cses.every((problem) => problem.source === "cses")).toBe(true);

    const easy = searchExternalProblems({ minLevel: 0, maxLevel: 2, limit: 20 });
    expect(easy.every((problem) => problem.level !== null && problem.level <= 2)).toBe(true);

    const category = PROBLEM_CATEGORIES[0];
    expect(category).toBeDefined();
    if (category) {
      const inCategory = searchExternalProblems({
        sources: [category.source],
        categories: [category.category],
        limit: 10,
      });
      expect(inCategory.every((problem) => problem.category === category.category)).toBe(true);
    }
  });

  it("returns stable empty results for impossible filters", () => {
    expect(searchExternalProblems({ query: "zzzzzzzz-no-such-problem" })).toEqual([]);
    expect(searchKnowledge({ query: "zzzzzzzz-no-such-topic" })).toEqual([]);
  });
});
