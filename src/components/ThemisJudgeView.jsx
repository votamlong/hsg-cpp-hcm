import React, { useEffect, useMemo, useState } from 'react';
import {
  Play,
  Send,
  FileCode2,
  Terminal,
  Lightbulb,
  Eye,
  RotateCcw,
  CheckCircle2,
  XCircle,
  Clock,
  AlertTriangle,
  Cpu,
  History,
  ListChecks,
  Copy,
  Check,
  Search,
  Trophy,
  Table2,
  EyeOff,
} from 'lucide-react';
import { PROBLEMS } from '../data/problems';
import { checkJudgeHealth, judgeThemis, runSampleCode } from '../utils/judgeClient';
import { mergeAllProblems } from '../utils/studentAnalytics';
import { buildProblemLink, copyTextToClipboard } from '../utils/problemLinks';

const VERDICT_STYLES = {
  AC: 'bg-emerald-100 text-emerald-800 border-emerald-300',
  WA: 'bg-rose-100 text-rose-800 border-rose-300',
  TLE: 'bg-amber-100 text-amber-900 border-amber-300',
  RTE: 'bg-orange-100 text-orange-900 border-orange-300',
  CE: 'bg-purple-100 text-purple-900 border-purple-300',
};

const VERDICT_LABELS = {
  AC: 'AC — Kết quả đúng',
  WA: 'WA — Kết quả sai',
  TLE: 'TLE — Quá thời gian',
  RTE: 'RTE — Lỗi thực thi',
  CE: 'CE — Lỗi biên dịch',
};

