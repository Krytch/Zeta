/**
 * Built-in algorithm traces. Execution, event representation, playback and
 * rendering live in separate modules; this file only registers algorithms and
 * keeps the existing deterministic builders.
 */
import {
  SimulationEngine,
  TraceBuilder,
  VisualizationInputError,
  array,
  createSeededRandom,
  generateArrayInput,
  generateGraphInput,
  makeCells,
  parseNumbers,
  validateInts,
  vars,
} from "./core";
import { STRUCTURE_VISUALIZERS } from "./data-structures";
import { EXTRA_ALGORITHM_VISUALIZERS } from "./extra-algorithms";
import type {
  AlgorithmTrace,
  CellState,
  GraphNodeState,
  TraceFrame,
  TraceGraph,
  TraceTableCell,
  TraceTable,
  VisualizerCategory,
  VisualizerDefinition,
} from "./core";

export * from "./core";

/* ------------------------------------------------------------------ */
/* Sorting                                                             */
/* ------------------------------------------------------------------ */

const BUBBLE_CODE = `void bubbleSort(vector<int>& a) {
  int n = (int)a.size();
  for (int i = 0; i < n - 1; ++i) {
    bool swapped = false;
    for (int j = 0; j < n - i - 1; ++j) {
      if (a[j] > a[j + 1]) {
        swap(a[j], a[j + 1]);
        swapped = true;
      }
    }
    if (!swapped) break;
  }
}`;

function buildBubbleSort(input: string): readonly TraceFrame[] {
  const a = validateInts(input, {
    fieldVi: "dãy số",
    min: -99,
    max: 999,
    minLength: 2,
    maxLength: 18,
  });
  const trace = new TraceBuilder();
  const n = a.length;
  trace.push({
    codeLine: 1,
    actionVi: "Bắt đầu",
    explanationVi: `Bắt đầu sắp xếp nổi bọt với ${n} phần tử. Mỗi lượt đẩy phần tử lớn nhất về cuối dãy.`,
    variables: vars([["n", n]]),
    arrays: [array("a", makeCells(a))],
  });
  for (let i = 0; i < n - 1; i += 1) {
    let swapped = false;
    for (let j = 0; j < n - i - 1; j += 1) {
      const left = a[j] ?? 0;
      const right = a[j + 1] ?? 0;
      trace.push({
        codeLine: 5,
        actionVi: `So sánh a[${j}] và a[${j + 1}]`,
        explanationVi: `Lượt ${i + 1}: so sánh ${left} với ${right}. ${
          left > right ? "Đảo chỗ vì phần tử trái lớn hơn." : "Giữ nguyên vì đã đúng thứ tự."
        }`,
        variables: vars([
          ["i", i],
          ["j", j],
          ["a[j]", left],
          ["a[j+1]", right],
          ["swapped", swapped ? "true" : "false"],
        ]),
        arrays: [
          array(
            "a",
            makeCells(a, (index) =>
              index === j || index === j + 1 ? "compare" : index >= n - i ? "sorted" : "default",
            ),
          ),
        ],
      });
      if (left > right) {
        a[j] = right;
        a[j + 1] = left;
        swapped = true;
        trace.push({
          codeLine: 6,
          actionVi: `Đổi chỗ a[${j}] ↔ a[${j + 1}]`,
          explanationVi: `Đổi chỗ ${left} và ${right}; phần tử lớn hơn trôi về bên phải.`,
          variables: vars([
            ["i", i],
            ["j", j],
            ["swapped", "true"],
          ]),
          arrays: [
            array(
              "a",
              makeCells(a, (index) =>
                index === j || index === j + 1 ? "active" : index >= n - i ? "sorted" : "default",
              ),
            ),
          ],
        });
      }
    }
    trace.push({
      codeLine: 8,
      actionVi: `Kết thúc lượt ${i + 1}`,
      explanationVi: `Phần tử lớn nhất của đoạn còn lại đã nằm ở vị trí ${n - 1 - i}. Đoạn đã sắp xếp dài thêm 1.`,
      variables: vars([
        ["i", i],
        ["swapped", swapped ? "true" : "false"],
      ]),
      arrays: [
        array(
          "a",
          makeCells(a, (index) => (index >= n - 1 - i ? "sorted" : "default")),
        ),
      ],
    });
    if (!swapped) {
      trace.push({
        codeLine: 9,
        actionVi: "Dừng sớm",
        explanationVi: "Không có lần đổi chỗ nào trong lượt này, mảng đã sắp xếp xong.",
        arrays: [
          array(
            "a",
            makeCells(a, () => "sorted"),
          ),
        ],
      });
      break;
    }
  }
  trace.push({
    codeLine: 10,
    actionVi: "Hoàn tất",
    explanationVi: `Mảng đã sắp xếp tăng dần. Số phép so sánh xấp xỉ O(n²) = ${n}×${n}.`,
    arrays: [
      array(
        "a",
        makeCells(a, () => "sorted"),
      ),
    ],
  });
  return trace.frames;
}

const SELECTION_CODE = `void selectionSort(vector<int>& a) {
  int n = (int)a.size();
  for (int i = 0; i < n - 1; ++i) {
    int minIndex = i;
    for (int j = i + 1; j < n; ++j) {
      if (a[j] < a[minIndex]) minIndex = j;
    }
    if (minIndex != i) swap(a[i], a[minIndex]);
  }
}`;

function buildSelectionSort(input: string): readonly TraceFrame[] {
  const a = validateInts(input, {
    fieldVi: "dãy số",
    min: -99,
    max: 999,
    minLength: 2,
    maxLength: 18,
  });
  const trace = new TraceBuilder();
  const n = a.length;
  for (let i = 0; i < n - 1; i += 1) {
    let minIndex = i;
    trace.push({
      codeLine: 4,
      actionVi: `Chọn vị trí ${i}`,
      explanationVi: `Giả sử a[${i}] = ${a[i] ?? 0} là nhỏ nhất trong đoạn chưa sắp xếp [${i}, ${n - 1}].`,
      variables: vars([
        ["i", i],
        ["minIndex", minIndex],
      ]),
      arrays: [
        array(
          "a",
          makeCells(a, (index) => (index < i ? "sorted" : index === i ? "active" : "default")),
        ),
      ],
    });
    for (let j = i + 1; j < n; j += 1) {
      const currentMin = a[minIndex] ?? 0;
      const candidate = a[j] ?? 0;
      const isSmaller = candidate < currentMin;
      trace.push({
        codeLine: 6,
        actionVi: `So sánh a[${j}] với min`,
        explanationVi: `So sánh ${candidate} với ${currentMin}. ${
          isSmaller ? `Cập nhật minIndex = ${j}.` : "Không đổi."
        }`,
        variables: vars([
          ["i", i],
          ["j", j],
          ["minIndex", minIndex],
          ["a[minIndex]", currentMin],
        ]),
        arrays: [
          array(
            "a",
            makeCells(a, (index) =>
              index < i
                ? "sorted"
                : index === minIndex
                  ? "pivot"
                  : index === j
                    ? "compare"
                    : "default",
            ),
          ),
        ],
      });
      if (isSmaller) minIndex = j;
    }
    if (minIndex !== i) {
      const tmp = a[i] ?? 0;
      a[i] = a[minIndex] ?? 0;
      a[minIndex] = tmp;
      trace.push({
        codeLine: 8,
        actionVi: `Đổi chỗ a[${i}] ↔ a[${minIndex}]`,
        explanationVi: `Đưa phần tử nhỏ nhất ${a[i] ?? 0} về vị trí ${i}.`,
        variables: vars([
          ["i", i],
          ["minIndex", minIndex],
        ]),
        arrays: [
          array(
            "a",
            makeCells(a, (index) =>
              index <= i ? "sorted" : index === minIndex ? "compare" : "default",
            ),
          ),
        ],
      });
    }
  }
  trace.push({
    codeLine: 9,
    actionVi: "Hoàn tất",
    explanationVi:
      "Mảng đã sắp xếp. Mỗi lượt chỉ đổi chỗ tối đa một lần, nhưng vẫn cần O(n²) phép so sánh.",
    arrays: [
      array(
        "a",
        makeCells(a, () => "sorted"),
      ),
    ],
  });
  return trace.frames;
}

const INSERTION_CODE = `void insertionSort(vector<int>& a) {
  int n = (int)a.size();
  for (int i = 1; i < n; ++i) {
    int key = a[i];
    int j = i - 1;
    while (j >= 0 && a[j] > key) {
      a[j + 1] = a[j];
      --j;
    }
    a[j + 1] = key;
  }
}`;

