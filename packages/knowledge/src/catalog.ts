import type { EntityId } from "@platform/shared-types";

/**
 * Static catalog of external learning sources.
 *
 * Rules encoded here:
 * - We only keep factual metadata (titles, categories, public URLs).
 * - Problem statements, wiki articles and visualizer assets are never mirrored.
 * - Every entry carries provenance; users open the original source.
 */

export type KnowledgeSourceId =
  | "native"
  | "vnoi-wiki"
  | "vnoi-roadmap"
  | "cses"
  | "vnoi-oj"
  | "chuyentin-oj"
  | "alg0"
  | "visualgo"
  | "elp"
  | "python-docs"
  | "cppreference"
  | "cpp-stdlib";

export type KnowledgeSourceKind = "curriculum" | "problem-bank" | "visualizer" | "room";

export interface KnowledgeSource {
  id: KnowledgeSourceId;
  labelVi: string;
  homepage: string;
  kind: KnowledgeSourceKind;
  /** What we are allowed to store, in Vietnamese, for display next to every item. */
  storagePolicyVi: string;
  /** Human-readable licence / terms note. Never a claim stronger than the source states. */
  licenseVi: string;
  termsUrl: string;
  attributionVi: string;
  retrieval: "snapshot" | "link-only";
}

export const KNOWLEDGE_SOURCES: readonly KnowledgeSource[] = [
  {
    id: "native",
    labelVi: "Nội dung C++/Python của Zeta",
    homepage: "https://vnoi.info/wiki/",
    kind: "curriculum",
    storagePolicyVi:
      "Lưu đầy đủ vì đây là nội dung do dự án biên soạn (không sao chép bên ngoài).",
    licenseVi: "Nội bộ dự án. Tham chiếu khái niệm thuật toán từ nguồn công khai.",
    termsUrl: "https://vnoi.info/wiki/",
    attributionVi: "Biên soạn nội bộ; tham khảo VNOI Wiki/CP-Algorithms/CSES/usaco.guide/cppreference.",
    retrieval: "link-only",
  },
  {
    id: "vnoi-wiki",
    labelVi: "VNOI Wiki (liên kết ngoài)",
    homepage: "https://wiki.vnoi.info/",
    kind: "curriculum",
    storagePolicyVi:
      "Chỉ lưu tiêu đề mục, tóm tắt ngắn, đường dẫn gốc và ID bài học nội bộ liên quan. Không sao chép nội dung bài viết.",
    licenseVi:
      "Nội dung thuộc VNOI Wiki / tác giả. Luôn mở nguồn gốc.",
    termsUrl: "https://wiki.vnoi.info/",
    attributionVi: "Nguồn: VNOI Wiki (wiki.vnoi.info) — chỉ metadata + link gốc.",
    retrieval: "snapshot",
  },
  {
    id: "vnoi-roadmap",
    labelVi: "VNOI Wiki / Roadmap",
    homepage: "https://roadmap.sh/",
    kind: "curriculum",
    storagePolicyVi:
      "Chỉ lưu tiêu đề node và liên kết gợi ý; nội dung chi tiết mở tại nguồn.",
    licenseVi: "Thuộc roadmap.sh (xem giấy phép/terms của nguồn).",
    termsUrl: "https://roadmap.sh/terms",
    attributionVi: "Nguồn: roadmap.sh — metadata/link only.",
    retrieval: "link-only",
  },
  {
    id: "cses",
    labelVi: "CSES Problem Set",
    homepage: "https://cses.fi/problemset/",
    kind: "problem-bank",
    storagePolicyVi:
      "Lưu mã bài, tiêu đề, chủ đề, độ khó, thống kê công khai và URL. Không lưu đề bài/statement.",
    licenseVi: "Đề bài thuộc Code Submission Evaluation System / CSES. Chỉ liên kết, không sao chép.",
    termsUrl: "https://cses.fi/",
    attributionVi: "Nguồn: CSES Problem Set (cses.fi/problemset).",
    retrieval: "snapshot",
  },
  {
    id: "vnoi-oj",
    labelVi: "VNOI Online Judge",
    homepage: "https://oj.vnoi.info/problems/",
    kind: "problem-bank",
    storagePolicyVi:
      "Lưu mã bài, tiêu đề, chuyên mục, điểm, tỷ lệ AC và URL; tôn trọng robots.txt.",
    licenseVi: "Đề bài thuộc VNOI/tác giả. Không sao chép đề hoặc lời giải; chỉ liên kết.",
    termsUrl: "https://oj.vnoi.info/",
    attributionVi: "Nguồn: VNOI Online Judge (oj.vnoi.info).",
    retrieval: "snapshot",
  },
  {
    id: "chuyentin-oj",
    labelVi: "Chuyên Tin Online Judge",
    homepage: "https://oj.chuyentin.pro/problems/",
    kind: "problem-bank",
    storagePolicyVi:
      "Lưu mã bài, tiêu đề, chuyên mục, điểm, tỷ lệ AC và URL; tôn trọng robots.txt.",
    licenseVi: "Đề bài thuộc Chuyên Tin/tác giả. Không sao chép đề hoặc lời giải; chỉ liên kết.",
    termsUrl: "https://oj.chuyentin.pro/",
    attributionVi: "Nguồn: Chuyên Tin Online Judge (oj.chuyentin.pro).",
    retrieval: "snapshot",
  },
  {
    id: "alg0",
    labelVi: "alg0.dev",
    homepage: "https://alg0.dev/",
    kind: "visualizer",
    storagePolicyVi:
      "Chỉ lưu tên thuật toán, chuyên mục và liên kết; không nhúng/tải tài nguyên visualize của alg0.",
    licenseVi: "Bản quyền thuộc alg0.dev. Chỉ liên kết đến nguồn gốc.",
    termsUrl: "https://alg0.dev/",
    attributionVi: "Nguồn: alg0.dev — liên kết ngoài.",
    retrieval: "snapshot",
  },
  {
    id: "visualgo",
    labelVi: "VisuAlgo",
    homepage: "https://visualgo.net/en",
    kind: "visualizer",
    storagePolicyVi:
      "Liên kết đến visualization bên ngoài; không lưu asset/HTML/SVG nội bộ của VisuAlgo.",
    licenseVi: "VisuAlgo yêu cầu không tải/nhúng tài nguyên của họ. Xem terms of use.",
    termsUrl: "https://visualgo.net/en/about",
    attributionVi: "Nguồn: VisuAlgo (visualgo.net) — liên kết ngoài.",
    retrieval: "snapshot",
  },
  {
    id: "elp",
    labelVi: "ELP (C++ / Python rooms)",
    homepage: "https://www.elp.vn/",
    kind: "room",
    storagePolicyVi:
      "Liên kết phòng học thực hành bên ngoài; không lưu nội dung phòng.",
    licenseVi: "Thuộc ELP. Dùng làm điểm mở thực hành.",
    termsUrl: "https://www.elp.vn/",
    attributionVi: "Nguồn: ELP (elp.vn) — liên kết ngoài.",
    retrieval: "link-only",
  },
  {
    id: "python-docs",
    labelVi: "Python Docs (chính thức)",
    homepage: "https://docs.python.org/3/",
    kind: "curriculum",
    storagePolicyVi:
      "Chỉ lưu metadata (tiêu đề, mô tả ngắn do nền tảng viết, URL gốc). Không sao chép nội dung tài liệu.",
    licenseVi:
      "Tài liệu Python thuộc Python Software Foundation; tuân theo giấy phép/điều khoản của docs.python.org.",
    termsUrl: "https://docs.python.org/3/license.html",
    attributionVi: "Nguồn: Python Software Foundation — docs.python.org (liên kết gốc).",
    retrieval: "link-only",
  },
  {
    id: "cppreference",
    labelVi: "cppreference (C++ reference)",
    homepage: "https://en.cppreference.com/w/cpp",
    kind: "curriculum",
    storagePolicyVi:
      "Chỉ lưu metadata (tên chủ đề, mô tả ngắn do nền tảng viết, URL gốc). Không sao chép nội dung trang.",
    licenseVi:
      "Nội dung cppreference theo giấy phép của cppreference (CC BY-SA/GFDL theo trang giấy phép). Chỉ liên kết và ghi công nguồn.",
    termsUrl: "https://en.cppreference.com/w/Cppreference:FAQ",
    attributionVi: "Nguồn: cppreference.com — liên kết gốc từng chủ đề.",
    retrieval: "link-only",
  },
  {
    id: "cpp-stdlib",
    labelVi: "GNU libstdc++ (C++ stdlib docs)",
    homepage: "https://gcc.gnu.org/onlinedocs/libstdc++/",
    kind: "curriculum",
    storagePolicyVi:
      "Chỉ lưu metadata (tên thành phần, mô tả ngắn do nền tảng viết, URL gốc). Không sao chép nội dung tài liệu.",
    licenseVi:
      "Tài liệu libstdc++ thuộc dự án GCC; tuân theo giấy phép/điều khoản của nguồn.",
    termsUrl: "https://gcc.gnu.org/onlinedocs/libstdc++/manual/license.html",
    attributionVi: "Nguồn: GNU libstdc++ documentation (gcc.gnu.org) — liên kết gốc.",
    retrieval: "link-only",
  },
];

