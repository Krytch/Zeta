import type { CurriculumModule, DependencyEdge, Lesson, Problem } from "@platform/shared-types";

const STEP_HEADINGS = [
  "1. Định nghĩa và thuật ngữ",
  "2. Bản chất toán học",
  "3. Vấn đề thuật toán giải quyết",
  "4. Tại sao cần kỹ thuật này",
  "5. Kiến thức tiên quyết",
  "6. Công thức và ký hiệu",
  "7. Cách nhận diện bài",
  "8. Quá trình tư duy",
  "9. Brute force và tối ưu",
  "10. Pseudocode",
  "11. Code C++17 hoàn chỉnh",
  "12. Giải thích code và STL",
  "13. Trace ví dụ minh hoạ",
  "14. Chứng minh đúng đắn",
  "15. Độ phức tạp",
  "16. Edge cases",
  "17. Tối ưu và biến thể",
  "18. Bài tập",
  "19. Tài liệu tham khảo",
] as const;

interface LessonBlueprint {
  id: string;
  moduleId: string;
  titleVi: string;
  titleEn: string;
  kind: Lesson["kind"];
  level: Lesson["level"];
  summaryVi: string;
  prerequisites: readonly string[];
  concept: string;
  math: string;
  problem: string;
  why: string;
  prerequisiteVi: string;
  formula: string;
  recognize: string;
  thinking: string;
  brute: string;
  optimized: string;
  pseudocode: string;
  code: string;
  stl: string;
  trace: string;
  proof: string;
  complexity: string;
  edgeCases: string;
  variants: string;
  exerciseVi: string;
  references: readonly string[];
  exercises: readonly string[];
}

function buildLesson(blueprint: LessonBlueprint): Lesson {
  const bodies = [
    blueprint.concept,
    blueprint.math,
    blueprint.problem,
    blueprint.why,
    blueprint.prerequisiteVi,
    blueprint.formula,
    blueprint.recognize,
    blueprint.thinking,
    `${blueprint.brute} Hướng tối ưu: ${blueprint.optimized}`,
    blueprint.pseudocode,
    "Xem đoạn code C++17 dưới đây; sao chép sang IDE để biên dịch và chạy thật.",
    blueprint.stl,
    blueprint.trace,
    blueprint.proof,
    blueprint.complexity,
    blueprint.edgeCases,
    blueprint.variants,
    blueprint.exerciseVi,
    `Đọc lại: ${blueprint.references.join(", ")}`,
  ];
  return {
    id: blueprint.id,
    moduleId: blueprint.moduleId,
    titleVi: blueprint.titleVi,
    titleEn: blueprint.titleEn,
    kind: blueprint.kind,
    level: blueprint.level,
    summaryVi: blueprint.summaryVi,
    prerequisites: blueprint.prerequisites,
    steps: bodies.map((bodyVi, index) => ({
      headingVi: STEP_HEADINGS[index] ?? `Bước ${index + 1}`,
      bodyVi,
    })),
    cpp17Code: blueprint.code,
    complexityVi: blueprint.complexity,
    checkpointVi: blueprint.proof,
    exercises: blueprint.exercises,
    references: blueprint.references,
  };
}

const CSES = "https://cses.fi/problemset/";
const USACO = "https://usaco.guide/";
const CP_ALG = "https://cp-algorithms.com/";
const CF = "https://codeforces.com/problemset";
const ATCODER = "https://atcoder.jp/contests/";
const VNOI = "https://vnoi.info/wiki/algo/basic/prefix-sum.md";

export const EXTRA_MODULES: readonly CurriculumModule[] = [
  {
    id: "part-a",
    part: "A",
    titleVi: "Nền tảng từ số 0",
    descriptionVi: "C++17, độ phức tạp, sắp xếp và tư duy đọc constraints.",
    lessonIds: ["cpp-io", "complexity", "sorting"],
  },
  {
    id: "part-b",
    part: "B",
    titleVi: "Thuật toán cơ bản",
    descriptionVi: "Brute force, prefix sum, tìm kiếm nhị phân, two pointers.",
    lessonIds: ["prefix-sum", "binary-search", "two-pointers"],
  },
  {
    id: "part-d",
    part: "D",
    titleVi: "Cấu trúc dữ liệu",
    descriptionVi: "Stack/queue, Fenwick, Segment Tree, DSU.",
    lessonIds: ["stack-queue", "fenwick-tree", "segment-tree", "union-find"],
  },
  {
    id: "part-e",
    part: "E",
    titleVi: "Đồ thị",
    descriptionVi: "BFS, DFS, Dijkstra và tư duy trạng thái đồ thị.",
    lessonIds: ["bfs", "dfs", "dijkstra"],
  },
  {
    id: "part-f",
    part: "F",
    titleVi: "Quy hoạch động",
    descriptionVi: "Từ bài toán con tới knapsack và tối ưu trạng thái.",
    lessonIds: ["dp-basics", "knapsack"],
  },
  {
    id: "part-g",
    part: "G",
    titleVi: "Chuỗi",
    descriptionVi: "Trie và các cấu trúc tiền tố cho chuỗi.",
    lessonIds: ["trie"],
  },
  {
    id: "part-h",
    part: "H",
    titleVi: "Số học",
    descriptionVi: "Modulo, gcd, lũy thừa nhị phân và căn sơ cấp.",
    lessonIds: ["modular-arithmetic", "primality-factors"],
  },
  {
    id: "part-i",
    part: "I",
    titleVi: "Quy hoạch động nâng cao",
    descriptionVi: "LIS, thứ tự tối ưu và DP trên trạng thái phức tạp hơn.",
    lessonIds: ["lis"],
  },
  {
    id: "part-j",
    part: "J",
    titleVi: "Đồ thị nâng cao",
    descriptionVi: "Cây khung nhỏ nhất và luồng tối đa.",
    lessonIds: ["mst", "max-flow"],
  },
  {
    id: "part-k",
    part: "K",
    titleVi: "Chuỗi nâng cao",
    descriptionVi: "KMP/Z-function và tự động hóa trạng thái chuỗi.",
    lessonIds: ["kmp"],
  },
  {
    id: "part-l",
    part: "L",
    titleVi: "Hình học cơ bản",
    descriptionVi: "Tích chéo, giao đoạn và công cụ hình học rời rạc.",
    lessonIds: ["geometry-basics"],
  },
];

export const EXTRA_PROBLEMS: readonly Problem[] = [
  {
    id: "p-complexity",
    titleVi: "Ước lượng số phép toán",
    source: "local",
    url: CSES,
    topicIds: ["complexity"],
    level: "CORE",
  },
  {
    id: "p-sorting",
    titleVi: "Sắp xếp và chọn phần tử",
    source: "CSES",
    url: CSES,
    topicIds: ["sorting"],
    level: "CORE",
  },
  {
    id: "p-binary-search",
    titleVi: "Tìm kiếm nhị phân trên đáp án",
    source: "CSES",
    url: CSES,
    topicIds: ["binary-search"],
    level: "CORE",
  },
  {
    id: "p-two-pointers",
    titleVi: "Cửa sổ và con trỏ kép",
    source: "Codeforces",
    url: CF,
    topicIds: ["two-pointers"],
    level: "CORE",
  },
  {
    id: "p-stack-queue",
    titleVi: "Biểu thức ngoặc và hàng đợi",
    source: "CSES",
    url: CSES,
    topicIds: ["stack-queue"],
    level: "CORE",
  },
  {
    id: "p-segment-tree",
    titleVi: "Truy vấn đoạn động",
    source: "CSES",
    url: CSES,
    topicIds: ["segment-tree"],
    level: "INTERMEDIATE",
  },
  {
    id: "p-union-find",
    titleVi: "Thành phần liên thông",
    source: "CSES",
    url: CSES,
    topicIds: ["union-find"],
    level: "INTERMEDIATE",
  },
  {
    id: "p-bfs",
    titleVi: "Đường đi ngắn nhất không trọng số",
    source: "CSES",
    url: CSES,
    topicIds: ["bfs"],
    level: "INTERMEDIATE",
  },
  {
    id: "p-dfs",
    titleVi: "Khám phá và chu trình",
    source: "USACO Guide",
    url: USACO,
    topicIds: ["dfs"],
    level: "INTERMEDIATE",
  },
  {
    id: "p-dijkstra",
    titleVi: "Đường đi ngắn nhất có trọng số",
    source: "CSES",
    url: CSES,
    topicIds: ["dijkstra"],
    level: "INTERMEDIATE",
  },
  {
    id: "p-dp-basics",
    titleVi: "Leo bậc thang và Fibonacci",
    source: "AtCoder",
    url: ATCODER,
    topicIds: ["dp-basics"],
    level: "INTERMEDIATE",
  },
  {
    id: "p-knapsack",
    titleVi: "Ba lô 0/1",
    source: "CP Algorithms",
    url: CP_ALG,
    topicIds: ["knapsack"],
    level: "INTERMEDIATE",
  },
  {
    id: "p-trie",
    titleVi: "Đếm tiền tố chuỗi",
    source: "Codeforces",
    url: CF,
    topicIds: ["trie"],
    level: "INTERMEDIATE",
  },
  {
    id: "p-modular",
    titleVi: "Lũy thừa và modulo lớn",
    source: "CSES",
    url: CSES,
    topicIds: ["modular-arithmetic"],
    level: "ADVANCED",
  },
  {
    id: "p-primality",
    titleVi: "Đếm số nguyên tố và phân tích",
    source: "CP Algorithms",
    url: CP_ALG,
    topicIds: ["primality-factors"],
    level: "ADVANCED",
  },
  {
    id: "p-lis",
    titleVi: "Dãy con tăng dài nhất",
    source: "CSES",
    url: CSES,
    topicIds: ["lis"],
    level: "ADVANCED",
  },
  {
    id: "p-mst",
    titleVi: "Cây khung nhỏ nhất",
    source: "CSES",
    url: CSES,
    topicIds: ["mst"],
    level: "ADVANCED",
  },
  {
    id: "p-max-flow",
    titleVi: "Luồng tối đa",
    source: "CP Algorithms",
    url: CP_ALG,
    topicIds: ["max-flow"],
    level: "EXPERT",
  },
  {
    id: "p-kmp",
    titleVi: "Đếm xuất hiện của mẫu",
    source: "CSES",
    url: CSES,
    topicIds: ["kmp"],
    level: "ADVANCED",
  },
  {
    id: "p-geometry",
    titleVi: "Giao đoạn và diện tích",
    source: "CP Algorithms",
    url: CP_ALG,
    topicIds: ["geometry-basics"],
    level: "ADVANCED",
  },
];