function buildInsertionSort(input: string): readonly TraceFrame[] {
  const a = validateInts(input, {
    fieldVi: "dãy số",
    min: -99,
    max: 999,
    minLength: 2,
    maxLength: 18,
  });
  const trace = new TraceBuilder();
  const n = a.length;
  trace.push({
    codeLine: 2,
    actionVi: "Bắt đầu",
    explanationVi:
      "Coi phần tử đầu tiên là đoạn đã sắp xếp, chèn dần các phần tử tiếp theo vào đúng chỗ.",
    arrays: [
      array(
        "a",
        makeCells(a, (index) => (index === 0 ? "sorted" : "default")),
      ),
    ],
  });
  for (let i = 1; i < n; i += 1) {
    const key = a[i] ?? 0;
    let j = i - 1;
    trace.push({
      codeLine: 3,
      actionVi: `Lấy key = a[${i}]`,
      explanationVi: `Chèn ${key} vào đoạn đã sắp xếp [0, ${i - 1}].`,
      variables: vars([
        ["i", i],
        ["key", key],
        ["j", j],
      ]),
      arrays: [
        array(
          "a",
          makeCells(a, (index) => (index < i ? "sorted" : index === i ? "pivot" : "default")),
        ),
      ],
    });
    while (j >= 0 && (a[j] ?? 0) > key) {
      const moved = a[j] ?? 0;
      a[j + 1] = moved;
      trace.push({
        codeLine: 6,
        actionVi: `Dịch a[${j}] sang phải`,
        explanationVi: `${moved} > ${key} nên dịch sang vị trí ${j + 1} để nhường chỗ.`,
        variables: vars([
          ["i", i],
          ["key", key],
          ["j", j],
        ]),
        arrays: [
          array(
            "a",
            makeCells(a, (index) => (index === j ? "active" : index <= i ? "sorted" : "default")),
          ),
        ],
      });
      j -= 1;
    }
    a[j + 1] = key;
    trace.push({
      codeLine: 8,
      actionVi: `Đặt key vào vị trí ${j + 1}`,
      explanationVi: `${key} được chèn vào vị trí ${j + 1}; đoạn [0, ${i}] đã có thứ tự.`,
      variables: vars([
        ["i", i],
        ["key", key],
        ["j", j],
      ]),
      arrays: [
        array(
          "a",
          makeCells(a, (index) => (index <= i ? "sorted" : "default")),
        ),
      ],
    });
  }
  trace.push({
    codeLine: 10,
    actionVi: "Hoàn tất",
    explanationVi: "Mảng đã sắp xếp. Trường hợp tốt nhất là O(n), xấu nhất là O(n²).",
    arrays: [
      array(
        "a",
        makeCells(a, () => "sorted"),
      ),
    ],
  });
  return trace.frames;
}

const MERGE_CODE = `void mergeSort(vector<int>& a, int lo, int hi) {
  if (lo >= hi) return;
  int mid = (lo + hi) / 2;
  mergeSort(a, lo, mid);
  mergeSort(a, mid + 1, hi);
  vector<int> tmp;
  int i = lo, j = mid + 1;
  while (i <= mid && j <= hi) {
    if (a[i] <= a[j]) tmp.push_back(a[i++]);
    else tmp.push_back(a[j++]);
  }
  while (i <= mid) tmp.push_back(a[i++]);
  while (j <= hi) tmp.push_back(a[j++]);
  for (int k = lo; k <= hi; ++k) a[k] = tmp[k - lo];
}`;

function buildMergeSort(input: string): readonly TraceFrame[] {
  const a = validateInts(input, {
    fieldVi: "dãy số",
    min: -99,
    max: 999,
    minLength: 2,
    maxLength: 16,
  });
  const trace = new TraceBuilder();
  const sortedRanges: [number, number][] = [];

  const isSorted = (index: number): boolean =>
    sortedRanges.some(([lo, hi]) => index >= lo && index <= hi);

  const merge = (lo: number, mid: number, hi: number): void => {
    trace.push({
      codeLine: 6,
      actionVi: `Trộn đoạn [${lo}, ${hi}]`,
      explanationVi: `Hai nửa [${lo}, ${mid}] và [${mid + 1}, ${hi}] đã sắp xếp; trộn chúng lại.`,
      variables: vars([
        ["lo", lo],
        ["mid", mid],
        ["hi", hi],
      ]),
      arrays: [
        array(
          "a",
          makeCells(a, (index) =>
            isSorted(index) ? "sorted" : index >= lo && index <= hi ? "active" : "default",
          ),
        ),
      ],
    });
    const tmp: number[] = [];
    let i = lo;
    let j = mid + 1;
    while (i <= mid && j <= hi) {
      const left = a[i] ?? 0;
      const right = a[j] ?? 0;
      trace.push({
        codeLine: 9,
        actionVi: `So sánh ${left} và ${right}`,
        explanationVi: `Lấy phần tử nhỏ hơn cho mảng tạm: ${
          left <= right ? `${left} từ nửa trái` : `${right} từ nửa phải`
        }.`,
        variables: vars([
          ["i", i],
          ["j", j],
          ["a[i]", left],
          ["a[j]", right],
        ]),
        arrays: [
          array(
            "a",
            makeCells(a, (index) =>
              index === i || index === j
                ? "compare"
                : isSorted(index)
                  ? "sorted"
                  : index >= lo && index <= hi
                    ? "active"
                    : "default",
            ),
          ),
        ],
      });
      if (left <= right) {
        tmp.push(left);
        i += 1;
      } else {
        tmp.push(right);
        j += 1;
      }
    }
    while (i <= mid) {
      tmp.push(a[i] ?? 0);
      i += 1;
    }
    while (j <= hi) {
      tmp.push(a[j] ?? 0);
      j += 1;
    }
    for (let k = lo; k <= hi; k += 1) {
      a[k] = tmp[k - lo] ?? 0;
    }
    sortedRanges.push([lo, hi]);
    trace.push({
      codeLine: 14,
      actionVi: `Ghi lại đoạn [${lo}, ${hi}]`,
      explanationVi: `Đoạn [${lo}, ${hi}] đã được trộn: ${tmp.join(", ")}.`,
      variables: vars([
        ["lo", lo],
        ["hi", hi],
      ]),
      arrays: [
        array(
          "a",
          makeCells(a, (index) => (isSorted(index) ? "sorted" : "default")),
        ),
      ],
    });
  };

  const sortRange = (lo: number, hi: number): void => {
    if (lo >= hi) return;
    const mid = Math.floor((lo + hi) / 2);
    trace.push({
      codeLine: 3,
      actionVi: `Chia [${lo}, ${hi}]`,
      explanationVi: `Chia đoạn tại mid = ${mid}, đệ quy sắp xếp hai nửa.`,
      variables: vars([
        ["lo", lo],
        ["mid", mid],
        ["hi", hi],
      ]),
      arrays: [
        array(
          "a",
          makeCells(a, (index) => (index >= lo && index <= hi ? "active" : "default")),
        ),
      ],
    });
    sortRange(lo, mid);
    sortRange(mid + 1, hi);
    merge(lo, mid, hi);
  };

  trace.push({
    codeLine: 1,
    actionVi: "Bắt đầu",
    explanationVi: "Chia để trị: tách đôi mảng, sắp xếp từng nửa rồi trộn lại.",
    arrays: [array("a", makeCells(a))],
  });
  sortRange(0, a.length - 1);
  trace.push({
    codeLine: 15,
    actionVi: "Hoàn tất",
    explanationVi: "Toàn bộ mảng đã sắp xếp với độ phức tạp O(n log n).",
    arrays: [
      array(
        "a",
        makeCells(a, () => "sorted"),
      ),
    ],
  });
  return trace.frames;
}

const QUICK_CODE = `int partition(vector<int>& a, int lo, int hi) {
  int pivot = a[hi];
  int i = lo;
  for (int j = lo; j < hi; ++j) {
    if (a[j] < pivot) {
      swap(a[i], a[j]);
      ++i;
    }
  }
  swap(a[i], a[hi]);
  return i;
}
void quickSort(vector<int>& a, int lo, int hi) {
  if (lo >= hi) return;
  int p = partition(a, lo, hi);
  quickSort(a, lo, p - 1);
  quickSort(a, p + 1, hi);
}`;

