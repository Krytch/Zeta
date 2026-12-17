import { useEffect, useMemo, useRef, useState } from "react";
import Editor from "@monaco-editor/react";
import type { editor as MonacoEditor } from "monaco-editor";
import {
  buildCompilerArgs,
  buildJudgeTestResult,
  generateConstraintTests,
  generateTestsFromProblem,
  newId,
  scoreJudgeResults,
  type TestGeneratorKind,
  type TestGeneratorMode,
} from "@platform/core";
import {
  DEFAULT_COMPILE_TIMEOUT_MS,
  DEFAULT_EXECUTION_TIMEOUT_MS,
  DEFAULT_OUTPUT_LIMIT_BYTES,
} from "@platform/config";
import type {
  CompilerProfile,
  CompilerProfileId,
  ExecuteResult,
  JudgeRunResult,
  JudgeTestResult,
  LanguageMode,
  Lesson,
  OnlineSubmission,
  Project,
  TestCase,
  ToolchainInfo,
} from "@platform/shared-types";
import { subtasksForProblem, type BuiltinProblem } from "@platform/problems";
import { platform } from "../adapters/platform";
import { t, type UiLanguage } from "../i18n";

interface Props {
  lesson: Lesson | null;
  problem?: BuiltinProblem | null;
  toolchains: ToolchainInfo[];
  profiles: CompilerProfile[];
  languageMode?: LanguageMode;
  uiLang?: UiLanguage;
  onProgress: (
    entityId: string,
    title?: string,
    eventType?: "lesson_completed" | "problem_solved",
  ) => void;
  onError: (message: string) => void;
}

const STARTER_CPP = `// Viet code cua ban o day
`;

const STARTER_PY = `# Viet code cua ban o day
`;

const DEFAULT_TESTS: TestCase[] = [
  { id: "t1", name: "Mẫu 1", input: "5\n", expectedOutput: "25" },
  { id: "t2", name: "Mẫu 2", input: "1\n", expectedOutput: "1" },
  { id: "t3", name: "Số âm", input: "-3\n", expectedOutput: "9" },
];

type RunOutput =
  | {
      kind: "single";
      input: string;
      expectedOutput: string;
      result: JudgeTestResult;
      response: ExecuteResult;
    }
  | {
      kind: "tests";
      cases: Array<{ test: TestCase; result: JudgeTestResult }>;
    };

const API_BASE = String(import.meta.env.VITE_API_BASE_URL ?? "").replace(/\/$/, "");

function verdictLabel(v: string): string {
  const map: Record<string, string> = {
    AC: "ACCEPTED",
    WA: "WRONG_ANSWER",
    CE: "COMPILATION_ERROR",
    TLE: "TIME_LIMIT_EXCEEDED",
    MLE: "MEMORY_LIMIT_EXCEEDED",
    RE: "RUNTIME_ERROR",
    SKIPPED: "SKIPPED",
    PENDING: "PENDING",
  };
  return map[v] ?? v;
}

async function authToken(): Promise<string | null> {
  // Dynamic import avoids a static cycle with firebase.ts, which imports the platform adapter.
  const { currentIdToken } = await import("../adapters/firebase");
  return currentIdToken();
}

