// 6 Chuyên đề mở rộng (L9 -> L14) giúp nâng tổng lộ trình lên 14 Chuyên đề toàn diện
// Bám sát kho CTDL (ds_01..ds_14), Lý thuyết số nâng cao, Đệ quy, Quy hoạch động 2D & Đồ thị BFS

export const EXTRA_LESSONS = [
  {
    id: 'L9',
    stage: 'Chặng 3: Cấu trúc dữ liệu STL',
    week: 'CTDL 01 — Stack & Queue',
    level: 'Trung bình',
    hcmWeight: 'Rất hay gặp ở Bài 2 & Bài 3 TP.HCM',
    title: 'Ngăn xếp (Stack LIFO), Hàng đợi (Queue FIFO) & Hàng đợi hai đầu (Deque)',
    shortDesc:
      'Làm chủ 3 cấu trúc dữ liệu tuyến tính quan trọng nhất STL: kiểm tra ngoặc đúng, mô phỏng hàng đợi, và nền tảng cho loang BFS.',
    visualizerKey: null,
    sim3dKey: 'stackqueue3d',
    whyLearn:
      'Ngăn xếp (Stack) và Hàng đợi (Queue) giúp xử lý các bài toán đóng mở ngoặc, khử cặp kề nhau, mô phỏng quy trình xếp hàng và đặc biệt là nền tảng bắt buộc để viết thuật toán tìm đường ngắn nhất BFS!',
    coreConcepts: [
      {
        heading: '1. So sánh nhanh Stack vs. Queue vs. Deque trong C++ STL',
        table: {
          headers: ['Cấu trúc STL', 'Nguyên lý', 'Thao tác chính (đều O(1))', 'Ứng dụng HSG tiêu biểu'],
          rows: [
            ['stack<T>', 'LIFO (Vào sau ra trước)', 'push(x), pop(), top(), empty()', 'Dấu ngoặc ()[]{}, xóa cặp giống nhau kề nhau, phần tử lớn hơn gần nhất'],
            ['queue<T>', 'FIFO (Vào trước ra trước)', 'push(x), pop(), front(), empty()', 'Mô phỏng xếp hàng, thuật toán loang BFS tìm đường ngắn nhất'],
            ['deque<T>', 'Thêm/xóa CẢ 2 ĐẦU', 'push_front, push_back, pop_front, pop_back', 'Tìm Min/Max trên mọi đoạn trượt độ dài K trong O(N)!'],
          ],
        },
      },
      {
        heading: '2. Kỹ thuật "Ngăn xếp đơn điệu" (Monotonic Stack) mở rộng tư duy',
        body: 'Khi bài toán hỏi "với mỗi phần tử a[i], tìm phần tử đầu tiên bên trái lớn hơn a[i]", duyệt 2 vòng for tốn O(N²). Dùng `stack` lưu chỉ số chỉ tốn đúng O(N) vì mỗi phần tử vào và ra stack tối đa 1 lần!',
        points: [
          'Trước khi gọi `st.top()`, `st.pop()`, `q.front()`, `q.pop()` LUÔN LUÔN kiểm tra `!st.empty()` / `!q.empty()` để tránh lỗi RTE!',
          'Mọi thao tác trên `stack` và `queue` đều có độ phức tạp O(1) cực nhanh.',
        ],
      },
    ],
    templateCode: `#include <bits/stdc++.h>
using namespace std;

bool isValidBrackets(const string &s) {
    stack<char> st;
    for (char c : s) {
        if (c == '(' || c == '[' || c == '{') {
            st.push(c);
        } else {
            if (st.empty()) return false;
            char t = st.top();
            if ((c == ')' && t != '(') || (c == ']' && t != '[') || (c == '}' && t != '{'))
                return false;
            st.pop();
        }
    }
    return st.empty();
}

int main() {
    ios_base::sync_with_stdio(false);
    cin.tie(NULL);
    freopen("NGOACDUNG.INP", "r", stdin);
    freopen("NGOACDUNG.OUT", "w", stdout);

    int T;
    cin >> T;
    while (T--) {
        string s;
        cin >> s;
        cout << (isValidBrackets(s) ? "YES" : "NO") << "\\n";
    }
    return 0;
}`,
    pitfalls: [
      'Quên kiểm tra `!st.empty()` khi gặp dấu ngoặc đóng ngay đầu xâu (ví dụ `")()"` ) -> RTE ngay lập tức!',
      'Duyệt hết xâu rồi quên kiểm tra `st.empty()` -> xâu `"((("` vẫn báo nhầm là YES!',
      'Nhầm `q.top()` cho `queue`! Nhớ: `stack` dùng `top()`, `queue` dùng `front()` và `back()`!',
    ],
    clues: [
      { clue: 'Ngoặc đóng mở lồng nhau `()[]{}`, rút gọn cặp ký tự kề nhau', action: 'Dùng `stack<char>` (LIFO).' },
      { clue: 'Xếp hàng theo thứ tự đến trước phục vụ trước, hoặc loang từng lớp', action: 'Dùng `queue<T>` (FIFO).' },
    ],
    relatedProblems: ['NGOACDUNG', 'LOANGBFS'],
    quiz: [
      {
        q: 'Để lấy giá trị phần tử ĐẦU TIÊN trong một `queue<int> q` mà không xóa nó, ta gọi hàm nào?',
        options: ['q.top()', 'q.front()', 'q.first()', 'q.pop()'],
        answer: 1,
        explain: '`queue` dùng `q.front()` (còn `stack` và `priority_queue` mới dùng `top()`).',
      },
      {
        q: 'Cho thứ tự push các số `5, 8, 2` vào `stack` và `queue`. Khi gọi lấy phần tử đầu tiên ra, kết quả lần lượt là:',
        options: ['Stack ra 5, Queue ra 2', 'Stack ra 2, Queue ra 5', 'Cả hai đều ra 5', 'Cả hai đều ra 2'],
        answer: 1,
        explain: 'Stack theo LIFO (2 vào sau cùng nên ra trước), Queue theo FIFO (5 vào đầu tiên nên ra trước).',
      },
      {
        q: 'Vì sao thuật toán kiểm tra xâu ngoặc dài 10⁵ ký tự bằng `stack` có độ phức tạp O(N)?',
        options: [
          'Vì mỗi ký tự chỉ được push vào và pop ra tối đa 1 lần (tối đa 2N thao tác O(1))',
          'Vì stack tự sắp xếp ký tự',
          'Vì chỉ kiểm tra 10 ký tự đầu',
          'Vì dùng 2 vòng lặp lồng nhau',
        ],
        answer: 0,
        explain: 'Mỗi ký tự đi qua stack tối đa 1 lần vào và 1 lần ra, tổng chi phí tuyến tính O(N)!',
      },
    ],
  },
  {
    id: 'L10',
    stage: 'Chặng 3: Cấu trúc dữ liệu STL',
    week: 'CTDL 02 — Set, Map & Heap',
    level: 'Trung bình → Nâng cao',
    hcmWeight: 'Vũ khí cực mạnh xử lý dữ liệu lớn 10⁹',
    title: 'Set, Multiset, Map, Priority Queue (Min/Max Heap) & Nén tọa độ',
    shortDesc:
      'Khai thác trọn bộ sức mạnh STL: tự động sắp xếp với set/map, lấy Min/Max tức thì bằng priority_queue (Heap) để giải bài Nối dây & Lập lịch!',
    visualizerKey: null,
    sim3dKey: null,
    whyLearn:
      'Nhiều bài HSG đòi hỏi liên tục "lấy 2 phần tử nhỏ nhất, gộp lại rồi bỏ ngược vào tập hợp" (bài Nối dây `HANGDOI`, ghép gỗ). Nếu mỗi bước lại đi `sort` lại mảng thì tốn O(N² log N) -> TLE! Dùng `priority_queue` (Min-Heap) chỉ mất O(N log N) và code vỏn vẹn 10 dòng!',
    coreConcepts: [
      {
        heading: '1. Bảng chọn nhanh Set / Multiset / Map / Priority Queue',
        table: {
          headers: ['Cấu trúc STL', 'Đặc điểm cốt lõi', 'Tốc độ', 'Khi nào dùng?'],
          rows: [
            ['set<T>', 'Lưu các phần tử PHÂN BIỆT, tự tăng dần', 'O(log N)', 'Đếm số giá trị khác nhau, tìm lower_bound động'],
            ['multiset<T>', 'Cho phép TRÙNG LẶP, tự tăng dần', 'O(log N)', 'Xóa ĐÚNG 1 phần tử trùng bằng `ms.erase(ms.find(x))`!'],
            ['priority_queue<T>', 'Max-Heap (đỉnh là lớn nhất)', 'O(log N)', 'Luôn cần lấy phần tử lớn nhất ra nhanh'],
            ['priority_queue<T, vector<T>, greater<T>>', 'Min-Heap (đỉnh là NHỎ NHẤT)', 'O(log N)', 'Bài Nối dây chi phí nhỏ nhất, Dijkstra, gộp 2 nhỏ nhất'],
          ],
        },
      },
      {
        heading: '2. Kỹ thuật Nén tọa độ (Coordinate Compression)',
        body: 'Khi đề cho $N \le 10^5$ số có giá trị tới $10^9$ nhưng ta chỉ quan tâm thứ tự lớn bé (hạng) của chúng, ta có thể ánh xạ chúng về `1..N` bằng 3 dòng `sort` + `unique` + `lower_bound`!',
        points: [
          'Cực chú ý với `multiset`: viết `ms.erase(x)` sẽ XÓA HẾT MỌI BẢN SAO của `x`! Muốn xóa đúng 1 phần tử phải viết `auto it = ms.find(x); if (it != ms.end()) ms.erase(it);`.',
          'Trong bài Nối dây (`HANGDOI`): luôn lấy 2 sợi dây NGẮN NHẤT bằng Min-Heap để gộp trước, cộng chi phí `a + b` vào đáp án rồi đẩy `a + b` lại vào Heap!',
        ],
      },
    ],
    templateCode: `#include <bits/stdc++.h>
using namespace std;

int main() {
    ios_base::sync_with_stdio(false);
    cin.tie(NULL);
    freopen("HANGDOI.INP", "r", stdin);
    freopen("HANGDOI.OUT", "w", stdout);

    int n;
    cin >> n;
    // Min-Heap: đỉnh pq.top() luôn là sợi dây NGẮN NHẤT
    priority_queue<long long, vector<long long>, greater<long long>> pq;
    for (int i = 0; i < n; ++i) {
        long long x;
        cin >> x;
        pq.push(x);
    }

    long long totalCost = 0;
    while (pq.size() > 1) {
        long long a = pq.top(); pq.pop();
        long long b = pq.top(); pq.pop();
        long long cost = a + b;
        totalCost += cost;
        pq.push(cost); // Đẩy sợi dây mới gộp trở lại Min-Heap
    }
    cout << totalCost << "\\n";
    return 0;
}`,
    pitfalls: [
      'Dùng `priority_queue<long long>` mặc định (Max-Heap) cho bài cần lấy Min -> ra kết quả lớn nhất thay vì nhỏ nhất!',
      'Dùng `ms.erase(x)` thay vì `ms.erase(ms.find(x))` trên `multiset` -> xóa bay tất cả các phần tử có giá trị bằng `x`!',
      'Quên dùng `long long` cho tổng chi phí `totalCost` trong bài Nối dây (có thể lên tới 10¹⁵)!',
    ],
    clues: [
      { clue: 'Liên tục lấy 2 phần tử nhỏ nhất/lớn nhất gộp lại rồi đưa ngược vào tập', action: 'Dùng `priority_queue` (Min-Heap hoặc Max-Heap) — O(N log N)!' },
      { clue: 'Cần đếm số phần tử khác nhau hoặc thêm/xóa và truy vấn min/max liên tục', action: 'Dùng `set` / `multiset`.' },
    ],
    relatedProblems: ['HANGDOI', 'TANSO', 'DEMCAP'],
    quiz: [
      {
        q: 'Khai báo nào tạo ra một Min-Heap (phần tử NHỎ NHẤT nằm ở `pq.top()`) trong C++?',
        options: [
          'priority_queue<long long> pq;',
          'priority_queue<long long, vector<long long>, greater<long long>> pq;',
          'queue<long long> pq;',
          'stack<long long> pq;',
        ],
        answer: 1,
        explain: '`priority_queue` mặc định là Max-Heap; thêm `vector<T>, greater<T>` sẽ đảo thành Min-Heap!',
      },
      {
        q: 'Trong `multiset<int> ms = {3, 5, 5, 5, 8}`, nếu gọi `ms.erase(5)` thì tập `ms` còn lại gì?',
        options: ['{3, 5, 5, 8}', '{3, 8} (bị xóa sạch cả 3 số 5!)', '{5, 5, 8}', 'Lỗi biên dịch'],
        answer: 1,
        explain: 'Truyền giá trị vào `erase(5)` sẽ xóa toàn bộ các số 5. Muốn xóa 1 số 5 duy nhất phải truyền iterator: `ms.erase(ms.find(5))`!',
      },
      {
        q: 'Bài nối 4 sợi dây độ dài [4, 3, 2, 6] với chi phí nối 2 dây là tổng độ dài của chúng. Chi phí nhỏ nhất bằng bao nhiêu?',
        options: ['29', '35', '15', '42'],
        answer: 0,
        explain: 'Gộp (2+3)=5 (cost 5) -> còn [4,5,6]; gộp (4+5)=9 (cost 9) -> còn [6,9]; gộp (6+9)=15 (cost 15). Tổng = 5 + 9 + 15 = 29!',
      },
    ],
  },
  {
    id: 'L11',
    stage: 'Chặng 1: Nền tảng C++ & Số học',
    week: 'Số học Nâng cao',
    level: 'Trung bình',
    hcmWeight: 'Rất thường gặp ở Bài 1 & Bài 2 TP.HCM',
    title: 'Phân tích Thừa số Nguyên tố, Đếm/Tổng Ước & Lũy thừa nhanh O(log B)',
    shortDesc:
      'Tính A^B mod (10⁹+7) với B tới 10¹² trong 40 phép nhân, đếm & tính tổng ước O(√N) và công thức số ước từ phân tích thừa số nguyên tố.',
    visualizerKey: null,
    sim3dKey: null,
    whyLearn:
      'Ngoài Sàng Eratosthenes và Euclid, đề HSG TP.HCM cực kỳ thích các bài toán về ước số của N ≤ 10¹² hoặc lũy thừa số mũ lớn B ≤ 10¹² chia dư 10⁹+7. Nắm thuật toán Chia để trị lũy thừa nhị phân giúp em ghi điểm tuyệt đối trong 10 dòng code!',
    coreConcepts: [
      {
        heading: '1. Lũy thừa nhị phân (Binary Exponentiation) — Tính A^B % MOD trong O(log B)',
        body: 'Thay vì nhân `A` với chính nó `B` lần (mất O(B) -> TLE khi B = 10¹²), ta tận dụng tính chất:',
        points: [
          'Nếu B chẵn: `A^B = (A^(B/2))²`.',
          'Nếu B lẻ: `A^B = A × A^(B - 1)`.',
          'Mỗi bước chia đôi số mũ `B /= 2` -> với `B = 10¹²` chỉ mất đúng **40 lần lặp**!',
          'Viết bằng vòng `while (b > 0)`: nếu `b & 1` (b lẻ) thì `res = (res * a) % MOD`; sau đó `a = (a * a) % MOD; b >>= 1;`!',
        ],
      },
      {
        heading: '2. Đếm ước & Tổng ước O(√N) + Công thức Thừa số nguyên tố',
        body: 'Nếu `n = p₁^e₁ × p₂^e₂ × ... × pₖ^eₖ` thì số ước của `n` chính bằng `(e₁ + 1) × (e₂ + 1) × ... × (eₖ + 1)`!',
        points: [
          'Duyệt `for (long long i = 1; i * i <= n; ++i)`: nếu `n % i == 0`, ta có ước `i` và ước `n / i`. Nếu `i == n / i` thì chỉ cộng 1 lần!',
          'Phân tích thừa số nguyên tố `n`: duyệt `i` từ 2 đến `√n`, chia liên tục `while (n % i == 0) { ... n /= i; }`. Cuối vòng lặp nếu `n > 1` thì phần `n` còn lại chính là 1 thừa số nguyên tố cuối cùng!',
        ],
      },
    ],
    templateCode: `#include <bits/stdc++.h>
using namespace std;

const long long MOD = 1000000007;

long long modPow(long long a, long long b) {
    long long res = 1;
    a %= MOD;
    while (b > 0) {
        if (b % 2 == 1) res = (res * a) % MOD;
        a = (a * a) % MOD;
        b /= 2;
    }
    return res;
}

int main() {
    ios_base::sync_with_stdio(false);
    cin.tie(NULL);
    freopen("LUYTHUA.INP", "r", stdin);
    freopen("LUYTHUA.OUT", "w", stdout);

    long long a, b;
    cin >> a >> b;
    cout << modPow(a, b) << "\\n";
    return 0;
}`,
    pitfalls: [
      'Quên viết `a %= MOD;` trước vòng lặp -> nếu `a = 10¹²` thì `a * a` bị tràn `long long` ngay bước đầu tiên!',
      'Dùng `pow(a, b)` của `<cmath>` cho số nguyên lớn -> `pow` trả về số thực `double` bị sai số hoàn toàn và không thể `% MOD`!',
      'Trong phân tích thừa số nguyên tố, quên kiểm tra `if (n > 1)` sau vòng lặp `i * i <= n` -> bỏ sót thừa số nguyên tố lớn hơn `√n`!',
    ],
    clues: [
      { clue: 'Tính A^B chia lấy dư cho 10⁹ + 7 với B ≤ 10¹² hoặc 10¹⁸', action: 'Lũy thừa nhị phân `modPow(a, b)` trong O(log B)!' },
      { clue: 'Đếm số ước / Tổng các ước của số nguyên N ≤ 10¹²', action: 'Duyệt `i` từ 1 đến `√N` (chú ý `i * i == N` chỉ tính 1 lần).' },
    ],
    relatedProblems: ['LUYTHUA', 'DEMUOC', 'UOCCHUNG'],
    quiz: [
      {
        q: 'Để tính `2^(10¹²) % (10⁹ + 7)`, thuật toán Lũy thừa nhị phân cần khoảng bao nhiêu vòng lặp?',
        options: ['10¹² vòng lặp', '10⁶ vòng lặp', 'Khoảng 40 vòng lặp (log₂(10¹²) ≈ 40)', '1000 vòng lặp'],
        answer: 2,
        explain: 'Mỗi vòng lặp chia đôi số mũ B, nên 10¹² giảm về 0 chỉ sau 40 bước — chạy mất chưa tới 0.001 giây!',
      },
      {
        q: 'Vì sao KHÔNG được dùng hàm `pow(a, b)` trong `<cmath>` để tính lũy thừa số nguyên lớn?',
        options: [
          'Vì `pow` tính trên số thực `double` gây mất chính xác và tràn số, không chia dư được ở từng bước',
          'Vì C++ không có hàm `pow`',
          'Vì `pow` chạy chậm hơn vòng for',
          'Vì `pow` chỉ nhận số âm',
        ],
        answer: 0,
        explain: '`double` chỉ chính xác khoảng 15 chữ số, lại không thể áp dụng `% MOD` trong quá trình nhân.',
      },
      {
        q: 'Số 72 = 2³ × 3². Theo công thức thừa số nguyên tố, 72 có bao nhiêu ước nguyên dương?',
        options: ['6 ước', '10 ước', '(3 + 1) × (2 + 1) = 12 ước', '18 ước'],
        answer: 2,
        explain: 'Số ước bằng tích `(số mũ + 1)`: (3+1)*(2+1) = 4*3 = 12 ước (1,2,3,4,6,8,9,12,18,24,36,72).',
      },
    ],
  },
  {
    id: 'L12',
    stage: 'Chặng 4: Đệ quy, Quy hoạch động & Đồ thị',
    week: 'Đệ quy & Quay lui',
    level: 'Trung bình → Nâng cao',
    hcmWeight: 'Vũ khí ăn 30–50% điểm Subtask nhỏ Bài 3!',
    title: 'Đệ quy, Quay lui (Backtracking) & Nhánh cận (Pruning)',
    shortDesc:
      'Chiến thuật sống còn trong phòng thi HSG TP.HCM: khi chưa nghĩ ra DP/Tham lam tối ưu cho Bài 3, hãy dùng Quay lui ăn chắc Subtask 1 (N ≤ 20)!',
    visualizerKey: null,
    sim3dKey: null,
    whyLearn:
      'Rất nhiều thí sinh đạt Giải Ba TP.HCM thắng ở đúng điểm này: thay vì bỏ trắng Bài 3 vì không nghĩ ra thuật toán $O(N)$, các em viết một hàm Quay lui 15 dòng ăn trọn Subtask 1 (2.5 – 3.0 điểm) — đủ đẩy tổng điểm từ 10đ lên 13đ đạt Giải Ba!',
    coreConcepts: [
      {
        heading: '1. Cấu trúc chuẩn 3 phần của mọi hàm Quay lui `Try(i)`',
        body: 'Quay lui giống như thử đi vào từng ngã rẽ trong mê cung; nếu đi hết hoặc gặp ngõ cụt thì **lùi lại (khôi phục trạng thái)** để thử nhánh khác:',
        points: [
          '1) Điều kiện dừng (Base Case): khi `i == n` -> cập nhật nghiệm tối ưu / tăng biến đếm rồi `return;`.',
          '2) Thử các lựa chọn cho bước thứ `i`: ví dụ chọn hay KHÔNG chọn đồ vật thứ `i` (sinh tập con $O(2^N)$), hoặc chọn phần tử chưa dùng (sinh hoán vị $O(N!)$).',
          '3) Nhánh cận (Pruning): nếu tổng trọng lượng hiện tại đã vượt quá `W` (`curW > W`) thì cắt nhánh `return` NGAY, không đi sâu nữa!',
        ],
      },
      {
        heading: '2. Bảng giới hạn nhận diện ngay bài có Subtask Quay lui',
        table: {
          headers: ['Dạng sinh', 'Độ phức tạp', 'Giới hạn N chạy kịp 1s'],
          rows: [
            ['Sinh dãy nhị phân / Tập con (chọn hoặc không chọn)', 'O(2ⁿ)', 'N ≤ 20 – 22 (~4×10⁶ nhánh)'],
            ['Sinh hoán vị (sắp xếp thứ tự N phần tử)', 'O(N!)', 'N ≤ 10 (~3.6×10⁶ nhánh)'],
            ['Chia 3 nhóm / 3 lựa chọn mỗi bước', 'O(3ⁿ)', 'N ≤ 14 (~4.7×10⁶ nhánh)'],
          ],
        },
      },
    ],
    templateCode: `#include <bits/stdc++.h>
using namespace std;

int n;
long long W, bestVal = 0;
long long w[25], v[25];

// Hàm Quay lui ăn chắc Subtask 1 (N <= 20) của bài Cái túi / Chọn tập con
void Try(int i, long long curW, long long curV) {
    if (curW > W) return; // Cắt nhánh ngay khi vượt sức chứa!
    if (i == n) {
        bestVal = max(bestVal, curV);
        return;
    }
    // Nhánh 1: Không chọn vật thứ i
    Try(i + 1, curW, curV);
    // Nhánh 2: Chọn vật thứ i
    Try(i + 1, curW + w[i], curV + v[i]);
}

int main() {
    ios_base::sync_with_stdio(false);
    cin.tie(NULL);
    cin >> n >> W;
    for (int i = 0; i < n; ++i) cin >> w[i] >> v[i];
    Try(0, 0, 0);
    cout << bestVal << "\\n";
    return 0;
}`,
    pitfalls: [
      'Quên điều kiện dừng `if (i == n) return;` -> Đệ quy vô tận gây tràn Stack (RTE)!',
      'Khi sinh hoán vị bằng mảng đánh dấu `used[x]`, quên đặt lại `used[x] = false;` sau lời gọi đệ quy -> mất hết nhánh khác!',
      'Dùng Quay lui cho Subtask lớn `N = 100` -> chắc chắn TLE! Khi `N > 22` phải chuyển sang Quy hoạch động hoặc Tham lam.',
    ],
    clues: [
      { clue: 'Subtask 1 có ràng buộc nhỏ `N ≤ 20` hoặc `N ≤ 10`', action: 'Viết ngay hàm Quay lui `Try(i)` để nắm chắc 30–40% điểm của bài trước khi nghĩ cách tối ưu!' },
      { clue: 'Liệt kê tất cả tập con, tổ hợp, hoán vị thỏa điều kiện', action: 'Quay lui (Backtracking) + cắt nhánh sớm.' },
    ],
    relatedProblems: ['CAITUI', 'BACTHANG'],
    quiz: [
      {
        q: 'Với thuật toán Quay lui chọn tập con có độ phức tạp O(2ⁿ), giới hạn N tối đa nào thường chạy kịp trong 1 giây?',
        options: ['N ≤ 100', 'N ≤ 20 (≈ 10⁶ trạng thái)', 'N ≤ 1000', 'N ≤ 10⁵'],
        answer: 1,
        explain: '2²⁰ = 1.048.576 trạng thái (rất nhanh!). Tới 2³⁰ đã là 1 tỷ -> TLE!',
      },
      {
        q: 'Trong hàm Quay lui bài Cái túi, dòng `if (curW > W) return;` có tác dụng gì?',
        options: [
          'Cắt nhánh (nhánh cận) sớm ngay khi giỏ đã quá tải, giúp chương trình chạy nhanh hơn nhiều',
          'Làm chương trình bị lỗi',
          'In ra đáp án ngay lập tức',
          'Không có tác dụng gì',
        ],
        answer: 0,
        explain: 'Vì trọng lượng các đồ vật đều dương, khi `curW > W` thì chọn thêm bất kỳ đồ nào nữa cũng vẫn vượt `W`, nên dừng nhánh đó ngay!',
      },
      {
        q: 'Trong bài sinh hoán vị, sau khi gọi `used[x] = true; Try(i + 1);`, câu lệnh BẮT BUỘC ngay phía sau là gì?',
        options: ['used[x] = true;', 'used[x] = false; (trả lại trạng thái ban đầu)', 'break;', 'return 0;'],
        answer: 1,
        explain: 'Phải hoàn trả `used[x] = false` (bước "Quay lui") để số `x` có thể được chọn ở các nhánh khác.',
      },
    ],
  },
  {
    id: 'L13',
    stage: 'Chặng 4: Đệ quy, Quy hoạch động & Đồ thị',
    week: 'Quy hoạch động 1D & 2D',
    level: 'Nâng cao — Vượt Giải Ba hướng Giải Nhì',
    hcmWeight: '4 dạng DP kinh điển nhất HSG THCS',
    title: 'Quy hoạch động Toàn diện: Kadane, LIS, Đường đi trên Lưới & Cái túi 0/1',
    shortDesc:
      'Làm chủ 4 bài toán DP "huyền thoại" của mọi kỳ thi HSG THCS & Chuyên Tin, kèm Mô phỏng 3D Địa hình DP 2D giúp thấy rõ bảng dp[r][c]!',
    visualizerKey: null,
    sim3dKey: 'dp2d3d',
    whyLearn:
      'Nắm vững 4 mô hình Quy hoạch động này (Kadane — tổng đoạn max có số âm, LIS — dãy con tăng dài nhất, Đường đi trên lưới 2D, và Cái túi 0/1) giúp em giải gọn hầu hết các câu Bài 2 khó và Bài 3 của đề TP.HCM!',
    coreConcepts: [
      {
        heading: '1. Bảng 4 Mô hình Quy hoạch động cốt lõi cho HSG THCS',
        table: {
          headers: ['Mô hình DP', 'Định nghĩa trạng thái', 'Công thức truy hồi', 'Độ phức tạp'],
          rows: [
            ['1. Kadane (Tổng đoạn con max)', 'cur = tổng đoạn max kết thúc tại i', 'cur = max(a[i], cur + a[i]); ans = max(ans, cur);', 'O(N)'],
            ['2. LIS (Dãy con tăng dài nhất)', 'dp[i] = độ dài LIS kết thúc tại i', 'dp[i] = 1 + max(dp[j]) với j < i, a[j] < a[i]', 'O(N²) hoặc O(N log N)'],
            ['3. Đường đi trên lưới 2D', 'dp[r][c] = điểm max tới ô (r, c)', 'dp[r][c] = a[r][c] + max(dp[r-1][c], dp[r][c-1])', 'O(N × M)'],
            ['4. Cái túi 0/1 (Knapsack)', 'dp[j] = giá trị max với sức chứa j', 'Duyệt ngược j từ W về w[i]: dp[j] = max(dp[j], dp[j-w[i]] + v[i])', 'O(N × W)'],
          ],
        },
      },
      {
        heading: '2. Bí quyết vàng ở Cái túi 0/1 & LIS O(N log N)',
        points: [
          'Cái túi 0/1 mảng 1 chiều `dp[W]`: PHẢI duyệt `j` **NGƯỢC từ `W` về `w[i]`** để mỗi đồ vật chỉ được chọn TỐI ĐA 1 LẦN! (Nếu duyệt xuôi từ `w[i]` đến `W`, 1 đồ vật sẽ bị chọn lặp lại nhiều lần!).',
          'Dãy con tăng dài nhất (LIS) bản tối ưu `O(N log N)`: duy trì mảng `tails` chứa phần tử cuối nhỏ nhất của dãy tăng độ dài `k`, dùng `lower_bound` chèn/thay thế -> chạy mượt ngay cả khi `N = 10⁵`!',
        ],
      },
    ],
    templateCode: `#include <bits/stdc++.h>
using namespace std;

int main() {
    ios_base::sync_with_stdio(false);
    cin.tie(NULL);
    freopen("DUONGDI.INP", "r", stdin);
    freopen("DUONGDI.OUT", "w", stdout);

    int n, m;
    cin >> n >> m;
    vector<vector<long long>> dp(n + 1, vector<long long>(m + 1, -4e18));
    for (int i = 1; i <= n; ++i) {
        for (int j = 1; j <= m; ++j) {
            long long val;
            cin >> val;
            if (i == 1 && j == 1) dp[i][j] = val;
            else dp[i][j] = val + max(dp[i - 1][j], dp[i][j - 1]);
        }
    }
    cout << dp[n][m] << "\\n";
    return 0;
}`,
    pitfalls: [
      'Trong bài Kadane (tổng đoạn con lớn nhất): khởi tạo `ans = 0` khi toàn bộ mảng là số âm -> in ra `0` thay vì phần tử âm lớn nhất! Phải khởi tạo `ans = a[0]`.',
      'Trong bài Đường đi trên lưới có số âm: khởi tạo biên `dp[0][j] = 0` -> thuật toán đi nhầm từ biên 0 thay vì từ (1,1)! Phải khởi tạo biên là `-∞` (`-4e18`).',
      'Trong Cái túi 0/1 tối ưu 1 chiều: duyệt xuôi `for (j = w[i]; j <= W; j++)` -> chọn trùng cùng 1 món đồ nhiều lần (WA)!',
    ],
    clues: [
      { clue: 'Đoạn con liên tiếp tổng lớn nhất VÀ có số âm', action: 'Không dùng Sliding Window -> dùng DP Kadane O(N)!' },
      { clue: 'Dãy con (không nhất thiết liên tiếp) tăng dần dài nhất', action: 'DP LIS O(N²) hoặc `tails + lower_bound` O(N log N).' },
      { clue: 'Đi trên bảng N×M chỉ đi Phải/Xuống để tổng điểm lớn nhất', action: 'DP 2D `dp[i][j] = a[i][j] + max(dp[i-1][j], dp[i][j-1])`.' },
      { clue: 'Chọn đồ vật (mỗi món tối đa 1 lần) tổng nặng ≤ W sao cho giá trị lớn nhất', action: 'DP Cái túi 0/1 (duyệt ngược `j` từ W về `w[i]`).' },
    ],
    relatedProblems: ['KADANE', 'DAYTANG', 'DUONGDI', 'CAITUI'],
    quiz: [
      {
        q: 'Trong bài Cái túi 0/1 dùng mảng 1 chiều `dp[0..W]`, vì sao vòng lặp trọng lượng `j` PHẢI chạy NGƯỢC từ `W` về `w[i]`?',
        options: [
          'Để mỗi món đồ chỉ được chọn tối đa 1 lần (tránh lấy lại kết quả vừa cập nhật ở cùng bước i)',
          'Để chạy nhanh gấp đôi',
          'Vì C++ bắt buộc vòng lặp phải chạy ngược',
          'Chạy xuôi hay chạy ngược đều ra cùng đáp án',
        ],
        answer: 0,
        explain: 'Khi chạy ngược, `dp[j - w[i]]` vẫn đang là giá trị của thế hệ `i - 1` (chưa dùng món `i`). Nếu chạy xuôi, món `i` có thể bị dùng lặp lại nhiều lần!',
      },
      {
        q: 'Cho mảng toàn số âm `a = [-5, -2, -8]`. Theo thuật toán Kadane cho đoạn con khác rỗng tổng lớn nhất, đáp án đúng là:',
        options: ['0', '-2', '-15', '-5'],
        answer: 1,
        explain: 'Đoạn con khác rỗng có tổng lớn nhất là đoạn chỉ gồm `[-2]`. Khởi tạo `cur = ans = a[0]` giúp xử lý chính xác mảng toàn số âm!',
      },
      {
        q: 'Để tối ưu bài Dãy con tăng dài nhất (LIS) cho giới hạn `N ≤ 10⁵`, ta kết hợp mảng `tails` với kỹ thuật gì?',
        options: ['Sàng Eratosthenes', 'Tìm kiếm nhị phân `lower_bound` -> O(N log N)', 'Stack', '2 vòng for O(N²)'],
        answer: 1,
        explain: 'Mảng `tails` luôn tăng dần nên ta dùng `lower_bound` tìm vị trí thay thế trong O(log N) -> cả bài chỉ tốn O(N log N)!',
      },
    ],
  },
  {
    id: 'L14',
    stage: 'Chặng 4: Đệ quy, Quy hoạch động & Đồ thị',
    week: 'Đồ thị cơ bản — BFS & DFS',
    level: 'Nâng cao — Chinh phục Bài 3 & Chuyên Tin',
    hcmWeight: 'Cầu nối từ HSG THCS lên tuyển sinh 10 Chuyên Tin',
    title: 'Đồ thị cơ bản: Loang BFS tìm đường đi ngắn nhất trên Mê cung Lưới 2D',
    shortDesc:
      'Làm chủ kỹ thuật Loang 4 hướng bằng Hàng đợi `queue` để tìm số bước ngắn nhất trên lưới mê cung và đếm vùng liên thông (kèm Mô phỏng 3D Sóng Loang BFS)!',
    visualizerKey: null,
    sim3dKey: 'bfs3d',
    whyLearn:
      'Dạng bài mê cung lưới 2D (tìm đường ngắn nhất từ S đến E né tường `#`, hoặc đếm số hòn đảo / vùng liên thông) xuất hiện rất thường xuyên trong đề HSG THCS nâng cao và đề thi tuyển sinh lớp 10 Chuyên Tin TP.HCM!',
    coreConcepts: [
      {
        heading: '1. Kỹ thuật mảng hướng `dr[4]`, `dc[4]` và Hàng đợi `queue<pair<int, int>>`',
        body: 'Từ ô `(r, c)`, 4 ô kề cạnh (Lên, Xuống, Trái, Phải) được sinh cực gọn bằng hai mảng hướng:',
        points: [
          '`int dr[4] = {-1, 1, 0, 0};` và `int dc[4] = {0, 0, -1, 1};`',
          'Mảng khoảng cách `dist[r][c]` khởi tạo toàn bộ là `-1` (nghĩa là chưa thăm). Đặt `dist[sr][sc] = 0` và `q.push({sr, sc})`.',
          'Chừng nào `!q.empty()`: lấy `(r, c) = q.front(); q.pop();`, duyệt 4 hướng `(nr, nc)` — nếu nằm trong bảng, không phải tường `#`, và `dist[nr][nc] == -1`, thì gán `dist[nr][nc] = dist[r][c] + 1` và `q.push({nr, nc})`!',
          'Mỗi ô đi vào `queue` tối đa ĐÚNG 1 LẦN -> Độ phức tạp chỉ O(N × M)!',
        ],
      },
      {
        heading: '2. Khi nào dùng BFS vs. DFS trên lưới / đồ thị?',
        table: {
          headers: ['Yêu cầu bài toán', 'Chọn thuật toán', 'Lý do'],
          rows: [
            ['Tìm số bước ÍT NHẤT (đường ngắn nhất) trên lưới không trọng số', 'BFS (dùng queue)', 'Loang theo từng tầng khoảng cách d = 0, 1, 2... nên gặp đích là ngắn nhất ngay!'],
            ['Đếm số vùng liên thông (số hòn đảo), kiểm tra có đường đi hay không', 'BFS hoặc DFS đều được', 'Khuyên dùng BFS trên lưới lớn (N×M = 10⁶) để không bị tràn Stack đệ quy!'],
          ],
        },
      },
    ],
    templateCode: `#include <bits/stdc++.h>
using namespace std;

int main() {
    ios_base::sync_with_stdio(false);
    cin.tie(NULL);
    freopen("LOANGBFS.INP", "r", stdin);
    freopen("LOANGBFS.OUT", "w", stdout);

    int n, m;
    cin >> n >> m;
    vector<string> g(n);
    int sr = 0, sc = 0, er = 0, ec = 0;
    for (int i = 0; i < n; ++i) {
        cin >> g[i];
        for (int j = 0; j < m; ++j) {
            if (g[i][j] == 'S') { sr = i; sc = j; }
            if (g[i][j] == 'E') { er = i; ec = j; }
        }
    }

    vector<vector<int>> dist(n, vector<int>(m, -1));
    queue<pair<int, int>> q;
    dist[sr][sc] = 0;
    q.push({sr, sc});

    int dr[4] = {-1, 1, 0, 0};
    int dc[4] = {0, 0, -1, 1};

    while (!q.empty()) {
        pair<int, int> cur = q.front();
        q.pop();
        int r = cur.first, c = cur.second;
        for (int k = 0; k < 4; ++k) {
            int nr = r + dr[k], nc = c + dc[k];
            if (nr >= 0 && nr < n && nc >= 0 && nc < m && g[nr][nc] != '#' && dist[nr][nc] == -1) {
                dist[nr][nc] = dist[r][c] + 1;
                q.push({nr, nc});
            }
        }
    }
    cout << dist[er][ec] << "\\n";
    return 0;
}`,
    pitfalls: [
      'Đánh dấu đã thăm SAU KHI lấy ra khỏi `queue` thay vì NGAY LÚC đẩy vào `queue` -> một ô bị đẩy vào `queue` nhiều lần gây TLE/MLE nặng!',
      'Kiểm tra `g[nr][nc] != \'#\'` TRƯỚC khi kiểm tra biên `nr >= 0 && nr < n && nc >= 0 && nc < m` -> truy cập ngoài mảng gây RTE!',
      'Dùng DFS đệ quy trên lưới `1000 × 1000` -> sâu tới 1 triệu tầng gây tràn Stack (RTE)! Luôn dùng BFS `queue` trên lưới lớn.',
    ],
    clues: [
      { clue: 'Bản đồ lưới N×M gồm ô đi được `.` và tường `#`, hỏi số bước ít nhất từ S đến E', action: 'Loang BFS 4 hướng bằng `queue<pair<int,int>>` — O(N × M)!' },
      { clue: 'Đếm số hòn đảo / số vùng liên thông các ô giống nhau kề cạnh', action: 'Duyệt từng ô chưa thăm, loang BFS đánh dấu hết cả vùng rồi tăng `ans++`.' },
    ],
    relatedProblems: ['LOANGBFS', 'DUONGDI'],
    quiz: [
      {
        q: 'Thời điểm ĐÚNG để đánh dấu ô `(nr, nc)` đã thăm (`dist[nr][nc] = dist[r][c] + 1`) trong thuật toán BFS là khi nào?',
        options: [
          'NGAY TRƯỚC khi đẩy `(nr, nc)` vào `queue`',
          'Sau khi `pop()` nó ra khỏi `queue`',
          'Sau khi kết thúc vòng lặp `while`',
          'Không cần đánh dấu đã thăm',
        ],
        answer: 0,
        explain: 'Phải đánh dấu ngay lúc đẩy vào `queue` để các ô hàng xóm khác không đẩy trùng `(nr, nc)` vào hàng đợi lần nữa!',
      },
      {
        q: 'Trên lưới không trọng số, thuật toán nào luôn đảm bảo tìm được đường đi ÍT BƯỚC NHẤT từ S tới E?',
        options: ['DFS (Tìm kiếm theo chiều sâu)', 'BFS (Tìm kiếm theo chiều rộng dùng Queue)', 'Sắp xếp mảng', 'Quay lui không cắt nhánh'],
        answer: 1,
        explain: 'BFS loang đồng đều từng vòng khoảng cách d = 0, 1, 2, ... nên lần đầu chạm E luôn là số bước tối thiểu!',
      },
      {
        q: 'Độ phức tạp thời gian của thuật toán BFS trên bảng lưới kích thước N × M là:',
        options: ['O(N × M)', 'O((N × M)²)', 'O(2^(N+M))', 'O(N + M)'],
        answer: 0,
        explain: 'Mỗi ô vào queue tối đa 1 lần và xét đúng 4 ô kề -> tổng số thao tác tỉ lệ thuận với `4 × N × M = O(N × M)`.',
      },
    ],
  },
];
