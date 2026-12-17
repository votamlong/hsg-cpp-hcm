// 25 Bài tập C++ chuẩn chấm Themis (HSG THCS TP.HCM — Từ Cơ bản đến Giải Ba/Nhì & Chuyên Tin)
// Mỗi bài gồm 8 Test chia theo Subtask (có cả test tràn int và test lớn kiểm tra TLE!)
import { EXTRA_PROBLEMS } from './problemsExtra';

function makeThemisStarter(fileName, extraComment = '') {
  return `#include <bits/stdc++.h>
using namespace std;

int main() {
    ios_base::sync_with_stdio(false);
    cin.tie(NULL);

    // Chuẩn file Themis HSG TP.HCM (máy chấm hỗ trợ cả freopen lẫn cin/cout)
    freopen("${fileName}.INP", "r", stdin);
    freopen("${fileName}.OUT", "w", stdout);

    ${extraComment || '// Viết lời giải C++ của em tại đây'}

    return 0;
}
`;
}

// Deterministic large-test helpers (so O(N^2) truly gets TLE on Subtask 3!)
function genPrefixSumLarge(n, q) {
  let inp = `${n} ${q}\n`;
  const a = new Array(n);
  const pref = new Array(n + 1).fill(0n);
  let seed = 1234567;
  const nextRand = () => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return seed;
  };
  for (let i = 0; i < n; i++) {
    const v = (nextRand() % 2000000001) - 1000000000;
    a[i] = v;
    pref[i + 1] = pref[i] + BigInt(v);
  }
  inp += a.join(' ') + '\n';
  const outLines = [];
  for (let i = 0; i < q; i++) {
    let l = (nextRand() % n) + 1;
    let r = (nextRand() % n) + 1;
    if (l > r) [l, r] = [r, l];
    inp += `${l} ${r}\n`;
    outLines.push((pref[r] - pref[l - 1]).toString());
  }
  return { input: inp, expected: outLines.join('\n') };
}

function genDiffArrayLarge(n, q) {
  let inp = `${n} ${q}\n`;
  const diff = new Array(n + 2).fill(0n);
  let seed = 424242;
  const nextRand = () => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return seed;
  };
  for (let i = 0; i < q; i++) {
    let l = (nextRand() % n) + 1;
    let r = (nextRand() % n) + 1;
    if (l > r) [l, r] = [r, l];
    const x = BigInt((nextRand() % 200000001) - 50000000);
    inp += `${l} ${r} ${x.toString()}\n`;
    diff[l] += x;
    diff[r + 1] -= x;
  }
  let cur = 0n;
  let best = -9000000000000000000n;
  for (let i = 1; i <= n; i++) {
    cur += diff[i];
    if (cur > best) best = cur;
  }
  return { input: inp, expected: best.toString() };
}

function genTwoPointersLarge(n, S) {
  let seed = 987654;
  const nextRand = () => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return seed;
  };
  const a = [];
  for (let i = 0; i < n; i++) a.push((nextRand() % 100000) + 1);
  let l = 0;
  let sum = 0;
  let best = 0;
  for (let r = 0; r < n; r++) {
    sum += a[r];
    while (sum > S && l <= r) {
      sum -= a[l++];
    }
    if (r - l + 1 > best) best = r - l + 1;
  }
  return { input: `${n} ${S}\n${a.join(' ')}\n`, expected: String(best) };
}

function genCatGoLarge(n, m) {
  let seed = 135791;
  const nextRand = () => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return seed;
  };
  const a = [];
  let maxH = 0;
  for (let i = 0; i < n; i++) {
    const h = (nextRand() % 1000000000) + 1;
    a.push(h);
    if (h > maxH) maxH = h;
  }
  let L = 0n;
  let R = BigInt(maxH);
  let ans = 0n;
  const mBig = BigInt(m);
  while (L <= R) {
    const mid = (L + R) / 2n;
    let w = 0n;
    for (let i = 0; i < n; i++) {
      const hi = BigInt(a[i]);
      if (hi > mid) w += hi - mid;
      if (w >= mBig) break;
    }
    if (w >= mBig) {
      ans = mid;
      L = mid + 1n;
    } else {
      R = mid - 1n;
    }
  }
  return { input: `${n} ${m}\n${a.join(' ')}\n`, expected: ans.toString() };
}

function genMeetingsLarge(n) {
  let seed = 777333;
  const nextRand = () => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return seed;
  };
  const arr = [];
  const lines = [`${n}`];
  for (let i = 0; i < n; i++) {
    const s = nextRand() % 1000000;
    const e = s + (nextRand() % 5000) + 1;
    arr.push([s, e]);
    lines.push(`${s} ${e}`);
  }
  arr.sort((x, y) => (x[1] !== y[1] ? x[1] - y[1] : x[0] - y[0]));
  let cnt = 0;
  let last = -1;
  for (const [s, e] of arr) {
    if (s >= last) {
      cnt++;
      last = e;
    }
  }
  return { input: lines.join('\n') + '\n', expected: String(cnt) };
}

function genTramCBLarge(n, k) {
  let seed = 202627;
  const nextRand = () => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return seed;
  };
  const a = [];
  for (let i = 0; i < n; i++) a.push(nextRand() % 1000000000);
  const input = `${n} ${k}\n${a.join(' ')}\n`;
  a.sort((x, y) => x - y);
  let L = 0;
  let R = Math.ceil((a[n - 1] - a[0]) / 2);
  let ans = R;
  while (L <= R) {
    const mid = Math.floor((L + R) / 2);
    let used = 0;
    let cover = -1;
    for (let i = 0; i < n; i++) {
      if (a[i] > cover) {
        used++;
        cover = a[i] + 2 * mid;
      }
    }
    if (used <= k) {
      ans = mid;
      R = mid - 1;
    } else {
      L = mid + 1;
    }
  }
  return { input, expected: String(ans) };
}

function genDemCapLarge(n, K) {
  let seed = 551199;
  const nextRand = () => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return seed;
  };
  const a = [];
  const freq = new Map();
  let ans = 0n;
  for (let i = 0; i < n; i++) {
    const v = (nextRand() % 2001) - 1000;
    a.push(v);
    const need = K - v;
    if (freq.has(need)) ans += BigInt(freq.get(need));
    freq.set(v, (freq.get(v) || 0) + 1);
  }
  return { input: `${n} ${K}\n${a.join(' ')}\n`, expected: ans.toString() };
}

function genBacThangLarge(n, brokenList) {
  const MOD = 1000000007;
  const broken = new Uint8Array(n + 1);
  for (const b of brokenList) if (b >= 1 && b <= n) broken[b] = 1;
  const dp = new Int32Array(n + 1);
  dp[0] = 1;
  for (let i = 1; i <= n; i++) {
    if (broken[i]) dp[i] = 0;
    else {
      let v = dp[i - 1];
      if (i >= 2) v = (v + dp[i - 2]) % MOD;
      dp[i] = v;
    }
  }
  return {
    input: `${n} ${brokenList.length}\n${brokenList.join(' ')}\n`,
    expected: String(dp[n]),
  };
}

// Lazy cache for large generated tests so app startup stays instant
const _cache = {};
function lazyTest(key, fn) {
  if (!_cache[key]) _cache[key] = fn();
  return _cache[key];
}

