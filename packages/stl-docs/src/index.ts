import { normalizeVietnamese } from "@platform/core";

export type StlCategory = "I/O" | "Containers" | "Algorithms" | "Numerics" | "Utilities" | "Math";

export interface StlTopic {
  id: string;
  titleVi: string;
  titleEn: string;
  category: StlCategory;
  summaryVi: string;
  code: string;
  complexityVi: string;
  references: readonly string[];
  lessonIds: readonly string[];
}

const CPPREF = "https://en.cppreference.com/w/cpp/";

export const STL_TOPICS: readonly StlTopic[] = [
  {
    id: "iostream",
    titleVi: "Nhập xuất và tối ưu I/O",
    titleEn: "Streams and fast I/O",
    category: "I/O",
    summaryVi: "Tắt đồng bộ C stdio, bỏ tie, dùng getline sau khi đọc số.",
    code: `#include <iostream>
#include <string>
using namespace std;

int main() {
  ios::sync_with_stdio(false);
  cin.tie(nullptr);

  int n;
  string line;
  cin >> n;
  getline(cin, line); // đọc phần còn lại của dòng
  cout << n << ' ' << line << '\\n';
  return 0;
}`,
    complexityVi: "Mỗi lần đọc/ghi là O(1) trung bình; tất cả input là O(ký tự).",
    references: [`${CPPREF}io/ios_base/sync_with_stdio`, `${CPPREF}string/basic_string/getline`],
    lessonIds: ["cpp-io"],
  },
  {
    id: "vector",
    titleVi: "Vector và reserve",
    titleEn: "std::vector",
    category: "Containers",
    summaryVi: "Mảng động contiguous; reserve tránh cấp phát lại khi biết trước kích thước.",
    code: `#include <algorithm>
#include <iostream>
#include <vector>
using namespace std;

int main() {
  vector<int> a;
  a.reserve(3); // Đặt trước dung lượng để tránh cấp phát lại nhiều lần.
  for (int x : {1, 2, 3}) a.push_back(x); // Thêm phần tử vào cuối (amortized O(1)).
  for (int &x : a) x *= 2; // Duyệt tham chiếu để sửa trực tiếp phần tử.
  cout << a.size() << ' ' << a.front() << ' ' << a.back() << '\\n';
  return 0;
}`,
    complexityVi: "Truy cập O(1); push_back amortized O(1); reserve O(n) một lần.",
    references: [`${CPPREF}container/vector`],
    lessonIds: ["cpp-io", "prefix-sum", "sorting"],
  },
  {
    id: "string",
    titleVi: "String: find, substr, chuyển đổi",
    titleEn: "std::string operations",
    category: "Containers",
    summaryVi: "find trả npos nếu không khớp; substr lấy đoạn; to_string/stoi chuyển số.",
    code: `#include <iostream>
#include <string>
using namespace std;

int main() {
  string s = "ababa";
  size_t pos = s.find("ba");      // Tìm chuỗi con; trả về string::npos nếu không có.
  string part = s.substr(1, 3);   // Cắt 3 ký tự bắt đầu từ chỉ số 1.
  cout << pos << ' ' << part << ' ' << to_string(42) << ' ' << stoi("17") << '\\n';
  return 0;
}`,
    complexityVi: "find O(n·m) với mẫu dài m; substr O(độ dài đoạn).",
    references: [`${CPPREF}string/basic_string/find`, `${CPPREF}string/basic_string/substr`],
    lessonIds: ["trie", "kmp"],
  },
  {
    id: "array",
    titleVi: "Array kích thước cố định",
    titleEn: "std::array",
    category: "Containers",
    summaryVi: "Giống C array nhưng có size(), iterator và không thoái hóa khi truyền hàm.",
    code: `#include <algorithm>
#include <array>
#include <iostream>
using namespace std;

int main() {
  array<int, 5> a = {5, 3, 1, 4, 2}; // Kích thước cố định, biết lúc biên dịch.
  sort(a.begin(), a.end());            // Sắp xếp tăng dần bằng iterator.
  for (int x : a) cout << x << ' ';
  cout << a.size() << '\\n';
  return 0;
}`,
    complexityVi: "Truy cập O(1), sắp xếp O(n log n), bộ nhớ cố định O(n).",
    references: [`${CPPREF}container/array`],
    lessonIds: ["sorting", "dp-basics"],
  },
  {
    id: "sort-custom",
    titleVi: "Sort với comparator tùy biến",
    titleEn: "std::sort and lambdas",
    category: "Algorithms",
    summaryVi: "Comparator phải là strict weak ordering; stable_sort giữ thứ tự phần tử bằng nhau.",
    code: `#include <algorithm>
#include <iostream>
#include <string>
#include <vector>
using namespace std;

struct Item {
  int score;
  string name;
};

int main() {
  vector<Item> v = {{5, "B"}, {7, "A"}, {5, "C"}};
  // Comparator phải là strict weak ordering (không được trả true cho cả (a,b) và (b,a)).
  sort(v.begin(), v.end(), [](const Item &a, const Item &b) {
    if (a.score != b.score) return a.score > b.score; // Điểm cao trước.
    return a.name < b.name;                             // Hòa điểm thì tên tăng dần.
  });
  for (const Item &item : v) cout << item.score << ':' << item.name << ' ';
  cout << '\\n';
  return 0;
}`,
    complexityVi: "sort O(n log n); stable_sort O(n log n) nhưng tốn thêm bộ nhớ.",
    references: [`${CPPREF}algorithm/sort`, `${CPPREF}algorithm/stable_sort`],
    lessonIds: ["sorting", "two-pointers"],
  },
  {
    id: "binary-search-stl",
    titleVi: "lower_bound và upper_bound",
    titleEn: "Binary search helpers",
    category: "Algorithms",
    summaryVi: "lower_bound tìm phần tử đầu >= x; upper_bound tìm đầu > x; cả hai cần dãy đã sort.",
    code: `#include <algorithm>
#include <iostream>
#include <vector>
using namespace std;

int main() {
  vector<int> a = {1, 3, 3, 5}; // Dãy phải đã sắp xếp trước khi binary search.
  auto lo = lower_bound(a.begin(), a.end(), 3); // Vị trí đầu tiên >= 3.
  auto hi = upper_bound(a.begin(), a.end(), 3); // Vị trí đầu tiên > 3.
  cout << lo - a.begin() << ' ' << hi - a.begin() << ' ' << (hi - lo) << '\\n';
  return 0;
}`,
    complexityVi: "O(log n) so sánh trên random-access iterator.",
    references: [`${CPPREF}algorithm/lower_bound`, `${CPPREF}algorithm/upper_bound`],
    lessonIds: ["binary-search", "lis"],
  },
  {
    id: "set-map",
    titleVi: "set và map có thứ tự",
    titleEn: "Ordered associative containers",
    category: "Containers",
    summaryVi: "set/map dùng cây đỏ-đen, phần tử luôn sorted; find/erase O(log n).",
    code: `#include <iostream>
#include <map>
#include <set>
#include <string>
using namespace std;

int main() {
  set<int> s = {3, 1, 2}; // set tự sắp xếp và loại trùng.
  map<string, int> freq;
  freq["A"] = 1;
  freq["B"] += 2; // operator[] tạo key mặc định nếu chưa có.
  if (auto it = freq.find("A"); it != freq.end()) cout << it->second << ' '; // find không tạo key mới.
  for (int x : s) cout << x << ' '; // Duyệt theo thứ tự tăng dần.
  cout << s.size() << '\\n';
  return 0;
}`,
    complexityVi: "find/insert/erase O(log n); duyệt O(n).",
    references: [`${CPPREF}container/set`, `${CPPREF}container/map`],
    lessonIds: ["sorting", "union-find"],
  },
  {
    id: "unordered",
    titleVi: "unordered_set và unordered_map",
    titleEn: "Hash tables",
    category: "Containers",
    summaryVi: "Trung bình O(1) nhưng có thể bị tấn công bằng va chạm hash trong contest.",
    code: `#include <iostream>
#include <string>
#include <unordered_map>
#include <unordered_set>
using namespace std;

int main() {
  unordered_set<int> seen;
  unordered_map<string, int> freq;
  freq.reserve(16); // Giảm rehash khi biết trước kích thước xấp xỉ.
  for (int x : {1, 1, 2}) {
    // insert trả về {iterator, inserted}; inserted=false nghĩa là đã tồn tại.
    if (seen.insert(x).second) freq[to_string(x)] = 1;
    else freq[to_string(x)]++;
  }
  cout << seen.size() << ' ' << freq["1"] << ' ' << freq["2"] << '\\n';
  return 0;
}`,
    complexityVi: "Trung bình O(1); trường hợp xấu O(n) cho mỗi thao tác.",
    references: [`${CPPREF}container/unordered_set`, `${CPPREF}container/unordered_map`],
    lessonIds: ["trie", "kmp"],
  },
  {
    id: "priority-queue",
    titleVi: "Hàng đợi ưu tiên",
    titleEn: "std::priority_queue / heaps",
    category: "Containers",
    summaryVi: "Mặc định là max-heap; phần tử ưu tiên cao nhất ở đầu; greater<> tạo min-heap.",
    code: `#include <functional>
#include <iostream>
#include <queue>
#include <vector>
using namespace std;

int main() {
  priority_queue<int> maxHeap; // Mặc định: phần tử lớn nhất ở top().
  priority_queue<int, vector<int>, greater<int>> minHeap; // Min-heap.
  for (int x : {3, 1, 5}) { maxHeap.push(x); minHeap.push(x); }
  cout << maxHeap.top() << ' ' << minHeap.top() << '\\n';
  maxHeap.pop(); // Bỏ phần tử lớn nhất hiện tại.
  cout << maxHeap.top() << '\\n';
  return 0;
}`,
    complexityVi: "push/pop O(log n), top O(1).",
    references: [`${CPPREF}container/priority_queue`],
    lessonIds: ["dijkstra", "mst"],
  },
  {
    id: "stack-queue-deque",
    titleVi: "Stack, queue và deque",
    titleEn: "Linear adaptors",
    category: "Containers",
    summaryVi: "stack LIFO, queue FIFO, deque mở hai đầu; không có iterator trên stack/queue.",
    code: `#include <deque>
#include <iostream>
#include <queue>
#include <stack>
using namespace std;

int main() {
  stack<int> st; // LIFO: vào sau ra trước.
  queue<int> q;  // FIFO: vào trước ra trước.
  deque<int> dq; // Đẩy/lấy được ở cả hai đầu.
  st.push(1);
  q.push(2);
  dq.push_back(3);
  dq.push_front(4);
  cout << st.top() << ' ' << q.front() << ' ' << dq.front() << ' ' << dq.back() << '\\n';
  return 0;
}`,
    complexityVi: "Mọi thao tác đẩy/lấy ở đầu O(1).",
    references: [
      `${CPPREF}container/stack`,
      `${CPPREF}container/queue`,
      `${CPPREF}container/deque`,
    ],
    lessonIds: ["stack-queue", "bfs"],
  },
  {
    id: "numeric",
    titleVi: "iota, accumulate, gcd/lcm",
    titleEn: "Numeric helpers",
    category: "Numerics",
    summaryVi: "Helpers trong <numeric> thay vòng lặp sinh dãy và tính tổng/gcd/lcm.",
    code: `#include <iostream>
#include <numeric>
#include <vector>
using namespace std;

int main() {
  vector<int> a(5);
  iota(a.begin(), a.end(), 1); // Sinh dãy 1,2,3,4,5.
  cout << accumulate(a.begin(), a.end(), 0) << ' ' // Tổng phần tử (chú ý kiểu giá trị khởi tạo).
       << gcd(12, 18) << ' ' << lcm(4, 6) << '\\n';
  return 0;
}`,
    complexityVi: "iota/accumulate O(n); gcd/lcm O(log min(a,b)).",
    references: [`${CPPREF}numeric/iota`, `${CPPREF}numeric/accumulate`, `${CPPREF}numeric/gcd`],
    lessonIds: ["modular-arithmetic", "primality-factors"],
  },
  {
    id: "utility",
    titleVi: "pair, tuple và structured binding",
    titleEn: "Utility types",
    category: "Utilities",
    summaryVi: "Gom nhiều giá trị vào một kiểu; structured binding giúp đọc code rõ hơn.",
    code: `#include <iostream>
#include <string>
#include <tuple>
#include <utility>
using namespace std;

int main() {
  pair<int, string> p = {1, "mot"};                 // Gom 2 giá trị.
  tuple<int, double, string> t = {2, 3.5, "hai"};  // Gom nhiều giá trị khác kiểu.
  auto [id, name] = p;    // Structured binding (C++17) cho pair.
  auto [x, y, z] = t;     // Structured binding cho tuple.
  cout << id << ' ' << name << ' ' << x << ' ' << y << ' ' << z << '\\n';
  return 0;
}`,
    complexityVi: "Không đổi độ phức tạp; sao chép theo kích thước tuple.",
    references: [`${CPPREF}utility/pair`, `${CPPREF}utility/tuple`],
    lessonIds: ["sorting", "dp-basics"],
  },
  {
    id: "bits-stdc",
    titleVi: "bits/stdc++.h: tiện nhưng không chuẩn",
    titleEn: "GNU convenience header",
    category: "Utilities",
    summaryVi:
      "Gộp gần như toàn bộ standard library; chỉ dùng khi compiler GNU, không dùng trong production.",
    code: `#include <bits/stdc++.h> // Header tiện lợi của GCC/libstdc++; không phải chuẩn ISO C++.
using namespace std;

int main() {
  vector<int> a = {2, 1, 3};
  sort(a.begin(), a.end()); // Dùng được vì bits/stdc++.h đã include hầu hết thư viện chuẩn.
  cout << a[0] << ' ' << a.back() << '\\n';
  return 0;
}`,
    complexityVi: "Không đổi độ phức tạp thuật toán; tăng thời gian biên dịch.",
    references: [`${CPPREF}`],
    lessonIds: ["cpp-io", "complexity"],
  },
  {
    id: "remove-erase",
    titleVi: "Xóa phần tử theo điều kiện",
    titleEn: "Erase-remove idiom",
    category: "Algorithms",
    summaryVi:
      "std::remove dồn phần tử cần giữ lên đầu; gọi erase để xóa phần đuôi khỏi container.",
    code: `#include <algorithm>
#include <iostream>
#include <vector>

int main() {
  std::vector<int> values{1, 2, 3, 2, 4};

  // remove không đổi kích thước vector, nó trả về ranh giới phần tử còn giữ.
  const auto newEnd = std::remove(values.begin(), values.end(), 2);
  values.erase(newEnd, values.end());

  for (const int value : values) {
    std::cout << value << ' ';
  }
  std::cout << '\\n';
}`,
    complexityVi: "O(n) phép so sánh và di chuyển; erase phần đuôi là O(n) tối đa.",
    references: [`${CPPREF}algorithm/remove`, `${CPPREF}container/vector/erase`],
    lessonIds: ["cpp-io"],
  },
  {
    id: "string-view",
    titleVi: "string_view: xem chuỗi không sao chép",
    titleEn: "std::string_view",
    category: "Utilities",
    summaryVi: "string_view là góc nhìn không sở hữu dữ liệu; không giữ nó lâu hơn chuỗi gốc.",
    code: `#include <iostream>
#include <string>
#include <string_view>

int main() {
  const std::string text = "prefix:value";
  const std::string_view view{text};
  const std::string_view value = view.substr(7);

  // view không sở hữu bộ nhớ; text phải còn sống khi dùng view.
  std::cout << value << '\\n';
}`,
    complexityVi: "Tạo góc nhìn O(1); tìm kiếm phụ thuộc độ dài chuỗi.",
    references: [`${CPPREF}string/basic_string_view`],
    lessonIds: ["cpp-io"],
  },
  {
    id: "optional",
    titleVi: "optional: biểu diễn giá trị có thể vắng mặt",
    titleEn: "std::optional",
    category: "Utilities",
    summaryVi:
      "std::optional<T> biểu diễn kết quả có hoặc không có giá trị mà không cần giá trị canh gác.",
    code: `#include <iostream>
#include <optional>

std::optional<int> firstPositive(const int* values, int size) {
  for (int i = 0; i < size; ++i) {
    if (values[i] > 0) return values[i];
  }
  return std::nullopt;
}

int main() {
  const int values[]{-3, 0, 7};
  const auto result = firstPositive(values, 3);

  if (result) {
    std::cout << *result << '\\n';
  } else {
    std::cout << "not found\\n";
  }
}`,
    complexityVi: "Không đổi độ phức tạp tìm kiếm; truy cập giá trị O(1).",
    references: [`${CPPREF}utility/optional`],
    lessonIds: ["cpp-io"],
  },
];

