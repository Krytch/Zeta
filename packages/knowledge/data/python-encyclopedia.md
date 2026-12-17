# BÁCH KHOA TOÀN THƯ PYTHON 3: CẤU TRÚC DỮ LIỆU VÀ GIẢI THUẬT

Bản mở rộng và tổng hợp từ hai cẩm nang gốc, bổ sung đầy đủ lý thuyết nền tảng, chứng minh, trực giác, bẫy thường gặp và mã nguồn chạy được. Dành cho học sinh giỏi Tin học, lập trình thi đấu, phỏng vấn kỹ thuật và người tự học nghiêm túc.

## Lời mở đầu và cách sử dụng tài liệu

Hai file gốc chủ yếu là sổ tay tra cứu: có cú pháp, có mã mẫu, nhưng ít giải thích vì sao một thuật toán đúng, vì sao một cấu trúc dữ liệu nhanh, và khi nào nên chọn cái này thay cho cái kia. Tài liệu này giữ lại toàn bộ nội dung đó và bổ sung ba lớp:

1. Lý thuyết nền: Python vận hành thế nào (mô hình đối tượng, bộ nhớ, bảng băm, số thực), cơ sở toán của độ phức tạp, tính đúng đắn của thuật toán.
1. Trực giác và chứng minh ngắn: mỗi thuật toán lớn đều có phần ý tưởng, vì sao đúng, độ phức tạp, bẫy.
1. Thực chiến: mẫu code thi đấu, kiểm thử đối sánh, cách nhận dạng dạng bài, bảng tra nhanh.

Quy ước ký hiệu. Để file đọc tốt ở mọi nơi, công thức viết bằng ký tự thường: O(n log n), n², Σ, ≤, ≥, ≈, ≡ (mod m). Chỉ số mảng mặc định tính từ 0 (0-indexed) trừ khi ghi rõ. Mọi đoạn code đều là Python 3.9+ (một số chỗ ghi rõ cần 3.10+).

Cách học đề xuất. Đọc Phần 1 và 2 một lượt để nắm công cụ. Với Phần 3 đến 6, đọc ý tưởng và chứng minh trước, tự cài đặt lại không nhìn code, rồi mới đối chiếu. Phần 7 dùng như checklist trước mỗi kỳ thi.

## Mục lục tổng quát

| Phần   | Nội dung                                                                                                                                                             |
| ------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Phần 1 | Nền tảng Python: mô hình thực thi, đối tượng, kiểu số, toán tử, bit                                                                                                  |
| Phần 2 | Cấu trúc dữ liệu có sẵn của Python và cách chúng chạy bên trong: str, list, tuple, set, dict, rẽ nhánh, vòng lặp, hàm, I/O, ngoại lệ, OOP, generator, thư viện chuẩn |
| Phần 3 | Lý thuyết thuật toán: độ phức tạp, chứng minh tính đúng, quy nạp, bất biến vòng lặp                                                                                  |
| Phần 4 | Cấu trúc dữ liệu tự cài đặt: danh sách liên kết, stack, queue, heap, cây, Trie, Fenwick, Segment Tree, Sparse Table, DSU                                             |
| Phần 5 | Thuật toán cơ bản: sắp xếp, tìm kiếm, hai con trỏ, cửa sổ trượt, ngăn xếp đơn điệu, đệ quy, quay lui, chia để trị                                                    |
| Phần 6 | Đồ thị, quy hoạch động, tham lam, xâu, toán học và tổ hợp                                                                                                            |
| Phần 7 | Thực chiến: mẫu thi đấu, stress test, Thonny, nhận dạng bài, cheat sheet, lỗi kinh điển                                                                              |

## PHẦN 1. NỀN TẢNG PYTHON

### Chương 1. Python chạy như thế nào

#### 1.1. Từ mã nguồn đến kết quả

Python (bản chuẩn gọi là CPython) không biên dịch thẳng ra mã máy như C++. Quy trình gồm ba bước:

1. Phân tích cú pháp: file .py được chuyển thành cây cú pháp.
1. Biên dịch ra bytecode: cây cú pháp thành dãy lệnh trung gian (lưu trong `__pycache__` dưới dạng .pyc).
1. Thông dịch: máy ảo Python (PVM) đọc từng lệnh bytecode và thực thi.

Hệ quả quan trọng khi thi đấu: mỗi lệnh bytecode tốn nhiều thời gian hơn một lệnh máy rất nhiều, nên Python chậm hơn C++ khoảng 30 đến 100 lần với vòng lặp thuần. Quy tắc ước lượng thực tế: Python làm được khoảng 10⁷ phép đơn giản mỗi giây; PyPy (trình thông dịch có JIT) nhanh hơn 5 đến 20 lần ở các vòng lặp số học.

```python
import dis

def f(a, b):
    return a * b + 1

dis.dis(f)   # in ra bytecode: LOAD_FAST a, LOAD_FAST b, BINARY_OP *, LOAD_CONST 1, ...
```

Mẹo tăng tốc đến từ chính cơ chế này: hàm dựng sẵn (sum, max, sorted, str.join, list.sort) được viết bằng C nên chạy một mạch không qua vòng lặp bytecode. sum(a) thường nhanh hơn vòng for cộng tay vì phần xử lý chính chạy trong mã C. List comprehension thường nhanh hơn vòng for kèm append khoảng 1,3 đến 2 lần trong các phép thử thông dụng; mức chênh lệch phụ thuộc dữ liệu và phiên bản Python.

#### 1.2. Cú pháp cốt lõi và ký hiệu đặc biệt

| Ký hiệu | Ý nghĩa                                       | Ví dụ                                     |
| ------- | --------------------------------------------- | ----------------------------------------- |
| #       | Chú thích một dòng                            | # ghi chú                                 |
| :       | Mở khối lệnh, phân tách key và value, cắt lát | if x > 0:, {'a': 1}, s[1:4]               |
| ()      | Gọi hàm, nhóm biểu thức, tuple                | print(x), (a + b) * c, (1, 2)             |
| []      | List, chỉ số, cắt lát                         | a = [1, 2], a[0], s[1:4]                  |
| {}      | dict (cặp key:value) hoặc set (phần tử đơn)   | {} là dict rỗng; set rỗng phải viết set() |
| ,       | Phân tách phần tử, tham số, gán song song     | a, b = 1, 2                               |
| .       | Truy cập thuộc tính, phương thức              | s.strip()                                 |
| ;       | Nhiều lệnh một dòng (hạn chế)                 | x = 1; y = 2                              |
| \\      | Nối dòng, hoặc ký tự thoát trong chuỗi        | x = 1 + \\ rồi xuống dòng                 |
| @       | Decorator hoặc nhân ma trận                   | @cache, A @ B                             |
| ->      | Gợi ý kiểu trả về                             | def f(a: int) -> int:                     |
| _       | Biến bỏ đi, hoặc phân tách hàng nghìn         | for _ in range(5), 1_000_000              |

