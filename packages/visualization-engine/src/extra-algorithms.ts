/**
 * Additional graph and string algorithm simulations. Like every other
 * visualizer, these builders emit deterministic immutable snapshots only.
 */
import {
  TraceBuilder,
  array,
  makeCells,
  VisualizationInputError,
  parseNumbers,
  validateInts,
  vars,
  type CellState,
  type GraphNodeState,
  type SimulationEvent,
  type TraceFrame,
  type TraceGraph,
  type TraceStructure,
  type TraceTableCell,
  type TraceTable,
  type VisualizerDefinition,
} from "./core";

type EventDraft = Omit<SimulationEvent, "id">;

function event(
  kind: SimulationEvent["kind"],
  phase: string,
  target: string,
  messageVi: string,
): EventDraft {
  return { kind, phase, target, messageVi };
}

function linearStructure(
  id: string,
  label: string,
  values: readonly (string | number)[],
  stateOf: (index: number) => CellState = () => "default",
): TraceStructure {
  return {
    id,
    label,
    layout: "linear",
    nodes: values.map((value, index) => ({
      id: `${id}-${index}`,
      label: String(index),
      value: String(value),
      state: stateOf(index),
    })),
    edges: values.slice(1).map((_, index) => ({
      from: `${id}-${index}`,
      to: `${id}-${index + 1}`,
      state: "default",
    })),
  };
}

/* ------------------------------------------------------------------ */
/* Dijkstra                                                            */
/* ------------------------------------------------------------------ */

const DIJKSTRA_CODE = `vector<int> dijkstra(int n, const vector<vector<pair<int,int>>>& adj, int s) {
  const int INF = 1e9;
  vector<int> dist(n, INF);
  vector<bool> done(n, false);
  dist[s] = 0;
  for (int it = 0; it < n; ++it) {
    int u = -1;
    for (int v = 0; v < n; ++v)
      if (!done[v] && (u == -1 || dist[v] < dist[u])) u = v;
    if (u == -1 || dist[u] == INF) break;
    done[u] = true;
    for (auto [v, w] : adj[u])
      if (dist[v] > dist[u] + w) dist[v] = dist[u] + w;
  }
  return dist;
}`;

interface WeightedGraph {
  n: number;
  start: number;
  edges: [number, number, number][];
}

function parseWeightedGraph(input: string): WeightedGraph {
  const parts = input.split("|");
  if (parts.length !== 2) {
    throw new VisualizationInputError("Định dạng: n m start | u1 v1 w1  u2 v2 w2 ...");
  }
  const header = (parts[0] ?? "").match(/-?\d+/g) ?? [];
  if (header.length !== 3) throw new VisualizationInputError("Phần đầu cần đúng 3 số: n m start.");
  const n = Number(header[0]);
  const m = Number(header[1]);
  const start = Number(header[2]);
  if (!Number.isInteger(n) || n < 2 || n > 10)
    throw new VisualizationInputError("n phải trong 2..10.");
  if (!Number.isInteger(m) || m < 0 || m > 24)
    throw new VisualizationInputError("m phải trong 0..24.");
  if (!Number.isInteger(start) || start < 0 || start >= n) {
    throw new VisualizationInputError(`start phải trong 0..${n - 1}.`);
  }
  const numbers = parseNumbers(parts[1] ?? "", "danh sách cạnh có trọng số");
  if (numbers.length !== m * 3) {
    throw new VisualizationInputError(`Cần đúng ${m * 3} số cho ${m} cạnh u v w.`);
  }
  const edges: [number, number, number][] = [];
  for (let i = 0; i < m; i += 1) {
    const u = numbers[i * 3] ?? -1;
    const v = numbers[i * 3 + 1] ?? -1;
    const w = numbers[i * 3 + 2] ?? -1;
    if (u < 0 || u >= n || v < 0 || v >= n) {
      throw new VisualizationInputError(`Cạnh (${u}, ${v}) có đỉnh ngoài 0..${n - 1}.`);
    }
    if (w < 1 || w > 99) throw new VisualizationInputError("Trọng số cạnh phải trong 1..99.");
    edges.push([u, v, w]);
  }
  return { n, start, edges };
}

function buildDijkstraGraph(
  graph: WeightedGraph,
  states: readonly { state: GraphNodeState; distance: number | null }[],
  treeEdges: ReadonlySet<number>,
  active?: [number, number],
): TraceGraph {
  return {
    directed: false,
    nodes: Array.from({ length: graph.n }, (_, id) => ({
      id: `d${id}`,
      label: String(id),
      state: states[id]?.state ?? "default",
      distance: states[id]?.distance ?? null,
    })),
    edges: graph.edges.map(([u, v, w], index) => ({
      from: `d${u}`,
      to: `d${v}`,
      state:
        active && ((active[0] === u && active[1] === v) || (active[0] === v && active[1] === u))
          ? "active"
          : treeEdges.has(index)
            ? "tree"
            : "default",
      label: String(w),
    })),
  };
}