const BLUEPRINTS: readonly LessonBlueprint[] = [
  {
    id: "complexity",
    moduleId: "part-a",
    titleVi: "Độ phức tạp và đọc constraints",
    titleEn: "Complexity and reading constraints",
    kind: "foundation",
    level: "CORE",
    summaryVi: "Biến constraints thành ngân sách thời gian và chọn hướng thuật toán phù hợp.",
    prerequisites: ["cpp-io"],
    concept:
      "Độ phức tạp là cách ước lượng số phép toán khi n tăng, thường dùng O(·) cho giới hạn trên.",
    math: "Với n=10^5, O(n^2) là 10^10 phép — không thể chạy trong 1 giây; O(n log n) khoảng 1.7·10^6 là an toàn.",
    problem: "Chọn thuật toán trước khi viết code để tránh TLE khi n lớn.",
    why: "Constraint là hợp đồng ngầm của đề bài; bỏ qua nó là lỗi thiết kế, không phải lỗi code.",
    prerequisiteVi: "Cần đọc input C++17 và hiểu vòng lặp cơ bản.",
    formula: "Tổng chi phí ≈ số lần lặp × chi phí mỗi lần; log₂(10^9) ≈ 30.",
    recognize: "Đề ghi n ≤ 2·10^5, time limit 1s ⇒ cần O(n log n) hoặc tốt hơn.",
    thinking: "Đọc n → ước ngân sách → thử brute → loại dần vì quá chậm → chọn cấu trúc phù hợp.",
    brute: "Duyệt mọi cặp (i,j) để kiểm tra tính chất.",
    optimized: "Dùng sắp xếp, hash map, prefix sum hoặc two pointers để giảm một cấp lặp.",
    pseudocode: "READ n\nIF n <= 5000: O(n^2) OK\nELSE: ưu tiên O(n log n)",
    code: `#include <bits/stdc++.h>
using namespace std;

int main() {
\tios::sync_with_stdio(false);
\tcin.tie(nullptr);

\tlong long n;
\tcin >> n;

\tif (n <= 5000) {
\t\tcout << "O(n^2) acceptable\\n";
\t} else {
\t\tcout << "need O(n log n)\\n";
\t}
\treturn 0;
}`,
    stl: "std::chrono::steady_clock dùng để đo thời gian chạy thật trong lúc debug.",
    trace:
      "n=5000 → 25 triệu phép, số nguyên 64-bit vẫn đếm được; n=200000 → 4·10^10, bỏ qua ngay.",
    proof:
      "Mỗi giảm một cấp lặp làm số phép toán giảm theo cấp số nhân; vì vậy lựa chọn cuối cùng chạy được trong ngân sách.",
    complexity: "Thời gian O(n log n), bộ nhớ O(n) nếu cần lưu mảng trung gian.",
    edgeCases: "n=1, n=0, multi-test với tổng n rất lớn; đừng chỉ tối ưu cho một test.",
    variants: "Amortized O(1), O(log n) của map/set, và O(α(n)) của DSU.",
    exerciseVi: "Ước lượng và giải thích độ phức tạp của 5 bài trong CSES trước khi code.",
    references: [CSES, USACO],
    exercises: ["p-complexity"],
  },
  {
    id: "sorting",
    moduleId: "part-a",
    titleVi: "Sắp xếp và thứ tự tùy biến",
    titleEn: "Sorting and custom comparators",
    kind: "foundation",
    level: "CORE",
    summaryVi: "std::sort, comparator, ổn định và kỹ thuật sort theo nhiều tiêu chí.",
    prerequisites: ["complexity"],
    concept: "Sắp xếp đưa dữ liệu vào trật tự có thể tìm kiếm, gom nhóm hoặc xử lý tham lam.",
    math: "Mọi hoán vị của n phần tử có n! trạng thái; sort giảm về O(n log n) phép so sánh.",
    problem: "Xếp học sinh theo điểm giảm dần, tên tăng dần khi bằng điểm.",
    why: "Thứ tự đúng biến một bài toán phức tạp thành một lần quét tuyến tính.",
    prerequisiteVi: "Cần độ phức tạp và vector/struct C++17.",
    formula: "sort(first,last,comp) với comp(a,b) = true khi a đứng trước b.",
    recognize: "Đề yêu cầu 'theo thứ tự', 'nhỏ nhất/lớn nhất', 'tie-breaker'.",
    thinking: "Xác định khóa chính → khóa phụ → viết comparator chặt chẽ (strict weak ordering).",
    brute: "Chọn min lặp lại n lần là O(n^2).",
    optimized: "std::sort là introsort O(n log n), dùng stable_sort khi cần giữ thứ tự gốc.",
    pseudocode: "READ n\nREAD records\nSORT by score DESC, name ASC\nPRINT names",
    code: `#include <bits/stdc++.h>
using namespace std;

struct Student {
\tstring name;
\tint score;
};

int main() {
\tios::sync_with_stdio(false);
\tcin.tie(nullptr);

\tint n;
\tcin >> n;
\tvector<Student> a(n);
\tfor (auto& s : a) {
\t\tcin >> s.name >> s.score;
\t}

\tsort(a.begin(), a.end(), [](const Student& x, const Student& y) {
\t\tif (x.score != y.score) {
\t\t\treturn x.score > y.score;
\t\t}
\t\treturn x.name < y.name;
\t});

\tfor (const auto& s : a) {
\t\tcout << s.name << '\\n';
\t}
\treturn 0;
}`,
    stl: "stable_sort giữ thứ tự tương đối; nth_element tìm phần tử thứ k trung bình O(n).",
    trace: "Ba bản ghi (An,8), (Bình,9), (Chi,8) → Bình, An, Chi.",
    proof:
      "Comparator tạo một quan hệ thứ tự toàn phần trên khóa, nên sort trả đúng thứ tự yêu cầu.",
    complexity: "Thời gian O(n log n), bộ nhớ O(log n) cho stack đệ quy của introsort.",
    edgeCases:
      "Giống nhau hoàn toàn, phần tử trùng tên, so sánh không đối xứng gây undefined behavior.",
    variants: "Sort theo lambda, sort index để không copy struct lớn.",
    exerciseVi: "Giải 3 bài sort cơ bản trên CSES và giải thích tie-breaker.",
    references: [CSES, CP_ALG],
    exercises: ["p-sorting"],
  },
  {
    id: "binary-search",
    moduleId: "part-b",
    titleVi: "Tìm kiếm nhị phân",
    titleEn: "Binary search",
    kind: "algorithm",
    level: "CORE",
    summaryVi: "Tìm kiếm trên mảng đã sắp xếp và trên miền đáp án liên tục.",
    prerequisites: ["sorting"],
    concept: "Mỗi lần so sánh loại bỏ một nửa miền tìm kiếm nếu tính chất đơn điệu.",
    math: "Sau k lần còn n/2^k phần tử; k = ceil(log₂ n) ≤ 31 với n ≤ 10^9.",
    problem: "Tìm vị trí đầu tiên có giá trị ≥ x trong mảng tăng.",
    why: "Giảm tuyến tính O(n) xuống logarit là cách kinh điển để thoát TLE.",
    prerequisiteVi: "Cần sort và hiểu invariant trên đoạn [l,r].",
    formula: "lower_bound: giữ l là đáp án nhỏ nhất có thể, r là ngoài đáp án.",
    recognize: "Dữ liệu đã sort hoặc đáp án tăng theo tham số (min/max,...).",
    thinking: "Định nghĩa predicate P(x) đơn điệu → chọn biến l,r → viết guard chặt chẽ.",
    brute: "Duyệt từng phần tử cho tới khi gặp ≥ x.",
    optimized: "lower_bound C++ STL hoặc tự cài với mid = l + (r-l)/2.",
    pseudocode: "l=0, r=n\nWHILE l<r:\n mid=(l+r)/2\n IF a[mid]>=x: r=mid ELSE l=mid+1\nANSWER l",
    code: `#include <bits/stdc++.h>
using namespace std;

int main() {
\tios::sync_with_stdio(false);
\tcin.tie(nullptr);

\tint n, x;
\tcin >> n >> x;
\tvector<int> a(n);
\tfor (int& v : a) {
\t\tcin >> v;
\t}

\tauto it = lower_bound(a.begin(), a.end(), x);
\tbool found = (it != a.end() && *it == x);
\tcout << (it - a.begin()) << ' ' << found << '\\n';
\treturn 0;
}`,
    stl: "lower_bound / upper_bound / equal_range và binary_search.",
    trace: "a=[1,3,3,7], x=3 → lower_bound trả index 1, upper_bound trả index 3.",
    proof: "Invariant: đáp án luôn nằm trong [l,r]; mỗi bước thu hẹp mà không loại đáp án.",
    complexity: "Thời gian O(log n), bộ nhớ O(1).",
    edgeCases: "Mảng rỗng, x nhỏ hơn mọi phần tử, x lớn hơn mọi phần tử, phần tử trùng lặp.",
    variants: "Tìm trên đáp án thực với số lần lặp cố định 60–80.",
    exerciseVi: "Giải 3 bài 'Binary Search' trong CSES (Plane Ticket, Nested Ranges).",
    references: [CSES, CP_ALG],
    exercises: ["p-binary-search"],
  },
  {
    id: "two-pointers",
    moduleId: "part-b",
    titleVi: "Two pointers và cửa sổ trượt",
    titleEn: "Two pointers and sliding window",
    kind: "algorithm",
    level: "CORE",
    summaryVi: "Duy trì cửa sổ hợp lệ bằng hai con trỏ thay vì duyệt mọi cặp.",
    prerequisites: ["binary-search"],
    concept: "Hai chỉ số di chuyển một chiều, mỗi chỉ số đi qua mảng nhiều nhất một lần.",
    math: "Tổng số lần di chuyển là O(n+r) thay vì O(n·r) của mọi cửa sổ.",
    problem: "Đếm số cửa sổ dài k có tổng ≥ S hoặc tìm đoạn ngắn nhất thỏa điều kiện.",
    why: "Tính chất đơn điệu cho phép thu hẹp/mở rộng cửa sổ mà không quay lại.",
    prerequisiteVi: "Cần prefix sum/toàn cộng dồn và binary search tư duy đơn điệu.",
    formula: "Mở rộng right; trong khi điều kiện đúng, cập nhật đáp án rồi thu hẹp left.",
    recognize:
      "Yêu cầu đoạn con liên tiếp, 'ngắn nhất/dài nhất', hoặc 'mọi cặp' trên mảng đã sort.",
    thinking: "Chọn invariant cho cửa sổ → xác định khi nào mở rộng, khi nào thu hẹp.",
    brute: "Với mỗi left, thử mọi right: O(n^2).",
    optimized: "Mỗi con trỏ chỉ tăng: O(n) cho cửa sổ và O(n log n) nếu cần sort trước.",
    pseudocode:
      "right=0\nFOR left IN 0..n-1:\n WHILE right<n AND ok(left,right): right++\n UPDATE(left,right)\n IF right==left: right++",
    code: `#include <bits/stdc++.h>
using namespace std;

int main() {
\tios::sync_with_stdio(false);
\tcin.tie(nullptr);

\tint n;
\tlong long s;
\tcin >> n >> s;
\tvector<long long> a(n);
\tfor (auto& v : a) {
\t\tcin >> v;
\t}

\tlong long sum = 0;
\tint ans = n + 1;
\tint r = 0;
\tfor (int l = 0; l < n; ++l) {
\t\twhile (r < n && sum < s) {
\t\t\tsum += a[r++];
\t\t}
\t\tif (sum >= s) {
\t\t\tans = min(ans, r - l);
\t\t}
\t\tsum -= a[l];
\t}

\tcout << (ans <= n ? ans : -1) << '\\n';
\treturn 0;
}`,
    stl: "std::min/max và vector; queue/deque cho cửa sổ cần lấy min.",
    trace: "a=[2,3,1,2], S=5 → đoạn [2,3] dài 2; con trỏ r không bao giờ lùi.",
    proof: "Khi r dừng, mọi r' < r đều không thỏa; do đó không bỏ sót đoạn ngắn nhất.",
    complexity: "Thời gian O(n), bộ nhớ O(1) ngoài mảng đầu vào.",
    edgeCases: "Phần tử âm (prefix không đơn điệu), cửa sổ rỗng, l=r.",
    variants: "Dùng deque cho sliding window minimum, hoặc sort + two pointers cho tổng hai số.",
    exerciseVi: "Giải 'Maximum Sum of Segment' và 2 bài two-sum trên CSES.",
    references: [CSES, USACO],
    exercises: ["p-two-pointers"],
  },
  {
    id: "stack-queue",
    moduleId: "part-d",
    titleVi: "Stack, queue và deque",
    titleEn: "Stack, queue and deque",
    kind: "data-structure",
    level: "CORE",
    summaryVi: "LIFO/FIFO, kiểm tra ngoặc và mô phỏng hàng đợi bằng deque.",
    prerequisites: ["cpp-io"],
    concept: "Stack xử lý phần tử cuối thêm vào trước; queue xử lý phần tử cũ nhất trước.",
    math: "Mỗi push/pop là O(1) amortized; tổng n thao tác là O(n).",
    problem: "Kiểm tra chuỗi ngoặc cân bằng và xử lý thao tác thêm/xóa hai đầu.",
    why: "Cấu trúc đúng biến mô phỏng phức tạp thành vài dòng code.",
    prerequisiteVi: "Chỉ cần vector/string và vòng lặp C++17.",
    formula: "Stack: push/pop/top. Queue: push/pop/front. Deque: push_back/pop_front.",
    recognize: "Dấu ngoặc, biểu thức, lịch sử 'undo', BFS trước khi học đồ thị.",
    thinking: "Xác định thứ tự xử lý: gần nhất → stack; cũ nhất → queue.",
    brute: "Mỗi lần quét lại toàn bộ danh sách để tìm phần tử cần xử lý.",
    optimized: "Dùng std::stack/std::queue/std::deque cho O(1) mỗi thao tác.",
    pseudocode:
      "FOR ch IN string:\n IF open: push(ch)\n ELSE: IF stack empty OR top mismatch: FAIL; pop\nEND: stack empty?",
    code: `#include <bits/stdc++.h>
using namespace std;

int main() {
\tios::sync_with_stdio(false);
\tcin.tie(nullptr);

\tstring s;
\tcin >> s;
\tvector<char> st;

\tfor (char c : s) {
\t\tif (c == '(') {
\t\t\tst.push_back(c);
\t\t} else {
\t\t\tif (st.empty()) {
\t\t\t\tcout << "NO\\n";
\t\t\t\treturn 0;
\t\t\t}
\t\t\tst.pop_back();
\t\t}
\t}

\tcout << (st.empty() ? "YES" : "NO") << '\\n';
\treturn 0;
}`,
    stl: "std::stack, std::queue, std::deque; vector dùng làm stack thường nhanh hơn.",
    trace: "S=(()()) → đẩy, đẩy, bật, đẩy, bật, bật → rỗng → YES.",
    proof:
      "Mỗi dấu đóng ghép đúng dấu mở gần nhất chưa ghép; vì vậy stack rỗng khi và chỉ khi cân bằng.",
    complexity: "Thời gian O(n), bộ nhớ O(n) trong trường hợp xấu nhất.",
    edgeCases: "Chuỗi rỗng, chỉ có dấu mở, chỉ có dấu đóng, nhiều loại ngoặc.",
    variants: "Dùng stack lưu index trong bài 'largest rectangle'.",
    exerciseVi: "Giải 'Bracket Sequences' và một bài deque trên CSES.",
    references: [CSES, CP_ALG],
    exercises: ["p-stack-queue"],
  },
  {
    id: "segment-tree",
    moduleId: "part-d",
    titleVi: "Segment Tree",
    titleEn: "Segment tree",
    kind: "data-structure",
    level: "INTERMEDIATE",
    summaryVi: "Truy vấn và cập nhật đoạn trong O(log n) cho tổng/min/max.",
    prerequisites: ["fenwick-tree"],
    concept: "Cây nhị phân lưu thông tin của các đoạn; mỗi node là kết hợp của hai con.",
    math: "Độ cao cây là ceil(log₂ n); mỗi truy vấn chạm nhiều nhất O(log n) node rời rạc.",
    problem: "Cho cập nhật điểm và hỏi tổng đoạn l..r trên mảng thay đổi liên tục.",
    why: "Fenwick chỉ cộng dồn đơn giản;Segment Tree xử lý min/max và nhiều phép kết hợp khác.",
    prerequisiteVi: "Cần Fenwick Tree và đệ quy trên đoạn.",
    formula:
      "tree[v] = combine(tree[2v], tree[2v+1]); query l,r tách thành các node phủ hoàn toàn.",
    recognize: "Có update điểm hoặc đoạn + query đoạn với phép combine kết hợp được.",
    thinking:
      "Xác định phép combine → xây tree → cài update/query đệ quy với invariant đoạn [tl,tr].",
    brute: "Mỗi query quét l..r là O(n).",
    optimized: "Mỗi update/query O(log n), xây O(n).",
    pseudocode:
      "BUILD(v,tl,tr)\nUPDATE(v,tl,tr,pos,val)\nQUERY(v,tl,tr,l,r)-> combine kết quả các node phủ",
    code: `#include <bits/stdc++.h>
using namespace std;

struct Seg {
\tint n;
\tvector<long long> t;

\tSeg(const vector<long long>& a) {
\t\tn = static_cast<int>(a.size());
\t\tt.assign(4 * n, 0);
\t\tbuild(1, 0, n - 1, a);
\t}

\tvoid build(int v, int tl, int tr, const vector<long long>& a) {
\t\tif (tl == tr) {
\t\t\tt[v] = a[tl];
\t\t\treturn;
\t\t}
\t\tint tm = (tl + tr) / 2;
\t\tbuild(2 * v, tl, tm, a);
\t\tbuild(2 * v + 1, tm + 1, tr, a);
\t\tt[v] = t[2 * v] + t[2 * v + 1];
\t}

\tvoid add(int v, int tl, int tr, int pos, long long val) {
\t\tif (tl == tr) {
\t\t\tt[v] += val;
\t\t\treturn;
\t\t}
\t\tint tm = (tl + tr) / 2;
\t\tif (pos <= tm) {
\t\t\tadd(2 * v, tl, tm, pos, val);
\t\t} else {
\t\t\tadd(2 * v + 1, tm + 1, tr, pos, val);
\t\t}
\t\tt[v] = t[2 * v] + t[2 * v + 1];
\t}

\tlong long sum(int v, int tl, int tr, int l, int r) const {
\t\tif (l > r) {
\t\t\treturn 0;
\t\t}
\t\tif (l == tl && r == tr) {
\t\t\treturn t[v];
\t\t}
\t\tint tm = (tl + tr) / 2;
\t\treturn sum(2 * v, tl, tm, l, min(r, tm)) +
\t\t       sum(2 * v + 1, tm + 1, tr, max(l, tm + 1), r);
\t}
};

int main() {
\tios::sync_with_stdio(false);
\tcin.tie(nullptr);

\tint n;
\tcin >> n;
\tvector<long long> a(n);
\tfor (auto& v : a) {
\t\tcin >> v;
\t}

\tSeg s(a);
\tint q;
\tcin >> q;
\twhile (q--) {
\t\tint type, l, r;
\t\tcin >> type >> l;
\t\tif (type == 1) {
\t\t\tlong long v;
\t\t\tcin >> v;
\t\t\ts.add(1, 0, n - 1, l - 1, v);
\t\t} else {
\t\t\tcin >> r;
\t\t\tcout << s.sum(1, 0, n - 1, l - 1, r - 1) << '\\n';
\t\t}
\t}
\treturn 0;
}`,
    stl: "vector 4*n lưu cây; std::function hoặc struct cho đệ quy.",
    trace: "a=[1,2,3,4], query 2..4 → node [2,2] + node [3,4] = 9.",
    proof:
      "Mỗi node lưu đúng combine của đoạn nó phủ; query tách đoạn thành các node rời nhau nên tổng đúng.",
    complexity: "Xây O(n), update/query O(log n), bộ nhớ O(4n).",
    edgeCases: "n=1, query l>r, update ngoài phạm vi, phép combine không kết hợp được.",
    variants: "Lazy propagation cho update đoạn; iterative segment tree; min/max thay cho sum.",
    exerciseVi: "Giải 'Range Queries' và 'Increasing Array Queries' trên CSES.",
    references: [CSES, CP_ALG, VNOI],
    exercises: ["p-segment-tree"],
  },
  {
    id: "union-find",
    moduleId: "part-d",
    titleVi: "Disjoint Set Union (DSU)",
    titleEn: "Disjoint set union",
    kind: "data-structure",
    level: "INTERMEDIATE",
    summaryVi: "Gom nhóm và kiểm tra liên thông gần như O(1) nhờ path compression.",
    prerequisites: ["complexity"],
    concept: "DSU duy trì các tập rời nhau với hai thao tác: union và find.",
    math: "Path compression + union by size cho độ phức tạp amortized O(α(n)), α(10^9) ≤ 5.",
    problem: "Đếm thành phần liên thông sau nhiều cạnh nối; phát hiện chu trình.",
    why: "Dùng DSU thay DFS mỗi lần nối tránh O(n·q).",
    prerequisiteVi: "Cần độ phức tạp amortized và mảng cha.",
    formula: "parent[x] là đại diện; find(x) nén đường; union bằng cách gắn cây nhỏ vào cây lớn.",
    recognize: "Các câu hỏi 'có cùng nhóm không', 'nối hai nhóm', 'chu trình xuất hiện khi nào'.",
    thinking: "Ánh xạ đối tượng về index → khởi tạo parent[i]=i → lần lượt xử lý union/find.",
    brute: "DFS lại toàn đồ thị sau mỗi cạnh: O(q·(n+m)).",
    optimized: "Mỗi thao tác gần O(1).",
    pseudocode:
      "MAKE(n)\nUNION(a,b): ra=find(a), rb=find(b); if ra!=rb: parent[small]=big\nFIND(x): if parent[x]!=x: parent[x]=find(parent[x])",
    code: `#include <bits/stdc++.h>
using namespace std;

struct DSU {
\tvector<int> p, sz;

\tDSU(int n) : p(n), sz(n, 1) {
\t\tiota(p.begin(), p.end(), 0);
\t}

\tint find(int x) {
\t\treturn p[x] == x ? x : p[x] = find(p[x]);
\t}

\tbool unite(int a, int b) {
\t\ta = find(a);
\t\tb = find(b);
\t\tif (a == b) {
\t\t\treturn false;
\t\t}
\t\tif (sz[a] < sz[b]) {
\t\t\tswap(a, b);
\t\t}
\t\tp[b] = a;
\t\tsz[a] += sz[b];
\t\treturn true;
\t}
};

int main() {
\tios::sync_with_stdio(false);
\tcin.tie(nullptr);

\tint n, m;
\tcin >> n >> m;
\tDSU d(n);
\tint comp = n;

\tfor (int i = 0; i < m; ++i) {
\t\tint a, b;
\t\tcin >> a >> b;
\t\t--a;
\t\t--b;
\t\tif (d.unite(a, b)) {
\t\t\t--comp;
\t\t}
\t}

\tcout << comp << '\\n';
\treturn 0;
}`,
    stl: "std::iota khởi tạo parent, vector lưu size.",
    trace: "Nối 1-2, 2-3 → cùng đại diện; nối 1-3 là no-op (phát hiện chu trình).",
    proof:
      "Sau mỗi union, đại diện của hai cây bằng nhau; find trả đại diện duy nhất cho mỗi thành phần.",
    complexity: "Amortized O(α(n)) mỗi thao tác, bộ nhớ O(n).",
    edgeCases: "Self-loop, cạnh trùng, index 1-based trong đề cần trừ đi 1.",
    variants: "DSU với weight để cộng dồn, rollback DSU cho offline.",
    exerciseVi: "Giải 'Building Roads' và 'Circle Detection' trên CSES.",
    references: [CSES, CP_ALG],
    exercises: ["p-union-find"],
  },
  {
    id: "bfs",
    moduleId: "part-e",
    titleVi: "BFS và đường đi ngắn nhất không trọng số",
    titleEn: "BFS and unweighted shortest paths",
    kind: "graph",
    level: "INTERMEDIATE",
    summaryVi: "Duyệt theo lớp để tìm số cạnh ít nhất từ nguồn.",
    prerequisites: ["stack-queue"],
    concept: "BFS dùng queue, duyệt các đỉnh theo khoảng cách tăng dần từ nguồn.",
    math: "Mỗi cạnh được xét nhiều nhất hai lần; khoảng cách[] là số cạnh tối thiểu.",
    problem: "Tìm đường đi ngắn nhất trong đồ thị không trọng số hoặc lưới ô.",
    why: "DFS không đảm bảo đường đi ngắn nhất; BFS thì có nhờ thứ tự hàng đợi.",
    prerequisiteVi: "Cần queue và biểu diễn adjacency list.",
    formula: "dist[start]=0; khi pop u, mỗi neighbor v chưa thăm có dist[v]=dist[u]+1.",
    recognize: "Đề hỏi 'ít bước nhất', 'tối thiểu bao nhiêu cạnh', lan truyền theo lớp.",
    thinking: "Dựng graph → khởi tạo dist=-1 → queue start → relax neighbor.",
    brute: "Liệt kê mọi đường đi rồi chọn ngắn nhất là số mũ.",
    optimized: "BFS O(n+m).",
    pseudocode:
      "dist[]=-1\nqueue.push(s); dist[s]=0\nWHILE queue: u=pop; FOR v IN adj[u]: IF dist[v]<0: dist[v]=dist[u]+1; push(v)",
    code: `#include <bits/stdc++.h>
using namespace std;

int main() {
\tios::sync_with_stdio(false);
\tcin.tie(nullptr);

\tint n, m;
\tcin >> n >> m;
\tvector<vector<int>> g(n);
\tfor (int i = 0; i < m; ++i) {
\t\tint a, b;
\t\tcin >> a >> b;
\t\t--a;
\t\t--b;
\t\tg[a].push_back(b);
\t\tg[b].push_back(a);
\t}

\tvector<int> d(n, -1);
\tqueue<int> q;
\td[0] = 0;
\tq.push(0);

\twhile (!q.empty()) {
\t\tint u = q.front();
\t\tq.pop();
\t\tfor (int v : g[u]) {
\t\t\tif (d[v] < 0) {
\t\t\t\td[v] = d[u] + 1;
\t\t\t\tq.push(v);
\t\t\t}
\t\t}
\t}

\tfor (int x : d) {
\t\tcout << x << '\\n';
\t}
\treturn 0;
}`,
    stl: "queue<int>, vector<vector<int>>; dùng deque cho 0-1 BFS.",
    trace: "Tam giác 1-2-3-1 từ 1: dist[2]=1, dist[3]=1, dừng khi queue rỗng.",
    proof: "Khi một đỉnh được đưa vào queue lần đầu, mọi đường đi ngắn hơn đã được xét trước đó.",
    complexity: "Thời gian O(n+m), bộ nhớ O(n+m).",
    edgeCases: "Đồ thị không liên thông, đỉnh cô lập, đa cạnh, tự khép.",
    variants: "Multi-source BFS, 0-1 BFS, BFS trên bitmask state.",
    exerciseVi: "Giải 'Shortest Path' và 'Monsters' trên CSES.",
    references: [CSES, CP_ALG],
    exercises: ["p-bfs"],
  },
  {
    id: "dfs",
    moduleId: "part-e",
    titleVi: "DFS, đệ quy và thành phần liên thông",
    titleEn: "DFS and recursion",
    kind: "graph",
    level: "INTERMEDIATE",
    summaryVi: "Đi sâu để khám phá, phát hiện chu trình và tính toán trên cây.",
    prerequisites: ["bfs"],
    concept: "DFS đi càng sâu càng tốt rồi quay lui; cần visited để tránh lặp vô hạn.",
    math: "Mỗi đỉnh/cạnh được thăm hằng số lần: O(n+m).",
    problem: "Đếm thành phần liên thông, phát hiện chu trình, tính subtree size.",
    why: "Nhiều tính chất trên cây chỉ tự nhiên khi đi sâu và quay lui.",
    prerequisiteVi: "Cần BFS để hiểu khác biệt thứ tự duyệt.",
    formula: "visited[u]=true; for v in adj[u]: if !visited[v]: dfs(v)",
    recognize: "Bài yêu cầu khám phá toàn bộ, 'có đường đi không', 'cây', 'chu trình'.",
    thinking: "Chọn trạng thái cần lưu khi vào/ra đỉnh → viết dfs có visited và parent.",
    brute: "Thử mọi đường đi từ mỗi đỉnh.",
    optimized: "DFS một lần với visited.",
    pseudocode: "DFS(u,p):\n visited[u]=true\n FOR v IN adj[u]: IF v!=p AND !visited[v]: DFS(v,u)",
    code: `#include <bits/stdc++.h>
using namespace std;

int main() {
\tios::sync_with_stdio(false);
\tcin.tie(nullptr);

\tint n, m;
\tcin >> n >> m;
\tvector<vector<int>> g(n);
\tfor (int i = 0; i < m; ++i) {
\t\tint a, b;
\t\tcin >> a >> b;
\t\t--a;
\t\t--b;
\t\tg[a].push_back(b);
\t\tg[b].push_back(a);
\t}

\tvector<int> vis(n, 0);
\tfunction<void(int)> dfs = [&](int u) {
\t\tvis[u] = 1;
\t\tfor (int v : g[u]) {
\t\t\tif (!vis[v]) {
\t\t\t\tdfs(v);
\t\t\t}
\t\t}
\t};

\tint comp = 0;
\tfor (int i = 0; i < n; ++i) {
\t\tif (!vis[i]) {
\t\t\t++comp;
\t\t\tdfs(i);
\t\t}
\t}

\tcout << comp << '\\n';
\treturn 0;
}`,
    stl: "std::function cho lambda đệ quy; stack frames có thể tràn với n lớn.",
    trace: "Đồ thị rời rạc 3 thành phần → dfs gọi 3 lần từ 3 đỉnh chưa thăm.",
    proof:
      "Mỗi dfs khám phá đúng một thành phần vì từ một đỉnh đi được tới mọi đỉnh cùng thành phần.",
    complexity: "Thời gian O(n+m), bộ nhớ O(n) cho visited và stack đệ quy.",
    edgeCases: "Đệ quy sâu > 10^5 cần chuyển sang iterative; đồ thị có chu trình.",
    variants: "Tarjan/Kosaraju cho SCC, topological sort, tree DP.",
    exerciseVi: "Giải 'Building Roads' bằng DFS và một bài roundtrip trên CSES.",
    references: [CSES, CP_ALG],
    exercises: ["p-dfs"],
  },
  {
    id: "dijkstra",
    moduleId: "part-e",
    titleVi: "Dijkstra và hàng đợi ưu tiên",
    titleEn: "Dijkstra with priority queue",
    kind: "graph",
    level: "INTERMEDIATE",
    summaryVi: "Đường đi ngắn nhất với cạnh không âm bằng priority_queue.",
    prerequisites: ["bfs"],
    concept: "Luôn mở rộng đỉnh có dist nhỏ nhất; khi pop lần đầu thì dist là cuối cùng.",
    math: "Mỗi cạnh relax tối đa vài lần; với binary heap là O((n+m) log n).",
    problem: "Tìm đường đi ngắn nhất trong đồ thị có trọng số không âm.",
    why: "BFS chỉ đúng khi mọi cạnh có trọng số bằng nhau.",
    prerequisiteVi: "Cần BFS, priority_queue và hiểu invariant dist.",
    formula: "if (d[v] > d[u] + w) { d[v] = d[u] + w; push(v,d[v]); }",
    recognize: "Cạnh có chi phí, bản đồ đường, 'chi phí nhỏ nhất'.",
    thinking: "Dùng adjacency list có trọng số → dist inf → heap chứa (dist,vertex).",
    brute: "Bellman-Ford lặp n vòng O(nm).",
    optimized: "Dijkstra + heap O(m log n).",
    pseudocode:
      "d[]=INF; d[s]=0; heap.push(0,s)\nWHILE heap: (du,u)=pop; IF du!=d[u] CONTINUE; FOR (v,w): relax",
    code: `#include <bits/stdc++.h>
using namespace std;

int main() {
\tios::sync_with_stdio(false);
\tcin.tie(nullptr);

\tint n, m;
\tcin >> n >> m;
\tvector<vector<pair<int, int>>> g(n);
\tfor (int i = 0; i < m; ++i) {
\t\tint a, b, w;
\t\tcin >> a >> b >> w;
\t\t--a;
\t\t--b;
\t\tg[a].push_back({b, w});
\t}

\tconst long long INF = 4e18;
\tvector<long long> d(n, INF);
\tusing State = pair<long long, int>;
\tpriority_queue<State, vector<State>, greater<State>> pq;

\td[0] = 0;
\tpq.push({0, 0});

\twhile (!pq.empty()) {
\t\tauto [du, u] = pq.top();
\t\tpq.pop();
\t\tif (du != d[u]) {
\t\t\tcontinue;
\t\t}
\t\tfor (auto [v, w] : g[u]) {
\t\t\tif (d[v] > du + w) {
\t\t\t\td[v] = du + w;
\t\t\t\tpq.push({d[v], v});
\t\t\t}
\t\t}
\t}

\tfor (long long x : d) {
\t\tcout << (x == INF ? -1 : x) << '\\n';
\t}
\treturn 0;
}`,
    stl: "priority_queue với greater<pair<...>> là min-heap.",
    trace: "1→2(3), 1→3(1), 3→2(1): pop 3 trước, rồi cập nhật d[2]=2.",
    proof: "Đỉnh nhỏ nhất chưa xử lý không thể được cải thiện thêm qua cạnh không âm.",
    complexity: "Thời gian O((n+m) log n), bộ nhớ O(n+m).",
    edgeCases: "Trọng số âm (dùng Bellman-Ford), không liên thông, cạnh tự khép.",
    variants: "A*, 0-1 BFS, Dijkstra nhiều nguồn.",
    exerciseVi: "Giải 'Shortest Path' và 'Highway Construction' trên CSES.",
    references: [CSES, CP_ALG],
    exercises: ["p-dijkstra"],
  },
  {
    id: "dp-basics",
    moduleId: "part-f",
    titleVi: "Quy hoạch động cơ bản",
    titleEn: "Dynamic programming basics",
    kind: "algorithm",
    level: "INTERMEDIATE",
    summaryVi: "Chia bài toán thành trạng thái + chuyển trạng thái + thứ tự tính.",
    prerequisites: ["prefix-sum"],
    concept: "DP lưu kết quả của bài toán con để không tính lại nhiều lần.",
    math: "Số trạng thái × số chuyển = tổng chi phí; memoization biến đệ quy thành bảng.",
    problem: "Leo bậc thang: số cách đi tới bậc i là f[i-1]+f[i-2].",
    why: "Đệ quy ngây thơ là số mũ; DP là O(n).",
    prerequisiteVi: "Cần prefix sum và tư duy bài toán con.",
    formula: "dp[i] = combine(dp[i-1], dp[i-2], ...); dp[0] là base case.",
    recognize: "Có 'số cách', 'tối ưu', và kết quả hiện tại phụ thuộc vài kết quả trước.",
    thinking: "Định nghĩa dp[i] rõ ràng → base case → chuyển → thứ tự → đáp án.",
    brute: "Đệ quy không nhớ sinh cây trùng lặp khổng lồ.",
    optimized: "Mảng dp tuyến tính hoặc memoization.",
    pseudocode: "dp[0]=1\nFOR i IN 1..n: dp[i]=dp[i-1]+(i>=2?dp[i-2]:0)",
    code: `#include <bits/stdc++.h>
using namespace std;

int main() {
\tios::sync_with_stdio(false);
\tcin.tie(nullptr);

\tint n;
\tcin >> n;
\tvector<long long> dp(n + 1, 0);
\tdp[0] = 1;

\tfor (int i = 1; i <= n; ++i) {
\t\tdp[i] = dp[i - 1];
\t\tif (i >= 2) {
\t\t\tdp[i] += dp[i - 2];
\t\t}
\t}

\tcout << dp[n] << '\\n';
\treturn 0;
}`,
    stl: "vector<long long>; dùng modulo khi đề yêu cầu.",
    trace: "n=4 → dp: 1,1,2,3,5 → in 5.",
    proof: "Mọi cách tới bậc i đều kết thúc bằng bước từ i-1 hoặc i-2, hai tập này rời nhau.",
    complexity: "Thời gian O(n), bộ nhớ O(n) hoặc O(1) nếu chỉ cần vài trạng thái gần nhất.",
    edgeCases: "n=0, modulo, tràn long long.",
    variants: "DP đệ quy memo, DP bitmask, DP trên cây.",
    exerciseVi: "Giải 'Counting Paths' và 'Minimal Score' trên CSES.",
    references: [CSES, USACO],
    exercises: ["p-dp-basics"],
  },
  {
    id: "knapsack",
    moduleId: "part-f",
    titleVi: "Ba lô 0/1 (0/1 Knapsack)",
    titleEn: "0/1 Knapsack",
    kind: "algorithm",
    level: "INTERMEDIATE",
    summaryVi: "Bài toán kinh điển của Quy hoạch động: chọn tập đồ vật tối ưu giá trị trong giới hạn sức chứa W, mỗi vật dùng tối đa 1 lần.",
    prerequisites: ["dp-basics"],
    concept:
      "Hãy tưởng tượng bạn là một nhà thám hiểm đứng trước kho báu gồm n món đồ. Món thứ i có khối lượng w_i và giá trị c_i, nhưng chiếc ba lô của bạn chỉ chịu được tối đa tổng khối lượng W.\n\nVới mỗi món đồ, bạn chỉ có đúng hai lựa chọn nhị phân (0 hoặc 1): không lấy (0) hoặc lấy đúng một cái (1) — không được cắt nhỏ món đồ, cũng không được nhân bản nó. Để tránh phải thử hết 2^n tổ hợp, ta định nghĩa trạng thái quy hoạch động dp[j] là tổng giá trị lớn nhất có thể đạt được khi tổng khối lượng các vật đã chọn không vượt quá j.",
    math:
      "Gọi dp[i][j] là tổng giá trị lớn nhất khi xét i món đồ đầu tiên (từ 1 đến i) với sức chứa tối đa j (0 ≤ j ≤ W).\n\nKhi xét tới món đồ thứ i (w_i, c_i), có hai trường hợp rời nhau:\n1. Không chọn món i: giá trị tốt nhất giữ nguyên là dp[i-1][j].\n2. Chọn món i (chỉ hợp lệ nếu j ≥ w_i): ta dành ra w_i sức chứa cho món i, phần sức chứa còn lại j - w_i lấy kết quả tối ưu từ i-1 món trước đó: dp[i-1][j - w_i] + c_i.\n\nTừ đó có hệ thức truy hồi:\ndp[i][j] = max(dp[i-1][j], dp[i-1][j - w_i] + c_i)  (với j ≥ w_i).",
    problem:
      "Cho n đồ vật, đồ vật thứ i có trọng lượng w_i (số nguyên không âm) và giá trị c_i. Cho sức chứa tối đa của ba lô là W.\n\nYêu cầu: Tìm tổng giá trị lớn nhất có thể mang theo sao cho tổng trọng lượng các vật được chọn ≤ W, mỗi vật chỉ được chọn tối đa 1 lần.",
    why:
      "Khi nén bảng DP từ 2 chiều dp[i][j] xuống 1 chiều dp[j] để tiết kiệm bộ nhớ từ O(nW) xuống O(W), thứ tự vòng lặp j quyết định hoàn toàn bản chất bài toán:\n- Nếu duyệt j TĂNG DẦN (từ w_i lên W): khi tính dp[j], giá trị dp[j - w_i] vừa được cập nhật ở chính vòng lặp của vật i → vật i có thể bị cộng dồn nhiều lần (biến thành Unbounded Knapsack).\n- Nếu duyệt j GIẢM DẦN (từ W xuống w_i): khi tính dp[j], ô dp[j - w_i] nằm bên trái nên vẫn giữ nguyên giá trị của tầng i-1 → đảm bảo mỗi vật dùng tối đa 1 lần.",
    prerequisiteVi:
      "Bạn cần nắm vững tư duy Quy hoạch động cơ bản (xác định trạng thái, bài toán con, trường hợp cơ sở) và hiểu cách chuyển bảng 2 chiều sang mảng 1 chiều.",
    formula:
      "Khởi tạo: dp[0..W] = 0 (nếu cho phép ba lô không đầy).\nVới mỗi vật i có (w_i, c_i):\n  Duyệt v từ W giảm dần về w_i:\n    dp[v] = max(dp[v], dp[v - w_i] + c_i)",
    recognize:
      "Dấu hiệu nhận biết bài toán Ba lô 0/1 trong đề thi:\n- Có tập n đối tượng độc lập, mỗi đối tượng chỉ được chọn hoặc bỏ qua.\n- Mỗi đối tượng tiêu tốn một 'tài nguyên' (khối lượng, thời gian, chi phí, sức khỏe) và mang lại một 'lợi ích' (điểm, giá trị).\n- Có một ngưỡng giới hạn tổng tài nguyên W (thường W ≤ 10^4 hoặc 10^5 để O(nW) chạy kịp).",
    thinking:
      "Quy trình suy nghĩ chuẩn khi gặp bài toán:\n1. Nhận diện mỗi vật chỉ dùng tối đa 1 lần → nghĩ tới DP theo chỉ số vật i và sức chứa j.\n2. Kiểm tra giới hạn: nếu n × W ≤ 10^7 ~ 10^8 thì O(nW) đạt AC.\n3. Kiểm tra bộ nhớ: bảng 2D n × W có thể gây MLE (Memory Limit Exceeded) nếu n, W lớn → nén xuống 1 chiều O(W) và đảo chiều vòng lặp j từ W về w_i.\n4. Kiểm tra kiểu dữ liệu: tổng giá trị có thể vượt 2×10^9 → dùng long long.",
    brute:
      "Cách ngây thơ nhất là quay lui (Backtracking) hoặc duyệt bitmask thử tất cả 2^n tập con, kiểm tra tổng trọng lượng ≤ W và cập nhật giá trị lớn nhất.\nĐộ phức tạp thời gian: O(n · 2^n) — chỉ chạy được với n ≤ 20.",
    optimized:
      "Quy hoạch động 1 chiều giảm độ phức tạp thời gian xuống O(nW) và bộ nhớ xuống O(W), xử lý tốt với n ≤ 1000, W ≤ 10^5.",
    pseudocode:
      "dp[0..W] = 0\nFOR i = 1 .. n:\n    READ w_i, c_i\n    FOR v = W DOWN TO w_i:\n        dp[v] = max(dp[v], dp[v - w_i] + c_i)\nPRINT dp[W]",
    code: `#include <bits/stdc++.h>
using namespace std;

int main() {
\tios::sync_with_stdio(false);
\tcin.tie(nullptr);

\tint n, W;
\tcin >> n >> W;

\tvector<long long> dp(W + 1, 0);

\tfor (int i = 0; i < n; ++i) {
\t\tint w;
\t\tlong long c;
\t\tcin >> w >> c;

\t\tif (w > W) {
\t\t\tcontinue;
\t\t}

\t\t// Duyệt ngược từ W về w để mỗi vật chỉ được chọn tối đa 1 lần
\t\tfor (int v = W; v >= w; --v) {
\t\t\tdp[v] = max(dp[v], dp[v - w] + c);
\t\t}
\t}

\tcout << dp[W] << '\\n';
\treturn 0;
}`,
    stl:
      "- std::vector<long long> dp(W + 1, 0): cấp phát mảng 1 chiều kích thước W + 1, tự động khởi tạo toàn 0.\n- std::max(a, b): so sánh và trả về giá trị lớn hơn (yêu cầu cùng kiểu long long).",
    trace:
      "Ví dụ: n = 2, W = 5.\nKhởi tạo: dp = [0, 0, 0, 0, 0, 0]\n\n• Vật 1: (w = 3, c = 4). Duyệt v từ 5 xuống 3:\n  - v = 5: dp[5] = max(dp[5], dp[2] + 4) = 4\n  - v = 4: dp[4] = max(dp[4], dp[1] + 4) = 4\n  - v = 3: dp[3] = max(dp[3], dp[0] + 4) = 4\n  → dp = [0, 0, 0, 4, 4, 4]\n\n• Vật 2: (w = 2, c = 3). Duyệt v từ 5 xuống 2:\n  - v = 5: dp[5] = max(dp[5], dp[3] + 3) = max(4, 4 + 3) = 7\n  - v = 4: dp[4] = max(dp[4], dp[2] + 3) = max(4, 0 + 3) = 4\n  - v = 3: dp[3] = max(dp[3], dp[1] + 3) = 4\n  - v = 2: dp[2] = max(dp[2], dp[0] + 3) = 3\n  → dp = [0, 0, 3, 4, 4, 7]\n\nKết quả cuối cùng: dp[5] = 7 (chọn cả hai vật 3 + 2 = 5).",
    proof:
      "Ta chứng minh bằng quy nạp theo chỉ số vật i:\n- Cơ sở: trước khi xét vật nào (i = 0), dp[v] = 0 với mọi v là tối ưu.\n- Bước quy nạp: giả sử trước vòng lặp vật i, mảng dp đang lưu đúng kết quả tối ưu của tầng i - 1. Khi xét vật i, vòng lặp v chạy từ W giảm dần về w_i. Tại thời điểm tính dp[v], mọi chỉ số nhỏ hơn v (cụ thể là v - w_i < v) CHƯA bị ghi đè trong vòng lặp hiện tại, nên dp[v - w_i] chắc chắn là giá trị của tầng i - 1. Do đó phép gán dp[v] = max(dp[v], dp[v - w_i] + c_i) tương đương hoàn toàn với công thức 2 chiều và đảm bảo vật i chỉ xuất hiện tối đa một lần.",
    complexity:
      "- Thời gian: O(n · W) vì với mỗi trong n vật, vòng lặp trong chạy tối đa W bước.\n- Bộ nhớ: O(W) nhờ kỹ thuật nén mảng 1 chiều (rolling array).\n- Lưu ý: nếu W quá lớn (ví dụ W ≤ 10^9) nhưng tổng giá trị ∑c_i nhỏ (≤ 10^5), ta đảo chiều DP: định nghĩa dp[val] = khối lượng nhỏ nhất để đạt tổng giá trị val (bài AtCoder Knapsack 2).",
    edgeCases:
      "1. Vật có w_i > W: cần bỏ qua (continue) ngay hoặc vòng lặp v = W xuống w_i tự không chạy.\n2. Vật miễn phí (w_i = 0, c_i > 0): vòng lặp vẫn chạy tới v = 0 và cộng dồn chính xác.\n3. Giá trị c_i âm: nếu không bắt buộc phải chọn, max() sẽ tự bỏ qua; nhưng nếu đề yêu cầu 'đạt đúng tổng khối lượng W', phải khởi tạo dp[1..W] = -INF và dp[0] = 0.\n4. Tràn số (Overflow): luôn dùng long long cho dp[] và c_i khi n·c_i > 2×10^9.",
    variants:
      "1. Unbounded Knapsack (vật dùng vô hạn lần): đổi chiều duyệt v từ w_i TĂNG DẦN lên W.\n2. Bounded Knapsack (mỗi vật có tối đa k_i cái): tách k_i thành các nhóm lũy thừa của 2 (1, 2, 4, ...) rồi quy về 0/1 Knapsack trong O(nW log k).\n3. Subset Sum / Đếm số cách tạo tổng S: thay max() bằng phép cộng dp[v] += dp[v - w_i].\n4. Truy vết (Reconstruction): cần giữ mảng 2 chiều (hoặc bitset/mảng boolean trace[i][v]) để truy ngược lại những vật nào đã được chọn.",
    exerciseVi:
      "Luyện tập thêm hai biến thể kinh điển:\n- AtCoder Educational DP Contest — D (Knapsack 1) & E (Knapsack 2: W lên tới 10^9).\n- CSES — Book Shop & Coin Combinations.",
    references: [CP_ALG, ATCODER],
    exercises: ["p-knapsack"],
  },
  {
    id: "trie",
    moduleId: "part-g",
    titleVi: "Trie cho tiền tố chuỗi",
    titleEn: "Trie for string prefixes",
    kind: "string",
    level: "INTERMEDIATE",
    summaryVi: "Cây tiền tố cho tìm kiếm prefix, XOR tối đa và tự động hoàn thành.",
    prerequisites: ["stack-queue"],
    concept: "Mỗi node là một tiền tố; cạnh là ký tự; node cuối đánh dấu một từ hoàn chỉnh.",
    math: "Tổng số node tối đa bằng tổng độ dài các từ; tra cứu prefix là O(|s|).",
    problem: "Đếm số từ có tiền tố p hoặc tìm số có XOR lớn nhất với x.",
    why: "Hash map không trả lời được truy vấn tiền tố theo thứ tự ký tự.",
    prerequisiteVi: "Cần mảng/struct và duyệt chuỗi.",
    formula: "node[u].next[c] là con; node[u].count là số từ đi qua u.",
    recognize: "Chuỗi, tiền tố, từ điển, XOR bit.",
    thinking: "Chọn alphabet (26 chữ cái hoặc 2 bit) → cài insert/query.",
    brute: "So sánh prefix với từng từ: O(số từ × |s|).",
    optimized: "O(|s|) cho mỗi thao tác.",
    pseudocode:
      "INSERT(s): u=0; FOR c IN s: create child; u=child; count[u]++\nQUERY(p): đi theo p; trả count[u]",
    code: `#include <bits/stdc++.h>
using namespace std;

struct Node {
\tint next[26]{};
\tint cnt = 0;
};

int main() {
\tios::sync_with_stdio(false);
\tcin.tie(nullptr);

\tvector<Node> tr(1);
\tint q;
\tcin >> q;

\twhile (q--) {
\t\tint type;
\t\tstring s;
\t\tcin >> type >> s;
\t\tint u = 0;

\t\tif (type == 1) {
\t\t\tfor (char c : s) {
\t\t\t\tint i = c - 'a';
\t\t\t\tif (!tr[u].next[i]) {
\t\t\t\t\ttr[u].next[i] = static_cast<int>(tr.size());
\t\t\t\t\ttr.emplace_back();
\t\t\t\t}
\t\t\t\tu = tr[u].next[i];
\t\t\t}
\t\t\t++tr[u].cnt;
\t\t} else {
\t\t\tfor (char c : s) {
\t\t\t\tint i = c - 'a';
\t\t\t\tif (!tr[u].next[i]) {
\t\t\t\t\tu = -1;
\t\t\t\t\tbreak;
\t\t\t\t}
\t\t\t\tu = tr[u].next[i];
\t\t\t}
\t\t\tcout << (u < 0 ? 0 : tr[u].cnt) << '\\n';
\t\t}
\t}
\treturn 0;
}`,
    stl: "array<int,26> hoặc vector<Node>; recursive traversal cho XOR trie.",
    trace: "Chèn 'ana', 'anh' → node 'an' có cnt=2; query 'an' trả 2.",
    proof: "Mỗi từ có tiền tố p đi qua đúng node đại diện p, nên count tại node là số từ cần đếm.",
    complexity: "Thời gian O(|s|) mỗi thao tác, bộ nhớ O(tổng độ dài).",
    edgeCases: "Từ rỗng, ký tự ngoài alphabet, trùng từ, prefix là chính từ.",
    variants: "Binary trie cho XOR, compressed trie, Aho-Corasick.",
    exerciseVi: "Giải 'Prefix Queries' và 'MAX XOR' trên CSES.",
    references: [CSES, CP_ALG],
    exercises: ["p-trie"],
  },
  {
    id: "modular-arithmetic",
    moduleId: "part-h",
    titleVi: "Số học modulo và lũy thừa nhị phân",
    titleEn: "Modular arithmetic and binary exponentiation",
    kind: "math",
    level: "INTERMEDIATE",
    summaryVi: "Tính a^b mod m trong O(log b) và tránh tràn số trung gian.",
    prerequisites: ["complexity"],
    concept:
      "Phép modulo bảo toàn cộng/nhân, còn lũy thừa dùng bình phương lặp theo bit của số mũ.",
    math: "Nếu b chẵn: a^b = (a^(b/2))^2; nếu b lẻ: a^b = a·a^(b-1). Mỗi bước dịch số mũ phải một bit.",
    problem: "Tính a^b mod m với b tới 10^18, không thể nhân b lần.",
    why: "Dãy lũy thừa tăng theo cấp số nhân; bình phương lặp giảm số phép nhân về log₂(b).",
    prerequisiteVi: "Cần kiểu long long, toán tử bit và độ phức tạp logarit.",
    formula: "result = ∏ a^(2^i) với các bit i được bật trong b.",
    recognize: "Đề có a^b mod m, tổ hợp lớn, invertible element hoặc chu kỳ modulo.",
    thinking:
      "Chuẩn hóa a mod m → duyệt bit của b → nhân kết quả khi bit = 1 → bình phương đếm tiếp.",
    brute: "Nhân a với itself b lần: O(b), tràn và TLE.",
    optimized: "O(log b) phép nhân, dùng __int128 cho tích trung gian khi m tới 10^18.",
    pseudocode: "r = 1 % m\na %= m\nWHILE b > 0: IF b&1: r = r*a % m; a = a*a % m; b >>= 1",
    code: `#include <bits/stdc++.h>\nusing namespace std;\nusing int64 = long long;\nint64 modPow(int64 a, int64 e, int64 mod) {\n  int64 result = 1 % mod;\n  a %= mod;\n  while (e > 0) {\n    if (e & 1) result = (int64)((__int128)result * a % mod);\n    a = (int64)((__int128)a * a % mod);\n    e >>= 1;\n  }\n  return result;\n}\nint main() {\n  ios::sync_with_stdio(false);\n  cin.tie(nullptr);\n  int64 a, b, m;\n  cin >> a >> b >> m;\n  cout << modPow(a, b, m) << '\\n';\n  return 0;\n}`,
    stl: "long long, __int128 (GNU extension), toán tử & và >> trên số mũ.",
    trace: "3^13 mod 17: các bit 13 = 1101₂ → nhân 3, 9, 4, 16 → kết quả 12.",
    proof: "Mỗi bước giữ bất biến result·a^e ≡ a^(e_original) (mod m); khi e=0 result là đáp án.",
    complexity: "Thời gian O(log b), bộ nhớ O(1).",
    edgeCases: "m=1, b=0, a âm, tràn tích trung gian.",
    variants: "Ngịch modulo Fermat, CRT, log rời rạc, matrix exponentiation.",
    exerciseVi: "Giải 'Modular Exponentiation' trên CSES và thử m=10^9+7.",
    references: [CSES, CP_ALG],
    exercises: ["p-modular"],
  },
  {
    id: "primality-factors",
    moduleId: "part-h",
    titleVi: "Nguyên tố và phân tích ra thừa số",
    titleEn: "Primality and prime factorization",
    kind: "math",
    level: "ADVANCED",
    summaryVi: "Kiểm tra nguyên tố bằng căn và phân tích n trong O(√n).",
    prerequisites: ["modular-arithmetic"],
    concept: "Nếu n có ước lớn hơn √n thì ước còn lại nhỏ hơn √n, nên chỉ cần thử đến √n.",
    math: "Sàng Eratosthenes đánh dấu bội của p từ p²; mỗi số hợp có thừa số nhỏ nhất ≤ √n.",
    problem: "Kiểm tra nguyên tố hoặc liệt kê thừa số của n tới 10^12.",
    why: "Duyệt tới n là quá chậm; duyệt tới √n tốn tối đa 10^6 phép với n=10^12.",
    prerequisiteVi: "Cần modulo, lũy thừa và hiểu căn bậc hai số nguyên.",
    formula: "isPrime(n) = không tồn tại d với 2 ≤ d ≤ √n và n mod d = 0.",
    recognize: "Đề hỏi divisor, gcd, số nguyên tố, count divisors hoặc Euler phi.",
    thinking: "Loại 2 và các số chẵn → thử ước lẻ → dừng khi d·d > n.",
    brute: "Thử mọi d từ 2 đến n-1.",
    optimized: "Chia dần các ước, cập nhật n /= d; phần còn lại > 1 là thừa số nguyên tố.",
    pseudocode: "d = 2\nWHILE d*d <= n: WHILE n%d==0: push(d); n/=d; d++\nIF n>1: push(n)",
    code: `#include <bits/stdc++.h>\nusing namespace std;\nvector<long long> factorize(long long n) {\n  vector<long long> factors;\n  for (long long d = 2; d * d <= n; ++d) {\n    while (n % d == 0) {\n      factors.push_back(d);\n      n /= d;\n    }\n  }\n  if (n > 1) factors.push_back(n);\n  return factors;\n}\nint main() {\n  ios::sync_with_stdio(false);\n  cin.tie(nullptr);\n  long long n;\n  cin >> n;\n  auto factors = factorize(n);\n  cout << (factors.size() == 1 && factors[0] == n ? "PRIME" : "COMPOSITE") << '\\n';\n  for (long long p : factors) cout << p << ' ';\n  cout << '\\n';\n  return 0;\n}`,
    stl: "vector<long long>, vòng lặp range-based for.",
    trace: "n=60 → chia 2 hai lần, 3 một lần, 5 một lần → 2,2,3,5.",
    proof:
      "Sau khi chia hết ước d, mọi thừa số còn lại lớn hơn d; nếu n chưa bằng 1 khi d·d > n thì n là nguyên tố.",
    complexity: "O(√n) trường hợp xấu, bộ nhớ O(số thừa số).",
    edgeCases: "n=0, n=1, số chính phương, n=10^12 (d*d cần long long).",
    variants: "Miller-Rabin, Pollard Rho, sàng segmented, Euler phi.",
    exerciseVi: "Giải 'Counting Divisors' trên CSES và phân tích 10^12 bằng code trên.",
    references: [CP_ALG, CSES],
    exercises: ["p-primality"],
  },
  {
    id: "lis",
    moduleId: "part-i",
    titleVi: "Dãy con tăng dài nhất",
    titleEn: "Longest increasing subsequence",
    kind: "algorithm",
    level: "ADVANCED",
    summaryVi: "DP O(n²) và tối ưu O(n log n) bằng mảng đuôi nhỏ nhất.",
    prerequisites: ["binary-search", "dp-basics"],
    concept: "tail[k] là giá trị nhỏ nhất có thể làm đuôi của dãy con tăng độ dài k+1.",
    math: "Với mỗi x, tìm vị trí đầu tiên tail[i] ≥ x bằng lower_bound và thay bằng x.",
    problem: "Tìm độ dài LIS của dãy n tới 2·10^5.",
    why: "DP O(n²) đúng nhưng quá chậm; mảng tail tận dụng tính đơn điệu để dùng tìm kiếm nhị phân.",
    prerequisiteVi: "Cần DP cơ bản và std::lower_bound.",
    formula: "len = max(len, i+1) với i = lower_bound(tail, x).",
    recognize: "Dãy con (không nhất thiết liên tiếp), tăng nghiêm ngặt, n lớn.",
    thinking: "Giữ đuôi nhỏ nhất cho mỗi độ dài → thay đuôi bằng x → độ dài lớn nhất là LIS.",
    brute: "dp[i] = 1 + max dp[j] với j<i và a[j]<a[i]: O(n²).",
    optimized: "lower_bound trên tail: O(n log n).",
    pseudocode:
      "tail = []\nFOR x IN a: i = lower_bound(tail, x); if i==end: push(x) else tail[i]=x\nANSWER tail.size()",
    code: `#include <bits/stdc++.h>\nusing namespace std;\nint main() {\n  ios::sync_with_stdio(false);\n  cin.tie(nullptr);\n  int n;\n  cin >> n;\n  vector<long long> tail;\n  for (int i = 0; i < n; ++i) {\n    long long x;\n    cin >> x;\n    auto it = lower_bound(tail.begin(), tail.end(), x);\n    if (it == tail.end()) tail.push_back(x);\n    else *it = x;\n  }\n  cout << tail.size() << '\\n';\n  return 0;\n}`,
    stl: "vector, lower_bound, iterator.",
    trace: "2 6 8 3 4 5 1 → tail lần lượt là 2, 2, 2, 2/3, 2/3/4, 2/3/4/5, 1/3/4/5 → LIS=4.",
    proof:
      "Bất biến: tail[i] nhỏ nhất trong mọi dãy con tăng độ dài i+1; thay bằng x không làm mất dãy nào và có thể kéo dài thêm.",
    complexity: "Thời gian O(n log n), bộ nhớ O(n).",
    edgeCases: "Dãy giảm, phần tử trùng nhau, n=0, long long âm.",
    variants: "LIS không giảm (upper_bound), reconstruction bằng predecessor, LIS trên cặp.",
    exerciseVi: "Giải 'Longest Increasing Subsequence' trên CSES và in lại một dãy cụ thể.",
    references: [CSES, CP_ALG],
    exercises: ["p-lis"],
  },
  {
    id: "mst",
    moduleId: "part-j",
    titleVi: "Cây khung nhỏ nhất với Kruskal",
    titleEn: "Minimum spanning tree with Kruskal",
    kind: "graph",
    level: "ADVANCED",
    summaryVi: "Sắp xếp cạnh và dùng DSU để chọn n-1 cạnh nhỏ nhất không tạo chu trình.",
    prerequisites: ["dijkstra", "union-find"],
    concept: "Mỗi đồ thị liên thông có cây khung; Kruskal tham lam theo cạnh nhỏ nhất an toàn.",
    math: "Cut property: cạnh nhỏ nhất cắt qua một lát cắt luôn thuộc một MST.",
    problem: "Tổng trọng số nhỏ nhất của cây khung trong đồ thị vô hướng.",
    why: "Duyệt mọi cây khung là quá lớn; tham lam có chứng minh đúng đắn.",
    prerequisiteVi: "Cần DSU và sắp xếp cạnh theo trọng số.",
    formula: "answer = Σ w(e) với e được chọn khi find(u) ≠ find(v).",
    recognize: "Đồ thị vô hướng, trọng số cạnh, cần nối tất cả đỉnh với tổng nhỏ nhất.",
    thinking: "Sắp cạnh tăng dần → nối nếu hai đầu khác thành phần → dừng khi chọn n-1 cạnh.",
    brute: "Liệt kê tập con n-1 cạnh rồi kiểm tra liên thông: quá hổn độn.",
    optimized: "O(m log m) do sắp xếp, DSU gần O(1) mỗi cạnh.",
    pseudocode: "sort(edges)\nFOR e: IF find(u)!=find(v): union; take(w)\nIF chosen<n-1: no MST",
    code: `#include <bits/stdc++.h>\nusing namespace std;\nstruct DSU {\n  vector<int> p, sz;\n  DSU(int n) : p(n), sz(n, 1) { iota(p.begin(), p.end(), 0); }\n  int find(int x) { return p[x] == x ? x : p[x] = find(p[x]); }\n  bool unite(int a, int b) {\n    a = find(a); b = find(b);\n    if (a == b) return false;\n    if (sz[a] < sz[b]) swap(a, b);\n    p[b] = a; sz[a] += sz[b];\n    return true;\n  }\n};\nstruct Edge { int u, v; long long w; };\nint main() {\n  ios::sync_with_stdio(false);\n  cin.tie(nullptr);\n  int n, m;\n  cin >> n >> m;\n  vector<Edge> edges(m);\n  for (auto &e : edges) cin >> e.u >> e.v >> e.w;\n  sort(edges.begin(), edges.end(), [](const Edge &a, const Edge &b) { return a.w < b.w; });\n  DSU dsu(n);\n  long long answer = 0;\n  int chosen = 0;\n  for (const auto &e : edges) {\n    if (dsu.unite(e.u, e.v)) { answer += e.w; ++chosen; }\n  }\n  cout << (chosen == n - 1 ? answer : -1) << '\\n';\n  return 0;\n}`,
    stl: "std::sort, lambda comparator, std::iota, vector<struct>.",
    trace: "Tam giác cạnh 1,2,3 → chọn 1 và 2, bỏ 3 vì tạo chu trình → tổng 3.",
    proof:
      "Cut property đảm bảo cạnh nhỏ nhất qua mỗi lát cắt an toàn; DSU ngăn chu trình nên tập chọn là cây khung.",
    complexity: "Thời gian O(m log m), bộ nhớ O(n+m).",
    edgeCases: "Đồ thị không liên thông, trọng số âm, nhiều cạnh trùng, n=1.",
    variants: "Prim với priority_queue, MST trên cây con, borůvka.",
    exerciseVi: "Giải 'Building Roads' trên CSES và biến thể đếm số MST.",
    references: [CSES, CP_ALG],
    exercises: ["p-mst"],
  },
  {
    id: "max-flow",
    moduleId: "part-j",
    titleVi: "Luồng tối đa với Dinic",
    titleEn: "Maximum flow with Dinic",
    kind: "graph",
    level: "EXPERT",
    summaryVi: "BFS tạo level graph, DFS đẩy luồng theo các cạnh còn dư trong O(V²E) lý thuyết.",
    prerequisites: ["bfs", "mst"],
    concept: "Mỗi cạnh có sức chứa; luồng vào bằng luồng ra tại mọi đỉnh trừ source/sink.",
    math: "Max-flow min-cut: giá trị luồng tối đa bằng sức chứa nhỏ nhất của một lát cắt.",
    problem: "Đẩy nhiều luồng nhất từ source tới sink qua mạng có sức chứa.",
    why: "Dinic nhóm nhiều đường tăng trong một BFS nên nhanh hơn Ford-Fulkerson cơ bản.",
    prerequisiteVi: "Cần BFS, DFS và hiểu đồ thị có hướng.",
    formula: "flow += dfs(s, ∞); mỗi dfs trả luồng nhỏ nhất dọc đường đi.",
    recognize: "Phân bổ tài nguyên, cắt đồ thị, bipartite matching, bài toán capacity.",
    thinking:
      "Thêm cạnh ngược có sức chứa 0 → BFS phân tầng → DFS đẩy theo tầng → lặp tới không còn đường.",
    brute: "Tìm từng đường tăng mà không phân tầng: có thể rất chậm.",
    optimized: "Dinic với current-arc iterator: thực tế nhanh cho đồ thị CP.",
    pseudocode: "WHILE bfs(level): ptr=0; WHILE pushed=dfs(s,INF): flow+=pushed",
    code: `#include <bits/stdc++.h>\nusing namespace std;\nstruct Dinic {\n  struct Edge { int to, rev; long long cap; };\n  int n;\n  vector<vector<Edge>> g;\n  vector<int> level, ptr;\n  Dinic(int n) : n(n), g(n), level(n), ptr(n) {}\n  void addEdge(int v, int to, long long cap) {\n    Edge a{to, (int)g[to].size(), cap};\n    Edge b{v, (int)g[v].size(), 0};\n    g[v].push_back(a);\n    g[to].push_back(b);\n  }\n  bool bfs(int s, int t) {\n    fill(level.begin(), level.end(), -1);\n    queue<int> q;\n    level[s] = 0;\n    q.push(s);\n    while (!q.empty()) {\n      int v = q.front(); q.pop();\n      for (const Edge &e : g[v]) {\n        if (e.cap > 0 && level[e.to] < 0) { level[e.to] = level[v] + 1; q.push(e.to); }\n      }\n    }\n    return level[t] >= 0;\n  }\n  long long dfs(int v, int t, long long pushed) {\n    if (pushed == 0) return 0;\n    if (v == t) return pushed;\n    for (int &cid = ptr[v]; cid < (int)g[v].size(); ++cid) {\n      Edge &e = g[v][cid];\n      if (e.cap <= 0 || level[e.to] != level[v] + 1) continue;\n      long long tr = dfs(e.to, t, min(pushed, e.cap));\n      if (tr == 0) continue;\n      e.cap -= tr;\n      g[e.to][e.rev].cap += tr;\n      return tr;\n    }\n    return 0;\n  }\n  long long maxflow(int s, int t) {\n    long long flow = 0;\n    const long long INF = (1LL << 60);\n    while (bfs(s, t)) {\n      fill(ptr.begin(), ptr.end(), 0);\n      while (long long pushed = dfs(s, t, INF)) flow += pushed;\n    }\n    return flow;\n  }\n};\nint main() {\n  ios::sync_with_stdio(false);\n  cin.tie(nullptr);\n  int n, m;\n  cin >> n >> m;\n  Dinic dinic(n);\n  for (int i = 0; i < m; ++i) {\n    int u, v;\n    long long c;\n    cin >> u >> v >> c;\n    dinic.addEdge(u, v, c);\n  }\n  int s, t;\n  cin >> s >> t;\n  cout << dinic.maxflow(s, t) << '\\n';\n  return 0;\n}`,
    stl: "queue, vector<vector<Edge>>, references trong DFS để cập nhật current arc.",
    trace: "S→A cap 3, A→T cap 2, S→T cap 1 ⇒ max-flow 3.",
    proof:
      "Khi BFS không còn đường từ s tới t trong residual graph, tập đỉnh reachable tạo lát cắt có sức chứa bằng luồng hiện tại.",
    complexity: "O(V²E) trên lý thuyết, thường đủ nhanh cho đồ thị CP cỡ trung bình.",
    edgeCases: "s=t, cạnh song song, capacity 0, đồ thị không có đường đi.",
    variants: "Bipartite matching, min-cost max-flow, push-relabel.",
    exerciseVi: "Giải 'Maximum Flow' trên CSES và dùng kết quả để tìm min-cut.",
    references: [CP_ALG, CSES],
    exercises: ["p-max-flow"],
  },
  {
    id: "kmp",
    moduleId: "part-k",
    titleVi: "KMP và prefix function",
    titleEn: "KMP and prefix function",
    kind: "string",
    level: "ADVANCED",
    summaryVi: "Tiền xử lý mẫu O(m) rồi tìm mọi lần xuất hiện trong O(n+m).",
    prerequisites: ["trie"],
    concept: "pi[i] là độ dài tiền tố dài nhất của pattern cũng là hậu tố của pattern[0..i].",
    math: "Khi khớp dở ở vị trí j, lui về j = pi[j-1] thay vì quay lại đầu pattern.",
    problem: "Đếm hoặc liệt kê vị trí pattern xuất hiện trong text dài.",
    why: "So sánh naive O(nm) thất bại với text và pattern đều dài; KMP không bao giờ đọc lại text.",
    prerequisiteVi: "Cần duyệt chuỗi và hiểu tiền tố/hậu tố của một pattern.",
    formula: "while (j > 0 && p[j] != c) j = pi[j-1]; if (p[j] == c) ++j;",
    recognize: "Tìm mẫu, đếm prefix cũng suffix, chu kỳ chuỗi, số lần lặp.",
    thinking:
      "Tính pi cho pattern → quét text với con trỏ j → khi j==m ghi nhận và lui về pi[m-1].",
    brute: "Thử pattern tại từng vị trí text: O(nm).",
    optimized: "O(n+m), bộ nhớ O(m).",
    pseudocode:
      "pi = prefixFunction(p)\nj = 0\nFOR c IN text: while j>0 and p[j]!=c: j=pi[j-1]; if p[j]==c: j++; if j==m: found; j=pi[m-1]",
    code: `#include <bits/stdc++.h>\nusing namespace std;\nvector<int> prefixFunction(const string &p) {\n  vector<int> pi(p.size());\n  for (int i = 1; i < (int)p.size(); ++i) {\n    int j = pi[i - 1];\n    while (j > 0 && p[i] != p[j]) j = pi[j - 1];\n    if (p[i] == p[j]) ++j;\n    pi[i] = j;\n  }\n  return pi;\n}\nint main() {\n  ios::sync_with_stdio(false);\n  cin.tie(nullptr);\n  string text, pattern;\n  cin >> text >> pattern;\n  auto pi = prefixFunction(pattern);\n  int j = 0, count = 0;\n  for (char c : text) {\n    while (j > 0 && pattern[j] != c) j = pi[j - 1];\n    if (pattern[j] == c) ++j;\n    if (j == (int)pattern.size()) { ++count; j = pi[j - 1]; }\n  }\n  cout << count << '\\n';\n  return 0;\n}`,
    stl: "std::string, vector<int>, range-based for.",
    trace: "pattern 'aba' có pi = 0,0,1; text 'ababa' khớp ở vị trí 0 và 2.",
    proof:
      "Mỗi lần lui j theo pi[j-1] giữ mọi khớp có thể; con trỏ text chỉ tăng nên tổng số lần lui bị chặn bởi n.",
    complexity: "Thời gian O(n+m), bộ nhớ O(m).",
    edgeCases: "pattern rỗng (cần xử lý riêng), ký tự trùng lặp, text ngắn hơn pattern.",
    variants: "Z-function, Aho-Corasick cho nhiều mẫu, chu kỳ minimal.",
    exerciseVi: "Giải 'Finding a Word' trên CSES và thử reconstruction bằng Z-function.",
    references: [CSES, CP_ALG],
    exercises: ["p-kmp"],
  },
  {
    id: "geometry-basics",
    moduleId: "part-l",
    titleVi: "Hình học rời rạc: tích chéo và giao đoạn",
    titleEn: "Discrete geometry: cross product and segment intersection",
    kind: "geometry",
    level: "ADVANCED",
    summaryVi: "Dùng cross product để xác định hướng, giao đoạn và diện tích đa giác.",
    prerequisites: ["complexity"],
    concept: "Tích chéo của hai vector cho biết hướng quay và diện tích hình bình hành.",
    math: "cross(a,b,c) = (b-a) × (c-a); dấu dương/âm cho biết c nằm bên trái/phải của AB.",
    problem: "Kiểm tra hai đoạn có cắt nhau hay không và tính diện tích đa giác.",
    why: "Dùng góc hoặc đường thẳng dễ sai số; cross product chỉ dùng số nguyên khi tọa độ nguyên.",
    prerequisiteVi: "Cần kiểu long long và phép nhân không tràn.",
    formula: "diện tích đa giác = |Σ cross(O, p_i, p_{i+1})| / 2.",
    recognize: "Tọa độ nguyên, đoạn, tam giác, diện tích, hướng quay, bao lồi.",
    thinking:
      "Định nghĩa struct Point → cross/onSegment → kiểm tra hai điều kiện hướng ngược nhau.",
    brute: "Giải phương trình đường thẳng với số thực: dễ sai và chậm hơn.",
    optimized: "O(1) cho mỗi phép hỏi với số học nguyên.",
    pseudocode: "IF orient(a,b,c)*orient(a,b,d) < 0 AND orient(c,d,a)*orient(c,d,b) < 0: YES",
    code: `#include <bits/stdc++.h>\nusing namespace std;\nstruct Point { long long x, y; };\nlong long cross(const Point &a, const Point &b, const Point &c) {\n  return (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);\n}\nbool between(long long a, long long b, long long c) { return min(a, b) <= c && c <= max(a, b); }\nbool onSegment(const Point &a, const Point &b, const Point &p) {\n  return cross(a, b, p) == 0 && between(a.x, b.x, p.x) && between(a.y, b.y, p.y);\n}\nbool intersect(const Point &a, const Point &b, const Point &c, const Point &d) {\n  long long c1 = cross(a, b, c), c2 = cross(a, b, d);\n  long long c3 = cross(c, d, a), c4 = cross(c, d, b);\n  if (((c1 > 0 && c2 < 0) || (c1 < 0 && c2 > 0)) &&\n      ((c3 > 0 && c4 < 0) || (c3 < 0 && c4 > 0))) return true;\n  return c1 == 0 && onSegment(a, b, c) || c2 == 0 && onSegment(a, b, d) ||\n         c3 == 0 && onSegment(c, d, a) || c4 == 0 && onSegment(c, d, b);\n}\nint main() {\n  ios::sync_with_stdio(false);\n  cin.tie(nullptr);\n  Point a, b, c, d;\n  cin >> a.x >> a.y >> b.x >> b.y >> c.x >> c.y >> d.x >> d.y;\n  cout << (intersect(a, b, c, d) ? "YES" : "NO") << '\\n';\n  return 0;\n}`,
    stl: "struct, long long, std::min/max, toán học nguyên.",
    trace: "Đoạn (0,0)-(2,0) và (1,-1)-(1,1): hai dấu cross đều đổi ⇒ cắt nhau.",
    proof:
      "Hai đoạn cắt nhau khi mỗi đầu của đoạn này nằm ở phía khác nhau của đoạn kia, kể cả trường hợp chạm điểm được xử lý riêng.",
    complexity: "Mỗi phép hỏi O(1), bộ nhớ O(1).",
    edgeCases: "Đoạn suy biến, điểm trùng, tọa độ lớn gây tràn, cạnh nằm cùng đường thẳng.",
    variants: "Bao lồi Andrew, convex hull trick, diện tích đa giác, khoảng cách điểm-đoạn.",
    exerciseVi: "Giải 'Segment Intersection' trên CSES và tính diện tích đa giác bằng shoelace.",
    references: [CP_ALG, CSES],
    exercises: ["p-geometry"],
  },
];

