import type { CurriculumModule, DependencyEdge, Lesson } from "@platform/shared-types";

export const pythonTracks: CurriculumModule[] = [
  {
    id: "py-foundation",
    part: "PY",
    titleVi: "Python cơ bản cho người mới",
    descriptionVi:
      "Làm quen Python 3: cú pháp, biến, nhập/xuất, điều kiện, vòng lặp, hàm, list, chuỗi, dict.",
    lessonIds: ["py-intro", "py-io", "py-control", "py-functions", "py-lists", "py-strings", "py-dicts"],
  },
  {
    id: "py-practice",
    part: "PY",
    titleVi: "Python thực hành & tư duy thuật toán",
    descriptionVi:
      "Comprehension, file/ngoại lệ, module/venv, kiểu dữ liệu chuẩn, và thư viện chuẩn hữu ích cho bài tập/CP.",
    lessonIds: ["py-comprehensions", "py-files-exceptions", "py-modules-venv", "py-cp-stdlib", "py-oop-dataclass"],
  },
];

function base(
  id: string,
  moduleId: string,
  titleVi: string,
  titleEn: string,
  summaryVi: string,
  dependsOn: string[],
  code: string,
  blocks: { headingVi: string; bodyVi: string }[],
): Lesson {
  return {
    id,
    moduleId,
    titleVi,
    titleEn,
    kind: "foundation",
    level: "CORE",
    summaryVi,
    prerequisites: dependsOn,
    steps: blocks,
    language: "python",
    pythonCode: code,
    exercises: [],
    references: [
      "https://docs.python.org/3/tutorial/",
      "https://docs.python.org/3/library/",
    ],
  };
}