#### 1.3. Thụt lề: Python dùng khoảng trắng làm cấu trúc

Python dùng thụt lề thay cho cặp ngoặc nhọn. Chuẩn PEP 8 là 4 dấu cách mỗi cấp. Không trộn Tab với Space trong cùng file, nếu không sẽ gặp IndentationError hoặc TabError.

```python
x = 10
if x > 0:
    print('Số dương')          # thuộc khối if
    if x % 2 == 0:
        print('Số chẵn')       # thuộc khối if lồng
print('Kết thúc')              # ngoài mọi khối
```

Một "khối" bắt đầu bằng dòng kết thúc dấu : (if, elif, else, for, while, def, class, try, except, with...). Mọi dòng thụt vào sâu hơn ngay sau đó thuộc khối ấy.

#### 1.4. Chuỗi nhiều dòng và docstring

```python
def area(r):
    '''Tính diện tích hình tròn bán kính r.
    Chuỗi này nằm ngay dưới def nên là docstring, xem bằng help(area).'''
    return 3.141592653589793 * r * r
```

### Chương 2. Mô hình đối tượng: biến, tham chiếu, bất biến và khả biến

Đây là chương quan trọng nhất để hiểu các "lỗi lạ" của Python. Nếu bạn nắm chắc chương này, bạn sẽ không còn bị bẫy ở mảng 2 chiều, tham số mặc định, sao chép list.

#### 2.1. Biến là nhãn dán, không phải cái hộp

Trong C++, int x = 5; tạo một ô nhớ tên x chứa số 5. Trong Python, x = 5 làm hai việc: (1) tạo (hoặc tìm lại) một đối tượng số nguyên 5 trong bộ nhớ; (2) gắn nhãn x vào đối tượng đó. Phép gán y = x không sao chép dữ liệu, chỉ gắn thêm nhãn y vào cùng đối tượng.

```python
a = [1, 2, 3]
b = a            # b và a cùng trỏ vào MỘT list
b.append(4)
print(a)         # [1, 2, 3, 4]  (a cũng đổi!)
print(a is b)    # True
print(id(a) == id(b))   # True
```

Mỗi đối tượng có ba thuộc tính: danh tính (id, tức địa chỉ), kiểu (type) và giá trị.

#### 2.2. == và is

- a == b: so sánh giá trị (gọi `__eq__`).
- a is b: so sánh danh tính (cùng một đối tượng hay không).

Chỉ dùng is với None, True, False: if x is None:. Với số và chuỗi, không dựa vào is, vì CPython cache các số nguyên nhỏ (từ -5 đến 256) và một số chuỗi ngắn, khiến kết quả is khó đoán:

```python
a = 256; b = 256
print(a is b)        # True  (cache số nhỏ)
a = 1000; b = 1000
print(a is b)        # có thể False tuỳ ngữ cảnh. Đừng dùng is để so số!
```

#### 2.3. Bất biến (immutable) và khả biến (mutable)

| Nhóm     | Kiểu                                                              | Ý nghĩa                                                            |
| -------- | ----------------------------------------------------------------- | ------------------------------------------------------------------ |
| Bất biến | int, float, complex, bool, str, tuple, frozenset, bytes, NoneType | Không thể sửa đối tượng tại chỗ. Mọi phép "sửa" tạo đối tượng mới. |
| Khả biến | list, dict, set, bytearray, đối tượng của class tự viết           | Sửa tại chỗ được; các nhãn trỏ vào nó đều thấy thay đổi.           |

Bất biến là điều kiện để một đối tượng băm được (hashable), tức làm key của dict hoặc phần tử set. Một tuple chỉ băm được nếu mọi phần tử bên trong cũng băm được: (1, [2]) không băm được.

```python
s = 'abc'
# s[0] = 'x'        # TypeError: chuỗi bất biến
s = 'x' + s[1:]      # tạo chuỗi mới 'xbc', nhãn s chuyển sang chuỗi mới

t = (1, [2, 3])
t[1].append(4)       # được! tuple giữ nguyên tham chiếu, nhưng list bên trong thì sửa được
print(t)             # (1, [2, 3, 4])
```

#### 2.4. Sao chép: nông và sâu

```python
import copy

matrix = [[1, 2], [3, 4]]
shallow = matrix.copy()          # hoặc matrix[:], list(matrix): sao chép NÔNG
deep = copy.deepcopy(matrix)     # sao chép SÂU, các list con cũng được nhân bản

matrix[0][0] = 99
print(shallow[0][0])   # 99  (list con vẫn dùng chung)
print(deep[0][0])      # 1   (độc lập hoàn toàn)
```

Quy tắc: sao chép nông chỉ nhân bản lớp ngoài cùng, các phần tử bên trong vẫn là tham chiếu chung. Với list chứa số, chuỗi, tuple số thì sao chép nông là đủ; với list chứa list thì cần sao chép sâu (hoặc tự dựng bằng comprehension).

#### 2.5. Truyền tham số cho hàm: "truyền tham chiếu đối tượng"

Python không phải "truyền giá trị" cũng không phải "truyền tham chiếu" thuần. Hàm nhận nhãn mới trỏ vào cùng đối tượng. Hệ quả:

- Nếu hàm sửa tại chỗ đối tượng khả biến (a.append, a[i] = v), người gọi thấy thay đổi.
- Nếu hàm gán lại tên tham số (a = [...]), chỉ nhãn cục bộ đổi, người gọi không bị ảnh hưởng.

```python
def f(a):
    a.append(1)     # sửa tại chỗ: bên ngoài thấy
    a = [100]       # gán lại nhãn cục bộ: bên ngoài không thấy

x = []
f(x)
print(x)            # [1]
```

#### 2.6. Bẫy kinh điển 1: tham số mặc định khả biến

Giá trị mặc định được tạo một lần duy nhất lúc def được thực thi, không tạo lại mỗi lần gọi:

```python
def add(x, bucket=[]):      # SAI
    bucket.append(x)
    return bucket

print(add(1))   # [1]
print(add(2))   # [1, 2]  (bucket cũ bị dùng lại!)

def add_ok(x, bucket=None):  # ĐÚNG
    if bucket is None:
        bucket = []
    bucket.append(x)
    return bucket
```

#### 2.7. Bẫy kinh điển 2: mảng 2 chiều

[[0] * m] * n tạo list gồm n tham chiếu tới cùng một hàng. Sửa một ô là sửa mọi hàng:

