import { CURRICULUM } from "@platform/curriculum";
import type { WikiArticle, WikiTrack } from "./wiki";

type RefKind = "docs" | "article" | "source" | "book" | "video";

interface ChapterBlueprint {
  id: string;
  cat: string;
  no: number;
  title: string;
  summary: string;
  tags: readonly string[];
  level: "beginner" | "intermediate" | "advanced";
  theory: string;
  math: string;
  example: readonly [string, string, string, string];
  cost: string;
  proof: string;
  code: string;
  edge: string;
  pitfalls: string;
  optimize: string;
  use: string;
  trace: readonly string[];
  ref: readonly [string, string, RefKind, string];
  lessons?: readonly string[];
  problems?: readonly string[];
  source?: string;
}

const CREATED_AT = "2026-12-14T00:00:00.000Z";
const BASE_PROVENANCE =
  "Nội dung gốc do Zeta biên soạn bằng tiếng Việt từ các tài liệu kỹ thuật công khai; chỉ lưu metadata/link, không sao chép đề bài, editorial hay nội dung trả phí.";

function slugifyChapter(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 72);
}

function knownLesson(id: string): string[] {
  return CURRICULUM.lessons.some((lesson) => lesson.id === id) ? [id] : [];
}

function buildChapter(b: ChapterBlueprint): WikiArticle {
  const track: WikiTrack = b.cat.startsWith("cpp-") ? "cpp" : "python";
  const language = track === "cpp" ? "cpp" : "python";
  const ref: WikiArticle["references"][number] = {
    label: b.ref[0],
    url: b.ref[1],
    kind: b.ref[2],
    noteVi: b.ref[3],
  };
  const visualizationRows = ["| Bước | Diễn biến chính |", "| --- | --- |", ...b.trace.map((step, i) => `| ${i + 1} | ${step} |`)];

  return {
    id: b.id,
    slug: `${slugifyChapter(b.title)}-${b.id.replace(/^wiki-/, "")}`,
    track,
    titleVi: b.title,
    summaryVi: b.summary,
    categoryId: b.cat,
    chapterVi: `Chương ${b.no} · ${b.title}`,
    chapterOrder: b.no,
    tags: [...b.tags],
    difficulty: b.level,
    prerequisites: [],
    relatedArticleIds: [],
    lessonIds: (b.lessons ?? []).flatMap(knownLesson),
    problemIds: [...(b.problems ?? [])],
    theoryVi: b.theory,
    mathVi: b.math,
    examples: [{ titleVi: b.example[0], inputVi: b.example[1], outputVi: b.example[2], explanationVi: b.example[3] }],
    traces: [{ titleVi: "Dòng xử lý của chương", steps: [...b.trace], conclusionVi: b.use }],
    visualizations: [
      {
        titleVi: "Sơ đồ các bước",
        kind: "table",
        content: visualizationRows.join("\n"),
        captionVi: "Bảng trực quan hóa được dựng từ trace của chương.",
      },
    ],
    complexityVi: b.cost,
    correctnessVi: b.proof,
    implementations: [{ language, titleVi: `Cài đặt minh họa: ${b.title}`, code: b.code }],
    edgeCasesVi: b.edge,
    commonMistakesVi: b.pitfalls,
    optimizationsVi: b.optimize,
    applicationsVi: b.use,
    references: [ref],
    status: "published",
    version: 1,
    createdAt: CREATED_AT,
    updatedAt: CREATED_AT,
    authorVi: "Zeta Wiki Team",
    provenanceVi: b.source ? `${BASE_PROVENANCE} Nguồn tham khảo: ${b.source}.` : BASE_PROVENANCE,
  };
}

const CHAPTERS: readonly ChapterBlueprint[] = [
  {
    id: "wiki-cpp-build-run", cat: "cpp-fundamentals", no: 1,
    title: "Quy trình biên dịch và chạy C++",
    summary: "Hiểu các bước tiền xử lý, biên dịch, liên kết để đọc lỗi compiler và tổ chức file nguồn đúng cách.",
    tags: ["cpp", "build", "compiler"], level: "beginner",
    theory: "Khác với Python thông dịch từng lệnh khi chạy, C++ cần dịch sang mã máy trước khi chạy. Quy trình gồm tiền xử lý (#include, #define), biên dịch từng translation unit thành object file, rồi liên kết các object lại thành file thực thi. Vì vậy lỗi cú pháp thường xuất hiện ở bước biên dịch, còn lỗi thiếu định nghĩa hàm xuất hiện ở bước liên kết.",
    math: "Chuỗi xử lý là ánh xạ nguồn -> tiền xử lý -> object -> executable. Mỗi bước chỉ nhận đầu ra của bước trước, nên sửa lỗi ở bước sớm sẽ tránh được hàng loạt lỗi ở bước sau.",
    example: ["Lỗi thiếu main", "Biên dịch file chỉ có hàm foo()", "Lỗi linker: undefined reference to main", "Compiler dịch được nhưng linker không tìm thấy điểm vào chương trình."],
    cost: "Thời gian biên dịch là chi phí phát triển, không ảnh hưởng thời gian chạy. Biên dịch lại cả dự án tốn O(số file) cho bước dịch.",
    proof: "Mỗi file nguồn được dịch độc lập; linker chỉ cần đảm bảo mọi ký hiệu tham chiếu đều có định nghĩa duy nhất.",
    code: `#include <iostream>
using namespace std;

int add(int a, int b) { return a + b; }

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    cout << add(2, 3) << '\\n';
    return 0;
}
`,
    edge: "Header chỉ nên chứa khai báo/định nghĩa inline. Định nghĩa hàm không inline trong header sẽ gây lỗi định nghĩa trùng khi include ở nhiều file.",
    pitfalls: "Nhầm lỗi compiler với lỗi linker. Quên `#include` nhưng lại tưởng thuật toán sai. Dùng `using namespace std` trong header công khai.",
    optimize: "Tách header/nguồn, dùng include guard hoặc #pragma once, bật cảnh báo `-Wall -Wextra` để bắt lỗi sớm.",
    use: "Đọc thông báo lỗi chính xác, tổ chức dự án nhiều file và làm việc với hệ thống build.",
    trace: ["Viết mã nguồn trong file .cpp", "Tiền xử lý mở rộng include và macro", "Compiler sinh object file", "Linker ghép object thành executable", "Hệ điều hành nạp executable và chạy"],
    ref: ["cppreference: Phases of translation", "https://en.cppreference.com/w/cpp/language/translation_phases", "docs", "Tài liệu kỹ thuật gốc về các giai đoạn dịch."],
    lessons: ["cpp-io"], problems: ["cses:1068"],
  },
  {
    id: "wiki-cpp-variables-io", cat: "cpp-fundamentals", no: 2,
    title: "Biến, kiểu dữ liệu và nhập xuất",
    summary: "Chọn kiểu số phù hợp, đọc dữ liệu nhanh và in kết quả đúng định dạng trong C++ thi đấu.",
    tags: ["cpp", "variables", "io"], level: "beginner",
    theory: "Biến C++ có kiểu tĩnh: int thường 32 bit, long long 64 bit, double khoảng 15 chữ số thập phân. Con trỏ lưu địa chỉ, còn tham chiếu là bí danh của đối tượng đã tồn tại. Với dữ liệu lớn, `ios::sync_with_stdio(false); cin.tie(nullptr);` giúp cin nhanh hơn đáng kể.",
    math: "Miểu tả của kiểu quyết định tập giá trị: int chứa [-2^31, 2^31-1], long long chứa [-2^63, 2^63-1]. Nếu kết quả vượt miền giá trị sẽ tràn số và cho kết quả sai.",
    example: ["Tổng hai số lớn", "10^9 10^9", "2000000000", "Dùng long long vì tổng vượt quá giới hạn int."],
    cost: "Mỗi lần đọc/ghi có chi phí hằng số; tắt đồng bộ I/O giúp giảm hằng số đó. Truy cập biến O(1).",
    proof: "Kiểu tĩnh được kiểm tra lúc biên dịch; miền giá trị của phép toán phải nằm trong kiểu lưu kết quả thì phép tính mới đúng.",
    code: `#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    long long a, b;
    cin >> a >> b;
    cout << a + b << '\\n';
    cout << fixed << setprecision(3) << (double)a / 2.0 << '\\n';
    return 0;
}
`,
    edge: "Chia cho 0 với số nguyên gây lỗi runtime. Chia số nguyên âm bằng `//` trong C++ làm tròn về 0, khác Python.",
    pitfalls: "Dùng int cho tổng của 10^5 phần tử mỗi phần tử 10^9. Quên tắt sync khi đọc hàng triệu dòng. In double bằng `printf(\"%d\")`.",
    optimize: "Dùng long long mặc định cho tích/tổng, đọc cả dòng bằng getline khi cần xử lý chuỗi, dùng `setw`/`setprecision` thay vì ghép chuỗi thủ công.",
    use: "Đọc input thi đấu, lưu kết quả trung gian và kiểm soát định dạng output.",
    trace: ["Khai báo biến với kiểu rõ ràng", "Đọc dữ liệu qua cin đã tắt đồng bộ", "Thực hiện phép toán trong kiểu đủ rộng", "In kết quả theo định dạng yêu cầu"],
    ref: ["cppreference: Fundamental types", "https://en.cppreference.com/w/cpp/language/types", "docs", "Bảng miền giá trị và kích thước kiểu cơ bản."],
    lessons: ["cpp-io"], problems: ["cses:1083"],
  },
  {
    id: "wiki-cpp-control-flow", cat: "cpp-fundamentals", no: 3,
    title: "Điều kiện và vòng lặp trong C++",
    summary: "Dùng if/switch và for/while đúng ngữ cảnh, kiểm soát biến đếm và tránh lặp vô hạn.",
    tags: ["cpp", "control-flow", "loops"], level: "beginner",
    theory: "C++ dùng dấu ngoặc nhọn để xác định khối lệnh. if/else chọn nhánh, switch phù hợp khi so một biểu thức nguyên với nhiều giá trị rời rạc. for phù hợp khi biết số lần lặp; while phù hợp khi điều kiện dừng phụ thuộc trạng thái như nhị phân hay hai con trỏ.",
    math: "Một vòng lặp kết thúc khi tồn tại hàm tier giảm nghiêm ngặt theo số lần lặp, ví dụ khoảng [lo, hi] thu hẹp mỗi bước. Nếu không có hàm tier, nguy cơ lặp vô hạn.",
    example: ["Tìm số chẵn đầu tiên", "1 3 4 7", "4", "Duyệt từng phần tử và dừng ở phần tử đầu tiên chia hết cho 2."],
    cost: "Vòng lặp chạy O(n) nếu mỗi bước xử lý O(1); vòng lồng nhau nhân số lần lặp, tuần tự lấy max.",
    proof: "Mỗi nhánh if chỉ chạy khi điều kiện đúng. Vòng lặp đúng khi bất biến trước mỗi lần lặp được duy trì sau mỗi lần lặp và điều kiện dừng đạt được.",
    code: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n; cin >> n;
    for (int i = 0; i < n; ++i) {
        int x; cin >> x;
        if (x % 2 == 0) {
            cout << x << '\\n';
            break;
        }
    }
    int lo = 0, hi = 100;
    while (lo < hi) {
        int mid = lo + (hi - lo) / 2;
        if (mid * mid >= 50) hi = mid;
        else lo = mid + 1;
    }
    cout << lo << '\\n';
}
`,
    edge: "Vòng lặp rỗng do nhầm dấu chấm phẩy sau for. Giá trị âm khi chia lấy dư. Biến đếm bị thay đổi trong thân vòng lặp.",
    pitfalls: "Dùng `=` thay vì `==` trong điều kiện. Quên cập nhật biến trong while. break chỉ thoát vòng lặp gần nhất.",
    optimize: "Đưa điều kiện bất biến ra ngoài vòng lặp khi có thể, dùng continue để giảm độ sâu, tách thân vòng lặp thành hàm khi quá dài.",
    use: "Duyệt mảng, mô phỏng quá trình, tìm kiếm nhị phân và xử lý từng dòng input.",
    trace: ["Xác định điều kiện lặp", "Kiểm tra bất biến trước vòng lặp", "Cập nhật trạng thái cuối mỗi lần lặp", "Dừng khi điều kiện kết thúc đúng"],
    ref: ["cppreference: Control flow", "https://en.cppreference.com/w/cpp/language/control", "docs", "Định nghĩa chuẩn của câu lệnh điều kiện và vòng lặp."],
    lessons: ["cpp-io"], problems: ["cses:1069"],
  },
  {
    id: "wiki-cpp-functions", cat: "cpp-syntax", no: 1,
    title: "Hàm, tham số và giá trị trả về",
    summary: "Thiết kế hàm C++ với tham trị, tham chiếu và quá tải để tách logic và tái sử dụng an toàn.",
    tags: ["cpp", "function", "overload"], level: "beginner",
    theory: "Hàm nhận tham số và trả về một giá trị. Truyền tham trị tạo bản sao, phù hợp với kiểu nhỏ; truyền `const T&` tránh sao chép với chuỗi/vector. Tham chiếu `T&` cho phép hàm sửa đối tượng người gọi. Quá tải cho phép nhiều hàm cùng tên nhưng khác chữ ký.",
    math: "Hàm thuần túy f: X -> Y cho cùng đầu vào thì cho cùng đầu ra. Nếu hàm chỉ đọc tham số `const`, dễ chứng minh tính thuần túy và dễ kiểm thử hơn.",
    example: ["Tính tổng vector", "1 2 3", "6", "Hàm nhận const vector<int>&, dùng accumulate để trả tổng."],
    cost: "Gọi hàm có chi phí hằng số. Truyền tham trị bản sao O(kích thước đối tượng); truyền const tham chiếu O(1).",
    proof: "Tham chiếu const đảm bảo hàm không sửa dữ liệu gốc, nên mọi thay đổi quan sát được chỉ đến từ giá trị trả về.",
    code: `#include <bits/stdc++.h>
using namespace std;

long long sumVector(const vector<int>& a) {
    long long s = 0;
    for (int x : a) s += x;
    return s;
}

void addOne(int& x) { ++x; }

int main() {
    vector<int> a = {1, 2, 3};
    cout << sumVector(a) << '\\n';
    int x = 4; addOne(x);
    cout << x << '\\n';
}
`,
    edge: "Trả về tham chiếu tới biến cục bộ gây dangling reference. Tham số mặc định nên là hằng bất biến.",
    pitfalls: "Truyền vector lớn theo tham trị trong vòng lặp. Dùng tham chiếu nhưng quên const rồi sửa ngoài ý muốn. Nhầm overload với ghi đè trong kế thừa.",
    optimize: "Dùng `const&` cho đối tượng lớn, `std::move` khi chuyển giao quyền sở hữu, khai báo hàm `inline` trong header khi cần.",
    use: "Tách chương trình thành phần nhỏ, viết hàm tiện ích và chuẩn bị cho quy hoạch động/đệ quy.",
    trace: ["Xác định input/output của hàm", "Chọn tham trị hay tham chiếu", "Đảm bảo không sửa dữ liệu khi dùng const", "Trả về kết quả có kiểu rõ ràng"],
    ref: ["cppreference: Functions", "https://en.cppreference.com/w/cpp/language/functions", "docs", "Tham chiếu chuẩn về khai báo và định nghĩa hàm."],
    lessons: ["cpp-io"], problems: ["cses:1083"],
  },
  {
    id: "wiki-cpp-pointers-refs", cat: "cpp-syntax", no: 2,
    title: "Mảng, con trỏ và tham chiếu",
    summary: "Phân biệt vùng nhớ liên tiếp của mảng, địa chỉ của con trỏ và bí danh của tham chiếu.",
    tags: ["cpp", "pointer", "array", "reference"], level: "intermediate",
    theory: "Mảng C++ lưu các phần tử liên tiếp; tên mảng thường bị chuyển thành con trỏ tới phần tử đầu khi truyền vào hàm. Con trỏ lưu địa chỉ và có thểnullptr; tham chiếu luôn gắn với một đối tượng hợp lệ và không thể gán lại. Vòng lặp range-based for là cách duyệt an toàn nhất khi không cần chỉ số.",
    math: "Với mảng a có địa chỉ cơ sở p, địa chỉ phần tử i là p + i * sizeof(T). Đây là lý do truy cập ngẫu nhiên a[i] là O(1).",
    example: ["Hoán đổi hai số", "3 7", "7 3", "Truyền tham chiếu để hàm swap sửa trực tiếp biến người gọi."],
    cost: "Truy cập qua chỉ số O(1). Duyệt con trỏ O(n). Sao chép mảng kiểu C không tự động, cần memcpy hoặc vector.",
    proof: "Quy tắc toán học con trỏ `*(p+i)` tương đương `p[i]`; tham chiếu là bí danh nên mọi phép gán qua tham chiếu đổi đúng đối tượng gốc.",
    code: `#include <bits/stdc++.h>
using namespace std;

void swapRef(int& a, int& b) { int t = a; a = b; b = t; }
void printArray(const int* p, int n) {
    for (int i = 0; i < n; ++i) cout << p[i] << ' ';
    cout << '\\n';
}

int main() {
    int a[] = {3, 7};
    swapRef(a[0], a[1]);
    printArray(a, 2);
    int x = 5; int* px = &x;
    cout << *px << '\\n';
}
`,
    edge: "Mảng kiểu C truyền vào hàm mất thông tin độ dài. Con trỏ null bị giải tham chiếu gây crash. Truy cập quá biên là undefined behavior.",
    pitfalls: "Dùng `&` sai chỗ khi truyền tham chiếu. Quên kiểm tra null. Trả về con trỏ tới biến cục bộ.",
    optimize: "Ưu tiên vector/array chuẩn, dùng span hoặc pair(con trỏ, độ dài) khi cần mảng kiểu C, dùng constexpr cho kích thước cố định.",
    use: "Đọc code C++ cũ, thao tác bộ nhớ có chủ đích và hiểu cách STL triển khai container.",
    trace: ["Xác định cần địa chỉ hay bí danh", "Chọn con trỏ khi có thể null", "Chọn tham chiếu khi đối tượng luôn tồn tại", "Duyệt qua chỉ số hoặc range-for"],
    ref: ["cppreference: Pointer declarations", "https://en.cppreference.com/w/cpp/language/pointer", "docs", "Giải thích con trỏ, giải tham chiếu và con trỏ null."],
    lessons: ["cpp-io"], problems: ["cses:1068"],
  },
  {
    id: "wiki-cpp-struct-class", cat: "cpp-syntax", no: 3,
    title: "struct, class và enum",
    summary: "Đóng gói dữ liệu liên quan, điều khiển quyền truy cập và dùng enum để thay thế magic number.",
    tags: ["cpp", "struct", "class", "enum"], level: "intermediate",
    theory: "struct và class đều định nghĩa kiểu do người dùng tạo; khác biệt mặc định là struct public còn class private. Constructor khởi tạo đối tượng, phương thức thao tác dữ liệu. enum class tạo kiểu liệt kê an toàn, không tự chuyển sang int như enum thường.",
    math: "Một struct là tuple có tên: các trường đã được đặt tên, và bố cục bộ nhớ tuân theo quy tắc căn chỉnh. Kích thước struct không nhất thiết bằng tổng kích thước trường do padding.",
    example: ["Điểm trong mặt phẳng", "(3, 4)", "5", "Struct Point lưu x,y; hàm distance tính căn bậc hai tổng bình phương."],
    cost: "Truy cập trường O(1). Sao chép struct lớn O(kích thước); dùng const& khi truyền vào hàm.",
    proof: "Constructor thiết lập bất biến cho đối tượng, ví dụ mọi Node đều có parent hợp lệ; phương thức chỉ được phép thay đổi trạng thái qua bất biến đó.",
    code: `#include <bits/stdc++.h>
using namespace std;

struct Point {
    long long x, y;
    long long dist2() const { return x * x + y * y; }
};

enum class Color { Red, Green, Blue };

int main() {
    Point p{3, 4};
    cout << p.dist2() << '\\n';
    Color c = Color::Blue;
    cout << static_cast<int>(c) << '\\n';
}
`,
    edge: "Padding làm struct tốn bộ nhớ hơn dự kiến. enum class cần ép kiểu để in. Constructor không khởi tạo hết trường gây giá trị rác.",
    pitfalls: "Khởi tạo struct bằng `{}` nhưng quên thứ tự trường. Dùng enum thường rồi so sánh nhầm với số. Đặt logic phức tạp trong struct mà không có bất biến rõ ràng.",
    optimize: "Đặt trường nhỏ gần nhau để giảm padding, dùng `explicit` cho constructor một tham số, dùng enum class cho an toàn kiểu.",
    use: "Mô hình hóa thực thể bài toán: đỉnh, cạnh, trạng thái DP, cấu hình máy.",
    trace: ["Liệt kê trường dữ liệu cần lưu", "Đặt bất biến trong constructor", "Viết phương thức giữ bất biến", "Dùng enum class cho trạng thái rời rạc"],
    ref: ["cppreference: Classes", "https://en.cppreference.com/w/cpp/language/classes", "docs", "Tài liệu chuẩn về struct/class và thành viên."],
    lessons: ["cpp-io"], problems: ["cses:1072"],
  },
  {
    id: "wiki-cpp-stl-assoc", cat: "cpp-stl", no: 2,
    title: "set, map và unordered_map",
    summary: "Chọn container associativo theo nhu cầu: thứ tự, tra cứu logarit hay tra cứu băm trung bình O(1).",
    tags: ["cpp", "stl", "set", "map", "hash"], level: "intermediate",
    theory: "std::set/std::map lưu phần tử theo thứ tự khóa trong cây đỏ-đen, thao tác O(log n) và duyệt ra thứ tự tăng. std::unordered_set/unordered_map dùng bảng băm, trung bình O(1) nhưng không có thứ tự và có thể bị va chạm xấu.",
    math: "Cây cân bằng đảm bảo độ cao O(log n). Bảng băm với hệ số tải alpha cho số lần dò kỳ vangs O(1/(1-alpha)), nhưng trường hợp xấu nhất vẫn O(n).",
    example: ["Đếm tần suất", "1 2 1 3", "1:2 2:1 3:1", "map lưu khóa đã sắp xếp; unordered_map nhanh hơn nhưng cần sort khi in."],
    cost: "set/map: chèn/xóa/tìm O(log n), duyệt O(n). unordered_*: trung bình O(1), worst O(n), tốn bộ nhớ hơn do bảng băm.",
    proof: "Cây đỏ-đen duy trì chiều cao logarit nhờ xoay và đổi màu; bảng băm đúng khi hàm băm phân bố đều và key không đổi sau khi chèn.",
    code: `#include <bits/stdc++.h>
using namespace std;

int main() {
    map<int, int> freq;
    for (int x : {1, 2, 1, 3}) ++freq[x];
    for (auto [k, v] : freq) cout << k << ':' << v << ' ';
    cout << '\\n';

    unordered_set<int> seen;
    for (int x : {3, 1, 3, 2}) {
        if (!seen.insert(x).second) cout << "dup " << x << '\\n';
    }
}
`,
    edge: "Dùng unordered_map với key do đối thủ kiểm soát có thể bị anti-hash. map yêu cầu kiểu có `operator<`. iterator của set/map ổn định khi chèn xóa phần tử khác.",
    pitfalls: "Dùng `m[k]` để kiểm tra tồn tại rồi làm phát sinh key mới; dùng `find` thay thế. Nhầm unordered_map có thứ tự. Quên `reserve` khi biết trước số key.",
    optimize: "Gọi `reserve(n)` và đặt max_load_factor cho unordered_*, dùng `emplace` thay vì `insert(make_pair(...))`, dùng structured binding để đọc code gọn.",
    use: "Đếm tần suất, kiểm tra đã thăm, lưu danh sách kề, ánh xạ tên sang chỉ số.",
    trace: ["Cần thứ tự hay không?", "Chọn map/set nếu cần thứ tự", "Chọn unordered nếu chỉ cần tra cứu", "Chọn cấu trúc lưu value phù hợp"],
    ref: ["cppreference: std::map", "https://en.cppreference.com/w/cpp/container/map", "docs", "Tài liệu chuẩn của map và các container liên quan."],
    lessons: ["sorting"], problems: ["cses:1622"],
  },
  {
    id: "wiki-cpp-stl-algorithms", cat: "cpp-stl", no: 3,
    title: "Algorithm, pair/tuple và lambda",
    summary: "Dùng thư viện thuật toán chuẩn thay vì tự viết vòng lặp, kết hợp pair/tuple và lambda cho comparator.",
    tags: ["cpp", "stl", "algorithm", "lambda"], level: "intermediate",
    theory: "Header <algorithm> cung cấp sort, find, lower_bound, accumulate, min/max và nhiều thuật toán khác. pair/tuple gom nhiều giá trị thành một đối tượng có thứ tự từ điển, rất tiện cho sort và heap. Lambda tạo hàm ẩn danh tại chỗ, thường dùng làm comparator hoặc callback.",
    math: "Thứ tự từ điển của tuple so sánh phần tử đầu, nếu bằng thì sang phần tử sau. sort dùng introsort với O(n log n) worst case; lower_bound giả dãy đã sorted và chạy O(log n).",
    example: ["Sắp xếp học sinh", "An 8.5|Bình 9.0", "Bình 9.0 An 8.5", "Sort theo điểm giảm, tên tăng bằng tuple (-score, name)."],
    cost: "sort O(n log n) so sánh; lower_bound O(log n) trên random-access iterator; find tuyến tính O(n). Lambda có chi phí hằng số, thường được inline.",
    proof: "Comparator phải là strict weak ordering: không tự nhỏ hơn chính nó, đối xứng bất bằng và bắc cầu. Nếu vi phạm, sort có thể ra kết quả không xác định.",
    code: `#include <bits/stdc++.h>
using namespace std;

int main() {
    vector<pair<int, string>> a = {{8, "An"}, {9, "Binh"}, {8, "Chi"}};
    sort(a.begin(), a.end(), [](const auto& x, const auto& y) {
        if (x.first != y.first) return x.first > y.first;
        return x.second < y.second;
    });
    for (auto [score, name] : a) cout << name << ' ' << score << '\\n';

    vector<int> b = {1, 3, 5, 7};
    cout << lower_bound(b.begin(), b.end(), 5) - b.begin() << '\\n';
}
`,
    edge: "Comparator không strict weak ordering gây lỗi sort. lower_bound trên dãy chưa sort cho kết quả vô nghĩa. Lambda capture bằng reference có thể dangling nếu dùng không đồng bộ.",
    pitfalls: "Tự viết sort khi đã có sort chuẩn. Dùng `find` trên vector lớn thay vì unordered_set. Quên include <numeric> khi dùng accumulate trong code không dùng bits.",
    optimize: "Dùng `std::ranges` nếu C++20, `reserve` trước khi push, truyền comparator bằng `const&`, tách comparator phức tạp thành struct có tên.",
    use: "Sắp xếp có tiêu chí phức tạp, tìm kiếm trong dãy đã sort và xử lý tập hợp phần tử.",
    trace: ["Xác định thao tác chuẩn cần dùng", "Kiểm tra dãy đã thỏa tiền điều kiện chưa", "Dùng pair/tuple làm khóa so sánh", "Viết comparator strict weak ordering"],
    ref: ["cppreference: Algorithms library", "https://en.cppreference.com/w/cpp/algorithm", "docs", "Danh mục và yêu cầu của các thuật toán chuẩn."],
    lessons: ["sorting"], problems: ["cses:1070"],
  },
  {
    id: "wiki-cpp-amortized", cat: "cpp-complexity", no: 2,
    title: "Phân tích khấu hao",
    summary: "Hiểu vì sao push_back của vector hay thao tác trên stack có chi phí trung bình O(1) dù có lúc tốn O(n).",
    tags: ["cpp", "amortized", "analysis"], level: "intermediate",
    theory: "Phân tích khấu hao xét chi phí trung bình trên một chuỗi thao tác, thay vì chi phí xấu nhất của từng thao tác. Vector nhân đôi dung lượng khi đầy: lần mở rộng đó tốn O(n), nhưng các lần mở rộng thưa dần nên tổng chi phí trên n lần push_back vẫn O(n).",
    math: "Các lần copy có kích thước 1, 2, 4, ..., 2^k với 2^k < n. Tổng là 2^(k+1)-1 < 2n, cộng thêm n lần ghi cho tổng không quá 3n, suy ra trung bình O(1).",
    example: ["push_back 8 phần tử", "vector ban đầu rỗng", "Mở rộng tại 1,2,4,8", "Tổng copy 1+2+4=7 < 2*8."],
    cost: "Thao tác đơn có thể O(n), nhưng chuỗi n thao tác tổng O(n), tức O(1) khấu hao mỗi thao tác.",
    proof: "Phương pháp gộp (aggregation) cộng tổng chi phí rồi chia cho số thao tác; phương pháp tiềm năng dùng potential phi(i) để chứng minh căn bằng chi phí giảm của cấu trúc.",
    code: `#include <bits/stdc++.h>
using namespace std;

int main() {
    vector<int> a;
    a.reserve(8);
    for (int i = 0; i < 8; ++i) a.push_back(i);
    cout << a.size() << ' ' << a.capacity() << '\\n';
}
`,
    edge: "Chi phí khấu hao không áp dụng khi hệ thống yêu cầu độ trễ cứng từng thao tác. reserve sai có thể gây nhiều realloc hơn dự kiến.",
    pitfalls: "Kết luận O(1) worst case từ O(1) amortized. Quên rằng xóa giữa vector vẫn O(n) thực sự, không phải khấu hao.",
    optimize: "Dùng reserve khi biết trước kích thước, tránh chèn/xóa giữa, dùng deque khi cần thêm cả hai đầu.",
    use: "Đánh giá performance của vector, unordered_map, stack và các cấu trúc tự mở rộng.",
    trace: ["Xác định chuỗi thao tác thay vì thao tác đơn", "Tìm thời điểm cấu trúc mở rộng", "Cộng tổng chi phí mở rộng", "Chia cho số thao tác để kết luận"],
    ref: ["CP-Algorithms: Amortized analysis", "https://cp-algorithms.com/", "article", "Tham khảo khái niệm; nội dung tiếng Việt tự biên soạn."],
    lessons: ["complexity"], problems: ["cses:1068"],
  },
  {
    id: "wiki-cpp-memory-limits", cat: "cpp-complexity", no: 3,
    title: "Bộ nhớ và giới hạn thực tế",
    summary: "Ước lượng RAM cần dùng theo n, tránh MLE và chọn kiểu lưu trữ phù hợp với giới hạn đề bài.",
    tags: ["cpp", "memory", "limits"], level: "intermediate",
    theory: "Mỗi int thường 4 byte, long long 8 byte, vector có thêm chi phí quản lý. Mảng 10^7 long long tốn khoảng 80MB; nếu giới hạn 64MB thì không thể lưu trực tiếp. Cần dùng mảng tĩnh, kiểu nhỏ hơn, hoặc thuật toánstreaming.",
    math: "Bộ nhớ tổng = số phần tử × kích thước phần tử + chi phí container + bộ nhớ stack. Với ma trận n×n, công thức là n^2 × sizeof(T), tăng bậc hai rất nhanh.",
    example: ["Ma trận 5000x5000", "int 4 byte", "100MB", "5000^2*4 = 100.000.000 byte, vượt giới hạn 64MB."],
    cost: "Truy cập bộ nhớ tuần tự nhanh hơn truy cập ngẫu nhiên do cache locality. Cấu trúc con trỏ nhiều tốn thêm chi phí và làm chậm cache.",
    proof: "Tổng bộ nhớ là hàm của số đối tượng sống đồng thời; nếu tổng vượt giới hạn hệ thống thì chương trình bị MLE bất kể thuật toán đúng.",
    code: `#include <bits/stdc++.h>
using namespace std;

int main() {
    constexpr int N = 1000;
    static int grid[N][N];
    for (int i = 0; i < N; ++i) {
        for (int j = 0; j < N; ++j) grid[i][j] = i + j;
    }
    cout << grid[N - 1][N - 1] << '\\n';
}
`,
    edge: "Mảng lớn khai báo cục bộ có thể tràn stack; dùng static hoặc cấp phát heap. vector<vector<int>> có nhiều chi phí hơn mảng 2D dày đặc.",
    pitfalls: "Quên nhân với kích thước kiểu khi ước lượng. Lưu ma trận tam giác bằng mảng vuông. Dùng recursion sâu với stack nhỏ.",
    optimize: "Dùng mảng dày đặc, kiểu uint16_t/int32_t khi đủ, xử lý theo luồng, nén ma trận tam giác hoặc sparse.",
    use: "Chọn thuật toán phù hợp giới hạn RAM của đề bài và tối ưu cache cho chương trình lớn.",
    trace: ["Đọc giới hạn bộ nhớ", "Liệt kê đối tượng sống đồng thời", "Nhân số lượng với kích thước", "Chọn cấu trúc lưu trữ nhỏ hơn nếu vượt"],
    ref: ["cppreference: sizeof", "https://en.cppreference.com/w/cpp/language/sizeof", "docs", "Cách tính kích thước đối tượng và padding."],
    lessons: ["complexity"], problems: ["cses:1646"],
  },
  {
    id: "wiki-cpp-modular-arithmetic", cat: "cpp-math", no: 1,
    title: "Số học modulo",
    summary: "Thực hiện cộng, trừ, nhân, chia trong modulo an toàn với long long và tránh tràn số trung gian.",
    tags: ["cpp", "math", "modulo"], level: "intermediate",
    theory: "Modulo bảo toàn phép cộng/trừ/nhân: (a+b) mod m = ((a mod m)+(b mod m)) mod m. Phép chia không trực tiếp được; cần nghịch đảo modulo khi m nguyên tố hoặc dùng Euclid mở rộng. Với tích của hai số tới 10^9, dùng __int128 để trung gian.",
    math: "Nếu p nguyên tố và a không chia hết p, nghịch đảo của a là a^(p-2) mod p theo Fermat. Biểu thức chia b/a trong modulo p là b * a^(p-2) mod p.",
    example: ["Cộng lớn", "(10^18 + 10^18) mod (10^9+7)", "0", "10^18 mod (10^9+7) = 0 nên tổng modulo bằng 0."],
    cost: "Mỗi phép cộng/trừ/nhân modulo O(1). Lũy thừa nhị phân O(log exponent).",
    proof: "Đồng dư là quan hệ tương thích với +, -, ×; vì vậy thay thế từng toán hạng bằng phần dư không đổi kết quả cuối cùng.",
    code: `#include <bits/stdc++.h>
using namespace std;
const long long MOD = 1000000007LL;

long long modPow(long long a, long long e) {
    long long r = 1;
    a %= MOD;
    while (e > 0) {
        if (e & 1) r = (__int128)r * a % MOD;
        a = (__int128)a * a % MOD;
        e >>= 1;
    }
    return r;
}

int main() {
    long long a, b; cin >> a >> b;
    cout << (a + b) % MOD << '\\n';
    cout << modPow(a, MOD - 2) << '\\n';
}
`,
    edge: "Kết quả trừ âm cần cộng MOD trước khi lấy mod. Modulo bằng 1 cho kết quả 0. a chia hết MOD thì không có nghịch đảo.",
    pitfalls: "Dùng `int` cho tích trước khi lấy mod. Quên normalize số âm. Áp dụng Fermat khi modulus không nguyên tố.",
    optimize: "Lấy mod sau mỗi phép toán, dùng __int128 cho tích, precompute nghịch đảo khi cần nhiều lần.",
    use: "Bài toán đếm, combinatoric, hash và DP cần kết quả nhỏ.",
    trace: ["Xác định modulus và kiểu trung gian", "Giảm từng toán hạng modulo", "Thực hiện phép toán trong miền an toàn", "Normalize kết quả về [0,m)"],
    ref: ["CP-Algorithms: Modular arithmetic", "https://cp-algorithms.com/algebra/module-inverse.html", "article", "Tham khảo kỹ thuật nghịch đảo modulo."],
    lessons: ["modular-arithmetic"], problems: ["cses:1618"],
  },
  {
    id: "wiki-cpp-gcd-euclid", cat: "cpp-math", no: 2,
    title: "GCD, LCM và Euclid mở rộng",
    summary: "Tính ước chung lớn nhất bằng Euclid, suy LCM và giải phương trình diofant tuyến tính.",
    tags: ["cpp", "math", "gcd", "euclid"], level: "intermediate",
    theory: "Thuật toán Euclid dựa trên gcd(a,b) = gcd(b, a mod b), lặp đến khi một tham số bằng 0. Euclid mở rộng còn tìm x,y sao cho ax + by = gcd(a,b), là nền tảng của nghịch đảo modulo.",
    math: "Số bước của Euclid không quá O(log min(a,b)) vì sau hai bước giá trị lớn hơn giảm ít nhất một nửa. LCM(a,b) = |a*b| / gcd(a,b), nên nhân trước khi chia dễ tràn; chia trước khi nhân.",
    example: ["GCD(48,18)", "48 18", "6", "48 mod 18 = 12, 18 mod 12 = 6, 12 mod 6 = 0."],
    cost: "gcd O(log min(a,b)). Euclid mở rộng cùng bậc với thêm vài phép nhân.",
    proof: "Mọi ước chung của a,b cũng là ước của b và a-bq, do đó tập ước không đổi khi thay a bằng a mod b; quá trình dừng ở giá trị gcd cuối cùng.",
    code: `#include <bits/stdc++.h>
using namespace std;

long long egcd(long long a, long long b, long long& x, long long& y) {
    if (b == 0) { x = 1; y = 0; return a; }
    long long x1, y1;
    long long g = egcd(b, a % b, x1, y1);
    x = y1;
    y = x1 - (a / b) * y1;
    return g;
}

int main() {
    long long a, b; cin >> a >> b;
    long long x, y;
    long long g = egcd(a, b, x, y);
    cout << g << ' ' << x << ' ' << y << '\\n';
}
`,
    edge: "a hoặc b bằng 0. Số âm cần làm việc với giá trị tuyệt đối. Hệ số x,y có thể vượt long long nếu a,b rất lớn.",
    pitfalls: "Tính lcm bằng a/gcd*b nhưng quên ép kiểu. Dùng đệ quy không có điều kiện dừng đúng. Nhầm gcd của 0 và a.",
    optimize: "Dùng std::gcd trong C++17, chia trước khi nhân cho lcm, viết egcd dạng lặp nếu lo stack.",
    use: "Rút gọn phân số, nghịch đảo modulo, giải đồng dư tuyến tính và bài toán chia nhóm.",
    trace: ["Thay a bằng a mod b", "Lưu hệ số quo trong Euclid mở rộng", "Hồi quy để tìm x,y", "Kiểm tra ax+by = gcd"],
    ref: ["CP-Algorithms: Euclidean algorithm", "https://cp-algorithms.com/algebra/euclid-algorithm.html", "article", "Tham khảo chứng minh và cài đặt."],
    lessons: ["modular-arithmetic"], problems: ["cses:1754"],
  },
  {
    id: "wiki-cpp-primes-sieve", cat: "cpp-math", no: 3,
    title: "Số nguyên tố và sàng Eratosthenes",
    summary: "Kiểm tra primality bằng căn bậc hai và tạo danh sách số nguyên tố bằng sàng tuyến tính.",
    tags: ["cpp", "math", "primes", "sieve"], level: "intermediate",
    theory: "Một hợp số n luôn có ước không vượt quá sqrt(n), nên kiểm tra đến sqrt là đủ. Sàng Eratosthenes đánh dấu bội của mỗi số nguyên tố bắt đầu từ p^2. Sàng tuyến tính đảm bảo mỗi hợp số bị đánh dấu đúng một lần.",
    math: "Nếu n = a*b với 1 < a <= b thì a^2 <= n, suy ra a <= sqrt(n). Sàng thường có độ phức tạp O(n log log n); sàng tuyến tính O(n).",
    example: ["Các số nguyên tố <= 10", "n = 10", "2 3 5 7", "Đánh dấu bội của 2,3,5,7 rồi lấy các số chưa bị đánh dấu."],
    cost: "isPrime O(sqrt n). Sàng thường O(n log log n) thời gian, O(n) bộ nhớ. Sàng tuyến tính O(n) thời gian.",
    proof: "Mỗi hợp số có ước nguyên tố nhỏ nhất p; khi xét p ta đánh dấu hợp số đó, nên không sót số nào. Bắt đầu từ p^2 tránh đánh dấu lại bội đã xử lý bởi ước nhỏ hơn.",
    code: `#include <bits/stdc++.h>
using namespace std;

vector<int> sieve(int n) {
    vector<bool> isPrime(n + 1, true);
    isPrime[0] = isPrime[1] = false;
    for (int p = 2; p * p <= n; ++p) {
        if (isPrime[p]) {
            for (int x = p * p; x <= n; x += p) isPrime[x] = false;
        }
    }
    vector<int> primes;
    for (int i = 2; i <= n; ++i) if (isPrime[i]) primes.push_back(i);
    return primes;
}

int main() {
    for (int p : sieve(30)) cout << p << ' ';
    cout << '\\n';
}
`,
    edge: "n < 2. p*p có thể tràn int khi n lớn; dùng long long cho biểu thức. vector<bool> có tối ưu bit-packing riêng.",
    pitfalls: "Bắt đầu đánh dấu từ 2*p thay vì p*p. Quên loại 0 và 1. Dùng `int(p)*p` khi p tới 10^5 thì vẫn ổn, nhưng lớn hơn thì tràn.",
    optimize: "Sàng tuyến tính nếu cần O(n), lưu bit thay vì bool nếu giới hạn RAM, sàng đoạn cho khoảng lớn.",
    use: "Phân tích số, đếm ước, bài toán Goldbach và tiền xử lý cho thuật toán số học.",
    trace: ["Khởi tạo mảng đánh dấu", "Duyệt p từ 2 đến sqrt(n)", "Đánh dấu bội từ p^2", "Thu thập số còn lại"],
    ref: ["CP-Algorithms: Sieve of Eratosthenes", "https://cp-algorithms.com/algebra/sieve-of-eratosthenes.html", "article", "Tham khảo sàng và biến thể tuyến tính."],
    lessons: ["primality-factors"], problems: ["cses:1618"],
  },
  {
    id: "wiki-cpp-brute-force", cat: "cpp-basic-algorithms", no: 1,
    title: "Brute force và cắt tỉa cơ bản",
    summary: "Bắt đầu từ lời giải duyệt tất cả khả năng, sau đó loại nhánh không thể dẫn tới đáp án.",
    tags: ["cpp", "brute-force", "pruning"], level: "beginner",
    theory: "Brute force liệt kê mọi ứng viên và kiểm tra từng ứng viên bằng hàm thỏa mãn. Dù chậm, nó là chuẩn đối chiếu để kiểm tra thuật toán tối ưu hơn. Cắt tỉa thêm các điều kiện sớm giúp bỏ ứng viên mà không phải kiểm tra đầy đủ.",
    math: "Nếu có N ứng viên và mỗi kiểm tra tốn T, tổng chi phí là N*T. Cắt tỉa loại tỷ lệ p ứng viên thì chi phí còn (1-p)*N*T.",
    example: ["Tìm cặp có tổng bằng k", "1 5 3 7, k=8", "1+7", "Hai vòng lặp thử mọi cặp; có thể dừng khi tìm thấy hoặc cắt nếu a[i] + nhỏ nhất > k."],
    cost: "Với n phần tử, duyệt cặp O(n^2), duyệt tập con O(2^n), duyệt hoán vị O(n!). Cắt tỉa chỉ giảm hằng số nếu không giảm bậc.",
    proof: "Brute force đúng vì không ứng viên nào bị bỏ sót; với cắt tỉa, cần chứng minh mọi ứng viên bị loại đều không thể thỏa điều kiện.",
    code: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n, k; cin >> n >> k;
    vector<int> a(n);
    for (int& x : a) cin >> x;
    for (int i = 0; i < n; ++i) {
        for (int j = i + 1; j < n; ++j) {
            if (a[i] + a[j] == k) {
                cout << a[i] << ' ' << a[j] << '\\n';
                return 0;
            }
        }
    }
    cout << "Khong co\\n";
}
`,
    edge: "Không có ứng viên thỏa mãn. Cặp trùng chỉ số. Cắt tỉa sai có thể loại đáp án duy nhất.",
    pitfalls: "Tối ưu hóa trước khi có bản đúng để đối chiếu. Dùng cắt tỉa dựa trên giả định chưa chứng minh. Quên biên i = j hoặc i > j.",
    optimize: "Sort để dùng two-pointer, hash để giảm một vòng lặp, hoặc chuyển sang DP/streaming khi n lớn.",
    use: "Làm chuẩn đối chiếu để test, giải bài n nhỏ, sinh ca kiểm thử cho thuật toán nhanh hơn.",
    trace: ["Liệt kê không gian ứng viên", "Viết hàm kiểm tra chính xác", "Chạy brute force trên n nhỏ", "Thêm cắt tỉa có chứng minh"],
    ref: ["USACO Guide: Brute Force", "https://usaco.guide/silver/brute-force", "article", "Tham khảo cách tiếp cận và phạm vi áp dụng."],
    lessons: ["complexity"], problems: ["cses:1068"],
  },
  {
    id: "wiki-cpp-greedy-proof", cat: "cpp-greedy", no: 1,
    title: "Nguyên lý tham lam và đổi chứng minh",
    summary: "Chọn phương án tốt nhất tại mỗi bước và chứng minh bằng exchange argument hoặc cắt ngang.",
    tags: ["cpp", "greedy", "proof"], level: "intermediate",
    theory: "Tham lam đưa ra quyết định địa phương với hy vọng đạt tối ưu toàn cục. Nó chỉ đúng với bài toán có cấu trúc như matroid hoặc tính chất chọn sớm an toàn. Cách chứng minh phổ biến là exchange: biến đổi một lời giải tối ưu bất kỳ để chứa lựa chọn tham lam mà không làm kết quả xấu đi.",
    math: "Gọi G là lời giải tham lam, O là lời giải tối ưu. Nếu tồn tại ánh xạ biến O thành G qua các bước không giảm giá trị, thì value(G) >= value(O), mà O tối ưu nên bằng nhau.",
    example: ["Chọn nhiều đoạn nhất", "Ba đoạn chồng nhau", "Chọn đoạn kết thúc sớm nhất", "Đổi lời giải tối ưu để dùng đoạn kết thúc sớm nhất không làm giảm số đoạn."],
    cost: "Thường O(n log n) do sắp xếp ứng viên, có thể O(n) nếu đã có thứ tự hoặc dùng heap.",
    proof: "Exchange argument: chọn phần tử tham lam e. Trong lời giải tối ưu O chứa f thay e, thay f bằng e vẫn hợp lệ và không kém đi. Lặp lại cho các bước còn lại.",
    code: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n; cin >> n;
    vector<pair<int,int>> tasks(n);
    for (auto& [start, end] : tasks) cin >> start >> end;
    sort(tasks.begin(), tasks.end(), [](auto& a, auto& b) {
        return a.second < b.second;
    });
    int lastEnd = INT_MIN, count = 0;
    for (auto& [start, end] : tasks) {
        if (start >= lastEnd) { ++count; lastEnd = end; }
    }
    cout << count << '\\n';
}
`,
    edge: "Tiêu chí tham lam sai cho ra lời giải gần đúng. Nhiều lựa chọn cùng giá trị cần tie-break rõ ràng. Đầu vào đã sắp sẵn thì không cần sort.",
    pitfalls: "Dùng tham lam cho bài cần DP. Chứng minh bằng trực giác thay vì exchange/cut. Quên kiểm tra tính hợp lệ sau khi đổi phần tử.",
    optimize: "Dùng priority_queue cho lựa chọn lặp, sort theo khóa đúng, gộp tie-break vào comparator.",
    use: "Lên lịch, mã hóa Huffman, cây khung nhỏ nhất và bài tối ưu có cấu trúc tham lam.",
    trace: ["Xác định tiêu chí địa phương", "Thử phản ví dụ nhỏ", "Chứng minh exchange", "Cài đặt sort/heap rồi cập nhật trạng thái"],
    ref: ["CP-Algorithms: Greedy", "https://cp-algorithms.com/greedy/greedy.html", "article", "Tham khảo ví dụ và phương pháp chứng minh."],
    lessons: ["greedy"], problems: ["cses:1092"],
  },
  {
    id: "wiki-cpp-interval-scheduling", cat: "cpp-greedy", no: 2,
    title: "Chọn đoạn không giao và lịch trình",
    summary: "Áp dụng tham lam theo thời điểm kết thúc để chọn nhiều đoạn tương thích nhất.",
    tags: ["cpp", "greedy", "interval"], level: "intermediate",
    theory: "Với các đoạn [l,r], muốn chọn nhiều đoạn đôi một không giao. Sắp theo r tăng và luôn chọn đoạn có r nhỏ nhất bắt đầu sau đoạn đã chọn. Lý do: đoạn kết thúc sớm để lại nhiều không gian nhất cho các đoạn sau.",
    math: "Sau khi chọn đoạn có r = t, mọi đoạn bắt đầu < t bị loại. Chọn r nhỏ nhất làm t nhỏ nhất, nên tập ứng viên còn lại lớn nhất theo nghĩa bao hàm.",
    example: ["Ba đoạn", "[1,4] [2,3] [3,5]", "2 đoạn", "Chọn [2,3] rồi [3,5]; [1,4] chồng với cả hai."],
    cost: "Sort O(n log n), quét O(n). Nếu đầu vào đã sort theo r thì O(n).",
    proof: "Xét lời giải tối ưu có đoạn đầu tiên f. Thay f bằng đoạn tham lam e có r <= r_f; e không chồng với các đoạn sau vì kết thúc sớm hơn, nên số đoạn không giảm.",
    code: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n; cin >> n;
    vector<pair<int,int>> seg(n);
    for (auto& [l, r] : seg) cin >> l >> r;
    sort(seg.begin(), seg.end(), [](const auto& a, const auto& b) {
        if (a.second != b.second) return a.second < b.second;
        return a.first < b.first;
    });
    int last = INT_MIN, ans = 0;
    for (auto [l, r] : seg) {
        if (l >= last) { ++ans; last = r; }
    }
    cout << ans << '\\n';
}
`,
    edge: "Đoạn chạm nhau ở đầu/đuôi có được phép chọn hay không tùy đề (dùng >= hay >). Đoạn có l > r cần chuẩn hóa. Đoạn điểm l = r.",
    pitfalls: "Sort theo l thay vì r. Dùng > khi đề cho phép chạm nhau. Không xử lý tie-break dẫn đến kết quả không ổn định dù số đoạn vẫn đúng.",
    optimize: "Dùng multiset nếu cần xóa động, dùng cây khoảng nếu có truy vấn chèn theo thời gian thực.",
    use: "Xếp lịch phòng họp, chọn ca làm, tối ưu tài nguyên dùng một lần tại một thời điểm.",
    trace: ["Sắp theo thời gian kết thúc", "Chọn đoạn đầu tiên", "Cập nhật biên cuối", "Bỏ các đoạn bắt đầu trước biên"],
    ref: ["CP-Algorithms: Interval scheduling", "https://cp-algorithms.com/greedy/greedy.html", "article", "Tham khảo lớp bài toán chọn đoạn."],
    lessons: ["greedy"], problems: ["cses:1092"],
  },
  {
    id: "wiki-cpp-huffman", cat: "cpp-greedy", no: 3,
    title: "Heap tham lam và mã hóa Huffman",
    summary: "Dùng priority_queue để luôn gộp hai trọng số nhỏ nhất trong bài toán tối ưu cây.",
    tags: ["cpp", "greedy", "heap", "huffman"], level: "advanced",
    theory: "Huffman xây cây mã hóa từ tần suất ký tự: lặp lấy hai nút nhỏ nhất, gộp thành nút cha có trọng số bằng tổng. Cây thu được có tổng chi phí nhỏ nhất. Cùng mẫu tham lam này xuất hiện trong bài gộp viên đá với chi phí bằng tổng hai viên.",
    math: "Tổng chi phí bằng tổng trọng số của tất cả nút nội bộ. Mỗi lần gộp cộng thêm a+b, nên dùng min-heap lấy hai phần tử nhỏ nhất là tối ưu.",
    example: ["Gộp bốn viên", "1 2 3 4", "20", "Gộp 1+2=3, sau đó 3+3=6, cuối 4+6=10; tổng 3+6+10=19 (với thứ tự đúng)."],
    cost: "Mỗi lần gộp hai lần pop và một lần push trên heap kích thước O(n): O(log n). Tổng O(n log n).",
    proof: "Hai trọng số nhỏ nhất phải là hai lá sâu nhất trong cây tối ưu; gộp chúng trước không làm tăng tổng chi phí, rồi áp dụng quy nạp cho bài toán còn lại.",
    code: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n; cin >> n;
    priority_queue<long long, vector<long long>, greater<long long>> pq;
    for (int i = 0; i < n; ++i) {
        long long x; cin >> x; pq.push(x);
    }
    long long total = 0;
    while (pq.size() > 1) {
        long long a = pq.top(); pq.pop();
        long long b = pq.top(); pq.pop();
        total += a + b;
        pq.push(a + b);
    }
    cout << total << '\\n';
}
`,
    edge: "Chỉ có một phần tử thì chi phí 0. Trọng số 0 vẫn hợp lệ. Tổng có thể vượt int, dùng long long.",
    pitfalls: "Dùng max-heap mặc định. Quên cộng chi phí trước khi push lại. Nhầm chi phí là độ sâu trung bình thay vì tổng trọng số nút nội bộ.",
    optimize: "Dùng heap có reserve, sẵn sàng chuyển sang thuật toán O(n log n) và in cây nếu cần mã Huffman thực tế.",
    use: "Nén dữ liệu, bài toán gộp chi phí và tối ưu cây với nhãn lá.",
    trace: ["Đưa trọng số vào min-heap", "Pop hai phần tử nhỏ nhất", "Cộng chi phí và push tổng", "Lặp đến khi còn một nút"],
    ref: ["CP-Algorithms: Huffman coding", "https://cp-algorithms.com/others/huffman-coding.html", "article", "Tham khảo chứng minh và cài đặt."],
    lessons: ["greedy"], problems: ["cses:1072"],
  },
  {
    id: "wiki-cpp-recursion-stack", cat: "cpp-recursion", no: 1,
    title: "Đệ quy và ngăn xếp lời gọi",
    summary: "Hiểu base case, bước đệ quy và chi phí ngăn xếp để viết hàm đệ quy dừng đúng.",
    tags: ["cpp", "recursion", "stack"], level: "beginner",
    theory: "Đệ quy là hàm gọi chính nó trên bài toán con nhỏ hơn. Mỗi lời gọi đẩy một khung stack chứa tham số và biến cục bộ; khi gặp base case, các khung lần lượt được pop. Nếu không có base case hoặc biến không tiến về base case sẽ tràn stack.",
    math: "Với độ sâu d và mỗi khung tốn S byte, bộ nhớ stack là d*S. Thời gian bằng tổng thời gian các lời gọi con cộng chi phí chia/gộp.",
    example: ["Giai thừa 5", "n = 5", "120", "fact(5)=5*fact(4), dừng ở fact(0)=1 rồi nhân dần ngược lại."],
    cost: "Ví dụ tính Fibonacci ngây thơ T(n)=T(n-1)+T(n-2)+O(1) cho O(2^n). Đệ quy tuyến tính n cấp cho O(n) thời gian và O(n) stack.",
    proof: "Chứng minh bằng quy nạp: base case đúng; giả sử hàm đúng cho mọi k<n thì bước n dùng kết quả đó nên đúng.",
    code: `#include <bits/stdc++.h>
