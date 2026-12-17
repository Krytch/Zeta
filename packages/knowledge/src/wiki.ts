import { CURRICULUM } from "@platform/curriculum";
import pythonEncyclopediaMarkdown from "../data/python-encyclopedia.md?raw";
import { CHAPTER_ARTICLES } from "./wiki-chapters";

export type WikiTrack = "cpp" | "python";
export type WikiStatus = "draft" | "published";

export interface WikiCategory {
  id: string;
  track: WikiTrack;
  titleVi: string;
  order: number;
}

export interface WikiReference {
  label: string;
  url: string;
  kind: "docs" | "article" | "video" | "book" | "source";
  noteVi?: string;
}

export interface WikiImplementation {
  language: "cpp" | "python";
  titleVi: string;
  code: string;
  noteVi?: string;
}

export interface WikiWorkedExample {
  titleVi: string;
  inputVi: string;
  outputVi: string;
  explanationVi: string;
}

export interface WikiTrace {
  titleVi: string;
  steps: readonly string[];
  conclusionVi: string;
}

export interface WikiVisualization {
  titleVi: string;
  kind: "ascii" | "table" | "mermaid" | "image";
  content: string;
  captionVi?: string;
}

export interface WikiArticle {
  id: string;
  slug: string;
  track: WikiTrack;
  titleVi: string;
  summaryVi: string;
  categoryId: string;
  chapterVi?: string;
  chapterOrder?: number;
  tags: readonly string[];
  difficulty: "beginner" | "intermediate" | "advanced";
  prerequisites: readonly string[]; // article ids
  relatedArticleIds: readonly string[];
  lessonIds: readonly string[];
  problemIds: readonly string[]; // external problem ids (metadata links), not statements
  theoryVi: string;
  mathVi: string;
  examples: readonly WikiWorkedExample[];
  traces: readonly WikiTrace[];
  visualizations: readonly WikiVisualization[];
  complexityVi: string;
  correctnessVi: string;
  implementations: readonly WikiImplementation[];
  edgeCasesVi: string;
  commonMistakesVi: string;
  optimizationsVi: string;
  applicationsVi: string;
  sourceMarkdown?: string;
  references: readonly WikiReference[];
  status: WikiStatus;
  version: number;
  createdAt: string;
  updatedAt: string;
  authorVi: string;
  provenanceVi: string;
}

export interface WikiRevision {
  id: string;
  articleId: string;
  version: number;
  createdAt: string;
  authorVi: string;
  noteVi: string;
  snapshot: WikiArticle;
}

export interface WikiReadingState {
  articleId: string;
  readPercent: number;
  lastOpenedAt: string;
  bookmarked: boolean;
}

export interface WikiStore {
  articles: WikiArticle[];
  revisions: WikiRevision[];
  reading: WikiReadingState[];
}

export const WIKI_CATEGORIES: readonly WikiCategory[] = [
  { id: "cpp-fundamentals", track: "cpp", titleVi: "Nền tảng", order: 1 },
  { id: "cpp-syntax", track: "cpp", titleVi: "Cú pháp C++", order: 2 },
  { id: "cpp-stl", track: "cpp", titleVi: "STL", order: 3 },
  { id: "cpp-complexity", track: "cpp", titleVi: "Độ phức tạp", order: 4 },
  { id: "cpp-math", track: "cpp", titleVi: "Toán học", order: 5 },
  { id: "cpp-basic-algorithms", track: "cpp", titleVi: "Thuật toán cơ bản", order: 6 },
  { id: "cpp-greedy", track: "cpp", titleVi: "Tham lam", order: 7 },
  { id: "cpp-recursion", track: "cpp", titleVi: "Đệ quy", order: 8 },
  { id: "cpp-backtracking", track: "cpp", titleVi: "Quay lui", order: 9 },
  { id: "cpp-dp", track: "cpp", titleVi: "Quy hoạch động", order: 10 },
  { id: "cpp-data-structures", track: "cpp", titleVi: "Cấu trúc dữ liệu", order: 11 },
  { id: "cpp-graph", track: "cpp", titleVi: "Đồ thị", order: 12 },
  { id: "cpp-tree", track: "cpp", titleVi: "Cây", order: 13 },
  { id: "cpp-string", track: "cpp", titleVi: "Xử lý chuỗi", order: 14 },
  { id: "cpp-advanced", track: "cpp", titleVi: "Nâng cao", order: 15 },
  { id: "py-fundamentals", track: "python", titleVi: "Nền tảng Python", order: 1 },
  { id: "py-data-types", track: "python", titleVi: "Kiểu dữ liệu", order: 2 },
  { id: "py-functions", track: "python", titleVi: "Hàm", order: 3 },
  { id: "py-modules", track: "python", titleVi: "Module", order: 4 },
  { id: "py-oop", track: "python", titleVi: "OOP", order: 5 },
  { id: "py-collections", track: "python", titleVi: "Collections", order: 6 },
  { id: "py-iterators", track: "python", titleVi: "Iterators", order: 7 },
  { id: "py-generators", track: "python", titleVi: "Generators", order: 8 },
  { id: "py-exceptions", track: "python", titleVi: "Ngoại lệ", order: 9 },
  { id: "py-files", track: "python", titleVi: "Xử lý file", order: 10 },
  { id: "py-numpy", track: "python", titleVi: "NumPy", order: 11 },
  { id: "py-data-processing", track: "python", titleVi: "Xử lý dữ liệu", order: 12 },
  { id: "py-ai-foundations", track: "python", titleVi: "Nền tảng AI", order: 13 },
  { id: "py-encyclopedia", track: "python", titleVi: "Bách khoa Python", order: 14 },
];