```python
n, m = 3, 4
bad = [[0] * m] * n
bad[0][1] = 9
print(bad)      # [[0,9,0,0],[0,9,0,0],[0,9,0,0]]  SAI

good = [[0] * m for _ in range(n)]   # mỗi lần lặp tạo một list mới
good[0][1] = 9
print(good)     # chỉ hàng 0 thay đổi
```

Lưu ý: [0] * m thì an toàn vì phần tử là số bất biến. Cái bẫy chỉ xảy ra khi phần tử nhân bản là đối tượng khả biến.

#### 2.8. Bẫy kinh điển 3: += trên list và tuple

```python
a = [1, 2]; b = a
a += [3]        # += với list gọi extend: SỬA TẠI CHỖ, b cũng thấy
print(b)        # [1, 2, 3]

a = [1, 2]; b = a
a = a + [3]     # tạo list mới, nhãn a chuyển sang, b giữ nguyên
print(b)        # [1, 2]
```

#### 2.9. Gán song song và unpacking

```python
a, b, c = 1, 2, 3
a, b = b, a                 # hoán đổi, không cần biến tạm
x = y = z = 0               # cùng trỏ một đối tượng (an toàn với số)
first, *middle, last = [10, 20, 30, 40, 50]   # middle = [20, 30, 40]
head, *tail = 'abc'         # head = 'a', tail = ['b', 'c']
```

Vì sao hoán đổi a, b = b, a đúng? Vế phải được tính trọn vẹn thành tuple (b, a) trước, sau đó mới gán lần lượt vào a, b.

### Chương 3. Kiểu số và ép kiểu

#### 3.1. int: số nguyên độ chính xác tùy ý

Khác C++ (int 32 bit, long long 64 bit), int của Python không bao giờ tràn, lớn đến đâu cũng được cho tới khi hết RAM. Bên trong, số lớn được lưu thành mảng các "chữ số" cơ số 2³⁰.

```python
print(2 ** 100)            # 1267650600228229401496703205376
print(10 ** 18 + 7)
print(len(str(3 ** 100000)))   # 47713 chữ số, chạy vẫn nhanh
```

Cái giá phải trả: phép toán trên số rất lớn tốn thời gian tỉ lệ với số chữ số (nhân hai số n chữ số cỡ O(n^1,58) bằng Karatsuba). Với số ≤ 2⁶⁰ thì gần như tức thời. Vì vậy khi bài yêu cầu "in kết quả mod 10⁹+7", hãy lấy mod liên tục thay vì tính số khổng lồ rồi mới mod.

Giới hạn đổi số lớn sang chuỗi. Từ Python 3.11, chuyển int có hơn 4300 chữ số sang str sẽ báo ValueError. Gỡ giới hạn bằng sys.set_int_max_str_digits(0).

#### 3.2. float: số thực dấu phẩy động (IEEE 754)

float dùng 64 bit: 1 bit dấu, 11 bit mũ, 52 bit phần định trị. Giá trị = (-1)^dấu × 1,định_trị × 2^(mũ-1023). Hệ quả:

- Chỉ biểu diễn chính xác các số có dạng phân số nhị phân (mẫu số là lũy thừa của 2). Số 0,1 trong hệ nhị phân là phân số vô hạn tuần hoàn nên bị làm tròn, vì thế 0.1 + 0.2 == 0.30000000000000004.
- Độ chính xác khoảng 15 đến 17 chữ số có nghĩa. Số nguyên lớn hơn 2⁵³ (khoảng 9×10¹⁵) bắt đầu không biểu diễn đủ từng đơn vị.
- Có giá trị đặc biệt: float('inf'), float('-inf'), float('nan'). nan != nan luôn đúng.

```python
print(0.1 + 0.2 == 0.3)                 # False
import math
print(math.isclose(0.1 + 0.2, 0.3))     # True

n = 10 ** 18 + 1
print(n // 2)                  # 500000000000000000  (chính xác)
print(int(n / 2))              # 500000000000000000 nhưng với n lẻ lớn có thể sai lệch vì qua float
print(float(2 ** 53 + 1) == 2 ** 53)   # True: mất độ chính xác
```

Quy tắc vàng. (1) Bài toán thuần nguyên thì giữ toàn bộ bằng int, dùng // và %, tránh /. (2) So sánh số thực bằng math.isclose hoặc ngưỡng EPS. (3) Tránh trừ hai số gần bằng nhau (mất chữ số có nghĩa, gọi là triệt tiêu). (4) Dùng math.isqrt(n) thay cho int(n ** 0.5) khi cần căn nguyên chính xác.

#### 3.3. Decimal và Fraction: tính chính xác

```python
from decimal import Decimal, getcontext
from fractions import Fraction

getcontext().prec = 50                  # 50 chữ số có nghĩa
print(Decimal('0.1') + Decimal('0.2'))  # 0.3
print(Decimal(2).sqrt())                # căn 2 với 50 chữ số

f = Fraction(1, 3) + Fraction(1, 6)
print(f)                  # 1/2 (tự tối giản)
print(f.numerator, f.denominator)
print(Fraction('0.75'))   # 3/4
```

Dùng Fraction khi cần kết quả đúng tuyệt đối dạng phân số (chuyển động, xác suất nhỏ); dùng Decimal khi cần số chữ số thập phân cố định (tiền tệ). Cả hai chậm hơn float hàng chục lần, nên chỉ dùng khi thật cần.

#### 3.4. bool là con của int

True == 1, False == 0, nên True + True == 2 và sum([a > 0 for a in arr]) đếm số phần tử dương. isinstance(True, int) là True.

#### 3.5. Giá trị "thật" và "giả" (truthy, falsy)

Các giá trị sau coi là Falsy: False, None, 0, 0.0, 0j, '', [], (), {}, set(), range(0). Mọi giá trị khác là Truthy, kể cả chuỗi 'False' hay '0'.

```python
if lst:          # tương đương len(lst) > 0, đọc tự nhiên và nhanh
    ...
print(bool('False'), bool(0.0), bool([0]))   # True False True
```

#### 3.6. Ép kiểu (type casting)

```python
int('123')         # 123
int(3.99)          # 3   (cắt về phía 0, KHÔNG làm tròn)
int(-3.99)         # -3
int('1010', 2)     # 10  (chuỗi nhị phân)
int('ff', 16)      # 255
int('  42  ')      # 42  (bỏ khoảng trắng hai đầu)
# int('3.14')      # ValueError. Phải: int(float('3.14'))

float('3.14'); float(5); float('inf')
str(123); str([1, 2])

list('abc')            # ['a', 'b', 'c']
tuple([1, 2])          # (1, 2)
set([1, 2, 2, 3])      # {1, 2, 3}
dict([('a', 1), ('b', 2)])   # {'a': 1, 'b': 2}
```

