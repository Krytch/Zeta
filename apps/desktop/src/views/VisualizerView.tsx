import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CURRICULUM } from "@platform/curriculum";
import { WIKI_ARTICLES } from "@platform/knowledge";
import { BUILTIN_PROBLEMS } from "@platform/problems";
import {
  PLAYBACK_SPEEDS,
  VISUALIZERS,
  VISUALIZER_CATEGORIES,
  VisualizationInputError,
  buildVisualization,
  generateArrayInput,
  generateGraphInput,
  getVisualizer,
  type AlgorithmTrace,
  type PlaybackSnapshot,
  type SimulationEvent,
  type TraceFrame,
  type TraceGraph,
  type TraceStructure,
  type TraceStructureNode,
  type TraceTable,
  type VisualizerDefinition,
} from "@platform/visualization-engine";
import { PlaybackController } from "@platform/visualization-engine";
import { t, type UiLanguage } from "../i18n";

interface Props {
  initialId?: string | undefined;
  onBack: () => void;
  onOpenWiki?: (articleId: string) => void;
  onOpenLesson?: (lessonId: string) => void;
  onOpenProblem?: (problemId: string) => void;
  uiLang?: UiLanguage;
}

type GenerationOrder = "random" | "ascending" | "descending";

const SPEED_STORAGE_KEY = "cz.visualizer.speed";

function savedSpeed(): number {
  const value = Number(localStorage.getItem(SPEED_STORAGE_KEY));
  return PLAYBACK_SPEEDS.some((item) => item.ms === value) ? value : 650;
}

function numberCount(input: string): number {
  return input.match(/-?\d+/g)?.length ?? 0;
}

function errorText(cause: unknown): string {
  return cause instanceof VisualizationInputError ? cause.message : String(cause);
}

function eventClass(kind: SimulationEvent["kind"]): string {
  if (kind === "compare" || kind === "branch") return "compare";
  if (kind === "swap" || kind === "write" || kind === "link") return "write";
  if (kind === "push" || kind === "pop") return "queue";
  if (kind === "result" || kind === "mark") return "found";
  return "info";
}

interface ParsedGraphEditor {
  header: string;
  n: number;
  hasStart: boolean;
  width: number;
  edges: number[][];
}

function parseGraphEditor(
  definition: VisualizerDefinition,
  input: string,
): ParsedGraphEditor | null {
  const parts = input.split("|");
  if (parts.length !== 2) return null;
  const header = (parts[0] ?? "").trim();
  const headerNumbers = header.match(/-?\d+/g)?.map(Number) ?? [];
  if (headerNumbers.length < 2) return null;
  const n = headerNumbers[0] ?? 0;
  if (!Number.isInteger(n) || n < 2 || n > 12) return null;
  const weighted = definition.inputKind === "weighted-graph";
  const width = weighted ? 3 : 2;
  const numbers = (parts[1] ?? "").match(/-?\d+/g)?.map(Number) ?? [];
  const edges: number[][] = [];
  for (let i = 0; i + width <= numbers.length; i += width) {
    edges.push(numbers.slice(i, i + width));
  }
  return { header, n, hasStart: headerNumbers.length >= 3, width, edges };
}