function buildDijkstra(input: string): readonly TraceFrame[] {
  const graph = parseWeightedGraph(input);
  const adjacency: [number, number][][] = Array.from({ length: graph.n }, () => []);
  graph.edges.forEach(([u, v, w]) => {
    adjacency[u]?.push([v, w]);
    adjacency[v]?.push([u, w]);
  });
  const INF = Number.MAX_SAFE_INTEGER;
  const dist = Array.from({ length: graph.n }, () => INF);
  const done = new Set<number>();
  const treeEdges = new Set<number>();
  const states = Array.from({ length: graph.n }, () => ({
    state: "queued" as GraphNodeState,
    distance: null as number | null,
  }));
  dist[graph.start] = 0;
  states[graph.start] = { state: "queued", distance: 0 };
  const trace = new TraceBuilder();
  trace.push({
    codeLine: 4,
    actionVi: "Khởi tạo khoảng cách",
    explanationVi: `dist[${graph.start}] = 0, mọi đỉnh khác là ∞; trọng số cạnh đều dương.`,
    variables: vars([["start", graph.start]]),
    graph: buildDijkstraGraph(graph, states, treeEdges),
    events: [event("init", "build", "all", "Khởi tạo dist và tập đỉnh chưa xét.")],
    metrics: { soVetTham: 0 },
  });
  for (let iteration = 0; iteration < graph.n; iteration += 1) {
    let u = -1;
    for (let v = 0; v < graph.n; v += 1) {
      if (!done.has(v) && (u === -1 || (dist[v] ?? INF) < (dist[u] ?? INF))) u = v;
    }
    if (u === -1 || dist[u] === INF) break;
    done.add(u);
    states[u] = { state: "active", distance: dist[u] ?? null };
    trace.push({
      codeLine: 11,
      actionVi: `Chọn u = ${u}`,
      explanationVi: `${u} là đỉnh chưa xét có dist nhỏ nhất = ${dist[u]}; vì trọng số dương, dist[u] đã là ngắn nhất.`,
      variables: vars([
        ["u", u],
        ["dist[u]", dist[u] ?? INF],
      ]),
      graph: buildDijkstraGraph(graph, states, treeEdges),
      events: [event("visit", "select", `d${u}`, `Chọn đỉnh ${u} với dist = ${dist[u]}.`)],
      metrics: { soVetTham: iteration + 1 },
    });
    for (const edgeIndex of graph.edges.keys()) {
      const [from, to, weight] = graph.edges[edgeIndex] ?? [0, 0, 0];
      if (from !== u && to !== u) continue;
      const v = from === u ? to : from;
      if (done.has(v)) continue;
      const candidate = (dist[u] ?? INF) + weight;
      const improved = candidate < (dist[v] ?? INF);
      if (improved) {
        dist[v] = candidate;
        states[v] = { state: "queued", distance: candidate };
        treeEdges.add(edgeIndex);
      }
      trace.push({
        codeLine: 13,
        actionVi: `Xét cạnh ${u} → ${v} (w=${weight})`,
        explanationVi:
          `Đường đi mới qua ${u} có độ dài ${candidate}. ` +
          (improved
            ? `Cập nhật dist[${v}] = ${candidate}.`
            : `Không cải thiện dist[${v}] = ${dist[v]}.`),
        variables: vars([
          ["u", u],
          ["v", v],
          ["w", weight],
          ["candidate", candidate],
          ["dist[v]", (dist[v] ?? INF) === INF ? "∞" : (dist[v] ?? INF)],
        ]),
        graph: buildDijkstraGraph(graph, states, treeEdges, [u, v]),
        events: [
          event(
            improved ? "write" : "compare",
            "relax",
            `d${v}`,
            improved ? `Cập nhật dist[${v}].` : `Giữ dist[${v}].`,
          ),
        ],
        metrics: { soVetTham: iteration + 1 },
      });
    }
    states[u] = { state: "visited", distance: dist[u] ?? null };
  }
  trace.push({
    codeLine: 15,
    actionVi: "Kết quả Dijkstra",
    explanationVi: `Khoảng cách ngắn nhất từ ${graph.start}: ${dist.map((value, id) => `d[${id}]=${value === INF ? "∞" : value}`).join(", ")}.`,
    variables: vars(dist.map((value, id) => [`dist[${id}]`, value === INF ? "∞" : value] as const)),
    graph: buildDijkstraGraph(graph, states, treeEdges),
    events: [event("result", "result", "all", "Đã tính xong mọi khoảng cách ngắn nhất.")],
    metrics: { soVetTham: graph.n },
  });
  return trace.frames;
}

/* ------------------------------------------------------------------ */
/* Topological sort                                                    */
/* ------------------------------------------------------------------ */