function buildQuickSort(input: string): readonly TraceFrame[] {
  const a = validateInts(input, {
    fieldVi: "dãy số",
    min: -99,
    max: 999,
    minLength: 2,
    maxLength: 16,
  });
  const trace = new TraceBuilder();
  const fixed = new Set<number>();

  const partition = (lo: number, hi: number): number => {
    const pivot = a[hi] ?? 0;
    let i = lo;
    trace.push({
      codeLine: 2,
      actionVi: `Chọn chốt ${pivot}`,
      explanationVi: `Lomuto: chọn a[${hi}] = ${pivot} làm chốt, quét j từ ${lo} đến ${hi - 1}.`,
      variables: vars([
        ["lo", lo],
        ["hi", hi],
        ["pivot", pivot],
      ]),
      arrays: [
        array(
          "a",
          makeCells(a, (index) =>
            index === hi
              ? "pivot"
              : fixed.has(index)
                ? "sorted"
                : index >= lo && index <= hi
                  ? "active"
                  : "default",
          ),
        ),
      ],
    });
    for (let j = lo; j < hi; j += 1) {
      const value = a[j] ?? 0;
      const smaller = value < pivot;
      trace.push({
        codeLine: 5,
        actionVi: `So sánh a[${j}] = ${value} với chốt`,
        explanationVi: `${value} ${smaller ? "<" : "≥"} ${pivot}. ${
          smaller ? `Đưa về vùng trái tại vị trí i = ${i}.` : "Bỏ qua."
        }`,
        variables: vars([
          ["j", j],
          ["i", i],
          ["a[j]", value],
          ["pivot", pivot],
        ]),
        arrays: [
          array(
            "a",
            makeCells(a, (index) =>
              index === hi
                ? "pivot"
                : index === j
                  ? "compare"
                  : index === i
                    ? "active"
                    : fixed.has(index)
                      ? "sorted"
                      : index >= lo && index <= hi
                        ? "default"
                        : "discarded",
            ),
          ),
        ],
      });
      if (smaller) {
        const tmp = a[i] ?? 0;
        a[i] = value;
        a[j] = tmp;
        i += 1;
      }
    }
    const tmp = a[i] ?? 0;
    a[i] = pivot;
    a[hi] = tmp;
    fixed.add(i);
    trace.push({
      codeLine: 9,
      actionVi: `Đặt chốt vào vị trí ${i}`,
      explanationVi: `Chốt ${pivot} đã đúng vị trí ${i}; đệ quy hai bên.`,
      variables: vars([
        ["i", i],
        ["pivot", pivot],
      ]),
      arrays: [
        array(
          "a",
          makeCells(a, (index) =>
            index === i || fixed.has(index)
              ? "sorted"
              : index >= lo && index <= hi
                ? "default"
                : "discarded",
          ),
        ),
      ],
    });
    return i;
  };

  const sortRange = (lo: number, hi: number): void => {
    if (lo >= hi) {
      if (lo === hi) fixed.add(lo);
      return;
    }
    const p = partition(lo, hi);
    sortRange(lo, p - 1);
    sortRange(p + 1, hi);
  };

  trace.push({
    codeLine: 12,
    actionVi: "Bắt đầu",
    explanationVi: "Sắp xếp nhanh: phân hoạch quanh chốt rồi đệ quy hai vùng.",
    arrays: [array("a", makeCells(a))],
  });
  sortRange(0, a.length - 1);
  trace.push({
    codeLine: 17,
    actionVi: "Hoàn tất",
    explanationVi: "Mảng đã sắp xếp. Trung bình O(n log n), xấu nhất O(n²).",
    arrays: [
      array(
        "a",
        makeCells(a, () => "sorted"),
      ),
    ],
  });
  return trace.frames;
}

/* ------------------------------------------------------------------ */
/* Searching                                                           */
/* ------------------------------------------------------------------ */

const BINARY_SEARCH_CODE = `int binarySearch(const vector<int>& a, int target) {
  int lo = 0, hi = (int)a.size() - 1;
  while (lo <= hi) {
    int mid = lo + (hi - lo) / 2;
    if (a[mid] == target) return mid;
    if (a[mid] < target) lo = mid + 1;
    else hi = mid - 1;
  }
  return -1;
}`;

function splitSearchInput(
  input: string,
  needSorted: boolean,
): { target: number; values: number[] } {
  const parts = input.split("|");
  if (parts.length !== 2) {
    throw new VisualizationInputError("Định dạng: target | các số, ví dụ 7 | 1 3 5 7 9.");
  }
  const targets = parseNumbers(parts[0] ?? "", "target");
  const target = targets[0];
  if (target === undefined) throw new VisualizationInputError("Cần nhập target trước dấu |.");
  const values = validateInts(parts[1] ?? "", {
    fieldVi: "dãy số",
    min: -999,
    max: 999,
    minLength: 2,
    maxLength: 24,
  });
  if (needSorted) {
    for (let i = 1; i < values.length; i += 1) {
      if ((values[i - 1] ?? 0) > (values[i] ?? 0)) {
        throw new VisualizationInputError("Tìm kiếm nhị phân cần dãy đã sắp xếp tăng dần.");
      }
    }
  }
  return { target, values };
}

function buildBinarySearch(input: string): readonly TraceFrame[] {
  const { target, values: a } = splitSearchInput(input, true);
  const trace = new TraceBuilder();
  let lo = 0;
  let hi = a.length - 1;
  trace.push({
    codeLine: 2,
    actionVi: "Khởi tạo",
    explanationVi: `Tìm ${target} trong dãy đã sắp xếp gồm ${a.length} phần tử.`,
    variables: vars([
      ["lo", lo],
      ["hi", hi],
      ["target", target],
    ]),
    arrays: [array("a", makeCells(a))],
  });
  while (lo <= hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    const value = a[mid] ?? 0;
    trace.push({
      codeLine: 4,
      actionVi: `Xét mid = ${mid}`,
      explanationVi: `a[${mid}] = ${value}. So sánh với target ${target}.`,
      variables: vars([
        ["lo", lo],
        ["hi", hi],
        ["mid", mid],
        ["a[mid]", value],
      ]),
      arrays: [
        array(
          "a",
          makeCells(a, (index) =>
            index === mid ? "active" : index < lo || index > hi ? "discarded" : "default",
          ),
        ),
      ],
    });
    if (value === target) {
      trace.push({
        codeLine: 5,
        actionVi: "Tìm thấy",
        explanationVi: `a[${mid}] = ${target}. Trả về chỉ số ${mid}.`,
        variables: vars([
          ["mid", mid],
          ["result", mid],
        ]),
        arrays: [
          array(
            "a",
            makeCells(a, (index) => (index === mid ? "found" : "discarded")),
          ),
        ],
      });
      return trace.frames;
    }
    if (value < target) {
      lo = mid + 1;
      trace.push({
        codeLine: 6,
        actionVi: "Bỏ nửa trái",
        explanationVi: `${value} < ${target}, mọi phần tử bên trái đều nhỏ hơn; dời lo = ${lo}.`,
        variables: vars([
          ["lo", lo],
          ["hi", hi],
          ["mid", mid],
        ]),
        arrays: [
          array(
            "a",
            makeCells(a, (index) => (index < lo || index > hi ? "discarded" : "default")),
          ),
        ],
      });
    } else {
      hi = mid - 1;
      trace.push({
        codeLine: 7,
        actionVi: "Bỏ nửa phải",
        explanationVi: `${value} > ${target}, dời hi = ${hi}.`,
        variables: vars([
          ["lo", lo],
          ["hi", hi],
          ["mid", mid],
        ]),
        arrays: [
          array(
            "a",
            makeCells(a, (index) => (index < lo || index > hi ? "discarded" : "default")),
          ),
        ],
      });
    }
  }
  trace.push({
    codeLine: 9,
    actionVi: "Không tìm thấy",
    explanationVi: `Khoảng tìm kiếm rỗng; ${target} không có trong dãy. Trả về -1.`,
    variables: vars([["result", -1]]),
    arrays: [
      array(
        "a",
        makeCells(a, () => "discarded"),
      ),
    ],
  });
  return trace.frames;
}

const LINEAR_SEARCH_CODE = `int linearSearch(const vector<int>& a, int target) {
  for (int i = 0; i < (int)a.size(); ++i) {
    if (a[i] == target) return i;
  }
  return -1;
}`;

function buildLinearSearch(input: string): readonly TraceFrame[] {
  const { target, values: a } = splitSearchInput(input, false);
  const trace = new TraceBuilder();
  for (let i = 0; i < a.length; i += 1) {
    const value = a[i] ?? 0;
    trace.push({
      codeLine: 3,
      actionVi: `Kiểm tra a[${i}]`,
      explanationVi: `a[${i}] = ${value}. ${value === target ? "Khớp target." : "Chưa khớp, sang phần tử kế."}`,
      variables: vars([
        ["i", i],
        ["a[i]", value],
        ["target", target],
      ]),
      arrays: [
        array(
          "a",
          makeCells(a, (index) =>
            index === i
              ? value === target
                ? "found"
                : "active"
              : index < i
                ? "discarded"
                : "default",
          ),
        ),
      ],
    });
    if (value === target) {
      trace.push({
        codeLine: 3,
        actionVi: "Tìm thấy",
        explanationVi: `Trả về chỉ số ${i}.`,
        variables: vars([["result", i]]),
        arrays: [
          array(
            "a",
            makeCells(a, (index) => (index === i ? "found" : "discarded")),
          ),
        ],
      });
      return trace.frames;
    }
  }
  trace.push({
    codeLine: 5,
    actionVi: "Không tìm thấy",
    explanationVi: `Đã duyệt hết ${a.length} phần tử; trả về -1.`,
    variables: vars([["result", -1]]),
    arrays: [
      array(
        "a",
        makeCells(a, () => "discarded"),
      ),
    ],
  });
  return trace.frames;
}

/* ------------------------------------------------------------------ */
/* Graph                                                               */
/* ------------------------------------------------------------------ */

interface ParsedGraph {
  n: number;
  start: number;
  edges: [number, number][];
}

function parseGraph(input: string): ParsedGraph {
  const parts = input.split("|");
  if (parts.length !== 2) {
    throw new VisualizationInputError("Định dạng: n m start | u1 v1  u2 v2 ...");
  }
  const header = (parts[0] ?? "").match(/-?\d+/g) ?? [];
  if (header.length !== 3) {
    throw new VisualizationInputError("Phần đầu cần đúng 3 số: n m start.");
  }
  const n = Number(header[0]);
  const m = Number(header[1]);
  const start = Number(header[2]);
  if (!Number.isInteger(n) || n < 2 || n > 12) {
    throw new VisualizationInputError("Số đỉnh n phải trong khoảng 2..12.");
  }
  if (!Number.isInteger(start) || start < 0 || start >= n) {
    throw new VisualizationInputError(`Đỉnh bắt đầu phải trong khoảng 0..${n - 1}.`);
  }
  const numbers = parseNumbers(parts[1] ?? "", "danh sách cạnh");
  if (numbers.length !== m * 2) {
    throw new VisualizationInputError(`Cần đúng ${m * 2} số cho ${m} cạnh.`);
  }
  const edges: [number, number][] = [];
  for (let i = 0; i < m; i += 1) {
    const u = numbers[i * 2] ?? -1;
    const v = numbers[i * 2 + 1] ?? -1;
    if (u < 0 || u >= n || v < 0 || v >= n) {
      throw new VisualizationInputError(`Cạnh (${u}, ${v}) có đỉnh ngoài khoảng 0..${n - 1}.`);
    }
    edges.push([u, v]);
  }
  return { n, start, edges };
}

