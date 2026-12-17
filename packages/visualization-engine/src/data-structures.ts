/**
 * Interactive data-structure simulations. Each builder records real state
 * transitions; no renderer contains operation logic.
 */
import {
  TraceBuilder,
  VisualizationInputError,
  array,
  createSeededRandom,
  generateArrayInput,
  makeCells,
  parseNumbers,
  validateInts,
  vars,
  type CellState,
  type SimulationEvent,
  type TraceFrame,
  type TraceStructure,
  type TraceStructureEdge,
  type TraceStructureGroup,
  type TraceStructureNode,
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
  nodeLabels?: readonly string[],
): TraceStructure {
  return {
    id,
    label,
    layout: "linear",
    nodes: values.map((value, index) => ({
      id: `${id}-${index}`,
      label: nodeLabels?.[index] ?? String(index),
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

function groupStructure(
  id: string,
  label: string,
  nodes: readonly TraceStructureNode[],
  groups: readonly TraceStructureGroup[],
): TraceStructure {
  return { id, label, layout: "groups", nodes, edges: [], groups };
}

function splitSections(input: string, expected: number, formatVi: string): string[] {
  const parts = input.split("|").map((part) => part.trim());
  if (parts.length !== expected) throw new VisualizationInputError(formatVi);
  return parts;
}

/* ------------------------------------------------------------------ */
/* Array                                                               */
/* ------------------------------------------------------------------ */

const ARRAY_CODE = `void setCell(vector<int>& a, int i, int value) {
  a[i] = value;
}
int getCell(const vector<int>& a, int i) {
  return a[i];
}`;

function buildArray(input: string): readonly TraceFrame[] {
  const parts = splitSections(input, 2, "Định dạng: dãy số | chỉ số giá trị mới, ví dụ 5 1 4 | 1 9.");
  const values = validateInts(parts[0] ?? "", {
    fieldVi: "dãy số",
    min: -99,
    max: 999,
    minLength: 1,
    maxLength: 24,
  });
  const update = parseNumbers(parts[1] ?? "", "chỉ số và giá trị mới");
  const index = update[0];
  const next = update[1];
  if (index === undefined || next === undefined) {
    throw new VisualizationInputError("Cần nhập chỉ số và giá trị mới sau dấu |.");
  }
  if (!Number.isInteger(index) || index < 0 || index >= values.length) {
    throw new VisualizationInputError(`Chỉ số phải trong khoảng 0..${values.length - 1}.`);
  }
  if (next < -99 || next > 999) throw new VisualizationInputError("Giá trị mới phải trong [-99, 999].");

  const trace = new TraceBuilder();
  trace.push({
    codeLine: 1,
    actionVi: "Khởi tạo mảng",
    explanationVi: `Cấp phát ${values.length} ô liên tiếp; truy cập ngẫu nhiên O(1) nhờ địa chỉ base + i.`,
    variables: vars([["n", values.length]]),
    arrays: [array("a", makeCells(values))],
    structures: [linearStructure("array", "a", values)],
    events: [event("init", "build", "a", `Tạo mảng ${values.length} phần tử.`)],
    metrics: { truyCap: 0 },
  });
  values.forEach((value, i) => {
    trace.push({
      codeLine: 4,
      actionVi: `Đọc a[${i}] = ${value}`,
      explanationVi: `Địa chỉ ô thứ ${i} được tính trực tiếp, không cần duyệt các ô trước đó.`,
      variables: vars([
        ["i", i],
        ["a[i]", value],
      ]),
      arrays: [array("a", makeCells(values, (cell) => (cell === i ? "compare" : "default")))],
      structures: [linearStructure("array", "a", values, (cell) => (cell === i ? "compare" : "default"))],
      events: [event("read", "read", `a[${i}]`, `Đọc a[${i}] = ${value}.`)],
      metrics: { truyCap: i + 1 },
    });
  });
  const previous = values[index];
  values[index] = next;
  trace.push({
    codeLine: 2,
    actionVi: `Ghi a[${index}] = ${next}`,
    explanationVi: `Ghi đè ô ${index} từ ${previous} thành ${next}; các ô khác giữ nguyên.`,
    variables: vars([
      ["i", index],
      ["value", next],
    ]),
    arrays: [array("a", makeCells(values, (cell) => (cell === index ? "active" : "default")))],
    structures: [linearStructure("array", "a", values, (cell) => (cell === index ? "active" : "default"))],
    events: [event("write", "update", `a[${index}]`, `Ghi ${next} vào a[${index}].`)],
    metrics: { truyCap: values.length + 1 },
  });
  return trace.frames;
}

/* ------------------------------------------------------------------ */
/* Stack                                                               */
/* ------------------------------------------------------------------ */

const STACK_CODE = `void push(vector<int>& s, int x) {
  s.push_back(x);
}
int pop(vector<int>& s) {
  int x = s.back();
  s.pop_back();
  return x;
}`;

function buildStack(input: string): readonly TraceFrame[] {
  const values = validateInts(input, {
    fieldVi: "dãy số",
    min: -99,
    max: 999,
    minLength: 1,
    maxLength: 16,
  });
  const trace = new TraceBuilder();
  const stack: number[] = [];
  trace.push({
    codeLine: 1,
    actionVi: "Ngăn xếp rỗng",
    explanationVi: "Ngăn xếp theo nguyên tắc LIFO: phần tử vào sau cùng được lấy ra trước tiên.",
    structures: [linearStructure("stack", "stack", [], () => "default")],
    events: [event("init", "build", "stack", "Tạo ngăn xếp rỗng.")],
    metrics: { kichThuoc: 0 },
  });
  for (const value of values) {
    stack.push(value);
    trace.push({
      codeLine: 2,
      actionVi: `Push ${value}`,
      explanationVi: `Đưa ${value} vào đỉnh ngăn xếp; thao tác O(1).`,
      variables: vars([
        ["x", value],
        ["top", stack.length - 1],
      ]),
      structures: [
        linearStructure("stack", "stack", stack, (index) =>
          index === stack.length - 1 ? "active" : "default",
        ),
      ],
      events: [event("push", "push", "stack", `Push ${value}.`)],
      metrics: { kichThuoc: stack.length },
    });
  }
  while (stack.length > 0) {
    const value = stack.pop() ?? 0;
    trace.push({
      codeLine: 5,
      actionVi: `Pop ${value}`,
      explanationVi: `Lấy ${value} từ đỉnh; các phần tử bên dưới không bị xáo trộn.`,
      variables: vars([
        ["x", value],
        ["top", stack.length - 1],
      ]),
      structures: [
        linearStructure("stack", "stack", stack, (index) =>
          index === stack.length - 1 ? "compare" : "default",
        ),
      ],
      events: [event("pop", "pop", "stack", `Pop ${value}.`)],
      metrics: { kichThuoc: stack.length },
    });
  }
  return trace.frames;
}

/* ------------------------------------------------------------------ */
/* Queue                                                               */
/* ------------------------------------------------------------------ */

const QUEUE_CODE = `void enqueue(queue<int>& q, int x) {
  q.push(x);
}
int dequeue(queue<int>& q) {
  int x = q.front();
  q.pop();
  return x;
}`;

function buildQueue(input: string): readonly TraceFrame[] {
  const values = validateInts(input, {
    fieldVi: "dãy số",
    min: -99,
    max: 999,
    minLength: 1,
    maxLength: 16,
  });
  const trace = new TraceBuilder();
  const queue: number[] = [];
  trace.push({
    codeLine: 1,
    actionVi: "Hàng đợi rỗng",
    explanationVi: "Hàng đợi theo nguyên tắc FIFO: phần tử vào trước được lấy ra trước.",
    structures: [linearStructure("queue", "queue", [])],
    events: [event("init", "build", "queue", "Tạo hàng đợi rỗng.")],
    metrics: { kichThuoc: 0 },
  });
  for (const value of values) {
    queue.push(value);
    trace.push({
      codeLine: 2,
      actionVi: `Enqueue ${value}`,
      explanationVi: `${value} vào cuối hàng đợi; đầu hàng vẫn là ${queue[0]}.`,
      variables: vars([
        ["x", value],
        ["front", queue[0] ?? "—"],
        ["back", value],
      ]),
      structures: [
        linearStructure("queue", "queue", queue, (index) =>
          index === queue.length - 1 ? "queued" : index === 0 ? "active" : "default",
        ),
      ],
      events: [event("push", "enqueue", "queue", `Enqueue ${value}.`)],
      metrics: { kichThuoc: queue.length },
    });
  }
  while (queue.length > 0) {
    const value = queue.shift() ?? 0;
    trace.push({
      codeLine: 5,
      actionVi: `Dequeue ${value}`,
      explanationVi: `Lấy ${value} từ đầu hàng; hàng đợi còn ${queue.length} phần tử.`,
      variables: vars([["x", value]]),
      structures: [
        linearStructure("queue", "queue", queue, (index) => (index === 0 ? "compare" : "default")),
      ],
      events: [event("pop", "dequeue", "queue", `Dequeue ${value}.`)],
      metrics: { kichThuoc: queue.length },
    });
  }
  return trace.frames;
}

/* ------------------------------------------------------------------ */
/* Deque                                                               */
/* ------------------------------------------------------------------ */

const DEQUE_CODE = `void pushFront(deque<int>& d, int x) { d.push_front(x); }
void pushBack(deque<int>& d, int x) { d.push_back(x); }
int popFront(deque<int>& d) { int x = d.front(); d.pop_front(); return x; }
int popBack(deque<int>& d) { int x = d.back(); d.pop_back(); return x; }`;

function buildDeque(input: string): readonly TraceFrame[] {
  const values = validateInts(input, {
    fieldVi: "dãy số",
    min: -99,
    max: 999,
    minLength: 2,
    maxLength: 16,
  });
  const trace = new TraceBuilder();
  const deque: number[] = [];
  trace.push({
    codeLine: 1,
    actionVi: "Deque rỗng",
    explanationVi: "Deque cho phép chèn/xóa ở cả hai đầu, mỗi thao tác O(1).",
    structures: [linearStructure("deque", "deque", [])],
    events: [event("init", "build", "deque", "Tạo deque rỗng.")],
    metrics: { kichThuoc: 0 },
  });
  values.forEach((value, index) => {
    const front = index % 2 === 0;
    if (front) deque.unshift(value);
    else deque.push(value);
    trace.push({
      codeLine: front ? 1 : 2,
      actionVi: `${front ? "PushFront" : "PushBack"} ${value}`,
      explanationVi: `${value} được đưa vào ${front ? "đầu" : "cuối"} deque; thứ tự hiện tại: ${deque.join(", ")}.`,
      variables: vars([
        ["x", value],
        ["front", deque[0] ?? "—"],
        ["back", deque[deque.length - 1] ?? "—"],
      ]),
      structures: [
        linearStructure("deque", "deque", deque, (cell) =>
          cell === 0 || cell === deque.length - 1 ? "active" : "default",
        ),
      ],
      events: [event("push", front ? "push-front" : "push-back", "deque", `Thêm ${value} vào ${front ? "đầu" : "cuối"}.`)],
      metrics: { kichThuoc: deque.length },
    });
  });
  while (deque.length > 0) {
    const front = deque.length % 2 === 1;
    const value = front ? deque.shift() : deque.pop();
    trace.push({
      codeLine: front ? 3 : 4,
      actionVi: `${front ? "PopFront" : "PopBack"} ${value}`,
      explanationVi: `Lấy ${value} từ ${front ? "đầu" : "cuối"}; còn ${deque.length} phần tử.`,
      variables: vars([["x", value ?? "—"]]),
      structures: [
        linearStructure("deque", "deque", deque, (cell) =>
          cell === 0 || cell === deque.length - 1 ? "compare" : "default",
        ),
      ],
      events: [event("pop", front ? "pop-front" : "pop-back", "deque", `Lấy ${value} từ ${front ? "đầu" : "cuối"}.`)],
      metrics: { kichThuoc: deque.length },
    });
  }
  return trace.frames;
}

/* ------------------------------------------------------------------ */
/* Linked list                                                         */
/* ------------------------------------------------------------------ */

const LINKED_LIST_CODE = `struct Node { int value; Node* next; };
void append(Node*& head, int value) {
  if (!head) { head = new Node{value, nullptr}; return; }
  Node* cur = head;
  while (cur->next) cur = cur->next;
  cur->next = new Node{value, nullptr};
}
void insertHead(Node*& head, int value) {
  head = new Node{value, head};
}`;

function buildLinkedList(input: string): readonly TraceFrame[] {
  const values = validateInts(input, {
    fieldVi: "dãy số",
    min: -99,
    max: 999,
    minLength: 1,
    maxLength: 12,
  });
  const trace = new TraceBuilder();
  const nodes: { id: string; value: number }[] = [];
  const structure = (activeId: string | null): TraceStructure => ({
    id: "linked",
    label: "linked list",
    layout: "linear",
    nodes: nodes.map((node, index) => ({
      id: node.id,
      label: index === 0 ? "head" : String(index),
      value: String(node.value),
      state: node.id === activeId ? "active" : index === nodes.length - 1 ? "sorted" : "default",
    })),
    edges: nodes.slice(1).map((_, index) => ({
      from: nodes[index]?.id ?? "",
      to: nodes[index + 1]?.id ?? "",
      state: nodes[index]?.id === activeId ? "active" : "default",
    })),
  });
  trace.push({
    codeLine: 1,
    actionVi: "Danh sách rỗng",
    explanationVi: "Mỗi nút lưu giá trị và con trỏ tới nút kế; chèn đầu danh sách là O(1).",
    structures: [structure(null)],
    events: [event("init", "build", "head", "Tạo danh sách liên kết rỗng.")],
    metrics: { soNut: 0 },
  });
  for (const value of values) {
    nodes.push({ id: `node-${nodes.length}`, value });
    trace.push({
      codeLine: nodes.length === 1 ? 3 : 7,
      actionVi: `Append ${value}`,
      explanationVi:
        nodes.length === 1
          ? "Danh sách đang rỗng nên head trỏ thẳng vào nút mới."
          : "Đi đến cuối danh sách rồi nối nút mới vào sau cùng.",
      variables: vars([
        ["value", value],
        ["size", nodes.length],
      ]),
      structures: [structure(nodes[nodes.length - 1]?.id ?? null)],
      events: [event("link", "append", `node-${nodes.length - 1}`, `Nối nút ${value} vào cuối.`)],
      metrics: { soNut: nodes.length },
    });
  }
  nodes.unshift({ id: `node-${nodes.length}-head`, value: 99 });
  trace.push({
    codeLine: 10,
    actionVi: "InsertHead 99",
    explanationVi: "Tạo nút 99 trỏ tới head cũ rồi cập nhật head — không cần duyệt danh sách.",
    variables: vars([
      ["value", 99],
      ["head", 99],
    ]),
    structures: [structure(nodes[0]?.id ?? null)],
    events: [event("link", "insert-head", "head", "Chèn 99 vào đầu danh sách.")],
    metrics: { soNut: nodes.length },
  });
  return trace.frames;
}

/* ------------------------------------------------------------------ */
/* Binary tree                                                         */
/* ------------------------------------------------------------------ */

const BINARY_TREE_CODE = `struct Node { int value; Node* left; Node* right; };
void visit(Node* root, vector<int>& out) {
  if (!root) return;
  out.push_back(root->value);
  visit(root->left, out);
  visit(root->right, out);
}`;

function buildBinaryTree(input: string): readonly TraceFrame[] {
  const values = validateInts(input, {
    fieldVi: "danh sách cấp độ (-1 là rỗng)",
    min: -1,
    max: 999,
    minLength: 1,
    maxLength: 15,
  });
  if ((values[0] ?? -1) === -1) throw new VisualizationInputError("Gốc cây không được rỗng.");
  const trace = new TraceBuilder();
  const nodes = values.map((value, index) => ({
    id: `n${index}`,
    label: String(index),
    value: String(value),
    state: (value === -1 ? "discarded" : "default") as CellState,
  }));
  const edges: TraceStructureEdge[] = [];
  values.forEach((value, index) => {
    if (value === -1) return;
    [2 * index + 1, 2 * index + 2].forEach((child) => {
      if (child < values.length && (values[child] ?? -1) !== -1) {
        edges.push({ from: `n${index}`, to: `n${child}`, state: "default" });
      }
    });
  });
  const activeTree = (activeId: string | null): TraceStructure => ({
    id: "binary-tree",
    label: "binary tree",
    layout: "tree",
    nodes: nodes.map((node) => ({ ...node, state: node.id === activeId ? "active" : node.state })),
    edges: edges.map((edge) => ({
      ...edge,
      state: edge.from === activeId ? "active" : edge.state,
    })),
  });
  trace.push({
    codeLine: 1,
    actionVi: "Dựng cây nhị phân",
    explanationVi: "Giá trị được xếp theo thứ tự level-order; -1 đánh dấu con rỗng.",
    structures: [activeTree(null)],
    events: [event("init", "build", "root", `Dựng cây với ${values.filter((v) => v !== -1).length} nút.`)],
    metrics: { soNut: values.filter((v) => v !== -1).length },
  });
  const queue: number[] = [0];
  while (queue.length > 0) {
    const index = queue.shift() ?? 0;
    const value = values[index] ?? -1;
    trace.push({
      codeLine: 3,
      actionVi: `Thăm nút ${index}`,
      explanationVi: value === -1 ? "Nút rỗng, bỏ qua." : `Giá trị nút ${index} là ${value}.`,
      variables: vars([
        ["index", index],
        ["value", value === -1 ? "—" : value],
      ]),
      structures: [activeTree(`n${index}`)],
      events: [event("visit", "traverse", `n${index}`, `Thăm nút ${index}.`)],
      metrics: { soNut: values.filter((v) => v !== -1).length },
    });
    [2 * index + 1, 2 * index + 2].forEach((child) => {
      if (child < values.length && (values[child] ?? -1) !== -1) queue.push(child);
    });
  }
  return trace.frames;
}

/* ------------------------------------------------------------------ */
/* BST                                                                 */
/* ------------------------------------------------------------------ */

const BST_CODE = `struct Node { int value; Node* left; Node* right; };
void insert(Node*& root, int x) {
  if (!root) { root = new Node{x, nullptr, nullptr}; return; }
  if (x < root->value) insert(root->left, x);
  else if (x > root->value) insert(root->right, x);
}
bool find(Node* root, int x) {
  if (!root) return false;
  if (x == root->value) return true;
  return x < root->value ? find(root->left, x) : find(root->right, x);
}`;

interface BstNode {
  id: string;
  value: number;
  left: string | null;
  right: string | null;
}

function buildBst(input: string): readonly TraceFrame[] {
  const values = validateInts(input, {
    fieldVi: "dãy số",
    min: -99,
    max: 999,
    minLength: 1,
    maxLength: 12,
  });
  const trace = new TraceBuilder();
  const nodes: BstNode[] = [];
  const structure = (activeId: string | null): TraceStructure => {
    const edges: TraceStructureEdge[] = [];
    for (const node of nodes) {
      if (node.left) edges.push({ from: node.id, to: node.left, state: node.id === activeId ? "active" : "default" });
      if (node.right) edges.push({ from: node.id, to: node.right, state: node.id === activeId ? "active" : "default" });
    }
    return {
      id: "bst",
      label: "binary search tree",
      layout: "tree",
      nodes: nodes.map((node) => ({
        id: node.id,
        label: String(node.value),
        value: String(node.value),
        state: node.id === activeId ? "active" : "default",
      })),
      edges,
    };
  };
  trace.push({
    codeLine: 1,
    actionVi: "BST rỗng",
    explanationVi: "Với mỗi nút: giá trị nhỏ hơn nằm bên trái, lớn hơn nằm bên phải.",
    structures: [structure(null)],
    events: [event("init", "build", "root", "Tạo BST rỗng.")],
    metrics: { soNut: 0 },
  });
  for (const value of values) {
    let current: string | null = nodes[0]?.id ?? null;
    let parent: string | null = null;
    let direction: "root" | "left" | "right" = "root";
    while (current !== null) {
      const node = nodes.find((item) => item.id === current);
      if (!node) break;
      if (value === node.value) break;
      direction = value < node.value ? "left" : "right";
      parent = node.id;
      current = direction === "left" ? node.left : node.right;
    }
    const duplicated = nodes.some((node) => node.value === value);
    if (!duplicated) {
      const created: BstNode = { id: `n${nodes.length}`, value, left: null, right: null };
      if (parent === null) {
        nodes.push(created);
      } else {
        const target = nodes.find((node) => node.id === parent);
        if (target) {
          if (direction === "left") target.left = created.id;
          else target.right = created.id;
        }
        nodes.push(created);
      }
    }
    trace.push({
      codeLine: duplicated ? 5 : 3,
      actionVi: duplicated ? `Bỏ qua ${value} (trùng)` : `Chèn ${value}`,
      explanationVi:
        parent === null
          ? `${value} trở thành gốc cây.`
          : `So sánh ${value} với nút ${nodes.find((node) => node.id === parent)?.value}: đi ${direction}.`,
      variables: vars([
        ["x", value],
        ["parent", nodes.find((node) => node.id === parent)?.value ?? "—"],
      ]),
      structures: [structure(nodes[nodes.length - 1]?.id ?? null)],
      events: [
        event(
          duplicated ? "mark" : "link",
          "insert",
          parent ?? "root",
          duplicated ? `Giá trị ${value} đã tồn tại.` : `Chèn ${value} vào ${direction}.`,
        ),
      ],
      metrics: { soNut: nodes.length },
    });
  }
  const target = values[values.length - 1] ?? 0;
  let cursor: string | null = nodes[0]?.id ?? null;
  while (cursor !== null) {
    const node = nodes.find((item) => item.id === cursor);
    if (!node) break;
    trace.push({
      codeLine: 8,
      actionVi: `Tìm ${target} tại ${node.value}`,
      explanationVi:
        node.value === target
          ? "Khớp giá trị cần tìm."
          : `${target} ${target < node.value ? "<" : ">"} ${node.value} nên đi ${target < node.value ? "trái" : "phải"}.`,
      variables: vars([
        ["x", target],
        ["node", node.value],
      ]),
      structures: [structure(node.id)],
      events: [event("compare", "search", node.id, `So sánh ${target} với ${node.value}.`)],
      metrics: { soNut: nodes.length },
    });
    if (node.value === target) break;
    cursor = target < node.value ? node.left : node.right;
    if (cursor === null && node.value !== target) break;
  }
  return trace.frames;
}

/* ------------------------------------------------------------------ */
/* Heap                                                                */
/* ------------------------------------------------------------------ */

const HEAP_CODE = `void siftUp(vector<int>& h, int i) {
  while (i > 0) {
    int p = (i - 1) / 2;
    if (h[p] <= h[i]) break;
    swap(h[p], h[i]); i = p;
  }
}
int extractMin(vector<int>& h) {
  int ans = h[0];
  h[0] = h.back(); h.pop_back();
  int i = 0;
  while (2 * i + 1 < (int)h.size()) {
    int c = 2 * i + 1;
    if (c + 1 < (int)h.size() && h[c + 1] < h[c]) ++c;
    if (h[i] <= h[c]) break;
    swap(h[i], h[c]); i = c;
  }
  return ans;
}`;

function buildHeap(input: string): readonly TraceFrame[] {
  const values = validateInts(input, {
    fieldVi: "dãy số",
    min: -99,
    max: 999,
    minLength: 1,
    maxLength: 12,
  });
  const trace = new TraceBuilder();
  const heap: number[] = [];
  const structure = (active: number | null): TraceStructure => ({
    id: "heap",
    label: "min-heap",
    layout: "tree",
    nodes: heap.map((value, index) => ({
      id: `h${index}`,
      label: String(index),
      value: String(value),
      state: index === 0 ? "pivot" : index === active ? "active" : "default",
    })),
    edges: heap.slice(1).map((_, index) => ({
      from: `h${Math.floor(index / 2)}`,
      to: `h${index + 1}`,
      state: index + 1 === active ? "active" : "default",
    })),
  });
  trace.push({
    codeLine: 1,
    actionVi: "Heap rỗng",
    explanationVi: "Min-heap lưu phần tử nhỏ nhất tại gốc; con của i là 2i+1 và 2i+2.",
    structures: [structure(null)],
    events: [event("init", "build", "root", "Tạo min-heap rỗng.")],
    metrics: { soNut: 0 },
  });
  for (const value of values) {
    heap.push(value);
    let i = heap.length - 1;
    while (i > 0) {
      const parent = Math.floor((i - 1) / 2);
      if ((heap[parent] ?? 0) <= (heap[i] ?? 0)) break;
      [heap[parent], heap[i]] = [heap[i] ?? 0, heap[parent] ?? 0];
      i = parent;
    }
    trace.push({
      codeLine: 5,
      actionVi: `Insert ${value}, sift-up tới ${i}`,
      explanationVi: `Sau khi chèn, phần tử nhỏ hơn cha liên tục đổi chỗ lên trên cho đến khi tính chất heap được khôi phục.`,
      variables: vars([
        ["x", value],
        ["i", i],
        ["root", heap[0] ?? "—"],
      ]),
      structures: [structure(i)],
      events: [event("swap", "insert", `h${i}`, `Chèn ${value} và sift-up tới chỉ số ${i}.`)],
      metrics: { soNut: heap.length },
    });
  }
  const minimum = heap[0] ?? 0;
  const last = heap.pop() ?? 0;
  if (heap.length > 0) heap[0] = last;
  let i = 0;
  while (2 * i + 1 < heap.length) {
    let child = 2 * i + 1;
    if (child + 1 < heap.length && (heap[child + 1] ?? 0) < (heap[child] ?? 0)) child += 1;
    if ((heap[i] ?? 0) <= (heap[child] ?? 0)) break;
    [heap[i], heap[child]] = [heap[child] ?? 0, heap[i] ?? 0];
    i = child;
  }
  trace.push({
    codeLine: 9,
    actionVi: `ExtractMin = ${minimum}`,
    explanationVi: `Thay gốc bằng nút cuối rồi sift-down; dừng lại tại chỉ số ${i}.`,
    variables: vars([
      ["min", minimum],
      ["i", i],
    ]),
    structures: [structure(i)],
    events: [event("pop", "extract-min", "root", `Lấy phần tử nhỏ nhất ${minimum}.`)],
    metrics: { soNut: heap.length },
  });
  return trace.frames;
}

/* ------------------------------------------------------------------ */
/* Trie                                                                */
/* ------------------------------------------------------------------ */

const TRIE_CODE = `struct TrieNode {
  array<int, 26> next{};
  bool terminal = false;
};
void insert(vector<TrieNode>& trie, const string& word) {
  int u = 0;
  for (char ch : word) {
    int c = ch - 'a';
    if (trie[u].next[c] == 0) {
      trie[u].next[c] = (int)trie.size();
      trie.push_back({});
    }
    u = trie[u].next[c];
  }
  trie[u].terminal = true;
}`;

interface TrieNodeState {
  id: string;
  path: string;
  children: Map<string, string>;
  terminal: boolean;
}

function buildTrie(input: string): readonly TraceFrame[] {
  const words = input
    .split(/[,\s]+/)
    .map((word) => word.trim().toLowerCase())
    .filter((word) => word.length > 0);
  if (words.length === 0) throw new VisualizationInputError("Cần nhập ít nhất một từ.");
  if (words.some((word) => /[^a-z]/.test(word))) {
    throw new VisualizationInputError("Trie mẫu này chỉ nhận chữ cái a-z, phân cách bằng dấu phẩy.");
  }
  const trace = new TraceBuilder();
  const trie: TrieNodeState[] = [{ id: "t0", path: "", children: new Map(), terminal: false }];
  const structure = (activeId: string | null): TraceStructure => ({
    id: "trie",
    label: "trie",
    layout: "tree",
    nodes: trie.map((node) => ({
      id: node.id,
      label: node.path === "" ? "root" : node.path.slice(-1),
      value: node.path === "" ? "∅" : node.path,
      state: node.terminal ? "found" : node.id === activeId ? "active" : "default",
    })),
    edges: trie.flatMap((node) =>
      Array.from(node.children.values()).map((child) => ({
        from: node.id,
        to: child,
        state: child === activeId ? ("active" as const) : ("default" as const),
      })),
    ),
  });
  trace.push({
    codeLine: 1,
    actionVi: "Trie rỗng",
    explanationVi: "Mỗi cạnh là một ký tự; các từ có cùng tiền tố dùng chung đường đi.",
    structures: [structure(null)],
    events: [event("init", "build", "root", "Tạo gốc trie.")],
    metrics: { soTu: 0 },
  });
  words.forEach((word, wordIndex) => {
    let current: TrieNodeState | undefined = trie[0];
    if (!current) return;
    for (const letter of word) {
      const existing: string | undefined = current.children.get(letter);
      let childId: string | undefined = existing;
      if (!childId) {
        childId = `t${trie.length}`;
        current.children.set(letter, childId);
        trie.push({ id: childId, path: `${current.path}${letter}`, children: new Map(), terminal: false });
      }
      current = trie.find((node) => node.id === childId) ?? current;
      trace.push({
        codeLine: existing ? 11 : 8,
        actionVi: `Duyệt '${letter}' của "${word}"`,
        explanationVi: existing
          ? `Cạnh '${letter}' đã tồn tại, đi tiếp mà không tạo nút mới.`
          : `Tạo nút mới cho tiền tố "${current.path}".`,
        variables: vars([
          ["word", word],
          ["prefix", current.path],
          ["nodes", trie.length],
        ]),
        structures: [structure(current.id)],
        events: [
          event(existing ? "read" : "link", "insert", current.id, `${existing ? "Dùng lại" : "Tạo"} nút "${current.path}".`),
        ],
        metrics: { soTu: wordIndex + 1 },
      });
    }
    current.terminal = true;
    trace.push({
      codeLine: 13,
      actionVi: `Đánh dấu "${word}"`,
      explanationVi: `terminal = true tại tiền tố "${current.path}"; từ đã được lưu trong trie.`,
      variables: vars([["word", word]]),
      structures: [structure(current.id)],
      events: [event("mark", "insert", current.id, `Đánh dấu từ "${word}".`)],
      metrics: { soTu: wordIndex + 1 },
    });
  });
  return trace.frames;
}

/* ------------------------------------------------------------------ */
/* Segment tree                                                        */
/* ------------------------------------------------------------------ */

const SEGMENT_TREE_CODE = `void build(vector<int>& st, const vector<int>& a, int id, int l, int r) {
  if (l == r) { st[id] = a[l]; return; }
  int mid = (l + r) / 2;
  build(st, a, id * 2, l, mid);
  build(st, a, id * 2 + 1, mid + 1, r);
  st[id] = st[id * 2] + st[id * 2 + 1];
}
int query(const vector<int>& st, int id, int l, int r, int ql, int qr) {
  if (qr < l || r < ql) return 0;
  if (ql <= l && r <= qr) return st[id];
  int mid = (l + r) / 2;
  return query(st, id * 2, l, mid, ql, qr)
       + query(st, id * 2 + 1, mid + 1, r, ql, qr);
}`;

function buildSegmentTree(input: string): readonly TraceFrame[] {
  const parts = splitSections(input, 2, "Định dạng: dãy số | l r, ví dụ 1 2 3 4 | 1 3.");
  const values = validateInts(parts[0] ?? "", {
    fieldVi: "dãy số",
    min: -99,
    max: 999,
    minLength: 1,
    maxLength: 12,
  });
  const range = parseNumbers(parts[1] ?? "", "khoảng truy vấn");
  const ql = range[0];
  const qr = range[1];
  if (ql === undefined || qr === undefined || ql < 0 || qr < ql || qr >= values.length) {
    throw new VisualizationInputError(`Cần khoảng 0 ≤ l ≤ r ≤ ${values.length - 1}.`);
  }
  const trace = new TraceBuilder();
  const tree = new Map<number, number>();
  const structure = (activeId: number | null): TraceStructure => {
    const ids = Array.from(tree.keys()).sort((a, b) => a - b);
    return {
      id: "segment",
      label: "segment tree",
      layout: "tree",
      nodes: ids.map((id) => ({
        id: `s${id}`,
        label: `s${id}`,
        value: String(tree.get(id) ?? 0),
        state: id === activeId ? "active" : "default",
      })),
      edges: ids
        .filter((id) => id > 1)
        .map((id) => ({
          from: `s${Math.floor(id / 2)}`,
          to: `s${id}`,
          state: id === activeId ? "active" : "default",
        })),
    };
  };
  trace.push({
    codeLine: 1,
    actionVi: "Khởi tạo cây đoạn",
    explanationVi: "Mỗi nút lưu tổng của một đoạn; con trái và con phải chia đôi đoạn cha.",
    structures: [structure(null)],
    arrays: [array("a", makeCells(values))],
    events: [event("init", "build", "root", "Bắt đầu xây cây đoạn.")],
    metrics: { soNut: 0 },
  });
  const build = (id: number, l: number, r: number): void => {
    if (l === r) {
      tree.set(id, values[l] ?? 0);
      trace.push({
        codeLine: 2,
        actionVi: `Lá s${id} = a[${l}]`,
        explanationVi: `Đoạn [${l}, ${l}] chỉ có một phần tử nên tổng bằng ${values[l]}.`,
        variables: vars([
          ["id", id],
          ["l", l],
          ["r", r],
        ]),
        structures: [structure(id)],
        events: [event("write", "build", `s${id}`, `Lưu a[${l}] vào nút s${id}.`)],
        metrics: { soNut: tree.size },
      });
      return;
    }
    const mid = Math.floor((l + r) / 2);
    build(id * 2, l, mid);
    build(id * 2 + 1, mid + 1, r);
    tree.set(id, (tree.get(id * 2) ?? 0) + (tree.get(id * 2 + 1) ?? 0));
    trace.push({
      codeLine: 6,
      actionVi: `Gộp s${id} = ${tree.get(id)}`,
      explanationVi: `Tổng đoạn [${l}, ${r}] = s${id * 2} + s${id * 2 + 1}.`,
      variables: vars([
        ["id", id],
        ["mid", mid],
      ]),
      structures: [structure(id)],
      events: [event("write", "build", `s${id}`, `Gộp hai con thành ${tree.get(id)}.`)],
      metrics: { soNut: tree.size },
    });
  };
  build(1, 0, values.length - 1);
  const query = (id: number, l: number, r: number): number => {
    if (qr < l || r < ql) return 0;
    if (ql <= l && r <= qr) {
      trace.push({
        codeLine: 10,
        actionVi: `Lấy trọn s${id}`,
        explanationVi: `Đoạn [${l}, ${r}] nằm hoàn toàn trong [${ql}, ${qr}], trả ${tree.get(id)}.`,
        variables: vars([
          ["id", id],
          ["sum", tree.get(id) ?? 0],
        ]),
        structures: [structure(id)],
        events: [event("query", "query", `s${id}`, `Lấy trọn tổng ${tree.get(id)}.`)],
        metrics: { soNut: tree.size },
      });
      return tree.get(id) ?? 0;
    }
    const mid = Math.floor((l + r) / 2);
    trace.push({
      codeLine: 12,
      actionVi: `Tách đoạn [${l}, ${r}]`,
      explanationVi: `Truy vấn [${ql}, ${qr}] cắt đoạn này, đi tiếp cả hai nhánh con.`,
      variables: vars([
        ["id", id],
        ["mid", mid],
      ]),
      structures: [structure(id)],
      events: [event("branch", "query", `s${id}`, `Tách tại mid = ${mid}.`)],
      metrics: { soNut: tree.size },
    });
    return (
      query(id * 2, l, mid) +
      query(id * 2 + 1, mid + 1, r)
    );
  };
  const answer = query(1, 0, values.length - 1);
  trace.push({
    codeLine: 14,
    actionVi: `Tổng [${ql}, ${qr}] = ${answer}`,
    explanationVi: `Truy vấn chỉ đi qua O(log n) nút thay vì cộng tuần tự ${qr - ql + 1} phần tử.`,
    variables: vars([["answer", answer]]),
    structures: [structure(null)],
    events: [event("result", "query", "root", `Tổng đoạn là ${answer}.`)],
    metrics: { soNut: tree.size },
  });
  return trace.frames;
}

/* ------------------------------------------------------------------ */
/* DSU                                                                 */
/* ------------------------------------------------------------------ */

const DSU_CODE = `struct DSU {
  vector<int> parent, sz;
  DSU(int n) : parent(n), sz(n, 1) { iota(parent.begin(), parent.end(), 0); }
  int find(int x) { return parent[x] == x ? x : parent[x] = find(parent[x]); }
  bool unite(int a, int b) {
    a = find(a); b = find(b);
    if (a == b) return false;
    if (sz[a] < sz[b]) swap(a, b);
    parent[b] = a; sz[a] += sz[b];
    return true;
  }
};`;

function buildDsu(input: string): readonly TraceFrame[] {
  const parts = splitSections(input, 2, "Định dạng: n | u v  u v ..., ví dụ 6 | 0 1  1 2  4 5.");
  const n = Number((parts[0] ?? "").match(/-?\d+/g)?.[0]);
  if (!Number.isInteger(n) || n < 2 || n > 12) {
    throw new VisualizationInputError("Số đỉnh n phải trong khoảng 2..12.");
  }
  const numbers = parseNumbers(parts[1] ?? "", "danh sách cặp union");
  if (numbers.length % 2 !== 0) throw new VisualizationInputError("Cần từng cặp u v cho mỗi lệnh union.");
  const pairs: [number, number][] = [];
  for (let i = 0; i < numbers.length; i += 2) {
    const u = numbers[i] ?? -1;
    const v = numbers[i + 1] ?? -1;
    if (u < 0 || u >= n || v < 0 || v >= n) {
      throw new VisualizationInputError(`Cặp (${u}, ${v}) có đỉnh ngoài 0..${n - 1}.`);
    }
    pairs.push([u, v]);
  }
  const parent = Array.from({ length: n }, (_, index) => index);
  const size = Array.from({ length: n }, () => 1);
  const trace = new TraceBuilder();
  const find = (x: number): number => {
    if (parent[x] === x) return x;
    parent[x] = find(parent[x] ?? 0);
    return parent[x] ?? 0;
  };
  const groups = (): TraceStructureGroup[] => {
    const map = new Map<number, number[]>();
    for (let i = 0; i < n; i += 1) {
      const root = find(i);
      map.set(root, [...(map.get(root) ?? []), i]);
    }
    return Array.from(map.entries()).map(([root, members]) => ({
      label: `gốc ${root} (${members.length})`,
      memberIds: members.map((member) => `d${member}`),
    }));
  };
  const structure = (active: number | null): TraceStructure =>
    groupStructure(
      "dsu",
      "disjoint sets",
      parent.map((root, index) => ({
        id: `d${index}`,
        label: String(index),
        value: `parent=${root}`,
        state: index === active ? "active" : find(index) === index ? "pivot" : "default",
      })),
      groups(),
    );
  trace.push({
    codeLine: 3,
    actionVi: "Khởi tạo DSU",
    explanationVi: "Ban đầu mỗi đỉnh là một tập riêng, parent[i] = i và kích thước bằng 1.",
    structures: [structure(null)],
    variables: vars([["n", n]]),
    events: [event("init", "build", "all", `Tạo ${n} tập rời rạc.`)],
    metrics: { soThanhPhan: n },
  });
  for (const [u, v] of pairs) {
    const before = find(u);
    const other = find(v);
    trace.push({
      codeLine: 6,
      actionVi: `Find(${u}) = ${before}, Find(${v}) = ${other}`,
      explanationVi:
        before === other
          ? "Hai đỉnh đã cùng tập, union sẽ bỏ qua."
          : `Hai gốc khác nhau; gắn gốc nhỏ hơn vào gốc lớn hơn.`,
      variables: vars([
        ["u", u],
        ["v", v],
        ["root(u)", before],
        ["root(v)", other],
      ]),
      structures: [structure(u)],
      events: [event("read", "find", `d${u}`, `Find(${u}) = ${before}.`)],
      metrics: { soThanhPhan: groups().length },
    });
    if (before !== other) {
      let big = before;
      let small = other;
      if ((size[big] ?? 1) < (size[small] ?? 1)) [big, small] = [small, big];
      parent[small] = big;
      size[big] = (size[big] ?? 1) + (size[small] ?? 1);
      trace.push({
        codeLine: 9,
        actionVi: `Union(${u}, ${v})`,
        explanationVi: `parent[${small}] = ${big}; union theo kích thước giữ chiều cao cây gần O(log n).`,
        variables: vars([
          ["big", big],
          ["small", small],
          ["size", size[big] ?? 1],
        ]),
        structures: [structure(big)],
        events: [event("link", "union", `d${small}`, `Gắn ${small} vào gốc ${big}.`)],
        metrics: { soThanhPhan: groups().length },
      });
    }
  }
  for (let i = 0; i < n; i += 1) {
    trace.push({
      codeLine: 4,
      actionVi: `Find(${i}) = ${find(i)}`,
      explanationVi: `${i} thuộc tập có gốc ${find(i)}; đường nén con trỏ giúp các lần sau nhanh hơn.`,
      variables: vars([
        ["x", i],
        ["root", find(i)],
        ["parent", parent[i] ?? 0],
      ]),
      structures: [structure(i)],
      events: [event("query", "find", `d${i}`, `Find(${i}) = ${find(i)}.`)],
      metrics: { soThanhPhan: groups().length },
    });
  }
  return trace.frames;
}

/* ------------------------------------------------------------------ */
/* Registry                                                            */
/* ------------------------------------------------------------------ */

const STRUCTURE_TAGS = ["cấu trúc dữ liệu", "thao tác", "trực quan"] as const;

const STRUCTURE_VISUALIZER_BASE: readonly VisualizerDefinition[] = [
  {
    id: "array",
    titleVi: "Mảng",
    category: "Cấu trúc dữ liệu",
    descriptionVi: "Truy cập ngẫu nhiên O(1) và ghi đè một ô; nền tảng của hầu hết cấu trúc khác.",
    defaultInput: "5 1 4 2 8 | 2 9",
    inputHintVi: "dãy số | chỉ số giá trị mới, ví dụ 5 1 4 | 1 9.",
    complexityVi: "Truy cập O(1), ghi O(1), bộ nhớ O(n).",
    code: ARRAY_CODE,
    build: buildArray,
    inputKind: "custom",
    presets: [
      { labelVi: "Mảng nhỏ", input: "5 1 4 2 8 | 2 9" },
      { labelVi: "Mảng tăng", input: "1 2 3 4 5 | 4 0" },
    ],
    tags: [...STRUCTURE_TAGS, "mảng"],
  },
  {
    id: "stack",
    titleVi: "Ngăn xếp",
    category: "Cấu trúc dữ liệu",
    descriptionVi: "LIFO đúng nghĩa đen bằng một dãy các nút, kèm thứ tự push/pop.",
    defaultInput: "4 7 2 9",
    inputHintVi: "Các số sẽ lần lượt được push rồi pop.",
    complexityVi: "Push/pop O(1), bộ nhớ O(n).",
    code: STACK_CODE,
    build: buildStack,
    inputKind: "array",
    supportsRandom: true,
    minSize: 2,
    maxSize: 16,
    generate: (config) => {
      const values = Array.from({ length: config.size }, (_, index) => {
        const random = createSeededRandom(config.seed + index * 104729);
        return -20 + Math.floor(random() * 60);
      });
      return values.join(" ");
    },
    tags: [...STRUCTURE_TAGS, "LIFO"],
  },
  {
    id: "queue",
    titleVi: "Hàng đợi",
    category: "Cấu trúc dữ liệu",
    descriptionVi: "FIFO: enqueue ở cuối, dequeue ở đầu, quan sát trực tiếp front và back.",
    defaultInput: "4 7 2 9",
    inputHintVi: "Các số sẽ lần lượt enqueue rồi dequeue.",
    complexityVi: "Enqueue/dequeue O(1), bộ nhớ O(n).",
    code: QUEUE_CODE,
    build: buildQueue,
    inputKind: "array",
    supportsRandom: true,
    minSize: 2,
    maxSize: 16,
    generate: (config) => {
      const values = Array.from({ length: config.size }, (_, index) => {
        const random = createSeededRandom(config.seed + index * 15485863);
        return -20 + Math.floor(random() * 60);
      });
      return values.join(" ");
    },
    tags: [...STRUCTURE_TAGS, "FIFO"],
  },
  {
    id: "deque",
    titleVi: "Deque",
    category: "Cấu trúc dữ liệu",
    descriptionVi: "Chèn và xóa ở cả hai đầu; xen kẽ pushFront/pushBack rồi lấy ra.",
    defaultInput: "1 2 3 4 5 6",
    inputHintVi: "Các số được thêm xen kẽ đầu/cuối rồi lấy xen kẽ.",
    complexityVi: "Mỗi thao tác đầu/cuối O(1), bộ nhớ O(n).",
    code: DEQUE_CODE,
    build: buildDeque,
    inputKind: "array",
    supportsRandom: true,
    minSize: 2,
    maxSize: 16,
    tags: [...STRUCTURE_TAGS, "deque"],
  },
  {
    id: "linked-list",
    titleVi: "Danh sách liên kết",
    category: "Cấu trúc dữ liệu",
    descriptionVi: "Nối từng nút bằng con trỏ next, sau đó chèn một nút mới vào đầu.",
    defaultInput: "10 20 30",
    inputHintVi: "1..12 số nguyên trong [-99, 999].",
    complexityVi: "Append O(n) nếu không giữ tail, insertHead O(1), bộ nhớ O(n).",
    code: LINKED_LIST_CODE,
    build: buildLinkedList,
    inputKind: "array",
    supportsRandom: true,
    minSize: 1,
    maxSize: 12,
    tags: [...STRUCTURE_TAGS, "con trỏ"],
  },
  {
    id: "binary-tree",
    titleVi: "Cây nhị phân",
    category: "Cấu trúc dữ liệu",
    descriptionVi: "Dựng cây theo level-order và duyệt từng nút; -1 biểu thị con rỗng.",
    defaultInput: "1 2 3 -1 4 5 6",
    inputHintVi: "Giá trị theo level-order, dùng -1 cho con rỗng, tối đa 15 ô.",
    complexityVi: "Duyệt O(n), bộ nhớ O(n).",
    code: BINARY_TREE_CODE,
    build: buildBinaryTree,
    inputKind: "custom",
    presets: [
      { labelVi: "Cây đầy", input: "1 2 3 4 5 6 7" },
      { labelVi: "Cây lệch", input: "1 2 -1 3 -1 4" },
    ],
    tags: [...STRUCTURE_TAGS, "cây"],
  },
  {
    id: "bst",
    titleVi: "Cây tìm kiếm nhị phân (BST)",
    category: "Cấu trúc dữ liệu",
    descriptionVi: "Chèn từng giá trị theo quy tắc trái nhỏ hơn, phải lớn hơn rồi tìm lại.",
    defaultInput: "50 30 70 20 40 60 80",
    inputHintVi: "1..12 số nguyên; giá trị trùng được bỏ qua.",
    complexityVi: "Trung bình O(log n), xấu nhất O(n) mỗi thao tác.",
    code: BST_CODE,
    build: buildBst,
    inputKind: "array",
    supportsRandom: true,
    minSize: 1,
    maxSize: 12,
    tags: [...STRUCTURE_TAGS, "BST"],
  },
  {
    id: "heap",
    titleVi: "Heap",
    category: "Cấu trúc dữ liệu",
    descriptionVi: "Min-heap dạng mảng: sift-up khi chèn và sift-down khi lấy phần tử nhỏ nhất.",
    defaultInput: "7 2 9 4 1 6",
    inputHintVi: "1..12 số nguyên trong [-99, 999].",
    complexityVi: "Insert/extract-min O(log n), root O(1).",
    code: HEAP_CODE,
    build: buildHeap,
    inputKind: "array",
    supportsRandom: true,
    minSize: 1,
    maxSize: 12,
    tags: [...STRUCTURE_TAGS, "heap"],
  },
  {
    id: "trie",
    titleVi: "Trie",
    category: "Cấu trúc dữ liệu",
    descriptionVi: "Chia sẻ tiền tố giữa các từ; đánh dấu terminal khi kết thúc một từ.",
    defaultInput: "cat, car, dog, door",
    inputHintVi: "Các từ a-z, phân cách bằng dấu phẩy hoặc khoảng trắng.",
    complexityVi: "Chèn/tìm O(L) với L là độ dài từ.",
    code: TRIE_CODE,
    build: buildTrie,
    inputKind: "custom",
    presets: [
      { labelVi: "Tiền tố chung", input: "cat, car, cart, cat" },
      { labelVi: "Từ ngắn", input: "to, tea, ted, ten" },
    ],
    tags: [...STRUCTURE_TAGS, "tiền tố"],
  },
  {
    id: "segment-tree",
    titleVi: "Cây đoạn",
    category: "Cấu trúc dữ liệu",
    descriptionVi: "Xây cây tổng rồi trả lời truy vấn tổng đoạn trong O(log n).",
    defaultInput: "1 2 3 4 5 | 1 3",
    inputHintVi: "dãy số | l r (chỉ số 0-based), ví dụ 1 2 3 | 0 2.",
    complexityVi: "Xây O(n), truy vấn O(log n), bộ nhớ O(n).",
    code: SEGMENT_TREE_CODE,
    build: buildSegmentTree,
    inputKind: "custom",
    presets: [
      { labelVi: "Tổng toàn đoạn", input: "2 4 6 8 | 0 3" },
      { labelVi: "Tổng giữa", input: "5 1 3 7 2 | 1 3" },
    ],
    tags: [...STRUCTURE_TAGS, "range query"],
  },
  {
    id: "dsu",
    titleVi: "DSU / Union-Find",
    category: "Cấu trúc dữ liệu",
    descriptionVi: "Gộp các tập rời rạc theo kích thước và nén đường đi khi find.",
    defaultInput: "6 | 0 1  1 2  4 5",
    inputHintVi: "n | u v  u v ..., với đỉnh 0..n-1 và n ≤ 12.",
    complexityVi: "Gần O(1) mỗi thao tác nhờ union-by-size và path compression.",
    code: DSU_CODE,
    build: buildDsu,
    inputKind: "custom",
    presets: [
      { labelVi: "Một thành phần", input: "5 | 0 1  1 2  2 3  3 4" },
      { labelVi: "Hai thành phần", input: "6 | 0 1  2 3  3 4" },
    ],
    tags: [...STRUCTURE_TAGS, "union-find"],
  },
];

type StructureMetadata = Partial<
  Pick<
    VisualizerDefinition,
    "supportsRandom" | "minSize" | "maxSize" | "generate" | "wikiIds" | "lessonIds" | "problemIds"
  >
>;

const STRUCTURE_METADATA: Readonly<Record<string, StructureMetadata>> = {
  array: {
    wikiIds: ["wiki-cpp-stl-vector", "wiki-cpp-prefix-sum"],
    lessonIds: ["prefix-sum"],
    problemIds: ["cses:1083"],
  },
  stack: {
    wikiIds: ["wiki-cpp-stack-queue"],
    lessonIds: ["stack-queue"],
    problemIds: ["cses:1069"],
  },
  queue: {
    wikiIds: ["wiki-cpp-stack-queue"],
    lessonIds: ["stack-queue"],
    problemIds: ["cses:1069"],
  },
  deque: {
    generate: (config) => generateArrayInput(config, -20, 60),
    wikiIds: ["wiki-cpp-stack-queue"],
    lessonIds: ["stack-queue"],
    problemIds: ["cses:1069"],
  },
  "linked-list": {
    generate: (config) => generateArrayInput(config, -20, 60),
    wikiIds: ["wiki-cpp-pointers-refs"],
    lessonIds: ["stack-queue"],
    problemIds: ["cses:1069"],
  },
  "binary-tree": {
    wikiIds: ["wiki-cpp-tree-dfs"],
    lessonIds: ["dfs"],
    problemIds: ["cses:1130"],
  },
  bst: {
    wikiIds: ["wiki-cpp-stl-assoc"],
    lessonIds: ["sorting"],
    problemIds: ["cses:1621"],
  },
  heap: {
    wikiIds: ["wiki-cpp-heap"],
    lessonIds: ["dijkstra"],
    problemIds: ["cses:1671"],
  },
  trie: {
    wikiIds: ["wiki-cpp-trie"],
    lessonIds: ["trie"],
    problemIds: ["cses:1753"],
  },
  "segment-tree": {
    wikiIds: ["wiki-cpp-fenwick-segment"],
    lessonIds: ["segment-tree"],
    problemIds: ["cses:1647"],
  },
  dsu: {
    wikiIds: ["wiki-cpp-dsu"],
    lessonIds: ["union-find"],
    problemIds: ["cses:1666"],
  },
};

export const STRUCTURE_VISUALIZERS: readonly VisualizerDefinition[] = STRUCTURE_VISUALIZER_BASE.map(
  (definition) => ({ ...definition, ...STRUCTURE_METADATA[definition.id] }),
);