const TOPO_CODE = `vector<int> topological(int n, const vector<vector<int>>& adj, const vector<int>& indegIn) {
  vector<int> indeg = indegIn;
  queue<int> q;
  vector<int> order;
  for (int i = 0; i < n; ++i) if (indeg[i] == 0) q.push(i);
  while (!q.empty()) {
    int u = q.front(); q.pop();
    order.push_back(u);
    for (int v : adj[u]) if (--indeg[v] == 0) q.push(v);
  }
  return order;
}`;

interface DirectedGraph {
  n: number;
  edges: [number, number][];
}

function parseDirectedGraph(input: string): DirectedGraph {
  const parts = input.split("|");
  if (parts.length !== 2) {
    throw new VisualizationInputError("Định dạng: n m | u1 v1  u2 v2 ... (cạnh có hướng).");
  }
  const header = (parts[0] ?? "").match(/-?\d+/g) ?? [];
  if (header.length !== 2) throw new VisualizationInputError("Phần đầu cần đúng 2 số: n m.");
  const n = Number(header[0]);
  const m = Number(header[1]);
  if (!Number.isInteger(n) || n < 2 || n > 10)
    throw new VisualizationInputError("n phải trong 2..10.");
  if (!Number.isInteger(m) || m < 0 || m > 24)
    throw new VisualizationInputError("m phải trong 0..24.");
  const numbers = parseNumbers(parts[1] ?? "", "danh sách cạnh");
  if (numbers.length !== m * 2)
    throw new VisualizationInputError(`Cần đúng ${m * 2} số cho ${m} cạnh.`);
  const edges: [number, number][] = [];
  for (let i = 0; i < m; i += 1) {
    const u = numbers[i * 2] ?? -1;
    const v = numbers[i * 2 + 1] ?? -1;
    if (u < 0 || u >= n || v < 0 || v >= n) {
      throw new VisualizationInputError(`Cạnh (${u}, ${v}) có đỉnh ngoài 0..${n - 1}.`);
    }
    if (u === v) throw new VisualizationInputError("Đồ thị có cạnh tự khép, không phải DAG.");
    edges.push([u, v]);
  }
  return { n, edges };
}

function buildTopologicalSort(input: string): readonly TraceFrame[] {
  const graph = parseDirectedGraph(input);
  const adjacency: number[][] = Array.from({ length: graph.n }, () => []);
  const indegree = Array.from({ length: graph.n }, () => 0);
  graph.edges.forEach(([u, v]) => {
    adjacency[u]?.push(v);
    indegree[v] = (indegree[v] ?? 0) + 1;
  });
  const trace = new TraceBuilder();
  const states = Array.from({ length: graph.n }, () => ({
    state: "default" as GraphNodeState,
    distance: null,
  }));
  const graphState = (active: number | null, removed: ReadonlySet<number>): TraceGraph => ({
    directed: true,
    nodes: Array.from({ length: graph.n }, (_, id) => ({
      id: `t${id}`,
      label: String(id),
      state: removed.has(id)
        ? "visited"
        : id === active
          ? "active"
          : (states[id]?.state ?? "default"),
      distance: removed.has(id) ? null : (indegree[id] ?? null),
    })),
    edges: graph.edges.map(([u, v]) => ({
      from: `t${u}`,
      to: `t${v}`,
      state: active === u && !removed.has(v) ? "active" : removed.has(u) ? "tree" : "default",
    })),
  });
  trace.push({
    codeLine: 5,
    actionVi: "Tính bậc vào",
    explanationVi: `indegree = [${indegree.join(", ")}]; đỉnh có bậc vào 0 sẵn sàng đưa vào hàng đợi.`,
    variables: vars(indegree.map((value, id) => [`indeg[${id}]`, value] as const)),
    graph: graphState(null, new Set()),
    events: [event("init", "build", "all", "Tính bậc vào cho mọi đỉnh.")],
    metrics: { soDinhDaXet: 0 },
  });
  const queue = indegree.flatMap((value, id) => (value === 0 ? [id] : []));
  const order: number[] = [];
  const removed = new Set<number>();
  trace.push({
    codeLine: 6,
    actionVi: `Hàng đợi ban đầu [${queue.join(", ")}]`,
    explanationVi:
      queue.length > 0 ? "Có ít nhất một đỉnh không có tiền trình." : "Không có đỉnh bậc vào 0.",
    structures: [linearStructure("topo-queue", "queue", queue)],
    graph: graphState(null, removed),
    events: [event("push", "init", "queue", `Đưa ${queue.length} đỉnh vào hàng đợi.`)],
    metrics: { soDinhDaXet: 0 },
  });
  while (queue.length > 0) {
    const u = queue.shift() ?? 0;
    order.push(u);
    removed.add(u);
    trace.push({
      codeLine: 8,
      actionVi: `Lấy u = ${u}`,
      explanationVi: `${u} không còn tiền trình chưa xét, có thể đứng tiếp trong thứ tự tô pô.`,
      variables: vars([
        ["u", u],
        ["order", order.join(" → ")],
      ]),
      structures: [
        linearStructure("topo-order", "order", order),
        linearStructure("topo-queue", "queue", queue),
      ],
      graph: graphState(u, removed),
      events: [event("pop", "select", `t${u}`, `Đưa ${u} vào thứ tự tô pô.`)],
      metrics: { soDinhDaXet: order.length },
    });
    for (const v of adjacency[u] ?? []) {
      indegree[v] = (indegree[v] ?? 1) - 1;
      const ready = indegree[v] === 0;
      if (ready) queue.push(v);
      trace.push({
        codeLine: 10,
        actionVi: `Giảm indeg[${v}] = ${indegree[v]}`,
        explanationVi: ready
          ? `Bậc vào của ${v} về 0; ${v} sẵn sàng sau ${u}.`
          : `${v} vẫn còn ${indegree[v]} tiền trình chưa xét.`,
        variables: vars([
          ["u", u],
          ["v", v],
          [`indeg[${v}]`, indegree[v]],
        ]),
        structures: [linearStructure("topo-queue", "queue", queue)],
        graph: graphState(u, removed),
        events: [
          event(
            ready ? "push" : "write",
            "update",
            `t${v}`,
            `Cập nhật bậc vào ${v} thành ${indegree[v]}.`,
          ),
        ],
        metrics: { soDinhDaXet: order.length },
      });
    }
  }
  if (order.length !== graph.n) {
    throw new VisualizationInputError("Đồ thị có chu trình nên không có thứ tự tô pô.");
  }
  trace.push({
    codeLine: 12,
    actionVi: `Thứ tự: ${order.join(" → ")}`,
    explanationVi: "Mọi cạnh u → v đều có u đứng trước v trong kết quả; thuật toán chạy O(n + m).",
    variables: vars([["order", order.join(" → ")]]),
    structures: [linearStructure("topo-order", "order", order, () => "sorted")],
    graph: graphState(null, removed),
    events: [event("result", "result", "all", `Thứ tự tô pô: ${order.join(" → ")}.`)],
    metrics: { soDinhDaXet: order.length },
  });
  return trace.frames;
}

