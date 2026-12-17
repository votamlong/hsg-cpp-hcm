// 14 Chuyên đề C++ HSG THCS TP.HCM (4 Chặng F8-style từ Cơ bản đến Giải Ba/Nhì & Chuyên Tin)
// Bám sát lộ trình Google Drive @ 1. HSG 2627: Tuần 1-3, Buổi 3-6, CTDL (ds_01..14) & Đề HSG TP.HCM
import { EXTRA_LESSONS } from './lessonsExtra';

const BASE_LESSONS = [
  {
    id: 'L1',
    stage: 'Chặng 1: Nền tảng C++ & Số học',
    week: 'Tuần 1 — Nền tảng',
    level: 'Cơ bản',
    hcmWeight: 'Bắt buộc 100% mọi đề thi',
    title: 'Nền tảng C++, Chuẩn Themis (freopen), Kiểu dữ liệu & Quy tắc 10⁸',
    shortDesc:
      'Viết khung code chuẩn Themis không mất điểm oan, chọn đúng int / long long để không tràn số và ước lượng độ phức tạp Big-O.',
    visualizerKey: 'bigo',
    whyLearn:
      'Hơn 50% học sinh mới đi thi HSG TP.HCM bị mất 3–6 điểm không phải vì không biết làm, mà vì: (1) quên đọc/ghi file .INP/.OUT theo Themis -> 0 điểm toàn bài, (2) dùng int khi kết quả vượt 2×10⁹ -> WA toàn bộ Subtask lớn, hoặc (3) dùng 2 vòng for lồng nhau với N = 10⁵ -> TLE.',
    coreConcepts: [
      {
        heading: '1. Khung code chuẩn phòng thi HSG TP.HCM (Themis)',
        body: 'Phần mềm Themis chấm bài bằng cách đặt dữ liệu vào file TENBAI.INP và đọc kết quả từ file TENBAI.OUT. Đồng thời, dùng ios_base::sync_with_stdio(false); cin.tie(NULL); giúp đọc/ghi 10⁶ số nhanh gấp 5 lần.',
        points: [
          'Luôn kiểm tra tên file đề yêu cầu viết HOA hay thường (ví dụ TONGSO.INP / TONGSO.OUT).',
          'Khi làm trên máy chấm web này: hệ thống hỗ trợ CẢ freopen lẫn cin/cout, nhưng khi đi thi thật BẮT BUỘC phải có freopen!',
          'Dùng "\\n" thay vì endl để không bị chậm (endl ép xả bộ đệm liên tục gây TLE).',
        ],
      },
      {
        heading: '2. Bảng chọn Kiểu dữ liệu — Khi nào dùng int, long long, string?',
        table: {
          headers: ['Kiểu dữ liệu', 'Giới hạn an toàn', 'Khi nào BẮT BUỘC dùng?', 'Bẫy hay gặp'],
          rows: [
            ['int', '-2×10⁹ đến 2×10⁹ (~9 chữ số)', 'Chỉ số vòng lặp i, N ≤ 10⁶, giá trị nhỏ', 'a * b với a, b = 10⁵ -> 10¹⁰ TRÀN INT!'],
            ['long long', '-9×10¹⁸ đến 9×10¹⁸ (~18 chữ số)', 'Tổng dãy (N×a_i), tích, A,B ≤ 10¹², đếm cặp N(N-1)/2', 'Viết int a,b; long long s = a*b; vẫn tràn! Phải viết 1LL*a*b'],
            ['double', 'Số thực ~15 chữ số thập phân', 'Trung bình cộng, hình học, căn bậc hai', 'Sai số dấu phẩy động; nên nhân chéo bằng long long nếu so sánh phân số'],
            ['string', 'Tới vài triệu chữ số', 'Số nguyên có > 18 chữ số (ví dụ 10¹⁰⁰ hoặc 10⁵ chữ số)', 'Không cộng trừ trực tiếp được như số nguyên'],
          ],
        },
      },
      {
        heading: '3. Quy tắc vàng "1 giây ≈ 10⁸ phép toán" (Độ phức tạp Big-O)',
        body: 'Trước khi gõ dòng code đầu tiên, hãy nhìn giới hạn N ở cuối đề bài để biết thuật toán mình nghĩ ra có chạy kịp 1.00 giây hay bị TLE:',
        table: {
          headers: ['Giới hạn N trong đề', 'Độ phức tạp chạy kịp 1s', 'Thuật toán / Kỹ thuật gợi ý'],
          rows: [
            ['N ≤ 20', 'O(2ⁿ) hoặc O(N!)', 'Quay lui (Backtracking), duyệt nhị phân ăn Subtask nhỏ'],
            ['N ≤ 1000 – 3000', 'O(N²)', '2 vòng for lồng nhau, quy hoạch động 2 chiều cơ bản'],
            ['N ≤ 10⁵ – 5×10⁵', 'O(N log N) hoặc O(N)', 'Sort, Binary Search, Prefix Sum, Two Pointers, Map/Set, Greedy'],
            ['N ≤ 10⁶ – 10⁷', 'O(N) hoặc O(N log log N)', 'Duyệt 1 vòng for, Mảng đánh dấu, Sàng Eratosthenes'],
            ['N ≤ 10¹² – 10¹⁸', 'O(√N), O(log N) hoặc O(1)', 'Công thức toán học, Euclid GCD, Tìm kiếm nhị phân trên đáp án'],
          ],
        },
      },
    ],
    templateCode: `#include <bits/stdc++.h>
using namespace std;

int main() {
    // 1. Tăng tốc nhập xuất (bắt buộc khi N >= 10^5)
    ios_base::sync_with_stdio(false);
    cin.tie(NULL);

    // 2. Mở file theo chuẩn Themis HSG TP.HCM
    freopen("TONGCHIA.INP", "r", stdin);
    freopen("TONGCHIA.OUT", "w", stdout);

    long long a, b, k; // Dùng long long vì a, b có thể tới 10^12
    cin >> a >> b >> k;

    // Công thức O(1): đếm số bội của k từ 1..x là x / k
    long long r = b / k;
    long long l = (a - 1) / k;
    long long cnt = r - l;
    // Lưu ý tránh tràn khi nhân: tổng cấp số cộng
    long long sum = k * (l + 1 + r) * cnt / 2;

    cout << sum << "\\n";
    return 0;
}`,
    pitfalls: [
      'Quên đổi tên file trong freopen khi copy code từ bài này sang bài khác -> Themis chấm 0 điểm!',
      'Dùng `int` để tính tổng 10⁵ số có giá trị 10⁹ -> tổng tối đa là 10¹⁴ > 2×10⁹ -> ra số âm vô lý (tràn số)!',
      'Khai báo mảng lớn `int a[1000000]` BÊN TRONG `int main()` -> bị RTE tràn Stack! Mảng lớn ≥ 10⁵ hãy khai báo TOÀN CỤC (bên ngoài main) hoặc dùng `vector`.',
      'Quên dùng `1LL * a * b` khi nhân hai biến `int` với nhau dù kết quả gán vào `long long`.',
    ],
    clues: [
      { clue: 'N ≤ 10¹² hoặc 10¹⁸', action: 'Dùng kiểu long long và tuyệt đối KHÔNG chạy vòng for tới N -> nghĩ công thức O(1) hoặc O(log N).' },
      { clue: 'Kết quả là tổng hoặc tích hoặc số cặp N(N-1)/2 với N ≤ 10⁵', action: 'Biến kết quả BẮT BUỘC là long long (vì 10⁵ × 10⁵ / 2 = 5×10⁹ > 2×10⁹).' },
      { clue: 'Số nguyên đầu vào có tối đa 1000 chữ số', action: 'Không thể dùng long long -> đọc bằng kiểu string!' },
    ],
    relatedProblems: ['TONGCHIA', 'SOLON'],
    quiz: [
      {
        q: 'Đề bài cho N ≤ 10⁵ số nguyên dương, mỗi số a_i ≤ 10⁹ và yêu cầu tính tổng cả dãy. Biến `sum` nên dùng kiểu nào?',
        options: ['int là đủ vì mỗi số ≤ 10⁹', 'long long vì tổng có thể tới 10¹⁴ > 2×10⁹', 'float vì số rất lớn', 'short cho tiết kiệm bộ nhớ'],
        answer: 1,
        explain: 'Tổng tối đa là 10⁵ × 10⁹ = 10¹⁴. Kiểu int chỉ chứa tối đa ~2.1×10⁹ nên sẽ bị tràn số ra số âm. Bắt buộc dùng long long (chứa tới 9×10¹⁸).',
      },
      {
        q: 'Với giới hạn N ≤ 10⁵ và thời gian 1 giây, thuật toán nào chắc chắn bị TLE (quá thời gian)?',
        options: ['O(N)', 'O(N log N)', 'O(N²)', 'O(log N)'],
        answer: 2,
        explain: 'Với N = 10⁵, O(N²) thực hiện khoảng 10¹⁰ phép toán, gấp 100 lần giới hạn 10⁸ phép toán/giây nên chắc chắn TLE!',
      },
      {
        q: 'Để tránh bị RTE tràn bộ nhớ Stack khi cần mảng 1 triệu phần tử `long long`, ta nên khai báo ở đâu?',
        options: ['Bên trong hàm main()', 'Bên ngoài hàm main() (biến toàn cục) hoặc dùng vector', 'Bên trong vòng lặp for', 'Không khai báo được mảng 1 triệu phần tử'],
        answer: 1,
        explain: 'Bộ nhớ Stack trong hàm main thường nhỏ (vài MB). Khai báo mảng toàn cục hoặc dùng std::vector sẽ cấp phát trên vùng nhớ lớn hơn rất nhiều.',
      },
    ],
  },
  {
    id: 'L2',
    stage: 'Chặng 1: Nền tảng C++ & Số học',
    week: 'Tuần 2 — Lý thuyết số',
    level: 'Cơ bản → Trung bình',
    hcmWeight: 'Xuất hiện ~80% ở Bài 1 TP.HCM',
    title: 'Số nguyên tố, Sàng Eratosthenes, ƯCLN/BCNN Euclid & Đồng dư',
    shortDesc:
      'Làm chủ toàn bộ vũ khí số học của Bài 1 HSG TP.HCM: kiểm tra nguyên tố O(√N), Sàng Eratosthenes O(N log log N), Euclid và đồng dư 10⁹+7.',
    visualizerKey: 'sieve',
    whyLearn:
      'Bài 1 trong đề HSG Tin học THCS TP.HCM (6–7 điểm) cực kỳ hay hỏi về số nguyên tố, ước số, bội chung nhỏ nhất, số chính phương hoặc đếm số nguyên tố trong nhiều đoạn [L, R]. Ăn trọn Bài 1 là em đã nắm chắc 50% chặng đường tới Giải Ba!',
    coreConcepts: [
      {
        heading: '1. Kiểm tra 1 số nguyên tố vs. Kiểm tra NHIỀU số nguyên tố',
        table: {
          headers: ['Tình huống đề bài', 'Cách làm tối ưu', 'Độ phức tạp'],
          rows: [
            ['Kiểm tra 1 hoặc vài số n ≤ 10¹²', 'Duyệt i từ 2 đến √n (điều kiện `i * i <= n` bằng long long)', 'O(√n)'],
            ['Kiểm tra Q ≤ 10⁵ số hoặc đếm SNT trong [1..10⁶]', 'Sàng nguyên tố Eratosthenes 1 lần duy nhất!', 'O(N log log N) + O(1)/truy vấn'],
            ['Đếm ước / Tính tổng ước của n ≤ 10¹²', 'Duyệt i đến √n: nếu n%i==0 thì có cặp ước (i, n/i); nhớ kiểm tra i != n/i', 'O(√n)'],
          ],
        },
      },
      {
        heading: '2. Thuật toán Euclid tìm ƯCLN (GCD) & BCNN (LCM)',
        body: 'Tính chất: gcd(a, b) = gcd(b, a % b) cho tới khi b == 0. Trong Dev-C++ / Themis (GCC), em có sẵn hàm `__gcd(a, b)` trong `<bits/stdc++.h>` (và `std::gcd(a, b)` ở C++17).',
        points: [
          'Công thức BCNN an toàn KHÔNG BỊ TRÀN SỐ: `lcm(a, b) = (a / gcd(a, b)) * b` — nhớ CHIA TRƯỚC rồi mới NHÂN!',
          'Số chính phương: số nguyên dương x là số chính phương khi `long long r = sqrtl(x);` thỏa `r * r == x`.',
          'Đồng dư thức (khi đề hỏi "chia lấy dư cho 10⁹ + 7"): `(a + b) % M = ((a % M) + (b % M)) % M`, `(a * b) % M = ((a % M) * (b % M)) % M`, phép trừ phải cộng thêm M: `((a - b) % M + M) % M`.',
        ],
      },
    ],
    templateCode: `#include <bits/stdc++.h>
using namespace std;

const int MAXN = 1000000;
bool isPrime[MAXN + 5];
int prefPrime[MAXN + 5]; // prefPrime[i] = số lượng SNT từ 1 đến i

void sangEratosthenes() {
    fill(isPrime, isPrime + MAXN + 1, true);
    isPrime[0] = isPrime[1] = false;
    for (int i = 2; 1LL * i * i <= MAXN; ++i) {
        if (isPrime[i]) {
            for (int j = i * i; j <= MAXN; j += i) {
                isPrime[j] = false;
            }
        }
    }
    for (int i = 1; i <= MAXN; ++i) {
        prefPrime[i] = prefPrime[i - 1] + (isPrime[i] ? 1 : 0);
    }
}

int main() {
    ios_base::sync_with_stdio(false);
    cin.tie(NULL);
    freopen("SNTDOAN.INP", "r", stdin);
    freopen("SNTDOAN.OUT", "w", stdout);

    sangEratosthenes();
    int q;
    cin >> q;
    while (q--) {
        int l, r;
        cin >> l >> r;
        if (l < 1) l = 1;
        cout << prefPrime[r] - prefPrime[l - 1] << "\\n";
    }
    return 0;
}`,
    pitfalls: [
      'Coi 1 là số nguyên tố! Nhớ: 0 và 1 KHÔNG PHẢI số nguyên tố.',
      'Tính BCNN bằng `a * b / gcd(a, b)` -> `a * b` bị tràn `long long` trước khi chia! Phải viết `a / gcd(a, b) * b`.',
      'Trong vòng lặp đếm ước `for (i = 1; i*i <= n; i++)`, khi `n` là số chính phương (vd n = 9, i = 3) thì `i` và `n/i` trùng nhau -> bị đếm ước 3 hai lần!',
      'Dùng `i <= sqrt(n)` nhiều lần có thể bị sai số thực với `n ~ 10¹²`; nên dùng `i * i <= n` với `long long i`.',
    ],
    clues: [
      { clue: 'Q ≤ 10⁵ truy vấn hỏi số nguyên tố trong [L, R] với R ≤ 10⁶', action: 'Sàng Eratosthenes + Mảng cộng dồn `prefPrime` -> mỗi truy vấn trả lời trong O(1)!' },
      { clue: 'Rút gọn phân số, chia đều thành nhiều nhóm nhất, hai sự kiện lặp lại trùng nhau', action: 'Nghĩ ngay tới ƯCLN (`gcd`) và BCNN (`lcm`).' },
      { clue: 'Đề ghi "in ra kết quả chia lấy dư cho 10⁹ + 7"', action: 'Áp dụng phép `% MOD` ở MỖI BƯỚC cộng/nhân, KHÔNG đợi cuối cùng mới `% MOD`!' },
    ],
    relatedProblems: ['SNTDOAN', 'UOCCHUNG'],
    quiz: [
      {
        q: 'Đề bài có Q = 10⁵ truy vấn, mỗi truy vấn hỏi có bao nhiêu số nguyên tố trong đoạn [L, R] (R ≤ 10⁶). Cách nào chạy nhanh nhất và không bị TLE?',
        options: [
          'Với mỗi truy vấn, duyệt từ L đến R rồi kiểm tra nguyên tố O(√x)',
          'Sàng Eratosthenes tới 10⁶, tạo mảng cộng dồn số lượng SNT, mỗi truy vấn đáp án là pref[R] - pref[L-1]',
          'Duyệt từ 2 tới x-1 để kiểm tra nguyên tố',
          'Dùng hàm đệ quy kiểm tra từng số',
        ],
        answer: 1,
        explain: 'Sàng + Prefix Sum chỉ mất O(N log log N) khởi tạo 1 lần rồi trả lời 10⁵ truy vấn trong O(1) mỗi truy vấn (~0.02 giây!).',
      },
      {
        q: 'Cách viết công thức BCNN của hai số nguyên dương a, b (≤ 10⁹) nào AN TOÀN NHẤT tránh tràn số?',
        options: ['(a * b) / gcd(a, b)', '(a / gcd(a, b)) * b', 'a % b', 'gcd(a, b) * a * b'],
        answer: 1,
        explain: 'Chia `a / gcd(a, b)` trước giúp giá trị trung gian nhỏ đi trước khi nhân với `b` (nhớ dùng kiểu `long long`).',
      },
      {
        q: 'Khi đếm số ước của số 36 bằng vòng lặp `i` từ 1 đến √36 = 6, tại `i = 6` ta cộng thêm bao nhiêu ước?',
        options: ['Cộng thêm 2 ước', 'Cộng thêm 1 ước (vì i == n / i)', 'Cộng thêm 0 ước', 'Cộng thêm 6 ước'],
        answer: 1,
        explain: 'Với i = 6, n / i cũng bằng 6 nên chỉ có 1 ước duy nhất là 6. Nếu cộng 2 sẽ đếm trùng!',
      },
    ],
  },
  {
    id: 'L3',
    stage: 'Chặng 2: Mảng, Xâu & Kỹ thuật Tối ưu',
    week: 'Tuần 3 — Mảng & Sắp xếp',
    level: 'Cơ bản → Trung bình',
    hcmWeight: 'Nền tảng cho 70% Bài 1 & Bài 2',
    title: 'Mảng 1D/2D, Vector, Struct, Sort tùy chỉnh & Mảng đánh dấu',
    shortDesc:
      'Làm chủ kỹ thuật sắp xếp O(N log N) với comparator tùy chỉnh và phân biệt rạch ròi khi nào dùng Mảng đánh dấu vs. std::map.',
    visualizerKey: null,
    sim3dKey: 'sort3d',
    whyLearn:
      'Sắp xếp (`std::sort`) và đếm tần số là hai thao tác "xương sống" của gần như mọi bài mảng trong đề HSG THCS. Đặc biệt, biết chọn đúng giữa mảng đánh dấu (`cnt[x]`) và `map<long long, int>` giúp em không bao giờ bị lỗi RTE/MLE khi giá trị phần tử lên tới 10⁹.',
    coreConcepts: [
      {
        heading: '1. Khi nào dùng Mảng đánh dấu `cnt[x]` vs. `map` / `sort`?',
        table: {
          headers: ['Giá trị phần tử a[i]', 'Cấu trúc đếm tần số tối ưu', 'Lý do'],
          rows: [
            ['0 ≤ a[i] ≤ 10⁶ (hoặc 10⁷)', 'Mảng đánh dấu `int cnt[1000005]`', 'Truy cập O(1), cực nhanh, bộ nhớ ~4MB'],
            ['-10⁶ ≤ a[i] ≤ 10⁶ (có số âm)', 'Dịch chỉ số: `cnt[a[i] + 1000000]` hoặc dùng `map`', 'Chỉ số mảng C++ KHÔNG ĐƯỢC âm!'],
            ['|a[i]| ≤ 10⁹ hoặc 10¹⁸', 'Dùng `map<long long, int>` hoặc `sort` rồi đếm nhóm liên tiếp', 'Không thể khai báo mảng 10⁹ phần tử (4GB -> MLE ngay lập tức!)'],
          ],
        },
      },
      {
        heading: '2. Sắp xếp `std::sort` và `struct` + Hàm so sánh (Comparator)',
        body: 'Hàm `sort(a.begin(), a.end())` của C++ chạy trong O(N log N), sắp xếp 10⁵ phần tử chỉ mất ~0.015 giây!',
        points: [
          'Sắp xếp giảm dần: `sort(a.begin(), a.end(), greater<long long>());`',
          'Sắp xếp nhiều tiêu chí (ví dụ điểm giảm dần, nếu điểm bằng nhau thì mã số tăng dần): dùng `struct` và viết hàm `bool cmp(const Item &x, const Item &y)`.',
          'QUY TẮC BẮT BUỘC của hàm `cmp`: luôn dùng `<` hoặc `>`, TUYỆT ĐỐI KHÔNG dùng `<=` hay `>=` (sẽ gây lỗi RTE crash chương trình!).',
        ],
      },
    ],
    templateCode: `#include <bits/stdc++.h>
using namespace std;

int main() {
    ios_base::sync_with_stdio(false);
    cin.tie(NULL);
    freopen("TANSO.INP", "r", stdin);
    freopen("TANSO.OUT", "w", stdout);

    int n;
    cin >> n;
    // Vì |a[i]| <= 10^9 nên KHÔNG dùng mảng đánh dấu cnt[a[i]] -> dùng map!
    map<long long, int> freq;
    for (int i = 0; i < n; ++i) {
        long long x;
        cin >> x;
        freq[x]++;
    }

    long long bestVal = 0;
    int bestCnt = -1;
    // map tự động duyệt theo key tăng dần -> nếu hòa tần số sẽ lấy giá trị nhỏ hơn!
    for (auto &kv : freq) {
        if (kv.second > bestCnt) {
            bestCnt = kv.second;
            bestVal = kv.first;
        }
    }
    cout << bestVal << " " << bestCnt << "\\n";
    return 0;
}`,
    pitfalls: [
      'Thấy bài đếm tần số liền khai báo `int cnt[1000000005]` -> Tràn RAM (MLE) ngay lập tức!',
      'Dùng `cnt[a[i]]` khi `a[i]` có thể mang giá trị âm -> Truy cập ngoài mảng (RTE)!',
      'Viết `return x.score >= y.score;` trong hàm `cmp` của `sort` -> Vi phạm strict weak ordering, dễ bị RTE khi có nhiều phần tử bằng nhau!',
    ],
    clues: [
      { clue: 'Đếm số lần xuất hiện / tìm phần tử xuất hiện nhiều nhất với |a_i| ≤ 10⁹', action: 'Dùng `map<long long, int>` hoặc `sort` mảng rồi đếm các đoạn phần tử giống nhau liên tiếp.' },
      { clue: 'Xếp hạng học sinh theo nhiều tiêu chí / gộp dữ liệu gắn liền (giá trị + vị trí)', action: 'Tạo `struct` hoặc `pair<long long, int>` rồi `sort` với comparator.' },
    ],
    relatedProblems: ['TANSO', 'XEPPHONG'],
    quiz: [
      {
        q: 'Đề bài cho N ≤ 10⁵ số nguyên thỏa -10⁹ ≤ a[i] ≤ 10⁹ và yêu cầu tìm số xuất hiện nhiều nhất. Vì sao KHÔNG thể dùng mảng đánh dấu `cnt[a[i]]`?',
        options: [
          'Vì C++ không cho phép đếm bằng mảng',
          'Vì chỉ số mảng không được âm và kích thước 10⁹ vượt quá giới hạn bộ nhớ (MLE)',
          'Vì N quá nhỏ',
          'Vì mảng đánh dấu chậm hơn O(N²)',
        ],
        answer: 1,
        explain: 'Mảng đánh dấu chỉ dùng được khi miền giá trị nhỏ (0 ≤ a[i] ≤ 10⁶). Với |a[i]| ≤ 10⁹ ta dùng `map<long long, int>` hoặc `sort` O(N log N).',
      },
      {
        q: 'Hàm so sánh nào sau đây là ĐÚNG và AN TOÀN cho `std::sort` để sắp xếp giảm dần theo `diem`, nếu hòa thì tăng dần theo `id`?',
        options: [
          'if (a.diem != b.diem) return a.diem > b.diem; return a.id < b.id;',
          'if (a.diem != b.diem) return a.diem >= b.diem; return a.id <= b.id;',
          'return a.diem >= b.diem;',
          'return a.id == b.id;',
        ],
        answer: 0,
        explain: 'Comparator trong std::sort bắt buộc phải trả về false khi hai phần tử bằng nhau, do đó chỉ dùng `>` và `<`, không bao giờ dùng `>=` hay `<=`.',
      },
      {
        q: 'Khi duyệt `for (auto &[val, cnt] : freq)` trên một `std::map<long long, int>`, các phần tử `val` được duyệt theo thứ tự nào?',
        options: ['Ngẫu nhiên', 'Theo thứ tự nhập vào', 'Tăng dần theo khóa `val`', 'Giảm dần theo `cnt`'],
        answer: 2,
        explain: 'std::map tự động lưu trữ theo cây cân bằng tăng dần theo khóa (key), cực tiện khi đề yêu cầu "nếu có nhiều số cùng tần số lớn nhất, in số nhỏ nhất"!',
      },
    ],
  },
  {
    id: 'L4',
    stage: 'Chặng 2: Mảng, Xâu & Kỹ thuật Tối ưu',
    week: 'Tuần 3–4 — Xâu ký tự',
    level: 'Cơ bản → Trung bình',
    hcmWeight: 'Rất hay ra ở Bài 1 hoặc Bài 2 TP.HCM',
    title: 'Xâu ký tự (string), getline, Chuẩn hóa, Palindrome & Số cực lớn',
    shortDesc:
      'Xử lý chuỗi an toàn không bị trôi lệnh getline, chuẩn hóa xâu, kiểm tra đối xứng (Palindrome) và xử lý số nguyên hàng trăm nghìn chữ số.',
    visualizerKey: null,
    whyLearn:
      'Đề HSG TP.HCM rất thích ra bài xử lý mật khẩu, trích lọc số từ xâu, đếm từ, xâu đối xứng (Palindrome) hoặc số nguyên cực lớn (> 10¹⁸). Nắm vững các thao tác `string` và bẫy `getline` giúp em giải gọn gàng trong 10 phút!',
    coreConcepts: [
      {
        heading: '1. Những hàm `string` quan trọng nhất trong phòng thi',
        table: {
          headers: ['Thao tác', 'Cú pháp C++', 'Lưu ý quan trọng'],
          rows: [
            ['Đọc cả dòng có dấu cách', 'getline(cin, s);', 'Nếu trước đó có `cin >> n`, BẮT BUỘC dùng `cin.ignore()` (hoặc `getline(cin >> ws, s)`)!'],
            ['Kiểm tra chữ cái / chữ số', 'isalpha(c), isdigit(c), isalnum(c)', 'Chuyển hoa/thường: `tolower(c)`, `toupper(c)`'],
            ['Đổi chữ số ký tự sang số', "int d = c - '0';", 'Đổi ngược lại: `char c = d + \'0\';`'],
            ['Cắt xâu con & Tìm kiếm', 's.substr(pos, len), s.find(t)', 'Nếu không tìm thấy, `s.find(t) == string::npos`'],
            ['Đảo ngược xâu', 'reverse(s.begin(), s.end());', 'Rất nhanh để kiểm tra Palindrome hoặc cộng số lớn'],
          ],
        },
      },
      {
        heading: '2. Xử lý số cực lớn bằng `string` (vượt giới hạn long long)',
        body: 'Khi đề cho một số nguyên N có tới 10⁵ chữ số (ví dụ N ≤ 10¹⁰⁰⁰⁰⁰), ta KHÔNG ĐỌC vào `long long` mà đọc vào `string s`.',
        points: [
          'Tổng các chữ số: duyệt từng ký tự `c` trong `s` và cộng `c - \'0\'`.',
          'Kiểm tra chia hết cho 2, 5: nhìn chữ số cuối `s.back() - \'0\'`.',
          'Kiểm tra chia hết cho 3, 9: kiểm tra tổng các chữ số có chia hết cho 3, 9 không.',
          'Tính `s % M` với số lớn `s` và số nhỏ `M`: duyệt từ trái sang phải `rem = (rem * 10 + (c - \'0\')) % M`!',
        ],
      },
    ],
    templateCode: `#include <bits/stdc++.h>
using namespace std;

bool isPalindrome(const string &s) {
    string clean;
    for (char c : s) {
        if (isalnum((unsigned char)c)) {
            clean.push_back((char)tolower((unsigned char)c));
        }
    }
    int l = 0, r = (int)clean.size() - 1;
    while (l < r) {
        if (clean[l] != clean[r]) return false;
        l++; r--;
    }
    return !clean.empty();
}

int main() {
    ios_base::sync_with_stdio(false);
    cin.tie(NULL);
    freopen("DOIXUNG.INP", "r", stdin);
    freopen("DOIXUNG.OUT", "w", stdout);

    int n;
    cin >> n;
    string dummy;
    getline(cin, dummy); // Nuốt hết phần xuống dòng thừa (an toàn cả \\r\\n Windows!)

    int ans = 0;
    for (int i = 0; i < n; ++i) {
        string line;
        getline(cin, line);
        if (isPalindrome(line)) ans++;
    }
    cout << ans << "\\n";
    return 0;
}`,
    pitfalls: [
      'Dùng `cin >> n;` rồi ngay sau đó gọi `getline(cin, s);` -> `s` bị rỗng vì nuốt phải ký tự xuống dòng `\\n`!',
      'File test tạo trên Windows có ký tự `\\r` ở cuối dòng -> khi đọc `getline`, đôi khi `s.back() == \'\\r\'` làm sai độ dài! Nên kiểm tra `if (!s.empty() && s.back() == \'\\r\') s.pop_back();`',
      'Nối xâu bằng `s = s + c;` trong vòng lặp 10⁵ lần -> tốn O(N²) và bị TLE! Phải dùng `s.push_back(c)` hoặc `s += c` (chỉ O(1) trung bình!).',
    ],
    clues: [
      { clue: 'Dữ liệu đầu vào gồm nhiều dòng có chứa khoảng trắng', action: 'Dùng `getline(cin, s)` và nhớ xử lý xuống dòng sau `cin >> n`.' },
      { clue: 'Số nguyên N có tối đa 10⁵ chữ số (hoặc N ≤ 10¹⁰⁰⁰)', action: 'Dùng `string`, duyệt từng chữ số `c - \'0\'` thay vì `long long`.' },
      { clue: 'Xâu đối xứng / đọc xuôi ngược như nhau', action: 'Kỹ thuật hai đầu `l = 0, r = len - 1` so sánh `s[l] == s[r]`.' },
    ],
    relatedProblems: ['DOIXUNG', 'SOLON'],
    quiz: [
      {
        q: 'Đoạn code `int n; cin >> n; string s; getline(cin, s);` thường gây lỗi gì?',
        options: [
          'Lỗi biên dịch CE',
          'Biến `s` bị rỗng vì `getline` đọc ngay ký tự xuống dòng còn sót lại sau `cin >> n`',
          'Chương trình chạy mãi không dừng',
          'Không có lỗi gì',
        ],
        answer: 1,
        explain: '`cin >> n` dừng lại ngay trước ký tự `\\n`. Khi gọi `getline`, nó gặp ngay `\\n` nên trả về xâu rỗng. Cần bỏ dòng thừa trước bằng `getline(cin, dummy)` hoặc `cin >> ws`.',
      },
      {
        q: 'Để thêm 10⁵ ký tự vào cuối xâu `res`, cách nào nhanh O(N) và không bị TLE?',
        options: ['res = res + c;', 'res.push_back(c); (hoặc res += c;)', 'res = c + res;', 'Tạo mảng mới mỗi lần'],
        answer: 1,
        explain: '`res = res + c` sao chép lại toàn bộ xâu mỗi lần lặp (O(N²)). `res.push_back(c)` hoặc `res += c` thêm trực tiếp vào cuối trong O(1)!',
      },
      {
        q: 'Cho số nguyên X có 50.000 chữ số (đọc vào `string s`). Làm sao tính `X % 7`?',
        options: [
          'Ép kiểu sang long long rồi % 7',
          'Duyệt từ trái sang phải: `rem = (rem * 10 + (c - \'0\')) % 7`',
          'Chỉ lấy chữ số cuối % 7',
          'Không thể tính được',
        ],
        answer: 1,
        explain: 'Theo tính chất đồng dư của hệ thập phân, mỗi lần thêm một chữ số mới `d` vào bên phải số hiện tại, số mới là `rem * 10 + d`, lấy `% 7` ngay lập tức để không bao giờ tràn!',
      },
    ],
  },
  {
    id: 'L5',
    stage: 'Chặng 2: Mảng, Xâu & Kỹ thuật Tối ưu',
    week: 'Buổi 4 — Kỹ thuật Mảng tối ưu',
    level: 'Trung bình',
    hcmWeight: 'Vũ khí số 1 để ăn trọn Bài 2 TP.HCM',
    title: 'Mảng cộng dồn (Prefix Sum) & Mảng hiệu (Difference Array)',
    shortDesc:
      'Biến thuật toán O(N×Q) bị TLE thành O(N + Q) chạy trong 0.01 giây: trả lời 10⁵ truy vấn tổng đoạn [L, R] và cập nhật hàng loạt trên đoạn!',
    visualizerKey: 'prefix',
    whyLearn:
      'Trong đề HSG TP.HCM, hễ thấy có nhiều câu hỏi (Q ≤ 10⁵) hỏi tổng trên đoạn [L, R] hoặc cập nhật tăng/giảm cả một đoạn [L, R], vòng lặp bình thường chắc chắn TLE ở Subtask 2–3. Chỉ với 3 dòng code Mảng cộng dồn / Mảng hiệu, em ăn trọn 100% điểm!',
    coreConcepts: [
      {
        heading: '1. Mảng cộng dồn (Prefix Sum) — Trả lời tổng đoạn [L, R] trong O(1)',
        body: 'Đánh chỉ số mảng từ 1 đến N (để tránh lỗi `L - 1 < 0`). Định nghĩa `P[0] = 0` và `P[i] = P[i - 1] + a[i]` (tổng từ phần tử 1 đến i).',
        points: [
          'Tổng đoạn từ L đến R: `Sum(L, R) = P[R] - P[L - 1]` — chỉ mất ĐÚNG 1 PHÉP TRỪ O(1)!',
          'Luôn dùng `long long` cho mảng `P` vì tổng cộng dồn có thể lên tới N × max(a[i]) = 10¹⁴.',
          'Mở rộng: dùng Prefix Sum để đếm số lượng phần tử thỏa điều kiện (ví dụ số nguyên tố, số chẵn, chữ cái \'A\') trong đoạn [L, R]!',
        ],
      },
      {
        heading: '2. Mảng hiệu (Difference Array) — Tăng cả đoạn [L, R] lên X trong O(1)',
        body: 'Đề cho Q ≤ 10⁵ thao tác: mỗi thao tác cộng thêm giá trị X vào TẤT CẢ phần tử từ vị trí L đến R, rồi sau cùng mới in ra mảng kết quả.',
        points: [
          'Thay vì chạy vòng for từ L đến R (tốn O(N×Q) -> TLE), ta chỉ cập nhật 2 điểm trên mảng hiệu `D`: `D[L] += X;` và `D[R + 1] -= X;`!',
          'Sau khi thực hiện hết Q thao tác, ta cộng dồn lại mảng `D` một lần duy nhất: `D[i] += D[i - 1]` -> nhận được lượng tăng chính xác tại mọi vị trí `i`!',
          'Lưu ý khai báo mảng `D` dư ra ít nhất `N + 2` phần tử để `D[R + 1]` không bị tràn mảng!',
        ],
      },
    ],
    templateCode: `#include <bits/stdc++.h>
using namespace std;

int main() {
    ios_base::sync_with_stdio(false);
    cin.tie(NULL);
    freopen("TONGDOAN.INP", "r", stdin);
    freopen("TONGDOAN.OUT", "w", stdout);

    int n, q;
    cin >> n >> q;
    vector<long long> pref(n + 1, 0); // Đánh chỉ số từ 1..n
    for (int i = 1; i <= n; ++i) {
        long long x;
        cin >> x;
        pref[i] = pref[i - 1] + x;
    }

    while (q--) {
        int l, r;
        cin >> l >> r;
        cout << pref[r] - pref[l - 1] << "\\n";
    }
    return 0;
}`,
    pitfalls: [
      'Đánh chỉ số mảng từ 0 rồi viết `P[r] - P[l - 1]` -> khi `l = 0` sẽ truy cập `P[-1]` (WA/RTE)! Luôn đánh chỉ số từ `1` với `P[0] = 0`!',
      'Dùng `int` cho mảng `pref` hoặc mảng hiệu `D` -> tràn số khi cộng dồn!',
      'Trong Mảng hiệu, quên trừ `D[R + 1] -= X` khiến giá trị `X` lan mãi tới cuối mảng!',
    ],
    clues: [
      { clue: 'Mảng cố định (không thay đổi) + Q ≤ 10⁵ truy vấn tổng / đếm trên đoạn [L, R]', action: 'Dùng Mảng cộng dồn (Prefix Sum): `P[R] - P[L - 1]`.' },
      { clue: 'Q ≤ 10⁵ thao tác cộng X vào đoạn [L, R], sau đó mới in toàn bộ mảng (hoặc tìm max)', action: 'Dùng Mảng hiệu (Difference Array): `D[L] += X; D[R + 1] -= X;` rồi cộng dồn cuối cùng.' },
    ],
    relatedProblems: ['TONGDOAN', 'TANGDOAN', 'SNTDOAN'],
    quiz: [
      {
        q: 'Cho mảng `a` đánh chỉ số từ 1: `a = [_, 3, 5, 2, 7, 4]`. Mảng cộng dồn `P` có `P[2] = 8, P[5] = 21`. Tổng đoạn từ vị trí 3 đến 5 bằng bao nhiêu?',
        options: ['P[5] - P[3] = 11', 'P[5] - P[2] = 13', 'P[5] + P[2] = 29', 'P[4] - P[2] = 9'],
        answer: 1,
        explain: 'Tổng đoạn [L, R] = [3, 5] là `P[R] - P[L - 1] = P[5] - P[2] = 21 - 8 = 13` (kiểm tra: 2 + 7 + 4 = 13!).',
      },
      {
        q: 'Để cộng thêm 5 vào tất cả phần tử trên đoạn [2, 6] bằng Mảng hiệu `D`, ta thực hiện 2 lệnh nào?',
        options: ['D[2] += 5; D[6] -= 5;', 'D[2] += 5; D[7] -= 5;', 'D[1] += 5; D[6] -= 5;', 'D[2] -= 5; D[7] += 5;'],
        answer: 1,
        explain: 'Hiệu lực của `+5` bắt đầu từ vị trí `L = 2` và phải kết thúc ngay SAU vị trí `R = 6`, tức là tại `R + 1 = 7` (`D[7] -= 5`).',
      },
      {
        q: 'Độ phức tạp của giải pháp Mảng cộng dồn cho N phần tử và Q truy vấn tổng đoạn là bao nhiêu?',
        options: ['O(N × Q)', 'O(N + Q)', 'O(N²)', 'O(Q log N)'],
        answer: 1,
        explain: 'Mất O(N) để dựng mảng `P` một lần và O(1) cho mỗi truy vấn -> tổng cộng O(N + Q), chạy siêu nhanh với N, Q = 10⁵!',
      },
    ],
  },
  {
    id: 'L6',
    stage: 'Chặng 2: Mảng, Xâu & Kỹ thuật Tối ưu',
    week: 'Buổi 3 — Tìm kiếm nhị phân',
    level: 'Trung bình → Nâng cao',
    hcmWeight: 'Dạng bài ĐẶC SẢN của HSG TP.HCM (Bài 2 & Bài 3)',
    title: 'Tìm kiếm nhị phân (Binary Search) & Nhị phân trên Đáp án',
    shortDesc:
      'Kỹ thuật ăn điểm mạnh nhất để chắc chắn Giải Ba và vươn tới Giải Nhì TP.HCM: `lower_bound`, `upper_bound` và Chặt nhị phân theo đáp án!',
    visualizerKey: 'bsearch',
    sim3dKey: 'tramcb3d',
    whyLearn:
      'Nhìn vào kho đề HSG TP.HCM những năm gần đây (kể cả dạng bài Trạm cảm biến `TRAMCB` hay Cắt gỗ `CATGO`), **Tìm kiếm nhị phân trên đáp án** xuất hiện với tần suất cực cao! Bản chất cực kỳ dễ hiểu nếu em nắm được câu thần chú "Tính đơn điệu (Đúng – Sai)".',
    coreConcepts: [
      {
        heading: '1. Nhị phân cơ bản trên mảng ĐÃ SẮP XẾP',
        body: 'Mỗi bước chia đôi khoảng tìm kiếm [L, R] -> tìm trong 10⁶ phần tử chỉ mất tối đa 20 bước (log₂(10⁶) ≈ 20)!',
        points: [
          'Điều kiện BẮT BUỘC: mảng phải ĐÃ ĐƯỢC SẮP XẾP tăng dần!',
          '`lower_bound(a.begin(), a.end(), x)` trả về vị trí đầu tiên có giá trị `≥ x`.',
          '`upper_bound(a.begin(), a.end(), x)` trả về vị trí đầu tiên có giá trị `> x`.',
          'Số lượng phần tử bằng `x` trong mảng đã sort: `upper_bound(...) - lower_bound(...)`!',
        ],
      },
      {
        heading: '2. "Tuyệt chiêu" Tìm kiếm nhị phân trên ĐÁP ÁN (BS on Answer)',
        body: 'Khi đề bài yêu cầu: "Tìm giá trị LỚN NHẤT (hoặc NHỎ NHẤT) của X sao cho thỏa mãn điều kiện bài toán", thay vì cố tính trực tiếp X, ta ĐOÁN thử giá trị `mid` rồi viết một hàm `bool check(mid)` kiểm tra xem `mid` có thỏa không!',
        points: [
          'Tính đơn điệu (ví dụ bài Cắt gỗ tìm chiều cao H lớn nhất): Nếu cắt ở độ cao `mid` mà ĐỦ gỗ (true), thì cắt thấp hơn chắc chắn cũng ĐỦ -> thử nâng `L = mid + 1` và lưu `ans = mid`. Nếu THIẾU gỗ (false) -> hạ lưỡi cưa xuống `R = mid - 1`!',
          'Bài Trạm cảm biến tìm bán kính R nhỏ nhất: Nếu bán kính `mid` phủ HẾT được các điểm (true) -> thử thu nhỏ `R = mid - 1` và lưu `ans = mid`. Nếu chưa phủ hết (false) -> tăng `L = mid + 1`!',
          'Luôn tính `mid = L + (R - L) / 2` để không bị tràn số khi L + R lớn!',
        ],
      },
    ],
    templateCode: `#include <bits/stdc++.h>
using namespace std;

int n;
long long m;
vector<long long> a;

// Hàm kiểm tra: nếu đặt lưỡi cưa ở độ cao H thì có lấy đủ >= m mét gỗ không?
bool check(long long H) {
    long long wood = 0;
    for (long long h : a) {
        if (h > H) wood += (h - H);
        if (wood >= m) return true; // Thoát sớm tránh tràn số
    }
    return wood >= m;
}

int main() {
    ios_base::sync_with_stdio(false);
    cin.tie(NULL);
    freopen("CATGO.INP", "r", stdin);
    freopen("CATGO.OUT", "w", stdout);

    cin >> n >> m;
    a.resize(n);
    long long maxH = 0;
    for (int i = 0; i < n; ++i) {
        cin >> a[i];
        maxH = max(maxH, a[i]);
    }

    long long L = 0, R = maxH, ans = 0;
    while (L <= R) {
        long long mid = L + (R - L) / 2;
        if (check(mid)) {
            ans = mid;    // mid thỏa mãn -> lưu lại và thử cao hơn!
            L = mid + 1;
        } else {
            R = mid - 1;  // thiếu gỗ -> hạ lưỡi cưa xuống!
        }
    }
    cout << ans << "\\n";
    return 0;
}`,
    pitfalls: [
      'Gọi `lower_bound` / `upper_bound` trên mảng CHƯA SẮP XẾP -> kết quả sai hoàn toàn!',
      'Chọn cận trên `R` quá nhỏ (ví dụ đặt `R = 1e9` trong khi đáp án thực tế có thể lên tới `1e12` hoặc `sum(a)`) -> bị WA Subtask lớn!',
      'Cập nhật sai `L = mid` thay vì `L = mid + 1` khi dùng `while (L <= R)` -> Vòng lặp vô tận (TLE)!',
    ],
    clues: [
      { clue: 'Tìm giá trị LỚN NHẤT của X sao cho thỏa mãn... / Tìm giá trị NHỎ NHẤT của X sao cho đủ...', action: 'Nghĩ ngay tới Tìm kiếm nhị phân trên đáp án + viết hàm `bool check(mid)`!' },
      { clue: 'Đếm số cặp (i, j) có a[i] + a[j] = K hoặc ≤ K với N ≤ 10⁵', action: 'Sắp xếp mảng, với mỗi a[i] dùng `lower_bound` / `upper_bound` tìm phần còn lại (hoặc Hai con trỏ).' },
    ],
    relatedProblems: ['CATGO', 'DEMCAP', 'TRAMCB'],
    quiz: [
      {
        q: 'Trong bài Cắt gỗ (tìm chiều cao H LỚN NHẤT để thu được ít nhất M mét gỗ), nếu `check(mid) == true` (đủ gỗ), ta cập nhật gì tiếp theo?',
        options: [
          'ans = mid; R = mid - 1;',
          'ans = mid; L = mid + 1;',
          'R = mid + 1;',
          'Dừng vòng lặp ngay lập tức',
        ],
        answer: 1,
        explain: 'Vì cần tìm H LỚN NHẤT, khi `mid` đã đủ gỗ ta lưu `ans = mid` rồi thử tìm ở nửa lớn hơn (`L = mid + 1`).',
      },
      {
        q: 'Độ phức tạp của Tìm kiếm nhị phân trên đáp án có giá trị tới 10⁹, với mỗi lần `check(mid)` mất O(N) (N = 10⁵), là bao nhiêu?',
        options: ['O(N × 10⁹)', 'O(N log(10⁹)) ≈ 30 × 10⁵ = 3×10⁶ phép toán (chạy < 0.05s!)', 'O(N²)', 'O(1)'],
        answer: 1,
        explain: 'log₂(10⁹) ≈ 30 bước! Nhân với N = 10⁵ chỉ có 3 triệu phép toán — cực kỳ nhanh so với giới hạn 10⁸/giây.',
      },
      {
        q: 'Trong mảng đã sắp xếp `a = [1, 2, 2, 2, 5, 8]`, `upper_bound(2) - lower_bound(2)` trả về kết quả là bao nhiêu?',
        options: ['1', '2', '3 (số lần xuất hiện của số 2)', '4'],
        answer: 2,
        explain: '`lower_bound(2)` trỏ tới chỉ số 1, `upper_bound(2)` trỏ tới chỉ số 4 -> `4 - 1 = 3`, chính là số lượng phần tử bằng 2!',
      },
    ],
  },
  {
    id: 'L7',
    stage: 'Chặng 2: Mảng, Xâu & Kỹ thuật Tối ưu',
    week: 'Buổi 5 — Hai con trỏ & Cửa sổ trượt',
    level: 'Trung bình',
    hcmWeight: 'Cực kỳ phổ biến ở Bài 2 TP.HCM',
    title: 'Kỹ thuật Hai con trỏ (Two Pointers) & Cửa sổ trượt (Sliding Window)',
    shortDesc:
      'Tìm dãy con liên tiếp dài nhất/ngắn nhất có tổng ≤ S (hoặc ≥ S) và ghép cặp trên mảng đã sắp xếp chỉ trong O(N)!',
    visualizerKey: 'twopointers',
    whyLearn:
      'Mọi bài toán có cụm từ "dãy con liên tiếp" (đoạn con từ L đến R) với các số KHÔNG ÂM đều là sân khấu của Hai con trỏ / Cửa sổ trượt. Hai con trỏ L và R mỗi con chỉ đi tiến về phía trước tối đa N bước -> tổng số bước tối đa là 2N = O(N)!',
    coreConcepts: [
      {
        heading: '1. Mô hình Cửa sổ trượt co giãn [L, R] — Tổng ≤ S dài nhất',
        body: 'Ta duy trì một "cửa sổ" gồm các phần tử liên tiếp từ `L` đến `R` cùng tổng hiện tại `sum`:',
        points: [
          'Bước 1 (Mở rộng phải): Dịch `R` tăng từ 0 đến `N - 1`, cộng `sum += a[R]`.',
          'Bước 2 (Thu hẹp trái): Chừng nào cửa sổ bị VI PHẠM điều kiện (`while (sum > S)`), ta trừ `sum -= a[L]` rồi tăng `L++`.',
          'Bước 3 (Cập nhật đáp án): Lúc này đoạn `[L, R]` chắc chắn thỏa mãn -> `ans = max(ans, R - L + 1)`!',
          'ĐIỀU KIỆN QUAN TRỌNG: Mảng phải gồm các số KHÔNG ÂM (`a[i] ≥ 0`) để khi tăng `R` thì tổng tăng và khi tăng `L` thì tổng giảm! (Nếu có số âm, Hai con trỏ KHÔNG DÙNG ĐƯỢC!).',
        ],
      },
      {
        heading: '2. Mô hình Hai con trỏ đi ngược chiều (L = 0, R = N - 1)',
        body: 'Trên mảng ĐÃ SẮP XẾP: muốn tìm hai số có tổng bằng `K` (hoặc ghép thuyền chở tối đa 2 người không quá trọng tải `W`):',
        points: [
          'Nếu `a[L] + a[R] == K`: ghi nhận kết quả.',
          'Nếu `a[L] + a[R] < K`: tổng nhỏ quá -> tăng `L++` để tổng lớn lên.',
          'Nếu `a[L] + a[R] > K`: tổng lớn quá -> giảm `R--` để tổng nhỏ lại.',
        ],
      },
    ],
    templateCode: `#include <bits/stdc++.h>
using namespace std;

int main() {
    ios_base::sync_with_stdio(false);
    cin.tie(NULL);
    freopen("DAYCON.INP", "r", stdin);
    freopen("DAYCON.OUT", "w", stdout);

    int n;
    long long S;
    cin >> n >> S;
    vector<long long> a(n);
    for (int i = 0; i < n; ++i) cin >> a[i];

    long long sum = 0;
    int L = 0, ans = 0;
    for (int R = 0; R < n; ++R) {
        sum += a[R];              // Mở rộng cửa sổ sang phải
        while (sum > S && L <= R) {
            sum -= a[L];          // Quá giới hạn S -> thu hẹp bên trái
            L++;
        }
        ans = max(ans, R - L + 1);
    }
    cout << ans << "\\n";
    return 0;
}`,
    pitfalls: [
      'Áp dụng Hai con trỏ cho bài dãy con có SỐ ÂM -> Bị WA! (Vì thêm số âm làm tổng giảm, bỏ số âm làm tổng tăng, phá vỡ tính đơn điệu).',
      'Nhầm rằng có vòng `while` bên trong vòng `for` là O(N²): SAI! Vì biến `L` chỉ tăng từ 0 đến N-1 và không bao giờ quay lùi nên tổng số lần chạy `while` trong CẢ CHƯƠNG TRÌNH tối đa là N -> Độ phức tạp chỉ O(N)!',
      'Quên dùng `long long` cho biến `sum` và `S`.',
    ],
    clues: [
      { clue: 'Dãy con LIÊN TIẾP (đoạn con) dài nhất/ngắn nhất thỏa tổng ≤ S (hoặc ≥ S) với a[i] > 0', action: 'Dùng Cửa sổ trượt / Hai con trỏ cùng chiều `[L, R]` trong O(N)!' },
      { clue: 'Ghép cặp hai phần tử có tổng ≤ W hoặc = K trên mảng sau khi sort', action: 'Dùng Hai con trỏ ngược chiều `L = 0, R = n - 1`.' },
    ],
    relatedProblems: ['DAYCON', 'DEMCAP'],
    quiz: [
      {
        q: 'Vì sao đoạn code có vòng `while (sum > S)` lồng trong vòng `for (R = 0; R < n; R++)` lại chỉ có độ phức tạp O(N) chứ không phải O(N²)?',
        options: [
          'Vì C++ tự tối ưu vòng while',
          'Vì con trỏ L chỉ tăng dần từ 0 đến N-1, tổng số lần dịch L trong cả chương trình tối đa là N',
          'Vì S luôn nhỏ',
          'Thực ra nó vẫn là O(N²)',
        ],
        answer: 1,
        explain: 'Mỗi phần tử chỉ được cộng vào `sum` đúng 1 lần (khi R đi qua) và bị trừ ra khỏi `sum` tối đa 1 lần (khi L đi qua) -> tối đa 2N thao tác = O(N)!',
      },
      {
        q: 'Điều kiện BẮT BUỘC để dùng Cửa sổ trượt tìm đoạn con dài nhất có tổng ≤ S là gì?',
        options: [
          'Mảng phải được sắp xếp tăng dần',
          'Tất cả phần tử trong mảng phải không âm (a[i] ≥ 0)',
          'N phải là số chẵn',
          'S phải là số nguyên tố',
        ],
        answer: 1,
        explain: 'Cửa sổ trượt dựa vào tính đơn điệu: mở rộng phải thì tổng tăng, thu hẹp trái thì tổng giảm. Điều này chỉ đúng khi `a[i] ≥ 0`!',
      },
      {
        q: 'Nếu đoạn con liên tiếp hợp lệ kéo dài từ chỉ số `L` đến chỉ số `R`, độ dài của đoạn con đó là:',
        options: ['R - L', 'R - L + 1', 'R + L', 'R - L - 1'],
        answer: 1,
        explain: 'Ví dụ từ vị trí 2 đến vị trí 4 gồm các phần tử {2, 3, 4} -> có 4 - 2 + 1 = 3 phần tử.',
      },
    ],
  },
  {
    id: 'L8',
    stage: 'Chặng 3: Cấu trúc dữ liệu STL',
    week: 'Buổi 6 — Tư tưởng Tham lam',
    level: 'Nâng cao — Chốt Giải Ba & Vươn Giải Nhì',
    hcmWeight: 'Chìa khóa ăn điểm Bài 2 & Bài 3 TP.HCM',
    title: 'Tham lam (Greedy), STL (stack/queue/map/set) & Quy hoạch động cơ bản',
    shortDesc:
      'Tư duy chọn tối ưu cục bộ (Tham lam), tận dụng sức mạnh cấu trúc dữ liệu STL và làm quen Quy hoạch động 1D để ăn trọn điểm Bài 3!',
    visualizerKey: null,
    whyLearn:
      'Để vượt mốc Giải Ba (≥ 12/20 điểm) một cách cực kỳ vững vàng và thậm chí chạm Giải Nhì, em cần biết 3 công cụ cuối này: (1) Tham lam (rất hay xuất hiện kèm `sort`), (2) Ngăn xếp `stack` / Hàng đợi `queue` / `set` trong STL, và (3) Quy hoạch động 1D cơ bản (đếm số cách, tối ưu dãy).',
    coreConcepts: [
      {
        heading: '1. Tư tưởng Tham lam (Greedy) — Khi nào tham lam ĐÚNG?',
        body: 'Tham lam là chiến lược "mỗi bước chọn phương án tốt nhất trước mắt" (thường đi kèm bước SẮP XẾP dữ liệu trước).',
        points: [
          'Bài kinh điển Xếp lịch cuộc họp (chọn tối đa cuộc họp không trùng giờ): Phải sắp xếp tăng dần theo **THỜI GIAN KẾT THÚC `end`**, KHÔNG sắp xếp theo giờ bắt đầu hay độ dài! (Vì kết thúc càng sớm thì càng để lại nhiều thời gian cho các cuộc họp sau).',
          'Bài chia nhóm / xếp thuyền: Sắp xếp rồi ghép người nhẹ nhất với người nặng nhất.',
          'Mẹo phòng thi: Luôn tự thử 1–2 phản ví dụ nhỏ (N = 3, 4) để kiểm tra xem cách Tham lam của mình có bị sai không; nếu sai -> cần Quy hoạch động!',
        ],
      },
      {
        heading: '2. Bảng chọn Cấu trúc dữ liệu STL nhanh cho HSG THCS',
        table: {
          headers: ['STL C++', 'Tốc độ thao tác', 'Dấu hiệu nhận biết trong đề bài'],
          rows: [
            ['stack<T>', 'O(1)', 'Kiểm tra dấu ngoặc đúng `()[]{}`, xử lý LIFO (vào sau ra trước), phần tử gần nhất lớn hơn'],
            ['queue<T>', 'O(1)', 'Mô phỏng xếp hàng FIFO (vào trước ra trước), duyệt loang BFS trên lưới 2D'],
            ['set / multiset', 'O(log N)', 'Cần danh sách luôn tự động sắp xếp, tìm phần tử nhỏ nhất/lớn nhất và thêm/xóa liên tục'],
            ['map<K, V>', 'O(log N)', 'Đếm tần số / ánh xạ khi khóa K quá lớn (≤ 10¹⁸) hoặc khóa là xâu `string`'],
          ],
        },
      },
      {
        heading: '3. Quy hoạch động (Dynamic Programming - DP) 1D cơ bản',
        body: 'Thay vì gọi đệ quy tính đi tính lại cùng một bài toán con (mất O(2ⁿ) -> chỉ ăn được Subtask 1), ta lưu kết quả bài toán con vào mảng `dp[i]` rồi tính dần từ nhỏ lên lớn trong O(N)!',
        points: [
          'Bước 1: Định nghĩa ý nghĩa trạng thái (vd `dp[i]` = số cách bước tới bậc thang thứ `i`).',
          'Bước 2: Bài toán cơ sở (`dp[0] = 1`, nếu bậc `i` hỏng thì `dp[i] = 0`).',
          'Bước 3: Công thức truy hồi (`dp[i] = (dp[i-1] + dp[i-2]) % MOD`).',
          'Mẹo ăn điểm Subtask Bài 3: Nếu chưa nghĩ ra công thức DP tối ưu, hãy code Đệ quy quay lui cho Subtask 1 (N ≤ 20) để lấy ngay 30–40% điểm của Bài 3!',
        ],
      },
    ],
    templateCode: `#include <bits/stdc++.h>
using namespace std;

const long long MOD = 1000000007;

int main() {
    ios_base::sync_with_stdio(false);
    cin.tie(NULL);
    freopen("BACTHANG.INP", "r", stdin);
    freopen("BACTHANG.OUT", "w", stdout);

    int n, k;
    cin >> n >> k;
    vector<bool> broken(n + 1, false);
    for (int i = 0; i < k; ++i) {
        int x; cin >> x;
        if (x >= 1 && x <= n) broken[x] = true;
    }

    // dp[i] = số cách đi tới bậc i (mỗi bước đi 1 hoặc 2 bậc)
    vector<long long> dp(n + 1, 0);
    dp[0] = 1;
    for (int i = 1; i <= n; ++i) {
        if (broken[i]) {
            dp[i] = 0;
        } else {
            dp[i] = dp[i - 1];
            if (i >= 2) dp[i] = (dp[i] + dp[i - 2]) % MOD;
        }
    }
    cout << dp[n] << "\\n";
    return 0;
}`,
    pitfalls: [
      'Trong bài Xếp lịch cuộc họp: sắp xếp theo thời gian BẮT ĐẦU hoặc ĐỘ DÀI ngắn nhất -> bị WA! Phải sắp xếp theo THỜI GIAN KẾT THÚC!',
      'Dùng `st.top()` hoặc `st.pop()` khi `stack` đang rỗng (`st.empty() == true`) -> Lỗi RTE crash ngay lập tức!',
      'Trong Quy hoạch động đếm số cách, quên lấy `% 1000000007` ở từng phép cộng `dp[i]` -> tràn `long long` khi N ≥ 90!',
    ],
    clues: [
      { clue: 'Chọn nhiều hoạt động/cuộc họp nhất không giao nhau, tối ưu hóa bằng sắp xếp', action: 'Tham lam (Greedy): sắp xếp theo thời gian kết thúc tăng dần.' },
      { clue: 'Dấu ngoặc đóng mở lồng nhau `()[]{}` hoặc hủy cặp kề nhau', action: 'Dùng `stack<char>` (Ngăn xếp).' },
      { clue: 'Đếm số cách đi từ 0 đến N (chia dư 10⁹+7), hoặc tổng lớn nhất không chọn 2 phần tử kề nhau', action: 'Quy hoạch động 1D (`dp[i]` tính từ `dp[i-1]`, `dp[i-2]`).' },
    ],
    relatedProblems: ['XEPPHONG', 'NGOACDUNG', 'BACTHANG'],
    quiz: [
      {
        q: 'Để chọn được NHIỀU cuộc họp nhất không trùng giờ nhau, tiêu chí Tham lam nào luôn ĐÚNG?',
        options: [
          'Chọn cuộc họp bắt đầu sớm nhất',
          'Chọn cuộc họp có thời lượng ngắn nhất',
          'Sắp xếp tăng dần theo thời gian KẾT THÚC rồi lần lượt chọn cuộc họp không trùng',
          'Chọn cuộc họp kết thúc muộn nhất',
        ],
        answer: 2,
        explain: 'Chọn cuộc họp kết thúc sớm nhất luôn tối ưu vì nó để trống khoảng thời gian còn lại dài nhất cho các cuộc họp tiếp theo!',
      },
      {
        q: 'Khi dùng `stack<char> st` để kiểm tra dấu ngoặc đúng, trước khi gọi `st.top()` ta BẮT BUỘC phải kiểm tra điều gì?',
        options: ['st.size() < 100', '!st.empty() (stack không rỗng)', 'st.top() == 0', 'Không cần kiểm tra'],
        answer: 1,
        explain: 'Gọi `st.top()` hoặc `st.pop()` trên một stack rỗng sẽ gây lỗi bộ nhớ RTE (Runtime Error) ngay lập tức.',
      },
      {
        q: 'Bài leo N bậc thang (mỗi bước đi 1 hoặc 2 bậc, N ≤ 10⁵), vì sao dùng Đệ quy thuần `f(n) = f(n-1) + f(n-2)` sẽ bị TLE?',
        options: [
          'Vì C++ không hỗ trợ đệ quy',
          'Vì đệ quy tính lặp lại các trạng thái con theo cấp số mũ O(2ⁿ), trong khi DP mảng `dp[i]` chỉ tốn O(N)',
          'Vì kết quả quá nhỏ',
          'Vì mảng `dp` chậm hơn đệ quy',
        ],
        answer: 1,
        explain: 'Với N = 50, đệ quy thuần mất hàng nghìn tỷ phép tính (TLE), còn Quy hoạch động `dp[i]` với N = 10⁵ chỉ mất 0.002 giây!',
      },
    ],
  },
];

export const LEARNING_STAGES = [
  'Chặng 1: Nền tảng C++ & Số học',
  'Chặng 2: Mảng, Xâu & Kỹ thuật Tối ưu',
  'Chặng 3: Cấu trúc dữ liệu STL',
  'Chặng 4: Đệ quy, Quy hoạch động & Đồ thị',
];

const byId = Object.fromEntries([...BASE_LESSONS, ...EXTRA_LESSONS].map((l) => [l.id, l]));
const orderedIds = ['L1', 'L2', 'L11', 'L3', 'L4', 'L5', 'L6', 'L7', 'L8', 'L9', 'L10', 'L12', 'L13', 'L14'];
export const LESSONS = orderedIds.map((id) => byId[id]).filter(Boolean);

