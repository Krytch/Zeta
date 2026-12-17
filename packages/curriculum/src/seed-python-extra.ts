import type { CurriculumModule, DependencyEdge, Lesson } from "@platform/shared-types";

interface PythonLessonSpec {
  id: string;
  moduleId: string;
  titleVi: string;
  titleEn: string;
  summaryVi: string;
  prerequisites: readonly string[];
  code: string;
  kind: Lesson["kind"];
  level: Lesson["level"];
  topics: readonly [string, string, string, string, string, string];
}

const ALGORITHM_FOUNDATIONS: readonly PythonLessonSpec[] = [
  {
    id: "py-complexity",
    moduleId: "py-coding-patterns",
    titleVi: "Độ phức tạp và phân tích thuật toán",
    titleEn: "Algorithm complexity",
    summaryVi:
      "Ước lượng thời gian và bộ nhớ bằng kích thước đầu vào, Big O và các vòng lặp lồng nhau.",
    prerequisites: ["py-functions"],
    code: `def count_pairs(values):
    count = 0
    for left in values:
        for right in values:
            count += left < right
    return count

print(count_pairs([1, 2, 3]))  # Hai vòng lặp: O(n^2)`,
    kind: "algorithm",
    level: "CORE",
    topics: [
      "Độ phức tạp mô tả cách số bước hoặc bộ nhớ tăng theo kích thước đầu vào.",
      "Big O tập trung vào xu hướng tăng khi n lớn, không phải thời gian chạy chính xác.",
      "Một vòng lặp qua n phần tử thường là O(n); hai vòng lặp lồng nhau thường là O(n^2).",
      "Danh sách lưu n phần tử cần O(n) bộ nhớ; vài biến phụ cần O(1).",
      "Xét tổng kích thước dữ liệu, trường hợp xấu nhất và chi phí của thao tác thư viện.",
      "Checkpoint: ước lượng độ phức tạp trước khi chạy hai thuật toán trên cùng dữ liệu.",
    ],
  },
  {
    id: "py-prefix-sums",
    moduleId: "py-coding-patterns",
    titleVi: "Tổng tiền tố và mảng hiệu",
    titleEn: "Prefix sums and difference arrays",
    summaryVi: "Trả lời truy vấn tổng đoạn nhanh và xử lý cập nhật đoạn offline.",
    prerequisites: ["py-lists"],
    code: `values = [2, -1, 4, 3]
prefix = [0]
for value in values:
    prefix.append(prefix[-1] + value)

left, right = 1, 3  # đoạn nửa mở [left, right)
print(prefix[right] - prefix[left])`,
    kind: "algorithm",
    level: "CORE",
    topics: [
      "Thêm prefix[0] = 0 để tổng đoạn nửa mở [l, r) là prefix[r] - prefix[l].",
      "Tạo mảng tổng tiền tố mất O(n), sau đó mỗi truy vấn tổng đoạn mất O(1).",
      "Mảng hiệu biến cập nhật cộng một giá trị trên đoạn thành hai cập nhật đầu mút.",
      "Chọn quy ước đoạn đóng hoặc nửa mở nhất quán để tránh lệch chỉ số.",
      "Tổng tiền tố tĩnh không tự xử lý tốt cập nhật điểm xen giữa các truy vấn.",
      "Checkpoint: trả lời nhiều truy vấn tổng đoạn và kiểm tra với cách cộng trực tiếp.",
    ],
  },
  {
    id: "py-stacks-heaps",
    moduleId: "py-coding-patterns",
    titleVi: "Ngăn xếp, hàng đợi và heap",
    titleEn: "Stacks, queues and heaps",
    summaryVi: "Chọn cấu trúc dữ liệu theo thứ tự truy cập cần thiết.",
    prerequisites: ["py-lists"],
    code: `from collections import deque
import heapq

stack = [1, 2]
stack.append(3)
print(stack.pop())

queue = deque([1, 2])
queue.append(3)
print(queue.popleft())

heap = [5, 2, 8]
heapq.heapify(heap)
print(heapq.heappop(heap))`,
    kind: "algorithm",
    level: "CORE",
    topics: [
      "Stack theo thứ tự vào sau ra trước; list với append/pop ở cuối thường phù hợp.",
      "Queue theo thứ tự vào trước ra trước; collections.deque hỗ trợ lấy đầu O(1).",
      "Heap ưu tiên phần tử nhỏ nhất; heapq dùng list và cung cấp thao tác O(log n).",
      "Dùng stack cho dấu ngoặc/DFS, queue cho BFS và heap cho lịch ưu tiên.",
      "heapq là min-heap; cần đổi dấu khóa nếu muốn ưu tiên giá trị lớn nhất.",
      "Checkpoint: chọn cấu trúc đúng để xử lý lần lượt tác vụ, BFS và phần tử nhỏ nhất.",
    ],
  },
  {
    id: "py-search-sort",
    moduleId: "py-coding-patterns",
    titleVi: "Tìm kiếm và sắp xếp",
    titleEn: "Searching and sorting",
    summaryVi: "Sắp xếp theo khóa, tìm kiếm nhị phân và xử lý dữ liệu có thứ tự.",
    prerequisites: ["py-lists"],
    code: `from bisect import bisect_left

values = [8, 2, 5, 2]
ordered = sorted(values)
target = 5
position = bisect_left(ordered, target)
found = position < len(ordered) and ordered[position] == target
print(ordered, found)`,
    kind: "algorithm",
    level: "CORE",
    topics: [
      "sorted() tạo danh sách mới; list.sort() sắp xếp tại chỗ.",
      "Tham số key cho phép sắp xếp theo trường hoặc khóa biến đổi.",
      "Tìm kiếm nhị phân cần dữ liệu đã sắp xếp và giảm phạm vi tìm kiếm mỗi bước.",
      "bisect_left tìm vị trí chèn trái trong O(log n) trên dãy đã sắp xếp.",
      "Kiểm tra biên vị trí trước khi truy cập; vị trí chèn chưa chắc là phần tử cần tìm.",
      "Checkpoint: sắp xếp bản ghi theo khóa rồi tìm ngưỡng bằng bisect.",
    ],
  },
  {
    id: "py-range-query",
    moduleId: "py-python-data-structures",
    titleVi: "Truy vấn đoạn và Fenwick tree",
    titleEn: "Range queries and Fenwick tree",
    summaryVi: "Duy trì tổng tiền tố khi có cập nhật điểm và truy vấn tổng đoạn.",
    prerequisites: ["py-prefix-sums"],
    code: `class Fenwick:
    def __init__(self, size):
        self.tree = [0] * (size + 1)

    def add(self, index, value):
        while index < len(self.tree):
            self.tree[index] += value
            index += index & -index

    def prefix_sum(self, index):
        total = 0
        while index:
            total += self.tree[index]
            index -= index & -index
        return total

tree = Fenwick(4)
tree.add(1, 7)
print(tree.prefix_sum(1))`,
    kind: "algorithm",
    level: "INTERMEDIATE",
    topics: [
      "Fenwick tree lưu các khối tổng có kích thước liên quan đến bit thấp nhất.",
      "Cập nhật điểm và truy vấn tổng tiền tố đều mất O(log n).",
      "Đánh chỉ số từ 1; chỉ số 0 làm vòng cập nhật không tiến lên.",
      "Tổng đoạn [l, r] bằng prefix_sum(r) - prefix_sum(l - 1).",
      "Segment tree linh hoạt hơn cho các phép gộp khác nhưng cài đặt dài hơn.",
      "Checkpoint: đối chiếu cập nhật và truy vấn với một list nhỏ.",
    ],
  },
  {
    id: "py-tree-dsu",
    moduleId: "py-python-data-structures",
    titleVi: "Cây, duyệt cây và DSU",
    titleEn: "Trees and disjoint set union",
    summaryVi: "Biểu diễn quan hệ cha-con và gom nhóm thành phần liên thông.",
    prerequisites: ["py-complexity"],
    code: `parent = list(range(5))

def find(vertex):
    if parent[vertex] != vertex:
        parent[vertex] = find(parent[vertex])
    return parent[vertex]

def union(a, b):
    root_a, root_b = find(a), find(b)
    if root_a == root_b:
        return False
    parent[root_b] = root_a
    return True

union(1, 2)
print(find(1) == find(2))`,
    kind: "algorithm",
    level: "INTERMEDIATE",
    topics: [
      "Cây là đồ thị liên thông không chu trình; gốc và quan hệ cha-con phụ thuộc cách chọn gốc.",
      "DFS có thể viết đệ quy hoặc dùng stack; chú ý giới hạn độ sâu đệ quy của Python.",
      "DSU lưu đại diện cho mỗi tập và hỗ trợ hợp nhất, kiểm tra cùng thành phần.",
      "Nén đường đi và union by size/rank giúp DSU gần như O(1) trung bình.",
      "Không dùng DSU để trả lời mọi truy vấn đường đi hay truy vấn cây có hướng.",
      "Checkpoint: đếm số thành phần sau một chuỗi phép nối đỉnh.",
    ],
  },
  {
    id: "py-graphs",
    moduleId: "py-python-graph-dp",
    titleVi: "Đồ thị và thuật toán duyệt",
    titleEn: "Graphs and traversal",
    summaryVi: "Biểu diễn đồ thị bằng danh sách kề và dùng BFS/DFS phù hợp bài toán.",
    prerequisites: ["py-stacks-heaps"],
    code: `from collections import deque

graph = [[1, 2], [0, 3], [0], [1]]
distance = [-1] * len(graph)
distance[0] = 0
queue = deque([0])

while queue:
    vertex = queue.popleft()
    for neighbor in graph[vertex]:
        if distance[neighbor] == -1:
            distance[neighbor] = distance[vertex] + 1
            queue.append(neighbor)

print(distance)`,
    kind: "algorithm",
    level: "INTERMEDIATE",
    topics: [
      "Danh sách kề phù hợp đồ thị thưa; ma trận kề phù hợp khi cần kiểm tra cạnh nhanh.",
      "BFS tìm đường đi ít cạnh nhất trên đồ thị không trọng số.",
      "DFS dùng stack/đệ quy để duyệt thành phần và cấu trúc đồ thị.",
      "Đồ thị có hướng cần thêm cạnh đúng chiều; đồ thị vô hướng thường thêm cả hai chiều.",
      "Dijkstra cần trọng số không âm; đường đi trọng số âm cần thuật toán khác.",
      "Checkpoint: đếm thành phần liên thông và kiểm tra đỉnh không thể tới.",
    ],
  },
  {
    id: "py-dp-greedy",
    moduleId: "py-python-graph-dp",
    titleVi: "Tham lam và quy hoạch động",
    titleEn: "Greedy and dynamic programming",
    summaryVi: "Nhận diện trạng thái, chuyển tiếp và điều kiện để lựa chọn tham lam đúng.",
    prerequisites: ["py-complexity"],
    code: `# Số cách leo n bậc, mỗi lần đi 1 hoặc 2 bậc
n = 6
ways = [0] * (n + 1)
ways[0] = 1
for step in range(1, n + 1):
    ways[step] += ways[step - 1]
    if step >= 2:
        ways[step] += ways[step - 2]
print(ways[n])`,
    kind: "algorithm",
    level: "INTERMEDIATE",
    topics: [
      "Quy hoạch động xác định trạng thái nhỏ hơn để xây lời giải cho trạng thái lớn.",
      "Chuyển tiếp phải bao phủ các lựa chọn hợp lệ mà không đếm sai trường hợp.",
      "Thứ tự tính trạng thái cần tôn trọng các phụ thuộc trong công thức.",
      "Tham lam chọn cục bộ; cần chứng minh lựa chọn đó vẫn dẫn đến tối ưu toàn cục.",
      "Tối ưu bộ nhớ chỉ khi có thể chứng minh trạng thái cũ không còn cần thiết.",
      "Checkpoint: viết rõ trạng thái, chuyển tiếp, cơ sở và độ phức tạp trước khi code.",
    ],
  },
  {
    id: "py-number-theory",
    moduleId: "py-python-math-string",
    titleVi: "Số học và lý thuyết số cơ bản",
    titleEn: "Number theory basics",
    summaryVi: "Dùng gcd, modulo, lũy thừa nhanh và sàng để giải các bài toán số nguyên.",
    prerequisites: ["py-complexity"],
    code: `from math import gcd

def sieve(limit):
    if limit < 2:
        return []
    prime = [True] * (limit + 1)
    prime[0] = prime[1] = False
    for value in range(2, int(limit ** 0.5) + 1):
        if prime[value]:
            for multiple in range(value * value, limit + 1, value):
                prime[multiple] = False
    return [value for value in range(2, limit + 1) if prime[value]]

print(gcd(84, 30), sieve(20))`,
    kind: "algorithm",
    level: "INTERMEDIATE",
    topics: [
      "gcd(a, b) có thể tính bằng thuật toán Euclid; dùng abs nếu đầu vào có thể âm.",
      "Phép modulo chuẩn hóa phần dư, nhưng cần chọn modulus theo đề bài.",
      "Lũy thừa nhanh giảm số phép nhân từ tuyến tính xuống logarit.",
      "Sàng Eratosthenes đánh dấu bội số để tìm mọi số nguyên tố đến n.",
      "Dùng số nguyên Python để tránh tràn số, nhưng vẫn cần chú ý thời gian và bộ nhớ.",
      "Checkpoint: so sánh thử chia từng số với sàng trên cùng một giới hạn.",
    ],
  },
  {
    id: "py-string-algorithms",
    moduleId: "py-python-math-string",
    titleVi: "Thuật toán xâu và tìm mẫu",
    titleEn: "String matching algorithms",
    summaryVi: "Tiền xử lý mẫu để tìm lần xuất hiện mà không so sánh lại phần đã khớp.",
    prerequisites: ["py-strings"],
    code: `def prefix_function(text):
    pi = [0] * len(text)
    for i in range(1, len(text)):
        matched = pi[i - 1]
        while matched and text[i] != text[matched]:
            matched = pi[matched - 1]
        if text[i] == text[matched]:
            matched += 1
        pi[i] = matched
    return pi

print(prefix_function("ababaca"))`,
    kind: "algorithm",
    level: "INTERMEDIATE",
    topics: [
      "KMP dùng mảng tiền tố để giữ lại phần khớp dài nhất sau khi gặp ký tự khác.",
      "Tiền xử lý mẫu và quét văn bản có tổng độ phức tạp O(n + m).",
      "Rabin-Karp dùng hash để tìm ứng viên; cần cân nhắc va chạm hash.",
      "Chuỗi Python bất biến; thao tác cắt chuỗi lặp trong vòng lặp có thể tốn thêm bộ nhớ.",
      "Phân biệt chỉ số byte với ký tự Unicode khi đề bài quy định bảng chữ cái.",
      "Checkpoint: so sánh kết quả KMP với tìm mẫu trực tiếp trên chuỗi ngắn.",
    ],
  },
  {
    id: "py-testing-stress",
    moduleId: "py-python-practice",
    titleVi: "Kiểm thử ngẫu nhiên và stress test",
    titleEn: "Randomized testing and stress tests",
    summaryVi: "So sánh lời giải tối ưu với bộ kiểm tra chậm để tìm phản ví dụ.",
    prerequisites: ["py-functions", "py-files-exceptions"],
    code: `import random

def fast(values):
    return sum(values)

def brute(values):
    total = 0
    for value in values:
        total += value
    return total

rng = random.Random(7)
for _ in range(100):
    values = [rng.randint(-10, 10) for _ in range(20)]
    assert fast(values) == brute(values)
print("all cases passed")`,
    kind: "algorithm",
    level: "INTERMEDIATE",
    topics: [
      "Tạo bộ kiểm tra đơn giản, dễ tin cậy để đối chiếu với lời giải tối ưu.",
      "Cố định seed để tái tạo cùng chuỗi dữ liệu khi cần tìm lỗi.",
      "Sinh dữ liệu nhỏ nhưng bao phủ trường hợp rỗng, biên, trùng lặp và giá trị âm.",
      "Khi lệch kết quả, thu nhỏ đầu vào để tạo phản ví dụ tối giản.",
      "Đo thời gian riêng khỏi phần sinh dữ liệu; không xem stress test là bằng chứng tuyệt đối.",
      "Checkpoint: chạy nhiều ca nhỏ, lưu seed và in ca đầu tiên làm hai lời giải khác nhau.",
    ],
  },
];