const BASE_PROBLEMS = [
  {
    id: 'TONGCHIA',
    title: 'Tổng các số chia hết cho K trong đoạn [A, B]',
    topic: 'Nền tảng & Toán O(1)',
    lessonId: 'L1',
    difficulty: 'Cơ bản',
    maxScore: 6.0,
    timeLimitMs: 1000,
    statement:
      'Cho ba số nguyên dương A, B, K. Hãy tính tổng tất cả các số nguyên x thỏa mãn A ≤ x ≤ B và x chia hết cho K.',
    inputFormat: 'Một dòng duy nhất chứa ba số nguyên dương A, B, K (1 ≤ A ≤ B ≤ 10⁹, 1 ≤ K ≤ 10⁶).',
    outputFormat: 'Một số nguyên duy nhất là tổng tìm được (đảm bảo ≤ 9×10¹⁸).',
    subtasks: [
      'Subtask 1 (40%): 1 ≤ A ≤ B ≤ 10⁶ (vòng for vẫn qua)',
      'Subtask 2 (30%): 1 ≤ A ≤ B ≤ 10⁸ (cần bước nhảy K hoặc công thức)',
      'Subtask 3 (30%): 1 ≤ A ≤ B ≤ 10⁹ (cần công thức O(1) và long long)',
    ],
    samples: [
      { input: '1 10 3', output: '18', note: 'Các số chia hết cho 3 trong [1, 10] là 3, 6, 9 -> tổng = 18.' },
      { input: '5 15 5', output: '30', note: 'Các số chia hết cho 5 là 5, 10, 15 -> tổng = 30.' },
    ],
    diagnosis: {
      dataType: 'long long (tổng có thể tới ~5×10¹⁷ > 2×10⁹)',
      dataStructure: 'Biến đơn O(1)',
      algorithm: 'Cấp số cộng O(1)',
      clue: 'Giới hạn tới 10⁹ và tổng vượt int -> dùng công thức r = B/K, l = (A-1)/K.',
    },
    hints: [
      'Số lượng bội của K từ 1 đến X là `X / K`. Vậy các bội của K trong [A, B] là `(l+1)*K, (l+2)*K, ..., r*K` với `l = (A - 1) / K` và `r = B / K`.',
      'Tổng các số từ `u` đến `v` là `(u + v) * (v - u + 1) / 2`. Nhớ chia 2 cho số chẵn trước khi nhân với `K` để tránh tràn `long long`!',
      'Nếu `l >= r` thì không có bội nào trong đoạn -> đáp án là 0.',
    ],
    starterCode: makeThemisStarter('TONGCHIA', 'long long a, b, k;\n    cin >> a >> b >> k;\n    // Tính tổng các bội của k trong [a, b]'),
    solutionCode: `#include <bits/stdc++.h>
using namespace std;

int main() {
    ios_base::sync_with_stdio(false);
    cin.tie(NULL);
    freopen("TONGCHIA.INP", "r", stdin);
    freopen("TONGCHIA.OUT", "w", stdout);

    long long a, b, k;
    cin >> a >> b >> k;
    long long r = b / k;
    long long l = (a - 1) / k;
    long long cnt = r - l;
    if (cnt <= 0) {
        cout << 0 << "\\n";
        return 0;
    }
    long long s = l + 1 + r;
    if (s % 2 == 0) s /= 2;
    else cnt /= 2;
    long long ans = s * cnt * k;
    cout << ans << "\\n";
    return 0;
}`,
    getTests: () => [
      { id: 'Test 01', subtask: 'Subtask 1', input: '1 10 3\n', expected: '18', points: 0.75, isSample: true },
      { id: 'Test 02', subtask: 'Subtask 1', input: '5 15 5\n', expected: '30', points: 0.75, isSample: true },
      { id: 'Test 03', subtask: 'Subtask 1', input: '7 9 5\n', expected: '0', points: 0.75, showPreview: true },
      { id: 'Test 04', subtask: 'Subtask 1', input: '12 12 4\n', expected: '12', points: 0.75 },
      { id: 'Test 05', subtask: 'Subtask 2', input: '1 100000 1\n', expected: '5000050000', points: 0.75 },
      { id: 'Test 06', subtask: 'Subtask 2', input: '100 1000000 7\n', expected: '71428927836', points: 0.75 },
      { id: 'Test 07', subtask: 'Subtask 3', input: '1 1000000000 1\n', expected: '500000000500000000', points: 0.75 },
      { id: 'Test 08', subtask: 'Subtask 3', input: '123456789 987654321 97\n', expected: '4949585119779957', points: 0.75 },
    ],
  },
  {
    id: 'SNTDOAN',
    title: 'Đếm số nguyên tố trong nhiều đoạn [L, R]',
    topic: 'Lý thuyết số & Sàng Eratosthenes',
    lessonId: 'L2',
    difficulty: 'Cơ bản → TB',
    maxScore: 6.0,
    timeLimitMs: 1000,
    statement:
      'Cho Q câu hỏi. Mỗi câu hỏi gồm hai số nguyên dương L, R. Hãy đếm số lượng số nguyên tố nằm trong đoạn [L, R].',
    inputFormat: 'Dòng đầu chứa số nguyên Q (1 ≤ Q ≤ 5×10⁴). Q dòng tiếp theo mỗi dòng chứa L, R (1 ≤ L ≤ R ≤ 10⁶).',
    outputFormat: 'Gồm Q dòng, mỗi dòng là số lượng số nguyên tố trong đoạn [L, R] tương ứng.',
    subtasks: [
      'Subtask 1 (40%): Q ≤ 100, R ≤ 10³',
      'Subtask 2 (30%): Q ≤ 1000, R ≤ 10⁵',
      'Subtask 3 (30%): Q ≤ 5×10⁴, R ≤ 10⁶ (cần Sàng + Prefix Sum)',
    ],
    samples: [
      { input: '3\n1 10\n10 20\n2 2', output: '4\n4\n1', note: '[1,10] có 2,3,5,7 (4 số); [10,20] có 11,13,17,19 (4 số); [2,2] có 2 (1 số).' },
    ],
    diagnosis: {
      dataType: 'bool + int (đủ cho 10⁶)',
      dataStructure: 'Mảng Sàng isPrime[] + Mảng cộng dồn pref[]',
      algorithm: 'Sàng Eratosthenes + Prefix Sum — O(M log log M + Q)',
      clue: 'Nhiều truy vấn đếm SNT trên miền ≤ 10⁶ -> tiền xử lý 1 lần bằng Sàng + Prefix Sum.',
    },
    hints: [
      'Dùng Sàng Eratosthenes đánh dấu toàn bộ số nguyên tố từ 1 đến 1.000.000 trước khi đọc truy vấn.',
      'Tạo mảng `pref[i] = pref[i - 1] + isPrime[i]` (số SNT từ 1 đến i).',
      'Với mỗi truy vấn [L, R], đáp án là `pref[R] - pref[L - 1]` trong O(1)!',
    ],
    starterCode: makeThemisStarter('SNTDOAN', 'int q;\n    cin >> q;\n    // Gợi ý: Sàng Eratosthenes tới 10^6 + Mảng cộng dồn'),
    solutionCode: `#include <bits/stdc++.h>
using namespace std;

const int MAXN = 1000000;
bool isPrime[MAXN + 5];
int pref[MAXN + 5];

int main() {
    ios_base::sync_with_stdio(false);
    cin.tie(NULL);
    freopen("SNTDOAN.INP", "r", stdin);
    freopen("SNTDOAN.OUT", "w", stdout);

    fill(isPrime, isPrime + MAXN + 1, true);
    isPrime[0] = isPrime[1] = false;
    for (int i = 2; 1LL * i * i <= MAXN; ++i) {
        if (isPrime[i]) {
            for (int j = i * i; j <= MAXN; j += i) isPrime[j] = false;
        }
    }
    for (int i = 1; i <= MAXN; ++i) pref[i] = pref[i - 1] + (isPrime[i] ? 1 : 0);

    int q;
    cin >> q;
    while (q--) {
        int l, r;
        cin >> l >> r;
        cout << pref[r] - pref[l - 1] << "\\n";
    }
    return 0;
}`,
    getTests: () => [
      { id: 'Test 01', subtask: 'Subtask 1', input: '3\n1 10\n10 20\n2 2\n', expected: '4\n4\n1', points: 0.75, isSample: true },
      { id: 'Test 02', subtask: 'Subtask 1', input: '4\n1 1\n4 6\n1 100\n90 96\n', expected: '0\n1\n25\n0', points: 0.75, showPreview: true },
      { id: 'Test 03', subtask: 'Subtask 1', input: '2\n1 500\n501 1000\n', expected: '95\n73', points: 0.75 },
      { id: 'Test 04', subtask: 'Subtask 1', input: '3\n2 3\n14 16\n997 997\n', expected: '2\n0\n1', points: 0.75 },
      { id: 'Test 05', subtask: 'Subtask 2', input: '3\n1 10000\n1 50000\n1 100000\n', expected: '1229\n5133\n9592', points: 0.75 },
      { id: 'Test 06', subtask: 'Subtask 2', input: '3\n50000 100000\n10000 20000\n99990 100000\n', expected: '4459\n1033\n1', points: 0.75 },
      { id: 'Test 07', subtask: 'Subtask 3', input: '3\n1 1000000\n500000 1000000\n999980 1000000\n', expected: '78498\n36960\n1', points: 0.75 },
      {
        id: 'Test 08',
        subtask: 'Subtask 3',
        ...lazyTest('SNTDOAN_T8', () => {
          const N = 1000000;
          const p = new Uint8Array(N + 1).fill(1);
          p[0] = p[1] = 0;
          for (let i = 2; i * i <= N; i++) if (p[i]) for (let j = i * i; j <= N; j += i) p[j] = 0;
          const pref = new Int32Array(N + 1);
          for (let i = 1; i <= N; i++) pref[i] = pref[i - 1] + p[i];
          const Q = 20000;
          const inLines = [String(Q)];
          const outLines = [];
          let seed = 314159;
          for (let i = 0; i < Q; i++) {
            seed = (seed * 1103515245 + 12345) & 0x7fffffff;
            let l = (seed % N) + 1;
            seed = (seed * 1103515245 + 12345) & 0x7fffffff;
            let r = (seed % N) + 1;
            if (l > r) [l, r] = [r, l];
            inLines.push(`${l} ${r}`);
            outLines.push(String(pref[r] - pref[l - 1]));
          }
          return { input: inLines.join('\n') + '\n', expected: outLines.join('\n') };
        }),
        points: 0.75,
      },
    ],
  },
  {
    id: 'UOCCHUNG',
    title: 'ƯCLN, BCNN & Rút gọn phân số chuẩn Euclid',
    topic: 'Lý thuyết số & Euclid',
    lessonId: 'L2',
    difficulty: 'Cơ bản',
    maxScore: 6.0,
    timeLimitMs: 1000,
    statement:
      'Cho hai số nguyên dương A và B (1 ≤ A, B ≤ 10⁹). Hãy in ra trên dòng 1: Ước chung lớn nhất và Bội chung nhỏ nhất của A và B (cách nhau 1 dấu cách). Dòng 2: Phân số tối giản của A/B viết dưới dạng `p/q`.',
    inputFormat: 'Một dòng chứa hai số nguyên dương A và B (1 ≤ A, B ≤ 10⁹).',
    outputFormat: 'Dòng 1: `GCD LCM`\nDòng 2: `p/q`',
    subtasks: [
      'Subtask 1 (50%): 1 ≤ A, B ≤ 10⁴',
      'Subtask 2 (50%): 1 ≤ A, B ≤ 10⁹ (BCNN có thể tới 10¹⁸ -> cần long long & chia trước nhân sau)',
    ],
    samples: [
      { input: '12 18', output: '6 36\n2/3', note: 'gcd(12, 18) = 6, lcm = 36, rút gọn 12/18 = 2/3.' },
    ],
    diagnosis: {
      dataType: 'long long (BCNN tới 10¹⁸)',
      dataStructure: 'Biến đơn O(1)',
      algorithm: 'Thuật toán Euclid — O(log(min(A, B)))',
      clue: 'Chú ý công thức `lcm = (a / g) * b` để tránh tràn số khi nhân `a * b`!',
    },
    hints: [
      'Trong C++17 có sẵn hàm `std::gcd(a, b)`. Hoặc tự viết hàm Euclid `while (b) { long long r = a % b; a = b; b = r; }`.',
      'Tính `long long lcm = (a / g) * b;` — nhớ chia trước rồi mới nhân!',
      'Phân số tối giản là `(a / g)` và `(b / g)` nối bởi ký tự `/`.',
    ],
    starterCode: makeThemisStarter('UOCCHUNG', 'long long a, b;\n    cin >> a >> b;\n    // Tính GCD, LCM và phân số tối giản'),
    solutionCode: `#include <bits/stdc++.h>
using namespace std;

int main() {
    ios_base::sync_with_stdio(false);
    cin.tie(NULL);
    freopen("UOCCHUNG.INP", "r", stdin);
    freopen("UOCCHUNG.OUT", "w", stdout);

    long long a, b;
    cin >> a >> b;
    long long g = __gcd(a, b);
    long long l = (a / g) * b;
    cout << g << " " << l << "\\n";
    cout << (a / g) << "/" << (b / g) << "\\n";
    return 0;
}`,
    getTests: () => [
      { id: 'Test 01', subtask: 'Subtask 1', input: '12 18\n', expected: '6 36\n2/3', points: 0.75, isSample: true },
      { id: 'Test 02', subtask: 'Subtask 1', input: '7 13\n', expected: '1 91\n7/13', points: 0.75, showPreview: true },
      { id: 'Test 03', subtask: 'Subtask 1', input: '100 25\n', expected: '25 100\n4/1', points: 0.75 },
      { id: 'Test 04', subtask: 'Subtask 1', input: '1 1\n', expected: '1 1\n1/1', points: 0.75 },
      { id: 'Test 05', subtask: 'Subtask 2', input: '1000000000 999999999\n', expected: '1 999999999000000000\n1000000000/999999999', points: 0.75 },
      { id: 'Test 06', subtask: 'Subtask 2', input: '999999937 999999929\n', expected: '1 999999866000004473\n999999937/999999929', points: 0.75 },
      { id: 'Test 07', subtask: 'Subtask 2', input: '1000000000 500000000\n', expected: '500000000 1000000000\n2/1', points: 0.75 },
      { id: 'Test 08', subtask: 'Subtask 2', input: '360000000 480000000\n', expected: '120000000 1440000000\n3/4', points: 0.75 },
    ],
  },
  {
    id: 'TANSO',
    title: 'Phần tử xuất hiện nhiều lần nhất (|a[i]| ≤ 10⁹)',
    topic: 'Mảng, Sort & Map',
    lessonId: 'L3',
    difficulty: 'Trung bình',
    maxScore: 6.0,
    timeLimitMs: 1000,
    statement:
      'Cho dãy N số nguyên (1 ≤ N ≤ 10⁵, -10⁹ ≤ a[i] ≤ 10⁹). Hãy tìm giá trị xuất hiện nhiều lần nhất trong dãy cùng số lần xuất hiện của nó. Nếu có nhiều giá trị cùng số lần xuất hiện lớn nhất, in ra giá trị NHỎ NHẤT.',
    inputFormat: 'Dòng 1: số nguyên N. Dòng 2: N số nguyên a[1..N].',
    outputFormat: 'Hai số nguyên: giá trị tìm được và số lần xuất hiện (cách nhau 1 dấu cách).',
    subtasks: [
      'Subtask 1 (40%): N ≤ 1000, 0 ≤ a[i] ≤ 1000',
      'Subtask 2 (30%): N ≤ 10⁵, 0 ≤ a[i] ≤ 10⁶ (mảng đánh dấu)',
      'Subtask 3 (30%): N ≤ 10⁵, -10⁹ ≤ a[i] ≤ 10⁹ (cần map hoặc sort)',
    ],
    samples: [
      { input: '7\n4 -2 4 7 -2 7 4', output: '4 3', note: 'Số 4 xuất hiện 3 lần (nhiều nhất).' },
      { input: '4\n10 5 10 5', output: '5 2', note: 'Số 5 và 10 đều xuất hiện 2 lần -> chọn số nhỏ hơn là 5.' },
    ],
    diagnosis: {
      dataType: 'long long / int',
      dataStructure: 'map<long long, int> hoặc vector + sort',
      algorithm: 'Đếm tần số O(N log N)',
      clue: '|a[i]| ≤ 10⁹ và có số âm -> không dùng mảng đánh dấu cnt[a[i]], dùng `map`!',
    },
    hints: [
      'Khai báo `map<long long, int> freq;` và đếm `freq[x]++` khi đọc từng số.',
      'Duyệt `for (auto &[val, cnt] : freq)` — các khóa `val` tự động tăng dần.',
      'Chỉ cập nhật khi `cnt > bestCnt` (dấu lớn hơn chặt `>`) để giữ lại giá trị nhỏ nhất nếu hòa!',
    ],
    starterCode: makeThemisStarter('TANSO', 'int n;\n    cin >> n;\n    // Gợi ý: dùng map<long long, int> hoặc sort'),
    solutionCode: `#include <bits/stdc++.h>
using namespace std;

int main() {
    ios_base::sync_with_stdio(false);
    cin.tie(NULL);
    freopen("TANSO.INP", "r", stdin);
    freopen("TANSO.OUT", "w", stdout);

    int n;
    cin >> n;
    map<long long, int> freq;
    for (int i = 0; i < n; ++i) {
        long long x;
        cin >> x;
        freq[x]++;
    }
    long long bestVal = 0;
    int bestCnt = -1;
    for (auto &kv : freq) {
        if (kv.second > bestCnt) {
            bestCnt = kv.second;
            bestVal = kv.first;
        }
    }
    cout << bestVal << " " << bestCnt << "\\n";
    return 0;
}`,
    getTests: () => [
      { id: 'Test 01', subtask: 'Subtask 1', input: '7\n4 -2 4 7 -2 7 4\n', expected: '4 3', points: 0.75, isSample: true },
      { id: 'Test 02', subtask: 'Subtask 1', input: '4\n10 5 10 5\n', expected: '5 2', points: 0.75, isSample: true },
      { id: 'Test 03', subtask: 'Subtask 1', input: '1\n99\n', expected: '99 1', points: 0.75, showPreview: true },
      { id: 'Test 04', subtask: 'Subtask 1', input: '5\n0 0 1 1 2\n', expected: '0 2', points: 0.75 },
      { id: 'Test 05', subtask: 'Subtask 2', input: '6\n100000 500000 100000 500000 500000 1\n', expected: '500000 3', points: 0.75 },
      { id: 'Test 06', subtask: 'Subtask 3', input: '6\n-1000000000 1000000000 -1000000000 1000000000 5 5\n', expected: '-1000000000 2', points: 0.75 },
      { id: 'Test 07', subtask: 'Subtask 3', input: '5\n-5 -5 -5 -10 -10\n', expected: '-5 3', points: 0.75 },
      {
        id: 'Test 08',
        subtask: 'Subtask 3',
        ...lazyTest('TANSO_T8', () => {
          const N = 30000;
          const a = [];
          const m = new Map();
          let seed = 888111;
          for (let i = 0; i < N; i++) {
            seed = (seed * 1103515245 + 12345) & 0x7fffffff;
            const v = ((seed % 50) - 25) * 10000000;
            a.push(v);
            m.set(v, (m.get(v) || 0) + 1);
          }
          let bestV = 0;
          let bestC = -1;
          for (const [v, c] of [...m.entries()].sort((x, y) => x[0] - y[0])) {
            if (c > bestC) {
              bestC = c;
              bestV = v;
            }
          }
          return { input: `${N}\n${a.join(' ')}\n`, expected: `${bestV} ${bestC}` };
        }),
        points: 0.75,
      },
    ],
  },
  {
    id: 'DOIXUNG',
    title: 'Đếm xâu đối xứng (Palindrome) sau chuẩn hóa',
    topic: 'Xâu ký tự (string)',
    lessonId: 'L4',
    difficulty: 'Cơ bản → TB',
    maxScore: 6.0,
    timeLimitMs: 1000,
    statement:
      'Cho N dòng văn bản (1 ≤ N ≤ 1000, mỗi dòng dài không quá 1000 ký tự). Một dòng được gọi là "đối xứng chuẩn" nếu sau khi BỎ HẾT tất cả khoảng trắng và ký tự đặc biệt (chỉ giữ lại chữ cái A-Z, a-z và chữ số 0-9) và chuyển tất cả về chữ thường, xâu thu được đọc xuôi hay đọc ngược đều giống nhau (và khác rỗng). Đếm xem có bao nhiêu dòng là đối xứng chuẩn.',
    inputFormat: 'Dòng 1: số nguyên N. N dòng tiếp theo: mỗi dòng là một xâu ký tự.',
    outputFormat: 'Một số nguyên duy nhất là số dòng đối xứng chuẩn.',
    subtasks: [
      'Subtask 1 (50%): Xâu chỉ gồm chữ thường không có khoảng trắng',
      'Subtask 2 (50%): Xâu có cả chữ HOA, khoảng trắng, dấu câu (cần chuẩn hóa & xử lý getline)',
    ],
    samples: [
      {
        input: '3\nA man, a plan, a canal: Panama!\nTin hoc THCS\n123 321',
        output: '2',
        note: 'Dòng 1 chuẩn hóa thành "amanaplanacanalpanama" (đối xứng). Dòng 3 thành "123321" (đối xứng).',
      },
    ],
    diagnosis: {
      dataType: 'string, char',
      dataStructure: 'Chuỗi ký tự string',
      algorithm: 'Chuẩn hóa + Hai con trỏ 2 đầu (l, r) — O(tổng độ dài)',
      clue: 'Đọc nhiều dòng có khoảng trắng -> nhớ nuốt dòng thừa sau `cin >> n` bằng `getline(cin, dummy)`!',
    },
    hints: [
      'Sau `cin >> n;`, gọi `string dummy; getline(cin, dummy);` để nuốt ký tự xuống dòng còn sót.',
      'Duyệt từng ký tự `c` trong dòng: nếu `isalnum((unsigned char)c)` thì thêm `tolower((unsigned char)c)` vào xâu `clean`.',
      'Kiểm tra `!clean.empty()` và so sánh `clean[l] == clean[r]` với hai đầu `l = 0, r = clean.size() - 1`.',
    ],
    starterCode: makeThemisStarter('DOIXUNG', 'int n;\n    cin >> n;\n    string dummy; getline(cin, dummy);\n    // Đọc n dòng và đếm số dòng đối xứng chuẩn'),
    solutionCode: `#include <bits/stdc++.h>
using namespace std;

bool checkPal(const string &s) {
    string t;
    for (char c : s) {
        if (isalnum((unsigned char)c)) t.push_back((char)tolower((unsigned char)c));
    }
    if (t.empty()) return false;
    int l = 0, r = (int)t.size() - 1;
    while (l < r) {
        if (t[l] != t[r]) return false;
        l++; r--;
    }
    return true;
}

int main() {
    ios_base::sync_with_stdio(false);
    cin.tie(NULL);
    freopen("DOIXUNG.INP", "r", stdin);
    freopen("DOIXUNG.OUT", "w", stdout);

    int n;
    cin >> n;
    string dummy;
    getline(cin, dummy);
    int ans = 0;
    for (int i = 0; i < n; ++i) {
        string line;
        getline(cin, line);
        if (checkPal(line)) ans++;
    }
    cout << ans << "\\n";
    return 0;
}`,
    getTests: () => [
      { id: 'Test 01', subtask: 'Subtask 1', input: '3\nA man, a plan, a canal: Panama!\nTin hoc THCS\n123 321\n', expected: '2', points: 0.75, isSample: true },
      { id: 'Test 02', subtask: 'Subtask 1', input: '3\nabba\nabc\na\n', expected: '2', points: 0.75, showPreview: true },
      { id: 'Test 03', subtask: 'Subtask 1', input: '2\nracecar\nlevel\n', expected: '2', points: 0.75 },
      { id: 'Test 04', subtask: 'Subtask 1', input: '2\nabcd\nxyza\n', expected: '0', points: 0.75 },
      { id: 'Test 05', subtask: 'Subtask 2', input: '4\nNo lemon, no melon!\nWas it a car or a cat I saw?\n   !!!   \n0P\n', expected: '2', points: 0.75 },
      { id: 'Test 06', subtask: 'Subtask 2', input: '3\nMadam, in Eden, I am Adam.\nEva, can I see bees in a cave?\nHello World\n', expected: '1', points: 0.75 },
      { id: 'Test 07', subtask: 'Subtask 2', input: '2\n1A2b2a1\nAbBa\n', expected: '2', points: 0.75 },
      { id: 'Test 08', subtask: 'Subtask 2', input: '5\nAble was I ere I saw Elba\nStep on no pets\nRed rum, sir, is murder\nNot a palindrome\n9 8 7 8 9\n', expected: '4', points: 0.75 },
    ],
  },
  {
    id: 'SOLON',
    title: 'Tổng chữ số & Kiểm tra chia hết cho 9 của số cực lớn',
    topic: 'Xâu ký tự (Số lớn)',
    lessonId: 'L4',
    difficulty: 'Cơ bản',
    maxScore: 6.0,
    timeLimitMs: 1000,
    statement:
      'Cho một số nguyên dương N có thể có tới 10⁵ chữ số. Hãy tính tổng các chữ số của N và cho biết N có chia hết cho 9 hay không (in `YES` nếu chia hết, ngược lại in `NO`).',
    inputFormat: 'Một dòng duy nhất chứa số nguyên dương N (có tối đa 10⁵ chữ số).',
    outputFormat: 'Dòng 1: Tổng các chữ số của N.\nDòng 2: `YES` hoặc `NO`.',
    subtasks: [
      'Subtask 1 (50%): N ≤ 10¹⁸ (dùng long long vẫn qua)',
      'Subtask 2 (50%): N có tới 10⁵ chữ số (bắt buộc dùng string!)',
    ],
    samples: [
      { input: '123456789', output: '45\nYES', note: '1+2+...+9 = 45, chia hết cho 9 nên YES.' },
      { input: '100000000000000000000000001', output: '2\nNO', note: 'Số có 27 chữ số, vượt long long -> tổng = 2 -> NO.' },
    ],
    diagnosis: {
      dataType: 'string cho N, long long/int cho tổng chữ số',
      dataStructure: 'Chuỗi string',
      algorithm: 'Duyệt tuyến tính từng ký tự — O(|s|)',
      clue: 'Số có > 18 chữ số -> đọc vào `string`, tuyệt đối không dùng `long long`!',
    },
    hints: [
      'Đọc số lớn bằng `string s; cin >> s;`',
      'Duyệt `for (char c : s) if (isdigit(c)) sum += (c - \'0\');`',
      'Một số chia hết cho 9 khi và chỉ khi tổng các chữ số của nó chia hết cho 9.',
    ],
    starterCode: makeThemisStarter('SOLON', 'string s;\n    cin >> s;\n    // Tính tổng chữ số và kiểm tra chia hết cho 9'),
    solutionCode: `#include <bits/stdc++.h>
using namespace std;

int main() {
    ios_base::sync_with_stdio(false);
    cin.tie(NULL);
    freopen("SOLON.INP", "r", stdin);
    freopen("SOLON.OUT", "w", stdout);

    string s;
    cin >> s;
    long long sum = 0;
    for (char c : s) {
        if (c >= '0' && c <= '9') sum += (c - '0');
    }
    cout << sum << "\\n";
    cout << (sum % 9 == 0 ? "YES" : "NO") << "\\n";
    return 0;
}`,
    getTests: () => [
      { id: 'Test 01', subtask: 'Subtask 1', input: '123456789\n', expected: '45\nYES', points: 0.75, isSample: true },
      { id: 'Test 02', subtask: 'Subtask 2', input: '100000000000000000000000001\n', expected: '2\nNO', points: 0.75, isSample: true },
      { id: 'Test 03', subtask: 'Subtask 1', input: '9\n', expected: '9\nYES', points: 0.75, showPreview: true },
      { id: 'Test 04', subtask: 'Subtask 1', input: '100000000000000008\n', expected: '9\nYES', points: 0.75 },
      { id: 'Test 05', subtask: 'Subtask 2', input: '9'.repeat(50) + '\n', expected: '450\nYES', points: 0.75 },
      { id: 'Test 06', subtask: 'Subtask 2', input: '1' + '0'.repeat(1000) + '7\n', expected: '8\nNO', points: 0.75 },
      { id: 'Test 07', subtask: 'Subtask 2', input: '123456789'.repeat(2000) + '\n', expected: '90000\nYES', points: 0.75 },
      { id: 'Test 08', subtask: 'Subtask 2', input: '9'.repeat(50000) + '1\n', expected: '450001\nNO', points: 0.75 },
    ],
  },
  {
    id: 'TONGDOAN',
    title: 'Truy vấn tổng đoạn [L, R] (Prefix Sum)',
    topic: 'Mảng cộng dồn (Prefix Sum)',
    lessonId: 'L5',
    difficulty: 'Trung bình',
    maxScore: 7.0,
    timeLimitMs: 1000,
    statement:
      'Cho dãy N số nguyên a[1], a[2], ..., a[N] (1 ≤ N ≤ 10⁵, |a[i]| ≤ 10⁹) và Q câu hỏi (1 ≤ Q ≤ 10⁵). Mỗi câu hỏi gồm hai chỉ số L, R (1 ≤ L ≤ R ≤ N), hãy tính tổng a[L] + a[L+1] + ... + a[R].',
    inputFormat: 'Dòng 1: N và Q.\nDòng 2: N số nguyên a[1..N].\nQ dòng tiếp theo: mỗi dòng hai số L, R.',
    outputFormat: 'Gồm Q dòng, mỗi dòng là tổng của đoạn [L, R] tương ứng.',
    subtasks: [
      'Subtask 1 (40%): N, Q ≤ 1000 (vòng for trực tiếp vẫn qua)',
      'Subtask 2 (30%): N, Q ≤ 2×10⁴, |a[i]| ≤ 10⁴',
      'Subtask 3 (30%): N, Q ≤ 10⁵, |a[i]| ≤ 10⁹ (cần Prefix Sum + long long)',
    ],
    samples: [
      { input: '5 3\n2 -1 4 7 -3\n1 3\n2 5\n4 4', output: '5\n7\n7', note: '[1,3]: 2-1+4=5; [2,5]: -1+4+7-3=7; [4,4]: 7.' },
    ],
    diagnosis: {
      dataType: 'vector<long long> (tổng lên tới 10¹⁴)',
      dataStructure: 'Mảng cộng dồn pref[0..N]',
      algorithm: 'Prefix Sum — O(N + Q)',
      clue: 'Q ≤ 10⁵ truy vấn tổng trên mảng không đổi -> `pref[r] - pref[l - 1]`!',
    },
    hints: [
      'Khai báo `vector<long long> pref(n + 1, 0);` (đánh chỉ số từ 1 đến n).',
      'Khi đọc `x` ở vị trí `i`, cập nhật `pref[i] = pref[i - 1] + x;`.',
      'Với mỗi truy vấn `l, r`, in ra `pref[r] - pref[l - 1]` kèm `"\\n"` (đừng dùng `endl`!).',
    ],
    starterCode: makeThemisStarter('TONGDOAN', 'int n, q;\n    cin >> n >> q;\n    // Dùng Mảng cộng dồn long long'),
    solutionCode: `#include <bits/stdc++.h>
using namespace std;

int main() {
    ios_base::sync_with_stdio(false);
    cin.tie(NULL);
    freopen("TONGDOAN.INP", "r", stdin);
    freopen("TONGDOAN.OUT", "w", stdout);

    int n, q;
    cin >> n >> q;
    vector<long long> pref(n + 1, 0);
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
    getTests: () => [
      { id: 'Test 01', subtask: 'Subtask 1', input: '5 3\n2 -1 4 7 -3\n1 3\n2 5\n4 4\n', expected: '5\n7\n7', points: 0.85, isSample: true },
      { id: 'Test 02', subtask: 'Subtask 1', input: '1 1\n-1000000000\n1 1\n', expected: '-1000000000', points: 0.85, showPreview: true },
      { id: 'Test 03', subtask: 'Subtask 1', input: '4 2\n1000000000 1000000000 1000000000 1000000000\n1 4\n2 4\n', expected: '4000000000\n3000000000', points: 0.9 },
      { id: 'Test 04', subtask: 'Subtask 1', input: '6 3\n-5 -5 -5 -5 -5 -5\n1 6\n2 4\n6 6\n', expected: '-30\n-15\n-5', points: 0.9 },
      { id: 'Test 05', subtask: 'Subtask 2', ...lazyTest('TONGDOAN_T5', () => genPrefixSumLarge(500, 500)), points: 0.85 },
      { id: 'Test 06', subtask: 'Subtask 2', ...lazyTest('TONGDOAN_T6', () => genPrefixSumLarge(3000, 3000)), points: 0.85 },
      { id: 'Test 07', subtask: 'Subtask 3', ...lazyTest('TONGDOAN_T7', () => genPrefixSumLarge(15000, 15000)), points: 0.9 },
      { id: 'Test 08', subtask: 'Subtask 3', ...lazyTest('TONGDOAN_T8', () => genPrefixSumLarge(30000, 30000)), points: 0.9 },
    ],
  },
  {
    id: 'TANGDOAN',
    title: 'Cập nhật cộng X trên nhiều đoạn [L, R] (Mảng hiệu)',
    topic: 'Mảng hiệu (Difference Array)',
    lessonId: 'L5',
    difficulty: 'Trung bình',
    maxScore: 7.0,
    timeLimitMs: 1000,
    statement:
      'Ban đầu có dãy N phần tử đều bằng 0 (1 ≤ N ≤ 10⁵). Có Q thao tác (1 ≤ Q ≤ 10⁵), mỗi thao tác cho 3 số L, R, X (1 ≤ L ≤ R ≤ N, |X| ≤ 10⁹): cộng thêm X vào tất cả phần tử từ vị trí L đến R. Sau khi thực hiện HẾT Q thao tác, hãy in ra giá trị LỚN NHẤT trong dãy.',
    inputFormat: 'Dòng 1: N và Q.\nQ dòng tiếp theo: mỗi dòng ba số L, R, X.',
    outputFormat: 'Một số nguyên duy nhất là giá trị lớn nhất trong dãy sau Q thao tác.',
    subtasks: [
      'Subtask 1 (40%): N, Q ≤ 1000',
      'Subtask 2 (30%): N, Q ≤ 10⁴',
      'Subtask 3 (30%): N, Q ≤ 10⁵ (bắt buộc Mảng hiệu O(N + Q) + long long)',
    ],
    samples: [
      { input: '5 3\n1 3 5\n2 5 2\n3 4 -1', output: '7', note: 'Dãy cuối: [5, 7, 6, 1, 2] -> lớn nhất là 7.' },
    ],
    diagnosis: {
      dataType: 'vector<long long> cỡ N + 2',
      dataStructure: 'Mảng hiệu (Difference Array)',
      algorithm: 'Cập nhật 2 đầu O(1) + Cộng dồn cuối O(N)',
      clue: 'Nhiều thao tác cộng hàng loạt lên đoạn [L, R] rồi mới hỏi kết quả cuối cùng!',
    },
    hints: [
      'Khai báo `vector<long long> diff(n + 2, 0);`.',
      'Mỗi thao tác `(l, r, x)`: thực hiện `diff[l] += x; diff[r + 1] -= x;`.',
      'Cuối cùng duyệt `i` từ 1 đến `n`: `cur += diff[i]; ans = max(ans, cur);` (nhớ khởi tạo `ans = LLONG_MIN` phòng trường hợp mọi phần tử đều âm!).',
    ],
    starterCode: makeThemisStarter('TANGDOAN', 'int n, q;\n    cin >> n >> q;\n    // Dùng Mảng hiệu vector<long long> diff(n + 2, 0)'),
    solutionCode: `#include <bits/stdc++.h>
using namespace std;

int main() {
    ios_base::sync_with_stdio(false);
    cin.tie(NULL);
    freopen("TANGDOAN.INP", "r", stdin);
    freopen("TANGDOAN.OUT", "w", stdout);

    int n, q;
    cin >> n >> q;
    vector<long long> diff(n + 2, 0);
    while (q--) {
        int l, r;
        long long x;
        cin >> l >> r >> x;
        diff[l] += x;
        diff[r + 1] -= x;
    }
    long long cur = 0, ans = LLONG_MIN;
    for (int i = 1; i <= n; ++i) {
        cur += diff[i];
        ans = max(ans, cur);
    }
    cout << ans << "\\n";
    return 0;
}`,
    getTests: () => [
      { id: 'Test 01', subtask: 'Subtask 1', input: '5 3\n1 3 5\n2 5 2\n3 4 -1\n', expected: '7', points: 0.85, isSample: true },
      { id: 'Test 02', subtask: 'Subtask 1', input: '4 2\n1 4 -10\n2 3 -5\n', expected: '-10', points: 0.85, showPreview: true },
      { id: 'Test 03', subtask: 'Subtask 1', input: '3 2\n1 3 1000000000\n1 3 1000000000\n', expected: '2000000000', points: 0.9 },
      { id: 'Test 04', subtask: 'Subtask 1', input: '5 2\n1 5 1000000000\n5 5 1000000000\n', expected: '2000000000', points: 0.9 },
      { id: 'Test 05', subtask: 'Subtask 2', ...lazyTest('TANGDOAN_T5', () => genDiffArrayLarge(1000, 1000)), points: 0.85 },
      { id: 'Test 06', subtask: 'Subtask 2', ...lazyTest('TANGDOAN_T6', () => genDiffArrayLarge(5000, 5000)), points: 0.85 },
      { id: 'Test 07', subtask: 'Subtask 3', ...lazyTest('TANGDOAN_T7', () => genDiffArrayLarge(20000, 20000)), points: 0.9 },
      { id: 'Test 08', subtask: 'Subtask 3', ...lazyTest('TANGDOAN_T8', () => genDiffArrayLarge(35000, 35000)), points: 0.9 },
    ],
  },
  {
    id: 'CATGO',
    title: 'Cắt gỗ lấy đủ M mét (Nhị phân trên đáp án)',
    topic: 'Tìm kiếm nhị phân trên đáp án',
    lessonId: 'L6',
    difficulty: 'Trung bình → Nâng cao',
    maxScore: 7.0,
    timeLimitMs: 1000,
    statement:
      'Có N cây gỗ (1 ≤ N ≤ 10⁵), cây thứ i có chiều cao h[i] (1 ≤ h[i] ≤ 10⁹). Ta đặt máy cưa ở độ cao nguyên H ≥ 0 để cắt phần ngọn cao hơn H của tất cả các cây. Hãy tìm độ cao H LỚN NHẤT sao cho tổng lượng gỗ thu được ít nhất bằng M (đảm bảo tổng chiều cao tất cả cây ≥ M).',
    inputFormat: 'Dòng 1: N và M (1 ≤ M ≤ 2×10¹⁴).\nDòng 2: N số nguyên h[1..N].',
    outputFormat: 'Một số nguyên duy nhất là độ cao H lớn nhất tìm được.',
    subtasks: [
      'Subtask 1 (40%): N ≤ 1000, h[i] ≤ 1000 (thử từng H vẫn qua)',
      'Subtask 2 (30%): N ≤ 10⁴, h[i] ≤ 10⁶',
      'Subtask 3 (30%): N ≤ 10⁵, h[i] ≤ 10⁹ (cần Nhị phân trên đáp án + long long)',
    ],
    samples: [
      { input: '4 7\n20 15 10 17', output: '15', note: 'Đặt H = 15: thu được (20-15) + 0 + 0 + (17-15) = 7 mét gỗ.' },
    ],
    diagnosis: {
      dataType: 'long long (M và tổng gỗ tới 2×10¹⁴)',
      dataStructure: 'vector<long long>',
      algorithm: 'Tìm kiếm nhị phân trên đáp án — O(N log(maxH))',
      clue: 'Tìm H LỚN NHẤT thỏa tổng ≥ M, tính đơn điệu: H càng nhỏ gỗ càng nhiều!',
    },
    hints: [
      'Đặt khoảng tìm kiếm `L = 0, R = max(h[i])`.',
      'Viết hàm `bool check(long long H)` cộng tất cả `max(0LL, h[i] - H)` và kiểm tra `>= M`.',
      'Nếu `check(mid)` đúng -> lưu `ans = mid` và thử nâng lưỡi cưa `L = mid + 1`; ngược lại hạ xuống `R = mid - 1`.',
    ],
    starterCode: makeThemisStarter('CATGO', 'int n; long long m;\n    cin >> n >> m;\n    // Gợi ý: Chặt nhị phân trên độ cao H từ 0 đến max(h)'),
    solutionCode: `#include <bits/stdc++.h>
using namespace std;

int main() {
    ios_base::sync_with_stdio(false);
    cin.tie(NULL);
    freopen("CATGO.INP", "r", stdin);
    freopen("CATGO.OUT", "w", stdout);

    int n;
    long long m;
    cin >> n >> m;
    vector<long long> a(n);
    long long maxH = 0;
    for (int i = 0; i < n; ++i) {
        cin >> a[i];
        maxH = max(maxH, a[i]);
    }
    auto check = [&](long long H) {
        long long w = 0;
        for (long long x : a) {
            if (x > H) w += x - H;
            if (w >= m) return true;
        }
        return w >= m;
    };
    long long L = 0, R = maxH, ans = 0;
    while (L <= R) {
        long long mid = L + (R - L) / 2;
        if (check(mid)) {
            ans = mid;
            L = mid + 1;
        } else {
            R = mid - 1;
        }
    }
    cout << ans << "\\n";
    return 0;
}`,
    getTests: () => [
      { id: 'Test 01', subtask: 'Subtask 1', input: '4 7\n20 15 10 17\n', expected: '15', points: 0.85, isSample: true },
      { id: 'Test 02', subtask: 'Subtask 1', input: '5 20\n4 42 40 26 46\n', expected: '36', points: 0.85, showPreview: true },
      { id: 'Test 03', subtask: 'Subtask 1', input: '3 15\n5 5 5\n', expected: '0', points: 0.9 },
      { id: 'Test 04', subtask: 'Subtask 1', input: '1 1\n100\n', expected: '99', points: 0.9 },
      { id: 'Test 05', subtask: 'Subtask 2', input: '4 3000000000\n1000000000 1000000000 1000000000 1000000000\n', expected: '250000000', points: 0.85 },
      { id: 'Test 06', subtask: 'Subtask 2', ...lazyTest('CATGO_T6', () => genCatGoLarge(2000, 100000000000)), points: 0.85 },
      { id: 'Test 07', subtask: 'Subtask 3', ...lazyTest('CATGO_T7', () => genCatGoLarge(15000, 2000000000000)), points: 0.9 },
      { id: 'Test 08', subtask: 'Subtask 3', ...lazyTest('CATGO_T8', () => genCatGoLarge(30000, 5000000000000)), points: 0.9 },
    ],
  },
  {
    id: 'DEMCAP',
    title: 'Đếm số cặp (i < j) có tổng a[i] + a[j] = K',
    topic: 'Map / Binary Search',
    lessonId: 'L6',
    difficulty: 'Trung bình',
    maxScore: 7.0,
    timeLimitMs: 1000,
    statement:
      'Cho dãy N số nguyên (1 ≤ N ≤ 10⁵, |a[i]| ≤ 10⁹) và số nguyên K (|K| ≤ 2×10⁹). Hãy đếm số cặp chỉ số (i, j) thỏa mãn 1 ≤ i < j ≤ N và a[i] + a[j] = K.',
    inputFormat: 'Dòng 1: N và K.\nDòng 2: N số nguyên a[1..N].',
    outputFormat: 'Một số nguyên duy nhất là số cặp tìm được (có thể vượt int -> dùng long long!).',
    subtasks: [
      'Subtask 1 (40%): N ≤ 1000 (2 vòng for ăn điểm)',
      'Subtask 2 (30%): N ≤ 10⁴',
      'Subtask 3 (30%): N ≤ 10⁵ (cần map hoặc sort + binary search + kết quả long long)',
    ],
    samples: [
      { input: '5 6\n1 5 7 -1 5', output: '3', note: 'Các cặp tổng = 6: (1,5) ở vị trí (1,2), (1,5) ở (1,5), và (7,-1) ở (3,4) -> 3 cặp.' },
    ],
    diagnosis: {
      dataType: 'long long cho biến đếm `ans` (tối đa N*(N-1)/2 ≈ 5×10⁹ > int!)',
      dataStructure: 'map<long long, long long>',
      algorithm: 'Ánh xạ tần số trực tuyến — O(N log N)',
      clue: 'Đếm cặp i < j thỏa a[i] + a[j] = K -> duyệt x, cộng freq[K - x] rồi mới tăng freq[x]++!',
    },
    hints: [
      'Với mỗi số `x` đang xét, ta cần biết đã có bao nhiêu số `K - x` đứng TRƯỚC nó.',
      'Dùng `map<long long, long long> freq;` -> cộng `if (freq.count(K - x)) ans += freq[K - x];` rồi `freq[x]++;`.',
      'QUAN TRỌNG: nếu cả 100.000 số đều bằng K/2 thì `ans` lên tới ~5×10⁹ -> bắt buộc `long long ans = 0;`!',
    ],
    starterCode: makeThemisStarter('DEMCAP', 'int n; long long k;\n    cin >> n >> k;\n    // Đếm số cặp (i < j) có a[i] + a[j] = k'),
    solutionCode: `#include <bits/stdc++.h>
using namespace std;

int main() {
    ios_base::sync_with_stdio(false);
    cin.tie(NULL);
    freopen("DEMCAP.INP", "r", stdin);
    freopen("DEMCAP.OUT", "w", stdout);

    int n;
    long long k;
    cin >> n >> k;
    map<long long, long long> freq;
    long long ans = 0;
    for (int i = 0; i < n; ++i) {
        long long x;
        cin >> x;
        auto it = freq.find(k - x);
        if (it != freq.end()) ans += it->second;
        freq[x]++;
    }
    cout << ans << "\\n";
    return 0;
}`,
    getTests: () => [
      { id: 'Test 01', subtask: 'Subtask 1', input: '5 6\n1 5 7 -1 5\n', expected: '3', points: 0.85, isSample: true },
      { id: 'Test 02', subtask: 'Subtask 1', input: '4 4\n2 2 2 2\n', expected: '6', points: 0.85, showPreview: true },
      { id: 'Test 03', subtask: 'Subtask 1', input: '3 10\n1 2 3\n', expected: '0', points: 0.9 },
      { id: 'Test 04', subtask: 'Subtask 1', input: '6 0\n-3 3 -3 3 0 0\n', expected: '5', points: 0.9 },
      { id: 'Test 05', subtask: 'Subtask 2', ...lazyTest('DEMCAP_T5', () => genDemCapLarge(2000, 100)), points: 0.85 },
      { id: 'Test 06', subtask: 'Subtask 2', ...lazyTest('DEMCAP_T6', () => genDemCapLarge(10000, -50)), points: 0.85 },
      { id: 'Test 07', subtask: 'Subtask 3', ...lazyTest('DEMCAP_T7', () => genDemCapLarge(30000, 250)), points: 0.9 },
      {
        id: 'Test 08',
        subtask: 'Subtask 3',
        ...lazyTest('DEMCAP_T8', () => {
          const N = 70000;
          const ans = (BigInt(N) * BigInt(N - 1)) / 2n; // 2,449,965,000 > int!
          return { input: `${N} 10\n${Array(N).fill('5').join(' ')}\n`, expected: ans.toString() };
        }),
        points: 0.9,
      },
    ],
  },
  {
    id: 'DAYCON',
    title: 'Độ dài dãy con liên tiếp dài nhất có tổng ≤ S',
    topic: 'Hai con trỏ & Cửa sổ trượt',
    lessonId: 'L7',
    difficulty: 'Trung bình',
    maxScore: 7.0,
    timeLimitMs: 1000,
    statement:
      'Cho dãy gồm N số nguyên DƯƠNG a[1], a[2], ..., a[N] (1 ≤ N ≤ 10⁵, 1 ≤ a[i] ≤ 10⁹) và số nguyên dương S (1 ≤ S ≤ 10¹⁴). Hãy tìm độ dài lớn nhất của một đoạn con liên tiếp sao cho tổng các phần tử trong đoạn không vượt quá S. Nếu không có đoạn nào thỏa mãn, in ra 0.',
    inputFormat: 'Dòng 1: N và S.\nDòng 2: N số nguyên dương a[1..N].',
    outputFormat: 'Một số nguyên duy nhất là độ dài lớn nhất tìm được.',
    subtasks: [
      'Subtask 1 (40%): N ≤ 1000 (2 vòng for ăn điểm)',
      'Subtask 2 (30%): N ≤ 10⁴',
      'Subtask 3 (30%): N ≤ 10⁵ (cần Hai con trỏ / Cửa sổ trượt O(N))',
    ],
    samples: [
      { input: '7 7\n2 1 5 1 3 2 4', output: '3', note: 'Đoạn [1, 3, 2] có tổng = 6 ≤ 7, độ dài 3 (dài nhất).' },
    ],
    diagnosis: {
      dataType: 'long long cho S, sum, a[i]',
      dataStructure: 'vector<long long> + cửa sổ [L, R]',
      algorithm: 'Hai con trỏ / Cửa sổ trượt — O(N)',
      clue: 'Đoạn con LIÊN TIẾP + số nguyên DƯƠNG + tổng ≤ S -> Cửa sổ trượt O(N)!',
    },
    hints: [
      'Duy trì 2 chỉ số `L = 0` và `R` chạy từ `0` đến `n - 1`, cùng tổng `sum` của đoạn `[L, R]`.',
      'Mỗi bước cộng `sum += a[R]`. Chừng nào `sum > S`, trừ `sum -= a[L]` và tăng `L++`.',
      'Cập nhật `ans = max(ans, R - L + 1)`. Nhớ KHÔNG sắp xếp mảng vì đề yêu cầu đoạn con liên tiếp!',
    ],
    starterCode: makeThemisStarter('DAYCON', 'int n; long long S;\n    cin >> n >> S;\n    // Kỹ thuật Hai con trỏ / Cửa sổ trượt [L, R]'),
    solutionCode: `#include <bits/stdc++.h>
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
        sum += a[R];
        while (sum > S && L <= R) {
            sum -= a[L];
            L++;
        }
        ans = max(ans, R - L + 1);
    }
    cout << ans << "\\n";
    return 0;
}`,
    getTests: () => [
      { id: 'Test 01', subtask: 'Subtask 1', input: '7 7\n2 1 5 1 3 2 4\n', expected: '3', points: 0.85, isSample: true },
      { id: 'Test 02', subtask: 'Subtask 1', input: '4 3\n5 6 7 8\n', expected: '0', points: 0.85, showPreview: true },
      { id: 'Test 03', subtask: 'Subtask 1', input: '5 100\n10 20 30 15 25\n', expected: '5', points: 0.9 },
      { id: 'Test 04', subtask: 'Subtask 1', input: '6 10\n10 1 1 1 1 1\n', expected: '5', points: 0.9 },
      { id: 'Test 05', subtask: 'Subtask 2', input: '4 3000000000\n1000000000 1000000000 1000000000 1000000000\n', expected: '3', points: 0.85 },
      { id: 'Test 06', subtask: 'Subtask 2', ...lazyTest('DAYCON_T6', () => genTwoPointersLarge(2000, 5000000)), points: 0.85 },
      { id: 'Test 07', subtask: 'Subtask 3', ...lazyTest('DAYCON_T7', () => genTwoPointersLarge(20000, 50000000)), points: 0.9 },
      { id: 'Test 08', subtask: 'Subtask 3', ...lazyTest('DAYCON_T8', () => genTwoPointersLarge(40000, 120000000)), points: 0.9 },
    ],
  },
  {
    id: 'XEPPHONG',
    title: 'Xếp tối đa cuộc họp không chồng lấn (Tham lam)',
    topic: 'Tham lam (Greedy) & Sort',
    lessonId: 'L8',
    difficulty: 'Trung bình',
    maxScore: 7.0,
    timeLimitMs: 1000,
    statement:
      'Có N cuộc họp (1 ≤ N ≤ 10⁵), cuộc họp thứ i diễn ra trong khoảng [s_i, e_i] (0 ≤ s_i < e_i ≤ 10⁹). Chỉ có 1 phòng họp duy nhất; hai cuộc họp được coi là không chồng lấn nếu thời điểm bắt đầu cuộc họp sau ≥ thời điểm kết thúc cuộc họp trước. Hãy chọn NHIỀU cuộc họp nhất có thể.',
    inputFormat: 'Dòng 1: số nguyên N.\nN dòng tiếp theo: mỗi dòng hai số s_i và e_i.',
    outputFormat: 'Một số nguyên duy nhất là số cuộc họp tối đa chọn được.',
    subtasks: [
      'Subtask 1 (40%): N ≤ 1000',
      'Subtask 2 (60%): N ≤ 10⁵ (cần Sort tăng theo e_i + Tham lam O(N log N))',
    ],
    samples: [
      { input: '4\n1 5\n4 6\n5 9\n2 3', output: '2', note: 'Chọn [2, 3] và [5, 9] (hoặc [1, 5] và [5, 9]) -> tối đa 2 cuộc họp.' },
    ],
    diagnosis: {
      dataType: 'int / long long',
      dataStructure: 'vector<pair<int, int>> hoặc struct { s, e }',
      algorithm: 'Tham lam + Sort tăng dần theo thời gian kết thúc `e` — O(N log N)',
      clue: 'Chọn nhiều đoạn không giao nhau nhất -> LUÔN sắp xếp theo điểm kết thúc `e` tăng dần!',
    },
    hints: [
      'Lưu mỗi cuộc họp vào `struct Meeting { int s, e; };` để không bị tách rời khi sắp xếp.',
      'Sắp xếp tăng dần theo `e` (nếu `e` bằng nhau thì theo `s` tăng dần).',
      'Giữ biến `lastEnd = -1`. Duyệt qua từng cuộc họp: nếu `m.s >= lastEnd` thì `ans++` và `lastEnd = m.e`.',
    ],
    starterCode: makeThemisStarter('XEPPHONG', 'int n;\n    cin >> n;\n    // Sắp xếp tăng dần theo thời gian kết thúc e_i rồi Tham lam'),
    solutionCode: `#include <bits/stdc++.h>