export function getKnowledgeSource(id: KnowledgeSourceId): KnowledgeSource {
  const source = KNOWLEDGE_SOURCES.find((item) => item.id === id);
  if (!source) throw new Error(`Unknown knowledge source: ${id}`);
  return source;
}

/* ------------------------------------------------------------------ */
/* External algorithm / visualizer catalogs (metadata only)            */
/* ------------------------------------------------------------------ */

export interface ExternalAlgorithm {
  id: string;
  titleVi: string;
  titleEn: string;
  categoryVi: string;
  url: string;
  source: "alg0" | "visualgo";
  /** Native lesson ids in this project that teach the same concept. */
  lessonIds: readonly EntityId[];
}

export const ALG0_ALGORITHMS: readonly ExternalAlgorithm[] = [
  { id: "alg0-bfs", titleVi: "Tìm kiếm theo chiều rộng (BFS)", titleEn: "Breadth-First Search", categoryVi: "Đồ thị", url: "https://alg0.dev/vi/algorithms/breadth-first-search-bfs", source: "alg0", lessonIds: ["bfs"] },
  { id: "alg0-dfs", titleVi: "Tìm kiếm theo chiều sâu (DFS)", titleEn: "Depth-First Search", categoryVi: "Đồ thị", url: "https://alg0.dev/vi/algorithms/depth-first-search-dfs", source: "alg0", lessonIds: ["bfs"] },
  { id: "alg0-dijkstra", titleVi: "Dijkstra", titleEn: "Dijkstra", categoryVi: "Đồ thị", url: "https://alg0.dev/vi/algorithms/dijkstras-algorithm", source: "alg0", lessonIds: ["dijkstra"] },
  { id: "alg0-bellman-ford", titleVi: "Bellman-Ford", titleEn: "Bellman-Ford Algorithm", categoryVi: "Đồ thị", url: "https://alg0.dev/vi/algorithms/bellman-ford-algorithm", source: "alg0", lessonIds: ["dijkstra"] },
  { id: "alg0-floyd-warshall", titleVi: "Floyd-Warshall", titleEn: "Floyd-Warshall Algorithm", categoryVi: "Đồ thị", url: "https://alg0.dev/vi/algorithms/floyd-warshall-algorithm", source: "alg0", lessonIds: ["dijkstra"] },
  { id: "alg0-toposort", titleVi: "Sắp xếp topo (Kahn)", titleEn: "Topological Sort (Kahn's Algorithm)", categoryVi: "Đồ thị", url: "https://alg0.dev/vi/algorithms/topological-sort", source: "alg0", lessonIds: ["bfs"] },
  { id: "alg0-kruskal", titleVi: "Kruskal (MST)", titleEn: "Kruskal's Algorithm", categoryVi: "Đồ thị", url: "https://alg0.dev/vi/algorithms/kruskals-algorithm", source: "alg0", lessonIds: ["mst"] },
  { id: "alg0-prim", titleVi: "Prim (MST)", titleEn: "Prim's Algorithm", categoryVi: "Đồ thị", url: "https://alg0.dev/vi/algorithms/prims-algorithm", source: "alg0", lessonIds: ["mst"] },
  { id: "alg0-binary-search", titleVi: "Tìm kiếm nhị phân", titleEn: "Binary Search", categoryVi: "Tìm kiếm", url: "https://alg0.dev/vi/algorithms/binary-search", source: "alg0", lessonIds: ["binary-search"] },
  { id: "alg0-two-pointers", titleVi: "Hai con trỏ", titleEn: "Two Pointers", categoryVi: "Mảng", url: "https://alg0.dev/vi/algorithms/two-pointers", source: "alg0", lessonIds: ["two-pointers"] },
  { id: "alg0-sliding-window", titleVi: "Cửa sổ trượt", titleEn: "Sliding Window", categoryVi: "Mảng", url: "https://alg0.dev/vi/algorithms/sliding-window", source: "alg0", lessonIds: ["two-pointers"] },
  { id: "alg0-prefix-sum", titleVi: "Mảng cộng dồn", titleEn: "Prefix Sum", categoryVi: "Mảng", url: "https://alg0.dev/vi/algorithms/prefix-sum", source: "alg0", lessonIds: ["prefix-sum"] },
  { id: "alg0-kadane", titleVi: "Kadane (tổng đoạn con lớn nhất)", titleEn: "Kadane's Algorithm", categoryVi: "Mảng", url: "https://alg0.dev/vi/algorithms/kadanes-algorithm", source: "alg0", lessonIds: ["dp-basics"] },
  { id: "alg0-bubble-sort", titleVi: "Sắp xếp nổi bọt", titleEn: "Bubble Sort", categoryVi: "Sắp xếp", url: "https://alg0.dev/vi/algorithms/bubble-sort", source: "alg0", lessonIds: ["sorting"] },
  { id: "alg0-selection-sort", titleVi: "Sắp xếp chọn", titleEn: "Selection Sort", categoryVi: "Sắp xếp", url: "https://alg0.dev/vi/algorithms/selection-sort", source: "alg0", lessonIds: ["sorting"] },
  { id: "alg0-insertion-sort", titleVi: "Sắp xếp chèn", titleEn: "Insertion Sort", categoryVi: "Sắp xếp", url: "https://alg0.dev/vi/algorithms/insertion-sort", source: "alg0", lessonIds: ["sorting"] },
  { id: "alg0-merge-sort", titleVi: "Sắp xếp trộn", titleEn: "Merge Sort", categoryVi: "Sắp xếp", url: "https://alg0.dev/vi/algorithms/merge-sort", source: "alg0", lessonIds: ["sorting"] },
  { id: "alg0-quick-sort", titleVi: "Sắp xếp nhanh", titleEn: "Quick Sort", categoryVi: "Sắp xếp", url: "https://alg0.dev/vi/algorithms/quick-sort", source: "alg0", lessonIds: ["sorting"] },
  { id: "alg0-heap-sort", titleVi: "Sắp xếp vun đống", titleEn: "Heap Sort", categoryVi: "Sắp xếp", url: "https://alg0.dev/vi/algorithms/heap-sort", source: "alg0", lessonIds: ["stack-queue"] },
  { id: "alg0-counting-sort", titleVi: "Sắp xếp đếm", titleEn: "Counting Sort", categoryVi: "Sắp xếp", url: "https://alg0.dev/vi/algorithms/counting-sort", source: "alg0", lessonIds: ["sorting"] },
  { id: "alg0-radix-sort", titleVi: "Sắp xếp cơ số", titleEn: "Radix Sort", categoryVi: "Sắp xếp", url: "https://alg0.dev/vi/algorithms/radix-sort", source: "alg0", lessonIds: ["sorting"] },
  { id: "alg0-sieve", titleVi: "Sàng Eratosthenes", titleEn: "Sieve of Eratosthenes", categoryVi: "Toán", url: "https://alg0.dev/vi/algorithms/sieve-of-eratosthenes", source: "alg0", lessonIds: ["modular-arithmetic"] },
  { id: "alg0-gcd-euclid", titleVi: "Thuật toán Euclid (GCD)", titleEn: "Euclidean Algorithm", categoryVi: "Toán", url: "https://alg0.dev/vi/algorithms/euclidean-algorithm", source: "alg0", lessonIds: ["modular-arithmetic"] },
  { id: "alg0-fast-power", titleVi: "Lũy thừa nhanh", titleEn: "Binary Exponentiation", categoryVi: "Toán", url: "https://alg0.dev/vi/algorithms/binary-exponentiation", source: "alg0", lessonIds: ["modular-arithmetic"] },
  { id: "alg0-kmp", titleVi: "KMP", titleEn: "Knuth-Morris-Pratt", categoryVi: "Chuỗi", url: "https://alg0.dev/vi/algorithms/knuth-morris-pratt", source: "alg0", lessonIds: ["kmp"] },
  { id: "alg0-rabin-karp", titleVi: "Rabin-Karp", titleEn: "Rabin-Karp", categoryVi: "Chuỗi", url: "https://alg0.dev/vi/algorithms/rabin-karp", source: "alg0", lessonIds: ["kmp"] },
  { id: "alg0-trie", titleVi: "Trie", titleEn: "Trie", categoryVi: "Chuỗi", url: "https://alg0.dev/vi/algorithms/trie", source: "alg0", lessonIds: ["trie"] },
  { id: "alg0-min-stack", titleVi: "Ngăn xếp min", titleEn: "Min Stack", categoryVi: "Cấu trúc dữ liệu", url: "https://alg0.dev/vi/algorithms/min-stack", source: "alg0", lessonIds: ["stack-queue"] },
  { id: "alg0-monotonic-stack", titleVi: "Ngăn xếp đơn điệu", titleEn: "Monotonic Stack", categoryVi: "Cấu trúc dữ liệu", url: "https://alg0.dev/vi/algorithms/monotonic-stack", source: "alg0", lessonIds: ["stack-queue"] },
  { id: "alg0-dsu", titleVi: "Disjoint Set Union (DSU)", titleEn: "Disjoint Set Union", categoryVi: "Cấu trúc dữ liệu", url: "https://alg0.dev/vi/algorithms/disjoint-set-union", source: "alg0", lessonIds: ["union-find"] },
  { id: "alg0-fenwick", titleVi: "Fenwick Tree (BIT)", titleEn: "Fenwick Tree", categoryVi: "Cấu trúc dữ liệu", url: "https://alg0.dev/vi/algorithms/fenwick-tree", source: "alg0", lessonIds: ["fenwick-tree"] },
  { id: "alg0-segment-tree", titleVi: "Segment Tree", titleEn: "Segment Tree", categoryVi: "Cấu trúc dữ liệu", url: "https://alg0.dev/vi/algorithms/segment-tree", source: "alg0", lessonIds: ["segment-tree"] },
  { id: "alg0-lca", titleVi: "Lowest Common Ancestor (LCA)", titleEn: "Lowest Common Ancestor", categoryVi: "Cây", url: "https://alg0.dev/vi/algorithms/lowest-common-ancestor", source: "alg0", lessonIds: ["dfs"] },
  { id: "alg0-tree-diameter", titleVi: "Đường kính cây", titleEn: "Tree Diameter", categoryVi: "Cây", url: "https://alg0.dev/vi/algorithms/tree-diameter", source: "alg0", lessonIds: ["dfs"] },
  { id: "alg0-binary-lifting", titleVi: "Binary Lifting", titleEn: "Binary Lifting", categoryVi: "Cây", url: "https://alg0.dev/vi/algorithms/binary-lifting", source: "alg0", lessonIds: ["dfs"] },
  { id: "alg0-fibonacci-dp", titleVi: "Fibonacci (DP)", titleEn: "Fibonacci DP", categoryVi: "Quy hoạch động", url: "https://alg0.dev/vi/algorithms/fibonacci-dp", source: "alg0", lessonIds: ["dp-basics"] },
  { id: "alg0-knapsack-01", titleVi: "Knapsack 0/1", titleEn: "0/1 Knapsack", categoryVi: "Quy hoạch động", url: "https://alg0.dev/vi/algorithms/knapsack-01", source: "alg0", lessonIds: ["knapsack"] },
  { id: "alg0-coin-change", titleVi: "Đổi tiền (Coin Change)", titleEn: "Coin Change", categoryVi: "Quy hoạch động", url: "https://alg0.dev/vi/algorithms/coin-change", source: "alg0", lessonIds: ["dp-basics"] },
  { id: "alg0-lcs", titleVi: "Dãy con chung dài nhất (LCS)", titleEn: "Longest Common Subsequence", categoryVi: "Quy hoạch động", url: "https://alg0.dev/vi/algorithms/longest-common-subsequence", source: "alg0", lessonIds: ["dp-basics"] },
  { id: "alg0-lis", titleVi: "Dãy con tăng dài nhất (LIS)", titleEn: "Longest Increasing Subsequence", categoryVi: "Quy hoạch động", url: "https://alg0.dev/vi/algorithms/longest-increasing-subsequence", source: "alg0", lessonIds: ["dp-basics"] },
  { id: "alg0-edit-distance", titleVi: "Khoảng cách chỉnh sửa", titleEn: "Edit Distance", categoryVi: "Quy hoạch động", url: "https://alg0.dev/vi/algorithms/edit-distance", source: "alg0", lessonIds: ["dp-basics"] },
  { id: "alg0-grid-paths", titleVi: "Đếm đường đi trên lưới", titleEn: "Grid Paths", categoryVi: "Quy hoạch động", url: "https://alg0.dev/vi/algorithms/grid-paths", source: "alg0", lessonIds: ["dp-basics"] },
  { id: "alg0-next-permutation", titleVi: "Hoán vị kế tiếp", titleEn: "Next Permutation", categoryVi: "Tổ hợp", url: "https://alg0.dev/vi/algorithms/next-permutation", source: "alg0", lessonIds: ["complexity"] },
  { id: "alg0-subsets-bitmask", titleVi: "Sinh tập con (bitmask)", titleEn: "Subsets (Bitmask)", categoryVi: "Tổ hợp", url: "https://alg0.dev/vi/algorithms/subsets-bitmask", source: "alg0", lessonIds: ["complexity"] },
  { id: "alg0-n-queens", titleVi: "N-Queens", titleEn: "N-Queens", categoryVi: "Quay lui", url: "https://alg0.dev/vi/algorithms/n-queens", source: "alg0", lessonIds: ["dfs"] },
  { id: "alg0-sudoku", titleVi: "Sudoku Solver", titleEn: "Sudoku Solver", categoryVi: "Quay lui", url: "https://alg0.dev/vi/algorithms/sudoku-solver", source: "alg0", lessonIds: ["dfs"] },
  { id: "alg0-activity-selection", titleVi: "Chọn hoạt động", titleEn: "Activity Selection", categoryVi: "Tham lam", url: "https://alg0.dev/vi/algorithms/activity-selection", source: "alg0", lessonIds: ["binary-search"] },
  { id: "alg0-interval-merge", titleVi: "Gộp khoảng", titleEn: "Merge Intervals", categoryVi: "Tham lam", url: "https://alg0.dev/vi/algorithms/merge-intervals", source: "alg0", lessonIds: ["binary-search"] },
  { id: "alg0-huffman", titleVi: "Huffman Coding", titleEn: "Huffman Coding", categoryVi: "Tham lam", url: "https://alg0.dev/vi/algorithms/huffman-coding", source: "alg0", lessonIds: ["binary-search"] },
  { id: "alg0-majority-vote", titleVi: "Boyer-Moore Majority Vote", titleEn: "Boyer-Moore Majority Vote", categoryVi: "Mảng", url: "https://alg0.dev/vi/algorithms/boyer-moore-majority-vote", source: "alg0", lessonIds: ["prefix-sum"] },
  { id: "alg0-fisher-yates", titleVi: "Fisher-Yates Shuffle", titleEn: "Fisher-Yates Shuffle", categoryVi: "Mảng", url: "https://alg0.dev/vi/algorithms/fisher-yates-shuffle", source: "alg0", lessonIds: ["prefix-sum"] },
];