/* ------------------------------------------------------------------ */
/* LCS                                                                 */
/* ------------------------------------------------------------------ */

const LCS_CODE = `int lcs(const string& x, const string& y) {
  int n = (int)x.size(), m = (int)y.size();
  vector<vector<int>> dp(n + 1, vector<int>(m + 1, 0));
  for (int i = 1; i <= n; ++i) {
    for (int j = 1; j <= m; ++j) {
      if (x[i - 1] == y[j - 1]) dp[i][j] = dp[i - 1][j - 1] + 1;
      else dp[i][j] = max(dp[i - 1][j], dp[i][j - 1]);
    }
  }
  return dp[n][m];
}`;

function parseStrings(input: string): { x: string; y: string } {
  const parts = input.split("|");
  if (parts.length !== 2)
    throw new VisualizationInputError("Định dạng: X | Y, ví dụ ABCBDAB | BDCABA.");
  const x = (parts[0] ?? "").trim();
  const y = (parts[1] ?? "").trim();
  if (!x || !y) throw new VisualizationInputError("Cần nhập cả hai chuỗi.");
  if (!/^[a-zA-Z]+$/.test(x) || !/^[a-zA-Z]+$/.test(y)) {
    throw new VisualizationInputError("Mỗi chuỗi chỉ gồm chữ cái a-z hoặc A-Z.");
  }
  if (x.length > 8 || y.length > 8)
    throw new VisualizationInputError("Tối đa 8 ký tự mỗi chuỗi để bảng dp đọc được.");
  return { x, y };
}

