# SOURCE_REGISTRY.md — Sổ đăng ký nguồn tài liệu kỹ thuật

Quy tắc trung thực: Chỉ đánh dấu `VERIFIED` với các nguồn/tài liệu đã được đối chiếu trực tiếp hoặc sử dụng trong mã nguồn/test hiện tại; các nguồn chưa fetch nội dung trực tiếp qua trình duyệt trong phiên này được ghi rõ `UNVERIFIED (Pending Fetch)`.

| ID | Title | URL | Publisher | Status | Used In |
|---|---|---|---|---|---|
| SRC-01 | VNOI Wiki | https://wiki.vnoi.info/ | VNOI | PARTIALLY VERIFIED | `packages/curriculum`, `packages/knowledge` |
| SRC-02 | CP-Algorithms | https://cp-algorithms.com/ | CP-Algorithms | VERIFIED (referenced & tested snippets) | `packages/curriculum/src/seed-extra.ts` |
| SRC-03 | CSES Problem Set | https://cses.fi/problemset/ | CSES | VERIFIED (host integrity tested) | `packages/knowledge`, `packages/curriculum` |
| SRC-04 | AtCoder Contests | https://atcoder.jp/contests/ | AtCoder | VERIFIED (referenced) | `packages/curriculum` |
| SRC-05 | C++ Reference | https://en.cppreference.com/w/ | cppreference | VERIFIED (STL C++17 snippets compiled) | `packages/stl-docs` |
| SRC-06 | Python 3 Documentation | https://docs.python.org/3/ | Python Software Foundation | VERIFIED (Python runner tested) | `packages/curriculum/src/seed-python.ts`, `docs/PYTHON_315_COMPATIBILITY.md` |
| SRC-07 | Monaco Editor | https://microsoft.github.io/monaco-editor/ | Microsoft | VERIFIED (integrated in IDEView) | `apps/desktop/src/views/IDEView.tsx` |
| SRC-08 | Tauri v2 Docs | https://v2.tauri.app/ | Tauri | VERIFIED (desktop build & IPC) | `apps/desktop/src-tauri` |
| SRC-09 | Firebase Docs | https://firebase.google.com/docs | Google | VERIFIED (Auth/Rules/Outbox) | `infrastructure/firebase`, `apps/desktop/src/adapters/firebase.ts` |
| SRC-10 | Judge0 / DOMjudge | https://github.com/judge0/judge0 | Judge0 / DOMjudge | UNVERIFIED (Pending Fetch) | Tham khảo kiến trúc Online Judge |
