import { useEffect, useMemo, useRef, useState } from "react";
import { getLesson } from "@platform/curriculum";
import type { Lesson } from "@platform/shared-types";
import {
  EXTERNAL_PROBLEMS,
  WIKI_ARTICLES,
  getWikiCategory,
  searchWikiArticles,
  suggestWikiArticles,
  validateWikiArticle,
  wikiCategoriesForTrack,
  type WikiArticle,
  type WikiTrack,
} from "@platform/knowledge";
import { platform } from "../adapters/platform";
import { MarkdownView, extractToc } from "../wiki/markdown";
import {
  defaultWikiArticles,
  getReading,
  loadWikiStore,
  markReading,
  mergeWikiArticles,
  newDraft,
  saveWikiStore,
  upsertArticle,
} from "../wiki/store";
import { currentIdToken, fetchWikiArticles } from "../adapters/firebase";
import { useAdminAccess } from "../hooks/useAdminAccess";

interface Props {
  initialArticleId?: string | undefined;
  onOpenLesson: (id: string) => void;
  onOpenIde?: (lesson: Lesson | null) => void;
  languageMode?: "cpp" | "python";
}

type EditorTab = "edit" | "preview";
const API_BASE_URL = String(import.meta.env.VITE_API_BASE_URL ?? "").replace(/\/$/, "");

function chapterLine(a: WikiArticle): string {
  if (!a.chapterVi) return "";
  const order = a.chapterOrder ? ` · thứ tự ${a.chapterOrder}` : "";
  return `> ${a.chapterVi}${order}\n\n`;
}

function withChapterOrder(article: WikiArticle, value: string): WikiArticle {
  const next: WikiArticle = { ...article };
  const order = Number(value.trim());
  if (value.trim() && Number.isFinite(order) && order > 0) next.chapterOrder = order;
  else delete next.chapterOrder;
  return next;
}

function withChapterTitle(article: WikiArticle, value: string): WikiArticle {
  const next: WikiArticle = { ...article };
  const title = value.trim();
  if (title) next.chapterVi = title;
  else delete next.chapterVi;
  return next;
}

function visualizationToMarkdown(v: WikiArticle["visualizations"][number]): string {
  const caption = v.captionVi ? `\n\n_${v.captionVi}_` : "";
  const heading = `### ${v.titleVi}`;
  if (v.kind === "table") return `${heading}${caption}\n\n${v.content}\n`;
  if (v.kind === "image") {
    const value = v.content.trim();
    const body = /^https?:\/\/\S+$/.test(value)
      ? `![${v.titleVi}](${value})`
      : `\`\`\`text\n${v.content}\n\`\`\``;
    return `${heading}${caption}\n\n${body}\n`;
  }
  const fence = v.kind === "mermaid" ? "mermaid" : "text";
  return `${heading}${caption}\n\n\`\`\`${fence}\n${v.content}\n\`\`\`\n`;
}

function articleToMarkdown(a: WikiArticle): string {
  if (a.sourceMarkdown !== undefined) return a.sourceMarkdown;
  const traces =
    a.traces.length > 0
      ? `## Dòng xử lý\n${a.traces.map((trace) => `### ${trace.titleVi}\n${trace.steps.map((step, i) => `${i + 1}. ${step}`).join("\n")}\n\nKết luận: ${trace.conclusionVi}`).join("\n\n")}\n\n`
      : "";
  const visualizations =
    a.visualizations.length > 0
      ? `## Trực quan hóa\n${a.visualizations.map(visualizationToMarkdown).join("\n\n")}\n\n`
      : "";
  return `# ${a.titleVi}\n\n${chapterLine(a)}${a.summaryVi}\n\n## Lý thuyết\n${a.theoryVi}\n\n## Giải thích toán học\n${a.mathVi}\n\n## Ví dụ\n${a.examples.map((e, i) => `### Ví dụ ${i + 1}: ${e.titleVi}\n- Input: ${e.inputVi}\n- Output: ${e.outputVi}\n- Giải thích: ${e.explanationVi}`).join("\n\n") || "_Chưa có ví dụ._"}\n\n## Độ phức tạp\n${a.complexityVi}\n\n## Chứng minh / Vì sao đúng\n${a.correctnessVi}\n\n## Cài đặt\n${a.implementations.map((impl) => `### ${impl.titleVi} (${impl.language})\n\n\`\`\`${impl.language === "cpp" ? "cpp" : "python"}\n${impl.code}\n\`\`\`${impl.noteVi ? `\n\n${impl.noteVi}` : ""}`).join("\n\n") || "_Chưa có code minh họa._"}\n\n${traces}${visualizations}## Trường hợp biên\n${a.edgeCasesVi}\n\n## Lỗi thường gặp\n${a.commonMistakesVi}\n\n## Tối ưu / Biến thể\n${a.optimizationsVi}\n\n## Ứng dụng\n${a.applicationsVi}\n`;
}

const VISUALIZATION_KINDS: readonly WikiArticle["visualizations"][number]["kind"][] = [
  "ascii",
  "table",
  "mermaid",
  "image",
];

function parseTraces(value: string): WikiArticle["traces"][number][] {
  return value
    .split("\n")
    .filter((line) => line.trim())
    .map((line) => {
      const parts = line.split("|").map((part) => part.trim());
      return {
        titleVi: parts[0] || "Dòng xử lý",
        steps: (parts[1] ?? "")
          .split(";")
          .map((step) => step.trim())
          .filter(Boolean),
        conclusionVi: parts[2] ?? "",
      };
    });
}

