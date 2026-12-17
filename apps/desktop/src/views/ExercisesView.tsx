import { useEffect, useMemo, useState } from "react";
import { DEFAULT_OUTPUT_LIMIT_BYTES, DEFAULT_EXECUTION_TIMEOUT_MS } from "@platform/config";
import {
  BUILTIN_PROBLEMS,
  hintsForProblem,
  subtasksForProblem,
  type BuiltinProblem,
} from "@platform/problems";
import type { OfficialProblemSummary } from "@platform/shared-types";
import {
  fetchOfficialProblem,
  fetchOfficialProblems,
  officialToBuiltin,
} from "../adapters/official-problems";
import { KnowledgeView } from "./KnowledgeView";
import { SubmissionsView } from "./SubmissionsView";
import { t, type UiLanguage } from "../i18n";

interface Props {
  onOpenLesson: (id: string) => void;
  onOpenVisualizer: (id: string) => void;
  onOpenGraph: (lessonId?: string) => void;
  onOpenProblem: (problem: BuiltinProblem) => void;
  languageMode?: "cpp" | "python";
  uiLang?: UiLanguage;
  /** Problem ids with a real `problem_solved` progress event. */
  solvedIds?: ReadonlySet<string>;
  /** Server base URL for the managed problem catalog; empty disables the section. */
  apiBase?: string;
}

type SortKey = "title" | "difficulty-asc" | "difficulty-desc" | "tests-desc" | "status";
type StatusFilter = "all" | "solved" | "unsolved" | "bookmarked";

const BOOKMARK_KEY = "cz.bookmarks.problems";
const DIFFICULTY_ORDER: Record<BuiltinProblem["difficulty"], number> = {
  starter: 0,
  easy: 1,
  medium: 2,
  hard: 3,
};

function readBookmarks(): Set<string> {
  try {
    const raw = localStorage.getItem(BOOKMARK_KEY);
    if (!raw) return new Set();
    const parsed: unknown = JSON.parse(raw);
    return new Set(
      Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === "string") : [],
    );
  } catch {
    return new Set();
  }
}