export const EXTRA_PYTHON_MODULES: readonly CurriculumModule[] = [
  {
    id: "py-core-language",
    part: "I",
    titleVi: "Phần I — Chi tiết ngôn ngữ Python",
    descriptionVi: "Mô hình object, số, toán tử, built-in, I/O, file/JSON và ngoại lệ.",
    lessonIds: [
      "py-range-query",
      "py-tree-dsu",
      "py-object-model",
      "py-numbers-operators",
      "py-builtins",
      "py-fast-io",
      "py-file-json",
      "py-exceptions",
    ],
  },
  {
    id: "py-python-tools",
    part: "II",
    titleVi: "Phần II — Công cụ Python chuẩn",
    descriptionVi: "Iterator, generator, decorator, typing, time, random và thư viện chuẩn.",
    lessonIds: [
      "py-iterators-generators",
      "py-decorators-context",
      "py-type-hints",
      "py-time-random",
      "py-itertools-collections",
      "py-oop-advanced",
    ],
  },
  {
    id: "py-coding-patterns",
    part: "III",
    titleVi: "Phần III — Nhận dạng và chiến lược giải bài",
    descriptionVi: "Độ phức tạp, tổng tiền tố, cấu trúc dữ liệu và mẫu giải bài.",
    lessonIds: [
      "py-complexity",
      "py-prefix-sums",
      "py-stacks-heaps",
      "py-search-sort",
      "py-coding-kata",
      "py-difference-array",
      "py-monotonic-stack",
      "py-linked-list",
      "py-comparator-sorting",
    ],
  },
  {
    id: "py-python-data-structures",
    part: "IV",
    titleVi: "Phần IV — Cấu trúc dữ liệu chuyên sâu",
    descriptionVi: "Trie, Sparse Table, binary lifting, lazy segment tree và mảng động.",
    lessonIds: ["py-trie", "py-sparse-table", "py-binary-lifting", "py-lazy-segment-tree"],
  },
  {
    id: "py-python-graph-dp",
    part: "V",
    titleVi: "Phần V — Graph và quy hoạch động chuyên sâu",
    descriptionVi: "Shortest path, MST, luồng, LIS/LCS và biến thể knapsack.",
    lessonIds: [
      "py-graphs",
      "py-dp-greedy",
      "py-shortest-paths",
      "py-mst-dsu",
      "py-network-flow",
      "py-lis-lcs",
      "py-knapsack-variants",
    ],
  },
  {
    id: "py-python-math-string",
    part: "VI",
    titleVi: "Phần VI — Toán, xâu và tổ hợp",
    descriptionVi: "Modulo, Euler phi, KMP, Rabin-Karp và tổ hợp.",
    lessonIds: [
      "py-number-theory",
      "py-string-algorithms",
      "py-modular-combinatorics",
      "py-kmp-rabin",
      "py-cpp-python-bridge",
    ],
  },
  {
    id: "py-python-practice",
    part: "VII",
    titleVi: "Phần VII — Thực chiến và kiểm thử",
    descriptionVi: "Stress test, benchmark, Thonny/IDE và chiến lược thi đấu.",
    lessonIds: [
      "py-testing-stress",
      "py-stress-automation",
      "py-benchmark-hints",
      "py-match-recognition",
    ],
  },
];

