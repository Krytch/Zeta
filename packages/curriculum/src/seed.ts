import type { CurriculumModule, DependencyEdge, Lesson, Problem } from "@platform/shared-types";

/** M1 seed: three complete lessons plus the verified prerequisite chain for Fenwick Tree. */
export const MODULES: readonly CurriculumModule[] = [
  {
    id: "part-a",
    part: "A",
    titleVi: "Nền tảng từ số 0",
    descriptionVi: "Tư duy logic, C++17, độ phức tạp, debug và đọc constraints.",
    lessonIds: ["cpp-io", "complexity"],
  },
  {
    id: "part-b",
    part: "B",
    titleVi: "Thuật toán cơ bản",
    descriptionVi: "Brute force, prefix sum, tìm kiếm nhị phân, two pointers, sliding window.",
    lessonIds: ["prefix-sum", "binary-search"],
  },
  {
    id: "part-d",
    part: "D",
    titleVi: "Cấu trúc dữ liệu",
    descriptionVi: "Từ mảng đến Fenwick Tree, Segment Tree và các cấu trúc nâng cao.",
    lessonIds: ["fenwick-tree"],
  },
];

export const LESSONS: readonly Lesson[] = [
  {
    id: "cpp-io",
    moduleId: "part-a",
    titleVi: "C++17 và nhập xuất hiệu quả",
    titleEn: "C++17 and fast I/O",
    kind: "foundation",
    level: "CORE",
    summaryVi: "Thiết lập C++17, kiểu dữ liệu, input/output, và lý do ios::sync_with_stdio(false).",
    prerequisites: [],
    steps: [
      {
        headingVi: "1. Định nghĩa và thuật ngữ",
        bodyVi:
          "C++17 là chuẩn ngôn ngữ dùng trong hầu hết kỳ thi CP. stdin/stdout là luồng byte; `cin/cout` là lớp tiện ích có đồng bộ với C stdio theo mặc định.",
      },
      {
        headingVi: "2. Bản chất toán học",
        bodyVi:
          "Mỗi phép đọc là chuyển đổi chuỗi ký tự sang số nguyên; chi phí tỉ lệ với số ký tự, không phải số máy tính. Vì vậy tổng chi phí I/O là O(tổng độ dài input).",
      },
      {
        headingVi: "3. Vấn đề thuật toán giải quyết",
        bodyVi:
          "Đọc n con số và tính tổng; n có thể tới 10^6, I/O chậm sẽ làm TLE dù thuật toán đúng.",
      },
      {
        headingVi: "4. Tại sao cần kỹ thuật này",
        bodyVi:
          "Tắt đồng bộ và liên kết cin với cout giúp giảm chi phí gọi hệ điều hành trên từng lần đọc/ghi.",
      },
      {
        headingVi: "5. Kiến thức tiên quyết",
        bodyVi: "Không có. Đây là bài đầu tiên của lộ trình.",
      },
      {
        headingVi: "6. Công thức và ký hiệu",
        bodyVi:
          "`ios::sync_with_stdio(false); cin.tie(nullptr);` — không có công thức toán học mới ở bài này.",
      },
      {
        headingVi: "7. Cách nhận diện bài",
        bodyVi: "Bài có input lớn, nhiều dòng, hoặc yêu cầu in nhiều kết quả.",
      },
      {
        headingVi: "8. Quá trình tự suy nghĩ",
        bodyVi:
          "Đọc đề → xác định kiểu dữ liệu (int hay long long) → chọn cách đọc → thử với input nhỏ → đo thời gian với input lớn.",
      },
      {
        headingVi: "9. Brute force và tối ưu",
        bodyVi:
          "Brute force: `for (i=0;i<n;i++) cin>>a[i];`. Tối ưu: thêm hai dòng tắt đồng bộ; không trộn `scanf` với `cin` sau khi đã tắt.",
      },
      {
        headingVi: "10. Pseudocode",
        bodyVi: "SET fast io\nREAD n\nsum ← 0\nFOR i ← 1..n: READ x; sum ← sum + x\nPRINT sum",
      },
      {
        headingVi: "11. Code C++17 hoàn chỉnh",
        bodyVi:
          "Xem tab Code trong IDE; giả định input gồm một số n rồi n số nguyên, n ≤ 10^6, |a_i| ≤ 10^9.",
      },
      {
        headingVi: "12. Giải thích code và STL",
        bodyVi:
          "`long long` tránh tràn khi n·a_i vượt 2·10^9. `ios::sync_with_stdio(false)` tắt đồng bộ; `cin.tie(nullptr)` bỏ flush tự động trước mỗi đọc.",
      },
      {
        headingVi: "13. Trace ví dụ nhỏ",
        bodyVi: "Input `3 1 2 3` → n=3, sum=0→1→3→6 → in `6`.",
      },
      {
        headingVi: "14. Chứng minh đúng đắn",
        bodyVi:
          "Bất biến: sau i vòng lặp, sum bằng tổng i phần tử đầu. Kết thúc i=n nên sum đúng tổng toàn mảng.",
      },
      {
        headingVi: "15. Độ phức tạp",
        bodyVi: "Thời gian O(n), bộ nhớ O(1) nếu cộng dồn trực tiếp.",
      },
      {
        headingVi: "16. Edge cases",
        bodyVi:
          "n=0, số âm, giá trị vượt int, input có nhiều dòng. Lỗi thường gặp: dùng `int` cho tổng.",
      },
      {
        headingVi: "17. Tối ưu và biến thể",
        bodyVi:
          "Dùng `getchar_unlocked` khi cần cực nhanh; với output lớn, xây `std::string` rồi in một lần.",
      },
      {
        headingVi: "18. Bài tập",
        bodyVi:
          "CSES Introductory Problems: Weird Algorithm, Missing Number, Repetitions (xem mục Links).",
      },
      {
        headingVi: "19. Checkpoint",
        bodyVi:
          "Giải thích được tại sao tràn số xảy ra và sửa code tổng 10^6 số each 10^9 chạy đúng.",
      },
    ],
    cpp17Code:
      "#include <bits/stdc++.h>\nusing namespace std;\n\nint main() {\n    ios::sync_with_stdio(false);\n    cin.tie(nullptr);\n\n    int n;\n    cin >> n;\n    long long sum = 0;\n    for (int i = 0; i < n; ++i) {\n        long long x;\n        cin >> x;\n        sum += x;\n    }\n    cout << sum << '\\n';\n    return 0;\n}\n",
    complexityVi: "O(n) thời gian, O(1) bộ nhớ.",
    checkpointVi: "Đổi `int sum` thành `long long sum` và giải thích lý do.",
    exercises: ["cses-intro"],
    references: ["https://cses.fi/problemset/", "https://cp-algorithms.com/"],
  },
  {
    id: "prefix-sum",
    moduleId: "part-b",
    titleVi: "Tổng tiền tố (Prefix Sum)",
    titleEn: "Prefix sums",
    kind: "algorithm",
    level: "CORE",
    summaryVi: "Biến đổi truy vấn tổng đoạn O(n) thành O(1) bằng mảng cộng dồn.",
    prerequisites: ["cpp-io"],
    steps: [
      {
        headingVi: "1. Định nghĩa",
        bodyVi:
          "Với mảng a[1..n], mảng tiền tố p[0]=0, p[i]=a[1]+...+a[i]. Tổng đoạn [l,r] là p[r]-p[l-1].",
      },
      {
        headingVi: "2. Bản chất toán học",
        bodyVi:
          "Tính chất cộng dồn: ∑_{i=l}^{r} a_i = ∑_{i=1}^{r} a_i − ∑_{i=1}^{l−1} a_i. Đây là đẳng thức, không phải mẹo lập trình.",
      },
      {
        headingVi: "3. Vấn đề giải quyết",
        bodyVi: "Có q truy vấn hỏi tổng đoạn trên mảng tĩnh (không cập nhật).",
      },
      {
        headingVi: "4. Tại sao cần",
        bodyVi:
          "Naive mỗi truy vấn O(n) → O(nq). Với n=q=10^5 là 10^10 phép, không thể chạy trong 1 giây.",
      },
      {
        headingVi: "5. Tiên quyết",
        bodyVi: "C++ I/O, mảng/vector, vòng lặp, kiểu long long.",
      },
      {
        headingVi: "6. Công thức",
        bodyVi:
          "p[0]=0; p[i]=p[i−1]+a[i]; sum(l,r)=p[r]−p[l−1]. Quy ước chỉ số 1-based giúp tránh l−1 = −1.",
      },
      {
        headingVi: "7. Nhận diện bài",
        bodyVi:
          "Từ khóa: 'tổng đoạn', 'tổng subarray', 'range sum', mảng không đổi, nhiều truy vấn.",
      },
      {
        headingVi: "8. Tự suy nghĩ",
        bodyVi:
          "Viết brute force trước. Nhận thấy các truy vấn lặp lại cùng một tiền tố; lưu kết quả trung gian để dùng lại.",
      },
      {
        headingVi: "9. Từ brute force sang tối ưu",
        bodyVi:
          "Brute: for i=l..r cộng. Nhận xét p[r] đã chứa mọi phần tử 1..r; trừ p[l−1] là xóa phần trước l.",
      },
      {
        headingVi: "10. Pseudocode",
        bodyVi:
          "READ n, q\np[0] ← 0\nFOR i ← 1..n: READ a; p[i] ← p[i−1] + a\nREPEAT q: READ l, r; PRINT p[r] − p[l−1]",
      },
      {
        headingVi: "11. Code C++17",
        bodyVi: "Xem tab Code. Giả định 1 ≤ l ≤ r ≤ n, n,q ≤ 2·10^5, |a_i| ≤ 10^9.",
      },
      {
        headingVi: "12. Giải thích STL",
        bodyVi:
          "`vector<long long> pref(n+1)` cấp phát n+1 phần tử để dùng chỉ số 1..n. `ios` tắt đồng bộ như bài trước.",
      },
      {
        headingVi: "13. Trace",
        bodyVi: "a=[2,4,1,3] → p=[0,2,6,7,10]; sum(2,4)=10−2=8 = 4+1+3.",
      },
      {
        headingVi: "14. Chứng minh",
        bodyVi:
          "Bằng induction trên i: p[i] đúng. Sau đó p[r]−p[l−1] triệt tiêu các số 1..l−1, còn lại đúng đoạn [l,r].",
      },
      {
        headingVi: "15. Độ phức tạp",
        bodyVi: "Tiền xử lý O(n), mỗi truy vấn O(1), bộ nhớ O(n).",
      },
      {
        headingVi: "16. Edge cases",
        bodyVi: "l=1 → p[l−1]=p[0]=0; l=r; tổng âm; tràn long long nếu n·a_i > 9·10^18.",
      },
      {
        headingVi: "17. Biến thể",
        bodyVi:
          "Prefix XOR (dùng phép XOR thay phép cộng), prefix max (không đảo được bằng phép trừ), difference array cho cập nhật đoạn.",
      },
      {
        headingVi: "18. Bài tập",
        bodyVi:
          "CSES Range Queries: Static Range Sum Queries, Sum of Two Values; VNOI Wiki mục Prefix Sum.",
      },
      {
        headingVi: "19. Checkpoint",
        bodyVi:
          "Giải thích tại sao prefix max không trả lời được truy vấn đoạn chỉ bằng hai giá trị.",
      },
    ],
    cpp17Code:
      "#include <bits/stdc++.h>\nusing namespace std;\n\nint main() {\n    ios::sync_with_stdio(false);\n    cin.tie(nullptr);\n\n    int n, q;\n    cin >> n >> q;\n    vector<long long> pref(n + 1, 0);\n    for (int i = 1; i <= n; ++i) {\n        long long x;\n        cin >> x;\n        pref[i] = pref[i - 1] + x;\n    }\n    while (q--) {\n        int l, r;\n        cin >> l >> r;\n        cout << pref[r] - pref[l - 1] << '\\n';\n    }\n    return 0;\n}\n",
    complexityVi: "O(n + q) tổng, O(1) mỗi truy vấn, O(n) bộ nhớ.",
    checkpointVi: "Thêm một truy vấn đếm số đoạn có tổng bằng K trong mảng không âm.",
    exercises: ["cses-range", "vnoi-prefix"],
    references: ["https://cses.fi/problemset/", "https://vnoi.info/wiki/algo/basic/prefix-sum.md"],
  },
  {
    id: "fenwick-tree",
    moduleId: "part-d",
    titleVi: "Fenwick Tree / Binary Indexed Tree",
    titleEn: "Fenwick tree",
    kind: "data-structure",
    level: "INTERMEDIATE",
    summaryVi: "Cập nhật điểm và tổng đoạn trong O(log n) nhờ lowbit(i) = i & -i.",
    prerequisites: ["prefix-sum"],
    steps: [
      {
        headingVi: "1. Định nghĩa",
        bodyVi:
          "Fenwick tree lưu mảng bit[i] chứa tổng của đoạn (i−lowbit(i)+1 .. i), với lowbit(i)=i&(−i).",
      },
      {
        headingVi: "2. Bản chất toán học",
        bodyVi:
          "Mọi số nguyên dương i có biểu diễn nhị phân; lowbit(i) là bit 1 thấp nhất. Cộng dồn các lowbit tạo thành phân rã [1..i] thành các đoạn rời nhau.",
      },
      {
        headingVi: "3. Vấn đề giải quyết",
        bodyVi:
          "Mảng có cập nhật điểm và truy vấn tổng tiền tố; prefix sum tĩnh không đáp ứng được.",
      },
      {
        headingVi: "4. Tại sao cần",
        bodyVi:
          "Cập nhật một phần tử trong prefix sum tĩnh đòi O(n); Fenwick giảm còn O(log n) cho cả hai thao tác.",
      },
      {
        headingVi: "5. Tiên quyết",
        bodyVi: "Prefix sum, biểu diễn nhị phân, bitwise AND, negated integer trong bù 2, vector.",
      },
      {
        headingVi: "6. Công thức",
        bodyVi:
          "add(i,v): while(i≤n){bit[i]+=v; i+=i&-i;} sum(i): s=0; while(i>0){s+=bit[i]; i-=i&-i;} range(l,r)=sum(r)−sum(l−1).",
      },
      {
        headingVi: "7. Nhận diện bài",
        bodyVi: "Cần tổng tiền tố động, cập nhật điểm, hoặc đếm phân phối tần suất trên chỉ số.",
      },
      {
        headingVi: "8. Tự suy nghĩ",
        bodyVi:
          "Từ prefix sum, hỏi: 'chỉ sửa được bao nhiêu ô khi a[i] đổi?' Nhận xét mỗi ô bit[j] phụ thuộc vào một đoạn chứa i; số đoạn đó là O(log n).",
      },
      {
        headingVi: "9. Brute force → tối ưu",
        bodyVi:
          "Brute: cập nhật xong rebuild p[1..n] O(n). Tối ưu: chỉ đi lên các chỉ số i += lowbit(i) để cập nhật đúng các đoạn chứa i.",
      },
      {
        headingVi: "10. Pseudocode",
        bodyVi:
          "BIT = array[0..n] zeros\nADD(i, v): WHILE i <= n: BIT[i] += v; i += i & -i\nSUM(i): s=0; WHILE i>0: s+=BIT[i]; i-=i&-i; RETURN s",
      },
      {
        headingVi: "11. Code C++17",
        bodyVi: "Xem tab Code. Giả định 1 ≤ i ≤ n, n ≤ 10^6, giá trị v ≤ 10^9, tổng cần long long.",
      },
      {
        headingVi: "12. Giải thích STL và bitwise",
        bodyVi:
          "`i & -i` với i=int dương trích bit thấp nhất; `-i` là bù 2. `vector<long long>` dùng 1-based index.",
      },
      {
        headingVi: "13. Trace",
        bodyVi:
          "n=8, add(3,5): bit[3]=5, i=4 → bit[4]=5, i=8 → bit[8]=5. sum(5)=bit[5]+bit[4]=0+5=5.",
      },
      {
        headingVi: "14. Chứng minh đúng đắn",
        bodyVi:
          "add(i,v) cộng v vào mọi bit[j] có đoạn chứa i; sum(k) cộng các đoạn phân rã [1..k] không chồng nhau, nên bằng tổng a[1..k].",
      },
      {
        headingVi: "15. Độ phức tạp",
        bodyVi:
          "Mỗi thao tác O(log n); xây ban đầu O(n log n) hoặc O(n) bằng cách cộng vào bit rồi lan; bộ nhớ O(n).",
      },
      {
        headingVi: "16. Edge cases",
        bodyVi:
          "i=0 → lowbit=0 gây lặp vô hạn, luôn dùng chỉ số 1-based; n không phải lũy thừa 2; tổng âm; tràn.",
      },
      {
        headingVi: "17. Biến thể",
        bodyVi:
          "Range update + point query dùng hai BIT; range update + range query; BIT tối thiểu tiền tố; 2D BIT; đếm inversion bằng coordinate compression.",
      },
      {
        headingVi: "18. Bài tập",
        bodyVi:
          "CSES Range Queries: Dynamic Range Sum Queries, Prefix Sum Queries; CSES Additional Problems: Static Range Sum Queries. USACO Guide mục Fenwick.",
      },
      {
        headingVi: "19. Checkpoint",
        bodyVi:
          "Cài đặt range update + range query bằng hai BIT và chứng minh công thức bằng ví dụ n=6.",
      },
    ],
    cpp17Code:
      "#include <bits/stdc++.h>\nusing namespace std;\n\nstruct Fenwick {\n    int n;\n    vector<long long> bit;\n    explicit Fenwick(int n_) : n(n_), bit(n_ + 1, 0) {}\n\n    void add(int i, long long v) {\n        for (; i <= n; i += i & -i) bit[i] += v;\n    }\n\n    long long sumPrefix(int i) const {\n        long long s = 0;\n        for (; i > 0; i -= i & -i) s += bit[i];\n        return s;\n    }\n\n    long long rangeSum(int l, int r) const {\n        return sumPrefix(r) - sumPrefix(l - 1);\n    }\n};\n\nint main() {\n    ios::sync_with_stdio(false);\n    cin.tie(nullptr);\n\n    int n, q;\n    cin >> n >> q;\n    Fenwick fw(n);\n    for (int i = 1; i <= n; ++i) {\n        long long x;\n        cin >> x;\n        fw.add(i, x);\n    }\n    while (q--) {\n        int type, a, b;\n        cin >> type >> a >> b;\n        if (type == 1) fw.add(a, b);\n        else cout << fw.rangeSum(a, b) << '\\n';\n    }\n    return 0;\n}\n",
    complexityVi: "add/sumPrefix/rangeSum đều O(log n); bộ nhớ O(n).",
    checkpointVi: "Giải thích tại sao `i += i & -i` không bao giờ bằng 0 với i>0.",
    exercises: ["cses-dynamic-range", "cp-algorithms-fenwick"],
    references: [
      "https://cp-algorithms.com/data_structures/fenwick.html",
      "https://cses.fi/problemset/",
      "https://usaco.guide/",
    ],
  },
];