/** Exercises: built-in graded problems (local tests, % score) + external OJ catalog. */
export function ExercisesView({
  onOpenLesson,
  onOpenVisualizer,
  onOpenGraph,
  onOpenProblem,
  languageMode = "cpp",
  uiLang = "vi",
  solvedIds = new Set(),
  apiBase = "",
}: Props) {
  const [query, setQuery] = useState("");
  const [difficulty, setDifficulty] = useState("all");
  const [tag, setTag] = useState("all");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [sort, setSort] = useState<SortKey>("title");
  const [active, setActive] = useState<BuiltinProblem | null>(null);
  const [section, setSection] = useState<"problems" | "submissions">("problems");
  const [bookmarks, setBookmarks] = useState<Set<string>>(readBookmarks);
  const [official, setOfficial] = useState<OfficialProblemSummary[]>([]);
  const [officialNote, setOfficialNote] = useState("");
  const [officialBusyId, setOfficialBusyId] = useState<string | null>(null);

  useEffect(() => {
    if (!apiBase) return;
    let canceled = false;
    void fetchOfficialProblems(apiBase).then((result) => {
      if (canceled) return;
      setOfficial(result.problems);
      setOfficialNote(result.error ?? "");
    });
    return () => {
      canceled = true;
    };
  }, [apiBase]);

  const openOfficial = async (id: string) => {
    if (!apiBase || officialBusyId) return;
    setOfficialBusyId(id);
    setOfficialNote("");
    try {
      const result = await fetchOfficialProblem(apiBase, id);
      if (!result.problem) {
        setOfficialNote(
          result.error ?? (uiLang === "en" ? "Could not load problem." : "Không tải được problem."),
        );
        return;
      }
      onOpenProblem(officialToBuiltin(result.problem));
    } finally {
      setOfficialBusyId(null);
    }
  };

  const base = useMemo(
    () => BUILTIN_PROBLEMS.filter((p) => (p.language ?? "cpp") === languageMode),
    [languageMode],
  );
  const tags = useMemo(() => Array.from(new Set(base.flatMap((p) => p.tags))).sort(), [base]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const rows = base.filter((p) => {
      const solved = solvedIds.has(p.id);
      if (status === "solved" && !solved) return false;
      if (status === "unsolved" && solved) return false;
      if (status === "bookmarked" && !bookmarks.has(p.id)) return false;
      if (difficulty !== "all" && p.difficulty !== difficulty) return false;
      if (tag !== "all" && !p.tags.includes(tag)) return false;
      if (!q) return true;
      return `${p.titleVi} ${p.statementVi} ${p.inputVi} ${p.outputVi} ${p.tags.join(" ")} ${p.difficulty}`
        .toLowerCase()
        .includes(q);
    });
    return rows.sort((a, b) => {
      switch (sort) {
        case "difficulty-asc":
          return DIFFICULTY_ORDER[a.difficulty] - DIFFICULTY_ORDER[b.difficulty];
        case "difficulty-desc":
          return DIFFICULTY_ORDER[b.difficulty] - DIFFICULTY_ORDER[a.difficulty];
        case "tests-desc":
          return b.tests.length - a.tests.length;
        case "status":
          return Number(solvedIds.has(b.id)) - Number(solvedIds.has(a.id));
        default:
          return a.titleVi.localeCompare(b.titleVi, "vi");
      }
    });
  }, [base, bookmarks, difficulty, query, solvedIds, sort, status, tag]);

  const activeHints = active ? hintsForProblem(active) : [];
  const solvedCount = useMemo(
    () => base.filter((p) => solvedIds.has(p.id)).length,
    [base, solvedIds],
  );

  const toggleBookmark = (id: string) => {
    setBookmarks((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      localStorage.setItem(BOOKMARK_KEY, JSON.stringify([...next]));
      return next;
    });
  };

  return (
    <>
      <div className="page-head">
        <h2>{t(uiLang, "exercises.title")}</h2>
        {section === "problems" && (
          <p>
            Chế độ <strong>{languageMode === "python" ? "Python" : "C++"}</strong>: chỉ hiển thị bài
            tập của ngôn ngữ đang chọn. Có 2 loại: <strong>bài built-in</strong> (đề + bộ test đi
            kèm, chấm % ngay trong IDE) và <strong>liên kết OJ ngoài</strong> (metadata + link nguồn
            gốc, không nhận verdict OJ ngoài).
          </p>
        )}
      </div>

      <div
        className="toolbar compact-sticky-bar exercise-tabs"
        role="tablist"
        aria-label={t(uiLang, "exercises.title")}
        style={{ marginBottom: 12 }}
      >
        <button
          className={section === "problems" ? "primary" : "secondary"}
          role="tab"
          aria-selected={section === "problems"}
          onClick={() => setSection("problems")}
        >
          {t(uiLang, "exercises.tabProblems")}
        </button>
        <button
          className={section === "submissions" ? "primary" : "secondary"}
          role="tab"
          aria-selected={section === "submissions"}
          onClick={() => setSection("submissions")}
        >
          {t(uiLang, "exercises.tabSubmissions")}
        </button>
      </div>

      {section === "submissions" ? (
        <SubmissionsView uiLang={uiLang} embedded />
      ) : (
        <>
          <div className="card exercise-filter-panel">
            <div className="section-head">
              <div>
                <h3>
                  Bài built-in có test ({filtered.length}/{base.length}) · Đã giải {solvedCount}/
                  {base.length}
                </h3>
                <p className="muted">
                  Mỗi bài có bộ test sẵn. Bấm "Làm bài" để mở IDE với mẫu code trống của ngôn ngữ
                  đang chọn (không có lời giải sẵn). Bạn tự viết rồi chấm % theo test. Trạng thái
                  "Đã giải" chỉ xuất hiện sau khi có kết quả AC thật từ trình chấm.
                </p>
              </div>
            </div>
            <div className="filter-bar" style={{ marginBottom: 10 }}>
              <input
                className="filter-search"
                aria-label={t(uiLang, "exercises.searchPlaceholder")}
                placeholder={t(uiLang, "exercises.searchPlaceholder")}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value)}
                aria-label={t(uiLang, "exercises.colDifficulty")}
              >
                <option value="all">{t(uiLang, "exercises.allDifficulty")}</option>
                <option value="starter">Starter</option>
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </select>
              <select
                value={tag}
                onChange={(e) => setTag(e.target.value)}
                aria-label={t(uiLang, "exercises.colTags")}
              >
                <option value="all">{t(uiLang, "exercises.allTags")}</option>
                {tags.map((tagItem) => (
                  <option key={tagItem} value={tagItem}>
                    {tagItem}
                  </option>
                ))}
              </select>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as StatusFilter)}
                aria-label={t(uiLang, "exercises.colStatus")}
              >
                <option value="all">{t(uiLang, "exercises.allStatus")}</option>
                <option value="solved">{t(uiLang, "exercises.solved")}</option>
                <option value="unsolved">{t(uiLang, "exercises.unsolved")}</option>
                <option value="bookmarked">{t(uiLang, "exercises.bookmarked")}</option>
              </select>
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value as SortKey)}
                aria-label={t(uiLang, "exercises.sortTitle")}
              >
                <option value="title">{t(uiLang, "exercises.sortTitle")}</option>
                <option value="difficulty-asc">{t(uiLang, "exercises.sortDiffAsc")}</option>
                <option value="difficulty-desc">{t(uiLang, "exercises.sortDiffDesc")}</option>
                <option value="tests-desc">{t(uiLang, "exercises.sortTestsDesc")}</option>
                <option value="status">{t(uiLang, "exercises.sortStatus")}</option>
              </select>
              {(query ||
                difficulty !== "all" ||
                tag !== "all" ||
                status !== "all" ||
                sort !== "title") && (
                <button
                  className="secondary"
                  onClick={() => {
                    setQuery("");
                    setDifficulty("all");
                    setTag("all");
                    setStatus("all");
                    setSort("title");
                  }}
                >
                  {uiLang === "en" ? "Reset" : "Đặt lại"}
                </button>
              )}
            </div>
          </div>
          <div className="card exercise-list-panel">
            <div className="section-head">
              <h3>Danh sách bài tập</h3>
            </div>
            <div className="scroll" style={{ maxHeight: 380 }}>
              <table>
                <thead>
                  <tr>
                    <th>{t(uiLang, "exercises.colProblem")}</th>
                    <th>{t(uiLang, "exercises.colDifficulty")}</th>
                    <th>{t(uiLang, "exercises.colTags")}</th>
                    <th>{t(uiLang, "exercises.colTests")}</th>
                    <th>{t(uiLang, "exercises.colStatus")}</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((p) => {
                    const solved = solvedIds.has(p.id);
                    const marked = bookmarks.has(p.id);
                    return (
                      <tr key={p.id}>
                        <td>
                          <strong>{p.titleVi}</strong>
                          <div className="muted" style={{ fontSize: 12, marginTop: 4 }}>
                            {p.statementVi}
                          </div>
                        </td>
                        <td>
                          <span className="pill">{p.difficulty}</span>
                        </td>
                        <td className="muted">{p.tags.join(", ")}</td>
                        <td className="mono">{p.tests.length}</td>
                        <td>
                          {solved ? (
                            <span className="status-pill ok" title="problem_solved">
                              {t(uiLang, "exercises.solved")}
                            </span>
                          ) : (
                            <span className="muted">{t(uiLang, "exercises.unsolved")}</span>
                          )}
                        </td>
                        <td>
                          <div className="toolbar" style={{ margin: 0, gap: 6, flexWrap: "wrap" }}>
                            <button
                              className="secondary"
                              onClick={() => toggleBookmark(p.id)}
                              aria-pressed={marked}
                              title={marked ? "Bỏ đánh dấu" : "Đánh dấu bài"}
                            >
                              {marked ? "★" : "☆"}
                            </button>
                            <button className="secondary" onClick={() => setActive(p)}>
                              {t(uiLang, "exercises.details")}
                            </button>
                            <button className="primary" onClick={() => onOpenProblem(p)}>
                              {t(uiLang, "exercises.solve")}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {filtered.length === 0 && (
                    <tr>
                      <td colSpan={6}>
                        <div className="empty-state">
                          <strong>{t(uiLang, "exercises.emptyTitle")}</strong>{" "}
                          {t(uiLang, "exercises.emptyBody")}
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <p className="muted" style={{ marginTop: 8, fontSize: 12 }}>
              Ghi chú: đây là bộ bài luyện nội bộ (đề gọn, test xác định). Điểm % phản ánh số test
              vượt qua trong bộ test đã nạp. Không có dữ liệu AC rate/popularity giả. Đánh dấu ★
              được lưu cục bộ trên máy bạn.
            </p>
          </div>

          {apiBase && (
            <div className="card">
              <div className="section-head">
                <div>
                  <h3>
                    {uiLang === "en" ? "Official problems (server)" : "Bài official (server)"} (
                    {official.length})
                  </h3>
                  <p className="muted">
                    {uiLang === "en"
                      ? "Statements and public samples come from the managed catalog. Hidden tests stay server-side; official submissions are graded there."
                      : "Đề và mẫu công khai lấy từ kho quản lý. Test ẩn chỉ nằm ở server; bài nộp official được chấm tại server."}
                  </p>
                </div>
              </div>
              {officialNote && <p className="muted">{officialNote}</p>}
              <div className="scroll" style={{ maxHeight: 320 }}>
                <table>
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>{uiLang === "en" ? "Title" : "Tiêu đề"}</th>
                      <th>{t(uiLang, "exercises.colDifficulty")}</th>
                      <th>Subtask</th>
                      <th>maxPoints</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {official.map((p) => (
                      <tr key={p.id}>
                        <td className="mono">{p.id}</td>
                        <td>
                          <strong>{p.titleVi}</strong>
                          <div className="muted" style={{ fontSize: 12, marginTop: 4 }}>
                            {p.tags.join(", ")}
                          </div>
                        </td>
                        <td>
                          <span className="pill">{p.difficulty}</span>
                        </td>
                        <td>{p.subtasks.length}</td>
                        <td>{p.maxPoints}</td>
                        <td>
                          <button
                            className="primary"
                            disabled={officialBusyId !== null}
                            onClick={() => void openOfficial(p.id)}
                          >
                            {officialBusyId === p.id ? "..." : t(uiLang, "exercises.solve")}
                          </button>
                        </td>
                      </tr>
                    ))}
                    {official.length === 0 && (
                      <tr>
                        <td colSpan={6} className="muted">
                          {uiLang === "en"
                            ? "No published official problems yet."
                            : "Chưa có bài official nào được publish."}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {active && (
            <div className="card">
              <div className="section-head">
                <div>
                  <h3>
                    {active.titleVi}{" "}
                    {solvedIds.has(active.id) && <span className="status-pill ok">Đã giải</span>}
                  </h3>
                  <p className="muted">{active.statementVi}</p>
                </div>
                <div className="toolbar" style={{ margin: 0 }}>
                  <button
                    className="secondary"
                    onClick={() => toggleBookmark(active.id)}
                    aria-pressed={bookmarks.has(active.id)}
                  >
                    {bookmarks.has(active.id) ? "★ Đã đánh dấu" : "☆ Đánh dấu"}
                  </button>
                  <button className="primary" onClick={() => onOpenProblem(active)}>
                    Làm bài
                  </button>
                </div>
              </div>
              <div className="grid cols-2">
                <div>
                  <p>
                    <strong>Input:</strong> {active.inputVi}
                  </p>
                  <p>
                    <strong>Output:</strong> {active.outputVi}
                  </p>
                  <p>
                    <strong>Độ khó:</strong> {active.difficulty} · <strong>Tests:</strong>{" "}
                    {active.tests.length} (chấm local)
                  </p>
                  <p>
                    <strong>Chủ đề:</strong> {active.tags.join(", ")}
                  </p>
                  <p className="muted" style={{ fontSize: 13 }}>
                    <strong>Giới hạn chấm local:</strong> timeout {DEFAULT_EXECUTION_TIMEOUT_MS} ms
                    mỗi test, output tối đa {Math.round(DEFAULT_OUTPUT_LIMIT_BYTES / 1024)} KB. Đây
                    là cấu hình judge thực của ứng dụng, không phải giới hạn của OJ gốc.
                  </p>
                </div>
                <div>
                  <h4>Subtask / Điểm số</h4>
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Subtask</th>
                        <th>Điểm</th>
                        <th>S? test</th>
                      </tr>
                    </thead>
                    <tbody>
                      {subtasksForProblem(active).map((st) => (
                        <tr key={st.id}>
                          <td>{st.nameVi}</td>
                          <td>{st.points}</td>
                          <td>{st.testCaseIds.length}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <p className="muted" style={{ fontSize: 12, marginTop: 6, marginBottom: 12 }}>
                    Chia tự động theo thứ tự test thật của bài (không thêm test giả/ẩn). Đạt đủ test
                    của subtask mới nhận điểm subtask đó.
                  </p>
                  <p>
                    <strong>Gợi ý (khái niệm, không lộ lời giải):</strong>
                  </p>
                  <ul>
                    {activeHints.map((h) => (
                      <li key={h.concept} style={{ marginBottom: 8 }}>
                        <div>
                          <strong>{h.concept}</strong> — <span className="muted">{h.noteVi}</span>
                        </div>
                        <div
                          className="toolbar"
                          style={{ margin: "6px 0 0", gap: 6, flexWrap: "wrap" }}
                        >
                          {h.lessonId && (
                            <button className="secondary" onClick={() => onOpenLesson(h.lessonId!)}>
                              Mở Wiki/Bài học
                            </button>
                          )}
                          {h.lessonId && (
                            <button className="secondary" onClick={() => onOpenGraph(h.lessonId)}>
                              Mở trên đồ thị
                            </button>
                          )}
                          {h.visualizerId && (
                            <button
                              className="secondary"
                              onClick={() => onOpenVisualizer(h.visualizerId!)}
                            >
                              Mở mô phỏng
                            </button>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
              <div style={{ marginTop: 12 }}>
                <h4>Ví dụ từ bộ test thật</h4>
                <div className="scroll" style={{ maxHeight: 220 }}>
                  <table>
                    <thead>
                      <tr>
                        <th>Test</th>
                        <th>Input</th>
                        <th>Output mong đợi</th>
                      </tr>
                    </thead>
                    <tbody>
                      {active.tests.slice(0, 3).map((test) => (
                        <tr key={test.id}>
                          <td>{test.name}</td>
                          <td>
                            <pre className="mono" style={{ margin: 0, whiteSpace: "pre-wrap" }}>
                              {test.input.trim() || "(rỗng)"}
                            </pre>
                          </td>
                          <td>
                            <pre className="mono" style={{ margin: 0, whiteSpace: "pre-wrap" }}>
                              {test.expectedOutput.trim() || "(rỗng)"}
                            </pre>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="muted" style={{ fontSize: 12 }}>
                  Hiển thị tối đa 3 test đầu; toàn bộ {active.tests.length} test được nộp khi bấm
                  &quot;Làm bài&quot;. Subtask/điểm tính trên toàn bộ test thật của bài. Không có
                  test ẩn giả lập.
                </p>
              </div>
            </div>
          )}

          <KnowledgeView
            onOpenLesson={onOpenLesson}
            onOpenVisualizer={onOpenVisualizer}
            initialTab="problems"
            title="Danh mục bài & liên kết OJ"
            subtitle="Liên kết ngoài (VNOI/CSES/Codeforces/AtCoder/...) chỉ là metadata + link nguồn gốc. Mở để xem đề gốc."
            embedded
            languageMode={languageMode}
          />
        </>
      )}
    </>
  );
}
