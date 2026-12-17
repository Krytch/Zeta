# Knowledge Hub - Wiki kien thuc / Lo trinh / Bai tap / Mo phong

Tai lieu nay mo ta "Knowledge Hub" da duoc dua vao nen tang: mot lop du lieu co kiem chung gom lo trinh, bai tap, thuat toan va mo phong, hien thi trong app desktop/web (tab Wiki).

## Nguyen tac

- **Khong sao chep noi dung co ban quyen.** Chi luu metadata thuc te (tieu de, danh muc, do kho goc, thong ke cong khai, URL goc) va mo ta/tom tat tieng Viet do nen tang viet.
- **Moi muc deu co nguon.** Xem `packages/knowledge/src/catalog.ts` (`KNOWLEDGE_SOURCES`): homepage, dieu khoan/terms, chinh sach luu tru, ghi cong.
- **Link-only cho nguon ngoai.** VisuAlgo/ELP/Python docs va cac OJ chi duoc lien ket; khong nhung/tai/luu tai nguyen client, khong goi API rieng tu khong tai lieu.
- **An toan mo link ngoai.** App mo URL qua `platform.openExternal` (desktop chi cho `http/https`).

## Nguon du lieu

| Source ID      | Nguon                           | Cach dung          | Du lieu giu                                                         |
| -------------- | ------------------------------- | ------------------ | ------------------------------------------------------------------- |
| `native`       | Noi dung goc CP Learning Studio | snapshot noi bo    | bai hoc, STL, bai tap tu bien soan                                  |
| `vnoi-wiki`    | https://wiki.vnoi.info          | metadata + link    | tieu de/mo ta ngan/lien ket bai viet                                |
| `vnoi-roadmap` | VNOI Roadmap                    | snapshot + verify  | cay chu de, do kho goc, lien ket                                    |
| `cses`         | https://cses.fi/problemset/     | snapshot metadata  | ma/tieu de/danh muc/URL                                             |
| `vnoi-oj`      | https://oj.vnoi.info            | snapshot metadata  | ma/tieu de/danh muc/diem/ti le AC/URL                               |
| `chuyentin-oj` | https://oj.chuyentin.pro        | snapshot metadata  | ma/tieu de/danh muc/diem/ti le AC/URL                               |
| `alg0`         | https://alg0.dev/               | link-only          | ten thuat toan/chuyen muc/lien ket                                  |
| `visualgo`     | https://visualgo.net/en         | link-only          | ten mo-dun/chuyen muc/lien ket                                      |
| `elp`          | https://elp-edu.donasky.com     | link-only          | lien ket phong hoc (can dang nhap)                                  |
| `python-docs`  | https://docs.python.org/3/      | link-only metadata | tieu de + mo ta ngan tieng Viet + URL goc (khong sao chep noi dung) |

## Bách khoa trong Wiki

- `packages/knowledge/data/python-encyclopedia.md` được chuyển từ `Python_Encyclopedia_Rewritten.docx` do người dùng cung cấp. Wiki nhập phần giới thiệu và đủ 10 chương dưới dạng Markdown UTF-8; giữ các đoạn văn, bảng và code fence trong nguồn.
- Tài liệu DOCX liệt kê các Phần 3–7 trong mục lục nhưng không có nội dung bài tương ứng; hiện chỉ có nội dung thân bài của Phần 1–2.
- `packages/knowledge/data/vnoi-encyclopedia-index.json` chứa chỉ mục 98 tiêu đề C++ cùng nhóm và liên kết nguồn. VNOI Wiki chỉ cho phép lưu metadata/link theo chính sách của dự án; không nhập thân bài. Với tiêu đề chưa có URL bài viết được xác minh, mục mở trang chủ VNOI Wiki.
- Cả hai nguồn được tìm kiếm từ Wiki. Nội dung Python có provenance và liên kết tài liệu Python chính thức; chỉ mục VNOI dùng kind `encyclopedia` để lọc riêng trong tra cứu.
- 101 bài Wiki C++/Python được nạp vào nút Realtime Database `wikiArticles` của Firebase Content; client chỉ có quyền đọc nhánh này. Cách cấu hình và nạp catalog nằm trong [firebase.md](./firebase.md).

## Snapshot va ingest

- Snapshot nam trong `packages/knowledge/data/*.json`, duoc tao boi:

```bash
node infrastructure/scripts/sync-knowledge.mjs --pages 100
```

- Script ghi `fetchedAt`, `sources` va item da chuan hoa. App import bang `?raw` + `JSON.parse` de tranh TypeScript suy luan type cho file JSON lon.
- Cac so lieu tong hop lay tu `knowledgeStats()` va duoc kiem tra boi `packages/knowledge/src/index.test.ts`.

