import { useCallback, useEffect, useState } from "react";
import type { OnlineSubmission, SubmissionListItem } from "@platform/shared-types";
import type { UiLanguage } from "../i18n";
import {
  buildSubmissionQuery,
  formatMemory,
  formatRuntime,
  formatScore,
  verdictLabel,
  verdictTone,
} from "./submission-format";

interface Props {
  uiLang?: UiLanguage;
  embedded?: boolean;
}

const API_BASE = String(import.meta.env.VITE_API_BASE_URL ?? "").replace(/\/$/, "");
const PAGE_SIZE = 20;
const VERDICTS = ["AC", "PARTIAL", "WA", "CE", "RE", "TLE", "MLE", "SE"] as const;
const LANGUAGES = ["cpp17", "cpp20", "python3", "java"] as const;

const COPY = {
  vi: {
    title: "Lịch sử nộp bài",
    subtitle:
      "Submission do server sở hữu. Chỉ chủ sở hữu hoặc admin thấy source; input/đáp án ẩn không bao giờ hiển thị.",
    notConfigured:
      "Chưa cấu hình VITE_API_BASE_URL. Lịch sử nộp bài cần server judge để lưu và chấm submission.",
    refresh: "Làm mới",
    verdict: "Kết quả",
    language: "Ngôn ngữ",
    problem: "Bài",
    status: "Trạng thái",
    score: "Điểm",
    runtime: "Thời gian",
    memory: "Bộ nhớ",
    time: "Lúc",
    allVerdicts: "Mọi kết quả",
    allLanguages: "Mọi ngôn ngữ",
    sortCreated: "Mới nhất",
    sortScore: "Điểm",
    sortDuration: "Thời gian chạy",
    orderDesc: "Giảm dần",
    orderAsc: "Tăng dần",
    problemPlaceholder: "Lọc theo problemId...",
    view: "Xem",
    empty: "Chưa có submission nào khớp bộ lọc.",
    selectPrompt: "Chọn một submission để xem chi tiết.",
    source: "Source code",
    tests: "Kết quả từng test",
    compileOutput: "Lỗi biên dịch / compiler",
    timeline: "Dòng thời gian",
    rejudgeHistory: "Lịch sử chấm lại",
    rejudgeOf: "Chấm lại từ",
    rejudgeChild: "Bản chấm lại",
    error: "Lỗi",
    total: "Tổng",
    prev: "Trước",
    next: "Sau",
    noSource: "Server không trả source cho tài khoản này.",
    judgeVersion: "Judge",
    isolation: "Isolation",
    page: "Trang",
  },
  en: {
    title: "Submission history",
    subtitle:
      "Server-owned submissions. Only the owner or an admin can read source; hidden inputs/answers are never shown.",
    notConfigured:
      "VITE_API_BASE_URL is not configured. Submission history needs the judge server to store and grade submissions.",
    refresh: "Refresh",
    verdict: "Verdict",
    language: "Language",
    problem: "Problem",
    status: "Status",
    score: "Score",
    runtime: "Runtime",
    memory: "Memory",
    time: "Time",
    allVerdicts: "All verdicts",
    allLanguages: "All languages",
    sortCreated: "Newest",
    sortScore: "Score",
    sortDuration: "Runtime",
    orderDesc: "Descending",
    orderAsc: "Ascending",
    problemPlaceholder: "Filter by problemId...",
    view: "View",
    empty: "No submissions match the current filters.",
    selectPrompt: "Select a submission to see details.",
    source: "Source code",
    tests: "Per-test results",
    compileOutput: "Compiler output",
    timeline: "Timeline",
    rejudgeHistory: "Rejudge history",
    rejudgeOf: "Rejudge of",
    rejudgeChild: "Rejudge",
    error: "Error",
    total: "Total",
    prev: "Previous",
    next: "Next",
    noSource: "The server did not return source for this account.",
    judgeVersion: "Judge",
    isolation: "Isolation",
    page: "Page",
  },
} as const;