using namespace std;

long long fact(int n) {
    if (n <= 1) return 1;
    return n * fact(n - 1);
}

int main() {
    cout << fact(5) << '\\n';
}
`,
    edge: "n âm hoặc quá lớn gây tràn stack/sai base case. Kết quả giai thừa vượt long long từ 21!.",
    pitfalls: "Quên base case. Gọi lại chính nó với cùng tham số. Dùng đệ quy cho bài có thể viết vòng lặp đơn giản.",
    optimize: "Chuyển sang lặp khi đệ quy tuyến tính, dùng memoization khi gọi lại trạng thái, tăng stack chỉ khi thực sự cần.",
    use: "Duyệt cây, chia để trị, quay lui và các bài có cấu trúc tự tương tự.",
    trace: ["Xác định base case", "Thu nhỏ tham số mỗi lần gọi", "Đẩy khung stack", "Gộp kết quả khi hồi quy"],
    ref: ["cppreference: Recursion", "https://en.cppreference.com/w/cpp/language/functions", "docs", "Hành vi lời gọi hàm và stack."],
    lessons: ["recursion"], problems: ["cses:2165"],
  },
  {
    id: "wiki-cpp-memoization", cat: "cpp-recursion", no: 2,
    title: "Đệ quy có nhớ",
    summary: "Lưu kết quả trạng thái đã tính để biến đệ quy chồng lặp thành số trạng thái hữu hạn.",
    tags: ["cpp", "recursion", "memoization"], level: "intermediate",
    theory: "Nếu cùng một trạng thái được tính lại nhiều lần, ta lưu kết quả vào mảng hoặc map theo khóa trạng thái. Lần gọi sau chỉ đọc cache. Đây là dạng top-down của quy hoạch động.",
    math: "Fibonacci ngây thơ tạo O(2^n) lời gọi nhưng chỉ có n+1 trạng thái khác nhau. Với mỗi trạng thái tính một lần O(1), tổng O(n).",
    example: ["Fibonacci(6)", "n = 6", "8", "Chỉ tính f(0)..f(6) một lần thay vì hàng chục lời gọi trùng."],
    cost: "Số trạng thái S, mỗi trạng thái O(k) để tính thì tổng O(S*k). Bộ nhớ O(S).",
    proof: "Cache được điền sau khi trạng thái được giải; mọi lời gọi trùng trả cùng kết quả vì hàm thuần túy theo trạng thái.",
    code: `#include <bits/stdc++.h>
using namespace std;
vector<long long> memo;

long long fib(int n) {
    if (memo[n] != -1) return memo[n];
    if (n <= 1) return memo[n] = n;
    return memo[n] = fib(n - 1) + fib(n - 2);
}

int main() {
    int n; cin >> n;
    memo.assign(n + 1, -1);
    cout << fib(n) << '\\n';
}
`,
    edge: "Trạng thái có thể có giá trị hợp lệ bằng -1; cần sentinel khác hoặc mảng bool đã tính. Khóa trạng thái phức tạp cần map/tuple.",
    pitfalls: "Quên khởi tạo cache. Cache theo tham số nhưng hàm còn phụ thuộc biến toàn cục thay đổi. Dùng map khi mảng đủ và chậm hơn.",
    optimize: "Dùng mảng thay map khi khóa nhỏ, sentinel riêng, chuyển sang tabulation nếu cần tránh stack sâu.",
    use: "Tối ưu đệ quy, DP trên cây, bài toán có ít trạng thái nhưng nhiều đường dẫn tới trạng thái.",
    trace: ["Nhận diện trạng thái lặp lại", "Chọn cấu trúc cache", "Kiểm tra cache trước khi tính", "Lưu kết quả trước khi trả về"],
    ref: ["CP-Algorithms: Memoization", "https://cp-algorithms.com/dynamic_programming/intro-to-dp.html", "article", "Tham khảo liên hệ giữa đệ quy có nhớ và DP."],
    lessons: ["dp-basics"], problems: ["cses:1097"],
  },
  {
    id: "wiki-cpp-divide-conquer", cat: "cpp-recursion", no: 3,
    title: "Chia để trị và merge sort",
    summary: "Chia bài toán thành nửa độc lập, giải đệ quy rồi trộn kết quả theo lý thuyết Master.",
    tags: ["cpp", "divide-conquer", "merge-sort"], level: "intermediate",
    theory: "Chia để trị gồm chia, giải và trộn. Merge sort chia mảng thành hai nửa, sort từng nửa rồi trộn theo thứ tự. Khác quicksort, merge sort ổn định và có worst case O(n log n).",
    math: "T(n) = 2T(n/2) + O(n). Theo Master theorem với a=2, b=2, f(n)=Theta(n), ta có T(n)=Theta(n log n).",
    example: ["Sắp xếp 4 phần tử", "4 1 3 2", "1 2 3 4", "Chia [4,1] và [3,2], sort từng nửa rồi trộn."],
    cost: "Thời gian O(n log n), bộ nhớ phụ O(n) cho mảng trộn. Stable do trộn lấy phần tử bằng nhau từ nửa trái trước.",
    proof: "Quy nạp: hai nửa đã sort đúng; phép trộn luôn lấy phần tử nhỏ nhất còn lại nên dãy sau trộn đúng và chứa đủ phần tử.",
    code: `#include <bits/stdc++.h>