function buildLcs(input: string): readonly TraceFrame[] {
  const { x, y } = parseStrings(input);
  const n = x.length;
  const m = y.length;
  const dp: number[][] = Array.from({ length: n + 1 }, () =>
    Array.from({ length: m + 1 }, () => 0),
  );
  const trace = new TraceBuilder();
  const table = (
    row: number,
    col: number,
    state: CellState,
    deps: readonly [number, number][] = [],
  ): TraceTable => {
    const depSet = new Set(deps.map(([r, c]) => `${r}:${c}`));
    const cells: TraceTableCell[] = [];
    for (let r = 0; r <= n; r += 1) {
      for (let c = 0; c <= m; c += 1) {
        cells.push({
          row: r,
          col: c,
          value: dp[r]?.[c] ?? 0,
          state: r === row && c === col ? state : depSet.has(`${r}:${c}`) ? "compare" : "default",
        });
      }
    }
    return {
      label: "dp[x-prefix][y-prefix]",
      rowLabels: Array.from({ length: n + 1 }, (_, index) =>
        index === 0 ? "∅" : x.slice(0, index),
      ),
      colLabels: Array.from({ length: m + 1 }, (_, index) =>
        index === 0 ? "∅" : y.slice(0, index),
      ),
      cells,
      maxValue: Math.max(1, ...cells.map((cell) => cell.value)),
    };
  };
  trace.push({
    codeLine: 3,
    actionVi: "Khởi tạo bảng LCS",
    explanationVi: `dp[i][j] là độ dài chuỗi con chung dài nhất của "${x.slice(0, 0) || "∅"}" tiền tố độ dài i và tiền tố độ dài j của "${y}".`,
    variables: vars([
      ["n", n],
      ["m", m],
    ]),
    table: table(-1, -1, "default"),
    events: [event("init", "build", "dp", `Cấp phát bảng ${n + 1}×${m + 1}.`)],
    metrics: { soO: n * m },
  });
  for (let i = 1; i <= n; i += 1) {
    for (let j = 1; j <= m; j += 1) {
      const same = x[i - 1] === y[j - 1];
      const deps: [number, number][] = same
        ? [[i - 1, j - 1]]
        : [
            [i - 1, j],
            [i, j - 1],
          ];
      dp[i]![j] = same
        ? (dp[i - 1]?.[j - 1] ?? 0) + 1
        : Math.max(dp[i - 1]?.[j] ?? 0, dp[i]?.[j - 1] ?? 0);
      trace.push({
        codeLine: same ? 6 : 7,
        actionVi: `dp[${i}][${j}] = ${dp[i]?.[j]}`,
        explanationVi: same
          ? `x[${i - 1}] = '${x[i - 1]}' = y[${j - 1}]; nối thêm 1 vào dp[${i - 1}][${j - 1}].`
          : `Ký tự cuối khác nhau; lấy max(dp[${i - 1}][${j}], dp[${i}][${j - 1}]).`,
        variables: vars([
          ["i", i],
          ["j", j],
          ["x[i-1]", x[i - 1] ?? "—"],
          ["y[j-1]", y[j - 1] ?? "—"],
          ["dp[i][j]", dp[i]?.[j] ?? 0],
        ]),
        table: table(i, j, "active", deps),
        events: [
          event(
            same ? "write" : "compare",
            "fill",
            `dp[${i}][${j}]`,
            `Tính dp[${i}][${j}] = ${dp[i]?.[j]}.`,
          ),
        ],
        metrics: { soO: i * j },
      });
    }
  }
  trace.push({
    codeLine: 10,
    actionVi: `Độ dài LCS = ${dp[n]?.[m] ?? 0}`,
    explanationVi: `Chạy O(nm) = ${n}×${m} = ${n * m}; truy vết từ dp[n][m] sẽ thu được một chuỗi con chung.`,
    variables: vars([["answer", dp[n]?.[m] ?? 0]]),
    table: table(n, m, "found"),
    events: [event("result", "result", "dp", `LCS có độ dài ${dp[n]?.[m] ?? 0}.`)],
    metrics: { soO: n * m },
  });
  return trace.frames;
}

/* ------------------------------------------------------------------ */
/* Prefix Sum & Window Algorithms                                      */
/* ------------------------------------------------------------------ */

function buildPrefixSum(input: string): readonly TraceFrame[] {
  const values = validateInts(input, {
    fieldVi: "dãy số",
    min: -99,
    max: 999,
    minLength: 1,
    maxLength: 20,
  });
  const prefix = [0];
  const trace = new TraceBuilder();
  trace.push({
    codeLine: 3,
    actionVi: "Khởi tạo prefix[0]",
    explanationVi: "Tiền tố bắt đầu bằng 0 để truy vấn đoạn chứa vị trí 0.",
    variables: vars([["prefix[0]", 0]]),
    arrays: [array("prefix", makeCells(prefix))],
  });
  values.forEach((value, index) => {
    prefix.push((prefix.at(-1) ?? 0) + value);
    trace.push({
      codeLine: 5,
      actionVi: `Cộng a[${index}] = ${value}`,
      explanationVi: `prefix[${index + 1}] = prefix[${index}] + ${value}.`,
      variables: vars([
        ["i", index],
        ["prefix", prefix[index + 1] ?? 0],
      ]),
      arrays: [
        array(
          "a",
          makeCells(values, (cell) => (cell === index ? "active" : "default")),
        ),
        array("prefix", makeCells(prefix)),
      ],
    });
  });
  const l = 1,
    r = Math.min(values.length - 1, 3);
  trace.push({
    codeLine: 8,
    actionVi: `Truy vấn tổng [${l},${r}]`,
    explanationVi: `Tổng đoạn bằng prefix[r+1] - prefix[l].`,
    variables: vars([
      ["l", l],
      ["r", r],
      ["sum", (prefix[r + 1] ?? 0) - (prefix[l] ?? 0)],
    ]),
    arrays: [array("prefix", makeCells(prefix))],
  });
  return trace.frames;
}

