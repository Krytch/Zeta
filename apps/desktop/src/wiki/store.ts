import { platform } from "../adapters/platform";
import {
  WIKI_ARTICLES,
  slugifyWiki,
  type WikiArticle,
  type WikiReadingState,
  type WikiRevision,
  type WikiStore,
} from "@platform/knowledge";

const KEY = "wiki.store.v1";

function emptyStore(): WikiStore {
  return { articles: [], revisions: [], reading: [] };
}

export function defaultWikiArticles(): WikiArticle[] {
  return WIKI_ARTICLES.map((a) => ({
    ...a,
    tags: [...a.tags],
    prerequisites: [...a.prerequisites],
    relatedArticleIds: [...a.relatedArticleIds],
    lessonIds: [...a.lessonIds],
    problemIds: [...a.problemIds],
    examples: a.examples.map((e) => ({ ...e })),
    traces: a.traces.map((t) => ({ ...t, steps: [...t.steps] })),
    visualizations: a.visualizations.map((v) => ({ ...v })),
    implementations: a.implementations.map((i) => ({ ...i })),
    references: a.references.map((r) => ({ ...r })),
  }));
}

export async function loadWikiStore(): Promise<WikiStore> {
  try {
    const raw = await platform.getSetting(KEY);
    if (!raw) return emptyStore();
    const parsed = JSON.parse(raw) as WikiStore;
    if (!parsed || !Array.isArray(parsed.articles)) return emptyStore();
    return {
      articles: Array.isArray(parsed.articles) ? parsed.articles : [],
      revisions: Array.isArray(parsed.revisions) ? parsed.revisions : [],
      reading: Array.isArray(parsed.reading) ? parsed.reading : [],
    };
  } catch {
    return emptyStore();
  }
}

export async function saveWikiStore(store: WikiStore): Promise<void> {
  await platform.setSetting(KEY, JSON.stringify(store));
}

export function mergeWikiArticles(seed: readonly WikiArticle[], stored: readonly WikiArticle[]): WikiArticle[] {
  const byId = new Map<string, WikiArticle>();
  for (const a of seed) byId.set(a.id, a);
  for (const a of stored) byId.set(a.id, a); // stored overrides (drafts/edits)
  return [...byId.values()];
}

export function upsertArticle(store: WikiStore, article: WikiArticle, noteVi: string): WikiStore {
  const prev = store.articles.find((a) => a.id === article.id);
  const nextVersion = Math.max(prev?.version ?? 0, article.version) + (prev ? 1 : 0);
  const version = prev ? nextVersion : Math.max(1, article.version);
  const snapshot: WikiArticle = {
    ...article,
    version,
    updatedAt: new Date().toISOString(),
    createdAt: prev?.createdAt ?? article.createdAt ?? new Date().toISOString(),
  };
  const articles = prev ? store.articles.map((a) => (a.id === article.id ? snapshot : a)) : [...store.articles, snapshot];
  const revision: WikiRevision = {
    id: `rev_${article.id}_${version}_${Date.now()}`,
    articleId: article.id,
    version,
    createdAt: snapshot.updatedAt,
    authorVi: snapshot.authorVi || "Local",
    noteVi,
    snapshot,
  };
  return { ...store, articles, revisions: [revision, ...store.revisions].slice(0, 200) };
}

export function markReading(store: WikiStore, articleId: string, patch: Partial<WikiReadingState>): WikiStore {
  const prev = store.reading.find((r) => r.articleId === articleId);
  const next: WikiReadingState = {
    articleId,
    readPercent: patch.readPercent ?? prev?.readPercent ?? 0,
    lastOpenedAt: patch.lastOpenedAt ?? prev?.lastOpenedAt ?? new Date().toISOString(),
    bookmarked: patch.bookmarked ?? prev?.bookmarked ?? false,
  };
  const reading = prev ? store.reading.map((r) => (r.articleId === articleId ? next : r)) : [...store.reading, next];
  return { ...store, reading };
}

export function getReading(store: WikiStore, articleId: string): WikiReadingState | undefined {
  return store.reading.find((r) => r.articleId === articleId);
}

export function newDraft(track: "cpp" | "python", categoryId: string): WikiArticle {
  const id = `wiki-user-${Date.now().toString(36)}`;
  const titleVi = "Bài viết mới";
  return {
    id,
    slug: slugifyWiki(titleVi) + "-" + id.slice(-4),
    track,
    titleVi,
    summaryVi: "",
    categoryId,
    tags: [],
    difficulty: "beginner",
    prerequisites: [],
    relatedArticleIds: [],
    lessonIds: [],
    problemIds: [],
    theoryVi: "",
    mathVi: "",
    examples: [],
    traces: [],
    visualizations: [],
    complexityVi: "",
    correctnessVi: "",
    implementations: [],
    edgeCasesVi: "",
    commonMistakesVi: "",
    optimizationsVi: "",
    applicationsVi: "",
    references: [],
    status: "draft",
    version: 1,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    authorVi: "Local",
    provenanceVi: "Nội dung gốc do người dùng biên soạn trong Zeta. Không sao chép đề bài/editorial/tài liệu ngoài.",
  };
}