export default function ThemisJudgeView({
  initialProblemId,
  progress,
  store,
  customProblems = [],
  onSaveDraft,
  onRecordSubmission,
  examMode = false,
  forcedProblemId = null,
}) {
  const problemList = useMemo(() => mergeAllProblems(PROBLEMS, customProblems), [customProblems]);
  const [selectedId, setSelectedId] = useState(forcedProblemId || initialProblemId || problemList[0]?.id);
  const [ojMode, setOjMode] = useState('ide'); // 'ide' | 'table' | 'rank'
  const [searchQuery, setSearchQuery] = useState('');
  const [filterDiff, setFilterDiff] = useState('ALL');
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [hideTags, setHideTags] = useState(false);
  const [health, setHealth] = useState({ mode: 'checking', label: 'Đang kiểm tra máy chấm...' });

  const problem = problemList.find((p) => p.id === (forcedProblemId || selectedId)) || problemList[0];

  const [code, setCode] = useState('');
  const [customInput, setCustomInput] = useState('');
  const [sampleResult, setSampleResult] = useState(null);
  const [judgeReport, setJudgeReport] = useState(null);
  const [runningSample, setRunningSample] = useState(false);
  const [judging, setJudging] = useState(false);
  const [activeRightTab, setActiveRightTab] = useState('themis'); // 'themis' | 'sample' | 'history'
  const [hintLevel, setHintLevel] = useState(0);
  const [showSolution, setShowSolution] = useState(false);
  const [copiedSol, setCopiedSol] = useState(false);
  const [copiedLinkId, setCopiedLinkId] = useState('');

  useEffect(() => {
    if (forcedProblemId) {
      setSelectedId(forcedProblemId);
    } else if (initialProblemId) {
      setSelectedId(initialProblemId);
    }
  }, [initialProblemId, forcedProblemId]);

  useEffect(() => {
    checkJudgeHealth().then(setHealth);
  }, []);

  useEffect(() => {
    const savedDraft = progress?.codeDrafts?.[problem.id];
    setCode(savedDraft || problem.starterCode);
    setCustomInput(problem.samples?.[0]?.input || '');
    setSampleResult(null);
    setJudgeReport(null);
    setHintLevel(0);
    setShowSolution(false);
  }, [problem.id]);

  const handleCodeChange = (nextCode) => {
    setCode(nextCode);
    onSaveDraft?.(problem.id, nextCode);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const start = e.target.selectionStart;
      const end = e.target.selectionEnd;
      const next = code.substring(0, start) + '    ' + code.substring(end);
      handleCodeChange(next);
      requestAnimationFrame(() => {
        e.target.selectionStart = e.target.selectionEnd = start + 4;
      });
    }
  };

  const handleRunSample = async () => {
    setRunningSample(true);
    setActiveRightTab('sample');
    try {
      const res = await runSampleCode({
        code,
        input: customInput,
        fileName: problem.id,
        timeLimitMs: problem.timeLimitMs + 500,
      });
      setSampleResult(res);
    } catch (err) {
      setSampleResult({ status: 'ERR', stderr: err.message, output: '' });
    } finally {
      setRunningSample(false);
    }
  };

  const handleSubmitThemis = async () => {
    setJudging(true);
    setActiveRightTab('themis');
    try {
      const tests = problem.getTests();
      const report = await judgeThemis({
        code,
        fileName: problem.id,
        timeLimitMs: problem.timeLimitMs,
        tests,
      });
      setJudgeReport(report);
      onRecordSubmission?.(problem, code, report);
    } catch (err) {
      setJudgeReport({
        status: 'CE',
        engine: health.label,
        compilerOutput: err.message,
        compilerHints: [
          'Không kết nối được máy chấm. Nếu đang ở trên PC, hãy chạy CHAY_TREN_PC.bat để dùng g++ cục bộ!',
        ],
        totalScore: 0,
        maxScore: problem.maxScore,
        passedCount: 0,
        totalCount: 8,
        results: [],
      });
    } finally {
      setJudging(false);
    }
  };

  const problemSubs = (progress?.submissions || []).filter((s) => s.problemId === problem.id);
  const bestRec = progress?.problemScores?.[problem.id];

  const filteredProblems = problemList.filter((p) => {
    if (filterDiff !== 'ALL' && !p.difficulty.includes(filterDiff)) return false;
    const rec = progress?.problemScores?.[p.id];
    if (filterStatus === 'AC' && rec?.verdict !== 'AC') return false;
    if (filterStatus === 'TODO' && rec?.verdict === 'AC') return false;
    if (filterStatus === 'TRY' && (!rec || rec.verdict === 'AC')) return false;
    if (filterStatus === 'AI' && !p.isCustomAi) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      if (
        !p.id.toLowerCase().includes(q) &&
        !p.title.toLowerCase().includes(q) &&
        !p.topic.toLowerCase().includes(q)
      ) {
        return false;
      }
    }
    return true;
  });

  const leaderboard = Object.values(store?.users || {})
    .filter((u) => u.role !== 'teacher')
    .map((u) => {
      const ps = Object.values(u.progress?.problemScores || {});
      const ac = ps.filter((x) => x.verdict === 'AC').length;
      const pts = ps.reduce((s, x) => s + (Number(x.bestScore) || 0), 0);
      const bestExam = Math.max(
        0,
        ...Object.values(u.progress?.examResults || {}).map((e) => Number(e.bestTotal) || 0)
      );
      return {
        username: u.username,
        fullName: u.fullName,
        grade: u.grade,
        school: u.school,
        ac,
        pts: Number(pts.toFixed(1)),
        bestExam: Number(bestExam.toFixed(1)),
        lessons: Object.keys(u.progress?.completedLessons || {}).length,
      };
    })
    .sort((a, b) => b.pts - a.pts || b.ac - a.ac || b.bestExam - a.bestExam);

  const lineCount = code.split('\n').length;

  return (
    <div className="space-y-4">
      {/* CLUE OJ Style Header Bar: IDE | Problem List Table (25) | Leaderboard */}
      {!examMode && (
        <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-sm space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <FileCode2 className="w-5 h-5 text-indigo-600" />
              <h2 className="font-extrabold text-slate-900 text-base">
                Online Judge Themis — Kho {problemList.length} Bài Tập C++
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 bg-slate-100 p-1 rounded-xl">
              <button
                onClick={() => setOjMode('ide')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-extrabold transition ${
                  ojMode === 'ide' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <FileCode2 className="w-3.5 h-3.5" /> Trình Code & Chấm
              </button>
              <button
                onClick={() => setOjMode('table')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-extrabold transition ${
                  ojMode === 'table' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Table2 className="w-3.5 h-3.5" /> Bảng bài tập OJ ({problemList.length})
              </button>
              <button
                onClick={() => setOjMode('rank')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-extrabold transition ${
                  ojMode === 'rank' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Trophy className="w-3.5 h-3.5" /> Bảng Xếp Hạng
              </button>
            </div>
          </div>

          {ojMode === 'ide' && (
            <div className="flex gap-2 overflow-x-auto pb-1">
              {problemList.map((p) => {
                const active = p.id === problem.id;
                const rec = progress?.problemScores?.[p.id];
                return (
                  <button
                    key={p.id}
                    onClick={() => setSelectedId(p.id)}
                    className={`shrink-0 px-3 py-2 rounded-xl border text-left transition flex items-center gap-2 ${
                      active
                        ? 'bg-indigo-600 text-white border-indigo-700 shadow-sm'
                        : 'bg-slate-50 border-slate-200 text-slate-800 hover:border-indigo-300'
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className={`font-mono text-xs font-extrabold ${active ? 'text-amber-300' : 'text-indigo-600'}`}>
                          {p.id}
                        </span>
                        {p.isCustomAi && (
                          <span
                            className={`rounded px-1 py-0.5 text-[9px] font-bold ${
                              active ? 'bg-white/20 text-white' : 'bg-violet-100 text-violet-700'
                            }`}
                          >
                            GV/AI
                          </span>
                        )}
                      </div>
                      <div className="text-xs font-semibold max-w-[155px] truncate">{p.title}</div>
                    </div>
                    {rec && (
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-extrabold ${
                          rec.verdict === 'AC'
                            ? active
                              ? 'bg-emerald-400 text-slate-950'
                              : 'bg-emerald-100 text-emerald-800'
                            : active
                            ? 'bg-white/20 text-white'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {rec.bestScore}/{rec.maxScore}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* CLUE OJ PROBLEM TABLE VIEW */}
      {!examMode && ojMode === 'table' && (
        <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm theo mã bài (VD: TRAMCB, KADANE), tên bài hoặc dạng bài..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {['ALL', 'Cơ bản', 'Trung bình', 'Nâng cao'].map((d) => (
                <button
                  key={d}
                  onClick={() => setFilterDiff(d)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-bold ${
                    filterDiff === d ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {d === 'ALL' ? 'Mọi mức' : d}
                </button>
              ))}
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-bold text-slate-700 bg-white"
              >
                <option value="ALL">Mọi trạng thái</option>
                <option value="AI">🤖 Bài GV / AI giao</option>
                <option value="TODO">Chưa AC</option>
                <option value="AC">Đã AC</option>
                <option value="TRY">Đang làm dở</option>
              </select>
              <button
                onClick={() => setHideTags((v) => !v)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-amber-300 bg-amber-50 text-amber-900 text-xs font-bold"
                title="Ẩn cột dạng bài để tự tập nhận diện thuật toán như đi thi thật!"
              >
                {hideTags ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                {hideTags ? 'Hiện thẻ dạng bài' : 'Ẩn thẻ dạng bài'}
              </button>
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-slate-100 text-slate-700">
                <tr>
                  <th className="px-3.5 py-2.5 font-bold">Mã bài</th>
                  <th className="px-3.5 py-2.5 font-bold">Tên bài tập</th>
                  {!hideTags && <th className="px-3.5 py-2.5 font-bold">Dạng bài (Tag)</th>}
                  <th className="px-3.5 py-2.5 font-bold">Độ khó</th>
                  <th className="px-3.5 py-2.5 font-bold">Điểm Themis</th>
                  <th className="px-3.5 py-2.5 font-bold text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredProblems.map((p) => {
                  const rec = progress?.problemScores?.[p.id];
                  return (
                    <tr key={p.id} className="hover:bg-indigo-50/40">
                      <td className="px-3.5 py-2.5 font-mono font-extrabold text-indigo-700">
                        {p.id}
                        {p.isCustomAi && (
                          <span className="ml-1.5 rounded bg-violet-100 px-1.5 py-0.5 text-[10px] font-bold text-violet-700">
                            GV/AI
                          </span>
                        )}
                      </td>
                      <td className="px-3.5 py-2.5 font-bold text-slate-900">{p.title}</td>
                      {!hideTags && (
                        <td className="px-3.5 py-2.5">
                          <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-xs font-semibold">
                            {p.topic}
                          </span>
                        </td>
                      )}
                      <td className="px-3.5 py-2.5 text-xs font-semibold text-slate-600">{p.difficulty}</td>
                      <td className="px-3.5 py-2.5 font-mono font-bold">
                        {rec ? (
                          <span
                            className={`px-2 py-0.5 rounded border text-xs ${
                              VERDICT_STYLES[rec.verdict] || 'bg-slate-100'
                            }`}
                          >
                            {rec.verdict} {rec.bestScore}/{rec.maxScore}
                          </span>
                        ) : (
                          <span className="text-slate-400">0/{p.maxScore.toFixed(1)}đ</span>
                        )}
                      </td>
                      <td className="px-3.5 py-2.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={async () => {
                              const ok = await copyTextToClipboard(buildProblemLink(p.id));
                              if (ok) {
                                setCopiedLinkId(p.id);
                                setTimeout(() => setCopiedLinkId((prev) => (prev === p.id ? '' : prev)), 2000);
                              }
                            }}
                            className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 font-bold text-xs transition"
                            title="Sao chép link bài tập này"
                          >
                            {copiedLinkId === p.id ? '✓ Đã chép' : 'Copy Link'}
                          </button>
                          <button
                            onClick={() => {
                              setSelectedId(p.id);
                              setOjMode('ide');
                            }}
                            className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs transition"
                          >
                            Làm bài
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* CLUE OJ TEAM LEADERBOARD VIEW */}
      {!examMode && ojMode === 'rank' && (
        <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-extrabold text-slate-900 text-base flex items-center gap-2">
                <Trophy className="w-5 h-5 text-amber-500" /> Bảng Xếp Hạng Đội Tuyển HSG C++ (kiểu CLUE OJ)
              </h3>
              <p className="text-xs text-slate-500">
                Xếp hạng theo Tổng điểm Themis tích lũy trên {problemList.length} bài tập & Điểm thi thử TP.HCM.
              </p>
            </div>
          </div>
          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-slate-100 text-slate-700">
                <tr>
                  <th className="px-4 py-2.5 font-bold">Hạng</th>
                  <th className="px-4 py-2.5 font-bold">Học sinh</th>
                  <th className="px-4 py-2.5 font-bold">Lớp / Trường</th>
                  <th className="px-4 py-2.5 font-bold">Bài AC</th>
                  <th className="px-4 py-2.5 font-bold">Tổng điểm OJ</th>
                  <th className="px-4 py-2.5 font-bold">Thi thử max</th>
                  <th className="px-4 py-2.5 font-bold">Lý thuyết</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {leaderboard.map((row, idx) => (
                  <tr key={row.username} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-mono font-black text-base">
                      {idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `#${idx + 1}`}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-bold text-slate-900">{row.fullName}</div>
                      <div className="font-mono text-[11px] text-slate-500">@{row.username}</div>
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {row.grade} • {row.school}
                    </td>
                    <td className="px-4 py-3 font-mono font-bold text-emerald-700">
                      {row.ac}/{problemList.length}
                    </td>
                    <td className="px-4 py-3 font-mono font-extrabold text-indigo-700">{row.pts}đ</td>
                    <td className="px-4 py-3 font-mono font-bold text-amber-700">{row.bestExam}/20đ</td>
                    <td className="px-4 py-3 font-mono text-slate-700">{row.lessons}/14</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Main Split IDE: Left Statement | Right Code + Themis Report */}
      {(examMode || ojMode === 'ide') && (
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* LEFT: Problem Statement & Hints */}
        <div className="xl:col-span-5 space-y-4">
          <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm space-y-4">
            {/* Themis Header Box */}
            <div className="rounded-xl bg-slate-900 text-white p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono font-extrabold text-amber-300 text-sm">
                  BÀI: {problem.id} ({problem.id}.INP / {problem.id}.OUT)
                </span>
                <span className="px-2 py-0.5 rounded-full bg-indigo-500/30 text-indigo-200 text-xs font-bold">
                  Tối đa {problem.maxScore.toFixed(1)}đ
                </span>
              </div>
              <h1 className="text-base sm:text-lg font-extrabold mt-1">{problem.title}</h1>
              <div className="flex flex-wrap gap-3 text-[11px] text-slate-300 mt-2 font-mono">
                <span>⏱ Giới hạn: {(problem.timeLimitMs / 1000).toFixed(2)}s</span>
                <span>• Mức độ: {problem.difficulty}</span>
                <span>• Chủ đề: {problem.topic}</span>
              </div>
            </div>

            {bestRec && (
              <div className="flex items-center justify-between rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2 text-xs">
                <span className="font-bold text-emerald-900">
                  Điểm cao nhất của em: {bestRec.bestScore.toFixed(2)} / {bestRec.maxScore.toFixed(2)}đ
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full font-extrabold border ${
                    VERDICT_STYLES[bestRec.verdict] || 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {bestRec.verdict}
                </span>
              </div>
            )}

            <div className="space-y-3 text-sm text-slate-800 leading-relaxed">
              <div>
                <h3 className="font-extrabold text-slate-900 mb-1">Đề bài:</h3>
                <p>{problem.statement}</p>
              </div>
              <div className="grid grid-cols-1 gap-2 bg-slate-50 rounded-xl p-3 border border-slate-200/80">
                <div>
                  <span className="font-bold text-indigo-700">Dữ liệu vào ({problem.id}.INP): </span>
                  <span className="whitespace-pre-line">{problem.inputFormat}</span>
                </div>
                <div>
                  <span className="font-bold text-indigo-700">Kết quả ra ({problem.id}.OUT): </span>
                  <span className="whitespace-pre-line">{problem.outputFormat}</span>
                </div>
              </div>

              {/* Subtasks */}
              <div>
                <h3 className="font-extrabold text-slate-900 mb-1.5">Ràng buộc & Chia Subtask (kiểu TP.HCM):</h3>
                <ul className="space-y-1 text-xs sm:text-sm">
                  {problem.subtasks.map((st, idx) => (
                    <li key={idx} className="flex items-start gap-2 text-slate-700">
                      <span className="text-indigo-600 font-bold">▸</span>
                      <span>{st}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Samples */}
              <div>
                <h3 className="font-extrabold text-slate-900 mb-2">Ví dụ minh họa:</h3>
                <div className="space-y-2.5">
                  {problem.samples.map((s, idx) => (
                    <div key={idx} className="rounded-xl border border-slate-200 overflow-hidden">
                      <div className="grid grid-cols-2 divide-x divide-slate-200 bg-slate-50 text-xs font-mono">
                        <div className="p-2.5">
                          <div className="font-sans font-bold text-slate-500 text-[11px] mb-1 flex items-center justify-between">
                            <span>{problem.id}.INP</span>
                            <button
                              onClick={() => {
                                setCustomInput(s.input);
                                setActiveRightTab('sample');
                              }}
                              className="text-indigo-600 hover:underline font-sans font-bold"
                            >
                              Nạp chạy thử
                            </button>
                          </div>
                          <pre className="whitespace-pre-wrap text-slate-900">{s.input}</pre>
                        </div>
                        <div className="p-2.5">
                          <div className="font-sans font-bold text-slate-500 text-[11px] mb-1">
                            {problem.id}.OUT
                          </div>
                          <pre className="whitespace-pre-wrap text-emerald-800 font-semibold">{s.output}</pre>
                        </div>
                      </div>
                      {s.note && (
                        <div className="px-3 py-1.5 bg-white border-t border-slate-200 text-xs text-slate-600">
                          <strong>Giải thích:</strong> {s.note}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Learning Helpers: Hints + Anatomy + Solution (Hidden during Exam Mode!) */}
          {!examMode && (
            <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-sm space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-extrabold text-slate-900 text-sm flex items-center gap-1.5">
                  <Lightbulb className="w-4 h-4 text-amber-500" />
                  Trợ giảng gợi ý từng bước (khi em bị bí)
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  {hintLevel < problem.hints.length && (
                    <button
                      onClick={() => setHintLevel((h) => h + 1)}
                      className="px-2.5 py-1 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-900 text-xs font-bold transition"
                    >
                      Mở gợi ý {hintLevel + 1}/{problem.hints.length}
                    </button>
                  )}
                  <button
                    onClick={() => setShowSolution((v) => !v)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    {showSolution ? 'Ẩn code mẫu' : 'Xem phân tích & Code mẫu'}
                  </button>
                </div>
              </div>

              {hintLevel > 0 && (
                <div className="space-y-2">
                  {problem.hints.slice(0, hintLevel).map((h, i) => (
                    <div key={i} className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs sm:text-sm text-amber-950">
                      <strong>Gợi ý {i + 1}:</strong> {h}
                    </div>
                  ))}
                </div>
              )}

              {showSolution && (
                <div className="space-y-3 pt-2 border-t border-slate-200">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    <div className="rounded-lg bg-indigo-50 p-2.5 border border-indigo-100">
                      <span className="font-bold text-indigo-700 block">Kiểu dữ liệu:</span>
                      <span className="text-slate-800">{problem.diagnosis.dataType}</span>
                    </div>
                    <div className="rounded-lg bg-indigo-50 p-2.5 border border-indigo-100">
                      <span className="font-bold text-indigo-700 block">Cấu trúc dữ liệu:</span>
                      <span className="text-slate-800">{problem.diagnosis.dataStructure}</span>
                    </div>
                    <div className="rounded-lg bg-emerald-50 p-2.5 border border-emerald-100 sm:col-span-2">
                      <span className="font-bold text-emerald-700 block">Thuật toán & Dấu hiệu nhận biết:</span>
                      <span className="text-slate-800">
                        {problem.diagnosis.algorithm} — {problem.diagnosis.clue}
                      </span>
                    </div>
                  </div>
                  <div className="rounded-xl bg-slate-900 text-slate-100 overflow-hidden">
                    <div className="flex items-center justify-between px-3 py-2 bg-slate-950 border-b border-slate-800 text-xs">
                      <span className="font-mono text-emerald-400 font-bold">
                        Lời giải chuẩn Themis ({problem.id}.CPP)
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => {
                            navigator.clipboard?.writeText(problem.solutionCode);
                            setCopiedSol(true);
                            setTimeout(() => setCopiedSol(false), 1500);
                          }}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200"
                        >
                          {copiedSol ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                          {copiedSol ? 'Đã chép' : 'Chép'}
                        </button>
                        <button
                          onClick={() => handleCodeChange(problem.solutionCode)}
                          className="px-2 py-1 rounded bg-indigo-600 hover:bg-indigo-500 text-white font-bold"
                        >
                          Nạp vào Editor để test
                        </button>
                      </div>
                    </div>
                    <pre className="p-3 text-xs font-mono overflow-x-auto leading-relaxed">
                      <code>{problem.solutionCode}</code>
                    </pre>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* RIGHT: C++ Code Editor + Themis Grading Console */}
        <div className="xl:col-span-7 space-y-4">
          {/* Code Editor Card */}
          <div className="rounded-2xl bg-slate-900 border border-slate-800 overflow-hidden shadow-md">
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-slate-950 border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <span className="font-mono font-bold text-sm text-white">{problem.id}.cpp</span>
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                    health.mode === 'local'
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                      : 'bg-sky-500/20 text-sky-300 border border-sky-500/40'
                  }`}
                >
                  <Cpu className="w-3 h-3" /> {health.label}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleCodeChange(problem.starterCode)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition"
                  title="Khôi phục khung code chuẩn Themis"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Khung Themis
                </button>
              </div>
            </div>

            <div className="flex relative bg-slate-900">
              {/* Line Numbers */}
              <div
                aria-hidden="true"
                className="select-none py-3.5 px-2.5 text-right font-mono text-xs leading-6 text-slate-500 bg-slate-950/60 border-r border-slate-800 min-w-[40px]"
              >
                {Array.from({ length: Math.max(16, lineCount) }, (_, i) => (
                  <div key={i}>{i + 1}</div>
                ))}
              </div>
              <textarea
                value={code}
                onChange={(e) => handleCodeChange(e.target.value)}
                onKeyDown={handleKeyDown}
                spellCheck={false}
                rows={Math.max(16, Math.min(26, lineCount + 1))}
                className="code-editor dark-scroll w-full p-3.5 bg-transparent text-slate-100 text-xs sm:text-sm leading-6 focus:outline-none resize-y"
                placeholder="// Viết mã nguồn C++17 của em ở đây..."
              />
            </div>

            {/* Action Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-slate-950 border-t border-slate-800">
              <div className="text-[11px] text-slate-400">
                Hỗ trợ cả <code className="text-amber-300">freopen("{problem.id}.INP", ...)</code> lẫn{' '}
                <code className="text-sky-300">cin/cout</code> chuẩn C++17 (-O2).
              </div>
              <div className="flex items-center gap-2.5">
                <button
                  onClick={handleRunSample}
                  disabled={runningSample || judging}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs sm:text-sm font-bold disabled:opacity-50 transition border border-slate-700"
                >
                  <Play className="w-4 h-4 text-sky-400" />
                  {runningSample ? 'Đang chạy...' : 'Chạy thử Input'}
                </button>
                <button
                  onClick={handleSubmitThemis}
                  disabled={judging || runningSample}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-extrabold disabled:opacity-50 transition shadow-sm"
                >
                  <Send className="w-4 h-4" />
                  {judging ? 'Themis đang chấm 8 Test...' : 'Nộp bài chấm Themis'}
                </button>
              </div>
            </div>
          </div>

          {/* Bottom Output Tabs: Themis Judge | Sample Run | History */}
          <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-sm">
            <div className="flex border-b border-slate-200 bg-slate-50 px-3 pt-2 gap-1">
              <button
                onClick={() => setActiveRightTab('themis')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-bold rounded-t-xl border-b-2 transition ${
                  activeRightTab === 'themis'
                    ? 'border-indigo-600 text-indigo-700 bg-white'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                <ListChecks className="w-4 h-4" /> Kết quả chấm Themis
                {judgeReport && (
                  <span
                    className={`ml-1 px-1.5 py-0.5 rounded text-[10px] font-extrabold ${
                      VERDICT_STYLES[judgeReport.status] || 'bg-slate-200'
                    }`}
                  >
                    {judgeReport.status}
                  </span>
                )}
              </button>
              <button
                onClick={() => setActiveRightTab('sample')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-bold rounded-t-xl border-b-2 transition ${
                  activeRightTab === 'sample'
                    ? 'border-indigo-600 text-indigo-700 bg-white'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                <Terminal className="w-4 h-4" /> Chạy thử Input tùy chỉnh
              </button>
              <button
                onClick={() => setActiveRightTab('history')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-bold rounded-t-xl border-b-2 transition ${
                  activeRightTab === 'history'
                    ? 'border-indigo-600 text-indigo-700 bg-white'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                <History className="w-4 h-4" /> Lịch sử nộp ({problemSubs.length})
              </button>
            </div>

            <div className="p-4">
              {/* TAB 1: THEMIS REPORT */}
              {activeRightTab === 'themis' && (
                <div>
                  {judging ? (
                    <div className="py-10 text-center space-y-2">
                      <div className="w-10 h-10 mx-auto rounded-full border-4 border-indigo-200 border-t-indigo-600 animate-spin" />
                      <div className="font-bold text-slate-800 text-sm">
                        Trình biên dịch C++17 đang dịch & chấm lần lượt 8 bộ test theo chuẩn Themis...
                      </div>
                      <div className="text-xs text-slate-500">
                        Đang tạo {problem.id}.INP → chạy chương trình → so sánh {problem.id}.OUT
                      </div>
                    </div>
                  ) : !judgeReport ? (
                    <div className="py-8 text-center text-slate-500 text-sm space-y-1">
                      <ListChecks className="w-8 h-8 mx-auto text-slate-300" />
                      <p className="font-semibold text-slate-700">Chưa có kết quả chấm cho phiên này</p>
                      <p className="text-xs">
                        Hãy bấm <strong>"Nộp bài chấm Themis"</strong> để chấm toàn bộ 8 Test (Subtask 1–3) và ghi nhận điểm vào hồ sơ tiến độ!
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {/* Summary Banner */}
                      <div
                        className={`rounded-xl border p-4 flex flex-wrap items-center justify-between gap-3 ${
                          VERDICT_STYLES[judgeReport.status] || 'bg-slate-100 border-slate-300'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          {judgeReport.status === 'AC' ? (
                            <CheckCircle2 className="w-8 h-8 text-emerald-600 shrink-0" />
                          ) : judgeReport.status === 'TLE' ? (
                            <Clock className="w-8 h-8 text-amber-600 shrink-0" />
                          ) : (
                            <XCircle className="w-8 h-8 text-rose-600 shrink-0" />
                          )}
                          <div>
                            <div className="font-extrabold text-base">
                              {VERDICT_LABELS[judgeReport.status] || judgeReport.status}
                            </div>
                            <div className="text-xs opacity-90">
                              Đúng {judgeReport.passedCount}/{judgeReport.totalCount} test • Dịch: {judgeReport.compileMs || 0}ms • {judgeReport.engine}
                            </div>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-2xl font-black font-mono">
                            {Number(judgeReport.totalScore).toFixed(2)} / {Number(judgeReport.maxScore).toFixed(2)}đ
                          </div>
                          <div className="text-[11px] font-bold opacity-80">Điểm chuẩn Themis</div>
                        </div>
                      </div>

                      {/* Compile Error Details + Friendly Vietnamese Hints */}
                      {judgeReport.status === 'CE' && (
                        <div className="space-y-2.5">
                          {judgeReport.compilerHints?.length > 0 && (
                            <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs sm:text-sm text-amber-950">
                              <div className="font-extrabold flex items-center gap-1.5 mb-1">
                                <AlertTriangle className="w-4 h-4 text-amber-600" /> Gợi ý sửa lỗi biên dịch:
                              </div>
                              <ul className="list-disc pl-5 space-y-1">
                                {judgeReport.compilerHints.map((h, i) => (
                                  <li key={i}>{h}</li>
                                ))}
                              </ul>
                            </div>
                          )}
                          <pre className="rounded-xl bg-slate-950 text-rose-300 p-3 text-xs font-mono overflow-x-auto max-h-56">
                            {judgeReport.compilerOutput}
                          </pre>
                        </div>
                      )}

                      {/* Authentic Themis Per-Test Table */}
                      {judgeReport.results?.length > 0 && (
                        <div className="overflow-x-auto rounded-xl border border-slate-200">
                          <table className="w-full text-left text-xs sm:text-sm">
                            <thead className="bg-slate-100 text-slate-700">
                              <tr>
                                <th className="px-3 py-2 font-bold">Test</th>
                                <th className="px-3 py-2 font-bold">Subtask</th>
                                <th className="px-3 py-2 font-bold">Kết quả</th>
                                <th className="px-3 py-2 font-bold">Thời gian</th>
                                <th className="px-3 py-2 font-bold">Điểm</th>
                                <th className="px-3 py-2 font-bold">Ghi chú Themis</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {judgeReport.results.map((r, idx) => (
                                <React.Fragment key={idx}>
                                  <tr className="hover:bg-slate-50/80">
                                    <td className="px-3 py-2 font-mono font-bold text-slate-800">{r.id}</td>
                                    <td className="px-3 py-2 text-slate-600">{r.subtask}</td>
                                    <td className="px-3 py-2">
                                      <span
                                        className={`px-2 py-0.5 rounded-md border text-xs font-extrabold font-mono ${
                                          VERDICT_STYLES[r.verdict] || 'bg-slate-100'
                                        }`}
                                      >
                                        {r.verdict}
                                      </span>
                                    </td>
                                    <td className="px-3 py-2 font-mono text-slate-600">{r.timeMs} ms</td>
                                    <td className="px-3 py-2 font-mono font-bold text-slate-900">
                                      {Number(r.score).toFixed(2)}/{Number(r.maxPoints).toFixed(2)}
                                    </td>
                                    <td className="px-3 py-2 text-xs text-slate-600">{r.message}</td>
                                  </tr>
                                  {r.verdict === 'WA' && r.expectedPreview !== undefined && (
                                    <tr className="bg-rose-50/50">
                                      <td colSpan={6} className="px-3 py-2 text-xs font-mono">
                                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                                          <div className="bg-white rounded p-2 border border-rose-200">
                                            <div className="font-sans font-bold text-slate-500 text-[10px]">INPUT:</div>
                                            <pre className="whitespace-pre-wrap text-slate-800">{r.inputPreview}</pre>
                                          </div>
                                          <div className="bg-white rounded p-2 border border-emerald-200">
                                            <div className="font-sans font-bold text-emerald-700 text-[10px]">ĐÁP ÁN ĐÚNG:</div>
                                            <pre className="whitespace-pre-wrap text-emerald-800">{r.expectedPreview}</pre>
                                          </div>
                                          <div className="bg-white rounded p-2 border border-rose-300">
                                            <div className="font-sans font-bold text-rose-700 text-[10px]">CODE EM IN RA:</div>
                                            <pre className="whitespace-pre-wrap text-rose-700">{r.actualPreview || '(trống)'}</pre>
                                          </div>
                                        </div>
                                      </td>
                                    </tr>
                                  )}
                                </React.Fragment>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 2: CUSTOM SAMPLE RUN */}
              {activeRightTab === 'sample' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">
                      Dữ liệu vào thử ({problem.id}.INP / stdin):
                    </label>
                    <textarea
                      value={customInput}
                      onChange={(e) => setCustomInput(e.target.value)}
                      rows={6}
                      className="w-full rounded-xl border border-slate-300 bg-slate-50 p-2.5 font-mono text-xs focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between text-xs font-bold text-slate-600 mb-1">
                      <span>Kết quả chạy ({problem.id}.OUT / stdout):</span>
                      {sampleResult?.timeMs !== undefined && (
                        <span className="font-mono text-emerald-700">
                          {sampleResult.timeMs} ms • {sampleResult.ioMode}
                        </span>
                      )}
                    </div>
                    <div className="rounded-xl border border-slate-800 bg-slate-950 text-slate-100 p-3 font-mono text-xs min-h-[132px] max-h-60 overflow-auto whitespace-pre-wrap">
                      {runningSample ? (
                        <span className="text-amber-300">Đang biên dịch và chạy C++...</span>
                      ) : !sampleResult ? (
                        <span className="text-slate-500">Bấm "Chạy thử Input" để xem chương trình xuất ra gì...</span>
                      ) : sampleResult.status === 'OK' ? (
                        sampleResult.output || '(Chương trình chạy xong nhưng không in ra dữ liệu nào)'
                      ) : (
                        <span className="text-rose-300">
                          [{sampleResult.status}] {sampleResult.stderr}
                        </span>
                      )}
                    </div>
                    {sampleResult?.hints?.length > 0 && (
                      <div className="mt-2 rounded-lg bg-amber-50 border border-amber-200 p-2 text-xs text-amber-900">
                        💡 {sampleResult.hints[0]}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 3: SUBMISSION HISTORY */}
              {activeRightTab === 'history' && (
                <div>
                  {problemSubs.length === 0 ? (
                    <p className="text-sm text-slate-500 py-4 text-center">
                      Em chưa nộp bài {problem.id} lần nào.
                    </p>
                  ) : (
                    <div className="space-y-2 max-h-64 overflow-y-auto">
                      {problemSubs.map((s) => (
                        <div
                          key={s.id}
                          className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl border border-slate-200 bg-slate-50/70 text-xs"
                        >
                          <div className="flex items-center gap-2">
                            <span
                              className={`px-2 py-0.5 rounded font-mono font-extrabold border ${
                                VERDICT_STYLES[s.verdict] || 'bg-slate-100'
                              }`}
                            >
                              {s.verdict}
                            </span>
                            <span className="font-mono font-bold text-slate-900">
                              {Number(s.totalScore).toFixed(2)}/{Number(s.maxScore).toFixed(2)}đ
                            </span>
                            <span className="text-slate-500">
                              ({s.passedCount}/{s.totalCount} test)
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-slate-400">
                              {new Date(s.submittedAt).toLocaleString('vi-VN')}
                            </span>
                            {s.code && (
                              <button
                                onClick={() => handleCodeChange(s.code)}
                                className="px-2 py-1 rounded bg-indigo-100 text-indigo-700 font-bold hover:bg-indigo-200"
                              >
                                Xem lại code
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
      )}
    </div>
  );
}
