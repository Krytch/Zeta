import { CURRICULUM } from "@platform/curriculum";
import type { WikiArticle } from "./wiki";
import { getWikiCategory } from "./wiki";

export interface WikiQualityIssue {
  level: "error" | "warning";
  articleId?: string;
  message: string;
}

function isNonEmpty(value: string | undefined | null): boolean {
  return typeof value === "string" && value.trim().length > 0;
}

export function validateWikiArticle(
  article: WikiArticle,
  all: readonly WikiArticle[],
): WikiQualityIssue[] {
  const issues: WikiQualityIssue[] = [];
  const id = article.id;
  const req = (ok: boolean, msg: string) => {
    if (!ok) issues.push({ level: "error", articleId: id, message: msg });
  };
  const warn = (ok: boolean, msg: string) => {
    if (!ok) issues.push({ level: "warning", articleId: id, message: msg });
  };

  req(isNonEmpty(article.titleVi), "Thiếu tiêu đề");
  req(isNonEmpty(article.slug), "Thiếu slug");
  req(isNonEmpty(article.summaryVi), "Thiếu tóm tắt");
  req(isNonEmpty(article.categoryId), "Thiếu chuyên mục");
  req(!!getWikiCategory(article.categoryId), "Chuyên mục không hợp lệ");
  req(getWikiCategory(article.categoryId)?.track === article.track, "Chuyên mục không thuộc track");
  if (article.sourceMarkdown !== undefined) {
    req(isNonEmpty(article.sourceMarkdown), "Nội dung nguồn trống");
  } else {
    req(
      isNonEmpty(article.theoryVi) && article.theoryVi.trim().length >= 30,
      "Lý thuyết quá ngắn/trống",
    );
    req(isNonEmpty(article.mathVi), "Thiếu giải thích toán học");
    req(article.examples.length > 0, "Thiếu ví dụ");
    req(isNonEmpty(article.complexityVi), "Thiếu phân tích độ phức tạp");
    req(isNonEmpty(article.correctnessVi), "Thiếu giải thích tính đúng");
    req(article.implementations.length > 0, "Thiếu code minh họa");
    req(isNonEmpty(article.edgeCasesVi), "Thiếu edge cases");
    req(isNonEmpty(article.commonMistakesVi), "Thiếu lỗi thường gặp");
    req(isNonEmpty(article.applicationsVi), "Thiếu ứng dụng");
  }
  req(Array.isArray(article.references), "Thiếu references");
  req(article.status === "draft" || article.status === "published", "Trạng thái không hợp lệ");

  const ids = new Set(all.map((a) => a.id));
  for (const pre of article.prerequisites) req(ids.has(pre), `Prerequisite không tồn tại: ${pre}`);
  for (const rel of article.relatedArticleIds)
    req(ids.has(rel), `Related article không tồn tại: ${rel}`);
  req(!article.prerequisites.includes(article.id), "Prerequisite tự tham chiếu");
  req(!article.relatedArticleIds.includes(article.id), "Related tự tham chiếu");

  const lessonIds = new Set(CURRICULUM.lessons.map((l) => l.id));
  for (const lessonId of article.lessonIds)
    warn(lessonIds.has(lessonId), `Lesson liên kết không tồn tại: ${lessonId}`);

  for (const ref of article.references) {
    req(isNonEmpty(ref.label), "Reference thiếu nhãn");
    req(/^https?:\/\//.test(ref.url), `Reference URL không hợp lệ: ${ref.url}`);
  }
  for (const impl of article.implementations) {
    req(impl.language === "cpp" || impl.language === "python", "Ngôn ngữ code không hợp lệ");
    req(isNonEmpty(impl.code), "Code minh họa trống");
  }

  warn(article.tags.length > 0, "Nên có tags");
  warn(
    article.problemIds.length > 0 || article.lessonIds.length > 0,
    "Nên có liên kết bài học hoặc bài tập",
  );
  return issues;
}

export function validateWikiArticles(articles: readonly WikiArticle[]): WikiQualityIssue[] {
  const issues: WikiQualityIssue[] = [];
  const seenId = new Set<string>();
  const seenSlug = new Set<string>();
  for (const a of articles) {
    if (seenId.has(a.id))
      issues.push({ level: "error", articleId: a.id, message: `Trùng id: ${a.id}` });
    if (seenSlug.has(a.slug))
      issues.push({ level: "error", articleId: a.id, message: `Trùng slug: ${a.slug}` });
    seenId.add(a.id);
    seenSlug.add(a.slug);
    issues.push(...validateWikiArticle(a, articles));
  }
  // cycle check (prereq graph)
  const map = new Map(articles.map((a) => [a.id, a]));
  const visiting = new Set<string>();
  const visited = new Set<string>();
  const dfs = (id: string) => {
    if (visited.has(id)) return;
    if (visiting.has(id)) {
      issues.push({ level: "error", articleId: id, message: "Chu trình prerequisite" });
      return;
    }
    visiting.add(id);
    for (const dep of map.get(id)?.prerequisites ?? []) if (map.has(dep)) dfs(dep);
    visiting.delete(id);
    visited.add(id);
  };
  for (const a of articles) dfs(a.id);
  return issues;
}
