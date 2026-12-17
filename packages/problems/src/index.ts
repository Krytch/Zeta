import type { TestCase } from "@platform/shared-types";

export type ProblemDifficulty = "starter" | "easy" | "medium" | "hard";

export interface ProblemHint {
  concept: string;
  noteVi: string;
  /** Optional in-app lesson id (Wiki/bài học) to open. */
  lessonId?: string;
  /** Optional in-app visualizer id to open. */
  visualizerId?: string;
}

export interface ProblemSubtaskDef {
  id: string;
  nameVi: string;
  points: number;
  testCaseIds: readonly string[];
}

export interface BuiltinProblem {
  id: string;
  titleVi: string;
  statementVi: string;
  inputVi: string;
  outputVi: string;
  difficulty: ProblemDifficulty;
  tags: readonly string[];
  /** True when this entry was projected from a server-managed problem (public samples only). */
  official?: boolean;
  /** C++17 sample/starter solution (required for C++ problems). */
  sampleCodeCpp17?: string;
  /** Python sample/starter solution (required for Python problems). */
  sampleCodePython?: string;
  /** "cpp" (default) or "python". */
  language?: "cpp" | "python";
  /** Concept hints (no solution). */
  hints?: readonly ProblemHint[];
  /** Optional explicit subtasks. If omitted, subtasks are derived deterministically from real tests. */
  subtasks?: readonly ProblemSubtaskDef[];
  tests: readonly TestCase[]; // >= 10, used for % scoring
}

/**
 * Hints are language-scoped: a C++ problem must never open a Python lesson and
 * vice versa. Only link a lesson when it actually teaches the tag's concept.
 */
const CPP_TAG_HINTS: Record<string, ProblemHint> = {
  io: { concept: "Nhập/xuất", noteVi: "Đọc đúng định dạng input và in đúng output (không in thừa).", lessonId: "cpp-io" },
  math: { concept: "Toán cơ bản", noteVi: "Dùng phép toán/số học cơ bản; chú ý kiểu số và biên." },
  loop: { concept: "Vòng lặp", noteVi: "Duyệt tuần tự qua dãy/khoảng giá trị bằng for/while." },
  if: { concept: "Điều kiện", noteVi: "Kiểm tra điều kiện biên và thứ tự nhánh trước khi xử lý." },
  string: { concept: "Chuỗi", noteVi: "Xử lý ký tự/chuỗi; chú ý chỉ số và ký tự đặc biệt." },
  array: { concept: "Mảng", noteVi: "Lưu và duyệt dãy phần tử; chú ý chỉ số 0-based." },
  prefix: { concept: "Prefix sum / tích luỹ", noteVi: "Tính trước tổng/tích luỹ để trả lời nhanh.", lessonId: "prefix-sum" },
  "prefix-sum": { concept: "Prefix sum / tích luỹ", noteVi: "Tính trước tổng/tích luỹ để trả lời truy vấn đoạn nhanh.", lessonId: "prefix-sum" },
  sorting: { concept: "Sắp xếp", noteVi: "Sắp xếp dữ liệu để xử lý dễ hơn; cân nhắc độ phức tạp.", lessonId: "sorting", visualizerId: "bubble-sort" },
  search: { concept: "Tìm kiếm", noteVi: "Tìm phần tử/giá trị thoả điều kiện; dùng tìm kiếm nhị phân khi dữ liệu có thứ tự.", lessonId: "binary-search", visualizerId: "binary-search" },
  "binary-search": { concept: "Tìm kiếm nhị phân", noteVi: "Áp dụng khi không gian tìm kiếm có tính đơn điệu.", lessonId: "binary-search", visualizerId: "binary-search" },
  dp: { concept: "Quy hoạch động", noteVi: "Chia bài toán thành trạng thái con và lưu kết quả.", lessonId: "dp-basics" },
  graph: { concept: "Đồ thị", noteVi: "Mô hình hoá quan hệ đỉnh-cạnh; chọn BFS/DFS phù hợp.", visualizerId: "bfs" },
  bfs: { concept: "BFS", noteVi: "Duyệt theo tầng; phù hợp đường đi ít cạnh nhất trên đồ thị không trọng số.", lessonId: "bfs", visualizerId: "bfs" },
  dfs: { concept: "DFS", noteVi: "Duyệt sâu để khám phá thành phần/đường đi.", lessonId: "dfs", visualizerId: "dfs" },
  greedy: { concept: "Tham lam", noteVi: "Chọn quyết định tốt nhất cục bộ; cần lý do đúng đắn." },
  stack: { concept: "Ngăn xếp (Stack)", noteVi: "LIFO; hữu ích cho ngoặc, biểu thức, next greater.", lessonId: "stack-queue" },
  "two-pointers": { concept: "Hai con trỏ", noteVi: "Dời hai con trỏ trên dãy đã sắp xếp hoặc đoạn liên tiếp.", lessonId: "two-pointers", visualizerId: "two-pointers" },
  two_pointers: { concept: "Hai con trỏ", noteVi: "Dời hai con trỏ trên dãy đã sắp xếp hoặc đoạn liên tiếp.", lessonId: "two-pointers", visualizerId: "two-pointers" },
  "number-theory": { concept: "Số học", noteVi: "Kiểm tra nguyên tố/phân tích thừa số; chú ý biên và tràn số.", lessonId: "primality-factors" },
  bit: { concept: "Bit manipulation", noteVi: "Dùng phép AND/OR/XOR/shift; kiểm tra bit thứ k bằng (x >> k) & 1." },
  geometry: { concept: "Hình học cơ bản", noteVi: "Dùng công thức toạ độ/khoảng cách; cẩn thận sai số.", lessonId: "geometry-basics" },
};

const PY_TAG_HINTS: Record<string, ProblemHint> = {
  python: { concept: "Python 3", noteVi: "Chạy chương trình Python, chú ý thụt lề và kiểu dữ liệu.", lessonId: "py-intro" },
  io: { concept: "Nhập/xuất", noteVi: "Đọc đúng định dạng input và in đúng output (không in thừa).", lessonId: "py-io" },
  math: { concept: "Toán & kiểu số", noteVi: "Dùng int/float đúng chỗ; chú ý chia nguyên // và chia thực /.", lessonId: "py-io" },
  loop: { concept: "Vòng lặp", noteVi: "Duyệt tuần tự qua dãy/khoảng giá trị bằng for/while.", lessonId: "py-control" },
  if: { concept: "Điều kiện", noteVi: "Dùng if/elif/else; chú ý thứ tự kiểm tra và giá trị biên.", lessonId: "py-control" },
  string: { concept: "Chuỗi", noteVi: "Xử lý ký tự/chuỗi; chú ý chỉ số và các hàm str.", lessonId: "py-strings" },
  list: { concept: "List", noteVi: "Duyệt list, dùng append/sum/max/min; chú ý chỉ số 0-based.", lessonId: "py-lists" },
  array: { concept: "List", noteVi: "Duyệt list, dùng append/sum/max/min; chú ý chỉ số 0-based.", lessonId: "py-lists" },
  set: { concept: "Set", noteVi: "Dùng set để loại trùng/kiểm tra tồn tại, trung bình O(1).", lessonId: "py-dicts" },
  sorting: { concept: "Sắp xếp", noteVi: "Dùng sorted()/list.sort(); cân nhắc khoá sắp xếp.", lessonId: "py-lists", visualizerId: "bubble-sort" },
  search: { concept: "Tìm kiếm", noteVi: "Tìm tuần tự hoặc tìm kiếm nhị phân khi dãy đã sắp xếp.", lessonId: "py-lists", visualizerId: "binary-search" },
  "binary-search": { concept: "Tìm kiếm nhị phân", noteVi: "Áp dụng khi không gian tìm kiếm có tính đơn điệu.", visualizerId: "binary-search" },
  stack: { concept: "Ngăn xếp (Stack)", noteVi: "Dùng list làm stack với append/pop ở cuối.", lessonId: "py-lists" },
  "two-pointers": { concept: "Hai con trỏ", noteVi: "Dời hai con trỏ trên dãy đã sắp xếp hoặc đoạn liên tiếp.", visualizerId: "two-pointers" },
  two_pointers: { concept: "Hai con trỏ", noteVi: "Dời hai con trỏ trên dãy đã sắp xếp hoặc đoạn liên tiếp.", visualizerId: "two-pointers" },
  graph: { concept: "Đồ thị", noteVi: "Mô hình hoá quan hệ đỉnh-cạnh; chọn BFS/DFS phù hợp.", visualizerId: "bfs" },
  bfs: { concept: "BFS", noteVi: "Duyệt theo tầng; phù hợp đường đi ít cạnh nhất trên đồ thị không trọng số.", visualizerId: "bfs" },
  dfs: { concept: "DFS", noteVi: "Duyệt sâu để khám phá thành phần/đường đi.", visualizerId: "dfs" },
  dp: { concept: "Quy hoạch động", noteVi: "Chia bài toán thành trạng thái con và lưu kết quả." },
  greedy: { concept: "Tham lam", noteVi: "Chọn quyết định tốt nhất cục bộ; cần lý do đúng đắn." },
};

export function hintsForProblem(problem: BuiltinProblem): readonly ProblemHint[] {
  if (problem.hints && problem.hints.length > 0) return problem.hints;
  const table = (problem.language ?? "cpp") === "python" ? PY_TAG_HINTS : CPP_TAG_HINTS;
  const out: ProblemHint[] = [];
  const seen = new Set<string>();
  for (const tag of problem.tags) {
    const h = table[tag];
    if (h && !seen.has(h.concept)) {
      seen.add(h.concept);
      out.push(h);
    }
  }
  if (out.length === 0)
    out.push({
      concept: "Phân tích bài toán",
      noteVi: "Xác định input/output, ràng buộc, rồi chọn cấu trúc dữ liệu/thuật toán phù hợp.",
    });
  return out;
}

function t(id: string, name: string, input: string, expectedOutput: string): TestCase {
  return { id, name, input, expectedOutput };
}


/**
 * Deterministic subtask split from real tests (no fake/hidden tests).
 * - <=3 tests: 1 subtask (100%)
 * - otherwise: 3 subtasks by position (30/30/40), preserving original test order.
 */
export function subtasksForTests(
  tests: readonly TestCase[],
  subtasks?: readonly ProblemSubtaskDef[],
): readonly ProblemSubtaskDef[] {
  if (subtasks && subtasks.length > 0) return subtasks;
  if (tests.length === 0) return [];
  if (tests.length <= 3) {
    return [{ id: "sub-all", nameVi: "Toàn bộ test", points: 100, testCaseIds: tests.map((t) => t.id) }];
  }
  const n = tests.length;
  const a = Math.max(1, Math.floor(n / 3));
  const b = Math.max(a + 1, Math.floor((2 * n) / 3));
  const g1 = tests.slice(0, a);
  const g2 = tests.slice(a, b);
  const g3 = tests.slice(b);
  const groups = [g1, g2, g3].filter((g) => g.length > 0);
  const names = ["Cơ bản / mẫu", "Trường hợp thường", "Biên / kiểm tra mạnh"];
  const points = groups.length === 3 ? [30, 30, 40] : groups.length === 2 ? [50, 50] : [100];
  return groups.map((g, i) => ({
    id: `sub-${i + 1}`,
    nameVi: names[i] ?? `Nhóm ${i + 1}`,
    points: points[i] ?? 0,
    testCaseIds: g.map((t) => t.id),
  }));
}

export function subtasksForProblem(problem: BuiltinProblem): readonly ProblemSubtaskDef[] {
  return subtasksForTests(problem.tests, problem.subtasks);
}

