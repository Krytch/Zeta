import { useMemo, useState } from "react";
import { CURRICULUM, getLesson } from "@platform/curriculum";
import { platform } from "../adapters/platform";
import {
  ALG0_ALGORITHMS,
  KNOWLEDGE_SOURCES,
  PROBLEM_CATEGORIES,
  PROBLEM_SOURCE_LABELS,
  CPP_REFERENCE_TOPICS,
  PYTHON_ROADMAP,
  VISUALGO_MODULES,
  VNOI_ROADMAP,
  getKnowledgeSource,
  knowledgeStats,
  levelLabel,
  searchExternalProblems,
  searchKnowledge,
  type KnowledgeEntry,
  type KnowledgeKind,
  type ProblemSourceId,
} from "@platform/knowledge";
import { VISUALIZERS } from "@platform/visualization-engine";

interface Props {
  onOpenLesson: (id: string) => void;
  onOpenVisualizer: (id: string) => void;
  initialTab: Tab;
  title?: string;
  subtitle?: string;
  embedded?: boolean;
  languageMode: "cpp" | "python";
}

type Tab = "all" | "roadmap" | "problems" | "algorithms" | "tooling" | "sources";

const TABS_CPP: Array<{ id: Tab; label: string }> = [
  { id: "all", label: "Tổng hợp" },
  { id: "roadmap", label: "Lộ trình VNOI" },
  { id: "problems", label: "Bài tập" },
  { id: "algorithms", label: "Mô phỏng" },
  { id: "tooling", label: "Cấu hình dự án" },
  { id: "sources", label: "Nguồn & bản quyền" },
];
const TABS_PY: Array<{ id: Tab; label: string }> = [
  { id: "all", label: "Tổng hợp Python" },
  { id: "roadmap", label: "Lộ trình Python" },
  { id: "problems", label: "Bài tập (OJ tham khảo)" },
  { id: "algorithms", label: "Mô phỏng" },
  { id: "tooling", label: "Cấu hình dự án" },
  { id: "sources", label: "Nguồn & bản quyền" },
];

const KIND_LABEL: Record<KnowledgeKind, string> = {
  lesson: "Bài học",
  stl: "STL / C++",
  roadmap: "Lộ trình",
  encyclopedia: "Bách khoa",
  problem: "Bài tập",
  algorithm: "Mô phỏng",
  visualizer: "Trực quan nội bộ",
  room: "Phòng thảo luận",
};

const KIND_FILTERS: Array<{ id: KnowledgeKind | "all"; label: string }> = [
  { id: "all", label: "Tất cả" },
  { id: "lesson", label: "Bài học" },
  { id: "stl", label: "STL / C++" },
  { id: "roadmap", label: "Lộ trình" },
  { id: "encyclopedia", label: "Bách khoa" },
  { id: "problem", label: "Bài tập" },
  { id: "algorithm", label: "Thuật toán / mô phỏng" },
];