function GraphEditor({
  definition,
  input,
  onChange,
}: {
  definition: VisualizerDefinition;
  input: string;
  onChange: (next: string) => void;
}) {
  const parsed = useMemo(() => parseGraphEditor(definition, input), [definition, input]);
  const [u, setU] = useState(0);
  const [v, setV] = useState(1);
  const [weight, setWeight] = useState(1);

  useEffect(() => {
    if (!parsed) return;
    setU((value) => Math.min(value, parsed.n - 1));
    setV((value) => Math.min(value, parsed.n - 1));
  }, [parsed?.n]);

  if (!parsed)
    return <p className="muted">Nhập đúng định dạng đồ thị để dùng trình chỉnh sửa cạnh.</p>;

  const commit = (edges: readonly number[][]): void => {
    onChange(`${parsed.header} | ${edges.map((edge) => edge.join(" ")).join("  ")}`);
  };

  return (
    <div className="graph-editor">
      <div className="graph-editor-head">
        <span className="pill">{parsed.n} đỉnh</span>
        <span className="pill">{parsed.edges.length} cạnh</span>
        {parsed.hasStart && <span className="pill">có đỉnh bắt đầu</span>}
      </div>
      <div className="graph-editor-add">
        <label>
          Từ
          <select value={u} onChange={(event) => setU(Number(event.target.value))}>
            {Array.from({ length: parsed.n }, (_, index) => (
              <option key={index} value={index}>
                {index}
              </option>
            ))}
          </select>
        </label>
        <label>
          Đến
          <select value={v} onChange={(event) => setV(Number(event.target.value))}>
            {Array.from({ length: parsed.n }, (_, index) => (
              <option key={index} value={index}>
                {index}
              </option>
            ))}
          </select>
        </label>
        {parsed.width === 3 && (
          <label>
            Trọng số
            <input
              type="number"
              min={1}
              max={99}
              value={weight}
              onChange={(event) => setWeight(Number(event.target.value))}
            />
          </label>
        )}
        <button
          className="secondary"
          type="button"
          onClick={() => {
            if (u === v) return;
            commit([...parsed.edges, parsed.width === 3 ? [u, v, Math.max(1, weight)] : [u, v]]);
          }}
        >
          Thêm cạnh
        </button>
      </div>
      <div className="graph-editor-list">
        {parsed.edges.length === 0 && <span className="muted">Chưa có cạnh.</span>}
        {parsed.edges.map((edge, index) => (
          <span className="graph-edge-chip mono" key={index}>
            {parsed.width === 3
              ? `${edge[0]} → ${edge[1]} (w=${edge[2]})`
              : `${edge[0]} → ${edge[1]}`}
            <button
              type="button"
              aria-label={`Xóa cạnh ${index + 1}`}
              onClick={() => commit(parsed.edges.filter((_, item) => item !== index))}
            >
              ×
            </button>
          </span>
        ))}
      </div>
    </div>
  );
}

