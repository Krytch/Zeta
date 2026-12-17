/**
 * Shared simulation contracts.
 *
 * Algorithms only produce immutable snapshots plus the events that caused
 * them. Playback and rendering never re-run algorithm logic, so stepping
 * backwards is exact and every visualizer uses the same state model.
 */

export type CellState =
  | "default"
  | "active"
  | "compare"
  | "sorted"
  | "pivot"
  | "found"
  | "discarded"
  | "queued"
  | "visited";

export interface TraceCell {
  index: number;
  value: number;
  state: CellState;
}

export interface TraceArray {
  label: string;
  cells: readonly TraceCell[];
}

export interface TraceVariable {
  name: string;
  value: string;
}

export type GraphNodeState = "default" | "queued" | "active" | "visited";

export interface TraceGraphNode {
  id: string;
  label: string;
  state: GraphNodeState;
  distance: number | null;
}

export interface TraceGraphEdge {
  from: string;
  to: string;
  state: "default" | "tree" | "active";
  /** Optional weight/cost label for weighted algorithms such as Dijkstra. */
  label?: string;
}

export interface TraceGraph {
  directed: boolean;
  nodes: readonly TraceGraphNode[];
  edges: readonly TraceGraphEdge[];
}

export interface TraceTableCell {
  row: number;
  col: number;
  value: number;
  state: CellState;
}

export interface TraceTable {
  label: string;
  rowLabels: readonly string[];
  colLabels: readonly string[];
  cells: readonly TraceTableCell[];
  maxValue: number;
}

export type SimulationEventKind =
  | "init"
  | "read"
  | "compare"
  | "swap"
  | "write"
  | "push"
  | "pop"
  | "link"
  | "visit"
  | "mark"
  | "branch"
  | "query"
  | "result";

export interface SimulationEvent {
  id: number;
  kind: SimulationEventKind;
  phase: string;
  target: string;
  messageVi: string;
}

export type StructureLayout = "linear" | "tree" | "graph" | "groups";

export interface TraceStructureNode {
  id: string;
  label: string;
  value: string;
  state: CellState;
}

export interface TraceStructureEdge {
  from: string;
  to: string;
  state: "default" | "active" | "tree";
}

export interface TraceStructureGroup {
  label: string;
  memberIds: readonly string[];
}

export interface TraceStructure {
  id: string;
  label: string;
  layout: StructureLayout;
  nodes: readonly TraceStructureNode[];
  edges: readonly TraceStructureEdge[];
  groups?: readonly TraceStructureGroup[];
}

export type TraceMetric = string | number | boolean | null;

export interface TraceFrame {
  index: number;
  /** 1-based line in `AlgorithmTrace.code`. */
  codeLine: number;
  actionVi: string;
  explanationVi: string;
  variables: readonly TraceVariable[];
  arrays: readonly TraceArray[];
  graph: TraceGraph | null;
  table: TraceTable | null;
  structures: readonly TraceStructure[];
  events: readonly SimulationEvent[];
  metrics: Readonly<Record<string, TraceMetric>>;
}

export interface AlgorithmTrace {
  algorithmId: string;
  titleVi: string;
  inputLabelVi: string;
  frames: readonly TraceFrame[];
  summaryVi: string;
  complexityVi: string;
  code: string;
  events: readonly SimulationEvent[];
  resultVi: string;
  seed: number | null;
}

export class VisualizationInputError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "VisualizationInputError";
  }
}

export type VisualizerCategory =
  | "Sắp xếp"
  | "Tìm kiếm"
  | "Đồ thị"
  | "Quy hoạch động"
  | "Cấu trúc dữ liệu"
  | "Toán"
  | "Chuỗi";

export interface VisualizerPreset {
  labelVi: string;
  input: string;
}

export type VisualizerInputKind =
  | "array"
  | "search"
  | "graph"
  | "weighted-graph"
  | "knapsack"
  | "numbers"
  | "custom";

export interface VisualizerGenerationConfig {
  size: number;
  seed: number;
  order: "random" | "ascending" | "descending";
}

export interface VisualizerDefinition {
  id: string;
  titleVi: string;
  category: VisualizerCategory;
  descriptionVi: string;
  defaultInput: string;
  inputHintVi: string;
  complexityVi: string;
  code: string;
  build: (input: string) => readonly TraceFrame[];
  inputKind?: VisualizerInputKind;
  presets?: readonly VisualizerPreset[];
  supportsRandom?: boolean;
  maxSize?: number;
  minSize?: number;
  generate?: (config: VisualizerGenerationConfig) => string;
  wikiIds?: readonly string[];
  lessonIds?: readonly string[];
  problemIds?: readonly string[];
  tags?: readonly string[];
}

/* ------------------------------------------------------------------ */
/* Deterministic generation                                            */
/* ------------------------------------------------------------------ */

/** Mulberry32: tiny, dependency-free PRNG so a visible seed is reproducible. */
export function createSeededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

