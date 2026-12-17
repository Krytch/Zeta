from pathlib import Path
p=Path('packages/problems/src/index.ts')
s=p.read_text(encoding='utf-8')
old='''export interface BuiltinProblem {
  id: string;
  titleVi: string;
  statementVi: string;
  inputVi: string;
  outputVi: string;
  difficulty: ProblemDifficulty;
  tags: readonly string[];
  /** C++17 sample/starter solution (required for C++ problems). */
  sampleCodeCpp17?: string;
  /** Python sample/starter solution (required for Python problems). */
  sampleCodePython?: string;
  /** "cpp" (default) or "python". */
  language?: "cpp" | "python";
  tests: readonly TestCase[]; // >= 10, used for % scoring
}'''
new='''export interface ProblemHint {
  concept: string;
  noteVi: string;
  /** Optional in-app lesson id (Wiki/bài học) to open. */
  lessonId?: string;
  /** Optional in-app visualizer id to open. */
  visualizerId?: string;
}

export interface BuiltinProblem {
  id: string;
  titleVi: string;
  statementVi: string;
  inputVi: string;
  outputVi: string;
  difficulty: ProblemDifficulty;
  tags: readonly string[];
  /** C++17 sample/starter solution (required for C++ problems). */
  sampleCodeCpp17?: string;
  /** Python sample/starter solution (required for Python problems). */
  sampleCodePython?: string;
  /** "cpp" (default) or "python". */
  language?: "cpp" | "python";
  /** Concept hints (no solution). */
  hints?: readonly ProblemHint[];
  tests: readonly TestCase[]; // >= 10, used for % scoring
}

const TAG_HINTS: Record<string, ProblemHint> = {
  io: { concept: "Nhập/xuất", noteVi: "Đọc đúng định dạng input và in đúng output (không in thừa).", lessonId: "py-io" },
  math: { concept: "Toán cơ bản", noteVi: "Dùng phép toán/số học cơ bản; chú ý kiểu số và biên.", lessonId: "py-intro" },
  loop: { concept: "Vòng lặp", noteVi: "Duyệt tuần tự qua dãy/ khoảng giá trị bằng for/while.", lessonId: "py-control" },
  string: { concept: "Chuỗi", noteVi: "Xử lý ký tự/chuỗi; chú ý chỉ số và ký tự đặc biệt.", lessonId: "py-lists" },
  array: { concept: "Mảng/List", noteVi: "Lưu và duyệt danh sách phần tử; chú ý chỉ số 0-based.", lessonId: "py-lists" },
  prefix: { concept: "Prefix sum / tích lũy", noteVi: "Tính trước tổng/tích lũy để trả lời nhanh.", lessonId: "prefix-sum" },
  sorting: { concept: "Sắp xếp", noteVi: "Sắp xếp dữ liệu để xử lý dễ hơn; cân nhắc độ phức tạp.", visualizerId: "bubble-sort" },
  search: { concept: "Tìm kiếm", noteVi: "Tìm phần tử/giá trị thỏa điều kiện; có thể dùng tìm kiếm nhị phân khi có thứ tự.", visualizerId: "binary-search" },
  "binary-search": { concept: "Tìm kiếm nhị phân", noteVi: "Áp dụng khi không gian tìm kiếm có tính đơn điệu.", visualizerId: "binary-search" },
  dp: { concept: "Quy hoạch động", noteVi: "Chia bài toán thành trạng thái con và lưu kết quả.", lessonId: "prefix-sum" },
  graph: { concept: "Đồ thị", noteVi: "Mô hình hóa quan hệ đỉnh-cạnh; chọn BFS/DFS phù hợp.", visualizerId: "bfs" },
  bfs: { concept: "BFS", noteVi: "Duyệt theo tầng; phù hợp đường đi ít cạnh nhất trên đồ thị không trọng số.", visualizerId: "bfs" },
  dfs: { concept: "DFS", noteVi: "Duyệt sâu để khám phá thành phần/đường đi.", visualizerId: "dfs" },
  greedy: { concept: "Tham lam", noteVi: "Chọn quyết định tốt nhất cục bộ; cần lý do đúng đắn." },
  stack: { concept: "Ngăn xếp (Stack)", noteVi: "LIFO; hữu ích cho ngoặc, biểu thức, next greater.", lessonId: "prefix-sum" },
  two_pointers: { concept: "Hai con trỏ", noteVi: "Dời hai con trỏ trên dãy đã sắp xếp/đoạn liên tiếp.", visualizerId: "insertion-sort" },
  geometry: { concept: "Hình học cơ bản", noteVi: "Dùng công thức tọa độ/khoảng cách; cẩn thận sai số." },
};

export function hintsForProblem(problem: BuiltinProblem): readonly ProblemHint[] {
  if (problem.hints && problem.hints.length > 0) return problem.hints;
  const out: ProblemHint[] = [];
  const seen = new Set<string>();
  for (const tag of problem.tags) {
    const h = TAG_HINTS[tag];
    if (h && !seen.has(h.concept)) { seen.add(h.concept); out.push(h); }
  }
  if (out.length === 0) out.push({ concept: "Phân tích bài toán", noteVi: "Xác định input/output, ràng buộc, rồi chọn cấu trúc dữ liệu/thuật toán phù hợp." });
  return out;
}'''
assert old in s, 'not found'
p.write_text(s.replace(old,new), encoding='utf-8')
print('ok')
