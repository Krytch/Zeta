import { normalizeVietnamese } from "@platform/core";
import type { WikiArticle, WikiTrack } from "./wiki";

export interface WikiSearchOptions {
  query?: string;
  track?: WikiTrack;
  categoryId?: string;
  tag?: string;
  status?: "draft" | "published" | "all";
  limit?: number;
}

export interface WikiSearchHit {
  article: WikiArticle;
  score: number;
}

export function searchWikiArticles(
  articles: readonly WikiArticle[],
  options: WikiSearchOptions = {},
): WikiSearchHit[] {
  const q = normalizeVietnamese(options.query ?? "").trim();
  const terms = q ? q.split(/\s+/).filter(Boolean) : [];
  const limit = options.limit ?? 100;
  const status = options.status ?? "published";
  const hits: WikiSearchHit[] = [];

  for (const article of articles) {
    if (options.track && article.track !== options.track) continue;
    if (options.categoryId && article.categoryId !== options.categoryId) continue;
    if (status !== "all" && article.status !== status) continue;
    if (
      options.tag &&
      !article.tags.some((t) => normalizeVietnamese(t) === normalizeVietnamese(options.tag ?? ""))
    )
      continue;

    let score = 0;
    if (terms.length === 0) {
      score = 1;
    } else {
      const title = normalizeVietnamese(article.titleVi);
      const summary = normalizeVietnamese(article.summaryVi);
      const tags = normalizeVietnamese(article.tags.join(" "));
      const cat = normalizeVietnamese(article.categoryId);
      const body = normalizeVietnamese(
        [
          article.theoryVi,
          article.mathVi,
          article.complexityVi,
          article.applicationsVi,
          article.commonMistakesVi,
          article.sourceMarkdown ?? "",
        ].join(" "),
      );
      for (const term of terms) {
        if (title === term) score += 20;
        if (title.includes(term)) score += 10;
        if (tags.includes(term)) score += 6;
        if (cat.includes(term)) score += 4;
        if (summary.includes(term)) score += 3;
        if (body.includes(term)) score += 1;
      }
      if (score === 0) continue;
    }
    hits.push({ article, score });
  }

  hits.sort(
    (a, b) => b.score - a.score || a.article.titleVi.localeCompare(b.article.titleVi, "vi"),
  );
  return hits.slice(0, limit);
}

export function suggestWikiArticles(
  articles: readonly WikiArticle[],
  query: string,
  options: Omit<WikiSearchOptions, "query"> = {},
): WikiArticle[] {
  if (!query.trim()) return [];
  return searchWikiArticles(articles, { ...options, query, limit: 6 }).map((h) => h.article);
}