Không có kiểu char: một ký tự là chuỗi str độ dài 1. ord('A') == 65, chr(65) == 'A'.

#### 3.7. Phép chia nguyên và chia dư với số âm

Python định nghĩa: a == (a // b) * b + (a % b), trong đó // làm tròn về -∞ (floor), và % luôn cùng dấu với số chia. C++ thì chia cắt về 0, nên cùng phép tính cho kết quả khác dấu ở số âm.

| Phép tính | Python | C++ |
| --------- | ------ | --- |
| -7 // 2   | -4     | -3  |
| -7 % 3    | 2      | -1  |
| 7 % -3    | -2     | 1   |

Lợi ích: x % m trong Python luôn thuộc [0, m-1] khi m > 0, không cần viết ((x % m) + m) % m như C++. Muốn kiểu C++: math.fmod (cho float) hoặc int(a / b) (cẩn thận float), hoặc a - b * int(a / b).

round() dùng làm tròn về số chẵn gần nhất (banker's rounding): round(0.5) == 0, round(1.5) == 2, round(2.5) == 2. Muốn "làm tròn lên .5" kiểu học đường: math.floor(x + 0.5), hoặc dùng Decimal với ROUND_HALF_UP.

divmod(a, b) trả (a // b, a % b) trong một lần tính.

### Chương 4. Toán tử

#### 4.1. Toán tử số học và thứ tự ưu tiên

| Toán tử      | Ý nghĩa             | Ví dụ             | Ghi chú                                            |
| ------------ | ------------------- | ----------------- | -------------------------------------------------- |
| + - *        | Cộng, trừ, nhân     | 5 * 2 == 10       | + và * còn nối/lặp str, list: 'ab' * 3 == 'ababab' |
| /            | Chia thực           | 5 / 2 == 2.5      | Luôn trả float, kể cả 4 / 2 == 2.0                 |
| //           | Chia nguyên (floor) | 7 // 2 == 3       | Làm tròn về -∞                                     |
| %            | Chia dư             | 7 % 3 == 1        | Dấu theo số chia                                   |
| **           | Lũy thừa            | 2 ** 10 == 1024   | Kết hợp phải: 2 ** 3 ** 2 == 512; -2 ** 2 == -4    |
| pow(a, b, m) | (a^b) mod m         | pow(3, 200, 1000) | Dùng lũy thừa nhị phân viết bằng C, O(log b)       |

Thứ tự ưu tiên (cao xuống thấp), cần thuộc để khỏi đặt ngoặc thừa hoặc thiếu:

| Mức | Toán tử                         |
| --- | ------------------------------- |
| 1   | **                              |
| 2   | +x, -x, ~x (một ngôi)           |
| 3   | *, /, //, %, @                  |
| 4   | +, -                            |
| 5   | <<, >>                          |
| 6   | &                               |
| 7   | ^                               |
| 8   | `                               |
| 9   | So sánh, in, not in, is, is not |
| 10  | not                             |
| 11  | and                             |
| 12  | or                              |
| 13  | x if c else y, lambda           |

Bẫy hay gặp: &, ^, | có ưu tiên thấp hơn so sánh trong C++ nhưng cao hơn so sánh trong Python. Tuy vậy, cứ đặt ngoặc: (n >> i) & 1 == 1 là đúng trong Python nhưng nên viết ((n >> i) & 1) == 1 để người đọc không phải nhớ.

#### 4.2. Toán tử gán tăng cường

+=, -=, *=, /=, //=, %=, **=, &=, |=, ^=, <<=, >>=. Python không có ++ và --. Viết i += 1. Chú ý: x += y với số là x = x + y, nhưng với list là extend tại chỗ (xem mục 2.8).

#### 4.3. So sánh và so sánh dây chuyền

```python
if 0 <= x < 100 and x != 50:    # so sánh dây chuyền
    ...
```

a < b < c được hiểu là a < b and b < c, trong đó b chỉ được tính một lần. Có thể dây chuyền nhiều toán tử khác loại: a == b == c, 1 <= i <= j < n.

So sánh list, tuple, str theo thứ tự từ điển: so phần tử đầu, nếu bằng thì so tiếp. Đây là lý do (2, 'a') < (2, 'b') đúng và là nền tảng của việc sắp xếp theo nhiều khóa, đẩy (khoảng_cách, đỉnh) vào heap.

#### 4.4. Toán tử logic và đoản mạch

and, or, not. Điều quan trọng: and và or trả về một trong hai toán hạng, không nhất thiết là True/False.

- a and b: nếu a Falsy thì trả a, ngược lại trả b.
- a or b: nếu a Truthy thì trả a, ngược lại trả b.
- Vế phải không được tính nếu vế trái đã đủ quyết định (đoản mạch).

```python
name = user_input or 'Ẩn danh'        # giá trị mặc định nếu chuỗi rỗng
if i < len(a) and a[i] > 0:           # an toàn: nếu i vượt biên, a[i] không bị tính
    ...
print(0 or [] or 'x')                 # 'x'
print(3 and 5)                        # 5
```

Phủ định viết bằng chữ not, không có !. Có != cho so sánh khác.

#### 4.5. Toán tử bit: lý thuyết và kỹ thuật

Cơ sở lý thuyết (bù hai). Số nguyên có dấu được lưu theo bù hai: số âm -x là ~x + 1. Từ đó suy ra ~x == -x - 1. Python coi số nguyên như có vô hạn bit dấu mở rộng, nên ~5 == -6, -1 là dãy toàn bit 1. Khi cần số không dấu 32 bit, dùng mặt nạ: x & 0xFFFFFFFF.

| Toán tử | Tên       | Ý nghĩa                     |
| ------- | --------- | --------------------------- |
| a & b   | AND       | Bit 1 khi cả hai đều 1      |
| `a      | b`        | OR                          |
| a ^ b   | XOR       | Bit 1 khi hai bit khác nhau |
| ~a      | NOT       | Đảo bit, bằng -a - 1        |
| a << k  | Dịch trái | Nhân với 2^k                |
| a >> k  | Dịch phải | Chia nguyên (floor) cho 2^k |

Tính chất XOR rất hay dùng: a ^ a = 0, a ^ 0 = a, giao hoán, kết hợp. Hệ quả: XOR cả mảng trong đó mỗi số xuất hiện hai lần trừ một số thì ra số lẻ lần đó.

```python
n = 13          # 1101
i = 2

(n >> i) & 1            # kiểm tra bit i có bật không: 1
n | (1 << 1)            # bật bit 1 -> 1111 = 15
n & ~(1 << 2)           # tắt bit 2 -> 1001 = 9
n ^ (1 << 0)            # đảo bit 0 -> 1100 = 12
n & (n - 1)             # xóa bit 1 thấp nhất -> 1100 = 12
n & -n                  # lấy bit 1 thấp nhất (lowbit) -> 1
(n > 0) and (n & (n - 1) == 0)   # n có phải lũy thừa của 2 không
bin(n).count('1')       # đếm bit 1; Python 3.10+: n.bit_count()
n.bit_length()          # số bit cần dùng: 4
```

Vì sao n & (n - 1) xóa bit 1 thấp nhất? Trừ 1 làm bit 1 thấp nhất thành 0 và mọi bit 0 phía dưới nó thành 1. AND với n giữ nguyên phần trên, còn phần dưới và chính bit đó thành 0. Dùng để đếm bit 1 trong O(số bit 1).

Vì sao n & -n ra lowbit? -n = ~n + 1. Phần dưới bit 1 thấp nhất của ~n toàn bit 1, cộng 1 gây nhớ lan lên đúng vị trí đó, nên -n và n chỉ giống nhau tại đúng bit đó (và các bit phía dưới đều 0).

Duyệt mọi tập con của n phần tử (bitmask). Một tập con của {0..n-1} tương ứng một số mask trong [0, 2^n); phần tử i thuộc tập khi bit i bật.

```python
n = 3
for mask in range(1 << n):
    subset = [i for i in range(n) if (mask >> i) & 1]
    print(mask, subset)

# Duyệt mọi tập con sub của mask (kể cả rỗng), tổng cộng 3^n bước khi lặp mọi mask:
sub = mask
while True:
    # ... xử lý sub ...
    if sub == 0:
        break
    sub = (sub - 1) & mask
```

Mã Gray: g = x ^ (x >> 1) cho dãy mà hai số liên tiếp chỉ khác nhau 1 bit.

#### 4.6. Toán tử thành viên in và danh tính is

- x in c kiểm tra thuộc. Độ phức tạp: O(1) trung bình với set, dict; O(n) với list, tuple, str (với str là tìm chuỗi con).
- x not in c là phủ định.
- a is None / a is not None để so với None.

Một lỗi hiệu năng điển hình: if x in big_list: trong vòng lặp n lần cho O(n²). Đổi big_list thành set ngay đầu hàm sẽ cho O(n).

## PHẦN 2. CẤU TRÚC DỮ LIỆU CÓ SẴN CỦA PYTHON VÀ NGÔN NGỮ

### Chương 5. Chuỗi str

#### 5.1. Bản chất

str là dãy ký tự Unicode bất biến. len(s) đếm số ký tự (mã điểm Unicode), không phải số byte. s.encode('utf-8') cho bytes để biết số byte thật. Vì bất biến, mọi thao tác "sửa" đều tạo chuỗi mới và tốn O(độ dài).

Hệ quả hiệu năng. Cộng chuỗi trong vòng lặp s += c có thể rơi vào O(n²) (CPython có tối ưu cục bộ nhưng không đảm bảo, PyPy thì không). Cách chuẩn: gom vào list rồi ''.join(...) một lần, O(n).

```python
parts = []
for ch in text:
    parts.append(ch.upper())
result = ''.join(parts)
```

#### 5.2. Chỉ số và cắt lát (slicing)

Với s = 'PYTHON': chỉ số dương 0..5, chỉ số âm -6..-1 (với s[-k] tương đương s[len(s) - k]).

s[start:stop:step] lấy khoảng nửa mở [start, stop). Lý do thiết kế nửa mở: độ dài lát bằng đúng stop - start, và hai lát liền kề s[:k] + s[k:] ghép lại đúng bằng s mà không chồng hay hở.

```python
s = 'PYTHON'
s[1:4]      # 'YTH'
s[:3]       # 'PYT'
s[2:]       # 'THON'
s[::2]      # 'PTO'
s[::-1]     # 'NOHTYP'  (đảo chuỗi)
s[-3:]      # 'HON'
s[10:20]    # ''  (cắt lát KHÔNG báo lỗi khi vượt biên; chỉ s[10] mới lỗi)
```

Với step < 0, start và stop phải hiểu theo chiều đi ngược: s[5:1:-1] == 'NOH'.

Chi phí: cắt lát luôn sao chép, tốn O(độ dài lát). Trong vòng lặp thi đấu, truyền chỉ số (l, r) thay vì cắt.

#### 5.3. Phương thức quan trọng

| Nhóm       | Phương thức                                             | Kết quả / ghi chú                                                                                 |
| ---------- | ------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| Xóa biên   | strip(), lstrip(), rstrip(), strip('x')                 | Bỏ khoảng trắng (hoặc tập ký tự truyền vào) ở hai đầu                                             |
| Tách       | split(), split(','), split(',', 1), splitlines()        | split() không đối số tách theo mọi dãy khoảng trắng và bỏ phần rỗng; split(' ') thì giữ phần rỗng |
| Ghép       | '-'.join(list_of_str)                                   | Phần tử phải là str; số thì map(str, ...) trước                                                   |
| Hoa thường | upper, lower, title, capitalize, swapcase               |                                                                                                   |
| Tìm        | find, rfind, index, rindex, count, startswith, endswith | find trả -1 nếu không có, index ném ValueError                                                    |
| Thay       | replace(a, b), replace(a, b, k)                         | Thay không chồng lấn từ trái sang phải                                                            |
| Kiểm tra   | isdigit, isalpha, isalnum, isspace, isupper, islower    | ''.isdigit() là False                                                                             |
| Căn lề     | zfill(w), center(w, c), ljust, rjust                    | '42'.zfill(5) == '00042'                                                                          |
| Dịch ký tự | str.maketrans, translate                                | Thay hàng loạt ký tự nhanh                                                                        |

Ví dụ hay gặp:

```python
'  10   20  30 '.split()        # ['10', '20', '30']
'a,,b'.split(',')               # ['a', '', 'b']
' '.join(map(str, [1, 2, 3]))    # '1 2 3'
'banana'.count('ana')           # 1  (đếm KHÔNG chồng lấn)
'banana'.find('na')             # 2

s = 'abcde'
s == s[::-1]                    # kiểm tra đối xứng (palindrome)
sum(c.isdigit() for c in '12ab3')   # 3
```

#### 5.4. Định dạng bằng f-string

```python
name = 'Minh'; pi = 3.14159265; n = 255
print(f'Tên: {name} | Pi: {pi:.3f} | Hex: {n:X} | Nhị phân: {n:08b}')
# Tên: Minh | Pi: 3.142 | Hex: FF | Nhị phân: 11111111

print(f'{1234567:,}')       # 1,234,567
print(f'{0.256:.1%}')       # 25.6%
print(f'{name:>10}|{name:<10}|{name:^10}')   # căn phải, trái, giữa
print(f'{n=}')              # n=255 (Python 3.8+, tiện khi debug)
```

Đặc tả định dạng: {giá_trị:[căn][dấu][0][rộng][,][.chính_xác][kiểu]}. Kiểu hay dùng: d (nguyên), f (thực), e (khoa học), b o x X (cơ số 2, 8, 16), s, %.

#### 5.5. Ký tự và mã Unicode

```python
ord('A')                   # 65
chr(97)                    # 'a'
ord('c') - ord('a')        # 2  (đổi 'a'..'z' thành 0..25)
chr(ord('a') + 3)          # 'd'
# Mảng đếm tần suất 26 chữ cái nhanh hơn dict:
cnt = [0] * 26
for ch in 'hello':
    cnt[ord(ch) - ord('a')] += 1
```

### Chương 6. Danh sách list

#### 6.1. Cấu trúc bên trong: mảng động

list của Python là mảng con trỏ động: một khối bộ nhớ liên tiếp chứa các tham chiếu tới đối tượng, cộng với hai số: size (số phần tử đang dùng) và allocated (sức chứa). Truy cập a[i] là phép tính địa chỉ, nên O(1).

Khi append mà size == allocated, CPython cấp phát khối mới lớn hơn (khoảng 1,125 lần cộng một hằng nhỏ), chép dữ liệu sang rồi giải phóng khối cũ. Việc chép tốn O(n) nhưng hiếm xảy ra.

Phân tích khấu hao (amortized) cho append — chứng minh gọn bằng phương pháp gộp. Giả sử mỗi lần đầy ta nhân đôi sức chứa. Thực hiện n lần append thì các lần mở rộng chép lần lượt 1, 2, 4, 8, ..., 2^k phần tử với 2^k < n. Tổng chép là 1 + 2 + 4 + ... + 2^k < 2n. Cộng thêm n lần ghi, tổng công việc ≤ 3n, tức trung bình O(1) mỗi append. Hệ số tăng 1,125 thay vì 2 chỉ làm hằng số lớn hơn (tổng chép ≤ n/(1,125 - 1) ≈ 8n), vẫn là O(1) khấu hao.

Hệ quả: chèn hoặc xóa ở đầu/giữa phải dời mọi phần tử phía sau, tốn O(n). Cần thao tác hai đầu thì dùng collections.deque.

#### 6.2. Bảng phương thức và độ phức tạp

| Thao tác                       | Mô tả                       | Độ phức tạp   |
| ------------------------------ | --------------------------- | ------------- |
| a[i], a[i] = x                 | Truy cập, gán               | O(1)          |
| a.append(x)                    | Thêm cuối                   | O(1) khấu hao |
| a.pop()                        | Lấy và xóa cuối             | O(1)          |
| a.pop(i), del a[i]             | Xóa tại i                   | O(n - i)      |
| a.insert(i, x)                 | Chèn trước vị trí i         | O(n - i)      |
| a.extend(it), a += it          | Nối                         | O(k)          |
| a.remove(x)                    | Xóa phần tử đầu tiên bằng x | O(n)          |
| a.index(x), x in a, a.count(x) | Tìm, đếm                    | O(n)          |
| a.reverse()                    | Đảo tại chỗ                 | O(n)          |
| a.sort(), sorted(a)            | Sắp xếp (Timsort)           | O(n log n)    |
| a[l:r]                         | Cắt lát (sao chép)          | O(r - l)      |
| a.copy(), a[:]                 | Sao chép nông               | O(n)          |
| len(a)                         | Độ dài                      | O(1)          |
| min(a), max(a), sum(a)         |                             | O(n)          |

#### 6.3. Sắp xếp trong Python

```python
a = [3, 1, 2]
a.sort()                       # tại chỗ, trả None (đừng viết a = a.sort())
b = sorted(a, reverse=True)    # trả list mới, không đổi a

words = ['banana', 'Apple', 'cherry']
words.sort(key=str.lower)      # theo khóa; khóa chỉ tính một lần mỗi phần tử
students = [('An', 8.5), ('Bình', 9.0), ('Chi', 8.5)]
students.sort(key=lambda x: (-x[1], x[0]))   # điểm giảm dần, tên tăng dần
```

Tính ổn định (stable): hai phần tử có khóa bằng nhau giữ nguyên thứ tự ban đầu. Nhờ đó có thể sắp xếp nhiều lượt từ khóa phụ đến khóa chính. Timsort ổn định, thời gian O(n log n) xấu nhất, và gần O(n) nếu dữ liệu đã gần có thứ tự.

#### 6.4. List comprehension

```python
# [biểu_thức for x in iterable if điều_kiện]
squares = [x * x for x in range(1, 11)]
evens = [x for x in range(20) if x % 2 == 0]
labels = ['Chẵn' if x % 2 == 0 else 'Lẻ' for x in range(5)]   # if-else đặt TRƯỚC for
flat = [v for row in [[1, 2], [3, 4]] for v in row]            # làm phẳng: [1, 2, 3, 4]
grid = [[0] * m for _ in range(n)]                            # ma trận n×m
transpose = [list(col) for col in zip(*grid)]                 # chuyển vị
```

Còn có set comprehension {x % 5 for x in a}, dict comprehension {x: x * x for x in a}, và biểu thức sinh (generator expression) trong ngoặc tròn (x * x for x in a) không tạo list trong RAM.

#### 6.5. Những cái bẫy khi thao tác list

- Xóa trong lúc duyệt: for x in a: if cond: a.remove(x) bỏ sót phần tử vì chỉ số bị dời. Cách đúng: tạo list mới a = [x for x in a if not cond(x)], hoặc duyệt ngược theo chỉ số.
- a.sort() trả None: b = a.sort() làm b thành None.
- a * k với phần tử khả biến sao chép tham chiếu (xem mục 2.7).
- Khởi tạo bằng [None] * n là cách đúng để tạo mảng n ô; [[]] * n thì sai (cùng một list con).
- Tìm trong list bằng in lặp lại gây O(n²); chuyển sang set.
- a.pop(0) / a.insert(0, x) là O(n); dùng deque.

```python
# Đảo mảng, xoay mảng, loại trùng giữ thứ tự
a = [1, 2, 3, 4, 5]
a[::-1]                       # đảo
k = 2; a[k:] + a[:k]          # xoay trái k vị trí
list(dict.fromkeys([3, 1, 3, 2, 1]))   # [3, 1, 2]  (dict giữ thứ tự chèn)
```

### Chương 7. Bộ giá trị bất biến tuple

#### 7.1. Đặc điểm

tuple giống list nhưng không thể thêm, sửa, xóa phần tử sau khi tạo. Vì thế: (1) nhỏ và nhanh hơn list (không cần dư chỗ để mở rộng); (2) băm được nếu mọi phần tử băm được, nên làm được key của dict và phần tử của set; (3) thể hiện ý "một bản ghi cố định" rõ ràng hơn.

```python
t1 = (1, 2, 3)
t2 = 1, 2, 3          # dấu ngoặc có thể bỏ
single = (5,)         # BẮT BUỘC có dấu phẩy. (5) chỉ là số 5 trong ngoặc
empty = ()

x, y = 3, 4           # thực chất là tuple (3, 4) được unpacking
def min_max(a):
    return min(a), max(a)      # hàm 'trả nhiều giá trị' thực ra trả một tuple
lo, hi = min_max([4, 1, 9])

pos = {(0, 0): 'gốc', (1, 2): 'A'}   # tuple làm khóa: tọa độ trên lưới
```

#### 7.2. namedtuple: tuple có tên trường

```python
from collections import namedtuple
Point = namedtuple('Point', ['x', 'y'])
p = Point(3, 4)
print(p.x, p[1], p)           # 3 4 Point(x=3, y=4)
```

Trong thi đấu, tuple dùng nhiều nhất để đóng gói (trọng_số, đỉnh) cho heap, (x, y) cho BFS trên lưới, và làm khóa memo nhiều tham số.

### Chương 8. Tập hợp set

#### 8.1. Bản chất: bảng băm chỉ chứa khóa

set là tập không thứ tự các phần tử khác nhau, cài đặt bằng bảng băm (xem Chương 9 về cơ chế). Vì thế add, remove, in đều O(1) trung bình. Phần tử phải băm được: set chứa được int, str, tuple; không chứa được list, dict, set (dùng frozenset thay cho tập con).

```python
s = {1, 2, 3}
empty = set()            # {} là dict rỗng!
s.add(4)
s.discard(10)            # không lỗi nếu không có
# s.remove(10)           # KeyError nếu không có
x = s.pop()              # lấy ra một phần tử bất kỳ

print(2 in s)            # O(1)
print(len(s))
unique = set([3, 1, 3, 2])   # loại trùng, mất thứ tự
```

#### 8.2. Các phép toán tập hợp

```python
A = {1, 2, 3, 4}
B = {3, 4, 5, 6}
A | B        # hợp: {1, 2, 3, 4, 5, 6}
A & B        # giao: {3, 4}
A - B        # hiệu: {1, 2}
A ^ B        # hiệu đối xứng: {1, 2, 5, 6}
{1, 2} <= A  # tập con: True
A.isdisjoint({7, 8})   # không giao nhau: True
```

Độ phức tạp: A | B, A & B, A - B tốn khoảng O(|A| + |B|); A & B thực tế O(min(|A|, |B|)).

#### 8.3. Dùng set để giảm độ phức tạp

```python
# Có phần tử trùng không? O(n) thay vì O(n^2)
def has_duplicate(a):
    return len(a) != len(set(a))

# Giao của hai mảng
common = set(a) & set(b)

# Trạng thái đã thăm trong BFS/DFS: dùng set của tuple
visited = set()
visited.add((r, c))
```

Lưu ý: thứ tự duyệt set không đảm bảo. Nếu bài yêu cầu in theo thứ tự, hãy sorted(s).

### Chương 9. Từ điển dict và bảng băm

#### 9.1. Lý thuyết bảng băm (hash table)

Mục tiêu: lưu cặp (khóa, giá trị) và tra theo khóa trong thời gian gần như O(1) thay vì O(n) (duyệt list) hay O(log n) (cây).

Ý tưởng. Dùng một mảng có m ô. Mỗi khóa k được ánh xạ thành chỉ số bởi hàm băm: index = hash(k) % m. Muốn tra khóa, tính lại chỉ số và đến đúng ô.

Va chạm (collision). Hai khóa khác nhau có thể rơi vào cùng ô. Có hai cách giải:

1. Nối chuỗi (chaining): mỗi ô giữ một danh sách các cặp.
1. Địa chỉ mở (open addressing): nếu ô bận, thử ô khác theo một quy luật dò. CPython dùng cách này với dãy dò giả ngẫu nhiên phụ thuộc vào cả hash đầy đủ.

Hệ số tải và co giãn. Gọi α = số phần tử / số ô. Khi α vượt khoảng 2/3, bảng được cấp lại lớn hơn và băm lại toàn bộ (rehash). Phân tích khấu hao giống list.append, nên thêm vào là O(1) khấu hao. Với giả thiết hàm băm phân bố đều, số lần dò kỳ vọng mỗi lần tìm là O(1/(1 - α)), hằng số khi α ≤ 2/3.

Trường hợp xấu nhất O(n) xảy ra khi rất nhiều khóa va chạm. Với int, hash(x) == x (modulo 2^61 - 1), nên người ra đề có thể dựng dữ liệu để phá dict hoặc set (gọi là anti-hash test, từng xuất hiện trên Codeforces). Phòng thủ phổ biến: xáo trộn khóa bằng một hằng ngẫu nhiên, ví dụ key ^ RANDOM (với RANDOM = random.getrandbits(32)), hoặc dùng str/tuple (chuỗi được băm có muối ngẫu nhiên mỗi lần chạy chương trình).

Vì sao khóa phải bất biến? Nếu khóa đổi giá trị sau khi được đặt vào, hash đổi, và bảng sẽ không tìm được nó nữa. Vì vậy Python chỉ cho phép khóa băm được. Hai đối tượng bằng nhau (==) bắt buộc có cùng hash: đó là hợp đồng giữa `__eq__` và `__hash__`.

Thứ tự. Từ Python 3.7, dict đảm bảo giữ thứ tự chèn: các cặp lưu trong một mảng dày đặc theo thứ tự thêm vào, còn bảng băm chỉ lưu chỉ số trỏ vào mảng đó. (set không đảm bảo thứ tự.)

#### 9.2. Thao tác cơ bản

```python
d = {'An': 9.0, 'Bình': 8.5}
d['Chi'] = 10.0               # thêm hoặc ghi đè: O(1)
print(d['An'])                # lỗi KeyError nếu không có
print(d.get('Dũng'))          # None
print(d.get('Dũng', 0.0))     # 0.0 (giá trị mặc định)
print('An' in d)              # kiểm tra KHÓA: O(1)

d.pop('An')                   # xóa và trả giá trị; d.pop(k, mặc_định) không lỗi
del d['Bình']
d.setdefault('Em', 7.0)       # nếu chưa có thì đặt giá trị, rồi trả về giá trị
d.update({'Giang': 6.5})
len(d)

for k in d:                   # duyệt khóa
    ...
for k, v in d.items():        # duyệt cặp
    ...
vals = list(d.values())
keys = list(d.keys())
```

Không sửa kích thước dict trong lúc duyệt nó (thêm/xóa khóa gây RuntimeError); hãy duyệt trên bản sao list(d).

#### 9.3. defaultdict, Counter và các mẫu dùng thực tế

```python
from collections import defaultdict, Counter

# Gom nhóm: khóa -> danh sách
groups = defaultdict(list)
for word in ['tea', 'eat', 'ate', 'tan', 'nat']:
    groups[''.join(sorted(word))].append(word)
# {'aet': ['tea', 'eat', 'ate'], 'ant': ['tan', 'nat']}

# Đếm tần suất
cnt = Counter('mississippi')
print(cnt['s'], cnt['z'])          # 4 0   (khóa vắng cho 0, không lỗi)
print(cnt.most_common(2))          # [('i', 4), ('s', 4)]
cnt.update('ssss')                 # cộng thêm
cnt1 = Counter('aab'); cnt2 = Counter('abc')
print(cnt1 & cnt2)                 # giao đa tập (lấy min)
print(cnt1 + cnt2)                 # cộng đa tập

# Đồ thị danh sách kề
adj = defaultdict(list)
adj[1].append(2)

# Đếm bằng dict thường
freq = {}
for x in [1, 2, 1]:
    freq[x] = freq.get(x, 0) + 1
```

Mẫu "nhớ những gì đã thấy" (Two Sum): thay vòng lặp lồng nhau O(n²) bằng một lượt quét với dict O(n): với mỗi x, hỏi target - x đã gặp chưa. Mẫu này tái diễn khắp nơi: đếm cặp, mảng con có tổng k (kết hợp tổng tiền tố), đoạn con có cân bằng, phần tử xuất hiện lần đầu.

#### 9.4. Sắp xếp và chọn theo dict

```python
scores = {'An': 9, 'Bình': 7, 'Chi': 9}
sorted(scores)                                   # theo khóa
sorted(scores.items(), key=lambda kv: (-kv[1], kv[0]))   # theo giá trị giảm, tên tăng
max(scores, key=scores.get)                      # khóa có giá trị lớn nhất
```

### Chương 10. Rẽ nhánh và vòng lặp

#### 10.1. if, elif, else và toán tử ba ngôi

```python
if x > 0:
    sign = 1
elif x == 0:
    sign = 0
else:
    sign = -1

sign = 1 if x > 0 else (0 if x == 0 else -1)      # biểu thức điều kiện
biggest = a if a > b else b
```

Các điều kiện được kiểm tra từ trên xuống, nhánh đầu tiên đúng được chạy, các nhánh sau không được kiểm tra. Vì vậy hãy xếp điều kiện hẹp và dễ loại trước.

#### 10.2. match/case (Python 3.10+)

```python
def describe(cmd):
    match cmd.split():
        case ['go', direction]:
            return 'Đi ' + direction
        case ['quit']:
            return 'Thoát'
        case [first, *rest]:
            return f'Lệnh lạ {first} + {len(rest)} đối số'
        case _:
            return 'Rỗng'
```

match là khớp cấu trúc (list, tuple, dict, lớp), không chỉ so giá trị như switch của C++. Khi chỉ cần so giá trị rời rạc, dict ánh xạ giá trị sang hàm cũng gọn: handlers = {'add': f1, 'sub': f2}.

#### 10.3. Vòng lặp for và range

for x in iterable lấy từng phần tử của một đối tượng duyệt được (list, str, dict, set, range, file, generator...).

```python
for i in range(5): ...           # 0, 1, 2, 3, 4
for i in range(2, 6): ...        # 2, 3, 4, 5
for i in range(10, 0, -2): ...   # 10, 8, 6, 4, 2

for ch in 'abc': ...
for row in grid:
    for v in row: ...
```

range(a, b, step) là đối tượng lười: chiếm O(1) bộ nhớ dù lớn bao nhiêu; hỗ trợ len, chỉ số, in (O(1)). Nửa mở: không chạm b. range(n - 1, -1, -1) đếm ngược n-1 về 0, hay mắc lỗi ở số -1.

#### 10.4. enumerate, zip, reversed, sorted

```python
names = ['An', 'Bình', 'Chi']
scores = [9, 8, 10]

for idx, name in enumerate(names, start=1):
    print(idx, name)                    # 1 An, 2 Bình, 3 Chi

for name, sc in zip(names, scores):     # duyệt song song, dừng theo list ngắn nhất
    print(name, sc)

for a, b in zip(arr, arr[1:]):          # các cặp liên tiếp
    ...
for x in reversed(arr): ...
for x in sorted(arr, reverse=True): ...

list(zip(*[(1, 'a'), (2, 'b')]))        # tách cột: [(1, 2), ('a', 'b')]
```

#### 10.5. Vòng lặp while, mô phỏng do-while

```python
while n > 0:                  # vòng while kiểm tra điều kiện TRƯỚC
    n //= 10

while True:                   # mô phỏng do ... while (chạy ít nhất một lần)
    n = int(input())
    if n > 0:
        break
```

Chọn for khi biết số lần lặp hoặc tập phần tử; chọn while khi điều kiện dừng phụ thuộc trạng thái (hai con trỏ, mô phỏng, tìm kiếm nhị phân).

#### 10.6. break, continue, pass, và else của vòng lặp

- break thoát vòng lặp gần nhất. continue bỏ phần còn lại của lượt hiện tại. pass là lệnh rỗng giữ chỗ.
- for ... else / while ... else: khối else chạy chỉ khi vòng lặp kết thúc tự nhiên (không bị break). Đây là cách gọn để viết "duyệt hết mà không tìm thấy".

```python
def is_prime(n):
    if n < 2:
        return False
    for i in range(2, math.isqrt(n) + 1):
        if n % i == 0:
            break
    else:
        return True          # không break: không có ước
    return False
```

Vì sao chỉ cần thử đến √n? Nếu n = a·b với 1 < a ≤ b thì a² ≤ a·b = n, tức a ≤ √n. Mọi hợp số đều có ước nguyên tố không vượt quá √n.

Thoát nhiều tầng vòng lặp. Python không có goto hay break 2. Cách thường dùng: đặt các vòng lặp vào một hàm rồi return, hoặc dùng cờ, hoặc for/else lồng nhau.

#### 10.7. Tốc độ vòng lặp: vài thói quen đáng giá

- Đặt code trong hàm (def main():), không để ở mức module: biến cục bộ truy cập nhanh hơn biến toàn cục đáng kể.
- Gán phương thức lặp nhiều về biến cục bộ: ap = res.append rồi gọi ap(x).
- Dùng các hàm dựng sẵn (sum, max, any, all, sorted, join) và comprehension thay vì vòng for thủ công.
- Tránh tạo đối tượng tạm trong vòng trong cùng (cắt lát, nối chuỗi, tạo tuple không cần thiết).
