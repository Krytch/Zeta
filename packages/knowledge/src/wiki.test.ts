import { describe, expect, it } from "vitest";
import {
  PYTHON_ENCYCLOPEDIA_ARTICLES,
  WIKI_ARTICLES,
  WIKI_CATEGORIES,
  linkWikiChapters,
  slugifyWiki,
  wikiCategoriesForTrack,
  type WikiArticle,
} from "./wiki";
import { CHAPTER_ARTICLES } from "./wiki-chapters";
import { EXTERNAL_PROBLEMS } from "./index";
import { validateWikiArticles } from "./wiki-quality";
import { searchWikiArticles } from "./wiki-search";

describe("wiki catalog", () => {
  it("has both tracks and required categories", () => {
    const cpp = wikiCategoriesForTrack("cpp").map((c) => c.titleVi);
    const py = wikiCategoriesForTrack("python").map((c) => c.titleVi);
    expect(cpp).toEqual(
      expect.arrayContaining(["Nền tảng", "STL", "Đồ thị", "Quy hoạch động", "Cây", "Xử lý chuỗi"]),
    );
    expect(py).toEqual(
      expect.arrayContaining([
        "Nền tảng Python",
        "Hàm",
        "Collections",
        "Nền tảng AI",
        "NumPy",
        "Bách khoa Python",
      ]),
    );
    expect(new Set(WIKI_CATEGORIES.map((c) => c.id)).size).toBe(WIKI_CATEGORIES.length);
  });

  it("articles have required fields and valid relations", () => {
    const issues = validateWikiArticles(WIKI_ARTICLES);
    const errors = issues.filter((i) => i.level === "error");
    expect(errors).toEqual([]);
    for (const a of WIKI_ARTICLES) {
      expect(a.slug).toBe(slugifyWiki(a.slug));
      expect(a.titleVi.length).toBeGreaterThan(0);
      expect(a.summaryVi.length).toBeGreaterThan(10);
      if (a.sourceMarkdown === undefined) {
        expect(a.theoryVi.length).toBeGreaterThan(30);
        expect(a.examples.length).toBeGreaterThan(0);
        expect(a.implementations.length).toBeGreaterThan(0);
      } else {
        expect(a.sourceMarkdown.length).toBeGreaterThan(100);
      }
      expect(a.references.length).toBeGreaterThan(0);
    }
  });

  it("does not fabricate lesson/problem relations", () => {
    const ids = new Set(WIKI_ARTICLES.map((a) => a.id));
    for (const a of WIKI_ARTICLES) {
      for (const rel of a.relatedArticleIds) expect(ids.has(rel)).toBe(true);
      for (const pre of a.prerequisites) expect(ids.has(pre)).toBe(true);
      for (const ref of a.references) expect(ref.url).toMatch(/^https?:\/\//);
    }
  });

  it("search ranks title matches and supports filters", () => {
    const hits = searchWikiArticles(WIKI_ARTICLES, { query: "binary search", track: "cpp" });
    expect(hits.length).toBeGreaterThan(0);
    expect(hits[0]?.article.id).toBe("wiki-cpp-binary-search");
    const py = searchWikiArticles(WIKI_ARTICLES, { query: "hàm", track: "python" });
    expect(py.some((h) => h.article.track === "python")).toBe(true);
    expect(py.every((h) => h.article.track === "python")).toBe(true);
    const sourceHits = searchWikiArticles(WIKI_ARTICLES, { query: "bytecode", track: "python" });
    expect(sourceHits.some((hit) => hit.article.id === "wiki-py-encyclopedia-chapter-01")).toBe(
      true,
    );
  });

  it("provides blueprint chapters for every category without duplicate order", () => {
    expect(CHAPTER_ARTICLES.length).toBe(83);
    expect(WIKI_ARTICLES.length).toBe(101);
    expect(new Set(CHAPTER_ARTICLES.map((a) => a.categoryId))).toEqual(
      new Set(
        WIKI_CATEGORIES.filter((category) => category.id !== "py-encyclopedia").map(
          (category) => category.id,
        ),
      ),
    );

    const byCategory = new Map<string, WikiArticle[]>();
    for (const article of WIKI_ARTICLES) {
      if (!article.chapterOrder) continue;
      const rows = byCategory.get(article.categoryId) ?? [];
      rows.push(article);
      byCategory.set(article.categoryId, rows);
    }
    for (const [categoryId, rows] of byCategory) {
      const orders = rows.map((a) => a.chapterOrder);
      expect(new Set(orders).size, `duplicate chapter order in ${categoryId}`).toBe(orders.length);
      expect(
        new Set(rows.map((a) => a.chapterVi)).size,
        `duplicate chapter title in ${categoryId}`,
      ).toBe(rows.length);
    }

    for (const article of CHAPTER_ARTICLES) {
      expect(article.chapterVi).toMatch(/^Chương \d+ · /);
      expect(article.chapterOrder).toBeTypeOf("number");
      expect(article.chapterOrder ?? 0).toBeGreaterThan(0);
      expect(article.traces.length).toBe(1);
      expect(article.visualizations.length).toBe(1);
      expect(article.visualizations[0]?.kind).toBe("table");
      for (const step of article.traces[0]?.steps ?? []) {
        expect(article.visualizations[0]?.content).toContain(step);
      }
    }
  });

  it("imports the Python encyclopedia without losing chapters, tables, code or Vietnamese text", () => {
    expect(PYTHON_ENCYCLOPEDIA_ARTICLES).toHaveLength(11);
    const source = PYTHON_ENCYCLOPEDIA_ARTICLES.map((article) => article.sourceMarkdown ?? "").join(
      "\n",
    );
    expect(
      PYTHON_ENCYCLOPEDIA_ARTICLES.filter((article) => article.chapterOrder !== 0),
    ).toHaveLength(10);
    expect((source.match(/```python/g) ?? []).length).toBe(43);
    expect((source.match(/^\| ---/gm) ?? []).length).toBe(9);
    expect(source).toContain("### Chương 10. Rẽ nhánh và vòng lặp");
    expect(source).toContain("Unicode");
    expect(source).not.toContain("\uFFFD");
    expect(PYTHON_ENCYCLOPEDIA_ARTICLES.every((article) => article.sourceMarkdown?.trim())).toBe(
      true,
    );
  });

  it("links chapters as explicit acyclic learning edges", () => {
    const firstBefore = WIKI_ARTICLES[0];
    const linked = linkWikiChapters(WIKI_ARTICLES);
    expect(validateWikiArticles(linked).filter((i) => i.level === "error")).toEqual([]);
    expect(WIKI_ARTICLES[0]).toBe(firstBefore);

    for (const category of WIKI_CATEGORIES) {
      const chapters = linked
        .filter((a) => a.categoryId === category.id)
        .slice()
        .sort((a, b) => (a.chapterOrder ?? 0) - (b.chapterOrder ?? 0));
      for (let index = 0; index + 1 < chapters.length; index++) {
        expect(chapters[index]?.relatedArticleIds).toContain(chapters[index + 1]?.id);
      }
    }
  });

  it("keeps external problem relations as metadata-only links", () => {
    const problemIds = new Set(EXTERNAL_PROBLEMS.map((p) => p.id));
    for (const article of WIKI_ARTICLES) {
      for (const problemId of article.problemIds) {
        expect(problemIds.has(problemId)).toBe(true);
        expect(EXTERNAL_PROBLEMS.find((p) => p.id === problemId)?.url).toMatch(/^https?:\/\//);
      }
    }
  });
});