function buildGraphState(
  graph: ParsedGraph,
  nodes: readonly { state: GraphNodeState; distance: number | null }[],
  treeEdges: ReadonlySet<string>,
  active?: { from: number; to: number },
): TraceGraph {
  return {
    directed: false,
    nodes: Array.from({ length: graph.n }, (_, id) => ({
      id: `n${id}`,
      label: String(id),
      state: nodes[id]?.state ?? "default",
      distance: nodes[id]?.distance ?? null,
    })),
    edges: graph.edges.map(([u, v], index) => ({
      from: `n${u}`,
      to: `n${v}`,
      state:
        active && active.from === u && active.to === v
          ? "active"
          : treeEdges.has(`${index}`)
            ? "tree"
            : "default",
    })),
  };
}

const BFS_CODE = `vector<int> bfs(int n, const vector<vector<int>>& adj, int start) {
  vector<int> dist(n, -1);
  queue<int> q;
  dist[start] = 0;
  q.push(start);
  while (!q.empty()) {
    int u = q.front(); q.pop();
    for (int v : adj[u]) {
      if (dist[v] == -1) {
        dist[v] = dist[u] + 1;
        q.push(v);
      }
    }
  }
  return dist;
}`;

function buildBfs(input: string): readonly TraceFrame[] {
  const graph = parseGraph(input);
  const adj: number[][] = Array.from({ length: graph.n }, () => []);
  for (const [u, v] of graph.edges) {
    adj[u]?.push(v);
    adj[v]?.push(u);
  }
  const nodes = Array.from({ length: graph.n }, () => ({
    state: "default" as GraphNodeState,
    distance: null as number | null,
  }));
  const treeEdges = new Set<string>();
  const edgeIndex = (u: number, v: number): string | null => {
    const index = graph.edges.findIndex(([a, b]) => (a === u && b === v) || (a === v && b === u));
    return index >= 0 ? String(index) : null;
  };
  const trace = new TraceBuilder();
  const queue: number[] = [];
  nodes[graph.start] = { state: "queued", distance: 0 };
  queue.push(graph.start);
  trace.push({
    codeLine: 5,
    actionVi: "Đưa đỉnh nguồn vào hàng đợi",
    explanationVi: `dist[${graph.start}] = 0; hàng đợi = [${queue.join(", ")}].`,
    variables: vars([["start", graph.start]]),
    graph: buildGraphState(graph, nodes, treeEdges),
  });
  while (queue.length > 0) {
    const u = queue.shift() ?? 0;
    nodes[u] = { state: "active", distance: nodes[u]?.distance ?? 0 };
    trace.push({
      codeLine: 7,
      actionVi: `Lấy u = ${u}`,
      explanationVi: `Xét các đỉnh kề của ${u}. Hàng đợi còn [${queue.join(", ")}].`,
      variables: vars([
        ["u", u],
        ["dist[u]", nodes[u]?.distance ?? null],
      ]),
      graph: buildGraphState(graph, nodes, treeEdges),
    });
    for (const v of adj[u] ?? []) {
      if (nodes[v]?.distance === null) {
        nodes[v] = { state: "queued", distance: (nodes[u]?.distance ?? 0) + 1 };
        queue.push(v);
        const key = edgeIndex(u, v);
        if (key) treeEdges.add(key);
        trace.push({
          codeLine: 10,
          actionVi: `Khám phá đỉnh ${v}`,
          explanationVi: `dist[${v}] = dist[${u}] + 1 = ${nodes[v]?.distance}. Đưa ${v} vào hàng đợi.`,
          variables: vars([
            ["u", u],
            ["v", v],
            ["dist[v]", nodes[v]?.distance ?? null],
          ]),
          graph: buildGraphState(graph, nodes, treeEdges, { from: u, to: v }),
        });
      }
    }
    nodes[u] = { state: "visited", distance: nodes[u]?.distance ?? 0 };
    trace.push({
      codeLine: 12,
      actionVi: `Hoàn tất đỉnh ${u}`,
      explanationVi: `Mọi đỉnh kề của ${u} đã được xét.`,
      variables: vars([["u", u]]),
      graph: buildGraphState(graph, nodes, treeEdges),
    });
  }
  trace.push({
    codeLine: 15,
    actionVi: "Kết thúc",
    explanationVi:
      "BFS duyệt theo từng lớp; dist[] là số cạnh ngắn nhất từ nguồn trong đồ thị không trọng số.",
    variables: vars(nodes.map((node, index) => [`dist[${index}]`, node.distance] as const)),
    graph: buildGraphState(graph, nodes, treeEdges),
  });
  return trace.frames;
}

const DFS_CODE = `void dfs(int u, const vector<vector<int>>& adj, vector<bool>& visited) {
  visited[u] = true;
  for (int v : adj[u]) {
    if (!visited[v]) dfs(v, adj, visited);
  }
}`;

function buildDfs(input: string): readonly TraceFrame[] {
  const graph = parseGraph(input);
  const adj: number[][] = Array.from({ length: graph.n }, () => []);
  graph.edges.forEach(([u, v]) => {
    adj[u]?.push(v);
    adj[v]?.push(u);
  });
  const nodes = Array.from({ length: graph.n }, () => ({
    state: "default" as GraphNodeState,
    distance: null as number | null,
  }));
  const treeEdges = new Set<string>();
  const trace = new TraceBuilder();
  const stack: number[] = [];
  const edgeIndex = (u: number, v: number): string | null => {
    const index = graph.edges.findIndex(([a, b]) => (a === u && b === v) || (a === v && b === u));
    return index >= 0 ? String(index) : null;
  };
  const visit = (u: number): void => {
    nodes[u] = { state: "active", distance: nodes[u]?.distance ?? null };
    stack.push(u);
    trace.push({
      codeLine: 2,
      actionVi: `Thăm đỉnh ${u}`,
      explanationVi: `Đánh dấu visited[${u}] = true. Ngăn xếp đệ quy: [${stack.join(" → ")}].`,
      variables: vars([
        ["u", u],
        ["depth", stack.length],
      ]),
      graph: buildGraphState(graph, nodes, treeEdges),
    });
    for (const v of adj[u] ?? []) {
      if (nodes[v]?.state === "default") {
        const key = edgeIndex(u, v);
        if (key) treeEdges.add(key);
        trace.push({
          codeLine: 4,
          actionVi: `Đi sâu ${u} → ${v}`,
          explanationVi: `Đỉnh ${v} chưa thăm; gọi đệ quy dfs(${v}).`,
          variables: vars([
            ["u", u],
            ["v", v],
            ["depth", stack.length],
          ]),
          graph: buildGraphState(graph, nodes, treeEdges, { from: u, to: v }),
        });
        visit(v);
      }
    }
    nodes[u] = { state: "visited", distance: nodes[u]?.distance ?? null };
    stack.pop();
    trace.push({
      codeLine: 3,
      actionVi: `Quay lui khỏi ${u}`,
      explanationVi: `Đã duyệt xong mọi nhánh từ ${u}. Ngăn xếp còn [${stack.join(" → ")}].`,
      variables: vars([
        ["u", u],
        ["depth", stack.length],
      ]),
      graph: buildGraphState(graph, nodes, treeEdges),
    });
  };
  visit(graph.start);
  for (let v = 0; v < graph.n; v += 1) {
    if (nodes[v]?.state === "default") {
      trace.push({
        codeLine: 4,
        actionVi: `Thành phần liên thông mới tại ${v}`,
        explanationVi: `Đỉnh ${v} chưa được thăm; bắt đầu DFS từ đó.`,
        variables: vars([["v", v]]),
        graph: buildGraphState(graph, nodes, treeEdges),
      });
      visit(v);
    }
  }
  trace.push({
    codeLine: 5,
    actionVi: "Kết thúc",
    explanationVi: "DFS đã thăm toàn bộ đồ thị. Thứ tự thăm phụ thuộc thứ tự kề trong danh sách.",
    graph: buildGraphState(graph, nodes, treeEdges),
  });
  return trace.frames;
}

/* ------------------------------------------------------------------ */
/* Dynamic programming                                                 */
/* ------------------------------------------------------------------ */

const KNAPSACK_CODE = `int knapsack(int W, const vector<int>& w, const vector<int>& v) {
  int n = (int)w.size();
  vector<vector<int>> dp(n + 1, vector<int>(W + 1, 0));
  for (int i = 1; i <= n; ++i) {
    for (int c = 0; c <= W; ++c) {
      dp[i][c] = dp[i - 1][c];
      if (w[i - 1] <= c) {
        dp[i][c] = max(dp[i][c], dp[i - 1][c - w[i - 1]] + v[i - 1]);
      }
    }
  }
  return dp[n][W];
}`;