function buildSlidingWindow(input: string): readonly TraceFrame[] {
  const values = validateInts(input, {
    fieldVi: "dãy số",
    min: 0,
    max: 99,
    minLength: 2,
    maxLength: 20,
  });
  const limit = 12;
  let left = 0,
    total = 0,
    best = 0;
  const trace = new TraceBuilder();
  trace.push({
    codeLine: 3,
    actionVi: "Khởi tạo cửa sổ",
    explanationVi: `Giữ cửa sổ [left,right] sao cho tổng không vượt ${limit}.`,
    variables: vars([
      ["left", 0],
      ["total", 0],
      ["best", 0],
    ]),
    arrays: [array("a", makeCells(values))],
  });
  values.forEach((value, right) => {
    total += value;
    while (total > limit && left <= right) {
      total -= values[left] ?? 0;
      left += 1;
    }
    best = Math.max(best, right - left + 1);
    trace.push({
      codeLine: 9,
      actionVi: `Mở rộng right=${right}`,
      explanationVi: `Thêm ${value}; co left nếu tổng vượt ${limit}; best=${best}.`,
      variables: vars([
        ["right", right],
        ["left", left],
        ["total", total],
        ["best", best],
      ]),
      arrays: [
        array(
          "a",
          makeCells(values, (index) => (index >= left && index <= right ? "active" : "default")),
        ),
      ],
    });
  });
  return trace.frames;
}

function buildKadane(input: string): readonly TraceFrame[] {
  const values = validateInts(input, {
    fieldVi: "dãy số",
    min: -99,
    max: 99,
    minLength: 1,
    maxLength: 20,
  });
  let current = values[0] ?? 0,
    best = values[0] ?? 0;
  let bestLeft = 0,
    bestRight = 0,
    left = 0;
  const trace = new TraceBuilder();
  trace.push({
    codeLine: 3,
    actionVi: "Khởi tạo",
    explanationVi: "current là tổng tốt nhất kết thúc tại phần tử vừa xét; best lưu toàn mảng.",
    variables: vars([
      ["current", current],
      ["best", best],
    ]),
    arrays: [array("a", makeCells(values, (cell) => (cell === 0 ? "sorted" : "default")))],
  });
  values.slice(1).forEach((value, offset) => {
    const index = offset + 1;
    if (current + value >= value) {
      current += value;
    } else {
      current = value;
      left = index;
    }
    if (current > best) {
      best = current;
      bestLeft = left;
      bestRight = index;
    }
    trace.push({
      codeLine: 8,
      actionVi: `Xét a[${index}] = ${value}`,
      explanationVi: `Chọn bắt đầu đoạn mới hay tiếp đoạn cũ; best=${best}.`,
      variables: vars([
        ["i", index],
        ["current", current],
        ["best", best],
      ]),
      arrays: [
        array(
          "a",
          makeCells(values, (cell) =>
            cell >= bestLeft && cell <= bestRight
              ? "sorted"
              : cell === index
                ? "active"
                : "default",
          ),
        ),
      ],
    });
  });
  return trace.frames;
}

function buildMonotonicStack(input: string): readonly TraceFrame[] {
  const values = validateInts(input, {
    fieldVi: "dãy số",
    min: 0,
    max: 99,
    minLength: 2,
    maxLength: 20,
  });
  const stack: number[] = [];
  const trace = new TraceBuilder();
  trace.push({
    codeLine: 3,
    actionVi: "Stack rỗng",
    explanationVi: "Giữ stack tăng về vị trí chờ phần tử gần nhất lớn hơn.",
    structures: [linearStructureExtra("monotonic-stack", "stack", [])],
    arrays: [array("a", makeCells(values))],
  });
  values.forEach((value, index) => {
    while (stack.length > 0 && values[stack.at(-1) ?? -1]! <= value) stack.pop();
    stack.push(index);
    trace.push({
      codeLine: 8,
      actionVi: `Đưa a[${index}]=${value} vào stack`,
      explanationVi: "Các phần tử nhỏ hơn bị loại hoặc giữ vị trí; stack tăng đơn điệu.",
      variables: vars([
        ["i", index],
        ["size", stack.length],
      ]),
      structures: [
        linearStructureExtra(
          "monotonic-stack",
          "stack",
          stack.map((item) => values[item] ?? 0),
        ),
      ],
      arrays: [
        array(
          "a",
          makeCells(values, (cell) =>
            cell === index ? "active" : stack.includes(cell) ? "compare" : "default",
          ),
        ),
      ],
    });
  });
  return trace.frames;
}