export function generateArrayInput(config: VisualizerGenerationConfig, min = -9, max = 40): string {
  const size = Math.max(2, Math.min(48, Math.trunc(config.size)));
  const values = Array.from({ length: size }, (_, index) => {
    if (config.order === "ascending") return Math.round(min + ((max - min) * index) / Math.max(1, size - 1));
    if (config.order === "descending") return Math.round(max - ((max - min) * index) / Math.max(1, size - 1));
    const random = createSeededRandom(config.seed + index * 7919);
    return min + Math.floor(random() * (max - min + 1));
  });
  return values.join(" ");
}

export function generateGraphInput(config: VisualizerGenerationConfig, weighted = false): string {
  const n = Math.max(2, Math.min(10, Math.trunc(config.size)));
  const random = createSeededRandom(config.seed);
  const edges: string[] = [];
  for (let u = 0; u < n; u += 1) {
    for (let v = u + 1; v < n; v += 1) {
      if (random() < 0.32) edges.push(weighted ? `${u} ${v} ${1 + Math.floor(random() * 9)}` : `${u} ${v}`);
    }
  }
  if (edges.length === 0) edges.push(weighted ? "0 1 1" : "0 1");
  return `${n} ${edges.length} 0 | ${edges.join("  ")}`;
}

/* ------------------------------------------------------------------ */
/* Helpers shared by every algorithm builder                           */
/* ------------------------------------------------------------------ */

export function makeCells(
  values: readonly number[],
  stateOf: (index: number) => CellState = () => "default",
): TraceCell[] {
  return values.map((value, index) => ({ index, value, state: stateOf(index) }));
}

export function array(label: string, cells: readonly TraceCell[]): TraceArray {
  return { label, cells };
}

export function vars(entries: ReadonlyArray<readonly [string, string | number | null]>): TraceVariable[] {
  return entries.map(([name, value]) => ({
    name,
    value: value === null ? "—" : String(value),
  }));
}

export function parseNumbers(input: string, fieldVi: string): number[] {
  const tokens = input.match(/-?\d+/g) ?? [];
  if (tokens.length === 0) throw new VisualizationInputError(`Cần nhập ${fieldVi}.`);
  return tokens.map((token) => Number(token));
}

export function validateInts(
  input: string,
  options: {
    fieldVi: string;
    min: number;
    max: number;
    minLength?: number;
    maxLength?: number;
  },
): number[] {
  const values = parseNumbers(input, options.fieldVi);
  const minLength = options.minLength ?? 1;
  const maxLength = options.maxLength ?? 32;
  if (values.length < minLength) {
    throw new VisualizationInputError(`Cần ít nhất ${minLength} phần tử cho ${options.fieldVi}.`);
  }
  if (values.length > maxLength) {
    throw new VisualizationInputError(
      `Tối đa ${maxLength} phần tử để sơ đồ còn đọc được (bạn nhập ${values.length}).`,
    );
  }
  for (const value of values) {
    if (value < options.min || value > options.max) {
      throw new VisualizationInputError(
        `Giá trị ${value} ngoài khoảng cho phép [${options.min}, ${options.max}].`,
      );
    }
  }
  return values;
}

export const MAX_TRACE_FRAMES = 5000;
export const DEFAULT_PLAYBACK_SPEED_MS = 650;

export const PLAYBACK_SPEEDS: readonly { label: string; ms: number }[] = [
  { label: "0.25×", ms: 2400 },
  { label: "0.5×", ms: 1200 },
  { label: "1×", ms: 650 },
  { label: "2×", ms: 320 },
  { label: "4×", ms: 150 },
];

export class TraceBuilder {
  readonly frames: TraceFrame[] = [];
  private eventId = 0;

  push(frame: {
    codeLine: number;
    actionVi: string;
    explanationVi: string;
    variables?: readonly TraceVariable[];
    arrays?: readonly TraceArray[];
    graph?: TraceGraph;
    table?: TraceTable;
    structures?: readonly TraceStructure[];
    events?: readonly Omit<SimulationEvent, "id">[];
    metrics?: Readonly<Record<string, TraceMetric>>;
  }): void {
    if (this.frames.length >= MAX_TRACE_FRAMES) {
      throw new VisualizationInputError(
        `Quá nhiều bước mô phỏng (${MAX_TRACE_FRAMES}). Hãy giảm kích thước đầu vào.`,
      );
    }
    const events = (frame.events ?? []).map((event) => ({ ...event, id: this.eventId++ }));
    this.frames.push({
      index: this.frames.length,
      codeLine: frame.codeLine,
      actionVi: frame.actionVi,
      explanationVi: frame.explanationVi,
      variables: frame.variables ?? [],
      arrays: frame.arrays ?? [],
      graph: frame.graph ?? null,
      table: frame.table ?? null,
      structures: frame.structures ?? [],
      events,
      metrics: frame.metrics ?? {},
    });
  }
}

/* ------------------------------------------------------------------ */
/* Playback controller                                                 */
/* ------------------------------------------------------------------ */

