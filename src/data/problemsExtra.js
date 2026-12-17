// 10 Bài tập C++ chuẩn chấm Themis mở rộng (Nâng tổng kho lên 25 bài / 200 bộ test!)
// Bao phủ đầy đủ: Lũy thừa nhanh, Đếm ước O(√N), Prefix Sum 2D, Hai con trỏ ngược chiều,
// Min-Heap STL, Kadane, LIS O(N log N), DP 2D Lưới, Cái túi 0/1 và Loang BFS 2D!

function makeThemisStarter(fileName, extraComment = '') {
  return `#include <bits/stdc++.h>
using namespace std;

int main() {
    ios_base::sync_with_stdio(false);
    cin.tie(NULL);

    freopen("${fileName}.INP", "r", stdin);
    freopen("${fileName}.OUT", "w", stdout);

    ${extraComment || '// Viết lời giải C++ của em tại đây'}

    return 0;
}
`;
}

const _extraCache = {};
function lazyExtra(key, fn) {
  if (!_extraCache[key]) _extraCache[key] = fn();
  return _extraCache[key];
}

function modPowBig(a, b, mod = 1000000007n) {
  let res = 1n;
  a = BigInt(a) % mod;
  b = BigInt(b);
  while (b > 0n) {
    if (b & 1n) res = (res * a) % mod;
    a = (a * a) % mod;
    b >>= 1n;
  }
  return res.toString();
}

function genMang2D(n, m, q) {
  let seed = 112233;
  const rand = () => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return seed;
  };
  const pref = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0n));
  const lines = [`${n} ${m} ${q}`];
  for (let i = 1; i <= n; i++) {
    const row = [];
    for (let j = 1; j <= m; j++) {
      const v = (rand() % 2000001) - 1000000;
      row.push(v);
      pref[i][j] = BigInt(v) + pref[i - 1][j] + pref[i][j - 1] - pref[i - 1][j - 1];
    }
    lines.push(row.join(' '));
  }
  const out = [];
  for (let k = 0; k < q; k++) {
    let x1 = (rand() % n) + 1;
    let x2 = (rand() % n) + 1;
    let y1 = (rand() % m) + 1;
    let y2 = (rand() % m) + 1;
    if (x1 > x2) [x1, x2] = [x2, x1];
    if (y1 > y2) [y1, y2] = [y2, y1];
    lines.push(`${x1} ${y1} ${x2} ${y2}`);
    out.push((pref[x2][y2] - pref[x1 - 1][y2] - pref[x2][y1 - 1] + pref[x1 - 1][y1 - 1]).toString());
  }
  return { input: lines.join('\n') + '\n', expected: out.join('\n') };
}

function genChiaNhom(n, W) {
  let seed = 334455;
  const rand = () => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return seed;
  };
  const a = [];
  for (let i = 0; i < n; i++) a.push((rand() % W) + 1);
  const input = `${n} ${W}\n${a.join(' ')}\n`;
  a.sort((x, y) => x - y);
  let l = 0;
  let r = n - 1;
  let boats = 0;
  while (l <= r) {
    if (l < r && a[l] + a[r] <= W) l++;
    r--;
    boats++;
  }
  return { input, expected: String(boats) };
}

function genHangDoi(n) {
  let seed = 667788;
  const rand = () => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return seed;
  };
  const a = [];
  for (let i = 0; i < n; i++) a.push((rand() % 100000) + 1);
  const input = `${n}\n${a.join(' ')}\n`;
  // Min-heap simulation in JS
  const heap = a.map((x) => BigInt(x));
  const push = (val) => {
    heap.push(val);
    let i = heap.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (heap[p] <= heap[i]) break;
      [heap[p], heap[i]] = [heap[i], heap[p]];
      i = p;
    }
  };
  const pop = () => {
    const top = heap[0];
    const last = heap.pop();
    if (heap.length > 0) {
      heap[0] = last;
      let i = 0;
      while (true) {
        let s = i;
        const l = 2 * i + 1;
        const r = 2 * i + 2;
        if (l < heap.length && heap[l] < heap[s]) s = l;
        if (r < heap.length && heap[r] < heap[s]) s = r;
        if (s === i) break;
        [heap[i], heap[s]] = [heap[s], heap[i]];
        i = s;
      }
    }
    return top;
  };
  // Heapify
  const init = [...heap];
  heap.length = 0;
  for (const v of init) push(v);

  let cost = 0n;
  while (heap.length > 1) {
    const x = pop();
    const y = pop();
    cost += x + y;
    push(x + y);
  }
  return { input, expected: cost.toString() };
}

function genKadane(n) {
  let seed = 998877;
  const rand = () => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return seed;
  };
  const a = [];
  for (let i = 0; i < n; i++) a.push((rand() % 2000001) - 1000000);
  let cur = BigInt(a[0]);
  let best = cur;
  for (let i = 1; i < n; i++) {
    const v = BigInt(a[i]);
    cur = v > cur + v ? v : cur + v;
    if (cur > best) best = cur;
  }
  return { input: `${n}\n${a.join(' ')}\n`, expected: best.toString() };
}

function genLIS(n) {
  let seed = 102938;
  const rand = () => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return seed;
  };
  const a = [];
  const tails = [];
  for (let i = 0; i < n; i++) {
    const v = (rand() % 1000000) - 500000;
    a.push(v);
    let l = 0;
    let r = tails.length;
    while (l < r) {
      const m = (l + r) >> 1;
      if (tails[m] < v) l = m + 1;
      else r = m;
    }
    if (l === tails.length) tails.push(v);
    else tails[l] = v;
  }
  return { input: `${n}\n${a.join(' ')}\n`, expected: String(tails.length) };
}

function genDuongDi(n, m) {
  let seed = 445566;
  const rand = () => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return seed;
  };
  const lines = [`${n} ${m}`];
  const NEG = -9000000000000000000n;
  let prev = new Array(m + 1).fill(NEG);
  for (let i = 1; i <= n; i++) {
    const cur = new Array(m + 1).fill(NEG);
    const row = [];
    for (let j = 1; j <= m; j++) {
      const v = (rand() % 20001) - 5000;
      row.push(v);
      if (i === 1 && j === 1) cur[j] = BigInt(v);
      else cur[j] = BigInt(v) + (prev[j] > cur[j - 1] ? prev[j] : cur[j - 1]);
    }
    lines.push(row.join(' '));
    prev = cur;
  }
  return { input: lines.join('\n') + '\n', expected: prev[m].toString() };
}