export function VisualizerView({
  initialId,
  onBack,
  onOpenWiki,
  onOpenLesson,
  onOpenProblem,
  uiLang = "vi",
}: Props) {
  const [selectedId, setSelectedId] = useState(initialId ?? VISUALIZERS[0]?.id ?? "bubble-sort");
  const definition = getVisualizer(selectedId) ?? VISUALIZERS[0];
  const [input, setInput] = useState(definition?.defaultInput ?? "");
  const [appliedInput, setAppliedInput] = useState("");
  const [appliedSeed, setAppliedSeed] = useState<number | null>(null);
  const [seed, setSeed] = useState(1);
  const [size, setSize] = useState(() =>
    Math.max(2, Math.min(16, numberCount(definition?.defaultInput ?? ""))),
  );
  const [order, setOrder] = useState<GenerationOrder>("random");
  const [localError, setLocalError] = useState("");
  const [sidebarPinned, setSidebarPinned] = useState(
    () => localStorage.getItem("cz.visualizer.sidebar.pinned") === "true",
  );
  const [sidebarHovered, setSidebarHovered] = useState(false);
  const [showCode, setShowCode] = useState(false);
  const sidebarOpen = sidebarPinned || sidebarHovered;

  const controllerRef = useRef(new PlaybackController(0, savedSpeed()));
  const [playback, setPlayback] = useState<PlaybackSnapshot>(() =>
    controllerRef.current.getState(),
  );
  const syncPlayback = useCallback(() => setPlayback(controllerRef.current.getState()), []);

  useEffect(() => {
    if (initialId) setSelectedId(initialId);
  }, [initialId]);

  useEffect(() => {
    if (!definition) return;
    setInput(definition.defaultInput);
    setAppliedInput("");
    setAppliedSeed(null);
    setLocalError("");
    setShowCode(false);
    setSize(
      Math.max(
        definition.minSize ?? 2,
        Math.min(definition.maxSize ?? 16, numberCount(definition.defaultInput)),
      ),
    );
  }, [definition?.id, definition?.defaultInput, definition?.minSize, definition?.maxSize]);

  const visualization = useMemo(() => {
    if (!definition) return { error: "Không có trình mô phỏng nào." };
    try {
      return {
        trace: buildVisualization(
          definition.id,
          appliedInput,
          appliedSeed === null ? undefined : { seed: appliedSeed },
        ).trace,
      };
    } catch (cause) {
      return { error: errorText(cause) };
    }
  }, [definition, appliedInput, appliedSeed]);

  const trace = "trace" in visualization ? visualization.trace : undefined;
  const frames = trace?.frames ?? [];
  const current: TraceFrame | undefined =
    frames[Math.min(playback.index, Math.max(0, frames.length - 1))];

  useEffect(() => {
    controllerRef.current.setLength(frames.length, true);
    syncPlayback();
  }, [frames.length, syncPlayback]);

  useEffect(() => {
    if (!playback.playing) return;
    const timer = window.setInterval(() => {
      controllerRef.current.advance();
      syncPlayback();
    }, playback.speedMs);
    return () => window.clearInterval(timer);
  }, [playback.playing, playback.speedMs, syncPlayback]);

  const reset = useCallback(() => {
    controllerRef.current.reset();
    syncPlayback();
  }, [syncPlayback]);
  const stepForward = useCallback(() => {
    controllerRef.current.stepForward();
    syncPlayback();
  }, [syncPlayback]);
  const stepBackward = useCallback(() => {
    controllerRef.current.stepBackward();
    syncPlayback();
  }, [syncPlayback]);
  const togglePlay = useCallback(() => {
    controllerRef.current.toggle();
    syncPlayback();
  }, [syncPlayback]);
  const seek = useCallback(
    (index: number) => {
      controllerRef.current.seek(index);
      syncPlayback();
    },
    [syncPlayback],
  );

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      const target = event.target as HTMLElement | null;
      if (target && ["INPUT", "SELECT", "TEXTAREA", "BUTTON"].includes(target.tagName)) return;
      if (frames.length === 0) return;
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        stepBackward();
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        stepForward();
      } else if (event.key === "Home") {
        event.preventDefault();
        seek(0);
      } else if (event.key === "End") {
        event.preventDefault();
        seek(frames.length - 1);
      } else if (event.key === " ") {
        event.preventDefault();
        togglePlay();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [frames.length, seek, stepBackward, stepForward, togglePlay]);

  const apply = useCallback((value: string, nextSeed: number | null) => {
    setAppliedInput(value.trim());
    setAppliedSeed(nextSeed);
    setLocalError("");
  }, []);

  const randomize = useCallback(() => {
    if (!definition) return;
    const config = {
      size,
      seed,
      order,
    };
    let generated: string;
    if (definition.generate) {
      generated = definition.generate(config);
    } else if (definition.inputKind === "graph" || definition.inputKind === "weighted-graph") {
      generated = generateGraphInput(config, definition.inputKind === "weighted-graph");
      if (definition.id === "topological-sort") {
        const [header = "", edges = ""] = generated.split("|");
        const headerNumbers = header.trim().match(/-?\d+/g)?.slice(0, 2).join(" ") ?? "2 0";
        generated = `${headerNumbers} | ${edges.trim()}`;
      }
    } else if (definition.inputKind === "array") {
      generated = generateArrayInput(config, -30, 60);
    } else if (definition.inputKind === "numbers") {
      generated = generateArrayInput(config, 1, 99);
    } else {
      setLocalError("Trình mô phỏng này dùng đầu vào tùy chọn, hãy nhập hoặc chọn ví dụ.");
      return;
    }
    setInput(generated);
    apply(generated, seed);
    setSeed((value) => value + 1);
  }, [apply, definition, order, seed, size]);

  function toggleSidebarPin() {
    const next = !sidebarPinned;
    setSidebarPinned(next);
    localStorage.setItem("cz.visualizer.sidebar.pinned", String(next));
  }

  const categories = useMemo(
    () =>
      VISUALIZER_CATEGORIES.filter((category) =>
        VISUALIZERS.some((item) => item.category === category),
      ),
    [],
  );

  const wikiTitles = useMemo(
    () => new Map(WIKI_ARTICLES.map((article) => [article.id, article.titleVi])),
    [],
  );
  const lessonTitles = useMemo(
    () => new Map(CURRICULUM.lessons.map((lesson) => [lesson.id, lesson.titleVi])),
    [],
  );
  const problemTitles = useMemo(
    () => new Map(BUILTIN_PROBLEMS.map((problem) => [problem.id, problem.titleVi])),
    [],
  );
  const visibleEvents = useMemo(
    () =>
      frames
        .slice(0, playback.index + 1)
        .flatMap((frame) => frame.events)
        .slice(-6),
    [frames, playback.index],
  );

  if (!definition) {
    return <p className="error">Không có trình mô phỏng nào.</p>;
  }

  return (
    <>
      <div className="page-head">
        <button className="link-button" onClick={onBack} type="button">
          {t(uiLang, "visualizer.back")}
        </button>
        <h2>{t(uiLang, "visualizer.title")}</h2>
      </div>

      <div className={`visualizer-layout${sidebarPinned ? " sidebar-pinned" : ""}`}>
        <aside
          className={`visualizer-sidebar ${sidebarOpen ? "is-open" : "is-closed"}`}
          aria-label="Danh mục mô phỏng"
          onMouseEnter={() => setSidebarHovered(true)}
          onMouseLeave={() => setSidebarHovered(false)}
        >
          <div className="visualizer-sidebar-head">
            <span>{sidebarOpen ? "Danh mục mô phỏng" : "☰"}</span>
            <button
              className="secondary visualizer-pin-button"
              type="button"
              onClick={toggleSidebarPin}
              aria-label={sidebarPinned ? "Bỏ ghim danh mục" : "Ghim danh mục"}
              aria-pressed={sidebarPinned}
              title={sidebarPinned ? "Bỏ ghim" : "Ghim"}
            >
              {sidebarPinned ? "📌" : "📍"}
            </button>
          </div>
          <div className="visualizer-sidebar-content" aria-hidden={!sidebarOpen}>
            {categories.map((category) => (
              <div key={category} className="visualizer-group">
                <div className="visualizer-group-title">{category}</div>
                {VISUALIZERS.filter((item) => item.category === category).map((item) => (
                  <button
                    key={item.id}
                    className={`visualizer-pick${item.id === selectedId ? " active" : ""}`}
                    onClick={() => setSelectedId(item.id)}
                    type="button"
                  >
                    {item.titleVi}
                  </button>
                ))}
              </div>
            ))}
          </div>
        </aside>

        <div className="visualizer-main">
          <div className="card viz-options-card">
            <h3>{definition.titleVi}</h3>
            <p className="muted">{definition.descriptionVi}</p>

            <div className="viz-config">
              <div>
                <label htmlFor="visualizer-input">Dữ liệu đầu vào</label>
                <input
                  id="visualizer-input"
                  className="mono"
                  value={input}
                  onChange={(event) => setInput(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") apply(input, appliedSeed);
                  }}
                  spellCheck={false}
                />
                <small className="muted">{definition.inputHintVi}</small>
              </div>
              <button className="primary" onClick={() => apply(input, appliedSeed)} type="button">
                Chạy mô phỏng
              </button>
            </div>

            <div className="viz-config-row">
              {definition.presets && definition.presets.length > 0 && (
                <div className="viz-presets">
                  <span className="viz-label">Ví dụ</span>
                  {definition.presets.map((preset) => (
                    <button
                      key={preset.labelVi}
                      className="secondary small"
                      type="button"
                      onClick={() => {
                        setInput(preset.input);
                        apply(preset.input, null);
                      }}
                    >
                      {preset.labelVi}
                    </button>
                  ))}
                </div>
              )}
              {definition.supportsRandom !== false && definition.inputKind !== "custom" && (
                <div className="viz-random">
                  <label>
                    Số phần tử
                    <input
                      type="number"
                      min={definition.minSize ?? 2}
                      max={definition.maxSize ?? 16}
                      value={size}
                      onChange={(event) => setSize(Number(event.target.value))}
                    />
                  </label>
                  <label>
                    Thứ tự
                    <select
                      value={order}
                      onChange={(event) => setOrder(event.target.value as GenerationOrder)}
                    >
                      <option value="random">Ngẫu nhiên</option>
                      <option value="ascending">Tăng dần</option>
                      <option value="descending">Giảm dần</option>
                    </select>
                  </label>
                  <label>
                    Seed
                    <input
                      className="mono"
                      type="number"
                      min={1}
                      value={seed}
                      onChange={(event) => setSeed(Math.max(1, Number(event.target.value)))}
                    />
                  </label>
                  <button className="secondary" type="button" onClick={randomize}>
                    Tạo đầu vào
                  </button>
                </div>
              )}
            </div>

            {(definition.inputKind === "graph" || definition.inputKind === "weighted-graph") && (
              <div className="viz-graph-editor">
                <span className="viz-label">Sửa đồ thị</span>
                <GraphEditor
                  definition={definition}
                  input={input}
                  onChange={(next) => {
                    setInput(next);
                    apply(next, null);
                  }}
                />
              </div>
            )}

            {"error" in visualization && (
              <div className="error viz-error">{visualization.error}</div>
            )}
            {localError && <div className="error viz-error">{localError}</div>}
            <p className="muted viz-complexity">
              <strong>Độ phức tạp:</strong> {definition.complexityVi}
            </p>
          </div>

          <div className="viz-education card">
            <span className="viz-label">Học liên quan</span>
            <div className="viz-links">
              {(definition.wikiIds ?? []).map((id) => (
                <button
                  key={id}
                  className="link-button"
                  type="button"
                  disabled={!onOpenWiki}
                  onClick={() => onOpenWiki?.(id)}
                >
                  Wiki: {wikiTitles.get(id) ?? id}
                </button>
              ))}
              {(definition.lessonIds ?? []).map((id) => (
                <button
                  key={id}
                  className="link-button"
                  type="button"
                  disabled={!onOpenLesson}
                  onClick={() => onOpenLesson?.(id)}
                >
                  Bài học: {lessonTitles.get(id) ?? id}
                </button>
              ))}
              {(definition.problemIds ?? []).map((id) => (
                <button
                  key={id}
                  className="link-button"
                  type="button"
                  disabled={!onOpenProblem || !problemTitles.has(id)}
                  onClick={() => onOpenProblem?.(id)}
                >
                  Bài tập: {problemTitles.get(id) ?? id}
                </button>
              ))}
              {(definition.wikiIds?.length ?? 0) +
                (definition.lessonIds?.length ?? 0) +
                (definition.problemIds?.length ?? 0) ===
                0 && <span className="muted">Chưa có liên kết học phần cho mô phỏng này.</span>}
            </div>
          </div>

          {!trace && (
            <div className="card viz-empty">
              <h3>Mô phỏng đang chờ</h3>
              <p className="muted">
                Nhập dữ liệu ở thanh bên rồi chọn “Chạy mô phỏng” để xem từng bước tại đây.
              </p>
            </div>
          )}

          {trace && current && (
            <>
              <div className="card viz-controls">
                <div className="trace-controls">
                  <button
                    className="secondary"
                    onClick={reset}
                    title="Đặt lại (bước đầu)"
                    type="button"
                  >
                    ⟲ Reset
                  </button>
                  <button
                    className="secondary"
                    onClick={stepBackward}
                    disabled={playback.index === 0}
                    title="Lùi một bước (←)"
                    type="button"
                  >
                    ←
                  </button>
                  <button
                    className="primary"
                    onClick={togglePlay}
                    disabled={frames.length === 0}
                    title="Phát / tạm dừng (Space)"
                    type="button"
                  >
                    {playback.playing ? "Tạm dừng" : "Phát"}
                  </button>
                  <button
                    className="secondary"
                    onClick={stepForward}
                    disabled={playback.index >= frames.length - 1}
                    title="Tiến một bước (→)"
                    type="button"
                  >
                    →
                  </button>
                  <button
                    className="secondary"
                    onClick={() => seek(frames.length - 1)}
                    title="Bước cuối (End)"
                    type="button"
                  >
                    Cuối
                  </button>
                  <input
                    className="trace-scrub"
                    type="range"
                    min={0}
                    max={Math.max(0, frames.length - 1)}
                    value={playback.index}
                    onChange={(event) => seek(Number(event.target.value))}
                    aria-label="Tiến trình mô phỏng"
                  />
                  <span className="mono trace-counter">
                    {playback.index + 1}/{frames.length}
                  </span>
                  <label className="trace-speed">
                    Tốc độ
                    <select
                      value={playback.speedMs}
                      onChange={(event) => {
                        const next = Number(event.target.value);
                        controllerRef.current.setSpeed(next);
                        localStorage.setItem(SPEED_STORAGE_KEY, String(next));
                        syncPlayback();
                      }}
                    >
                      {PLAYBACK_SPEEDS.map((item) => (
                        <option key={item.label} value={item.ms}>
                          {item.label}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <div
                  className="trace-progress"
                  role="progressbar"
                  aria-label="Tiến độ mô phỏng"
                  aria-valuemin={0}
                  aria-valuemax={frames.length - 1}
                  aria-valuenow={playback.index}
                >
                  <span style={{ width: `${Math.round(playback.progress * 100)}%` }} />
                </div>

                <div className="trace-explanation" aria-live="polite">
                  <div className="trace-action">{current.actionVi}</div>
                  <div className="muted">{current.explanationVi}</div>
                </div>

                <div className="trace-inspector">
                  <div>
                    <span className="viz-label">Biến</span>
                    {current.variables.length === 0 ? (
                      <span className="muted">—</span>
                    ) : (
                      <div className="trace-vars">
                        {current.variables.map((variable) => (
                          <span key={variable.name} className="trace-var">
                            <span className="trace-var-name">{variable.name}</span>
                            <span className="trace-var-value mono">{variable.value}</span>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                  <div>
                    <span className="viz-label">Sự kiện gần đây</span>
                    <div className="trace-events">
                      {visibleEvents.length === 0 && <span className="muted">—</span>}
                      {visibleEvents.map((item) => (
                        <span
                          className={`trace-event state-${eventClass(item.kind)}`}
                          key={item.id}
                        >
                          <span className="mono">#{item.id}</span> {item.messageVi}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {Object.keys(current.metrics).length > 0 && (
                  <div className="trace-vars metrics">
                    {Object.entries(current.metrics).map(([name, value]) => (
                      <span key={name} className="trace-var">
                        <span className="trace-var-name">{name}</span>
                        <span className="trace-var-value mono">{String(value ?? "—")}</span>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="trace-stage viz-stage">
                {current.arrays.map((value) => (
                  <div className="card" key={`array-${value.label}`}>
                    <h3 className="mono">{value.label}</h3>
                    <TraceBars cells={value.cells} />
                  </div>
                ))}
                {current.structures.map((structure) => (
                  <div className="card" key={structure.id}>
                    <h3>{structure.label}</h3>
                    <TraceStructureView structure={structure} />
                  </div>
                ))}
                {current.graph && (
                  <div className="card">
                    <h3>Đồ thị</h3>
                    <TraceGraphView graph={current.graph} />
                  </div>
                )}
                {current.table && (
                  <div className="card">
                    <h3>{current.table.label}</h3>
                    <TraceTableView table={current.table} />
                  </div>
                )}
              </div>

              <div className="viz-code-toggle">
                <button
                  className="secondary"
                  type="button"
                  aria-expanded={showCode}
                  onClick={() => setShowCode((visible) => !visible)}
                >
                  {showCode ? "Ẩn code" : "Code"}
                </button>
              </div>
              {showCode && (
                <div className="card viz-code">
                  <h3>Mã nguồn C++17</h3>
                  <pre className="trace-code">
                    {trace.code.split("\n").map((line, index) => (
                      <div
                        key={index}
                        className={`trace-code-line${index + 1 === current.codeLine ? " active" : ""}`}
                      >
                        <span className="trace-code-number">{index + 1}</span>
                        <span>{line || " "}</span>
                      </div>
                    ))}
                  </pre>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </>
  );
}

function TraceBars({ cells }: { cells: TraceFrame["arrays"][number]["cells"] }) {
  if (cells.length === 0) return <p className="muted">—</p>;
  const values = cells.map((cell) => cell.value);
  const min = Math.min(...values, 0);
  const max = Math.max(...values, 1);
  const span = max - min || 1;
  return (
    <div className="trace-bars">
      {cells.map((cell) => {
        const height = Math.max(6, ((cell.value - min) / span) * 100);
        return (
          <div className="trace-bar-slot" key={cell.index}>
            <div
              className={`trace-bar state-${cell.state}`}
              style={{ height: `${height}%` }}
              title={`a[${cell.index}] = ${cell.value}`}
            >
              <span className="trace-bar-value mono">{cell.value}</span>
            </div>
            <span className="trace-bar-index mono">{cell.index}</span>
          </div>
        );
      })}
    </div>
  );
}

function TraceStructureView({ structure }: { structure: TraceStructure }) {
  if (structure.nodes.length === 0) return <p className="muted">—</p>;
  if (structure.layout === "groups") {
    const groups = structure.groups ?? [];
    return (
      <div className="trace-groups">
        {groups.map((group) => (
          <div className="trace-group" key={group.label}>
            <strong>{group.label}</strong>
            <div className="trace-group-nodes">
              {group.memberIds.map((id) => {
                const node = structure.nodes.find((item) => item.id === id);
                return node ? (
                  <span className={`trace-node state-${node.state}`} key={id}>
                    {node.label}
                  </span>
                ) : null;
              })}
            </div>
          </div>
        ))}
      </div>
    );
  }
  if (structure.layout === "linear") {
    return (
      <div className="trace-linear">
        {structure.nodes.map((node, index) => (
          <div className="trace-linear-item" key={node.id}>
            <span className={`trace-node state-${node.state}`}>
              <small>{node.label}</small>
              <strong className="mono">{node.value}</strong>
            </span>
            {index < structure.nodes.length - 1 && (
              <span className="trace-link" aria-hidden="true">
                →
              </span>
            )}
          </div>
        ))}
      </div>
    );
  }
  return <TraceTreeView nodes={structure.nodes} edges={structure.edges} label={structure.label} />;
}

interface Point {
  x: number;
  y: number;
}

function TraceTreeView({
  nodes,
  edges,
  label,
}: {
  nodes: readonly TraceStructureNode[];
  edges: readonly { from: string; to: string; state: "default" | "active" | "tree" }[];
  label: string;
}) {
  const indexOf = useMemo(() => new Map(nodes.map((node, index) => [node.id, index])), [nodes]);
  const positions = useMemo(() => {
    const children = new Map<string, string[]>();
    const hasParent = new Set<string>();
    edges.forEach((edge) => {
      children.set(edge.from, [...(children.get(edge.from) ?? []), edge.to]);
      hasParent.add(edge.to);
    });
    const roots = nodes.filter((node) => !hasParent.has(node.id));
    const levels = new Map<string, number>();
    const queue: { id: string; level: number }[] = [
      ...(roots.length > 0 ? roots : nodes.slice(0, 1)).map((node) => ({ id: node.id, level: 0 })),
    ];
    const seen = new Set<string>();
    while (queue.length > 0) {
      const item = queue.shift();
      if (!item || seen.has(item.id)) continue;
      seen.add(item.id);
      levels.set(item.id, item.level);
      for (const child of children.get(item.id) ?? [])
        queue.push({ id: child, level: item.level + 1 });
    }
    nodes.forEach((node) => {
      if (!levels.has(node.id)) levels.set(node.id, 0);
    });
    const byLevel = new Map<number, string[]>();
    nodes.forEach((node) => {
      const level = levels.get(node.id) ?? 0;
      byLevel.set(level, [...(byLevel.get(level) ?? []), node.id]);
    });
    const result = new Map<string, Point>();
    byLevel.forEach((ids, level) => {
      const sorted = [...ids].sort((a, b) => (indexOf.get(a) ?? 0) - (indexOf.get(b) ?? 0));
      sorted.forEach((id, index) => {
        result.set(id, { x: 28 + ((index + 1) * 284) / (sorted.length + 1), y: 30 + level * 62 });
      });
    });
    return result;
  }, [nodes, edges, indexOf]);

  const maxY = Math.max(80, ...Array.from(positions.values()).map((point) => point.y + 34));
  return (
    <svg className="trace-tree" viewBox={`0 0 340 ${maxY}`} role="img" aria-label={label}>
      {edges.map((edge, index) => {
        const from = positions.get(edge.from);
        const to = positions.get(edge.to);
        if (!from || !to) return null;
        return (
          <line
            key={index}
            className={`trace-tree-edge state-${edge.state}`}
            x1={from.x}
            y1={from.y}
            x2={to.x}
            y2={to.y}
          />
        );
      })}
      {nodes.map((node) => {
        const point = positions.get(node.id);
        if (!point) return null;
        return (
          <g key={node.id} transform={`translate(${point.x}, ${point.y})`}>
            <circle className={`trace-tree-node state-${node.state}`} r={14} />
            <text className="trace-tree-value mono" textAnchor="middle" dy={4}>
              {node.value.length > 5 ? `${node.value.slice(0, 4)}…` : node.value}
            </text>
            <text className="trace-tree-label" textAnchor="middle" y={27}>
              {node.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

function TraceGraphView({ graph }: { graph: TraceGraph }) {
  const size = 360;
  const center = size / 2;
  const radius = size / 2 - 46;
  const count = graph.nodes.length;
  const positions = useMemo(() => {
    return new Map(
      graph.nodes.map((node, index) => {
        const angle = (2 * Math.PI * index) / Math.max(1, count) - Math.PI / 2;
        return [
          node.id,
          { x: center + radius * Math.cos(angle), y: center + radius * Math.sin(angle) },
        ];
      }),
    );
  }, [graph.nodes, count, radius, center]);

  return (
    <svg
      className="trace-graph"
      viewBox={`0 0 ${size} ${size}`}
      role="img"
      aria-label="Đồ thị mô phỏng"
    >
      <defs>
        <marker
          id="viz-arrow"
          viewBox="0 0 10 10"
          refX={9}
          refY={5}
          markerWidth={6}
          markerHeight={6}
          orient="auto-start-reverse"
        >
          <path className="trace-arrow" d="M 0 0 L 10 5 L 0 10 z" />
        </marker>
      </defs>
      {graph.edges.map((edge, index) => {
        const from = positions.get(edge.from);
        const to = positions.get(edge.to);
        if (!from || !to) return null;
        const midX = (from.x + to.x) / 2;
        const midY = (from.y + to.y) / 2;
        return (
          <g key={index}>
            <line
              className={`trace-graph-edge state-${edge.state}`}
              x1={from.x}
              y1={from.y}
              x2={to.x}
              y2={to.y}
              markerEnd={graph.directed ? "url(#viz-arrow)" : undefined}
            />
            {edge.label && (
              <text className="trace-edge-label mono" x={midX} y={midY - 4} textAnchor="middle">
                {edge.label}
              </text>
            )}
          </g>
        );
      })}
      {graph.nodes.map((node) => {
        const position = positions.get(node.id);
        if (!position) return null;
        return (
          <g key={node.id} transform={`translate(${position.x}, ${position.y})`}>
            <circle className={`trace-graph-node state-${node.state}`} r={18} />
            <text className="trace-graph-text" textAnchor="middle" dy={5}>
              {node.label}
            </text>
            {node.distance !== null && (
              <text className="trace-graph-distance mono" textAnchor="middle" y={34}>
                d={node.distance}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

function TraceTableView({ table }: { table: TraceTable }) {
  return (
    <div className="trace-table-wrap">
      <table className="trace-table">
        <thead>
          <tr>
            <th />
            {table.colLabels.map((label, index) => (
              <th key={index} className="mono">
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {table.rowLabels.map((rowLabel, row) => (
            <tr key={row}>
              <th className="trace-row-label">{rowLabel}</th>
              {table.colLabels.map((_, col) => {
                const cell = table.cells.find((item) => item.row === row && item.col === col);
                if (!cell) return <td key={col} />;
                return (
                  <td key={col} className={`mono trace-table-cell state-${cell.state}`}>
                    {cell.value}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export type { AlgorithmTrace };
