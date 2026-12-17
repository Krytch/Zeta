# Giáo trình tiếng Việt

Seed nằm ở `packages/curriculum/src/seed.ts` (3 bài nền tảng) và `packages/curriculum/src/seed-extra.ts` (20 bài mở rộng), export qua `packages/curriculum/src/index.ts`. Mỗi lesson có đúng 19 steps theo cấu trúc: đầu vào, trực giác, định nghĩa, ví dụ, code C++17 hoàn chỉnh, độ phức tạp, checkpoint, lỗi thường gặp, bài tập, tài liệu tham khảo đã kiểm tra.

## Module và bài

| Module | Chủ đề            | Bài                                                         |
| ------ | ----------------- | ----------------------------------------------------------- |
| A      | Nền tảng từ số 0  | `cpp-io`, `complexity`, `sorting`                           |
| B      | Thuật toán cơ bản | `prefix-sum`, `binary-search`, `two-pointers`               |
| D      | Cấu trúc dữ liệu  | `stack-queue`, `fenwick-tree`, `segment-tree`, `union-find` |
| E      | Đồ thị            | `bfs`, `dfs`, `dijkstra`                                    |
| F      | Quy hoạch động    | `dp-basics`, `knapsack`                                     |
| G      | Chuỗi             | `trie` (tham chiếu chéo)                                    |
| H      | Số học            | `modular-arithmetic`, `primality-factors`                   |
| I      | DP nâng cao       | `lis`                                                       |
| J      | Đồ thị nâng cao   | `mst`, `max-flow`                                           |
| K      | Chuỗi nâng cao    | `kmp`                                                       |
| L      | Hình học cơ bản   | `geometry-basics`                                           |

Không có module `C` trong seed hiện tại; ID module được giữ ổn định để không phá cache. Tổng cộng **23 bài**, gồm các level `CORE`, `INTERMEDIATE`, `ADVANCED`, `EXPERT`. Mỗi bài có `cpp17Code`, `complexityVi`, `checkpointVi`, `exercises`, `references`.

Một số điều kiện tiên quyết tiêu biểu: `fenwick-tree` ← `prefix-sum` ← `cpp-io`; `mst` ← `dijkstra` + `union-find`; `max-flow` ← `bfs` + `mst`; `kmp` ← `trie`; `lis` ← `binary-search` + `dp-basics`. Graph đầy đủ gồm `required/recommended/support/parallel/independent`.

## Problems và tiện ích

`EXTRA_PROBLEMS` cung cấp 20 bài tập liên kết theo `topicIds` (CSES, CP-Algorithms, Codeforces, AtCoder). Các helper được test:

- `getLesson`, `prerequisitesOf`, `requiredClosure` (có chống cycle) cho assessment/graph.
- `layoutCurriculumGraph()` xếp node theo layer deterministic để vẽ canvas; `RoadmapView` gom `GraphView` và `MapsetView` theo hai mục. Mặc định graph chỉ hiện cạnh nối với bài đang chọn; có thể bật hiển thị tất cả cạnh.
- `searchLessons` chuẩn hoá tiếng Việt: `searchLessons("tong tien to")` tìm thấy `prefix-sum`.
- `validateCurriculum` chặn duplicate ID, edge/prerequisite/exercise hỏng và reference không phải HTTPS.

`@platform/stl-docs` có 13 chủ đề C++ STL và 8 chủ đề thư viện chuẩn Python (collections, heapq, bisect, itertools, math, I/O, cache...). Mỗi chủ đề có summary tiếng Việt, ví dụ mã và liên kết tài liệu/lesson liên quan; mã hiển thị bằng Monaco để có tô màu cú pháp. Các snippet C++17 được kiểm tra bằng `g++ -std=c++17 -fsyntax-only`. `StlView` hỗ trợ tìm kiếm theo ngôn ngữ đang chọn.

## Thư viện tri thức hợp nhất

`@platform/knowledge` gộp giáo trình, STL, VNOI Roadmap, CSES, VNOI OJ, Chuyên Tin OJ, alg0.dev, VisuAlgo và ELP vào một catalog tìm kiếm được:

- **26 section / 126 chủ đề** roadmap, **400 bài CSES**, **9.144 bài OJ** (VNOI + Chuyên Tin), **51 thuật toán alg0**, **26 mô-đun VisuAlgo**, tổng **9.784 entry**.
- Search accent-free nhiều term (AND), lọc theo loại/nguồn/chuyên mục/level; `KnowledgeView` có 6 tab: Tổng hợp, Lộ trình VNOI, Bài tập, Mô phỏng, Cấu hình dự án, Nguồn & bản quyền.
- Chỉ lưu metadata công khai + provenance; đề bài/bài wiki/tài nguyên visualizer không được mirror. Liên kết roadmap → lesson và thang level 0..7 là heuristic có nhãn, không phải phân loại chính thức.
- Snapshot trong `packages/knowledge/data/*.json`, ingest bằng `node infrastructure/scripts/sync-knowledge.mjs`.

`@platform/visualization-engine` sinh trace tất định cho **15 thuật toán** (5 sắp xếp, 3 tìm kiếm, BFS/DFS, knapsack/LIS, sàng/Euclid, Fenwick). Mọi snippet C++17 hiển thị đều được test biên dịch thật; `VisualizerView` cho phép play/pause, từng bước, tua, đổi tốc độ và nhập input. Chi tiết bản quyền, số liệu và giới hạn: `docs/knowledge.md`.

## Integrity & reference

`packages/curriculum/src/index.test.ts` kiểm tra: 19 steps cho mỗi bài, code có `#include` và `int main()`, reference nằm trong whitelist, prerequisite closure đúng, graph layout không trùng node. Ngoài ra, toàn bộ snippet đã được kiểm tra bằng `g++ -std=c++17 -fsyntax-only` (23/23 lesson và 13/13 STL không lỗi).

Whitelist đã kiểm tra:

- https://cses.fi/problemset/
- https://usaco.guide/
- https://vnoi.info/wiki/algo/basic/prefix-sum.md
- https://cp-algorithms.com/data_structures/fenwick.html
- https://cp-algorithms.com/
- https://codeforces.com/problemset
- https://atcoder.jp/contests/

## Chưa phủ

Đây là lộ trình zero→advanced có tính đại diện, chưa phải toàn bộ competitive programming: chưa có interactive problems, suffix automaton/SAM, advanced flow/min-cost flow, polynomial/NTT, combinatorial counting chuyên sâu, geometry nâng cao, randomized hashing chống hack, và ngân hàng câu hỏi pedagogy đã review. URL sâu bên trong các root trên chưa được fetch tự động trong môi trường này.