## Chuan hoa do kho

- `sourceDifficulty` giu do kho goc cua nguon (vi du VNOI roadmap 1..5).
- `level` la thang chuan hoa 0..7 de filter/UI; suy ra tu ty le AC neu co, neu khong thi tu do kho nguon, nguoc lai la `null` ("Chua xep").
- Day la heuristic, khong phai danh gia chinh thuc cua nguon.

## Tim kiem hop nhat

`searchKnowledge({ query, kinds, sources, limit })`:

- Chuan hoa tieng Viet bang `normalizeVietnamese` (bo dau, `đ -> d`).
- Tach query thanh nhieu term, yeu cau AND tren `searchText`.
- Uu tien title khop > summary khop; khi khong co query thi sap theo `KIND_PRIORITY`.
- `searchExternalProblems()` loc bai tap theo nguon, chuyen muc va khoang level.

## Lien ket lo trinh -> bai hoc

Moi chu de roadmap co heuristic anh xa sang lesson ID dua tren tu khoa tieu de (vi du Fenwick -> `fenwick-tree`, BFS -> `bfs`). Anh xa chi de dieu huong; khong khang dinh trung khop 100%.

## Engine mo phong

`packages/visualization-engine` sinh trace xac dinh (`TraceFrame[]`) tu input nguoi hoc nhap. Moi frame gom: buoc/mo ta tieng Viet, dong code dang chay, bien, mang/bang/trang thai do thi.

Visualizer C++17 hien co (15): bubble/selection/insertion/merge/quick sort, binary/linear search, two pointers, BFS, DFS, knapsack 0/1, LIS, sieve Eratosthenes, Euclid, Fenwick.

Dac diem:

- Ham `build*` la pure function: cung input -> cung trace.
- Snippet C++17 trong visualizer duoc test bien dich thuc bang `g++ -std=c++17 -fsyntax-only`.
- UI `VisualizerView` ho tro play/pause, tien/lui, tua, toc do (luu local), nhap input, highlight code/variables. Phim tat: `←/→`, `Home/End`, `Space` (bo qua khi dang focus input).
- Moi visualizer gan voi bai tap qua `visualizerId` va duoc loc theo ngon ngu bai (C++/Python tach rieng).
- Che do Python co **lo trinh noi bo** suy ra tu prerequisite thuc cua bai hoc Python, tach khoi lo trinh VNOI.

## UI

- `WikiView`: gộp bài viết Wiki và bách khoa trong một “Kho kiến thức”, chuyển qua lại giữa bài viết chuyên sâu và tra cứu.
- `RoadmapView`: gộp Đồ thị và Mapset thành hai mục; đồ thị lọc cạnh liên quan tới bài đang chọn và có nút hiện tất cả cạnh.
- `KnowledgeView`: Tổng hợp (search hợp nhất), Lộ trình, Bài tập, Mô phỏng, Cấu hình dự án, Nguồn & bản quyền. Chế độ Python hiển thị lộ trình Python nội bộ.
- Mục `Cấu hình dự án` giải thích `tsconfig.json` theo nhóm: môi trường, kiểm tra kiểu, import nội bộ và phạm vi kiểm tra.
- `ExercisesView`: có hai mục Làm bài và Bài nộp; bài nộp vẫn dùng lịch sử server hiện có. Bộ test nằm cạnh trình soạn thảo, Input/Output nằm ngay dưới code.
- `StlView`: tài liệu C++17 và thư viện chuẩn Python có ví dụ mã màu, tìm kiếm và liên kết tài liệu chính thức.
- `ExercisesView`: lọc/sắp xếp theo tên, độ khó, tag, số test và trạng thái. "Đã giải" chỉ dựa trên sự kiện `problem_solved`; đánh dấu được lưu local. Không hiện AC rate/popularity tự bịa.
- `VisualizerView`: mo tu tab Mo phong hoac tu goi y bai tap; co nut quay lai thu vien.
- View duoc lazy-load trong `App.tsx`.

## Gioi han da biet

1. ELP la ung dung can dang nhap; chi lien ket, khong goi API rieng tu.
2. Chua theo doi submission tu dong tren OJ; nguoi hoc mo lien ket goc de nop bai.
3. Chua fetch toan van bai wiki/de bai do gioi han ban quyen/rate limit.
4. Anh xa roadmap -> lesson va thang level 0..7 la heuristic.
5. Snapshot co the lech thoi diem; chay lai script ingest de cap nhat.

## Kiem chung

```bash
npx vitest run packages/knowledge/src/index.test.ts packages/visualization-engine/src/index.test.ts
npm run typecheck
npm run lint
npm run format:check
npm run test:ts
npm run build:web
```
