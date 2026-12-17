import React, { useState } from 'react';
import { Play, RotateCcw, StepForward, Cpu, Sparkles } from 'lucide-react';

// 1. Big-O & 10^8 Rule Interactive Simulator (Lesson L1)
function BigOSimulator() {
  const [nExp, setNExp] = useState(5); // 10^1 .. 10^6
  const n = Math.pow(10, nExp);
  const algos = [
    { name: 'O(1) — Công thức toán', ops: 5 },
    { name: 'O(log N) — Nhị phân / Euclid', ops: Math.ceil(Math.log2(n)) },
    { name: 'O(√N) — Kiểm tra SNT / Ước', ops: Math.ceil(Math.sqrt(n)) },
    { name: 'O(N) — 1 vòng for / Prefix Sum / 2 con trỏ', ops: n },
    { name: 'O(N log N) — Sort / Map / BS mỗi phần tử', ops: Math.round(n * Math.log2(n)) },
    { name: 'O(N²) — 2 vòng for lồng nhau', ops: n * n },
  ];

  const formatOps = (v) => {
    if (v >= 1e12) return `${(v / 1e12).toFixed(1)} × 10¹²`;
    if (v >= 1e9) return `${(v / 1e9).toFixed(1)} × 10⁹`;
    if (v >= 1e6) return `${(v / 1e6).toFixed(1)} × 10⁶`;
    return v.toLocaleString('vi-VN');
  };

  return (
    <div className="rounded-2xl border border-indigo-200 bg-gradient-to-br from-indigo-50/80 to-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2">
          <Cpu className="w-5 h-5 text-indigo-600" />
          <h4 className="font-bold text-slate-900">Mô phỏng trực quan: Quy tắc "1 giây ≈ 10⁸ phép toán"</h4>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium text-slate-600">Chọn giới hạn N:</span>
          {[2, 3, 4, 5, 6].map((e) => (
            <button
              key={e}
              onClick={() => setNExp(e)}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition ${
                nExp === e
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
              }`}
            >
              10^{e}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2.5">
        {algos.map((a) => {
          const isTLE = a.ops > 1e8;
          const isTight = a.ops > 3e7 && a.ops <= 1e8;
          const pct = Math.min(100, Math.max(4, (Math.log10(Math.max(1, a.ops)) / 10) * 100));
          return (
            <div key={a.name} className="bg-white rounded-xl p-3 border border-slate-200/80">
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm mb-1.5">
                <span className="font-semibold text-slate-800">{a.name}</span>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs text-slate-500">≈ {formatOps(a.ops)} phép toán</span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                      isTLE
                        ? 'bg-rose-100 text-rose-700'
                        : isTight
                        ? 'bg-amber-100 text-amber-700'
                        : 'bg-emerald-100 text-emerald-700'
                    }`}
                  >
                    {isTLE ? 'TLE (Quá giờ!)' : isTight ? 'Sát nút (~0.8s)' : 'AC (Chạy nhanh!)'}
                  </span>
                </div>
              </div>
              <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    isTLE ? 'bg-rose-500' : isTight ? 'bg-amber-500' : 'bg-emerald-500'
                  }`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
      <p className="text-xs text-slate-500 mt-3">
        Mẹo HSG: Hãy kéo chọn <strong>N = 10⁵</strong> để thấy vì sao 2 vòng <code>for</code> O(N²) lập tức chuyển đỏ TLE trong khi O(N log N) và O(N) vẫn xanh mượt!
      </p>
    </div>
  );
}

// 2. Sieve of Eratosthenes Visualizer (Lesson L2)
function SieveVisualizer() {
  const MAX = 30;
  const primesToRun = [2, 3, 5];
  const [step, setStep] = useState(0); // 0=init, 1=mark 2, 2=mark 3, 3=mark 5, 4=done

  const currentPrime = step >= 1 && step <= primesToRun.length ? primesToRun[step - 1] : null;
  const getState = (num) => {
    if (num <= 1) return 'nonprime';
    for (let s = 0; s < Math.min(step, primesToRun.length); s++) {
      const p = primesToRun[s];
      if (num > p && num % p === 0) {
        return s === step - 1 ? 'just-crossed' : 'crossed';
      }
    }
    if (currentPrime === num) return 'active-prime';
    if (step > primesToRun.length) return 'prime';
    return 'candidate';
  };

  const stepDesc = [
    'Bước 0: Ban đầu đánh dấu mọi số từ 2 đến 30 đều là ứng viên nguyên tố (bỏ 0 và 1).',
    'Bước 1: Số 2 chưa bị gạch -> 2 là SNT! Gạch tất cả bội của 2 từ 2×2 = 4 trở đi (4, 6, 8, ...).',
    'Bước 2: Số 3 chưa bị gạch -> 3 là SNT! Gạch bội của 3 từ 3×3 = 9 trở đi (9, 12, 15, ...).',
    'Bước 3: Số 5 chưa bị gạch -> 5 là SNT! Gạch bội của 5 từ 5×5 = 25 trở đi (25, 30).',
    'Hoàn thành! Vì 6×6 = 36 > 30 nên dừng vòng lặp. Tất cả các ô màu xanh lá đều là Số nguyên tố!',
  ];

  return (
    <div className="rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50/70 to-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-emerald-600" />
          <h4 className="font-bold text-slate-900">Mô phỏng Sàng nguyên tố Eratosthenes (N = 30)</h4>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setStep((s) => Math.min(4, s + 1))}
            disabled={step >= 4}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 disabled:opacity-40"
          >
            <StepForward className="w-3.5 h-3.5" /> Bước tiếp ({step}/4)
          </button>
          <button
            onClick={() => setStep(0)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-50"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Làm lại
          </button>
        </div>
      </div>

      <p className="text-sm text-slate-700 bg-white border border-emerald-100 rounded-xl px-3.5 py-2.5 mb-3 font-medium">
        {stepDesc[step]}
      </p>

      <div className="grid grid-cols-6 sm:grid-cols-10 gap-1.5">
        {Array.from({ length: MAX }, (_, i) => i + 1).map((num) => {
          const st = getState(num);
          const cls =
            st === 'active-prime'
              ? 'bg-indigo-600 text-white ring-2 ring-indigo-300 font-extrabold scale-105'
              : st === 'prime'
              ? 'bg-emerald-500 text-white font-bold'
              : st === 'just-crossed'
              ? 'bg-rose-100 text-rose-600 line-through border-rose-300 font-semibold'
              : st === 'crossed' || st === 'nonprime'
              ? 'bg-slate-100 text-slate-400 line-through border-slate-200'
              : 'bg-white text-slate-800 border-slate-200 font-semibold';
          return (
            <div
              key={num}
              className={`h-9 rounded-lg border flex items-center justify-center font-mono text-sm transition-all ${cls}`}
            >
              {num}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// 3. Prefix Sum Visualizer (Lesson L5)
function PrefixSumVisualizer() {
  const arr = [4, 2, 7, 1, 5, 3, 6];
  const pref = [0];
  for (const x of arr) pref.push(pref[pref.length - 1] + x);
  const [l, setL] = useState(2);
  const [r, setR] = useState(5);

  return (
    <div className="rounded-2xl border border-sky-200 bg-gradient-to-br from-sky-50/70 to-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <h4 className="font-bold text-slate-900">Mô phỏng Mảng cộng dồn (Prefix Sum) — Tính tổng đoạn [L, R] trong O(1)</h4>
        <div className="flex items-center gap-3 text-sm">
          <label className="flex items-center gap-1.5 font-semibold text-slate-700">
            L =
            <select
              value={l}
              onChange={(e) => {
                const nv = Number(e.target.value);
                setL(nv);
                if (nv > r) setR(nv);
              }}
              className="rounded-lg border border-slate-300 bg-white px-2 py-1 font-mono"
            >
              {arr.map((_, i) => (
                <option key={i + 1} value={i + 1}>{i + 1}</option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-1.5 font-semibold text-slate-700">
            R =
            <select
              value={r}
              onChange={(e) => {
                const nv = Number(e.target.value);
                setR(nv);
                if (nv < l) setL(nv);
              }}
              className="rounded-lg border border-slate-300 bg-white px-2 py-1 font-mono"
            >
              {arr.map((_, i) => (
                <option key={i + 1} value={i + 1}>{i + 1}</option>
              ))}
            </select>
          </label>
        </div>
      </div>

      <div className="overflow-x-auto pb-2">
        <div className="grid grid-cols-8 gap-1.5 min-w-[460px] mb-2">
          <div className="text-xs font-bold text-slate-400 flex items-center">Chỉ số i</div>
          {arr.map((_, i) => (
            <div key={i} className="text-center font-mono text-xs font-bold text-slate-500">
              {i + 1}
            </div>
          ))}

          <div className="text-xs font-bold text-slate-700 flex items-center">Mảng a[i]</div>
          {arr.map((v, i) => {
            const idx = i + 1;
            const inRange = idx >= l && idx <= r;
            return (
              <div
                key={i}
                className={`h-10 rounded-lg border flex items-center justify-center font-mono font-bold transition ${
                  inRange
                    ? 'bg-sky-600 text-white border-sky-700 shadow-sm'
                    : 'bg-white text-slate-700 border-slate-200'
                }`}
              >
                {v}
              </div>
            );
          })}

          <div className="text-xs font-bold text-indigo-700 flex items-center">P[i] (0..7)</div>
          {arr.map((_, i) => {
            const idx = i + 1;
            const isR = idx === r;
            const isLm1 = idx === l - 1;
            return (
              <div
                key={i}
                className={`h-10 rounded-lg border flex items-center justify-center font-mono font-bold transition ${
                  isR
                    ? 'bg-emerald-600 text-white border-emerald-700 ring-2 ring-emerald-200'
                    : isLm1
                    ? 'bg-rose-500 text-white border-rose-600 ring-2 ring-rose-200'
                    : 'bg-indigo-50 text-indigo-900 border-indigo-200'
                }`}
              >
                {pref[idx]}
              </div>
            );
          })}
        </div>
      </div>

      <div className="mt-2 rounded-xl bg-white border border-sky-200 p-3 flex flex-wrap items-center justify-between gap-2">
        <div className="text-sm text-slate-700">
          Công thức O(1):{' '}
          <code className="font-bold text-emerald-700">P[{r}]</code> -{' '}
          <code className="font-bold text-rose-600">P[{l - 1}]</code> ={' '}
          <span className="font-mono font-bold text-slate-900">
            {pref[r]} - {pref[l - 1]} = {pref[r] - pref[l - 1]}
          </span>
        </div>
        <div className="text-xs text-slate-500">
          (Kiểm tra cộng tay: {arr.slice(l - 1, r).join(' + ')} = {pref[r] - pref[l - 1]})
        </div>
      </div>
    </div>
  );
}

// 4. Binary Search Visualizer (Lesson L6)
function BinarySearchVisualizer() {
  const arr = [3, 7, 11, 14, 19, 24, 31, 38, 45, 52];
  const [target, setTarget] = useState(31);
  const [state, setState] = useState({ L: 0, R: arr.length - 1, mid: 4, done: false, found: -1, log: 'Bấm "Bước tiếp" để xem thuật toán chia đôi khoảng [L, R]!' });

  const reset = (newTarget = target) => {
    setTarget(newTarget);
    setState({
      L: 0,
      R: arr.length - 1,
      mid: Math.floor((0 + arr.length - 1) / 2),
      done: false,
      found: -1,
      log: `Khởi tạo L = 0, R = ${arr.length - 1}. Đang tìm giá trị x = ${newTarget}.`,
    });
  };

  const nextStep = () => {
    if (state.done) return;
    const { L, R } = state;
    if (L > R) {
      setState({ ...state, done: true, found: -1, log: `L > R -> Không tìm thấy ${target} trong mảng!` });
      return;
    }
    const mid = Math.floor((L + R) / 2);
    if (arr[mid] === target) {
      setState({ L, R, mid, done: true, found: mid, log: `a[${mid}] = ${arr[mid]} == ${target} -> TÌM THẤY tại chỉ số ${mid}!` });
    } else if (arr[mid] < target) {
      const nL = mid + 1;
      setState({
        L: nL,
        R,
        mid: nL <= R ? Math.floor((nL + R) / 2) : -1,
        done: nL > R,
        found: -1,
        log: `a[${mid}] = ${arr[mid]} < ${target} -> Bỏ toàn bộ nửa trái, dời L = mid + 1 = ${nL}!`,
      });
    } else {
      const nR = mid - 1;
      setState({
        L,
        R: nR,
        mid: L <= nR ? Math.floor((L + nR) / 2) : -1,
        done: L > nR,
        found: -1,
        log: `a[${mid}] = ${arr[mid]} > ${target} -> Bỏ toàn bộ nửa phải, dời R = mid - 1 = ${nR}!`,
      });
    }
  };

  return (
    <div className="rounded-2xl border border-violet-200 bg-gradient-to-br from-violet-50/70 to-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <h4 className="font-bold text-slate-900">Mô phỏng Tìm kiếm nhị phân (Binary Search)</h4>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-slate-600">Tìm x =</span>
          {[7, 31, 52, 20].map((v) => (
            <button
              key={v}
              onClick={() => reset(v)}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold font-mono ${
                target === v ? 'bg-violet-600 text-white' : 'bg-white border border-slate-200 text-slate-700'
              }`}
            >
              {v}
            </button>
          ))}
          <button
            onClick={nextStep}
            disabled={state.done}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700 disabled:opacity-40"
          >
            <Play className="w-3.5 h-3.5" /> Bước tiếp
          </button>
          <button
            onClick={() => reset(target)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 text-xs font-semibold"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Đặt lại
          </button>
        </div>
      </div>

      <p className="text-sm font-medium text-slate-800 bg-white border border-violet-100 rounded-xl px-3.5 py-2.5 mb-3">
        {state.log}
      </p>

      <div className="grid grid-cols-5 sm:grid-cols-10 gap-1.5">
        {arr.map((v, i) => {
          const inWindow = i >= state.L && i <= state.R;
          const isMid = i === state.mid && !state.done;
          const isFound = i === state.found;
          return (
            <div key={i} className="flex flex-col items-center gap-1">
              <div
                className={`w-full h-11 rounded-lg border flex items-center justify-center font-mono font-bold transition-all ${
                  isFound
                    ? 'bg-emerald-600 text-white border-emerald-700 scale-105 ring-2 ring-emerald-200'
                    : isMid
                    ? 'bg-amber-500 text-white border-amber-600 scale-105'
                    : inWindow
                    ? 'bg-white text-slate-900 border-violet-300'
                    : 'bg-slate-100 text-slate-400 border-slate-200 opacity-50'
                }`}
              >
                {v}
              </div>
              <div className="text-[11px] font-mono font-bold text-slate-500">
                {i === state.L ? 'L' : ''}
                {i === state.mid && !state.done ? (i === state.L ? '/M' : 'M') : ''}
                {i === state.R ? (i === state.L || i === state.mid ? '/R' : 'R') : ''}
                {i !== state.L && i !== state.R && !(i === state.mid && !state.done) ? i : ''}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// 5. Two Pointers / Sliding Window Visualizer (Lesson L7)
function TwoPointersVisualizer() {
  const arr = [2, 1, 5, 1, 3, 2, 4, 1];
  const S = 7;
  // Precompute steps of sliding window
  const steps = [];
  let L = 0;
  let sum = 0;
  let best = 0;
  for (let R = 0; R < arr.length; R++) {
    sum += arr[R];
    steps.push({ L, R, sum, best, note: `Mở rộng R = ${R} (+${arr[R]}) -> tổng cửa sổ = ${sum}` });
    while (sum > S && L <= R) {
      sum -= arr[L];
      L++;
      steps.push({ L, R, sum, best, note: `Tổng > ${S}! Thu hẹp L -> ${L}, tổng còn ${sum}` });
    }
    best = Math.max(best, R - L + 1);
    steps.push({ L, R, sum, best, note: `Cửa sổ [${L}..${R}] hợp lệ (tổng = ${sum} ≤ ${S}), độ dài = ${R - L + 1}, tốt nhất = ${best}` });
  }

  const [idx, setIdx] = useState(0);
  const cur = steps[idx];

  return (
    <div className="rounded-2xl border border-amber-200 bg-gradient-to-br from-amber-50/70 to-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <h4 className="font-bold text-slate-900">Mô phỏng Cửa sổ trượt [L, R] — Dãy con dài nhất có tổng ≤ {S}</h4>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setIdx((i) => Math.min(steps.length - 1, i + 1))}
            disabled={idx >= steps.length - 1}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-600 text-white text-xs font-bold hover:bg-amber-700 disabled:opacity-40"
          >
            <StepForward className="w-3.5 h-3.5" /> Bước tiếp ({idx + 1}/{steps.length})
          </button>
          <button
            onClick={() => setIdx(0)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 text-xs font-semibold"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Đặt lại
          </button>
        </div>
      </div>

      <p className="text-sm font-medium text-slate-800 bg-white border border-amber-100 rounded-xl px-3.5 py-2.5 mb-3">
        {cur.note}
      </p>

      <div className="grid grid-cols-4 sm:grid-cols-8 gap-1.5">
        {arr.map((v, i) => {
          const inside = i >= cur.L && i <= cur.R;
          const over = cur.sum > S;
          return (
            <div key={i} className="flex flex-col items-center gap-1">
              <div
                className={`w-full h-11 rounded-lg border flex items-center justify-center font-mono font-bold transition ${
                  inside
                    ? over
                      ? 'bg-rose-500 text-white border-rose-600'
                      : 'bg-amber-500 text-white border-amber-600 shadow-sm'
                    : 'bg-white text-slate-600 border-slate-200'
                }`}
              >
                {v}
              </div>
              <span className="text-[11px] font-mono font-bold text-slate-500">
                {i === cur.L && i === cur.R ? 'L,R' : i === cur.L ? 'L' : i === cur.R ? 'R' : i}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function LessonVisualizer({ visualizerKey }) {
  if (!visualizerKey) return null;
  if (visualizerKey === 'bigo') return <BigOSimulator />;
  if (visualizerKey === 'sieve') return <SieveVisualizer />;
  if (visualizerKey === 'prefix') return <PrefixSumVisualizer />;
  if (visualizerKey === 'bsearch') return <BinarySearchVisualizer />;
  if (visualizerKey === 'twopointers') return <TwoPointersVisualizer />;
  return null;
}