using namespace std;

void mergeSort(vector<int>& a, int l, int r) {
    if (r - l <= 1) return;
    int m = l + (r - l) / 2;
    mergeSort(a, l, m);
    mergeSort(a, m, r);
    vector<int> tmp;
    tmp.reserve(r - l);
    int i = l, j = m;
    while (i < m || j < r) {
        if (j >= r || (i < m && a[i] <= a[j])) tmp.push_back(a[i++]);
        else tmp.push_back(a[j++]);
    }
    for (int k = 0; k < (int)tmp.size(); ++k) a[l + k] = tmp[k];
}

int main() {
    vector<int> a = {4, 1, 3, 2};
    mergeSort(a, 0, (int)a.size());
    for (int x : a) cout << x << ' ';
}
`,
    edge: "Mảng rỗng hoặc một phần tử. Chỉ số giữa tính bằng l+(r-l)/2 để tránh tràn. Trộn sai điều kiện `<=` làm mất tính ổn định.",
    pitfalls: "Cấp phát vector tmp trong mỗi lần trộn gây nhiều allocation; dùng buffer chung. Quên copy lại vào mảng gốc.",
    optimize: "Dùng một buffer phụ duy nhất, switch sang insertion sort cho đoạn nhỏ, dùng std::inplace_merge nếu phù hợp.",
    use: "Sắp xếp ổn định, đếm inversion, bài toán chia để trị như closest pair.",
    trace: ["Chia mảng tại trung điểm", "Gọi đệ quy hai nửa", "Trộn hai dãy đã sort", "Copy kết quả vào đoạn hiện tại"],
    ref: ["CP-Algorithms: Merge sort", "https://cp-algorithms.com/sorting/merge-sort.html", "article", "Tham khảo cài đặt và biến thể."],
    lessons: ["sorting"], problems: ["cses:1645"],
  },
  {
    id: "wiki-cpp-generate-subsets-permutations", cat: "cpp-backtracking", no: 1,
    title: "Sinh tập con và hoán vị",
    summary: "Dùng đệ quy/quay lui để liệt kê mọi tập con hoặc hoán vị với thứ tự rõ ràng.",
    tags: ["cpp", "backtracking", "subsets", "permutations"], level: "intermediate",
    theory: "Mỗi phần tử có hai lựa chọn: lấy hoặc không lấy, nên có 2^n tập con. Hoán vị chọn phần tử chưa dùng ở mỗi vị trí, nên có n! hoán vị. Bitmask là cách biểu diễn tập con gọn: bit i bật nghĩa là lấy a[i].",
    math: "Tổng số tập con là 2^n theo nguyên lý nhân; số hoán vị là n! vì vị trí đầu có n chọn, vị trí sau n-1, v.v.",
    example: ["Tập con của [1,2]", "1 2", "{} {1} {2} {1,2}", "Bitmask từ 0 đến 3 tạo đúng bốn tập con."],
    cost: "Sinh tập con O(n*2^n) nếu in từng tập; sinh hoán vị O(n*n!). Đây là bậc không thể cải thiện khi cần liệt kê tất cả.",
    proof: "Mỗi mask từ 0 đến 2^n-1 tương ứng duy nhất với một tập con qua ánh xạ bit, nên không trùng không sót.",
    code: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n; cin >> n;
    vector<int> a(n);
    for (int& x : a) cin >> x;
    for (int mask = 0; mask < (1 << n); ++mask) {
        for (int i = 0; i < n; ++i) {
            if (mask & (1 << i)) cout << a[i] << ' ';
        }
        cout << '\\n';
    }
}
`,
    edge: "n >= 31 tràn `1 << n`; dùng 1LL. Ban đầu nên sort input nếu cần thứ tự từ điển. Tập con rỗng thường cần được giữ.",
    pitfalls: "Dùng `1 << n` với n lớn. Thay đổi mảng trong lúc sinh hoán vị. Quên đánh dấu visited khi backtrack.",
    optimize: "Dùng bitmask thay vector khi cần lưu trạng thái, sinh next_permutation nếu cần thứ tự từ điển, cắt tỉa sớm khi có điều kiện.",
    use: "Bài n nhỏ, kiểm thử brute force, DP bitmask và bài toán tập con.",
    trace: ["Chọn cơ chế bitmask hay đệ quy", "Duyệt mọi mask", "Kiểm tra bit để lấy phần tử", "In hoặc xử lý tập con"],
    ref: ["CP-Algorithms: Iterating over subsets", "https://cp-algorithms.com/algebra/all-submasks.html", "article", "Tham khảo kỹ thuật duyệt tập con."],
    lessons: ["recursion"], problems: ["cses:1622"],
  },
  {
    id: "wiki-cpp-backtracking-pruning", cat: "cpp-backtracking", no: 2,
    title: "Quay lui có cắt tỉa",
    summary: "Xây lời giải từng phần, kiểm tra tính hợp lệ sớm và quay lui ngay khi nhánh không còn hy vọng.",
    tags: ["cpp", "backtracking", "pruning"], level: "intermediate",
    theory: "Quay lui là DFS trên không gian ứng viên: chọn, đánh dấu đã dùng, đi sâu, rồi bỏ đánh dấu. Cắt tỉa thêm điều kiện bound để dừng nhánh trước khi đi hết cây tìm kiếm.",
    math: "Nếu tại độ sâu k có cận trên bestPossible(k) <= bestFound, mọi phần tử trong nhánh đó không thể cải thiện đáp án, nên cắt. Độ đúng của cắt nằm ở việc chứng minh cận trên.",
    example: ["Tổng lớn nhất không vượt k", "2 4 6, k=7", "6", "Khi tổng hiện tại cộng phần tử lớn còn lại vẫn <= best, dừng nhánh."],
    cost: "Worst case vẫn O(n!) hoặc O(2^n); cắt tỉa giảm số nút thực sự duyệt nhưng không đổi bậc lý thuyết nếu không có cận mạnh.",
    proof: "Mỗi nhánh bị cắt phải có chứng minh rằng mọi hoàn thành của prefix đó đều không thỏa hoặc không tốt hơn đáp án hiện tại.",
    code: `#include <bits/stdc++.h>
using namespace std;

int n, target, best = INT_MIN;
vector<int> a;

void tryAdd(int idx, int sum) {
    if (sum > target) return;
    best = max(best, sum);
    if (idx == n) return;
    if (sum + accumulate(a.begin() + idx, a.end(), 0) <= best) return;
    tryAdd(idx + 1, sum + a[idx]);
    tryAdd(idx + 1, sum);
}

int main() {
    cin >> n >> target;
    a.resize(n);
    for (int& x : a) cin >> x;
    sort(a.rbegin(), a.rend());
    tryAdd(0, 0);
    cout << best << '\\n';
}
`,
    edge: "Target âm hoặc tổng vượt int. Cận trên quá lỏng thì cắt gần như vô dụng; quá chặt thì cắt nhầm đáp án.",
    pitfalls: "Quên bỏ đánh dấu visited sau khi quay lui. Cắt dựa trên cận dưới khi đang tìm max. Không sort trước khi dùng bound đơn giản.",
    optimize: "Sort theo hướng có lợi, dùng cận chặt hơn (suffix sum/DP relax), đổi sang iterative nếu stack sâu.",
    use: "Bài chọn/hoán vị n vừa, Sudoku, bài toán cái túi nhỏ và kiểm tra tồn tại cấu hình.",
    trace: ["Chọn prefix hợp lệ", "Tính cận trên cho nhánh", "So với đáp án hiện tại", "Quay lui nếu không cải thiện"],
    ref: ["CP-Algorithms: Backtracking", "https://cp-algorithms.com/backtracking/", "article", "Tham khảo cấu trúc cây tìm kiếm."],
    lessons: ["backtracking"], problems: ["cses:1622"],
  },
  {
    id: "wiki-cpp-branch-bound", cat: "cpp-backtracking", no: 3,
    title: "Nhánh cận cơ bản",
    summary: "Giống quay lui nhưng dùng cận trên/thấp nhất để loại nhánh khi lời giải tốt nhất hiện tại đủ tốt.",
    tags: ["cpp", "branch-and-bound", "optimization"], level: "advanced",
    theory: "Nhánh cận duyệt cây tìm kiếm như quay lui, nhưng tại mỗi nút tính bound cho giá trị tốt nhất có thể đạt được trong nhánh. Nếu bound không vượt quá đáp án hiện tại, cắt nhánh. Bound càng chặt thì cây càng nhỏ.",
    math: "Với bài toán tối thiểu hóa, lowerBound(node) > best thì cắt. Với bài toán tối đa hóa, upperBound(node) < best thì cắt. Đây là hệ quả của việc mọi phần tử trong nhánh đều bị chặn bởi cận.",
    example: ["TSP nhỏ", "4 thành phố", "Đường ngắn nhất", "Lower bound bằng tổng cạnh nhỏ nhất từng đỉnh, cắt nếu đã vượt best."],
    cost: "Worst case vẫn hàm mũ, nhưng số nút duyệt thường giảm mạnh nhờ bound chất lượng cao.",
    proof: "Nếu bound là cận đúng (không lạc quan quá mức) thì mọi nghiệm trong nhánh không tốt hơn best, nên loại an toàn.",
    code: `#include <bits/stdc++.h>
using namespace std;

struct State {
    int mask, last, cost;
    bool operator>(const State& other) const { return cost > other.cost; }
};

int main() {
    int n; cin >> n;
    vector<vector<int>> w(n, vector<int>(n));
    for (auto& row : w) for (int& x : row) cin >> x;
    priority_queue<State, vector<State>, greater<State>> pq;
    pq.push({1, 0, 0});
    int best = INT_MAX;
    while (!pq.empty()) {
        auto [mask, last, cost] = pq.top(); pq.pop();
        if (cost >= best) continue;
        if (mask == (1 << n) - 1) { best = min(best, cost); continue; }
        for (int nxt = 0; nxt < n; ++nxt) {
            if (!(mask & (1 << nxt))) {
                pq.push({mask | (1 << nxt), nxt, cost + w[last][nxt]});
            }
        }
    }
    cout << best << '\\n';
}
`,
    edge: "Bound sai làm cắt nhầm đáp án. Best chưa tồn tại cần khởi tạo infinity. Đồ thị không đầy đủ cần xử lý cạnh không tồn tại.",
    pitfalls: "Dùng bound lạc quan quá mức. Quên cập nhật best ngay khi gặp nghiệm. Nhầm chiều so sánh min/max.",
    optimize: "Kết hợp bound với heuristic A*, dùng priority queue tốt, precompute suffix/min edge cho bound chặt hơn.",
    use: "TSP nhỏ, bài gán, tối ưu tổ hợp khi chưa có DP polynomial.",
    trace: ["Định nghĩa trạng thái và cận", "Chọn nhánh có cận tốt nhất", "Cập nhật best", "Cắt các nhánh kém hơn best"],
    ref: ["CP-Algorithms: Branch and bound", "https://cp-algorithms.com/", "article", "Tham khảo ý tưởng chung; code tự biên soạn."],
    lessons: ["backtracking"], problems: ["cses:1072"],
  },
  {
    id: "wiki-cpp-dp-1d", cat: "cpp-dp", no: 1,
    title: "Quy hoạch động 1 chiều",
    summary: "Từ đệ quy có nhớ sang mảng một chiều với công thức truy hồi và thứ tự tính rõ ràng.",
    tags: ["cpp", "dp", "lis"], level: "intermediate",
    theory: "DP 1D dùng một mảng dp[i] lưu đáp án cho trạng thái i. Công thức truy hồi biểu diễn dp[i] qua các trạng thái trước đó. Ví dụ Fibonacci: dp[i]=dp[i-1]+dp[i-2]; LIS O(n^2): dp[i]=1+max(dp[j]) với j<i và a[j]<a[i].",
    math: "Độ dài dãy con tăng dài nhất kết thúc tại i bằng 1 cộng max của mọi j hợp lệ trước i. Lấy max toàn mảng cho đáp án cuối.",
    example: ["LIS của [3,1,2,4]", "3 1 2 4", "3", "Dãy 1,2,4 dài 3; dp = [1,1,2,3]."],
    cost: "Fibonacci O(n), LIS cơ bản O(n^2). LIS tối ưu với patience sorting O(n log n). Bộ nhớ O(n), có thể rút gọn cho Fibonacci.",
    proof: "Quy nạp theo i: mọi dãy con kết thúc tại i khi bỏ phần tử cuối là dãy con kết thúc tại j<i, nên lấy max là đúng.",
    code: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n; cin >> n;
    vector<int> a(n), dp(n, 1);
    for (int& x : a) cin >> x;
    for (int i = 0; i < n; ++i) {
        for (int j = 0; j < i; ++j) {
            if (a[j] < a[i]) dp[i] = max(dp[i], dp[j] + 1);
        }
    }
    cout << *max_element(dp.begin(), dp.end()) << '\\n';
}
`,
    edge: "Dãy rỗng. Phần tử bằng nhau không tạo dãy tăng nghiêm ngặt; dùng <= nếu cần không giảm. Truy hồi cần trạng thái âm.",
    pitfalls: "Tính dp[i] trước khi dp[j] sẵn sàng. Quên khởi tạo dp[i]=1. Nhầm dãy con liên tiếp với dãy con không liên tiếp.",
    optimize: "Dùng patience sorting cho LIS, rút gọn bộ nhớ khi truy hồi chỉ dùng vài trạng thái, dùng prefix max khi công thức cho phép.",
    use: "Bài toán dãy, tối ưu từng vị trí, nền tảng cho DP 2D và DP trên cây.",
    trace: ["Định nghĩa dp[i]", "Viết công thức theo i-1..", "Khởi tạo giá trị base", "Lấy max/min cuối cùng"],
    ref: ["CP-Algorithms: Dynamic Programming", "https://cp-algorithms.com/dynamic_programming/intro-to-dp.html", "article", "Tham khảo phương pháp đặt trạng thái."],
    lessons: ["dp-basics"], problems: ["cses:1097"],
  },
  {
    id: "wiki-cpp-dp-2d", cat: "cpp-dp", no: 2,
    title: "Quy hoạch động 2 chiều trên lưới",
    summary: "Giải bài đường đi/ô trên ma trận bằng trạng thái (i,j) và truy hồi từ neighbour hợp lệ.",
    tags: ["cpp", "dp", "grid"], level: "intermediate",
    theory: "DP 2D dùng dp[i][j] cho đáp án tại ô (i,j). Với đường đi từ trái/trên, dp[i][j] = cost(i,j) + min(dp[i-1][j], dp[i][j-1]). Nếu có vật cản, gán giá trị vô cực cho ô không thể tới.",
    math: "Số đường đi từ (0,0) tới (i,j) khi chỉ đi xuống/phải là C(i+j, i), nhưng DP tính trực tiếp trong O(i*j) và dễ thêm vật cản.",
    example: ["Lưới 2x2, ô cuối cost 1", "1 2 / 3 1", "4", "Đường 1->2->1 có tổng 4."],
    cost: "Thời gian O(n*m), bộ nhớ O(n*m); có thể rút gọn thành O(m) nếu chỉ cần hàng trước.",
    proof: "Mọi đường đi tới (i,j) trước đó phải đi qua (i-1,j) hoặc (i,j-1); lấy tốt nhất trong hai trường hợp rồi cộng chi phí ô hiện tại.",
    code: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n, m; cin >> n >> m;
    vector<vector<int>> a(n, vector<int>(m));
    for (auto& row : a) for (int& x : row) cin >> x;
    const int INF = 1e9;
    vector<vector<int>> dp(n, vector<int>(m, INF));
    for (int i = 0; i < n; ++i) {
        for (int j = 0; j < m; ++j) {
            if (a[i][j] == -1) continue;
            if (i == 0 && j == 0) dp[i][j] = a[i][j];
            else {
                if (i > 0) dp[i][j] = min(dp[i][j], dp[i - 1][j] + a[i][j]);
                if (j > 0) dp[i][j] = min(dp[i][j], dp[i][j - 1] + a[i][j]);
            }
        }
    }
    cout << (dp[n - 1][m - 1] >= INF ? -1 : dp[n - 1][m - 1]) << '\\n';
}
`,
    edge: "Ô bắt đầu hoặc ô kết thúc bị chặn. n hoặc m bằng 0. Chi phí ân hoặc tổng vượt int.",
    pitfalls: "Cộng vào dp INF gây tràn; kiểm tra INF trước. Quên xử lý hàng/cột đầu. Nhầm hướng đi cho phép.",
    optimize: "Dùng mảng cuộn 1 chiều, tiền xử lý prefix tối ưu nếu cost có dạng đặc biệt, dùng Dijkstra nếu có trọng số tùy ý và đi lại được.",
    use: "Đường đi có vật cản, so sánh chuỗi, bài toán chọn ô và ma trận chi phí.",
    trace: ["Định nghĩa trạng thái ô", "Xử lý hàng/cột biên", "Truy từ neighbour", "Đọc đáp án tại ô đích"],
    ref: ["CP-Algorithms: DP on grids", "https://cp-algorithms.com/", "article", "Tham khảo ý tưởng; cài đặt tự biên soạn."],
    lessons: ["dp-basics"], problems: ["cses:1145"],
  },
  {
    id: "wiki-cpp-knapsack", cat: "cpp-dp", no: 3,
    title: "Knapsack 0/1 và tối ưu bộ nhớ",
    summary: "Chọn đồ vật mỗi cái tối đa một lần bằng DP theo trọng lượng, sau đó rút gọn về một mảng.",
    tags: ["cpp", "dp", "knapsack"], level: "intermediate",
    theory: "dp[w] là giá trị lớn nhất đạt được với trọng lượng không vượt w. Với mỗi đồ vật (weight, value), cập nhật w từ W xuống weight: dp[w] = max(dp[w], dp[w-weight]+value). Đi ngược giúp mỗi đồ vật chỉ được dùng một lần.",
    math: "Công thức 2D: dp[i][w] = max(dp[i-1][w], dp[i-1][w-weight_i]+value_i). Chiều ngược trong mảng 1D mô phỏng chính xác dp[i-1] vì dp[w-weight] chưa bị ghi đè trong lần lặp hiện tại.",
    example: ["Ba đồ, tải trọng 5", "2:3, 3:4, 4:5", "7", "Chọn đồ 2kg và 3kg, tổng giá trị 7."],
    cost: "O(n*W) thời gian, O(W) bộ nhớ sau tối ưu. W lớn (10^9) thì không dùng DP này.",
    proof: "Với mỗi đồ vật, ta xét đúng hai khả năng: không lấy hoặc lấy. Cập nhật ngược đảm bảo lấy đồ vật hiện tại chỉ một lần.",
    code: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n, W; cin >> n >> W;
    vector<int> dp(W + 1, 0);
    for (int i = 0; i < n; ++i) {
        int wt, val; cin >> wt >> val;
        for (int w = W; w >= wt; --w) {
            dp[w] = max(dp[w], dp[w - wt] + val);
        }
    }
    cout << dp[W] << '\\n';
}
`,
    edge: "weight bằng 0 nhưng value dương: đi ngược từ W về 0 vẫn cộng đúng một lần mỗi đồ. W = 0. Giá trị âm.",
    pitfalls: "Đi từ wt lên W biến thành unbounded knapsack. Quên ép kiểu long long khi value lớn. Khởi tạo dp sai khi yêu cầu đúng trọng lượng W.",
    optimize: "Dùng bitset cho knapsack đếm tồn tại, chia theo giá trị nếu W quá lớn, dùng meet-in-the-middle cho n nhỏ W lớn.",
    use: "Bài chọn tài nguyên, phân bổ ngân sách và bài toán tập con có ràng buộc trọng lượng.",
    trace: ["Định nghĩa dp theo trọng lượng", "Duyệt từng đồ vật", "Cập nhật ngược để dùng một lần", "Lấy dp[W] làm đáp án"],
    ref: ["CP-Algorithms: Knapsack", "https://cp-algorithms.com/dynamic_programming/knapsack.html", "article", "Tham khảo các biến thể knapsack."],
    lessons: ["knapsack"], problems: ["cses:1096"],
  },
  {
    id: "wiki-cpp-stack-queue", cat: "cpp-data-structures", no: 1,
    title: "Stack, queue và deque",
    summary: "Chọn cấu trúc LIFO/FIFO phù hợp cho DFS, BFS, ngoặc và bài toán hai đầu.",
    tags: ["cpp", "stack", "queue", "deque"], level: "beginner",
    theory: "stack thêm/xóa ở một đầu (LIFO), queue thêm ở cuối xóa ở đầu (FIFO), deque thao tác được cả hai đầu. Cả ba đều có push/pop O(1). Dùng stack cho DFS lặp và kiểm tra ngoặc, queue cho BFS, deque cho sliding window.",
    math: "Mỗi phần tử vào đúng một lần và ra đúng một lần nên tổng thao tác O(n), bất kể thứ tự LIFO hay FIFO.",
    example: ["Kiểm tra ngoặc", "()[]", "Hop le", "Đẩy ngoặc mở, gặp ngoặc đóng thì so với đỉnh stack."],
    cost: "push/pop/top/front O(1). Duyệt toàn bộ O(n). std::stack không có iterator, cần copy để duyệt.",
    proof: "Stack bảo đảm phần tử gần nhất được xử lý trước; với ngoặc, phần tử đó chính là ngoặc mở chưa đóng gần nhất.",
    code: `#include <bits/stdc++.h>
using namespace std;

int main() {
    string s; cin >> s;
    stack<char> st;
    for (char c : s) {
        if (c == '(' || c == '[') st.push(c);
        else {
            if (st.empty()) { cout << "That bai\\n"; return 0; }
            char open = st.top(); st.pop();
            if ((c == ')' && open != '(') || (c == ']' && open != '[')) {
                cout << "That bai\\n"; return 0;
            }
        }
    }
    cout << (st.empty() ? "Hop le" : "That bai") << '\\n';
}
`,
    edge: "Stack rỗng khi pop. Queue rỗng khi front. Chuỗi độ dài lẻ chắc chắn sai với ngoặc đơn.",
    pitfalls: "Gọi top()/front() khi rỗng. Dùng queue cho DFS rồi thứ tự bị đảo. Dùng std::stack khi cần duyệt giữa.",
    optimize: "Dùng vector làm stack khi cần iterator, deque làm queue mặc định, reserve khi biết trước kích thước.",
    use: "DFS/BFS lặp, kiểm tra ngoặc, sliding window, parse biểu thức.",
    trace: ["Đẩy trạng thái ban đầu", "Pop phần tử đầu ra", "Push các trạng thái mới", "Dừng khi cấu trúc rỗng"],
    ref: ["cppreference: std::stack", "https://en.cppreference.com/w/cpp/container/stack", "docs", "Tài liệu chuẩn của stack/queue/deque."],
    lessons: ["stack-queue"], problems: ["cses:1069"],
  },
  {
    id: "wiki-cpp-heap", cat: "cpp-data-structures", no: 2,
    title: "Heap và priority_queue",
    summary: "Dùng heap để lấy phần tử nhỏ/lớn nhất nhanh và cập nhật tập ứng viên động.",
    tags: ["cpp", "heap", "priority-queue"], level: "intermediate",
    theory: "Heap là cây nhị phân hoàn chỉnh thỏa mãn mỗi nút không lớn hơn con (min-heap) hoặc không nhỏ hơn con (max-heap). priority_queue mặc định là max-heap. push/pop/top tốn O(log n), top O(1).",
    math: "Chiều cao heap với n phần tử là floor(log2 n), nên mỗi lần sift_up/sift_down tối đa O(log n).",
    example: ["Lấy phần tử lớn nhất", "3 9 2", "9", "max-heap đặt 9 lên đỉnh; pop trả 9."],
    cost: "Xây heap từ vector O(n) với make_heap, push/pop O(log n), top O(1), duyệt không theo thứ tự.",
    proof: "Bất biến heap được duy trì sau mỗi push/pop bằng cách đổi phần tử lên/xuống cho đến khi quan hệ cha-con đúng.",
    code: `#include <bits/stdc++.h>
using namespace std;

int main() {
    priority_queue<int> maxHeap;
    priority_queue<int, vector<int>, greater<int>> minHeap;
    for (int x : {3, 9, 2}) { maxHeap.push(x); minHeap.push(x); }
    cout << maxHeap.top() << ' ' << minHeap.top() << '\\n';
    maxHeap.pop();
    cout << maxHeap.top() << '\\n';
}
`,
    edge: "Heap rỗng khi top. Phần tử bằng nhau không có thứ tự ổn định. So sánh tùy biến cần strict weak ordering.",
    pitfalls: "Nhầm priority_queue mặc định là min-heap. Dùng greater<> nhưng quên include functional. Pop rồi vẫn dùng top cũ.",
    optimize: "Dùng constructor từ vector để xây heap O(n), lưu pair để tie-break, dùng reserve cho vector đáy.",
    use: "Dijkstra, Huffman, chọn k phần tử lớn nhất, lịch trình và median động.",
    trace: ["Chọn min-heap hay max-heap", "Đẩy phần tử mới", "Điều chỉnh heap", "Lấy đỉnh khi cần"],
    ref: ["cppreference: std::priority_queue", "https://en.cppreference.com/w/cpp/container/priority_queue", "docs", "Tài liệu chuẩn của priority_queue."],
    lessons: ["stack-queue"], problems: ["cses:1072"],
  },
  {
    id: "wiki-cpp-dsu", cat: "cpp-data-structures", no: 3,
    title: "Disjoint Set Union",
    summary: "Quản lý các nhóm không giao bằng find/path compression và union by size.",
    tags: ["cpp", "dsu", "union-find"], level: "intermediate",
    theory: "DSU lưu mỗi phần tử trỏ tới một đại diện nhóm. find đi theo cha đến gốc, union nối gốc nhóm nhỏ vào gốc nhóm lớn. Path compression làm mọi nút trên đường đi trỏ thẳng tới gốc, giúp thao tác gần O(1) khấu hao.",
    math: "Với union by size và path compression, độ phức tạp khấu hao là O(alpha(n)), alpha là hàm Ackermann nghịch, thực tế <= 4 với mọi n khả thi.",
    example: ["Gom nhóm 5 đỉnh", "1-2, 3-4, 2-4", "3 nhóm", "Sau các union, 1,2,3,4 cùng nhóm; 5 đứng riêng."],
    cost: "Mỗi find/union O(alpha(n)) khấu hao, O(n) bộ nhớ cho parent/size.",
    proof: "Union by size đảm bảo chiều cao cây tăng khi kích thước nhân đôi, nên độ sâu logarit; path compression làm phẳng đường đi, cho cận khấu hao Ackermann nghịch.",
    code: `#include <bits/stdc++.h>
using namespace std;

struct DSU {
    vector<int> parent, sz;
    DSU(int n) : parent(n), sz(n, 1) { iota(parent.begin(), parent.end(), 0); }
    int find(int x) {
        if (parent[x] == x) return x;
        return parent[x] = find(parent[x]);
    }
    bool unite(int a, int b) {
        a = find(a); b = find(b);
        if (a == b) return false;
        if (sz[a] < sz[b]) swap(a, b);
        parent[b] = a; sz[a] += sz[b];
        return true;
    }
};

int main() {
    DSU dsu(5);
    dsu.unite(0, 1); dsu.unite(2, 3); dsu.unite(1, 3);
    cout << dsu.find(0) << ' ' << dsu.find(4) << '\\n';
}
`,
    edge: "Chỉ số âm hoặc vượt n. Gộp chính nó. Cần lưu thông tin nhóm khác (tổng, max) thì phải cập nhật tại gốc.",
    pitfalls: "Gọi find trước khi khởi tạo parent. Quên union by size gây cây sâu. Dùng size cũ sau khi gộp.",
    optimize: "Dùng rank thay size nếu muốn, path compression iterative nếu lo stack, lưu thêm min/max tại gốc.",
    use: "Thành phần liên thông, Kruskal, bài toán gán nhãn và kiểm tra chu trình trong đồ thị vô hướng.",
    trace: ["Khởi tạo mỗi đỉnh là nhóm riêng", "find hai gốc", "Nối gốc nhỏ vào gốc lớn", "Compression trên đường đi"],
    ref: ["CP-Algorithms: Disjoint Set Union", "https://cp-algorithms.com/data_structures/disjoint_set_union.html", "article", "Tham khảo chứng minh và biến thể."],
    lessons: ["union-find"], problems: ["cses:1734"],
  },
  {
    id: "wiki-cpp-fenwick-segment", cat: "cpp-data-structures", no: 4,
    title: "Fenwick tree và segment tree",
    summary: "So sánh hai cấu trúc cho truy vấn đoạn: Fenwick gọn cho prefix sum, segment tree linh hoạt cho min/max và lazy.",
    tags: ["cpp", "fenwick", "segment-tree"], level: "advanced",
    theory: "Fenwick tree lưu các tổng trên đoạn được phân rã theo bit thấp nhất của chỉ số, hỗ trợ cộng điểm và hỏi prefix trong O(log n). Segment tree lưu mỗi nút là giá trị của một đoạn, hỗ trợ query/update O(log n) và mở rộng sang lazy propagation cho cập nhật đoạn.",
    math: "Fenwick dùng i += i & -i để đi lên và i -= i & -i để đi xuống; mỗi bước tăng ít nhất một bit bật nên tối đa log n bước. Segment tree có độ cao log n.",
    example: ["Cộng điểm và hỏi tổng", "n=8, cộng a[3]+=5, hỏi sum(1..5)", "5", "Fenwick prefix(5)-prefix(0) trả 5."],
    cost: "Fenwick O(log n) mỗi thao tác, O(n) bộ nhớ. Segment tree O(log n), O(4n) bộ nhớ, lazy thêm O(1) mỗi nút.",
    proof: "Fenwick đúng vì mỗi prefix sum được phân thành các khối rời nhau do bit thấp nhất xác định; segment tree đúng vì mỗi đoạn query được phân rã thành các nút rời nhau phủ đúng đoạn.",
    code: `#include <bits/stdc++.h>