function linearStructureExtra(
  id: string,
  label: string,
  values: readonly number[],
): TraceStructure {
  return {
    id,
    label,
    layout: "linear",
    nodes: values.map((value, index) => ({
      id: `${id}-${index}`,
      label: String(index),
      value: String(value),
      state: "default",
    })),
    edges: values
      .slice(1)
      .map((_, index) => ({ from: `${id}-${index}`, to: `${id}-${index + 1}`, state: "default" })),
  };
}

/* ------------------------------------------------------------------ */
/* Registry                                                            */
/* ------------------------------------------------------------------ */

export const EXTRA_ALGORITHM_VISUALIZERS: readonly VisualizerDefinition[] = [
  {
    id: "prefix-sum",
    titleVi: "Mảng tiền tố",
    category: "Cấu trúc dữ liệu",
    descriptionVi: "Tiền xử lý tổng tích lũy để trả lời truy vấn đoạn trong O(1).",
    defaultInput: "3 -1 4 2 5",
    inputHintVi: "Dãy số nguyên, tối đa 20 phần tử.",
    complexityVi: "Tiền xử lý O(n), truy vấn O(1), bộ nhớ O(n).",
    code: "void demo() {\n    vector<int> values = {3, -1, 4, 2, 5};\n    vector<int> prefix(1, 0);\n    for (int value : values) {\n        prefix.push_back(prefix.back() + value);\n    }\n    int l = 1, r = 3;\n    int rangeSum = prefix[r + 1] - prefix[l];\n}",
    build: buildPrefixSum,
    inputKind: "array",
    presets: [{ labelVi: "Ví dụ cơ bản", input: "3 -1 4 2 5" }],
    tags: ["tiền tố", "truy vấn đoạn"],
  },
  {
    id: "sliding-window",
    titleVi: "Cửa sổ trượt",
    category: "Tìm kiếm",
    descriptionVi: "Mở rộng right và co left để duy trì tổng cửa sổ không vượt ngưỡng.",
    defaultInput: "2 1 3 1 1 2",
    inputHintVi: "Dãy số không âm, tối đa 20 phần tử.",
    complexityVi: "O(n) thời gian, O(1) bộ nhớ ngoài dãy.",
    code: "void demo() {\n    vector<int> values = {2, 1, 3, 1, 1, 2}; int limit = 12;\n    int left = 0, total = 0, best = 0;\n    for (int right = 0; right < (int)values.size(); ++right) {\n        total += values[right];\n        while (total > limit) {\n            total -= values[left++];\n        }\n        best = max(best, right - left + 1);\n    }\n}",
    build: buildSlidingWindow,
    inputKind: "array",
    presets: [{ labelVi: "Ví dụ cửa sổ", input: "2 1 3 1 1 2" }],
    tags: ["hai con trỏ", "cửa sổ trượt"],
  },
  {
    id: "maximum-subarray",
    titleVi: "Tổng đoạn con lớn nhất (Kadane)",
    category: "Quy hoạch động",
    descriptionVi:
      "Chọn bắt đầu đoạn mới hoặc tiếp đoạn trước để tối ưu tổng kết thúc tại mỗi vị trí.",
    defaultInput: "-2 1 -3 4 -1 2 1 -5 4",
    inputHintVi: "Dãy số nguyên, tối đa 20 phần tử.",
    complexityVi: "O(n) thời gian, O(1) bộ nhớ.",
    code: "void demo() {\n    vector<int> values = {-2, 1, -3, 4, -1, 2, 1, -5, 4};\n    long long current = values[0], best = values[0];\n    int left = 0, bestLeft = 0, bestRight = 0;\n    for (int i = 1; i < (int)values.size(); ++i) {\n        if (current + values[i] < values[i]) { current = values[i]; left = i; }\n        else current += values[i];\n        if (current > best) { best = current; bestLeft = left; bestRight = i; }\n    }\n}",
    build: buildKadane,
    inputKind: "array",
    presets: [{ labelVi: "Ví dụ kinh điển", input: "-2 1 -3 4 -1 2 1 -5 4" }],
    tags: ["Kadane", "quy hoạch động"],
  },
  {
    id: "monotonic-stack",
    titleVi: "Ngăn xếp đơn điệu",
    category: "Cấu trúc dữ liệu",
    descriptionVi: "Giữ các chỉ số theo thứ tự đơn điệu để tìm ứng viên gần nhất trong O(n).",
    defaultInput: "2 1 2 4 3",
    inputHintVi: "Dãy số không âm, tối đa 20 phần tử.",
    complexityVi: "O(n) thời gian, O(n) bộ nhớ.",
    code: "void demo() {\n    vector<int> values = {2, 1, 2, 4, 3};\n    vector<int> stack;\n    for (int i = 0; i < (int)values.size(); ++i) {\n        while (!stack.empty() && values[stack.back()] <= values[i]) {\n            stack.pop_back();\n        }\n        stack.push_back(i);\n    }\n}",
    build: buildMonotonicStack,
    inputKind: "array",
    presets: [{ labelVi: "Next greater", input: "2 1 2 4 3" }],
    tags: ["stack", "next greater"],
  },
  {
    id: "dijkstra",
    titleVi: "Dijkstra: đường đi ngắn nhất",
    category: "Đồ thị",
    descriptionVi: "Chọn đỉnh có dist nhỏ nhất rồi nới lỏng các cạnh kề với trọng số dương.",
    defaultInput: "6 8 0 | 0 1 4  0 2 2  1 2 1  1 3 5  2 3 8  2 4 10  3 4 2  4 5 3",
    inputHintVi: "n m start | u v w ... (vô hướng, w > 0), n ≤ 10, m ≤ 24.",
    complexityVi: "O((n + m) log n) với hàng đợi ưu tiên; bản mô phỏng dùng O(n² + m).",
    code: DIJKSTRA_CODE,
    build: buildDijkstra,
    inputKind: "weighted-graph",
    presets: [
      {
        labelVi: "Đồ thị 6 đỉnh",
        input: "6 8 0 | 0 1 4  0 2 2  1 2 1  1 3 5  2 3 8  2 4 10  3 4 2  4 5 3",
      },
      { labelVi: "Đường thẳng", input: "4 3 0 | 0 1 2  1 2 3  2 3 4" },
    ],
    tags: ["đồ thị", "đường đi ngắn nhất", "tham lam"],
  },
  {
    id: "topological-sort",
    titleVi: "Sắp xếp tô pô",
    category: "Đồ thị",
    descriptionVi: "Kahn: lặp lấy đỉnh bậc vào 0, giảm bậc vào của các đỉnh kề.",
    defaultInput: "6 6 | 0 1  0 2  1 3  2 3  3 4  4 5",
    inputHintVi: "n m | u v ... (cạnh có hướng u → v), n ≤ 10; đầu vào phải là DAG.",
    complexityVi: "Thời gian O(n + m), bộ nhớ O(n + m).",
    code: TOPO_CODE,
    build: buildTopologicalSort,
    inputKind: "graph",
    presets: [
      { labelVi: "DAG 6 đỉnh", input: "6 6 | 0 1  0 2  1 3  2 3  3 4  4 5" },
      { labelVi: "Nhiều nguồn", input: "5 4 | 0 2  1 2  2 3  3 4" },
    ],
    tags: ["đồ thị", "DAG", "phụ thuộc"],
  },
  {
    id: "lcs",
    titleVi: "Chuỗi con chung dài nhất (LCS)",
    category: "Chuỗi",
    descriptionVi: "Bảng dp hai chiều so sánh từng cặp tiền tố của hai chuỗi.",
    defaultInput: "ABCBDAB | BDCABA",
    inputHintVi: "X | Y, mỗi chuỗi tối đa 8 chữ cái a-z hoặc A-Z.",
    complexityVi: "Thời gian O(nm), bộ nhớ O(nm).",
    code: LCS_CODE,
    build: buildLcs,
    inputKind: "custom",
    presets: [
      { labelVi: "Ví dụ kinh điển", input: "ABCBDAB | BDCABA" },
      { labelVi: "Chuỗi ngắn", input: "ABCD | BD" },
    ],
    tags: ["chuỗi", "quy hoạch động"],
  },
];