function serializeTraces(articles: WikiArticle["traces"]): string {
  return articles
    .map((trace) => `${trace.titleVi} | ${trace.steps.join("; ")} | ${trace.conclusionVi}`)
    .join("\n");
}

function parseVisualizations(value: string): WikiArticle["visualizations"][number][] {
  return value
    .split(/\n---\n/)
    .map((block) => block.trim())
    .filter(Boolean)
    .map((block) => {
      const lines = block.split("\n");
      const parts = (lines[0] ?? "").split("|").map((part) => part.trim());
      const rawKind = parts[1] ?? "ascii";
      const kind = VISUALIZATION_KINDS.find((item) => item === rawKind) ?? "ascii";
      const result: WikiArticle["visualizations"][number] = {
        titleVi: parts[0] || "Trực quan hóa",
        kind,
        content: lines.slice(1).join("\n").trim(),
      };
      if (parts[2]) result.captionVi = parts[2];
      return result;
    });
}

function serializeVisualizations(items: WikiArticle["visualizations"]): string {
  return items
    .map((v) => `${v.titleVi} | ${v.kind} | ${v.captionVi ?? ""}\n${v.content}`)
    .join("\n---\n");
}

function cloneArticle(article: WikiArticle): WikiArticle {
  return {
    ...article,
    tags: [...article.tags],
    prerequisites: [...article.prerequisites],
    relatedArticleIds: [...article.relatedArticleIds],
    lessonIds: [...article.lessonIds],
    problemIds: [...article.problemIds],
    examples: article.examples.map((e) => ({ ...e })),
    traces: article.traces.map((t) => ({ ...t, steps: [...t.steps] })),
    visualizations: article.visualizations.map((v) => ({ ...v })),
    implementations: article.implementations.map((i) => ({ ...i })),
    references: article.references.map((r) => ({ ...r })),
  };
}