export function KnowledgeView({
  onOpenLesson,
  onOpenVisualizer,
  initialTab = "all",
  title = "Bách khoa kiến thức",
  subtitle = "Tìm nhanh bài học, chủ đề lộ trình, STL, bài tập và nguồn học uy tín. Chỉ metadata + link gốc, không sao chép nội dung độc quyền.",
  embedded = false,
  languageMode = "cpp",
}: Props) {
  const isPython = languageMode === "python";
  const stats = knowledgeStats();
  const [tab, setTab] = useState<Tab>(initialTab);
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState<KnowledgeKind | "all">("all");
  const [source, setSource] = useState("all");

  const resolvedTitle = embedded && title === "Bách khoa kiến thức" ? "Bách khoa & bài tập" : title;
  const resolvedSubtitle =
    embedded && subtitle.startsWith("Tìm nhanh bài học")
      ? "Metadata + link nguồn gốc. Không sao chép đề, editorial hoặc nội dung độc quyền."
      : subtitle;

  const hitsRaw = useMemo(() => {
    return searchKnowledge({
      query,
      ...(kind === "all" ? {} : { kinds: [kind] }),
      ...(source === "all" ? {} : { sources: [source as never] }),
      limit: 120,
    });
  }, [kind, query, source]);

  const hits = useMemo(
    () =>
      hitsRaw.filter((e) => {
        if (!isPython) {
          if (e.kind === "lesson") return !String(e.lessonId ?? e.id).startsWith("py-");
          return true;
        }
        if (e.kind === "lesson") return String(e.lessonId ?? e.id).startsWith("py-");
        if (e.kind === "stl") return false;
        if (e.kind === "encyclopedia") return false;
        // VNOI roadmap is C++-oriented; Python mode has its own in-app path.
        if (e.kind === "roadmap") return false;
        return true;
      }),
    [hitsRaw, isPython],
  );

  return (
    <>
      {!embedded && (
        <div className="page-head">
          <h2>{resolvedTitle}</h2>
          <p>{resolvedSubtitle}</p>
        </div>
      )}

      <div className="grid cols-3">
        <div className="card">
          <div className="stat">
            {isPython
              ? CURRICULUM.lessons.filter((lesson) => lesson.language === "python").length
              : stats.roadmapTopics}
          </div>
          <div className="stat-label">
            {isPython ? "Bài học Python nội bộ" : `Chủ đề lộ trình (${stats.roadmapSections} phần)`}
          </div>
        </div>
        <div className="card">
          <div className="stat">
            {(stats.csesProblems + stats.vnoiProblems + stats.chuyentinProblems).toLocaleString(
              "vi-VN",
            )}
          </div>
          <div className="stat-label">Bài tập (metadata, có link nguồn)</div>
        </div>
        <div className="card">
          <div className="stat">{stats.algorithms + stats.visualizers}</div>
          <div className="stat-label">Mục thuật toán / mô phỏng</div>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 12 }}>
        <div className="toolbar compact-sticky-bar" style={{ flexWrap: "wrap" }}>
          {(isPython ? TABS_PY : TABS_CPP).map((item) => (
            <button
              key={item.id}
              className={tab === item.id ? "primary" : "secondary"}
              onClick={() => setTab(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {tab === "all" && (
        <AllTab
          query={query}
          setQuery={setQuery}
          kind={kind}
          setKind={setKind}
          source={source}
          setSource={setSource}
          hits={hits}
          onOpenLesson={onOpenLesson}
          onOpenVisualizer={onOpenVisualizer}
        />
      )}
      {tab === "roadmap" &&
        (isPython ? (
          <PythonPathTab onOpenLesson={onOpenLesson} />
        ) : (
          <RoadmapTab onOpenLesson={onOpenLesson} />
        ))}
      {tab === "problems" && <ProblemsTab />}
      {tab === "algorithms" && <AlgorithmsTab onOpenVisualizer={onOpenVisualizer} />}
      {tab === "tooling" && <ProjectConfigTab />}
      {tab === "sources" && <SourcesTab fetchedAt={stats.fetchedAt} />}
    </>
  );
}

function ProjectConfigTab() {
  return (
    <div className="card">
      <h3>Cách đọc cấu hình TypeScript của dự án</h3>
      <p className="muted">
        Tóm tắt từ <code>tsconfig.json</code> ở thư mục gốc. Cấu hình này giúp TypeScript kiểm tra
        mã nguồn nhất quán; dự án dùng Vite để xử lý module và React để hiển thị giao diện.
      </p>
      <div className="grid cols-2">
        <section className="card">
          <h4 style={{ marginTop: 0 }}>1. Môi trường và cách chạy</h4>
          <ul>
            <li>
              <code>target: ES2022</code> — đặt chuẩn JavaScript mục tiêu; hiện <code>noEmit</code>{" "}
              nên dự án không phát sinh tệp JavaScript từ cấu hình này.
            </li>
            <li>
              <code>lib: ES2022, DOM, DOM.Iterable</code> — cung cấp kiểu cho JavaScript hiện đại và
              API trình duyệt.
            </li>
            <li>
              <code>module: ESNext</code> + <code>moduleResolution: Bundler</code> — dùng module
              hiện đại, phân giải import theo bundler như Vite.
            </li>
            <li>
              <code>jsx: react-jsx</code> — dùng cơ chế JSX mới của React.
            </li>
          </ul>
        </section>
        <section className="card">
          <h4 style={{ marginTop: 0 }}>2. Kiểm tra chặt chẽ</h4>
          <ul>
            <li>
              <code>strict: true</code> — bật nhóm kiểm tra kiểu nghiêm ngặt.
            </li>
            <li>
              <code>noUncheckedIndexedAccess</code> — nhắc kiểm tra giá trị có thể không tồn tại khi
              truy cập theo chỉ số.
            </li>
            <li>
              <code>exactOptionalPropertyTypes</code> — phân biệt thuộc tính tùy chọn với thuộc tính
              được gán <code>undefined</code>.
            </li>
            <li>
              <code>noUnusedLocals</code> / <code>noUnusedParameters</code> — phát hiện biến và tham
              số không dùng.
            </li>
            <li>
              <code>noImplicitOverride</code> / <code>noFallthroughCasesInSwitch</code> — bắt lỗi
              override và nhánh <code>switch</code> rơi ngoài ý muốn.
            </li>
          </ul>
        </section>
        <section className="card">
          <h4 style={{ marginTop: 0 }}>3. Import và bí danh nội bộ</h4>
          <ul>
            <li>
              <code>baseUrl: &quot;.&quot;</code> — lấy thư mục gốc làm điểm xuất phát cho bí danh.
            </li>
            <li>
              <code>paths</code> ánh xạ <code>@platform/*</code> tới các package như curriculum,
              core, knowledge và visualization-engine.
            </li>
            <li>
              <code>types: [node, vitest/globals]</code> — nạp kiểu môi trường Node và các hàm test
              Vitest.
            </li>
            <li>
              <code>verbatimModuleSyntax</code> — giữ cách viết import/export tường minh, phù hợp
              với dự án ESM.
            </li>
          </ul>
        </section>
        <section className="card">
          <h4 style={{ marginTop: 0 }}>4. Phạm vi và đầu ra</h4>
          <ul>
            <li>
              <code>include</code> — kiểm tra TypeScript/TSX trong <code>packages</code>,{" "}
              <code>apps</code>, cấu hình Vite và ESLint.
            </li>
            <li>
              <code>exclude</code> — bỏ qua thư mục phụ thuộc, bản build, Rust/Tauri và{" "}
              <code>target</code>.
            </li>
            <li>
              <code>noEmit: true</code> — chỉ kiểm tra, không tạo tệp JavaScript; lệnh dự án dùng{" "}
              <code>npm run typecheck</code>.
            </li>
            <li>
              <code>skipLibCheck</code> — bỏ qua kiểm tra chi tiết các tệp khai báo kiểu phụ thuộc.
            </li>
          </ul>
        </section>
      </div>
      <p className="muted" style={{ marginBottom: 0 }}>
        Gợi ý: khi thêm package nội bộ, kiểm tra bí danh <code>@platform/...</code>; khi thêm kiểu
        global hoặc thư mục mã mới, xem lại <code>types</code> và <code>include</code>.
      </p>
    </div>
  );
}

function sourceBadge(entry: KnowledgeEntry): string {
  return getKnowledgeSource(entry.sourceId)?.labelVi ?? entry.sourceId;
}

function AllTab(props: {
  query: string;
  setQuery: (v: string) => void;
  kind: KnowledgeKind | "all";
  setKind: (v: KnowledgeKind | "all") => void;
  source: string;
  setSource: (v: string) => void;
  hits: KnowledgeEntry[];
  onOpenLesson: (id: string) => void;
  onOpenVisualizer: (id: string) => void;
}) {
  const {
    query,
    setQuery,
    kind,
    setKind,
    source,
    setSource,
    hits,
    onOpenLesson,
    onOpenVisualizer,
  } = props;
  return (
    <>
      <div className="card">
        <div className="row">
          <div>
            <label htmlFor="kb-query">Tìm theo từ khóa</label>
            <input
              id="kb-query"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="ví dụ: dijkstra, segment tree, DSU, two pointers..."
            />
          </div>
          <div>
            <label htmlFor="kb-source">Nguồn</label>
            <select id="kb-source" value={source} onChange={(e) => setSource(e.target.value)}>
              <option value="all">Tất cả nguồn</option>
              {KNOWLEDGE_SOURCES.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.labelVi}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="toolbar" style={{ marginTop: 12, marginBottom: 0, flexWrap: "wrap" }}>
          {KIND_FILTERS.map((item) => (
            <button
              key={item.id}
              className={kind === item.id ? "primary" : "secondary"}
              onClick={() => setKind(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div className="card">
        <h3>
          {hits.length} kết quả{query.trim() ? ` cho "${query.trim()}"` : ""}
        </h3>
        {hits.length === 0 ? (
          <p className="muted">Không có mục nào khớp. Thử từ khóa ngắn hơn hoặc bỏ bớt bộ lọc.</p>
        ) : (
          <div className="knowledge-list">
            {hits.map((entry) => (
              <div key={entry.id} className="knowledge-row">
                <div className="knowledge-main">
                  <div className="knowledge-title">
                    <span className={`kb-badge kind-${entry.kind}`}>{KIND_LABEL[entry.kind]}</span>
                    <strong>{entry.title}</strong>
                  </div>
                  <div className="muted">{entry.summary}</div>
                  <div className="knowledge-meta">
                    <span>{sourceBadge(entry)}</span>
                    {entry.level !== undefined && <span>Mức {entry.level}</span>}
                  </div>
                </div>
                <div className="knowledge-actions">
                  {entry.lessonId && (
                    <button className="secondary" onClick={() => onOpenLesson(entry.lessonId!)}>
                      Mở bài học
                    </button>
                  )}
                  {entry.kind === "algorithm" && (
                    <button
                      className="secondary"
                      onClick={() => {
                        const local = VISUALIZERS.find((v) =>
                          entry.title.toLowerCase().includes(v.id.split("-")[0] ?? ""),
                        );
                        onOpenVisualizer(local?.id ?? VISUALIZERS[0]?.id ?? "bubble-sort");
                      }}
                    >
                      Mô phỏng nội bộ
                    </button>
                  )}
                  {entry.url && (
                    <button
                      className="secondary"
                      onClick={() => void platform.openExternal(entry.url!)}
                      title={entry.url}
                    >
                      Mở nguồn ↗
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}

function PythonPathTab({ onOpenLesson }: { onOpenLesson: (id: string) => void }) {
  const lessons = useMemo(
    () => CURRICULUM.lessons.filter((lesson) => lesson.language === "python"),
    [],
  );
  // Stable topological order: a lesson appears after its Python prerequisites.
  const ordered = useMemo(() => {
    const byId = new Map(lessons.map((lesson, index) => [lesson.id, { lesson, index }]));
    const result: (typeof lessons)[number][] = [];
    while (byId.size > 0) {
      const entries = [...byId.values()].sort((a, b) => a.index - b.index);
      const ready = entries.filter(({ lesson }) =>
        lesson.prerequisites.every((id) => !byId.has(id)),
      );
      const pick = ready[0] ?? entries[0];
      if (!pick) break;
      result.push(pick.lesson);
      byId.delete(pick.lesson.id);
    }
    return result;
  }, [lessons]);

  const lessonById = useMemo(() => new Map(ordered.map((l) => [l.id, l])), [ordered]);

  return (
    <>
      <div className="card">
        <h3>Lộ trình Python nội bộ + tham chiếu 3.15+</h3>
        <p className="muted">
          Thứ tự bài học dựa trên prerequisite thật trong ứng dụng. Các mục tham chiếu trỏ tới tài
          liệu Python chính thức (docs.python.org) để theo dõi Python 3.15+; chỉ lưu metadata + link
          gốc, không sao chép nội dung.
        </p>
      </div>
      <div className="card">
        <h4 style={{ marginTop: 0 }}>Bài học trong ứng dụng</h4>
        <div className="knowledge-list">
          {ordered.map((lesson, index) => {
            const prerequisites = lesson.prerequisites.map((id) => getLesson(id)?.titleVi ?? id);
            return (
              <div className="knowledge-row" key={lesson.id}>
                <div className="knowledge-main">
                  <div className="knowledge-title">
                    <span className="kb-badge kind-lesson">Bước {index + 1}</span>
                    <strong>{lesson.titleVi}</strong>
                  </div>
                  <div className="muted">{lesson.summaryVi}</div>
                  <div className="knowledge-meta">
                    <span>{lesson.titleEn}</span>
                    {prerequisites.length > 0 && (
                      <span>Prerequisite: {prerequisites.join(", ")}</span>
                    )}
                  </div>
                </div>
                <div className="knowledge-actions">
                  <button className="secondary" onClick={() => onOpenLesson(lesson.id)}>
                    Mở bài học
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
      <div className="card">
        <h4 style={{ marginTop: 0 }}>Chủ đề Python &amp; tài liệu chính thức (3.13–3.15+)</h4>
        <p className="muted" style={{ marginTop: 0 }}>
          Mô tả do nền tảng viết ngắn gọn bằng tiếng Việt; bấm &quot;Mở nguồn&quot; để đọc tài liệu
          gốc.
        </p>
        <div className="knowledge-list">
          {PYTHON_ROADMAP.map((item) => {
            const linked = item.lessonId ? lessonById.get(item.lessonId) : undefined;
            return (
              <div className="knowledge-row" key={item.id}>
                <div className="knowledge-main">
                  <div className="knowledge-title">
                    <span className={`kb-badge ${linked ? "kind-lesson" : "kind-roadmap"}`}>
                      {linked ? "Bài học" : "Tham chiếu"}
                    </span>
                    <strong>{item.titleVi}</strong>
                  </div>
                  <div className="muted">{item.summaryVi}</div>
                  <div className="knowledge-meta">
                    <span>Nguồn: Python Documentation (docs.python.org)</span>
                  </div>
                </div>
                <div className="knowledge-actions">
                  {item.lessonId && (
                    <button className="secondary" onClick={() => onOpenLesson(item.lessonId!)}>
                      Mở bài học
                    </button>
                  )}
                  <button
                    className="secondary"
                    onClick={() => void platform.openExternal(item.docUrl)}
                    title={item.docUrl}
                  >
                    Mở nguồn ↗
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </>
  );
}

function RoadmapTab({ onOpenLesson }: { onOpenLesson: (id: string) => void }) {
  const [openSection, setOpenSection] = useState<string>(VNOI_ROADMAP[0]?.id ?? "");
  const [query, setQuery] = useState("");
  const normalized = query.trim().toLowerCase();

  return (
    <>
      <div className="card">
        <div className="row">
          <div>
            <label htmlFor="roadmap-query">Tìm chủ đề trong lộ trình</label>
            <input
              id="roadmap-query"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="ví dụ: segment tree, luồng, chia căn"
            />
          </div>
        </div>
        <p className="muted" style={{ marginBottom: 0 }}>
          Mô tả và độ khó giữ nguyên theo nguồn VNOI. Gợi ý bài học là suy luận từ khóa của nền
          tảng, không phải tuyến bố chính thức của VNOI.
        </p>
      </div>

      {VNOI_ROADMAP.map((section) => {
        const topics = section.topics.filter(
          (topic) =>
            !normalized ||
            topic.titleVi.toLowerCase().includes(normalized) ||
            topic.summaryVi.toLowerCase().includes(normalized),
        );
        if (topics.length === 0) return null;
        const open = openSection === section.id || Boolean(normalized);
        return (
          <div className="card" key={section.id}>
            <button
              className="roadmap-section-head"
              onClick={() => setOpenSection(openSection === section.id ? "" : section.id)}
              aria-expanded={open}
            >
              <span>{section.titleVi}</span>
              <span className="muted">{topics.length} chủ đề</span>
            </button>
            {open && (
              <div className="knowledge-list" style={{ marginTop: 10 }}>
                {topics.map((topic) => (
                  <div key={topic.id} className="knowledge-row">
                    <div className="knowledge-main">
                      <div className="knowledge-title">
                        {topic.lessonIds.length > 0 ? (
                          <button
                            className="link-button"
                            style={{
                              fontWeight: 700,
                              fontSize: "inherit",
                              padding: 0,
                              textAlign: "left",
                            }}
                            onClick={() => onOpenLesson(topic.lessonIds[0]!)}
                            title={`Mở bài học: ${getLesson(topic.lessonIds[0]!)?.titleVi ?? topic.lessonIds[0]}`}
                          >
                            {topic.titleVi}
                          </button>
                        ) : topic.articleUrl ? (
                          <button
                            className="link-button"
                            style={{
                              fontWeight: 700,
                              fontSize: "inherit",
                              padding: 0,
                              textAlign: "left",
                            }}
                            onClick={() => void platform.openExternal(topic.articleUrl!)}
                            title="Mở bài viết nguồn"
                          >
                            {topic.titleVi}
                          </button>
                        ) : (
                          <strong>{topic.titleVi}</strong>
                        )}
                        <span className="muted">Độ khó gốc {topic.sourceDifficulty}/5</span>
                      </div>
                      {topic.summaryVi && <div className="muted">{topic.summaryVi}</div>}
                      {topic.lessonIds.length > 0 && (
                        <div className="toolbar" style={{ margin: "8px 0 0", flexWrap: "wrap" }}>
                          <span className="muted">Bài học liên quan:</span>
                          {topic.lessonIds.map((lessonId) => {
                            const lesson = getLesson(lessonId);
                            return (
                              <button
                                key={lessonId}
                                className="secondary"
                                onClick={() => onOpenLesson(lessonId)}
                                title={lessonId}
                              >
                                {lesson?.titleVi ?? lessonId}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                    <div className="knowledge-actions">
                      {topic.articleUrl && (
                        <button
                          className="secondary"
                          onClick={() => void platform.openExternal(topic.articleUrl!)}
                          title={topic.articleUrl}
                        >
                          Bài viết VNOI ↗
                        </button>
                      )}
                      {topic.externalUrl && (
                        <button
                          className="secondary"
                          onClick={() => void platform.openExternal(topic.externalUrl!)}
                          title={topic.externalUrl}
                        >
                          Nguồn ngoài ↗
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </>
  );
}

function ProblemsTab() {
  const [query, setQuery] = useState("");
  const [sources, setSources] = useState<ProblemSourceId[]>([]);
  const [category, setCategory] = useState<string>("all");
  const [minLevel, setMinLevel] = useState(0);
  const [maxLevel, setMaxLevel] = useState(7);
  const [limit, setLimit] = useState(60);

  const categories = useMemo(
    () =>
      PROBLEM_CATEGORIES.filter((item) => sources.length === 0 || sources.includes(item.source)),
    [sources],
  );
  const problems = useMemo(
    () =>
      searchExternalProblems({
        query,
        sources,
        ...(category === "all" ? {} : { categories: [category] }),
        minLevel,
        maxLevel,
        limit,
      }),
    [category, limit, maxLevel, minLevel, query, sources],
  );

  const toggleSource = (id: ProblemSourceId) => {
    setSources((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
    setCategory("all");
  };

  return (
    <>
      <div className="card">
        <div className="row">
          <div>
            <label htmlFor="problem-query">Tìm bài</label>
            <input
              id="problem-query"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="mã bài, tên bài, từ khóa..."
            />
          </div>
          <div>
            <label htmlFor="problem-cat">Chuyên mục</label>
            <select id="problem-cat" value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="all">Tất cả chuyên mục</option>
              {categories.map((item) => (
                <option key={`${item.source}-${item.category}`} value={item.category}>
                  {PROBLEM_SOURCE_LABELS[item.source]} · {item.category}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="min-level">Mức từ</label>
            <select
              id="min-level"
              value={minLevel}
              onChange={(e) => setMinLevel(Number(e.target.value))}
            >
              {[0, 1, 2, 3, 4, 5, 6, 7].map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="max-level">đến</label>
            <select
              id="max-level"
              value={maxLevel}
              onChange={(e) => setMaxLevel(Number(e.target.value))}
            >
              {[0, 1, 2, 3, 4, 5, 6, 7].map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="toolbar" style={{ marginTop: 10, flexWrap: "wrap" }}>
          {(["vnoi-oj", "cses", "chuyentin-oj"] as ProblemSourceId[]).map((id) => (
            <button
              key={id}
              className={sources.includes(id) ? "primary" : "secondary"}
              onClick={() => toggleSource(id)}
            >
              {PROBLEM_SOURCE_LABELS[id]}
            </button>
          ))}
          <span className="muted">{problems.length} kết quả (metadata + link gốc)</span>
        </div>
      </div>

      <div className="card">
        <div className="scroll" style={{ maxHeight: 420 }}>
          <table>
            <thead>
              <tr>
                <th>Bài</th>
                <th>Nguồn</th>
                <th>Chuyên mục</th>
                <th>Mức</th>
                <th>Tỷ lệ AC</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {problems.map((problem) => (
                <tr key={problem.id}>
                  <td>
                    <strong>{problem.title}</strong>
                    <div className="muted mono">{problem.externalId}</div>
                  </td>
                  <td>{PROBLEM_SOURCE_LABELS[problem.source]}</td>
                  <td>{problem.category}</td>
                  <td>{levelLabel(problem.level)}</td>
                  <td>{problem.solvedRate === null ? "—" : `${problem.solvedRate}%`}</td>
                  <td>
                    <button
                      className="secondary"
                      onClick={() => void platform.openExternal(problem.url)}
                      title={problem.url}
                    >
                      Mở đề ↗
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {problems.length >= limit && (
          <div className="toolbar" style={{ marginTop: 12, marginBottom: 0 }}>
            <button className="secondary" onClick={() => setLimit((v) => Math.min(500, v + 60))}>
              Tải thêm
            </button>
            <span className="muted">Tối đa 500 kết quả mỗi lần.</span>
          </div>
        )}
      </div>
    </>
  );
}

function AlgorithmsTab({ onOpenVisualizer }: { onOpenVisualizer: (id: string) => void }) {
  const [category, setCategory] = useState("all");
  const categories = useMemo(
    () => [...new Set(ALG0_ALGORITHMS.map((item) => item.categoryVi))],
    [],
  );
  const algorithms = ALG0_ALGORITHMS.filter(
    (item) => category === "all" || item.categoryVi === category,
  );

  return (
    <>
      <div className="card">
        <h3>Mô phỏng nội bộ (chạy thật, từng bước)</h3>
        <p className="muted">
          Các trình mô phỏng dưới đây chạy thuật toán thật trên dữ liệu bạn nhập và ghi lại từng
          trạng thái. Có thể tua tới/lui, xem biến và mã đang chạy.
        </p>
        <div className="visualizer-grid">
          {VISUALIZERS.map((item) => (
            <button
              key={item.id}
              className="visualizer-card"
              onClick={() => onOpenVisualizer(item.id)}
            >
              <span className="kb-badge kind-algorithm">{item.category}</span>
              <strong>{item.titleVi}</strong>
              <span className="muted">{item.descriptionVi}</span>
              <span className="muted mono">{item.complexityVi}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="card">
        <h3>Tham chiếu C++17 / C++20 / STL (tài liệu gốc)</h3>
        <p className="muted">
          Chỉ metadata + mô tả ngắn tiếng Việt do nền tảng viết. Bấm để mở tài liệu gốc
          (cppreference / GNU libstdc++).
        </p>
        <div className="visualizer-grid">
          {CPP_REFERENCE_TOPICS.map((item) => (
            <button
              key={item.id}
              className="visualizer-card"
              onClick={() => void platform.openExternal(item.docUrl)}
              title={item.docUrl}
              style={{ textAlign: "left" }}
            >
              <span className="kb-badge kind-stl">{item.level}</span>
              <strong>{item.titleVi}</strong>
              <span className="muted">{item.summaryVi}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="card">
        <div className="toolbar" style={{ flexWrap: "wrap" }}>
          <h3 style={{ margin: 0 }}>Danh mục alg0.dev (liên kết ngoài)</h3>
          <button
            className={category === "all" ? "primary" : "secondary"}
            onClick={() => setCategory("all")}
          >
            Tất cả
          </button>
          {categories.map((item) => (
            <button
              key={item}
              className={category === item ? "primary" : "secondary"}
              onClick={() => setCategory(item)}
            >
              {item}
            </button>
          ))}
        </div>
        <div className="visualizer-grid">
          {algorithms.map((item) => (
            <button
              key={item.id}
              className="visualizer-card"
              onClick={() => void platform.openExternal(item.url)}
              title={item.url}
              style={{ textAlign: "left" }}
            >
              <span className="kb-badge kind-algorithm">{item.categoryVi}</span>
              <strong>{item.titleVi}</strong>
              <span className="muted">{item.titleEn}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="card">
        <h3>Mô-đun VisuAlgo (liên kết ngoài)</h3>
        <p className="muted">
          Chỉ liên kết theo điều khoản của VisuAlgo; nền tảng không tải hay lưu trữ tệp client của
          trang.
        </p>
        <div className="visualizer-grid">
          {VISUALGO_MODULES.map((item) => (
            <button
              key={item.id}
              className="visualizer-card"
              onClick={() => void platform.openExternal(item.url)}
              title={item.url}
              style={{ textAlign: "left" }}
            >
              <span className="kb-badge kind-visualizer">{item.categoryVi}</span>
              <strong>{item.titleVi}</strong>
              <span className="muted">{item.titleEn}</span>
            </button>
          ))}
        </div>
      </div>
    </>
  );
}

function SourcesTab({ fetchedAt }: { fetchedAt: string }) {
  return (
    <>
      <div className="card">
        <h3>Chính sách dữ liệu</h3>
        <p className="muted">
          Bản chụp siêu dữ liệu gần nhất: {new Date(fetchedAt).toLocaleString("vi-VN")}. Nền tảng
          chỉ lưu tiêu đề, mô tả, chuyên mục, độ khó/thống kê công khai và URL. Đề bài, bài viết đầy
          đủ và tài nguyên trực quan thuộc về nguồn gốc và luôn mở bằng liên kết.
        </p>
      </div>
      <div className="grid cols-2">
        {KNOWLEDGE_SOURCES.map((item) => (
          <div className="card" key={item.id}>
            <h3>{item.labelVi}</h3>
            <table>
              <tbody>
                <tr>
                  <td>Trang chính</td>
                  <td>
                    <button
                      className="link-button"
                      onClick={() => void platform.openExternal(item.homepage)}
                    >
                      Mở ↗
                    </button>
                  </td>
                </tr>
                <tr>
                  <td>Cách lưu</td>
                  <td>{item.storagePolicyVi}</td>
                </tr>
                <tr>
                  <td>Giấy phép / điều khoản</td>
                  <td>
                    <div>{item.licenseVi}</div>
                    <button
                      className="link-button"
                      style={{ marginTop: 6 }}
                      onClick={() => void platform.openExternal(item.termsUrl)}
                    >
                      Điều khoản / licence
                    </button>
                  </td>
                </tr>
                <tr>
                  <td>Ghi nhận</td>
                  <td>{item.attributionVi}</td>
                </tr>
              </tbody>
            </table>
          </div>
        ))}
      </div>
    </>
  );
}