export const validateLcsReference = (x: string, y: string): number => {
  const dp = Array.from({ length: x.length + 1 }, () =>
    Array.from({ length: y.length + 1 }, () => 0),
  );
  for (let i = 1; i <= x.length; i += 1) {
    for (let j = 1; j <= y.length; j += 1) {
      dp[i]![j] =
        x[i - 1] === y[j - 1]
          ? (dp[i - 1]?.[j - 1] ?? 0) + 1
          : Math.max(dp[i - 1]?.[j] ?? 0, dp[i]?.[j - 1] ?? 0);
    }
  }
  return dp[x.length]?.[y.length] ?? 0;
};

export const validateDijkstraReference = (
  n: number,
  edges: readonly [number, number, number][],
  start: number,
): number[] => {
  const dist = Array.from({ length: n }, () => Number.MAX_SAFE_INTEGER);
  dist[start] = 0;
  for (let step = 0; step < n; step += 1) {
    for (const [u, v, w] of edges) {
      if (dist[u]! + w < dist[v]!) dist[v] = dist[u]! + w;
      if (dist[v]! + w < dist[u]!) dist[u] = dist[v]! + w;
    }
  }
  return dist;
};

export const parseIntegerList = (input: string): number[] =>
  validateInts(input, {
    fieldVi: "dãy số",
    min: -999,
    max: 999,
    minLength: 1,
    maxLength: 16,
  });
