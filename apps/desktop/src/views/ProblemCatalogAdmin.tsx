import { useCallback, useEffect, useState } from "react";
import type {
  ProblemDifficultyLevel,
  ProblemSubtask,
  ScoringPolicy,
  TestCase,
} from "@platform/shared-types";
import type { UiLanguage } from "../i18n";

interface AdminProblemRecord {
  id: string;
  version: number;
  titleVi: string;
  statementVi: string;
  inputVi: string;
  outputVi: string;
  difficulty: ProblemDifficultyLevel;
  tags: string[];
  timeLimitMs: number;
  memoryLimitMb: number;
  published: boolean;
  tests: TestCase[];
  scoring: {
    subtasks: ProblemSubtask[];
    maxPoints: number;
    policy?: ScoringPolicy;
    checker?: string;
  };
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  updatedBy: string;
}

interface ProblemDraft {
  id: string;
  titleVi: string;
  statementVi: string;
  inputVi: string;
  outputVi: string;
  difficulty: ProblemDifficultyLevel;
  tags: string;
  timeLimitMs: string;
  memoryLimitMb: string;
  published: boolean;
  testsJson: string;
  subtasksJson: string;
  maxPoints: string;
  policy: "" | ScoringPolicy;
  checker: string;
}

interface Props {
  apiBase: string;
  uiLang: UiLanguage;
  onError: (message: string) => void;
}

const DIFFICULTIES: readonly ProblemDifficultyLevel[] = ["starter", "easy", "medium", "hard"];
const SAMPLE_TEST = {
  id: "sample",
  name: "Mẫu",
  input: "1 2\n",
  expectedOutput: "3",
  hidden: false,
};

function emptyDraft(): ProblemDraft {
  return {
    id: "",
    titleVi: "",
    statementVi: "",
    inputVi: "",
    outputVi: "",
    difficulty: "easy",
    tags: "",
    timeLimitMs: "1000",
    memoryLimitMb: "256",
    published: false,
    testsJson: JSON.stringify([SAMPLE_TEST], null, 2),
    subtasksJson: JSON.stringify(
      [{ id: "all", nameVi: "Toàn bộ", points: 100, testCaseIds: ["sample"] }],
      null,
      2,
    ),
    maxPoints: "100",
    policy: "",
    checker: "",
  };
}

function toDraft(problem: AdminProblemRecord): ProblemDraft {
  return {
    id: problem.id,
    titleVi: problem.titleVi,
    statementVi: problem.statementVi,
    inputVi: problem.inputVi,
    outputVi: problem.outputVi,
    difficulty: problem.difficulty,
    tags: problem.tags.join(", "),
    timeLimitMs: String(problem.timeLimitMs),
    memoryLimitMb: String(problem.memoryLimitMb),
    published: problem.published,
    testsJson: JSON.stringify(problem.tests, null, 2),
    subtasksJson: JSON.stringify(problem.scoring.subtasks, null, 2),
    maxPoints: String(problem.scoring.maxPoints),
    policy: problem.scoring.policy ?? "",
    checker: problem.scoring.checker ?? "",
  };
}

function authHeaders(): Record<string, string> {
  const token = window.localStorage.getItem("cp-learning:firebaseIdToken");
  return token ? { Authorization: `Bearer ${token}` } : {};
}

function parseJsonArray(text: string, field: string): unknown[] {
  const parsed = JSON.parse(text) as unknown;
  if (!Array.isArray(parsed)) throw new Error(`${field} phải là JSON array`);
  return parsed;
}