using namespace std;

struct Fenwick {
    int n; vector<long long> bit;
    Fenwick(int n) : n(n), bit(n + 1, 0) {}
    void add(int idx, long long val) {
        for (++idx; idx <= n; idx += idx & -idx) bit[idx] += val;
    }
    long long sumPrefix(int idx) {
        long long r = 0;
        for (++idx; idx > 0; idx -= idx & -idx) r += bit[idx];
        return r;
    }
    long long rangeSum(int l, int r) { return sumPrefix(r) - (l ? sumPrefix(l - 1) : 0); }
};

int main() {
    Fenwick fw(8);
    fw.add(3, 5);
    cout << fw.rangeSum(1, 5) << '\\n';
}
`,
    edge: "Chỉ số 0-based cần ++. Tổng vượt long long. Segment tree cần lazy khi update đoạn nhiều lần.",
    pitfalls: "Nhầm Fenwick hỗ trợ update đoạn trực tiếp. Quên xử lý l=0 trong rangeSum. Segment tree không push lazy trước khi đi xuống.",
    optimize: "Dùng Fenwick cho cộng điểm/tổng đoạn, segment tree cho min/max/lazy, iterative segment tree để giảm hằng số.",
    use: "Truy vấn tổng động, đếm inversion, cập nhật đoạn và bài toán range query lớn.",
    trace: ["Xác định phép toán đoạn", "Chọn Fenwick hay segment tree", "Cập nhật tại vị trí/đoạn", "Phân rã query thành khối rời"],
    ref: ["CP-Algorithms: Fenwick tree", "https://cp-algorithms.com/data_structures/fenwick.html", "article", "Tham khảo Fenwick và segment tree."],
    lessons: ["fenwick-tree", "segment-tree"], problems: ["cses:1660"],
  },
  {
    id: "wiki-cpp-graph-bfs", cat: "cpp-graph", no: 1,
    title: "Biểu diễn đồ thị và BFS",
    summary: "Lưu danh sách kề và dùng BFS để tìm đường đi ngắn nhất trên đồ thị không trọng số.",
    tags: ["cpp", "graph", "bfs"], level: "intermediate",
    theory: "Đồ thị thường lưu bằng danh sách kề vector<vector<int>>. BFS bắt đầu từ đỉnh nguồn, dùng queue, đánh dấu visited ngay khi đẩy để tránh vào lại. Khi tất cả cạnh có trọng số bằng 1, BFS tìm số cạnh ít nhất tới mỗi đỉnh.",
    math: "BFS xử lý các đỉnh theo khoảng cách tăng dần từ nguồn. Khi một đỉnh được pop lần đầu, dist[đỉnh] là nhỏ nhất.",
    example: ["Đồ thị 4 đỉnh", "1-2, 2-3, 1-3", "dist(3)=1", "Từ 1 đi trực tiếp tới 3 nên ngắn hơn đường 1-2-3."],
    cost: "O(V+E) thời gian, O(V) cho queue/dist/visited, O(V+E) cho danh sách kề.",
    proof: "Queue chứa các đỉnh theo dist không giảm; nếu có đường ngắn hơn tới đỉnh đã pop thì đỉnh trung gian của đường đó phải được pop sớm hơn, mâu thuẫn.",
    code: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n, m; cin >> n >> m;
    vector<vector<int>> adj(n + 1);
    for (int i = 0; i < m; ++i) {
        int u, v; cin >> u >> v;
        adj[u].push_back(v); adj[v].push_back(u);
    }
    vector<int> dist(n + 1, -1);
    queue<int> q;
    dist[1] = 0; q.push(1);
    while (!q.empty()) {
        int u = q.front(); q.pop();
        for (int v : adj[u]) {
            if (dist[v] == -1) { dist[v] = dist[u] + 1; q.push(v); }
        }
    }
    for (int i = 1; i <= n; ++i) cout << dist[i] << ' ';
}
`,
    edge: "Đồ thị không liên thông có đỉnh dist = -1. Đỉnh nguồn không tồn tại. Cạnh tự khép và cạnh trùng.",
    pitfalls: "Đánh dấu visited lúc pop thay vì lúc push gây đẩy trùng. Dùng BFS cho đồ thị có trọng số. Quên hướng cạnh với đồ thị có hướng.",
    optimize: "Dùng vector reserve cho kề nếu biết bậc, dùng deque nếu cần 0-1 BFS, lưu parent để truy lại đường đi.",
    use: "Đường đi ngắn nhất không trọng số, thành phần liên thông, lan truyền và tìm level trong cây.",
    trace: ["Khởi tạo dist = -1", "Đẩy nguồn vào queue", "Pop đỉnh và duyệt kề", "Gán dist khi lần đầu gặp"],
    ref: ["CP-Algorithms: BFS", "https://cp-algorithms.com/graph/breadth-first-search.html", "article", "Tham khảo BFS và các biến thể."],
    lessons: ["bfs"], problems: ["cses:1130"],
  },
  {
    id: "wiki-cpp-graph-dfs", cat: "cpp-graph", no: 2,
    title: "DFS, thành phần liên thông và chu trình",
    summary: "Dùng DFS để thăm sâu, đếm component và phát hiện chu trình trong đồ thị.",
    tags: ["cpp", "graph", "dfs"], level: "intermediate",
    theory: "DFS đi sâu càng xa càng tốt trước khi quay lui. Trong đồ thị vô hướng, cạnh tới đỉnh đã thăm nhưng không phải cha hiện tại là dấu hiệu chu trình. Trong đồ thị có hướng cần màu trắng/xám/đen để phân biệt back edge.",
    math: "Mỗi đỉnh và mỗi cạnh được xét hằng số lần nên DFS O(V+E). Thời gian vào/ra cho phép suy ra khoảng Euler dùng cho LCA và bridge.",
    example: ["Đếm component", "4 đỉnh, cạnh 1-2, 3-4", "2 component", "DFS từ 1 thăm {1,2}; DFS tiếp từ 3 thăm {3,4}."],
    cost: "O(V+E), O(V) cho visited/stack. Đệ quy sâu có thể tràn stack; dùng stack lặp nếu cần.",
    proof: "Từ một đỉnh chưa thăm, DFS thăm đúng toàn bộ thành phần chứa nó vì mọi đường đi trong thành phần gồm các cạnh sẽ được đệ quy đi theo.",
    code: `#include <bits/stdc++.h>
using namespace std;

int n, m;
vector<vector<int>> adj;
vector<int> color;

bool dfsCycle(int u, int parent) {
    color[u] = 1;
    for (int v : adj[u]) {
        if (v == parent) continue;
        if (color[v] == 1) return true;
        if (color[v] == 0 && dfsCycle(v, u)) return true;
    }
    color[u] = 2;
    return false;
}

int main() {
    cin >> n >> m;
    adj.assign(n + 1, {});
    color.assign(n + 1, 0);
    for (int i = 0; i < m; ++i) {
        int u, v; cin >> u >> v;
        adj[u].push_back(v); adj[v].push_back(u);
    }
    bool cyclic = false;
    for (int i = 1; i <= n; ++i) if (!color[i]) cyclic |= dfsCycle(i, -1);
    cout << (cyclic ? "Co chu trinh" : "Cay") << '\\n';
}
`,
    edge: "Đồ thị có nhiều thành phần. Cạnh song song giữa hai đỉnh tạo chu trình độ dài 2 trong đa đồ thị. Đệ quy sâu.",
    pitfalls: "Bỏ qua parent bằng giá trị nhưng đồ thị có cạnh tự khép. Dùng màu sai cho đồ thị có hướng. Không reset trạng thái giữa các component.",
    optimize: "Dùng iterative DFS, lưu tin/rout để xử lý bridge/articulation, compress adjacency nếu đồ thị dày.",
    use: "Kiểm tra cây, tô pô, bridge/articulation, LCA và duyệt cây.",
    trace: ["Chọn đỉnh chưa thăm", "Đánh dấu đang thăm", "Đi sâu theo kề", "Kết thúc và đánh dấu đã xong"],
    ref: ["CP-Algorithms: DFS", "https://cp-algorithms.com/graph/depth-first-search.html", "article", "Tham khảo DFS và ứng dụng."],
    lessons: ["dfs"], problems: ["cses:2075"],
  },
  {
    id: "wiki-cpp-dijkstra", cat: "cpp-graph", no: 3,
    title: "Dijkstra và đường đi ngắn nhất",
    summary: "Tìm đường đi ngắn nhất trên đồ thị có trọng số không âm bằng priority_queue.",
    tags: ["cpp", "graph", "dijkstra"], level: "intermediate",
    theory: "Dijkstra luôn mở rộng đỉnh có dist nhỏ nhất hiện tại. Khi trọng số không âm, một khi đỉnh được pop, dist của nó là cuối cùng. Mỗi cạnh được relax tối đa một lần thành công.",
    math: "Nếu có đường đi ngắn hơn tới đỉnh u đã pop, đường đó phải đi qua một đỉnh chưa pop có dist nhỏ hơn dist[u], mâu thuẫn với việc pop theo thứ tự tăng.",
    example: ["Ba đỉnh", "1-2(5), 1-3(2), 3-2(1)", "dist(2)=3", "Đi 1->3->2 ngắn hơn trực tiếp 1->2."],
    cost: "O((V+E) log V) với heap, O(V+E) bộ nhớ. Với trọng số nhỏ không âm có thể dùng 0-1 BFS hoặc Dial.",
    proof: "Bất biến: mọi dist là độ dài đường đi thực nào đó và không vượt quá đường đi ngắn nhất. Khi pop đỉnh nhỏ nhất, không còn đường nào ngắn hơn có thể xuất hiện sau này.",
    code: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n, m; cin >> n >> m;
    vector<vector<pair<int,int>>> adj(n + 1);
    for (int i = 0; i < m; ++i) {
        int u, v, w; cin >> u >> v >> w;
        adj[u].push_back({v, w});
    }
    const long long INF = 4e18;
    vector<long long> dist(n + 1, INF);
    priority_queue<pair<long long,int>, vector<pair<long long,int>>, greater<pair<long long,int>>> pq;
    dist[1] = 0; pq.push({0, 1});
    while (!pq.empty()) {
        auto [d, u] = pq.top(); pq.pop();
        if (d != dist[u]) continue;
        for (auto [v, w] : adj[u]) {
            if (dist[v] > d + w) { dist[v] = d + w; pq.push({dist[v], v}); }
        }
    }
    for (int i = 1; i <= n; ++i) cout << (dist[i] == INF ? -1 : dist[i]) << ' ';
}
`,
    edge: "Trọng số âm làm Dijkstra sai. Đỉnh không tới được. Tổng đường đi vượt int. Cạnh trùng.",
    pitfalls: "Không bỏ qua stale entry trong heap. Dùng visited thay vì so sánh d != dist[u]. Quên long long.",
    optimize: "Dùng binary heap đủ tốt; với đồ thị dày có thể dùng Fibonacci heap lý thuyết; thêm parent để truy đường đi.",
    use: "Đường đi ngắn nhất, bài toán minimizing cost, làm bước tiền xử lý cho nhiều thuật toán.",
    trace: ["Khởi tạo dist INF", "Push nguồn với dist 0", "Pop đỉnh nhỏ nhất", "Relax các cạnh kề"],
    ref: ["CP-Algorithms: Dijkstra", "https://cp-algorithms.com/graph/dijkstra.html", "article", "Tham khảo chứng minh và cài đặt."],
    lessons: ["dijkstra"], problems: ["cses:1195"],
  },
  {
    id: "wiki-cpp-mst", cat: "cpp-graph", no: 4,
    title: "Cây khung nhỏ nhất: Kruskal và Prim",
    summary: "Nối các đỉnh với tổng trọng số nhỏ nhất bằng DSU hoặc heap theo đỉnh đã chọn.",
    tags: ["cpp", "graph", "mst", "kruskal"], level: "intermediate",
    theory: "Cây khung nhỏ nhất (MST) là tập n-1 cạnh nối thông đồ thị với tổng trọng số nhỏ nhất. Kruskal sắp cạnh tăng rồi thêm cạnh nếu không tạo chu trình (dùng DSU). Prim bắt đầu từ một đỉnh, mỗi lần thêm cạnh nhỏ nhất nối tập đã chọn với đỉnh ngoài.",
    math: "Cut property: cạnh nhỏ nhất cắt qua một lát cắt bất kỳ luôn thuộc một MST. Kruskal và Prim đều là hệ quả của tính chất này.",
    example: ["Tam giác trọng số 1,2,3", "3 cạnh", "1+2=3", "Chọn hai cạnh nhỏ nhất không tạo chu trình."],
    cost: "Kruskal O(E log E) do sort; Prim O(E log V) với heap. Bộ nhớ O(V+E).",
    proof: "Cut property đảm bảo mỗi lựa chọn tham lam an toàn: tồn tại MST chứa cạnh đã chọn, nên lặp lại cho đến n-1 cạnh cho MST.",
    code: `#include <bits/stdc++.h>
using namespace std;

struct DSU {
    vector<int> p;
    DSU(int n) : p(n + 1) { iota(p.begin(), p.end(), 0); }
    int find(int x) { return p[x] == x ? x : p[x] = find(p[x]); }
    bool unite(int a, int b) {
        a = find(a); b = find(b);
        if (a == b) return false;
        p[b] = a; return true;
    }
};

