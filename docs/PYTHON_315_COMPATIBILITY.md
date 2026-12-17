# PYTHON_315_COMPATIBILITY.md — CP Learning Studio (Zeta)

## 1. Kiến trúc thực thi Python trong Zeta
- **Local / Self-hosted Judge (`apps/server/src/judge.ts`):** Phát hiện interpreter (`python` / `python3`), kiểm tra cú pháp (`py_compile`), chạy subprocess với `timeoutMs`, `outputLimitBytes`, và dọn dẹp thư mục tạm.
- **Standard Library ưu tiên cho Competitive Programming (Zero external dependency):**
  - `sys.stdin.buffer.read()`, `sys.setrecursionlimit()`
  - `collections` (`deque`, `Counter`, `defaultdict`)
  - `heapq`, `bisect`, `itertools`, `functools` (`lru_cache`, `cmp_to_key`), `math`, `array`
  - Typing (`typing`, PEP 484) & Structural Pattern Matching (`match`/`case`, PEP 634)

## 2. Ma trận tương thích Python 3.15
| Nhóm | Package / Công cụ | Trạng thái với Python 3.15 | Ghi chú cho Zeta |
|---|---|---|---|
| Stdlib CP | `collections`, `heapq`, `bisect`, `functools`, `math`, `sqlite3`, `unittest` | **Tương thích 100%** | Luôn sẵn có, không cần cài thêm |
| Code Quality | `ruff`, `mypy`, `pyright`, `pytest` | **Cần kiểm tra wheel/release khi nâng 3.15** | Không giả định wheel C-extension có sẵn ngay ngày phát hành |
| Scientific / ML | `numpy`, `scipy`, `pandas`, `torch`, `numba` | **Phụ thuộc C-API ABI 3.15** | Chỉ cài khi có wheel chính thức cho Python 3.15 |

## 3. Tiêu chuẩn code Python trong Zeta
- Tuân thủ PEP 8 (4 spaces, tên hàm `snake_case`, type hints theo PEP 484).
- Tránh `input()` lặp trong vòng lặp lớn; ưu tiên `sys.stdin.buffer.read().split()`.
- Đóng gói logic vào `solve()` + `if __name__ == "__main__": solve()`.