async function pollServerSubmission(id: string): Promise<OnlineSubmission> {
  const started = Date.now();
  while (Date.now() - started < 60_000) {
    const token = await authToken();
    const response = await fetch(`${API_BASE}/api/submissions/${encodeURIComponent(id)}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const body = (await response.json()) as OnlineSubmission;
    if (body.status === "DONE" || body.status === "ERROR" || body.status === "CANCELLED") {
      return body;
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error("Hết thời gian chờ server judge");
}

export function IDEView({
  lesson,
  problem,
  toolchains,
  profiles,
  languageMode = "cpp",
  uiLang = "vi",
  onProgress,
  onError,
}: Props) {
  const [projects, setProjects] = useState<Project[]>([]);
  const [projectId, setProjectId] = useState("");
  const isPython =
    languageMode === "python" || lesson?.language === "python" || problem?.language === "python";
  const starter = isPython ? STARTER_PY : STARTER_CPP;
  const [code, setCode] = useState((isPython ? lesson?.pythonCode : lesson?.cpp17Code) ?? starter);
  const [stdin, setStdin] = useState("5\n");
  const [expected, setExpected] = useState("25");
  const [tests, setTests] = useState<TestCase[]>(DEFAULT_TESTS);
  const [profileId, setProfileId] = useState<CompilerProfileId>("learning");
  const [compilerPath, setCompilerPath] = useState("");
  const [customFlags, setCustomFlags] = useState("");
  const [result, setResult] = useState<ExecuteResult | null>(null);
  const [runOutput, setRunOutput] = useState<RunOutput | null>(null);
  const [judge, setJudge] = useState<JudgeRunResult | null>(null);
  const [running, setRunning] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [serverResult, setServerResult] = useState<OnlineSubmission | null>(null);
  const [executionId, setExecutionId] = useState("");
  const [notice, setNotice] = useState("");
  const [genKind, setGenKind] = useState<TestGeneratorKind>("int-array");
  const [genMode, setGenMode] = useState<TestGeneratorMode>("random");
  const [testsOpen, setTestsOpen] = useState(false);

  useEffect(() => {
    if (!problem) return;
    const draftKey = `cz.draft.${problem.id}.${isPython ? "python" : "cpp"}`;
    const t = window.setTimeout(() => localStorage.setItem(draftKey, code), 400);
    return () => window.clearTimeout(t);
  }, [code, problem?.id, isPython]);
  const [remoteCompiler, setRemoteCompiler] = useState(isPython ? "python" : "g++");
  const remoteAvailable = platform.kind === "web" && API_BASE.length > 0;
  const editorRef = useRef<MonacoEditor.IStandaloneCodeEditor | null>(null);

  function jumpToDiagnostic(line: number, column: number) {
    const ed = editorRef.current;
    if (!ed || line <= 0) return;
    ed.revealLineInCenter(line);
    ed.setPosition({ lineNumber: line, column: Math.max(1, column || 1) });
    ed.focus();
  }

  const compilers = useMemo(
    () =>
      toolchains.filter((t) => {
        if (!t.available || !t.compatible) return false;
        if (isPython) return ["python", "python3", "py"].includes(t.kind);
        return ["g++", "clang++"].includes(t.kind);
      }),
    [toolchains, isPython],
  );

  useEffect(() => {
    if (problem) return; // problem effect owns code
    const next = isPython ? lesson?.pythonCode : lesson?.cpp17Code;
    if (next) setCode(next);
    if (!next && !lesson) setCode(isPython ? STARTER_PY : STARTER_CPP);
  }, [lesson, isPython, problem?.id]);

  useEffect(() => {
    if (!problem) return;
    // "Làm bài" opens an empty language template (no prefilled solution).
    // Restore previously saved local draft for this problem+language if present.
    const draftKey = `cz.draft.${problem.id}.${isPython ? "python" : "cpp"}`;
    const draft = localStorage.getItem(draftKey);
    setCode(draft && draft.trim().length > 0 ? draft : isPython ? STARTER_PY : STARTER_CPP);
    setTests(problem.tests.map((t) => ({ ...t })));
    const first = problem.tests[0];
    if (first) {
      setStdin(first.input);
      setExpected(first.expectedOutput);
    }
    setResult(null);
    setRunOutput(null);
    setJudge(null);
    setServerResult(null);
    setNotice(
      `Đã nạp bài: ${problem.titleVi} (${problem.tests.length} test). Viết lời giải của bạn rồi bấm "Chấm tất cả".`,
    );
  }, [problem?.id, isPython]);

  useEffect(() => {
    platform
      .projects()
      .then((items) => {
        setProjects(items);
        const first = items[0];
        if (first) {
          setProjectId(first.id);
          // A lesson/problem owns the editor content. Loading a saved scratch
          // project here must not overwrite the empty "Làm bài" template.
          if (!problem && !lesson) {
            setCode(first.files.find((f) => f.path === first.activeFile)?.content ?? starter);
          }
          setProfileId(first.profileId);
        }
      })
      .catch((err: unknown) => onError(String(err)));
  }, [onError]);

  useEffect(() => {
    if (!compilerPath && compilers[0]) setCompilerPath(compilers[0].path);
  }, [compilers, compilerPath]);

  useEffect(() => {
    // When switching mode, reset compiler selection to a matching one.
    if (compilers[0] && !compilers.some((c) => c.path === compilerPath)) {
      setCompilerPath(compilers[0].path);
    }
    if (isPython) setRemoteCompiler((v) => (v === "g++" || v === "clang++" ? "python" : v));
    else setRemoteCompiler((v) => (v === "python" || v === "python3" || v === "py" ? "g++" : v));
  }, [isPython, compilers]);

  async function saveProject() {
    try {
      const now = new Date().toISOString();
      const existing = projects.find((item) => item.id === projectId);
      const fileName = isPython ? "main.py" : "main.cpp";
      const project: Project = {
        id: projectId || newId("proj"),
        name:
          existing?.name ??
          (lesson ? `Bài: ${lesson.titleVi}` : isPython ? "Dự án Python" : "Dự án C++17"),
        files: [{ path: fileName, content: code }],
        activeFile: fileName,
        profileId,
        updatedAt: now,
        version: existing?.version ?? 1,
        syncStatus: "pending",
      };
      const version = await platform.saveProject(project);
      setProjectId(project.id);
      setProjects(await platform.projects());
      setNotice(
        `Đã lưu dự án (${platform.kind === "desktop" ? "SQLite" : "localStorage"}, v${version}).`,
      );
    } catch (err) {
      onError(String(err));
    }
  }

  function toolchainPathOrError(): string | null {
    const path = remoteAvailable ? remoteCompiler.trim() : compilerPath;
    if (!path) {
      onError(
        remoteAvailable
          ? isPython
            ? "Nhập đường dẫn Python trên server (ví dụ python3)."
            : "Nhập compiler trên server (ví dụ g++)."
          : isPython
            ? "Chưa tìm thấy Python. Vào Cài đặt > Toolchain để chọn python."
            : "Chưa có compiler. Vào Cài đặt > Toolchain để chọn g++/clang++.",
      );
      return null;
    }
    return path;
  }

  async function runSingle(input: string, expectedOutput: string, record: boolean) {
    const toolchain = toolchainPathOrError();
    if (!toolchain) return;
    const id = newId("run");
    setExecutionId(id);
    setRunning(true);
    setResult(null);
    setRunOutput(null);
    setJudge(null);
    try {
      const fileName = isPython ? "main.py" : "main.cpp";
      const response = await platform.execute({
        executionId: id,
        projectId: projectId || "scratch",
        toolchainPath: toolchain,
        standard: "c++17",
        args: isPython ? [] : buildCompilerArgs(profileId, "c++17", [], customFlags),
        sources: [{ path: fileName, content: code }],
        entryPath: fileName,
        timeoutMs: DEFAULT_EXECUTION_TIMEOUT_MS,
        compileTimeoutMs: DEFAULT_COMPILE_TIMEOUT_MS,
        outputLimitBytes: DEFAULT_OUTPUT_LIMIT_BYTES,
        stdin: input,
        language: isPython ? "python" : "cpp",
      });
      setResult(response);
      const testResult = buildJudgeTestResult(
        { id: "single", name: "Run", input, expectedOutput },
        response.compile,
        response.run,
      );
      setRunOutput({ kind: "single", input, expectedOutput, result: testResult, response });
      const summary = scoreJudgeResults(response.compile, [testResult]);
      setJudge(summary);
      try {
        await platform.saveSubmission({
          id: newId("sub"),
          problemId: problem?.id || projectId || lesson?.id || "scratch",
          source: code,
          verdict: summary.verdict,
          environment: remoteAvailable ? "remote" : "local",
          createdAt: new Date().toISOString(),
          stdout: response.run?.stdout ?? "",
          stderr: [response.compile.stderr, response.run?.stderr].filter(Boolean).join("\n"),
          exitCode: response.run?.exitCode ?? response.compile.exitCode,
          durationMs: summary.durationMs,
          language: isPython ? "python" : "cpp",
          scorePercent: summary.scorePercent,
        });
      } catch (err) {
        onError(String(err));
      }
      if (record && summary.verdict === "AC") {
        if (problem) onProgress(problem.id, problem.titleVi, "problem_solved");
        else if (lesson) onProgress(lesson.id, lesson.titleVi, "lesson_completed");
      }
    } catch (err) {
      onError(String(err));
    } finally {
      setRunning(false);
    }
  }

  async function runAllTests() {
    const toolchain = toolchainPathOrError();
    if (!toolchain) return;
    if (tests.length === 0) {
      onError("Chưa có test case.");
      return;
    }
    setRunning(true);
    setJudge(null);
    setResult(null);
    setRunOutput({ kind: "tests", cases: [] });
    const perTest: JudgeTestResult[] = [];
    const outputCases: Array<{ test: TestCase; result: JudgeTestResult }> = [];
    let compile: ExecuteResult["compile"] | null = null;
    try {
      const fileName = isPython ? "main.py" : "main.cpp";
      for (const tc of tests) {
        const id = newId("run");
        setExecutionId(id);
        const response = await platform.execute({
          executionId: id,
          projectId: projectId || "scratch",
          toolchainPath: toolchain,
          standard: "c++17",
          args: isPython ? [] : buildCompilerArgs(profileId, "c++17", [], customFlags),
          sources: [{ path: fileName, content: code }],
          entryPath: fileName,
          timeoutMs: DEFAULT_EXECUTION_TIMEOUT_MS,
          compileTimeoutMs: DEFAULT_COMPILE_TIMEOUT_MS,
          outputLimitBytes: DEFAULT_OUTPUT_LIMIT_BYTES,
          stdin: tc.input,
          language: isPython ? "python" : "cpp",
        });
        compile = response.compile;
        setResult(response);
        const testResult = buildJudgeTestResult(tc, response.compile, response.run);
        perTest.push(testResult);
        outputCases.push({ test: tc, result: testResult });
        setRunOutput({ kind: "tests", cases: [...outputCases] });
        if (!response.compile.ok) break; // CE: no point running remaining tests
      }
      if (compile) {
        const subtaskInput = problem
          ? subtasksForProblem(problem).map((st) => ({
              id: st.id,
              nameVi: st.nameVi,
              points: st.points,
              testCaseIds: st.testCaseIds,
            }))
          : undefined;
        const summary = scoreJudgeResults(compile, perTest, subtaskInput);
        setJudge(summary);
        try {
          await platform.saveSubmission({
            id: newId("sub"),
            problemId: problem?.id || projectId || lesson?.id || "scratch",
            source: code,
            verdict: summary.verdict,
            environment: remoteAvailable ? "remote" : "local",
            createdAt: new Date().toISOString(),
            stdout: perTest.map((r) => `[${r.name}] ${r.verdict}`).join("\n"),
            stderr: compile.stderr,
            exitCode: compile.exitCode,
            durationMs: summary.durationMs,
            language: isPython ? "python" : "cpp",
            scorePercent: summary.scorePercent,
          });
        } catch (err) {
          onError(String(err));
        }
        if (summary.verdict === "AC") {
          if (problem) onProgress(problem.id, problem.titleVi, "problem_solved");
          else if (lesson) onProgress(lesson.id, lesson.titleVi, "lesson_completed");
        }
        setNotice(`Chấm xong: ${summary.passed}/${summary.total} test (${summary.scorePercent}%).`);
      }
    } catch (err) {
      onError(String(err));
    } finally {
      setRunning(false);
    }
  }

  async function submitOfficial() {
    if (!problem) {
      onError("Chỉ nộp bài chính thức khi đang mở một bài tập.");
      return;
    }
    if (!API_BASE) {
      onError("Chưa cấu hình VITE_API_BASE_URL để nộp bài lên server.");
      return;
    }
    const toolchain = toolchainPathOrError();
    if (!toolchain) return;
    setSubmitting(true);
    setServerResult(null);
    try {
      const fileName = isPython ? "main.py" : "main.cpp";
      const request = {
        executionId: newId("sub"),
        projectId: problem.id,
        toolchainPath: toolchain,
        standard: "c++17" as const,
        args: isPython ? [] : buildCompilerArgs(profileId, "c++17", [], customFlags),
        sources: [{ path: fileName, content: code }],
        entryPath: fileName,
        timeoutMs: DEFAULT_EXECUTION_TIMEOUT_MS,
        compileTimeoutMs: DEFAULT_COMPILE_TIMEOUT_MS,
        outputLimitBytes: DEFAULT_OUTPUT_LIMIT_BYTES,
        stdin: "",
        language: isPython ? ("python" as const) : ("cpp" as const),
      };
      const token = await authToken();
      const response = await fetch(`${API_BASE}/api/submissions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          problemId: problem.id,
          problemVersion: 1,
          language: isPython ? "python3" : "cpp17",
          source: code,
          request,
          clientRequestId: newId("subreq"),
        }),
      });
      if (!response.ok) {
        const body = (await response.json().catch(() => ({}))) as { error?: string };
        throw new Error(body.error ?? `HTTP ${response.status}`);
      }
      const created = (await response.json()) as OnlineSubmission;
      setNotice(`Đã gửi submission ${created.id.slice(0, 8)} tới server, đang chấm...`);
      const finished = await pollServerSubmission(created.id);
      setServerResult(finished);
      setNotice(
        `Server chấm xong: ${verdictLabel(finished.verdict)} (${finished.scorePercent ?? 0}%).`,
      );
      if (finished.verdict === "AC") {
        onProgress(problem.id, problem.titleVi, "problem_solved");
      }
    } catch (err) {
      onError(String(err));
    } finally {
      setSubmitting(false);
    }
  }

  function addTest() {
    const id = newId("test");
    setTests((prev) => [
      ...prev,
      { id, name: `Test ${prev.length + 1}`, input: stdin, expectedOutput: expected },
    ]);
  }
  function removeTest(id: string) {
    setTests((prev) => prev.filter((t) => t.id !== id));
  }
  function updateTest(id: string, patch: Partial<TestCase>) {
    setTests((prev) => prev.map((t) => (t.id === id ? { ...t, ...patch } : t)));
  }

  async function saveTests() {
    try {
      await platform.saveTestCollection(
        projectId || "collection_custom",
        "Bộ test hiện tại",
        tests,
      );
      setNotice(`Đã lưu ${tests.length} test.`);
    } catch (err) {
      onError(String(err));
    }
  }

  async function loadTests() {
    try {
      const collections = await platform.testCollections();
      const found =
        collections.find((c) => c.id === (projectId || "collection_custom")) ?? collections[0];
      if (found?.cases?.length) {
        setTests(found.cases);
        setNotice(`Đã tải ${found.cases.length} test.`);
      } else {
        setNotice("Chưa có bộ test đã lưu.");
      }
    } catch (err) {
      onError(String(err));
    }
  }

  return (
    <>
      {problem && (
        <div className="card" style={{ marginBottom: 12 }}>
          <h3>{problem.titleVi}</h3>
          <p>{problem.statementVi}</p>
          <p className="muted">
            <strong>Input:</strong> {problem.inputVi}
          </p>
          <p className="muted">
            <strong>Output:</strong> {problem.outputVi}
          </p>
          <div className="toolbar">
            <span className="pill">{problem.difficulty}</span>
            <span className="pill">
              {problem.official
                ? `${problem.tests.length} ${uiLang === "en" ? "public samples" : "mẫu công khai"}`
                : `${problem.tests.length} test`}
            </span>
            {problem.official && (
              <span
                className="pill"
                title={uiLang === "en" ? "Hidden tests run on the server" : "Test ẩn chấm ở server"}
              >
                {uiLang === "en" ? "official · server tests" : "official · test server"}
              </span>
            )}
            {problem.tags.map((tag) => (
              <span key={tag} className="pill">
                {tag}
              </span>
            ))}
          </div>
          {problem.official && (
            <p className="muted" style={{ fontSize: 13 }}>
              {uiLang === "en"
                ? "Local runs use the public samples only. Submitting scores against the hidden server-side tests."
                : "Chạy local chỉ dùng mẫu công khai. Nộp bài sẽ chấm bằng bộ test ẩn phía server."}
            </p>
          )}
        </div>
      )}

      {notice && <div className="notice">{notice}</div>}

      <div className="card">
        {remoteAvailable && (
          <div className="row">
            <div>
              <label>Compiler trên server</label>
              <input value={remoteCompiler} onChange={(e) => setRemoteCompiler(e.target.value)} />
            </div>
          </div>
        )}
        <div className="row">
          <div>
            <label>{isPython ? "Python interpreter" : "Compiler"}</label>
            <select value={compilerPath} onChange={(e) => setCompilerPath(e.target.value)}>
              <option value="">-- chọn compiler --</option>
              {compilers.map((tool) => (
                <option key={tool.kind} value={tool.path}>
                  {tool.kind} - {tool.version}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label>Profile</label>
            <select
              value={profileId}
              onChange={(e) => setProfileId(e.target.value as CompilerProfileId)}
            >
              {profiles.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.labelVi} ({p.id})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label>{t(uiLang, "ide.customFlags")}</label>
            <input
              value={customFlags}
              onChange={(e) => setCustomFlags(e.target.value)}
              placeholder={isPython ? "(không dùng cho Python)" : "-DLOCAL"}
              disabled={isPython}
            />
          </div>
        </div>
      </div>

      <div className="split ide-layout">
        <div className="ide-main-panel">
          <div className="editor-shell">
            <Editor
              height="100%"
              defaultLanguage={isPython ? "python" : "cpp"}
              language={isPython ? "python" : "cpp"}
              theme="vs-dark"
              value={code}
              onChange={(value) => setCode(value ?? "")}
              onMount={(editor) => {
                editorRef.current = editor;
              }}
              options={{
                fontSize: 14,
                fontFamily:
                  "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
                fontLigatures: true,
                minimap: { enabled: false },
                automaticLayout: true,
                smoothScrolling: true,
                cursorSmoothCaretAnimation: "on",
                padding: { top: 12, bottom: 12 },
                renderLineHighlight: "all",
                bracketPairColorization: { enabled: true },
                tabSize: 4,
              }}
            />
          </div>
          <div className="toolbar" style={{ marginTop: 10 }}>
            <button
              className="primary"
              disabled={running}
              onClick={() => void runSingle(stdin, expected, true)}
            >
              {running ? t(uiLang, "ide.running") : t(uiLang, "ide.compileAndRun")}
            </button>
            <button className="secondary" disabled={running} onClick={() => void runAllTests()}>
              {t(uiLang, "ide.judgeAll")} ({tests.length})
            </button>
            <button
              className="secondary"
              disabled={running || submitting || !problem || !API_BASE}
              onClick={() => void submitOfficial()}
              title={API_BASE ? undefined : "Chưa cấu hình VITE_API_BASE_URL"}
            >
              {submitting
                ? uiLang === "en"
                  ? "Submitting..."
                  : "Đang nộp..."
                : uiLang === "en"
                  ? "Submit (server)"
                  : "Nộp bài (server)"}
            </button>
            <button
              className="danger"
              disabled={!running || remoteAvailable}
              onClick={() => void platform.cancel(executionId)}
            >
              {t(uiLang, "ide.cancel")}
            </button>
            <button className="secondary" onClick={() => void saveProject()}>
              {t(uiLang, "ide.saveProject")}
            </button>
            <span className="muted">
              {projects.length} dự án
              {remoteAvailable ? " • remote không hỗ trợ hủy" : ""}
            </span>
          </div>
          {projects.length > 0 && (
            <select
              value={projectId}
              onChange={(e) => {
                const next = projects.find((item) => item.id === e.target.value);
                setProjectId(e.target.value);
                if (next) {
                  setCode(next.files.find((f) => f.path === next.activeFile)?.content ?? "");
                  setProfileId(next.profileId);
                }
              }}
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          )}

          <div className="card ide-sample-panel">
            <h3>{t(uiLang, "ide.sampleIo")}</h3>
            <div className="ide-input-grid">
              <div>
                <label htmlFor="ide-stdin">Input</label>
                <textarea id="ide-stdin" value={stdin} onChange={(e) => setStdin(e.target.value)} />
              </div>
              <div>
                <label htmlFor="ide-expected">Expected output</label>
                <textarea
                  id="ide-expected"
                  value={expected}
                  onChange={(e) => setExpected(e.target.value)}
                />
              </div>
            </div>
            <div className="toolbar" style={{ marginTop: 10 }}>
              <button
                className="secondary"
                disabled={running}
                onClick={() => void runSingle(stdin, expected, false)}
              >
                {t(uiLang, "ide.runSample")}
              </button>
              <button className="secondary" onClick={addTest}>
                {t(uiLang, "ide.addTest")}
              </button>
              <button className="secondary" onClick={() => void saveTests()}>
                {t(uiLang, "ide.saveTests")}
              </button>
              <button className="secondary" onClick={() => void loadTests()}>
                {t(uiLang, "ide.loadTests")}
              </button>
            </div>
          </div>
          <div className="card ide-run-output">
            <h3>
              {runOutput?.kind === "tests"
                ? uiLang === "en"
                  ? `Test outputs (${runOutput.cases.length})`
                  : `Kết quả các test (${runOutput.cases.length})`
                : uiLang === "en"
                  ? "Program output"
                  : "Kết quả chạy"}
            </h3>
            {!runOutput && (
              <div className="empty-state">
                <strong>{uiLang === "en" ? "No output yet" : "Chưa có output"}</strong>
                {uiLang === "en"
                  ? "Run your code to see its output here."
                  : "Chạy code để xem output ngay bên dưới."}
              </div>
            )}
            {runOutput?.kind === "tests" && runOutput.cases.length === 0 && (
              <div className="empty-state">
                <strong>
                  {running
                    ? uiLang === "en"
                      ? "Running tests"
                      : "Đang chạy test"
                    : uiLang === "en"
                      ? "No test output"
                      : "Chưa có output test"}
                </strong>
                {running
                  ? uiLang === "en"
                    ? "Test results will appear here as they finish."
                    : "Kết quả từng test sẽ xuất hiện tại đây khi chạy xong."
                  : uiLang === "en"
                    ? "Run the test suite to see input and output for each test."
                    : "Chấm test để xem input và output của từng test."}
              </div>
            )}
            {runOutput?.kind === "single" && (
              <div className="ide-test-result">
                <div className="ide-test-result-heading">
                  <strong>{uiLang === "en" ? "Sample run" : "Chạy input riêng"}</strong>
                  <span className={`status-pill ${runOutput.result.passed ? "ok" : "err"}`}>
                    {verdictLabel(runOutput.result.verdict)}
                  </span>
                </div>
                <div className="ide-test-result-grid">
                  <div>
                    <label>Input</label>
                    <pre className="code">{runOutput.input || "—"}</pre>
                  </div>
                  <div>
                    <label>{uiLang === "en" ? "Expected output" : "Output mong đợi"}</label>
                    <pre className="code">{runOutput.expectedOutput || "—"}</pre>
                  </div>
                  <div>
                    <label>{uiLang === "en" ? "Actual output" : "Output thực tế"}</label>
                    <pre className="code">
                      {runOutput.result.stdout || runOutput.result.stderr || "—"}
                    </pre>
                  </div>
                </div>
                {(runOutput.response.compile.stderr || runOutput.response.run?.stderr) && (
                  <>
                    <label>{uiLang === "en" ? "Stderr / compiler" : "Lỗi / biên dịch"}</label>
                    <pre className="code">
                      {[runOutput.response.compile.stderr, runOutput.response.run?.stderr]
                        .filter(Boolean)
                        .join("\n")}
                    </pre>
                  </>
                )}
              </div>
            )}
            {runOutput?.kind === "tests" && runOutput.cases.length > 0 && (
              <div className="ide-test-output-list">
                {runOutput.cases.map(({ test, result: testResult }) => (
                  <section className="ide-test-result" key={test.id}>
                    <div className="ide-test-result-heading">
                      <strong>{test.name}</strong>
                      <span className={`status-pill ${testResult.passed ? "ok" : "err"}`}>
                        {verdictLabel(testResult.verdict)}
                      </span>
                    </div>
                    <div className="ide-test-result-grid">
                      <div>
                        <label>Input</label>
                        <pre className="code">{test.input || "—"}</pre>
                      </div>
                      <div>
                        <label>{uiLang === "en" ? "Expected output" : "Output mong đợi"}</label>
                        <pre className="code">{test.expectedOutput || "—"}</pre>
                      </div>
                      <div>
                        <label>{uiLang === "en" ? "Actual output" : "Output thực tế"}</label>
                        <pre className="code">
                          {testResult.stdout || testResult.stderr || "—"}
                        </pre>
                      </div>
                    </div>
                  </section>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="ide-side-panel">
          <div className="ide-test-panel">
            <button
              className="secondary ide-test-toggle"
              type="button"
              aria-expanded={testsOpen}
              aria-controls="ide-test-controls"
              onClick={() => setTestsOpen((open) => !open)}
            >
              <span>{uiLang === "en" ? "Test suite" : "Bộ test"}</span>
              <span className="ide-test-count">{tests.length}</span>
              <span className="ide-test-toggle-state">
                {testsOpen
                  ? uiLang === "en"
                    ? "Hide"
                    : "Thu gọn"
                  : uiLang === "en"
                    ? "Show"
                    : "Mở"}
              </span>
            </button>
            {testsOpen && (
              <div className="card ide-test-content" id="ide-test-controls">
                <div className="toolbar" style={{ marginBottom: 8, flexWrap: "wrap" }}>
                  <select
                    aria-label="Test generator kind"
                    value={genKind}
                    onChange={(e) => setGenKind(e.target.value as TestGeneratorKind)}
                  >
                    <option value="int-array">int-array</option>
                    <option value="int-pair">int-pair</option>
                    <option value="string">string</option>
                  </select>
                  <select
                    aria-label="Test generator mode"
                    value={genMode}
                    onChange={(e) => setGenMode(e.target.value as TestGeneratorMode)}
                  >
                    <option value="random">Random</option>
                    <option value="boundary">Boundary</option>
                    <option value="special">Special</option>
                  </select>
                  <button
                    className="secondary"
                    onClick={() => {
                      const seed = Date.now() & 0xffff;
                      const generated = problem
                        ? generateTestsFromProblem(problem, genMode, 3, seed)
                        : generateConstraintTests({ kind: genKind, mode: genMode, count: 3, seed });
                      setTests((prev) => [...prev, ...generated]);
                    }}
                  >
                    {uiLang === "en" ? "+ Generate 3 tests" : "+ Sinh 3 test"}
                  </button>
                  <button
                    className="secondary"
                    onClick={() => {
                      const baseSeed = Date.now() & 0xffff;
                      const allCases = problem
                        ? [
                            ...generateTestsFromProblem(problem, "random", 2, baseSeed),
                            ...generateTestsFromProblem(problem, "boundary", 2, baseSeed + 1),
                            ...generateTestsFromProblem(problem, "special", 2, baseSeed + 2),
                          ]
                        : [
                            ...generateConstraintTests({
                              kind: genKind,
                              mode: "random",
                              count: 2,
                              seed: baseSeed,
                            }),
                            ...generateConstraintTests({
                              kind: genKind,
                              mode: "boundary",
                              count: 2,
                              seed: baseSeed + 1,
                            }),
                            ...generateConstraintTests({
                              kind: genKind,
                              mode: "special",
                              count: 2,
                              seed: baseSeed + 2,
                            }),
                          ];
                      setTests((prev) => [...prev, ...allCases]);
                    }}
                  >
                    {uiLang === "en" ? "+ All cases (6)" : "+ Đủ bộ (6)"}
                  </button>
                </div>
                <div className="scroll ide-test-scroll" style={{ maxHeight: 160 }}>
                  <table>
                    <thead>
                      <tr>
                        <th>Tên</th>
                        <th>Input</th>
                        <th>Expected</th>
                        <th></th>
                      </tr>
                    </thead>
                    <tbody>
                      {tests.map((t) => (
                        <tr key={t.id}>
                          <td>
                            <input
                              value={t.name}
                              onChange={(e) => updateTest(t.id, { name: e.target.value })}
                            />
                          </td>
                          <td>
                            <textarea
                              value={t.input}
                              onChange={(e) => updateTest(t.id, { input: e.target.value })}
                              style={{ minHeight: 40 }}
                            />
                          </td>
                          <td>
                            <textarea
                              value={t.expectedOutput}
                              onChange={(e) => updateTest(t.id, { expectedOutput: e.target.value })}
                              style={{ minHeight: 40 }}
                            />
                          </td>
                          <td>
                            <button className="danger" onClick={() => removeTest(t.id)}>
                              Xóa
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>

          <div className="card">
            <h3>
              Kết quả:{" "}
              <span className={judge?.verdict === "AC" ? "ok" : ""}>
                {judge ? `${verdictLabel(judge.verdict)} (${judge.scorePercent}%)` : "—"}
              </span>
            </h3>
            {!judge && !result && (
              <div className="empty-state">
                <strong>Chưa có kết quả</strong>
                Chạy code hoặc chấm test để xem kết quả thật tại đây.
              </div>
            )}
            {judge && (
              <p className="muted">
                Đạt {judge.passed}/{judge.total} test · {judge.durationMs} ms · compile cache=
                {judge.compile.cacheHit ? "hit" : "miss"}
                {judge.scorePoints !== undefined && judge.maxPoints !== undefined
                  ? ` · ${judge.scorePoints}/${judge.maxPoints} pts`
                  : ""}
              </p>
            )}
            {judge?.subtasks && judge.subtasks.length > 0 && (
              <div className="toolbar" style={{ marginBottom: 8, flexWrap: "wrap", gap: 6 }}>
                {judge.subtasks.map((st) => (
                  <span
                    key={st.subtaskId}
                    className={`status-pill ${st.earnedPoints === st.points ? "ok" : ""}`}
                  >
                    {st.nameVi}: {st.passed}/{st.total} ({st.earnedPoints}/{st.points}đ)
                  </span>
                ))}
              </div>
            )}
            {judge && judge.results.length > 0 && (
              <div className="scroll">
                <table>
                  <thead>
                    <tr>
                      <th>Test</th>
                      <th>Verdict</th>
                      <th>Time</th>
                      <th>Chi tiết</th>
                    </tr>
                  </thead>
                  <tbody>
                    {judge.results.map((r) => (
                      <tr key={r.testCaseId}>
                        <td>{r.name}</td>
                        <td className={r.verdict === "AC" ? "ok" : "error"}>{r.verdict}</td>
                        <td className="mono">{r.durationMs} ms</td>
                        <td className="muted">{r.message ?? (r.verdict === "AC" ? "OK" : "")}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {serverResult && (
              <div style={{ marginTop: 12 }}>
                <h4>
                  {uiLang === "en" ? "Server verdict" : "Kết quả server"}:{" "}
                  <span className={serverResult.verdict === "AC" ? "ok" : "error"}>
                    {verdictLabel(serverResult.verdict)}
                  </span>
                </h4>
                <p className="muted">
                  ID: <span className="mono">{serverResult.id}</span> · {serverResult.status} ·{" "}
                  {serverResult.score ?? 0}/{serverResult.maxScore ?? "?"} (
                  {serverResult.scorePercent ?? 0}%) · {serverResult.durationMs ?? 0} ms
                  {serverResult.memoryKb !== undefined ? ` · ${serverResult.memoryKb} KB` : ""}
                </p>
                {serverResult.error && <p className="error">{serverResult.error}</p>}
                {serverResult.testResults && serverResult.testResults.length > 0 && (
                  <div className="scroll" style={{ maxHeight: 220 }}>
                    <table>
                      <thead>
                        <tr>
                          <th>Test</th>
                          <th>Verdict</th>
                          <th>Time</th>
                          <th>Chi tiết</th>
                        </tr>
                      </thead>
                      <tbody>
                        {serverResult.testResults.map((test) => (
                          <tr key={test.testCaseId}>
                            <td>{test.name || test.testCaseId}</td>
                            <td className={test.verdict === "AC" ? "ok" : "error"}>
                              {verdictLabel(test.verdict)}
                            </td>
                            <td className="mono">{test.durationMs} ms</td>
                            <td className="muted">{test.message ?? ""}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
            {result?.compile.diagnostics && result.compile.diagnostics.length > 0 && (
              <div className="scroll" style={{ marginTop: 8 }}>
                <h4>Diagnostics (bấm dòng để nhảy tới lỗi)</h4>
                <table>
                  <thead>
                    <tr>
                      <th>Mức</th>
                      <th>Vị trí</th>
                      <th>Thông điệp</th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.compile.diagnostics.map((d, i) => (
                      <tr
                        key={`${i}-${d.raw}`}
                        style={{ cursor: d.line > 0 ? "pointer" : "default" }}
                        onClick={() => jumpToDiagnostic(d.line, d.column)}
                        title={d.line > 0 ? "Nhảy tới dòng lỗi trong editor" : undefined}
                      >
                        <td>{d.severity}</td>
                        <td className="mono">
                          {d.file}:{d.line}:{d.column}
                        </td>
                        <td>{d.message}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