int main() {
    int n, m; cin >> n >> m;
    vector<tuple<int,int,int>> edges;
    for (int i = 0; i < m; ++i) {
        int u, v, w; cin >> u >> v >> w;
        edges.push_back({w, u, v});
    }
    sort(edges.begin(), edges.end());
    DSU dsu(n);
    long long total = 0; int used = 0;
    for (auto [w, u, v] : edges) {
        if (dsu.unite(u, v)) { total += w; if (++used == n - 1) break; }
    }
    cout << (used == n - 1 ? total : -1) << '\\n';
}
`,
    edge: "Đồ thị không liên thông không có MST. Trọng số âm vẫn dùng được. Cạnh song song và tự khép.",
    pitfalls: "Dùng Prim trên đồ thị không liên thông mà không chạy lại. Kruskal quên sort. Cộng tổng vào int.",
    optimize: "Dùng Prim khi đồ thị dày, Kruskal khi danh sách cạnh dễ sort, sort theo trọng số rồi tới hai đầu để tie-break ổn định.",
    use: "Thiết kế mạng, gom cụm, bài toán minimax path và tiền xử lý cây.",
    trace: ["Sắp cạnh theo trọng số", "Thử thêm cạnh bằng DSU", "Bỏ cạnh tạo chu trình", "Dừng sau n-1 cạnh"],
    ref: ["CP-Algorithms: MST", "https://cp-algorithms.com/graph/mst_kruskal_with_dsU.html", "article", "Tham khảo Kruskal và Prim."],
    lessons: ["mst"], problems: ["cses:1110"],
  },
  {
    id: "wiki-cpp-toposort", cat: "cpp-graph", no: 5,
    title: "Sắp xếp topologically cho DAG",
    summary: "Tìm thứ tự đỉnh sao cho mọi cạnh có hướng đều đi từ đỉnh đứng trước sang sau.",
    tags: ["cpp", "graph", "toposort", "dag"], level: "intermediate",
    theory: "Topological sort chỉ tồn tại trên đồ thị không chu trình có hướng (DAG). Thuật toán Kahn đếm in-degree, đẩy các đỉnh có in-degree 0 vào queue, lấy ra rồi giảm in-degree của kề. Nếu số đỉnh lấy ra ít hơn V thì đồ thị có chu trình.",
    math: "Một DAG luôn có ít nhất một đỉnh in-degree 0; nếu không, đi ngược cạnh mãi sẽ tạo chu trình hoặc vô hạn trong đồ thị hữu hạn.",
    example: ["A->B, A->C, B->C", "3 đỉnh", "A B C", "A không có incoming, sau khi lấy A thì B sẵn sàng, rồi C."],
    cost: "O(V+E) với Kahn hoặc DFS, O(V+E) bộ nhớ.",
    proof: "Khi lấy đỉnh có in-degree 0, mọi tiền yêu cầu của nó đã đứng trước. Giảm in-degree tương ứng việc xóa cạnh, duy trì bất biến.",
    code: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n, m; cin >> n >> m;
    vector<vector<int>> adj(n + 1);
    vector<int> indeg(n + 1, 0);
    for (int i = 0; i < m; ++i) {
        int u, v; cin >> u >> v;
        adj[u].push_back(v); ++indeg[v];
    }
    queue<int> q;
    for (int i = 1; i <= n; ++i) if (!indeg[i]) q.push(i);
    vector<int> order;
    while (!q.empty()) {
        int u = q.front(); q.pop();
        order.push_back(u);
        for (int v : adj[u]) if (--indeg[v] == 0) q.push(v);
    }
    if ((int)order.size() != n) cout << "Co chu trinh\\n";
    else for (int u : order) cout << u << ' ';
}
`,
    edge: "Đồ thị có chu trình. Nhiều đỉnh in-degree 0 cho nhiều thứ tự hợp lệ. Đỉnh cô lập.",
    pitfalls: "Dùng queue thay vì stack không sai nhưng thứ tự có thể khác. Quên kiểm tra số đỉnh đã lấy. Nhầm hướng cạnh khi xây dependency.",
    optimize: "Dùng priority queue để có thứ tự từ điển, dùng DFS tin/rout nếu cần thứ tự ngược, lưu order cho DP trên DAG.",
    use: "Lên lịch công việc, biên dịch dependency, DP trên DAG và phát hiện chu trình.",
    trace: ["Tính in-degree", "Push đỉnh không có tiền", "Pop và giảm in-degree kề", "Kiểm tra số đỉnh đã xử lý"],
    ref: ["CP-Algorithms: Topological sort", "https://cp-algorithms.com/graph/topological-sorting.html", "article", "Tham khảo Kahn và DFS."],
    lessons: ["bfs"], problems: ["cses:1673"],
  },
  {
    id: "wiki-cpp-tree-dfs", cat: "cpp-tree", no: 1,
    title: "DFS trên cây, độ sâu và tổ tiên",
    summary: "Duyệt cây có gốc, tính depth/up table và trả lời truy vấn tổ tiên bằng binary lifting.",
    tags: ["cpp", "tree", "lca", "dfs"], level: "intermediate",
    theory: "Cây là đồ thị vô hướng liên thông không chu trình. Khi chọn gốc, DFS tính depth và parent. Binary lifting lưu up[k][v] là tổ tiên thứ 2^k của v, cho phép nhảy lên nhanh để tính LCA.",
    math: "Mọi số nguyên dương có biểu diễn nhị phân, nên để đi lên d cấp ta phân rã d thành các pow(2,k). Với LOG = ceil(log2 n), bảng up có O(n log n) ô.",
    example: ["LCA của 4 và 5", "Cây 1-(2-(4,5)), 3", "2", "Nâng sâu hơn rồi nhảy cả hai lên cùng mức, cuối cùng cùng lên đến 2."],
    cost: "Preprocess O(n log n), mỗi LCA O(log n), bộ nhớ O(n log n).",
    proof: "up[k][v] được định nghĩa đệ quy up[k-1][up[k-1][v]], nên đúng theo quy nạp. Việc nhảy theo bit của depth difference đưa hai đỉnh về cùng độ sâu mà không vượt quá LCA.",
    code: `#include <bits/stdc++.h>
using namespace std;
const int LOG = 17;
vector<vector<int>> adj, up;
vector<int> depth;

void dfs(int u, int p) {
    up[0][u] = p;
    for (int k = 1; k < LOG; ++k) up[k][u] = up[k - 1][up[k - 1][u]];
    for (int v : adj[u]) if (v != p) { depth[v] = depth[u] + 1; dfs(v, u); }
}

int lca(int a, int b) {
    if (depth[a] < depth[b]) swap(a, b);
    int diff = depth[a] - depth[b];
    for (int k = 0; k < LOG; ++k) if (diff & (1 << k)) a = up[k][a];
    if (a == b) return a;
    for (int k = LOG - 1; k >= 0; --k) if (up[k][a] != up[k][b]) { a = up[k][a]; b = up[k][b]; }
    return up[0][a];
}

int main() {
    int n; cin >> n;
    adj.assign(n + 1, {}); up.assign(LOG, vector<int>(n + 1)); depth.assign(n + 1, 0);
    for (int i = 0; i < n - 1; ++i) { int u, v; cin >> u >> v; adj[u].push_back(v); adj[v].push_back(u); }
    dfs(1, 1);
    int a, b; cin >> a >> b;
    cout << lca(a, b) << '\\n';
}
`,
    edge: "n vượt 2^17 cần tăng LOG. Cây không liên thông. Đỉnh gốc có up[0][root] = root.",
    pitfalls: "Gọi dfs trước khi khởi tạo up. Quên swap theo depth. Nhảy k từ lớn xuống nhỏ ở bước cuối.",
    optimize: "Tính LOG động, dùng iterative DFS, lưu Euler tin/rout cho truy vấn ancestor dạng O(1) với RMQ.",
    use: "Đường đi trên cây, LCA, tính khoảng cách và bài toán cây có gốc.",
    trace: ["Chọn gốc và DFS", "Điền bảng up", "Cân bằng độ sâu", "Nhảy hai đỉnh tới LCA"],
    ref: ["CP-Algorithms: LCA", "https://cp-algorithms.com/graph/lca_binary_lifting.html", "article", "Tham khảo binary lifting."],
    lessons: ["dfs"], problems: ["cses:2136"],
  },
  {
    id: "wiki-cpp-tree-dp", cat: "cpp-tree", no: 2,
    title: "Quy hoạch động trên cây",
    summary: "Gộp kết quả từ con lên cha bằng dfs post-order cho bài độc lập/con có chọn-không chọn.",
    tags: ["cpp", "tree", "dp"], level: "advanced",
    theory: "Với cây có gốc, dp[u][state] thường mô tả tối ưu trong cây con u. Ta dfs con trước rồi gộp vào u. Bài độc lập dùng hai trạng thái: lấy u hoặc không lấy u, từ đó quyết định con có được lấy hay không.",
    math: "dpTake[u] = value[u] + sum(dpSkip[child]); dpSkip[u] = sum(max(dpTake[child], dpSkip[child])). Công thức đúng vì khi lấy u thì con bị chặn, khi không lấy thì mỗi con tự quyết.",
    example: ["Cây 1-2, 1-3", "value 5,3,4", "9", "Lấy 1, bỏ 2 và 3 => 5; tốt hơn lấy 2+3 = 7? Chọn max thực tế là 7."],
    cost: "O(n) cho hai trạng thái, tổng quát O(n*S^2) nếu gộp nhiều trạng thái con.",
    proof: "Quy nạp theo cây con: mọi lựa chọn trong cây con u độc lập với ngoài cây con trừ quyết định tại u, nên max/sum trên các con là đúng.",
    code: `#include <bits/stdc++.h>
using namespace std;

vector<vector<int>> adj;
vector<array<long long, 2>> dp;

void dfs(int u, int p) {
    dp[u][0] = 0;
    dp[u][1] = 0;
    for (int v : adj[u]) if (v != p) {
        dfs(v, u);
        dp[u][0] += max(dp[v][0], dp[v][1]);
        dp[u][1] += dp[v][0];
    }
}

int main() {
    int n; cin >> n;
    adj.assign(n + 1, {}); dp.assign(n + 1, {0, 0});
    vector<long long> val(n + 1);
    for (int i = 1; i <= n; ++i) cin >> val[i];
    for (int i = 0; i < n - 1; ++i) {
        int u, v; cin >> u >> v;
        adj[u].push_back(v); adj[v].push_back(u);
    }
    for (int i = 1; i <= n; ++i) dp[i][1] = val[i];
    dfs(1, 0);
    cout << max(dp[1][0], dp[1][1]) << '\\n';
}
`,
    edge: "Cây chỉ một đỉnh. Giá trị âm. Stack sâu với n lớn. Trạng thái cần thêm khi có ràng buộc số đỉnh chọn.",
    pitfalls: "Quên đặt dp[u][1]=val[u] trước DFS. Gộp trước khi dfs con xong. Dùng max cho cả hai trạng thái.",
    optimize: "Dùng iterative post-order, gom trạng thái bằng map nhỏ, tách hàm merge cho dễ kiểm chứng.",
    use: "Bài độc lập, đếm đường đi qua đỉnh, tối ưu cây con và nhiều bài tree DP nâng cao.",
    trace: ["Chọn gốc cây", "DFS con trước", "Gộp dp con vào cha", "Lấy max tại gốc"],
    ref: ["CP-Algorithms: DP on trees", "https://cp-algorithms.com/graph/tree_dp.html", "article", "Tham khảo các mẫu DP trên cây."],
    lessons: ["dp-basics"], problems: ["cses:1145"],
  },
  {
    id: "wiki-cpp-euler-tour", cat: "cpp-tree", no: 3,
    title: "Euler tour và làm phẳng cây",
    summary: "Chuyển cây thành mảng các lần vào/ra để biến truy vấn cây con thành truy vấn đoạn.",
    tags: ["cpp", "tree", "euler"], level: "advanced",
    theory: "Euler tour ghi một đỉnh khi vào và thường ghi lại khi ra. Nếu dùng tin[u] là thời điểm vào và tout[u] là thời điểm ra cuối cùng, cây con của u tương ứng đoạn [tin[u], tout[u]] trong thứ tự preorder. Khi đó có thể dùng Fenwick/segment tree cho truy vấn cây con.",
    math: "Với preorder, mọi đỉnh trong cây con u được thăm liên tiếp giữa tin[u] và tout[u], vì DFS không rời cây con trước khi thăm xong.",
    example: ["Cây 1-2, 1-3", "tin1=1, tin2=2, tin3=3", "subtree(1)=[1,3]", "Cả ba đỉnh nằm trong đoạn của 1."],
    cost: "DFS O(n), mỗi truy vấn cây con O(log n) với Fenwick, bộ nhớ O(n).",
    proof: "Tính chất đoạn liên tiếp đến từ định nghĩa DFS: khi vào u, ta không thoát u cho đến khi mọi con đã được duyệt xong.",
    code: `#include <bits/stdc++.h>
using namespace std;

vector<vector<int>> adj;
vector<int> tin, tout;
int timer = 0;

void dfs(int u, int p) {
    tin[u] = ++timer;
    for (int v : adj[u]) if (v != p) dfs(v, u);
    tout[u] = timer;
}

int main() {
    int n; cin >> n;
    adj.assign(n + 1, {});
    tin.assign(n + 1, 0); tout.assign(n + 1, 0);
    for (int i = 0; i < n - 1; ++i) { int u, v; cin >> u >> v; adj[u].push_back(v); adj[v].push_back(u); }
    dfs(1, 0);
    for (int i = 1; i <= n; ++i) cout << tin[i] << ' ' << tout[i] << '\\n';
}
`,
    edge: "Cây không liên thông. DFS đệ quy sâu. Cần phân biệt Euler vào/ra nếu dùng RMQ cho LCA.",
    pitfalls: "Nhầm tout là thời điểm ra ngay khi kết thúc vòng con thay vì timer hiện tại. Quên reset timer. Dùng đoạn cho cây không phải preorder.",
    optimize: "Dùng iterative DFS, lưu depth song song, kết hợp Fenwick cho cập nhật cây con O(log n).",
    use: "Truy vấn cây con, cập nhật subtree, LCA Euler-RMQ và flatten cây sang mảng.",
    trace: ["Gán tin khi vào", "Duyệt con theo DFS", "Gán tout sau khi xong con", "Dùng đoạn [tin,tout] cho truy vấn"],
    ref: ["CP-Algorithms: Euler tour", "https://cp-algorithms.com/graph/lca_euler_tour.html", "article", "Tham khảo Euler tour và LCA."],
    lessons: ["dfs"], problems: ["cses:2136"],
  },
  {
    id: "wiki-cpp-string-basics", cat: "cpp-string", no: 1,
    title: "std::string và thao tác cơ bản",
    summary: "Đọc chuỗi có khoảng trắng, cắt lát, tìm kiếm và xử lý ký tự an toàn trong C++.",
    tags: ["cpp", "string", "io"], level: "beginner",
    theory: "std::string lưu dãy byte có độ dài thay đổi. cin >> s dừng ở khoảng trắng; getline đọc cả dòng. find trả npos nếu không tìm thấy. Ký tự cần chuyển thường/dùng isalpha với unsigned char để tránh undefined behavior với byte > 127.",
    math: "Mỗi thao tác chèn/xóa giữa chuỗi có thể dời O(n) ký tự; nối chuỗi trong vòng lặp dễ dẫn tới O(n^2). Dùng reserve rồi += để giảm allocation.",
    example: ["Đếm từ", "hello world", "2", "Dùng stringstream tách theo khoảng trắng."],
    cost: "Truy cập ký tự O(1), find O(n*m) lý thuyết, substr O(độ dài lát), nối có reserve O(1) amortized mỗi lần.",
    proof: "getline đọc đến ký tự newline, stringstream tách theo whitespace, nên số token đúng bằng số từ.",
    code: `#include <bits/stdc++.h>
using namespace std;

int main() {
    string line; getline(cin, line);
    stringstream ss(line);
    string word; int count = 0;
    while (ss >> word) ++count;
    cout << count << '\\n';

    string s = "banana";
    cout << (int)s.find("ana") << '\\n';
    cout << s.substr(1, 3) << '\\n';
}
`,
    edge: "Chuỗi rỗng. find trả string::npos. Ký tự Unicode multibyte không xử lý được bằng char đơn.",
    pitfalls: "Dùng cin >> rồi getline mà quên tiêu newline. So sánh find với -1 thay vì npos. Dùng char âm cho isalpha.",
    optimize: "reserve trước khi nối, dùng string_view cho chuỗi không sở hữu, tránh substr trong vòng lặp lớn.",
    use: "Đọc input dạng dòng, tokenize, xử lý tiền tố/hậu tố và làm việc với alphabet nhỏ.",
    trace: ["Chọn cin hay getline", "Duyệt/tách token", "Tìm hoặc cắt đoạn", "Kiểm tra npos/biên"],
    ref: ["cppreference: std::string", "https://en.cppreference.com/w/cpp/string/basic_string", "docs", "Tài liệu chuẩn của std::string."],
    lessons: ["cpp-io"], problems: ["cses:1755"],
  },
  {
    id: "wiki-cpp-kmp", cat: "cpp-string", no: 2,
    title: "KMP và Z-function",
    summary: "Tìm mẫu trong chuỗi tuyến tính nhờ tiền xử lý prefix function hoặc Z-array.",
    tags: ["cpp", "string", "kmp", "z-function"], level: "advanced",
    theory: "KMP dùng prefix function pi[i] = độ dài tiền tố dài nhất của mẫu cũng là hậu tố của mẫu[0..i]. Khi so lệch tại vị trí j, thay vì lùi về 0 ta nhảy j = pi[j-1]. Z-function cho z[i] là độ dài tiền tố chuỗi bằng đoạn bắt đầu ở i.",
    math: "Mỗi lần j tăng có thể giảm nhiều lần qua pi, nhưng tổng số lần giảm không vượt quá tổng số lần tăng, nên tổng O(n+m).",
    example: ["Tìm mẫu", "text=ababaca, pat=abaca", "2", "Prefix function giúp bỏ qua phần đã khớp thay vì so lại từ đầu."],
    cost: "Tiền xử lý O(m), tìm O(n), bộ nhớ O(m). Z-function O(n) cho cả chuỗi.",
    proof: "pi[j-1] là hậu tố dài nhất vẫn khớp tiền tố mẫu, nên nhảy tới đó không bỏ sót vị trí bắt đầu nào có thể khớp.",
    code: `#include <bits/stdc++.h>
using namespace std;

vector<int> prefixFunction(const string& p) {
    vector<int> pi(p.size());
    for (int i = 1; i < (int)p.size(); ++i) {
        int j = pi[i - 1];
        while (j > 0 && p[i] != p[j]) j = pi[j - 1];
        if (p[i] == p[j]) ++j;
        pi[i] = j;
    }
    return pi;
}

int main() {
    string t, p; cin >> t >> p;
    vector<int> pi = prefixFunction(p);
    int j = 0;
    for (int i = 0; i < (int)t.size(); ++i) {
        while (j > 0 && t[i] != p[j]) j = pi[j - 1];
        if (t[i] == p[j]) ++j;
        if (j == (int)p.size()) { cout << i - j + 1 << ' '; j = pi[j - 1]; }
    }
}
`,
    edge: "Mẫu rỗng. Mẫu dài hơn text. Ký tự multibyte. Cần 1-based output.",
    pitfalls: "Truy cập pi[j-1] khi j = 0. Quên reset j sau khi tìm thấy. Nhầm pi định nghĩa cho prefix của mẫu hay của text.",
    optimize: "Dùng Z-function nếu cần so sánh mẫu với mọi vị trí, lưu pi cho nhiều truy vấn cùng mẫu, dùng string_view.",
    use: "Tìm kiếm văn bản, đếm số lần xuất hiện, phát hiện chuỗi lặp và làm nền tảng cho automaton.",
    trace: ["Tính prefix function", "So text với mẫu", "Nhảy j khi lệch", "Ghi nhận khi j bằng |p|"],
    ref: ["CP-Algorithms: Prefix function and KMP", "https://cp-algorithms.com/string/prefix-function.html", "article", "Tham khảo chứng minh và Z-function."],
    lessons: ["kmp"], problems: ["cses:1735"],
  },
  {
    id: "wiki-cpp-trie", cat: "cpp-string", no: 3,
    title: "Trie và truy vấn tiền tố",
    summary: "Lưu tập chuỗi bằng cây tiền tố để tìm/kiểm tra prefix trong thời gian tỉ lệ độ dài chuỗi.",
    tags: ["cpp", "string", "trie"], level: "intermediate",
    theory: "Trie là cây mà mỗi cạnh đại diện một ký tự; đường từ gốc tới một nút tạo thành tiền tố. Đánh dấu terminal tại cuối mỗi từ. Với alphabet nhỏ, lưu con bằng mảng; với alphabet lớn, dùng map.",
    math: "Chèn/tìm một chuỗi dài L tốn O(L) với mảng con O(1); tổng bộ nhớ bằng số nút, không quá tổng độ dài các từ cộng một gốc.",
    example: ["Chèn cat, car, dog", "3 từ", "prefix ca -> 2", "Đi theo c->a rồi đếm terminal trong cây con."],
    cost: "Insert/search O(L). Đếm từ có prefix cần lưu cnt tại mỗi nút, truy vấn O(L).",
    proof: "Đường đi trong trie tương ứng duy nhất với tiền tố, nên kiểm tra tồn tại prefix bằng đi theo từng ký tự là đúng.",
    code: `#include <bits/stdc++.h>
using namespace std;

struct Node {
    int child[26];
    bool terminal = false;
    int cnt = 0;
    Node() { fill(child, child + 26, -1); }
};

vector<Node> trie(1);

void insertWord(const string& s) {
    int u = 0;
    for (char c : s) {
        int d = c - 'a';
        if (trie[u].child[d] == -1) { trie[u].child[d] = trie.size(); trie.emplace_back(); }
        u = trie[u].child[d]; ++trie[u].cnt;
    }
    trie[u].terminal = true;
}

int countPrefix(const string& pref) {
    int u = 0;
    for (char c : pref) {
        int d = c - 'a';
        if (trie[u].child[d] == -1) return 0;
        u = trie[u].child[d];
    }
    return trie[u].cnt;
}

int main() {
    insertWord("cat"); insertWord("car"); insertWord("dog");
    cout << countPrefix("ca") << '\\n';
}
`,
    edge: "Từ rỗng. Ký tự ngoài a-z. Prefix không tồn tại. Cần xóa từ thì giảm cnt.",
    pitfalls: "Quên đánh dấu terminal. Dùng mảng 26 cho alphabet Unicode. Không lưu cnt nên không đếm nhanh prefix.",
    optimize: "Dùng map/unordered_map cho alphabet lớn, lưu cntPrefix thay vì đếm cây con, dùng vector node để cache tốt.",
    use: "Autocomplete, kiểm tra prefix, bài toán XOR trie và lưu từ điển.",
    trace: ["Tạo gốc trie", "Chèn từng ký tự", "Tăng cnt tại nút đi qua", "Đọc cnt tại cuối prefix"],
    ref: ["CP-Algorithms: Trie", "https://cp-algorithms.com/string/tring.html", "article", "Tham khảo cấu trúc trie (URL chính thức có thể đổi)." ],
    lessons: ["trie"], problems: ["cses:1134"],
  },
  {
    id: "wiki-cpp-string-hashing", cat: "cpp-string", no: 4,
    title: "Palindrome và hash chuỗi",
    summary: "Dùng Manacher hoặc rolling hash để xử lý đối xứng và so sánh đoạn chuỗi nhanh.",
    tags: ["cpp", "string", "palindrome", "hashing"], level: "advanced",
    theory: "Palindrome đơn giản kiểm tra s == reverse(s) trong O(n). Manacher tính bán kính palindrome tại mỗi vị trí trong O(n). Rolling hash biểu diễn tiền tố bằng đa thức, cho phép so sánh hai đoạn bằng một cặp hash trong O(1) sau O(n) tiền xử lý.",
    math: "hash(s[0..i]) = hash(s[0..i-1])*B + code(s[i]) modulo M. Hash đoạn [l,r] = H[r+1] - H[l]*B^(r-l+1) mod M, với lưu ý số âm.",
    example: ["Kiểm tra đoạn đối xứng", "abacaba", "toàn chuỗi là palindrome", "Manacher trả bán kính lớn nhất tại vị trí 3."],
    cost: "Manacher O(n) thời gian/bộ nhớ. Rolling hash O(n) preprocess, O(1) so sánh đoạn; dùng hai modulus để giảm va chạm.",
    proof: "Manacher dùng tính đối xứng của các palindrome đã biết để bỏ qua vùng so sánh lặp. Rolling hash đúng nếu không có va chạm; xác suất va chạm giảm khi dùng hai modulus lớn.",
    code: `#include <bits/stdc++.h>
using namespace std;

bool isPalindrome(const string& s) {
    int l = 0, r = (int)s.size() - 1;
    while (l < r) if (s[l++] != s[r--]) return false;
    return true;
}

int main() {
    string s; cin >> s;
    cout << (isPalindrome(s) ? "Palindrome" : "Khong") << '\\n';
}
`,
    edge: "Chuỗi rỗng là palindrome. Độ dài chẵn/lẻ. Hash âm cần normalize. Va chạm hash dù xác suất thấp.",
    pitfalls: "Chỉ dùng một modulus nhỏ. Quên normalize hash đoạn. Nhầm bán kính Manacher cho palindrome chẵn/lẻ.",
    optimize: "Dùng unsigned long long tự tràn kèm second hash, precompute power, dùng Manacher thay hash khi cần chắc chắn tuyệt đối.",
    use: "So sánh đoạn, tìm palindrome dài nhất, phát hiện chuỗi lặp và bài toán substring.",
    trace: ["Chọn Manacher hay hash", "Tiền xử lý bán kính/power", "So sánh hai đầu hoặc hai hash", "Kết luận đối xứng/bằng nhau"],
    ref: ["CP-Algorithms: Hashing", "https://cp-algorithms.com/string/string-hashing.html", "article", "Tham khảo rolling hash và va chạm."],
    lessons: ["kmp"], problems: ["cses:1755"],
  },
  {
    id: "wiki-cpp-sqrt-decomposition", cat: "cpp-advanced", no: 1,
    title: "Chia căn (Sqrt decomposition)",
    summary: "Chia mảng thành block để cân bằng giữa cập nhật và truy vấn khi n lớn.",
    tags: ["cpp", "sqrt", "decomposition"], level: "advanced",
    theory: "Chia mảng thành khoảng sqrt(n) block, mỗi block khoảng sqrt(n) phần tử. Cập nhật cả block chỉ đổi một giá trị lazy; truy vấn đoạn cộng các block đầy và duyệt lẻ ở hai đầu. Tổng mỗi thao tác O(sqrt n).",
    math: "Số block B ≈ n/k với k ≈ sqrt(n). Chi phí = O(k + B) = O(sqrt n), đạt khi k = B = sqrt(n).",
    example: ["Cộng đoạn rồi hỏi tổng", "n=10, block size 3", "O(3+4)", "Đoạn giữa dùng lazy block, hai đầu duyệt trực tiếp."],
    cost: "Mỗi update/range query O(sqrt n), O(n) bộ nhớ. Tốt hơn O(n) mỗi thao tác khi q lớn.",
    proof: "Mọi đoạn gồm tối đa 2 block lẻ và các block đầy ở giữa; số block đầy tối đa B, số phần tử lẻ tối đa 2k.",
    code: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n; cin >> n;
    int B = sqrt(n) + 1;
    vector<long long> a(n), lazy((n + B - 1) / B, 0);
    for (int i = 0; i < n; ++i) cin >> a[i];

    auto blockOf = [&](int i) { return i / B; };

    auto rangeAdd = [&](int l, int r, long long v) {
        int bl = blockOf(l), br = blockOf(r);
        if (bl == br) { for (int i = l; i <= r; ++i) a[i] += v; return; }
        int endL = min(n - 1, (bl + 1) * B - 1);
        int startR = br * B;
        for (int i = l; i <= endL; ++i) a[i] += v;
        for (int i = startR; i <= r; ++i) a[i] += v;
        for (int b = bl + 1; b < br; ++b) lazy[b] += v;
    };

    auto pointGet = [&](int i) { return a[i] + lazy[blockOf(i)]; };
    rangeAdd(1, 7, 3);
    cout << pointGet(4) << '\\n';
}
`,
    edge: "n nhỏ thì chia căn không có lợi. Block cuối thiếu phần tử. Cần push lazy khi duyệt từng phần tử trong block.",
    pitfalls: "Quên cộng lazy khi đọc điểm. Dùng block size cố định 1 hoặc n. Quên xử lý bl == br.",
    optimize: "Chọn block size bằng sqrt(n) hoặc tune thực tế, dùng segment tree nếu cần O(log n), kết hợp lazy và sum block.",
    use: "Range add/range sum trên mảng tĩnh, bài toán với truy vấn lớn và cập nhật đoạn.",
    trace: ["Chọn kích thước block", "Cập nhật block đầy qua lazy", "Duyệt hai đầu lẻ", "Đọc điểm bằng a[i]+lazy[block]"],
    ref: ["CP-Algorithms: Sqrt decomposition", "https://cp-algorithms.com/data_structures/sqrt_decomposition.html", "article", "Tham khảo chia căn."],
    lessons: ["segment-tree"], problems: ["cses:1660"],
  },
  {
    id: "wiki-cpp-mitm-bitmask", cat: "cpp-advanced", no: 2,
    title: "Meet-in-the-middle và bitmask DP",
    summary: "Chia bài toán tập con thành hai nửa để giảm từ 2^n xuống 2^(n/2) bộ nhớ/thời gian.",
    tags: ["cpp", "mitm", "bitmask", "dp"], level: "advanced",
    theory: "Với n tới 40, duyệt 2^n không khả thi. Meet-in-the-middle chia tập thành hai nửa, liệt kê 2^(n/2) trạng thái mỗi nửa, rồi ghép bằng sort/hash. Bitmask DP dùng bit để biểu diễn tập đã chọn trong các bài n <= 20.",
    math: "2^(n/2) nhỏ hơn 2^n căn bậc hai; với n=40, 2^20 ~ 10^6 khả thi thay vì 10^12.",
    example: ["Chia tập thành hai nửa", "n=8", "2^4 + 2^4", "Ghép hai danh sách đã sort để tìm tổng mục tiêu."],
    cost: "MITM O(2^(n/2) * n) thời gian và bộ nhớ, bitmask DP O(n*2^n) cho n nhỏ.",
    proof: "Mọi tập con của toàn tập là hợp của một tập con nửa trái và một tập con nửa phải, nên ghép đủ hai danh sách không bỏ sót.",
    code: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n; cin >> n;
    vector<int> a(n);
    for (int& x : a) cin >> x;
    int mid = n / 2;
    vector<int> left, right;
    for (int mask = 0; mask < (1 << mid); ++mask) {
        int s = 0;
        for (int i = 0; i < mid; ++i) if (mask & (1 << i)) s += a[i];
        left.push_back(s);
    }
    for (int mask = 0; mask < (1 << (n - mid)); ++mask) {
        int s = 0;
        for (int i = 0; i < n - mid; ++i) if (mask & (1 << i)) s += a[mid + i];
        right.push_back(s);
    }
    sort(right.begin(), right.end());
    int target; cin >> target;
    bool ok = false;
    for (int s : left) if (binary_search(right.begin(), right.end(), target - s)) ok = true;
    cout << (ok ? "Co" : "Khong") << '\\n';
}
`,
    edge: "n lẻ thì hai nửa khác kích thước. Tổng vượt int. Cần truy lại tập chọn thì lưu mask kèm giá trị.",
    pitfalls: "Dùng `1 << n` với n >= 31. Quên lưu mask khi cần reconstruct. Sort nhưng dùng find tuyến tính.",
    optimize: "Dùng unordered_map cho truy vấn O(1), precompute sum bằng dp[mask]=dp[mask without bit]+a[bit], dùng vector<pair> để truy mask.",
    use: "Bài tập con n=40, TSP nhỏ, chia tài nguyên và dp bitmask.",
    trace: ["Chia tập thành hai nửa", "Liệt kê tổng mỗi nửa", "Sort một nửa", "Ghép để tìm tổng mục tiêu"],
    ref: ["CP-Algorithms: Meet-in-the-middle", "https://cp-algorithms.com/others/meet_in_the_middle.html", "article", "Tham khảo kỹ thuật ghép hai nửa."],
    lessons: ["dp-basics"], problems: ["cses:1096"],
  },
  {
    id: "wiki-cpp-max-flow", cat: "cpp-advanced", no: 3,
    title: "Luồng cực đại cơ bản với Dinic",
    summary: "Mô hình hóa mạng và dùng BFS level graph + DFS đẩy luồng để tính max flow.",
    tags: ["cpp", "flow", "dinic"], level: "advanced",
    theory: "Mạng gồm đỉnh nguồn s, đỉnh đích t và cạnh có sức chứa. Dinic lặp: BFS xây level graph từ s, sau đó DFS đẩy luồng theo các cạnh tăng level. Khi không còn đường tăng, luồng là cực đại.",
    math: "Định lý max-flow min-cut: giá trị luồng cực đại bằng sức chứa nhỏ nhất của một lát cắt tách s và t.",
    example: ["Mạng đơn giản", "s->a(3), a->t(2), s->t(1)", "3", "Đẩy 2 qua a và 1 trực tiếp, tổng 3."],
    cost: "Dinic thường O(V^2 E), nhanh hơn Ford-Fulkerson trên đồ thị lớn; bộ nhớ O(E) cho cạnh và cạnh nghịch.",
    proof: "Level graph chỉ chứa cạnh tiến theo BFS, nên DFS không đi ngược chu trình; khi không còn đường từ s tới t trong level graph, thuật toán tăng level và cuối cùng đạt luồng cực đại theo định lý cắt.",
    code: `#include <bits/stdc++.h>
using namespace std;

struct Edge { int to, rev, cap; };
struct Dinic {
    int n; vector<vector<Edge>> g; vector<int> level, it;
    Dinic(int n) : n(n), g(n), level(n), it(n) {}
    void addEdge(int v, int to, int cap) {
        Edge a{to, (int)g[to].size(), cap};
        Edge b{v, (int)g[v].size(), 0};
        g[v].push_back(a); g[to].push_back(b);
    }
    bool bfs(int s, int t) {
        fill(level.begin(), level.end(), -1);
        queue<int> q; level[s] = 0; q.push(s);
        while (!q.empty()) {
            int v = q.front(); q.pop();
            for (auto& e : g[v]) if (e.cap > 0 && level[e.to] < 0) {
                level[e.to] = level[v] + 1; q.push(e.to);
            }
        }
        return level[t] >= 0;
    }
    int dfs(int v, int t, int pushed) {
        if (v == t || pushed == 0) return pushed;
        for (int& cid = it[v]; cid < (int)g[v].size(); ++cid) {
            Edge& e = g[v][cid];
            if (e.cap <= 0 || level[e.to] != level[v] + 1) continue;
            int tr = dfs(e.to, t, min(pushed, e.cap));
            if (tr == 0) continue;
            e.cap -= tr; g[e.to][e.rev].cap += tr;
            return tr;
        }
        return 0;
    }
    int maxflow(int s, int t) {
        int flow = 0;
        while (bfs(s, t)) {
            fill(it.begin(), it.end(), 0);
            while (int pushed = dfs(s, t, INT_MAX)) flow += pushed;
        }
        return flow;
    }
};

int main() {
    int n, m; cin >> n >> m;
    Dinic dinic(n);
    for (int i = 0; i < m; ++i) {
        int u, v, c; cin >> u >> v >> c;
        dinic.addEdge(u, v, c);
    }
    int s, t; cin >> s >> t;
    cout << dinic.maxflow(s, t) << '\\n';
}
`,
    edge: "Cạnh nghịch cần được cập nhật đúng. s == t. Sức chứa 0. Đồ thị không liên thông.",
    pitfalls: "Quên thêm cạnh nghịch. Không reset it sau mỗi BFS. Dùng cap int khi tổng luồng vượt 2^31.",
    optimize: "Dùng long long cap, current arc heuristic (it) là bắt buộc, tận dụng min-cut để truy tập cạnh.",
    use: "Bài toán phân luồng, ghép nối, cắt tối thiểu và mô hình hóa các ràng buộc dạng capacity.",
    trace: ["Thêm cạnh và cạnh nghịch", "BFS level graph", "DFS đẩy luồng", "Lặp khi còn đường tăng"],
    ref: ["CP-Algorithms: Max-flow", "https://cp-algorithms.com/graph/edmonds_karp.html", "article", "Tham khảo luồng và Định lý max-flow min-cut."],
    lessons: ["max-flow"], problems: ["cses:2168"],
  },
  {
    id: "wiki-cpp-game-theory", cat: "cpp-advanced", no: 4,
    title: "Lý thuyết trò chơi cơ bản",
    summary: "Dùng trạng thái thắng/thua và Sprague-Grundy cho trò chơi không có may rủi.",
    tags: ["cpp", "game-theory", "nim"], level: "advanced",
    theory: "Trong trò chơi hai người chơi luân phiên, một trạng thái là thua nếu mọi nước đi đều tới trạng thái thắng; ngược lại là thắng. Nim có định lý Bouton: XOR các khe là 0 thì người đi sau thắng, khác 0 thì người đi trước thắng. Sprague-Grundy mở rộng bằng giá trị nimber cho từng thành phần độc lập.",
    math: "grundy(g) = mex({grundy(child)}). Với nhiều trò chơi độc lập, grundy tổng = XOR grundy từng phần.",
    example: ["Nim 3,4,5", "3 4 5", "Người đầu thắng", "3 xor 4 xor 5 = 2 != 0."],
    cost: "Nim O(n). DP grundy cho trạng thái hữu hạn O(S * moves).",
    proof: "Nếu XOR bằng 0, mọi nước đi làm XOR khác 0; nếu khác 0, luôn có nước đi đưa về 0 bằng cách chỉnh khe có bit cao nhất.",
    code: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n; cin >> n;
    int xr = 0;
    for (int i = 0; i < n; ++i) { int x; cin >> x; xr ^= x; }
    cout << (xr ? "First" : "Second") << '\\n';
    return 0;
}
`,
    edge: "Tất cả khe bằng 0. Trò chơi có hòa hoặc có yếu tố may rủi không áp dụng. Trạng thái lặp cần xử lý riêng.",
    pitfalls: "Dùng XOR khi trò chơi có thêm luật. Quên tính mex đúng. Cộng grundy thay vì XOR cho các thành phần độc lập.",
    optimize: "Dùng memo grundy theo trạng thái, nhận diện pattern cho trò chơi lặp, dùng bitset tính mex nhanh.",
    use: "Trò chơi Nim, trò chơi tách đống, bài toán winner/loser và một số biến thể DP trên DAG.",
    trace: ["Xác định nước đi hợp lệ", "Tính win/lose hoặc grundy", "XOR các thành phần", "Kết luận người chiến thắng"],
    ref: ["CP-Algorithms: Games", "https://cp-algorithms.com/game_theory/games_on_a_graph.html", "article", "Tham khảo trò chơi trên đồ thị và grundy."],
    lessons: ["dp-basics"], problems: ["cses:1096"],
  },
  {
    id: "wiki-py-execution-model", cat: "py-fundamentals", no: 1,
    title: "Python chạy như thế nào",
    summary: "Hiểu luồng mã nguồn -> bytecode -> máy ảo để giải thích tốc độ và cách tối ưu vòng lặp.",
    tags: ["python", "bytecode", "pvm"], level: "beginner",
    theory: "CPython phân tích file .py thành cây cú pháp, biên dịch sang bytecode rồi máy ảo PVM thực thi từng lệnh. Bytecode nằm trong __pycache__ dưới dạng .pyc. Mỗi lệnh bytecode tốn nhiều chi phí hơn một lệnh máy, nên vòng lặp thuần Python chậm hơn C++ đáng kể.",
    math: "Thời gian xấp xỉ số bytecode × chi phí mỗi bytecode. sum(a) chạy các phép cộng trong C nên ít bytecode hơn vòng for cộng tay; list comprehension cũng giảm số lệnhso với append thủ công.",
    example: ["Tổng một triệu số", "a = range(1_000_000)", "sum nhanh hơn vòng for", "Hàm dựng sẵn thực hiện trong C, tránh lặp bytecode từng phần tử."],
    cost: "Vòng lặp Python O(n) nhưng hằng số lớn, khoảng 10^7 phép đơn/giây. Hàm C như sum/sorted có hằng số nhỏ hơn nhiều.",
    proof: "Mọi đối tượng Python đều đi qua PVM; giảm số lệnh bytecode hoặc chuyển công việc vào hàm C thì giảm tổng thời gian mà không đổi độ phức tạp.",
    code: `import timeit

a = list(range(1_000_000))
t1 = timeit.timeit(lambda: sum(a), number=10)
t2 = timeit.timeit(lambda: _slow_sum(a), number=10) if False else None

def slow_sum(xs):
    total = 0
    for x in xs:
        total += x
    return total

print("sum:", round(t1, 4))
print("loop:", round(timeit.timeit(lambda: slow_sum(a), number=10), 4))
`,
    edge: "PyPy có JIT nên chậm hơn ở chương trình ngắn nhưng nhanh hơn ở vòng lặp số học dài. file .pyc tự tạo, không nên commit.",
    pitfalls: "Đo thời gian bằng một lần chạy duy nhất. Tưởng list comprehension luôn nhanh mọi trường hợp. Quên rằng I/O lớn chi phối thời gian.",
    optimize: "Dùng hàm dựng sẵn, comprehension, local variable, và vectorization NumPy khi có thể.",
    use: "Giải thích TLE trong Python, chọn PyPy hay CPython và tối ưu vòng lặp.",
    trace: ["Đọc file .py", "Phân tích cú pháp", "Sinh bytecode .pyc", "PVM thực thi từng lệnh"],
    ref: ["Python Docs: Python language reference", "https://docs.python.org/3/reference/", "docs", "Tài liệu chính thức về thực thi và bytecode."],
    lessons: ["py-foundation"], problems: [],
    source: "Phần 1 Chương 1 của tài liệu đính kèm (đã viết lại bằng ngôn ngữ riêng).",
  },
  {
    id: "wiki-py-control-flow", cat: "py-fundamentals", no: 3,
    title: "Rẽ nhánh, vòng lặp và nhập xuất",
    summary: "Dùng if/for/while và sys.stdin để xử lý input lớn, tránh bẫy thụt lề và range.",
    tags: ["python", "control-flow", "io"], level: "beginner",
    theory: "Khối lệnh trong Python được xác định bằng thụt lề, chuẩn 4 dấu cách. for duyệt iterable, while lặp theo điều kiện. range(a,b,step) là đối tượng lười, nửa mở, không cấp phát danh sách. Với input lớn, sys.stdin.read().split() nhanh hơn nhiều lần input() liên tiếp.",
    math: "range(n) có n giá trị 0..n-1. enumerate(names, start=1) đổi chỉ số bắt đầu; zip cắt theo iterable ngắn nhất.",
    example: ["Đọc n số và in tổng", "5\n1 2 3 4 5", "15", "Dùng sys.stdin.read().split() rồi map(int, ...)."],
    cost: "Vòng lặp O(n), range O(1) bộ nhớ, input() từng dòng chậm hơn đọc một khối.",
    proof: "Các nhánh if được kiểm tra từ trên xuống; vòng lặp for kết thúc khi iterable cạn, while kết thúc khi điều kiện sai.",
    code: `import sys

data = sys.stdin.read().split()
if not data:
    sys.exit()

n = int(data[0])
nums = list(map(int, data[1:1 + n]))
print(sum(nums))

for i, x in enumerate(nums, start=1):
    if x % 2 == 0:
        print(i, x)
`,
    edge: "Input thiếu số lượng phần tử. Dòng trống. range(10, 0, -2) không chạm 0. for/else chạy else khi không break.",
    pitfalls: "Trộn tab và space. Dùng `=` trong if. Quên that enumerate bắt đầu từ 0 theo mặc định. Gọi input() trong vòng lặp lớn.",
    optimize: "Đọc cả khối, gán phương thức append vào biến local, đưa logic vào def main(), dùng any/all thay vòng lặp thủ công.",
    use: "Chương trình thi đấu, script xử lý dòng và mô phỏng đơn giản.",
    trace: ["Đọc toàn bộ input", "Ép kiểu và tách danh sách", "Duyệt với enumerate", "In kết quả qua stdout"],
    ref: ["Python Docs: Control flow tools", "https://docs.python.org/3/tutorial/controlflow.html", "docs", "Tài liệu chính thức về if/for/while."],
    lessons: ["py-foundation"], problems: ["cses:1068"],
    source: "Chương 10 của tài liệu Python đính kèm, viết lại thành ví dụ thi đấu.",
  },
  {
    id: "wiki-py-object-model", cat: "py-data-types", no: 1,
    title: "Mô hình đối tượng: biến là nhãn dán",
    summary: "Hiểu id/type/value, == và is, immutable/mutable để tránh lỗi list 2 chiều và tham số mặc định.",
    tags: ["python", "object", "mutable", "reference"], level: "intermediate",
    theory: "Trong Python, biến là nhãn gắn vào đối tượng, không phải ô chứa giá trị. Mỗi đối tượng có id, type và value. `==` so giá trị, `is` so danh tính. Kiểu bất biến gồm int, float, str, tuple; kiểu khả biến gồm list, dict, set. Chỉ dùng `is` với None/True/False.",
    math: "Phép gán y = x không sao chép đối tượng; cả hai nhãn cùng id. Sao chép nông nhân bản lớp ngoài, sao chép sâu nhân bản cả đối tượng con.",
    example: ["Bẫy ma trận", "bad = [[0]*3]*2", "Sửa bad[0][0] đổi cả hai hàng", "Cả hai hàng cùng trỏ một list con; dùng comprehension tạo hàng mới."],
    cost: "Gán nhãn O(1). Sao chép nông O(n) lớp ngoài, deepcopy tốn thêm chi phí đệ quy và bộ nhớ.",
    proof: "id(a) == id(b) khẳng định cùng một đối tượng; mọi sửa tại chỗ qua một nhãn đều thấy qua nhãn kia.",
    code: `import copy

bad = [[0] * 3] * 2
bad[0][1] = 9
print(bad)

good = [[0] * 3 for _ in range(2)]
good[0][1] = 9
print(good)