function genCaiTui(n, W) {
  let seed = 778899;
  const rand = () => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return seed;
  };
  const lines = [`${n} ${W}`];
  const dp = new Array(W + 1).fill(0n);
  for (let i = 0; i < n; i++) {
    const w = (rand() % Math.min(W, 200)) + 1;
    const v = BigInt((rand() % 100000) + 1);
    lines.push(`${w} ${v.toString()}`);
    for (let j = W; j >= w; j--) {
      const cand = dp[j - w] + v;
      if (cand > dp[j]) dp[j] = cand;
    }
  }
  return { input: lines.join('\n') + '\n', expected: dp[W].toString() };
}

function genBFSGrid(n, m) {
  let seed = 246810;
  const rand = () => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return seed;
  };
  const g = Array.from({ length: n }, () => new Array(m).fill('.'));
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < m; j++) {
      if (rand() % 4 === 0) g[i][j] = '#';
    }
  }
  g[0][0] = 'S';
  g[n - 1][m - 1] = 'E';
  // Carve a guaranteed snake-like corridor occasionally
  for (let i = 0; i < n; i++) g[i][Math.min(m - 1, Math.floor((i * m) / n))] = '.';
  for (let j = 0; j < m; j++) g[Math.min(n - 1, Math.floor((j * n) / m))][j] = '.';
  g[0][0] = 'S';
  g[n - 1][m - 1] = 'E';

  const dist = Array.from({ length: n }, () => new Int32Array(m).fill(-1));
  const qr = new Int32Array(n * m);
  const qc = new Int32Array(n * m);
  let head = 0;
  let tail = 0;
  dist[0][0] = 0;
  qr[tail] = 0;
  qc[tail++] = 0;
  const dr = [-1, 1, 0, 0];
  const dc = [0, 0, -1, 1];
  while (head < tail) {
    const r = qr[head];
    const c = qc[head++];
    for (let k = 0; k < 4; k++) {
      const nr = r + dr[k];
      const nc = c + dc[k];
      if (nr >= 0 && nr < n && nc >= 0 && nc < m && g[nr][nc] !== '#' && dist[nr][nc] === -1) {
        dist[nr][nc] = dist[r][c] + 1;
        qr[tail] = nr;
        qc[tail++] = nc;
      }
    }
  }
  const input = `${n} ${m}\n${g.map((r) => r.join('')).join('\n')}\n`;
  return { input, expected: String(dist[n - 1][m - 1]) };
}