function buildKnapsack(input: string): readonly TraceFrame[] {
  const parts = input.split("|");
  if (parts.length !== 3) {
    throw new VisualizationInputError(
      "Định dạng: W | weights | values, ví dụ 7 | 1 3 4 5 | 1 4 5 7.",
    );
  }
  const capacity = Number((parts[0] ?? "").match(/-?\d+/g)?.[0]);
  if (!Number.isInteger(capacity) || capacity < 1 || capacity > 20) {
    throw new VisualizationInputError("Sức chứa W phải trong khoảng 1..20.");
  }
  const weights = validateInts(parts[1] ?? "", {
    fieldVi: "trọng lượng",
    min: 1,
    max: capacity,
    minLength: 1,
    maxLength: 6,
  });
  const values = validateInts(parts[2] ?? "", {
    fieldVi: "giá trị",
    min: 0,
    max: 999,
    minLength: weights.length,
    maxLength: weights.length,
  });
  const n = weights.length;
  const dp: number[][] = Array.from({ length: n + 1 }, () =>
    Array.from({ length: capacity + 1 }, () => 0),
  );
  const trace = new TraceBuilder();

  const table = (
    activeRow: number,
    activeCol: number,
    state: CellState,
    highlightDeps: readonly (readonly [number, number])[] = [],
  ): TraceTable => {
    const depSet = new Set(highlightDeps.map(([r, c]) => `${r}:${c}`));
    const cells: TraceTableCell[] = [];
    let maxValue = 0;
    for (let r = 0; r <= n; r += 1) {
      for (let c = 0; c <= capacity; c += 1) {
        const value = dp[r]?.[c] ?? 0;
        maxValue = Math.max(maxValue, value);
        const cellState: CellState =
          r === activeRow && c === activeCol
            ? state
            : depSet.has(`${r}:${c}`)
              ? "compare"
              : "default";
        cells.push({ row: r, col: c, value, state: cellState });
      }
    }
    return {
      label: "dp[i][c]",
      rowLabels: Array.from({ length: n + 1 }, (_, row) =>
        row === 0 ? "∅" : `món ${row} (w${weights[row - 1]}, v${values[row - 1]})`,
      ),
      colLabels: Array.from({ length: capacity + 1 }, (_, col) => String(col)),
      cells,
      maxValue,
    };
  };

  trace.push({
    codeLine: 3,
    actionVi: "Khởi tạo bảng",
    explanationVi: `Bảng (${n + 1}) × (${capacity + 1}) toàn số 0. Hàng 0 nghĩa là chưa chọn món nào.`,
    table: table(-1, -1, "default"),
  });
  for (let i = 1; i <= n; i += 1) {
    const weight = weights[i - 1] ?? 0;
    const value = values[i - 1] ?? 0;
    for (let c = 0; c <= capacity; c += 1) {
      const skip = dp[i - 1]?.[c] ?? 0;
      let best = skip;
      let explanation = `Không chọn món ${i}: dp[${i}][${c}] = dp[${i - 1}][${c}] = ${skip}.`;
      const deps: [number, number][] = [[i - 1, c]];
      if (weight <= c) {
        const take = (dp[i - 1]?.[c - weight] ?? 0) + value;
        deps.push([i - 1, c - weight]);
        if (take > best) {
          best = take;
          explanation = `Chọn món ${i} (w=${weight}, v=${value}): ${dp[i - 1]?.[c - weight] ?? 0} + ${value} = ${take} > ${skip}.`;
        } else {
          explanation += ` Chọn món ${i} chỉ được ${take}, không tốt hơn.`;
        }
      }
      dp[i]![c] = best;
      trace.push({
        codeLine: weight <= c ? 6 : 5,
        actionVi: `Xét món ${i}, sức chứa ${c}`,
        explanationVi: explanation,
        variables: vars([
          ["i", i],
          ["c", c],
          ["w[i]", weight],
          ["v[i]", value],
          ["dp[i][c]", best],
        ]),
        table: table(i, c, "active", deps),
      });
    }
  }
  trace.push({
    codeLine: 12,
    actionVi: "Đáp án",
    explanationVi: `Giá trị lớn nhất với sức chứa ${capacity} là dp[${n}][${capacity}] = ${dp[n]?.[capacity] ?? 0}.`,
    variables: vars([["answer", dp[n]?.[capacity] ?? 0]]),
    table: table(n, capacity, "found"),
  });
  return trace.frames;
}

const LIS_CODE = `int lis(const vector<int>& a) {
  int n = (int)a.size();
  vector<int> dp(n, 1);
  for (int i = 0; i < n; ++i) {
    for (int j = 0; j < i; ++j) {
      if (a[j] < a[i]) {
        dp[i] = max(dp[i], dp[j] + 1);
      }
    }
  }
  return *max_element(dp.begin(), dp.end());
}`;

function buildLis(input: string): readonly TraceFrame[] {
  const a = validateInts(input, {
    fieldVi: "dãy số",
    min: -99,
    max: 999,
    minLength: 2,
    maxLength: 18,
  });
  const n = a.length;
  const dp = Array.from({ length: n }, () => 1);
  const trace = new TraceBuilder();
  trace.push({
    codeLine: 3,
    actionVi: "Khởi tạo dp",
    explanationVi: "dp[i] = độ dài dãy con tăng dài nhất kết thúc tại i; ban đầu mỗi phần tử là 1.",
    arrays: [
      array("a", makeCells(a)),
      array(
        "dp",
        makeCells(dp, () => "default"),
      ),
    ],
  });
  for (let i = 0; i < n; i += 1) {
    trace.push({
      codeLine: 4,
      actionVi: `Xét i = ${i}`,
      explanationVi: `Tìm j < ${i} sao cho a[j] < a[${i}] để nối dài dãy.`,
      variables: vars([
        ["i", i],
        ["a[i]", a[i] ?? 0],
        ["dp[i]", dp[i] ?? 1],
      ]),
      arrays: [
        array(
          "a",
          makeCells(a, (index) => (index === i ? "active" : index < i ? "sorted" : "default")),
        ),
        array(
          "dp",
          makeCells(dp, (index) => (index === i ? "active" : index < i ? "sorted" : "default")),
        ),
      ],
    });
    for (let j = 0; j < i; j += 1) {
      const aj = a[j] ?? 0;
      const ai = a[i] ?? 0;
      const canExtend = aj < ai;
      const candidate = (dp[j] ?? 1) + 1;
      trace.push({
        codeLine: 6,
        actionVi: `So sánh a[${j}] với a[${i}]`,
        explanationVi: `${aj} ${canExtend ? "<" : "≥"} ${ai}. ${
          canExtend ? `Có thể nối: dp[${j}] + 1 = ${candidate}.` : "Không nối được vì không tăng."
        }`,
        variables: vars([
          ["i", i],
          ["j", j],
          ["a[j]", aj],
          ["a[i]", ai],
          ["candidate", canExtend ? candidate : "—"],
        ]),
        arrays: [
          array(
            "a",
            makeCells(a, (index) =>
              index === j || index === i ? "compare" : index < i ? "sorted" : "default",
            ),
          ),
          array(
            "dp",
            makeCells(dp, (index) => (index === j ? "compare" : index <= i ? "sorted" : "default")),
          ),
        ],
      });
      if (canExtend && candidate > (dp[i] ?? 1)) {
        dp[i] = candidate;
      }
    }
    trace.push({
      codeLine: 8,
      actionVi: `Chốt dp[${i}] = ${dp[i] ?? 1}`,
      explanationVi: `Dãy con tăng dài nhất kết thúc tại ${a[i] ?? 0} có độ dài ${dp[i] ?? 1}.`,
      variables: vars([
        ["i", i],
        ["dp[i]", dp[i] ?? 1],
      ]),
      arrays: [
        array(
          "a",
          makeCells(a, (index) => (index <= i ? "sorted" : "default")),
        ),
        array(
          "dp",
          makeCells(dp, (index) => (index <= i ? "sorted" : "default")),
        ),
      ],
    });
  }
  const answer = Math.max(...dp);
  trace.push({
    codeLine: 11,
    actionVi: "Đáp án",
    explanationVi: `Độ dài LIS là ${answer}. Độ phức tạp O(n²) = ${n}×${n}.`,
    variables: vars([["answer", answer]]),
    arrays: [
      array("a", makeCells(a)),
      array(
        "dp",
        makeCells(dp, (index) => (dp[index] === answer ? "found" : "discarded")),
      ),
    ],
  });
  return trace.frames;
}

/* ------------------------------------------------------------------ */
/* Math / data structures                                              */
/* ------------------------------------------------------------------ */

const SIEVE_CODE = `vector<bool> sieve(int n) {
  vector<bool> isPrime(n + 1, true);
  isPrime[0] = isPrime[1] = false;
  for (int p = 2; p * p <= n; ++p) {
    if (isPrime[p]) {
      for (int m = p * p; m <= n; m += p) {
        isPrime[m] = false;
      }
    }
  }
  return isPrime;
}`;