function authHeaders(): Record<string, string> {
  const token = window.localStorage.getItem("cp-learning:firebaseIdToken");
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function responseError(response: Response): Promise<string> {
  const body = (await response.json().catch(() => ({}))) as { error?: string };
  return body.error ?? `HTTP ${response.status}`;
}

export function SubmissionsView({ uiLang = "vi", embedded = false }: Props) {
  const copy = COPY[uiLang];
  const [verdict, setVerdict] = useState("");
  const [language, setLanguage] = useState("");
  const [problemId, setProblemId] = useState("");
  const [sort, setSort] = useState("createdAt");
  const [order, setOrder] = useState("desc");
  const [offset, setOffset] = useState(0);
  const [items, setItems] = useState<SubmissionListItem[]>([]);
  const [total, setTotal] = useState(0);
  const [listError, setListError] = useState("");
  const [loading, setLoading] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<OnlineSubmission | null>(null);
  const [detailError, setDetailError] = useState("");
  const [reloadToken, setReloadToken] = useState(0);

  const loadList = useCallback(async () => {
    if (!API_BASE) return;
    setLoading(true);
    try {
      const response = await fetch(
        `${API_BASE}/api/submissions${buildSubmissionQuery({
          verdict,
          language,
          problemId,
          sort,
          order,
          limit: PAGE_SIZE,
          offset,
        })}`,
        { headers: authHeaders() },
      );
      if (!response.ok) throw new Error(await responseError(response));
      const body = (await response.json()) as { items: SubmissionListItem[]; total: number };
      setItems(body.items);
      setTotal(body.total);
      setListError("");
      setSelectedId((current) => current ?? body.items[0]?.id ?? null);
    } catch (cause) {
      setListError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setLoading(false);
    }
  }, [verdict, language, problemId, sort, order, offset]);

  useEffect(() => {
    void loadList();
  }, [loadList, reloadToken]);

  const loadDetail = useCallback(async (id: string) => {
    try {
      const response = await fetch(`${API_BASE}/api/submissions/${encodeURIComponent(id)}`, {
        headers: authHeaders(),
      });
      if (!response.ok) throw new Error(await responseError(response));
      setDetail((await response.json()) as OnlineSubmission);
      setDetailError("");
    } catch (cause) {
      setDetail(null);
      setDetailError(cause instanceof Error ? cause.message : String(cause));
    }
  }, []);

  useEffect(() => {
    if (!API_BASE || !selectedId) {
      setDetail(null);
      return;
    }
    void loadDetail(selectedId);
  }, [selectedId, loadDetail, reloadToken]);

  useEffect(() => {
    if (!detail) return;
    if (detail.status !== "QUEUED" && detail.status !== "RUNNING") return;
    const timer = window.setTimeout(() => setReloadToken((value) => value + 1), 1500);
    return () => window.clearTimeout(timer);
  }, [detail]);

  if (!API_BASE) {
    return (
      <>
        {!embedded && (
          <div className="page-head">
            <h2>{copy.title}</h2>
            <p>{copy.subtitle}</p>
          </div>
        )}
        <div className="card">{copy.notConfigured}</div>
      </>
    );
  }

  const pageIndex = Math.floor(offset / PAGE_SIZE) + 1;
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <>
      {!embedded && (
        <div className="page-head">
          <h2>{copy.title}</h2>
          <p>{copy.subtitle}</p>
        </div>
      )}

      <div className="card">
        <div className="toolbar" style={{ flexWrap: "wrap", gap: 8 }}>
          <select
            aria-label={copy.verdict}
            value={verdict}
            onChange={(e) => {
              setVerdict(e.target.value);
              setOffset(0);
            }}
          >
            <option value="">{copy.allVerdicts}</option>
            {VERDICTS.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
          <select
            aria-label={copy.language}
            value={language}
            onChange={(e) => {
              setLanguage(e.target.value);
              setOffset(0);
            }}
          >
            <option value="">{copy.allLanguages}</option>
            {LANGUAGES.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
          <input
            aria-label={copy.problem}
            placeholder={copy.problemPlaceholder}
            value={problemId}
            onChange={(e) => {
              setProblemId(e.target.value);
              setOffset(0);
            }}
          />
          <select
            aria-label="sort"
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              setOffset(0);
            }}
          >
            <option value="createdAt">{copy.sortCreated}</option>
            <option value="scorePercent">{copy.sortScore}</option>
            <option value="durationMs">{copy.sortDuration}</option>
          </select>
          <select
            aria-label="order"
            value={order}
            onChange={(e) => {
              setOrder(e.target.value);
              setOffset(0);
            }}
          >
            <option value="desc">{copy.orderDesc}</option>
            <option value="asc">{copy.orderAsc}</option>
          </select>
          <button className="secondary" onClick={() => setReloadToken((value) => value + 1)}>
            {copy.refresh}
          </button>
          <span className="muted">
            {copy.total}: {total} · {copy.page} {pageIndex}/{pageCount}
          </span>
        </div>
        {listError && <p className="error">{listError}</p>}
      </div>

      <div className="split">
        <div className="card">
          {loading && items.length === 0 && <p className="muted">…</p>}
          {!loading && items.length === 0 && !listError && <p className="muted">{copy.empty}</p>}
          {items.length > 0 && (
            <div className="scroll">
              <table>
                <thead>
                  <tr>
                    <th>{copy.time}</th>
                    <th>{copy.problem}</th>
                    <th>{copy.language}</th>
                    <th>{copy.verdict}</th>
                    <th>{copy.score}</th>
                    <th>{copy.runtime}</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item) => (
                    <tr key={item.id} className={item.id === selectedId ? "selected" : undefined}>
                      <td className="mono">{new Date(item.createdAt).toLocaleString()}</td>
                      <td>{item.problemId}</td>
                      <td className="mono">{item.language}</td>
                      <td>
                        <span className={`status-pill ${verdictTone(item.verdict)}`}>
                          {verdictLabel(item.verdict)}
                        </span>
                      </td>
                      <td className="mono">{formatScore(item)}</td>
                      <td className="mono">{formatRuntime(item.durationMs)}</td>
                      <td>
                        <button className="secondary" onClick={() => setSelectedId(item.id)}>
                          {copy.view}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <div className="toolbar" style={{ marginTop: 10 }}>
            <button
              className="secondary"
              disabled={offset <= 0}
              onClick={() => setOffset(Math.max(0, offset - PAGE_SIZE))}
            >
              ← {copy.prev}
            </button>
            <button
              className="secondary"
              disabled={offset + PAGE_SIZE >= total}
              onClick={() => setOffset(offset + PAGE_SIZE)}
            >
              {copy.next} →
            </button>
          </div>
        </div>

        <div className="card">
          {!selectedId && <p className="muted">{copy.selectPrompt}</p>}
          {selectedId && detailError && <p className="error">{detailError}</p>}
          {selectedId && detail && (
            <>
              <div
                className="toolbar"
                style={{ justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}
              >
                <h3 className="mono">{detail.id.slice(0, 8)}</h3>
                <span className={`status-pill ${verdictTone(detail.verdict)}`}>
                  {verdictLabel(detail.verdict)} · {detail.status}
                </span>
              </div>
              <p className="muted">
                {copy.problem}: <span className="mono">{detail.problemId}</span>
                {detail.problemVersion !== undefined ? ` v${detail.problemVersion}` : ""} ·{" "}
                {copy.language}: <span className="mono">{detail.language}</span> ·{" "}
                {copy.judgeVersion}: <span className="mono">{detail.judgeVersion}</span>
                {detail.judgeConfig?.isolation
                  ? ` · ${copy.isolation}: ${detail.judgeConfig.isolation}`
                  : ""}
              </p>
              <div className="toolbar" style={{ flexWrap: "wrap", gap: 8 }}>
                <span className="pill">
                  {copy.score}: {formatScore(detail)}
                </span>
                <span className="pill">
                  {copy.runtime}: {formatRuntime(detail.durationMs)}
                </span>
                <span className="pill">
                  {copy.memory}: {formatMemory(detail.memoryKb)}
                </span>
                <span className="pill">
                  {copy.time}: {new Date(detail.createdAt).toLocaleString()}
                </span>
              </div>
              {detail.error && (
                <p className="error">
                  {copy.error}: {detail.error}
                </p>
              )}

              {(detail.rejudgeOf || (detail.rejudgeIds && detail.rejudgeIds.length > 0)) && (
                <div style={{ marginTop: 10 }}>
                  <h4>{copy.rejudgeHistory}</h4>
                  <div className="toolbar" style={{ flexWrap: "wrap", gap: 6 }}>
                    {detail.rejudgeOf && (
                      <button
                        className="secondary"
                        onClick={() => setSelectedId(detail.rejudgeOf ?? null)}
                      >
                        {copy.rejudgeOf} {detail.rejudgeOf.slice(0, 8)}
                      </button>
                    )}
                    {detail.rejudgeIds?.map((id) => (
                      <button key={id} className="secondary" onClick={() => setSelectedId(id)}>
                        {copy.rejudgeChild} {id.slice(0, 8)}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <h4>{copy.source}</h4>
              {detail.source ? (
                <pre className="code">{detail.source}</pre>
              ) : (
                <p className="muted">{copy.noSource}</p>
              )}

              {detail.testResults && detail.testResults.length > 0 && (
                <>
                  <h4>{copy.tests}</h4>
                  <div className="scroll" style={{ maxHeight: 260 }}>
                    <table>
                      <thead>
                        <tr>
                          <th>Test</th>
                          <th>{copy.verdict}</th>
                          <th>{copy.runtime}</th>
                          <th>{copy.memory}</th>
                          <th></th>
                        </tr>
                      </thead>
                      <tbody>
                        {detail.testResults.map((test) => (
                          <tr key={test.testCaseId}>
                            <td>{test.name || test.testCaseId}</td>
                            <td className={test.verdict === "AC" ? "ok" : "error"}>
                              {verdictLabel(test.verdict)}
                            </td>
                            <td className="mono">{formatRuntime(test.durationMs)}</td>
                            <td className="mono">{formatMemory(test.memoryKb)}</td>
                            <td className="muted">{test.message ?? ""}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}

              {detail.compileOutput &&
                (!detail.compileOutput.ok || detail.compileOutput.stderr) && (
                  <>
                    <h4>{copy.compileOutput}</h4>
                    <pre className="code">
                      {detail.compileOutput.stderr || detail.compileOutput.stdout}
                    </pre>
                  </>
                )}

              <h4>{copy.timeline}</h4>
              <div className="scroll" style={{ maxHeight: 180 }}>
                <table>
                  <tbody>
                    {detail.timeline.map((entry, index) => (
                      <tr key={`${entry.at}-${index}`}>
                        <td className="mono">{new Date(entry.at).toLocaleString()}</td>
                        <td>{entry.status}</td>
                        <td className="muted">{entry.note ?? ""}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </div>
    </>
  );
}