export const EXTRA_PROBLEMS = [
  {
    id: 'LUYTHUA',
    title: 'Lũy thừa nhanh A^B chia dư 10⁹ + 7',
    topic: 'Số học & Chia để trị',
    lessonId: 'L11',
    difficulty: 'Trung bình',
    maxScore: 6.0,
    timeLimitMs: 1000,
    statement:
      'Cho hai số nguyên dương A và B (1 ≤ A, B ≤ 10¹²). Hãy tính giá trị của A^B chia lấy dư cho 10⁹ + 7 (1000000007).',
    inputFormat: 'Một dòng duy nhất chứa hai số nguyên dương A và B.',
    outputFormat: 'Một số nguyên duy nhất là kết quả A^B mod (10⁹ + 7).',
    subtasks: [
      'Subtask 1 (40%): B ≤ 10⁶ (vòng for nhân dần vẫn qua)',
      'Subtask 2 (60%): A, B ≤ 10¹² (bắt buộc Lũy thừa nhị phân O(log B) + lấy a %= MOD trước!)',
    ],
    samples: [
      { input: '2 10', output: '1024', note: '2^10 = 1024.' },
      { input: '3 100', output: '981600965', note: '3^100 mod (10^9 + 7) = 981600965.' },
    ],
    diagnosis: {
      dataType: 'long long (lấy a %= MOD trước để tránh tràn 10²⁴)',
      dataStructure: 'Biến đơn O(1)',
      algorithm: 'Lũy thừa nhị phân — O(log B)',
      clue: 'Số mũ B lên tới 10¹² -> chia đôi số mũ mỗi bước trong 40 vòng lặp!',
    },
    hints: [
      'Trước khi lặp, nhớ viết `a %= 1000000007;` để `a * a` không bao giờ tràn `long long`.',
      'Khởi tạo `res = 1`. Chừng nào `b > 0`: nếu `b % 2 == 1` thì `res = (res * a) % MOD`; sau đó `a = (a * a) % MOD; b /= 2;`.',
      'Tuyệt đối không dùng hàm `pow(a, b)` của `<cmath>`!',
    ],
    starterCode: makeThemisStarter('LUYTHUA', 'long long a, b;\n    cin >> a >> b;\n    // Lũy thừa nhị phân chia dư 1000000007'),
    solutionCode: `#include <bits/stdc++.h>
using namespace std;

const long long MOD = 1000000007;

int main() {
    ios_base::sync_with_stdio(false);
    cin.tie(NULL);
    freopen("LUYTHUA.INP", "r", stdin);
    freopen("LUYTHUA.OUT", "w", stdout);

    long long a, b;
    cin >> a >> b;
    long long res = 1;
    a %= MOD;
    while (b > 0) {
        if (b & 1) res = (res * a) % MOD;
        a = (a * a) % MOD;
        b >>= 1;
    }
    cout << res << "\\n";
    return 0;
}`,
    getTests: () => [
      { id: 'Test 01', subtask: 'Subtask 1', input: '2 10\n', expected: modPowBig(2, 10), points: 0.75, isSample: true },
      { id: 'Test 02', subtask: 'Subtask 1', input: '3 100\n', expected: modPowBig(3, 100), points: 0.75, isSample: true },
      { id: 'Test 03', subtask: 'Subtask 1', input: '1 1000000\n', expected: '1', points: 0.75, showPreview: true },
      { id: 'Test 04', subtask: 'Subtask 1', input: '10 9\n', expected: modPowBig(10, 9), points: 0.75 },
      { id: 'Test 05', subtask: 'Subtask 2', input: '2 1000000000000\n', expected: modPowBig(2, '1000000000000'), points: 0.75 },
      { id: 'Test 06', subtask: 'Subtask 2', input: '1000000000000 1000000000000\n', expected: modPowBig('1000000000000', '1000000000000'), points: 0.75 },
      { id: 'Test 07', subtask: 'Subtask 2', input: '999999937 987654321012\n', expected: modPowBig('999999937', '987654321012'), points: 0.75 },
      { id: 'Test 08', subtask: 'Subtask 2', input: '1000000007 5000000000\n', expected: '0', points: 0.75 },
    ],
  },
  {
    id: 'DEMUOC',
    title: 'Đếm số ước & Tính tổng các ước của N ≤ 10¹²',
    topic: 'Lý thuyết số O(√N)',
    lessonId: 'L11',
    difficulty: 'Cơ bản → TB',
    maxScore: 6.0,
    timeLimitMs: 1000,
    statement:
      'Cho số nguyên dương N (1 ≤ N ≤ 10¹²). Hãy tính số lượng ước nguyên dương của N và tổng tất cả các ước nguyên dương của N.',
    inputFormat: 'Một dòng duy nhất chứa số nguyên dương N.',
    outputFormat: 'Một dòng chứa hai số nguyên cách nhau 1 dấu cách: Số lượng ước và Tổng các ước của N.',
    subtasks: [
      'Subtask 1 (50%): N ≤ 10⁶ (vòng for từ 1..N vẫn qua)',
      'Subtask 2 (50%): N ≤ 10¹² (cần duyệt i tới √N + tránh đếm trùng khi i*i == N)',
    ],
    samples: [
      { input: '12', output: '6 28', note: 'Các ước của 12: 1, 2, 3, 4, 6, 12 -> 6 ước, tổng = 28.' },
      { input: '36', output: '9 91', note: '36 là số chính phương (6×6=36) -> nhớ chỉ đếm số 6 đúng 1 lần!' },
    ],
    diagnosis: {
      dataType: 'long long cho N, i, sum',
      dataStructure: 'Biến đơn O(1)',
      algorithm: 'Duyệt cặp ước đối xứng tới √N — O(√N)',
      clue: 'N ≤ 10¹² -> √N = 10⁶ chạy trong 0.01 giây; chú ý trường hợp `i * i == N`!',
    },
    hints: [
      'Duyệt `for (long long i = 1; i * i <= n; ++i)`.',
      'Khi `n % i == 0`: cộng ước `i` (`cnt++; sum += i;`), nếu `i != n / i` thì mới cộng thêm ước `n / i` (`cnt++; sum += n / i;`).',
      'Thử chạy tay với `n = 1` và `n = 36` để chắc chắn không đếm dư!',
    ],
    starterCode: makeThemisStarter('DEMUOC', 'long long n;\n    cin >> n;\n    // Duyệt i từ 1 đến sqrt(n)'),
    solutionCode: `#include <bits/stdc++.h>
using namespace std;

int main() {
    ios_base::sync_with_stdio(false);
    cin.tie(NULL);
    freopen("DEMUOC.INP", "r", stdin);
    freopen("DEMUOC.OUT", "w", stdout);

    long long n;
    cin >> n;
    long long cnt = 0, sum = 0;
    for (long long i = 1; i * i <= n; ++i) {
        if (n % i == 0) {
            cnt++;
            sum += i;
            if (i != n / i) {
                cnt++;
                sum += n / i;
            }
        }
    }
    cout << cnt << " " << sum << "\\n";
    return 0;
}`,
    getTests: () => [
      { id: 'Test 01', subtask: 'Subtask 1', input: '12\n', expected: '6 28', points: 0.75, isSample: true },
      { id: 'Test 02', subtask: 'Subtask 1', input: '36\n', expected: '9 91', points: 0.75, isSample: true },
      { id: 'Test 03', subtask: 'Subtask 1', input: '1\n', expected: '1 1', points: 0.75, showPreview: true },
      { id: 'Test 04', subtask: 'Subtask 1', input: '997\n', expected: '2 998', points: 0.75 },
      { id: 'Test 05', subtask: 'Subtask 2', input: '1000000000000\n', expected: '169 2499694822171', points: 0.75 },
      { id: 'Test 06', subtask: 'Subtask 2', input: '999999999989\n', expected: '2 999999999990', points: 0.75 },
      { id: 'Test 07', subtask: 'Subtask 2', input: '999999000000\n', expected: '3136 5067235138560', points: 0.75 },
      { id: 'Test 08', subtask: 'Subtask 2', input: '999998000001\n', expected: '567 2133496062873', points: 0.75 },
    ],
  },
  {
    id: 'MANG2D',
    title: 'Truy vấn tổng hình chữ nhật con (Prefix Sum 2D)',
    topic: 'Mảng cộng dồn 2D',
    lessonId: 'L5',
    difficulty: 'Trung bình',
    maxScore: 7.0,
    timeLimitMs: 1000,
    statement:
      'Cho bảng số kích thước N × M (1 ≤ N, M ≤ 400, |a[i][j]| ≤ 10⁶) và Q truy vấn (1 ≤ Q ≤ 2×10⁴). Mỗi truy vấn cho 4 số x1, y1, x2, y2 (1 ≤ x1 ≤ x2 ≤ N, 1 ≤ y1 ≤ y2 ≤ M), yêu cầu tính tổng tất cả các ô trong hình chữ nhật con góc trên-trái (x1, y1) đến góc dưới-phải (x2, y2).',
    inputFormat: 'Dòng 1: N, M, Q.\nN dòng tiếp theo: mỗi dòng M số nguyên.\nQ dòng tiếp theo: mỗi dòng 4 số x1, y1, x2, y2.',
    outputFormat: 'Gồm Q dòng là tổng của từng hình chữ nhật con tương ứng.',
    subtasks: [
      'Subtask 1 (40%): N, M ≤ 30, Q ≤ 100',
      'Subtask 2 (60%): N, M ≤ 400, Q ≤ 2×10⁴ (cần Mảng cộng dồn 2D O(N×M + Q))',
    ],
    samples: [
      { input: '3 3 2\n1 2 3\n4 5 6\n7 8 9\n1 1 2 2\n2 2 3 3', output: '12\n28', note: '(1,1)..(2,2): 1+2+4+5=12; (2,2)..(3,3): 5+6+8+9=28.' },
    ],
    diagnosis: {
      dataType: 'long long cho mảng cộng dồn 2D P[N+1][M+1]',
      dataStructure: 'Mảng cộng dồn 2 chiều',
      algorithm: 'Bù trừ hình học 2D — O(N×M + Q)',
      clue: 'Q truy vấn tổng hình chữ nhật con -> `P[x2][y2] - P[x1-1][y2] - P[x2][y1-1] + P[x1-1][y1-1]`!',
    },
    hints: [
      'Đánh chỉ số hàng và cột từ 1 để không bị âm khi trừ `x1 - 1` hay `y1 - 1`.',
      'Dựng bảng cộng dồn: `P[i][j] = a[i][j] + P[i-1][j] + P[i][j-1] - P[i-1][j-1]`.',
      'Trả lời truy vấn trong O(1): `P[x2][y2] - P[x1-1][y2] - P[x2][y1-1] + P[x1-1][y1-1]`.',
    ],
    starterCode: makeThemisStarter('MANG2D', 'int n, m, q;\n    cin >> n >> m >> q;\n    // Mảng cộng dồn 2 chiều long long'),
    solutionCode: `#include <bits/stdc++.h>
using namespace std;

int main() {
    ios_base::sync_with_stdio(false);
    cin.tie(NULL);
    freopen("MANG2D.INP", "r", stdin);
    freopen("MANG2D.OUT", "w", stdout);

    int n, m, q;
    cin >> n >> m >> q;
    vector<vector<long long>> P(n + 1, vector<long long>(m + 1, 0));
    for (int i = 1; i <= n; ++i) {
        for (int j = 1; j <= m; ++j) {
            long long x;
            cin >> x;
            P[i][j] = x + P[i - 1][j] + P[i][j - 1] - P[i - 1][j - 1];
        }
    }
    while (q--) {
        int x1, y1, x2, y2;
        cin >> x1 >> y1 >> x2 >> y2;
        cout << P[x2][y2] - P[x1 - 1][y2] - P[x2][y1 - 1] + P[x1 - 1][y1 - 1] << "\\n";
    }
    return 0;
}`,
    getTests: () => [
      { id: 'Test 01', subtask: 'Subtask 1', input: '3 3 2\n1 2 3\n4 5 6\n7 8 9\n1 1 2 2\n2 2 3 3\n', expected: '12\n28', points: 0.85, isSample: true },
      { id: 'Test 02', subtask: 'Subtask 1', input: '2 2 2\n-5 10\n3 -2\n1 1 2 2\n1 2 2 2\n', expected: '6\n8', points: 0.85, showPreview: true },
      { id: 'Test 03', subtask: 'Subtask 1', ...lazyExtra('MANG2D_T3', () => genMang2D(10, 10, 20)), points: 0.9 },
      { id: 'Test 04', subtask: 'Subtask 1', ...lazyExtra('MANG2D_T4', () => genMang2D(25, 25, 50)), points: 0.9 },
      { id: 'Test 05', subtask: 'Subtask 2', ...lazyExtra('MANG2D_T5', () => genMang2D(80, 80, 1000)), points: 0.85 },
      { id: 'Test 06', subtask: 'Subtask 2', ...lazyExtra('MANG2D_T6', () => genMang2D(150, 150, 3000)), points: 0.85 },
      { id: 'Test 07', subtask: 'Subtask 2', ...lazyExtra('MANG2D_T7', () => genMang2D(220, 220, 6000)), points: 0.9 },
      { id: 'Test 08', subtask: 'Subtask 2', ...lazyExtra('MANG2D_T8', () => genMang2D(300, 300, 10000)), points: 0.9 },
    ],
  },
  {
    id: 'CHIANHOM',
    title: 'Xếp N học sinh lên ít thuyền nhất (Hai con trỏ ngược chiều)',
    topic: 'Tham lam & Hai con trỏ',
    lessonId: 'L7',
    difficulty: 'Trung bình',
    maxScore: 7.0,
    timeLimitMs: 1000,
    statement:
      'Đội tuyển có N học sinh (1 ≤ N ≤ 10⁵), em thứ i có cân nặng w[i] (1 ≤ w[i] ≤ W ≤ 10⁹). Mỗi chiếc thuyền chở tối đa 2 học sinh với tổng cân nặng không vượt quá W. Tìm số lượng thuyền ÍT NHẤT cần dùng để chở hết N học sinh.',
    inputFormat: 'Dòng 1: N và W.\nDòng 2: N số nguyên dương w[1..N].',
    outputFormat: 'Một số nguyên duy nhất là số thuyền ít nhất.',
    subtasks: [
      'Subtask 1 (40%): N ≤ 1000',
      'Subtask 2 (60%): N ≤ 10⁵ (Sort + Hai con trỏ ngược chiều O(N log N))',
    ],
    samples: [
      { input: '4 10\n7 2 3 9', output: '3', note: 'Sort: [2, 3, 7, 9]. Thuyền 1: (9); Thuyền 2: (2, 7); Thuyền 3: (3) -> 3 thuyền.' },
    ],
    diagnosis: {
      dataType: 'long long cho w[i] và W',
      dataStructure: 'vector<long long> đã sort',
      algorithm: 'Sort + Hai con trỏ ngược chiều L, R — O(N log N)',
      clue: 'Ghép tối đa 2 người tổng ≤ W -> sort tăng dần, ghép nhẹ nhất `L` với nặng nhất `R`!',
    },
    hints: [
      'Sắp xếp mảng cân nặng `w` tăng dần.',
      'Đặt `L = 0, R = n - 1, boats = 0`.',
      'Chừng nào `L <= R`: nếu `L < R && w[L] + w[R] <= W` thì `L++`; sau đó luôn `R--` và `boats++`.',
    ],
    starterCode: makeThemisStarter('CHIANHOM', 'int n; long long W;\n    cin >> n >> W;\n    // Sort + Hai con trỏ L = 0, R = n - 1'),
    solutionCode: `#include <bits/stdc++.h>
using namespace std;

int main() {
    ios_base::sync_with_stdio(false);
    cin.tie(NULL);
    freopen("CHIANHOM.INP", "r", stdin);
    freopen("CHIANHOM.OUT", "w", stdout);

    int n;
    long long W;
    cin >> n >> W;
    vector<long long> a(n);
    for (int i = 0; i < n; ++i) cin >> a[i];
    sort(a.begin(), a.end());

    int l = 0, r = n - 1, boats = 0;
    while (l <= r) {
        if (l < r && a[l] + a[r] <= W) l++;
        r--;
        boats++;
    }
    cout << boats << "\\n";
    return 0;
}`,
    getTests: () => [
      { id: 'Test 01', subtask: 'Subtask 1', input: '4 10\n7 2 3 9\n', expected: '3', points: 0.85, isSample: true },
      { id: 'Test 02', subtask: 'Subtask 1', input: '5 5\n5 5 5 5 5\n', expected: '5', points: 0.85, showPreview: true },
      { id: 'Test 03', subtask: 'Subtask 1', input: '6 10\n5 5 5 5 5 5\n', expected: '3', points: 0.9 },
      { id: 'Test 04', subtask: 'Subtask 1', input: '1 100\n42\n', expected: '1', points: 0.9 },
      { id: 'Test 05', subtask: 'Subtask 2', ...lazyExtra('CHIANHOM_T5', () => genChiaNhom(1000, 10000)), points: 0.85 },
      { id: 'Test 06', subtask: 'Subtask 2', ...lazyExtra('CHIANHOM_T6', () => genChiaNhom(5000, 1000000)), points: 0.85 },
      { id: 'Test 07', subtask: 'Subtask 2', ...lazyExtra('CHIANHOM_T7', () => genChiaNhom(20000, 1000000000)), points: 0.9 },
      { id: 'Test 08', subtask: 'Subtask 2', ...lazyExtra('CHIANHOM_T8', () => genChiaNhom(40000, 1000000000)), points: 0.9 },
    ],
  },
  {
    id: 'HANGDOI',
    title: 'Nối N sợi dây chi phí nhỏ nhất (Min-Heap priority_queue)',
    topic: 'STL Priority Queue (Heap)',
    lessonId: 'L10',
    difficulty: 'Trung bình → Nâng cao',
    maxScore: 7.0,
    timeLimitMs: 1000,
    statement:
      'Cho N sợi dây (1 ≤ N ≤ 10⁵) có độ dài a[1..N] (1 ≤ a[i] ≤ 10⁶). Mỗi bước em chọn 2 sợi dây nối thành 1 sợi dây mới dài bằng tổng 2 sợi cũ, với chi phí đúng bằng tổng độ dài 2 sợi đó. Hãy tìm tổng chi phí NHỎ NHẤT để nối toàn bộ thành 1 sợi dây duy nhất.',
    inputFormat: 'Dòng 1: số nguyên N.\nDòng 2: N số nguyên dương a[1..N].',
    outputFormat: 'Một số nguyên duy nhất là tổng chi phí nhỏ nhất (dùng long long!).',
    subtasks: [
      'Subtask 1 (40%): N ≤ 1000',
      'Subtask 2 (60%): N ≤ 10⁵ (bắt buộc Min-Heap `priority_queue` O(N log N))',
    ],
    samples: [
      { input: '4\n4 3 2 6', output: '29', note: 'Nối (2+3)=5, rồi (4+5)=9, rồi (6+9)=15 -> tổng chi phí = 5+9+15 = 29.' },
    ],
    diagnosis: {
      dataType: 'long long',
      dataStructure: 'priority_queue<long long, vector<long long>, greater<long long>>',
      algorithm: 'Tham lam + Min-Heap — O(N log N)',
      clue: 'Liên tục rút 2 phần tử nhỏ nhất gộp lại và bỏ lại vào tập -> Min-Heap!',
    },
    hints: [
      'Dùng Min-Heap: `priority_queue<long long, vector<long long>, greater<long long>> pq;`.',
      'Đẩy hết N sợi dây vào `pq`.',
      'Trong khi `pq.size() > 1`: lấy 2 phần tử nhỏ nhất `a, b`, cộng `a + b` vào `ans`, rồi `pq.push(a + b);`.',
    ],
    starterCode: makeThemisStarter('HANGDOI', 'int n;\n    cin >> n;\n    // Dùng Min-Heap: priority_queue<long long, vector<long long>, greater<long long>>'),
    solutionCode: `#include <bits/stdc++.h>
using namespace std;

int main() {
    ios_base::sync_with_stdio(false);
    cin.tie(NULL);
    freopen("HANGDOI.INP", "r", stdin);
    freopen("HANGDOI.OUT", "w", stdout);

    int n;
    cin >> n;
    priority_queue<long long, vector<long long>, greater<long long>> pq;
    for (int i = 0; i < n; ++i) {
        long long x;
        cin >> x;
        pq.push(x);
    }
    long long ans = 0;
    while (pq.size() > 1) {
        long long a = pq.top(); pq.pop();
        long long b = pq.top(); pq.pop();
        ans += a + b;
        pq.push(a + b);
    }
    cout << ans << "\\n";
    return 0;
}`,
    getTests: () => [
      { id: 'Test 01', subtask: 'Subtask 1', input: '4\n4 3 2 6\n', expected: '29', points: 0.85, isSample: true },
      { id: 'Test 02', subtask: 'Subtask 1', input: '1\n100\n', expected: '0', points: 0.85, showPreview: true },
      { id: 'Test 03', subtask: 'Subtask 1', input: '5\n1 2 3 4 5\n', expected: '33', points: 0.9 },
      { id: 'Test 04', subtask: 'Subtask 1', input: '3\n1000000 1000000 1000000\n', expected: '5000000', points: 0.9 },
      { id: 'Test 05', subtask: 'Subtask 2', ...lazyExtra('HANGDOI_T5', () => genHangDoi(500)), points: 0.85 },
      { id: 'Test 06', subtask: 'Subtask 2', ...lazyExtra('HANGDOI_T6', () => genHangDoi(3000)), points: 0.85 },
      { id: 'Test 07', subtask: 'Subtask 2', ...lazyExtra('HANGDOI_T7', () => genHangDoi(15000)), points: 0.9 },
      { id: 'Test 08', subtask: 'Subtask 2', ...lazyExtra('HANGDOI_T8', () => genHangDoi(30000)), points: 0.9 },
    ],
  },
  {
    id: 'KADANE',
    title: 'Đoạn con liên tiếp có tổng lớn nhất (Thuật toán Kadane)',
    topic: 'Quy hoạch động 1D (Kadane)',
    lessonId: 'L13',
    difficulty: 'Trung bình',
    maxScore: 7.0,
    timeLimitMs: 1000,
    statement:
      'Cho dãy gồm N số nguyên a[1..N] (1 ≤ N ≤ 10⁵, -10⁹ ≤ a[i] ≤ 10⁹ — có thể chứa số âm!). Hãy tìm tổng LỚN NHẤT của một đoạn con liên tiếp KHÁC RỖNG (gồm ít nhất 1 phần tử).',
    inputFormat: 'Dòng 1: số nguyên N.\nDòng 2: N số nguyên a[1..N].',
    outputFormat: 'Một số nguyên duy nhất là tổng lớn nhất tìm được.',
    subtasks: [
      'Subtask 1 (40%): N ≤ 1000',
      'Subtask 2 (60%): N ≤ 10⁵ (DP Kadane O(N) + xử lý đúng dãy toàn số âm!)',
    ],
    samples: [
      { input: '8\n-2 -3 4 -1 -2 1 5 -3', output: '7', note: 'Đoạn [4, -1, -2, 1, 5] có tổng = 7 (lớn nhất).' },
      { input: '3\n-5 -2 -9', output: '-2', note: 'Dãy toàn số âm -> đoạn khác rỗng lớn nhất là [-2].' },
    ],
    diagnosis: {
      dataType: 'long long (khởi tạo cur = ans = a[0])',
      dataStructure: 'Biến đơn O(1)',
      algorithm: 'DP Kadane — O(N)',
      clue: 'Đoạn con liên tiếp tổng max + CÓ SỐ ÂM -> `cur = max(x, cur + x); ans = max(ans, cur);`!',
    },
    hints: [
      'Đọc phần tử đầu tiên `a0` và khởi tạo `cur = a0; ans = a0;` (TUYỆT ĐỐI không khởi tạo `ans = 0`!).',
      'Với mỗi phần tử `x` tiếp theo: `cur = max(x, cur + x); ans = max(ans, cur);`.',
      'Dùng kiểu `long long` để không bị tràn tổng.',
    ],
    starterCode: makeThemisStarter('KADANE', 'int n;\n    cin >> n;\n    // Quy hoạch động Kadane O(N)'),
    solutionCode: `#include <bits/stdc++.h>
using namespace std;

int main() {
    ios_base::sync_with_stdio(false);
    cin.tie(NULL);
    freopen("KADANE.INP", "r", stdin);
    freopen("KADANE.OUT", "w", stdout);

    int n;
    cin >> n;
    long long first;
    cin >> first;
    long long cur = first, ans = first;
    for (int i = 1; i < n; ++i) {
        long long x;
        cin >> x;
        cur = max(x, cur + x);
        ans = max(ans, cur);
    }
    cout << ans << "\\n";
    return 0;
}`,
    getTests: () => [
      { id: 'Test 01', subtask: 'Subtask 1', input: '8\n-2 -3 4 -1 -2 1 5 -3\n', expected: '7', points: 0.85, isSample: true },
      { id: 'Test 02', subtask: 'Subtask 1', input: '3\n-5 -2 -9\n', expected: '-2', points: 0.85, isSample: true },
      { id: 'Test 03', subtask: 'Subtask 1', input: '1\n-1000000000\n', expected: '-1000000000', points: 0.9, showPreview: true },
      { id: 'Test 04', subtask: 'Subtask 1', input: '4\n1000000000 1000000000 1000000000 1000000000\n', expected: '4000000000', points: 0.9 },
      { id: 'Test 05', subtask: 'Subtask 2', ...lazyExtra('KADANE_T5', () => genKadane(1000)), points: 0.85 },
      { id: 'Test 06', subtask: 'Subtask 2', ...lazyExtra('KADANE_T6', () => genKadane(10000)), points: 0.85 },
      { id: 'Test 07', subtask: 'Subtask 2', ...lazyExtra('KADANE_T7', () => genKadane(25000)), points: 0.9 },
      { id: 'Test 08', subtask: 'Subtask 2', ...lazyExtra('KADANE_T8', () => genKadane(45000)), points: 0.9 },
    ],
  },
  {
    id: 'DAYTANG',
    title: 'Độ dài dãy con tăng nghiêm ngặt dài nhất (LIS)',
    topic: 'Quy hoạch động + Binary Search',
    lessonId: 'L13',
    difficulty: 'Nâng cao',
    maxScore: 7.0,
    timeLimitMs: 1000,
    statement:
      'Cho dãy N số nguyên a[1..N] (1 ≤ N ≤ 5×10⁴, |a[i]| ≤ 10⁹). Hãy tìm độ dài lớn nhất của một dãy con (không nhất thiết liên tiếp, nhưng giữ nguyên thứ tự trước sau) tăng NGHIÊM NGẶT (phần tử sau > phần tử trước).',
    inputFormat: 'Dòng 1: số nguyên N.\nDòng 2: N số nguyên a[1..N].',
    outputFormat: 'Một số nguyên duy nhất là độ dài của dãy con tăng dài nhất.',
    subtasks: [
      'Subtask 1 (50%): N ≤ 1500 (DP cơ bản O(N²) ăn ngay 3.5đ!)',
      'Subtask 2 (50%): N ≤ 5×10⁴ (cần tối ưu `tails + lower_bound` O(N log N))',
    ],
    samples: [
      { input: '6\n10 9 2 5 3 7', output: '3', note: 'Dãy con tăng dài nhất là [2, 5, 7] hoặc [2, 3, 7] -> độ dài 3.' },
    ],
    diagnosis: {
      dataType: 'int / long long',
      dataStructure: 'vector<long long> tails',
      algorithm: 'DP O(N²) cho Subtask 1 -> Binary Search `lower_bound` O(N log N) cho Subtask 2',
      clue: 'Dãy con tăng dài nhất (LIS) -> dùng `lower_bound` trên mảng `tails`!',
    },
    hints: [
      'Subtask 1 (N ≤ 1500): `dp[i] = 1`, duyệt `j < i` nếu `a[j] < a[i]` thì `dp[i] = max(dp[i], dp[j] + 1)`.',
      'Subtask 2 (O(N log N)): duy trì `vector<long long> tails;`. Với mỗi `x`: tìm `it = lower_bound(tails.begin(), tails.end(), x)`.',
      'Nếu `it == tails.end()` thì `tails.push_back(x)`, ngược lại `*it = x`. Đáp án cuối cùng là `tails.size()`!',
    ],
    starterCode: makeThemisStarter('DAYTANG', 'int n;\n    cin >> n;\n    // LIS: DP O(N^2) hoặc tails + lower_bound O(N log N)'),
    solutionCode: `#include <bits/stdc++.h>
using namespace std;

int main() {
    ios_base::sync_with_stdio(false);
    cin.tie(NULL);
    freopen("DAYTANG.INP", "r", stdin);
    freopen("DAYTANG.OUT", "w", stdout);

    int n;
    cin >> n;
    vector<long long> tails;
    for (int i = 0; i < n; ++i) {
        long long x;
        cin >> x;
        auto it = lower_bound(tails.begin(), tails.end(), x);
        if (it == tails.end()) tails.push_back(x);
        else *it = x;
    }
    cout << tails.size() << "\\n";
    return 0;
}`,
    getTests: () => [
      { id: 'Test 01', subtask: 'Subtask 1', input: '6\n10 9 2 5 3 7\n', expected: '3', points: 0.85, isSample: true },
      { id: 'Test 02', subtask: 'Subtask 1', input: '5\n5 5 5 5 5\n', expected: '1', points: 0.85, showPreview: true },
      { id: 'Test 03', subtask: 'Subtask 1', input: '7\n1 2 3 4 5 6 7\n', expected: '7', points: 0.9 },
      { id: 'Test 04', subtask: 'Subtask 1', ...lazyExtra('DAYTANG_T4', () => genLIS(500)), points: 0.9 },
      { id: 'Test 05', subtask: 'Subtask 2', ...lazyExtra('DAYTANG_T5', () => genLIS(2000)), points: 0.85 },
      { id: 'Test 06', subtask: 'Subtask 2', ...lazyExtra('DAYTANG_T6', () => genLIS(8000)), points: 0.85 },
      { id: 'Test 07', subtask: 'Subtask 2', ...lazyExtra('DAYTANG_T7', () => genLIS(20000)), points: 0.9 },
      { id: 'Test 08', subtask: 'Subtask 2', ...lazyExtra('DAYTANG_T8', () => genLIS(35000)), points: 0.9 },
    ],
  },
  {
    id: 'DUONGDI',
    title: 'Đường đi tổng điểm lớn nhất trên lưới N × M (DP 2D)',
    topic: 'Quy hoạch động 2D (Có Mô phỏng 3D)',
    lessonId: 'L13',
    difficulty: 'Trung bình → Nâng cao',
    maxScore: 7.0,
    timeLimitMs: 1000,
    statement:
      'Cho bảng số kích thước N × M (1 ≤ N, M ≤ 400), ô (i, j) có giá trị nguyên a[i][j] (-10⁵ ≤ a[i][j] ≤ 10⁵). Xuất phát từ ô góc trên-trái (1, 1), mỗi bước em chỉ được đi sang PHẢI (i, j+1) hoặc XUỐNG DƯỚI (i+1, j) cho tới khi đến góc dưới-phải (N, M). Tìm tổng giá trị LỚN NHẤT các ô đi qua.',
    inputFormat: 'Dòng 1: N và M.\nN dòng tiếp theo: mỗi dòng M số nguyên.',
    outputFormat: 'Một số nguyên duy nhất là tổng điểm lớn nhất.',
    subtasks: [
      'Subtask 1 (40%): N, M ≤ 12 (đệ quy quay lui ăn điểm)',
      'Subtask 2 (60%): N, M ≤ 400 (Quy hoạch động 2D O(N × M))',
    ],
    samples: [
      { input: '3 3\n1 3 1\n1 5 1\n4 2 1', output: '12', note: 'Đường đi tối ưu: 1 → 3 → 5 → 2 → 1 có tổng = 12.' },
    ],
    diagnosis: {
      dataType: 'long long (khởi tạo biên -4e18 vì ô có thể mang giá trị âm!)',
      dataStructure: 'Mảng 2 chiều dp[N+1][M+1]',
      algorithm: 'Quy hoạch động 2D — O(N × M)',
      clue: 'Chỉ đi Phải hoặc Xuống trên lưới N×M -> `dp[i][j] = a[i][j] + max(dp[i-1][j], dp[i][j-1])`!',
    },
    hints: [
      'Đặt `dp[i][j]` là tổng điểm lớn nhất đi từ `(1, 1)` đến `(i, j)`.',
      'Khởi tạo cả mảng `dp` bằng `-4e18` (rất âm) rồi đặt `dp[1][1] = a[1][1]`.',
      'Với mọi ô `(i, j)` khác `(1, 1)`: `dp[i][j] = a[i][j] + max(dp[i-1][j], dp[i][j-1])`. Đáp án là `dp[n][m]`!',
    ],
    starterCode: makeThemisStarter('DUONGDI', 'int n, m;\n    cin >> n >> m;\n    // Quy hoạch động 2D dp[i][j] = a[i][j] + max(dp[i-1][j], dp[i][j-1])'),
    solutionCode: `#include <bits/stdc++.h>
using namespace std;

int main() {
    ios_base::sync_with_stdio(false);
    cin.tie(NULL);
    freopen("DUONGDI.INP", "r", stdin);
    freopen("DUONGDI.OUT", "w", stdout);

    int n, m;
    cin >> n >> m;
    vector<vector<long long>> dp(n + 1, vector<long long>(m + 1, -4000000000000000000LL));
    for (int i = 1; i <= n; ++i) {
        for (int j = 1; j <= m; ++j) {
            long long x;
            cin >> x;
            if (i == 1 && j == 1) dp[i][j] = x;
            else dp[i][j] = x + max(dp[i - 1][j], dp[i][j - 1]);
        }
    }
    cout << dp[n][m] << "\\n";
    return 0;
}`,
    getTests: () => [
      { id: 'Test 01', subtask: 'Subtask 1', input: '3 3\n1 3 1\n1 5 1\n4 2 1\n', expected: '12', points: 0.85, isSample: true },
      { id: 'Test 02', subtask: 'Subtask 1', input: '2 2\n-10 -5\n-20 -1\n', expected: '-16', points: 0.85, showPreview: true },
      { id: 'Test 03', subtask: 'Subtask 1', input: '1 4\n5 -2 7 3\n', expected: '13', points: 0.9 },
      { id: 'Test 04', subtask: 'Subtask 1', ...lazyExtra('DUONGDI_T4', () => genDuongDi(8, 8)), points: 0.9 },
      { id: 'Test 05', subtask: 'Subtask 2', ...lazyExtra('DUONGDI_T5', () => genDuongDi(50, 50)), points: 0.85 },
      { id: 'Test 06', subtask: 'Subtask 2', ...lazyExtra('DUONGDI_T6', () => genDuongDi(120, 120)), points: 0.85 },
      { id: 'Test 07', subtask: 'Subtask 2', ...lazyExtra('DUONGDI_T7', () => genDuongDi(200, 200)), points: 0.9 },
      { id: 'Test 08', subtask: 'Subtask 2', ...lazyExtra('DUONGDI_T8', () => genDuongDi(300, 300)), points: 0.9 },
    ],
  },
  {
    id: 'CAITUI',
    title: 'Bài toán Cái túi 0/1 (Knapsack DP)',
    topic: 'Quy hoạch động 0/1 Knapsack',
    lessonId: 'L13',
    difficulty: 'Nâng cao',
    maxScore: 7.0,
    timeLimitMs: 1000,
    statement:
      'Có N đồ vật (1 ≤ N ≤ 200), đồ vật thứ i có trọng lượng w[i] và giá trị v[i] (1 ≤ w[i] ≤ W ≤ 10⁴, 1 ≤ v[i] ≤ 10⁹). Em có một chiếc ba-lô chịu được tổng trọng lượng tối đa là W. Mỗi đồ vật chỉ được chọn tối đa 1 lần. Hãy chọn các đồ vật sao cho tổng trọng lượng ≤ W và tổng giá trị thu được là LỚN NHẤT.',
    inputFormat: 'Dòng 1: N và W.\nN dòng tiếp theo: mỗi dòng hai số w[i] và v[i].',
    outputFormat: 'Một số nguyên duy nhất là tổng giá trị lớn nhất.',
    subtasks: [
      'Subtask 1 (40%): N ≤ 18 (Quay lui cắt nhánh ăn ngay 2.8đ!)',
      'Subtask 2 (60%): N ≤ 200, W ≤ 10⁴ (Quy hoạch động Cái túi 0/1 O(N × W))',
    ],
    samples: [
      { input: '3 5\n2 3\n3 4\n4 5', output: '7', note: 'Chọn vật 1 (w=2, v=3) và vật 2 (w=3, v=4) -> tổng nặng 5 ≤ 5, tổng giá trị = 7.' },
    ],
    diagnosis: {
      dataType: 'vector<long long> dp(W + 1, 0)',
      dataStructure: 'Mảng 1 chiều dp[0..W]',
      algorithm: 'Quy hoạch động Cái túi 0/1 — O(N × W)',
      clue: 'Chọn đồ vật (mỗi món 1 lần) tổng nặng ≤ W giá trị max -> duyệt NGƯỢC `j` từ W về `w[i]`!',
    },
    hints: [
      'Đặt `dp[j]` là tổng giá trị lớn nhất đạt được với sức chứa tối đa `j`.',
      'Với mỗi món `(w, v)`: duyệt `for (int j = W; j >= w; --j) dp[j] = max(dp[j], dp[j - w] + v);`.',
      'Nhớ duyệt NGƯỢC từ `W` về `w` để mỗi đồ vật chỉ được dùng tối đa 1 lần!',
    ],
    starterCode: makeThemisStarter('CAITUI', 'int n, W;\n    cin >> n >> W;\n    // Quy hoạch động Cái túi 0/1 (duyệt ngược j từ W về w)'),
    solutionCode: `#include <bits/stdc++.h>
using namespace std;

int main() {
    ios_base::sync_with_stdio(false);
    cin.tie(NULL);
    freopen("CAITUI.INP", "r", stdin);
    freopen("CAITUI.OUT", "w", stdout);

    int n, W;
    cin >> n >> W;
    vector<long long> dp(W + 1, 0);
    for (int i = 0; i < n; ++i) {
        int w;
        long long v;
        cin >> w >> v;
        for (int j = W; j >= w; --j) {
            dp[j] = max(dp[j], dp[j - w] + v);
        }
    }
    cout << dp[W] << "\\n";
    return 0;
}`,
    getTests: () => [
      { id: 'Test 01', subtask: 'Subtask 1', input: '3 5\n2 3\n3 4\n4 5\n', expected: '7', points: 0.85, isSample: true },
      { id: 'Test 02', subtask: 'Subtask 1', input: '4 8\n3 30\n4 50\n5 60\n2 20\n', expected: '90', points: 0.85, showPreview: true },
      { id: 'Test 03', subtask: 'Subtask 1', input: '2 3\n5 100\n4 200\n', expected: '0', points: 0.9 },
      { id: 'Test 04', subtask: 'Subtask 1', ...lazyExtra('CAITUI_T4', () => genCaiTui(15, 200)), points: 0.9 },
      { id: 'Test 05', subtask: 'Subtask 2', ...lazyExtra('CAITUI_T5', () => genCaiTui(50, 1000)), points: 0.85 },
      { id: 'Test 06', subtask: 'Subtask 2', ...lazyExtra('CAITUI_T6', () => genCaiTui(100, 2500)), points: 0.85 },
      { id: 'Test 07', subtask: 'Subtask 2', ...lazyExtra('CAITUI_T7', () => genCaiTui(150, 5000)), points: 0.9 },
      { id: 'Test 08', subtask: 'Subtask 2', ...lazyExtra('CAITUI_T8', () => genCaiTui(200, 8000)), points: 0.9 },
    ],
  },
  {
    id: 'LOANGBFS',
    title: 'Đường đi ngắn nhất trên mê cung lưới 2D (BFS Queue)',
    topic: 'Đồ thị & Loang BFS (Có Mô phỏng 3D)',
    lessonId: 'L14',
    difficulty: 'Nâng cao',
    maxScore: 7.0,
    timeLimitMs: 1000,
    statement:
      'Cho bản đồ mê cung lưới kích thước N × M (1 ≤ N, M ≤ 300) gồm các ký tự: `.` (đường đi), `#` (tường chặn), `S` (điểm xuất phát) và `E` (đích đến). Mỗi bước có thể di chuyển sang 4 ô kề cạnh (Lên, Xuống, Trái, Phải) mà không đi vào tường `#`. Hãy tìm số bước ÍT NHẤT để đi từ `S` đến `E`. Nếu không có đường đi, in ra `-1`.',
    inputFormat: 'Dòng 1: N và M.\nN dòng tiếp theo: mỗi dòng là một xâu độ dài M mô tả bản đồ.',
    outputFormat: 'Một số nguyên duy nhất là số bước ít nhất (hoặc -1 nếu không tới được).',
    subtasks: [
      'Subtask 1 (40%): N, M ≤ 20',
      'Subtask 2 (60%): N, M ≤ 300 (Loang BFS 4 hướng bằng queue O(N × M))',
    ],
    samples: [
      { input: '4 4\nS..#\n.#..\n.#.#\n...E', output: '6', note: 'Đường ngắn nhất từ (1,1) đến (4,4) mất đúng 6 bước.' },
    ],
    diagnosis: {
      dataType: 'vector<string> + vector<vector<int>> dist',
      dataStructure: 'queue<pair<int, int>>',
      algorithm: 'Loang BFS 4 hướng — O(N × M)',
      clue: 'Mê cung lưới né `#` tìm số bước ít nhất -> BFS dùng `queue`, đánh dấu `dist` ngay lúc `push`!',
    },
    hints: [
      'Tìm tọa độ `(sr, sc)` của `S` và `(er, ec)` của `E`. Khởi tạo mảng `dist` toàn bộ bằng `-1`.',
      'Đặt `dist[sr][sc] = 0` và đẩy `{sr, sc}` vào `queue<pair<int, int>>`.',
      'Duyệt 4 hướng `dr = {-1, 1, 0, 0}`, `dc = {0, 0, -1, 1}`: kiểm tra trong biên TRƯỚC, rồi kiểm tra `g[nr][nc] != \'#\'` và `dist[nr][nc] == -1`.',
    ],
    starterCode: makeThemisStarter('LOANGBFS', 'int n, m;\n    cin >> n >> m;\n    // Loang BFS 4 hướng bằng queue<pair<int, int>>'),
    solutionCode: `#include <bits/stdc++.h>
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
    q.push(make_pair(sr, sc));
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
                q.push(make_pair(nr, nc));
            }
        }
    }
    cout << dist[er][ec] << "\\n";
    return 0;
}`,
    getTests: () => [
      { id: 'Test 01', subtask: 'Subtask 1', input: '4 4\nS..#\n.#..\n.#.#\n...E\n', expected: '6', points: 0.85, isSample: true },
      { id: 'Test 02', subtask: 'Subtask 1', input: '3 3\nS#.\n###\n..E\n', expected: '-1', points: 0.85, showPreview: true },
      { id: 'Test 03', subtask: 'Subtask 1', input: '2 2\nSE\n..\n', expected: '1', points: 0.9 },
      { id: 'Test 04', subtask: 'Subtask 1', ...lazyExtra('BFS_T4', () => genBFSGrid(15, 15)), points: 0.9 },
      { id: 'Test 05', subtask: 'Subtask 2', ...lazyExtra('BFS_T5', () => genBFSGrid(50, 50)), points: 0.85 },
      { id: 'Test 06', subtask: 'Subtask 2', ...lazyExtra('BFS_T6', () => genBFSGrid(100, 100)), points: 0.85 },
      { id: 'Test 07', subtask: 'Subtask 2', ...lazyExtra('BFS_T7', () => genBFSGrid(180, 180)), points: 0.9 },
      { id: 'Test 08', subtask: 'Subtask 2', ...lazyExtra('BFS_T8', () => genBFSGrid(250, 250)), points: 0.9 },
    ],
  },
];