using namespace std;

struct Meeting {
    int s, e;
};

int main() {
    ios_base::sync_with_stdio(false);
    cin.tie(NULL);
    freopen("XEPPHONG.INP", "r", stdin);
    freopen("XEPPHONG.OUT", "w", stdout);

    int n;
    cin >> n;
    vector<Meeting> a(n);
    for (int i = 0; i < n; ++i) cin >> a[i].s >> a[i].e;
    sort(a.begin(), a.end(), [](const Meeting &x, const Meeting &y) {
        if (x.e != y.e) return x.e < y.e;
        return x.s < y.s;
    });
    int ans = 0, lastEnd = -1;
    for (auto &m : a) {
        if (m.s >= lastEnd) {
            ans++;
            lastEnd = m.e;
        }
    }
    cout << ans << "\\n";
    return 0;
}`,
    getTests: () => [
      { id: 'Test 01', subtask: 'Subtask 1', input: '4\n1 5\n4 6\n5 9\n2 3\n', expected: '2', points: 0.85, isSample: true },
      { id: 'Test 02', subtask: 'Subtask 1', input: '3\n1 5\n4 6\n5 9\n', expected: '2', points: 0.85, showPreview: true },
      { id: 'Test 03', subtask: 'Subtask 1', input: '5\n1 2\n2 3\n3 4\n4 5\n5 6\n', expected: '5', points: 0.9 },
      { id: 'Test 04', subtask: 'Subtask 1', input: '4\n0 100\n1 2\n3 4\n5 6\n', expected: '3', points: 0.9 },
      { id: 'Test 05', subtask: 'Subtask 2', input: '3\n0 1000000000\n0 500000000\n500000000 1000000000\n', expected: '2', points: 0.85 },
      { id: 'Test 06', subtask: 'Subtask 2', ...lazyTest('XEPPHONG_T6', () => genMeetingsLarge(1000)), points: 0.85 },
      { id: 'Test 07', subtask: 'Subtask 2', ...lazyTest('XEPPHONG_T7', () => genMeetingsLarge(10000)), points: 0.9 },
      { id: 'Test 08', subtask: 'Subtask 2', ...lazyTest('XEPPHONG_T8', () => genMeetingsLarge(25000)), points: 0.9 },
    ],
  },
  {
    id: 'NGOACDUNG',
    title: 'Kiểm tra biểu thức dấu ngoặc đúng (Stack STL)',
    topic: 'Cấu trúc dữ liệu Stack',
    lessonId: 'L8',
    difficulty: 'Trung bình',
    maxScore: 6.0,
    timeLimitMs: 1000,
    statement:
      'Cho T xâu ký tự (1 ≤ T ≤ 100, tổng độ dài ≤ 10⁵), mỗi xâu chỉ gồm các ký tự ngoặc `(`, `)`, `[`, `]`, `{`, `}`. Với mỗi xâu, kiểm tra xem dãy ngoặc có hợp lệ (đóng mở đúng cặp và đúng thứ tự lồng nhau) hay không. In `YES` nếu hợp lệ, ngược lại in `NO`.',
    inputFormat: 'Dòng 1: số nguyên T.\nT dòng tiếp theo: mỗi dòng một xâu dấu ngoặc.',
    outputFormat: 'Gồm T dòng, mỗi dòng in `YES` hoặc `NO`.',
    subtasks: [
      'Subtask 1 (50%): Chỉ gồm ngoặc tròn `(` và `)`',
      'Subtask 2 (50%): Gồm cả 3 loại ngoặc `()`, `[]`, `{}` (cần dùng stack<char>)',
    ],
    samples: [
      { input: '3\n({[]})\n([)]\n((()))[]', output: 'YES\nNO\nYES', note: 'Xâu 2 sai vì [ đóng trước ( nhưng ] lại đóng sau ).' },
    ],
    diagnosis: {
      dataType: 'string, char',
      dataStructure: 'stack<char>',
      algorithm: 'Duyệt kết hợp Ngăn xếp LIFO — O(|s|)',
      clue: 'Ngoặc mở sau cùng phải được đóng đầu tiên -> đặc trưng kinh điển của `stack`!',
    },
    hints: [
      'Gặp ngoặc mở `(`, `[`, `{` thì `st.push(c)`.',
      'Gặp ngoặc đóng `)`, `]`, `}`: nếu `st.empty()` hoặc đỉnh `st.top()` không khớp cặp -> trả về `NO` ngay; ngược lại `st.pop()`.',
      'Sau khi duyệt hết xâu, xâu hợp lệ khi và chỉ khi `st.empty()` (không còn ngoặc mở thừa!).',
    ],
    starterCode: makeThemisStarter('NGOACDUNG', 'int T;\n    cin >> T;\n    while (T--) {\n        string s; cin >> s;\n        // Dùng stack<char> kiểm tra\n    }'),
    solutionCode: `#include <bits/stdc++.h>