function buildSieve(input: string): readonly TraceFrame[] {
  const numbers = parseNumbers(input, "n");
  const n = numbers[0];
  if (n === undefined || !Number.isInteger(n) || n < 2 || n > 60) {
    throw new VisualizationInputError("n phải là số nguyên trong khoảng 2..60.");
  }
  const isPrime = Array.from({ length: n + 1 }, () => 1);
  isPrime[0] = 0;
  isPrime[1] = 0;
  const trace = new TraceBuilder();
  trace.push({
    codeLine: 2,
    actionVi: "Khởi tạo",
    explanationVi: `Giả sử mọi số 2..${n} là nguyên tố; loại 0 và 1.`,
    arrays: [
      array(
        "isPrime",
        makeCells(isPrime, (index) => (index <= 1 ? "discarded" : "default")),
      ),
    ],
  });
  for (let p = 2; p * p <= n; p += 1) {
    if (isPrime[p] === 0) continue;
    trace.push({
      codeLine: 5,
      actionVi: `Xét p = ${p}`,
      explanationVi: `${p} vẫn là nguyên tố; gạch các bội từ ${p}×${p}.`,
      variables: vars([["p", p]]),
      arrays: [
        array(
          "isPrime",
          makeCells(isPrime, (index) =>
            index === p ? "active" : index <= 1 ? "discarded" : "default",
          ),
        ),
      ],
    });
    for (let m = p * p; m <= n; m += p) {
      isPrime[m] = 0;
      trace.push({
        codeLine: 6,
        actionVi: `Gạch ${m}`,
        explanationVi: `${m} = bội của ${p} nên không nguyên tố.`,
        variables: vars([
          ["p", p],
          ["m", m],
        ]),
        arrays: [
          array(
            "isPrime",
            makeCells(isPrime, (index) =>
              index === m
                ? "compare"
                : index === p
                  ? "active"
                  : index <= 1 || isPrime[index] === 0
                    ? "discarded"
                    : "default",
            ),
          ),
        ],
      });
    }
  }
  const primes = isPrime
    .map((value, index) => (value === 1 ? index : null))
    .filter((value): value is number => value !== null);
  trace.push({
    codeLine: 11,
    actionVi: "Kết quả",
    explanationVi: `Các số nguyên tố ≤ ${n}: ${primes.join(", ")}.`,
    arrays: [
      array(
        "isPrime",
        makeCells(isPrime, (index) => (isPrime[index] === 1 ? "found" : "discarded")),
      ),
    ],
  });
  return trace.frames;
}

const EUCLID_CODE = `int gcd(int a, int b) {
  while (b != 0) {
    int r = a % b;
    a = b;
    b = r;
  }
  return a;
}`;

function buildEuclid(input: string): readonly TraceFrame[] {
  const numbers = parseNumbers(input, "hai số a b");
  const a0 = numbers[0];
  const b0 = numbers[1];
  if (a0 === undefined || b0 === undefined) {
    throw new VisualizationInputError("Cần nhập hai số a và b.");
  }
  const a = Math.abs(a0);
  const b = Math.abs(b0);
  if (a > 1e9 || b > 1e9) throw new VisualizationInputError("Giữ mỗi số ≤ 1e9 để hiển thị.");
  const trace = new TraceBuilder();
  let x = a;
  let y = b;
  trace.push({
    codeLine: 2,
    actionVi: "Bắt đầu",
    explanationVi: `Tính gcd(${x}, ${y}) bằng thuật toán Euclid.`,
    variables: vars([
      ["a", x],
      ["b", y],
    ]),
  });
  while (y !== 0) {
    const r = x % y;
    trace.push({
      codeLine: 3,
      actionVi: `r = ${x} % ${y} = ${r}`,
      explanationVi: `gcd(${x}, ${y}) = gcd(${y}, ${r}) vì ước chung không đổi.`,
      variables: vars([
        ["a", x],
        ["b", y],
        ["r", r],
      ]),
    });
    x = y;
    y = r;
    trace.push({
      codeLine: 4,
      actionVi: "Cập nhật",
      explanationVi: `Gán a = ${x}, b = ${y}.`,
      variables: vars([
        ["a", x],
        ["b", y],
      ]),
    });
  }
  trace.push({
    codeLine: 7,
    actionVi: "Kết quả",
    explanationVi: `gcd = ${x}. Số bước là O(log max(a,b)).`,
    variables: vars([["gcd", x]]),
  });
  return trace.frames;
}

const TWO_POINTERS_CODE = `pair<int,int> twoSum(const vector<int>& a, int target) {
  int lo = 0, hi = (int)a.size() - 1;
  while (lo < hi) {
    int sum = a[lo] + a[hi];
    if (sum == target) return {lo, hi};
    if (sum < target) ++lo;
    else --hi;
  }
  return {-1, -1};
}`;

function buildTwoPointers(input: string): readonly TraceFrame[] {
  const { target, values: a } = splitSearchInput(input, true);
  const trace = new TraceBuilder();
  let lo = 0;
  let hi = a.length - 1;
  trace.push({
    codeLine: 2,
    actionVi: "Khởi tạo",
    explanationVi: `Tìm hai số trong dãy đã sắp xếp có tổng ${target}.`,
    variables: vars([
      ["lo", lo],
      ["hi", hi],
    ]),
    arrays: [array("a", makeCells(a))],
  });
  while (lo < hi) {
    const sum = (a[lo] ?? 0) + (a[hi] ?? 0);
    trace.push({
      codeLine: 4,
      actionVi: `Tổng ${a[lo] ?? 0} + ${a[hi] ?? 0} = ${sum}`,
      explanationVi: `${sum} ${sum === target ? "bằng" : sum < target ? "nhỏ hơn" : "lớn hơn"} target ${target}.`,
      variables: vars([
        ["lo", lo],
        ["hi", hi],
        ["sum", sum],
        ["target", target],
      ]),
      arrays: [
        array(
          "a",
          makeCells(a, (index) =>
            index === lo || index === hi
              ? sum === target
                ? "found"
                : "compare"
              : index > lo && index < hi
                ? "default"
                : "discarded",
          ),
        ),
      ],
    });
    if (sum === target) {
      trace.push({
        codeLine: 5,
        actionVi: "Tìm thấy",
        explanationVi: `Trả về cặp chỉ số (${lo}, ${hi}) với tổng đúng bằng ${target}.`,
        variables: vars([["result", `(${lo}, ${hi})`]]),
        arrays: [
          array(
            "a",
            makeCells(a, (index) => (index === lo || index === hi ? "found" : "discarded")),
          ),
        ],
      });
      return trace.frames;
    }
    if (sum < target) {
      lo += 1;
    } else {
      hi -= 1;
    }
  }
  trace.push({
    codeLine: 8,
    actionVi: "Không có cặp",
    explanationVi: `Không tìm thấy cặp nào có tổng ${target}.`,
    variables: vars([["result", "(-1, -1)"]]),
    arrays: [
      array(
        "a",
        makeCells(a, () => "discarded"),
      ),
    ],
  });
  return trace.frames;
}

const FENWICK_CODE = `struct Fenwick {
  int n; vector<int> bit;
  Fenwick(const vector<int>& a) : n(a.size()), bit(n + 1, 0) {
    for (int i = 0; i < n; ++i) update(i + 1, a[i]);
  }
  void update(int i, int delta) {
    for (; i <= n; i += i & -i) bit[i] += delta;
  }
  int query(int i) {
    int sum = 0;
    for (; i > 0; i -= i & -i) sum += bit[i];
    return sum;
  }
};`;

function buildFenwick(input: string): readonly TraceFrame[] {
  const parts = input.split("|");
  if (parts.length !== 2) {
    throw new VisualizationInputError("Định dạng: dãy số | chỉ số truy vấn, ví dụ 1 2 3 4 5 | 3.");
  }
  const a = validateInts(parts[0] ?? "", {
    fieldVi: "dãy số",
    min: -99,
    max: 99,
    minLength: 1,
    maxLength: 12,
  });
  const queryValues = parseNumbers(parts[1] ?? "", "chỉ số truy vấn");
  const queryIndex = queryValues[0];
  if (queryIndex === undefined || queryIndex < 1 || queryIndex > a.length) {
    throw new VisualizationInputError(`Chỉ số truy vấn phải trong khoảng 1..${a.length}.`);
  }
  const n = a.length;
  const bit = Array.from({ length: n + 1 }, () => 0);
  const trace = new TraceBuilder();

  trace.push({
    codeLine: 3,
    actionVi: "Khởi tạo",
    explanationVi: `Cây Fenwick rỗng cho mảng ${n} phần tử; bit[1..${n}] quản lý các đoạn có độ dài lowbit.`,
    arrays: [array("a", makeCells(a)), array("bit", makeCells(bit.slice(1)))],
  });

  const update = (index: number, delta: number): void => {
    const visited: number[] = [];
    for (let i = index; i <= n; i += i & -i) {
      bit[i] = (bit[i] ?? 0) + delta;
      visited.push(i);
    }
    trace.push({
      codeLine: 7,
      actionVi: `Cập nhật chỉ số ${index} (+${delta})`,
      explanationVi: `Các nút bị ảnh hưởng: ${visited.join(", ")}. Mỗi bước nhảy i += lowbit(i).`,
      variables: vars([
        ["i", index],
        ["delta", delta],
      ]),
      arrays: [
        array(
          "a",
          makeCells(a, (cell) => (cell === index - 1 ? "active" : "default")),
        ),
        array(
          "bit",
          makeCells(bit.slice(1), (cell) => (visited.includes(cell + 1) ? "active" : "default")),
        ),
      ],
    });
  };

  for (let i = 0; i < n; i += 1) {
    update(i + 1, a[i] ?? 0);
  }

  let sum = 0;
  const visited: number[] = [];
  for (let i = queryIndex; i > 0; i -= i & -i) {
    sum += bit[i] ?? 0;
    visited.push(i);
    trace.push({
      codeLine: 11,
      actionVi: `Truy vấn nút ${i}`,
      explanationVi: `Cộng bit[${i}] = ${bit[i] ?? 0}; tổng tạm = ${sum}. Nhảy tiếp i -= lowbit(i) = ${i - (i & -i)}.`,
      variables: vars([
        ["i", i],
        ["bit[i]", bit[i] ?? 0],
        ["sum", sum],
      ]),
      arrays: [
        array(
          "a",
          makeCells(a, (cell) => (cell < queryIndex ? "sorted" : "default")),
        ),
        array(
          "bit",
          makeCells(bit.slice(1), (cell) => (visited.includes(cell + 1) ? "found" : "default")),
        ),
      ],
    });
  }
  trace.push({
    codeLine: 12,
    actionVi: "Kết quả",
    explanationVi: `Tổng tiền tố a[1..${queryIndex}] = ${sum}, tính trong O(log n) bước.`,
    variables: vars([["answer", sum]]),
    arrays: [
      array(
        "a",
        makeCells(a, (cell) => (cell < queryIndex ? "found" : "default")),
      ),
      array(
        "bit",
        makeCells(bit.slice(1), (cell) => (visited.includes(cell + 1) ? "found" : "default")),
      ),
    ],
  });
  return trace.frames;
}