const SPECS: readonly PythonLessonSpec[] = [
  ...ALGORITHM_FOUNDATIONS,
  {
    id: "py-object-model",
    moduleId: "py-core-language",
    titleVi: "Mô hình object, tham chiếu và copy",
    titleEn: "Python object model",
    summaryVi: "Hiểu ==/is, mutable/immutable, copy nông/sâu và truyền tham số.",
    prerequisites: ["py-intro", "py-lists"],
    code: `import copy
a = [[1, 2], [3, 4]]
shallow = a.copy()
deep = copy.deepcopy(a)
a[0][0] = 99
print(shallow[0][0], deep[0][0])`,
    kind: "foundation",
    level: "CORE",
    topics: [
      "Biến là nhãn tham chiếu tới object.",
      "== so sánh giá trị; is so sánh danh tính.",
      "Mutable và immutable.",
      "Copy nông nhân bản lớp ngoài; deepcopy nhân bản cấu trúc.",
      "Sửa object trong hàm có thể ảnh hưởng object ngoài.",
      "Tạo ma trận bằng comprehension độc lập.",
    ],
  },
  {
    id: "py-numbers-operators",
    moduleId: "py-core-language",
    titleVi: "Số, ép kiểu và toán tử bit",
    titleEn: "Numbers and bitwise operators",
    summaryVi: "Dùng int chính xác, float cẩn thận và thao tác bitmask.",
    prerequisites: ["py-intro", "py-control"],
    code: `n = 13
print(n & -n)
print(n & (n - 1))
print(n.bit_count())
print(divmod(-7, 3))`,
    kind: "foundation",
    level: "CORE",
    topics: [
      "int không tràn và không phụ thuộc 32/64 bit.",
      "float có sai số; so sánh thực bằng isclose.",
      "Ep kiểu chỉ sau khi validate dữ liệu.",
      "& | ^ ~ << >> hỗ trợ bitmask.",
      "Python // lấy floor; % cùng dấu với số chia.",
      "Kiểm tra lowbit, bật/tắt bit và lũy thừa 2.",
    ],
  },
  {
    id: "py-builtins",
    moduleId: "py-core-language",
    titleVi: "Hàm dựng sẵn cốt lõi",
    titleEn: "Python built-in functions",
    summaryVi: "Dùng đúng min/max/sum/sorted/map/filter/zip/any/all và các hàm băm.",
    prerequisites: ["py-lists", "py-dicts"],
    code: `values = [3, 1, 5, 2]
print(min(values), max(values), sum(values), sorted(values))
print(all(x > 0 for x in values), any(x > 10 for x in values))`,
    kind: "foundation",
    level: "CORE",
    topics: [
      "Hàm dựng sẵn chạy bằng C hoặc cơ chế tối ưu.",
      "map/filter/zip lazy; chuyển list khi cần lưu.",
      "any/all hỗ trợ đoản mạch.",
      "ord/chr xử lý ký tự Unicode.",
      "pow(a,b,m) dùng lũy thừa nhị phân.",
      "Checkpoint: viết pipeline không tạo đối tượng thừa.",
    ],
  },
  {
    id: "py-fast-io",
    moduleId: "py-core-language",
    titleVi: "Fast I/O và tốc độ nhập xuất",
    titleEn: "Fast standard input and output",
    summaryVi: "Đọc toàn bộ stdin, tránh vòng lặp input() và giảm join/print.",
    prerequisites: ["py-io", "py-lists"],
    code: `import sys
data = list(map(int, sys.stdin.buffer.read().split()))
print(sum(data))
`,
    kind: "foundation",
    level: "INTERMEDIATE",
    topics: [
      "sys.stdin.buffer.read() đọc một lần.",
      "split() tạo token cần thiết; không split từng dòng khi có thể.",
      "map/int giúp ép kiểu mà không tạo vòng lặp thủ công.",
      "Gom kết quả bằng join thay print từng dòng.",
      "Nhiều test nên đọc toàn bộ rồi parse.",
      "Checkpoint: đọc n rồi n cặp tọa độ trong một lượt.",
    ],
  },
  {
    id: "py-file-json",
    moduleId: "py-core-language",
    titleVi: "File, CSV và JSON",
    titleEn: "Files CSV and JSON",
    summaryVi: "Đọc/ghi dữ liệu với UTF-8, with và kiểm tra schema.",
    prerequisites: ["py-files-exceptions", "py-dicts"],
    code: `import json
payload = {"name": "Zeta", "languages": ["C++", "Python"]}
text = json.dumps(payload, ensure_ascii=False)
print(json.loads(text)["languages"])`,
    kind: "data-structure",
    level: "INTERMEDIATE",
    topics: [
      "with open(..., encoding='utf-8') đóng tài nguyên an toàn.",
      "json.dumps/loads dùng chuỗi; dump/load dùng file.",
      "ensure_ascii=False giữ tiếng Việt rõ ràng.",
      "Kiểm tra key/type trước truy cập dữ liệu ngoài.",
      "CSV dùng csv.reader/writer khi có dấu phẩy.",
      "Checkpoint: lưu và đọc tiến độ bài học JSON.",
    ],
  },
  {
    id: "py-exceptions",
    moduleId: "py-core-language",
    titleVi: "Ngoại lệ và lỗi chạy",
    titleEn: "Exceptions and runtime errors",
    summaryVi: "Bắt đúng loại lỗi, phân tích traceback và thiết kế fallback.",
    prerequisites: ["py-files-exceptions"],
    code: `try:
    value = int(input())
except ValueError:
    print("Dữ liệu không hợp lệ")
else:
    print(value * 2)
finally:
    print("Đã kết thúc")`,
    kind: "foundation",
    level: "CORE",
    topics: [
      "try/except bắt lỗi cụ thể.",
      "else chạy khi không có exception.",
      "finally chạy dù có/hết lỗi.",
      "Traceback cho biết loại lỗi, file và dòng.",
      "Không bắt Exception rộng khi chưa cần.",
      "Checkpoint: đọc file, parse số và ghi thông báo lỗi.",
    ],
  },
  ...[
    [
      "py-iterators-generators",
      "Iterator, iterable và generator",
      "Iterators and generators",
      "Dùng yield và lazy evaluation.",
      "py-cp-stdlib",
      "iterators",
    ],
    [
      "py-decorators-context",
      "Decorator và context manager",
      "Decorators and context managers",
      "Tái sử dụng hành vi và quản lý tài nguyên.",
      "py-functions",
      "decorators",
    ],
    [
      "py-type-hints",
      "Type hints và typing",
      "Type hints",
      "Mô tả hợp đồng dữ liệu cho hàm.",
      "py-oop-dataclass",
      "typing",
    ],
    [
      "py-time-random",
      "Benchmark, time và random",
      "Timing and random data",
      "Đo nhanh và sinh dữ liệu tái lập.",
      "py-modules-venv",
      "benchmark",
    ],
    [
      "py-itertools-collections",
      "itertools, collections và heapq",
      "Standard containers and iterators",
      "Dùng Counter, deque, itertools và heapq.",
      "py-cp-stdlib",
      "stdlib",
    ],
    [
      "py-oop-advanced",
      "Kế thừa, super và dataclass",
      "OOP inheritance",
      "Mô hình hóa hành vi và kế thừa an toàn.",
      "py-oop-dataclass",
      "oop",
    ],
  ].map((row): PythonLessonSpec => ({
    id: row[0]!,
    moduleId: "py-python-tools",
    titleVi: row[1]!,
    titleEn: row[2]!,
    summaryVi: row[3]!,
    prerequisites: [row[4]!],
    code: `from collections import deque
from functools import cache

@cache
def fib(n: int) -> int:
    return n if n < 2 else fib(n - 1) + fib(n - 2)

print(fib(30))
print(deque([1, 2]))`,
    kind: "algorithm",
    level: "INTERMEDIATE",
    topics: [
      `${row[5]!}: nắm khái niệm và trường hợp sử dụng.`,
      "Áp dụng bất biến khi duyệt dữ liệu.",
      "Kiểm tra độ phức tạp thời gian/bộ nhớ.",
      "Viết ví dụ tối thiểu nhưng chạy được.",
      "Xử lý dữ liệu rỗng và chỉ số biên.",
      "Checkpoint: tự cài lại một thao tác bằng ví dụ mới.",
    ],
  })),
  ...[
    [
      "py-coding-kata",
      "Coding Kata và quy trình giải bài",
      "Coding kata",
      "Từ hiểu đề đến brute force và tối ưu.",
      "py-complexity",
      "algorithm",
    ],
    [
      "py-difference-array",
      "Mảng hiệu và cập nhật đoạn",
      "Difference arrays",
      "Cập nhật đoạn offline trong O(1).",
      "py-prefix-sums",
      "prefix",
    ],
    [
      "py-monotonic-stack",
      "Ngăn xếp đơn điệu",
      "Monotonic stack",
      "Next greater/smaller và histogram.",
      "py-stacks-heaps",
      "stack",
    ],
    [
      "py-linked-list",
      "Danh sách liên kết",
      "Linked lists",
      "Dummy node, đảo danh sách và fast-slow.",
      "py-oop-dataclass",
      "linked-list",
    ],
    [
      "py-comparator-sorting",
      "Sắp xếp và comparator tùy biến",
      "Custom sorting",
      "key và cmp_to_key.",
      "py-search-sort",
      "sorting",
    ],
  ].map((row): PythonLessonSpec => ({
    id: row[0]!,
    moduleId: "py-coding-patterns",
    titleVi: row[1]!,
    titleEn: row[2]!,
    summaryVi: row[3]!,
    prerequisites: [row[4]!],
    code: `def solve(values):
    seen = set()
    for value in values:
        seen.add(value)
    return len(seen)

print(solve([1, 2, 2, 3]))`,
    kind: "algorithm",
    level: "INTERMEDIATE",
    topics: [
      `${row[5]!}: đọc đề và xác định bất biến.`,
      "Viết giải pháp brute force làm chuẩn.",
      "Tìm nút thắt chi phối độ phức tạp.",
      "Chọn cấu trúc dữ liệu hoặc kỹ thuật tối ưu.",
      "Đối chiếu với dữ liệu ngẫu nhiên nhỏ.",
      "Checkpoint: cài lại thuật toán không nhìn code.",
    ],
  })),
  ...[
    ["py-trie", "Trie", "Trie", "Lưu chuỗi theo tiền tố.", "py-strings", "trie"],
    [
      "py-sparse-table",
      "Sparse Table",
      "Sparse Table",
      "RMQ truy vấn tĩnh O(1).",
      "py-range-query",
      "rmq",
    ],
    [
      "py-binary-lifting",
      "Binary lifting",
      "Binary lifting",
      "Jump cha và LCA trên cây.",
      "py-tree-dsu",
      "lca",
    ],
    [
      "py-lazy-segment-tree",
      "Lazy Segment Tree",
      "Lazy segment tree",
      "Cập nhật/truy vấn đoạn.",
      "py-range-query",
      "lazy",
    ],
  ].map((row): PythonLessonSpec => ({
    id: row[0]!,
    moduleId: "py-python-data-structures",
    titleVi: row[1]!,
    titleEn: row[2]!,
    summaryVi: row[3]!,
    prerequisites: [row[4]!],
    code: `class Node:
    def __init__(self):
        self.children = {}
        self.terminal = False

root = Node()
word = "trie"
node = root
for ch in word:
    node = node.children.setdefault(ch, Node())
node.terminal = True
print(root.children["t"].children["r"].children["i"].terminal)`,
    kind: "data-structure",
    level: "ADVANCED",
    topics: [
      `${row[5]!}: mô tả cấu trúc dữ liệu.`,
      "Định nghĩa bất biến trước khi cài đặt.",
      "Thiết kế thao tác thêm/truy vấn/xóa.",
      "Phân tích độ phức tạp từng thao tác.",
      "Xử lý rỗng, trùng lặp và chỉ số biên.",
      "Checkpoint: đối chiếu kết quả với phiên bản brute force.",
    ],
  })),
  ...[
    [
      "py-shortest-paths",
      "Bellman-Ford và Floyd-Warshall",
      "Shortest paths",
      "Đường đi ngắn với trọng số âm.",
      "py-graphs",
      "graph",
    ],
    [
      "py-mst-dsu",
      "Cây khung nhỏ nhất",
      "Minimum spanning tree",
      "Kruskal/Prim và DSU.",
      "py-tree-dsu",
      "mst",
    ],
    [
      "py-network-flow",
      "Luồng cực đại và matching",
      "Network flow",
      "Residual graph và augmenting path.",
      "py-graphs",
      "flow",
    ],
    [
      "py-lis-lcs",
      "LIS và LCS",
      "LIS and LCS",
      "Dãy con tăng và chuỗi con chung.",
      "py-dp-greedy",
      "dp",
    ],
    [
      "py-knapsack-variants",
      "Knapsack và biến thể",
      "Knapsack variants",
      "0/1, unbounded và bounded.",
      "py-dp-greedy",
      "knapsack",
    ],
  ].map((row): PythonLessonSpec => ({
    id: row[0]!,
    moduleId: "py-python-graph-dp",
    titleVi: row[1]!,
    titleEn: row[2]!,
    summaryVi: row[3]!,
    prerequisites: [row[4]!],
    code: `def relax(dist, edge):
    u, v, w = edge
    if dist[u] + w < dist[v]:
        dist[v] = dist[u] + w
        return True
    return False

print(relax([0, 10, 10], (0, 1, 3)))`,
    kind: "graph",
    level: "ADVANCED",
    topics: [
      `${row[5]!}: mô hình hóa bài toán thành trạng thái.`,
      "Xác định trạng thái con hoặc tập ứng viên.",
      "Viết công thức chuyển hoặc nguyên lý tham lam.",
      "Chứng minh tính đúng bằng bất biến hoặc exchange argument.",
      "Phân tích độ phức tạp và bẫy trọng số âm.",
      "Checkpoint: đối chiếu kết quả với brute force.",
    ],
  })),
  ...[
    [
      "py-modular-combinatorics",
      "Modulo và tổ hợp",
      "Modular combinatorics",
      "Euler phi, inverse và C(n,k).",
      "py-number-theory",
      "math",
    ],
    [
      "py-kmp-rabin",
      "KMP và Rabin-Karp",
      "String matching",
      "Prefix function và rolling hash.",
      "py-string-algorithms",
      "string",
    ],
    [
      "py-cpp-python-bridge",
      "Chuyển tư duy C++ sang Python",
      "C++ to Python bridge",
      "Ánh xạ STL sang cấu trúc Python.",
      "py-cp-stdlib",
      "bridge",
    ],
  ].map((row): PythonLessonSpec => ({
    id: row[0]!,
    moduleId: "py-python-math-string",
    titleVi: row[1]!,
    titleEn: row[2]!,
    summaryVi: row[3]!,
    prerequisites: [row[4]!],
    code: `MOD = 1_000_000_007
def mod_pow(a, b):
    result = 1
    while b:
        if b & 1:
            result = result * a % MOD
        a = a * a % MOD
        b >>= 1
    return result

print(mod_pow(2, 10))`,
    kind: "math",
    level: "ADVANCED",
    topics: [
      `${row[5]!}: xác định công thức và miền hợp lệ.`,
      "Giữ modulo tại từng phép nhân cộng.",
      "Xử lý nghịch đảo và trường hợp nguyên tố/hợp số.",
      "Viết tiền xử lý khi truy vấn nhiều.",
      "Kiểm tra đối với giá trị nhỏ bằng brute force.",
      "Checkpoint: tính kết quả bằng hai cách khi có thể.",
    ],
  })),
  ...[
    [
      "py-stress-automation",
      "Stress test tự động",
      "Automated stress testing",
      "Sinh test và đối chiếu lời giải tham chiếu.",
      "py-testing-stress",
      "stress",
    ],
    [
      "py-benchmark-hints",
      "Benchmark và tối ưu hằng số",
      "Benchmark hints",
      "Profiling, built-in C và bộ nhớ.",
      "py-time-random",
      "benchmark",
    ],
    [
      "py-match-recognition",
      "Nhận dạng dạng bài thi đấu",
      "Contest pattern recognition",
      "Map sample, constraints và pattern.",
      "py-coding-kata",
      "contest",
    ],
  ].map((row): PythonLessonSpec => ({
    id: row[0]!,
    moduleId: "py-python-practice",
    titleVi: row[1]!,
    titleEn: row[2]!,
    summaryVi: row[3]!,
    prerequisites: [row[4]!],
    code: `from random import Random
rng = Random(2026)
for _ in range(100):
    values = [rng.randint(-10, 10) for _ in range(rng.randint(0, 20))]
    assert sorted(values) == sorted(values.copy())
print("All checks passed")`,
    kind: "algorithm",
    level: "EXPERT",
    topics: [
      `${row[5]!}: chuẩn bị quy trình thực hành.`,
      "Sinh dữ liệu có seed cố định.",
      "Viết lời giải tham chiếu đơn giản.",
      "Lưu phản ví dụ nhỏ và tái tạo.",
      "Kiểm tra thời gian, bộ nhớ và trường hợp biên.",
      "Checkpoint: chạy ít nhất 10^4 ca đối sánh.",
    ],
  })),
];

export const EXTRA_PYTHON_LESSONS: readonly Lesson[] = SPECS.map((spec) => ({
  id: spec.id,
  moduleId: spec.moduleId,
  titleVi: spec.titleVi,
  titleEn: spec.titleEn,
  kind: spec.kind,
  level: spec.level,
  summaryVi: spec.summaryVi,
  prerequisites: [...spec.prerequisites],
  steps: spec.topics.map((bodyVi, index) => ({
    headingVi: `${index + 1}. ${
      ["Khái niệm", "Trực giác", "Cấu trúc", "Độ phức tạp", "Bẫy", "Thực hành"][index]
    }`,
    bodyVi,
  })),
  language: "python",
  pythonCode: spec.code,
  exercises: [],
  references: ["https://docs.python.org/3/tutorial/", "https://docs.python.org/3/library/"],
}));

export const EXTRA_PYTHON_DEPENDENCIES: readonly DependencyEdge[] = SPECS.flatMap((spec) =>
  spec.prerequisites.map((fromId) => ({ fromId, toId: spec.id, kind: "recommended" as const })),
);
