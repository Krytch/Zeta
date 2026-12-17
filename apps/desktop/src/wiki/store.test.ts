import { describe, expect, it, vi } from "vitest";
import {
  EXTERNAL_PROBLEMS,
  WIKI_ARTICLES,
  searchWikiArticles,
  validateWikiArticle,
  type WikiArticle,
  type WikiStore,
} from "@platform/knowledge";
import { getReading, markReading, mergeWikiArticles, newDraft, upsertArticle } from "./store";

vi.mock("../adapters/platform", () => ({
  platform: {
    getSetting: async () => null,
    setSetting: async () => 1,
  },
}));

function cloneSeed(seed: WikiArticle, overrides: Partial<WikiArticle>): WikiArticle {
  return {
    ...seed,
    ...overrides,
    tags: [...(overrides.tags ?? seed.tags)],
    prerequisites: [...(overrides.prerequisites ?? seed.prerequisites)],
    relatedArticleIds: [...(overrides.relatedArticleIds ?? seed.relatedArticleIds)],
    lessonIds: [...(overrides.lessonIds ?? seed.lessonIds)],
    problemIds: [...(overrides.problemIds ?? seed.problemIds)],
    examples: seed.examples.map((example) => ({ ...example })),
    traces: seed.traces.map((trace) => ({ ...trace, steps: [...trace.steps] })),
    visualizations: seed.visualizations.map((visualization) => ({ ...visualization })),
    implementations: seed.implementations.map((implementation) => ({ ...implementation })),
    references: seed.references.map((reference) => ({ ...reference })),
  };
}

describe("local wiki store", () => {
  it("autosaves an empty draft without exposing it as a published lesson", () => {
    const draft = newDraft("cpp", "cpp-fundamentals");
    const merged = mergeWikiArticles(WIKI_ARTICLES, [draft]);
    const issues = validateWikiArticle(draft, merged);

    expect(draft.status).toBe("draft");
    expect(draft.traces).toEqual([]);
    expect(draft.visualizations).toEqual([]);
    expect(merged.some((article) => article.id === draft.id)).toBe(true);
    expect(issues.some((issue) => issue.level === "error" && issue.message === "Lý thuyết quá ngắn/trống")).toBe(true);
    expect(searchWikiArticles(merged, { query: "bai viet moi", status: "published" }).some((hit) => hit.article.id === draft.id)).toBe(false);
  });

  it("supports create → draft → preview → publish → search → bookmark → related problem", () => {
    const seed = WIKI_ARTICLES.find((article) => article.id === "wiki-cpp-complexity");
    if (!seed) throw new Error("Thiếu bài wiki mẫu wiki-cpp-complexity");

    const draft = newDraft("cpp", seed.categoryId);
    const content = cloneSeed(seed, {
      id: draft.id,
      slug: "bai-kiem-thuat-xuat-ban",
      titleVi: "Bài kiểm thử xuất bản",
      summaryVi: "Bài viết dùng để kiểm thử luồng tạo nháp, xem trước và publish trong wiki.",
      chapterVi: "Chương kiểm thử · Xuất bản",
      chapterOrder: 99,
    });
    const store: WikiStore = { articles: [], revisions: [], reading: [] };

    const draftIssues = validateWikiArticle({ ...content, status: "draft" }, WIKI_ARTICLES).filter((issue) => issue.level === "error");
    expect(draftIssues).toEqual([]);

    const saved = upsertArticle(store, { ...content, status: "draft" }, "Autosave bản nháp");
    const savedArticle = saved.articles.find((article) => article.id === draft.id);
    expect(savedArticle?.status).toBe("draft");
    expect(savedArticle?.version).toBe(1);
    expect(saved.revisions[0]?.noteVi).toBe("Autosave bản nháp");

    const previewIssues = validateWikiArticle(savedArticle ?? content, mergeWikiArticles(WIKI_ARTICLES, saved.articles)).filter((issue) => issue.level === "error");
    expect(previewIssues).toEqual([]);

    const bookmarked = markReading(saved, draft.id, { bookmarked: true, lastOpenedAt: "2026-12-15T00:00:00.000Z" });
    expect(getReading(bookmarked, draft.id)?.bookmarked).toBe(true);

    const published = upsertArticle(bookmarked, content, "Publish bài viết");
    const publishedArticle = published.articles.find((article) => article.id === draft.id);
    expect(publishedArticle?.status).toBe("published");
    expect(publishedArticle?.version).toBe(2);
    expect(published.revisions.length).toBe(2);
    expect(getReading(published, draft.id)?.bookmarked).toBe(true);

    const merged = mergeWikiArticles(WIKI_ARTICLES, published.articles);
    const hits = searchWikiArticles(merged, { query: "xuat ban", track: "cpp", status: "published" });
    expect(hits.some((hit) => hit.article.id === draft.id)).toBe(true);

    const problemId = content.problemIds[0];
    expect(problemId).toBeDefined();
    expect(EXTERNAL_PROBLEMS.find((problem) => problem.id === problemId)?.url).toMatch(/^https?:\/\//);
  });
});