a = [1, 2]
shallow = a.copy()
deep = copy.deepcopy([[1, 2], [3, 4]])
print(a is shallow)
`,
    edge: "Tuple chứa list vẫn có thể sửa list bên trong. int nhỏ được cache nên `is` có thể True bất ngờ. Đối tượng tự định nghĩa mặc định khả biến.",
    pitfalls: "Dùng `is` để so số/chuỗi. Dùng `[[0]*m]*n`. Dùng tham số mặc định `bucket=[]`.",
    optimize: "Dùng None làm sentinel rồi tạo list mới trong hàm, dùng tuple cho dữ liệu không đổi, dùng deepcopy khi thực sự cần.",
    use: "Debug lỗi 'sửa một chỗ đổi nhiều chỗ', viết hàm nhận list và xây ma trận.",
    trace: ["Gán nhãn cho đối tượng", "Kiểm tra kiểu bất biến/khả biến", "Chọn copy nông hay sâu", "Tránh chia sẻ ngoài ý muốn"],
    ref: ["Python Docs: Data model", "https://docs.python.org/3/reference/datamodel.html", "docs", "Tài liệu chính thức về id/type/value."],
    lessons: ["py-foundation"], problems: [],
    source: "Phần 1 Chương 2 của tài liệu Python đính kèm, diễn giải lại.",
  },
  {
    id: "wiki-py-numeric-types", cat: "py-data-types", no: 2,
    title: "Kiểu số: int, float, Decimal và Fraction",
    summary: "Chọn kiểu số đúng: int không tràn, float có sai số, Decimal/Fraction khi cần chính xác.",
    tags: ["python", "int", "float", "decimal"], level: "intermediate",
    theory: "int Python có độ chính xác tùy ý, không tràn cho tới hết RAM. float là IEEE 754 64 bit với khoảng 15-17 chữ số có nghĩa, nên 0.1+0.2 không bằng 0.3. Decimal dùng cho số thập phân cố định, Fraction cho phân số chính xác.",
    math: "float biểu diễn đúng phân số có mẫu số là lũy thừa của 2. So sánh nên dùng math.isclose(a,b,rel_tol,abs_tol) thay vì `==`. Dùng math.isqrt(n) thay vì int(n**0.5) để căn nguyên chính xác.",
    example: ["Sai số float", "0.1 + 0.2", "0.30000000000000004", "Dùng math.isclose để so sánh trong ngưỡng cho phép."],
    cost: "Phép toán int nhỏ O(1); int rất lớn tốn thời gian theo số chữ số. Decimal/Fraction chậm hơn float hàng chục lần.",
    proof: "Thay đổi kiểu lưu trữ làm thay đổi tập giá trị biểu diễn được; nếu bài yêu cầu kết quả thập phân chính xác thì float không đảm bảo.",
    code: `import math
from decimal import Decimal, getcontext
from fractions import Fraction

print(0.1 + 0.2 == 0.3)
print(math.isclose(0.1 + 0.2, 0.3))

getcontext().prec = 30
print(Decimal('0.1') + Decimal('0.2'))
print(Fraction(1, 3) + Fraction(1, 6))
print(math.isqrt(10**18 + 1))
`,
    edge: "Số nguyên hơn 4300 chữ số chuyển sang str bị giới hạn từ Python 3.11. float('nan') != itself. Chia int cho 0.",
    pitfalls: "Dùng `/` khi cần chia nguyên; dùng int(x/2) với số lớn. So sánh float bằng `==`. Dùng Decimal cho mọi phép tính làm chậm chương trình.",
    optimize: "Giữ bài toán nguyên bằng // và %, lấy modulo liên tục, chỉ dùng Decimal/Fraction khi yêu cầu độ chính xác.",
    use: "Tài chính, xác suất nhỏ, bài toán số học lớn và xử lý sai số thực.",
    trace: ["Xác định yêu cầu chính xác", "Chọn int/float/Decimal", "Dùng phép chia phù hợp", "Kiểm tra biên và sai số"],
    ref: ["Python Docs: Numeric types", "https://docs.python.org/3/library/stdtypes.html#numeric-types-int-float-complex", "docs", "Tài liệu chuẩn về kiểu số."],
    lessons: ["py-foundation"], problems: [],
    source: "Phần 1 Chương 3 của tài liệu Python đính kèm, viết lại với ví dụ mới.",
  },
  {
    id: "wiki-py-operators-truthy", cat: "py-data-types", no: 3,
    title: "Toán tử, bool và giá trị truthy/falsy",
    summary: "Nắm thứ tự ưu tiên, đoản mạch, so sánh dây chuyền và toán tử bit để viết điều kiện gọn đúng.",
    tags: ["python", "operators", "bitwise"], level: "intermediate",
    theory: "Python có toán tử số học, so sánh dây chuyền (a < b < c), logic and/or/not với đoản mạch và toán tử bit &,|,^,~,<<,>>. bool là con của int nên True == 1. Các giá trị falsy gồm 0, 0.0, '', None, False, container rỗng.",
    math: "n & (n-1) xóa bit 1 thấp nhất; n & -n lấy lowbit. Số bit 1 đếm được bằng n.bit_count() (Python 3.10+). XOR cả mảng có mỗi số xuất hiện hai lần trừ một số thì trả số lẻ lần đó.",
    example: ["Kiểm tra lũy thừa của 2", "n = 16", "True", "(n > 0) and (n & (n - 1)) == 0."],
    cost: "Mỗi toán tử bit O(1) với số máy; với int lớn tốn theo số word. Đoản mạch có thể bỏ qua đánh giá vế sau.",
    proof: "Trừ 1 biến bit 1 thấp nhất thành 0 và các bit thấp thành 1; AND với n khử đúng bit đó và phần dưới.",
    code: `n = 13
print(bin(n))
print(n & (n - 1))       # xóa lowbit
print(n & -n)            # lowbit
print((n > 0) and (n & (n - 1) == 0))
print(n.bit_count())

a = 0 or 5
b = 1 and 7
print(a, b)
print(1 < 2 < 3)
`,
    edge: "Bitwise có ưu tiên thấp hơn so sánh; cần ngoặc. Dùng `is` với số nhỏ. Rút gọn `or` trả về toán hạng chứ không hẳn bool.",
    pitfalls: "Viết `n & n-1 == 0` thiếu ngoặc. Nhầm `and/or` với `&/|`. Dùng truthy để kiểm tra None thay vì `is None`.",
    optimize: "Dùng bit_count thay đếm bằng vòng lặp, dùng đoản mạch đặt điều kiện rẻ trước, dùng f-string cho định dạng.",
    use: "Tối ưu bitmask, kiểm tra điều kiện, xử lý trạng thái và viết biểu thức ngắn.",
    trace: ["Xác định toán tử phù hợp", "Kiểm tra ưu tiên và ngoặc", "Tận dụng đoản mạch", "Dùng bit trick khi có thể"],
    ref: ["Python Docs: Expressions", "https://docs.python.org/3/reference/expressions.html", "docs", "Bảng ưu tiên toán tử chính thức."],
    lessons: ["py-foundation"], problems: ["cses:1617"],
    source: "Phần 1 Chương 4 của tài liệu Python đính kèm, rút gọn và ví dụ lại.",
  },
  {
    id: "wiki-py-function-args", cat: "py-functions", no: 2,
    title: "Tham số mặc định, *args và **kwargs",
    summary: "Thiết kế hàm Python linh hoạt mà không dính bẫy đối tượng khả biến dùng chung.",
    tags: ["python", "function", "args", "kwargs"], level: "intermediate",
    theory: "Tham số mặc định được tạo một lần khi định nghĩa hàm, không tạo lại mỗi lần gọi. Vì vậy không dùng `[]` hay `{}` làm mặc định; dùng None rồi tạo mới. *args gom positional thành tuple, **kwargs gom keyword thành dict.",
    math: "Chữ ký hàm là ánh xạ từ tên tham số tới giá trị. Keyword-only args sau `*` bắt buộc đặt tên, positional-only trước `/` chỉ truyền theo vị trí.",
    example: ["Bẫy bucket", "add(1), add(2) với bucket=[]", "[1], [1,2]", "Dùng bucket=None để mỗi lần gọi tạo list mới."],
    cost: "Gọi hàm O(1) hằng số; unpack *args/**kwargs tạo tuple/dict tạm O(số tham số).",
    proof: "Giá trị mặc định được lưu trong đối tượng hàm; mọi lần gọi thiếu tham số đều dùng cùng đối tượng đó, giải thích kết quả dính.",
    code: `def add_ok(x, bucket=None):
    if bucket is None:
        bucket = []
    bucket.append(x)
    return bucket

def summarize(*nums, prefix="tong", **extra):
    return prefix, sum(nums), extra

print(add_ok(1), add_ok(2))
print(summarize(1, 2, 3, prefix="S", note="demo"))
`,
    edge: "Truyền cùng lúc positional và keyword trùng tên gây TypeError. Mutable default chứa tuple của list vẫn dính. Keyword-only không có giá trị mặc định thì bắt buộc.",
    pitfalls: "Dùng `def f(a=[])`. Nhầm *args là list (thực chất tuple). Quên `**` khi gọi hàm với dict.",
    optimize: "Dùng None sentinel, type hint rõ ràng, tránh unpack quá nhiều keyword trong vòng lặp nóng.",
    use: "Hàm tiện ích, API module, handler nhận cấu hình tùy chọn.",
    trace: ["Quyết định tham số bắt buộc/tùy chọn", "Dùng None cho default khả biến", "Chọn *args hay **kwargs", "Kiểm tra gọi hàm với nhiều kiểu"],
    ref: ["Python Docs: Defining functions", "https://docs.python.org/3/tutorial/controlflow.html#defining-functions", "docs", "Tài liệu chính thức về tham số hàm."],
    lessons: ["py-functions"], problems: [],
  },
  {
    id: "wiki-py-scope-decorators", cat: "py-functions", no: 3,
    title: "Scope, closure và decorator cơ bản",
    summary: "Hiểu LEGB, nonlocal và cách decorator bọc hàm để tái sử dụng logic trước/sau.",
    tags: ["python", "scope", "closure", "decorator"], level: "advanced",
    theory: "Python tìm tên theo thứ tự Local, Enclosing, Global, Built-in (LEGB). Hàm lồng có thể nhớ biến của hàm ngoài (closure). Decorator là hàm nhận một hàm, trả hàm mới, thường dùng @name để thêm logging, cache hoặc kiểm tra quyền.",
    math: "Closure lưu tham chiếu tới biến ngoài, không phải giá trị tại thời điểm định nghĩa; vòng lặp tạo closure cần bind mặc định để tránh cùng một biến bị thay đổi.",
    example: ["Decorator đếm lời gọi", "gọi f() 3 lần", "calls=3", "Wrapper tăng counter rồi gọi hàm gốc."],
    cost: "Mỗi lần gọi qua decorator tốn thêm một lời gọi hàm O(1). Cache decorator giảm thời gian khi trạng thái lặp.",
    proof: "Decorator bảo toàn hành vi khi wrapper gọi đúng hàm gốc với cùng tham số và trả cùng kết quả, chỉ thêm tác dụng phụ có chủ đích.",
    code: `from functools import wraps