export const EXTRA_LESSONS: readonly Lesson[] = BLUEPRINTS.map(buildLesson);

export const EXTRA_EDGES: readonly DependencyEdge[] = [
  { fromId: "cpp-io", toId: "complexity", kind: "required" },
  { fromId: "complexity", toId: "sorting", kind: "required" },
  { fromId: "sorting", toId: "binary-search", kind: "required" },
  { fromId: "binary-search", toId: "two-pointers", kind: "recommended" },
  { fromId: "prefix-sum", toId: "two-pointers", kind: "support" },
  { fromId: "cpp-io", toId: "stack-queue", kind: "required" },
  { fromId: "fenwick-tree", toId: "segment-tree", kind: "required" },
  { fromId: "complexity", toId: "union-find", kind: "required" },
  { fromId: "stack-queue", toId: "bfs", kind: "required" },
  { fromId: "bfs", toId: "dfs", kind: "recommended" },
  { fromId: "bfs", toId: "dijkstra", kind: "required" },
  { fromId: "prefix-sum", toId: "dp-basics", kind: "required" },
  { fromId: "dp-basics", toId: "knapsack", kind: "required" },
  { fromId: "stack-queue", toId: "trie", kind: "support" },
  { fromId: "binary-search", toId: "dijkstra", kind: "support" },
  { fromId: "union-find", toId: "dfs", kind: "parallel" },
  { fromId: "complexity", toId: "modular-arithmetic", kind: "required" },
  { fromId: "modular-arithmetic", toId: "primality-factors", kind: "required" },
  { fromId: "binary-search", toId: "lis", kind: "required" },
  { fromId: "dp-basics", toId: "lis", kind: "support" },
  { fromId: "dijkstra", toId: "mst", kind: "required" },
  { fromId: "union-find", toId: "mst", kind: "required" },
  { fromId: "bfs", toId: "max-flow", kind: "required" },
  { fromId: "mst", toId: "max-flow", kind: "recommended" },
  { fromId: "trie", toId: "kmp", kind: "recommended" },
  { fromId: "complexity", toId: "geometry-basics", kind: "required" },
];
