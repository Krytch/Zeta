# SOURCE_INVENTORY.md — Danh mục nguồn tham khảo chính thức

Ghi chú trung thực: Danh mục dưới đây ghi nhận các nguồn tài liệu chính thức được dùng làm chuẩn thiết kế và đối chiếu kỹ thuật cho **Zeta (CP Learning Studio)**. Chỉ những URL đã được kiểm chứng hoặc gắn vào bài học mới được liên kết trực tiếp trong `packages/curriculum` và `packages/knowledge`.

## Trạng thái fetch (phiên hiện tại)
- Đã fetch thực tế (webfetch): `https://docs.python.org/3/whatsnew/3.13.html`, `https://docs.python.org/3/whatsnew/3.14.html`, `https://docs.python.org/3/whatsnew/3.15.html`, `https://en.cppreference.com/w/cpp/17`.
- Chưa fetch/kiểm chứng trong phiên này: các URL còn lại trong danh mục (không có bằng chứng fetch trong phiên). "Master CP Learning Studio + Python URL source lists" được nhắc ở checkpoint nhưng không có danh sách URL cụ thể trong ngữ cảnh hiện tại nên **chưa** được fetch.
- Chính sách nội dung: chỉ lưu metadata/provenance + mô tả ngắn tiếng Việt do nền tảng viết + link gốc; không sao chép đề bài/editorial/wiki/VisuAlgo assets/nội dung tài liệu đầy đủ.

## Nguồn đã gắn vào knowledge/index (đã kiểm chứng link dạng tham chiếu)
- Python docs: `https://docs.python.org/3/` (+ whatsnew 3.13/3.14/3.15, tutorial/library/reference pages được liên kết trong `packages/knowledge/src/index.ts`).
- C++: `https://en.cppreference.com/w/cpp` (các trang C++17/20/STL được liên kết trong `packages/knowledge/src/index.ts`) và `https://gcc.gnu.org/onlinedocs/libstdc++/` (metadata nguồn).

## 1. Ngôn ngữ & Trình biên dịch
- C++ Reference: https://en.cppreference.com/w/
- GCC Documentation: https://gcc.gnu.org/onlinedocs/
- Clang Documentation: https://clang.llvm.org/docs/
- Python 3 Documentation & Tutorial: https://docs.python.org/3/
- Python PEPs (PEP 8, PEP 484, PEP 634): https://peps.python.org/

## 2. Competitive Programming & Thuật toán
- VNOI Wiki: https://vnoi.info/wiki/
- CP-Algorithms: https://cp-algorithms.com/
- USACO Guide: https://usaco.guide/
- CSES Problem Set: https://cses.fi/problemset/
- AtCoder Contests: https://atcoder.jp/contests/
- Codeforces Problemset: https://codeforces.com/problemset

## 3. Frontend, Desktop, IDE & Hạ tầng
- React: https://react.dev/reference/react
- TypeScript: https://www.typescriptlang.org/docs/
- Vite: https://vite.dev/guide/
- Tauri v2: https://v2.tauri.app/
- Monaco Editor: https://microsoft.github.io/monaco-editor/
- JetBrains Mono (Ligatures): https://www.jetbrains.com/lp/mono/
- Firebase Docs: https://firebase.google.com/docs
- Vitest: https://vitest.dev/guide/