export function getWikiCategory(id: string): WikiCategory | undefined {
  return WIKI_CATEGORIES.find((c) => c.id === id);
}

export function wikiCategoriesForTrack(track: WikiTrack): WikiCategory[] {
  return WIKI_CATEGORIES.filter((c) => c.track === track)
    .slice()
    .sort((a, b) => a.order - b.order);
}

export function slugifyWiki(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

function makeArticle(
  partial: Omit<
    WikiArticle,
    | "createdAt"
    | "updatedAt"
    | "version"
    | "status"
    | "authorVi"
    | "provenanceVi"
    | "traces"
    | "visualizations"
  > & {
    status?: WikiStatus;
    version?: number;
    createdAt?: string;
    updatedAt?: string;
    authorVi?: string;
    provenanceVi?: string;
  },
): WikiArticle {
  const createdAt = partial.createdAt ?? "2026-12-14T00:00:00.000Z";
  return {
    ...partial,
    status: partial.status ?? "published",
    version: partial.version ?? 1,
    createdAt,
    updatedAt: partial.updatedAt ?? createdAt,
    traces: [],
    visualizations: [],
    authorVi: partial.authorVi ?? "Zeta Wiki Team",
    provenanceVi:
      partial.provenanceVi ??
      "Nội dung gốc do Zeta biên soạn bằng tiếng Việt. Chỉ lưu metadata/link cho tài liệu ngoài; không sao chép đề bài/editorial.",
  };
}

function hasLesson(id: string): string | undefined {
  return CURRICULUM.lessons.some((l) => l.id === id) ? id : undefined;
}
const L = (id: string): string[] => {
  const v = hasLesson(id);
  return v ? [v] : [];
};

const SEED_ARTICLES: readonly WikiArticle[] = [
  makeArticle({
    id: "wiki-cpp-complexity",
    slug: "do-phuc-tap-thuat-toan",
    track: "cpp",
    titleVi: "Độ phức tạp thuật toán (Big-O)",
    summaryVi:
      "Cách ước lượng thời gian/bộ nhớ của thuật toán bằng ký hiệu tiệm cận để dự đoán chương trình có chạy kịp giới hạn hay không.",
    categoryId: "cpp-complexity",
    chapterVi: "Chương 1 · Độ phức tạp Big-O",
    chapterOrder: 1,
    tags: ["big-o", "complexity", "analysis"],
    difficulty: "beginner",
    prerequisites: [],
    relatedArticleIds: ["wiki-cpp-prefix-sum", "wiki-cpp-binary-search"],
    lessonIds: L("complexity"),
    problemIds: ["cses:1068", "cses:1083"],
    theoryVi:
      "Độ phức tạp thuật toán mô tả cách tài nguyên (thời gian, bộ nhớ) tăng theo kích thước đầu vào n. Thay vì đo giây chính xác (phụ thuộc máy), ta đếm bậc tăng. Big-O cho cận trên tiệm cận: f(n)=O(g(n)) nghĩa là tồn tại hằng số c,n0 sao cho f(n) <= c*g(n) với mọi n>=n0. Trong thi đấu, quy ước thực dụng: ~10^7-10^8 phép toán đơn giản/giây. Vì vậy với n<=10^5, thuật toán O(n log n) thường an toàn, còn O(n^2) sẽ quá giới hạn.",
    mathVi:
      "Định nghĩa: f(n)=O(g(n)) ⇔ ∃c>0,n0: ∀n>=n0, f(n) <= c*g(n). Ví dụ: 3n^2 + 5n + 2 = O(n^2). Quy tắc: bỏ hằng số, giữ hạng tử bậc cao nhất. O(log n) < O(n) < O(n log n) < O(n^2) < O(2^n). Tổng vòng lặp lồng kề nhau nhân bậc; lồng tuần tự lấy max.",
    examples: [
      {
        titleVi: "Đếm vòng lặp",
        inputVi: "n = 10^5",
        outputVi: "O(n) ~ 10^5 phép, an toàn",
        explanationVi: "Một vòng for từ 1 đến n thực hiện n lần, mỗi lần O(1) => tổng O(n).",
      },
      {
        titleVi: "Hai vòng lồng",
        inputVi: "n = 10^3",
        outputVi: "O(n^2) ~ 10^6 phép, an toàn",
        explanationVi:
          "Vòng ngoài n lần, vòng trong n lần => n*n. Nhưng nếu n=10^5 thì 10^10 sẽ TLE.",
      },
    ],
    complexityVi:
      "Bản thân việc phân tích là thao tác tư duy; khi áp dụng: duyệt mảng O(n), sắp xếp O(n log n), nhị phân O(log n).",
    correctnessVi:
      "Phân tích Big-O đúng khi ta đếm được số lần thao tác trội theo n và chứng minh các thao tác còn lại bị chặn bởi hằng số. Kiểm tra bằng cách thay n lớn để xác nhận bậc tăng.",
    implementations: [
      {
        language: "cpp",
        titleVi: "Minh họa O(n) và O(n^2)",
        code: '#include <bits/stdc++.h>\nusing namespace std;\nint main(){\n  int n; if(!(cin>>n)) return 0;\n  long long sum=0; // O(n)\n  for(int i=1;i<=n;i++) sum+=i;\n  long long pairs=0; // O(n^2) - chi dung khi n nho\n  for(int i=0;i<n;i++) for(int j=i+1;j<n;j++) pairs++;\n  cout<<sum<<" "<<pairs;\n}\n',
        noteVi: "Chỉ chạy phần O(n^2) khi n đủ nhỏ.",
      },
      {
        language: "python",
        titleVi: "Minh họa O(n)",
        code: "n = int(input())\ns = 0\nfor i in range(1, n+1):\n    s += i\nprint(s)\n",
      },
    ],
    edgeCasesVi:
      "Hằng số lớn có thể làm O(n log n) chậm hơn O(n^2) với n nhỏ. Bộ nhớ cũng là giới hạn (mảng 10^7 int ~ 40MB).",
    commonMistakesVi:
      "Nhầm O(log n) cơ số (thực ra chỉ khác hằng số). Quên chi phí của hàm STL (sort là O(n log n), find trên vector là O(n)).",
    optimizationsVi:
      "Giảm bậc bằng cấu trúc dữ liệu phù hợp (set/map, heap), tiền xử lý, chia căn, hoặc hai con trỏ.",
    applicationsVi:
      "Ước lượng pass/fail trước khi code; chọn thuật toán theo n, q, giới hạn bộ nhớ.",
    references: [
      {
        label: "CP-Algorithms: Complexity",
        url: "https://cp-algorithms.com/",
        kind: "article",
        noteVi: "Tham khảo khái niệm; đọc tại nguồn gốc.",
      },
      {
        label: "USACO Guide - Time Complexity",
        url: "https://usaco.guide/bronze/time-comp",
        kind: "article",
        noteVi: "Tham khảo thực dụng cho thi đấu.",
      },
    ],
  }),
  makeArticle({
    id: "wiki-cpp-prefix-sum",
    slug: "mang-cong-don-prefix-sum",
    track: "cpp",
    titleVi: "Mảng cộng dồn (Prefix Sum)",
    summaryVi: "Tiền xử lý tổng tích lũy để trả lời truy vấn tổng đoạn [l, r] trong O(1).",
    categoryId: "cpp-basic-algorithms",
    chapterVi: "Chương 2 · Mảng cộng dồn",
    chapterOrder: 2,
    tags: ["prefix-sum", "array", "range-query"],
    difficulty: "beginner",
    prerequisites: ["wiki-cpp-complexity"],
    relatedArticleIds: ["wiki-cpp-binary-search"],
    lessonIds: L("prefix-sum"),
    problemIds: ["cses:1646", "cses:1661"],
    theoryVi:
      "Prefix Sum xây mảng S trong đó S[0]=0, S[i]=a1+...+ai. Khi đó tổng đoạn [l,r] là S[r]-S[l-1]. Ta trả lời mỗi truy vấn O(1) sau O(n) tiền xử lý. Kỹ thuật này là nền tảng cho difference array, đếm tần suất, và nhiều bài quy hoạch động.",
    mathVi:
      "Định nghĩa: S[0]=0, S[i]=S[i-1]+a_i. Suy ra: \\sum_{k=l}^{r} a_k = S[r]-S[l-1]. Chứng minh bằng quy nạp: S[r] chứa a1..ar, S[l-1] chứa a1..a(l-1), hiệu cho đúng a_l..a_r.",
    examples: [
      {
        titleVi: "Tổng đoạn",
        inputVi: "a=[2,1,3,4], truy vấn (1,3)",
        outputVi: "6",
        explanationVi:
          "S=[0,2,3,6,10]. Trả lời 1-based (2,4): S[4]-S[1]=10-2=8; (1,3): S[3]-S[0]=6.",
      },
    ],
    complexityVi: "Tiền xử lý O(n) thời gian và O(n) bộ nhớ. Mỗi truy vấn O(1).",
    correctnessVi:
      "Bất biến: sau vòng i, S[i] đúng bằng tổng i phần tử đầu. Hiệu S[r]-S[l-1] khử đúng tiền tố chung.",
    implementations: [
      {
        language: "cpp",
        titleVi: "Prefix sum 1-based",
        code: "#include <bits/stdc++.h>\nusing namespace std;\nint main(){\n  ios::sync_with_stdio(false); cin.tie(NULL);\n  int n,q; cin>>n>>q; vector<long long>a(n+1),s(n+1,0);\n  for(int i=1;i<=n;i++){cin>>a[i]; s[i]=s[i-1]+a[i];}\n  while(q--){int l,r; cin>>l>>r; cout<<s[r]-s[l-1]<<'\\n';}\n}\n",
      },
      {
        language: "python",
        titleVi: "Prefix sum",
        code: "import sys\nit = iter(sys.stdin.read().strip().split())\nn,q = int(next(it)), int(next(it))\na = [0]*(n+1)\ns = [0]*(n+1)\nfor i in range(1,n+1):\n    a[i]=int(next(it)); s[i]=s[i-1]+a[i]\nout=[]\nfor _ in range(q):\n    l=int(next(it)); r=int(next(it)); out.append(str(s[r]-s[l-1]))\nprint('\\n'.join(out))\n",
      },
    ],
    edgeCasesVi: "Dùng 64-bit cho tổng (long long). Cẩn thận l=1. Mảng rỗng/truy vấn biên.",
    commonMistakesVi: "Nhầm chỉ số 0-based/1-based. Quên S[0]=0 gây lẻ khi l=1.",
    optimizationsVi:
      "Difference array cho cập nhật đoạn + truy vấn điểm. Prefix sum 2D cho ma trận.",
    applicationsVi:
      "Tổng đoạn tĩnh, đếm số phần tử thỏa điều kiện trong đoạn, nền tảng cho sliding window.",
    references: [
      {
        label: "CSES - Static Range Sum Queries",
        url: "https://cses.fi/problemset/task/1646",
        kind: "source",
        noteVi: "Bài luyện tập (chỉ link, không sao chép đề).",
      },
    ],
  }),
  makeArticle({
    id: "wiki-cpp-binary-search",
    slug: "tim-kiem-nhi-phan",
    track: "cpp",
    titleVi: "Tìm kiếm nhị phân",
    summaryVi: "Thuật toán chia đôi không gian tìm kiếm trên miền có tính đơn điệu, chạy O(log n).",
    categoryId: "cpp-basic-algorithms",
    chapterVi: "Chương 3 · Tìm kiếm nhị phân",
    chapterOrder: 3,
    tags: ["binary-search", "monotonic"],
    difficulty: "beginner",
    prerequisites: ["wiki-cpp-complexity"],
    relatedArticleIds: ["wiki-cpp-prefix-sum"],
    lessonIds: L("binary-search"),
    problemIds: ["cses:1621", "cses:1085"],
    theoryVi:
      "Tìm kiếm nhị phân áp dụng khi dãy đã sắp xếp hoặc khi hàm điều kiện có tính đơn điệu (false...false,true...true). Mỗi bước loại bỏ một nửa không gian. Ta duy trì bất biến: đáp án (nếu có) nằm trong [lo, hi].",
    mathVi:
      "Sau k bước, kích thước khoảng còn lại <= n/2^k. Dừng khi n/2^k <= 1 => k >= log2(n). Vì vậy độ phức tạp O(log n).",
    examples: [
      {
        titleVi: "Tìm x trong mảng",
        inputVi: "a=[1,3,5,7,9], x=7",
        outputVi: "index 3 (0-based)",
        explanationVi: "mid=2 -> a[2]=5 < 7 nên lo=3; mid=3 -> a[3]=7 == x.",
      },
    ],
    complexityVi: "O(log n) thời gian, O(1) bộ nhớ (bản lặp).",
    correctnessVi:
      "Bất biến: nếu x tồn tại thì nằm trong [lo,hi]. Mỗi bước thu hẹp khoảng và không bỏ sót phần tử chứa đáp án vì tính đơn điệu được kiểm chứng.",
    implementations: [
      {
        language: "cpp",
        titleVi: "Binary search chuẩn",
        code: "#include <bits/stdc++.h>\nusing namespace std;\nint main(){\n  int n,x; cin>>n>>x; vector<int>a(n); for(int&i:a) cin>>i;\n  int lo=0,hi=n-1,ans=-1;\n  while(lo<=hi){int mid=lo+(hi-lo)/2; if(a[mid]==x){ans=mid;break;} if(a[mid]<x) lo=mid+1; else hi=mid-1;}\n  cout<<ans;\n}\n",
      },
      {
        language: "python",
        titleVi: "bisect",
        code: "import bisect\nn,x = map(int,input().split())\na = list(map(int,input().split()))\ni = bisect.bisect_left(a,x)\nprint(i if i<n and a[i]==x else -1)\n",
      },
    ],
    edgeCasesVi:
      "Mảng rỗng, phần tử trùng, x nhỏ hơn/lớn hơn mọi phần tử, tràn khi tính (lo+hi)/2 (dùng lo+(hi-lo)/2).",
    commonMistakesVi:
      "Vòng lặp vô hạn do cập nhật lo/hi sai. Dùng nhị phân khi không có tính đơn điệu.",
    optimizationsVi: "Binary search trên đáp án (parametric search) cho bài tối ưu hóa.",
    applicationsVi: "Tìm phần tử, lower/upper bound, tối thiểu hóa giá trị lớn nhất (minimax).",
    references: [
      {
        label: "cppreference: std::lower_bound",
        url: "https://en.cppreference.com/w/cpp/algorithm/lower_bound",
        kind: "docs",
        noteVi: "Tài liệu tham khảo API.",
      },
    ],
  }),
  makeArticle({
    id: "wiki-cpp-stl-vector",
    slug: "stl-vector",
    track: "cpp",
    titleVi: "std::vector trong C++",
    summaryVi: "Mảng động liên tiếp trong bộ nhớ, nền tảng của hầu hết bài tập C++.",
    categoryId: "cpp-stl",
    chapterVi: "Chương 1 · std::vector",
    chapterOrder: 1,
    tags: ["stl", "vector", "container"],
    difficulty: "beginner",
    prerequisites: ["wiki-cpp-complexity"],
    relatedArticleIds: ["wiki-cpp-prefix-sum"],
    lessonIds: L("sorting"),
    problemIds: ["cses:1068"],
    theoryVi:
      "std::vector là mảng động kích thước thay đổi được, lưu phần tử liên tiếp. Truy cập ngẫu nhiên O(1). push_back trung bình O(1) (amortized) nhờ chiến lược nhân đôi dung lượng. Khi cần mảng có kích thước biết trước, dùng vector(n, value).",
    mathVi:
      "Phân tích amortized: khi đầy, vector cấp phát mảng mới gấp đôi và copy n phần tử. Tổng copy cho n lần push_back là n + n/2 + ... < 2n => trung bình O(1) mỗi lần.",
    examples: [
      {
        titleVi: "Đọc n số",
        inputVi: "5\\n1 2 3 4 5",
        outputVi: "15",
        explanationVi: "Lưu vào vector và cộng dồn.",
      },
    ],
    complexityVi: "Truy cập O(1), push_back amortized O(1), chèn/xóa giữa O(n), duyệt O(n).",
    correctnessVi:
      "Vector duy trì bất biến: size() phần tử đầu là hợp lệ, bộ nhớ liên tiếp cho phép tương thích con trỏ/iterator ngẫu nhiên.",
    implementations: [
      {
        language: "cpp",
        titleVi: "Vector cơ bản",
        code: "#include <bits/stdc++.h>\nusing namespace std;\nint main(){\n  int n; cin>>n; vector<int>a(n);\n  for(int &x:a) cin>>x;\n  long long s=accumulate(a.begin(),a.end(),0LL);\n  cout<<s;\n}\n",
      },
    ],
    edgeCasesVi:
      "Truy cập ngoài biên gây undefined behavior (dùng at() để kiểm tra khi debug). reserve() để tránh realloc khi biết trước số phần tử.",
    commonMistakesVi:
      "Nhầm size() là int (nên ép kiểu khi so sánh với số âm). Dùng push_back trong vòng lặp mà quên reserve khi n rất lớn.",
    optimizationsVi: "reserve(n), shrink_to_fit() khi cần, tránh copy bằng tham chiếu.",
    applicationsVi: "Lưu đồ thị kề, mảng đầu vào, danh sách kết quả, stack đơn giản.",
    references: [
      {
        label: "cppreference: std::vector",
        url: "https://en.cppreference.com/w/cpp/container/vector",
        kind: "docs",
        noteVi: "Tài liệu gốc.",
      },
    ],
  }),
  makeArticle({
    id: "wiki-py-fundamentals",
    slug: "python-co-ban",
    track: "python",
    titleVi: "Nền tảng Python cho người mới",
    summaryVi: "Cú pháp tối thiểu: biến, kiểu dữ liệu, nhập/xuất, điều kiện, vòng lặp.",
    categoryId: "py-fundamentals",
    chapterVi: "Chương 2 · Cú pháp và nhập xuất",
    chapterOrder: 2,
    tags: ["python", "basics", "syntax"],
    difficulty: "beginner",
    prerequisites: [],
    relatedArticleIds: ["wiki-py-functions", "wiki-py-collections"],
    lessonIds: L("py-intro"),
    problemIds: [],
    theoryVi:
      "Python là ngôn ngữ thông dịch, cú pháp rõ ràng, dùng thụt lề để xác định khối lệnh. Một chương trình Python chạy từ trên xuống dưới. Biến không cần khai báo kiểu tĩnh; kiểu gắn với giá trị. Các kiểu cơ bản: int, float, str, bool, list, dict.",
    mathVi:
      "Không có công thức đặc thù; cần nắm thứ tự ưu tiên toán tử: lũy thừa > nhân/chia > cộng/trừ > so sánh > logic.",
    examples: [
      {
        titleVi: "Tổng hai số",
        inputVi: "3 5",
        outputVi: "8",
        explanationVi: "Đọc dòng, tách số bằng split(), ép kiểu int, cộng và in.",
      },
    ],
    complexityVi: "Các phép toán cơ bản O(1); vòng lặp phụ thuộc số lần lặp.",
    correctnessVi:
      "Chương trình đúng khi xử lý đúng kiểu dữ liệu và mọi nhánh điều kiện. Kiểm tra với đầu vào biên (0, số âm, chuỗi rỗng).",
    implementations: [
      {
        language: "python",
        titleVi: "Nhập xuất cơ bản",
        code: "a, b = map(int, input().split())\nprint(a + b)\n",
      },
    ],
    edgeCasesVi:
      "Dữ liệu nhập có nhiều dòng; cần dùng sys.stdin cho input lớn. Ép kiểu sai gây ValueError.",
    commonMistakesVi:
      "Nhầm '/' (float) với '//' (chia nguyên). Quên thụt lề. So sánh chuỗi với số.",
    optimizationsVi: "Dùng sys.stdin/sys.stdout cho I/O lớn. Dùng list comprehension khi phù hợp.",
    applicationsVi: "Script tự động, xử lý dữ liệu, prototype thuật toán, nền tảng cho AI/data.",
    references: [
      {
        label: "Python Tutorial",
        url: "https://docs.python.org/3/tutorial/",
        kind: "docs",
        noteVi: "Tài liệu chính thức.",
      },
    ],
  }),
  makeArticle({
    id: "wiki-py-functions",
    slug: "python-ham",
    track: "python",
    titleVi: "Hàm trong Python",
    summaryVi: "Đóng gói logic thành đơn vị tái sử dụng với def, tham số, giá trị trả về.",
    categoryId: "py-functions",
    chapterVi: "Chương 1 · Hàm và return",
    chapterOrder: 1,
    tags: ["python", "function", "def"],
    difficulty: "beginner",
    prerequisites: ["wiki-py-fundamentals"],
    relatedArticleIds: ["wiki-py-collections"],
    lessonIds: L("py-functions"),
    problemIds: [],
    theoryVi:
      "Hàm (def) gom một đoạn logic có tên. Tham số nhận đầu vào; return trả kết quả. Python hỗ trợ tham số mặc định, keyword arguments, *args/**kwargs. Hàm giúp tách bài toán lớn thành phần nhỏ dễ kiểm thử.",
    mathVi:
      "Hàm trong lập trình tương ứng với ánh xạ f: X -> Y; với cùng đầu vào thuần túy (pure function) cho cùng đầu ra.",
    examples: [
      {
        titleVi: "Hàm giai thừa",
        inputVi: "5",
        outputVi: "120",
        explanationVi: "Gọi factorial(5) trả về 5*4*3*2*1.",
      },
    ],
    complexityVi: "Phụ thuộc thân hàm; gọi hàm có overhead O(1).",
    correctnessVi: "Kiểm tra bằng bộ test nhỏ: biên, giá trị điển hình, giá trị âm/không hợp lệ.",
    implementations: [
      {
        language: "python",
        titleVi: "Hàm thuần túy",
        code: "def factorial(n: int) -> int:\n    res = 1\n    for i in range(2, n+1):\n        res *= i\n    return res\n\nprint(factorial(int(input())))\n",
      },
    ],
    edgeCasesVi: "n=0 trả về 1. Đệ quy sâu có thể chạm giới hạn recursion limit.",
    commonMistakesVi: "Quên return (trả về None). Dùng mutable default argument (def f(a=[])).",
    optimizationsVi:
      "Tách hàm thuần túy để test. Dùng functools.lru_cache cho đệ quy có chồng lặp.",
    applicationsVi: "Tổ chức code, tái sử dụng, kiểm thử đơn vị.",
    references: [
      {
        label: "Python Tutorial - Defining Functions",
        url: "https://docs.python.org/3/tutorial/controlflow.html#defining-functions",
        kind: "docs",
        noteVi: "Tài liệu chính thức.",
      },
    ],
  }),
  makeArticle({
    id: "wiki-py-collections",
    slug: "python-collections",
    track: "python",
    titleVi: "Collections trong Python",
    summaryVi: "Các cấu trúc dữ liệu tích hợp: list, tuple, dict, set và khi nào dùng loại nào.",
    categoryId: "py-collections",
    chapterVi: "Chương 4 · Collections tổng hợp",
    chapterOrder: 4,
    tags: ["python", "list", "dict", "set", "tuple"],
    difficulty: "beginner",
    prerequisites: ["wiki-py-fundamentals"],
    relatedArticleIds: ["wiki-py-functions"],
    lessonIds: L("py-lists"),
    problemIds: [],
    theoryVi:
      "Python cung cấp 4 cấu trúc cốt lõi: list (mảng động, có thứ tự, thay đổi được), tuple (có thứ tự, bất biến), dict (ánh xạ key->value, tra cứu trung bình O(1)), set (tập hợp không trùng, tra cứu O(1)). Chọn đúng cấu trúc quyết định độ đơn giản và hiệu năng.",
    mathVi:
      "dict/set dựa trên bảng băm: kỳ vọng O(1) cho tra cứu/chèn/xóa. list tra cứu theo chỉ số O(1) nhưng tìm kiếm giá trị O(n).",
    examples: [
      {
        titleVi: "Đếm tần suất",
        inputVi: "1 2 1 3 2 1",
        outputVi: "1->3, 2->2, 3->1",
        explanationVi: "Dùng dict để đếm số lần xuất hiện.",
      },
    ],
    complexityVi:
      "list append O(1) amortized; dict/set lookup O(1) trung bình; list membership O(n).",
    correctnessVi:
      "Key của dict/set phải hashable (bất biến). Thứ tự dict giữ thứ tự chèn (Python 3.7+).",
    implementations: [
      {
        language: "python",
        titleVi: "Đếm tần suất bằng dict",
        code: "from collections import Counter\nnums = list(map(int, input().split()))\nc = Counter(nums)\nfor k in sorted(c):\n    print(k, c[k])\n",
      },
    ],
    edgeCasesVi: "Key không tồn tại gây KeyError (dùng get/defaultdict). set không giữ thứ tự.",
    commonMistakesVi:
      "Dùng list để kiểm tra membership trên dữ liệu lớn (O(n)) thay vì set (O(1)). Sửa list trong khi đang duyệt.",
    optimizationsVi: "collections.Counter, defaultdict, deque cho hàng đợi.",
    applicationsVi: "Đếm, gom nhóm, loại trùng, đồ thị kề, cache.",
    references: [
      {
        label: "Python Docs - Data Structures",
        url: "https://docs.python.org/3/tutorial/datastructures.html",
        kind: "docs",
        noteVi: "Tài liệu chính thức.",
      },
    ],
  }),
];

const PYTHON_ENCYCLOPEDIA_SUMMARIES: readonly {
  summary: string;
  reference: string;
  difficulty: WikiArticle["difficulty"];
}[] = [
  {
    summary: "Giới thiệu tài liệu và mục lục tổng quát của bách khoa Python 3.",
    reference: "https://docs.python.org/3/",
    difficulty: "beginner",
  },
  {
    summary: "Giải thích cách CPython chuyển mã nguồn thành bytecode và thực thi chương trình.",
    reference: "https://docs.python.org/3/tutorial/interpreter.html",
    difficulty: "beginner",
  },
  {
    summary: "Trình bày đối tượng, tham chiếu, kiểu bất biến và khả biến trong Python.",
    reference: "https://docs.python.org/3/reference/datamodel.html",
    difficulty: "beginner",
  },
  {
    summary: "Tra cứu số nguyên, số thực, số phức và các lưu ý về độ chính xác.",
    reference: "https://docs.python.org/3/library/stdtypes.html#numeric-types-int-float-complex",
    difficulty: "beginner",
  },
  {
    summary: "Tổng hợp toán tử, thứ tự ưu tiên và cách biểu thức được đánh giá.",
    reference: "https://docs.python.org/3/reference/expressions.html",
    difficulty: "beginner",
  },
  {
    summary: "Giải thích chuỗi Unicode, thao tác văn bản và các phương thức thường dùng.",
    reference: "https://docs.python.org/3/library/stdtypes.html#text-sequence-type-str",
    difficulty: "beginner",
  },
  {
    summary: "Trình bày list như mảng động, các thao tác phổ biến và chi phí của chúng.",
    reference: "https://docs.python.org/3/library/stdtypes.html#lists",
    difficulty: "beginner",
  },
  {
    summary: "Giải thích tuple, tính bất biến, unpacking và các trường hợp sử dụng.",
    reference: "https://docs.python.org/3/library/stdtypes.html#tuples",
    difficulty: "intermediate",
  },
  {
    summary: "Trình bày set, phép toán tập hợp và cách dùng để tra cứu hoặc loại trùng.",
    reference: "https://docs.python.org/3/library/stdtypes.html#set-types-set-frozenset",
    difficulty: "intermediate",
  },
  {
    summary: "Giải thích dict, bảng băm, thao tác tra cứu và lựa chọn key phù hợp.",
    reference: "https://docs.python.org/3/library/stdtypes.html#mapping-types-dict",
    difficulty: "intermediate",
  },
  {
    summary: "Tổng hợp rẽ nhánh, vòng lặp và các công cụ duyệt dữ liệu trong Python.",
    reference: "https://docs.python.org/3/tutorial/controlflow.html",
    difficulty: "intermediate",
  },
];

function importPythonEncyclopedia(): WikiArticle[] {
  const lines = pythonEncyclopediaMarkdown.replace(/\r\n/g, "\n").split("\n");
  const parts = lines.flatMap((line, index) => (/^## PHẦN \d+\./.test(line) ? [{ index }] : []));
  const chapters = lines.flatMap((line, index) => {
    const match = /^### Chương (\d+)\.\s*(.+)$/.exec(line);
    return match ? [{ index, number: Number(match[1]), title: match[2] ?? "" }] : [];
  });
  if (parts.length === 0 || chapters.length !== 10) {
    throw new Error("Python encyclopedia source must contain both parts and all 10 chapters.");
  }

  const firstPart = parts[0]?.index ?? 0;
  const articles: WikiArticle[] = [
    makeArticle({
      id: "wiki-py-encyclopedia-intro",
      slug: "bach-khoa-python-gioi-thieu",
      track: "python",
      titleVi: "Bách khoa Python 3 · Giới thiệu và mục lục",
      summaryVi:
        "Phần giới thiệu, quy ước và mục lục tổng quát của tài liệu Python được nhập vào Wiki.",
      categoryId: "py-encyclopedia",
      chapterVi: "Giới thiệu và mục lục",
      chapterOrder: 0,
      tags: ["python", "bách khoa", "mục lục"],
      difficulty: "beginner",
      prerequisites: [],
      relatedArticleIds: [],
      lessonIds: [],
      problemIds: [],
      theoryVi: "Nội dung giới thiệu và mục lục được giữ nguyên trong phần tài liệu gốc bên dưới.",
      mathVi: "Tài liệu tham khảo, không có công thức riêng.",
      examples: [],
      complexityVi: "Không áp dụng.",
      correctnessVi: "Giữ nguyên nội dung nguồn do người dùng cung cấp.",
      implementations: [],
      edgeCasesVi: "Không áp dụng.",
      commonMistakesVi: "Không áp dụng.",
      optimizationsVi: "Không áp dụng.",
      applicationsVi: "Dùng để tra cứu cấu trúc và phạm vi của bách khoa Python.",
      sourceMarkdown: lines.slice(0, firstPart).join("\n").trim(),
      references: [
        { label: "Python 3 Documentation", url: "https://docs.python.org/3/", kind: "docs" },
      ],
      authorVi: "Nguồn do người dùng cung cấp",
      provenanceVi:
        "Nguồn: Python_Encyclopedia_Rewritten.docx do người dùng cung cấp; quyền sử dụng do người dùng xác nhận. Nội dung được chuyển sang Markdown UTF-8, không lược bỏ đoạn văn, bảng hoặc mã nguồn.",
    }),
  ];

  chapters.forEach((chapter, index) => {
    const summary = PYTHON_ENCYCLOPEDIA_SUMMARIES[chapter.number];
    if (!summary)
      throw new Error(`Missing Python encyclopedia metadata for chapter ${chapter.number}.`);
    const part = parts.filter((entry) => entry.index <= chapter.index).at(-1);
    const previousPart =
      index > 0
        ? parts.filter((entry) => entry.index <= (chapters[index - 1]?.index ?? -1)).at(-1)
        : undefined;
    const start = part && part !== previousPart ? part.index : chapter.index;
    const nextChapter = chapters[index + 1];
    const nextPart = nextChapter
      ? parts.filter((entry) => entry.index <= nextChapter.index).at(-1)
      : undefined;
    const end = nextChapter
      ? nextPart && nextPart !== part
        ? nextPart.index
        : nextChapter.index
      : lines.length;
    const chapterNumber = String(chapter.number).padStart(2, "0");
    const chapterTitle = `Chương ${chapter.number} · ${chapter.title}`;
    articles.push(
      makeArticle({
        id: `wiki-py-encyclopedia-chapter-${chapterNumber}`,
        slug: slugifyWiki(`bach-khoa-python-chuong-${chapterNumber}-${chapter.title}`),
        track: "python",
        titleVi: chapterTitle,
        summaryVi: summary.summary,
        categoryId: "py-encyclopedia",
        chapterVi: chapterTitle,
        chapterOrder: chapter.number,
        tags: ["python", "bách khoa", `chương-${chapter.number}`],
        difficulty: summary.difficulty,
        prerequisites: [],
        relatedArticleIds: [],
        lessonIds: [],
        problemIds: [],
        theoryVi: summary.summary,
        mathVi: "Xem phần tài liệu gốc bên dưới để biết nội dung chi tiết.",
        examples: [],
        complexityVi: "Phân tích theo từng chủ đề trong tài liệu gốc.",
        correctnessVi: "Giữ nguyên nội dung chương do người dùng cung cấp.",
        implementations: [],
        edgeCasesVi: "Các trường hợp biên được trình bày trong tài liệu gốc.",
        commonMistakesVi: "Các lỗi thường gặp được trình bày trong tài liệu gốc.",
        optimizationsVi: "Các lưu ý và biến thể được trình bày trong tài liệu gốc.",
        applicationsVi: "Xem ví dụ và ứng dụng trong tài liệu gốc.",
        sourceMarkdown: lines.slice(start, end).join("\n").trim(),
        references: [{ label: "Python 3 Documentation", url: summary.reference, kind: "docs" }],
        authorVi: "Nguồn do người dùng cung cấp",
        provenanceVi:
          "Nguồn: Python_Encyclopedia_Rewritten.docx do người dùng cung cấp; quyền sử dụng do người dùng xác nhận. Nội dung được chuyển sang Markdown UTF-8, không lược bỏ đoạn văn, bảng hoặc mã nguồn.",
      }),
    );
  });

  return articles;
}

export const PYTHON_ENCYCLOPEDIA_ARTICLES = importPythonEncyclopedia();

/**
 * Liên kết các chương theo thứ tự đã khai báo. Cạnh prerequisite luôn đi từ
 * chương trước sang chương sau nên đồ thị học tập không có chu trình.
 */
export function linkWikiChapters(articles: readonly WikiArticle[]): WikiArticle[] {
  const ids = new Set(articles.map((a) => a.id));
  const linked = new Map<string, WikiArticle>(articles.map((a) => [a.id, { ...a }]));

  /** Trả về true nếu `start` đã phụ thuộc (trực tiếp/gián tiếp) vào `target`. */
  const dependsOn = (start: string, target: string): boolean => {
    const seen = new Set<string>();
    const queue = [start];
    while (queue.length > 0) {
      const id = queue.shift() ?? "";
      if (id === target) return true;
      if (seen.has(id)) continue;
      seen.add(id);
      for (const dep of linked.get(id)?.prerequisites ?? []) {
        if (ids.has(dep)) queue.push(dep);
      }
    }
    return false;
  };

  for (const track of ["cpp", "python"] as const) {
    const categories = wikiCategoriesForTrack(track);
    let previousCategoryTail: string | undefined;
    for (const category of categories) {
      const chapters = articles
        .filter((a) => a.track === track && a.categoryId === category.id)
        .slice()
        .sort(
          (a, b) =>
            (a.chapterOrder ?? Number.MAX_SAFE_INTEGER) -
            (b.chapterOrder ?? Number.MAX_SAFE_INTEGER),
        );

      chapters.forEach((chapter, index) => {
        const current = linked.get(chapter.id);
        if (!current) return;
        const candidatePrereq = index > 0 ? chapters[index - 1]?.id : previousCategoryTail;
        const autoPrereq =
          candidatePrereq &&
          candidatePrereq !== current.id &&
          ids.has(candidatePrereq) &&
          !dependsOn(candidatePrereq, current.id)
            ? candidatePrereq
            : undefined;
        const autoRelated = index < chapters.length - 1 ? chapters[index + 1]?.id : undefined;
        current.prerequisites = [
          ...new Set([...current.prerequisites, ...(autoPrereq ? [autoPrereq] : [])]),
        ].filter((id) => id !== current.id && ids.has(id));
        current.relatedArticleIds = [
          ...new Set([...current.relatedArticleIds, ...(autoRelated ? [autoRelated] : [])]),
        ].filter((id) => id !== current.id && ids.has(id));
      });

      const tail = chapters[chapters.length - 1]?.id;
      if (tail) previousCategoryTail = tail;
    }
  }

  return articles.map((a) => linked.get(a.id) ?? a);
}

export const WIKI_ARTICLES: readonly WikiArticle[] = linkWikiChapters([
  ...SEED_ARTICLES,
  ...CHAPTER_ARTICLES,
  ...PYTHON_ENCYCLOPEDIA_ARTICLES,
]);