/** Minimal but complete stubs for lessons listed as prerequisites in the roadmap. */
export const PLACEHOLDER_LESSON_IDS = [
  "complexity",
  "binary-search",
  "dsu",
  "segment-tree",
] as const;

export const DEPENDENCY_EDGES: readonly DependencyEdge[] = [
  { fromId: "cpp-io", toId: "prefix-sum", kind: "required" },
  { fromId: "prefix-sum", toId: "fenwick-tree", kind: "required" },
  {
    fromId: "binary-search",
    toId: "prefix-sum",
    kind: "recommended",
    noteVi: "Không bắt buộc nhưng giúp nhận diện bài dễ hơn.",
  },
  {
    fromId: "fenwick-tree",
    toId: "segment-tree",
    kind: "parallel",
    noteVi: "Có thể học song song để so sánh trade-off.",
  },
  { fromId: "complexity", toId: "fenwick-tree", kind: "support" },
];

export const PROBLEMS: readonly Problem[] = [
  {
    id: "cses-intro",
    titleVi: "CSES Introductory Problems: Weird Algorithm, Missing Number, Repetitions",
    source: "CSES",
    url: "https://cses.fi/problemset/",
    topicIds: ["cpp-io"],
    level: "CORE",
  },
  {
    id: "cses-range",
    titleVi: "CSES Range Queries: Static Range Sum Queries, Sum of Two Values",
    source: "CSES",
    url: "https://cses.fi/problemset/",
    topicIds: ["prefix-sum"],
    level: "CORE",
  },
  {
    id: "vnoi-prefix",
    titleVi: "VNOI Wiki: Prefix Sum",
    source: "VNOI Wiki",
    url: "https://vnoi.info/wiki/algo/basic/prefix-sum.md",
    topicIds: ["prefix-sum"],
    level: "CORE",
  },
  {
    id: "cses-dynamic-range",
    titleVi: "CSES Range Queries: Dynamic Range Sum Queries, Prefix Sum Queries",
    source: "CSES",
    url: "https://cses.fi/problemset/",
    topicIds: ["fenwick-tree"],
    level: "INTERMEDIATE",
  },
  {
    id: "cp-algorithms-fenwick",
    titleVi: "CP-Algorithms: Fenwick Tree",
    source: "CP-Algorithms",
    url: "https://cp-algorithms.com/data_structures/fenwick.html",
    topicIds: ["fenwick-tree"],
    level: "INTERMEDIATE",
  },
];