/* ------------------------------------------------------------------ */
/* Registry                                                            */
/* ------------------------------------------------------------------ */

const CORE_VISUALIZER_BASE: readonly VisualizerDefinition[] = [
  {
    id: "bubble-sort",
    titleVi: "Sắp xếp nổi bọt",
    category: "Sắp xếp",
    descriptionVi: "So sánh và đổi chỗ các cặp kề nhau, đẩy dần phần tử lớn nhất về cuối dãy.",
    defaultInput: "5 1 4 2 8",
    inputHintVi: "2..18 số nguyên trong [-99, 999], cách nhau bởi khoảng trắng.",
    complexityVi: "Thời gian O(n²), bộ nhớ O(1), ổn định.",
    code: BUBBLE_CODE,
    build: buildBubbleSort,
  },
  {
    id: "selection-sort",
    titleVi: "Sắp xếp chọn",
    category: "Sắp xếp",
    descriptionVi: "Mỗi lượt chọn phần tử nhỏ nhất trong đoạn chưa sắp xếp và đưa về đầu đoạn.",
    defaultInput: "64 25 12 22 11",
    inputHintVi: "2..18 số nguyên trong [-99, 999].",
    complexityVi: "Thời gian O(n²), bộ nhớ O(1), không ổn định.",
    code: SELECTION_CODE,
    build: buildSelectionSort,
  },
  {
    id: "insertion-sort",
    titleVi: "Sắp xếp chèn",
    category: "Sắp xếp",
    descriptionVi: "Chèn từng phần tử vào đúng vị trí trong đoạn đã sắp xếp bên trái.",
    defaultInput: "12 11 13 5 6",
    inputHintVi: "2..18 số nguyên trong [-99, 999].",
    complexityVi: "Thời gian O(n²), tốt nhất O(n) khi đã sắp xếp; bộ nhớ O(1), ổn định.",
    code: INSERTION_CODE,
    build: buildInsertionSort,
  },
  {
    id: "merge-sort",
    titleVi: "Sắp xếp trộn",
    category: "Sắp xếp",
    descriptionVi: "Chia đôi mảng, sắp xếp hai nửa rồi trộn hai dãy đã có thứ tự.",
    defaultInput: "38 27 43 3 9 82 10",
    inputHintVi: "2..16 số nguyên trong [-99, 999].",
    complexityVi: "Thời gian O(n log n), bộ nhớ O(n), ổn định.",
    code: MERGE_CODE,
    build: buildMergeSort,
  },
  {
    id: "quick-sort",
    titleVi: "Sắp xếp nhanh",
    category: "Sắp xếp",
    descriptionVi: "Phân hoạch quanh chốt (Lomuto) rồi đệ quy sắp xếp hai vùng.",
    defaultInput: "10 7 8 9 1 5",
    inputHintVi: "2..16 số nguyên trong [-99, 999].",
    complexityVi: "Trung bình O(n log n), xấu nhất O(n²), bộ nhớ O(log n) cho đệ quy.",
    code: QUICK_CODE,
    build: buildQuickSort,
  },
  {
    id: "binary-search",
    titleVi: "Tìm kiếm nhị phân",
    category: "Tìm kiếm",
    descriptionVi: "Liên tục thu hẹp khoảng tìm kiếm trên dãy đã sắp xếp.",
    defaultInput: "7 | 1 3 5 7 9 11",
    inputHintVi: "target | dãy đã sắp xếp tăng dần, ví dụ 7 | 1 3 5 7 9.",
    complexityVi: "Thời gian O(log n), bộ nhớ O(1).",
    code: BINARY_SEARCH_CODE,
    build: buildBinarySearch,
  },
  {
    id: "linear-search",
    titleVi: "Tìm kiếm tuần tự",
    category: "Tìm kiếm",
    descriptionVi: "Duyệt lần lượt từng phần tử cho đến khi gặp target.",
    defaultInput: "9 | 4 1 9 2 7",
    inputHintVi: "target | dãy số bất kỳ, ví dụ 9 | 4 1 9 2 7.",
    complexityVi: "Thời gian O(n), bộ nhớ O(1).",
    code: LINEAR_SEARCH_CODE,
    build: buildLinearSearch,
  },
  {
    id: "bfs",
    titleVi: "Duyệt đồ thị theo chiều rộng (BFS)",
    category: "Đồ thị",
    descriptionVi:
      "Duyệt theo từng lớp bằng hàng đợi; tính khoảng cách ngắn nhất trên đồ thị không trọng số.",
    defaultInput: "6 6 0 | 0 1  0 2  1 3  2 3  3 4  4 5",
    inputHintVi: "n m start | danh sách m cạnh u v (vô hướng). n ≤ 12.",
    complexityVi: "Thời gian O(n + m), bộ nhớ O(n + m).",
    code: BFS_CODE,
    build: buildBfs,
  },
  {
    id: "dfs",
    titleVi: "Duyệt đồ thị theo chiều sâu (DFS)",
    category: "Đồ thị",
    descriptionVi: "Đi sâu tối đa theo từng nhánh rồi quay lui; duyệt mọi thành phần liên thông.",
    defaultInput: "6 6 0 | 0 1  0 2  1 3  2 3  3 4  4 5",
    inputHintVi: "n m start | danh sách m cạnh u v (vô hướng). n ≤ 12.",
    complexityVi: "Thời gian O(n + m), bộ nhớ O(n) cho đệ quy.",
    code: DFS_CODE,
    build: buildDfs,
  },
  {
    id: "knapsack",
    titleVi: "Ba lô 0/1 (quy hoạch động)",
    category: "Quy hoạch động",
    descriptionVi: "Bảng dp[i][c]: giá trị lớn nhất khi xét i món đầu với sức chứa c.",
    defaultInput: "7 | 1 3 4 5 | 1 4 5 7",
    inputHintVi: "W | trọng lượng | giá trị. W ≤ 20, tối đa 6 món.",
    complexityVi: "Thời gian O(nW), bộ nhớ O(nW).",
    code: KNAPSACK_CODE,
    build: buildKnapsack,
  },
  {
    id: "lis",
    titleVi: "Dãy con tăng dài nhất (O(n²))",
    category: "Quy hoạch động",
    descriptionVi: "dp[i] là độ dài dãy con tăng dài nhất kết thúc tại i.",
    defaultInput: "10 9 2 5 3 7 101 18",
    inputHintVi: "2..18 số nguyên trong [-99, 999].",
    complexityVi: "Thời gian O(n²), bộ nhớ O(n).",
    code: LIS_CODE,
    build: buildLis,
  },
  {
    id: "sieve",
    titleVi: "Sàng Eratosthenes",
    category: "Toán",
    descriptionVi: "Đánh dấu bội của từng số nguyên tố để tìm mọi số nguyên tố ≤ n.",
    defaultInput: "30",
    inputHintVi: "Một số nguyên n trong khoảng 2..60.",
    complexityVi: "Thời gian O(n log log n), bộ nhớ O(n).",
    code: SIEVE_CODE,
    build: buildSieve,
  },
  {
    id: "euclid",
    titleVi: "Ước chung lớn nhất (Euclid)",
    category: "Toán",
    descriptionVi: "Lặp phép chia dư đến khi số dư bằng 0; ước chung lớn nhất không đổi.",
    defaultInput: "252 105",
    inputHintVi: "Hai số nguyên không âm, mỗi số ≤ 1e9.",
    complexityVi: "Thời gian O(log min(a,b)), bộ nhớ O(1).",
    code: EUCLID_CODE,
    build: buildEuclid,
  },
  {
    id: "two-pointers",
    titleVi: "Hai con trỏ: cặp có tổng cho trước",
    category: "Tìm kiếm",
    descriptionVi: "Trên dãy đã sắp xếp, dời con trỏ trái/phải để tìm cặp có tổng bằng target.",
    defaultInput: "9 | 1 2 4 5 7 11",
    inputHintVi: "target | dãy đã sắp xếp tăng dần.",
    complexityVi: "Thời gian O(n), bộ nhớ O(1).",
    code: TWO_POINTERS_CODE,
    build: buildTwoPointers,
  },
  {
    id: "fenwick",
    titleVi: "Cây Fenwick: cập nhật và truy vấn",
    category: "Cấu trúc dữ liệu",
    descriptionVi:
      "Xây cây BIT bằng các phép cộng điểm, sau đó tính tổng tiền tố bằng nhảy lowbit.",
    defaultInput: "1 2 3 4 5 | 3",
    inputHintVi: "dãy số | chỉ số truy vấn, ví dụ 1 2 3 4 5 | 3.",
    complexityVi: "Cập nhật O(log n), truy vấn O(log n), bộ nhớ O(n).",
    code: FENWICK_CODE,
    build: buildFenwick,
  },
];