export const ALG0_CATEGORIES: readonly string[] = [
  ...new Set(ALG0_ALGORITHMS.map((item) => item.categoryVi)),
];

export const VISUALGO_MODULES: readonly ExternalAlgorithm[] = [
  { id: "visualgo-sorting", titleVi: "Sắp xếp", titleEn: "Sorting", categoryVi: "Sắp xếp", url: "https://visualgo.net/en/sorting", source: "visualgo", lessonIds: ["sorting"] },
  { id: "visualgo-bst", titleVi: "Cây tìm kiếm nhị phân", titleEn: "BST", categoryVi: "Cây", url: "https://visualgo.net/en/bst", source: "visualgo", lessonIds: ["dfs"] },
  { id: "visualgo-heap", titleVi: "Heap", titleEn: "Binary Heap", categoryVi: "Cấu trúc dữ liệu", url: "https://visualgo.net/en/heap", source: "visualgo", lessonIds: ["stack-queue"] },
  { id: "visualgo-sssp", titleVi: "Đường đi ngắn nhất (1 nguồn)", titleEn: "SSSP", categoryVi: "Đồ thị", url: "https://visualgo.net/en/sssp", source: "visualgo", lessonIds: ["dijkstra"] },
  { id: "visualgo-graphds", titleVi: "Cấu trúc đồ thị", titleEn: "Graph Structures", categoryVi: "Đồ thị", url: "https://visualgo.net/en/graphds", source: "visualgo", lessonIds: ["bfs"] },
  { id: "visualgo-dfsbfs", titleVi: "Duyệt đồ thị BFS/DFS", titleEn: "Graph Traversal", categoryVi: "Đồ thị", url: "https://visualgo.net/en/dfsbfs", source: "visualgo", lessonIds: ["bfs"] },
  { id: "visualgo-mst", titleVi: "Cây khung nhỏ nhất", titleEn: "Minimum Spanning Tree", categoryVi: "Đồ thị", url: "https://visualgo.net/en/mst", source: "visualgo", lessonIds: ["mst"] },
  { id: "visualgo-dsu", titleVi: "DSU", titleEn: "Union-Find Disjoint Sets", categoryVi: "Cấu trúc dữ liệu", url: "https://visualgo.net/en/ufds", source: "visualgo", lessonIds: ["union-find"] },
  { id: "visualgo-bitmask", titleVi: "Bitmask", titleEn: "Bitmask", categoryVi: "Kỹ thuật", url: "https://visualgo.net/en/bitmask", source: "visualgo", lessonIds: ["complexity"] },
  { id: "visualgo-list", titleVi: "Danh sách liên kết", titleEn: "Linked List", categoryVi: "Cấu trúc dữ liệu", url: "https://visualgo.net/en/list", source: "visualgo", lessonIds: ["prefix-sum"] },
  { id: "visualgo-recursion", titleVi: "Đệ quy", titleEn: "Recursion Tree", categoryVi: "Kỹ thuật", url: "https://visualgo.net/en/recursion", source: "visualgo", lessonIds: ["dfs"] },
  { id: "visualgo-segmenttree", titleVi: "Segment Tree", titleEn: "Segment Tree", categoryVi: "Cấu trúc dữ liệu", url: "https://visualgo.net/en/segmenttree", source: "visualgo", lessonIds: ["segment-tree"] },
  { id: "visualgo-fenwicktree", titleVi: "Fenwick Tree", titleEn: "Fenwick Tree", categoryVi: "Cấu trúc dữ liệu", url: "https://visualgo.net/en/fenwicktree", source: "visualgo", lessonIds: ["fenwick-tree"] },
  { id: "visualgo-hashing", titleVi: "Bảng băm", titleEn: "Hash Table", categoryVi: "Cấu trúc dữ liệu", url: "https://visualgo.net/en/hashtable", source: "visualgo", lessonIds: ["kmp"] },
  { id: "visualgo-suffixarray", titleVi: "Suffix Array", titleEn: "Suffix Array", categoryVi: "Chuỗi", url: "https://visualgo.net/en/suffixarray", source: "visualgo", lessonIds: ["kmp"] },
  { id: "visualgo-suffixtree", titleVi: "Suffix Tree", titleEn: "Suffix Tree", categoryVi: "Chuỗi", url: "https://visualgo.net/en/suffixtree", source: "visualgo", lessonIds: ["kmp"] },
  { id: "visualgo-geometry", titleVi: "Hình học tính toán", titleEn: "Computational Geometry", categoryVi: "Hình học", url: "https://visualgo.net/en/geometry", source: "visualgo", lessonIds: ["complexity"] },
  { id: "visualgo-maxflow", titleVi: "Luồng cực đại", titleEn: "Network Flow", categoryVi: "Đồ thị", url: "https://visualgo.net/en/maxflow", source: "visualgo", lessonIds: ["bfs"] },
  { id: "visualgo-matching", titleVi: "Ghép cặp", titleEn: "Matching", categoryVi: "Đồ thị", url: "https://visualgo.net/en/matching", source: "visualgo", lessonIds: ["bfs"] },
  { id: "visualgo-cyclefinding", titleVi: "Tìm chu trình", titleEn: "Cycle Finding", categoryVi: "Đồ thị", url: "https://visualgo.net/en/cyclefinding", source: "visualgo", lessonIds: ["bfs"] },
  { id: "visualgo-convexhull", titleVi: "Bao lồi", titleEn: "Convex Hull", categoryVi: "Hình học", url: "https://visualgo.net/en/convexhull", source: "visualgo", lessonIds: ["complexity"] },
  { id: "visualgo-minvertexcover", titleVi: "Min Vertex Cover", titleEn: "Min Vertex Cover", categoryVi: "Đồ thị", url: "https://visualgo.net/en/mvc", source: "visualgo", lessonIds: ["bfs"] },
  { id: "visualgo-steiner", titleVi: "Cây Steiner", titleEn: "Steiner Tree", categoryVi: "Đồ thị", url: "https://visualgo.net/en/steinertree", source: "visualgo", lessonIds: ["mst"] },
  { id: "visualgo-tsp", titleVi: "TSP", titleEn: "Traveling Salesman Problem", categoryVi: "Tối ưu", url: "https://visualgo.net/en/tsp", source: "visualgo", lessonIds: ["dp-basics"] },
];