export interface PlaybackSnapshot {
  index: number;
  playing: boolean;
  speedMs: number;
  length: number;
  progress: number;
}

export class PlaybackController {
  private index = 0;
  private playing = false;
  private speedMs = DEFAULT_PLAYBACK_SPEED_MS;
  private length: number;

  constructor(length: number, speedMs = DEFAULT_PLAYBACK_SPEED_MS) {
    this.length = Math.max(0, length);
    this.speedMs = speedMs > 0 ? speedMs : DEFAULT_PLAYBACK_SPEED_MS;
  }

  getState(): PlaybackSnapshot {
    return {
      index: this.index,
      playing: this.playing,
      speedMs: this.speedMs,
      length: this.length,
      progress: this.length <= 1 ? (this.length === 0 ? 0 : 1) : this.index / (this.length - 1),
    };
  }

  setLength(length: number, reset = false): void {
    this.length = Math.max(0, length);
    if (reset || this.index >= this.length) this.index = Math.max(0, this.length - 1);
  }

  setSpeed(speedMs: number): void {
    if (speedMs > 0) this.speedMs = speedMs;
  }

  play(): void {
    if (this.length === 0) return;
    if (this.index >= this.length - 1) this.index = 0;
    this.playing = true;
  }

  pause(): void {
    this.playing = false;
  }

  toggle(): void {
    if (this.playing) this.pause();
    else this.play();
  }

  reset(): void {
    this.playing = false;
    this.index = 0;
  }

  stepForward(): void {
    this.playing = false;
    if (this.length === 0) return;
    this.index = Math.min(this.length - 1, this.index + 1);
  }

  stepBackward(): void {
    this.playing = false;
    this.index = Math.max(0, this.index - 1);
  }

  seek(index: number): void {
    if (this.length === 0) {
      this.index = 0;
      return;
    }
    this.playing = false;
    this.index = Math.max(0, Math.min(this.length - 1, Math.trunc(index)));
  }

  advance(): boolean {
    if (this.length === 0 || this.index >= this.length - 1) {
      this.playing = false;
      return false;
    }
    this.index += 1;
    return true;
  }

  canStepBackward(): boolean {
    return this.index > 0;
  }

  canStepForward(): boolean {
    return this.length > 0 && this.index < this.length - 1;
  }
}

/* ------------------------------------------------------------------ */
/* Simulation engine                                                   */
/* ------------------------------------------------------------------ */

export interface SimulationRequest {
  algorithmId: string;
  input?: string | undefined;
  seed?: number | undefined;
}

export class SimulationEngine {
  private readonly definitions: readonly VisualizerDefinition[];

  constructor(definitions: readonly VisualizerDefinition[]) {
    this.definitions = definitions;
  }

  list(): readonly VisualizerDefinition[] {
    return this.definitions;
  }

  get(id: string): VisualizerDefinition | undefined {
    return this.definitions.find((definition) => definition.id === id);
  }

  build(request: SimulationRequest): {
    definition: VisualizerDefinition;
    trace: AlgorithmTrace;
  } {
    const definition = this.get(request.algorithmId);
    if (!definition) throw new VisualizationInputError(`Không có thuật toán: ${request.algorithmId}`);
    const source = (request.input ?? "").trim() === "" ? definition.defaultInput : (request.input ?? "");
    const frames = definition.build(source);
    if (frames.length === 0) throw new VisualizationInputError("Không tạo được bước mô phỏng.");
    this.validate(definition, frames);
    const last = frames[frames.length - 1];
    const result = last?.variables.find((variable) =>
      ["answer", "result", "gcd", "dist[u]", "dp[n][W]", "resultVi"].includes(variable.name),
    );
    return {
      definition,
      trace: {
        algorithmId: definition.id,
        titleVi: definition.titleVi,
        inputLabelVi: source,
        frames,
        summaryVi: definition.descriptionVi,
        complexityVi: definition.complexityVi,
        code: definition.code,
        events: frames.flatMap((frame) => frame.events),
        resultVi: result?.value ?? last?.actionVi ?? "Hoàn tất",
        seed: request.seed ?? null,
      },
    };
  }

  private validate(definition: VisualizerDefinition, frames: readonly TraceFrame[]): void {
    const lineCount = definition.code.split("\n").length;
    let nextEventId = 0;
    frames.forEach((frame, index) => {
      if (frame.index !== index) {
        throw new VisualizationInputError(`${definition.id}: frame ${index} có index không đúng.`);
      }
      if (frame.codeLine < 1 || frame.codeLine > lineCount) {
        throw new VisualizationInputError(`${definition.id}: frame ${index} có codeLine ngoài mã nguồn.`);
      }
      if (!frame.actionVi || !frame.explanationVi) {
        throw new VisualizationInputError(`${definition.id}: frame ${index} thiếu giải thích.`);
      }
      frame.events.forEach((event) => {
        if (event.id !== nextEventId) {
          throw new VisualizationInputError(`${definition.id}: sự kiện không theo thứ tự.`);
        }
        nextEventId += 1;
      });
    });
  }
}