type VisualizerMetadata = Partial<
  Pick<
    VisualizerDefinition,
    | "inputKind"
    | "presets"
    | "supportsRandom"
    | "minSize"
    | "maxSize"
    | "generate"
    | "wikiIds"
    | "lessonIds"
    | "problemIds"
    | "tags"
  >
>;

function targetArrayInput(config: {
  size: number;
  seed: number;
  order: "random" | "ascending" | "descending";
}): { target: number; values: number[] } {
  const values = config.order === "ascending"
    ? Array.from({ length: config.size }, (_, index) => index + 1)
    : config.order === "descending"
      ? Array.from({ length: config.size }, (_, index) => config.size - index)
      : generateArrayInput(config, 1, Math.max(20, config.size * 3))
          .split(" ")
          .map(Number);
  const random = createSeededRandom(config.seed + 104729);
  return { target: values[Math.floor(random() * values.length)] ?? values[0] ?? 1, values };
}

const CORE_METADATA: Readonly<Record<string, VisualizerMetadata>> = {
  "bubble-sort": {
    inputKind: "numbers",
    supportsRandom: true,
    minSize: 2,
    maxSize: 18,
    generate: (config) => generateArrayInput(config, -30, 60),
    wikiIds: ["wiki-cpp-stl-algorithms"],
    lessonIds: ["sorting"],
    problemIds: ["cses:1621"],
    tags: ["sắp xếp", "so sánh", "cơ bản"],
  },
  "selection-sort": {
    inputKind: "numbers",
    supportsRandom: true,
    minSize: 2,
    maxSize: 18,
    generate: (config) => generateArrayInput(config, -30, 60),
    wikiIds: ["wiki-cpp-stl-algorithms"],
    lessonIds: ["sorting"],
    problemIds: ["cses:1621"],
    tags: ["sắp xếp", "chọn", "cơ bản"],
  },
  "insertion-sort": {
    inputKind: "numbers",
    supportsRandom: true,
    minSize: 2,
    maxSize: 18,
    generate: (config) => generateArrayInput(config, -30, 60),
    wikiIds: ["wiki-cpp-stl-algorithms"],
    lessonIds: ["sorting"],
    problemIds: ["cses:1621"],
    tags: ["sắp xếp", "chèn", "cơ bản"],
  },
  "merge-sort": {
    inputKind: "numbers",
    supportsRandom: true,
    minSize: 2,
    maxSize: 16,
    generate: (config) => generateArrayInput(config, -30, 60),
    wikiIds: ["wiki-cpp-divide-conquer"],
    lessonIds: ["sorting"],
    problemIds: ["cses:1621"],
    tags: ["sắp xếp", "chia để trị"],
  },
  "quick-sort": {
    inputKind: "numbers",
    supportsRandom: true,
    minSize: 2,
    maxSize: 16,
    generate: (config) => generateArrayInput(config, -30, 60),
    wikiIds: ["wiki-cpp-divide-conquer"],
    lessonIds: ["sorting"],
    problemIds: ["cses:1621"],
    tags: ["sắp xếp", "chia để trị", "phân hoạch"],
  },
  "binary-search": {
    inputKind: "search",
    supportsRandom: true,
    minSize: 2,
    maxSize: 18,
    generate: (config) => {
      const { target, values } = targetArrayInput({ ...config, order: "ascending" });
      return `${target} | ${values.join(" ")}`;
    },
    wikiIds: ["wiki-cpp-binary-search"],
    lessonIds: ["binary-search"],
    problemIds: ["cses:1640"],
    tags: ["tìm kiếm", "logarithm"],
  },
  "linear-search": {
    inputKind: "search",
    supportsRandom: true,
    minSize: 2,
    maxSize: 18,
    generate: (config) => {
      const { target, values } = targetArrayInput(config);
      return `${target} | ${values.join(" ")}`;
    },
    wikiIds: ["wiki-cpp-brute-force"],
    lessonIds: ["binary-search"],
    problemIds: ["cses:1083"],
    tags: ["tìm kiếm", "duyệt"],
  },
  bfs: {
    inputKind: "graph",
    supportsRandom: true,
    minSize: 2,
    maxSize: 10,
    generate: (config) => generateGraphInput(config),
    wikiIds: ["wiki-cpp-graph-bfs"],
    lessonIds: ["bfs"],
    problemIds: ["cses:1193", "cses:1194"],
    tags: ["đồ thị", "hàng đợi", "đường đi ngắn nhất"],
  },
  dfs: {
    inputKind: "graph",
    supportsRandom: true,
    minSize: 2,
    maxSize: 10,
    generate: (config) => generateGraphInput(config),
    wikiIds: ["wiki-cpp-graph-dfs"],
    lessonIds: ["dfs"],
    problemIds: ["cses:1669"],
    tags: ["đồ thị", "đệ quy", "thành phần liên thông"],
  },
  knapsack: {
    inputKind: "knapsack",
    supportsRandom: false,
    wikiIds: ["wiki-cpp-knapsack"],
    lessonIds: ["knapsack"],
    problemIds: ["cses:1158"],
    tags: ["quy hoạch động", "ba lô"],
  },
  lis: {
    inputKind: "numbers",
    supportsRandom: true,
    minSize: 2,
    maxSize: 18,
    generate: (config) => generateArrayInput(config, -20, 80),
    wikiIds: ["wiki-cpp-dp-1d"],
    lessonIds: ["lis"],
    problemIds: ["cses:1145"],
    tags: ["quy hoạch động", "dãy con"],
  },
  sieve: {
    inputKind: "numbers",
    supportsRandom: false,
    wikiIds: ["wiki-cpp-primes-sieve"],
    lessonIds: ["primality-factors"],
    problemIds: ["cses:3396"],
    tags: ["toán", "số nguyên tố"],
  },
  euclid: {
    inputKind: "custom",
    supportsRandom: false,
    wikiIds: ["wiki-cpp-gcd-euclid"],
    lessonIds: ["modular-arithmetic"],
    problemIds: ["cses:1081"],
    tags: ["toán", "gcd"],
  },
  "two-pointers": {
    inputKind: "search",
    supportsRandom: true,
    minSize: 2,
    maxSize: 18,
    generate: (config) => {
      const { target, values } = targetArrayInput({ ...config, order: "ascending" });
      return `${target} | ${values.join(" ")}`;
    },
    wikiIds: ["wiki-cpp-brute-force"],
    lessonIds: ["two-pointers"],
    problemIds: ["cses:1640"],
    tags: ["hai con trỏ", "tìm kiếm"],
  },
  fenwick: {
    inputKind: "custom",
    supportsRandom: false,
    wikiIds: ["wiki-cpp-fenwick-segment"],
    lessonIds: ["fenwick-tree"],
    problemIds: ["cses:1648"],
    tags: ["cấu trúc dữ liệu", "tổng tiền tố"],
  },
};

const CORE_VISUALIZERS: readonly VisualizerDefinition[] = CORE_VISUALIZER_BASE.map((definition) => ({
  ...definition,
  ...CORE_METADATA[definition.id],
}));

export const VISUALIZERS: readonly VisualizerDefinition[] = [
  ...CORE_VISUALIZERS,
  ...STRUCTURE_VISUALIZERS,
  ...EXTRA_ALGORITHM_VISUALIZERS,
];

export const VISUALIZER_CATEGORIES: readonly VisualizerCategory[] = [
  "Sắp xếp",
  "Tìm kiếm",
  "Đồ thị",
  "Quy hoạch động",
  "Cấu trúc dữ liệu",
  "Toán",
  "Chuỗi",
];

/** Single shared engine instance used by the UI and tests. */
export const simulationEngine = new SimulationEngine(VISUALIZERS);

export function getVisualizer(id: string): VisualizerDefinition | undefined {
  return simulationEngine.get(id);
}

export interface Visualization {
  definition: VisualizerDefinition;
  trace: AlgorithmTrace;
}

export function buildVisualization(
  id: string,
  input?: string,
  options?: { seed?: number },
): Visualization {
  return simulationEngine.build({ algorithmId: id, input, seed: options?.seed });
}