using namespace std;

bool ok(const string &s) {
    stack<char> st;
    for (char c : s) {
        if (c == '(' || c == '[' || c == '{') st.push(c);
        else {
            if (st.empty()) return false;
            char top = st.top();
            if ((c == ')' && top != '(') || (c == ']' && top != '[') || (c == '}' && top != '{'))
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
        cout << (ok(s) ? "YES" : "NO") << "\\n";
    }
    return 0;
}`,
    getTests: () => [
      { id: 'Test 01', subtask: 'Subtask 1', input: '3\n({[]})\n([)]\n((()))[]\n', expected: 'YES\nNO\nYES', points: 0.75, isSample: true },
      { id: 'Test 02', subtask: 'Subtask 1', input: '4\n()\n)((\n(()())\n(((\n', expected: 'YES\nNO\nYES\nNO', points: 0.75, showPreview: true },
      { id: 'Test 03', subtask: 'Subtask 1', input: '2\n(()(()))\n())(\n', expected: 'YES\nNO', points: 0.75 },
      { id: 'Test 04', subtask: 'Subtask 1', input: '2\n(\n)\n', expected: 'NO\nNO', points: 0.75 },
      { id: 'Test 05', subtask: 'Subtask 2', input: '3\n{[()()]}\n{[}(])\n[]{}()\n', expected: 'YES\nNO\nYES', points: 0.75 },
      { id: 'Test 06', subtask: 'Subtask 2', input: '2\n({[({})]})\n({[({})]}\n', expected: 'YES\nNO', points: 0.75 },
      { id: 'Test 07', subtask: 'Subtask 2', input: '2\n' + '('.repeat(5000) + ')'.repeat(5000) + '\n' + '(['.repeat(3000) + '])'.repeat(3000) + '\n', expected: 'YES\nYES', points: 0.75 },
      { id: 'Test 08', subtask: 'Subtask 2', input: '2\n' + '{'.repeat(5000) + ']'.repeat(5000) + '\n' + '()[]{}'.repeat(2000) + '\n', expected: 'NO\nYES', points: 0.75 },
    ],
  },
  {
    id: 'TRAMCB',
    title: 'Đặt K trạm cảm biến phủ hết N điểm (Đặc sản HCM)',
    topic: 'Nhị phân trên đáp án + Tham lam',
    lessonId: 'L6',
    difficulty: 'Nâng cao',
    maxScore: 7.0,
    timeLimitMs: 1000,
    statement:
      'Trên một trục đường thẳng có N điểm cần theo dõi tại tọa độ nguyên x[1], x[2], ..., x[N] (1 ≤ N ≤ 10⁵, 0 ≤ x[i] ≤ 10⁹). Em được trang bị tối đa K trạm cảm biến (1 ≤ K ≤ N), mỗi trạm khi đặt ở vị trí P với bán kính R sẽ phủ được toàn bộ đoạn [P - R, P + R] (tức phủ được một đoạn dài 2×R). Hãy tìm bán kính nguyên không âm R NHỎ NHẤT để dùng không quá K trạm mà vẫn phủ hết cả N điểm.',
    inputFormat: 'Dòng 1: N và K.\nDòng 2: N số nguyên x[1..N] (chưa chắc đã sắp xếp).',
    outputFormat: 'Một số nguyên duy nhất là bán kính R nhỏ nhất.',
    subtasks: [
      'Subtask 1 (40%): N ≤ 100, K ≤ 2',
      'Subtask 2 (30%): N ≤ 2000, x[i] ≤ 10⁶',
      'Subtask 3 (30%): N ≤ 10⁵, x[i] ≤ 10⁹ (cần Sort + BS on Answer + Greedy)',
    ],
    samples: [
      { input: '5 2\n1 10 3 14 2', output: '2', note: 'Sắp xếp: 1, 2, 3, 10, 14. Với R = 2: trạm 1 ở pos=3 phủ [1,5]; trạm 2 ở pos=12 phủ [10,14] -> phủ hết bằng 2 trạm!' },
    ],
    diagnosis: {
      dataType: 'long long (vì x[i] + 2*R có thể vượt 2×10⁹!)',
      dataStructure: 'vector<long long> đã sort tăng dần',
      algorithm: 'Sort + Nhị phân trên đáp án R + Tham lam — O(N log(10⁹))',
      clue: 'Tìm bán kính R NHỎ NHẤT sao cho K trạm phủ hết -> chặt nhị phân R + Tham lam đặt trạm từ trái sang phải!',
    },
    hints: [
      'Đừng quên `sort(x.begin(), x.end());` trước tiên!',
      'Viết hàm `bool check(long long R)`: khởi tạo `used = 0, cover = -1`. Duyệt từng `pos` trong `x`: nếu `pos > cover` thì bắt buộc đặt 1 trạm mới (`used++`) phủ tới `cover = pos + 2 * R`. Trả về `used <= K`.',
      'Chặt nhị phân `L = 0, R = (x.back() - x.front() + 1) / 2`. Nếu `check(mid)` đúng -> lưu `ans = mid`, thu nhỏ `R = mid - 1`; ngược lại `L = mid + 1`.',
    ],
    starterCode: makeThemisStarter('TRAMCB', 'int n, k;\n    cin >> n >> k;\n    // Sort tọa độ -> Chặt nhị phân R -> Kiểm tra bằng Tham lam'),
    solutionCode: `#include <bits/stdc++.h>
using namespace std;

int main() {
    ios_base::sync_with_stdio(false);
    cin.tie(NULL);
    freopen("TRAMCB.INP", "r", stdin);
    freopen("TRAMCB.OUT", "w", stdout);

    int n, k;
    cin >> n >> k;
    vector<long long> x(n);
    for (int i = 0; i < n; ++i) cin >> x[i];
    sort(x.begin(), x.end());

    auto check = [&](long long R) {
        int used = 0;
        long long cover = -1;
        for (long long p : x) {
            if (p > cover) {
                used++;
                cover = p + 2 * R;
            }
        }
        return used <= k;
    };

    long long L = 0, R = (x.back() - x.front() + 1) / 2, ans = R;
    while (L <= R) {
        long long mid = L + (R - L) / 2;
        if (check(mid)) {
            ans = mid;
            R = mid - 1;
        } else {
            L = mid + 1;
        }
    }
    cout << ans << "\\n";
    return 0;
}`,
    getTests: () => [
      { id: 'Test 01', subtask: 'Subtask 1', input: '5 2\n1 10 3 14 2\n', expected: '2', points: 0.85, isSample: true },
      { id: 'Test 02', subtask: 'Subtask 1', input: '4 4\n10 20 30 40\n', expected: '0', points: 0.85, showPreview: true },
      { id: 'Test 03', subtask: 'Subtask 1', input: '3 1\n0 5 10\n', expected: '5', points: 0.9 },
      { id: 'Test 04', subtask: 'Subtask 1', input: '3 1\n0 5 9\n', expected: '5', points: 0.9 },
      { id: 'Test 05', subtask: 'Subtask 2', input: '4 2\n0 1000000000 1000000000 0\n', expected: '0', points: 0.85 },
      { id: 'Test 06', subtask: 'Subtask 2', ...lazyTest('TRAMCB_T6', () => genTramCBLarge(1000, 15)), points: 0.85 },
      { id: 'Test 07', subtask: 'Subtask 3', ...lazyTest('TRAMCB_T7', () => genTramCBLarge(15000, 50)), points: 0.9 },
      { id: 'Test 08', subtask: 'Subtask 3', ...lazyTest('TRAMCB_T8', () => genTramCBLarge(30000, 200)), points: 0.9 },
    ],
  },
  {
    id: 'BACTHANG',
    title: 'Đếm số cách leo N bậc thang né bậc hỏng (DP 1D)',
    topic: 'Quy hoạch động cơ bản',
    lessonId: 'L8',
    difficulty: 'Nâng cao',
    maxScore: 7.0,
    timeLimitMs: 1000,
    statement:
      'Một cầu thang có N bậc đánh số từ 1 đến N (1 ≤ N ≤ 10⁵), trong đó có K bậc bị hỏng không thể bước lên (0 ≤ K ≤ N). Xuất phát từ mặt đất (bậc 0), mỗi bước em có thể bước lên 1 bậc hoặc 2 bậc. Hãy đếm số cách khác nhau để lên tới đúng bậc N. Vì kết quả rất lớn, hãy in ra phần dư khi chia cho 10⁹ + 7 (1000000007).',
    inputFormat: 'Dòng 1: hai số nguyên N và K.\nDòng 2 (nếu K > 0): K số nguyên là chỉ số các bậc bị hỏng.',
    outputFormat: 'Một số nguyên duy nhất là số cách chia lấy dư cho 10⁹ + 7.',
    subtasks: [
      'Subtask 1 (40%): N ≤ 25 (đệ quy quay lui vẫn qua)',
      'Subtask 2 (60%): N ≤ 10⁵ (cần Quy hoạch động 1D O(N) + đồng dư 10⁹+7)',
    ],
    samples: [
      { input: '5 1\n3', output: '2', note: 'Bậc 3 hỏng nên có 2 cách: 0→1→2→4→5 và 0→2→4→5.' },
      { input: '4 0', output: '5', note: 'Không có bậc hỏng: 5 cách (dãy Fibonacci: 1, 1, 2, 3, 5).' },
    ],
    diagnosis: {
      dataType: 'long long với MOD = 1000000007',
      dataStructure: 'vector<bool> broken + vector<long long> dp',
      algorithm: 'Quy hoạch động 1D — O(N)',
      clue: 'Đếm số cách đi + chia dư 10⁹+7 -> DP 1D `dp[i] = (dp[i-1] + dp[i-2]) % MOD`!',
    },
    hints: [
      'Đặt `dp[i]` là số cách bước tới bậc `i`. Khởi tạo `dp[0] = 1`.',
      'Duyệt `i` từ 1 đến `N`: nếu `broken[i]` thì `dp[i] = 0`; ngược lại `dp[i] = (dp[i-1] + (i >= 2 ? dp[i-2] : 0)) % MOD`.',
      'Chú ý trường hợp đặc biệt: nếu chính bậc `N` bị hỏng thì đáp án phải là `0`!',
    ],
    starterCode: makeThemisStarter('BACTHANG', 'int n, k;\n    cin >> n >> k;\n    // Quy hoạch động dp[i] = (dp[i-1] + dp[i-2]) % 1000000007'),
    solutionCode: `#include <bits/stdc++.h>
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
        int x;
        cin >> x;
        if (x >= 1 && x <= n) broken[x] = true;
    }
    vector<long long> dp(n + 1, 0);
    dp[0] = 1;
    for (int i = 1; i <= n; ++i) {
        if (broken[i]) dp[i] = 0;
        else {
            dp[i] = dp[i - 1];
            if (i >= 2) dp[i] = (dp[i] + dp[i - 2]) % MOD;
        }
    }
    cout << dp[n] << "\\n";
    return 0;
}`,
    getTests: () => [
      { id: 'Test 01', subtask: 'Subtask 1', input: '5 1\n3\n', expected: '2', points: 0.85, isSample: true },
      { id: 'Test 02', subtask: 'Subtask 1', input: '4 0\n', expected: '5', points: 0.85, showPreview: true },
      { id: 'Test 03', subtask: 'Subtask 1', input: '4 1\n2\n', expected: '1', points: 0.9 },
      { id: 'Test 04', subtask: 'Subtask 1', input: '6 2\n2 3\n', expected: '0', points: 0.9 },
      { id: 'Test 05', subtask: 'Subtask 1', input: '5 1\n5\n', expected: '0', points: 0.85 },
      { id: 'Test 06', subtask: 'Subtask 2', ...lazyTest('BACTHANG_T6', () => genBacThangLarge(50, [10, 25, 40])), points: 0.85 },
      { id: 'Test 07', subtask: 'Subtask 2', ...lazyTest('BACTHANG_T7', () => genBacThangLarge(1000, [5, 17, 100, 500, 999])), points: 0.9 },
      { id: 'Test 08', subtask: 'Subtask 2', ...lazyTest('BACTHANG_T8', () => genBacThangLarge(50000, [100, 2000, 15000, 33333, 49998])), points: 0.9 },
    ],
  },
];

export const PROBLEMS = [...BASE_PROBLEMS, ...EXTRA_PROBLEMS];