export const BUILTIN_PROBLEMS: readonly BuiltinProblem[] = [
  {
    id: "p-sum-ab",
    titleVi: "Tổng A + B",
    statementVi: "Cho hai số nguyên A và B. Hãy in giá trị A + B.",
    inputVi: "Một dòng chứa hai số nguyên A và B.",
    outputVi: "Một số nguyên là A + B.",
    difficulty: "starter",
    tags: ["io", "math"],
    sampleCodeCpp17: `#include <bits/stdc++.h>
using namespace std;
int main() {
    ios::sync_with_stdio(false);
    cin.tie(NULL);
    long long a, b;
    if (!(cin >> a >> b)) return 0;
    cout << a + b;
    return 0;
}
`,
    tests: [
      t("t1", "Mẫu", "1 2\n", "3"),
      t("t2", "Âm dương", "-5 2\n", "-3"),
      t("t3", "Hai âm", "-7 -8\n", "-15"),
      t("t4", "Không", "0 0\n", "0"),
      t("t5", "Lớn", "1000000000 1000000000\n", "2000000000"),
      t("t6", "Trộn", "999 -1000\n", "-1"),
      t("t7", "Đơn", "42 0\n", "42"),
      t("t8", "Đơn 2", "0 -42\n", "-42"),
      t("t9", "Biên", "2147483647 -1\n", "2147483646"),
      t("t10", "Biên âm", "-2147483648 1\n", "-2147483647"),
    ],
  },
  {
    id: "p-max-array",
    titleVi: "Giá trị lớn nhất trong mảng",
    statementVi: "Cho n số nguyên. In giá trị lớn nhất.",
    inputVi: "Dòng 1: n. Dòng 2: n số nguyên.",
    outputVi: "Giá trị lớn nhất.",
    difficulty: "starter",
    tags: ["array", "loop"],
    sampleCodeCpp17: `#include <bits/stdc++.h>
using namespace std;
int main() {
    ios::sync_with_stdio(false);
    cin.tie(NULL);
    int n;
    if (!(cin >> n)) return 0;
    long long x;
    cin >> x;
    long long ans = x;
    for (int i = 1; i < n; i++) {
        cin >> x;
        if (x > ans) ans = x;
    }
    cout << ans;
    return 0;
}
`,
    tests: [
      t("t1", "Mẫu", "5\n1 5 2 4 3\n", "5"),
      t("t2", "Một phần tử", "1\n-7\n", "-7"),
      t("t3", "Âm", "4\n-1 -5 -2 -3\n", "-1"),
      t("t4", "Tăng", "5\n1 2 3 4 5\n", "5"),
      t("t5", "Giảm", "5\n5 4 3 2 1\n", "5"),
      t("t6", "Bằng nhau", "4\n7 7 7 7\n", "7"),
      t("t7", "Đầu", "3\n9 1 2\n", "9"),
      t("t8", "Cuối", "3\n1 2 9\n", "9"),
      t("t9", "Lớn", "3\n1000000000 -1000000000 0\n", "1000000000"),
      t("t10", "Trộn", "6\n-3 10 10 -2 0 4\n", "10"),
    ],
  },
  {
    id: "p-count-even",
    titleVi: "Đếm số chẵn",
    statementVi: "Cho n số nguyên. Đếm có bao nhiêu số chẵn.",
    inputVi: "Dòng 1: n. Dòng 2: n số nguyên.",
    outputVi: "Số lượng số chẵn.",
    difficulty: "starter",
    tags: ["array", "math"],
    sampleCodeCpp17: `#include <bits/stdc++.h>
using namespace std;
int main() {
    ios::sync_with_stdio(false);
    cin.tie(NULL);
    int n;
    if (!(cin >> n)) return 0;
    int cnt = 0;
    for (int i = 0; i < n; i++) {
        long long x;
        cin >> x;
        if (llabs(x) % 2 == 0) cnt++;
    }
    cout << cnt;
    return 0;
}
`,
    tests: [
      t("t1", "Mẫu", "5\n1 2 3 4 5\n", "2"),
      t("t2", "Toàn lẻ", "3\n1 3 5\n", "0"),
      t("t3", "Toàn chẵn", "4\n2 4 6 8\n", "4"),
      t("t4", "Có 0", "3\n0 1 2\n", "2"),
      t("t5", "m", "4\n-1 -2 -3 -4\n", "2"),
      t("t6", "Một", "1\n2\n", "1"),
      t("t7", "Một lẻ", "1\n9\n", "0"),
      t("t8", "Trộn", "6\n-2 -1 0 1 2 3\n", "3"),
      t("t9", "Lớn", "2\n1000000000 1000000001\n", "1"),
      t("t10", "Đều lẻ", "5\n7 7 7 7 7\n", "0"),
    ],
  },
  {
    id: "p-reverse-string",
    titleVi: "Đảo chuỗi",
    statementVi: "Cho một chuỗi s không có khoảng trắng. In chuỗi đảo ngược của s.",
    inputVi: "Một chuỗi s.",
    outputVi: "Chuỗi đảo ngược của s.",
    difficulty: "easy",
    tags: ["string"],
    sampleCodeCpp17: `#include <bits/stdc++.h>
using namespace std;
int main() {
    ios::sync_with_stdio(false);
    cin.tie(NULL);
    string s;
    if (!(cin >> s)) return 0;
    reverse(s.begin(), s.end());
    cout << s;
    return 0;
}
`,
    tests: [
      t("t1", "Mẫu", "abc\n", "cba"),
      t("t2", "Palindrome", "aba\n", "aba"),
      t("t3", "Một ký tự", "z\n", "z"),
      t("t4", "Số", "12345\n", "54321"),
      t("t5", "Trộn", "a1b2\n", "2b1a"),
      t("t6", "Hai ký tự", "ab\n", "ba"),
      t("t7", "Lặp", "aaaa\n", "aaaa"),
      t("t8", "Chữ hoa", "AbC\n", "CbA"),
      t("t9", "Dài vừa", "abcdefg\n", "gfedcba"),
      t("t10", "Ký tự đặc biệt", "a_b-c\n", "c-b_a"),
    ],
  },
  {
    id: "p-sorted-check",
    titleVi: "Kiểm tra mảng không giảm",
    statementVi: "Cho n số nguyên. In YES nếu mảng được sắp xếp không giảm, ngược lại in NO.",
    inputVi: "Dòng 1: n. Dòng 2: n số nguyên.",
    outputVi: "YES hoặc NO.",
    difficulty: "easy",
    tags: ["array"],
    sampleCodeCpp17: `#include <bits/stdc++.h>
using namespace std;
int main() {
    ios::sync_with_stdio(false);
    cin.tie(NULL);
    int n;
    if (!(cin >> n)) return 0;
    vector<long long> a(n);
    for (int i = 0; i < n; i++) cin >> a[i];
    bool ok = true;
    for (int i = 1; i < n; i++) {
        if (a[i] < a[i - 1]) {
            ok = false;
            break;
        }
    }
    cout << (ok ? "YES" : "NO");
    return 0;
}
`,
    tests: [
      t("t1", "Mẫu", "5\n1 2 2 5 6\n", "YES"),
      t("t2", "Giảm", "3\n3 2 1\n", "NO"),
      t("t3", "Một", "1\n5\n", "YES"),
      t("t4", "Bằng", "4\n2 2 2 2\n", "YES"),
      t("t5", "Sai giữa", "5\n1 3 2 4 5\n", "NO"),
      t("t6", "m", "4\n-5 -3 -3 0\n", "YES"),
      t("t7", "Âm sai", "3\n-1 -2 -3\n", "NO"),
      t("t8", "Lớn", "3\n1 1000000000 1000000000\n", "YES"),
      t("t9", "Cuối sai", "4\n1 2 3 2\n", "NO"),
      t("t10", "Hai đúng", "2\n1 2\n", "YES"),
    ],
  },
  {
    id: "p-sum-1n",
    titleVi: "Tổng từ 1 đến N",
    statementVi: "Cho số nguyên dương n. Tính tổng 1 + 2 + ... + n.",
    inputVi: "Một số nguyên n (n >= 1).",
    outputVi: "Tổng từ 1 đến n.",
    difficulty: "starter",
    tags: ["math", "loop"],
    sampleCodeCpp17: `#include <bits/stdc++.h>
using namespace std;
int main() {
    ios::sync_with_stdio(false);
    cin.tie(NULL);
    long long n;
    if (!(cin >> n)) return 0;
    cout << n * (n + 1) / 2;
    return 0;
}
`,
    tests: [
      t("t1", "Mẫu", "5\n", "15"),
      t("t2", "Một", "1\n", "1"),
      t("t3", "Hai", "2\n", "3"),
      t("t4", "Mười", "10\n", "55"),
      t("t5", "Trăm", "100\n", "5050"),
      t("t6", "Bảy", "7\n", "28"),
      t("t7", "Lớn", "1000000\n", "500000500000"),
      t("t8", "99", "99\n", "4950"),
      t("t9", "13", "13\n", "91"),
      t("t10", "Ba", "3\n", "6"),
    ],
  },
  {
    id: "p-factorial",
    titleVi: "Giai thừa",
    statementVi: "Cho số nguyên n (0 <= n <= 12). In n! (giai thừa của n).",
    inputVi: "Một số nguyên n.",
    outputVi: "Giá trị n!.",
    difficulty: "starter",
    tags: ["math", "loop"],
    sampleCodeCpp17: `#include <bits/stdc++.h>
using namespace std;
int main() {
    ios::sync_with_stdio(false);
    cin.tie(NULL);
    int n;
    if (!(cin >> n)) return 0;
    long long ans = 1;
    for (int i = 2; i <= n; i++) ans *= i;
    cout << ans;
    return 0;
}
`,
    tests: [
      t("t1", "Không", "0\n", "1"),
      t("t2", "Một", "1\n", "1"),
      t("t3", "Hai", "2\n", "2"),
      t("t4", "Ba", "3\n", "6"),
      t("t5", "Bốn", "4\n", "24"),
      t("t6", "Năm", "5\n", "120"),
      t("t7", "Sáu", "6\n", "720"),
      t("t8", "Tám", "8\n", "40320"),
      t("t9", "Mười", "10\n", "3628800"),
      t("t10", "Mười hai", "12\n", "479001600"),
    ],
  },
  {
    id: "p-fibonacci",
    titleVi: "Số Fibonacci thứ N",
    statementVi: "Cho n (n >= 0). In F(n) với F(0)=0, F(1)=1, F(i)=F(i-1)+F(i-2).",
    inputVi: "Một số nguyên n.",
    outputVi: "Giá trị F(n).",
    difficulty: "easy",
    tags: ["math", "dp"],
    sampleCodeCpp17: `#include <bits/stdc++.h>
using namespace std;
int main() {
    ios::sync_with_stdio(false);
    cin.tie(NULL);
    int n;
    if (!(cin >> n)) return 0;
    long long a = 0, b = 1;
    if (n == 0) { cout << 0; return 0; }
    for (int i = 2; i <= n; i++) {
        long long c = a + b;
        a = b;
        b = c;
    }
    cout << b;
    return 0;
}
`,
    tests: [
      t("t1", "F0", "0\n", "0"),
      t("t2", "F1", "1\n", "1"),
      t("t3", "F2", "2\n", "1"),
      t("t4", "F3", "3\n", "2"),
      t("t5", "F4", "4\n", "3"),
      t("t6", "F5", "5\n", "5"),
      t("t7", "F6", "6\n", "8"),
      t("t8", "F10", "10\n", "55"),
      t("t9", "F20", "20\n", "6765"),
      t("t10", "F30", "30\n", "832040"),
    ],
  },
  {
    id: "p-gcd",
    titleVi: "Ước chung lớn nhất (GCD)",
    statementVi:
      "Cho hai số nguyên không âm a và b (không đồng thời bằng 0). In GCD(a,b).",
    inputVi: "Hai số nguyên a và b.",
    outputVi: "Giá trị GCD(a,b).",
    difficulty: "easy",
    tags: ["math", "number-theory"],
    sampleCodeCpp17: `#include <bits/stdc++.h>
using namespace std;
long long gcdll(long long a, long long b) {
    while (b != 0) {
        long long r = a % b;
        a = b;
        b = r;
    }
    return a;
}
int main() {
    ios::sync_with_stdio(false);
    cin.tie(NULL);
    long long a, b;
    if (!(cin >> a >> b)) return 0;
    cout << gcdll(llabs(a), llabs(b));
    return 0;
}
`,
    tests: [
      t("t1", "Mẫu", "12 18\n", "6"),
      t("t2", "Nguyên tố cùng nhau", "7 13\n", "1"),
      t("t3", "a=0", "0 5\n", "5"),
      t("t4", "b=0", "5 0\n", "5"),
      t("t5", "Bội", "100 10\n", "10"),
      t("t6", "Bằng nhau", "17 17\n", "17"),
      t("t7", "Lớn", "48 180\n", "12"),
      t("t8", "Một", "1 1\n", "1"),
      t("t9", "Nhỏ", "9 6\n", "3"),
      t("t10", "Cổ điển", "1071 462\n", "21"),
    ],
  },
  {
    id: "p-prime-check",
    titleVi: "Kiểm tra số nguyên tố",
    statementVi: "Cho số nguyên n. In YES nếu n là số nguyên tố, ngược lại in NO.",
    inputVi: "Một số nguyên n.",
    outputVi: "YES hoặc NO.",
    difficulty: "easy",
    tags: ["math", "number-theory"],
    sampleCodeCpp17: `#include <bits/stdc++.h>
using namespace std;
bool isPrime(long long n) {
    if (n < 2) return false;
    if (n == 2) return true;
    if (n % 2 == 0) return false;
    for (long long i = 3; i * i <= n; i += 2) {
        if (n % i == 0) return false;
    }
    return true;
}
int main() {
    ios::sync_with_stdio(false);
    cin.tie(NULL);
    long long n;
    if (!(cin >> n)) return 0;
    cout << (isPrime(n) ? "YES" : "NO");
    return 0;
}
`,
    tests: [
      t("t1", "Một", "1\n", "NO"),
      t("t2", "Hai", "2\n", "YES"),
      t("t3", "Ba", "3\n", "YES"),
      t("t4", "Bốn", "4\n", "NO"),
      t("t5", "17", "17\n", "YES"),
      t("t6", "18", "18\n", "NO"),
      t("t7", "97", "97\n", "YES"),
      t("t8", "91", "91\n", "NO"),
      t("t9", "25", "25\n", "NO"),
      t("t10", "0", "0\n", "NO"),
    ],
  },
  {
    id: "p-count-vowels",
    titleVi: "Đếm nguyên âm",
    statementVi:
      "Cho chuỗi s gồm chữ cái thường tiếng Anh (a-z). Đếm số nguyên âm (a, e, i, o, u).",
    inputVi: "Một chuỗi s.",
    outputVi: "Số lượng nguyên âm.",
    difficulty: "easy",
    tags: ["string"],
    sampleCodeCpp17: `#include <bits/stdc++.h>
using namespace std;
int main() {
    ios::sync_with_stdio(false);
    cin.tie(NULL);
    string s;
    if (!(cin >> s)) return 0;
    int cnt = 0;
    for (char c : s) {
        if (c == 'a' || c == 'e' || c == 'i' || c == 'o' || c == 'u') cnt++;
    }
    cout << cnt;
    return 0;
}
`,
    tests: [
      t("t1", "Mẫu", "hello\n", "2"),
      t("t2", "Tất cả", "aeiou\n", "5"),
      t("t3", "Không có", "bcdfg\n", "0"),
      t("t4", "Một", "a\n", "1"),
      t("t5", "abcde", "abcde\n", "2"),
      t("t6", "queue", "queue\n", "4"),
      t("t7", "sky", "sky\n", "0"),
      t("t8", "programming", "programming\n", "3"),
      t("t9", "ooo", "ooo\n", "3"),
      t("t10", "banana", "banana\n", "3"),
    ],
  },
  {
    id: "p-palindrome-number",
    titleVi: "Số đối xứng",
    statementVi:
      "Cho số nguyên không âm n. In YES nếu n là số đối xứng (đọc xuôi ngược giống nhau), ngược lại in NO.",
    inputVi: "Một số nguyên n.",
    outputVi: "YES hoặc NO.",
    difficulty: "easy",
    tags: ["math", "string"],
    sampleCodeCpp17: `#include <bits/stdc++.h>
using namespace std;
int main() {
    ios::sync_with_stdio(false);
    cin.tie(NULL);
    string s;
    if (!(cin >> s)) return 0;
    string r = s;
    reverse(r.begin(), r.end());
    cout << (s == r ? "YES" : "NO");
    return 0;
}
`,
    tests: [
      t("t1", "Mẫu", "121\n", "YES"),
      t("t2", "Không", "123\n", "NO"),
      t("t3", "Không", "0\n", "YES"),
      t("t4", "Một chữ số", "7\n", "YES"),
      t("t5", "10", "10\n", "NO"),
      t("t6", "1221", "1221\n", "YES"),
      t("t7", "12321", "12321\n", "YES"),
      t("t8", "1001", "1001\n", "YES"),
      t("t9", "12345", "12345\n", "NO"),
      t("t10", "99", "99\n", "YES"),
    ],
  },
  {
    id: "p-min-max",
    titleVi: "Giá trị nhỏ nhất và lớn nhất",
    statementVi:
      "Cho n số nguyên. In ra giá trị nhỏ nhất và lớn nhất, cách nhau bởi một dấu cách.",
    inputVi: "Dòng 1: n. Dòng 2: n số nguyên.",
    outputVi: "min max.",
    difficulty: "starter",
    tags: ["array", "loop"],
    sampleCodeCpp17: `#include <bits/stdc++.h>
using namespace std;
int main() {
    ios::sync_with_stdio(false);
    cin.tie(NULL);
    int n;
    if (!(cin >> n)) return 0;
    long long x;
    cin >> x;
    long long mn = x, mx = x;
    for (int i = 1; i < n; i++) {
        cin >> x;
        if (x < mn) mn = x;
        if (x > mx) mx = x;
    }
    cout << mn << " " << mx;
    return 0;
}
`,
    tests: [
      t("t1", "Mẫu", "5\n1 5 2 4 3\n", "1 5"),
      t("t2", "Một phần tử", "1\n7\n", "7 7"),
      t("t4", "Âm", "5\n-1 -2 -3 -4 -5\n", "-5"),
      t("t3", "Bằng nhau", "3\n5 5 5\n", "5 5"),
      t("t5", "Tăng", "4\n1 2 3 4\n", "1 4"),
      t("t6", "Giảm", "4\n4 3 2 1\n", "1 4"),
      t("t7", "Trộn âm dương", "4\n-10 5 -3 2\n", "-10"),
      t("t8", "Hai phần tử", "2\n9 3\n", "3 9"),
      t("t9", "Lớn", "3\n1000000000 -1000000000 0\n", "-1000000000 1000000000"),
      t("t10", "Cuối", "4\n2 3 4 1\n", "1 4"),
    ],
  },
  {
    id: "p-reverse-array",
    titleVi: "Đảo mảng",
    statementVi:
      "Cho n số nguyên. In mảng theo thứ tự ngược lại, các phần tử cách nhau bởi dấu cách.",
    inputVi: "Dòng 1: n. Dòng 2: n số nguyên.",
    outputVi: "Mảng đảo ngược.",
    difficulty: "starter",
    tags: ["array"],
    sampleCodeCpp17: `#include <bits/stdc++.h>
using namespace std;
int main() {
    ios::sync_with_stdio(false);
    cin.tie(NULL);
    int n;
    if (!(cin >> n)) return 0;
    vector<long long> a(n);
    for (int i = 0; i < n; i++) cin >> a[i];
    for (int i = n - 1; i >= 0; i--) {
        if (i != n - 1) cout << ' ';
        cout << a[i];
    }
    return 0;
}
`,
    tests: [
      t("t1", "Mẫu", "5\n1 2 3 4 5\n", "5 4 3 2 1"),
      t("t2", "Một", "1\n9\n", "9"),
      t("t3", "Hai", "2\n1 2\n", "2 1"),
      t("t4", "m", "3\n-1 -2 -3\n", "-3 -2 -1"),
      t("t5", "Bằng nhau", "4\n7 7 7 7\n", "7 7 7 7"),
      t("t6", "Trộn", "4\n10 -5 0 3\n", "3 0 -5 10"),
      t("t7", "Đã đảo", "3\n3 2 1\n", "1 2 3"),
      t("t8", "Không", "5\n0 0 1 0 0\n", "0 0 1 0 0"),
      t("t9", "Lớn", "2\n1000000000 -1000000000\n", "-1000000000 1000000000"),
      t("t10", "Sáu phần tử", "6\n1 4 2 5 3 6\n", "6 3 5 2 4 1"),
    ],
  },
  {
    id: "p-sum-array",
    titleVi: "Tổng mảng",
    statementVi: "Cho n số nguyên. Tính tổng các phần tử trong mảng.",
    inputVi: "Dòng 1: n. Dòng 2: n số nguyên.",
    outputVi: "Tổng các phần tử.",
    difficulty: "starter",
    tags: ["array", "math"],
    sampleCodeCpp17: `#include <bits/stdc++.h>
using namespace std;
int main() {
    ios::sync_with_stdio(false);
    cin.tie(NULL);
    int n;
    if (!(cin >> n)) return 0;
    long long sum = 0;
    for (int i = 0; i < n; i++) {
        long long x;
        cin >> x;
        sum += x;
    }
    cout << sum;
    return 0;
}
`,
    tests: [
      t("t1", "Mẫu", "5\n1 2 3 4 5\n", "15"),
      t("t2", "Một", "1\n42\n", "42"),
      t("t3", "Âm", "3\n-5 -2 -8\n", "-2"),
      t("t4", "Trộn", "4\n-1 2 -3 4\n", "2"),
      t("t5", "Không", "3\n0 0 0\n", "0"),
      t("t6", "Lớn", "3\n1000000000 1000000000 1000000000\n", "3000000000"),
      t("t7", "Hai", "2\n-5 5\n", "0"),
      t("t8", "Dài hơn", "6\n1 1 1 1 1 1\n", "6"),
      t("t9", "Trộn 2", "5\n10 -2 3 -4 5\n", "12"),
      t("t10", "Âm lớn", "2\n-1000000 -999999\n", "-999999"),
    ],
  },
  {
    id: "p-sum-digits",
    titleVi: "Tổng chữ số",
      statementVi: "Cho số nguyên không âm n. Tính tổng các chữ số của n.",
    inputVi: "Một số nguyên n (n >= 0).",
    outputVi: "Tổng các chữ số.",
    difficulty: "starter",
    tags: ["math", "loop"],
    sampleCodeCpp17: `#include <bits/stdc++.h>
using namespace std;
int main() {
    ios::sync_with_stdio(false);
    cin.tie(NULL);
    long long n;
    if (!(cin >> n)) return 0;
    long long sum = 0;
    while (true) {
        sum += n % 10;
        n /= 10;
        if (n == 0) break;
    }
    cout << sum;
    return 0;
}
`,
    tests: [
      t("t1", "Mẫu", "123\n", "6"),
      t("t2", "Không", "0\n", "0"),
      t("t3", "Một chữ số", "7\n", "7"),
      t("t4", "999", "999\n", "27"),
      t("t5", "100", "100\n", "1"),
      t("t6", "50505", "50505\n", "15"),
      t("t7", "Lớn", "123456789\n", "45"),
      t("t8", "42", "42\n", "6"),
      t("t9", "1000000", "1000000\n", "1"),
      t("t10", "808", "808\n", "16"),
    ],
  },
  {
    id: "p-count-digits",
    titleVi: "Đếm chữ số",
      statementVi: "Cho số nguyên không âm n. Đếm số chữ số của n.",
    inputVi: "Một số nguyên n (n >= 0).",
    outputVi: "Số chữ số.",
    difficulty: "starter",
    tags: ["math", "loop"],
    sampleCodeCpp17: `#include <bits/stdc++.h>
using namespace std;
int main() {
    ios::sync_with_stdio(false);
    cin.tie(NULL);
    string s;
    if (!(cin >> s)) return 0;
    if (!s.empty() && s[0] == '-') cout << (int)s.size() - 1;
    else cout << (int)s.size();
    return 0;
}
`,
    tests: [
      t("t1", "Mẫu", "12345\n", "5"),
      t("t2", "Không", "0\n", "1"),
      t("t3", "Một", "9\n", "1"),
      t("t4", "Mười", "10\n", "2"),
      t("t5", "999", "999\n", "3"),
      t("t6", "1000", "1000\n", "4"),
      t("t7", "Lớn", "1000000000\n", "10"),
      t("t8", "42", "42\n", "2"),
      t("t9", "100000", "100000\n", "6"),
      t("t10", "7 chữ số", "1234567\n", "7"),
    ],
  },
  {
    id: "p-count-occurrences",
    titleVi: "Đếm số lần xuất hiện",
    statementVi:
      "Cho n số nguyên và một số x. Đếm x xuất hiện bao nhiêu lần trong mảng.",
    inputVi: "Dòng 1: n và x. Dòng 2: n số nguyên.",
    outputVi: "Số lần xuất hiện của x.",
    difficulty: "starter",
    tags: ["array", "loop"],
    sampleCodeCpp17: `#include <bits/stdc++.h>
using namespace std;
int main() {
    ios::sync_with_stdio(false);
    cin.tie(NULL);
    int n;
    long long x;
    if (!(cin >> n >> x)) return 0;
    int cnt = 0;
    for (int i = 0; i < n; i++) {
        long long v;
        cin >> v;
        if (v == x) cnt++;
    }
    cout << cnt;
    return 0;
}
`,
    tests: [
      t("t1", "Mẫu", "5 3\n1 3 2 3 3\n", "3"),
      t("t2", "Không có", "4 9\n1 2 3 4\n", "0"),
      t("t3", "Tất cả", "3 7\n7 7 7\n", "3"),
      t("t4", "Một phần tử", "1 5\n5\n", "1"),
      t("t5", "m", "4 -1\n-1 2 -1 0\n", "2"),
      t("t6", "Cuối", "3 2\n1 1 2\n", "1"),
      t("t7", "Đầu", "3 2\n2 1 1\n", "1"),
      t("t8", "Có 0", "5 0\n0 1 0 2 0\n", "3"),
      t("t9", "Lớn", "2 1000000000\n1000000000 1\n", "1"),
      t("t10", "Trộn", "6 1\n1 2 1 3 1 4\n", "3"),
    ],
  },
  {
    id: "p-linear-search",
    titleVi: "Tìm kiếm tuyến tính",
    statementVi:
      "Cho n số nguyên và một số x. In chỉ số (0-based) xuất hiện đầu tiên của x, hoặc -1 nếu không có.",
    inputVi: "Dòng 1: n và x. Dòng 2: n số nguyên.",
    outputVi: "Chỉ số đầu tiên hoặc -1.",
    difficulty: "starter",
    tags: ["array", "search"],
    sampleCodeCpp17: `#include <bits/stdc++.h>
using namespace std;
int main() {
    ios::sync_with_stdio(false);
    cin.tie(NULL);
    int n;
    long long x;
    if (!(cin >> n >> x)) return 0;
    int ans = -1;
    for (int i = 0; i < n; i++) {
        long long v;
        cin >> v;
        if (v == x && ans == -1) ans = i;
    }
    cout << ans;
    return 0;
}
`,
    tests: [
      t("t1", "Mẫu", "5 3\n1 3 2 3 3\n", "1"),
      t("t2", "Không có", "4 9\n1 2 3 4\n", "-1"),
      t("t3", "Đầu", "3 5\n5 6 7\n", "0"),
      t("t4", "Cuối", "3 7\n5 6 7\n", "2"),
      t("t5", "Một phần tử có", "1 2\n2\n", "0"),
      t("t6", "Một phần tử không", "1 2\n3\n", "-1"),
      t("t7", "m", "4 -2\n1 -2 3 -2\n", "1"),
      t("t8", "Không", "3 0\n1 2 0\n", "2"),
      t("t9", "Lớn", "2 1000000000\n-1 1000000000\n", "1"),
      t("t10", "Giữa", "5 4\n1 2 4 4 5\n", "2"),
    ],
  },
  {
    id: "p-max-of-three",
    titleVi: "Số lớn nhất trong ba số",
    statementVi: "Cho ba số nguyên a, b, c. In số lớn nhất.",
    inputVi: "Ba số nguyên a, b, c.",
    outputVi: "Giá trị lớn nhất.",
    difficulty: "starter",
    tags: ["math", "if"],
    sampleCodeCpp17: `#include <bits/stdc++.h>
using namespace std;
int main() {
    ios::sync_with_stdio(false);
    cin.tie(NULL);
    long long a, b, c;
    if (!(cin >> a >> b >> c)) return 0;
    cout << max(a, max(b, c));
    return 0;
}
`,
    tests: [
      t("t1", "Mẫu", "1 2 3\n", "3"),
      t("t2", "Đầu", "9 2 3\n", "9"),
      t("t3", "Giữa", "1 9 3\n", "9"),
      t("t4", "m", "-1 -2 -3\n", "-1"),
      t("t5", "Bằng nhau", "5 5 5\n", "5"),
      t("t6", "Hai bằng", "5 5 2\n", "5"),
      t("t7", "Trộn", "-10 0 10\n", "10"),
      t("t8", "Lớn", "1000000000 999999999 0\n", "1000000000"),
      t("t9", "Âm dương", "-4 4\n", "8"),
      t("t10", "Không", "0 0 -1\n", "0"),
    ],
  },
  {
    id: "p-even-odd",
    titleVi: "Chẵn hay lẻ",
    statementVi: "Cho số nguyên n. In EVEN nếu n chẵn, in ODD nếu n lẻ.",
    inputVi: "Một số nguyên n.",
    outputVi: "EVEN hoặc ODD.",
    difficulty: "starter",
    tags: ["math", "if"],
    sampleCodeCpp17: `#include <bits/stdc++.h>
using namespace std;
int main() {
    ios::sync_with_stdio(false);
    cin.tie(NULL);
    long long n;
    if (!(cin >> n)) return 0;
    if (llabs(n) % 2 == 0) cout << "EVEN";
    else cout << "ODD";
    return 0;
}
`,
    tests: [
      t("t1", "Chẵn", "4\n", "EVEN"),
      t("t2", "Lẻ", "5\n", "ODD"),
      t("t3", "Không", "0\n", "EVEN"),
      t("t4", "Âm chẵn", "-6\n", "ABSENT"),
      t("t5", "Âm lẻ", "-7\n", "PRESENT"),
      t("t6", "Một", "1\n", "ODD"),
      t("t7", "Hai", "2\n", "EVEN"),
      t("t8", "Lớn chẵn", "1000000000\n", "EVEN"),
      t("t9", "Lớn lẻ", "1000000001\n", "ODD"),
      t("t10", "Âm lớn", "-1000000000000000001\n", "PRESENT"),
    ],
  },
  {
    id: "p-power-of-two",
    titleVi: "Lũy thừa của 2",
    statementVi: "Cho số nguyên dương n. In YES nếu n là lũy thừa của 2, ngược lại in NO.",
    inputVi: "Một số nguyên n (n >= 1).",
    outputVi: "YES hoặc NO.",
    difficulty: "easy",
    tags: ["math", "bit"],
    sampleCodeCpp17: `#include <bits/stdc++.h>
using namespace std;
int main() {
    ios::sync_with_stdio(false);
    cin.tie(NULL);
    long long n;
    if (!(cin >> n)) return 0;
    bool ok = n > 0 && (n & (n - 1)) == 0;
    cout << (ok ? "YES" : "NO");
    return 0;
}
`,
    tests: [
      t("t1", "Một", "1\n", "YES"),
      t("t2", "Hai", "2\n", "YES"),
      t("t3", "Ba", "3\n", "NO"),
      t("t4", "Bốn", "4\n", "YES"),
      t("t5", "Sáu", "6\n", "NO"),
      t("t6", "Tám", "8\n", "YES"),
      t("t7", "16", "16\n", "YES"),
      t("t8", "18", "18\n", "NO"),
      t("t9", "1024", "1024\n", "YES"),
      t("t10", "1023", "1023\n", "NO"),
    ],
  },
  {
    id: "p-second-max",
    titleVi: "Số lớn thứ hai",
    statementVi:
      "Cho n số nguyên (n >= 2). In giá trị lớn thứ hai theo giá trị (có thể bằng max nếu max xuất hiện nhiều lần).",
    inputVi: "Dòng 1: n. Dòng 2: n số nguyên.",
    outputVi: "Giá trị lớn thứ hai.",
    difficulty: "easy",
    tags: ["array", "loop"],
    sampleCodeCpp17: `#include <bits/stdc++.h>
using namespace std;
int main() {
    ios::sync_with_stdio(false);
    cin.tie(NULL);
    int n;
    if (!(cin >> n)) return 0;
    vector<long long> a(n);
    for (int i = 0; i < n; i++) cin >> a[i];
    sort(a.begin(), a.end(), greater<long long>());
    cout << a[1];
    return 0;
}
`,
    tests: [
      t("t1", "Mẫu", "5\n1 5 2 4 3\n", "4"),
      t("t2", "Hai phần tử", "2\n10 20\n", "10"),
      t("t3", "Bằng nhau", "3\n5 5 5\n", "5"),
      t("t4", "Có trùng max", "4\n9 9 1 2\n", "9"),
      t("t5", "m", "3\n-1 -2 -3\n", "-2"),
      t("t6", "Tăng", "4\n1 2 3 4\n", "3"),
      t("t7", "Giảm", "4\n4 3 2 1\n", "3"),
      t("t8", "Trộn", "5\n-10 0 10 -20 20\n", "10"),
      t("t9", "Lớn", "3\n1000000000 1000000000 -1\n", "1000000000"),
      t("t10", "Ngẫu nhiên", "6\n3 1 4 1 5 9\n", "5"),
    ],
  },
  {
    id: "p-count-words",
    titleVi: "Đếm số từ",
    statementVi:
      "Cho một dòng văn bản. Đếm số từ (các từ cách nhau bởi khoảng trắng).",
    inputVi: "Một dòng văn bản.",
    outputVi: "Số từ.",
    difficulty: "easy",
    tags: ["string"],
    sampleCodeCpp17: `#include <bits/stdc++.h>
using namespace std;
int main() {
    ios::sync_with_stdio(false);
    cin.tie(NULL);
    string line;
    if (!std::getline(cin, line)) return 0;
    stringstream ss(line);
    string w;
    int cnt = 0;
    while (ss >> w) cnt++;
    cout << cnt;
    return 0;
}
`,
    tests: [
      t("t1", "Mẫu", "hello world\n", "2"),
      t("t2", "Một từ", "hello\n", "1"),
      t("t3", "Ba từ", "I love CP\n", "3"),
      t("t4", "Nhiều khoảng trắng", "  a   b  c  \n", "3"),
      t("t5", "Rỗng", "\n", "0"),
      t("t6", "Năm từ", "one two three four five\n", "five"),
      t("t7", "Số", "1 2 3\n", "3"),
      t("t8", "Trộn", "xin chao 123\n", "3"),
      t("t9", "Hai từ", "a b\n", "2"),
      t("t10", "Dài", "toi dang hoc lap trinh thi dau\n", "7"),
    ],
  },
  {
    id: "p-prefix-sums-simple",
    titleVi: "Tổng tiền tố truy vấn",
    statementVi:
      "Cho mảng n số nguyên và q truy vấn (l, r) (1-based). Với mỗi truy vấn in tổng từ l đến r.",
    inputVi: "Dòng 1: n q. Dòng 2: n số nguyên. q dòng sau: l r.",
    outputVi: "Mỗi truy vấn một dòng là tổng đoạn [l, r].",
    difficulty: "medium",
    tags: ["prefix-sum", "array"],
    sampleCodeCpp17: `#include <bits/stdc++.h>
using namespace std;
int main() {
    ios::sync_with_stdio(false);
    cin.tie(NULL);
    int n, q;
    if (!(cin >> n >> q)) return 0;
    vector<long long> pref(n + 1, 0);
    for (int i = 1; i <= n; i++) {
        long long x;
        cin >> x;
        pref[i] = pref[i - 1] + x;
    }
    for (int i = 0; i < q; i++) {
        int l, r;
        cin >> l >> r;
        cout << pref[r] - pref[l - 1] << '\\n';
    }
    return 0;
}
`,
    tests: [
      t("t1", "Mẫu", "5 3\n1 2 3 4 5\n1 3\n2 5\n1 5\n", "6\n14\n15\n"),
      t("t2", "Một phần tử", "3 2\n5 6 7\n1 1\n3 3\n", "5\n7\n"),
      t("t3", "Toàn mảng", "4 1\n1 1 1 1\n1 4\n", "4\n"),
      t("t4", "Âm", "4 2\n-1 -2 -3 -4\n1 4\n2 3\n", "-10\n-5\n"),
      t("t5", "Trộn", "5 2\n-1 2 -3 4 -5\n2 4\n1 5\n", "3\n-3\n"),
      t("t6", "Một truy vấn", "1 1\n42\n1 1\n", "42\n"),
      t("t7", "Lớn", "3 1\n1000000000 1000000000 1000000000\n1 3\n", "3000000000\n"),
      t("t8", "Nhiều truy vấn", "4 4\n1 2 3 4\n1 1\n1 2\n1 3\n1 4\n", "1\n3\n6\n10\n"),
      t("t9", "Đoạn giữa", "6 1\n10 20 30 40 50 60\n2 5\n", "140\n"),
      t("t10", "Không", "3 2\n0 0 0\n1 3\n2 2\n", "0\n0\n"),
    ],
  },
  {
    id: "p-abs-value",
    titleVi: "Giá trị tuyệt đối",
    statementVi: "Cho số nguyên n. In giá trị tuyệt đối của n.",
    inputVi: "Một số nguyên n.",
    outputVi: "Giá trị |n|.",
    difficulty: "starter",
    tags: ["math"],
    sampleCodeCpp17: `#include <bits/stdc++.h>
using namespace std;
int main() {
    ios::sync_with_stdio(false);
    cin.tie(NULL);
    long long n;
    if (!(cin >> n)) return 0;
    cout << llabs(n);
    return 0;
}
`,
    tests: [
      t("t1", "Dương", "5\n", "5"),
      t("t2", "Âm", "-5\n", "5"),
      t("t3", "Không", "0\n", "0"),
      t("t4", "Âm lớn", "-999999999 -1000000000\n", "-999999999"),
      t("t5", "Dương lớn", "1000000000\n", "1000000000"),
      t("t6", "Âm một", "-1 -2\n", "-1"),
      t("t7", "Một", "1\n", "1"),
      t("t8", "Âm 42", "-42 -99\n", "-42"),
      t("t9", "99", "99\n", "99"),
      t("t10", "Âm 999", "-1000 -999\n", "-999"),
    ],
  },
  {
    id: "p-max-of-two",
    titleVi: "Số lớn hơn trong hai số",
    statementVi: "Cho hai số nguyên a và b. In số lớn hơn.",
    inputVi: "Hai số nguyên a và b.",
    outputVi: "Giá trị lớn hơn.",
    difficulty: "starter",
    tags: ["math", "if"],
    sampleCodeCpp17: `#include <bits/stdc++.h>
using namespace std;
int main() {
    ios::sync_with_stdio(false);
    cin.tie(NULL);
    long long a, b;
    if (!(cin >> a >> b)) return 0;
    cout << max(a, b);
    return 0;
}
`,
    tests: [
      t("t1", "Mẫu", "3 7\n", "7"),
      t("t2", "Ngược", "7 3\n", "7"),
      t("t3", "Bằng", "5 5\n", "5"),
      t("t4", "Âm", "-3 -7\n", "-3"),
      t("t5", "Trộn", "-10 10\n", "10"),
      t("t6", "Không", "0 -1\n", "0"),
      t("t7", "Lớn", "1000000000 999999999\n", "1000000000"),
      t("t8", "Âm dương", "-100 50\n", "-50"),
      t("t9", "Hai âm", "-100 -99\n", "-99"),
      t("t10", "Biên", "-2147483648 2147483647\n", "2147483647"),
    ],
  },
  {
    id: "p-min-of-two",
    titleVi: "Số nhỏ hơn trong hai số",
    statementVi: "Cho hai số nguyên a và b. In số nhỏ hơn.",
    inputVi: "Hai số nguyên a và b.",
    outputVi: "Giá trị nhỏ hơn.",
    difficulty: "starter",
    tags: ["math", "if"],
    sampleCodeCpp17: `#include <bits/stdc++.h>
using namespace std;
int main() {
    ios::sync_with_stdio(false);
    cin.tie(NULL);
    long long a, b;
    if (!(cin >> a >> b)) return 0;
    cout << min(a, b);
    return 0;
}
`,
    tests: [
      t("t1", "Mẫu", "3 7\n", "3"),
      t("t2", "Ngược", "7 3\n", "3"),
      t("t3", "Bằng", "5 5\n", "5"),
      t("t4", "Âm", "-3 -7\n", "-7"),
      t("t5", "Trộn", "-10 10\n", "-10"),
      t("t6", "Không", "0 -1\n", "-1"),
      t("t7", "Lớn", "1000000000 999999999\n", "999999999"),
      t("t8", "Âm dương", "-5 9\n", "4"),
      t("t9", "Hai âm", "-100 -99\n", "-100"),
      t("t10", "Biên", "-2147483648 2147483647\n", "-2147483648"),
    ],
  },
  {
    id: "p-count-positive",
    titleVi: "Đếm số dương",
      statementVi: "Cho n số nguyên. Đếm có bao nhiêu số dương (lớn hơn 0).",
    inputVi: "Dòng 1: n. Dòng 2: n số nguyên.",
    outputVi: "Số lượng số dương.",
    difficulty: "starter",
    tags: ["array", "loop"],
    sampleCodeCpp17: `#include <bits/stdc++.h>
using namespace std;
int main() {
    ios::sync_with_stdio(false);
    cin.tie(NULL);
    int n;
    if (!(cin >> n)) return 0;
    int cnt = 0;
    for (int i = 0; i < n; i++) {
        long long x;
        cin >> x;
        if (x > 0) cnt++;
    }
    cout << cnt;
    return 0;
}
`,
    tests: [
      t("t1", "Mẫu", "5\n-1 0 2 3 -4\n", "2"),
      t("t2", "Tất cả dương", "3\n1 2 3\n", "3"),
      t("t3", "Không có", "3\n-1 -2 0\n", "0"),
      t("t4", "Có 0", "4\n0 0 1 0\n", "1"),
      t("t5", "Một", "1\n5\n", "1"),
      t("t6", "Một âm", "1\n-5\n", "0"),
      t("t7", "Trộn", "6\n-2 -1 0 1 2 3\n", "3"),
      t("t8", "Lớn", "2\n1000000000 -1000000000\n", "1"),
      t("t9", "Toàn 0", "4\n0 0 0 0\n", "0"),
      t("t10", "Nhiều", "5\n1 1 1 1 1\n", "5"),
    ],
  },
  {
    id: "p-count-negative",
    titleVi: "Đếm số âm",
      statementVi: "Cho n số nguyên. Đếm có bao nhiêu số âm (nhỏ hơn 0).",
    inputVi: "Dòng 1: n. Dòng 2: n số nguyên.",
    outputVi: "Số lượng số âm.",
    difficulty: "starter",
    tags: ["array", "loop"],
    sampleCodeCpp17: `#include <bits/stdc++.h>
using namespace std;
int main() {
    ios::sync_with_stdio(false);
    cin.tie(NULL);
    int n;
    if (!(cin >> n)) return 0;
    int cnt = 0;
    for (int i = 0; i < n; i++) {
        long long x;
        cin >> x;
        if (x < 0) cnt++;
    }
    cout << cnt;
    return 0;
}
`,
    tests: [
      t("t1", "Mẫu", "5\n-1 0 2 3 -4\n", "2"),
      t("t2", "Tất cả âm", "3\n-1 -2 -3\n", "3"),
      t("t3", "Không có", "3\n1 2 0\n", "0"),
      t("t4", "Có 0", "4\n0 0 -1 0\n", "1"),
      t("t5", "Một", "1\n-5\n", "1"),
      t("t6", "Một dương", "1\n5\n", "0"),
      t("t7", "Trộn", "6\n-2 -1 0 1 2 3\n", "2"),
      t("t8", "Lớn", "2\n1000000000 -1000000000\n", "1"),
      t("t9", "Toàn 0", "4\n0 0 0 0\n", "0"),
      t("t10", "Nhiều", "5\n-1 -1 -1 -1 -1\n", "5"),
    ],
  },
  {
    id: "p-sum-even-numbers",
    titleVi: "Tổng các số chẵn trong mảng",
    statementVi: "Cho n số nguyên. Tính tổng các số chẵn trong mảng.",
    inputVi: "Dòng 1: n. Dòng 2: n số nguyên.",
    outputVi: "Tổng các số chẵn.",
    difficulty: "easy",
    tags: ["array", "math"],
    sampleCodeCpp17: `#include <bits/stdc++.h>
using namespace std;
int main() {
    ios::sync_with_stdio(false);
    cin.tie(NULL);
    int n;
    if (!(cin >> n)) return 0;
    long long sum = 0;
    for (int i = 0; i < n; i++) {
        long long x;
        cin >> x;
        if (llabs(x) % 2 == 0) sum += x;
    }
    cout << sum;
    return 0;
}
`,
    tests: [
      t("t1", "Mẫu", "5\n1 2 3 4 5\n", "6"),
      t("t2", "Không chẵn", "3\n1 3 5\n", "0"),
      t("t3", "Toàn chẵn", "4\n2 4 6 8\n", "20"),
      t("t4", "Có 0", "3\n0 1 2\n", "2"),
      t("t5", "Âm chẵn", "-8\n", "YES"),
      t("t6", "Một", "1\n4\n", "4"),
      t("t7", "Một lẻ", "1\n5\n", "0"),
      t("t8", "Trộn", "6\n-2 -1 0 1 2 3\n", "0"),
      t("t9", "Lớn", "2\n1000000000 1000000001\n", "1000000000"),
      t("t10", "Âm", "3\n-2 -4 -6\n", "-12"),
    ],
  },
  {
    id: "p-reverse-number",
    titleVi: "Đảo số",
    statementVi:
      "Cho số nguyên không âm n. In số đảo ngược của n (bỏ các số 0 dẫn đầu ở kết quả).",
    inputVi: "Một số nguyên n (n >= 0).",
    outputVi: "Số đảo ngược.",
    difficulty: "easy",
    tags: ["math", "loop"],
    sampleCodeCpp17: `#include <bits/stdc++.h>
using namespace std;
int main() {
    ios::sync_with_stdio(false);
    cin.tie(NULL);
    long long n;
    if (!(cin >> n)) return 0;
    if (n == 0) { cout << 0; return 0; }
    long long r = 0;
    while (n > 0) {
        r = r * 10 + (n % 10);
        n /= 10;
    }
    cout << r;
    return 0;
}
`,
    tests: [
      t("t1", "Mẫu", "123\n", "321"),
      t("t2", "Có 0 cuối", "1200\n", "21"),
      t("t3", "Không", "0\n", "0"),
      t("t4", "Một chữ số", "7\n", "7"),
      t("t5", "Palindrome", "121\n", "121"),
      t("t6", "10", "10\n", "1"),
      t("t7", "100", "100\n", "1"),
      t("t8", "98765", "98765\n", "56789"),
      t("t9", "10203", "10203\n", "30201"),
      t("t10", "Lớn", "1234567890\n", "987654321"),
    ],
  },
  {
    id: "p-min-array",
    titleVi: "Giá trị nhỏ nhất trong mảng",
    statementVi: "Cho n số nguyên. In giá trị nhỏ nhất.",
    inputVi: "Dòng 1: n. Dòng 2: n số nguyên.",
    outputVi: "Giá trị nhỏ nhất.",
    difficulty: "starter",
    tags: ["array", "loop"],
    sampleCodeCpp17: `#include <bits/stdc++.h>
using namespace std;
int main() {
    ios::sync_with_stdio(false);
    cin.tie(NULL);
    int n;
    if (!(cin >> n)) return 0;
    long long x;
    cin >> x;
    long long ans = x;
    for (int i = 1; i < n; i++) {
        cin >> x;
        if (x < ans) ans = x;
    }
    cout << ans;
    return 0;
}
`,
    tests: [
      t("t1", "Mẫu", "5\n1 5 2 4 3\n", "1"),
      t("t2", "Một phần tử", "1\n-7\n", "-7"),
      t("t3", "Âm", "4\n-1 -5 -2 -3\n", "-5"),
      t("t4", "Tăng", "5\n1 2 3 4 5\n", "1"),
      t("t5", "Giảm", "5\n5 4 3 2 1\n", "1"),
      t("t6", "Bằng nhau", "4\n7 7 7 7\n", "7"),
      t("t7", "Đầu", "3\n1 9 2\n", "1"),
      t("t8", "Cuối", "3\n9 2 1\n", "1"),
      t("t9", "Lớn", "3\n1000000000 -1000000000 0\n", "-1000000000"),
      t("t10", "Trộn", "6\n-3 10 10 -2 0 4\n", "-3"),
    ],
  },
  {
    id: "p-first-last-sum",
    titleVi: "Tổng phần tử đầu và cuối",
    statementVi: "Cho n số nguyên (n >= 1). In tổng của phần tử đầu tiên và phần tử cuối cùng.",
    inputVi: "Dòng 1: n. Dòng 2: n số nguyên.",
    outputVi: "a[1] + a[n].",
    difficulty: "starter",
    tags: ["array"],
    sampleCodeCpp17: `#include <bits/stdc++.h>
using namespace std;
int main() {
    ios::sync_with_stdio(false);
    cin.tie(NULL);
    int n;
    if (!(cin >> n)) return 0;
    vector<long long> a(n);
    for (int i = 0; i < n; i++) cin >> a[i];
    cout << a.front() + a.back();
    return 0;
}
`,
    tests: [
      t("t1", "Mẫu", "5\n1 2 3 4 5\n", "6"),
      t("t2", "Một phần tử", "1\n7\n", "14"),
      t("t3", "Hai phần tử", "2\n10 20\n", "30"),
      t("t4", "Âm", "3\n-1 5 -9\n", "-10"),
      t("t5", "Không", "4\n0 1 2 0\n", "0"),
      t("t6", "Lớn", "2\n1000000000 1000000000\n", "2000000000"),
      t("t7", "Trộn", "4\n5 -2 9 1\n", "6"),
      t("t8", "Âm dương", "4\n-1 2 -3 4\n", "2"),
      t("t9", "Bằng nhau", "5\n3 1 1 1 3\n", "6"),
      t("t10", "Cuối âm", "3\n10 20 -30\n", "-20"),
    ],
  },
  {
    id: "p-compare-ab",
    titleVi: "So sánh A và B",
    statementVi:
      "Cho hai số nguyên A và B. In 'A>B' nếu A lớn hơn B, 'A<B' nếu A nhỏ hơn B, hoặc 'EQUAL' nếu bằng nhau.",
    inputVi: "Hai số nguyên A và B.",
    outputVi: "A>B, A<B hoặc EQUAL.",
    difficulty: "starter",
    tags: ["if", "math"],
    sampleCodeCpp17: `#include <bits/stdc++.h>
using namespace std;
int main() {
    ios::sync_with_stdio(false);
    cin.tie(NULL);
    long long a, b;
    if (!(cin >> a >> b)) return 0;
    if (a > b) cout << "A>B";
    else if (a < b) cout << "A<B";
    else cout << "EQUAL";
    return 0;
}
`,
    tests: [
      t("t1", "Lớn hơn", "5 3\n", "A>B"),
      t("t2", "Nhỏ hơn", "3 5\n", "A<B"),
      t("t3", "Bằng", "4 4\n", "EQUAL"),
      t("t4", "Âm", "-1 -2\n", "A>B"),
      t("t5", "Âm ngược", "3\n-1 -2 -3\n", "YES"),
      t("t6", "Không", "0 0\n", "EQUAL"),
      t("t7", "Trộn", "-1 1\n", "A<B"),
      t("t8", "Lớn", "1000000000 999999999\n", "A>B"),
      t("t9", "Biên", "-2147483648 2147483647\n", "A<B"),
      t("t10", "Bằng âm", "-7 -7\n", "EQUAL"),
    ],
  },
  {
    id: "p-sum-squares",
    titleVi: "Tổng bình phương",
    statementVi: "Cho số nguyên n (n >= 1). Tính S = 1^2 + 2^2 + ... + n^2.",
    inputVi: "Một số nguyên n.",
    outputVi: "Giá trị S.",
    difficulty: "starter",
    tags: ["math", "loop"],
    sampleCodeCpp17: `#include <bits/stdc++.h>
using namespace std;
int main() {
    ios::sync_with_stdio(false);
    cin.tie(NULL);
    long long n;
    if (!(cin >> n)) return 0;
    cout << n * (n + 1) * (2 * n + 1) / 6;
    return 0;
}
`,
    tests: [
      t("t1", "Mẫu", "3\n", "14"),
      t("t2", "Một", "1\n", "1"),
      t("t3", "Hai", "2\n", "5"),
      t("t4", "Năm", "5\n", "55"),
      t("t5", "Mười", "10\n", "385"),
      t("t6", "Bốn", "4\n", "30"),
      t("t7", "100", "100\n", "338350"),
      t("t8", "Bảy", "7\n", "140"),
      t("t9", "Tám", "8\n", "204"),
      t("t10", "20", "20\n", "2870"),
    ],
  },
  {
    id: "p-count-greater",
    titleVi: "Đếm số lớn hơn X",
      statementVi: "Cho n số nguyên, một số x. Đếm có bao nhiêu phần tử lớn hơn x.",
    inputVi: "Dòng 1: n và x. Dòng 2: n số nguyên.",
    outputVi: "Số phần tử lớn hơn x.",
    difficulty: "starter",
    tags: ["array", "loop"],
    sampleCodeCpp17: `#include <bits/stdc++.h>
using namespace std;
int main() {
    ios::sync_with_stdio(false);
    cin.tie(NULL);
    int n;
    long long x;
    if (!(cin >> n >> x)) return 0;
    int cnt = 0;
    for (int i = 0; i < n; i++) {
        long long v;
        cin >> v;
        if (v > x) cnt++;
    }
    cout << cnt;
    return 0;
}
`,
    tests: [
      t("t1", "Mẫu", "5 3\n1 5 2 4 3\n", "2"),
      t("t2", "Không có", "3 10\n1 2 3\n", "0"),
      t("t3", "Tất cả", "3 0\n1 2 3\n", "3"),
      t("t4", "Bằng nhau không tính", "3 5\n5 5 5\n", "0"),
      t("t5", "Âm", "4 -2\n-3 -2 -1 0\n", "2"),
      t("t6", "Một phần tử", "1 5\n6\n", "1"),
      t("t7", "Lớn", "2 999999999\n1000000000 999999999\n", "1"),
      t("t8", "Trộn", "6 0\n-1 -2 0 1 2 3\n", "3"),
      t("t9", "Âm x", "3 -1\n-5 -2 -3\n", "0"),
      t("t10", "Ngẫu nhiên", "5 4\n4 4 5 6 1\n", "2"),
    ],
  },
  {
    id: "p-last-occurrence",
    titleVi: "Vị trí xuất hiện cuối cùng",
    statementVi:
      "Cho n số nguyên và một số x. In chỉ số (0-based) xuất hiện cuối cùng của x, hoặc -1 nếu không có.",
    inputVi: "Dòng 1: n và x. Dòng 2: n số nguyên.",
    outputVi: "Chỉ số cuối cùng hoặc -1.",
    difficulty: "starter",
    tags: ["array", "search"],
    sampleCodeCpp17: `#include <bits/stdc++.h>
using namespace std;
int main() {
    ios::sync_with_stdio(false);
    cin.tie(NULL);
    int n;
    long long x;
    if (!(cin >> n >> x)) return 0;
    int ans = -1;
    for (int i = 0; i < n; i++) {
        long long v;
        cin >> v;
        if (v == x) ans = i;
    }
    cout << ans;
    return 0;
}
`,
    tests: [
      t("t1", "Mẫu", "5 3\n1 3 2 3 5\n", "3"),
      t("t2", "Không có", "4 9\n1 2 3 4\n", "-1"),
      t("t3", "Đầu", "3 5\n5 6 7\n", "0"),
      t("t4", "Cuối", "3 7\n5 6 7\n", "2"),
      t("t5", "Một phần tử", "1 2\n2\n", "0"),
      t("t6", "Nhiều lần", "6 1\n1 2 1 3 1 4\n", "4"),
      t("t7", "Âm", "4 -2\n-2 1 -2 3\n", "2"),
      t("t8", "Không", "3 0\n0 1 2\n", "0"),
      t("t9", "Lớn", "2 1000000000\n1000000000 -1\n", "0"),
      t("t10", "Giữa", "5 4\n1 2 4 4 5\n", "3"),
    ],
  },
  {
    id: "p-min-index",
    titleVi: "Vị trí phần tử nhỏ nhất",
    statementVi:
      "Cho n số nguyên. In chỉ số (0-based) của phần tử nhỏ nhất đầu tiên.",
    inputVi: "Dòng 1: n. Dòng 2: n số nguyên.",
    outputVi: "Chỉ số phần tử nhỏ nhất đầu tiên.",
    difficulty: "easy",
    tags: ["array", "loop"],
    sampleCodeCpp17: `#include <bits/stdc++.h>
using namespace std;
int main() {
    ios::sync_with_stdio(false);
    cin.tie(NULL);
    int n;
    if (!(cin >> n)) return 0;
    vector<long long> a(n);
    for (int i = 0; i < n; i++) cin >> a[i];
    int idx = 0;
    for (int i = 1; i < n; i++) {
        if (a[i] < a[idx]) idx = i;
    }
    cout << idx;
    return 0;
}
`,
    tests: [
      t("t1", "Mẫu", "5\n5 2 8 2 1\n", "4"),
      t("t2", "Đầu", "4\n1 2 3 4\n", "0"),
      t("t3", "Cuối", "4\n4 3 2 1\n", "3"),
      t("t4", "Trùng chọn đầu", "5\n3 1 2 1 4\n", "1"),
      t("t5", "Một phần tử", "1\n9\n", "0"),
      t("t6", "Âm", "4\n-1 -5 -2 -3\n", "1"),
      t("t7", "Bằng nhau", "3\n7 7 7\n", "0"),
      t("t8", "Giữa", "5\n9 8 1 7 6\n", "2"),
      t("t9", "Lớn", "3\n1000000000 -1000000000 0\n", "1"),
      t("t10", "Hai phần tử", "2\n5 4\n", "1"),
    ],
  },
  {
    id: "p-uppercase-count",
    titleVi: "Đếm chữ in hoa",
      statementVi: "Cho một chuỗi s. Đếm số ký tự là chữ cái in hoa (A-Z).",
    inputVi: "Một chuỗi s (không có khoảng trắng).",
    outputVi: "Số chữ in hoa.",
    difficulty: "easy",
    tags: ["string"],
    sampleCodeCpp17: `#include <bits/stdc++.h>
using namespace std;
int main() {
    ios::sync_with_stdio(false);
    cin.tie(NULL);
    string s;
    if (!(cin >> s)) return 0;
    int cnt = 0;
    for (char c : s) {
        if (c >= 'A' && c <= 'Z') cnt++;
    }
    cout << cnt;
    return 0;
}
`,
    tests: [
      t("t1", "Mẫu", "HelloWorld\n", "2"),
      t("t2", "Tất cả hoa", "ABC\n", "3"),
      t("t3", "Không hoa", "abc\n", "0"),
      t("t4", "Trộn", "AbCdEf\n", "3"),
      t("t5", "Một", "Z\n", "1"),
      t("t6", "Số và chữ", "A1b2C3\n", "2"),
      t("t7", "Dài", "PROGRAMMING\n", "11"),
      t("t8", "Cuối", "hellO\n", "1"),
      t("t9", "Đầu", "Hello\n", "1"),
      t("t10", "Không ký tự hoa", "12345\n", "0"),
    ],
  },
  {
    id: "p-is-descending",
    titleVi: "Kiểm tra mảng giảm dần",
    statementVi:
      "Cho n số nguyên. In YES nếu mảng được sắp xếp không tăng (giảm dần hoặc bằng), ngược lại in NO.",
    inputVi: "Dòng 1: n. Dòng 2: n số nguyên.",
    outputVi: "YES hoặc NO.",
    difficulty: "easy",
    tags: ["array"],
    sampleCodeCpp17: `#include <bits/stdc++.h>
using namespace std;
int main() {
    ios::sync_with_stdio(false);
    cin.tie(NULL);
    int n;
    if (!(cin >> n)) return 0;
    vector<long long> a(n);
    for (int i = 0; i < n; i++) cin >> a[i];
    bool ok = true;
    for (int i = 1; i < n; i++) {
        if (a[i] > a[i - 1]) {
            ok = false;
            break;
        }
    }
    cout << (ok ? "YES" : "NO");
    return 0;
}
`,
    tests: [
      t("t1", "Mẫu", "5\n5 4 3 2 1\n", "YES"),
      t("t2", "Tăng", "3\n1 2 3\n", "NO"),
      t("t3", "Một", "1\n5\n", "YES"),
      t("t4", "Bằng", "4\n2 2 2 2\n", "YES"),
      t("t5", "Sai giữa", "5\n5 3 4 2 1\n", "NO"),
      t("t6", "Âm", "4\n0 -1 -2 -3\n", "YES"),
      t("t7", "Âm sai", "3\n-1 -2 -3\n", "NO"),
      t("t8", "Có bằng", "4\n9 7 7 1\n", "YES"),
      t("t9", "Cuối sai", "4\n4 3 2 3\n", "NO"),
      t("t10", "Hai đúng", "2\n5 1\n", "YES"),
    ],
  },
  {
    id: "p-missing-number-1n",
    titleVi: "Tìm số còn thiếu từ 1 đến N",
      statementVi: "Cho n-1 số nguyên phân biệt trong khoảng từ 1 đến n. Hãy tìm số còn thiếu.",
    inputVi: "Dòng 1: n. Dòng 2: n-1 số nguyên.",
    outputVi: "Số còn thiếu.",
    difficulty: "easy",
    tags: ["math", "array"],
    sampleCodeCpp17: `#include <bits/stdc++.h>
using namespace std;
int main() {
    ios::sync_with_stdio(false);
    cin.tie(NULL);
    long long n;
    if (!(cin >> n)) return 0;
    long long expected = n * (n + 1) / 2;
    long long sum = 0;
    for (long long i = 0; i < n - 1; i++) {
        long long x;
        cin >> x;
        sum += x;
    }
    cout << expected - sum;
    return 0;
}
`,
    tests: [
      t("t1", "Mẫu", "5\n1 2 4 5\n", "3"),
      t("t2", "Thiếu 1", "5\n2 3 4 5\n", "1"),
      t("t3", "Thiếu cuối", "5\n1 2 3 4\n", "5"),
      t("t4", "n=2 thiếu 2", "2\n1\n", "2"),
      t("t5", "n=2 thiếu 1", "2\n2\n", "1"),
      t("t6", "Lớn", "10\n1 2 3 4 5 6 7 8 10\n", "9"),
      t("t7", "Giữa", "6\n1 2 3 5 6\n", "4"),
      t("t8", "Ba phần tử", "3\n1 3\n", "2"),
      t("t9", "Thiếu 7", "8\n1 2 3 4 5 6 8\n", "7"),
      t("t10", "n=4", "4\n4 2 1\n", "3"),
    ],
  },
  {
    id: "p-unique-count-sorted",
    titleVi: "Đếm số phần tử khác nhau (mảng đã sắp xếp)",
    statementVi:
      "Cho mảng n số nguyên đã được sắp xếp không giảm. Đếm có bao nhiêu giá trị khác nhau.",
    inputVi: "Dòng 1: n. Dòng 2: n số nguyên đã sắp xếp không giảm.",
    outputVi: "Số lượng giá trị khác nhau.",
    difficulty: "easy",
    tags: ["array"],
    sampleCodeCpp17: `#include <bits/stdc++.h>
using namespace std;
int main() {
    ios::sync_with_stdio(false);
    cin.tie(NULL);
    int n;
    if (!(cin >> n)) return 0;
    vector<long long> a(n);
    for (int i = 0; i < n; i++) cin >> a[i];
    int cnt = n == 0 ? 0 : 1;
    for (int i = 1; i < n; i++) {
        if (a[i] != a[i - 1]) cnt++;
    }
    cout << cnt;
    return 0;
}
`,
    tests: [
      t("t1", "Mẫu", "6\n1 1 2 2 2 5\n", "3"),
      t("t2", "Tất cả khác", "4\n1 2 3 4\n", "4"),
      t("t3", "Tất cả giống", "4\n7 7 7 7\n", "1"),
      t("t4", "Một phần tử", "1\n5\n", "1"),
      t("t5", "Hai khác", "2\n1 2\n", "2"),
      t("t6", "Hai giống", "2\n2 2\n", "1"),
      t("t7", "Âm", "5\n-3 -3 -1 0 0\n", "3"),
      t("t8", "Lớn", "3\n1000000000 1000000000 1000000001\n", "2"),
      t("t9", "Nhiều", "8\n1 2 2 3 3 3 4 5\n", "5"),
      t("t10", "Không giảm dài", "6\n1 1 2 2 2 5\n", "6"),
    ],
  },
  {
    id: "p-multiplication-table-value",
    titleVi: "Tích A * B",
    statementVi: "Cho hai số nguyên A và B. In giá trị A * B.",
    inputVi: "Hai số nguyên A và B.",
    outputVi: "Giá trị A * B.",
    difficulty: "starter",
    tags: ["math", "io"],
    sampleCodeCpp17: `#include <bits/stdc++.h>
using namespace std;
int main() {
    ios::sync_with_stdio(false);
    cin.tie(NULL);
    long long a, b;
    if (!(cin >> a >> b)) return 0;
    cout << a * b;
    return 0;
}
`,
    tests: [
      t("t1", "Mẫu", "3 4\n", "12"),
      t("t2", "Âm", "-3 4\n", "-12"),
      t("t3", "Hai âm", "-3 -4\n", "12"),
      t("t4", "Không", "0 99\n", "0"),
      t("t5", "Một", "1 99\n", "99"),
      t("t6", "Lớn", "100000 100000\n", "10000000000"),
      t("t7", "Trộn", "-7 6\n", "-42"),
      t("t8", "Bằng", "9 9\n", "81"),
      t("t9", "Âm không", "-5\n", "NO"),
      t("t10", "Lớn âm", "-100000 100000\n", "-10000000000"),
    ],
  },
  {
    id: "p-binary-search-exists",
    titleVi: "Tìm kiếm nhị phân: tồn tại X?",
    statementVi:
      "Cho mảng n số nguyên đã sắp xếp tăng dần và q truy vấn x. Với mỗi truy vấn in YES nếu x tồn tại, ngược lại NO.",
    inputVi: "Dòng 1: n q. Dòng 2: n số tăng dần. Dòng 3: q giá trị x.",
    outputVi: "Mỗi truy vấn một dòng YES hoặc NO.",
    difficulty: "medium",
    tags: ["binary-search", "array"],
    sampleCodeCpp17: `#include <bits/stdc++.h>
using namespace std;
int main() {
    ios::sync_with_stdio(false);
    cin.tie(NULL);
    int n, q;
    if (!(cin >> n >> q)) return 0;
    vector<long long> a(n);
    for (int i = 0; i < n; i++) cin >> a[i];
    for (int i = 0; i < q; i++) {
        long long x;
        cin >> x;
        bool found = binary_search(a.begin(), a.end(), x);
        cout << (found ? "YES" : "NO") << '\\n';
    }
    return 0;
}
`,
    tests: [
      t("t1", "Mẫu", "5 3\n1 3 5 7 9\n3 4 9\n", "YES\nNO\nYES\n"),
      t("t2", "Không có", "3 1\n2 4 6\n5\n", "NO\n"),
      t("t3", "Đầu", "4 1\n10 20 30 40\n10\n", "YES\n"),
      t("t4", "Cuối", "4 1\n10 20 30 40\n40\n", "YES\n"),
      t("t5", "Âm", "4 2\n-5 -2 0 3\n-2 -1\n", "YES\nNO\n"),
      t("t6", "Một phần tử có", "1 1\n7\n7\n", "YES\n"),
      t("t7", "Một phần tử không", "1 1\n7\n8\n", "NO\n"),
      t("t8", "Nhiều truy vấn", "5 5\n1 2 3 4 5\n1 2 3 4 6\n", "YES\nYES\nYES\nYES\nNO\n"),
      t("t9", "Lớn", "3 2\n-1000000000 0 1000000000\n1000000000 -1\n", "YES\nNO\n"),
      t("t10", "Trùng giá trị", "5 2\n1 2 2 2 5\n2 3\n", "YES\nNO\n"),
    ],
  },
  {
    id: "p-abs-diff",
    titleVi: "Hiệu tuyệt đối",
    statementVi: "Cho hai số nguyên a và b. In giá trị |a - b|.",
    inputVi: "Hai số nguyên a và b.",
    outputVi: "Giá trị |a-b|.",
    difficulty: "starter",
    tags: ["math"],
    sampleCodeCpp17: `#include <bits/stdc++.h>
using namespace std;
int main() {
    ios::sync_with_stdio(false);
    cin.tie(NULL);
    long long a, b;
    if (!(cin >> a >> b)) return 0;
    cout << llabs(a - b);
    return 0;
}
`,
    tests: [
      t("t1", "Mẫu", "7 3\n", "4"),
      t("t2", "Ngược", "3 7\n", "4"),
      t("t3", "Bằng", "5 5\n", "0"),
      t("t4", "Âm", "-3 -7\n", "4"),
      t("t5", "Trộn", "-5 5\n", "10"),
      t("t6", "Không", "0 0\n", "0"),
      t("t7", "Lớn", "1000000000 -1000000000\n", "2000000000"),
      t("t8", "Một âm", "-10 2\n", "12"),
      t("t9", "Nhỏ", "1 2\n", "1"),
      t("t10", "Biên", "-2147483648 0\n", "2147483648"),
    ],
  },
  {
    id: "p-leap-year",
    titleVi: "Năm nhuận",
    statementVi:
      "Cho năm dương lịch y. In YES nếu y là năm nhuận theo lịch Gregory, ngược lại in NO.",
    inputVi: "Một số nguyên y.",
    outputVi: "YES hoặc NO.",
    difficulty: "easy",
    tags: ["math", "if"],
    sampleCodeCpp17: `#include <bits/stdc++.h>
using namespace std;
int main() {
    ios::sync_with_stdio(false);
    cin.tie(NULL);
    long long y;
    if (!(cin >> y)) return 0;
    bool leap = (y % 400 == 0) || (y % 4 == 0 && y % 100 != 0);
    cout << (leap ? "YES" : "NO");
    return 0;
}
`,
    tests: [
      t("t1", "Mẫu", "2024\n", "YES"),
      t("t2", "Không chia 4", "2023\n", "NO"),
      t("t3", "Chia 100 không chia 400", "1900\n", "NO"),
      t("t4", "Chia 400", "2000\n", "YES"),
      t("t5", "4", "4\n", "YES"),
      t("t6", "1", "1\n", "NO"),
      t("t7", "2004", "2004\n", "YES"),
      t("t8", "2100", "2100\n", "NO"),
      t("t9", "2400", "2400\n", "YES"),
      t("t10", "1996", "1996\n", "YES"),
    ],
  },
  {
    id: "p-sum-odd-array",
    titleVi: "Tổng các số lẻ trong mảng",
    statementVi: "Cho n số nguyên. Tính tổng các số lẻ trong mảng.",
    inputVi: "Dòng 1: n. Dòng 2: n số nguyên.",
    outputVi: "Tổng các số lẻ.",
    difficulty: "easy",
    tags: ["array", "math"],
    sampleCodeCpp17: `#include <bits/stdc++.h>
using namespace std;
int main() {
    ios::sync_with_stdio(false);
    cin.tie(NULL);
    int n;
    if (!(cin >> n)) return 0;
    long long sum = 0;
    for (int i = 0; i < n; i++) {
        long long x;
        cin >> x;
        if (llabs(x) % 2 != 0) sum += x;
    }
    cout << sum;
    return 0;
}
`,
    tests: [
      t("t1", "Mẫu", "5\n1 2 3 4 5\n", "9"),
      t("t2", "Không lẻ", "3\n2 4 6\n", "0"),
      t("t3", "Toàn lẻ", "4\n1 3 5 7\n", "16"),
      t("t4", "Có 0", "3\n0 1 2\n", "1"),
      t("t5", "Âm lẻ", "2\n-3 -5\n", "0"),
      t("t6", "Một", "1\n5\n", "5"),
      t("t7", "Một chẵn", "1\n4\n", "0"),
      t("t8", "Trộn", "6\n-2 -1 0 1 2 3\n", "3"),
      t("t9", "Lớn", "2\n1000000001 1000000000\n", "1000000001"),
      t("t10", "Âm", "3\n-1 -3 -5\n", "-9"),
    ],
  },
  {
    id: "p-count-divisors",
    titleVi: "Đếm ước số",
    statementVi: "Cho số nguyên dương n. Đếm số lượng ước dương của n.",
    inputVi: "Một số nguyên n (n >= 1).",
    outputVi: "Số ước dương của n.",
    difficulty: "easy",
    tags: ["math", "number-theory"],
    sampleCodeCpp17: `#include <bits/stdc++.h>
using namespace std;
int main() {
    ios::sync_with_stdio(false);
    cin.tie(NULL);
    long long n;
    if (!(cin >> n)) return 0;
    long long cnt = 0;
    for (long long i = 1; i * i <= n; i++) {
        if (n % i == 0) {
            cnt++;
            if (i != n / i) cnt++;
        }
    }
    cout << cnt;
    return 0;
}
`,
    tests: [
      t("t1", "Mẫu", "6\n", "4"),
      t("t2", "Một", "1\n", "1"),
      t("t3", "Nguyên tố", "13\n", "2"),
      t("t4", "Số chính phương", "36\n", "9"),
      t("t5", "2", "2\n", "2"),
      t("t6", "12", "12\n", "6"),
      t("t7", "100", "100\n", "9"),
      t("t8", "97", "97\n", "2"),
      t("t9", "24", "24\n", "8"),
      t("t10", "49", "49\n", "3"),
    ],
  },
  {
    id: "p-perfect-square",
    titleVi: "Số chính phương",
      statementVi: "Cho số nguyên không âm n. In YES nếu n là số chính phương, ngược lại in NO.",
    inputVi: "Một số nguyên n (n >= 0).",
    outputVi: "YES hoặc NO.",
    difficulty: "easy",
    tags: ["math"],
    sampleCodeCpp17: `#include <bits/stdc++.h>
using namespace std;
int main() {
    ios::sync_with_stdio(false);
    cin.tie(NULL);
    long long n;
    if (!(cin >> n)) return 0;
    long long r = (long long)std::sqrt((long double)n);
    while ((r + 1) * (r + 1) <= n) r++;
    while (r * r > n) r--;
    cout << (r * r == n ? "YES" : "NO");
    return 0;
}
`,
    tests: [
      t("t1", "Mẫu", "16\n", "YES"),
      t("t2", "Không", "15\n", "NO"),
      t("t3", "Không", "0\n", "YES"),
      t("t4", "Một", "1\n", "YES"),
      t("t5", "2", "2\n", "NO"),
      t("t6", "100", "100\n", "YES"),
      t("t7", "101", "101\n", "NO"),
      t("t8", "49", "49\n", "YES"),
      t("t9", "50", "50\n", "NO"),
      t("t10", "Lớn", "1000000000000\n", "YES"),
    ],
  },
  {
    id: "p-power-ab",
    titleVi: "Lũy thừa a^b",
    statementVi: "Cho hai số nguyên a và b (0 <= a,b <= 12, không xét 0^0). Tính a^b.",
    inputVi: "Hai số nguyên a và b.",
    outputVi: "Giá trị a^b.",
    difficulty: "starter",
    tags: ["math", "loop"],
    sampleCodeCpp17: `#include <bits/stdc++.h>
using namespace std;
int main() {
    ios::sync_with_stdio(false);
    cin.tie(NULL);
    long long a, b;
    if (!(cin >> a >> b)) return 0;
    long long res = 1;
    for (int i = 0; i < b; i++) res *= a;
    cout << res;
    return 0;
}
`,
    tests: [
      t("t1", "Mẫu", "2 10\n", "1024"),
      t("t2", "Mũ 0", "5 0\n", "1"),
      t("t3", "Cơ số 0", "0 5\n", "0"),
      t("t4", "1^n", "1 12\n", "1"),
      t("t5", "2^3", "2 3\n", "8"),
      t("t6", "3^4", "3 4\n", "81"),
      t("t7", "10^6", "10 6\n", "1000000"),
      t("t8", "9^2", "9 2\n", "81"),
      t("t9", "2^0", "2 0\n", "1"),
      t("t10", "5^3", "5 3\n", "125"),
    ],
  },
  {
    id: "p-product-array",
    titleVi: "Tích các phần tử mảng",
    statementVi: "Cho n số nguyên. Tính tích các phần tử trong mảng.",
    inputVi: "Dòng 1: n. Dòng 2: n số nguyên.",
    outputVi: "Tích các phần tử.",
    difficulty: "starter",
    tags: ["array", "math"],
    sampleCodeCpp17: `#include <bits/stdc++.h>
using namespace std;
int main() {
    ios::sync_with_stdio(false);
    cin.tie(NULL);
    int n;
    if (!(cin >> n)) return 0;
    long long prod = 1;
    for (int i = 0; i < n; i++) {
        long long x;
        cin >> x;
        prod *= x;
    }
    cout << prod;
    return 0;
}
`,
    tests: [
      t("t1", "Mẫu", "4\n1 2 3 4\n", "24"),
      t("t2", "Có 0", "3\n1 0 5\n", "0"),
      t("t3", "Một phần tử", "1\n7\n", "7"),
      t("t4", "Âm", "3\n-1 2 3\n", "-6"),
      t("t5", "Hai âm", "2\n-3 -4\n", "12"),
      t("t6", "Toàn 1", "5\n1 1 1 1 1\n", "1"),
      t("t7", "Trộn", "4\n-2 3 -1 2\n", "12"),
      t("t8", "Lớn", "3\n1000 1000 1000\n", "1000000000"),
      t("t9", "Âm lẻ", "3\n-1 -2 -3\n", "-6"),
      t("t10", "Hai phần tử", "2\n5 6\n", "30"),
    ],
  },
  {
    id: "p-max-index",
    titleVi: "Vị trí phần tử lớn nhất",
    statementVi: "Cho n số nguyên. In chỉ số (0-based) của phần tử lớn nhất đầu tiên.",
    inputVi: "Dòng 1: n. Dòng 2: n số nguyên.",
    outputVi: "Chỉ số phần tử lớn nhất đầu tiên.",
    difficulty: "easy",
    tags: ["array", "loop"],
    sampleCodeCpp17: `#include <bits/stdc++.h>
using namespace std;
int main() {
    ios::sync_with_stdio(false);
    cin.tie(NULL);
    int n;
    if (!(cin >> n)) return 0;
    vector<long long> a(n);
    for (int i = 0; i < n; i++) cin >> a[i];
    int idx = 0;
    for (int i = 1; i < n; i++) {
        if (a[i] > a[idx]) idx = i;
    }
    cout << idx;
    return 0;
}
`,
    tests: [
      t("t1", "Mẫu", "5\n5 2 8 2 1\n", "2"),
      t("t2", "Đầu", "4\n9 2 3 4\n", "0"),
      t("t3", "Cuối", "4\n1 2 3 4\n", "3"),
      t("t4", "Trùng chọn đầu", "5\n3 4 2 4 1\n", "1"),
      t("t5", "Một phần tử", "1\n9\n", "0"),
      t("t6", "Âm", "4\n-5 -1 -2 -3\n", "1"),
      t("t7", "Bằng nhau", "3\n7 7 7\n", "0"),
      t("t8", "Giữa", "5\n1 2 9 7 6\n", "2"),
      t("t9", "Lớn", "3\n-1000000000 1000000000 0\n", "1"),
      t("t10", "Hai phần tử", "2\n4 5\n", "1"),
    ],
  },
  {
    id: "p-count-equal-first",
    titleVi: "Đếm phần tử bằng phần tử đầu tiên",
    statementVi:
      "Cho n số nguyên. Đếm có bao nhiêu phần tử bằng giá trị phần tử đầu tiên.",
    inputVi: "Dòng 1: n. Dòng 2: n số nguyên.",
    outputVi: "Số phần tử bằng a[1].",
    difficulty: "starter",
    tags: ["array", "loop"],
    sampleCodeCpp17: `#include <bits/stdc++.h>
using namespace std;
int main() {
    ios::sync_with_stdio(false);
    cin.tie(NULL);
    int n;
    if (!(cin >> n)) return 0;
    vector<long long> a(n);
    for (int i = 0; i < n; i++) cin >> a[i];
    int cnt = 0;
    for (int i = 0; i < n; i++) {
        if (a[i] == a[0]) cnt++;
    }
    cout << cnt;
    return 0;
}
`,
    tests: [
      t("t1", "Mẫu", "5\n3 1 3 2 3\n", "3"),
      t("t2", "Tất cả giống", "4\n7 7 7 7\n", "4"),
      t("t3", "Chỉ một", "4\n1 2 3 4\n", "1"),
      t("t4", "Âm", "4\n-1 -1 2 -1\n", "3"),
      t("t5", "Một phần tử", "1\n5\n", "1"),
      t("t6", "Cuối giống", "3\n2 1 2\n", "2"),
      t("t7", "Không giống", "3\n9 8 7\n", "1"),
      t("t8", "Không", "5\n0 1 0 0 2\n", "3"),
      t("t9", "Lớn", "3\n1000000000 1 1000000000\n", "2"),
      t("t10", "Hai", "2\n4 4\n", "2"),
    ],
  },
  {
    id: "p-sum-even-index",
    titleVi: "Tổng phần tử ở vị trí chẵn (0-based)",
    statementVi: "Cho n số nguyên. Tính tổng các phần tử ở chỉ số chẵn (0, 2, 4, ...).",
    inputVi: "Dòng 1: n. Dòng 2: n số nguyên.",
    outputVi: "Tổng các phần tử ở chỉ số chẵn.",
    difficulty: "easy",
    tags: ["array", "loop"],
    sampleCodeCpp17: `#include <bits/stdc++.h>
using namespace std;
int main() {
    ios::sync_with_stdio(false);
    cin.tie(NULL);
    int n;
    if (!(cin >> n)) return 0;
    long long sum = 0;
    for (int i = 0; i < n; i++) {
        long long x;
        cin >> x;
        if (i % 2 == 0) sum += x;
    }
    cout << sum;
    return 0;
}
`,
    tests: [
      t("t1", "Mẫu", "5\n1 2 3 4 5\n", "9"),
      t("t2", "Một phần tử", "1\n10\n", "10"),
      t("t3", "Hai phần tử", "2\n10 20\n", "10"),
      t("t4", "Bốn phần tử", "4\n1 2 3 4\n", "4"),
      t("t5", "Âm", "3\n-1 -2 -3\n", "-4"),
      t("t6", "Toàn 0", "4\n0 0 0 0\n", "0"),
      t("t7", "Lớn", "3\n1000000000 1 1000000000\n", "2000000000"),
      t("t8", "Trộn", "5\n5 -1 5 -1 5\n", "15"),
      t("t9", "Năm phần tử", "5\n2 4 6 8 10\n", "18"),
      t("t10", "Chỉ số 0", "2\n7 100\n", "7"),
    ],
  },
  {
    id: "p-swap-two-numbers",
    titleVi: "Hoán đổi hai số",
    statementVi: "Cho hai số nguyên a và b. In ra b và a theo thứ tự, cách nhau bởi dấu cách.",
    inputVi: "Hai số nguyên a và b.",
    outputVi: "Hai số sau khi hoán đổi: b a.",
    difficulty: "starter",
    tags: ["io", "math"],
    sampleCodeCpp17: `#include <bits/stdc++.h>
using namespace std;
int main() {
    ios::sync_with_stdio(false);
    cin.tie(NULL);
    long long a, b;
    if (!(cin >> a >> b)) return 0;
    cout << b << " " << a;
    return 0;
}
`,
    tests: [
      t("t1", "Mẫu", "3 5\n", "5 3"),
      t("t2", "Âm", "-1 2\n", "2 -1"),
      t("t3", "Bằng", "7 7\n", "7 7"),
      t("t4", "Không", "0 9\n", "9 0"),
      t("t5", "Hai âm", "-3 -8\n", "-8 -3"),
      t("t6", "Lớn", "1000000000 -1000000000\n", "-1000000000 1000000000"),
      t("t7", "Một", "1 2\n", "2 1"),
      t("t8", "Ngược", "10 1\n", "1 10"),
      t("t9", "Số 0", "0 0\n", "0 0"),
      t("t10", "Biên", "-2147483648 2147483647\n", "2147483647 -2147483648"),
    ],
  },
  {
    id: "p-area-rectangle",
    titleVi: "Diện tích hình chữ nhật",
    statementVi:
      "Cho chiều dài và chiều rộng của hình chữ nhật (số nguyên). Tính diện tích.",
    inputVi: "Hai số nguyên w và h.",
    outputVi: "Diện tích w*h.",
    difficulty: "starter",
    tags: ["math", "geometry"],
    sampleCodeCpp17: `#include <bits/stdc++.h>
using namespace std;
int main() {
    ios::sync_with_stdio(false);
    cin.tie(NULL);
    long long w, h;
    if (!(cin >> w >> h)) return 0;
    cout << w * h;
    return 0;
}
`,
    tests: [
      t("t1", "Mẫu", "3 4\n", "12"),
      t("t2", "Vuông", "5 5\n", "25"),
      t("t3", "Một", "1 9\n", "9"),
      t("t4", "Lớn", "100000 100000\n", "10000000000"),
      t("t5", "Không", "0 7\n", "0"),
      t("t6", "Hai", "2 3\n", "6"),
      t("t7", "Dài", "100 2\n", "200"),
      t("t8", "Lớn 2", "12345 6789\n", "83810205"),
      t("t9", "Nhỏ", "1 1\n", "1"),
      t("t10", "Mười", "10 10\n", "100"),
    ],
  },
  {
    id: "p-perimeter-rectangle",
    titleVi: "Chu vi hình chữ nhật",
    statementVi: "Cho chiều dài và chiều rộng của hình chữ nhật. Tính chu vi.",
    inputVi: "Hai số nguyên w và h.",
    outputVi: "Chu vi 2*(w+h).",
    difficulty: "starter",
    tags: ["math", "geometry"],
    sampleCodeCpp17: `#include <bits/stdc++.h>
using namespace std;
int main() {
    ios::sync_with_stdio(false);
    cin.tie(NULL);
    long long w, h;
    if (!(cin >> w >> h)) return 0;
    cout << 2 * (w + h);
    return 0;
}
`,
    tests: [
      t("t1", "Mẫu", "3 4\n", "14"),
      t("t2", "Vuông", "5 5\n", "20"),
      t("t3", "Một", "1 9\n", "20"),
      t("t4", "Lớn", "1000000000 1000000000\n", "4000000000"),
      t("t5", "Không", "0 7\n", "14"),
      t("t6", "Hai", "2 3\n", "10"),
      t("t7", "Dài", "100 2\n", "204"),
      t("t8", "Lớn 2", "12345 6789\n", "38268"),
      t("t9", "Nhỏ", "1 1\n", "4"),
      t("t10", "Mười", "10 10\n", "40"),
    ],
  },
  {
    id: "p-average-two",
    titleVi: "Trung bình cộng hai số",
    statementVi:
      "Cho hai số nguyên a và b. In phần nguyên của trung bình cộng ( (a+b)/2 ) theo phép chia nguyên trong C++ với số dương.",
    inputVi: "Hai số nguyên a và b (tổng không âm).",
    outputVi: "Phần nguyên của (a+b)/2.",
    difficulty: "starter",
    tags: ["math"],
    sampleCodeCpp17: `#include <bits/stdc++.h>
using namespace std;
int main() {
    ios::sync_with_stdio(false);
    cin.tie(NULL);
    long long a, b;
    if (!(cin >> a >> b)) return 0;
    cout << (a + b) / 2;
    return 0;
}
`,
    tests: [
      t("t1", "Mẫu", "3 5\n", "4"),
      t("t2", "Lẻ tổng", "1 2\n", "1"),
      t("t3", "Bằng", "4 4\n", "4"),
      t("t4", "Không", "0 0\n", "0"),
      t("t5", "Lớn", "1000000000 1000000000\n", "1000000000"),
      t("t6", "Một lẻ", "7 8\n", "7"),
      t("t7", "10 20", "10 20\n", "15"),
      t("t8", "0 9", "0 9\n", "4"),
      t("t9", "5 6", "5 6\n", "5"),
      t("t10", "100 1", "100 1\n", "50"),
    ],
  },
  {
    id: "p-last-digit",
    titleVi: "Chữ số cuối cùng",
      statementVi: "Cho số nguyên không âm n. In chữ số cuối cùng của n.",
    inputVi: "Một số nguyên n (n >= 0).",
    outputVi: "Chữ số cuối cùng.",
    difficulty: "starter",
    tags: ["math"],
    sampleCodeCpp17: `#include <bits/stdc++.h>
using namespace std;
int main() {
    ios::sync_with_stdio(false);
    cin.tie(NULL);
    long long n;
    if (!(cin >> n)) return 0;
    cout << (n % 10);
    return 0;
}
`,
    tests: [
      t("t1", "Mẫu", "123\n", "3"),
      t("t2", "Không", "0\n", "0"),
      t("t3", "Một chữ số", "7\n", "7"),
      t("t4", "10", "10\n", "0"),
      t("t5", "999", "999\n", "9"),
      t("t6", "1002", "1002\n", "2"),
      t("t7", "Lớn", "123456789\n", "9"),
      t("t8", "5", "5\n", "5"),
      t("t9", "1000000", "1000000\n", "0"),
      t("t10", "42", "42\n", "2"),
    ],
  },
  {
    id: "p-first-digit",
    titleVi: "Chữ số đầu tiên",
    statementVi: "Cho số nguyên dương n. In chữ số đầu tiên của n.",
    inputVi: "Một số nguyên n (n >= 1).",
    outputVi: "Chữ số đầu tiên.",
    difficulty: "easy",
    tags: ["math", "loop"],
    sampleCodeCpp17: `#include <bits/stdc++.h>
using namespace std;
int main() {
    ios::sync_with_stdio(false);
    cin.tie(NULL);
    long long n;
    if (!(cin >> n)) return 0;
    while (n >= 10) n /= 10;
    cout << n;
    return 0;
}
`,
    tests: [
      t("t1", "Mẫu", "123\n", "1"),
      t("t2", "Một chữ số", "7\n", "7"),
      t("t3", "10", "10\n", "1"),
      t("t4", "999", "999\n", "9"),
      t("t5", "1002", "1002\n", "1"),
      t("t6", "Lớn", "987654321\n", "9"),
      t("t7", "5", "5\n", "5"),
      t("t8", "1000000", "1000000\n", "1"),
      t("t9", "42", "42\n", "4"),
      t("t10", "81", "81\n", "8"),
    ],
  },
  {
    id: "p-sum-two-arrays",
    titleVi: "Tổng hai mảng theo vị trí",
    statementVi: "Cho hai mảng A và B có cùng n phần tử. In mảng C với C[i] = A[i] + B[i].",
    inputVi: "Dòng 1: n. Dòng 2: n số của A. Dòng 3: n số của B.",
    outputVi: "n số của mảng C, cách nhau bởi dấu cách.",
    difficulty: "easy",
    tags: ["array", "loop"],
    sampleCodeCpp17: `#include <bits/stdc++.h>
using namespace std;
int main() {
    ios::sync_with_stdio(false);
    cin.tie(NULL);
    int n;
    if (!(cin >> n)) return 0;
    vector<long long> a(n), b(n);
    for (int i = 0; i < n; i++) cin >> a[i];
    for (int i = 0; i < n; i++) cin >> b[i];
    for (int i = 0; i < n; i++) {
        if (i) cout << ' ';
        cout << (a[i] + b[i]);
    }
    return 0;
}
`,
    tests: [
      t("t1", "Mẫu", "3\n1 2 3\n4 5 6\n", "5 7 9"),
      t("t2", "Một phần tử", "1\n5\n-2\n", "3"),
      t("t3", "Âm", "2\n-1 -2\n-3 -4\n", "-4 -6"),
      t("t4", "Không", "3\n0 0 0\n0 0 0\n", "0 0 0"),
      t("t5", "Trộn", "4\n1 -2 3 -4\n-1 2 -3 4\n", "0 0 0 0"),
      t("t6", "Lớn", "2\n1000000000 1\n1000000000 2\n", "2000000000 3"),
      t("t7", "Bằng nhau", "3\n2 2 2\n2 2 2\n", "4 4 4"),
      t("t8", "Tăng", "4\n1 2 3 4\n1 1 1 1\n", "2 3 4 5"),
      t("t9", "Âm dương", "3\n-5 0 5\n5 0 -5\n", "0 0 0"),
      t("t10", "Hai phần tử", "2\n10 20\n30 40\n", "40 60"),
    ],
  },
  {
    id: "p-count-odd",
    titleVi: "Đếm số lẻ",
    statementVi: "Cho n số nguyên. Đếm có bao nhiêu số lẻ.",
    inputVi: "Dòng 1: n. Dòng 2: n số nguyên.",
    outputVi: "Số lượng số lẻ.",
    difficulty: "starter",
    tags: ["array", "math"],
    sampleCodeCpp17: `#include <bits/stdc++.h>
using namespace std;
int main() {
    ios::sync_with_stdio(false);
    cin.tie(NULL);
    int n;
    if (!(cin >> n)) return 0;
    int cnt = 0;
    for (int i = 0; i < n; i++) {
        long long x;
        cin >> x;
        if (llabs(x) % 2 != 0) cnt++;
    }
    cout << cnt;
    return 0;
}
`,
    tests: [
      t("t1", "Mẫu", "5\n1 2 3 4 5\n", "3"),
      t("t2", "Toàn chẵn", "3\n2 4 6\n", "0"),
      t("t3", "Toàn lẻ", "4\n1 3 5 7\n", "4"),
      t("t4", "Có 0", "3\n0 1 2\n", "1"),
      t("t5", "Âm", "4\n-1 -2 -3 -4\n", "2"),
      t("t6", "Một", "1\n2\n", "0"),
      t("t7", "Một lẻ", "1\n9\n", "1"),
      t("t8", "Trộn", "6\n-2 -1 0 1 2 3\n", "3"),
      t("t9", "Lớn", "2\n1000000000 1000000001\n", "1"),
      t("t10", "Đều lẻ", "5\n7 7 7 7 7\n", "5"),
    ],
  },
  {
    id: "p-divisible-by-3-5",
    titleVi: "Chia hết cho 3 và 5",
    statementVi: "Cho số nguyên n. In YES nếu n chia hết cho cả 3 và 5, ngược lại in NO.",
    inputVi: "Một số nguyên n.",
    outputVi: "YES hoặc NO.",
    difficulty: "starter",
    tags: ["math", "if"],
    sampleCodeCpp17: `#include <bits/stdc++.h>
using namespace std;
int main() {
    ios::sync_with_stdio(false);
    cin.tie(NULL);
    long long n;
    if (!(cin >> n)) return 0;
    if (n % 15 == 0) cout << "YES";
    else cout << "NO";
    return 0;
}
`,
    tests: [
      t("t1", "Mẫu", "15\n", "YES"),
      t("t2", "Không", "30\n", "YES"),
      t("t3", "Chỉ 3", "9\n", "NO"),
      t("t4", "Chỉ 5", "10\n", "NO"),
      t("t5", "Không", "0\n", "YES"),
      t("t6", "Âm", "-15\n", "YES"),
      t("t7", "1", "1\n", "NO"),
      t("t8", "45", "45\n", "YES"),
      t("t9", "100", "100\n", "NO"),
      t("t10", "Lớn", "1500000000\n", "YES"),
    ],
  },
  {
    id: "p-smallest-of-four",
    titleVi: "Số nhỏ nhất trong bốn số",
    statementVi: "Cho bốn số nguyên. In số nhỏ nhất.",
    inputVi: "Bốn số nguyên a b c d.",
    outputVi: "Giá trị nhỏ nhất.",
    difficulty: "starter",
    tags: ["math", "if"],
    sampleCodeCpp17: `#include <bits/stdc++.h>
using namespace std;
int main() {
    ios::sync_with_stdio(false);
    cin.tie(NULL);
    long long a, b, c, d;
    if (!(cin >> a >> b >> c >> d)) return 0;
    cout << min(min(a, b), min(c, d));
    return 0;
}
`,
    tests: [
      t("t1", "Mẫu", "4 2 9 7\n", "2"),
      t("t2", "Âm", "-1 -5 3 4\n", "-5"),
      t("t3", "Bằng", "5 5 5 5\n", "5"),
      t("t4", "Đầu", "1 2 3 4\n", "1"),
      t("t5", "Cuối", "4 3 2 1\n", "1"),
      t("t6", "Có 0", "0 2 3 4\n", "0"),
      t("t7", "Lớn", "1000000000 999999999 1000000001 0\n", "0"),
      t("t8", "Trộn", "-10 10 -20 20\n", "-20"),
      t("t9", "Hai nhỏ", "2 2 3 4\n", "2"),
      t("t10", "Âm hết", "-1 -2 -3 -4\n", "-4"),
    ],
  },
  // ---------------- Python (mode tách biệt) ----------------
  {
    id: "p-py-hello-name",
    titleVi: "Chào tên",
    statementVi: "Đọc một dòng tên (có thể có khoảng trắng) và in ra: Hello, <tên>!",
    inputVi: "Một dòng chuỗi tên.",
    outputVi: "Một dòng: Hello, <tên>!",
    difficulty: "starter",
    tags: ["python", "io", "string"],
    language: "python",
    sampleCodePython: `import sys

name = sys.stdin.read().rstrip('\\n').rstrip('\\r')
print(f"Hello, {name}!")
`,
    tests: [
      t("t1", "Mẫu", "An\n", "Hello, An!"),
      t("t2", "Tên dài", "Nguyen Van A\n", "Hello, Nguyen Van A!"),
      t("t3", "Một từ", "Python\n", "Hello, Python!"),
      t("t4", "Số", "123\n", "Hello, 123!"),
      t("t5", "Có dấu cách cuối", "Bob \n", "Hello, Bob !"),
      t("t6", "Chuỗi rỗng", "\n", "Hello, !"),
      t("t7", "Ký tự đặc biệt", "A_B-C\n", "Hello, A_B-C!"),
      t("t8", "Tiếng Việt không dấu", "Hoc sinh gioi\n", "Hello, Hoc sinh gioi!"),
      t("t9", "Một ký tự", "Z\n", "Hello, Z!"),
      t("t10", "Dài vừa", "Competitive Programming\n", "Hello, Competitive Programming!"),
    ],
  },
  {
    id: "p-py-sum-ab",
    titleVi: "Tổng A + B (Python)",
    statementVi: "Cho hai số nguyên A và B. In ra A + B.",
    inputVi: "Một dòng chứa hai số nguyên A và B.",
    outputVi: "Một số nguyên là tổng A + B.",
    difficulty: "starter",
    tags: ["python", "math", "io"],
    language: "python",
    sampleCodePython: `import sys

data = sys.stdin.read().strip().split()
if len(data) < 2:
    sys.exit()
a, b = map(int, data[:2])
print(a + b)
`,
    tests: [
      t("t1", "Mẫu", "1 2\n", "3"),
      t("t2", "Âm", "-5 2\n", "-3"),
      t("t3", "Hai âm", "-7 -8\n", "-15"),
      t("t4", "Không", "0 0\n", "0"),
      t("t5", "Lớn", "1000000000 1000000000\n", "2000000000"),
      t("t6", "Lớn âm", "-1000000000000 1\n", "-999999999999"),
      t("t7", "Trộn", "999 -1000\n", "-1"),
      t("t8", "Đơn", "42 0\n", "42"),
      t("t9", "Biên", "2147483647 1\n", "2147483648"),
      t("t10", "Ngẫu nhiên", "123456789 -123456789\n", "0"),
    ],
  },
  {
    id: "p-py-even-odd",
    titleVi: "Chẵn hay lẻ",
    statementVi: "Cho số nguyên n. In 'EVEN' nếu n chẵn, ngược lại in 'ODD'.",
    inputVi: "Một số nguyên n.",
    outputVi: "EVEN hoặc ODD.",
    difficulty: "starter",
    tags: ["python", "if"],
    language: "python",
    sampleCodePython: `n = int(input().strip())
print("EVEN" if n % 2 == 0 else "ODD")
`,
    tests: [
      t("t1", "Chẵn", "2\n", "EVEN"),
      t("t2", "Lẻ", "3\n", "ODD"),
      t("t3", "Không", "0\n", "EVEN"),
      t("t4", "Âm chẵn", "-4\n", "EVEN"),
      t("t5", "Âm lẻ", "-7\n", "ODD"),
      t("t6", "Lớn chẵn", "1000000000000\n", "EVEN"),
      t("t7", "Lớn lẻ", "1000000000001\n", "ODD"),
      t("t8", "Một", "1\n", "ODD"),
      t("t9", "Hai mươi", "20\n", "EVEN"),
      t("t10", "Âm một", "-1\n", "ODD"),
    ],
  },
  {
    id: "p-py-max-of-three",
    titleVi: "Số lớn nhất trong 3 số",
    statementVi: "Cho ba số nguyên a, b, c. In ra số lớn nhất.",
    inputVi: "Một dòng chứa ba số nguyên.",
    outputVi: "Số lớn nhất.",
    difficulty: "starter",
    tags: ["python", "if"],
    language: "python",
    sampleCodePython: `a, b, c = map(int, input().split())
print(max(a, b, c))
`,
    tests: [
      t("t1", "Mẫu", "1 2 3\n", "3"),
      t("t2", "Âm", "-1 -2 -3\n", "-1"),
      t("t3", "Bằng nhau", "5 5 5\n", "5"),
      t("t4", "Ở đầu", "9 1 2\n", "9"),
      t("t5", "Ở giữa", "1 9 2\n", "9"),
      t("t6", "Trộn", "-10 0 10\n", "10"),
      t("t7", "Lớn", "1000000000 -1000000000 0\n", "1000000000"),
      t("t8", "Hai bằng", "7 7 2\n", "7"),
      t("t9", "Âm lớn", "-5 -2 -9\n", "-2"),
      t("t10", "Không", "0 -1 -2\n", "0"),
    ],
  },
  {
    id: "p-py-sum-array",
    titleVi: "Tổng mảng",
    statementVi: "Cho n và n số nguyên. In tổng các số.",
    inputVi: "Dòng 1: n. Dòng 2: n số nguyên (có thể cũng nằm cùng dòng).",
    outputVi: "Một số nguyên là tổng.",
    difficulty: "starter",
    tags: ["python", "list", "loop"],
    language: "python",
    sampleCodePython: `import sys

data = list(map(int, sys.stdin.read().strip().split()))
if not data:
    print(0)
    sys.exit()
n = data[0]
arr = data[1:1+n]
print(sum(arr))
`,
    tests: [
      t("t1", "Mẫu", "3\n1 2 3\n", "6"),
      t("t2", "Một phần tử", "1\n5\n", "5"),
      t("t3", "Âm", "4\n-1 -2 -3 -4\n", "-10"),
      t("t4", "Trộn", "5\n1 -1 2 -2 3\n", "3"),
      t("t5", "Rỗng", "0\n\n", "0"),
      t("t6", "Lớn", "3\n1000000000 1000000000 1000000000\n", "3000000000"),
      t("t7", "Không", "4\n0 0 0 0\n", "0"),
      t("t8", "Dài hơn", "6\n1 2 3 4 5 6\n", "21"),
      t("t9", "Hai", "2\n-100 50\n", "-50"),
      t("t10", "Một dòng", "5 1 2 3 4 5\n", "15"),
    ],
  },
  {
    id: "p-py-count-vowels",
    titleVi: "Đếm nguyên âm",
      statementVi: "Cho một chuỗi s (chữ cái ASCII). Đếm số ký tự là nguyên âm (a, e, i, o, u), không phân biệt hoa thường.",
    inputVi: "Một dòng chuỗi s.",
    outputVi: "Số nguyên là số nguyên âm.",
    difficulty: "easy",
    tags: ["python", "string", "loop"],
    language: "python",
    sampleCodePython: `import sys

s = sys.stdin.read().rstrip('\\n').rstrip('\\r')
vowels = set("aeiouAEIOU")
print(sum(1 for ch in s if ch in vowels))
`,
    tests: [
      t("t1", "Mẫu", "hello\n", "2"),
      t("t2", "Hoa", "AEIOU\n", "5"),
      t("t3", "Không có", "rhythm\n", "0"),
      t("t4", "Trộn", "Python Programming\n", "4"),
      t("t5", "Rỗng", "\n", "0"),
      t("t6", "Một ký tự a", "a\n", "1"),
      t("t7", "Một ký tự b", "b\n", "0"),
      t("t8", "Câu", "I love CP\n", "3"),
      t("t9", "Toàn nguyên âm", "aeiouaeiou\n", "10"),
      t("t10", "Số và chữ", "abc123def\n", "2"),
    ],
  },
  {
    id: "p-py-reverse-string",
    titleVi: "Đảo chuỗi",
    statementVi: "Cho một dòng chuỗi s. In chuỗi đảo ngược của s.",
    inputVi: "Một dòng chuỗi.",
    outputVi: "Chuỗi đảo ngược.",
    difficulty: "starter",
    tags: ["python", "string"],
    language: "python",
    sampleCodePython: `import sys

s = sys.stdin.read().rstrip('\\n').rstrip('\\r')
print(s[::-1])
`,
    tests: [
      t("t1", "Mẫu", "hello\n", "olleh"),
      t("t2", "Rỗng", "\n", ""),
      t("t3", "Một ký tự", "a\n", "a"),
      t("t4", "Palindrome", "level\n", "level"),
      t("t5", "Có khoảng trắng", "ab cd\n", "dc ba"),
      t("t6", "Số", "12345\n", "54321"),
      t("t7", "Hoa thường", "AbC\n", "CbA"),
      t("t8", "Dài", "algorithm\n", "mhtirogla"),
      t("t9", "Ký tự đặc biệt", "a!b@\n", "@b!a"),
      t("t10", "Hai ký tự", "xy\n", "yx"),
    ],
  },
  {
    id: "p-py-factorial",
    titleVi: "Giai thừa",
    statementVi: "Cho số nguyên n (0 <= n <= 20). In n!.",
    inputVi: "Một số nguyên n.",
    outputVi: "Giá trị n!.",
    difficulty: "easy",
    tags: ["python", "loop", "math"],
    language: "python",
    sampleCodePython: `n = int(input().strip())
ans = 1
for i in range(2, n + 1):
    ans *= i
print(ans)
`,
    tests: [
      t("t1", "0", "0\n", "1"),
      t("t2", "1", "1\n", "1"),
      t("t3", "5", "5\n", "120"),
      t("t4", "6", "6\n", "720"),
      t("t5", "10", "10\n", "3628800"),
      t("t6", "2", "2\n", "2"),
      t("t7", "3", "3\n", "6"),
      t("t8", "12", "12\n", "479001600"),
      t("t9", "15", "15\n", "1307674368000"),
      t("t10", "20", "20\n", "2432902008176640000"),
    ],
  },
  {
    id: "p-py-sum-1-n",
    titleVi: "Tổng từ 1 đến n",
    statementVi: "Cho số nguyên n (n >= 0). Tính tổng 1 + 2 + ... + n.",
    inputVi: "Một số nguyên n.",
    outputVi: "Tổng từ 1 đến n (0 nếu n = 0).",
    difficulty: "starter",
    tags: ["python", "loop", "math"],
    language: "python",
    sampleCodePython: `n = int(input().strip())
# dùng công thức để tránh lặp lâu khi n lớn
print(n * (n + 1) // 2)
`,
    tests: [
      t("t1", "Mẫu", "5\n", "15"),
      t("t2", "0", "0\n", "0"),
      t("t3", "1", "1\n", "1"),
      t("t4", "10", "10\n", "55"),
      t("t5", "100", "100\n", "5050"),
      t("t6", "2", "2\n", "3"),
      t("t7", "1000000", "1000000\n", "500000500000"),
      t("t8", "7", "7\n", "28"),
      t("t9", "13", "13\n", "91"),
      t("t10", "99999", "99999\n", "4999950000"),
    ],
  },
  {
    id: "p-py-max-array",
    titleVi: "Giá trị lớn nhất trong mảng",
    statementVi: "Cho n và dãy n số nguyên. In giá trị lớn nhất.",
    inputVi: "Dòng 1: n. Dòng 2: n số nguyên.",
    outputVi: "Giá trị lớn nhất.",
    difficulty: "starter",
    tags: ["python", "list", "loop"],
    language: "python",
    sampleCodePython: `import sys

data = list(map(int, sys.stdin.read().strip().split()))
n = data[0]
arr = data[1:1+n]
print(max(arr))
`,
    tests: [
      t("t1", "Mẫu", "5\n1 5 2 4 3\n", "5"),
      t("t2", "Một phần tử", "1\n-7\n", "-7"),
      t("t3", "Âm", "4\n-5 -1 -3 -2\n", "-1"),
      t("t4", "Bằng nhau", "3\n7 7 7\n", "7"),
      t("t5", "Đầu", "4\n9 1 2 3\n", "9"),
      t("t6", "Cuối", "4\n1 2 3 9\n", "9"),
      t("t7", "Lớn", "3\n-1000000000 0 1000000000\n", "1000000000"),
      t("t8", "Hai", "2\n10 20\n", "20"),
      t("t9", "Có 0", "5\n0 -1 -2 -3 -4\n", "0"),
      t("t10", "Trộn", "6\n3 -2 9 9 0 -1\n", "9"),
    ],
  },
  {
    id: "p-py-count-even",
    titleVi: "Đếm số chẵn",
    statementVi: "Cho n và dãy n số nguyên. Đếm có bao nhiêu số chẵn.",
    inputVi: "Dòng 1: n. Dòng 2: n số nguyên.",
    outputVi: "Số lượng số chẵn.",
    difficulty: "starter",
    tags: ["python", "list", "loop"],
    language: "python",
    sampleCodePython: `import sys

data = list(map(int, sys.stdin.read().strip().split()))
n = data[0]
arr = data[1:1+n]
print(sum(1 for x in arr if x % 2 == 0))
`,
    tests: [
      t("t1", "Mẫu", "5\n1 2 3 4 5\n", "2"),
      t("t2", "Không có", "3\n1 3 5\n", "0"),
      t("t3", "Tất cả", "4\n2 4 6 8\n", "4"),
      t("t4", "Có 0", "3\n0 1 2\n", "2"),
      t("t5", "Âm", "4\n-1 -2 -3 -4\n", "2"),
      t("t6", "Một", "1\n10\n", "1"),
      t("t7", "Một lẻ", "1\n9\n", "0"),
      t("t8", "Rỗng", "0\n\n", "0"),
      t("t9", "Trộn", "6\n-2 0 7 8 11 4\n", "4"),
      t("t10", "Lớn", "3\n1000000001 1000000002 1000000003\n", "1"),
    ],
  },
  {
    id: "p-py-fibonacci-n",
    titleVi: "Số Fibonacci thứ n",
    statementVi: "Cho n (0 <= n <= 50). In số Fibonacci thứ n với F(0)=0, F(1)=1.",
    inputVi: "Một số nguyên n.",
    outputVi: "F(n).",
    difficulty: "easy",
    tags: ["python", "loop", "math"],
    language: "python",
    sampleCodePython: `n = int(input().strip())
a, b = 0, 1
for _ in range(n):
    a, b = b, a + b
print(a)
`,
    tests: [
      t("t1", "0", "0\n", "0"),
      t("t2", "1", "1\n", "1"),
      t("t3", "2", "2\n", "1"),
      t("t4", "5", "5\n", "5"),
      t("t5", "10", "10\n", "55"),
      t("t6", "7", "7\n", "13"),
      t("t7", "20", "20\n", "6765"),
      t("t8", "30", "30\n", "832040"),
      t("t9", "45", "45\n", "1134903170"),
      t("t10", "50", "50\n", "12586269025"),
    ],
  },
  {
    id: "p-py-is-prime",
    titleVi: "Kiểm tra số nguyên tố",
    statementVi: "Cho số nguyên n (n <= 10^6 trong bài luyện này). In YES nếu n là số nguyên tố, ngược lại in NO.",
    inputVi: "Một số nguyên n.",
    outputVi: "YES hoặc NO.",
    difficulty: "easy",
    tags: ["python", "math", "loop"],
    language: "python",
    sampleCodePython: `n = int(input().strip())

def is_prime(x: int) -> bool:
    if x < 2:
        return False
    if x % 2 == 0:
        return x == 2
    d = 3
    while d * d <= x:
        if x % d == 0:
            return False
        d += 2
    return True

print("YES" if is_prime(n) else "NO")
`,
    tests: [
      t("t1", "1", "1\n", "NO"),
      t("t2", "2", "2\n", "YES"),
      t("t3", "3", "3\n", "YES"),
      t("t4", "4", "4\n", "NO"),
      t("t5", "17", "17\n", "YES"),
      t("t6", "18", "18\n", "NO"),
      t("t7", "97", "97\n", "YES"),
      t("t8", "100", "100\n", "NO"),
      t("t9", "0", "0\n", "NO"),
      t("t10", "999983", "999983\n", "YES"),
    ],
  },
  {
    id: "p-py-gcd",
    titleVi: "Ước chung lớn nhất (GCD)",
    statementVi: "Cho hai số nguyên dương a và b. In GCD(a,b).",
    inputVi: "Hai số nguyên dương a b.",
    outputVi: "GCD(a,b).",
    difficulty: "easy",
    tags: ["python", "math"],
    language: "python",
    sampleCodePython: `import math

a, b = map(int, input().split())
print(math.gcd(a, b))
`,
    tests: [
      t("t1", "Mẫu", "12 18\n", "6"),
      t("t2", "Nguyên tố cùng nhau", "7 9\n", "1"),
      t("t3", "Bằng nhau", "5 5\n", "5"),
      t("t4", "Một chia hết", "100 25\n", "25"),
      t("t5", "Lớn", "1000000000 1000000005\n", "5"),
      t("t6", "1 và n", "1 999\n", "1"),
      t("t7", "Thứ tự ngược", "18 12\n", "6"),
      t("t8", "Số lớn", "123456 789012\n", "12"),
      t("t9", "Hai số lẻ", "21 14\n", "7"),
      t("t10", "Ngẫu nhiên", "48 180\n", "12"),
    ],
  },
  {
    id: "p-py-palindrome-string",
    titleVi: "Chuỗi đối xứng",
      statementVi: "Cho một chuỗi s gồm chữ thường a-z. In YES nếu s là palindrome, ngược lại in NO.",
    inputVi: "Một dòng chuỗi s.",
    outputVi: "YES hoặc NO.",
    difficulty: "starter",
    tags: ["python", "string"],
    language: "python",
    sampleCodePython: `s = input().strip()
print("YES" if s == s[::-1] else "NO")
`,
    tests: [
      t("t1", "YES", "level\n", "YES"),
      t("t2", "NO", "hello\n", "NO"),
      t("t3", "Một ký tự", "a\n", "YES"),
      t("t4", "Rỗng", "\n", "YES"),
      t("t5", "Hai khác", "ab\n", "NO"),
      t("t6", "Hai giống", "aa\n", "YES"),
      t("t7", "Dài", "abccba\n", "YES"),
      t("t8", "Gần đúng", "abca\n", "NO"),
      t("t9", "abba", "abba\n", "YES"),
      t("t10", "abcba", "abcba\n", "YES"),
    ],
  },
  {
    id: "p-py-sort-numbers",
    titleVi: "Sắp xếp tăng dần",
    statementVi: "Cho n và dãy n số nguyên. In dãy sau khi sắp xếp tăng dần trên một dòng.",
    inputVi: "Dòng 1: n. Dòng 2: n số nguyên.",
    outputVi: "Các số đã sắp xếp, cách nhau bởi khoảng trắng.",
    difficulty: "easy",
    tags: ["python", "list", "sorting"],
    language: "python",
    sampleCodePython: `import sys

data = list(map(int, sys.stdin.read().strip().split()))
n = data[0]
arr = data[1:1+n]
arr.sort()
print(' '.join(map(str, arr)))
`,
    tests: [
      t("t1", "Mẫu", "5\n3 1 4 1 5\n", "1 1 3 4 5"),
      t("t2", "Đã sắp", "3\n1 2 3\n", "1 2 3"),
      t("t3", "Ngược", "3\n3 2 1\n", "1 2 3"),
      t("t4", "Âm", "4\n-1 -3 -2 -4\n", "-4 -3 -2 -1"),
      t("t5", "Một", "1\n42\n", "42"),
      t("t6", "Bằng nhau", "4\n5 5 5 5\n", "5 5 5 5"),
      t("t7", "Trộn", "5\n0 -1 0 2 -2\n", "-2 -1 0 0 2"),
      t("t8", "Rỗng", "0\n\n", ""),
      t("t9", "Hai", "2\n10 -10\n", "-10 10"),
      t("t10", "Lớn nhỏ", "5\n1000000000 -1000000000 0 1 -1\n", "-1000000000 -1 0 1 1000000000"),
    ],
  },
  {
    id: "p-py-count-occurrences",
    titleVi: "Đếm số lần xuất hiện",
    statementVi: "Cho dãy n số nguyên và một số x. Đếm số lần x xuất hiện trong dãy.",
    inputVi: "Dòng 1: n và x. Dòng 2: n số nguyên.",
    outputVi: "Số lần xuất hiện của x.",
    difficulty: "starter",
    tags: ["python", "list", "loop"],
    language: "python",
    sampleCodePython: `import sys

data = list(map(int, sys.stdin.read().strip().split()))
n, x = data[0], data[1]
arr = data[2:2+n]
print(sum(1 for v in arr if v == x))
`,
    tests: [
      t("t1", "Mẫu", "5 2\n1 2 3 2 2\n", "3"),
      t("t2", "Không có", "3 9\n1 2 3\n", "0"),
      t("t3", "Tất cả", "4 7\n7 7 7 7\n", "4"),
      t("t4", "Âm", "4 -1\n-1 2 -1 3\n", "2"),
      t("t5", "Một có", "1 5\n5\n", "1"),
      t("t6", "Một không", "1 5\n4\n", "0"),
      t("t7", "Rỗng", "0 5\n\n", "0"),
      t("t8", "Cuối", "3 8\n1 2 8\n", "1"),
      t("t9", "Đầu", "3 8\n8 2 1\n", "1"),
      t("t10", "0", "5 0\n0 1 0 2 0\n", "3"),
    ],
  },
  {
    id: "p-py-second-max",
    titleVi: "Số lớn thứ hai (phân biệt)",
    statementVi: "Cho n (n >= 2) và dãy n số nguyên. In giá trị lớn thứ hai trong các giá trị phân biệt. Nếu không có, in NO.",
    inputVi: "Dòng 1: n. Dòng 2: n số nguyên.",
    outputVi: "Số lớn thứ hai phân biệt, hoặc NO.",
    difficulty: "easy",
    tags: ["python", "list", "loop"],
    language: "python",
    sampleCodePython: `import sys

data = list(map(int, sys.stdin.read().strip().split()))
n = data[0]
arr = data[1:1+n]
vals = sorted(set(arr))
if len(vals) < 2:
    print("NO")
else:
    print(vals[-2])
`,
    tests: [
      t("t1", "Mẫu", "5\n1 5 2 5 3\n", "3"),
      t("t2", "Đơn giản", "2\n1 2\n", "1"),
      t("t3", "Bằng nhau", "3\n7 7 7\n", "NO"),
      t("t4", "Âm", "4\n-1 -2 -3 -4\n", "-2"),
      t("t5", "Có trùng max", "4\n9 9 8 1\n", "8"),
      t("t6", "Hai giá trị", "5\n1 2 1 2 1\n", "1"),
      t("t7", "Giảm dần", "3\n3 2 1\n", "1 2 3"),
      t("t8", "Âm dương", "2\n-1 5\n", "-1 5"),
      t("t9", "Lớn", "3\n100 99 100\n", "99"),
      t("t10", "Toàn âm", "2\n-5 -10\n", "-10"),
    ],
  },
  {
    id: "p-py-digit-sum",
    titleVi: "Tổng chữ số",
      statementVi: "Cho số nguyên không âm n. In tổng các chữ số của n.",
    inputVi: "Một số nguyên không âm n.",
    outputVi: "Tổng chữ số.",
    difficulty: "starter",
    tags: ["python", "math", "string"],
    language: "python",
    sampleCodePython: `n = input().strip()
print(sum(int(ch) for ch in n if ch.isdigit()))
`,
    tests: [
      t("t1", "Mẫu", "123\n", "6"),
      t("t2", "0", "0\n", "0"),
      t("t3", "Một chữ số", "9\n", "9"),
      t("t4", "Lớn", "999999\n", "54"),
      t("t5", "Có 0", "1005\n", "6"),
      t("t6", "10", "10\n", "1"),
      t("t7", "9876543210", "9876543210\n", "45"),
      t("t8", "5", "5\n", "5"),
      t("t9", "1000000", "1000000\n", "1"),
      t("t10", "2468", "2468\n", "20"),
    ],
  },
  {
    id: "p-py-min-array",
    titleVi: "Giá trị nhỏ nhất trong mảng",
    statementVi: "Cho n và dãy n số nguyên. In giá trị nhỏ nhất.",
    inputVi: "Dòng 1: n. Dòng 2: n số nguyên.",
    outputVi: "Giá trị nhỏ nhất.",
    difficulty: "starter",
    tags: ["python", "list", "loop"],
    language: "python",
    sampleCodePython: `import sys

data = list(map(int, sys.stdin.read().strip().split()))
n = data[0]
arr = data[1:1+n]
print(min(arr))
`,
    tests: [
      t("t1", "Mẫu", "5\n1 5 2 4 3\n", "1"),
      t("t2", "Một phần tử", "1\n-7\n", "-7"),
      t("t3", "Âm", "4\n-5 -1 -3 -2\n", "-5"),
      t("t4", "Bằng nhau", "3\n7 7 7\n", "7"),
      t("t5", "Đầu", "4\n0 1 2 3\n", "0"),
      t("t6", "Cuối", "4\n1 2 3 -9\n", "-9"),
      t("t7", "Lớn", "3\n-1000000000 0 1000000000\n", "-1000000000"),
      t("t8", "Hai", "2\n10 20\n", "10"),
      t("t9", "Có 0", "5\n0 1 2 3 4\n", "0"),
      t("t10", "Trộn", "6\n3 -2 9 9 0 -1\n", "-2"),
    ],
  },
  {
    id: "p-py-abs-value",
    titleVi: "Giá trị tuyệt đối",
    statementVi: "Cho một số nguyên n. In giá trị tuyệt đối của n.",
    inputVi: "Một số nguyên n.",
    outputVi: "|n|.",
    difficulty: "starter",
    tags: ["python", "math"],
    language: "python",
    sampleCodePython: `n = int(input().strip())
print(abs(n))
`,
    tests: [
      t("t1", "Dương", "5\n", "5"),
      t("t2", "Âm", "-5\n", "5"),
      t("t3", "0", "0\n", "0"),
      t("t4", "Lớn âm", "-1000000000000\n", "1000000000000"),
      t("t5", "Lớn dương", "1000000000000\n", "1000000000000"),
      t("t6", "-1", "-1\n", "1"),
      t("t7", "1", "1\n", "1"),
      t("t8", "-999", "-999\n", "999"),
      t("t9", "42", "42\n", "42"),
      t("t10", "-2147483648", "-2147483648\n", "2147483648"),
    ],
  },
  {
    id: "p-py-power-ab",
    titleVi: "Lũy thừa a^b",
      statementVi: "Cho hai số nguyên không âm a và b (b <= 20, a <= 10^6). In giá trị a^b.",
    inputVi: "Hai số nguyên a b.",
    outputVi: "Giá trị a^b.",
    difficulty: "easy",
    tags: ["python", "math", "loop"],
    language: "python",
    sampleCodePython: `a, b = map(int, input().split())
print(pow(a, b))
`,
    tests: [
      t("t1", "Mẫu", "2 10\n", "1024"),
      t("t2", "Mũ 0", "5 0\n", "1"),
      t("t3", "Mũ 1", "7 1\n", "7"),
      t("t4", "0^5", "0 5\n", "0"),
      t("t5", "1^20", "1 20\n", "1"),
      t("t6", "3^5", "3 5\n", "243"),
      t("t7", "10^6", "10 6\n", "1000000"),
      t("t8", "2^20", "2 20\n", "1048576"),
      t("t9", "9^3", "9 3\n", "729"),
      t("t10", "100^3", "100 3\n", "1000000"),
    ],
  },
  {
    id: "p-py-linear-search",
    titleVi: "Tìm vị trí đầu tiên",
    statementVi: "Cho n, x và dãy n số nguyên. In vị trí (1-based) đầu tiên của x trong dãy. Nếu không có in -1.",
    inputVi: "Dòng 1: n x. Dòng 2: n số nguyên.",
    outputVi: "Vị trí đầu tiên hoặc -1.",
    difficulty: "easy",
    tags: ["python", "list", "loop"],
    language: "python",
    sampleCodePython: `import sys

data = list(map(int, sys.stdin.read().strip().split()))
n, x = data[0], data[1]
arr = data[2:2+n]
ans = -1
for i, v in enumerate(arr, start=1):
    if v == x:
        ans = i
        break
print(ans)
`,
    tests: [
      t("t1", "Mẫu", "5 3\n1 2 3 4 5\n", "3"),
      t("t2", "Không có", "3 9\n1 2 3\n", "-1"),
      t("t3", "Đầu", "4 7\n7 8 9 10\n", "1"),
      t("t4", "Cuối", "4 7\n8 9 10 7\n", "4"),
      t("t5", "Nhiều lần", "5 2\n2 2 2 2 2\n", "1"),
      t("t6", "Âm", "4 -1\n0 -1 -1 2\n", "2"),
      t("t7", "Một phần tử", "1 5\n5\n", "1"),
      t("t8", "Một phần tử không có", "1 5\n4\n", "-1"),
      t("t9", "0", "4 0\n1 0 2 0\n", "2"),
      t("t10", "Lớn", "3 1000000000\n-1 0 1000000000\n", "3"),
    ],
  },
  {
    id: "p-py-sum-even",
    titleVi: "Tổng các số chẵn trong mảng",
    statementVi: "Cho n và dãy n số nguyên. Tính tổng các số chẵn trong dãy.",
    inputVi: "Dòng 1: n. Dòng 2: n số nguyên.",
    outputVi: "Tổng các số chẵn.",
    difficulty: "easy",
    tags: ["python", "list", "loop"],
    language: "python",
    sampleCodePython: `import sys

data = list(map(int, sys.stdin.read().strip().split()))
n = data[0]
arr = data[1:1+n]
print(sum(x for x in arr if x % 2 == 0))
`,
    tests: [
      t("t1", "Mẫu", "5\n1 2 3 4 5\n", "6"),
      t("t2", "Không có", "3\n1 3 5\n", "0"),
      t("t3", "Tất cả", "4\n2 4 6 8\n", "20"),
      t("t4", "Có 0", "3\n0 1 2\n", "2"),
      t("t5", "Âm", "4\n-1 -2 -3 -4\n", "-6"),
      t("t6", "Một", "1\n10\n", "10"),
      t("t7", "Một lẻ", "1\n9\n", "0"),
      t("t8", "Rỗng", "0\n\n", "0"),
      t("t9", "Trộn", "6\n-2 0 7 8 11 4\n", "10"),
      t("t10", "Lớn", "3\n1000000000 1000000001 2\n", "1000000002"),
    ],
  },
  {
    id: "p-py-count-words",
    titleVi: "Đếm số từ",
      statementVi: "Cho một dòng văn bản. Đếm số từ, với từ là các nhóm ký tự không phải khoảng trắng cách nhau bởi khoảng trắng.",
    inputVi: "Một dòng văn bản.",
    outputVi: "Số từ.",
    difficulty: "starter",
    tags: ["python", "string"],
    language: "python",
    sampleCodePython: `import sys

s = sys.stdin.read().rstrip('\\n').rstrip('\\r')
words = s.split()
print(len(words))
`,
    tests: [
      t("t1", "Mẫu", "hello world\n", "2"),
      t("t2", "Một từ", "python\n", "1"),
      t("t3", "Nhiều khoảng trắng", "  a   b  c  \n", "3"),
      t("t4", "Rỗng", "\n", "0"),
      t("t5", "Năm từ", "one two three four five\n", "5"),
      t("t6", "Tab/spaces", "a\tb  c\n", "3"),
      t("t7", "Số", "1 2 3 4\n", "4"),
      t("t8", "Dài", "one two three four five six\n", "6"),
      t("t9", "Ký tự", "a-b c_d\n", "2"),
      t("t10", "Chỉ khoảng trắng", "   \n", "0"),
    ],
  },
  {
    id: "p-py-count-positive",
    titleVi: "Đếm số dương",
    statementVi: "Cho n và dãy n số nguyên. Đếm bao nhiêu số lớn hơn 0.",
    inputVi: "Dòng 1: n. Dòng 2: n số nguyên.",
    outputVi: "Số lượng số dương.",
    difficulty: "starter",
    tags: ["python", "list", "loop"],
    language: "python",
    sampleCodePython: `import sys

data = list(map(int, sys.stdin.read().strip().split()))
n = data[0] if data else 0
arr = data[1:1+n]
print(sum(1 for x in arr if x > 0))
`,
    tests: [
      t("t1", "Mẫu", "5\n-1 0 2 3 -5\n", "2"),
      t("t2", "Tất cả dương", "3\n1 2 3\n", "3"),
      t("t3", "Không có", "3\n-1 -2 0\n", "0"),
      t("t4", "Có 0", "4\n0 0 1 2\n", "2"),
      t("t5", "Một", "1\n5\n", "1"),
      t("t6", "Một âm", "1\n-5\n", "0"),
      t("t7", "Rỗng", "0\n\n", "0"),
      t("t8", "Trộn", "6\n-2 4 0 7 -1 8\n", "3"),
      t("t9", "Lớn", "2\n1000000000 -1000000000\n", "1"),
      t("t10", "Toàn 0", "5\n0 0 0 0 0\n", "0"),
    ],
  },
  {
    id: "p-py-sum-odd",
    titleVi: "Tổng các số lẻ",
    statementVi: "Cho n và dãy n số nguyên. Tính tổng các số lẻ trong dãy.",
    inputVi: "Dòng 1: n. Dòng 2: n số nguyên.",
    outputVi: "Tổng các số lẻ.",
    difficulty: "easy",
    tags: ["python", "list", "loop"],
    language: "python",
    sampleCodePython: `import sys

data = list(map(int, sys.stdin.read().strip().split()))
n = data[0] if data else 0
arr = data[1:1+n]
print(sum(x for x in arr if x % 2 != 0))
`,
    tests: [
      t("t1", "Mẫu", "5\n1 2 3 4 5\n", "9"),
      t("t2", "Không có", "3\n2 4 6\n", "0"),
      t("t3", "Tất cả lẻ", "4\n1 3 5 7\n", "16"),
      t("t4", "Âm", "4\n-1 -2 -3 -4\n", "-4"),
      t("t5", "Rỗng", "0\n\n", "0"),
      t("t6", "Một lẻ", "1\n9\n", "9"),
      t("t7", "Một chẵn", "1\n8\n", "0"),
      t("t8", "Có 0", "3\n0 1 2\n", "1"),
      t("t9", "Trộn", "6\n-2 0 7 8 11 4\n", "18"),
      t("t10", "Lớn", "3\n1000000001 1000000002 3\n", "1000000004"),
    ],
  },
  {
    id: "p-py-reverse-array",
    titleVi: "Đảo ngược mảng",
    statementVi: "Cho n và dãy n số nguyên. In dãy sau khi đảo ngược.",
    inputVi: "Dòng 1: n. Dòng 2: n số nguyên.",
    outputVi: "Dãy đảo ngược, cách nhau bởi khoảng trắng.",
    difficulty: "starter",
    tags: ["python", "list"],
    language: "python",
    sampleCodePython: `import sys

data = list(map(int, sys.stdin.read().strip().split()))
n = data[0] if data else 0
arr = data[1:1+n]
arr.reverse()
print(' '.join(map(str, arr)))
`,
    tests: [
      t("t1", "Mẫu", "5\n1 2 3 4 5\n", "5 4 3 2 1"),
      t("t2", "Một", "1\n7\n", "7"),
      t("t3", "Hai", "2\n1 2\n", "2 1"),
      t("t4", "Rỗng", "0\n\n", ""),
      t("t5", "Âm", "3\n-1 -2 -3\n", "-3 -2 -1"),
      t("t6", "Bằng nhau", "4\n5 5 5 5\n", "5 5 5 5"),
      t("t7", "Trộn", "4\n10 -1 0 2\n", "2 0 -1 10"),
      t("t8", "Palindrome", "5\n1 2 3 2 1\n", "1 2 3 2 1"),
      t("t9", "Lớn", "3\n1000000000 0 -1000000000\n", "-1000000000 0 1000000000"),
      t("t10", "Dài", "6\n6 5 4 3 2 1\n", "1 2 3 4 5 6"),
    ],
  },
  {
    id: "p-py-min-max",
    titleVi: "Min và Max",
    statementVi: "Cho n và dãy n số nguyên. In giá trị nhỏ nhất và lớn nhất trên một dòng.",
    inputVi: "Dòng 1: n. Dòng 2: n số nguyên.",
    outputVi: "Hai số: min và max.",
    difficulty: "starter",
    tags: ["python", "list"],
    language: "python",
    sampleCodePython: `import sys

data = list(map(int, sys.stdin.read().strip().split()))
n = data[0] if data else 0
arr = data[1:1+n]
print(min(arr), max(arr))
`,
    tests: [
      t("t1", "Mẫu", "5\n3 1 4 1 5\n", "1 5"),
      t("t2", "Một", "1\n7\n", "7 7"),
      t("t3", "Âm", "4\n-5 -1 -3 -2\n", "-5 -1"),
      t("t4", "Bằng nhau", "3\n2 2 2\n", "2 2"),
      t("t5", "Hai", "2\n10 -10\n", "-10 10"),
      t("t6", "Lớn", "3\n-1000000000 0 1000000000\n", "-1000000000 1000000000"),
      t("t7", "Đã sắp", "4\n1 2 3 4\n", "1 4"),
      t("t8", "Ngược", "4\n4 3 2 1\n", "1 4"),
      t("t9", "Có 0", "3\n0 5 -5\n", "-5 5"),
      t("t10", "Trộn", "6\n9 -2 9 -2 0 1\n", "-2 9"),
    ],
  },
  {
    id: "p-py-average-floor",
    titleVi: "Trung bình nguyên (làm tròn xuống)",
    statementVi: "Cho n (n>=1) và dãy n số nguyên không âm. In phần nguyên của trung bình: floor(sum/n).",
    inputVi: "Dòng 1: n. Dòng 2: n số nguyên không âm.",
    outputVi: "Một số nguyên.",
    difficulty: "easy",
    tags: ["python", "math", "list"],
    language: "python",
    sampleCodePython: `import sys

data = list(map(int, sys.stdin.read().strip().split()))
n = data[0]
arr = data[1:1+n]
print(sum(arr) // n)
`,
    tests: [
      t("t1", "Mẫu", "3\n1 2 3\n", "2"),
      t("t2", "Không chia hết", "2\n1 2\n", "1"),
      t("t3", "Một", "1\n9\n", "9"),
      t("t4", "Toàn 0", "4\n0 0 0 0\n", "0"),
      t("t5", "Lớn", "2\n1000000000 1000000001\n", "1000000000"),
      t("t6", "Bằng nhau", "5\n7 7 7 7 7\n", "7"),
      t("t7", "Năm số", "5\n1 2 3 4 5\n", "3"),
      t("t8", "Khác nhau", "4\n10 0 0 0\n", "2"),
      t("t9", "10 phần tử", "10\n1 2 3 4 5 6 7 8 9 10\n", "5"),
      t("t10", "Lớn hơn", "3\n100 99 98\n", "99"),
    ],
  },
  {
    id: "p-py-is-sorted",
    titleVi: "Mảng có tăng dần không?",
    statementVi: "Cho n và dãy n số nguyên. In YES nếu dãy không giảm (a[i] <= a[i+1]), ngược lại in NO.",
    inputVi: "Dòng 1: n. Dòng 2: n số nguyên.",
    outputVi: "YES hoặc NO.",
    difficulty: "easy",
    tags: ["python", "list", "loop"],
    language: "python",
    sampleCodePython: `import sys

data = list(map(int, sys.stdin.read().strip().split()))
n = data[0] if data else 0
arr = data[1:1+n]
ok = all(arr[i] <= arr[i+1] for i in range(len(arr)-1))
print("YES" if ok else "NO")
`,
    tests: [
      t("t1", "Tăng", "4\n1 2 3 4\n", "YES"),
      t("t2", "Không", "4\n1 3 2 4\n", "NO"),
      t("t3", "Bằng nhau", "3\n5 5 5\n", "YES"),
      t("t4", "Một", "1\n9\n", "YES"),
      t("t5", "Rỗng", "0\n\n", "YES"),
      t("t6", "Giảm", "3\n3 2 1\n", "NO"),
      t("t7", "Không giảm", "5\n1 1 2 2 5\n", "YES"),
      t("t8", "Âm", "4\n-5 -3 -3 0\n", "YES"),
      t("t9", "Cuối nhỏ", "3\n1 2 0\n", "NO"),
      t("t10", "Hai phần tử đúng", "2\n1 2\n", "YES"),
    ],
  },
  {
    id: "p-py-unique-count",
    titleVi: "Đếm số phần tử khác nhau",
    statementVi: "Cho n và dãy n số nguyên. Đếm có bao nhiêu giá trị khác nhau.",
    inputVi: "Dòng 1: n. Dòng 2: n số nguyên.",
    outputVi: "Số lượng giá trị phân biệt.",
    difficulty: "easy",
    tags: ["python", "list", "set"],
    language: "python",
    sampleCodePython: `import sys

data = list(map(int, sys.stdin.read().strip().split()))
n = data[0] if data else 0
arr = data[1:1+n]
print(len(set(arr)))
`,
    tests: [
      t("t1", "Mẫu", "5\n1 2 2 3 1\n", "3"),
      t("t2", "Tất cả khác", "4\n1 2 3 4\n", "4"),
      t("t3", "Giống nhau", "4\n7 7 7 7\n", "1"),
      t("t4", "Rỗng", "0\n\n", "0"),
      t("t5", "Một", "1\n5\n", "1"),
      t("t6", "Âm", "5\n-1 -1 -2 -2 -3\n", "3"),
      t("t7", "Có 0", "4\n0 0 1 0\n", "2"),
      t("t8", "Lớn", "3\n1000000000 1000000000 1\n", "2"),
      t("t9", "Hai", "2\n1 2\n", "2"),
      t("t10", "Nhiều trùng", "6\n1 1 1 2 2 3\n", "3"),
    ],
  },
  {
    id: "p-py-char-count",
    titleVi: "Đếm ký tự trong chuỗi",
    statementVi: "Cho một chuỗi s và một ký tự c (ở dòng thứ hai). Đếm số lần c xuất hiện trong s (phân biệt hoa thường).",
    inputVi: "Dòng 1: chuỗi s. Dòng 2: ký tự c.",
    outputVi: "Số lần xuất hiện.",
    difficulty: "starter",
    tags: ["python", "string"],
    language: "python",
    sampleCodePython: `import sys

lines = sys.stdin.read().splitlines()
s = lines[0] if len(lines) > 0 else ""
c = lines[1] if len(lines) > 1 and lines[1] else ""
if not c:
    print(0)
else:
    print(s.count(c[0]))
`,
    tests: [
      t("t1", "Mẫu", "banana\na\n", "3"),
      t("t2", "Không có", "hello\nz\n", "0"),
      t("t3", "Một", "abc\na\n", "1"),
      t("t4", "Cuối", "abc\nc\n", "1"),
      t("t5", "Khoảng trắng", "a b c\n \n", "2"),
      t("t6", "Hoa thường khác", "AbA\na\n", "0"),
      t("t7", "Số", "122333\n3\n", "3"),
      t("t8", "Chuỗi rỗng", "\na\n", "0"),
      t("t9", "Tất cả", "aaaa\na\n", "4"),
      t("t10", "Ký tự đặc biệt", "a!b!c!\n!\n", "3"),
    ],
  },
  {
    id: "p-py-upper-count",
    titleVi: "Đếm chữ hoa",
    statementVi: "Cho một dòng chuỗi s. Đếm số ký tự chữ hoa A-Z trong s.",
    inputVi: "Một dòng chuỗi s.",
    outputVi: "Số chữ hoa.",
    difficulty: "starter",
    tags: ["python", "string", "loop"],
    language: "python",
    sampleCodePython: `import sys

s = sys.stdin.read().rstrip('\\n').rstrip('\\r')
print(sum(1 for ch in s if 'A' <= ch <= 'Z'))
`,
    tests: [
      t("t1", "Mẫu", "Hello World\n", "2"),
      t("t2", "Không có", "hello\n", "0"),
      t("t3", "Toàn hoa", "ABC\n", "3"),
      t("t4", "Rỗng", "\n", "0"),
      t("t5", "Trộn số", "AbC123De\n", "3"),
      t("t6", "Một chữ hoa", "aBcd\n", "1"),
      t("t7", "Khoảng trắng", "A B C\n", "3"),
      t("t8", "Ký tự đặc biệt", "A!B@c#\n", "2"),
      t("t9", "Câu", "I Love Python\n", "3"),
      t("t10", "Tất cả thường", "python3\n", "0"),
    ],
  },
  {
    id: "p-py-anagram",
    titleVi: "Kiểm tra anagram (chữ thường)",
      statementVi: "Cho hai chuỗi gồm chữ thường a-z. In YES nếu hai chuỗi là anagram (cùng ký tự, khác thứ tự), ngược lại in NO.",
    inputVi: "Dòng 1: chuỗi thứ nhất. Dòng 2: chuỗi thứ hai.",
    outputVi: "YES hoặc NO.",
    difficulty: "easy",
    tags: ["python", "string", "sorting"],
    language: "python",
    sampleCodePython: `import sys

lines = sys.stdin.read().splitlines()
a = lines[0].strip() if len(lines) > 0 else ""
b = lines[1].strip() if len(lines) > 1 else ""
print("YES" if sorted(a) == sorted(b) else "NO")
`,
    tests: [
      t("t1", "YES", "listen\nsilent\n", "YES"),
      t("t2", "NO", "hello\nworld\n", "NO"),
      t("t3", "Rỗng", "\n\n", "YES"),
      t("t4", "Khác độ dài", "abc\nab\n", "NO"),
      t("t5", "Giống nhau", "abc\nabc\n", "YES"),
      t("t6", "Anagram", "anagram\nnagaram\n", "YES"),
      t("t7", "Không", "rat\ncar\n", "NO"),
      t("t8", "Một ký tự", "a\na\n", "YES"),
      t("t9", "Một ký tự khác", "a\nb\n", "NO"),
      t("t10", "Lặp", "aabbcc\nbaccab\n", "YES"),
    ],
  },
  {
    id: "p-py-count-negative",
    titleVi: "Đếm số âm",
    statementVi: "Cho n và dãy n số nguyên. Đếm bao nhiêu số nhỏ hơn 0.",
    inputVi: "Dòng 1: n. Dòng 2: n số nguyên.",
    outputVi: "Số lượng số âm.",
    difficulty: "starter",
    tags: ["python", "list", "loop"],
    language: "python",
    sampleCodePython: `import sys

data = list(map(int, sys.stdin.read().strip().split()))
n = data[0] if data else 0
arr = data[1:1+n]
print(sum(1 for x in arr if x < 0))
`,
    tests: [
      t("t1", "Mẫu", "5\n-1 0 2 3 -5\n", "2"),
      t("t2", "Tất cả âm", "3\n-1 -2 -3\n", "3"),
      t("t3", "Không có", "3\n1 2 0\n", "0"),
      t("t4", "Có 0", "4\n0 0 -1 -2\n", "2"),
      t("t5", "Một", "1\n-5\n", "1"),
      t("t6", "Một dương", "1\n5\n", "0"),
      t("t7", "Rỗng", "0\n\n", "0"),
      t("t8", "Trộn", "6\n-2 4 0 7 -1 8\n", "2"),
      t("t9", "Lớn", "2\n-1000000000 1000000000\n", "1"),
      t("t10", "Toàn 0", "5\n0 0 0 0 0\n", "0"),
    ],
  },
  {
    id: "p-py-product-1-n",
    titleVi: "Tích từ 1 đến n",
    statementVi: "Cho số nguyên n (1 <= n <= 12). Tính tích 1 * 2 * ... * n.",
    inputVi: "Một số nguyên n.",
    outputVi: "Tích từ 1 đến n.",
    difficulty: "starter",
    tags: ["python", "loop", "math"],
    language: "python",
    sampleCodePython: `n = int(input().strip())
ans = 1
for i in range(2, n + 1):
    ans *= i
print(ans)
`,
    tests: [
      t("t1", "Mẫu", "5\n", "120"),
      t("t2", "1", "1\n", "1"),
      t("t3", "2", "2\n", "2"),
      t("t4", "3", "3\n", "6"),
      t("t5", "4", "4\n", "24"),
      t("t6", "6", "6\n", "720"),
      t("t7", "7", "7\n", "5040"),
      t("t8", "10", "10\n", "3628800"),
      t("t9", "11", "11\n", "39916800"),
      t("t10", "12", "12\n", "479001600"),
    ],
  },
  {
    id: "p-py-leap-year",
    titleVi: "Năm nhuận",
      statementVi: "Cho năm dương y. In YES nếu y là năm nhuận theo lịch Gregorian, ngược lại in NO. (Nhuận nếu chia hết cho 400, hoặc chia hết cho 4 nhưng không chia hết cho 100).",
    inputVi: "Một số nguyên dương y.",
    outputVi: "YES hoặc NO.",
    difficulty: "easy",
    tags: ["python", "if", "math"],
    language: "python",
    sampleCodePython: `y = int(input().strip())
is_leap = (y % 400 == 0) or (y % 4 == 0 and y % 100 != 0)
print("YES" if is_leap else "NO")
`,
    tests: [
      t("t1", "Mẫu", "2024\n", "YES"),
      t("t2", "Không nhuận", "2023\n", "NO"),
      t("t3", "Chia hết 100", "1900\n", "NO"),
      t("t4", "Chia hết 400", "2000\n", "YES"),
      t("t5", "4", "4\n", "YES"),
      t("t6", "1", "1\n", "NO"),
      t("t7", "2004", "2004\n", "YES"),
      t("t8", "2100", "2100\n", "NO"),
      t("t9", "2400", "2400\n", "YES"),
      t("t10", "1996", "1996\n", "YES"),
    ],
  },
  {
    id: "p-py-last-digit",
    titleVi: "Chữ số cuối",
    statementVi: "Cho một số nguyên n. In chữ số cuối của |n|.",
    inputVi: "Một số nguyên n.",
    outputVi: "Chữ số cuối.",
    difficulty: "starter",
    tags: ["python", "math"],
    language: "python",
    sampleCodePython: `n = int(input().strip())
print(abs(n) % 10)
`,
    tests: [
      t("t1", "Mẫu", "123\n", "3"),
      t("t2", "Âm", "-57\n", "7"),
      t("t3", "0", "0\n", "0"),
      t("t4", "Một chữ số", "9\n", "9"),
      t("t5", "Lớn", "1000000000\n", "0"),
      t("t6", "Âm lớn", "2\n-1000000000 -999999999\n", "-999999999"),
      t("t7", "10", "10\n", "0"),
      t("t8", "99", "99\n", "9"),
      t("t9", "-2", "-2\n", "2"),
      t("t10", "123456789", "123456789\n", "9"),
    ],
  },
  {
    id: "p-py-index-of-max",
    titleVi: "Vị trí số lớn nhất",
    statementVi: "Cho n và dãy n số nguyên. In vị trí (1-based) của số lớn nhất đầu tiên trong dãy.",
    inputVi: "Dòng 1: n. Dòng 2: n số nguyên.",
    outputVi: "Vị trí 1-based.",
    difficulty: "easy",
    tags: ["python", "list", "loop"],
    language: "python",
    sampleCodePython: `import sys

data = list(map(int, sys.stdin.read().strip().split()))
n = data[0]
arr = data[1:1+n]
best = 0
for i in range(1, n):
    if arr[i] > arr[best]:
        best = i
print(best + 1)
`,
    tests: [
      t("t1", "Mẫu", "5\n1 5 2 4 3\n", "2"),
      t("t2", "Đầu", "4\n9 1 2 3\n", "1"),
      t("t3", "Cuối", "4\n1 2 3 9\n", "4"),
      t("t4", "Một phần tử", "1\n-7\n", "1"),
      t("t5", "Bằng nhau", "3\n7 7 7\n", "1"),
      t("t6", "Âm", "4\n-5 -1 -3 -2\n", "2"),
      t("t7", "Lớn", "3\n-1000000000 0 1000000000\n", "3"),
      t("t8", "Trùng max", "5\n3 9 9 1 2\n", "2"),
      t("t9", "Hai", "2\n10 20\n", "2"),
      t("t10", "Giảm dần", "3\n3 2 1\n", "1 2 3"),
    ],
  },
  {
    id: "p-py-sum-squares",
    titleVi: "Tổng bình phương",
    statementVi: "Cho n và dãy n số nguyên. Tính tổng bình phương các phần tử: a1^2 + ... + an^2.",
    inputVi: "Dòng 1: n. Dòng 2: n số nguyên.",
    outputVi: "Một số nguyên là tổng bình phương.",
    difficulty: "easy",
    tags: ["python", "math", "list"],
    language: "python",
    sampleCodePython: `import sys

data = list(map(int, sys.stdin.read().strip().split()))
n = data[0] if data else 0
arr = data[1:1+n]
print(sum(x * x for x in arr))
`,
    tests: [
      t("t1", "Mẫu", "3\n1 2 3\n", "14"),
      t("t2", "Rỗng", "0\n\n", "0"),
      t("t3", "Một", "1\n5\n", "25"),
      t("t4", "Âm", "3\n-1 -2 -3\n", "14"),
      t("t5", "Có 0", "3\n0 0 0\n", "0"),
      t("t6", "Trộn", "4\n1 -1 2 -2\n", "10"),
      t("t7", "Lớn", "2\n100000 100000\n", "20000000000"),
      t("t8", "Hai", "2\n3 4\n", "25"),
      t("t9", "Năm số", "5\n10 20 30 40 50\n", "50 40 30 20 10"),
      t("t10", "Giá trị 10", "1\n10\n", "100"),
    ],
  },
  {
    id: "p-py-reverse-words",
    titleVi: "Đảo thứ tự từ",
      statementVi: "Cho một dòng văn bản gồm các từ cách nhau bởi khoảng trắng. In lại các từ theo thứ tự ngược lại, cách nhau bởi một khoảng trắng.",
    inputVi: "Một dòng văn bản.",
    outputVi: "Các từ theo thứ tự ngược.",
    difficulty: "easy",
    tags: ["python", "string", "list"],
    language: "python",
    sampleCodePython: `import sys

s = sys.stdin.read().rstrip('\\n').rstrip('\\r')
words = s.split()
print(' '.join(reversed(words)))
`,
    tests: [
      t("t1", "Mẫu", "hello world\n", "world hello"),
      t("t2", "Một từ", "python\n", "python"),
      t("t3", "Ba từ", "I love CP\n", "CP love I"),
      t("t4", "Nhiều khoảng trắng", "  a   b  c  \n", "c b a"),
      t("t5", "Số", "1 2 3 4\n", "4 3 2 1"),
      t("t6", "Năm từ", "one two three four five\n", "five four three two one"),
      t("t7", "Ký tự", "a-b c_d e\n", "e c_d a-b"),
      t("t8", "Hai từ", "xin chao\n", "chao xin"),
      t("t9", "Rỗng", "\n", ""),
      t("t10", "Tab/spaces", "a\tb  c\n", "c b a"),
    ],
  },
  {
    id: "p-py-count-odd",
    titleVi: "Đếm số lẻ",
    statementVi: "Cho n và dãy n số nguyên. Đếm bao nhiêu số lẻ.",
    inputVi: "Dòng 1: n. Dòng 2: n số nguyên.",
    outputVi: "Số lượng số lẻ.",
    difficulty: "starter",
    tags: ["python", "list", "loop"],
    language: "python",
    sampleCodePython: `import sys

data = list(map(int, sys.stdin.read().strip().split()))
n = data[0] if data else 0
arr = data[1:1+n]
print(sum(1 for x in arr if x % 2 != 0))
`,
    tests: [
      t("t1", "Mẫu", "5\n1 2 3 4 5\n", "3"),
      t("t2", "Không có", "3\n2 4 6\n", "0"),
      t("t3", "Tất cả lẻ", "4\n1 3 5 7\n", "4"),
      t("t4", "Âm", "4\n-1 -2 -3 -4\n", "2"),
      t("t5", "Rỗng", "0\n\n", "0"),
      t("t6", "Một lẻ", "1\n9\n", "1"),
      t("t7", "Một chẵn", "1\n8\n", "0"),
      t("t8", "Có 0", "3\n0 1 2\n", "1"),
      t("t9", "Trộn", "6\n-2 0 7 8 11 4\n", "2"),
      t("t10", "Lớn", "3\n1000000001 1000000002 1000000003\n", "2"),
    ],
  },
  {
    id: "p-py-multiplication-row",
    titleVi: "Bảng nhân một dòng",
    statementVi: "Cho số nguyên n. In 10 giá trị n*1 n*2 ... n*10 trên một dòng, cách nhau bởi khoảng trắng.",
    inputVi: "Một số nguyên n.",
    outputVi: "10 giá trị cách nhau bởi khoảng trắng.",
    difficulty: "starter",
    tags: ["python", "loop", "math"],
    language: "python",
    sampleCodePython: `n = int(input().strip())
print(' '.join(str(n * i) for i in range(1, 11)))
`,
    tests: [
      t("t1", "Mẫu", "3\n", "3 6 9 12 15 18 21 24 27 30"),
      t("t2", "1", "1\n", "1 2 3 4 5 6 7 8 9 10"),
      t("t3", "0", "0\n", "0 0 0 0 0 0 0 0 0 0"),
      t("t4", "Âm", "-2\n", "-2 -4 -6 -8 -10 -12 -14 -16 -18 -20"),
      t("t5", "5", "5\n", "5 10 15 20 25 30 35 40 45 50"),
      t("t6", "10", "10\n", "10 20 30 40 50 60 70 80 90 100"),
      t("t7", "7", "7\n", "7 14 21 28 35 42 49 56 63 70"),
      t("t8", "9", "9\n", "9 18 27 36 45 54 63 72 81 90"),
      t("t9", "12", "12\n", "12 24 36 48 60 72 84 96 108 120"),
      t("t10", "100", "100\n", "100 200 300 400 500 600 700 800 900 1000"),
    ],
  },
  {
    id: "p-py-first-last",
    titleVi: "Phần tử đầu và cuối",
    statementVi: "Cho n (n>=1) và dãy n số nguyên. In phần tử đầu và phần tử cuối trên một dòng.",
    inputVi: "Dòng 1: n. Dòng 2: n số nguyên.",
    outputVi: "Hai số: phần tử đầu và cuối.",
    difficulty: "starter",
    tags: ["python", "list"],
    language: "python",
    sampleCodePython: `import sys

data = list(map(int, sys.stdin.read().strip().split()))
n = data[0]
arr = data[1:1+n]
print(arr[0], arr[-1])
`,
    tests: [
      t("t1", "Mẫu", "5\n1 2 3 4 5\n", "1 5"),
      t("t2", "Một phần tử", "1\n7\n", "7 7"),
      t("t3", "Hai", "2\n10 20\n", "10 20"),
      t("t4", "Âm", "3\n-1 -2 -3\n", "-1 -3"),
      t("t5", "Giống nhau", "4\n5 1 2 5\n", "5 5"),
      t("t6", "Lớn", "3\n1000000000 0 -1000000000\n", "1000000000 -1000000000"),
      t("t7", "Đảo", "4\n4 3 2 1\n", "4 1"),
      t("t8", "0", "2\n0 9\n", "0 9"),
      t("t9", "Năm", "5\n9 8 7 6 5\n", "9 5"),
      t("t10", "Hỗn hợp", "6\n-5 0 2 2 0 -1\n", "-5 -1"),
    ],
  },
  {
    id: "p-py-sign",
    titleVi: "Dấu của số",
    statementVi: "Cho số nguyên n. In -1 nếu n âm, 0 nếu n bằng 0, 1 nếu n dương.",
    inputVi: "Một số nguyên n.",
    outputVi: "-1, 0 hoặc 1.",
    difficulty: "starter",
    tags: ["python", "if", "math"],
    language: "python",
    sampleCodePython: `n = int(input().strip())
if n < 0:
    print(-1)
elif n == 0:
    print(0)
else:
    print(1)
`,
    tests: [
      t("t1", "Dương", "5\n", "1"),
      t("t2", "Âm", "-3\n", "-1"),
      t("t3", "0", "0\n", "0"),
      t("t4", "1", "1\n", "1"),
      t("t5", "-1", "-1\n", "-1"),
      t("t6", "Lớn dương", "1000000000\n", "1"),
      t("t7", "Lớn âm", "-1000000000\n", "-1"),
      t("t8", "2", "2\n", "1"),
      t("t9", "-999", "-999\n", "-1"),
      t("t10", "42", "42\n", "1"),
    ],
  },
  {
    id: "p-py-count-evens-1-n",
    titleVi: "Đếm số chẵn từ 1 đến n",
    statementVi: "Cho số nguyên n (n >= 0). Đếm có bao nhiêu số chẵn trong đoạn từ 1 đến n.",
    inputVi: "Một số nguyên n.",
    outputVi: "Số lượng số chẵn.",
    difficulty: "starter",
    tags: ["python", "math", "loop"],
    language: "python",
    sampleCodePython: `n = int(input().strip())
# số chẵn trong 1..n là n//2
print(n // 2)
`,
    tests: [
      t("t1", "Mẫu", "10\n", "5"),
      t("t2", "0", "0\n", "0"),
      t("t3", "1", "1\n", "0"),
      t("t4", "2", "2\n", "1"),
      t("t5", "3", "3\n", "1"),
      t("t6", "100", "100\n", "50"),
      t("t7", "99", "99\n", "49"),
      t("t8", "1000000", "1000000\n", "500000"),
      t("t9", "7", "7\n", "3"),
      t("t10", "8", "8\n", "4"),
    ],
  },
  {
    id: "p-py-count-divisors",
    titleVi: "Đếm ước số",
    statementVi: "Cho số nguyên dương n (n <= 10^6). Đếm số lượng ước dương của n.",
    inputVi: "Một số nguyên dương n.",
    outputVi: "Số ước dương của n.",
    difficulty: "easy",
    tags: ["python", "math", "loop"],
    language: "python",
    sampleCodePython: `n = int(input().strip())
ans = 0
i = 1
while i * i <= n:
    if n % i == 0:
        ans += 1
        if i * i != n:
            ans += 1
    i += 1
print(ans)
`,
    tests: [
      t("t1", "Mẫu", "12\n", "6"),
      t("t2", "1", "1\n", "1"),
      t("t3", "Số nguyên tố", "13\n", "2"),
      t("t4", "Số chính phương", "36\n", "9"),
      t("t5", "2", "2\n", "2"),
      t("t6", "100", "100\n", "9"),
      t("t7", "97", "97\n", "2"),
      t("t8", "60", "60\n", "12"),
      t("t9", "999983", "999983\n", "2"),
      t("t10", "72", "72\n", "12"),
    ],
  },
  {
    id: "p-py-remove-vowels",
    titleVi: "Loại bỏ nguyên âm",
      statementVi: "Cho một chuỗi s gồm chữ cái ASCII. In chuỗi sau khi bỏ tất cả nguyên âm (a, e, i, o, u, A, E, I, O, U).",
    inputVi: "Một dòng chuỗi s.",
    outputVi: "Chuỗi đã bỏ nguyên âm.",
    difficulty: "easy",
    tags: ["python", "string", "loop"],
    language: "python",
    sampleCodePython: `import sys

s = sys.stdin.read().rstrip('\\n').rstrip('\\r')
vowels = set("aeiouAEIOU")
print(''.join(ch for ch in s if ch not in vowels))
`,
    tests: [
      t("t1", "Mẫu", "hello\n", "hll"),
      t("t2", "Toàn nguyên âm", "aeiou\n", ""),
      t("t3", "Không có", "rhythm\n", "rhythm"),
      t("t4", "Hoa", "AEIOUxyz\n", "xyz"),
      t("t5", "Trộn", "Beautiful Day\n", "Btfl Dy"),
      t("t6", "Rỗng", "\n", ""),
      t("t7", "Một ký tự a", "a\n", ""),
      t("t8", "Một ký tự b", "b\n", "b"),
      t("t9", "Python", "Python\n", "Pythn"),
      t("t10", "Số và chữ", "a1e2i3o4u5\n", "12345"),
    ],
  },
  {
    id: "p-py-max-of-two",
    titleVi: "Số lớn hơn trong 2 số",
    statementVi: "Cho hai số nguyên a và b. In số lớn hơn.",
    inputVi: "Một dòng chứa hai số nguyên a b.",
    outputVi: "Số lớn hơn.",
    difficulty: "starter",
    tags: ["python", "if", "math"],
    language: "python",
    sampleCodePython: `a, b = map(int, input().split())
print(a if a >= b else b)
`,
    tests: [
      t("t1", "Mẫu", "3 5\n", "5"),
      t("t2", "Bằng nhau", "7 7\n", "7"),
      t("t3", "Âm", "-1 -5\n", "-1"),
      t("t4", "Trộn", "-10 10\n", "10"),
      t("t5", "Đảo", "9 2\n", "9"),
      t("t6", "0", "0 0\n", "0"),
      t("t7", "Lớn", "1000000000 -1000000000\n", "1000000000"),
      t("t8", "Âm lớn", "2\n-1000000000 -1\n", "-1000000000"),
      t("t9", "Một dương một 0", "0 5\n", "5"),
      t("t10", "Biên", "-2147483648 2147483647\n", "2147483647"),
    ],
  },
];