export function ProblemCatalogAdmin({ apiBase, uiLang, onError }: Props) {
  const en = uiLang === "en";
  const [problems, setProblems] = useState<AdminProblemRecord[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [draft, setDraft] = useState<ProblemDraft | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!apiBase) {
      setNote(
        en
          ? "Server API (VITE_API_BASE_URL) is not configured."
          : "Chưa cấu hình VITE_API_BASE_URL.",
      );
      return;
    }
    try {
      const res = await fetch(`${apiBase}/api/admin/problems`, { headers: authHeaders() });
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        setNote(body.error ?? `HTTP ${res.status}`);
        return;
      }
      const body = (await res.json()) as { problems?: AdminProblemRecord[] };
      setProblems(body.problems ?? []);
      setNote("");
    } catch (cause) {
      setNote(cause instanceof Error ? cause.message : String(cause));
    }
  }, [apiBase, en]);

  useEffect(() => {
    void load();
  }, [load]);

  function startCreate() {
    setSelectedId(null);
    setDraft(emptyDraft());
    setNote("");
  }

  function startEdit(problem: AdminProblemRecord) {
    setSelectedId(problem.id);
    setDraft(toDraft(problem));
    setNote("");
  }

  async function save() {
    if (!draft || !apiBase || busy) return;
    setBusy(true);
    setNote("");
    try {
      const tests = parseJsonArray(draft.testsJson, "tests");
      const subtasks = parseJsonArray(draft.subtasksJson, "subtasks");
      const maxPoints = Number(draft.maxPoints);
      const timeLimitMs = Number(draft.timeLimitMs);
      const memoryLimitMb = Number(draft.memoryLimitMb);
      if (!Number.isFinite(maxPoints) || !Number.isFinite(timeLimitMs)) {
        throw new Error("maxPoints/timeLimitMs phải là số");
      }
      if (!Number.isFinite(memoryLimitMb)) throw new Error("memoryLimitMb phải là số");
      const body: Record<string, unknown> = {
        id: draft.id.trim(),
        titleVi: draft.titleVi.trim(),
        statementVi: draft.statementVi.trim(),
        inputVi: draft.inputVi,
        outputVi: draft.outputVi,
        difficulty: draft.difficulty,
        tags: draft.tags
          .split(",")
          .map((tag) => tag.trim())
          .filter(Boolean),
        timeLimitMs,
        memoryLimitMb,
        published: draft.published,
        tests,
        subtasks,
        maxPoints,
      };
      if (draft.policy) body.policy = draft.policy;
      if (draft.checker.trim()) body.checker = draft.checker.trim();

      const editing = selectedId !== null;
      const res = await fetch(
        editing
          ? `${apiBase}/api/admin/problems/${encodeURIComponent(selectedId)}`
          : `${apiBase}/api/admin/problems`,
        {
          method: editing ? "PUT" : "POST",
          headers: { "Content-Type": "application/json", ...authHeaders() },
          body: JSON.stringify(body),
        },
      );
      if (!res.ok) {
        const payload = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(payload.error ?? `HTTP ${res.status}`);
      }
      const saved = (await res.json()) as { problem: AdminProblemRecord };
      setSelectedId(saved.problem.id);
      setDraft(toDraft(saved.problem));
      setNote(
        en
          ? `Saved ${saved.problem.id} v${saved.problem.version}.`
          : `Đã lưu ${saved.problem.id} v${saved.problem.version}.`,
      );
      await load();
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : String(cause);
      setNote(message);
      onError(message);
    } finally {
      setBusy(false);
    }
  }

  async function togglePublished(problem: AdminProblemRecord) {
    if (!apiBase || busy) return;
    setBusy(true);
    try {
      const res = await fetch(`${apiBase}/api/admin/problems/${encodeURIComponent(problem.id)}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", ...authHeaders() },
        body: JSON.stringify({ published: !problem.published }),
      });
      if (!res.ok) {
        const payload = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(payload.error ?? `HTTP ${res.status}`);
      }
      await load();
      setNote(
        en
          ? `${!problem.published ? "Published" : "Unpublished"} ${problem.id}.`
          : `Đã ${!problem.published ? "xuất bản" : "ẩn"} ${problem.id}.`,
      );
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : String(cause);
      setNote(message);
      onError(message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="card">
      <div className="toolbar" style={{ marginBottom: 8 }}>
        <h3 style={{ margin: 0 }}>
          {en ? "Managed problem catalog" : "Kho bài tập quản lý (server)"}
        </h3>
        <button className="secondary" onClick={() => void load()}>
          {en ? "Refresh" : "Tải lại"}
        </button>
        <button className="primary" onClick={startCreate}>
          {en ? "New problem" : "Tạo problem"}
        </button>
      </div>
      {note && <p className="muted">{note}</p>}

      <div className="scroll" style={{ maxHeight: 240, marginBottom: 12 }}>
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>{en ? "Title" : "Tiêu đề"}</th>
              <th>v</th>
              <th>Tests</th>
              <th>{en ? "Status" : "Trạng thái"}</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {problems.map((problem) => (
              <tr key={problem.id}>
                <td className="mono">{problem.id}</td>
                <td>{problem.titleVi}</td>
                <td>{problem.version}</td>
                <td>{problem.tests.length}</td>
                <td>
                  <span className={`status-pill ${problem.published ? "ok" : ""}`}>
                    {problem.published ? (en ? "published" : "công khai") : en ? "hidden" : "ẩn"}
                  </span>
                </td>
                <td>
                  <button className="secondary" onClick={() => startEdit(problem)}>
                    {en ? "Edit" : "Sửa"}
                  </button>{" "}
                  <button
                    className="secondary"
                    disabled={busy}
                    onClick={() => void togglePublished(problem)}
                  >
                    {problem.published ? (en ? "Unpublish" : "Ẩn") : en ? "Publish" : "Xuất bản"}
                  </button>
                </td>
              </tr>
            ))}
            {problems.length === 0 && (
              <tr>
                <td colSpan={6} className="muted">
                  {en ? "No managed problems yet." : "Chưa có problem nào trong kho quản lý."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {draft && (
        <>
          <h3>
            {selectedId
              ? `${en ? "Edit" : "Sửa"} ${selectedId}`
              : en
                ? "New problem"
                : "Problem mới"}
          </h3>
          <div className="grid cols-2">
            <div>
              <label htmlFor="problem-id">ID</label>
              <input
                id="problem-id"
                value={draft.id}
                disabled={selectedId !== null}
                onChange={(e) => setDraft({ ...draft, id: e.target.value })}
              />
              <label htmlFor="problem-title">{en ? "Title" : "Tiêu đề"}</label>
              <input
                id="problem-title"
                value={draft.titleVi}
                onChange={(e) => setDraft({ ...draft, titleVi: e.target.value })}
              />
              <label htmlFor="problem-difficulty">{en ? "Difficulty" : "Độ khó"}</label>
              <select
                id="problem-difficulty"
                value={draft.difficulty}
                onChange={(e) =>
                  setDraft({ ...draft, difficulty: e.target.value as ProblemDifficultyLevel })
                }
              >
                {DIFFICULTIES.map((difficulty) => (
                  <option key={difficulty} value={difficulty}>
                    {difficulty}
                  </option>
                ))}
              </select>
              <label htmlFor="problem-tags">Tags</label>
              <input
                id="problem-tags"
                value={draft.tags}
                onChange={(e) => setDraft({ ...draft, tags: e.target.value })}
              />
            </div>
            <div>
              <label htmlFor="problem-time">
                {en ? "Time limit (ms)" : "Giới hạn thời gian (ms)"}
              </label>
              <input
                id="problem-time"
                value={draft.timeLimitMs}
                onChange={(e) => setDraft({ ...draft, timeLimitMs: e.target.value })}
              />
              <label htmlFor="problem-memory">
                {en ? "Memory limit (MB)" : "Giới hạn bộ nhớ (MB)"}
              </label>
              <input
                id="problem-memory"
                value={draft.memoryLimitMb}
                onChange={(e) => setDraft({ ...draft, memoryLimitMb: e.target.value })}
              />
              <label htmlFor="problem-maxpoints">maxPoints</label>
              <input
                id="problem-maxpoints"
                value={draft.maxPoints}
                onChange={(e) => setDraft({ ...draft, maxPoints: e.target.value })}
              />
              <label htmlFor="problem-policy">Scoring policy</label>
              <select
                id="problem-policy"
                value={draft.policy}
                onChange={(e) =>
                  setDraft({ ...draft, policy: e.target.value as "" | ScoringPolicy })
                }
              >
                <option value="">{en ? "Default" : "Mặc định"}</option>
                <option value="all-or-nothing">all-or-nothing</option>
                <option value="proportional">proportional</option>
              </select>
              <label htmlFor="problem-checker">Checker</label>
              <input
                id="problem-checker"
                placeholder="exact"
                value={draft.checker}
                onChange={(e) => setDraft({ ...draft, checker: e.target.value })}
              />
            </div>
          </div>

          <label htmlFor="problem-statement">{en ? "Statement" : "Đề bài"}</label>
          <textarea
            id="problem-statement"
            value={draft.statementVi}
            onChange={(e) => setDraft({ ...draft, statementVi: e.target.value })}
          />
          <label htmlFor="problem-input">{en ? "Input description" : "Mô tả input"}</label>
          <input
            id="problem-input"
            value={draft.inputVi}
            onChange={(e) => setDraft({ ...draft, inputVi: e.target.value })}
          />
          <label htmlFor="problem-output">{en ? "Output description" : "Mô tả output"}</label>
          <input
            id="problem-output"
            value={draft.outputVi}
            onChange={(e) => setDraft({ ...draft, outputVi: e.target.value })}
          />

          <div className="grid cols-2">
            <div>
              <label htmlFor="problem-tests">
                tests JSON ({en ? "hidden defaults to true" : "hidden mặc định true"})
              </label>
              <textarea
                id="problem-tests"
                className="mono"
                style={{ minHeight: 180 }}
                value={draft.testsJson}
                onChange={(e) => setDraft({ ...draft, testsJson: e.target.value })}
              />
            </div>
            <div>
              <label htmlFor="problem-subtasks">subtasks JSON</label>
              <textarea
                id="problem-subtasks"
                className="mono"
                style={{ minHeight: 180 }}
                value={draft.subtasksJson}
                onChange={(e) => setDraft({ ...draft, subtasksJson: e.target.value })}
              />
            </div>
          </div>

          <div className="toolbar" style={{ marginTop: 8 }}>
            <label style={{ display: "flex", gap: 6, alignItems: "center" }}>
              <input
                type="checkbox"
                checked={draft.published}
                onChange={(e) => setDraft({ ...draft, published: e.target.checked })}
              />
              {en ? "Published" : "Công khai"}
            </label>
            <button className="primary" disabled={busy} onClick={() => void save()}>
              {en ? "Save" : "Lưu"}
            </button>
            <button
              className="secondary"
              onClick={() => {
                setSelectedId(null);
                setDraft(null);
                setNote("");
              }}
            >
              {en ? "Close editor" : "Đóng editor"}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