export const pythonLessons: Lesson[] = [
  base("py-intro","py-foundation","Python là gì? Chạy chương trình đầu tiên","Python intro","Cài đặt tư duy: chương trình Python chạy từ trên xuống, dùng thụt lề để tạo khối lệnh.",[],`# Chuong trinh Python dau tien
print("Xin chao CP Learning Studio!")
name = "Ban hoc"
print("Chao mung", name, "den voi Python 3")
# Thu sua thong diep va bam Chay
`,[
  { headingVi: "1. Python dùng để làm gì?", bodyVi: "Python là ngôn ngữ dễ đọc, dùng cho học lập trình, tự động hoá, dữ liệu và giải bài tập nhập/xuất. Ở mode Python, bạn luyện tư duy lập trình với Python 3." },
  { headingVi: "2. Chạy chương trình", bodyVi: "Trình thông dịch Python đọc file .py từ trên xuống dưới. Lệnh print() in ra màn hình (stdout)." },
  { headingVi: "3. Cú pháp quan trọng", bodyVi: "Python dùng thụt lề (indentation) thay cho dấu ngoặc nhọn để nhóm lệnh. Thụt lề sai sẽ gây lỗi IndentationError." },
  { headingVi: "4. Ví dụ", bodyVi: "Chạy code mẫu trong IDE để thấy output. Thử đổi chuỗi và chạy lại." },
  { headingVi: "5. Lỗi thường gặp", bodyVi: "Quên dấu ngoặc, sai thụt lề, dùng dấu nháy không khớp." },
  { headingVi: "6. Checkpoint", bodyVi: "Sửa chương trình để in tên bạn và năm hiện tại." },
]),
  base("py-io","py-foundation","Biến, kiểu dữ liệu và nhập/xuất","Variables and I/O","Đọc input bằng input()/sys.stdin, chuyển kiểu, và in output đúng định dạng.",["py-intro"],`import sys

data = sys.stdin.read().strip().split()
if not data:
    print("Hay nhap: 3 5")
else:
    a, b = map(int, data[:2])
    print("Tong =", a + b)
    print(f"Hieu = {a - b}")
`,[
  { headingVi: "1. Biến", bodyVi: "Biến là tên gắn với giá trị. Python không cần khai báo kiểu trước, nhưng giá trị vẫn có kiểu (int, float, str, bool)." },
  { headingVi: "2. Nhập dữ liệu", bodyVi: "input() đọc 1 dòng. Với nhiều dòng/số, sys.stdin.read() thường tiện cho bài tập." },
  { headingVi: "3. Ép kiểu", bodyVi: "Dữ liệu đọc vào là chuỗi. Dùng int(), float() để chuyển sang số." },
  { headingVi: "4. Xuất dữ liệu", bodyVi: "print() in ra stdout. Có thể dùng f-string: print(f\"{a} {b}\")." },
  { headingVi: "5. Lỗi thường gặp", bodyVi: "Quên ép kiểu (cộng chuỗi thay vì cộng số), đọc thiếu dòng khi dùng input()." },
  { headingVi: "6. Checkpoint", bodyVi: "Nhập 3 số trên một dòng và in tổng của chúng." },
]),
  base("py-control","py-foundation","Điều kiện và vòng lặp","Conditions and loops","Dùng if/elif/else, for, while để điều khiển luồng chương trình.",["py-io"],`n = int(input().strip() or "0")

if n % 2 == 0:
    print(n, "la so chan")
else:
    print(n, "la so le")

total = 0
for i in range(1, n + 1):
    total += i
print("Tong 1..n =", total)
`,[
  { headingVi: "1. Điều kiện", bodyVi: "if kiểm tra điều kiện đúng/sai. elif/else xử lý các nhánh còn lại." },
  { headingVi: "2. So sánh", bodyVi: "Toán tử: ==, !=, <, >, <=, >=. Kết quả là True/False." },
  { headingVi: "3. Vòng lặp for", bodyVi: "for i in range(n) lặp n lần (0 đến n-1). range(1, n+1) cho 1 đến n." },
  { headingVi: "4. Vòng lặp while", bodyVi: "while lặp khi điều kiện còn đúng. Cần đảm bảo điều kiện sẽ dừng." },
  { headingVi: "5. Lỗi thường gặp", bodyVi: "Sai thụt lề, off-by-one với range, vòng lặp vô hạn." },
  { headingVi: "6. Checkpoint", bodyVi: "Viết chương trình tính giai thừa n (n <= 20)." },
]),
  base("py-functions","py-foundation","Hàm và chia nhỏ bài toán","Functions","Đóng gói logic bằng hàm để code dễ đọc, dễ kiểm tra.",["py-control"],`def is_prime(x: int) -> bool:
    if x < 2:
        return False
    d = 2
    while d * d <= x:
        if x % d == 0:
            return False
        d += 1
    return True

n = int(input().strip() or "20")
primes = [str(i) for i in range(2, n + 1) if is_prime(i)]
print("So nguyen to:", " ".join(primes))
`,[
  { headingVi: "1. Hàm là gì?", bodyVi: "Hàm là khối code có tên, nhận tham số và có thể trả về giá trị bằng return." },
  { headingVi: "2. Vì sao cần hàm?", bodyVi: "Hàm giúp tách bài toán lớn thành phần nhỏ, tránh lặp code, dễ test." },
  { headingVi: "3. Tham số và trả về", bodyVi: "Tham số là đầu vào. return kết thúc hàm và trả giá trị." },
  { headingVi: "4. Phạm vi biến", bodyVi: "Biến tạo trong hàm là biến cục bộ (local). Tránh phụ thuộc biến toàn cục khi không cần." },
  { headingVi: "5. Lỗi thường gặp", bodyVi: "Quên return, gọi hàm trước khi định nghĩa, nhầm kiểu tham số." },
  { headingVi: "6. Checkpoint", bodyVi: "Viết hàm gcd(a,b) và in gcd của hai số nhập vào." },
]),
  base("py-lists","py-foundation","List và duyệt dữ liệu","Lists","Lưu nhiều giá trị trong list, duyệt, sắp xếp và tính toán cơ bản.",["py-io"],`import sys

nums = list(map(int, sys.stdin.read().strip().split()))
if not nums:
    nums = [5, 1, 4, 2, 8]

print("Danh sach:", nums)
print("Min:", min(nums))
print("Max:", max(nums))
print("Tong:", sum(nums))

nums.sort()
print("Sap tang:", nums)
`,[
  { headingVi: "1. List là gì?", bodyVi: "List là cấu trúc chứa nhiều phần tử có thứ tự. Phần tử có thể truy cập bằng chỉ số từ 0." },
  { headingVi: "2. Duyệt list", bodyVi: "Dùng for x in nums để duyệt giá trị, hoặc for i in range(len(nums)) khi cần chỉ số." },
  { headingVi: "3. Hàm hữu ích", bodyVi: "len, sum, min, max, sorted; nums.sort() sắp xếp tại chỗ." },
  { headingVi: "4. Cắt lát (slicing)", bodyVi: "nums[1:4] lấy đoạn con. nums[::-1] đảo list (tạo bản mới)." },
  { headingVi: "5. Lỗi thường gặp", bodyVi: "IndexError (truy cập ngoài phạm vi), nhầm sort() (trả None) với sorted()." },
  { headingVi: "6. Checkpoint", bodyVi: "Nhập dãy số và in số lớn thứ hai (không dùng sort giảm dần rồi lấy phần tử lặp)." },
]),
  base("py-strings","py-foundation","Chuỗi (str): cắt, ghép, định dạng","Strings","Làm việc với chuỗi ký tự: slicing, f-string, và các phương thức thường dùng.",["py-lists"],`s = input().strip() or "  Hello, Python 3!  "
raw = s
s = s.strip()

print("Goc:", repr(raw))
print("strip:", repr(s))
print("lower:", s.lower())
print("upper:", s.upper())
print("replace:", s.replace("Python", "CP"))
print("split:", s.split())

name = "An"
score = 95
print(f"{name} dat {score} diem")
`,[
  { headingVi: "1. Chuỗi là bất biến", bodyVi: "str không sửa tại chỗ. Các thao tác như replace/upper trả về chuỗi mới." },
  { headingVi: "2. Cắt lát", bodyVi: "s[a:b] lấy đoạn ký tự; chỉ số bắt đầu từ 0; hỗ trợ chỉ số âm." },
  { headingVi: "3. Định dạng", bodyVi: "f-string là cách gọn và rõ để chèn biến vào chuỗi." },
  { headingVi: "4. Phương thức hay dùng", bodyVi: "strip, split, join, startswith, endswith, find, count." },
  { headingVi: "5. Lỗi thường gặp", bodyVi: "Nhầm chuỗi có thể gán theo chỉ số (s[0]='a' là lỗi), quên strip() khi so sánh input." },
  { headingVi: "6. Checkpoint", bodyVi: "Nhập một câu và đếm số từ (tách theo khoảng trắng)." },
]),
  base("py-dicts","py-foundation","Dict và Set: tra cứu nhanh","Dicts and sets","Dùng dict/set để đếm tần suất và kiểm tra tồn tại nhanh.",["py-lists"],`words = (input().strip() or "tao cam tao mit cam tao").split()
freq = {}
for w in words:
    freq[w] = freq.get(w, 0) + 1

print("Tan suat:")
for k in sorted(freq):
    print(k, freq[k])

seen = set(words)
print("So tu khac nhau:", len(seen))
`,[
  { headingVi: "1. Dict", bodyVi: "dict lưu cặp key -> value. Tra cứu theo key trung bình O(1)." },
  { headingVi: "2. Đếm tần suất", bodyVi: "Mẫu phổ biến: freq[x] = freq.get(x, 0) + 1." },
  { headingVi: "3. Set", bodyVi: "set chứa phần tử duy nhất, hữu ích để loại trùng và kiểm tra 'có/không'." },
  { headingVi: "4. Khi nào dùng", bodyVi: "Cần tra cứu nhanh theo khoá, đếm, gom nhóm, kiểm tra tồn tại." },
  { headingVi: "5. Lỗi thường gặp", bodyVi: "Truy cập key không tồn tại bằng freq[k] (dùng get hoặc kiểm tra in)." },
  { headingVi: "6. Checkpoint", bodyVi: "Nhập dãy số và in số xuất hiện nhiều nhất (nếu hoà thì in số nhỏ hơn)." },
]),
  base("py-comprehensions","py-practice","Comprehension: viết gọn, vẫn rõ","Comprehensions","Dùng list/dict/set comprehension để biến đổi dữ liệu ngắn gọn.",["py-strings","py-dicts"],`nums = [1, 2, 3, 4, 5, 6]
squares = [x * x for x in nums]
evens = [x for x in nums if x % 2 == 0]
square_map = {x: x * x for x in nums}
unique_mod3 = {x % 3 for x in nums}

print("squares:", squares)
print("evens:", evens)
print("square_map:", square_map)
print("unique_mod3:", unique_mod3)
`,[
  { headingVi: "1. List comprehension", bodyVi: "Cú pháp [biểu_thức for x in iterable if điều_kiện] giúp tạo list gọn." },
  { headingVi: "2. Dict/set comprehension", bodyVi: "Tương tự cho dict ({k:v ...}) và set ({x ...})." },
  { headingVi: "3. Khi nên dùng", bodyVi: "Khi phép biến đổi đơn giản, đọc một dòng là hiểu. Nếu quá phức tạp, hãy dùng vòng lặp thường." },
  { headingVi: "4. Lỗi thường gặp", bodyVi: "Nhồi quá nhiều điều kiện làm code khó đọc; nhầm () tạo generator với [] list." },
    { headingVi: "5. Khi nào nên dùng", bodyVi: "Dùng comprehension khi phép biến đổi ngắn và rõ. Nếu lồng nhiều vòng hoặc điều kiện, dùng vòng lặp thường để dễ debug và dễ đọc." },
  { headingVi: "6. Checkpoint", bodyVi: "Tạo list các số từ 1..n chia hết cho 3 hoặc 5." },
]),
  base("py-files-exceptions","py-practice","File, with và xử lý ngoại lệ","Files and exceptions","Đọc/ghi file an toàn và xử lý lỗi bằng try/except/else/finally.",["py-functions"],`from pathlib import Path

p = Path("demo_cp.txt")
p.write_text("1 2 3 4 5\\n", encoding="utf-8")

try:
    text = p.read_text(encoding="utf-8")
    nums = list(map(int, text.split()))
    print("Tong =", sum(nums))
except ValueError:
    print("Du lieu khong hop le")
finally:
    if p.exists():
        p.unlink()
        print("Da don file tam")
`,[
  { headingVi: "1. with/context manager", bodyVi: "with open(...) as f: giúp tự đóng file kể cả khi có lỗi." },
  { headingVi: "2. Đọc/ghi file", bodyVi: "read_text/write_text (pathlib) hoặc open() cho thao tác file cơ bản." },
  { headingVi: "3. Ngoại lệ", bodyVi: "try chứa đoạn có thể lỗi; except bắt lỗi; else chạy khi không lỗi; finally luôn chạy." },
  { headingVi: "4. Đọc traceback", bodyVi: "Traceback cho biết loại lỗi và dòng gây lỗi — đây là thông tin quan trọng để debug." },
  { headingVi: "5. Lỗi thường gặp", bodyVi: "Bắt except quá rộng che mất lỗi thật; quên đóng file khi không dùng with." },
  { headingVi: "6. Checkpoint", bodyVi: "Đọc file input.txt có các số và ghi tổng ra output.txt; xử lý trường hợp file thiếu." },
]),
  base("py-modules-venv","py-practice","Module, import và môi trường ảo (venv)","Modules and venv","Tổ chức code thành module, hiểu import và cách cô lập gói bằng venv.",["py-files-exceptions"],`import math
from collections import Counter

def norm(vec):
    return math.sqrt(sum(x * x for x in vec))

print("norm([3,4]) =", norm([3, 4]))
print(Counter("mississippi").most_common(2))

if __name__ == "__main__":
    print("Chay truc tiep file nay")
`,[
  { headingVi: "1. Module là gì?", bodyVi: "Module là file .py có thể import lại. Package là nhóm module có tổ chức." },
  { headingVi: "2. import", bodyVi: "Có thể import module (import math) hoặc import tên cụ thể (from math import sqrt)." },
  { headingVi: "3. __name__ == \"__main__\"", bodyVi: "Cho phép file vừa chạy trực tiếp, vừa được import như module mà không chạy code ngoài ý muốn." },
  { headingVi: "4. venv", bodyVi: "Môi trường ảo giúp mỗi dự án có bộ gói riêng. Lệnh thường dùng: python -m venv .venv rồi kích hoạt và pip install." },
  { headingVi: "5. Lỗi thường gặp", bodyVi: "Trùng tên file với module chuẩn (ví dụ random.py), quên kích hoạt venv." },
  { headingVi: "6. Checkpoint", bodyVi: "Tạo file utils.py có hàm add(a,b), rồi import từ file khác và chạy." },
]),
  base("py-cp-stdlib","py-practice","Thư viện chuẩn Python cho bài tập/CP","Stdlib for contests","Dùng Counter, deque, heapq, bisect, itertools để giải bài gọn hơn.",["py-dicts","py-functions"],`from collections import Counter, deque
import heapq
from bisect import bisect_left

nums = [5, 1, 2, 1, 5, 2, 2]
print("Counter:", Counter(nums).most_common())

dq = deque([1, 2, 3])
dq.appendleft(0)
dq.append(4)
print("deque:", list(dq))

heap = []
for x in [5, 1, 4, 2]:
    heapq.heappush(heap, x)
print("heap pop:", [heapq.heappop(heap) for _ in range(len(heap))])

arr = [1, 3, 3, 7, 9]
print("lower_bound 3 =", bisect_left(arr, 3))
`,[
  { headingVi: "1. collections", bodyVi: "Counter đếm tần suất; deque thêm/bớt đầu cuối O(1) (hàng đợi/BFS)." },
  { headingVi: "2. heapq", bodyVi: "Hàng đợi ưu tiên min-heap. Dùng cho top-k, Dijkstra, mô phỏng." },
  { headingVi: "3. bisect", bodyVi: "Tìm vị trí chèn trong mảng đã sắp xếp (binary search) với O(log n)." },
  { headingVi: "4. itertools/functools", bodyVi: "itertools có accumulate, permutations, combinations... hữu ích khi duyệt tổ hợp." },
  { headingVi: "5. Lỗi thường gặp", bodyVi: "Dùng list.pop(0) thay deque.popleft() gây chậm; quên mảng phải sort trước khi bisect." },
  { headingVi: "6. Checkpoint", bodyVi: "Dùng heapq để lấy 3 số nhỏ nhất từ một danh sách." },
]),
  base("py-oop-dataclass","py-practice","OOP cơ bản và dataclass","OOP and dataclasses","Hiểu class/object đơn giản và dùng dataclass cho dữ liệu có cấu trúc.",["py-modules-venv"],`from dataclasses import dataclass

@dataclass
class Student:
    name: str
    score: int

    def grade(self) -> str:
        return "A" if self.score >= 90 else "B" if self.score >= 75 else "C"

students = [Student("An", 95), Student("Binh", 78), Student("Chi", 60)]
for s in sorted(students, key=lambda x: x.score, reverse=True):
    print(s.name, s.score, s.grade())
`,[
  { headingVi: "1. Class và object", bodyVi: "Class là khuôn; object là thực thể tạo từ khuôn. Thuộc tính lưu dữ liệu, phương thức xử lý hành vi." },
  { headingVi: "2. dataclass", bodyVi: "@dataclass giúp khai báo lớp dữ liệu gọn, tự sinh __init__, __repr__, so sánh..." },
  { headingVi: "3. Type hints", bodyVi: "Gợi ý kiểu (name: str) giúp người đọc và công cụ kiểm tra hiểu rõ hơn; Python không ép kiểu lúc chạy." },
  { headingVi: "4. Khi nào dùng", bodyVi: "Dùng class/dataclass khi dữ liệu có nhiều trường và hành vi đi kèm. Bài nhỏ có thể dùng tuple/dict." },
  { headingVi: "5. Lỗi thường gặp", bodyVi: "Lạm dụng OOP cho bài quá nhỏ; quên self trong phương thức." },
  { headingVi: "6. Checkpoint", bodyVi: "Tạo dataclass Point(x,y) và hàm tính khoảng cách Manhattan giữa 2 điểm." },
]),
];


export const PYTHON_DEPENDENCIES: DependencyEdge[] = [
  { fromId: "py-intro", toId: "py-io", kind: "recommended" },
  { fromId: "py-io", toId: "py-control", kind: "recommended" },
  { fromId: "py-control", toId: "py-functions", kind: "recommended" },
  { fromId: "py-io", toId: "py-lists", kind: "recommended" },
  { fromId: "py-lists", toId: "py-strings", kind: "recommended" },
  { fromId: "py-lists", toId: "py-dicts", kind: "recommended" },
  { fromId: "py-strings", toId: "py-comprehensions", kind: "recommended" },
  { fromId: "py-dicts", toId: "py-comprehensions", kind: "recommended" },
  { fromId: "py-functions", toId: "py-files-exceptions", kind: "recommended" },
  { fromId: "py-files-exceptions", toId: "py-modules-venv", kind: "recommended" },
  { fromId: "py-dicts", toId: "py-cp-stdlib", kind: "recommended" },
  { fromId: "py-functions", toId: "py-cp-stdlib", kind: "recommended" },
  { fromId: "py-modules-venv", toId: "py-oop-dataclass", kind: "recommended" },
];