def count_calls(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        wrapper.calls += 1
        return fn(*args, **kwargs)
    wrapper.calls = 0
    return wrapper

@count_calls
def square(x):
    return x * x

print(square(3), square(4), square.calls)
`,
    edge: "Biến global cần `global` để gán; biến enclosing cần `nonlocal`. Decorator quên wraps làm mất __name__/__doc__.",
    pitfalls: "Đọc biến ngoài rồi gán mà quên nonlocal. Dùng mutable default trong closure. Decorator không trả hàm.",
    optimize: "Dùng functools.lru_cache cho hàm thuần túy, wraps để giữ metadata, tránh decorator trong vòng lặp nóng.",
    use: "Cache, logging, đo thời gian, kiểm tra đầu vào và xây framework nhỏ.",
    trace: ["Xác định phạm vi biến", "Tạo closure nếu cần nhớ trạng thái", "Bọc hàm bằng decorator", "Dùng wraps để giữ metadata"],
    ref: ["Python Docs: Scopes and namespaces", "https://docs.python.org/3/reference/executionmodel.html", "docs", "Tài liệu chuẩn về LEGB."],
    lessons: ["py-functions"], problems: [],
  },
  {
    id: "wiki-py-imports-modules", cat: "py-modules", no: 1,
    title: "import, sys.path và tổ chức module",
    summary: "Hiểu cách Python tìm module, tránh import circular và dùng __name__ == '__main__' đúng cách.",
    tags: ["python", "module", "import"], level: "beginner",
    theory: "Mỗi file .py là một module. `import x` thực thi module x và gắn tên x vào namespace hiện tại; `from x import y` lấy trực tiếp y. Python tìm module theo sys.path, bắt đầu với thư mục chạy script. `if __name__ == '__main__'` giúp file vừa import được vừa chạy được.",
    math: "sys.path là danh sách đường dẫn được duyệt tuần tự; module đầu tiên tìm thấy được dùng, nên tên trùng có thể gây import nhầm.",
    example: ["Chạy script", "python main.py", "main in ket qua", "Code trong block __main__ chỉ chạy khi file là entry point."],
    cost: "Import tốn chi phí một lần; các import sau lấy từ sys.modules. Import circular làm module được khởi tạo chưa xong.",
    proof: "Python cache module trong sys.modules để tránh thực thi lại; vòng lặp import xảy ra khi hai module chờ nhau hoàn tất.",
    code: `# utils.py
def normalize(s):
    return ' '.join(s.split())

# main.py
import sys
from utils import normalize

if __name__ == '__main__':
    print(normalize('  xin   chao  '))
    print(sys.path[0])
`,
    edge: "Chạy script từ thư mục khác làm sys.path[0] thay đổi. Tên module trùng thư viện chuẩn. Import hai file cùng tên ở hai package.",
    pitfalls: "Đặt logic chạy ngay ở module dùng để import. Dùng `import *` làm ô nhiễm namespace. Đặt file tên json.py rồi import json.",
    optimize: "Dùng package có __init__.py, import cụ thể thay vì *, tách hàm vào module nhỏ và giữ entry point mỏng.",
    use: "Tổ chức dự án Python, tái sử dụng hàm và viết script vừa chạy vừa import.",
    trace: ["Xác định file entry point", "Tách hàm vào module", "Import có tên cụ thể", "Bảo vệ code chạy bằng __main__"],
    ref: ["Python Docs: Modules", "https://docs.python.org/3/tutorial/modules.html", "docs", "Tài liệu chính thức về module và package."],
    lessons: ["py-foundation"], problems: [],
  },
  {
    id: "wiki-py-stdlib", cat: "py-modules", no: 2,
    title: "Thư viện chuẩn: math, itertools, collections",
    summary: "Dùng các module có sẵn thay vì tự cài đặt để giảm code và tăng tốc.",
    tags: ["python", "stdlib", "itertools", "collections"], level: "intermediate",
    theory: "math cung cấp isqrt, gcd, comb. itertools cung cấp product, permutations, combinations, chain. collections cung cấp Counter, defaultdict, deque. Đây là những công cụ được tối ưu bằng C và được kiểm thử kỹ.",
    math: "itertools.combinations(n,k) sinh C(n,k) tổ hợp; permutations sinh n! hoán vị. Đếm số ứng viên trước khi sinh để tránh chạy quá lâu.",
    example: ["Đếm tần suất", "aab", "a:2 b:1", "Counter('aab') trả dict-like với giá trị mặc định 0."],
    cost: "Hàm C nhanh hơn vòng lặp Python. Sinh tổ hợp vẫn O(C(n,k)) không thể giảm nếu cần liệt kê.",
    proof: "Thư viện chuẩn định nghĩa sẵn thứ tự sinh và xử lý biên, nên dùng nó tránh lỗi off-by-one tự viết.",
    code: `import math
from itertools import combinations
from collections import Counter, deque

print(math.isqrt(50), math.gcd(12, 18))
print(list(combinations([1, 2, 3], 2)))
print(Counter('aab'))

q = deque([1, 2])
q.appendleft(0)
print(q.pop(), q)
`,
    edge: "combinations với k > n trả rỗng. Counter truyền khóa vắng trả 0 thay vì lỗi. deque không hỗ trợ cắt lát tùy ý.",
    pitfalls: "Tự viết product thay vì itertools.product. Dùng list(deque) trong vòng lặp. Quên Counter chỉ đếm hashable.",
    optimize: "Dùng islice để lấy một phần, Counter.most_common, defaultdict thay vì get mỗi lần, deque cho hai đầu.",
    use: "Bài toán tổ hợp, đếm tần suất, hàng đợi và xử lý dữ liệu nhanh.",
    trace: ["Nhận diện tác vụ chuẩn", "Chọn module phù hợp", "Kiểm tra số ứng viên", "Dùng iterator lười"],
    ref: ["Python Docs: itertools", "https://docs.python.org/3/library/itertools.html", "docs", "Tài liệu chính thức của itertools."],
    lessons: ["py-practice"], problems: [],
  },
  {
    id: "wiki-py-packages-env", cat: "py-modules", no: 3,
    title: "Package, virtual environment và requirements",
    summary: "Tách dự án thành package, cô lập dependency và ghi phiên bản để chạy lại được.",
    tags: ["python", "package", "venv", "requirements"], level: "intermediate",
    theory: "Package là thư mục có __init__.py chứa các module. Virtual environment tạo Python/site-packages riêng cho từng dự án, tránh xung đột phiên bản. requirements.txt liệt kê dependency để cài lại bằng pip.",
    math: "Phiên bản thường dùng quy ước major.minor.patch; khóa `==` để tái hiện chính xác, `>=` khi chấp nhận nâng cấp.",
    example: ["Cài lại môi trường", "requirements.txt", "numpy==2.0.1", "pip install -r requirements.txt tạo đúng môi trường đã ghi."],
    cost: "Tạo venv tốn dung lượng và thời gian một lần; import từ package có thêm chi phí khởi tạo nhỏ.",
    proof: "Môi trường cô lập đảm bảo module found là phiên bản đã cài trong venv, không phải bản hệ thống.",
    code: `# Cấu trúc dự án
# project/
#   __init__.py
#   core.py
#   requirements.txt

# core.py
def greet(name):
    return "Xin chao " + name

# __init__.py
from .core import greet
`,
    edge: "Quên __init__.py với package cũ. Dùng relative import khi chạy file trực tiếp gây ImportError. Không ghi khóa phiên bản.",
    pitfalls: "Cài thư viện global cho mọi dự án. Commit .venv vào repo. Dùng import tuyệt đối trùng tên module nội bộ.",
    optimize: "Dùng pyproject.toml cho dự án mới, pip freeze > requirements.txt sau khi ổn định, tách requirements-dev.txt.",
    use: "Làm việc nhóm, deploy và tái hiện môi trường học tập.",
    trace: ["Tạo cấu trúc package", "Tạo venv riêng", "Cài dependency", "Ghi requirements"],
    ref: ["Python Docs: Virtual environments", "https://docs.python.org/3/library/venv.html", "docs", "Tài liệu chính thức về venv."],
    lessons: ["py-practice"], problems: [],
  },
  {
    id: "wiki-py-class-basics", cat: "py-oop", no: 1,
    title: "Class, object và self",
    summary: "Định nghĩa lớp, khởi tạo trạng thái bằng __init__ và phân biệt thuộc tính lớp/thuộc tính thực thể.",
    tags: ["python", "oop", "class"], level: "beginner",
    theory: "Class là bản thiết kế, object là thể hiện. __init__ chạy khi tạo object, tham số đầu tiên self là chính đối tượng. Thuộc tính định nghĩa trong class là dùng chung; thuộc tính gán qua self là riêng từng object.",
    math: "Mỗi object có namespace riêng (__dict__). Tra cứu thuộc tính đi từ object rồi lên class, nên thuộc tính object che thuộc tính class cùng tên.",
    example: ["Đếm số sinh viên", "Student('An',9)", "An 9", "__init__ gán self.name và self.score."],
    cost: "Tạo object O(1) hằng số; tra cứu thuộc tính O(1) trung bình qua dict.",
    proof: "self nhận object hiện tại do Python truyền tự động, nên gán self.x luôn tác đúng lên thực thể được tạo.",
    code: `class Student:
    school = "Zeta"

    def __init__(self, name, score):
        self.name = name
        self.score = score

    def describe(self):
        return f"{self.name}: {self.score} - {self.school}"

an = Student("An", 9)
binh = Student("Binh", 8)
an.school = "Zeta Junior"
print(an.describe())
print(binh.describe())
`,
    edge: "Quên self trong định nghĩa phương thức. Gán thuộc tính mutable dùng chung ở cấp class. __init__ trả giá trị không phải None.",
    pitfalls: "Dùng `Student.describe(an)` thay vì an.describe() khi mới học. Nhầm class attribute là riêng từng object. Đặt logic nặng trong __init__.",
    optimize: "Dùng __slots__ nếu tạo hàng triệu object nhỏ, tách method thuần thành hàm nếu không cần trạng thái.",
    use: "Mô hình hóa thực thể, tổ chức code lớn và chuẩn bị cho kế thừa/composition.",
    trace: ["Định nghĩa class", "Khởi tạo trạng thái trong __init__", "Viết phương thức dùng self", "Tạo object và gọi method"],
    ref: ["Python Docs: Classes", "https://docs.python.org/3/tutorial/classes.html", "docs", "Tài liệu chính thức về class/object."],
    lessons: ["py-practice"], problems: [],
  },
  {
    id: "wiki-py-inheritance", cat: "py-oop", no: 2,
    title: "Kế thừa, super() và ghi đè phương thức",
    summary: "Tái sử dụng code thành phần cha và mở rộng hành vi mà không phá vỡ bất biến.",
    tags: ["python", "oop", "inheritance"], level: "intermediate",
    theory: "Lớp con kế thừa thuộc tính/phương thức của lớp cha. Ghi đè phương thức cho phép thay hành vi; super() gọi triển khai của cha, cần thiết để giữ bất biến. Python hỗ trợ đa kế thừa với MRO (C3 linearization).",
    math: "MRO là thứ tự tìm phương thức; C3 đảm bảo lớp cha luôn đứng sau lớp con và không mâu thuẫn thứ tự.",
    example: ["Lớp Shape và Circle", "Circle(3)", "dien tich 28.27", "Circle.__init__ gọi super().__init__ rồi đặt radius."],
    cost: "Tra cứu phương thức qua MRO là O(số lớp trong MRO), thường nhỏ. Không có chi phí vtable like C++.",
    proof: "Nếu lớp con gọi super().__init__ và chỉ thêm bất biến mới, mọi bất biến của cha vẫn được thiết lập.",
    code: `import math

class Shape:
    def __init__(self, name):
        self.name = name

    def area(self):
        raise NotImplementedError

class Circle(Shape):
    def __init__(self, r):
        super().__init__("circle")
        self.r = r

    def area(self):
        return math.pi * self.r * self.r

c = Circle(3)
print(c.name, round(c.area(), 2))
print(Circle.__mro__)
`,
    edge: "Đa kế thừa có diamond problem; MRO quyết định. Gọi super() với chữ ký sai. Ghi đè nhưng quên gọi cha.",
    pitfalls: "Dùng kế thừa chỉ để dùng lại một hàm nhỏ (nên dùng composition). Quên super(). Tạo base class trừu tượng nhưng không raise.",
    optimize: "Ưu tiên composition khi quan hệ không phải 'is-a', dùng abc.ABC cho interface rõ ràng, giữ MRO đơn giản.",
    use: "Framework plugin, lớp cơ sở chung và mô hình kế thừa tự nhiên như Shape/Animal.",
    trace: ["Xác định quan hệ is-a", "Gọi super trong __init__", "Ghi đè phương thức cần thiết", "Kiểm tra MRO"],
    ref: ["Python Docs: Inheritance", "https://docs.python.org/3/tutorial/classes.html#inheritance", "docs", "Tài liệu kế thừa và MRO."],
    lessons: ["py-practice"], problems: [],
  },
  {
    id: "wiki-py-dataclass-magic", cat: "py-oop", no: 3,
    title: "dataclass, __slots__ và magic methods",
    summary: "Giảm boilerplate cho lớp dữ liệu và dùng dunder method để tích hợp với ngôn ngữ.",
    tags: ["python", "dataclass", "slots", "dunder"], level: "advanced",
    theory: "@dataclass tự sinh __init__, __repr__, __eq__ cho lớp chủ yếu chứa dữ liệu. __slots__ khóa tập thuộc tính và bỏ __dict__, giúp tiết kiệm bộ nhớ khi tạo nhiều object. Magic methods như __len__, __iter__, __lt__ cho phép dùng len, for, sorted trực tiếp.",
    math: "Không có __dict__ giúp mỗi object nhỏ hơn đáng kể; đổi lại không thêm thuộc tính động được.",
    example: ["Điểm 2D", "Point(3,4)", "Point(x=3, y=4)", "dataclass sinh repr và eq tự động."],
    cost: "Khởi tạo dataclass tốn một lần sinh method lúc định nghĩa class. __slots__ giảm bộ nhớ mỗi object.",
    proof: "Các magic method là hook chuẩn của Python; cài đặt đúng kiểu trả về thì toán tử tương ứng hoạt động đúng.",
    code: `from dataclasses import dataclass

@dataclass(frozen=True, slots=True)
class Point:
    x: int
    y: int

    def __add__(self, other):
        return Point(self.x + other.x, self.y + other.y)

p = Point(1, 2) + Point(3, 4)
print(p)
print({Point(0, 0), Point(0, 0)})
`,
    edge: "frozen=True không đưa vào set được nếu field khả biến. __slots__ chặn thuộc tính mới. Magic method trả sai kiểu gây TypeError.",
    pitfalls: "Dùng dataclass cho lớp có nhiều logic kế thừa phức tạp. Quên eq khi cần so sánh. Dùng __slots__ nhưng vẫn gán thuộc tính động.",
    optimize: "Dùng frozen=True cho giá trị bất biến, slots=True cho số lượng object lớn, order=True khi cần sort.",
    use: "Node đồ thị, trạng thái DP, cấu hình và đối tượng giá trị trong xử lý dữ liệu.",
    trace: ["Xác định lớp thiếu về dữ liệu", "Dùng dataclass sinh method", "Thêm slots nếu tối ưu RAM", "Cài magic method cần thiết"],
    ref: ["Python Docs: dataclasses", "https://docs.python.org/3/library/dataclasses.html", "docs", "Tài liệu chính thức của dataclass."],
    lessons: ["py-practice"], problems: [],
  },
  {
    id: "wiki-py-list-tuple", cat: "py-collections", no: 1,
    title: "List và tuple",
    summary: "Chọn list khi cần sửa, tuple khi cần cố định; hiểu slice, unpacking và chi phí sao chép.",
    tags: ["python", "list", "tuple", "slice"], level: "beginner",
    theory: "list là mảng động khả biến, lưu tham chiếu tới đối tượng; tuple là dãy bất biến. Cả hai đều idx O(1), nhưng chèn/xóa giữa list tốn O(n) vì phải dời các phần tử. Slice tạo đối tượng mới, không phải view như mảng C++ hay NumPy. Unpacking `a, b = b, a` đổi giá trị không cần biến tạm.",
    math: "list.append là O(1) khấu hao; insert(0, x) là O(n). tuple.hash chỉ dùng được khi mọi phần tử hashable, nên tuple thường làm key dict thay vì list.",
    example: ["Đảo hai biến", "a=1, b=2", "a=2, b=1", "Python tính vế phải thành tuple rồi unpack vào vế trái."],
    cost: "Truy cập O(1). Duyệt O(n). Slice O(k) và cấp phát mảng mới. list[:] sao chép nông.",
    proof: "Mọi phần tử trong list/tuple có chỉ số xác định; slice lấy đúng các chỉ số trong khoảng nửa mở [start, stop).",
    code: `a = [3, 1, 2]
a.append(4)
a.insert(0, 0)
a.sort(key=lambda x: -x)
print(a[:3], a[-2:])

x, y = 1, 2
x, y = y, x
print(x, y)

point = (3, 4)
print(point[0], len(point))
`,
    edge: "Slice với step âm đảo thứ tự. list chứa list thì slice chỉ sao chép lớp ngoài. tuple rỗng vẫn hợp lệ.",
    pitfalls: "Dùng list làm key dict. Nhầm `a[-1]` lấy phần tử cuối trong khi `a[:-1]` lấy mọi phần tử trừ cuối. Sửa list khi đang lặp qua chính nó.",
    optimize: "Dùng deque nếu thêm/xóa ở đầu thường xuyên, dùng tuple cho dữ liệu cố định, dùng `sorted` thay vì sửa list gốc khi cần giữ bản gốc.",
    use: "Lưu dãy bài toán, stack đơn giản, tọa độ, cặp giá trị và unpacking trong thuật toán.",
    trace: ["Chọn list hay tuple", "Duyệt hoặc cập nhật theo chỉ số", "Tạo slice nếu cần đoạn mới", "Unpack kết quả khi trả về nhiều giá trị"],
    ref: ["Python Docs: More on lists", "https://docs.python.org/3/tutorial/datastructures.html", "docs", "Tài liệu chuẩn về list và tuple."],
    lessons: ["py-lists"], problems: [],
  },
  {
    id: "wiki-py-dict", cat: "py-collections", no: 2,
    title: "Dict: ánh xạ khóa và giá trị",
    summary: "Dùng dict cho tra cứu nhanh, hiểu thứ tự chèn, get/setdefault và key hashable.",
    tags: ["python", "dict", "hash", "mapping"], level: "beginner",
    theory: "dict lưu cặp khóa-giá trị, tra cứu trung bình O(1) nhờ bảng băm. Khóa phải hashable và không đổi; list không làm key được nhưng tuple chứa số thì được. Python 3.7+ giữ thứ tự chèn, giúp lặp dict ổn định. `get` tránh KeyError, `setdefault` gán giá trị mặc định nếu khóa chưa tồn tại.",
    math: "Bảng băm có hệ số tải alpha; truy vấn kỳ vọng O(1) nhưng worst case O(n) khi va chạm. Vì vậy không nên dùng dữ liệu do người dùng kiểm soát làm key nếu cần chống anti-hash.",
    example: ["Đếm tần suất", "a b a", "a:2 b:1", "Dùng d[k] = d.get(k, 0) + 1 hoặc Counter."],
    cost: "get/set O(1) trung bình, O(n) worst case. Duyệt O(n). Bộ nhớ O(số khóa).",
    proof: "Mỗi khóa ánh xạ duy nhất tới một giá trị; cập nhật bằng phép gán thay thế giá trị cũ nên không tạo trùng khóa.",
    code: `freq = {}
for ch in "banana":
    freq[ch] = freq.get(ch, 0) + 1

for key, value in sorted(freq.items()):
    print(key, value)

groups = {}
groups.setdefault("even", []).append(2)
groups.setdefault("even", []).append(4)
print(groups)
`,
    edge: "Khóa vắng với `d[k]` gây KeyError. Khóa tự định nghĩa cần __hash__ và __eq__ nhất quán. Dict thay đổi trong lúc lặp gây RuntimeError.",
    pitfalls: "Dùng list làm key. Dùng `if k in d: d[k]` thay vì get/setdefault. Nhầm dict giữ thứ tự sắp xếp theo khóa.",
    optimize: "Dùng Counter cho đếm, defaultdict cho nhóm, `dict.items()` để lặp cả cặp, khóa tuple thay vì ghép chuỗi.",
    use: "Đếm, cache, ánh xạ tên sang id, lưu danh sách kề và cấu hình.",
    trace: ["Xác định khóa hashable", "Tra cứu bằng get", "Cập nhật giá trị", "Duyệt items để xuất kết quả"],
    ref: ["Python Docs: Dictionaries", "https://docs.python.org/3/library/stdtypes.html#mapping-types-dict", "docs", "Tài liệu chuẩn về dict."],
    lessons: ["py-practice"], problems: [],
  },
  {
    id: "wiki-py-set", cat: "py-collections", no: 3,
    title: "Set và frozen set",
    summary: "Loại trùng, kiểm tra thuộc tính và tính giao/hợp/hiệu bằng tập hợp trong Python.",
    tags: ["python", "set", "unique", "frozenset"], level: "beginner",
    theory: "set lưu các phần tử hashable không trùng, không có thứ tự cố định; membership trung bình O(1). frozen set là phiên bản bất biến, có thể làm key dict hoặc phần tử của set khác. Phép `|`, `&`, `-`, `^` tương ứng hợp, giao, hiệu và hiệu đối xứng.",
    math: "Với hai tập A, B kích thước a, b: `A | B` tốn O(a+b), `A & B` thường O(min(a,b)). Dùng set để loại trùng giảm từ O(n^2) của kiểm tra từng cặp xuống O(n) trung bình.",
    example: ["Phần tử khác nhau", "1 2 2 3", "1 2 3", "Chuyển danh sách thành set rồi sort nếu cần thứ tự."],
    cost: "Thêm/xóa/kiểm tra O(1) trung bình. Tạo set từ danh sách O(n). Bộ nhớ O(số phần tử khác nhau).",
    proof: "Mỗi giá trị xuất hiện tối đa một lần trong set theo định nghĩa; vì vậy chuyển danh sách sang set cho đúng tập giá trị phân biệt.",
    code: `nums = list(map(int, "1 2 2 3".split()))
unique = sorted(set(nums))
print(unique)

a = {1, 2, 3}
b = {3, 4}
print(a | b, a & b, a - b, a ^ b)
print(2 in a, 9 in a)

frozen = frozenset([1, 2])
print({frozen: "key hop le"})
`,
    edge: "set không lưu thứ tự; cần sort khi in. Phần tử phải hashable. set rỗng dùng `set()`, không phải `{}` (đó là dict).",
    pitfalls: "Dùng `{}` cho set rỗng. Nhầm set giữ thứ tự chèn. Dùng set cho dữ liệu cần đếm số lần lặp.",
    optimize: "Dùng set khi chỉ cần membership, Counter khi cần tần suất, bitset cho universe nhỏ, frozenset cho key tổ hợp.",
    use: "Loại trùng, kiểm tra đã thăm, bài toán tập hợp, tìm phần tử chung giữa hai danh sách.",
    trace: ["Kiểm tra phần tử hashable", "Tạo set từ dữ liệu", "Thực hiện phép tập hợp", "Sort nếu cần thứ tự in"],
    ref: ["Python Docs: Set types", "https://docs.python.org/3/library/stdtypes.html#set-types-set-frozenset", "docs", "Tài liệu chuẩn về set/frozenset."],
    lessons: ["py-practice"], problems: [],
  },
  {
    id: "wiki-py-iterable-iterator", cat: "py-iterators", no: 1,
    title: "Iterable, iterator và next()",
    summary: "Phân biệt đối tượng có thể lặp với đối tượng lưu trạng thái lặp, dùng iter/next đúng cách.",
    tags: ["python", "iterator", "iterable", "next"], level: "intermediate",
    theory: "Iterable là đối tượng có `__iter__()` trả iterator; iterator là đối tượng có `__iter__()` và `__next__()`. Vòng for gọi iter() rồi next() đến khi gặp StopIteration. List là iterable nhưng không phải iterator; có thể tạo nhiều iterator độc lập từ cùng một list.",
    math: "Mỗi iterator là một con trỏ trạng thái trên dãy. next() trả phần tử hiện tại rồi tiến một bước, không quay lại được trừ khi tạo iterator mới.",
    example: ["Duyệt thủ công", "nums = [1, 2]", "1 rồi 2", "it = iter(nums); next(it) trả 1, next(it) trả 2."],
    cost: "Tạo iterator O(1); mỗi next O(1) với list, O(kích thước nút) với cây. Bộ nhớ O(1) ngoài nguồn dữ liệu.",
    proof: "Giao thức iterator quy định StopIteration là tín hiệu kết thúc, nên for biết dừng mà không cần biết độ dài nguồn.",
    code: `nums = [1, 2, 3]
it = iter(nums)
print(next(it))
print(next(it))
print(list(it))
print(iter(nums) is iter(nums), iter(it) is it)

class Squares:
    def __init__(self, n):
        self.n = n
        self.i = 0
    def __iter__(self):
        return self
    def __next__(self):
        if self.i >= self.n:
            raise StopIteration
        r = self.i * self.i
        self.i += 1
        return r

print(list(Squares(4)))
`,
    edge: "next() khi đã cạn gây StopIteration nếu không có default. Iterator tự trả self thì chỉ dùng được một lần. Dữ liệu thay đổi khi đang lặp có thể cho kết quả bất ngờ.",
    pitfalls: "Gọi next(list) thay vì next(iter(list)). Nhầm mọi iterable đều là iterator. Quên raise StopIteration trong __next__.",
    optimize: "Dùng iterator có trạng thái nhỏ cho luồng dữ liệu lớn, dùng enumerate/zip thay vì tự quản chỉ số, dùng itertools.islice để cắt lười.",
    use: "Đọc file dòng-by-dòng, luồng dữ liệu lớn, implement collection tùy biến và các pipeline xử lý.",
    trace: ["Gọi iter() để lấy iterator", "Gọi next() từng bước", "Bắt StopIteration để dừng", "Tạo iterator mới nếu cần duyệt lại"],
    ref: ["Python Docs: Iterator types", "https://docs.python.org/3/library/stdtypes.html#iterator-types", "docs", "Tài liệu giao thức iterator."],
    lessons: ["py-practice"], problems: [],
  },
  {
    id: "wiki-py-itertools", cat: "py-iterators", no: 2,
    title: "itertools: chain, product, groupby",
    summary: "Kết hợp iterator có sẵn để sinh hoán vị, tổ hợp và gom nhóm mà không lưu toàn bộ kết quả.",
    tags: ["python", "itertools", "combinatorics", "lazy"], level: "intermediate",
    theory: "itertools.chain nối nhiều iterable; product sinh tích Descartes; permutations/combinations sinh hoán vị/tổ hợp; groupby gom các phần tử liên tiếp có cùng key. Các hàm trả iterator lười, phù hợp khi không cần materialize danh sách.",
    math: "product(A, B) có |A|*|B| bộ; combinations(n,k) có C(n,k) tổ hợp; permutations(n,k) có n!/(n-k)! hoán vị. groupby chỉ gom đoạn liên tiếp nên thường sort trước.",
    example: ["Gom theo chẵn/lẻ", "1 3 2 4", "odd:1,3 even:2,4", "Sort theo key rồi groupby để các phần tử cùng nhóm đứng liên tiếp."],
    cost: "Mỗi phần tử sinh O(1) hằng số; tổng tỉ lệ số kết quả. Bộ nhớ O(1) nếu không list() kết quả.",
    proof: "Các iterator itertools sinh đúng theo định nghĩa toán học của tích/tổ hợp/hoán vị và trả từng kết quả một lần.",
    code: `from itertools import chain, product, combinations, groupby

print(list(chain([1, 2], [3, 4])))
print(list(product([0, 1], repeat=2)))
print(list(combinations("abc", 2)))

nums = [1, 3, 2, 4]
for key, group in groupby(sorted(nums, key=lambda x: x % 2), key=lambda x: x % 2):
    print(key, list(group))
`,
    edge: "groupby không gom các nhóm rời nhau. product repeat lớn sinh số lượng khổng lồ. Iterator chỉ tiêu thụ một lần.",
    pitfalls: "Gọi list(groupby(...)) rồi mong group còn dùng được. Quên sort trước groupby. Đánh giá product quá lớn.",
    optimize: "Dùng islice để giới hạn, dùng chain.from_iterable cho danh sách lồng, tiêu thụ group ngay trong vòng lặp.",
    use: "Sinh test, bài toán tổ hợp, gom nhóm dữ liệu và xử lý luồng lớn.",
    trace: ["Chọn hàm itertools phù hợp", "Ước lượng số kết quả", "Giữ dạng iterator", "Tiêu thụ từng phần tử khi cần"],
    ref: ["Python Docs: itertools", "https://docs.python.org/3/library/itertools.html", "docs", "Tài liệu chính thức của itertools."],
    lessons: ["py-practice"], problems: [],
  },
  {
    id: "wiki-py-iterator-lazy", cat: "py-iterators", no: 3,
    title: "Iterator lười và bộ nhớ",
    summary: "Xử lý dữ liệu lớn bằng luồng iterator thay vì materialize danh sách trung gian.",
    tags: ["python", "lazy", "memory", "stream"], level: "advanced",
    theory: "Materialize nghĩa là tạo list chứa toàn bộ kết quả. Với file hàng triệu dòng hoặc tích của nhiều dãy, điều này tốn RAM. Iterator lười chỉ tính phần tử khi được next, nên bộ nhớ gần như hằng số nhưng không truy ngẫu nhiên được và chỉ đi một chiều.",
    math: "Nếu mỗi phần tử tốn B byte và có n phần tử, list tốn khoảng n*B; iterator lười tốn O(B) cho phần tử hiện tại cộng trạng thái.",
    example: ["Tổng bình phương 10^7 số", "range(10**7)", "Không cần list", "sum(x*x for x in range(10**7)) chỉ giữ một giá trị tại một thời điểm."],
    cost: "Thời gian vẫn O(n), bộ nhớ giảm từ O(n) xuống O(1). Chi phí mỗi next có thể cao hơn do gọi hàm generator.",
    proof: "Mọi phần tử được tạo, xử lý rồi bỏ trước khi tạo phần tử tiếp theo, nên không có n phần tử tồn tại đồng thời.",
    code: `import sys

def lines(path):
    with open(path, encoding="utf-8") as f:
        for line in f:
            yield line.rstrip("\\n")

def long_lines(path, min_len=80):
    return (line for line in lines(path) if len(line) >= min_len)

# Với dữ liệu lớn: khong nen dung list(lines(path))
print("stream san sang")
`,
    edge: "Iterator không đảo ngược và không lấy lại phần tử đã tiêu thụ. Nếu cần nhiều lần duyệt, hãy lưu hoặc tạo lại nguồn. File đóng khi generator bị hủy.",
    pitfalls: "Vô tình list() iterator lớn. Dùng `len()` trên iterator. Giữ tham chiếu iterator quá lâu làm file không đóng.",
    optimize: "Dùng generator expression,osing context manager trong generator, islice và takewhile để giới hạn, chunks cho batch xử lý.",
    use: "Đọc log lớn, ETL, xử lý dữ liệu streaming và bài toán giới hạn RAM.",
    trace: ["Xác định nguồn dữ liệu lớn", "Tránh list trung gian", "Chain các iterator", "Tiêu thụ kết quả ngay"],
    ref: ["Python Docs: Functional programming HOWTO", "https://docs.python.org/3/howto/functional.html", "docs", "Tham khảo iterator và generator expressions."],
    lessons: ["py-practice"], problems: [],
  },
  {
    id: "wiki-py-generator-yield", cat: "py-generators", no: 1,
    title: "Generator function và yield",
    summary: "Dùng yield để tạo iterator lười, tạm dừng hàm và tự động dọn tài nguyên.",
    tags: ["python", "generator", "yield", "lazy"], level: "intermediate",
    theory: "Hàm có `yield` là generator function. Gọi nó không chạy thân hàm ngay mà trả generator. Mỗi next() chạy đến yield, trả giá trị rồi đóng băng trạng thái; lần next tiếp tục ngay sau yield. Khi hàm kết thúc, Python ném StopIteration.",
    math: "Generator mô tả dãy vô hạn hoặc rất lớn bằng công thức sinh, không cần lưu toàn bộ dãy. Ví dụ dãy Fibonacci chỉ cần giữ hai giá trị gần nhất.",
    example: ["Dãy Fibonacci vô hạn", "islice(fib(), 6)", "0 1 1 2 3 5", "Generator không bao giờ tự kết thúc nên cần giới hạn bằng islice."],
    cost: "Mỗi lần next có chi phí chuyển đổi ngữ cảnh nhỏ. Bộ nhớ O(1) cho trạng thái hàm thay vì O(n).",
    proof: "yield bảo tồn khung stack của hàm, nên các biến cục bộ giữ nguyên giữa các lần next và tiếp tục đúng vị trí đã dừng.",
    code: `from itertools import islice

def fib():
    a, b = 0, 1
    while True:
        yield a
        a, b = b, a + b

print(list(islice(fib(), 6)))

def prefixes(s):
    for i in range(1, len(s) + 1):
        yield s[:i]

print(list(prefixes("abc")))
`,
    edge: "Generator chỉ tiêu thụ một lần. return trong generator trở thành StopIteration(value). Generator chưa tiêu thụ hết có thể không chạy finally ngay.",
    pitfalls: "Nhầm gọi generator function là chạy code. Dùng `return` thay vì `yield` rồi mong có iterator. Dùng lại generator sau khi đã list().",
    optimize: "Tách generator nhỏ rồi chain, dùng yield from để ủy quyền, đóng bằng close() khi dừng sớm.",
    use: "Dãy vô hạn, đọc file lớn, pipeline xử lý và thay thế vòng lặp tạo list trung gian.",
    trace: ["Gọi hàm để tạo generator", "next() chạy đến yield", "Ghi nhận giá trị trả", "Tiếp tục từ vị trí đã dừng"],
    ref: ["Python Docs: Generators", "https://docs.python.org/3/glossary.html#term-generator", "docs", "Định nghĩa generator trong từ điển chính thức."],
    lessons: ["py-practice"], problems: [],
  },
  {
    id: "wiki-py-generator-expression", cat: "py-generators", no: 2,
    title: "Generator expression, send() và close()",
    summary: "Viết generator ngắn gọn và điều khiển generator bằng send/throw/close khi cần.",
    tags: ["python", "generator", "send", "expression"], level: "advanced",
    theory: "Generator expression `(expr for x in xs if cond)` tạo generator tương đương hàm có yield. `send(value)` vừa lấy phần tử tiếp theo vừa gửi giá trị vào biểu thức yield đang dừng. `close()` ném GeneratorExit để chạy finally. Dùng send chủ yếu cho coroutine kiểu cũ; code mới thường dùng async/await cho tác vụ bất đồng bộ.",
    math: "Biểu thức `yield x` nhận giá trị gửi tới làm kết quả của chính biểu thức, nên `recv = yield item` có thể dùng làm điều khiển luồng.",
    example: ["Tổng không lưu list", "sum(x*x for x in range(5))", "30", "Generator expression được sum tiêu thụ trực tiếp, không tạo list [0,1,4,9,16]."],
    cost: "send/next O(1) hằng số; generator expression giảm bộ nhớ so với list comprehension.",
    proof: "Generator expression tuân theo cùng giao thức iterator; mỗi item được tính đúng biểu thức và điều kiện lọc trước khi trả.",
    code: `total = sum(x * x for x in range(5))
print(total)

def accumulator():
    total = 0
    while True:
        value = yield total
        if value is None:
            break
        total += value

acc = accumulator()
print(next(acc))
print(acc.send(5))
print(acc.send(3))
acc.close()
`,
    edge: "send trước next() gây TypeError vì generator chưa dừng ở yield. close() có thể chạy finally. Generator expression dùng ngoặc tròn; dùng vuông là list comprehension.",
    pitfalls: "Dùng generator expression cho kết quả cần lặp nhiều lần. Quên next() đầu tiên với send. Nhầm `yield from` với `return`.",
    optimize: "Dùng list comprehension khi cần truy ngẫu nhiên, generator khi cần streaming, yield from để tái sử dụng generator con.",
    use: "Tối ưu bộ nhớ, xây pipeline, mô phỏng coroutine đơn giản và tiêu thụ dữ liệu lớn.",
    trace: ["Chọn generator expression hay hàm", "Khởi tạo bằng next()", "Gửi giá trị nếu cần", "Đóng generator khi xong"],
    ref: ["Python Docs: yield expression", "https://docs.python.org/3/reference/expressions.html#yield-expressions", "docs", "Tài liệu chuẩn về yield/send."],
    lessons: ["py-practice"], problems: [],
  },
  {
    id: "wiki-py-generator-pipeline", cat: "py-generators", no: 3,
    title: "Pipeline generator",
    summary: "Xâu chuỗi các generator nhỏ để tạo luồng đọc-lọc-biến đổi-ghi dễ test và tiết kiệm RAM.",
    tags: ["python", "generator", "pipeline", "stream"], level: "advanced",
    theory: "Pipeline là chuỗi các bước, mỗi bước nhận iterator và trả iterator. Nhờ đó dữ liệu chảy từng phần tử từ nguồn tới đích mà không tạo list trung gian. Các bước có thể test riêng bằng list() trên input nhỏ.",
    math: "Với k bước và n phần tử, tổng số lần xử lý là O(k*n), bộ nhớ O(k) cho trạng thái các generator, không phụ thuộc n.",
    example: ["Lọc số chẵn rồi bình phương", "1..6", "4 16 36", "read -> even -> square -> print, mỗi bước là generator."],
    cost: "Mỗi phần tử đi qua k generator nên có k lần gọi next; đổi lại RAM thấp và code rõ ràng.",
    proof: "Mỗi generator chuyển đúng một phần tử đầu vào thành không hoặc một phần tử đầu ra, nên toàn pipeline tương đương hợp của các phép chuyển đổi.",
    code: `def nums(seq):
    yield from seq

def even(xs):
    return (x for x in xs if x % 2 == 0)

def square(xs):
    return (x * x for x in xs)

pipeline = square(even(nums(range(1, 7))))
print(list(pipeline))

def first_n(xs, n):
    from itertools import islice
    yield from islice(xs, n)
`,
    edge: "Một bước tiêu thụ toàn bộ input phá vỡ tính lười (ví dụ sorted). Nguồn có tác dụng phụ cần đóng đúng. Pipeline chỉ chạy khi có tiêu thụ cuối cùng.",
    pitfalls: "Quên tiêu thụ pipeline nên tưởng code chưa chạy. Chèn list() giữa chừng làm tăng RAM. Dùng generator cho dữ liệu cần sắp xếp toàn bộ.",
    optimize: "Dùng itertools.tee nếu cần hai nhánh cùng đọc, tách bước sort thành điểm materialize có chủ đích, đặt log ở cuối pipeline.",
    use: "ETL, xử lý log, stream dữ liệu cảm biến và tách logic thành bước nhỏ dễ kiểm thử.",
    trace: ["Tách từng bước thành generator", "Nối bằng yield from hoặc expression", "Tiêu thụ ở đầu cuối", "Test từng bước với input nhỏ"],
    ref: ["Python Docs: Functional programming HOWTO", "https://docs.python.org/3/howto/functional.html", "docs", "Tham khảo pipeline và iterator."],
    lessons: ["py-practice"], problems: [],
  },
  {
    id: "wiki-py-try-except", cat: "py-exceptions", no: 1,
    title: "try, except, else và finally",
    summary: "Bắt lỗi có chủ đích, dùng else cho nhánh không lỗi và finally cho dọn dẹp tài nguyên.",
    tags: ["python", "exception", "try", "finally"], level: "beginner",
    theory: "try chứa code có thể lỗi; except bắt kiểu lỗi cụ thể; else chạy khi không có lỗi; finally luôn chạy dù có lỗi hay return. Nên bắt lỗi cụ thể thay vì `except Exception` trừ khi có lý do rõ ràng, vì bắt quá rộng che giấu bug.",
    math: "Luồng điều khiển là một trong ba nhánh: thành công -> else -> finally, có lỗi được bắt -> except -> finally, có lỗi không được bắt -> finally -> lan ra ngoài.",
    example: ["Chia an toàn", "10 / 0", "Khong the chia cho 0", "except ZeroDivisionError bắt đúng lỗi chia cho 0."],
    cost: "try/except gần như không tốn chi phí khi không có lỗi; việc tạo exception object tốn chi phí khi lỗi xảy ra.",
    proof: "Python chuyển điều khiển tới Except đầu tiên khớp kiểu; finally được thực thi bởi máy ảo trước khi rời khỏi block, kể cả khi có return.",
    code: `try:
    value = int(input("n = "))
    result = 10 // value
except ZeroDivisionError:
    print("Khong the chia cho 0")
except ValueError:
    print("Input phai la so nguyen")
else:
    print("Ket qua", result)
finally:
    print("Da xong thu đoan nay")
`,
    edge: "finally có return sẽ lấn kết quả return ở try/except. except Exception bắt cả KeyboardInterrupt? Thực ra KeyboardInterrupt kế thừa BaseException nên không bị bắt bởi Exception.",
    pitfalls: "Dùng `except:` trần trụi. Đặt else sai thứ tự. Bắt lỗi rồi không xử lý chỉ để code chạy tiếp.",
    optimize: "Dùng with thay vì try/finally cho file, bắt lỗi cụ thể, log kèm ngữ cảnh thay vì chỉ in chuỗi ngắn.",
    use: "Nhập liệu người dùng, đọc file, gọi API và dọn tài nguyên trong chương trình học tập.",
    trace: ["Đặt code dễ lỗi trong try", "Bắt kiểu lỗi cụ thể", "Dùng else cho kết quả thành công", "Dùng finally để dọn dẹp"],
    ref: ["Python Docs: Errors and exceptions", "https://docs.python.org/3/tutorial/errors.html", "docs", "Tài liệu chính thức về try/except/finally."],
    lessons: ["py-practice"], problems: [],
  },
  {
    id: "wiki-py-custom-exceptions", cat: "py-exceptions", no: 2,
    title: "raise, custom exception và raise from",
    summary: "Định nghĩa lỗi riêng cho miền bài toán và giữ nguyên nguyên nhân gốc khi chuyển lỗi.",
    tags: ["python", "exception", "raise", "traceback"], level: "intermediate",
    theory: "Dùng `raise` để chủ động báo lỗi. Lớp lỗi tùy biến nên kế thừa Exception. `raise NewError(...) from exc` giữ traceback gốc và thể hiện chuỗi nguyên nhân; `from None` ẩn nguyên nhân khi muốn gọn. Không dùng exception để điều khiển luồng bình thường trong vòng lặp nóng.",
    math: "Exception chain là quan hệ nhân-quả giữa các lỗi; traceback cho biết đường gọi từ ngoài vào điểm raise.",
    example: ["Input không hợp lệ", "n = -1", "InvalidSize", "Hàm validate ném lỗi riêng thay vì trả -1 để gọi xử lý nhầm."],
    cost: "Tạo và ném exception tốn chi phí cao hơn trả mã lỗi, nên chỉ dùng cho trường hợp bất thường.",
    proof: "Kế thừa Exception đảm bảo lỗi được bắt bởi except tương ứng; `from` liên kết đối tượng lỗi gốc nên không mất thông tin chẩn đoán.",
    code: `class InvalidSize(ValueError):
    pass

def make_matrix(n, m):
    if n <= 0 or m <= 0:
        raise InvalidSize(f"Kich thuoc khong hop le: {n}x{m}")
    return [[0] * m for _ in range(n)]

try:
    make_matrix(0, 3)
except InvalidSize as err:
    print(type(err).__name__, err)
`,
    edge: "Lỗi tùy biến kế thừa BaseException sẽ không bị bắt bởi except Exception. `raise from` trong except khác với raise ngoài except. Traceback có thể chứa dữ liệu nhạy cảm.",
    pitfalls: "Định nghĩa class lỗi không kế thừa Exception. Dùng string làm exception bị Python deprecated. Nuốt lỗi rồi raise lỗi mới không có from.",
    optimize: "Giữ thông báo ngắn gọn, đính kèm ngữ cảnh có kiểm soát, dùng logging.exception thay vì print traceback trong ứng dụng lớn.",
    use: "Validate input, tách lỗi nghiệp vụ khỏi lỗi hệ thống và viết hàm thư viện dễ dùng.",
    trace: ["Xác định điều kiện bất thường", "Định nghĩa lớp lỗi riêng", "raise kèm thông báo", "Bắt ở ranh giới phù hợp"],
    ref: ["Python Docs: User-defined exceptions", "https://docs.python.org/3/tutorial/errors.html#user-defined-exceptions", "docs", "Tài liệu lỗi tùy biến và exception chaining."],
    lessons: ["py-practice"], problems: [],
  },
  {
    id: "wiki-py-robust-input", cat: "py-exceptions", no: 3,
    title: "Xử lý input thi đấu an toàn",
    summary: "Kết hợp đọc cả khối, helper parse và exception để chạy ổn với input thiếu hoặc sai định dạng.",
    tags: ["python", "input", "robustness", "validation"], level: "intermediate",
    theory: "Chương trình thi đấu thường giả sử input đúng, nhưng script học tập nên báo lỗi rõ ràng. Đọc `sys.stdin.read().split()` rồi parse theo số lượng kỳ vọng giúp tránh gọi input() nhiều lần. Helper `read_ints` nên kiểm tra số token và ném lỗi có ngữ cảnh thay vì IndexError khó hiểu.",
    math: "Nếu đề cho n và n số tiếp theo thì cần ít nhất n+1 token; kiểm tra điều kiện này trước khi truy cập danh sách token.",
    example: ["Input thiếu", "3 1 2", "Thieu 1 so", "Cần 4 token nhưng chỉ có 3, báo lỗi rõ ràng."],
    cost: "Đọc cả khối O(kích thước input) bộ nhớ. Parse O(số token). Kiểm tra thêm O(1).",
    proof: "Mọi truy cập token được bảo vệ bởi kiểm tra độ dài nên không phát sinh IndexError ngoài ý muốn.",
    code: `import sys

class BadInput(ValueError):
    pass

def read_ints(expected=None):
    tokens = sys.stdin.read().split()
    if expected is not None and len(tokens) < expected:
        raise BadInput(f"Can {expected} token, co {len(tokens)}")
    return [int(t) for t in tokens]

try:
    data = read_ints(expected=4)
    n, *nums = data
    print(n, sum(nums[:n]))
except BadInput as e:
    print("INPUT ERROR:", e)
except ValueError as e:
    print("PARSE ERROR:", e)
`,
    edge: "Input có dòng trống được split() bỏ qua. Số âm và số lớn parse được int tùy ý. Dữ liệu quá lớn thì đọc streaming thay vì read() toàn bộ.",
    pitfalls: "Chỉ bắt IndexError mà không báo thiếu bao nhiêu token. Gọi input() trong hàm parse. Trộn expected với số thực tế sai một đơn vị.",
    optimize: "Dùng map(int, tokens) cho nhanh, giữ helper riêng cho từng format, tách main() để test với StringIO.",
    use: "Script học tập, bộ test local, công cụ chuyển đổi dữ liệu và chương trình thi đấu có validation.",
    trace: ["Đọc toàn bộ token", "Kiểm tra số lượng", "Ép kiểu từng token", "Bắt lỗi có ngữ cảnh"],
    ref: ["Python Docs: sys.stdin", "https://docs.python.org/3/library/sys.html#sys.stdin", "docs", "Tài liệu chuẩn về sys.stdin."],
    lessons: ["py-practice"], problems: [],
  },
  {
    id: "wiki-py-text-files", cat: "py-files", no: 1,
    title: "Đọc ghi file text với encoding",
    summary: "Dùng with open, chỉ định encoding UTF-8 và xử lý newline khi làm việc với file tiếng Việt.",
    tags: ["python", "file", "encoding", "with"], level: "beginner",
    theory: "`open(path, mode, encoding='utf-8')` trả file object. Nên dùng `with` để tự đóng file dù có lỗi. Mode `r` đọc, `w` ghi đè, `a` ghi nối. Văn bản tiếng Việt cần UTF-8; nếu file lưu CP1258/UTF-16 thì phải đúng encoding tương ứng nếu không sẽ mojibake.",
    math: "Mỗi lần đọc cả file tốn O(kích thước file) bộ nhớ; đọc theo dòng tốn O(độ dài dòng lớn nhất).",
    example: ["Đọc và đếm dòng", "data.txt", "12 dòng", "for line in f đếm từng dòng không cần lưu toàn bộ nội dung."],
    cost: "Mở file O(1); đọc tuần tự O(n). Ghi với buffering nhanh hơn nhiều lần write nhỏ.",
    proof: "Context manager đảm bảo file.close() được gọi khi rời khỏi with, kể cả khi có exception trong thân block.",
    code: `from pathlib import Path

path = Path("data.txt")
path.write_text("Xin chao\\nZeta Wiki\\n", encoding="utf-8")

with path.open("r", encoding="utf-8") as f:
    lines = [line.rstrip("\\n") for line in f if line.strip()]

print(len(lines), lines)
`,
    edge: "File không tồn tại gây FileNotFoundError. newline='\r\n' trên Windows có thể chuyển đổi. BOM UTF-8 cần encoding='utf-8-sig'.",
    pitfalls: "Quên encoding khi đọc tiếng Việt. Dùng `f.read()` cho file rất lớn. Ghi rồi đọc mà không flush/close.",
    optimize: "Đọc theo dòng, dùng Path cho đường dẫn, dùng buffering mặc định, ghi nhiều dòng bằng writelines.",
    use: "Đọc dữ liệu local, log học tập, tải danh sách bài và lưu kết quả trung gian.",
    trace: ["Chọn chế độ r/w/a", "Mở file trong with", "Đọc từng dòng", "Rstrip newline trước khi xử lý"],
    ref: ["Python Docs: Reading and Writing Files", "https://docs.python.org/3/tutorial/inputoutput.html#reading-and-writing-files", "docs", "Tài liệu chính thức về open/with."],
    lessons: ["py-practice"], problems: [],
  },
  {
    id: "wiki-py-csv-json", cat: "py-files", no: 2,
    title: "CSV và JSON",
    summary: "Đọc/ghi dữ liệu có cấu trúc bằng csv.DictReader và json mà không tự tách chuỗi thủ công.",
    tags: ["python", "csv", "json", "data"], level: "intermediate",
    theory: "CSV là bảng các dòng, mỗi dòng gồm nhiều trường phân tách bằng dấu phẩy; module csv xử lý đúng ngoặc kép và dấu phẩy nằm trong trường. JSON là dạng key-value lồng nhau; `json.load/dump` chuyển giữa đối tượng Python và văn bản JSON.",
    math: "Với n dòng, m cột, số ô là n*m. Đọc streaming theo dòng giữ bộ nhớ O(m) thay vì O(n*m).",
    example: ["Đọc bảng điểm", "name,score", "An,9", "DictReader trả dict với khóa là tên cột ở dòng đầu."],
    cost: "Parse CSV/JSON O(kích thước file). json.dump có tham số indent làm output dễ đọc nhưng tốn dung lượng hơn.",
    proof: "Bộ parse chuẩn xử lý quote/escape theo định dạng, nên không tự tách bằng `line.split(',')` gây sai khi có dấu phẩy trong giá trị.",
    code: `import csv, json, io

csv_text = "name,score\\nAn,9\\nBinh,8\\n"
reader = csv.DictReader(io.StringIO(csv_text))
rows = [{"name": r["name"], "score": int(r["score"])} for r in reader]
print(rows)

payload = json.dumps({"rows": rows}, ensure_ascii=False, indent=2)
print(payload)
print(json.loads(payload)["rows"][0]["name"])
`,
    edge: "CSV có BOM cần encoding='utf-8-sig'. JSON không có kiểu tuple riêng. ensure_ascii=False giữ tiếng Việt dễ đọc nhưng cần file UTF-8.",
    pitfalls: "Tự split CSV bằng dấu phẩy. Dùng json.loads trên file object thay vì json.load. Quên ép kiểu số từ chuỗi CSV.",
    optimize: "Đọc CSV theo iterator, dùng csv.field_size_limit nếu field lớn, gzip cho file nén, tqdm cho tiến trình dài.",
    use: "Nhập điểm, log cấu hình, trao đổi dữ liệu giữa Python và web app.",
    trace: ["Chọn csv hay json", "Mở file đúng encoding", "Parse từng bản ghi", "Ép kiểu và kiểm tra dữ liệu"],
    ref: ["Python Docs: csv", "https://docs.python.org/3/library/csv.html", "docs", "Tài liệu module csv."],
    lessons: ["py-practice"], problems: [],
  },
  {
    id: "wiki-py-pathlib-context", cat: "py-files", no: 3,
    title: "pathlib và context manager",
    summary: "Quản lý đường dẫn và tài nguyên an toàn với Path, with và các protocol dọn dẹp.",
    tags: ["python", "pathlib", "context-manager", "resource"], level: "intermediate",
    theory: "pathlib.Path đại diện đường phân tách theo hệ điều hành và cung cấp `joinpath`, `glob`, `read_text`, `write_text`. Context manager là đối tượng có `__enter__`/`__exit__`, dùng với `with` để đảm bảo dọn dẹp. File, lock và connection thường là context manager.",
    math: "Một cây thư mục là cây; `Path.rglob('*.py')` duyệt cây con, số đường dẫn trả về bằng số file khớp pattern.",
    example: ["Tìm file .py", "project/", "list py files", "Path('project').rglob('*.py') trả iterator đường dẫn."],
    cost: "Thao tác filesystem tốn chi phí I/O, thường lớn hơn xử lý trong RAM. glob lười trả từng đường dẫn.",
    proof: "__exit__ luôn được gọi khi rời with; nếu nó trả False thì exception tiếp tục lan, nếu True thì được nuốt có chủ đích.",
    code: `from pathlib import Path

root = Path("project")
root.mkdir(exist_ok=True)

for path in root.glob("*.txt"):
    text = path.read_text(encoding="utf-8")
    path.with_suffix(".md").write_text("# " + text[:40], encoding="utf-8")

print([p.name for p in root.iterdir()])
`,
    edge: "Đường dẫn tương đối phụ thuộc thư mục hiện tại. glob không trả file ẩn nếu pattern không khớp. with không tự xóa file tạm.",
    pitfalls: "Ghép đường dẫn bằng cộng chuỗi `a + '/' + b`. Dùng contextmanager nuốt mọi lỗi. Quên mkdir(parents=True) khi tạo sâu.",
    optimize: "Dùng Path thay vì os.path khi có thể, dùng TemporaryDirectory cho file tạm, giữ phạm vi with ngắn gọn.",
    use: "Tổ chức dự án, xử lý hàng loạt file và đảm bảo đóng tài nguyên khi có lỗi.",
    trace: ["Tạo đối tượng Path", "Dùng glob/rglob để tìm file", "Đọc/ghi trong with hoặc helper", "Kiểm tra tài nguyên đã đóng"],
    ref: ["Python Docs: pathlib", "https://docs.python.org/3/library/pathlib.html", "docs", "Tài liệu chuẩn của pathlib."],
    lessons: ["py-practice"], problems: [],
  },
  {
    id: "wiki-py-ndarray", cat: "py-numpy", no: 1,
    title: "NumPy ndarray và vectorization",
    summary: "Thay vòng lặp Python bằng phép toán trên mảng để tăng tốc nhờ code C bên trong NumPy.",
    tags: ["python", "numpy", "array", "vectorization"], level: "intermediate",
    theory: "ndarray lưu các phần tử cùng kiểu trong khối bộ nhớ liên tiếp, khác list Python lưu tham chiếu rời rạc. Phép `a + b` được thực hiện bởi vòng lặp C có SIMD, gọi là vectorization. dtype quyết định kích thước và độ chính xác; int64/uint64/float64 là lựa chọn phổ biến.",
    math: "Nếu cộng hai mảng n phần tử bằng Python loop tốn n lần bytecode; với NumPy là một lời gọi C xử lý n phần tử, hằng số nhỏ hơn nhiều.",
    example: ["Cộng hai mảng", "a=[1,2,3], b=[4,5,6]", "[5,7,9]", "a + b trả mảng mới; np.add(a,b,out=a) ghi đè để tiết kiệm RAM."],
    cost: "Mỗi phép toán phần tử O(n) nhưng hằng số nhỏ. Bộ nhớ O(n) cho mỗi mảng; tránh tạo nhiều mảng tạm khi n lớn.",
    proof: "ndarray có shape và dtype rõ ràng, nên phép toán phần tử áp dụng cùng một quy tắc cho mọi ô và trả mảng cùng shape.",
    code: `import numpy as np

a = np.array([1, 2, 3], dtype=np.int64)
b = np.array([4, 5, 6], dtype=np.int64)
print(a + b)
print(a * b)
print(a.dtype, a.shape)

x = np.arange(1_000_000, dtype=np.float64)
y = np.sin(x) + np.cos(x)
print(y[:3])
`,
    edge: "Tràn số với int8/int32 nếu quên dtype. NaN trong float lan qua phép toán. object dtype mất hết lợi thế tốc độ.",
    pitfalls: "Dùng np.array(list_of_lists) với độ dài không đều. Nhầm list + list nối mảng thay vì cộng phần tử. Dùng dtype=object vô tình.",
    optimize: "Chọn dtype nhỏ nhất đủ dùng, dùng out= để tái sử dụng buffer, tránh np.vectorize (vẫn là vòng lặp Python).",
    use: "Tính toán số học lớn, xử lý ảnh/tín hiệu và làm nền tảng cho pandas, scikit-learn.",
    trace: ["Chọn dtype và shape", "Tạo ndarray từ dữ liệu", "Dùng phép toán vectorized", "Kiểm tra kết quả và RAM"],
    ref: ["NumPy Docs: Arrays", "https://numpy.org/doc/stable/user/basics.creation.html", "docs", "Tài liệu chính thức về ndarray."],
    lessons: ["py-practice"], problems: [],
  },
  {
    id: "wiki-py-numpy-indexing", cat: "py-numpy", no: 2,
    title: "Indexing, slicing và broadcasting",
    summary: "Truy cập mảng 2D, dùng mask boolean và hiểu quy tắc mở rộng shape trong broadcasting.",
    tags: ["python", "numpy", "broadcasting", "slice"], level: "intermediate",
    theory: "ndarray cắt bằng `a[start:stop:step]` cho mỗi chiều; `a[0, :]` lấy hàng, `a[:, 0]` lấy cột. Boolean mask `a[a > 0]` trả mảng phẳng các phần tử thỏa. Broadcasting cho phép cộng mảng nhỏ vào mảng lớn nếu kích thước mỗi chiều bằng nhau hoặc bằng 1.",
    math: "Hai shape tương thích nếu khi căn phải, với mỗi chiều hoặc bằng nhau hoặc một bên là 1. Kết quả có từng chiều là max của hai bên.",
    example: ["Chuẩn hóa cột", "ma trận 3x2", "trừ mean từng cột", "a - a.mean(axis=0) dùng broadcasting thay vì viết vòng lặp 3 lần."],
    cost: "Index/scalar O(1); fancy indexing và mask O(n) vì tạo mảng mới. Broadcasting không sao chép dữ liệu khi chỉ đọc.",
    proof: "Quy tắc broadcasting là phép mở rộng chiều có kích thước 1 bằng lặp lại giá trị, nên mọi ô trong mảng lớn được cộng đúng phần tử tương ứng.",
    code: `import numpy as np

a = np.arange(6).reshape(3, 2)
print(a)
print(a[1, :], a[:, 1])
print(a[a % 2 == 0])

col_mean = a.mean(axis=0)
print(a - col_mean)
print(a + np.array([10, 20]))
`,
    edge: "Shape không tương thích gây ValueError. Mask trả bản sao phẳng, gán qua mask thì sửa mảng gốc. `a[::-1]` trả view âm step.",
    pitfalls: "Nhầm `a[[0,1]]` với `a[0:2]` (fancy indexing sao chép, slice là view). Dùng axis sai trong mean. Broadcast shape (3,) với (3,1) sai ở chiều cuối.",
    optimize: "Dùng reshape(1, -1) để ép broadcasting đúng chiều, tránh fancy indexing khi cần view, dùng np.newaxis rõ ràng.",
    use: "Chuẩn hóa dữ liệu, tính ma trận đồng loạt, lọc mẫu và chuẩn bị tensor cho AI.",
    trace: ["Xác định shape mong muốn", "Chọn slice hay mask", "Kiểm tra khả năng broadcast", "Dùng axis đúng khi aggregate"],
    ref: ["NumPy Docs: Broadcasting", "https://numpy.org/doc/stable/user/basics.broadcasting.html", "docs", "Tài liệu quy tắc broadcasting."],
    lessons: ["py-practice"], problems: [],
  },
  {
    id: "wiki-py-numpy-performance", cat: "py-numpy", no: 3,
    title: "Aggregation và hiệu năng NumPy",
    summary: "Dùng sum/mean/max theo axis, einsum/matmul và tránh bản sao không cần thiết.",
    tags: ["python", "numpy", "performance", "aggregation"], level: "advanced",
    theory: "Các hàm aggregation như sum, mean, max nhận axis để gộp theo hàng/cột. `keepdims=True` giữ số chiều để broadcasting tiếp. `np.matmul`/toán tử `@` tính tích ma trận; `np.einsum` biểu diễn tích co giãn tổng quát nhưng dễ đọc hơn khi viết đúng subscript.",
    math: "Với ma trận A shape (m,k) và B shape (k,n), tích AB shape (m,n), mỗi ô là sum over r: A[i,r]*B[r,j], tổng O(m*k*n).",
    example: ["Tổng theo cột", "A 3x2", "[3,5,7] cộng dồn", "A.sum(axis=0) trả vector độ dài 2."],
    cost: "Aggregation O(n) phần tử. Matmul O(m*k*n) nhưng dùng BLAS tối ưu. Copy mảng lớn tốn O(n) bộ nhớ và thời gian.",
    proof: "Aggregation theo axis cộng đúng mọi phần tử trong chiều bị gộp; keepdims chỉ đổi shape, không đổi giá trị.",
    code: `import numpy as np

a = np.arange(6).reshape(3, 2)
print(a.sum(axis=0))
print(a.mean(axis=1, keepdims=True))

b = np.array([[1, 2], [3, 4]])
print(a @ b)
print(np.einsum("ij,jk->ik", a, b))
`,
    edge: "Phép cộng float có sai số do thứ tự cộng. axis ngoài phạm vi gây AxisError. einsum sai subscript gây shape không khớp.",
    pitfalls: "Dùng np.sum(list) thay vì np.array trước. Quên keepdims rồi broadcast sai. Nhầm `@` với nhân từng phần tử `*`.",
    optimize: "Dùng out= cho aggregation lặp, float32 nếu đủ chính xác, tránh transpose không cần thiết, dùng BLAS threads phù hợp.",
    use: "Thống kê dữ liệu, tính loss/gradient, xử lý ma trận và chuẩn bị features cho mô hình AI.",
    trace: ["Chọn phép aggregate cần thiết", "Xác định axis", "Giữ chiều nếu broadcasting", "Kiểm tra sai số và dtype"],
    ref: ["NumPy Docs: np.sum", "https://numpy.org/doc/stable/reference/generated/numpy.sum.html", "docs", "Tài liệu aggregation và axis."],
    lessons: ["py-practice"], problems: [],
  },
  {
    id: "wiki-py-csv-pipeline", cat: "py-data-processing", no: 1,
    title: "Pipeline xử lý CSV",
    summary: "Đọc, làm sạch, chuyển kiểu và ghi kết quả theo từng bước có thể kiểm thử riêng.",
    tags: ["python", "csv", "pipeline", "cleaning"], level: "intermediate",
    theory: "Pipeline dữ liệu gồm extract (đọc), transform (lọc/chuẩn hóa), load (ghi). Mỗi bước nên là hàm thuần nhận iterable và trả iterable hoặc giá trị, giúp test với dữ liệu mẫu nhỏ. Với file lớn, giữ dạng iterator để không lưu toàn bộ bảng trong RAM.",
    math: "Nếu có n bản ghi và k bước transform, tổng công việc là O(n*k); việc giữ streaming giúp bộ nhớ O(k) thay vì O(n).",
    example: ["Lọc điểm thấp", "3 dòng CSV", "2 dòng hợp lệ", "Đọc DictReader -> int(score) -> lọc >= 5 -> ghi DictWriter."],
    cost: "Parse CSV O(n), mỗi transform O(n). Ghi buffered nhanh hơn ghi từng dòng nhỏ.",
    proof: "Mỗi bản ghi đi qua cùng chuỗi hàm transform, nên nếu từng hàm đúng trên một bản ghi thì toàn pipeline đúng trên toàn file.",
    code: `import csv, io

raw = "name,score\\nAn,9\\nBinh,3\\nChi,7\\n"

def parse(rows):
    for row in rows:
        yield {"name": row["name"], "score": int(row["score"])}

def pass_score(rows, threshold=5):
    return (row for row in rows if row["score"] >= threshold)

rows = parse(csv.DictReader(io.StringIO(raw)))
good = list(pass_score(rows))
print(good)

out = io.StringIO()
writer = csv.DictWriter(out, fieldnames=["name", "score"])
writer.writeheader()
writer.writerows(good)
print(out.getvalue())
`,
    edge: "Dòng thiếu cột gây KeyError. Giá trị rỗng không ép int được. Dòng tiêu đề có BOM cần utf-8-sig.",
    pitfalls: "Đọc toàn file rồi mới lọc dù file lớn. Ghi đè file đang đọc. Không validate số trước khi tính toán.",
    optimize: "Dùng generator cho từng bước, ghi file tạm rồi đổi tên, log số dòng bỏ qua để theo dõi chất lượng dữ liệu.",
    use: "Chuyển điểm, nhập dữ liệu học tập, dọn file log và chuẩn bị dataset nhỏ cho AI.",
    trace: ["Đọc từng dòng", "Ép kiểu và validate", "Lọc hoặc biến đổi", "Ghi kết quả có header"],
    ref: ["Python Docs: csv examples", "https://docs.python.org/3/library/csv.html#examples", "docs", "Ví dụ chính thức về DictReader/DictWriter."],
    lessons: ["py-practice"], problems: [],
  },
  {
    id: "wiki-py-json-validation", cat: "py-data-processing", no: 2,
    title: "JSON và kiểm tra dữ liệu",
    summary: "Đọc cấu hình JSON, kiểm tra schema tối giản và báo lỗi rõ ràng trước khi dùng dữ liệu.",
    tags: ["python", "json", "validation", "schema"], level: "intermediate",
    theory: "JSON dễ trao đổi nhưng không tự kiểm tra kiểu. Trước khi dùng, nên kiểm tra các khóa bắt buộc và kiểu cơ bản bằng hàm validate nhỏ. Với dự án lớn có thể dùng thư viện schema, nhưng nguyên tắc vẫn là fail sớm tại ranh giới nhập dữ liệu.",
    math: "Một schema là tập ràng buộc trên cây dữ liệu; với m đối tượng và k trường, chi phí kiểm tra O(m*k).",
    example: ["Cấu hình sai", "{\"n\": \"10\"}", "Lỗi kiểu", "Trường n phải là int, không phải chuỗi."],
    cost: "Parse JSON O(kích thước). Validate O(số trường). Dùng ensure_ascii=False giúp tiếng Việt dễ đọc.",
    proof: "Mọi đối tượng đi qua validate đều có khóa và kiểu đúng, nên các bước sau không cần phòng thủ lặp lại.",
    code: `import json

text = '{"n": 10, "title": "Bai tap"}'
data = json.loads(text)

required = {"n": int, "title": str}
for key, expected in required.items():
    if key not in data:
        raise ValueError("Thieu khoa " + key)
    if not isinstance(data[key], expected):
        raise TypeError(f"{key} phai la {expected.__name__}")

print(data)
`,
    edge: "bool là subclass của int trong Python; nếu không muốn chấp nhận True cho n thì kiểm tra type(...) is int. JSON không có NaN chuẩn nhưng Python json cho phép theo mặc định.",
    pitfalls: "Tin rằng json.loads đã đảm bảo kiểu. Dùng eval thay vì json.loads. Ép kiểu âm thầm làm mất lỗi dữ liệu.",
    optimize: "Tách hàm validate riêng, gom lỗi thành danh sách, dùng dataclass cho cấu hình đã validate.",
    use: "Đọc config, tải dataset, kiểm tra API response và bài tập xử lý dữ liệu.",
    trace: ["Parse JSON", "Kiểm tra khóa bắt buộc", "Kiểm tra kiểu", "Chuyển sang đối tượng dùng trong code"],
    ref: ["Python Docs: json", "https://docs.python.org/3/library/json.html", "docs", "Tài liệu module json."],
    lessons: ["py-practice"], problems: [],
  },
  {
    id: "wiki-py-dataframe", cat: "py-data-processing", no: 3,
    title: "Pandas DataFrame cơ bản",
    summary: "Dùng DataFrame để lọc, nhóm và tổng hợp bảng dữ liệu nhỏ mà không viết nhiều vòng lặp.",
    tags: ["python", "pandas", "dataframe", "groupby"], level: "intermediate",
    theory: "DataFrame là bảng hai chiều với tên cột và index, xây trên NumPy. `df[df.score >= 5]` lọc hàng theo điều kiện, `df.groupby('class').score.mean()` tính trung bình theo nhóm. Với dữ liệu lớn hơn RAM, cần chunk hoặc công cụ streaming thay vì đọc toàn bộ.",
    math: "groupby chia n hàng thành g nhóm rồi aggregate mỗi nhóm, tổng O(n). Phép join trên khóa được tối ưu bằng hash, trung bình O(n+m).",
    example: ["Điểm theo lớp", "2 lớp, 4 học sinh", "TB lớp A = 8", "groupby('class') rồi mean cột score."],
    cost: "Mỗi thao tác vectorized O(n) nhưng hằng số nhỏ. Bộ nhớ O(kích thước bảng). CopyOnWrite giúp tránh bản sao ngoài ý muốn trong các phiên bản hỗ trợ.",
    proof: "Bộ lọc giữ đúng các hàng có điều kiện True; groupby gộp đúng các hàng cùng khóa trước khi aggregate.",
    code: `import pandas as pd

df = pd.DataFrame([
    {"name": "An", "class": "A", "score": 9},
    {"name": "Binh", "class": "B", "score": 7},
    {"name": "Chi", "class": "A", "score": 7},
])

print(df[df["score"] >= 8])
print(df.groupby("class")["score"].mean())
print(df.sort_values("score", ascending=False).head(2))
`,
    edge: "Giá trị NaN bị loại khỏi nhiều aggregation mặc định. SettingWithCopyWarning khi chain indexing. Kiểu object làm chậm phép toán.",
    pitfalls: "Dùng vòng lặp `iterrows()` cho phép tính đơn giản. Gán chuỗi vào cột số. Quên reset_index sau groupby.",
    optimize: "Dùng vectorized ops, astype đúng kiểu, chunksize khi read_csv, query/eval cho biểu thức lớn.",
    use: "Phân tích điểm, thử nghiệm dữ liệu và tiền xử lý features cho mô hình học máy cơ bản.",
    trace: ["Tạo hoặc đọc DataFrame", "Làm sạch kiểu và NaN", "Lọc/nhóm dữ liệu", "Xuất bảng kết quả"],
    ref: ["pandas Docs: 10 minutes to pandas", "https://pandas.pydata.org/docs/user_guide/10min.html", "docs", "Tài liệu chính thức của pandas."],
    lessons: ["py-practice"], problems: [],
  },
  {
    id: "wiki-py-linear-algebra-ai", cat: "py-ai-foundations", no: 1,
    title: "Đại số tuyến tính cho AI",
    summary: "Hiểu vector, ma trận, tích vô hướng và norm để đọc được biểu diễn dữ liệu trong mô hình.",
    tags: ["python", "ai", "linear-algebra", "numpy"], level: "intermediate",
    theory: "Một mẫu dữ liệu thường là vector các feature. Ma trận X chứa nhiều mẫu, mỗi hàng là một mẫu. Tích vô hướng x·w đo độ tương đồng có trọng số; norm đo độ lớn. Phép biến đổi tuyến tính y = Xw + b là nền của hồi quy tuyến tính và lớp fully connected.",
    math: "x·w = sum_i x_i w_i. Norm L2: ||x||_2 = sqrt(sum_i x_i^2). Với X shape (n,d), w shape (d,), X@w trả vector n chiều.",
    example: ["Dự đoán đơn giản", "x=[2,3], w=[0.5,-1], b=1", "-1", "2*0.5 + 3*(-1) + 1 = -1."],
    cost: "Tích ma trận O(n*d). Lưu features dạng float32 nếu đủ để giảm RAM một nửa so với float64.",
    proof: "Phép nhân ma trận định nghĩa mỗi đầu ra là tổng có trọng số của các feature, nên biểu diễn đúng một hàm tuyến tính cộng bias.",
    code: `import numpy as np

X = np.array([[1.0, 2.0], [3.0, 4.0]])
w = np.array([0.5, -1.0])
b = 1.0

y = X @ w + b
print(y)
print(np.linalg.norm(X[0]))
`,
    edge: "Feature chưa chuẩn hóa làm gradient lệch. Shape không khớp gây lỗi broadcasting. Giá trị quá lớn gây overflow float.",
    pitfalls: "Nhầm @ với *. Dùng dtype=object. Quên thêm cột bias nếu không có biến b riêng.",
    optimize: "Chuẩn hóa feature, dùng BLAS qua NumPy, tránh tạo bản sao khi transpose không cần thiết.",
    use: "Biểu diễn dữ liệu, tính similarity, khởi tạo lớp neural và hiểu output của mô hình.",
    trace: ["Đưa dữ liệu về vector", "Kiểm tra shape", "Tính tích tuyến tính", "Cộng bias và kiểm tra kết quả"],
    ref: ["NumPy Docs: matmul", "https://numpy.org/doc/stable/reference/generated/numpy.matmul.html", "docs", "Tài liệu phép nhân ma trận."],
    lessons: ["py-practice"], problems: [],
  },
  {
    id: "wiki-py-gradient-descent", cat: "py-ai-foundations", no: 2,
    title: "Gradient descent và learning rate",
    summary: "Cập nhật tham số theo đạo hàm của hàm mất mát với learning rate hợp lý.",
    tags: ["python", "ai", "gradient", "optimization"], level: "advanced",
    theory: "Gradient descent đi ngược hướng tăng nhanh nhất của hàm mất mát. Với tham số w và learning rate alpha: w := w - alpha * grad. Learning rate quá lớn làm dao động/diverge, quá nhỏ làm hội tụ chậm. Mini-batch dùng một phần dữ liệu mỗi bước để cân bằng tốc độ và độ ồn.",
    math: "Với MSE L(w) = (1/n) sum (X_i·w - y_i)^2 thì grad = (2/n) X^T (Xw - y). Cập nhật vector hóa bằng NumPy, không cần vòng lặp từng mẫu.",
    example: ["Hồi quy đường thẳng", "3 điểm, alpha=0.1", "w tiến dần về nghiệm", "Sau mỗi epoch, loss giảm nếu learning rate phù hợp."],
    cost: "Mỗi bước full-batch O(n*d); mini-batch O(b*d) với b << n. Bộ nhớ O(b*d).",
    proof: "Gradient cho hướng tăng cục bộ nhanh nhất; đi ngược nó với bước nhỏ đủ làm giá trị hàm giảm theo xấp xỉ Taylor bậc nhất.",
    code: `import numpy as np

rng = np.random.default_rng(0)
X = rng.normal(size=(50, 2))
y = X @ np.array([2.0, -1.0]) + 0.1 * rng.normal(size=50)

w = np.zeros(2)
alpha = 0.1
for epoch in range(100):
    grad = (2 / len(X)) * X.T @ (X @ w - y)
    w -= alpha * grad

loss = np.mean((X @ w - y) ** 2)
print(w, loss)
`,
    edge: "Loss không giảm cho thấy learning rate hoặc gradient sai. Feature scale khác nhau làm hội tụ chậm. Dữ liệu có outlier kéo loss.",
    pitfalls: "Quên chia trung bình theo n. Cập nhật w trong lúc dùng w cũ ở biểu thức khác. Dùng alpha cố định cho mọi bài.",
    optimize: "Chuẩn hóa feature, dùng mini-batch, momentum/Adam khi phù hợp, theo dõi loss thay vì chỉ số epoch.",
    use: "Hồi quy tuyến tính, logistic regression và hiểu bước huấn luyện của neural network.",
    trace: ["Khởi tạo tham số", "Tính dự đoán và loss", "Tính gradient", "Cập nhật và kiểm tra loss"],
    ref: ["scikit-learn Docs: Linear models", "https://scikit-learn.org/stable/modules/linear_model.html", "docs", "Tham khảo hồi quy tuyến tính và tối ưu."],
    lessons: ["py-practice"], problems: [],
  },
  {
    id: "wiki-py-eval-metrics", cat: "py-ai-foundations", no: 3,
    title: "Train/validation/test và metric cơ bản",
    summary: "Chia dữ liệu đúng cách, tránh rò rỉ và đọc accuracy/precision/recall/F1.",
    tags: ["python", "ai", "metrics", "evaluation"], level: "intermediate",
    theory: "Tập train dùng để học tham số, validation để chọn hyperparameter, test để ước lượng cuối cùng. Rò rỉ xảy ra khi thông tin của test lọt vào train/validation. Với bài phân lớp không cân bằng, accuracy có thể lừa; precision/recall/F1 và ma trận nhầm cần được xem cùng.",
    math: "accuracy = (TP+TN)/all, precision = TP/(TP+FP), recall = TP/(TP+FN), F1 = 2PR/(P+R). Chia 80/20 hoặc 70/15/15 là lựa chọn thường gặp cho dataset nhỏ.",
    example: ["Phân lớp mất cân", "99% âm, 1% dương", "accuracy 99% vẫn tệ", "Mô hình đoán toàn âm có recall bằng 0."],
    cost: "Chia tập O(n). Tính metric O(n). Cross-validation k fold tốn k lần huấn luyện.",
    proof: "Test chỉ dùng sau khi mô hình và hyperparameter cố định, nên sai số đo là ước lượng trung thực hơn trên dữ liệu chưa thấy.",
    code: `from sklearn.model_selection import train_test_split
from sklearn.metrics import accuracy_score, precision_score, recall_score, f1_score

# X, y da duoc chuan bi
X_train, X_test, y_train, y_test = train_test_split(
    [[1], [2], [3], [4]], [0, 0, 1, 1], test_size=0.5, random_state=0
)
y_pred = [0, 1]
print(accuracy_score(y_test, y_pred))
print(precision_score(y_test, y_pred, zero_division=0))
print(recall_score(y_test, y_pred, zero_division=0))
print(f1_score(y_test, y_pred, zero_division=0))
`,
    edge: "Test quá nhỏ cho metric nhiễu. stratified split cần cho lớp hiếm. Time series không chia ngẫu nhiên được.",
    pitfalls: "Chuẩn hóa toàn bộ dữ liệu trước khi split. Chọn hyperparameter bằng test rồi báo test lại. Chỉ báo accuracy.",
    optimize: "Dùng StratifiedKFold, pipeline để fit scaler chỉ trên train, báoConfusion matrix và độ lệch các fold.",
    use: "Đánh giá mô hình học máy, báo cáo bài tập AI và tránh tự lừa khi so sánh thuật toán.",
    trace: ["Chia train/test đúng", "Huấn luyện trên train", "Dự đoán test một lần", "Báo metric phù hợp"],
    ref: ["scikit-learn Docs: Model evaluation", "https://scikit-learn.org/stable/modules/model_evaluation.html", "docs", "Tài liệu metric và cross-validation."],
    lessons: ["py-practice"], problems: [],
  },
];

export const CHAPTER_ARTICLES: readonly WikiArticle[] = [...CHAPTERS].map(buildChapter);