const PYTHON_DOCS = "https://docs.python.org/3/library/";

export const PYTHON_STL_CATEGORIES: readonly StlCategory[] = [
  "Containers",
  "Algorithms",
  "Math",
  "I/O",
  "Utilities",
];

export const PYTHON_STL_TOPICS: readonly StlTopic[] = [
  {
    id: "py-collections-counter",
    titleVi: "Counter: đếm tần suất",
    titleEn: "collections.Counter",
    category: "Containers",
    summaryVi: "Đếm số lần xuất hiện của phần tử; phù hợp cho bảng tần suất và bài toán top-k.",
    code: `from collections import Counter

values = [2, 1, 2, 3, 1, 2]
frequency = Counter(values)

# most_common trả về các cặp (giá trị, số lần), giảm dần theo tần suất.
for value, count in frequency.most_common():
    print(value, count)`,
    complexityVi: "Đếm n phần tử: O(n) trung bình; bộ nhớ O(u) với u giá trị phân biệt.",
    references: [`${PYTHON_DOCS}collections.html#collections.Counter`],
    lessonIds: ["py-cp-stdlib"],
  },
  {
    id: "py-deque",
    titleVi: "deque: hàng đợi hai đầu",
    titleEn: "collections.deque",
    category: "Containers",
    summaryVi: "Thêm và lấy phần tử ở hai đầu hiệu quả; dùng deque làm queue cho BFS.",
    code: `from collections import deque

graph = [[1, 2], [0, 3], [0, 3], [1, 2]]
distance = [-1] * len(graph)
queue = deque([0])
distance[0] = 0

while queue:
    node = queue.popleft()  # popleft có độ phức tạp O(1).
    for neighbor in graph[node]:
        if distance[neighbor] == -1:
            distance[neighbor] = distance[node] + 1
            queue.append(neighbor)

print(distance)`,
    complexityVi: "append/popleft O(1); BFS O(V + E).",
    references: [`${PYTHON_DOCS}collections.html#collections.deque`],
    lessonIds: ["py-cp-stdlib"],
  },
  {
    id: "py-heapq",
    titleVi: "heapq: hàng đợi ưu tiên",
    titleEn: "heapq",
    category: "Algorithms",
    summaryVi: "Cung cấp min-heap; thêm và lấy phần tử nhỏ nhất trong O(log n).",
    code: `import heapq

tasks = [(4, "write"), (1, "read"), (3, "review")]
heapq.heapify(tasks)  # Biến list thành min-heap tại chỗ.

while tasks:
    priority, task = heapq.heappop(tasks)
    print(priority, task)`,
    complexityVi: "heapify O(n); heappush/heappop O(log n); xem phần tử đầu O(1).",
    references: [`${PYTHON_DOCS}heapq.html`],
    lessonIds: ["py-cp-stdlib"],
  },
  {
    id: "py-bisect",
    titleVi: "bisect: tìm vị trí chèn trong dãy đã sắp xếp",
    titleEn: "bisect",
    category: "Algorithms",
    summaryVi: "Tìm ranh giới trái/phải trong O(log n); dãy phải được sắp xếp trước.",
    code: `from bisect import bisect_left, bisect_right

values = [1, 2, 2, 2, 5, 8]
left = bisect_left(values, 2)   # Vị trí đầu tiên có giá trị >= 2.
right = bisect_right(values, 2)  # Vị trí đầu tiên có giá trị > 2.

print(left, right, right - left)`,
    complexityVi: "Tìm vị trí O(log n); chèn vào list vẫn tốn O(n) do dịch phần tử.",
    references: [`${PYTHON_DOCS}bisect.html`],
    lessonIds: ["py-cp-stdlib"],
  },
  {
    id: "py-itertools",
    titleVi: "itertools: tổ hợp và tích Descartes",
    titleEn: "itertools",
    category: "Algorithms",
    summaryVi: "Sinh iterator cho tổ hợp, hoán vị và tích; xử lý tuần tự để tránh tạo list lớn.",
    code: `from itertools import combinations

values = [1, 2, 3, 4]
target = 5

# combinations sinh từng cặp, không tạo trước toàn bộ danh sách kết quả.
for pair in combinations(values, 2):
    if sum(pair) == target:
        print(pair)`,
    complexityVi: "Có C(n, r) tổ hợp; mỗi kết quả tốn O(r) để xử lý.",
    references: [`${PYTHON_DOCS}itertools.html`],
    lessonIds: ["py-cp-stdlib"],
  },
  {
    id: "py-math",
    titleVi: "math: gcd, isqrt và số học",
    titleEn: "math",
    category: "Math",
    summaryVi: "Dùng hàm số học chuẩn thay vì tự cài đặt các phép toán phổ biến.",
    code: `from math import gcd, isqrt

a, b = 84, 30
print(gcd(a, b))

n = 100
root = isqrt(n)  # Căn bậc hai nguyên, không sai số số thực.
print(root, root * root == n)`,
    complexityVi: "gcd và isqrt chạy trong thời gian logarit theo độ lớn số.",
    references: [`${PYTHON_DOCS}math.html`],
    lessonIds: ["py-cp-stdlib"],
  },
  {
    id: "py-fast-io",
    titleVi: "sys.stdin.buffer: nhập xuất nhanh",
    titleEn: "sys.stdin.buffer",
    category: "I/O",
    summaryVi: "Đọc toàn bộ input nhị phân và tách token để xử lý input lớn trong bài thi.",
    code: `import sys

tokens = sys.stdin.buffer.read().split()
numbers = list(map(int, tokens))

if numbers:
    print(sum(numbers))`,
    complexityVi: "O(n) thời gian và bộ nhớ theo tổng kích thước input.",
    references: [`${PYTHON_DOCS}sys.html#sys.stdin`],
    lessonIds: ["py-io"],
  },
  {
    id: "py-functools-cache",
    titleVi: "functools.cache: ghi nhớ kết quả đệ quy",
    titleEn: "functools.cache",
    category: "Utilities",
    summaryVi:
      "Lưu kết quả hàm theo đối số; hữu ích cho quy hoạch động đệ quy khi trạng thái hashable.",
    code: `from functools import cache

@cache
def fibonacci(n: int) -> int:
    if n < 2:
        return n
    return fibonacci(n - 1) + fibonacci(n - 2)

print(fibonacci(30))`,
    complexityVi: "Fibonacci có cache: O(n) trạng thái; cần lưu ý giới hạn đệ quy.",
    references: [`${PYTHON_DOCS}functools.html#functools.cache`],
    lessonIds: ["py-cp-stdlib"],
  },
];

export const STL_CATEGORIES: readonly StlCategory[] = [
  "I/O",
  "Containers",
  "Algorithms",
  "Numerics",
  "Utilities",
];

export function getStlTopic(id: string): StlTopic | undefined {
  return STL_TOPICS.find((topic) => topic.id === id);
}

export function searchStlTopics(query: string): StlTopic[] {
  return searchStlCatalog(query, STL_TOPICS);
}

export function searchPythonStlTopics(query: string): StlTopic[] {
  return searchStlCatalog(query, PYTHON_STL_TOPICS);
}

function searchStlCatalog(query: string, topics: readonly StlTopic[]): StlTopic[] {
  const terms = normalizeVietnamese(query).split(/\s+/).filter(Boolean);
  if (terms.length === 0) return [...topics];
  return topics.filter((topic) => {
    const haystack = normalizeVietnamese(
      `${topic.titleVi} ${topic.titleEn} ${topic.summaryVi} ${topic.category} ${topic.id}`,
    );
    return terms.every((term) => haystack.includes(term));
  });
}