export function WikiWorkspaceView({
  initialArticleId,
  onOpenLesson,
  onOpenIde: _onOpenIde,
  languageMode = "cpp",
}: Props) {
  const [track, setTrack] = useState<WikiTrack>(languageMode === "python" ? "python" : "cpp");
  const [query, setQuery] = useState("");
  const [tagFilter, setTagFilter] = useState("");
  const [categoryId, setCategoryId] = useState<string>("all");
  const [articles, setArticles] = useState<WikiArticle[]>(() => defaultWikiArticles());
  const [store, setStore] = useState<Awaited<ReturnType<typeof loadWikiStore>>>({
    articles: [],
    revisions: [],
    reading: [],
  });
  const [selectedId, setSelectedId] = useState<string>("");
  const [mode, setMode] = useState<"read" | "edit">("read");
  const [editorTab, setEditorTab] = useState<EditorTab>("edit");
  const [draft, setDraft] = useState<WikiArticle | null>(null);
  const [statusMsg, setStatusMsg] = useState("");
  const [wikiCloudError, setWikiCloudError] = useState("");
  const [quality, setQuality] = useState<string[]>([]);
  const [sidebarPinned, setSidebarPinned] = useState(
    () => localStorage.getItem("cz.wiki.sidebar.pinned") === "true",
  );
  const [sidebarHovered, setSidebarHovered] = useState(false);
  const [tocOpen, setTocOpen] = useState(false);
  const [sourceOpen, setSourceOpen] = useState(false);
  const saveTimer = useRef<number | null>(null);
  const adminAccess = useAdminAccess();
  const isAdmin = adminAccess.status === "admin";

  useEffect(() => {
    setTrack(languageMode === "python" ? "python" : "cpp");
  }, [languageMode]);

  useEffect(() => {
    void (async () => {
      const loaded = await loadWikiStore();
      setStore(loaded);
      let cloudArticles: WikiArticle[] = [];
      try {
        cloudArticles = (await fetchWikiArticles()) ?? [];
        setWikiCloudError("");
      } catch (error) {
        setWikiCloudError(
          error instanceof Error ? error.message : "Không tải được Wiki từ Firebase.",
        );
      }
      const merged = mergeWikiArticles(
        mergeWikiArticles(WIKI_ARTICLES, cloudArticles),
        loaded.articles,
      );
      setArticles(merged);
      const requested = initialArticleId
        ? merged.find((article) => article.id === initialArticleId)
        : undefined;
      const first = merged.find(
        (a) =>
          a.track === (languageMode === "python" ? "python" : "cpp") && a.status === "published",
      );
      const target = requested ?? first;
      if (target) {
        setTrack(target.track);
        setSelectedId(target.id);
        setMode("read");
      }
    })();
  }, [initialArticleId, languageMode]);

  const categories = useMemo(() => wikiCategoriesForTrack(track), [track]);
  const visible = useMemo(() => {
    return searchWikiArticles(articles, {
      query,
      track,
      ...(categoryId !== "all" ? { categoryId } : {}),
      ...(tagFilter ? { tag: tagFilter } : {}),
      status: "all",
      limit: 200,
    })
      .map((h) => h.article)
      .filter((a) => (mode === "edit" ? true : a.status === "published"));
  }, [articles, categoryId, mode, query, tagFilter, track]);

  const selected = useMemo(
    () => articles.find((a) => a.id === selectedId) ?? visible[0] ?? null,
    [articles, selectedId, visible],
  );
  useEffect(() => {
    if (!selectedId && visible[0]) setSelectedId(visible[0].id);
  }, [selectedId, visible]);
  useEffect(() => {
    if (!selected) return;
    const nextStore = markReading(store, selected.id, { lastOpenedAt: new Date().toISOString() });
    setStore(nextStore);
    void saveWikiStore(nextStore);
  }, [selected?.id]);

  const suggestions = useMemo(
    () =>
      suggestWikiArticles(articles, query, {
        track,
        status: mode === "edit" ? "all" : "published",
      }),
    [articles, mode, query, track],
  );
  const allTags = useMemo(
    () =>
      [...new Set(articles.filter((a) => a.track === track).flatMap((a) => a.tags))].sort((a, b) =>
        a.localeCompare(b, "vi"),
      ),
    [articles, track],
  );
  const wikiTitles = useMemo(() => new Map(articles.map((a) => [a.id, a.titleVi])), [articles]);
  const readSource = useMemo(
    () => (selected && mode === "read" ? articleToMarkdown(selected) : ""),
    [mode, selected],
  );
  const toc = useMemo(() => extractToc(readSource), [readSource]);

  function openArticle(id: string) {
    setSelectedId(id);
    setMode("read");
    setStatusMsg("");
  }
  function startEdit(article: WikiArticle) {
    if (!isAdmin) return;
    setDraft(cloneArticle(article));
    setSelectedId(article.id);
    setMode("edit");
    setEditorTab("edit");
    setQuality([]);
  }
  function startNew() {
    if (!isAdmin) return;
    const cat =
      categoryId !== "all"
        ? categoryId
        : (categories[0]?.id ?? (track === "cpp" ? "cpp-fundamentals" : "py-fundamentals"));
    const d = newDraft(track, cat);
    setDraft(d);
    setSelectedId(d.id);
    setMode("edit");
    setEditorTab("edit");
    setQuality([]);
  }
  async function persist(nextStore: typeof store, nextArticles: WikiArticle[], msg: string) {
    setStore(nextStore);
    setArticles(nextArticles);
    await saveWikiStore(nextStore);
    setStatusMsg(msg);
  }
  async function pushWikiArticles(nextArticles: readonly WikiArticle[]): Promise<void> {
    if (!API_BASE_URL) throw new Error("Chưa cấu hình VITE_API_BASE_URL cho Supabase API.");
    const token = await currentIdToken();
    const response = await fetch(`${API_BASE_URL}/api/admin/wikiArticles`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ articles: nextArticles }),
    });
    const result: unknown = await response.json();
    if (!response.ok) {
      const message =
        typeof result === "object" &&
        result !== null &&
        "error" in result &&
        typeof result.error === "string"
          ? result.error
          : `HTTP ${response.status}`;
      throw new Error(message);
    }
  }
  async function syncPublishedWiki(): Promise<void> {
    try {
      const published = articles.filter((article) => article.status === "published");
      await pushWikiArticles(published);
      setStatusMsg(`Đã đồng bộ ${published.length} bài Wiki lên Supabase.`);
    } catch (cause) {
      setStatusMsg(
        `Không đồng bộ được Wiki lên Supabase: ${cause instanceof Error ? cause.message : String(cause)}`,
      );
    }
  }
  function scheduleAutosave(nextDraft: WikiArticle) {
    if (!isAdmin) return;
    setDraft(nextDraft);
    if (saveTimer.current) window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(() => {
      void (async () => {
        const nextStore = upsertArticle(
          store,
          { ...nextDraft, status: "draft" },
          "Autosave bản nháp",
        );
        const nextArticles = mergeWikiArticles(WIKI_ARTICLES, nextStore.articles);
        await persist(nextStore, nextArticles, "Đã autosave bản nháp.");
      })();
    }, 800);
  }
  async function saveDraft(publish: boolean) {
    if (!isAdmin || !draft) return;
    const normalized: WikiArticle = {
      ...draft,
      slug:
        draft.slug.trim() ||
        draft.titleVi
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-+|-+$/g, ""),
      status: publish ? "published" : "draft",
    };
    const merged = mergeWikiArticles(WIKI_ARTICLES, [
      ...store.articles.filter((a) => a.id !== normalized.id),
      normalized,
    ]);
    const issues = validateWikiArticle(normalized, merged);
    const errors = issues.filter((i) => i.level === "error");
    setQuality(issues.map((i) => `${i.level === "error" ? "Lỗi" : "Cảnh báo"}: ${i.message}`));
    if (publish && errors.length > 0) {
      setStatusMsg("Chưa thể publish: còn lỗi chất lượng.");
      return;
    }
    const nextStore = upsertArticle(
      store,
      normalized,
      publish ? "Publish bài viết" : "Lưu bản nháp",
    );
    const nextArticles = mergeWikiArticles(WIKI_ARTICLES, nextStore.articles);
    await persist(nextStore, nextArticles, publish ? "Đã publish bài viết." : "Đã lưu bản nháp.");
    setDraft(normalized);
    setSelectedId(normalized.id);
    if (publish) {
      try {
        await pushWikiArticles([normalized]);
        setStatusMsg("Đã publish bài viết lên Supabase.");
      } catch (cause) {
        setStatusMsg(
          `Đã lưu bản local, nhưng chưa publish được lên Supabase: ${cause instanceof Error ? cause.message : String(cause)}`,
        );
      }
      setMode("read");
    }
  }
  async function toggleBookmark(articleId: string) {
    const reading = getReading(store, articleId);
    const nextStore = markReading(store, articleId, {
      bookmarked: !reading?.bookmarked,
      lastOpenedAt: new Date().toISOString(),
    });
    await persist(
      nextStore,
      articles,
      !reading?.bookmarked ? "Đã lưu bookmark." : "Đã bỏ bookmark.",
    );
  }
  async function markRead(percent: number) {
    if (!selected) return;
    const nextStore = markReading(store, selected.id, {
      readPercent: percent,
      lastOpenedAt: new Date().toISOString(),
    });
    await persist(
      nextStore,
      articles,
      percent >= 100 ? "Đã đánh dấu đã đọc." : "Đã cập nhật tiến độ đọc.",
    );
  }

  const reading = selected ? getReading(store, selected.id) : undefined;
  const selectedIndex = selected ? visible.findIndex((a) => a.id === selected.id) : -1;
  const prevArticle = selectedIndex > 0 ? visible[selectedIndex - 1] : null;
  const nextArticle =
    selectedIndex >= 0 && selectedIndex < visible.length - 1 ? visible[selectedIndex + 1] : null;
  const relatedProblems = (selected?.problemIds ?? [])
    .map((id) => EXTERNAL_PROBLEMS.find((p) => p.id === id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));
  const relatedLessons = (selected?.lessonIds ?? [])
    .map((id) => getLesson(id))
    .filter((l): l is NonNullable<typeof l> => Boolean(l));
  const relatedArticles = (selected?.relatedArticleIds ?? [])
    .map((id) => articles.find((a) => a.id === id))
    .filter((a): a is WikiArticle => Boolean(a));
  const prereqArticles = (selected?.prerequisites ?? [])
    .map((id) => articles.find((a) => a.id === id))
    .filter((a): a is WikiArticle => Boolean(a));
  const recent = [...store.reading]
    .sort((a, b) => String(b.lastOpenedAt).localeCompare(String(a.lastOpenedAt)))
    .map((r) => articles.find((a) => a.id === r.articleId))
    .filter((a): a is WikiArticle => !!a && a.track === track)
    .slice(0, 6);
  const bookmarks = store.reading
    .filter((r) => r.bookmarked)
    .map((r) => articles.find((a) => a.id === r.articleId))
    .filter((a): a is WikiArticle => !!a && a.track === track)
    .slice(0, 8);
  const revisions = selected
    ? store.revisions.filter((r) => r.articleId === selected.id).slice(0, 5)
    : [];
  const sidebarOpen = sidebarPinned || sidebarHovered;

  function toggleSidebarPin() {
    const next = !sidebarPinned;
    setSidebarPinned(next);
    localStorage.setItem("cz.wiki.sidebar.pinned", String(next));
  }

  return (
    <div
      className={`wiki-workspace${sidebarPinned ? " sidebar-pinned" : ""}${sidebarOpen ? " sidebar-open" : ""}`}
    >
      <div
        className={`wiki-sidebar card ${sidebarOpen ? "is-open" : "is-closed"}`}
        onMouseEnter={() => setSidebarHovered(true)}
        onMouseLeave={() => setSidebarHovered(false)}
      >
        <div className="wiki-sidebar-head">
          <span>{sidebarOpen ? "Điều hướng Wiki" : "☰"}</span>
          <button
            className="secondary wiki-pin-button"
            type="button"
            onClick={toggleSidebarPin}
            aria-label={sidebarPinned ? "Bỏ ghim thanh điều hướng" : "Ghim thanh điều hướng"}
            aria-pressed={sidebarPinned}
            title={sidebarPinned ? "Bỏ ghim" : "Ghim"}
          >
            {sidebarPinned ? "📌" : "📍"}
          </button>
        </div>
        <div className="wiki-sidebar-content" aria-hidden={!sidebarOpen}>
          <div className="toolbar" style={{ marginBottom: 8 }}>
            <button
              className={track === "cpp" ? "primary" : "secondary"}
              onClick={() => {
                setTrack("cpp");
                setCategoryId("all");
              }}
            >
              C++
            </button>
            <button
              className={track === "python" ? "primary" : "secondary"}
              onClick={() => {
                setTrack("python");
                setCategoryId("all");
              }}
            >
              Python
            </button>
            {isAdmin && (
              <button className="secondary" onClick={startNew}>
                + Bài viết
              </button>
            )}
            {isAdmin && (
              <button
                className="secondary"
                type="button"
                disabled={!API_BASE_URL}
                onClick={() => void syncPublishedWiki()}
              >
                Đồng bộ Wiki lên Supabase
              </button>
            )}
          </div>
          <label htmlFor="wiki-q">Tìm bài viết</label>
          <input
            id="wiki-q"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm theo tiêu đề, tag, chủ đề..."
          />
          {query.trim() && suggestions.length > 0 && (
            <div className="wiki-suggestions">
              {suggestions.map((s) => (
                <button
                  key={s.id}
                  className="wiki-suggestion"
                  onClick={() => {
                    setQuery(s.titleVi);
                    openArticle(s.id);
                  }}
                >
                  {s.titleVi}
                </button>
              ))}
            </div>
          )}
          <div className="row" style={{ marginTop: 8 }}>
            <div>
              <label>Danh mục</label>
              <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
                <option value="all">Tất cả danh mục</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.titleVi}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label>Tag</label>
              <select value={tagFilter} onChange={(e) => setTagFilter(e.target.value)}>
                <option value="">Tất cả tag</option>
                {allTags.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="wiki-tree">
            {categories.map((cat) => {
              const items = visible
                .filter((a) => a.categoryId === cat.id)
                .slice()
                .sort(
                  (a, b) =>
                    (a.chapterOrder ?? Number.MAX_SAFE_INTEGER) -
                      (b.chapterOrder ?? Number.MAX_SAFE_INTEGER) ||
                    a.titleVi.localeCompare(b.titleVi, "vi"),
                );
              if (items.length === 0) return null;
              return (
                <div key={cat.id} className="wiki-tree-group">
                  <div className="wiki-tree-title">
                    {cat.titleVi} <span className="muted">({items.length})</span>
                  </div>
                  {items.map((a) => (
                    <button
                      key={a.id}
                      className={`wiki-tree-item ${selected?.id === a.id ? "active" : ""}`}
                      onClick={() => openArticle(a.id)}
                    >
                      <span>
                        {a.chapterVi && <span className="wiki-tree-chapter">{a.chapterVi}</span>}
                        <span>{a.titleVi}</span>
                      </span>
                      {a.status === "draft" && <span className="wiki-pill draft">Nháp</span>}
                    </button>
                  ))}
                </div>
              );
            })}
          </div>

          <div className="wiki-side-block">
            <div className="wiki-tree-title">Đã xem gần đây</div>
            {recent.length === 0 ? (
              <div className="muted">Chưa có.</div>
            ) : (
              recent.map((a) => (
                <button key={a.id} className="wiki-tree-item" onClick={() => openArticle(a.id)}>
                  {a.titleVi}
                </button>
              ))
            )}
          </div>
          <div className="wiki-side-block">
            <div className="wiki-tree-title">Bookmark</div>
            {bookmarks.length === 0 ? (
              <div className="muted">Chưa có.</div>
            ) : (
              bookmarks.map((a) => (
                <button key={a.id} className="wiki-tree-item" onClick={() => openArticle(a.id)}>
                  ★ {a.titleVi}
                </button>
              ))
            )}
          </div>
        </div>
      </div>

      <div className="wiki-main card">
        {statusMsg && mode === "read" && <p className="notice">{statusMsg}</p>}
        {wikiCloudError && (
          <div className="wiki-cloud-warning" role="status" aria-live="polite">
            {wikiCloudError} Đang hiển thị dữ liệu Wiki đóng gói trong ứng dụng.
          </div>
        )}
        {adminAccess.status === "error" && (
          <div className="wiki-cloud-warning" role="status">
            {adminAccess.message} Các thao tác biên tập bị ẩn.
          </div>
        )}
        {!selected && <p className="muted">Chọn một bài viết hoặc tạo bài mới.</p>}
        {selected && mode === "read" && (
          <>
            <div className="wiki-breadcrumb muted">
              Wiki / {track === "cpp" ? "C++" : "Python"} /{" "}
              {getWikiCategory(selected.categoryId)?.titleVi ?? selected.categoryId} /{" "}
              {selected.chapterVi ?? "Bài viết"} / <strong>{selected.titleVi}</strong>
            </div>
            <div className="wiki-article-head">
              <div>
                <h2 style={{ marginBottom: 4 }}>{selected.titleVi}</h2>
                {selected.chapterVi && (
                  <div className="wiki-chapter-head">
                    {selected.chapterVi}
                    {selected.chapterOrder ? ` · thứ tự ${selected.chapterOrder}` : ""}
                  </div>
                )}
                <p className="muted" style={{ marginTop: 0 }}>
                  {selected.summaryVi}
                </p>
                <div className="toolbar" style={{ flexWrap: "wrap" }}>
                  <span className="kb-badge kind-roadmap">
                    {getWikiCategory(selected.categoryId)?.titleVi}
                  </span>
                  <span className="kb-badge kind-lesson">{selected.difficulty}</span>
                  {selected.tags.map((t) => (
                    <span key={t} className="kb-badge kind-stl">
                      {t}
                    </span>
                  ))}
                  {selected.status === "draft" && <span className="wiki-pill draft">Nháp</span>}
                </div>
              </div>
              <div className="wiki-article-actions">
                {isAdmin && selected.sourceMarkdown === undefined && (
                  <button className="secondary" onClick={() => startEdit(selected)}>
                    Sửa
                  </button>
                )}
                <button className="secondary" onClick={() => void toggleBookmark(selected.id)}>
                  {reading?.bookmarked ? "★ Đã bookmark" : "☆ Bookmark"}
                </button>
                <button className="secondary" onClick={() => void markRead(100)}>
                  Đánh dấu đã đọc
                </button>
              </div>
            </div>

            <div className="wiki-read-layout">
              <div className="wiki-drawers">
                <div className="wiki-drawer-actions">
                  <button
                    className={tocOpen ? "primary" : "secondary"}
                    type="button"
                    aria-expanded={tocOpen}
                    aria-controls="wiki-toc-panel"
                    onClick={() => setTocOpen((open) => !open)}
                  >
                    {tocOpen ? "Đóng mục lục" : "Mục lục"}
                  </button>
                  <button
                    className={sourceOpen ? "primary" : "secondary"}
                    type="button"
                    aria-expanded={sourceOpen}
                    aria-controls="wiki-source-panel"
                    onClick={() => setSourceOpen((open) => !open)}
                  >
                    {sourceOpen ? "Đóng nguồn / lịch sử" : "Nguồn / lịch sử"}
                  </button>
                </div>
                {tocOpen && (
                  <section
                    id="wiki-toc-panel"
                    className="wiki-slide-panel"
                    aria-label="Mục lục bài viết"
                  >
                    <div className="wiki-tree-title">Mục lục</div>
                    {toc.map((heading) => (
                      <a
                        key={heading.id}
                        className={`wiki-toc-link level-${heading.level}`}
                        href={`#${heading.id}`}
                        onClick={(event) => {
                          event.preventDefault();
                          document.getElementById(heading.id)?.scrollIntoView({
                            behavior: "smooth",
                            block: "start",
                          });
                          setTocOpen(false);
                        }}
                      >
                        {heading.text}
                      </a>
                    ))}
                  </section>
                )}
                {sourceOpen && (
                  <section
                    id="wiki-source-panel"
                    className="wiki-slide-panel"
                    aria-label="Nguồn và lịch sử bài viết"
                  >
                    <div className="wiki-tree-title">Revision</div>
                    <div className="muted">
                      v{selected.version} · {new Date(selected.updatedAt).toLocaleString("vi-VN")}
                    </div>
                    {revisions.map((revision) => (
                      <div key={revision.id} className="muted" style={{ fontSize: 12 }}>
                        v{revision.version} · {revision.noteVi}
                      </div>
                    ))}
                    <div className="wiki-side-block">
                      <div className="wiki-tree-title">Tác giả / Nguồn</div>
                      <div className="muted" style={{ fontSize: 12 }}>
                        {selected.authorVi}
                      </div>
                      <div className="muted" style={{ fontSize: 12 }}>
                        {selected.provenanceVi}
                      </div>
                    </div>
                  </section>
                )}
              </div>
              <article className="wiki-article-body">
                <MarkdownView
                  source={readSource}
                  onWikiLink={(id) => openArticle(id)}
                  wikiTitles={wikiTitles}
                />
                <section>
                  <h3>Tài liệu tham khảo</h3>
                  <ul>
                    {selected.references.map((r) => (
                      <li key={r.url + r.label}>
                        <a href={r.url} target="_blank" rel="noreferrer">
                          {r.label}
                        </a>{" "}
                        <span className="muted">({r.kind})</span>
                        {r.noteVi ? ` — ${r.noteVi}` : ""}
                      </li>
                    ))}
                  </ul>
                </section>
                <section>
                  <h3>Liên kết liên quan</h3>
                  <div className="wiki-link-grid">
                    <div>
                      <strong>Prerequisites</strong>
                      {prereqArticles.length === 0 ? (
                        <div className="muted">Không có.</div>
                      ) : (
                        prereqArticles.map((a) => (
                          <button
                            key={a.id}
                            className="link-button"
                            onClick={() => openArticle(a.id)}
                          >
                            {a.titleVi}
                          </button>
                        ))
                      )}
                    </div>
                    <div>
                      <strong>Bài viết liên quan</strong>
                      {relatedArticles.length === 0 ? (
                        <div className="muted">Không có.</div>
                      ) : (
                        relatedArticles.map((a) => (
                          <button
                            key={a.id}
                            className="link-button"
                            onClick={() => openArticle(a.id)}
                          >
                            {a.titleVi}
                          </button>
                        ))
                      )}
                    </div>
                    <div>
                      <strong>Bài học</strong>
                      {relatedLessons.length === 0 ? (
                        <div className="muted">Không có.</div>
                      ) : (
                        relatedLessons.map((l) => (
                          <button
                            key={l.id}
                            className="link-button"
                            onClick={() => onOpenLesson(l.id)}
                          >
                            {l.titleVi}
                          </button>
                        ))
                      )}
                    </div>
                    <div>
                      <strong>Bài tập (metadata/link)</strong>
                      {relatedProblems.length === 0 ? (
                        <div className="muted">Không có.</div>
                      ) : (
                        relatedProblems.map((p) => (
                          <button
                            key={p.id}
                            className="link-button"
                            onClick={() => void platform.openExternal(p.url)}
                          >
                            {p.title} ↗
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                </section>
                <div className="toolbar" style={{ justifyContent: "space-between", marginTop: 16 }}>
                  <button
                    className="secondary"
                    disabled={!prevArticle}
                    onClick={() => prevArticle && openArticle(prevArticle.id)}
                  >
                    ← Bài trước
                  </button>
                  <span className="muted">Tiến độ đọc: {reading?.readPercent ?? 0}%</span>
                  <button
                    className="secondary"
                    disabled={!nextArticle}
                    onClick={() => nextArticle && openArticle(nextArticle.id)}
                  >
                    Bài sau →
                  </button>
                </div>
              </article>
            </div>
          </>
        )}

        {selected && mode === "edit" && draft && (
          <>
            <div className="wiki-breadcrumb muted">
              Editor / {draft.track === "cpp" ? "C++" : "Python"} /{" "}
              {draft.status === "published" ? "Published" : "Draft"}
            </div>
            <div className="toolbar" style={{ justifyContent: "space-between", flexWrap: "wrap" }}>
              <div className="toolbar" style={{ margin: 0 }}>
                <button
                  className={editorTab === "edit" ? "primary" : "secondary"}
                  onClick={() => setEditorTab("edit")}
                >
                  Soạn thảo
                </button>
                <button
                  className={editorTab === "preview" ? "primary" : "secondary"}
                  onClick={() => setEditorTab("preview")}
                >
                  Preview
                </button>
              </div>
              <div className="toolbar" style={{ margin: 0 }}>
                <button className="secondary" onClick={() => void saveDraft(false)}>
                  Lưu nháp
                </button>
                <button className="primary" onClick={() => void saveDraft(true)}>
                  Publish
                </button>
                <button
                  className="secondary"
                  onClick={() => {
                    setMode("read");
                    setDraft(null);
                  }}
                >
                  Đóng
                </button>
              </div>
            </div>
            {statusMsg && <p className="muted">{statusMsg}</p>}
            {quality.length > 0 && (
              <div className="card" style={{ padding: 10 }}>
                <strong>Kiểm tra chất lượng</strong>
                <ul>
                  {quality.map((q, i) => (
                    <li key={i}>{q}</li>
                  ))}
                </ul>
              </div>
            )}

            {editorTab === "edit" ? (
              <div className="wiki-editor-grid">
                <div>
                  <label>Tiêu đề</label>
                  <input
                    value={draft.titleVi}
                    onChange={(e) => scheduleAutosave({ ...draft, titleVi: e.target.value })}
                  />
                </div>
                <div>
                  <label>Slug</label>
                  <input
                    value={draft.slug}
                    onChange={(e) => scheduleAutosave({ ...draft, slug: e.target.value })}
                  />
                </div>
                <div>
                  <label>Chương (hiển thị trong wiki)</label>
                  <input
                    value={draft.chapterVi ?? ""}
                    onChange={(e) => scheduleAutosave(withChapterTitle(draft, e.target.value))}
                  />
                </div>
                <div>
                  <label>Thứ tự chương</label>
                  <input
                    type="number"
                    min={1}
                    value={draft.chapterOrder ?? ""}
                    onChange={(e) => scheduleAutosave(withChapterOrder(draft, e.target.value))}
                  />
                </div>
                <div>
                  <label>Danh mục</label>
                  <select
                    value={draft.categoryId}
                    onChange={(e) => scheduleAutosave({ ...draft, categoryId: e.target.value })}
                  >
                    {wikiCategoriesForTrack(draft.track).map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.titleVi}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label>Độ khó</label>
                  <select
                    value={draft.difficulty}
                    onChange={(e) =>
                      scheduleAutosave({
                        ...draft,
                        difficulty: e.target.value as WikiArticle["difficulty"],
                      })
                    }
                  >
                    <option value="beginner">beginner</option>
                    <option value="intermediate">intermediate</option>
                    <option value="advanced">advanced</option>
                  </select>
                </div>
                <div className="wiki-editor-full">
                  <label>Tóm tắt</label>
                  <textarea
                    value={draft.summaryVi}
                    onChange={(e) => scheduleAutosave({ ...draft, summaryVi: e.target.value })}
                  />
                </div>
                <div className="wiki-editor-full">
                  <label>Tags (phân tách bằng dấu phẩy)</label>
                  <input
                    value={draft.tags.join(", ")}
                    onChange={(e) =>
                      scheduleAutosave({
                        ...draft,
                        tags: e.target.value
                          .split(",")
                          .map((s) => s.trim())
                          .filter(Boolean),
                      })
                    }
                  />
                </div>
                {(
                  [
                    ["theoryVi", "Lý thuyết (Markdown, $...$ LaTeX)"],
                    ["mathVi", "Giải thích toán học / công thức"],
                    ["complexityVi", "Phân tích độ phức tạp"],
                    ["correctnessVi", "Chứng minh / vì sao đúng"],
                    ["edgeCasesVi", "Trường hợp biên"],
                    ["commonMistakesVi", "Lỗi thường gặp"],
                    ["optimizationsVi", "Tối ưu / biến thể"],
                    ["applicationsVi", "Ứng dụng"],
                  ] as const
                ).map(([key, label]) => (
                  <div className="wiki-editor-full" key={key}>
                    <label>{label}</label>
                    <textarea
                      style={{ minHeight: 110 }}
                      value={draft[key]}
                      onChange={(e) => scheduleAutosave({ ...draft, [key]: e.target.value })}
                    />
                  </div>
                ))}
                <div className="wiki-editor-full">
                  <label>
                    Code minh họa (mỗi block: `@@cpp:Tiêu đề` hoặc `@@python:Tiêu đề`, phân tách
                    bằng dòng `---`)
                  </label>
                  <textarea
                    style={{ minHeight: 150, fontFamily: "var(--mono)" }}
                    value={draft.implementations
                      .map((i) => `@@${i.language}:${i.titleVi}\n${i.code}`)
                      .join("\n---\n")}
                    onChange={(e) => {
                      const blocks = e.target.value
                        .split(/\n---\n/g)
                        .map((b) => b.trim())
                        .filter(Boolean);
                      const impls = blocks.map((b) => {
                        const m = b.match(/^@@(cpp|python):([^\n]*)\n([\s\S]*)$/);
                        if (!m)
                          return {
                            language:
                              draft.track === "python" ? ("python" as const) : ("cpp" as const),
                            titleVi: "Code minh họa",
                            code: b.replace(/^@@[^\n]*\n?/, ""),
                          };
                        return {
                          language: m[1] as "cpp" | "python",
                          titleVi: m[2]?.trim() || "Code minh họa",
                          code: m[3] ?? "",
                        };
                      });
                      scheduleAutosave({ ...draft, implementations: impls });
                    }}
                  />
                </div>
                <div className="wiki-editor-full">
                  <label>Ví dụ (mỗi dòng: Tiêu đề | Input | Output | Giải thích)</label>
                  <textarea
                    value={draft.examples
                      .map(
                        (ex) =>
                          `${ex.titleVi} | ${ex.inputVi} | ${ex.outputVi} | ${ex.explanationVi}`,
                      )
                      .join("\n")}
                    onChange={(e) => {
                      const examples = e.target.value
                        .split("\n")
                        .filter((l) => l.trim())
                        .map((l) => {
                          const [a, b, c, d] = l.split("|").map((x) => x?.trim() ?? "");
                          return {
                            titleVi: a || "Ví dụ",
                            inputVi: b || "",
                            outputVi: c || "",
                            explanationVi: d || "",
                          };
                        });
                      scheduleAutosave({ ...draft, examples });
                    }}
                  />
                </div>
                <div className="wiki-editor-full">
                  <label>Dòng xử lý (mỗi dòng: Tiêu đề | bước 1; bước 2 | kết luận)</label>
                  <textarea
                    style={{ minHeight: 100 }}
                    value={serializeTraces(draft.traces)}
                    onChange={(e) =>
                      scheduleAutosave({ ...draft, traces: parseTraces(e.target.value) })
                    }
                  />
                </div>
                <div className="wiki-editor-full">
                  <label>
                    Trực quan hóa (mỗi block: Tiêu đề | ascii/table/mermaid/image | chú thích, dòng
                    sau là nội dung; cách block bằng ---)
                  </label>
                  <textarea
                    style={{ minHeight: 120, fontFamily: "var(--mono)" }}
                    value={serializeVisualizations(draft.visualizations)}
                    onChange={(e) =>
                      scheduleAutosave({
                        ...draft,
                        visualizations: parseVisualizations(e.target.value),
                      })
                    }
                  />
                </div>
                <div className="wiki-editor-full">
                  <label>References (mỗi dòng: Label | URL | kind | note)</label>
                  <textarea
                    value={draft.references
                      .map((r) => `${r.label} | ${r.url} | ${r.kind} | ${r.noteVi ?? ""}`)
                      .join("\n")}
                    onChange={(e) => {
                      const refs: WikiArticle["references"][number][] = e.target.value
                        .split("\n")
                        .filter((l) => l.trim())
                        .map((l) => {
                          const parts = l.split("|").map((x) => x.trim());
                          const label = parts[0] || "Tham khảo";
                          const url = parts[1] || "https://example.com";
                          const kind =
                            (parts[2] as WikiArticle["references"][number]["kind"]) || "source";
                          const note = parts[3] || "";
                          const item: WikiArticle["references"][number] = { label, url, kind };
                          if (note) (item as { noteVi?: string }).noteVi = note;
                          return item;
                        });
                      scheduleAutosave({ ...draft, references: refs });
                    }}
                  />
                </div>
                <div>
                  <label>Prerequisite article IDs (phân tách dấu phẩy)</label>
                  <input
                    value={draft.prerequisites.join(", ")}
                    onChange={(e) =>
                      scheduleAutosave({
                        ...draft,
                        prerequisites: e.target.value
                          .split(",")
                          .map((s) => s.trim())
                          .filter(Boolean),
                      })
                    }
                  />
                </div>
                <div>
                  <label>Related article IDs</label>
                  <input
                    value={draft.relatedArticleIds.join(", ")}
                    onChange={(e) =>
                      scheduleAutosave({
                        ...draft,
                        relatedArticleIds: e.target.value
                          .split(",")
                          .map((s) => s.trim())
                          .filter(Boolean),
                      })
                    }
                  />
                </div>
                <div>
                  <label>Lesson IDs liên kết</label>
                  <input
                    value={draft.lessonIds.join(", ")}
                    onChange={(e) =>
                      scheduleAutosave({
                        ...draft,
                        lessonIds: e.target.value
                          .split(",")
                          .map((s) => s.trim())
                          .filter(Boolean),
                      })
                    }
                  />
                </div>
                <div>
                  <label>Problem IDs (metadata/link)</label>
                  <input
                    value={draft.problemIds.join(", ")}
                    onChange={(e) =>
                      scheduleAutosave({
                        ...draft,
                        problemIds: e.target.value
                          .split(",")
                          .map((s) => s.trim())
                          .filter(Boolean),
                      })
                    }
                  />
                </div>
              </div>
            ) : (
              <div className="wiki-preview card" style={{ padding: 12 }}>
                <MarkdownView source={articleToMarkdown(draft)} wikiTitles={wikiTitles} />
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
